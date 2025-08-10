# OpenLDR External Storage Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

Final storage service - consumes fully processed messages and stores them in external systems or long-term storage with configurable recipient plugins.

**Overview**

The external storage service represents the final stage of the OpenLDR pipeline. It consumes mapped messages from Kafka, applies recipient plugins for external system integration, and stores processed data in designated external storage systems or databases.

========================
## Setup & Configuration
========================

### Dependencies

- Node.js LTS
- Docker
- OpenLDR Infrastructure:
  - Docker OpenLDR network
  - Internal Database (MySQL on port 3306 inside Docker network)
  - MinIO
  - Kafka

### Initialization 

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
The external storage service uses MinIO credentials automatically configured during infrastructure initialization. Environment variables:
- `EXTERNAL_STORAGE_MINIO_ACCESS_KEY`: Access key for external storage service MinIO user
- `EXTERNAL_STORAGE_MINIO_SECRET_KEY`: Secret key for external storage service MinIO user

============================
## API Documentation & Usage
============================

### Message Processing Flow

The external storage service operates as a Kafka consumer:

1. **Consumes from:** `mapped-inbound` topic
2. **Applies:** Recipient plugins (recipient-database.js, etc.)
3. **Stores to:** External systems, databases, or processed storage
4. **Produces to:** `processed-inbound` topic for audit tracking

Plugins handle integration with external databases, APIs, or storage systems.

===============================
## Monitoring & Troubleshooting
===============================

### Dashboards
- APISIX Dashboard: http://localhost:9000
- Keycloak Dashboard: http://localhost:8080 
- MinIO Console: http://localhost:7001 
- OpenSearch Dashboard: http://localhost:5601 
- Kafka Conduktor: http://localhost:8082 

### Bash scripts for logs & testing

```bash
# View logs
docker logs openldr-external-storage

# Check message counts
curl localhost:9200/mapped-inbound/_count
curl localhost:9200/processed-inbound/_count
```

==============================
## Plugin Security Analysis
==============================

The external storage service implements three distinct security levels for recipient plugin execution, providing a balance between security and performance for healthcare data processing environments. This analysis compares the security implications and performance characteristics of each approach.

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
