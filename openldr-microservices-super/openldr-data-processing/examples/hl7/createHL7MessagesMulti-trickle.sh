#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Define an array of credential pairs (client_id:client_secret)
# Add your multiple credential pairs here
# "550e8400-e29b-41d4-a716-446655440000:tWEwsAqCgT9rncbeaI6z7c1umLXCbman" is the infrastructure created Test Data Feed
declare -a credential_pairs=(
    "550e8400-e29b-41d4-a716-446655440000:tWEwsAqCgT9rncbeaI6z7c1umLXCbman"
    "4a11d2a2-d1a4-4127-a65e-ced3ab5802af:dKyjHcZYqGq8poJ73LwLdnTPaFrIwbUE"
)

# Function to get Keycloak token using random client credentials pair
get_token() {
    # Select a random index
    local num_pairs=${#credential_pairs[@]}
    if [ "$num_pairs" -eq 0 ]; then
        echo "No client credential pairs provided."
        exit 1
    fi
    local random_index=$((RANDOM % num_pairs))
    local pair=${credential_pairs[$random_index]}
    local selected_client_id=${pair%%:*}
    local selected_client_secret=${pair#*:}

    local token_response=$(curl -s -X POST \
        http://localhost:8080/realms/openldr-realm/protocol/openid-connect/token \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d "client_id=$selected_client_id" \
        -d "client_secret=$selected_client_secret")

    # Extract access token from response
    echo $token_response | grep -o '"access_token":"[^"]*' | cut -d'"' -f4
}

# Function to get index count
get_index_count() {
    local index=$1
    local count=$(curl -s "localhost:9200/${index}/_count" | jq '.count')
    echo $count
}

# Function to display current message counts
show_current_counts() {
    echo -e "\n${YELLOW}Current Message Counts:${NC}"
    echo -e "${GREEN}Raw Inbound:${NC} $(get_index_count 'raw-inbound') messages"
    echo -e "${GREEN}Validated Inbound:${NC} $(get_index_count 'validated-inbound') messages"
    echo -e "${GREEN}Mapped Inbound:${NC} $(get_index_count 'mapped-inbound') messages"
    echo -e "${GREEN}Processed Inbound:${NC} $(get_index_count 'processed-inbound') messages"
}

# Function to send a test HL7 message
send_test_message() {
    local message_number=$1
    local hl7_template=$2
    local start_offset=$3

    # Get a new token with random credentials pair for each message
    local token=$(get_token)
    if [ -z "$token" ]; then
        echo -e "${RED}Failed to get authentication token for message $message_number.${NC}"
        return
    fi

    # Calculate actual message number with offset
    local actual_message_number=$((start_offset + message_number))

    # Generate a timestamp for HL7 format (YYYYMMDDHHMMSS)
    local hl7_timestamp=$(date -u -d "+$actual_message_number seconds" +"%Y%m%d%H%M%S")

    # Create unique message by modifying the HL7 template
    local message_id=$(printf "MSG%06d" $actual_message_number)
    local request_id=$(printf "ORD%06d" $actual_message_number)
    local message=$(echo "$hl7_template" | sed "s/MSG001/$message_id/g")

    # Update timestamp in MSH segment and request ID in OBR segment
    message=$(echo "$message" | sed "s/20240315083000/$hl7_timestamp/g")
    message=$(echo "$message" | sed "s/ORD001/$request_id/g")

    # Send the raw HL7 message
    local response=$(curl -s -X POST \
        http://localhost:3001/data-processing/send-message \
        -H "Authorization: Bearer $token" \
        -H 'Content-Type: application/hl7-v2' \
        --data-binary "$message")

    # Check response
    if [[ $response == *"success"* ]]; then
        echo -e "${GREEN}✓ HL7 Message $message_number sent successfully${NC}"
    else
        echo -e "${YELLOW}⚠ HL7 Message $message_number may have failed: $response${NC}"
    fi

    # Sleep for 1 second
    sleep .25
}

# Main script
echo -e "${YELLOW}OpenLDR HL7 Test Message Generator${NC}"
echo "This script will generate HL7 v2 test messages for the data processing service."

# Show current counts before asking for new messages
show_current_counts

# Get number of messages
read -p "How many HL7 test messages would you like to generate? " num_messages

# Validate input
if ! [[ "$num_messages" =~ ^[0-9]+$ ]] || [ "$num_messages" -lt 1 ]; then
    echo "Invalid input. Please enter a positive number."
    exit 1
fi

# Read the HL7 template file
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
hl7_file="$script_dir/sampleMessage.hl7"

if [ ! -f "$hl7_file" ]; then
    echo -e "${RED}Error: sampleMessage.hl7 file not found in $script_dir${NC}"
    exit 1
fi

hl7_template=$(cat "$hl7_file")

# Get current processed message count as starting offset
current_processed=$(get_index_count 'processed-inbound')
echo -e "${YELLOW}Current processed messages: $current_processed${NC}"
echo -e "${YELLOW}Starting message numbering from offset: $current_processed${NC}"

# Send messages
echo -e "${YELLOW}Sending $num_messages HL7 test messages...${NC}"
for ((i=1; i<=$num_messages; i++)); do
    send_test_message $i "$hl7_template" $current_processed
    # Small delay between messages to prevent overwhelming the service
    # sleep 0.001
done

echo -e "\n${GREEN}HL7 test message generation complete!${NC}"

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
echo -e "${GREEN}OpenSearch Dashboard:${NC} http://localhost:5601"

echo -e "\n${YELLOW}For more advanced queries, use the OpenSearch Dashboard's Dev Tools console:${NC}"
echo "http://localhost:5601/app/dev_tools#/console"