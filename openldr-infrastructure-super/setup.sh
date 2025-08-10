#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
BLUE='\033[0;34m'

# Log file setup
LOG_FILE="$(date +%Y%m%d_%H%M%S)_infrastructure_setup.log"

# Function to format duration
format_duration() {
    local duration=$1
    printf "%02d:%02d" $((duration/60)) $((duration%60))
}

# Function to display and log messages with script duration
log_message() {
    local level=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    # Calculate script duration
    local current_time=$(date +%s)
    local script_duration=$((current_time - SCRIPT_START_TIME))
    
    # Format duration
    local script_duration_str=$(format_duration $script_duration)
    
    # Print to terminal with colors and cleaner format
    case $level in
        "TASK")
            echo -e "${YELLOW}$message${NC}"
            ;;
        "INFO")
            if [[ $message == *"successful"* ]]; then
                echo -e "${GREEN}✓ $message${NC}"
            elif [[ $message == *"Checking "* ]]; then
                echo -e "$message..."
            else
                echo -e "$message"
            fi
            ;;
        "WARNING")
            echo -e "${YELLOW}⚠ $message${NC}"
            ;;
        "ERROR")
            echo -e "${RED}✗ $message${NC}"
            ;;
    esac
    
    # Print to log file with full details
    echo "[$timestamp] [$level] [Runtime: $script_duration_str] $message" >> "$LOG_FILE"
}

# Function to clean up old log files
cleanup_logs() {
    local log_dir="."
    local max_logs=${LOG_FILE_KEPT_NUMBER:-10}  # Use LOG_FILE_KEPT_NUMBER from .env, default to 10 if not set
    
    log_message "TASK" "Cleaning up old log files (keeping ${max_logs} most recent)..."
    # List all log files, sort by modification time (newest first), and keep only the most recent ones
    find "$log_dir" -name "*.log" -type f -printf '%T+ %p\n' | \
    sort -r | \
    tail -n +$((max_logs + 1)) | \
    cut -d' ' -f2- | \
    xargs -r rm -f
    
    log_message "INFO" "Log cleanup successful"
}

# Function to get total system memory in GB
get_total_memory() {
    local total_mem=$(free -g | awk '/^Mem:/{print $2}')
    echo $total_mem
}

# Function to get total CPU cores
get_total_cores() {
    local total_cores=$(nproc)
    echo $total_cores
}

# Function to update .env file
update_env_file() {
    local file=$1
    local key=$2
    local value=$3
    if grep -q "^${key}=" "$file"; then
        sed -i "s|^${key}=.*|${key}=${value}|" "$file"
        log_message "INFO" "Updated ${key} in ${file}"
    else
        echo "${key}=${value}" >> "$file"
        log_message "INFO" "Added ${key} to ${file}"
    fi
}

# Function to check if a port is available
check_port() {
    local port=$1
    if lsof -Pi :${port} -sTCP:LISTEN -t >/dev/null ; then
        log_message "ERROR" "Port ${port} is already in use"
        return 1
    fi
    log_message "INFO" "Port ${port} is available"
    return 0
}

