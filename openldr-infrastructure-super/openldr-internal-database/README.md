# @openldr/database

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

OpenLDR Database Layer - A hosted database and shared interface used by OpenLDR microservices.

## Overview

This project provides the database models and utilities used across OpenLDR microservices. It is designed to be built alongside microservices rather than as a traditional npm package. This approach ensures consistent database interactions while maintaining tight version control between services and the database layer.

## Architecture

The database layer is:
- Built directly into each microservice during Docker builds
- Linked locally during development using `npm link`
- Not published as a standalone npm package
- Shared via direct source code integration

This design choice ensures:
- Version consistency across all services
- Direct access to database model updates
- Simplified deployment process
- Tight integration with infrastructure components

## Installation

There are two ways to use this package:

### 1. Local Development (using npm link)
```bash
# In the internal database directory
npm link

# In your microservice directory
npm link @openldr/database
```

### 2. Docker Build
When building microservices in Docker, ensure your Dockerfile includes:
```dockerfile
# Copy both the service and database package using the toplevel root directory
COPY openldr-microservices-super/openldr-your-service/. .
COPY openldr-infrastructure-super/openldr-internal-database /database

# Install database package first
WORKDIR /database
RUN npm install
RUN npm link

# Install service dependencies
WORKDIR /app
RUN npm link @openldr/database
RUN npm install
```

Note: Docker builds must be run from the root context where both the microservice and infrastructure code are available. This is typically handled by the service's `run.sh` script, which ensures the build is executed from the correct context.

## Model Updates

When updating database models, you'll need to:

```bash
# from the root of the openldr-infrastructure-super folder:
docker compose --env-file .env -f openldr-internal-database/docker-compose.yml down -v # this removes all data
docker compose --env-file .env -f openldr-internal-database/docker-compose.yml up -d 

# Re-init and add test data
./openldr-internal-database/init.sh
```

**Important Notes:**
- Remember to rebuild and restart any microservices that use the updated models
- Test migrations both up and down to ensure they're reversible
- Consider data preservation when making schema changes
- Document significant model changes in comments


## Shared Schemas

The database layer also provides shared schemas that define common data structures used across OpenLDR microservices. These schemas ensure consistency in data handling and message formats throughout the system.

## Usage

```javascript

const { sequelize, models, schemas } = require('@openldr/database');

// Initialize database and start Kafka consumer
sequelize.authenticate()
  .then(() => {
    
    // Do stuff
    
  });

// Access schemas
const { generateMessageMetadata } = schemas.messageMetadata;

// Access models
const { FacilityModel, DataFeedModel } = models;

// Use models
async function example() {
    const facility = await FacilityModel.findByPk(facilityId);
}
```

## Database Configuration

### Environment Configuration
All configuration values are managed through the OpenLDR Infrastructure Super project's global environment file ".env"

### Initialization Process
The `init.sh` script handles the complete database setup:

1. **Environment Loading**
   - Sources variables from infrastructure `.env` file
   - Validates required configuration

2. **Dependencies Setup**
   - Installs npm packages
   - Creates global symlink for `@openldr/database`

3. **Database Readiness**
   - Waits for MySQL container to be available
   - Verifies connection and query capability
   - Ensures proper port configuration

4. **Schema Initialization**
   - Synchronizes database models
   - Creates tables if they don't exist
   - Preserves existing data during updates

5. **Test Data Creation**
   - Creates a test facility and data feed from global .evn
   - Sets up dev users
   - Initializes required metadata

### Verification Commands
```bash
# Check tables
docker exec -it openldr-db mysql -uadmin -padmin openldr -e "SHOW TABLES;"

# Check specific table structure
docker exec -it openldr-db mysql -uadmin -padmin openldr -e "DESCRIBE Facility;"

# View all facilities
docker exec openldr-db mysql -uadmin -padmin openldr -e "SELECT * FROM Facility;"

docker exec openldr-db mysql -uadmin -padmin openldr -e "SELECT * FROM Plugin WHERE pluginId='7f8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c33';"

"
```

### Important Notes
- The initialization script is idempotent and can be run multiple times safely
- Database connections are configured for both container and local development environments
- Connection pooling is optimized for microservice access patterns
- Schema changes should be managed through migrations after initial setup

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.