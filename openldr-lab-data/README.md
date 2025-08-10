# OpenLDR Lab Data - Central Reporting Database

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

This openldr-lab-data project provides a simple database system designed to receive processed laboratory results data from the OpenLDR external-storage microservice via recipient plugins. It serves as a central repository for lab data that can be queried for public health surveillance and epidemiological analysis.

## Table of Contents

- [Project Structure](#project-structure)
- [Overview](#overview)
- [Network Architecture](#network-architecture)
- [Running the System](#running-the-system)
- [Components & Architecture](#components--architecture)
- [Integration](#integration)
- [Troubleshooting & Monitoring](#troubleshooting--monitoring)

## Project Structure

```
openldr/
├── openldr-infrastructure-super/   # Infrastructure components
│   ├── openldr-apisix/             # API Gateway service
│   ├── openldr-minio/              # Object storage service
│   ├── openldr-kafka/              # Message broker service
│   ├── openldr-keycloak/           # Identity and access management service
│   ├── openldr-internal-database/  # Internal database service
│   ├── openldr-opensearch/         # Search and metadata storage service
│   ├── openldr-redis/              # Caching service
│   ├── .gitmodules                 # Git submodules configuration
│   ├── setup.sh        # Creates and defines env files to the environment (run first)
│   ├── init-all.sh     # Applies custom configs to infrastructure (run once after first start) 
│   ├── reset.sh        # Resets infrastructure components and REMOVES ALL DATA
│   ├── start.sh        # Starts infrastructure components
│   ├── stop.sh         # Stops infrastructure components
│   ├── .env.template   # Infrastructure environment variables (used by scripts and docker files)
│   └── README.md       # Global infrastructure documentation
│
├── openldr-microservices-super/    # Custom Microservices (run after infrastructure is up)
│   ├── openldr-data-processing/    # Data processing microservice
│   ├── openldr-entity-services/    # Entity services microservice (CRUD for Web UI)
│   ├── openldr-external-storage/   # External storage microservice
│   ├── openldr-mapper/             # Mapper microservice
│   ├── openldr-notifications/      # *FUTURE* Notification service
│   ├── openldr-plugins/            # Plugin management
│   ├── openldr-terminology-mapping/ # Terminology mapping service
│   ├── openldr-validation/         # Validation microservice
│   ├── .gitmodules                 # Git submodules configuration
│   ├── .env.template   # Microservices environment variables (used by scripts and docker files)
│   ├── run-all.sh      # Runs all microservices
│   ├── stop.sh         # Stops all microservices
│   └── README.md       # Global microservices documentation
│
├── openldr-web/                    # Frontend application (run after microservices are running)
│   ├── .react-router              # React Router configuration directory
│   ├── app/                       # Main application code
│   ├── public/                   # Static assets and public files
│   ├── react-router.config.ts    # React Router configuration
│   ├── tailwind.config.ts        # Tailwind CSS configuration
│   ├── tsconfig.json            # TypeScript configuration
│   ├── vite.config.ts           # Vite build tool configuration    
│   └── README.md               # Global Web UI documentation
│
└── openldr-lab-data/              # Central Lab Data Repository (THIS PROJECT)
    ├── openldr-lab-data-db/       # PostgreSQL database with JSON support for lab data analytics 
    │   ├── docker-compose.yml     # Database container configuration
    │   └── init/                  # Database initialization scripts
    ├── openldr-lab-data-api/      # RESTful API for data access
    │   ├── src/                   # API source code
    │   │   ├── routes/            # API endpoint definitions
    │   │   ├── services/          # Business logic and database services
    │   │   └── middleware/        # Request/response middleware
    │   ├── docker-compose.yml     # API container configuration
    │   └── package.json           # Node.js dependencies
    ├── .env.template              # Environment configuration template
    ├── start.sh                   # Start database and API services
    ├── stop.sh                    # Stop services
    └── README.md                 # Global Lab Data documentation 
```

## Overview

The OpenLDR Lab Data system is a simple data persistence store that receives processed laboratory data from the OpenLDR external-storage microservice. The system focuses on three primary entities:

### Laboratory Requests
- **Purpose**: Track laboratory test requests and their processing status
- **Key Data**: Request identification, patient demographics (de-identified), test information, facility details, and timestamps
- **Implementation**: See `openldr-lab-data-api/src/routes/requests.js` for API endpoints

### Laboratory Results
- **Purpose**: Store processed and validated laboratory test results
- **Key Data**: Result values, reference ranges, test methodology, quality indicators, and validation status
- **Implementation**: See `openldr-lab-data-api/src/routes/results.js` for API endpoints

### Patients
- **Purpose**: Store de-identified patient demographic information
- **Key Data**: Patient identifiers, demographics, and facility associations
- **Implementation**: See `openldr-lab-data-api/src/routes/patients.js` for API endpoints

### Data Flow
```
OpenLDR External Storage → Recipient Plugin → Lab Data API
                                                    ↓
Public Health Users ← Lab Data API ← PostgreSQL Database
```

### API Design Philosophy
The Lab Data API implements **idempotent operations** for all POST endpoints to ensure data processing resilience. Instead of returning `409 Conflict` errors for duplicate records, the API returns existing data with `200 OK` status and a `duplicate: true` flag. This design:

- **Enables ELT resilience** - Processing continues despite duplicate submissions
- **Simplifies integration** - Recipient plugins don't need complex error handling  
- **Follows data pipeline best practices** - Standard approach for ELT systems
- **Maintains data integrity** - No duplicate records are created

For detailed API documentation, see `openldr-lab-data-api/README.md`.

## Network Architecture

The OpenLDR Lab Data system runs on the unified `openldr-network` alongside the infrastructure and microservices for seamless integration:

### Network Connectivity:
- **Internal Communication**: Database and API communicate within the `openldr-network`
- **External Access**: API is exposed on host port 3009 for external connections
- **Service Discovery**: Container names work as hostnames (e.g., `openldr-lab-data-api:3009`)

### Prerequisites:
- **Infrastructure Running**: The OpenLDR infrastructure must be started first to create the `openldr-network`
- **Network Availability**: The lab data system will fail to start if the network is not available

## Running the System

### Prerequisites
- Docker and Docker Compose
- Network connectivity to OpenLDR infrastructure
- Minimum 16GB RAM
- 100GB+ SSD storage

### Basic Setup
```bash
# Clone and navigate to the project
cd openldr-lab-data

# Review and configure environment variables
.env.template

# Run setup to configure to the environment 
./setup.sh

# Start database and API services
./start.sh

# Verify services are running
docker ps
curl http://localhost:3009/api/health

# When ready to stop
./stop.sh

# Ability to remove all data and reset for development and testing
./reset.sh
```

### Environment Configuration
Key environment variables in `.env.template` for review

## Components & Architecture

### Core Components

1. **PostgreSQL Database with JSON Support**
   - **Location**: `openldr-lab-data-db/`
   - **Features**: JSONB data type for flexible lab data storage, time-series optimization, built-in indexing
   - **Configuration**: See `openldr-lab-data-db/docker-compose.yml`

2. **RESTful API Layer**
   - **Location**: `openldr-lab-data-api/src/`
   - **Features**: CRUD operations, authentication, rate limiting, comprehensive query endpoints
   - **Configuration**: See `openldr-lab-data-api/docker-compose.yml`

### Database Schema
The database schema uses a hybrid approach with core indexed fields for performance and JSONB fields for flexible data storage. See the actual schema implementation in:
- `openldr-lab-data-db/init/` - Database initialization scripts

### API Endpoints
The API provides comprehensive endpoints for lab data management and epidemiological analysis. See the actual endpoint implementations in:
- `openldr-lab-data-api/src/routes/requests.js` - Laboratory request endpoints
- `openldr-lab-data-api/src/routes/results.js` - Laboratory result endpoints  
- `openldr-lab-data-api/src/routes/patients.js` - Patient management endpoints
- `openldr-lab-data-api/src/routes/query.js` - Advanced query and analysis endpoints

## Integration

### Recipient Plugin Integration
The external-storage microservice will use recipient plugins to write data to this database via the API endpoints. The API supports:

- **Standard CRUD Operations**: Create, read, update, delete for all entities
- **Bulk Operations**: Efficient batch processing for high-volume data
- **Advanced Queries**: Epidemiological analysis, filtering, and aggregation
- **Data Validation**: Input validation and error handling

### Connection Examples
```bash
# Health check
curl http://localhost:3009/api/health

# Create a lab request
curl -X POST http://localhost:3009/api/requests \
  -H "Content-Type: application/json" \
  -d '{"request_id": "REQ123", "facility_code": "ZLB-USA", ...}'

# Query lab results
curl "http://localhost:3009/api/query/results?facility_code=ZLB-USA&date_from=2024-01-01"
```

For API details, see the individual route files in `openldr-lab-data-api/src/routes/`.

## Troubleshooting & Monitoring

### Health Checks
```bash
# Check service status
docker ps

# Monitor API health
curl http://localhost:3009/api/health

# Database connectivity
docker exec openldr-lab-data-db psql -U lab_data_user -d openldr_lab_data -c "SELECT version();"

# View recent logs
docker logs openldr-lab-data-db
docker logs openldr-lab-data-api

# Add sample test data to verify the system
./examples/tests/run-test-data.sh

# Test API endpoints with sample data
curl http://localhost:3009/api/patients
curl http://localhost:3009/api/requests
curl http://localhost:3009/api/results

# Counts
curl http://localhost:3009/api/patients?limit=0
curl http://localhost:3009/api/requests?limit=0
curl http://localhost:3009/api/results?limit=0
```

### Log Files
- Location: `YYYYMMDD_HHMMSS_lab_data_xxx.log` in the project root
- Format: Timestamped entries with log levels (INFO, WARNING, ERROR)
- Provides a time sequential log of system operations
- Automatic maintenance of the 10 most recent log files

---

**Note**: This project is designed specifically for public health surveillance and epidemiological analysis. It handles sensitive health information and must be deployed in compliance with applicable health data protection regulations.

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details. 