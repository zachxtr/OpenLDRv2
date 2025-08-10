#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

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

# Function to send a manual entry message
send_manual_entry_message() {
    local message_number=$1
    local message_type=$2
    local json_data=$3
    local user_id=$4
    local facility_id=$5
    
    # Send the manual entry message using headers (no bearer token required)
    local response=$(curl -s -X POST \
        http://localhost:3001/data-processing/manual-data-entry \
        -H "X-User-Id: $user_id" \
        -H "X-Facility-Id: $facility_id" \
        -H 'Content-Type: application/json' \
        -d "$json_data")

    # Check response
    if [[ $response == *"success"* ]]; then
        echo -e "${GREEN}✓ Manual Entry Message $message_number ($message_type) sent successfully${NC}"
    else
        echo -e "${YELLOW}⚠ Manual Entry Message $message_number may have failed: $response${NC}"
    fi
}

# Main script
echo -e "${YELLOW}OpenLDR Manual Entry Test Message Generator${NC}"
echo "This script will generate manual entry test messages for the data processing service."

# Show current counts before asking for new messages
show_current_counts

# Get number of messages
read -p "How many manual entry test messages would you like to generate? " num_messages

# Validate input
if ! [[ "$num_messages" =~ ^[0-9]+$ ]] || [ "$num_messages" -lt 1 ]; then
    echo "Invalid input. Please enter a positive number."
    exit 1
fi

# Define manual entry message templates as variables
DEFAULT_MANUAL_ENTRY='{
  "firstName": "Zach",
  "lastName": "Finn",
  "dob": "2025-07-01",
  "sex": "Male",
  "patientId": "test_1111",
  "specimenDate": "2025-07-01",
  "orderProvider": "Bob",
  "labFacilityCode": "ZLB",
  "requestId": "1234567890",
  "panelCode": "ZLB_PARASITE_COUNT",
  "panelDescription": "Parasite Count",
  "observationCode": "PLASMODIUM_FALCIPARUM_COUNT",
  "observationDescription": "Plasmodium falciparum Count",
  "interpretation": "High",
  "results": "33",
  "resultUnits": "copies/mL",
  "referenceRange": "1-44"
}'

HIV_VIRAL_LOAD='{
  "firstName": "Sarah",
  "lastName": "Johnson",
  "dob": "1990-05-15",
  "sex": "Female",
  "patientId": "P12345",
  "specimenDate": "2024-07-03",
  "orderProvider": "Dr. Robert Smith",
  "labFacilityCode": "ZLB",
  "requestId": "HIV_VL_20240703_001",
  "panelCode": "HIV_VL",
  "panelDescription": "HIV Viral Load",
  "observationCode": "HIV_RNA_QUANT",
  "observationDescription": "HIV-1 RNA Quantitative",
  "interpretation": "Undetectable",
  "results": "150",
  "resultUnits": "copies/mL",
  "referenceRange": "< 200"
}'

MALARIA_RAPID='{
  "firstName": "Michael",
  "lastName": "Okello",
  "dob": "1985-12-20",
  "sex": "Male",
  "patientId": "P67890",
  "specimenDate": "2024-07-03",
  "orderProvider": "Dr. Jane Smith",
  "labFacilityCode": "ZLB",
  "requestId": "MALARIA_20240703_001",
  "panelCode": "MALARIA_RAPID",
  "panelDescription": "Malaria Rapid Diagnostic Test",
  "observationCode": "PLASMODIUM_FALCIPARUM_RAPID",
  "observationDescription": "Plasmodium falciparum Rapid Test",
  "interpretation": "Positive",
  "results": "POSITIVE",
  "resultUnits": null,
  "referenceRange": "NEGATIVE"
}'

TB_PCR='{
  "firstName": "Jane",
  "lastName": "Smith",
  "dob": "1978-08-10",
  "sex": "Female",
  "patientId": "P13579",
  "specimenDate": "2024-07-03",
  "orderProvider": "Dr. Michael Brown",
  "labFacilityCode": "ZLB",
  "requestId": "TB_PCR_20240703_001",
  "panelCode": "TB_PCR",
  "panelDescription": "Tuberculosis PCR Test",
  "observationCode": "MYCOBACTERIUM_TB_PCR",
  "observationDescription": "Mycobacterium tuberculosis PCR",
  "interpretation": "Negative",
  "results": "NEGATIVE",
  "resultUnits": null,
  "referenceRange": "NEGATIVE"
}'

# Array of manual entry message types and their data
declare -a entry_types=("Parasite Count" "HIV Viral Load" "Malaria Rapid" "TB PCR")
declare -a entry_data=("$DEFAULT_MANUAL_ENTRY" "$HIV_VIRAL_LOAD" "$MALARIA_RAPID" "$TB_PCR")

# User and facility IDs for testing
declare -a user_ids=("tech_001" "tech_002" "dr_smith" "nurse_jane")
# Use the default manual entry facility ID from infrastructure .env
facility_id="7f8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d"

# Send messages
echo -e "\n${YELLOW}Sending $num_messages manual entry test messages...${NC}"
for ((i=1; i<=$num_messages; i++)); do
    # Cycle through different manual entry message types
    type_index=$(((i-1) % 4))
    user_index=$(((i-1) % 4))
    
    message_type="${entry_types[$type_index]}"
    json_data="${entry_data[$type_index]}"
    user_id="${user_ids[$user_index]}"
    
    send_manual_entry_message $i "$message_type" "$json_data" "$user_id" "$facility_id"
    # Small delay between messages to prevent overwhelming the service
    sleep 0.5
done

echo -e "\n${GREEN}Manual entry test message generation complete!${NC}"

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
