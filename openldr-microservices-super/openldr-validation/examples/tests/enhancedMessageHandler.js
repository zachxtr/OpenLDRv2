const minioUtil = require("../../src/utils/minioUtil");
const dataFeedService = require("../../src/services/dataFeedService");
const pluginService = require("../../src/services/pluginService");
const { schemas } = require('@openldr/database');
const { generateMessageMetadata } = schemas.messageMetadata;
const vm = require("vm");

// Enhanced plugin execution with safety measures
async function executePluginSafely(pluginFile, messageContent, pluginId) {
  // Create the wrapped plugin with enhanced safety
  const wrappedScript = `
    (function() {
      // Prevent access to dangerous globals
      var process = undefined;
      var global = undefined;
      var GLOBAL = undefined;
      var root = undefined;
      
      // Create module environment
      var module = { exports: {} };
      var exports = module.exports;
      
      // Inject plugin code
      ${pluginFile}
      
      // Validate exports
      if (typeof module.exports !== 'object' || 
          typeof module.exports.validate !== 'function' || 
          typeof module.exports.convert !== 'function') {
        throw new Error('Plugin must export validate and convert functions');
      }
      
      return module.exports;
    })();
  `;

  try {
    // Compile and execute with safety measures
    const script = new vm.Script(wrappedScript, {
      filename: `plugin-${pluginId}.js`, // For better error messages
      displayErrors: true
    });
    
    const pluginFunctions = script.runInThisContext({
      timeout: 10000, // 10 second timeout
      displayErrors: true,
      breakOnSigint: true
    });

    // Execute validation with timeout
    const validationPromise = Promise.resolve(pluginFunctions.validate(messageContent));
    const validationResult = await Promise.race([
      validationPromise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Plugin validation timeout')), 5000)
      )
    ]);

    if (!validationResult) {
      return null; // Validation failed
    }

    // Execute conversion with timeout
    const conversionPromise = Promise.resolve(pluginFunctions.convert(messageContent));
    const convertedMessage = await Promise.race([
      conversionPromise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Plugin conversion timeout')), 5000)
      )
    ]);

    return convertedMessage;

  } catch (error) {
    // Enhanced error logging
    console.error(`Plugin execution failed (ID: ${pluginId}):`, {
      error: error.message,
      stack: error.stack,
      pluginId: pluginId
    });
    throw new Error(`Plugin execution failed: ${error.message}`);
  }
}

async function handleMessage(kafkaMessage) {
  try {
    // Parse the Kafka message value
    const kafkaValue = JSON.parse(kafkaMessage.value);

    // Extract the key and parse it
    const key = kafkaMessage.key;
    const [facilityId, dataKey, dataFeedId, objecName] = key.split('/');
    const rawName = `${dataKey}/${dataFeedId}/${objecName}`;
    
    if (!facilityId || !dataFeedId) {
      throw new Error(`Invalid message key format: ${key}`);
    }

    // Get the data feed to retrieve the schema plugin ID
    const dataFeed = await dataFeedService.getDataFeedById(dataFeedId);
    if (!dataFeed) {
      throw new Error(`Data feed with ID ${dataFeedId} not found`);
    }

    // Get object metadata to determine content type
    const objectStat = await minioUtil.statObject({
      bucketName: facilityId,
      objectName: rawName
    });

    // Extract contentType from metadata
    const contentType = objectStat.metaData['x-amz-meta-contenttype'] || 'application/octet-stream';

    // Get the message object from MinIO
    const messageStream = await minioUtil.getObject({
      bucketName: facilityId,
      objectName: rawName
    });

    // Read the message data
    let messageData = '';
    await new Promise((resolve, reject) => {
      messageStream.on("data", (chunk) => {
        messageData += chunk.toString();
      });
      messageStream.on("end", resolve);
      messageStream.on("error", (err) => reject(new Error(`Failed to read message object stream: ${err.message}`)));
    });

    // Parse the message content based on content type
    let messageContent;
    try {
      if (contentType === 'application/json' || contentType === 'application/fhir+json') {
        messageContent = JSON.parse(messageData);
      } else if (contentType === 'application/hl7-v2') {
        messageContent = messageData;
      } else if (contentType === 'application/xml' || contentType === 'application/fhir+xml' || contentType === 'text/xml') {
        messageContent = messageData;
      } else if (contentType === 'text/csv' || contentType === 'text/plain') {
        messageContent = messageData;
      } else {
        try {
          messageContent = JSON.parse(messageData);
        } catch (jsonError) {
          messageContent = messageData;
        }
      }
    } catch (parseError) {
      throw new Error(`Failed to parse message content (${contentType}): ${parseError.message}`);
    }

    // Default processed message to original message
    let processedMessage = messageContent;

    // If data feed has a schema plugin configured, use it for validation
    if (dataFeed.schemaPluginId) {
      
      // Get the schema plugin
      const plugin = await pluginService.getPluginById({
        'pluginID': dataFeed.schemaPluginId,
      });
      if (!plugin) {
        throw new Error(`Plugin with ID ${dataFeed.schemaPluginId} not found`);
      }

      // Get the plugin file from MinIO
      const pluginStream = await minioUtil.getObject({
        bucketName: 'plugins',
        objectName: plugin.pluginMinioObjectPath
      });

      // Read the plugin file
      let pluginFile = '';
      await new Promise((resolve, reject) => {
        pluginStream.on("data", (chunk) => {
          pluginFile += chunk.toString();
        });
        pluginStream.on("end", resolve);
        pluginStream.on("error", (err) => reject(new Error(`Failed to read plugin file: ${err.message}`)));
      });
      
      // Execute plugin safely
      try {
        const result = await executePluginSafely(pluginFile, messageContent, dataFeed.schemaPluginId);
        if (result) {
          processedMessage = result;
        } else {
          console.log(`Message validation failed for plugin ${dataFeed.schemaPluginId}, skipping conversion`);
          return; // Exit early for invalid messages
        }
      } catch (pluginError) {
        console.error(`Plugin execution error for plugin ${dataFeed.schemaPluginId}:`, pluginError.message);
        return; // Exit early on plugin errors
      }
    }

    // Get message size
    const bodyData = JSON.stringify(processedMessage, null, 2);
    const size = Buffer.byteLength(bodyData);

    // Extract metadata from the Kafka message
    const userMetadata = kafkaValue.Records[0].s3.object.userMetadata;
    const messageId = userMetadata['X-Amz-Meta-Messageid'];
    const messageDateTime = userMetadata['X-Amz-Meta-Messagedatetime'];
    const userId = userMetadata['X-Amz-Meta-Userid'];

    // Create standard message metadata
    const messageMetadata = generateMessageMetadata({
      dataFeed: dataFeed,
      size: size,
      messageId: messageId,
      messageDateTime: messageDateTime,
      userId: userId,
      status: 'validated',
      messageContentType: 'application/json',
      fileFormat: '.json'
    });

    // Save the validated and converted message to MinIO
    await minioUtil.putObject({
      bucketName: facilityId,
      objectName: messageMetadata.FileName,
      data: bodyData,
      messageMetadata: messageMetadata,
    });

  } catch (error) {
    console.error('Error processing message:', error);
    throw error;
  }
}

module.exports = {
  handleMessage,
  executePluginSafely
}; 