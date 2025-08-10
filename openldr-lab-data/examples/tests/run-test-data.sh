#!/bin/bash

# OpenLDR Lab Data - Test Data Script Runner
# This script adds sample records to the lab data database for testing

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$(dirname "$SCRIPT_DIR")")"

echo -e "${BLUE}🔬 OpenLDR Lab Data - Test Data Script${NC}"
echo -e "${BLUE}=====================================${NC}\n"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js to run this script.${NC}"
    exit 1
fi

# Check if the test script exists
TEST_SCRIPT="$SCRIPT_DIR/add-sample-records.js"
if [ ! -f "$TEST_SCRIPT" ]; then
    echo -e "${RED}❌ Test script not found: $TEST_SCRIPT${NC}"
    exit 1
fi

# Check if API is running
echo -e "${YELLOW}🔍 Checking if API is running...${NC}"
if curl -s http://localhost:3009/api/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ API is running on port 3009${NC}\n"
else
    echo -e "${RED}❌ API is not running on port 3009${NC}"
    echo -e "${YELLOW}💡 Please start the lab data API first:${NC}"
    echo -e "   cd $PROJECT_ROOT"
    echo -e "   ./start.sh"
    echo -e "\n   Then run this script again."
    exit 1
fi

# Run the test script
echo -e "${YELLOW}🚀 Running test data script...${NC}\n"
cd "$SCRIPT_DIR"

if node add-sample-records.js; then
    echo -e "\n${BLUE}📋 You can now test the API endpoints:${NC}"
    echo -e "   • ${YELLOW}curl http://localhost:3009/api/patients${NC}"
    echo -e "   • ${YELLOW}curl http://localhost:3009/api/requests${NC}"
    echo -e "   • ${YELLOW}curl http://localhost:3009/api/results${NC}"
else
    echo -e "\n${RED}❌ Test data script failed${NC}"
    exit 1
fi 