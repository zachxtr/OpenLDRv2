# OpenLDR Terminology Mapping Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

OpenConceptLab (OCL) integration service - manages terminology concepts, mappings, and synchronization between local codes and standardized medical terminologies.

**Overview**

The terminology mapping service provides direct integration with OpenConceptLab (OCL) for terminology management. The service creates terminology mapping files that enable the OpenLDR platform to translate local medical codes to standard terminologies (LOINC, ICD-10, SNOMED-CT) during message processing. This service connects to Open Concept Lab (OCL) to retrieve concept mappings and generates `terminology-mapping.json` files that are stored as mapper plugins in the OpenLDR system.


========================
## Setup & Configuration
========================

## Prerequisites
Before using this service, you must have:
1. **OCL Instance**: Either OCL Online or a self-hosted OCL instance
2. **Organization Setup**: Organization created in OCL (e.g., "ZLAB")
3. **Source Setup**: Source created in OCL (e.g., "OpenLDR") 
4. **Concept Mappings**: Local concepts mapped to standard terminologies in OCL

**OCL Documentation**: 
- [Open Concept Lab Documentation](https://docs.openconceptlab.org/)
- [OpenHIE Technical Showcase for OCL](https://www.youtube.com/watch?v=J-b28DnP1Rs)

### Dependencies

- Node.js LTS
- Docker
- OpenLDR Infrastructure:
  - Docker OpenLDR network
  - OpenConceptLab (OCL) API access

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
- Expose port 3007
- Set up appropriate volume mounts based on mode

### OCL Configuration

The service requires OCL API configuration:
- OCL API endpoint URL
- Authentication credentials
- Organization and source identifiers

============================
## API Documentation & Usage
============================

### Key Concepts

#### OCL-Driven Mapping Approach
- **Single Source of Truth**: OCL contains all concept definitions and mappings
- **Zero Coupling**: Schema and mapper are completely independent
- **Automatic Enhancement**: Mapper scans all string values for concept codes and adds `_mappings` object
- **Rich Context**: Full concept and mapping data preserved in processed messages

#### Terminology Mapping
- **Local Codes**: Organization-specific medical codes (e.g., `ZLB_MALARIA_001`)
- **Standard Codes**: International medical terminologies (e.g., LOINC `664-3`, SNOMED-CT `16541001`)
- **Mapping Relationship**: Defines how local codes relate to standard codes (SAME_AS, NARROWER_THAN, etc.)

#### OCL Integration
- **Source**: Open Concept Lab (OCL) - online or self-hosted via API calls
- **Purpose**: Retrieve concept mappings for organizations
- **Authentication**: Token-based, username/password, or no auth
- **Data**: Organization concepts and their mappings to standard terminologies

#### Plugin Integration
- **Storage**: Terminology mappings stored as mapper plugins in MinIO
- **Format**: `terminology-mapping.json` files with concept codes as keys for O(1) lookup
- **Usage**: Mapper service uses these files during message processing
- **Management**: Plugin service handles storage and retrieval

#### Architecture Benefits

- **Complete Decoupling**: Schema purely converts data, mapper purely enhances with OCL
- **Infinite Scalability**: Any terminology added to OCL automatically supported  
- **Rich Context Preservation**: Full concept and mapping data maintained
- **Minimal Code Maintenance**: OCL drives all terminology decisions
- **Flexible Consumption**: Recipients can extract any mapping data needed for external storage
- **High Performance**: O(1) concept lookup during message processing

### Data Flow
```
1. Setup Organization/Source/Concepts in OCL web dashboard
   ↓
2. Web UI → Terminology Mapping Service → OCL API
   ↓
3. Terminology Mapping Service → terminology-mapping.json
   ↓
4. Web UI → Plugin Service → Store as Mapper Plugin
   ↓
5. Mapper Service scans messages and enhances with OCL data
```

### Web UI Workflow

#### Plugin Creation Workflow
1. **User in Web UI**: Wants to create a mapper plugin
2. **Collect OCL Details**: Organization, source, and connection info
3. **Generate Mapping**: Web UI calls plugin microservies that then uses the terminology-mapping service to pull the mappings from OCL
4. **Save as Plugin**: Web UI calls plugin service to store mapping
5. **Plugin Available**: Mapper service can now use the terminology mapping

#### OCL Connection Details
- **Plugin Storage**: Connection details are stored in the terminology-mapping.json file in MinIO
- **Future Sync**: Stored connection details enable periodic sync with OCL for updates
- **Self-Contained**: The terminology-mapping.json file contains all necessary mapping data and connection info for offline use and future sync

### Terminology Mapping File Structure

The current structure optimizes for O(1) lookup during message processing:

```json
{
  "lastSync": "2024-12-01T10:30:00.000Z",
  "oclAPIUrl": "https://api.openconceptlab.org",
  "organization": "ZLAB",
  "source": "OpenLDR",
  "auth": {
    "type": "none"
  },
  "concepts": {
    "ZLB_MALARIA_001": {
      "concept": {
        "code": "ZLB_MALARIA_001",
        "name": "Malaria P.falciparum Test",
        "sourceUrl": "/orgs/ZLAB/sources/OpenLDR/concepts/ZLB_MALARIA_001/"
      },
      "mappings": [
        {
          "relationship": "SAME_AS",
          "externalId": "7fb123-4567-89ab-cdef",
          "toConceptCode": "664-3",
          "toConceptName": "Plasmodium falciparum [Presence] in Blood by Light microscopy",
          "toSourceName": "LOINC",
          "toSourceOwner": "Regenstrief",
          "toSourceUrl": "http://loinc.org"
        },
        {
          "relationship": "SAME_AS", 
          "externalId": "8gc456-7890-abcd-ef12",
          "toConceptCode": "16541001",
          "toConceptName": "Plasmodium falciparum (organism)",
          "toSourceName": "SNOMED-CT",
          "toSourceOwner": "IHTSDO",
          "toSourceUrl": "http://snomed.info/sct"
        }
      ]
    },
    "ZLB_MALARIA_002": {
      "concept": {
        "code": "ZLB_MALARIA_002", 
        "name": "Malaria P.vivax Test",
        "sourceUrl": "/orgs/ZLAB/sources/OpenLDR/concepts/ZLB_MALARIA_002/"
      },
      "mappings": [
        {
          "relationship": "SAME_AS",
          "externalId": "9hd789-0123-4567-89ab",
          "toConceptCode": "665-0",
          "toConceptName": "Plasmodium vivax [Presence] in Blood by Light microscopy", 
          "toSourceName": "LOINC",
          "toSourceOwner": "Regenstrief",
          "toSourceUrl": "http://loinc.org"
        }
      ]
    }
  }
}
```

### Key Structure Benefits
- **O(1) Lookup**: Concept codes as keys enable direct access during mapping
- **Complete Context**: Full concept and mapping information preserved
- **Self-Contained**: Includes connection info for future sync operations
- **Multiple Terminologies**: Each concept can map to multiple standard codes

### OCL Authentication Types
- **Token**: `{ "type": "token", "token": "your_token" }`
- **Basic**: `{ "type": "basic", "username": "user", "password": "pass" }`
- **No Auth**: `{ "type": "none" }` (for public instances)

### How Mapper Uses This File

The mapper service uses this structure to enhance message data:

1. **Message Scanning**: Scans all string values in the JSON message
2. **Concept Detection**: Checks if any string matches concept codes in the mapping file
3. **Enhancement**: Adds top-level `_mappings` object with full concept and mapping data
4. **Preservation**: Original message structure remains unchanged

Example:
```json
{
  "patientId": "P12345",
  "testCode": "ZLB_MALARIA_001",
  "result": "POSITIVE",
  "_mappings": {
    "ZLB_MALARIA_001": {
      "concept": { /* full concept data */ },
      "mappings": [ /* array of all mappings */ ]
    }
  }
}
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
# Generate full ZLAB terminology mapping
curl -X POST http://localhost:3007/terminology/generate \
  -H "Content-Type: application/json" \
  -d '{
    "orgId": "ZLAB",
    "sourceId": "OpenLDR",
    "limit": 100
  }' | jq .

# Get ZLAB concepts (raw OCL format)
curl -X GET "https://api.openconceptlab.org/orgs/ZLAB/sources/OpenLDR/concepts/?limit=100&verbose=true" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json"

# Get ZLAB mappings (raw OCL format)  
curl -X GET "https://api.openconceptlab.org/orgs/ZLAB/sources/OpenLDR/mappings/?limit=100&verbose=true" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json"

# Stop and check logs
docker stop openldr-terminology-mapping
docker logs openldr-terminology-mapping

```

### Future Enhancements

- **Scheduled Sync**: Run at regular intervals (daily, weekly)
- **Version Management**: Maintain version history of mapping changes

==========
## License
==========

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.







