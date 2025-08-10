# OpenLDR Microservices Super Project

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

This openldr-microservices-super project contains all of the back end microservices for the OpenLDR Data Collection & Management platform using Docker and Docker Compose.


## Table of Contents

- [Project Structure](#project-structure)
- [Microservices Overview](#microservices-overview)
- [Prerequisites](#prerequisites)
- [Running the Microservices](#running-the-microservices)
- [Microservices Functionality & Dependencies](#microservices-functionality--dependencies)
- [Troubleshooting & Monitoring](#troubleshooting--monitoring)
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
│   ├── openldr-opensearch/         # Search and analytics service
│   ├── openldr-redis/              # Caching service
│   ├── .gitmodules                 # Git submodules configuration
│   ├── setup.sh        # Creates and defines env files to the environment (run first)
│   ├── init-all.sh     # Applies custome configs to infrastructure (run once after first start) 
│   ├── reset.sh        # Resets infrastructure components and REMOVES ALL DATA
│   ├── start.sh        # Starts infrastructure components
│   ├── stop.sh         # Stops infrastructure components
│   ├── .env.template   # Infrastructure environment variables (used by scripts and docker files)
│   └── README.md       # Global Infrastructure documentation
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
│   └── README.md       # Global Microservices documentation
│
├── openldr-web/                  # Frontend application (run after microservices are running)
│   ├── .react-router             # React Router configuration directory
│   ├── app/                      # Main application code
│   ├── public/                   # Static assets and public files
│   ├── react-router.config.ts    # React Router configuration
│   ├── tailwind.config.ts        # Tailwind CSS configuration
│   ├── tsconfig.json             # TypeScript configuration
│   ├── vite.config.ts            # Vite build tool configuration    
│   └── README.md
│
└── openldr-lab-data/              # Central Lab Data Repository
    ├── openldr-lab-data-db/       # PostgreSQL database with JSON support for lab data analytics 
    ├── openldr-lab-data-api/      # RESTful API for data access
    ├── .env.template              # Environment configuration template
    ├── start.sh                   # Start database and API services
    ├── stop.sh                    # Stop services
    └── README.md   
```

> **IMPORTANT**: See the openldr-infrastructure-super/README.md file first to understand lower software layers

## Microservices Overview

This project consists of 8 microservices (git submodules). Each represents a specific service in the OpenLDR backend.  Each microservice runs in a docker container on the Docker network.

### Message Processing Chain
- `openldr-data-processing`: Receives and stores message data
- `openldr-validation`: Validates data against plugin schemas
- `openldr-mapper`: Translates validated data with mapper plugins to industry codesets
- `openldr-external-storage`: Saves messages to external data storage (OpenLDR Central Repo)

### Supporting Services
- `openldr-terminology-mapping`: Handles terminology standardization via OCL
- `openldr-entity-services`: CRUD services and business logic for core entities
- `openldr-plugins`: Plugin management for schema, mapper, and recipient files
- `openldr-notifications`: Framework to handles system notifications as defined and implemented 


## Prerequisites

- OpenLDR Infrastructure Super project running
- Docker Desktop/Engine
- Docker Compose
- Git
- Bash shell
- Node.js LTS


## Running the Microservices

```bash
# Clone and initialize
git clone <repository-url>
cd openldr-microservices-super
# Make sure .gitmodules url links are correct!
git submodule update --init --recursive

# Run all microservices with interactive mode selection
./run-all.sh

# Or specify mode directly
./run-all.sh testing      # Detached with live reload (recommended for development)
./run-all.sh production   # Detached, optimized for production

# Or run individual services in development mode
cd <microservice-name>
./run.sh
```

> **IMPORTANT**: The global `run-all.sh` script:
> - Runs microservices in the correct dependency order
> - Verifies infrastructure services are running
> - Provides detailed logging of the startup process
> - Supports both interactive and command-line mode selection


## Microservices Functionality & Dependencies

The running microservices backend consists of 8 docker containers representing the 8 microservices.  

### Shared openldr-internal-database virtual package

All microservices access the database using a shared data access layer interface, the @openldr/database package, from the infrastructure super project.  Details can be found in openldr-infrastructure-super/openldr-internal-database readme file.

### Important Project Relationships with Entities and Datasets

projects and use case entites allow the system and users to organize data feeds into real world operations.

- **Project**  
  Identifies the project being worked on and the overarching dataset to be processed.  
  _Examples: Electronic Lab Reporting (ELR), Electronic Case Reporting (eCR), NwHIN (Nationwide Health Information Network), etc._

- **UseCase**  
  Identifies the message format and how it should be consumed.  
  _Examples: Manual Data Entry, OpenLDRv1JSON, HL72.x, FHIRLabResult, BatchCSV, etc._

- **Facility**  
  Identifies the organization that is the source of the data (legally responsible for the data).  
  _Examples: "Z Laboratory", "Hospital Z", etc._

- **DataFeed**  
  Identifies the data pipeline or channel between the sender and the recipient that processes the messages.  
  Each DataFeed is associated with a specific Facility, Project, and UseCase.  
  _Note: Data Feeds must be authenticated for secure connection to the network._

- **dataKey**  
  Provides data lineage as messages move through processing stages.  
  _Examples: raw, validated, mapped, processed, etc._

- **message-metadata**  
  A JSON schema that is attached to message object to control processing as it moves through the system.  
  _Structure example:_

  ```json
  {
      "Environment": "[process.env.HOST_ENVIRONMENT]",
      "FileName": "fileName", // full object path for the file 
      "Size": "messageSize", // Size of the message in bytes (calculated internally) 
      "MessageDateTime": "messageDateTime", // Datetime message was received by the system
      "MessageId": "messageId", // Generated unique Id for the messages that is given back to the sender
      "Senders": "dataFeedName", // Name of the datafeed
      "Project": "project", // Name of the Project for which the data feed is assicated
      "UseCase": "useCase", // Name of the Use Case for which the data feed is assicated
      "Recipients": "recipients", // Intended destination in our case OpenLDRv2 database
      "UserId": "userId", // User ID if applicable (optional)
      "Status": "status", // the current dataKey or state of the data (raw, validated, mapped, processed) 
      "MessageContentType": "messageContentType", // MIME content type of the message (e.g., 'application/hl7-v2', 'application/json')
      "FileFormat": "fileFormat" // File extension for the current processing stage (e.g., '.hl7', '.xml', '.json')
  }
  ```

- **Plugin System**  
  Dynamic processing templates stored in MinIO that enable flexible message processing. Three coordinated plugin types:

  - **Schema Plugins** (`schema-validation.js`): Validate raw messages and convert to standardized JSON format
  - **Mapper Plugins** (`terminology-mapping.json`): OCL terminology mappings that enhance JSON with `_mappings` object containing concept definitions and standard code mappings
  - **Recipient Plugins** (`recipient-database.js`): Database schemas and insertion logic for external storage with HTTP API integration capabilities

  _Coordination: Schema creates structured JSON → Mapper enhances with OCL mappings → Recipient uses both original and mapped codes_

### MinIO-kakfa-Opensearch Prefix Correlation for Message Processing

The system uses a consistent relationship path structure between  MinIO, kafka, and Opensearch:

- **MinIO Object Path**: `{facilityId}(bucket)/{dataKey}/{dataFeedId}/{objecName.json}`
- **Kafka Message Key**: `{facilityId}/{dataKey}/{dataFeedId}/{objecName.json}`
- **Opensearch Indexes**: raw-inbound, validated-inbound, mapped-inbound, processed-inbound

This correlation ensures:
- Messages are properly saved to facility specific buckets and orgaized in dataKey and data feed folders
- Each message maintains its processing history via the dataKey providing true data liniage (raw/validated/mapper) of the message data
- Easy tracking of message processing status

Example:

```bash
Kafka Key: "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d/raw/550e8400-e29b-41d4-a716-446655440000/6764083f-f1a0-4680-8c45-4732ff45cfda.json"
MinIO Path: "raw/550e8400-e29b-41d4-a716-446655440000/6764083f-f1a0-4680-8c45-4732ff45cfda.json" for bucket "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d"

```

### Message Processing Chain Flow

The message processing chain follows a sequential flow where each service processes and passes data to the next:

API Call → Data Processing Service → MinIO → Kafka → Validation Service → MinIO → Kafka → Mapper Service → MinIO → Kafka → External Storage Service → Recipient Database

1. **Data Processing Service** 
   - Receives raw messages API POST
   - Authenticates message sender (i.e. the data feed)
   - Stores raw messages in MinIO
   - MinIO publishes message metadata to Kafka (writes to Opensearch) to be picked up by next service

2. **Validation Service**
   - Consumes raw messages from Kafka
   - Validates against associated data feed schema plugin 
   - Stores validated messages in MinIO
   - MinIO publishes message metadata to Kafka (writes to Opensearch) to be picked up by next service

3. **Mapper Service**
   - Consumes validated messages from Kafka
   - Transforms data according to associated data feed mapper plugin (created from OCL mapping rules)
   - Stores mapped messages in MinIO
   - MinIO publishes message metadata to Kafka (writes to Opensearch) to be picked up by next service

4. **External Storage Service**
   - Consumes mapped messages from Kafka
   - Sends message to external storage location using the associated data feed recipient plugin
   - Recipient plugins can integrate with external APIs, databases, or storage systems
   - Stores processed messages in MinIO including metadata enrichment and processing results 
   - MinIO publishes message metadata to Kafka (writes to Opensearch) for complete data lineage

Each step on the message processing chain produces a data lineage record in Opensearch for monitoring and review via the Web UI.

## Modular Schema/Mapper/Recipient Plugins & Integration with OCL & Recipient Database

The OpenLDR platform uses a modular plugin system for message processing, integrated with Open Concept Labs (OCL) for terminology mapping, and adding records to the database of the Recipient. Here's how it works:

### Message Processing Flow

1. **Raw Message Reception**
   ```
   MSH|^~\&|KAMPALA_LIMS|KAMPALA_HOSP|OPENLDR|OPENLDR_SYS|20241201083000||ORU^R01^ORU_R01|MSG001|P|2.5|||AL|AL|UG
   PID|1||P12345^^^KAMPALA_HOSP^MR||DOE^JANE^M||19900315|F|||123 KAMPALA ST^^KAMPALA^CENTRAL^256^UG||(256)701234567|EN|M|UG|12345|||UG
   OBR|1|ORD001|LAB001|AFR_MALARIA_001^Malaria P.falciparum Test^RUVOS||20241201083000|20241201083000|||||||20241201083000||NAKATO^SARAH^DR|||20241201090000|||F
   OBX|1|ST|AFR_MALARIA_001^Malaria P.falciparum Test^RUVOS||POSITIVE|||F|||20241201083000
   ```

2. **Schema Plugin Processing**
   - Validates required fields
   - Converts to standardized JSON 
   - Uses schema-validation.js plugin file from MinIO
   - Following is an example output:
   
   ```json
   {
     "messageId": "MSG001",
     "timestamp": "2024-12-01T08:30:00Z",
     "facilityCode": "KAMPALA_HOSP",
     "patientId": "P12345",
     "orderId": "ORD001",
     "tests": [
       {
         "testCode": {
           "system": "http://www.ruvos.com",
           "code": "AFR_MALARIA_001",
           "display": "Malaria P.falciparum Test"
         },
         "result": "POSITIVE",
         "status": "FINAL",
         "performedDateTime": "2024-12-01T08:30:00Z"
       }
     ]
   }
   ```

3. **Mapper Plugin Processing**
   - Uses terminology-mapping.json from MinIO
   - Scans all string values for concept keys that exist in OCL
   - Adds top-level `_mappings` object with full concept and mapping data
   - Following is an example output:
   
   ```json
   {
     "messageId": "MSG001",
     "facilityCode": "KAMPALA_HOSP", 
     "patientId": "P12345",
     "orderId": "ORD001",
     "LIMSObservationCode": "ZLB_MALARIA_001",
     "result": "POSITIVE",
     "_mappings": {
       "ZLB_MALARIA_001": {
         "concept": {
           "code": "ZLB_MALARIA_001",
           "name": "Malaria P.falciparum Test",
           "sourceUrl": "/orgs/ZLAB/sources/OpenLDR/concepts/ZLB_MALARIA_001/"
         },
         "mappings": [
           {
             "relationship": "SAME_AS",
             "toConceptCode": "664-3",
             "toConceptName": "Plasmodium falciparum [Presence] in Blood by Light microscopy",
             "toSourceName": "LOINC",
             "toSourceOwner": "Regenstrief"
           },
           {
             "relationship": "SAME_AS",
             "toConceptCode": "16541001", 
             "toConceptName": "Plasmodium falciparum (organism)",
             "toSourceName": "SNOMED-CT",
             "toSourceOwner": "IHTSDO"
           }
         ]
       }
     }
   }
   ```

4. **Recipient Plugin Processing**
   - Uses recipient-database.js plugin file from MinIO
   - Can integrate with external APIs, databases, or storage systems
   - Processes enriched messages with metadata and OCL mappings
   - Returns processing results with record IDs and error handling

   ```javascript
   // Example recipient plugin structure
   async function process(messageContent) {
     // Extract data from enriched message
     const patientData = extractPatient(messageContent);
     const requestData = extractRequest(messageContent);
     
     // Make API calls to external systems
     const patientResponse = await http.request('POST', 'https://api.example.com/patients', 
       JSON.stringify(patientData));
     
     // Return processing results
     return {
       success: true,
       processed: { patients: 1, requests: 1, results: 2 },
       errors: [],
       record_ids: { patients: ['123'], requests: ['456'], results: ['789', '790'] }
     };
   }
   
   // Mapping data available from _mappings object:
   // message._mappings['ZLB_MALARIA_001'].mappings[0].toConceptCode = '664-3' (LOINC)
   // message._mappings['ZLB_MALARIA_001'].mappings[1].toConceptCode = '16541001' (SNOMED-CT)
   ```

### Plugin Storage & Management

1. **Schema Plugins**
   - Stored in MinIO under `plugins/[plugin-uuid]/schema-validation.js`
   - Uses JSON schema that aligns to recipient DB
   - Handles required fields and validation rules
   - Converts raw messages to standardized JSON
   - Example: Validates HL7 message structure and converts to JSON format that matches external DB structure for system processing

2. **Mapper Plugins**
   - Stored in MinIO under `plugins/[plugin-uuid]/terminology-mapping.json`
   - Contains the code mappings from OCL
   - Used by the mapper microservice for terminology translations
   - Example: Maps local test codes (ZLB_MALARIA_001) to multiple standard terminologies (LOINC: 664-3, SNOMED-CT: 16541001)
   - Contains OCL connection info at top level for user triggered or periodic sync with OCL

3. **Recipient Plugins**
   - Stored in MinIO under `plugins/[plugin-uuid]/recipient-database.js`
   - Contains processing logic for external system integration
   - Used by the external storage microservice for API calls, database operations, or storage
   - Example: Makes HTTP API calls to external systems, handles database insertions, or stores to cloud storage
   - Makes external storage service system-agnostic
   - Supports HTTP API integration through secure bridge in high-security contexts

The validation microservice:
- Reads the schema-validation.js file for the plugin
- Executes the plugin in a secure context based on configured security level
- Validates required fields
- Extracts values from raw message and puts them in defined schema
- Converts to JSON as needed for system processing

The mapper microservice:
- Reads the terminology-mapping.json file for the plugin
- Scans all string values in the message for concept keys that exist in OCL
- Adds a top-level `_mappings` object containing full concept definitions and mappings
- Supports unlimited terminologies automatically based on OCL configuration (LOINC, SNOMED-CT, ICD-10, etc.)
- Zero coupling with schema structure - OCL drives all mapping decisions

The external storage microservice:
- Reads the recipient-database.js file for the plugin
- Executes the plugin in a secure context based on configured security level
- Performs external system integration according to the plugin logic
- Handles errors and provides detailed processing results
- Supports HTTP API integration through controlled bridge in high-security contexts

### Open Concept Labs (OCL) Integration

1. **Mapping Creation**
   - Create Organization and Source in OCL for the Recipient
   - Define Recipient concepts as local codes mapped to standard terminologies such as LOINC, SNOMED-CT, and ICD-10
   - Use the OpenLDR plugin interface to add connection data for OCL to generate the mapper plugin
   - The terminology-mapping microservices does the actual work by connects to OCL and created the terminology-mapping.json as a mapper type plugin

2. **OCL Connection Independence**
   - Terminology mappings stored in MinIO for OCL-independent operation
   - System continues to function even if OCL is temporarily unavailable
   - Periodic sync with OCL for mapping updates
   - Version control of mappings ensures traceability

This approach ensures:
- Reliable message processing regardless of OCL availability
- Consistent terminology mapping across all messages
- Ability to update mappings when OCL connection is available
- Clear version history of mapping changes

## Plugin Security Levels

The validation and external storage services implement three configurable security levels for plugin execution, balancing security with performance for healthcare data processing:

### Security Levels
- **Low Security**: Basic execution (`runInThisContext`) - 0.23ms/message, minimal isolation
- **Medium Security**: Enhanced with variable shadowing and timeouts - 0.85ms/message, **recommended for production**
- **High Security**: Complete sandbox isolation (`runInNewContext`) with HTTP bridge - 1.34ms/message, maximum protection

### Key Features
- **Configurable per data feed** - organizations can balance security requirements with processing performance
- **HTTP API integration** - high-security contexts support controlled HTTP requests through secure bridge
- **Comprehensive error handling** - detailed processing results with record IDs and error tracking
- **Performance optimization** - Medium security provides 80% of security benefits with only 3.7x performance cost

### Detailed Security Analysis
For comprehensive security analysis including attack vectors, performance benchmarks, and implementation details, see:
- **Validation Service**: `openldr-validation/README.md` - Plugin Security Analysis section
- **External Storage Service**: `openldr-external-storage/README.md` - Plugin Security Analysis section

Both services use identical security implementations with detailed comparison matrices and best practices.

## Troubleshooting & Monitoring

```bash
# For message processing chain
docker logs openldr-data-processing
docker logs openldr-validation
docker logs openldr-mapper
docker logs openldr-external-storage

# View global microservices logs
cat $(ls -t *.log | head -1)
```

Common issues:
- Infrastructure services not running
- MinIO connection problems
- Kafka topic configuration issues
- Database connectivity failures


## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.