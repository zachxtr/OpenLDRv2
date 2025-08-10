#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
BLUE='\033[0;34m'

# Log file setup
LOG_FILE="$(date +%Y%m%d_%H%M%S)_infrastructure_stop.log"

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
            elif [[ $message == *"Stopping "* ]]; then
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

# Function to stop a service
stop_service() {
    local service_name=$1
    local compose_file=$2
    log_message "TASK" "Stopping ${service_name}..."
    if docker compose --env-file .env -f "$compose_file" down; then
        log_message "INFO" "${service_name} stopped successfully"
    else
        log_message "ERROR" "Failed to stop ${service_name}"
    fi
}

# ==========================================
# Main Execution Flow
# ==========================================

# Initialize start time for duration tracking
SCRIPT_START_TIME=$(date +%s)

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${RED}Error: .env file not found. Please run setup.sh first.${NC}"
    exit 1
fi

# Load and export all variables from .env
echo -e "${YELLOW}Loading environment variables...${NC}"
set -a
source .env
set +a

# Clean up old logs now that we have LOG_FILE_KEPT_NUMBER
cleanup_logs

log_message "TASK" "Starting OpenLDR service shutdown..."

# Display container status before stopping
log_message "TASK" "Initial Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | tee -a "$LOG_FILE"

# Stop services in reverse order
stop_service "Kafka Server" "./openldr-kafka/docker-compose.yml"
stop_service "OpenSearch Server" "./openldr-opensearch/docker-compose.yml"
stop_service "MinIO Server" "./openldr-minio/docker-compose.yml"
stop_service "APISIX Server" "./openldr-apisix/docker-compose.yml"
stop_service "Redis Server" "./openldr-redis/docker-compose.yml"
stop_service "Keycloak Server" "./openldr-keycloak/docker-compose.yml"
stop_service "Database Server" "./openldr-internal-database/docker-compose.yml"

# Check if any containers are still using the network
if docker network inspect ${DOCKER_NETWORK_NAME} >/dev/null 2>&1; then
    if [ "$(docker network inspect ${DOCKER_NETWORK_NAME} -f '{{range .Containers}}{{.Name}} {{end}}')" = "" ]; then
        log_message "TASK" "Removing Docker network: ${DOCKER_NETWORK_NAME}"
        docker network rm ${DOCKER_NETWORK_NAME}
        log_message "INFO" "Network removed successfully"
    else
        log_message "WARNING" "Network ${DOCKER_NETWORK_NAME} is still in use, skipping removal"
    fi
fi

# Clean up any remaining containers
log_message "TASK" "Cleaning up remaining containers..."
docker rm -f $(docker ps -aq) 2>/dev/null || true
log_message "INFO" "Container cleanup completed"

# Display final container status
log_message "TASK" "Final Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | tee -a "$LOG_FILE"

log_message "TASK" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}"
