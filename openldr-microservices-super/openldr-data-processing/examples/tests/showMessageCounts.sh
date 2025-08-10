#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

# Function to get index count
get_index_count() {
    local index=$1
    local count=$(curl -s "localhost:9200/${index}/_count" 2>/dev/null | jq '.count' 2>/dev/null)
    if [ "$count" = "null" ] || [ -z "$count" ]; then
        echo "0"
    else
        echo $count
    fi
}

# Function to list all indexes
list_indexes() {
    echo -e "\n${YELLOW}Available OpenSearch Indexes:${NC}"
    local indexes=$(curl -s "localhost:9200/_cat/indices?v" 2>/dev/null)
    if [ $? -eq 0 ] && [ ! -z "$indexes" ]; then
        echo "$indexes" | grep -E "(index|inbound)" || echo -e "${RED}No indexes found${NC}"
    else
        echo -e "${RED}Unable to connect to OpenSearch (localhost:9200)${NC}"
    fi
}

# Function to display current message counts
show_current_counts() {
    echo -e "\n${YELLOW}Current Message Counts:${NC}"
    echo -e "${GREEN}Raw Inbound:${NC} $(get_index_count 'raw-inbound') messages"
    echo -e "${GREEN}Validated Inbound:${NC} $(get_index_count 'validated-inbound') messages"
    echo -e "${GREEN}Mapped Inbound:${NC} $(get_index_count 'mapped-inbound') messages"
    echo -e "${GREEN}Processed Inbound:${NC} $(get_index_count 'processed-inbound') messages"
}

# Function to check OpenSearch connectivity
check_opensearch() {
    echo -e "${BLUE}Checking OpenSearch connectivity...${NC}"
    local health=$(curl -s "localhost:9200/_cluster/health" 2>/dev/null | jq -r '.status' 2>/dev/null)
    if [ "$health" = "green" ] || [ "$health" = "yellow" ]; then
        echo -e "${GREEN}✓ OpenSearch is accessible (status: $health)${NC}"
        return 0
    else
        echo -e "${RED}✗ OpenSearch is not accessible at localhost:9200${NC}"
        return 1
    fi
}

# Main script
echo -e "${YELLOW}OpenLDR Message Count Monitor${NC}"
echo "Displaying current OpenSearch indexes and message counts..."

# Check if OpenSearch is running
if check_opensearch; then
    # Display indexes
    list_indexes
    
    # Display message counts
    show_current_counts
    
    # Display monitoring information
    echo -e "\n${YELLOW}Monitoring Dashboards:${NC}"
    echo -e "${GREEN}MinIO Console:${NC} http://localhost:7001"
    echo -e "${GREEN}Kafka Conduktor:${NC} http://localhost:8082"
    echo -e "${GREEN}OpenSearch Dashboard:${NC} http://localhost:5601"
    
    echo -e "\n${YELLOW}For detailed queries, use OpenSearch Dev Tools:${NC}"
    echo "http://localhost:5601/app/dev_tools#/console"
else
    echo -e "\n${RED}Please ensure OpenSearch is running and accessible.${NC}"
    exit 1
fi 