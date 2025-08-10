#!/bin/bash

# Find and source the .env file dynamically
set -a
# First check if we're in the super project or submodule
if [ -f ".env" ]; then
    # We're in the super directory
    echo "Loading variables from .env file in current directory..."
    source .env
elif [ -f "../.env" ]; then
    # We're in the submodule directory
    echo "Loading variables from .env file in parent directory..."
    source ../.env
else
    echo "Error: .env file not found in current or parent directory."
    exit 1
fi
set +a

# Wait for Kafka Connect to be ready
echo "Waiting for Kafka Connect to start listening..."
max_attempts=30
attempt=1

# Use localhost with the mapped port for external access
KAFKA_CONNECT_HOST="localhost"

while [ $attempt -le $max_attempts ]; do
    echo "Attempt $attempt/$max_attempts: Checking Kafka Connect availability..."
    
    curl_status=$(curl -s -o /dev/null -w %{http_code} http://${KAFKA_CONNECT_HOST}:${KAFKA_CONNECT_PORT}/connectors)
    echo "Kafka Connect listener HTTP state: $curl_status (waiting for 200)"
    
    if [ $curl_status -eq 200 ]; then
        echo "Kafka Connect is now available!"
        break
    fi
    
    if [ $attempt -eq $max_attempts ]; then
        echo "Failed to connect to Kafka Connect after $max_attempts attempts."
        exit 1
    fi
    
    sleep 5
    attempt=$((attempt+1))
done

# Create the OpenSearch sink connector for message metadata
echo "Creating OpenSearch sink connector and message-metadata index..."
OPENSEARCH_CONNECTION_URL="http://opensearch:${OPENSEARCH_PORT}"
echo "Using OpenSearch connection URL: $OPENSEARCH_CONNECTION_URL"

# the following POST request is the connector configuration for the opensearch sink which initiates the writting of message metadata to opensearch for the listed topics.
# The topics in kafka are createdif they do not exist as by default, confluent's Kafka distribution has auto.create.topics.enable=true
# this also creates the error-log deadletterqueue in kafka.
# the number of tasks is set to 4 as a simple baseline with one per message type topic...
response=$(curl -s -X POST -H "Content-Type:application/json" http://${KAFKA_CONNECT_HOST}:${KAFKA_CONNECT_PORT}/connectors \
    -d '{
    "name": "opensearch-sink",
    "config": {
        "connector.class": "io.aiven.kafka.connect.opensearch.OpensearchSinkConnector",
        "tasks.max": "4",
        "topics": "raw-inbound, validated-inbound, mapped-inbound, processed-inbound, errors-notifications",
        "key.converter": "org.apache.kafka.connect.storage.StringConverter",
        "connection.url": "'"$OPENSEARCH_CONNECTION_URL"'",
        "connection.username": "admin",
        "connection.password": "'"${OPENSEARCH_INITIAL_ADMIN_PASSWORD}"'",
        "type.name": "kafka-connect",
        "schema.ignore": "true",
        "value.converter": "org.apache.kafka.connect.json.JsonConverter",
        "value.converter.schemas.enable": "false",
        "behavior.on.malformed.documents": "warn",
        "errors.tolerance": "all",
        "errors.deadletterqueue.topic.name": "deadletterqueue-error-log",
        "errors.deadletterqueue.context.headers.enable": true,
        "errors.deadletterqueue.topic.replication.factor": 1,
        "topic.creation.default.replication.factor": 1
    }
}')

# Check if the connector was created successfully
if [[ "$response" == *"opensearch-sink"* ]]; then
    echo "OpenSearch sink connector created successfully!"
else
    echo "Failed to create OpenSearch sink connector. Response: $response"
    # Don't exit on error, just report it
fi

# Verify the connector is running
sleep 5
status_response=$(curl -s http://${KAFKA_CONNECT_HOST}:${KAFKA_CONNECT_PORT}/connectors/opensearch-sink/status)
echo "Connector status: $status_response"

echo "Kafka initialization script complete!"
exit 0 