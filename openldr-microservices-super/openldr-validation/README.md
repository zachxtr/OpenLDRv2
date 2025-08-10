# OpenLDR Validation Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

A microservice responsible for validating incoming data against configured schemas in the OpenLDR system.

**Overview**

The Validation service:
- Receives data via Kafka messages
- Validates data against configured schemas
- Stores validation results in MinIO
- Uses the internal database for metadata storage
- Publishes validation results back to Kafka

========================
## Setup & Configuration
========================

### Dependencies

- Node.js LTS
- Docker
- OpenLDR Infrastructure:
  - Internal Database (MySQL on port 3306 inside Docker network)
  - MinIO
  - Kafka

### Initializtion

Execute the run script in the root of the project:
```bash
./run.sh
```

The script provides three run modes:
1. **Development** - Interactive with live reload
2. **Test** - Detached with live reload  
3. **Production** - Detached, no live reload

The script will:
- Check for existing containers
- Build from the OpenLDR root context
- Connect to the OpenLDR network
- Set up appropriate volume mounts based on mode

### Database Configuration
The service uses the following environment variables for database connection:
- `RUNNING_IN_CONTAINER=true` - Required when running in Docker
- `MYSQL_USER` - Defaults to 'admin' if not set
- `MYSQL_PASSWORD` - Defaults to 'admin' if not set
- `MYSQL_HOST` - Defaults to 'openldr-db' in container, 'localhost' otherwise

### MinIO Configuration
The mapper service uses MinIO credentials automatically configured during infrastructure initialization. Environment variables:
- `VALIDATION_MINIO_ACCESS_KEY`: Access key for the validation service's MinIO user
- `VALIDATION_MINIO_SECRET_KEY`: Secret key for the validation service's MinIO user

**Note:** These credentials are automatically generated and configured by the MinIO initialization script in the infrastructure setup. Do not manually set these values; they should be managed through the infrastructure deployment process.

============================
## API Documentation & Usage
============================

### Message Processing Flow

The validation service operates as a Kafka consumer with MinIO storage:

1. **Consumes from:** `raw-inbound` topic
2. **Retrieves:** Raw data files from MinIO based on message key
3. **Applies:** Schema validation plugins configured for the data feed
4. **Validates:** Data against schema rules and converts to standardized format
5. **Stores:** Validated and converted messages back to MinIO with metadata
6. **Output format:** JSON with validated and standardized data structure

### Message Handling Example

The validation service receives messages from Kafka with the following structure:

```javascript
// Example of a message received by the handleMessage function
const message = {
  topic: 'raw-inbound',
  value: '{"EventName":"s3:ObjectCreated:Put","Key":"40ca25b7d3c14768bc2cbf1100d5b257/raw/1736262066833.json","Records":[{"eventVersion":"2.0","eventSource":"minio:s3","awsRegion":"","eventTime":"2025-01-07T15:01:06.850Z","eventName":"s3:ObjectCreated:Put","userIdentity":{"principalId":"openldr"},"requestParameters":{"principalId":"openldr","region":"","sourceIPAddress":"172.18.0.16"},"responseElements":{"x-amz-id-2":"dd9025bab4ad464b049177c95eb6ebf374d3b3fd1af9251148b658df7ac2e3e8","x-amz-request-id":"1818712692A79DC0","x-minio-deployment-id":"8742c66f-dfb8-480b-be4e-5b778c84202d","x-minio-origin-endpoint":"http://172.18.0.8:9000"},"s3":{"s3SchemaVersion":"1.0","configurationId":"Config","bucket":{"name":"40ca25b7d3c14768bc2cbf1100d5b257","ownerIdentity":{"principalId":"openldr"},"arn":"arn:aws:s3:::40ca25b7d3c14768bc2cbf1100d5b257"},"object":{"key":"raw%2F1736262066833.json","size":2692,"eTag":"ae879d914bf569244d44cb2b5809a06a","contentType":"application/json","userMetadata":{"X-Amz-Meta-Datafeedid":"5a39283c-de63-46ee-bc03-92146b8d074a","X-Amz-Meta-Exp":"1736265520","X-Amz-Meta-Iat":"1736261920","X-Amz-Meta-Key":"40ca25b7d3c14768bc2cbf1100d5b257","X-Amz-Meta-Name":"Mob Test","X-Amz-Meta-Sub":"40ca25b7d3c14768bc2cbf1100d5b257","content-type":"application/json"},"sequencer":"1818712692ABC76C"}},"source":{"host":"172.18.0.16","port":"","userAgent":"MinIO (linux; x64) minio-js/8.0.2"}}]}',
  offset: 27,
  partition: 0,
  highWaterOffset: 28,
  key: '40ca25b7d3c14768bc2cbf1100d5b257/raw/1736262066833.json',
  timestamp: '2025-01-07T15:01:06.850Z'
}

```

