const Minio = require('minio')

// Check for required environment variables
if (!process.env.ENTITY_SERVICES_MINIO_ACCESS_KEY || !process.env.ENTITY_SERVICES_MINIO_SECRET_KEY) {
  throw new Error('MinIO credentials not found in environment variables');
}

const minioClient = new Minio.Client({
  endPoint: 'minio',
  port: 9000,
  accessKey: process.env.ENTITY_SERVICES_MINIO_ACCESS_KEY,
  secretKey: process.env.ENTITY_SERVICES_MINIO_SECRET_KEY,
  useSSL: false,
})

async function bucketExists(bucketName) {
  try {
    return await minioClient.bucketExists(bucketName);
  } catch (error) {
    console.error(`Error checking if bucket ${bucketName} exists:`, error);
    throw error;
  }
}

async function createBucket(bucketName) {
  if (!_validateBucketName(bucketName)) {
    throw new Error(`Invalid bucket name: ${bucketName}`);
  }
  try {
    await minioClient.makeBucket(bucketName);
    console.log(`Successfully created bucket ${bucketName}`);
  } catch (error) {
    console.error(`Error creating bucket ${bucketName}:`, error);
    throw error;
  }
}

async function deleteBucket(bucketName) {
  if (!_validateBucketName(bucketName)) {
    throw new Error(`Invalid bucket name: ${bucketName}`);
  }
  try {
    // Check if bucket exists before attempting to delete
    const exists = await minioClient.bucketExists(bucketName);
    if (!exists) {
      throw new Error(`Bucket ${bucketName} does not exist`);
    }
    
    await minioClient.removeBucket(bucketName);
    console.log(`Successfully deleted bucket ${bucketName}`);
  } catch (error) {
    console.error(`Error deleting bucket ${bucketName}:`, error);
    throw error;
  }
}

async function setBucketKafkaNotifications(bucketName) {
    // Configure bucket notifications
    const arnPrefixEvents = [
      {arn: 'arn:minio:sqs::raw-kafka-notification:kafka', prefix: 'raw/'},
      {arn: 'arn:minio:sqs::validated-kafka-notification:kafka', prefix: 'validated/'},
      {arn: 'arn:minio:sqs::mapped-kafka-notification:kafka', prefix: 'mapped/'},
      {arn: 'arn:minio:sqs::processed-kafka-notification:kafka', prefix: 'processed/'},
    ];

  const bucketNotification = new Minio.NotificationConfig()

  for(const object of arnPrefixEvents) {
    const event = new Minio.QueueConfig(object['arn'])
    event.addFilterPrefix(object['prefix'])
    event.addEvent(Minio.ObjectCreatedAll)
  
    bucketNotification.add(event)
  }

  return await minioClient.setBucketNotification(bucketName, bucketNotification)
}

function _validateBucketName(bucketName) {
  // Check if the bucket name contains uppercase letters or underscores
  if (/[A-Z_]/.test(bucketName)) {
    return false;
  }

  // General regex for allowed characters, length, and adjacent periods or hyphens
  const generalRegex = /^(?!xn--)[a-z0-9]([a-z0-9.-]{1,61}[a-z0-9])?$/;

  // Check general pattern
  if (!generalRegex.test(bucketName)) {
    return false;
  }

  // Additional validations
  // 1. Ensure no adjacent periods or period-hyphen adjacency
  if (bucketName.includes('..') || bucketName.includes('.-') || bucketName.includes('-.')) {
    return false;
  }

  // 2. Ensure not an IP address
  const ipRegex = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  if (ipRegex.test(bucketName)) {
    return false;
  }

  // 3. Ensure it doesn't end with `-s3alias`
  if (bucketName.endsWith('-s3alias')) {
    return false;
  }

  // All validations passed
  return true;

}

module.exports = {
  bucketExists,
  createBucket,
  deleteBucket,
  setBucketKafkaNotifications
}
