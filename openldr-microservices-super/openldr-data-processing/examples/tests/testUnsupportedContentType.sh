#!/bin/bash

# Test script for unsupported content type validation

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}Testing Unsupported Content Type Validation${NC}"
echo ""

# Function to get token
get_token() {
    local token_response=$(curl -s -X POST \
        http://localhost:8080/realms/openldr-realm/protocol/openid-connect/token \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'client_id=550e8400-e29b-41d4-a716-446655440000' \
        -d 'client_secret=tWEwsAqCgT9rncbeaI6z7c1umLXCbman')
    echo $token_response | grep -o '"access_token":"[^"]*' | cut -d'"' -f4
}

echo -e "${YELLOW}Getting authentication token...${NC}"
TOKEN=$(get_token)
if [ -z "$TOKEN" ]; then
    echo -e "${RED}Failed to get token. Exiting.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Token obtained${NC}"
echo ""

# Test 1: Unsupported content type
echo -e "${YELLOW}📄 Test 1: Sending Unsupported Content Type (application/yaml)${NC}"
RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/yaml' \
    -d 'test: data
version: 1.0
items:
  - name: test')

echo -e "${RED}Response: $RESPONSE${NC}"
echo ""

# Test 2: Another unsupported content type
echo -e "${YELLOW}📄 Test 2: Sending Unsupported Content Type (application/protobuf)${NC}"
RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/protobuf' \
    -d 'binary data here')

echo -e "${RED}Response: $RESPONSE${NC}"
echo ""

# Test 3: Missing content type (should default to application/octet-stream)
echo -e "${YELLOW}📄 Test 3: Missing Content-Type Header${NC}"
RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -d 'data without content type')

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# Test 4: Supported content type (should work)
echo -e "${YELLOW}📄 Test 4: Supported Content Type (text/plain)${NC}"
RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: text/plain' \
    -d 'This should work fine')

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

echo -e "${BLUE}Content Type Validation Test Complete!${NC}" 