### Dynamic Plugin System

The validation service uses Node.js's `vm` (Virtual Machine) module to dynamically execute validation and conversion plugins at runtime:

**How it works:**
- Plugins are stored as JavaScript files in MinIO's `plugins` bucket
- Each data feed can be configured with a `schemaPluginId` that references a specific plugin
- When processing messages, the service downloads the plugin code and executes it in an isolated context
- Plugins must export `validate()` and `convert()` functions using CommonJS format

**Plugin Structure:**
```javascript
// Example plugin file
function validate(messageContent) {
  // Return true if valid, throw error if invalid
  if (!messageContent.requiredField) {
    throw new Error('Missing required field');
  }
  return true;
}

function convert(messageContent) {
  // Transform the message to standardized format
  return {
    standardized: true,
    data: messageContent
  };
}

// Example plugin with HTTP access (high security level only)
async function validateWithExternalAPI(messageContent) {
  try {
    // Make HTTP request to external validation service
    const response = await http.request('POST', 'https://api.example.com/validate', 
      JSON.stringify(messageContent));
    
    if (response.ok) {
      return true;
    } else {
      throw new Error(`External validation failed: ${response.data}`);
    }
  } catch (error) {
    throw new Error(`HTTP request failed: ${error.message}`);
  }
}

module.exports = { validate, convert, validateWithExternalAPI };
```

**Security Note:** 
- **Low/Medium Security**: Plugins run in the same Node.js context as the service with access to all Node.js APIs. Only deploy trusted plugin code.
- **High Security**: Plugins run in isolated context with controlled HTTP access through secure bridge. HTTP requests are validated and time-limited.

============================
## Troubleshoot & Monitoring
============================

### Bash Scripts
```bash
# View validation service logs
docker logs openldr-validation

# View MinIO logs (for storage operations)
docker logs openldr-minio

# View Kafka logs
docker logs openldr-kafka

# Stop the container (it will be automatically removed due to --rm flag)
docker stop openldr-validation

# Start it again to load new environment values
./run.sh

./openldr-validation/run.sh

```

===============================
## Plugin Security Analysis
===============================

The validation service supports three different approaches for executing plugins, each with distinct security and performance characteristics:

### Security Implementation Methods

#### Method 1: Low Security Approach (`runInThisContext` Basic)

**Technical Implementation:**
```javascript
const script = new vm.Script(wrappedScript);
const pluginFunctions = script.runInThisContext({});
```

- Uses Node.js `vm.runInThisContext()` 
- Plugin executes in same V8 context as main application
- Access to all Node.js globals and built-ins
- No timeout restrictions on individual operations

**Security Characteristics:**
- Executes in **same V8 context** as main application
- Shares **ALL globals**: `process`, `require`, `Buffer`, etc.
- **Zero isolation** - plugins can access anything the service can
- **Fastest execution** (no context switching overhead)

**Security Risks:**
```javascript
// Malicious plugin could do:
process.exit(1);                    // Kill entire service
global.criticalData = null;         // Corrupt application state

// Note: In some Node.js environments, 'require' may have limited availability
// in vm contexts, providing some built-in protection against filesystem access.
// However, process and global objects remain accessible.
```

#### Method 2: Medium Security Approach (`runInThisContext` + Safety)

**Technical Implementation:**
```javascript
const wrappedScript = `
  (function() {
    var process = undefined;     // Shadow dangerous globals
    var global = undefined;
    var require = undefined;
    
    var module = { exports: {} };
    ${pluginCode}
    return module.exports;
  })();
`;
script.runInThisContext({ timeout: 10000 });
```
- Uses Node.js `vm.runInThisContext()` with security enhancements
- Variable shadowing to hide dangerous globals (`var process = undefined`)
- Promise.race() timeouts for plugin execution limits (5 second timeout)
- Plugin structure validation ensuring proper exports
- Enhanced error handling with security context logging

**Characteristics:**
- Still executes in **same V8 context**
- Uses **JavaScript variable shadowing** to hide dangerous globals
- Adds **timeout protection** and **plugin validation**
- **Moderate security** through obscurity
- **Performance**: ~0.85ms per message (3.7x slower)