# Function to get system information based on OS
get_system_info() {
    log_message "TASK" "Gathering system information..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        MACHINE_NAME=$(scutil --get ComputerName)
        MAC_ADDRESS=$(ifconfig en0 | grep ether | awk '{print $2}')
        IP_ADDRESSES=$(ifconfig | grep 'inet ' | grep -v '127.0.0.1' | awk '{print $2}')
        IP_DESCRIPTIONS=("Local network IP (recommended for local development)")
    elif grep -qi microsoft /proc/version; then
        # WSL
        MACHINE_NAME=$(hostname)
        MAC_ADDRESS=$(ip link show eth0 | grep -oP '(?<=ether\s)[0-9a-f:]+')
        WSL_IP=$(ip addr show eth0 | grep -oP '(?<=inet\s)\d+(\.\d+){3}')
        WINDOWS_HOST_IP=$(ip route show | grep -i 'default via' | awk '{print $3}')
        EXTERNAL_IP=$(curl -s ifconfig.me)
        IP_ADDRESSES="$WSL_IP"$'\n'"$WINDOWS_HOST_IP"$'\n'"$EXTERNAL_IP"
        IP_DESCRIPTIONS=(
            "WSL IP (for internal WSL access)"
            "Windows Host IP (for cross-WSL/Windows access)"
            "External IP (for public access)"
        )
    else
        # Native Linux
        MACHINE_NAME=$(hostname)
        MAC_ADDRESS=$(ip link show | grep -v 'lo:' | grep -oP '(?<=ether\s)[0-9a-f:]+' | head -n 1)
        IP_ADDRESSES=$(ip -br addr | grep -v '^lo' | awk '{print $3}' | cut -d/ -f1)
        IP_DESCRIPTIONS=("Local network IP (recommended for local development)")
    fi
    
    # If MAC address is empty, try alternative method
    if [ -z "$MAC_ADDRESS" ]; then
        MAC_ADDRESS=$(cat /sys/class/net/*/address 2>/dev/null | grep -v "00:00:00:00:00:00" | head -n 1)
    fi
    
    # Format the host environment name
    HOST_ENVIRONMENT="${MACHINE_NAME}-${MAC_ADDRESS//:/}"
    log_message "INFO" "System information gathered successfully"
}

# ==========================================
# Main Execution Flow
# ==========================================

# Initialize start time for duration tracking

SCRIPT_START_TIME=$(date +%s)

log_message "TASK" "OpenLDR Infrastructure, Microservices, and Web Setup"

# Source the .env files for infrastructure, microservices, and web to access global variables.
MICROSERVICES_ENV="../openldr-microservices-super/.env"
WEB_ENV="../openldr-web/.env"

# Check if infrastructure .env exists
if [ ! -f .env ] || grep -q "environment:" .env; then
    log_message "TASK" "Creating infrastructure .env file from template..."
    if [ ! -f ".env.template" ]; then
        log_message "ERROR" "Infrastructure .env.template file not found"
        exit 1
    fi
    cp .env.template .env
    log_message "INFO" "Created infrastructure .env file from template"
else
    log_message "INFO" "Infrastructure .env file already exists."
fi

# Check if microservices .env exists
if [ ! -f "$MICROSERVICES_ENV" ]; then
    log_message "TASK" "Creating microservices .env file from template..."
    if [ ! -f "../openldr-microservices-super/.env.template" ]; then
        log_message "ERROR" "Microservices .env.template file not found"
        exit 1
    fi
    cp "../openldr-microservices-super/.env.template" "$MICROSERVICES_ENV"
    log_message "INFO" "Created microservices .env file from template"
else
    log_message "INFO" "Microservices .env file already exists."
fi

# Check if web .env exists
if [ ! -f "$WEB_ENV" ]; then
    log_message "TASK" "Creating web .env file from template..."
    if [ ! -f "../openldr-web/.env.template" ]; then
        log_message "ERROR" "Web .env.template file not found"
        exit 1
    fi
    cp "../openldr-web/.env.template" "$WEB_ENV"
    log_message "INFO" "Created web .env file from template"
else
    log_message "INFO" "Web .env file already exists."
fi

# Source the .env files for infrastructure, microservices, and web to access global variables.
source .env
source "$MICROSERVICES_ENV"
# Note: Web .env file doesn't need to be sourced as it only contains VITE_ variables for frontend

# Get system information
get_system_info

# Display available IP addresses with descriptions
log_message "TASK" "Available IP addresses:"
IFS=$'\n' read -d '' -r -a IP_ARRAY <<< "$IP_ADDRESSES" || true
for i in "${!IP_ARRAY[@]}"; do
    log_message "INFO" "$((i+1)). ${IP_ARRAY[$i]}"
    log_message "INFO" "   ${IP_DESCRIPTIONS[$i]}"
done

# Ask user to select IP
read -p "Select IP address (1-${#IP_ARRAY[@]}): " IP_SELECTION
if [[ "$IP_SELECTION" =~ ^[0-9]+$ ]] && [ "$IP_SELECTION" -ge 1 ] && [ "$IP_SELECTION" -le "${#IP_ARRAY[@]}" ]; then
    HOST_IP=${IP_ARRAY[$((IP_SELECTION-1))]}
    log_message "INFO" "Selected IP: ${HOST_IP}"
    log_message "INFO" "Description: ${IP_DESCRIPTIONS[$((IP_SELECTION-1))]}"
else
    log_message "ERROR" "Invalid selection. Using first available IP."
    HOST_IP=${IP_ARRAY[0]}
    log_message "INFO" "Description: ${IP_DESCRIPTIONS[0]}"
fi

# Update the .env file with the selected IP and host environment
log_message "TASK" "Updating infrastructure .env file host environment: ${HOST_ENVIRONMENT} and host IP: ${HOST_IP}"
update_env_file ".env" "HOST_IP" "${HOST_IP}"
update_env_file ".env" "DOCKER_HOST_IP" "${HOST_IP}"
update_env_file ".env" "HOST_ENVIRONMENT" "${HOST_ENVIRONMENT}"
update_env_file ".env" "KEYCLOAK_HOSTNAME" "${HOST_IP}"

# Also update the microservices .env file with the selected IP
log_message "TASK" "Updating microservices .env file host environment: ${HOST_ENVIRONMENT} and host IP: ${HOST_IP}"
update_env_file "$MICROSERVICES_ENV" "HOST_IP" "${HOST_IP}"
update_env_file "$MICROSERVICES_ENV" "DOCKER_HOST_IP" "${HOST_IP}"
update_env_file "$MICROSERVICES_ENV" "HOST_ENVIRONMENT" "${HOST_ENVIRONMENT}"

# Also update the web .env file with the selected IP and values from infrastructure .env
log_message "TASK" "Updating web .env file with host IP and infrastructure configuration"
update_env_file "$WEB_ENV" "VITE_API_BASE_URL" "http://${HOST_IP}:${APISIX_ADMIN_PORT}"
update_env_file "$WEB_ENV" "VITE_KEYCLOAK_URL" "http://${HOST_IP}:${KEYCLOAK_PORT}"
update_env_file "$WEB_ENV" "VITE_KEYCLOAK_CLIENT_SECRET" "${KEYCLOAK_CLIENT_SECRET}"

# Update Admin Dashboard URLs
log_message "TASK" "Updating Admin Dashboard URLs in web .env file"
update_env_file "$WEB_ENV" "VITE_APISIX_DASHBOARD_URL" "http://${HOST_IP}:${APISIX_DASHBOARD_PORT}"
update_env_file "$WEB_ENV" "VITE_KEYCLOAK_DASHBOARD_URL" "http://${HOST_IP}:${KEYCLOAK_PORT}"
update_env_file "$WEB_ENV" "VITE_MINIO_DASHBOARD_URL" "http://${HOST_IP}:${MINIO_CONSOLE_PORT}"
update_env_file "$WEB_ENV" "VITE_OPENSEARCH_DASHBOARD_URL" "http://${HOST_IP}:${OPENSEARCH_DASHBOARD_PORT}"
update_env_file "$WEB_ENV" "VITE_REDIS_DASHBOARD_URL" "http://${HOST_IP}:${REDIS_INSIGHT_PORT}"
update_env_file "$WEB_ENV" "VITE_KAFKA_DASHBOARD_URL" "http://${HOST_IP}:${KAFKA_CONDUKTOR_PORT}"

# Ask about log file retention
echo -e "\n${YELLOW}Log File Retention${NC}"
echo -e "How many log files would you like to keep at each super project folder (infrastructure and microservices)?"
echo -e "Note: Each log file contains detailed information about script outcomes"
read -p "Enter number (default is 10): " LOG_FILES_TO_KEEP
LOG_FILES_TO_KEEP=${LOG_FILES_TO_KEEP:-10}

# Validate input
if ! [[ "$LOG_FILES_TO_KEEP" =~ ^[0-9]+$ ]] || [ "$LOG_FILES_TO_KEEP" -lt 1 ]; then
    log_message "ERROR" "Invalid input. Using default value of 10."
    LOG_FILES_TO_KEEP=5
fi

# Update .env files with log retention setting (infrastructure and microservices only)
update_env_file ".env" "LOG_FILE_KEPT_NUMBER" "${LOG_FILES_TO_KEEP}"
update_env_file "$MICROSERVICES_ENV" "LOG_FILE_KEPT_NUMBER" "${LOG_FILES_TO_KEEP}"
log_message "INFO" "Log retention set to ${LOG_FILES_TO_KEEP} files in infrastructure and microservices projects"

# Get system resources
TOTAL_MEMORY=$(get_total_memory)
TOTAL_CORES=$(get_total_cores)

echo -e "\n${YELLOW}System Resources Detected:${NC}"
echo -e "Total Memory: ${GREEN}${TOTAL_MEMORY}GB${NC}"
echo -e "Total CPU Cores: ${GREEN}${TOTAL_CORES}${NC}"

echo -e "\n${YELLOW}Resource Limit Options:${NC}"
echo -e "1. Dev default limits (recommended for development)"
echo -e "   Standard services: ${GREEN}${DEV_MEMORY_LIMIT}${NC} memory, ${GREEN}${DEV_CPU_LIMIT}${NC} CPU"
echo -e "   Memory-intensive: ${GREEN}$(( ${DEV_MEMORY_LIMIT%m} * 2 ))m${NC} memory, ${GREEN}${DEV_CPU_LIMIT}${NC} CPU"
echo -e "2. Double the default limits"
echo -e "   Standard services: ${GREEN}$(( ${DEV_MEMORY_LIMIT%m} * 2 ))m${NC} memory, ${GREEN}$(echo "scale=1; ${DEV_CPU_LIMIT} * 2" | bc)${NC} CPU"
echo -e "   Memory-intensive: ${GREEN}$(( ${DEV_MEMORY_LIMIT%m} * 4 ))m${NC} memory, ${GREEN}$(echo "scale=1; ${DEV_CPU_LIMIT} * 2" | bc)${NC} CPU"
echo -e "3. No resource limits"
read -p "Choose an option (1-3): " RESOURCE_OPTION

case $RESOURCE_OPTION in
    1)
        # Use dev limits as is
        MEMORY_LIMIT=${DEV_MEMORY_LIMIT}
        CPU_LIMIT=${DEV_CPU_LIMIT}
        ;;
    2)
        # Double the dev limits
        MEMORY_LIMIT=$(( ${DEV_MEMORY_LIMIT%m} * 2 ))m
        # Handle CPU calculation properly by removing decimal point and adding it back
        CPU_LIMIT=$(echo "scale=1; ${DEV_CPU_LIMIT} * 2" | bc)
        ;;
    3)
        # No limits
        MEMORY_LIMIT=""
        CPU_LIMIT=""
        ;;
    *)
        log_message "ERROR" "Invalid option. Using dev default limits."
        MEMORY_LIMIT=${DEV_MEMORY_LIMIT}
        CPU_LIMIT=${DEV_CPU_LIMIT}
        ;;
esac

if [ -z "$MEMORY_LIMIT" ]; then
    echo -e "\n${YELLOW}Resource Limits:${NC}"
    echo -e "${GREEN}No resource limits will be set${NC}"
    echo -e "Services will be able to use all available system resources"
else
    echo -e "\n${YELLOW}Service Resource Limits:${NC}"
    echo -e "Standard services (OpenSearch, APISIX, MinIO, MySQL):"
    echo -e "  Memory: ${GREEN}${MEMORY_LIMIT}${NC} each"
    echo -e "  CPU: ${GREEN}${CPU_LIMIT}${NC} of one core each"
    echo -e "\nMemory-intensive services (Kafka, Keycloak, Redis):"
    echo -e "  Memory: ${GREEN}$(( ${MEMORY_LIMIT%m} * 2 ))m${NC} each"
    echo -e "  CPU: ${GREEN}${CPU_LIMIT}${NC} of one core each"
fi

# update .env file with resource limits
if [ -n "$MEMORY_LIMIT" ]; then
    log_message "TASK" "Updating .env file with resource limits..."
    # Standard services (base memory)
    update_env_file ".env" "OPENSEARCH_MEMORY" "${MEMORY_LIMIT}"
    update_env_file ".env" "APISIX_MEMORY" "${MEMORY_LIMIT}"
    update_env_file ".env" "MINIO_MEMORY" "${MEMORY_LIMIT}"

    # Memory-intensive services (2x base)
    update_env_file ".env" "KAFKA_MEMORY" "$(( ${MEMORY_LIMIT%m} * 2 ))m"
    update_env_file ".env" "KEYCLOAK_MEMORY" "$(( ${MEMORY_LIMIT%m} * 2 ))m"
    update_env_file ".env" "REDIS_MEMORY" "$(( ${MEMORY_LIMIT%m} * 2 ))m"

    # CPU limits for all services
    update_env_file ".env" "OPENSEARCH_CPU_LIMIT" "${CPU_LIMIT}"
    update_env_file ".env" "APISIX_CPU_LIMIT" "${CPU_LIMIT}"
    update_env_file ".env" "MINIO_CPU_LIMIT" "${CPU_LIMIT}"
    update_env_file ".env" "KAFKA_CPU_LIMIT" "${CPU_LIMIT}"
    update_env_file ".env" "KEYCLOAK_CPU_LIMIT" "${CPU_LIMIT}"
    update_env_file ".env" "REDIS_CPU_LIMIT" "${CPU_LIMIT}"
    log_message "INFO" "Resource limits updated successfully"
else
    log_message "TASK" "Setting empty resource limits in .env file..."
    # Set empty values for resource limits
    for service in OPENSEARCH APISIX MINIO MYSQL KAFKA KEYCLOAK REDIS; do
        update_env_file ".env" "${service}_MEMORY" ""
        update_env_file ".env" "${service}_CPU_LIMIT" ""
    done
    log_message "INFO" "Resource limits cleared successfully"
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    log_message "ERROR" "Docker is not running"
    exit 1
fi


# Check all required ports
log_message "TASK" "Checking required ports..."
PORTS=(
    # Infrastructure Ports
    ${MYSQL_PORT}
    ${KEYCLOAK_DB_PORT}
    ${KEYCLOAK_PORT}
    ${MINIO_API_PORT}
    ${MINIO_CONSOLE_PORT}
    ${OPENSEARCH_PORT}
    ${OPENSEARCH_DASHBOARD_PORT}
    ${KAFKA_EXTERNAL_PORT}
    ${KAFKA_DOCKER_PORT}
    ${KAFKA_CONNECT_PORT}
    ${KAFKA_CONDUKTOR_PORT}
    ${APISIX_PORT}
    ${APISIX_ADMIN_PORT}
    ${APISIX_HTTPS_PORT}
    ${APISIX_DASHBOARD_PORT}
    ${REDIS_PORT}
    ${REDIS_INSIGHT_PORT}
    
    # Microservices Ports
    ${DATA_PROCESSING_PORT}
    ${ENTITY_SERVICES_PORT}
    ${EXTERNAL_STORAGE_PORT}
    ${MAPPER_PORT}
    ${NOTIFICATIONS_PORT}
    ${PLUGIN_PORT}
    ${TERMINOLOGY_MAPPING_PORT}
    ${VALIDATION_PORT}
)

PORT_ERROR=0
for port in "${PORTS[@]}"; do
    if ! check_port ${port}; then
        PORT_ERROR=1
    fi
done

if [ ${PORT_ERROR} -eq 1 ]; then
    log_message "ERROR" "Please resolve port conflicts before continuing"
    exit 1
fi

log_message "INFO" "All ports are available"

# Set the environment variable and clean up old logs now that user has configured their desired retention setting
export LOG_FILE_KEPT_NUMBER="$LOG_FILES_TO_KEEP"
cleanup_logs

log_message "TASK" "Setup script for environment configuration completed!"
log_message "INFO" "Log file: ${LOG_FILE}"
