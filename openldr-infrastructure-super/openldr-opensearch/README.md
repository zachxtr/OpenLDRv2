# OpenLDR OpenSearch

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

OpenSearch service for OpenLDR infrastructure, providing search and analytics capabilities for message metadata and processing history.

## Overview

This service provides OpenSearch functionality for the OpenLDR platform, serving as the central search and analytics engine for message processing metadata. OpenSearch captures and indexes message metadata at each processing stage, enabling comprehensive monitoring, reporting, and data lineage tracking.

## Features

- **Message Metadata Indexing**: Captures metadata for all message processing stages (raw, validated, mapped, processed)
- **Data Lineage Tracking**: Maintains complete processing history for audit and compliance
- **Search and Analytics**: Provides powerful search capabilities for message monitoring and reporting
- **Kafka Integration**: Receives message metadata via Kafka Connect for real-time indexing
- **Web UI Integration**: Supports dashboard queries and filtering for the OpenLDR Web UI

## Configuration

### Indexes
The system creates three primary indexes during initialization:
- `raw-inbound`: Raw message metadata from initial processing
- `validated-inbound`: Validated message metadata after schema validation
- `mapped-inbound`: Mapped message metadata after terminology mapping

### Message Metadata Schema
Each indexed document contains standardized metadata fields:
- `Environment`: Processing environment identifier
- `FileName`: Original file name
- `MessageDateTime`: Message processing timestamp
- `MessageId`: Unique message identifier
- `Project`: Associated project name
- `Size`: Message size in bytes
- `Recipients`: Target recipient system
- `Senders`: Source data feed identifier
- `Status`: Current processing status (raw, validated, mapped, processed)
- `UseCase`: Message format and processing type
- `ProjectData`: Project-specific metadata and processing results

### Environment Variables
Key variables managed in `.env`:
- `OPENSEARCH_INITIAL_ADMIN_PASSWORD`: Admin password (required for initialization)
- `OPENSEARCH_PORT`: OpenSearch API port (default: 9200)
- `OPENSEARCH_DASHBOARDS_PORT`: OpenSearch Dashboards port (default: 5601)
- `OPENSEARCH_CLUSTER_NAME`: Cluster name (default: openldr-cluster)

## Initialization

The `init.sh` script handles:
1. OpenSearch service startup and health checks
2. Index creation with proper mappings
3. User and role configuration
4. Kafka Connect sink configuration
5. Test data population for development

## Usage

### Docker Commands
```bash
# Start OpenSearch service
docker compose --env-file .env -f ./openldr-opensearch/docker-compose.yml up -d

# Stop OpenSearch service
docker compose --env-file .env -f ./openldr-opensearch/docker-compose.yml down

# Stop and remove all data
docker compose --env-file .env -f ./openldr-opensearch/docker-compose.yml down -v

# Run initialization
./openldr-opensearch/init.sh

# View OpenSearch logs
docker logs openldr-opensearch
```

### API Access
```bash
# Check cluster health
curl localhost:9200/_cluster/health

# List all indexes
curl localhost:9200/_cat/indices

# Search raw messages
curl localhost:9200/raw-inbound/_search | jq

# Search with query
curl -X GET "localhost:9200/raw-inbound/_search" -H 'Content-Type: application/json' -d'
{
  "query": {
    "match": {
      "Project": "OpenLDR"
    }
  }
}'
```

### OpenSearch Dashboards
- URL: `http://localhost:5601`
- Default credentials: admin / password from `.env`
- Dev Tools Console: `http://localhost:5601/app/dev_tools#/console`

## Integration

### Kafka Connect
OpenSearch receives message metadata via Kafka Connect sink connector:
- Automatically indexes new messages from Kafka topics
- Maintains real-time synchronization with message processing
- Supports custom transformations and filtering

### Web UI Integration
The OpenLDR Web UI queries OpenSearch for:
- Message dashboard data and statistics
- Processing status monitoring
- Data lineage and audit trails
- User-specific filtering based on access rules

## Troubleshooting

### Debug Commands
```bash
# View OpenSearch configuration
curl localhost:9200/_nodes/_all/settings

# Check index mappings
curl localhost:9200/raw-inbound/_mapping

# Monitor indexing operations
curl localhost:9200/_cat/indices?v&s=docs.count:desc

# Check cluster settings
curl localhost:9200/_cluster/settings
```

### Log Analysis
```bash
# View OpenSearch logs
docker logs openldr-opensearch

# Monitor real-time logs
docker logs -f openldr-opensearch

# Check for errors
docker logs openldr-opensearch 2>&1 | grep -i error
```

## Development Notes

### Message Processing Integration
- Messages flow through different processing stages (raw → validated → mapped → processed)
- Each stage publishes metadata to OpenSearch via Kafka
- Metadata includes processing status, timestamps, and project-specific data
- Supports both real-time updates and historical querying

### Query Building
The system supports complex query building based on:
- User access rules and permissions
- Project, sender, recipient, and use case filters
- Date ranges and status filtering
- Custom search criteria and aggregations


## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.