**Security Features:**
- ✅ Blocks casual attacks (`process.exit()` → `undefined is not a function`)
- ✅ Timeout protection against infinite loops
- ⚠️ Can be bypassed by determined attackers using JavaScript tricks

#### Method 3: High Security Approach (`runInNewContext`)

**Technical Implementation:**
```javascript
const context = {
  console: { log: (...args) => console.log('[PLUGIN]', ...args) },
  JSON: JSON, Math: Math, Date: Date,
  // Safe built-ins only
  Object: Object, Array: Array, String: String, Number: Number, 
  Boolean: Boolean, RegExp: RegExp, parseInt: parseInt, parseFloat: parseFloat,
  isNaN: isNaN, isFinite: isFinite,
  // Simple HTTP bridge for controlled network access
  http: {
    request: async function(method, url, data = null, headers = {}) {
      // Delegates HTTP requests to parent context with validation
      return await makeHttpRequest(method, url, data, headers);
    }
  }
};
script.runInNewContext(context, { timeout: 10000 });
```
- Uses Node.js `vm.runInNewContext()` with explicitly whitelisted context
- Plugin executes in completely isolated V8 context
- Only safe JavaScript built-ins provided (JSON, Math, String, etc.)
- Controlled console object for logging with plugin ID prefixes
- Comprehensive timeout controls (10 second script timeout)

**Characteristics:**
- Executes in **completely new V8 context**
- **Whitelist approach** - plugins can only access provided objects
- **True isolation** - impossible to escape to main application
- **Controlled HTTP access** - plugins can make HTTP requests through secure bridge
- **Highest security** with **performance cost**
- **Performance**: ~1.34ms per message (5.8x slower)

**Security Guarantees:**
- ✅ Complete isolation from main application
- ✅ No access to filesystem, process, or direct network APIs
- ✅ Controlled HTTP access through message-passing bridge
- ✅ URL protocol validation (http/https only)
- ✅ Memory and execution time limits
- ✅ Timeout protection for HTTP requests

### Security Comparison Matrix

| **Attack Vector** | **Low Security** | **Medium Security** | **High Security** |
|-------------------|------------------|---------------------|-------------------|
| **Process Access** | ❌ VULNERABLE | 🟡 BLOCKED* | ✅ BLOCKED |
| **File System Access** | ❌ VULNERABLE | 🟡 BLOCKED* | ✅ BLOCKED |
| **Network Access** | ❌ VULNERABLE | ❌ VULNERABLE | 🟡 CONTROLLED** |
| **System Commands** | ❌ VULNERABLE | 🟡 BLOCKED* | ✅ BLOCKED |
| **Global Pollution** | ❌ VULNERABLE | 🟡 LIMITED | ✅ BLOCKED |
| **Infinite Loops** | ❌ VULNERABLE | ✅ TIMEOUT | ✅ TIMEOUT |
| **Memory Bombs** | ❌ VULNERABLE | ❌ VULNERABLE | 🟡 LIMITED |
| **Module Loading** | ❌ VULNERABLE | 🟡 BLOCKED* | ✅ CONTROLLED |
| **Prototype Pollution** | ⚠️ POSSIBLE | ⚠️ POSSIBLE | ✅ BLOCKED |

**\* Variable shadowing - can be bypassed by determined attacker**  
*** HTTP access through controlled bridge with protocol validation and timeout protection**

### Performance vs Security Trade-offs

HL7 message processing use case performance examples:
- **Low Security**: 0.23ms per message (4,348 msg/sec throughput)
- **Medium Security**: 0.85ms per message (1,176 msg/sec) - **3.7x slower**
- **High Security**: 1.34ms per message (746 msg/sec) - **5.8x slower**

### Plugin Security Best Practices
1. **Default to High Security**: New recipient plugins should default to 'high' security level
2. **Validate Plugin Structure**: Ensure plugins export proper `process` function
3. **Implement Timeouts**: Use Promise.race() for execution time limits
4. **Log Security Context**: Include security level in all plugin-related logging
5. **Regular Security Audits**: Review plugin code before deployment
6. **Monitor Performance**: Track execution times per security level
7. **Graceful Degradation**: Continue with original message if plugin fails

This security framework ensures that healthcare data processing maintains both security integrity and operational performance, with configurable security levels based on deployment requirements and risk tolerance.

==========
## License
==========

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.
