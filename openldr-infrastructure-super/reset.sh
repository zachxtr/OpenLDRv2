#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
BLUE='\033[0;34m'

# Log file setup
LOG_FILE="$(date +%Y%m%d_%H%M%S)_infrastructure_reset.log"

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

# Function to check if infrastructure is running
check_infrastructure() {
    local db_running=$(docker ps | grep -q "openldr-internal-db" && echo "true" || echo "false")
    local kafka_running=$(docker ps | grep -q "openldr-kafka" && echo "true" || echo "false")
    
    if [ "$db_running" = "true" ] || [ "$kafka_running" = "true" ]; then
        log_message "INFO" "OpenLDR Infrastructure appears to be running, stopping services before reset..."
        return 0
    else
        return 1
    fi
}

# ==========================================
# Main Execution Flow
# ==========================================

# Initialize start time for duration tracking
SCRIPT_START_TIME=$(date +%s)

# Get the directory where the script is located and set paths
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
MICROSERVICES_ENV="${SCRIPT_DIR}/../openldr-microservices-super/.env"
WEB_ENV="${SCRIPT_DIR}/../openldr-web/.env"

# Load LOG_FILE_KEPT_NUMBER if .env exists, otherwise use default
if [ -f .env ]; then
    set -a
    source .env
    set +a
fi

# Clean up old logs with the correct retention number
cleanup_logs

# Display welcome message
log_message "TASK" "Starting OpenLDR infrastructure reset process..."

# Check if infrastructure is running and stop services if it is
if check_infrastructure; then
    log_message "TASK" "Stopping all OpenLDR services..."

    # Run stop.sh
    if ! ./stop.sh; then
        log_message "ERROR" "Failed to stop services. Please check the stop.sh log for details."
        exit 1
    fi
fi

# Display volume status before cleanup
log_message "TASK" "Current Volume Status:"
docker volume ls | grep "openldr" | tee -a "$LOG_FILE"

# Ask user if they want to clean up current volumes and reset infrastructure
echo -e "${RED}⚠️  WARNING: VOLUME CLEANUP ⚠️${NC}"
read -p "Clean up volumes? (y/N): " REPLY
echo -e "${RED}This action will:${NC}"
echo -e "${RED}  • Remove ALL persistent data${NC}"
echo -e "${RED}  • Reset ALL infrastructure configurations${NC}"
echo -e "${RED}  • Delete ALL stored messages and files${NC}"
echo -e "${RED}  • Clear ALL user accounts and permissions${NC}"
echo -e "${GREEN}  • PRESERVE lab data records (openldr-lab-data volumes excluded)${NC}"
echo -e "Only proceed if you are sure you want to reset infrastructure to a fresh state."
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}The following volumes will be removed:${NC}"
    echo -e "${YELLOW}----------------------------------------${NC}"
    docker volume ls -q | grep "openldr" | grep -v "openldr-lab-data" | while read volume; do
        echo -e "${YELLOW}  • $volume${NC}"
    done
    echo -e "${YELLOW}----------------------------------------${NC}"
    echo -e "${GREEN}The following volumes will be PRESERVED:${NC}"
    echo -e "${GREEN}----------------------------------------${NC}"
    docker volume ls -q | grep "openldr-lab-data" | while read volume; do
        echo -e "${GREEN}  • $volume (lab data - preserved)${NC}"
    done
    echo -e "${GREEN}----------------------------------------${NC}"
    read -p "Proceed with removal? (y/N): " REPLY
    echo    # move to a new line
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${YELLOW}Cleaning up OpenLDR infrastructure volumes (preserving lab data)...${NC}"
        docker volume rm $(docker volume ls -q | grep "openldr" | grep -v "openldr-lab-data") 2>/dev/null || true
        echo -e "${GREEN}Infrastructure volumes cleaned up successfully${NC}"
        echo -e "${GREEN}Lab data volumes preserved for data persistence${NC}"
        
        # Display volume status after cleanup
        log_message "TASK" "Volume Status After Cleanup:"
        log_message "INFO" "Infrastructure volumes (removed):"
        docker volume ls | grep "openldr" | grep -v "openldr-lab-data" | tee -a "$LOG_FILE" || true
        log_message "INFO" "Lab data volumes (preserved):"
        docker volume ls | grep "openldr-lab-data" | tee -a "$LOG_FILE" || true
    else
        echo -e "${YELLOW}Volume cleanup cancelled. Exiting initialization.${NC}"
        exit 0
    fi
else
    echo -e "${YELLOW}Skipping volume cleanup. Exiting initialization.${NC}"
    exit 0
fi

# Delete existing .env files if they exist
log_message "TASK" "Removing existing .env files..."
if [ -f .env ]; then
    rm .env
    log_message "INFO" "Removed existing infrastructure .env file"
fi

if [ -f "$MICROSERVICES_ENV" ]; then
    rm "$MICROSERVICES_ENV"
    log_message "INFO" "Removed existing microservices .env file"
else
    log_message "INFO" "Microservices .env file not found (may not exist yet)"
fi

if [ -f "$WEB_ENV" ]; then
    rm "$WEB_ENV"
    log_message "INFO" "Removed existing web .env file"
else
    log_message "INFO" "Web .env file not found (may not exist yet)"
fi

# Display completion message
log_message "TASK" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}"
