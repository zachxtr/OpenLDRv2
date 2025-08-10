#!/bin/bash

# OpenLDR FHIR JSON Message Examples
# Demonstrates sending FHIR R4 bundles to the data processing service

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔬 OpenLDR FHIR JSON Examples${NC}"
echo "Sending FHIR R4 bundles with laboratory data"
echo ""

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

# Function to display current message counts
show_current_counts() {
    echo -e "\n${YELLOW}Current Message Counts:${NC}"
    echo -e "${GREEN}Raw Inbound:${NC} $(get_index_count 'raw-inbound') messages"
    echo -e "${GREEN}Validated Inbound:${NC} $(get_index_count 'validated-inbound') messages"
    echo -e "${GREEN}Mapped Inbound:${NC} $(get_index_count 'mapped-inbound') messages"
    echo -e "${GREEN}Processed Inbound:${NC} $(get_index_count 'processed-inbound') messages"
}

# Function to send a test FHIR message
send_test_message() {
    local token=$1
    local message_number=$2
    local message_type=$3
    local file_path=$4
    
    # Send the FHIR message
    local response=$(curl -s -X POST \
        http://localhost:3001/data-processing/send-message \
        -H "Authorization: Bearer $token" \
        -H 'Content-Type: application/fhir+json' \
        --data-binary "@$file_path")

    # Check response
    if [[ $response == *"success"* ]]; then
        echo -e "${GREEN}✓ FHIR Message $message_number ($message_type) sent successfully${NC}"
    else
        echo -e "${YELLOW}⚠ FHIR Message $message_number may have failed: $response${NC}"
    fi
}

# Main script
echo -e "${YELLOW}OpenLDR FHIR JSON Test Message Generator${NC}"
echo "This script will generate FHIR R4 test messages for the data processing service."

# Show current counts before asking for new messages
show_current_counts

# Get number of messages
read -p "How many FHIR test messages would you like to generate? " num_messages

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

# Get script directory for file paths
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fhir_bundle_file="$script_dir/sampleFHIRBundle.json"

if [ ! -f "$fhir_bundle_file" ]; then
    echo -e "${RED}Error: sampleFHIRBundle.json file not found in $script_dir${NC}"
    exit 1
fi

# Create temporary FHIR files for variety
cat > "$script_dir/temp_malaria_test.json" << 'EOF'
{
  "resourceType": "Bundle",
  "type": "message",
  "entry": [
    {
      "resource": {
        "resourceType": "DiagnosticReport",
        "status": "final",
        "category": [
          {
            "coding": [
              {
                "system": "http://terminology.hl7.org/CodeSystem/v2-0074",
                "code": "LAB"
              }
            ]
          }
        ],
        "code": {
          "coding": [
            {
              "system": "http://loinc.org",
              "code": "25836-8",
              "display": "Malaria antigen detection"
            }
          ]
        },
        "effectiveDateTime": "2024-07-03T14:30:00Z",
        "conclusion": "POSITIVE - Plasmodium falciparum detected"
      }
    }
  ]
}
EOF

cat > "$script_dir/temp_cd4_observation.json" << 'EOF'
{
  "resourceType": "Bundle",
  "type": "message",
  "entry": [
    {
      "resource": {
        "resourceType": "Observation",
        "status": "final",
        "category": [
          {
            "coding": [
              {
                "system": "http://terminology.hl7.org/CodeSystem/observation-category",
                "code": "laboratory"
              }
            ]
          }
        ],
        "code": {
          "coding": [
            {
              "system": "http://loinc.org",
              "code": "24467-3",
              "display": "CD4+ T lymphocytes"
            }
          ]
        },
        "valueQuantity": {
          "value": 450,
          "unit": "cells/μL",
          "system": "http://unitsofmeasure.org",
          "code": "{cells}/uL"
        },
        "interpretation": [
          {
            "coding": [
              {
                "system": "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
                "code": "N",
                "display": "Normal"
              }
            ]
          }
        ]
      }
    }
  ]
}
EOF

# Array of FHIR message types and their files
declare -a fhir_types=("HIV Bundle" "Malaria Test" "CD4 Observation")
declare -a fhir_files=("$fhir_bundle_file" "$script_dir/temp_malaria_test.json" "$script_dir/temp_cd4_observation.json")

# Send messages
echo -e "${YELLOW}Sending $num_messages FHIR test messages...${NC}"
for ((i=1; i<=$num_messages; i++)); do
    # Cycle through different FHIR message types
    type_index=$(((i-1) % 3))
    message_type="${fhir_types[$type_index]}"
    file_path="${fhir_files[$type_index]}"
    
    send_test_message "$token" $i "$message_type" "$file_path"
    # Small delay between messages to prevent overwhelming the service
    sleep 0.5
done

echo -e "\n${GREEN}FHIR test message generation complete!${NC}"

# Clean up temp files
rm -f "$script_dir/temp_*.json"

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