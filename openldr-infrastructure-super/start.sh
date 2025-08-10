#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
BLUE='\033[0;34m'

# Log file setup
LOG_FILE="$(date +%Y%m%d_%H%M%S)_infrastructure_start.log"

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
            elif [[ $message == *"http://localhost:"* ]]; then
                # Color URLs green
                echo -e "${GREEN}$message${NC}"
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

# Function to check if a port is available
check_port() {
    local port=$1
    local service=$2

    if lsof -i :$port > /dev/null; then
        log_message "ERROR" "Port $port is already in use. Please check if $service is already running or if another service is using this port."
        return 1
    else
        log_message "INFO" "Port $port is available for $service"
        return 0
    fi
}

# Function to check system environment resources
check_environment() {
    log_message "TASK" "Reviewing system environment resources..."
    
    # Check available memory
    local available_mem=$(free -m | awk '/Mem:/ {print $7}')
    if [ "$available_mem" -lt 2048 ]; then
        log_message "WARNING" "Low memory available: ${available_mem}MB"
    else
        log_message "INFO" "Available memory: ${available_mem}MB"
    fi
    
    # Check disk space
    local disk_space=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [ "$disk_space" -gt 90 ]; then
        log_message "WARNING" "Low disk space: ${disk_space}%"
    else
        log_message "INFO" "Available disk space: $((100 - disk_space))%"
    fi
}

# Function to start a service
start_service() {
    local service_name=$1
    local compose_file=$2

    log_message "TASK" "Starting ${service_name}..."
    
    # Check port availability before starting
    local ports=$(grep "ports:" "$compose_file" | awk '{print $3}' | cut -d: -f1)
    for port in $ports; do
        if ! check_port "$port" "$service_name"; then
            return 1
        fi
    done
    
    if docker compose --env-file .env -f "$compose_file" up -d; then
        log_message "INFO" "$service_name containers started"
        return 0
    else
        log_message "ERROR" "Failed to start $service_name"
        return 1
    fi
}

# ==========================================
# Main Execution Flow
# ==========================================

# Initialize start time for duration tracking
SCRIPT_START_TIME=$(date +%s)

# Check if .env exists
if [ ! -f .env ]; then
    log_message "ERROR" ".env file not found. Please run setup.sh first."
    exit 1
fi
# Load and export all variables from .env
log_message "TASK" "Loading environment variables..."
set -a
source .env
set +a

# Clean up old logs before starting
cleanup_logs

# Check system resources
check_environment

# Create network if it doesn't exist
if ! docker network ls | grep -q "${DOCKER_NETWORK_NAME}"; then
    log_message "TASK" "Creating Docker network: ${DOCKER_NETWORK_NAME}"
    docker network create ${DOCKER_NETWORK_NAME}
    # Add a small delay to ensure network is fully propagated
    sleep 2
fi

# Start services in order
log_message "TASK" "Starting services..."

start_service "Database Server" "./openldr-internal-database/docker-compose.yml"
start_service "Keycloak Server" "./openldr-keycloak/docker-compose.yml"
start_service "Redis Server" "./openldr-redis/docker-compose.yml"
start_service "APISIX Server" "./openldr-apisix/docker-compose.yml"
start_service "MinIO Server" "./openldr-minio/docker-compose.yml"
start_service "OpenSearch Server" "./openldr-opensearch/docker-compose.yml"
start_service "Kafka Server" "./openldr-kafka/docker-compose.yml"

# Display container status
log_message "TASK" "Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | tee -a "$LOG_FILE"

# Display completion message
log_message "TASK" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}"
log_message "INFO" "Monitor and administer infrastructure services from their services URLs."

# Display service URLs
log_message "TASK" "Service URLs:"
log_message "INFO" "- APISIX Dashboard: http://localhost:${APISIX_DASHBOARD_PORT}"
log_message "INFO" "- Keycloak Dashboard: http://localhost:${KEYCLOAK_PORT}"
log_message "INFO" "- MinIO Dashboard (Console): http://localhost:${MINIO_CONSOLE_PORT}"
log_message "INFO" "- OpenSearch Dashboard: http://localhost:${OPENSEARCH_DASHBOARD_PORT}"
log_message "INFO" "- Redis Dashboard (Insight): http://localhost:${REDIS_INSIGHT_PORT}"
log_message "INFO" "- Kafka Dashboard (Conduktor): http://localhost:${KAFKA_CONDUKTOR_PORT}"
