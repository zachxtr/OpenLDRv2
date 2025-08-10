# OpenLDR MinIO

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

MinIO service for OpenLDR infrastructure, providing object storage capabilities with integrated Kafka event notifications.

## Configuration

### Buckets
Buckets are used to store message data recieved based on the facilityId UUID that is generated in the Internal Database.

A "Plugins" bukect is created during initialization with test schema and mapper files that are used with the test Data Feed.  New plugin files added via the Web UI will be stored the same way in a folder under their PluginId values.

### Policy Files
Located in the `config` directory:
- `bucket-control-object-control-policy.json`: Allows creating buckets and read/write operations
- `object-control-policy.json`: Allows read/write operations

### Service Users
The initialization script creates and configures users for each microservice and adds their cradentails to the openldr-microservices-super project .env file

### Kafka Notifications
Configured notifications for different processing stages: raw, validated, mapped, processed

## Initialization
The `init.sh` script handles:
1. MinIO service configuration
2. Policy creation and user setup
3. Access key management
4. Kafka notification configuration
5. Default bucket creation
6. Automatic environment variable updates for microservices
7. Test plugin file uploads

## Environment Variables
Key variables managed in `.env`:
- `MINIO_ROOT_USER`: Admin username
- `MINIO_ROOT_PASSWORD`: Admin password
- `MINIO_API_PORT`: API port (default: 7000)
- `MINIO_CONSOLE_PORT`: Console port (default: 7001)
- `TEST_FACILITY_ID`: FacilityId for default bucket creation

## Troubleshooting & Monitoring

### Accessing Admin Console
- URL: `http://localhost:7001`
- Default credentials in `.env` file

### Bash Commands
```bash

# docker up down commands as needed from the infrastructure super
docker compose --env-file .env -f ./openldr-minio/docker-compose.yml down 
docker compose --env-file .env -f ./openldr-minio/docker-compose.yml up -d

# run the init for an infrastructure component
./openldr-minio/init.sh

# View MinIO logs
docker logs openldr-minio

```


==================================================================================================

# LIMS Message Storage Module

This module serves as an infrastructure service to handle incoming Laboratory Information Management System (LIMS) messages. It redirects these messages to a MinIO server for storage and connects MinIO to Kafka for message notification upon new uploads. The module integrates seamlessly with other components in a larger workflow.

Additionally, this module integrates with a custom **APISIX Lua plugin** that:
- Encrypts the `jwt_token` after authentication.
- Adds the encrypted token and relevant attributes to the message metadata before storing it in MinIO.

## Features

- **MinIO Integration**: Stores incoming LIMS messages in MinIO, an S3-compatible object storage service.
- **Kafka Notification**: Notifies Kafka topics whenever a new message is uploaded to MinIO.
- **APISIX Plugin Support**: Ensures encrypted metadata is securely stored for downstream processing.
- **JWT Authentication**: Securely handles authentication via APISIX with token encryption.
- **Dockerized Deployment**: The MinIO server is deployed using Docker Compose for easy setup and management.

## APISIX Configuration

To enable seamless integration, configure the APISIX endpoint to pass the `jwt_token` and invoke the custom Lua plugin as shown below:

```json
{
  "uri": "/api/v1/openldr/event/msg",
  "name": "event service route",
  "methods": [
    "POST"
  ],
  "plugins": {
    "jwt-auth": {
      "_meta": {
        "disable": false
      },
      "cookie": "jwt",
      "header": "authorization",
      "hide_credentials": false,
      "query": "jwt"
    },
    "minio_store": {
      "access_key": "sOOU12WCe5ZLIxt468Hj", (minio access key - update this)
      "jwt_secret": "",
      "minio_url": "http://minio:9000",
      "secret_key": "DAn8iNsUCw6l06s8UMPg7POxtujI1RuCIDDXMD2k" (minio secreate key - update this)
    }
  },
  "upstream": {
    "nodes": [
      {
        "host": "minio",
        "port": 9000,
        "weight": 1
      }
    ],
    "timeout": {
      "connect": 6,
      "send": 6,
      "read": 6
    },
    "type": "roundrobin",
    "scheme": "http",
    "pass_host": "pass",
    "keepalive_pool": {
      "idle_timeout": 60,
      "requests": 1000,
      "size": 320
    }
  },
  "status": 1
}
```

### Key Plugins

- **`jwt-auth`**: Handles JWT-based authentication. 
  - Accepts JWT tokens from headers, cookies, or query parameters.
  - Passes the token for encryption and metadata enrichment.

- **`minio_store`**: Handles interaction with MinIO.
  - Encrypts the JWT token and stores it in MinIO along with the enriched metadata.
  - Requires the following settings:
    - **`access_key`**: MinIO access key.
    - **`secret_key`**: MinIO secret key.
    - **`minio_url`**: The MinIO server URL.

## Advantages of Using MinIO as an Intermediate Layer

1. **Centralized Storage**:
   - MinIO acts as a unified storage solution, ensuring that all LIMS messages and metadata are securely stored in one location.
   
2. **Scalability**:
   - MinIO supports large-scale object storage, accommodating high-volume LIMS messages seamlessly.

3. **Improved Resilience**:
   - By decoupling message ingestion and workflow triggers, MinIO ensures resilience and data retention, even if downstream components are temporarily unavailable.

4. **Kafka Decoupling**:
   - MinIO ensures messages are stored before Kafka notifications, reducing the risk of message loss and simplifying the architecture for replay scenarios.

5. **Data Security**:
   - Storing encrypted metadata and tokens in MinIO adds a layer of security, as only authenticated components can access or decrypt sensitive data.

6. **Flexibility**:
   - Intermediate storage allows for asynchronous processing, enabling downstream workflows to operate at their own pace without impacting message ingestion.

7. **Compatibility**:
   - MinIO's S3-compatible API integrates easily with other AWS or S3-based tools and services, offering flexibility for future extensions.


## How It Works

1. Incoming LIMS messages are sent to the APISIX route (`/api/v1/openldr/event/msg`).
2. The `jwt-auth` plugin authenticates the request, extracting the JWT token.
3. The custom Lua plugin:
   - Encrypts the `jwt_token`.
   - Adds the encrypted token and relevant attributes to the message metadata.
4. The enriched messages are stored in MinIO.
5. MinIO triggers a notification to Kafka whenever a new message is added to a bucket.
6. The Kafka topic receives the notification, enabling downstream components to process the message as needed.

## Notes

- This module focuses solely on message storage, metadata enrichment, and notification.
- Ensure proper security configurations for MinIO, Kafka, and the APISIX plugin in production environments.

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.
