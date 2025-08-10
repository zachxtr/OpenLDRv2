# OpenLDR Entity Services

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

Main backend API service for the OpenLDR web UI - provides CRUD operations for system entities and OpenSearch integration for data querying and visualization.

**Overview**

The entity services serve as the primary backend API supporting the OpenLDR web interface. Manages facilities, data feeds, projects, use cases, and users through REST endpoints. Integrates with OpenSearch for data indexing, search, and dashboard functionality. Authentication and authorization are handled upstream via APISIX routing.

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
  - OpenSearch
  - APISIX (for routing and authentication)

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
- Expose port 3002
- Set up appropriate volume mounts based on mode

### Database Configuration
The service uses the following environment variables for database connection:
- `RUNNING_IN_CONTAINER=true` - Required when running in Docker
- `MYSQL_USER` - Defaults to 'admin' if not set
- `MYSQL_PASSWORD` - Defaults to 'admin' if not set
- `MYSQL_HOST` - Defaults to 'openldr-db' in container, 'localhost' otherwise

### MinIO Configuration
The entity services use MinIO credentials automatically configured during infrastructure initialization. Environment variables:
- `ENTITY_SERVICES_MINIO_ACCESS_KEY`: Access key for entity services MinIO user
- `ENTITY_SERVICES_MINIO_SECRET_KEY`: Secret key for entity services MinIO user

============================
## API Documentation & Usage
============================



===============================
## Monitoring & Troubleshooting
===============================


### Bash scripts for logs & testing

```bash
# View logs
docker logs openldr-entity-services

# Direct service testing (bypass APISIX)
curl localhost:3002/facility

# Test OpenSearch integration
curl localhost:3002/openSearch/health

```

==========
## License
==========

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.

