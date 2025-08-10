#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
BLUE='\033[0;34m'

# Log file setup
LOG_FILE="$(date +%Y%m%d_%H%M%S)_infrastructure_init.log"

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
    
    log_message "TASK" "Cleaning up old init log files (keeping ${max_logs} most recent)..."
    # List all log files, sort by modification time (newest first), and keep only the most recent ones
    find "$log_dir" -name "*init.log" -type f -printf '%T+ %p\n' | \
    sort -r | \
    tail -n +$((max_logs + 1)) | \
    cut -d' ' -f2- | \
    xargs -r rm -f
    
    log_message "INFO" "Log cleanup successful"
}

# Function to update .env file
update_env_file() {
    local file=$1
    local key=$2
    local value=$3
    if grep -q "^${key}=" "$file"; then
        sed -i "s|^${key}=.*|${key}=${value}|" "$file"
    else
        echo "${key}=${value}" >> "$file"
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

# Check if infrastructure is running, start if not
log_message "TASK" "Checking if infrastructure services are running..."
# Check for specific infrastructure services 
INFRASTRUCTURE_SERVICES=(
    "openldr-keycloak"
    "openldr-apisix"
    "openldr-opensearch"
    "openldr-db"
    "openldr-kafka"
    "openldr-minio"
)

# Check if ALL infrastructure services are running
infrastructure_running=true
for service in "${INFRASTRUCTURE_SERVICES[@]}"; do
    if ! docker ps --format "table {{.Names}}" | grep -q "^${service}$"; then
        infrastructure_running=false
        log_message "INFO" "Missing infrastructure service: ${service}"
        break
    fi
done

if [ "$infrastructure_running" = false ]; then
    log_message "INFO" "Infrastructure services not running. Starting services..."
    if ! bash ./start.sh 2>&1 | tee -a "$LOG_FILE"; then
        log_message "ERROR" "Failed to start infrastructure services. Please check the logs and try again."
        exit 1
    fi
    log_message "INFO" "Infrastructure services started successfully"
    
    # Wait a moment for services to fully start
    log_message "INFO" "Waiting for services to stabilize for 15 seconds..."
    sleep 15
else
    log_message "INFO" "Infrastructure services are already running"
fi

# Load and export all variables from .env
echo -e "${YELLOW}Loading environment variables...${NC}"
set -a
source .env
set +a

cleanup_logs

log_message "TASK" "Starting OpenLDR infrastructure services initialization..."

# Display container status
log_message "TASK" "Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | tee -a "$LOG_FILE"

# Initialize services in the correct order
log_message "TASK" "Initializing Keycloak..."
if ! bash ./openldr-keycloak/init.sh 2>&1 | tee -a "$LOG_FILE"; then
    log_message "WARNING" "Keycloak initialization encountered issues - check log for details"
else
    log_message "INFO" "Keycloak initialized script completed"
    # Update microservices .env with Keycloak configuration
    log_message "TASK" "Updating microservices .env with Keycloak configuration..."
    MICROSERVICES_ENV="../openldr-microservices-super/.env"
    update_env_file "$MICROSERVICES_ENV" "KEYCLOAK_REALM" "$KEYCLOAK_REALM"
    update_env_file "$MICROSERVICES_ENV" "KEYCLOAK_CLIENT_ID" "$KEYCLOAK_CLIENT_ID"
    update_env_file "$MICROSERVICES_ENV" "KEYCLOAK_CLIENT_SECRET" "$KEYCLOAK_CLIENT_SECRET"
    update_env_file "$MICROSERVICES_ENV" "KEYCLOAK_HOSTNAME" "$KEYCLOAK_HOSTNAME"
    update_env_file "$MICROSERVICES_ENV" "KEYCLOAK_PORT" "$KEYCLOAK_PORT"
    log_message "INFO" "Keycloak configuration updated in microservices .env"
fi

log_message "TASK" "Initializing Internal Database..."
if ! bash ./openldr-internal-database/init.sh 2>&1 | tee -a "$LOG_FILE"; then
    log_message "WARNING" "Internal Database initialization encountered issues - check log for details"
else
    log_message "INFO" "Internal Database initialization script completed"
fi

log_message "TASK" "Initializing APISIX routes..."
if ! bash ./openldr-apisix/init.sh 2>&1 | tee -a "$LOG_FILE"; then
    log_message "WARNING" "APISIX route initialization encountered issues - check log for details"
else
    log_message "INFO" "APISIX routes initialized script completed"
fi

log_message "TASK" "Initializing MinIO..."
if ! bash ./openldr-minio/init.sh 2>&1 | tee -a "$LOG_FILE"; then
    log_message "WARNING" "MinIO initialization encountered issues - check log for details"
else
    log_message "INFO" "MinIO initialization script completed"
fi

log_message "TASK" "Initializing Kafka Connect -> OpenSearch..."
if ! bash ./openldr-kafka/init.sh 2>&1 | tee -a "$LOG_FILE"; then
    log_message "WARNING" "Kafka Connect initialization encountered issues - check log for details"
else
    log_message "INFO" "Kafka Connect initialization script completed"
fi

# Display completion message
log_message "TASK" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}"
