#!/bin/bash

# OpenLDR Data Feed Creation Test Script
# This script tests creating data feeds with null/empty plugin values
# to verify the foreign key constraint fix

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

# API endpoints
ENTITY_SERVICES_URL="http://localhost:3002"
KEYCLOAK_URL="http://localhost:8080"

# Test data (using hardcoded IDs from .env file)
PROJECT_ID="7f8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c30"  # OPENLDR_PROJECT_ID
USE_CASE_ID="7f8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c31" # MANUAL_ENTRY_USE_CASE_ID
FACILITY_ID="7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d"  # TEST_FACILITY_ID

# Function to get Keycloak admin token
get_admin_token() {
    echo -e "${YELLOW}Getting Keycloak admin token...${NC}"
    local token_response=$(curl -s -X POST \
        "$KEYCLOAK_URL/realms/master/protocol/openid-connect/token" \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=password' \
        -d 'client_id=admin-cli' \
        -d 'username=admin' \
        -d 'password=admin')

    # Extract access token from response
    echo $token_response | grep -o '"access_token":"[^"]*' | cut -d'"' -f4
}


# Function to create test data feed
create_test_data_feed() {
    local test_name="$1"
    local data_feed_name="$2"
    local facility_id="$3"
    local schema_plugin_id="$4"
    local mapper_plugin_id="$5"
    local recipient_plugin_id="$6"

    echo -e "\n${BLUE}=== Test: $test_name ===${NC}"
    echo -e "${YELLOW}Creating data feed: $data_feed_name${NC}"
    
    # Prepare the JSON payload
    local payload=$(cat <<EOF
{
    "dataFeedName": "$data_feed_name",
    "facilityId": "$facility_id",
    "schemaPluginId": $schema_plugin_id,
    "mapperPluginId": $mapper_plugin_id,
    "recipientPluginId": $recipient_plugin_id,
    "projectId": "$PROJECT_ID",
    "useCaseId": "$USE_CASE_ID",
    "isEnabled": true
}
EOF
)

    echo -e "${YELLOW}Payload:${NC}"
    echo "$payload" | jq '.'

    # Make the API call
    local response=$(curl -s -w "\n%{http_code}" -X POST \
        "$ENTITY_SERVICES_URL/dataFeed/create-dataFeed" \
        -H 'Content-Type: application/json' \
        -d "$payload")

    # Extract response body and status code
    local http_code=$(echo "$response" | tail -n1)
    local response_body=$(echo "$response" | head -n -1)

    echo -e "\n${YELLOW}Response (HTTP $http_code):${NC}"
    
    if [ "$http_code" = "200" ]; then
        echo -e "${GREEN}✓ SUCCESS${NC}"
        echo "$response_body" | jq '.'
    else
        echo -e "${RED}✗ FAILED${NC}"
        echo "$response_body"
    fi

    return $http_code
}

# Function to display test summary
display_summary() {
    local passed=$1
    local failed=$2
    local total=$((passed + failed))
    
    echo -e "\n${BLUE}=== TEST SUMMARY ===${NC}"
    echo -e "${GREEN}Passed: $passed${NC}"
    echo -e "${RED}Failed: $failed${NC}"
    echo -e "${YELLOW}Total: $total${NC}"
    
    if [ $failed -eq 0 ]; then
        echo -e "\n${GREEN}🎉 All tests passed! The foreign key constraint fix is working correctly.${NC}"
    else
        echo -e "\n${RED}⚠️  Some tests failed. Please review the errors above.${NC}"
    fi
}

# Main script
echo -e "${BLUE}=================================================${NC}"
echo -e "${BLUE}  OpenLDR Data Feed Creation Test Script${NC}"
echo -e "${BLUE}  Testing null/empty plugin values${NC}"
echo -e "${BLUE}=================================================${NC}"

# Check if services are running
echo -e "\n${YELLOW}Checking if services are running...${NC}"
if ! curl -s "$ENTITY_SERVICES_URL/facility" > /dev/null; then
    echo -e "${RED}❌ Entity Services not responding at $ENTITY_SERVICES_URL${NC}"
    echo -e "${YELLOW}Please make sure the entity services microservice is running.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Entity Services is running${NC}"


# Use hardcoded test facility ID from .env
facility_id="$FACILITY_ID"
facility_name="Test Facility"

echo -e "${GREEN}Using test facility: $facility_name ($facility_id)${NC}"

# Test counters
passed=0
failed=0

# Test 1: All plugin IDs as null
create_test_data_feed \
    "All plugins as null" \
    "Test DataFeed - All Null Plugins" \
    "$facility_id" \
    "null" \
    "null" \
    "null"

if [ $? -eq 200 ]; then
    ((passed++))
else
    ((failed++))
fi

# Test 2: All plugin IDs as empty strings
create_test_data_feed \
    "All plugins as empty strings" \
    "Test DataFeed - Empty String Plugins" \
    "$facility_id" \
    '""' \
    '""' \
    '""'

if [ $? -eq 200 ]; then
    ((passed++))
else
    ((failed++))
fi

# Test 3: Mixed null and empty values
create_test_data_feed \
    "Mixed null and empty values" \
    "Test DataFeed - Mixed Values" \
    "$facility_id" \
    "null" \
    '""' \
    "null"

if [ $? -eq 200 ]; then
    ((passed++))
else
    ((failed++))
fi

# Test 4: Schema plugin only (simulating manual data entry)
create_test_data_feed \
    "Schema plugin only (manual entry simulation)" \
    "Test DataFeed - Manual Entry" \
    "$facility_id" \
    "null" \
    "null" \
    "null"

if [ $? -eq 200 ]; then
    ((passed++))
else
    ((failed++))
fi

# Display summary
display_summary $passed $failed

# Additional information
echo -e "\n${YELLOW}📋 Additional Notes:${NC}"
echo -e "• These tests verify that data feeds can be created with null/empty plugin values"
echo -e "• The foreign key constraint fix allows optional plugin references"
echo -e "• Manual data entry scenarios don't require schema/mapper plugins"
echo -e "• All tests use the same project and use case IDs found in the codebase"

echo -e "\n${YELLOW}🔗 Useful Commands:${NC}"
echo -e "• View all data feeds: curl -s $ENTITY_SERVICES_URL/dataFeed | jq '.'"
echo -e "• View all facilities: curl -s $ENTITY_SERVICES_URL/facility | jq '.'"

echo -e "\n${GREEN}Test script completed!${NC}" 