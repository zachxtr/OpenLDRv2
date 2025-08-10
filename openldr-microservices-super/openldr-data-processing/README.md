# OpenLDR Data Processing Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

The core universal data ingestion service for OpenLDR - accepts ANY type of data payload with proper validation and metadata tracking.  Exposed externally via APISIX as the main API entry point for OpenLDR data feed connections.  

**Key Features:**
- **Multiple content types**: HL7, FHIR, XML, CSV, JSON, PDF, images, and more
- **Content validation**: Clear error messages for unsupported types  
- **Raw preservation**: Original format stored in MinIO with proper file extensions
- **Smart metadata**: Automatic content-type tracking and processing

**Supported Content Types:**
- `application/hl7-v2` - HL7 v2 messages
- `application/fhir+json` - FHIR JSON bundles  
- `application/xml` - XML documents
- `text/csv` - CSV batch files
- `text/plain` - Text reports
- `application/pdf` - PDF reports
- `image/jpeg`, `image/png` - Medical images
- `application/octet-stream` - Binary data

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
  - APISIX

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
- `DATA_PROCESSING_MINIO_ACCESS_KEY`: Access key for the validation service's MinIO user
- `DATA_PROCESSING_MINIO_SECRET_KEY`: Secret key for the validation service's MinIO user

**Note:** These credentials are automatically generated and configured by the MinIO initialization script in the infrastructure setup. Do not manually set these values; they should be managed through the infrastructure deployment process.

============================
## API Documentation & Usage
============================

### External API for Message Processing

**Endpoint:** `POST http://localhost:3001/data-processing/send-message`

 **For ready-to-run examples:** See `./examples/` folder with organized scripts for sample content types.

1. **Run the service:**
   ```bash
   ./run.sh
   ```
   Choose mode: Development (live reload), Test (background with live reload), or Production

2. **Get authentication token:**
   ```bash
   curl -X POST http://localhost:8080/realms/openldr-realm/protocol/openid-connect/token \
     -H 'Content-Type: application/x-www-form-urlencoded' \
     -d 'grant_type=client_credentials' \
     -d 'client_id=550e8400-e29b-41d4-a716-446655440000' \
     -d 'client_secret=tWEwsAqCgT9rncbeaI6z7c1umLXCbman'
   ```

3. **Send data:**
   ```bash
   # HL7 message
   curl -X POST http://localhost:3001/data-processing/send-message \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/hl7-v2" \
     --data-binary "@message.hl7"
   
   # CSV batch
   curl -X POST http://localhost:3001/data-processing/send-message \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: text/csv" \
     --data-binary "@batch.csv"
   ```

### Manual Data Entry Route

**Endpoint:** `POST http://localhost:3001/data-processing/manual-data-entry`

For authenticated web UI submissions - no bearer token required.

**Headers Required:**
- `X-User-Id` - ID of authenticated user
- `X-Facility-Id` - Facility ID for data feed lookup  
- `Content-Type: application/json`

**Request:**
```bash
curl -X POST http://localhost:3001/data-processing/manual-data-entry \
  -H "X-User-Id: user-123" \
  -H "X-Facility-Id: facility-456" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "P001",
    "testType": "HIV_VL",
    "result": "<200 copies/mL",
    "testDate": "2024-07-01"
  }'
```

**Response:**
```json
{
  "message": "Message successfully processed.",
  "messageId": "generated-uuid-for-tracking",
  "contentType": "application/json",
  "size": 156,
  "userId": "user-123",
  "facilityId": "facility-456"
}
```

**Error Handling:**
- **400:** Missing required headers (X-User-Id, X-Facility-Id)
- **404:** No "Manual Data Entry Lab Data" data feed configured for facility
- **404:** Facility bucket not found

### Examples & Testing

The `./examples/` folder contains organized scripts and sample data for testing universal data ingestion:

**Quick Testing:**
- **Content type demos:** `./examples/hl7/`, `./examples/fhir-json/`, `./examples/manual-entry/`
- **Validation testing:** `./examples/tests/testUnsupportedContentType.sh`
- **Volume testing:** `./examples/tests/createTestMessages.sh`

**For complete examples guide:** See `./examples/README.md`

===============================
## Monitoring & Troubleshooting
===============================

### Dashboards
- **MinIO Console:** http://localhost:7001 (view stored files)
- **OpenSearch:** http://localhost:5601 (search processed data)
- **Kafka Dashboard:** http://localhost:8082 (message flow)

### Logs & Testing
```bash
# View logs
docker logs openldr-data-processing

# Test message counts
curl localhost:9200/raw-inbound/_count
curl localhost:9200/validated-inbound/_count

# Create test data
./examples/tests/createTestMessages.sh

./openldr-data-processing/examples/hl7/createOpenLDRv2HL7Messages.sh

./openldr-data-processing/examples/manual-entry/createManualEntryMessages.sh
```

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.
