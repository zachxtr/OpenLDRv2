# OpenLDR Mapper Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

Terminology mapping service - applies mapper plugins to transform local codes to standardized medical terminologies (LOINC, SNOMED-CT) using OCL integration.

**Overview**

The mapper service consumes validated JSON messages from Kafka, applies configurable terminology mapping plugins, and outputs mapped messages with standardized medical codes. Integrates with OpenConceptLab (OCL) for terminology management and mapping validation.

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
The mapper service uses MinIO credentials automatically configured during infrastructure initialization. Environment variables:
- `MAPPER_MINIO_ACCESS_KEY`: Access key for mapper service MinIO user
- `MAPPER_MINIO_SECRET_KEY`: Secret key for mapper service MinIO user

**Note:** These credentials are automatically generated and configured by the MinIO initialization script in the infrastructure setup. Do not manually set these values; they should be managed through the infrastructure deployment process.

============================
## API Documentation & Usage
============================

### Message Processing Flow

The mapper service operates as a Kafka consumer/producer:

1. **Consumes from:** `validated-inbound` topic
2. **Applies:** Terminology mapping plugins (terminology-mapping-zlab.json, etc.)
3. **Produces to:** `mapped-inbound` topic
4. **Output format:** JSON with _mappings object containing standardized codes


Plugins transform local codes (e.g., ZLB_MALARIA_001) to standard terminologies (LOINC, SNOMED-CT).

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
docker logs openldr-mapper

# Check message counts
curl localhost:9200/validated-inbound/_count
curl localhost:9200/mapped-inbound/_count
```

==========
## License
==========

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.
