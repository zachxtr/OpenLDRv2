# openldr-kafka

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

This project includes a fully-loaded Confluent Kafka cluster for processing
1. lab request / health message events
2. errors from processing of lab requests / health messages by the OpenLDR validator and mapping services.

In addition to Kafka, this project uses Kafka Connect to
1. pass lab request / health messages into an OpenSearch instance
2. capture audit logs
3. capture messages for export/analytics

## Get Started
1. Create a directory `kafka-connect` at the root level of this project
2. Download the v3.1.1 binary (either .tar or .zip format) of [Aiven's OpenSearch® Sink Connector for Apache Kafka®](https://github.com/Aiven-Open/opensearch-connector-for-apache-kafka/releases/tag/v3.1.1)
3. Unpack the connector binary in the newly created `kafka-connect`directory
4. From the root level of this project, run `docker compose up`

## Configuration
This project relies on environment variables for configuration. See `.env` file for details.

## Event Processing Components

### Zookeeper
- Manages Kafka service

### Kafka
- Performant event processing system for exchanging events between producers and consumers
- Additionally integrates with Apache Flink

### Conduktor
- UI/dashboard for visualizing Kafka cluster activity

### Kafka Connect
- Sinks messages to OpenSearch
- Quick Info: https://www.confluent.io/blog/kafka-connect-single-message-transformation-tutorial-with-examples
- Transform Types: https://docs.confluent.io/kafka-connectors/transforms/current/overview.html

## Kafka Consumer Group
- the connected component such as the opensearch sink
- sample JSON text to test seeing the kafka-connect -> opensearch on the 3 topics 

## Commands

### Start Services
```bash

docker compose --env-file .env -f ./openldr-kafka/docker-compose.yml up -d
docker compose --env-file .env -f ./openldr-kafka/docker-compose.yml down
docker compose --env-file .env -f ./openldr-kafka/docker-compose.yml down -v # Stop Services and Remove Volumes

# Re-init and add test data
./openldr-kafka/init.sh

# View Kafka logs
docker logs openldr-kafka

# View Zookeeper logs
docker logs openldr-kafka-zoo

# View Kafka Connect logs
docker logs openldr-kafka-connect

# View Conduktor Console logs
docker logs openldr-kafka-conduktor-console

# Check Service Status
docker compose --env-file .env -f ./openldr-kafka/docker-compose.yml ps


## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.

