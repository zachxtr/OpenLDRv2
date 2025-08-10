#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Function to get Keycloak token
get_token() {
    local token_response=$(curl -s -X POST \
        http://localhost:8080/realms/openldr-realm/protocol/openid-connect/token \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'client_id=550e8400-e29b-41d4-a716-446655440000' \
        -d 'client_secret=tWEwsAqCgT9rncbeaI6z7c1umLXCbman')

    # Extract access token from response
    echo $token_response | grep -o '"access_token":"[^"]*' | cut -d'"' -f4
}

# Function to get index count
get_index_count() {
    local index=$1
    local count=$(curl -s "localhost:9200/${index}/_count" | jq '.count')
    echo $count
}

# Function to list all indexes
list_indexes() {
    echo -e "\n${YELLOW}Available Indexes:${NC}"
    curl -s "localhost:9200/_cat/indices?v" | grep "inbound"
}

# Function to display current message counts
show_current_counts() {
    echo -e "\n${YELLOW}Current Message Counts:${NC}"
    echo -e "${GREEN}Raw Inbound:${NC} $(get_index_count 'raw-inbound') messages"
    echo -e "${GREEN}Validated Inbound:${NC} $(get_index_count 'validated-inbound') messages"
    echo -e "${GREEN}Mapped Inbound:${NC} $(get_index_count 'mapped-inbound') messages"
    echo -e "${GREEN}Processed Inbound:${NC} $(get_index_count 'processed-inbound') messages"
}

# Function to send a test message
send_test_message() {
    local token=$1
    local message_number=$2
    
    # Generate a timestamp with a slight offset for each message
    local timestamp=$(date -u -d "+$message_number seconds" +"%Y-%m-%dT%H:%M:%SZ")
    
    # Create test message with unique identifier
    local message="{
        \"message_id\": \"test_$message_number\",
        \"timestamp\": \"$timestamp\",
        \"test_data\": \"This is test message $message_number\",
        \"sample_value\": $((RANDOM % 100))
    }"

    # Send the message
    local response=$(curl -s -X POST \
        http://localhost:3001/data-processing/send-message \
        -H "Authorization: Bearer $token" \
        -H 'Content-Type: application/json' \
        -d "$message")

    # Check response
    if [[ $response == *"success"* ]]; then
        echo -e "${GREEN}✓ Message $message_number sent successfully${NC}"
    else
        echo -e "${YELLOW}⚠ Message $message_number may have failed: $response${NC}"
    fi
}

# Main script
echo -e "${YELLOW}OpenLDR Test Message Generator${NC}"
echo "This script will generate test messages for the data processing service."

# Show current counts before asking for new messages
show_current_counts

# Get number of messages
read -p "How many test messages would you like to generate? " num_messages

# Validate input
if ! [[ "$num_messages" =~ ^[0-9]+$ ]] || [ "$num_messages" -lt 1 ]; then
    echo "Invalid input. Please enter a positive number."
    exit 1
fi

echo -e "\n${YELLOW}Getting authentication token...${NC}"
token=$(get_token)

if [ -z "$token" ]; then
    echo "Failed to get authentication token. Please check if Keycloak is running."
    exit 1
fi

echo -e "${GREEN}Token obtained successfully${NC}\n"

# Send messages
echo -e "${YELLOW}Sending $num_messages test messages...${NC}"
for ((i=1; i<=$num_messages; i++)); do
    send_test_message "$token" $i
    # Small delay between messages to prevent overwhelming the service
    sleep 0.5
done

echo -e "\n${GREEN}Test message generation complete!${NC}"

# Display index information
echo -e "\n${YELLOW}Current Index Status (NOTE: may be lagging behind actual message counts while opensearch is catching up):${NC}"
list_indexes

# Wait for OpenSearch to index the messages
echo -e "\n${YELLOW}Pausing for a few seconds to allow messages to be indexed...${NC}"
sleep 4

echo -e "\n${YELLOW}Updated Message Counts:${NC}"
echo -e "${GREEN}Raw Inbound:${NC} $(get_index_count 'raw-inbound') messages"
echo -e "${GREEN}Validated Inbound:${NC} $(get_index_count 'validated-inbound') messages"
echo -e "${GREEN}Mapped Inbound:${NC} $(get_index_count 'mapped-inbound') messages"
echo -e "${GREEN}Processed Inbound:${NC} $(get_index_count 'processed-inbound') messages"

# Display monitoring information
echo -e "\n${YELLOW}Monitoring Dashboards:${NC}"
echo -e "${GREEN}MinIO Console:${NC} http://localhost:7001"
echo -e "${GREEN}Kafka Conduktor:${NC} http://localhost:8082"
echo -e "${GREEN}OpenSearch Dashboard:${NC} http://localhost:5601"

echo -e "\n${YELLOW}For more advanced queries, use the OpenSearch Dashboard's Dev Tools console:${NC}"
echo "http://localhost:5601/app/dev_tools#/console"
