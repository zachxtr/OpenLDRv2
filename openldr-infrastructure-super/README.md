# OpenLDR Infrastructure Super Project

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

This openldr-infrastructure-super project orchestrates all the infrastructure components required for the OpenLDR Data Collection & Management platform. It manages multiple open source components using Docker and Docker Compose.


## Table of Contents

- [Project Structure](#project-structure)
- [Infrastructure Overview](#infrastructure-overview)
- [Prerequisites](#prerequisites)
- [Running the Infrastructure](#running-the-infrastructure)
- [Infrastructure Components & Dependencies](#infrastructure-components--dependencies)
- [Troubleshooting & Monitoring](#troubleshooting--monitoring)
- [Porting to Your Repository](#porting-to-your-repository)
- [License](#license)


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
│   ├── init-all.sh     # Applies custome configs to infrastructure (run once after first start) 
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
├── openldr-web/                  # Frontend application (run after microservices are running)
│   ├── .react-router             # React Router configuration directory
│   ├── app/                      # Main application code
│   ├── public/                   # Static assets and public files
│   ├── react-router.config.ts    # React Router configuration
│   ├── tailwind.config.ts        # Tailwind CSS configuration
│   ├── tsconfig.json             # TypeScript configuration
│   ├── vite.config.ts            # Vite build tool configuration    
│   └── README.md               # Global Web UI documentation
│
└── openldr-lab-data/              # Central Lab Data Repository
    ├── openldr-lab-data-db/       # PostgreSQL database with JSON support for lab data analytics 
    ├── openldr-lab-data-api/      # RESTful API for data access
    ├── .env.template              # Environment configuration template
    ├── start.sh                   # Start database and API services
    ├── stop.sh                    # Stop services
    └── README.md               # Global Lab Data documentation

```

> **IMPORTANT: FIRST SETUP STEPS**: 1) Pull source code and initialize submodules in both super projects (see Running the Infrastructure below) 2) Run `setup.sh` from the infrastructure project to create and confingure env files to environment,  3)  Run `init-all.sh` once to initially start and apply custom config values to the infrastructure components

> to run the Web UI the KEYCLOAK_HOSTNAME=[MustBeIP] Important value that is used by APISIX and other microservices to connect to Keycloak

## Infrastructure Overview

The project consists of 6 infrastructure components (git submodules).  Each of these projects represents a logical service of the infrastructure - another way to think of each of these projects is they represent a server in a data center runing on a Docker network.

- `openldr-apisix`: API Gateway service
- `openldr-internal-database`: Database models and service plus dataset schemas
- `openldr-keycloak`: Authentication service
- `openldr-kafka`: Message broker service
- `openldr-minio`: Object storage service (persists all message data)
- `openldr-opensearch`: Search and analyitics service
- `openldr-redis`: Caching service


## Prerequisites

### System Resources
- Minimum 16GB RAM
- Minimum 8 core processor 
- 20GB free disk space
- Virtualization enabled in BIOS (for Windows/macOS)

### Operating System
- Windows 10/11 with WSL2 (Windows Subsystem for Linux)
- Linux (Ubuntu 20.04 LTS or later recommended)
- macOS 10.15 or later

### Software Requirements
- Docker Desktop/Engine
- Docker Compose
- Git
- Bash shell
- WSL2 (if using Windows)


## Running the Infrastructure

```bash
# Clone and initialize
git clone <repository-url>
cd openldr-infrastructure-super
# Make sure .gitmodules url links are correct!
git submodule update --init --recursive

# Run first setup steps 
./setup.sh
./start.sh
# NOTE: Wait until all services are up (keycloak can take a few mins)
./init-all.sh
# Check log files in the openldr-infrastructure-super folder 
# When ready to stop services run
./stop.sh
# From this point forward start and stop services as needed...
./start.sh
```

### Environment Variables

The project uses centralized `.env` files for configuration. 

**Note**: The `setup.sh` and `init-all.sh` scripts create default credentials for initial setup and testing only. Change them in production!

### Log Files
The infrastructure project generates logs when sripts are run:

- Location: `YYYYMMDD_HHMMSS_infrastructure_xxx.log` in the project root
- Format: Timestamped entries with log levels (INFO, WARNING, ERROR)
- Provies a time sequential log of what happed to the infrastructure 
- The system automatically maintains the 10 most recent log files

### Resource Limits
The infrastructure services have resource limits configured to work in dev environments or on a system with limited CPU/RAM. These limits are defined in the `.env` file and can be adjusted based on your system's capabilities.  It should be noted that the internal system database has no limits set as it is a light service and consumes based on usage from the other components. 

Use the setup.sh script to adjust these values in the `.env` file or manually adjust if you have different system resources available.


## Infrastructure Components  & Dependencies
The running infrastructure consists of 16 docker containers representing the 6 infrastructure components. 

Once all containers are running, you can administer and access the 6 services at:
- APISIX Dashboard: http://localhost:9000
- Keycloak Dashboard: http://localhost:8080
- MinIO Console: http://localhost:7001
- OpenSearch Dashboard: http://localhost:5601
- Kafka Conduktor: http://localhost:8082
- Redis Insight: http://localhost:5540

Following is a list of these infrastructure services in order of dependency including the important global details about each.  Further details for each service can be found in their respective submodule README.md file.

### 1. Internal Database (MySQL)
- Database for the OpenLDR Data Collection & Management platform 
- Requried by other infrastructure/microservices 
- Stores system and user data *NO ELECTRONIC LAB RESULTS*
- Provides a shared dataset schemas, data models, and DB connection via @openldr/database linked package at runtime 

### 2. Keycloak
- Authentication service for users and clients (data feeds)
- Depends on internal database for metadata
- Required by APISIX for authentication
- Required by MinIO for user management

### 3. APISIX
- API Gateway
- Depends on Keycloak for authentication
- Depends on internal database for metadata
- Routes traffic to other services

**Note**: Changes made through the dashboard are persistent and will override configurations from the init.sh script. For repeatable deployments, it's recommended to update the init.sh script with any critical configuration changes.

### 4. MinIO
- Object Storage for message data *INCLUDES PHI OF ELECTRONIC LAB RESULTS*
- Depends on Keycloak for authentication
- Depends on internal database for metadata
- Used by other services for file storage

### 5. OpenSearch
- Search Engine and large volume message metadata storage
- Depends on internal database for schema
- Supports Web UI with displayed information 

### 6. Kafka
- Message Broker for event driven processing
- Depends on OpenSearch for metadata indexing and search
- Depends on internal database for schema
- Used for resilient event streaming between services to process data

### 7. Redis
- Available for caching needs


## Troubleshooting & Monitoring

```bash
# from the root of the openldr-infrastructure-super folder:
docker compose --env-file .env -f openldr-kafka/docker-compose.yml down
docker compose --env-file .env -f openldr-kafka/docker-compose.yml up -d 

# run the init for an infrastructure component
./openldr-internal-database/init.sh

# Check status of all the containers and write to a temp.log for each reading... 
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | tee -a temp.log

# View global  logs
cat $(ls -t *.log | head -1)
```

For submodule issues as part of git code:
- Ensure all submodules are initialized
- Check submodule URLs in `.gitmodules`
- Verify Git credentials for submodule access

If services fail to start, check:
- Docker daemon is running
- Required ports are available
- Sufficient system resources
- Environment variables are set correctly


## Porting to Your Repository

1. Create new repositories for each openldr-project in your Git hosting platform
2. For the 2 super projects, update the `.gitmodules` file with new repository URLs:
```ini
[submodule "openldr-internal-database"]
    path = openldr-internal-database
    url = https://github.com/your-org/openldr-internal-database.git
# ... repeat for other projects
```

3. Sync and update submodules:
```bash
git submodule sync
git submodule update --init --recursive
```

4. Push code to new repositories:
```bash
git submodule foreach 'git remote set-url origin <new-repository-url>'
git submodule foreach 'git push origin main'
```

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.





