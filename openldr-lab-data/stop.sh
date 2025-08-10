#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Log file setup - use absolute path to ensure logs stay in the root directory
LOG_FILE="${SCRIPT_DIR}/$(date +%Y%m%d_%H%M%S)_lab_data_stop.log"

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
    local max_logs=${LOG_FILE_KEPT_NUMBER:-10}  # Use LOG_FILE_KEPT_NUMBER from .env, default to 10 if not set
    
    log_message "TASK" "Cleaning up old log files (keeping ${max_logs} most recent)..."
    # List all log files, sort by modification time (newest first), and keep only the most recent ones
    find "$SCRIPT_DIR" -name "*lab_data_*.log" -type f -printf '%T+ %p\n' | \
    sort -r | \
    tail -n +$((max_logs + 1)) | \
    cut -d' ' -f2- | \
    xargs -r rm -f
    
    log_message "INFO" "Log cleanup successful"
}

# ==========================================
# Main Execution Flow
# ==========================================

# Initialize start time for duration tracking
SCRIPT_START_TIME=$(date +%s)

# Load environment variables if .env exists
if [ -f .env ]; then
    set -a
    source .env
    set +a
    log_message "TASK" "Loaded environment variables from .env"
else
    log_message "WARNING" ".env file not found, using default values"
fi

# Clean up old logs before starting
cleanup_logs

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    log_message "ERROR" "Docker is not running. Cannot stop containers."
    exit 1
fi

# Stop the API first
log_message "TASK" "Stopping OpenLDR Lab Data API..."
cd openldr-lab-data-api
if docker compose down; then
    log_message "INFO" "API containers stopped"
else
    log_message "WARNING" "API containers may not have been running or failed to stop"
fi
cd ..

# Stop the database
log_message "TASK" "Stopping OpenLDR Lab Data Database..."
cd openldr-lab-data-db
if docker compose down; then
    log_message "INFO" "Database containers stopped"
else
    log_message "ERROR" "Failed to stop database"
    exit 1
fi
cd ..

# Display container status
log_message "TASK" "Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | grep "openldr-lab-data" | tee -a "$LOG_FILE"

# Final status check
log_message "TASK" "Performing final status check..."
if docker ps | grep -q "openldr-lab-data"; then
    log_message "WARNING" "⚠ Some lab data containers may still be running:"
    docker ps | grep "openldr-lab-data" | while read line; do
        log_message "WARNING" "  $line"
    done
else
    log_message "INFO" "✅ All lab data containers stopped successfully"
fi

# Display completion message
log_message "TASK" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}" 