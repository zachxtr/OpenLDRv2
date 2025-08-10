const vm = require('vm');

/**
 * Secure plugin execution example using runInNewContext()
 * This demonstrates how to create a sandboxed environment for plugins
 */

function createSecureContext() {
  return {
    // Safe globals
    console: {
      log: (...args) => console.log('[PLUGIN]', ...args),
      error: (...args) => console.error('[PLUGIN]', ...args),
      warn: (...args) => console.warn('[PLUGIN]', ...args)
    },
    
    // Safe built-ins
    JSON: JSON,
    Object: Object,
    Array: Array,
    String: String,
    Number: Number,
    Boolean: Boolean,
    Date: Date,
    Math: Math,
    RegExp: RegExp,
    
    // Controlled utilities
    Buffer: {
      from: Buffer.from.bind(Buffer),
      isBuffer: Buffer.isBuffer.bind(Buffer)
    },
    
    // Custom safe APIs you provide
    utils: {
      validateEmail: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
      sanitizeString: (str) => str.replace(/[<>]/g, ''),
      // Add other utility functions plugins might need
    },
    
    // Module system (if you want to allow some modules)
    require: (moduleName) => {
      const allowedModules = ['lodash', 'moment', 'joi']; // whitelist
      if (allowedModules.includes(moduleName)) {
        return require(moduleName);
      }
      throw new Error(`Module '${moduleName}' is not allowed`);
    },
    
    // NO ACCESS TO: process, fs, child_process, net, etc.
  };
}

async function executeSecurePlugin(pluginCode, messageContent) {
  // Create the wrapped plugin with module exports
  const wrappedScript = `
    (function() {
      var module = { exports: {} };
      var exports = module.exports;
      
      ${pluginCode}
      
      return module.exports;
    })();
  `;

  try {
    // Create new isolated context
    const context = createSecureContext();
    const script = new vm.Script(wrappedScript);
    
    // Run in completely isolated context
    const pluginFunctions = script.runInNewContext(context, {
      timeout: 5000, // 5 second timeout
      displayErrors: true
    });

    // Validate plugin exports
    if (typeof pluginFunctions.validate !== 'function' || 
        typeof pluginFunctions.convert !== 'function') {
      throw new Error('Plugin must export validate and convert functions');
    }

    // Execute plugin functions
    const validationResult = await pluginFunctions.validate(messageContent);
    if (validationResult) {
      return await pluginFunctions.convert(messageContent);
    }
    
    return null;
    
  } catch (error) {
    if (error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
      throw new Error('Plugin execution timed out');
    }
    throw new Error(`Plugin execution failed: ${error.message}`);
  }
}

// Example of what a secure plugin would look like
const exampleSecurePlugin = `
function validate(data) {
  // Plugin can use provided utilities
  if (!data.email || !utils.validateEmail(data.email)) {
    throw new Error('Invalid email address');
  }
  
  // Plugin can use whitelisted modules
  const _ = require('lodash');
  if (_.isEmpty(data.name)) {
    throw new Error('Name is required');
  }
  
  // Plugin CANNOT access filesystem, process, etc.
  // fs.readFileSync('/etc/passwd'); // Would throw error
  // process.exit(1); // Would throw error
  
  return true;
}

function convert(data) {
  return {
    ...data,
    email: utils.sanitizeString(data.email),
    processedAt: new Date().toISOString()
  };
}

module.exports = { validate, convert };
`;

module.exports = {
  executeSecurePlugin,
  exampleSecurePlugin
}; 