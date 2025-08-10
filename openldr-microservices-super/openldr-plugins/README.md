# OpenLDR Plugins Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

Plugin management service - handles uploading, validation, and management of schema validation, mapper, and recipient plugins for the OpenLDR processing pipeline.

**Overview**

The plugins service provides centralized management for all OpenLDR processing plugins. Handles plugin upload, validation, storage in MinIO, and configuration for data feeds. Supports three plugin types: schema validation, terminology mapping, and recipient processing.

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
- Expose port 3003
- Set up appropriate volume mounts based on mode

### Database Configuration
The service uses the following environment variables for database connection:
- `RUNNING_IN_CONTAINER=true` - Required when running in Docker
- `MYSQL_USER` - Defaults to 'admin' if not set
- `MYSQL_PASSWORD` - Defaults to 'admin' if not set
- `MYSQL_HOST` - Defaults to 'openldr-db' in container, 'localhost' otherwise

### MinIO Configuration
The plugins service uses MinIO credentials automatically configured during infrastructure initialization. Environment variables:
- `PLUGINS_MINIO_ACCESS_KEY`: Access key for plugins service MinIO user
- `PLUGINS_MINIO_SECRET_KEY`: Secret key for plugins service MinIO user

**Note:** These credentials are automatically generated and configured by the MinIO initialization script in the infrastructure setup. Do not manually set these values; they should be managed through the infrastructure deployment process.

============================
## API Documentation & Usage
============================

### Plugin Management API

**Upload Plugin:**
```bash
curl -X POST http://localhost:3003/plugins/upload \
  -F "plugin=@schema-validation.js" \
  -F "pluginType=schema" \
  -F "facilityId=facility-123"
```

**List Plugins:**
```bash
curl http://localhost:3003/plugins/list?facilityId=facility-123
```

### Plugin Types

1. **Schema Validation** - A javascript file that handles validation and convertion of raw message data to normalized json
2. **Mapper** - Terminology mapping json file created by the openldr-terminology-mapping microservice that is a keyvalue look-up for code translations
3. **Recipient** - A javascript file that handles external system integration and storage

### Plugin Interface

The javascript plugins must export appropriate functions:

```javascript
// schema
module.exports = {
  validate,
  convert
}; 


// recipient
// TBD
// module.exports = {
//   dbMapping,
//   processMessage
// };

```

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
docker logs openldr-plugins

# Test plugin upload
curl localhost:3003/plugins/health
```

==========
## License
==========

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.

