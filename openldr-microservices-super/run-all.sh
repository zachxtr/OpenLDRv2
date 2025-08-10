#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Log file setup
LOG_FILE="$(date +%Y%m%d_%H%M%S)_microservices_run.log"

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
            elif [[ $message == *"Running "* ]]; then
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

# Function to check if a service is running
check_service_running() {
    local service_name=$1
    if docker ps | grep -q "$service_name"; then
        log_message "INFO" "$service_name is already running - skipping..."
        return 0
    else
        return 1
    fi
}

# Function to run a microservice with the specified mode
run_microservice() {
    local service_name=$1
    local service_dir=$2
    local mode_choice=$3
    
    log_message "TASK" "Running $service_name in $RUN_MODE mode..."
    if ! check_service_running "$service_name"; then
        # Export the mode choice so individual run.sh scripts can use it
        export OPENLDR_RUN_MODE_CHOICE=$mode_choice
        
        if ! bash ./$service_dir/run.sh 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | tee -a "$LOG_FILE"; then
            log_message "WARNING" "$service_name encountered issues - check log for details"
        else
            log_message "INFO" "$service_name run script completed"
        fi
        
        # Clean up the environment variable
        unset OPENLDR_RUN_MODE_CHOICE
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

# Clean up old logs
cleanup_logs

# Determine run mode
if [ -n "$1" ]; then
    # Mode provided as command line argument
    case "$1" in
        "production"|"prod")
            RUN_MODE="Production"
            MODE_CHOICE=3
            ;;
        "testing"|"test")
            RUN_MODE="Testing"
            MODE_CHOICE=2
            ;;
        *)
            echo -e "${RED}Error: Invalid mode '$1'${NC}"
            echo ""
            echo "Usage: $0 [testing|production]"
            echo "  testing    - Run all services in test mode (detached with live reload)"
            echo "  production - Run all services in production mode (detached, no live reload)"
            echo ""
            echo -e "${YELLOW}Note: For development mode, start microservices individually using their run.sh scripts.${NC}"
            exit 1
            ;;
    esac
else
    # Interactive mode selection
    echo ""
    echo -e "${BLUE}Select run mode for all microservices:${NC}"
    echo "1) Development (run microservices individually using their run.sh scripts)"
    echo "2) Testing (detached with live reload)"
    echo "3) Production (detached, no live reload)"
    echo ""
    read -p "Enter choice (2-3): " MODE_CHOICE
    
    case $MODE_CHOICE in
        1)
            echo -e "${YELLOW}For development mode, start microservices individually:${NC}"
            echo "  cd openldr-data-processing && ./run.sh"
            echo "  cd openldr-validation && ./run.sh"
            echo "  cd openldr-mapper && ./run.sh"
            echo "  (etc.)"
            exit 0
            ;;
        2)
            RUN_MODE="Testing"
            ;;
        3)
            RUN_MODE="Production"
            ;;
        *)
            echo -e "${RED}Invalid choice. Please select 2 (Testing) or 3 (Production).${NC}"
            exit 1
            ;;
    esac
fi

# Display welcome message
log_message "TASK" "Starting OpenLDR microservices in $RUN_MODE mode..."

# Check if infrastructure is running
log_message "TASK" "Verifying infrastructure services..."
if ! docker ps | grep -q "openldr-kafka"; then
    log_message "ERROR" "Kafka service is not running. Please start the infrastructure first."
    exit 1
fi

# Run services in the message processing chain
run_microservice "Data Processing Service" "openldr-data-processing" $MODE_CHOICE
run_microservice "Validation Service" "openldr-validation" $MODE_CHOICE
run_microservice "Mapper Service" "openldr-mapper" $MODE_CHOICE
run_microservice "External Storage Service" "openldr-external-storage" $MODE_CHOICE
run_microservice "Entity Services Service" "openldr-entity-services" $MODE_CHOICE
run_microservice "Plugin Service" "openldr-plugins" $MODE_CHOICE
run_microservice "Terminology Mapping Service" "openldr-terminology-mapping" $MODE_CHOICE

# PLACEHOLDER: for the notifications service

# Wait for services to stabilize
log_message "TASK" "Waiting for services to stabilize..."
sleep 10

# Display container status
log_message "TASK" "Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | sed 's/\x1b\[[0-9;]*m//g' | tee -a "$LOG_FILE"

# Display recent service logs
log_message "TASK" "Displaying recent service logs:"

local services=("openldr-data-processing" "openldr-validation" "openldr-mapper" "openldr-external-storage" "openldr-entity-services" "openldr-plugins" "openldr-terminology-mapping")

for service in "${services[@]}"; do
    if docker ps | grep -q "$service"; then
        log_message "TASK" "$service logs:"
        docker logs $service --tail 10 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | tee -a "$LOG_FILE"
        echo "" >> "$LOG_FILE"
    fi
done

# Display completion message
log_message "TASK" "Script completed!"
log_message "INFO" "All services started in $RUN_MODE mode"

# Mode-specific completion messages
case $MODE_CHOICE in
    2)
        echo -e "${GREEN}Services running in Testing mode.${NC}"
        echo "Services are detached with live reload enabled."
        echo "Use 'docker stop <service-name>' to stop individual services."
        echo "Use './stop.sh' to stop all services."
        ;;
    3)
        echo -e "${GREEN}Services running in Production mode.${NC}"
        echo "Services are detached and optimized for production."
        echo "Use 'docker stop <service-name>' to stop individual services."
        echo "Use './stop.sh' to stop all services."
        ;;
esac

log_message "INFO" "Log file: ${LOG_FILE}"
