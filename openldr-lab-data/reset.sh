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
LOG_FILE="${SCRIPT_DIR}/$(date +%Y%m%d_%H%M%S)_lab_data_reset.log"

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

# Function to confirm reset
confirm_reset() {
    echo -e "${RED}⚠️  WARNING: LAB DATA RESET ⚠️${NC}"
    echo -e "${RED}This action will:${NC}"
    echo -e "${RED}  • Stop all lab data containers${NC}"
    echo -e "${RED}  • Remove ALL persistent database data${NC}"
    echo -e "${RED}  • Reset ALL lab data configurations${NC}"
    echo -e "${RED}  • Delete ALL stored lab results and patient data${NC}"
    echo -e "${RED}  • Clear ALL build artifacts and dependencies${NC}"
    echo -e "Only proceed if you are sure you want to reset the lab data system to a fresh state."
    read -p "Reset lab data system? (y/N): " REPLY
    echo    # move to a new line
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${YELLOW}The following will be removed:${NC}"
        echo -e "${YELLOW}----------------------------------------${NC}"
        echo -e "${YELLOW}  • All lab data Docker containers${NC}"
        echo -e "${YELLOW}  • All lab data Docker volumes${NC}"
        echo -e "${YELLOW}  • All lab data Docker images${NC}"
        echo -e "${YELLOW}  • .env file${NC}"
        echo -e "${YELLOW}  • node_modules and package-lock.json${NC}"
        echo -e "${YELLOW}----------------------------------------${NC}"
        read -p "Proceed with reset? (y/N): " REPLY
        echo    # move to a new line
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            return 0
        else
            log_message "INFO" "Reset cancelled by user"
            exit 0
        fi
    else
        log_message "INFO" "Reset cancelled by user"
        exit 0
    fi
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

# Start logging
log_message "TASK" "Starting OpenLDR Lab Data system reset..."
log_message "INFO" "Log file: $LOG_FILE"

# Confirm reset
confirm_reset

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    log_message "ERROR" "Docker is not running. Cannot perform reset."
    exit 1
fi

# Stop all containers first
log_message "TASK" "Stopping all lab data containers..."
cd openldr-lab-data-api
if docker compose down; then
    log_message "INFO" "API containers stopped"
else
    log_message "WARNING" "API containers may not have been running"
fi
cd ..

cd openldr-lab-data-db
if docker compose down; then
    log_message "INFO" "Database containers stopped"
else
    log_message "WARNING" "Database containers may not have been running"
fi
cd ..

# Remove Docker volumes
log_message "TASK" "Removing Docker volumes..."
if docker volume ls | grep -q "openldr-lab-data"; then
    docker volume ls | grep "openldr-lab-data" | awk '{print $2}' | while read volume; do
        log_message "TASK" "Removing volume: $volume"
        if docker volume rm "$volume" 2>/dev/null; then
            log_message "INFO" "Removed volume: $volume"
        else
            log_message "WARNING" "Failed to remove volume: $volume"
        fi
    done
else
    log_message "INFO" "No lab data volumes found to remove"
fi

# Remove Docker containers
log_message "TASK" "Removing Docker containers..."
if docker ps -a | grep -q "openldr-lab-data"; then
    docker ps -a | grep "openldr-lab-data" | awk '{print $1}' | while read container; do
        log_message "TASK" "Removing container: $container"
        if docker rm -f "$container" 2>/dev/null; then
            log_message "INFO" "Removed container: $container"
        else
            log_message "WARNING" "Failed to remove container: $container"
        fi
    done
else
    log_message "INFO" "No lab data containers found to remove"
fi

# Remove Docker images
log_message "TASK" "Removing Docker images..."
if docker images | grep -q "openldr-lab-data"; then
    docker images | grep "openldr-lab-data" | awk '{print $3}' | while read image; do
        log_message "TASK" "Removing image: $image"
        if docker rmi -f "$image" 2>/dev/null; then
            log_message "INFO" "Removed image: $image"
        else
            log_message "WARNING" "Failed to remove image: $image"
        fi
    done
else
    log_message "INFO" "No lab data images found to remove"
fi

# Remove .env file
log_message "TASK" "Removing .env file..."
if [ -f .env ]; then
    if rm .env; then
        log_message "INFO" "Removed .env file"
    else
        log_message "WARNING" "Failed to remove .env file"
    fi
else
    log_message "INFO" ".env file not found"
fi

# Clean up build artifacts
log_message "TASK" "Cleaning up build artifacts..."
cd openldr-lab-data-api

# Remove node_modules if it exists
if [ -d node_modules ]; then
    log_message "TASK" "Removing node_modules directory"
    if rm -rf node_modules; then
        log_message "INFO" "Removed node_modules directory"
    else
        log_message "WARNING" "Failed to remove node_modules directory"
    fi
fi

# Remove package-lock.json if it exists
if [ -f package-lock.json ]; then
    log_message "TASK" "Removing package-lock.json"
    if rm package-lock.json; then
        log_message "INFO" "Removed package-lock.json"
    else
        log_message "WARNING" "Failed to remove package-lock.json"
    fi
fi

cd ..

# Clean up old log files (keep last 10)
log_message "TASK" "Cleaning up old log files..."
if ls lab_data_*.log 1> /dev/null 2>&1; then
    # Keep the 10 most recent log files
    ls -t lab_data_*.log | tail -n +11 | while read logfile; do
        log_message "TASK" "Removing old log file: $logfile"
        rm "$logfile"
    done
    log_message "INFO" "Kept 10 most recent log files"
else
    log_message "INFO" "No old log files found to clean up"
fi

# Final cleanup check
log_message "TASK" "Performing final cleanup check..."

# Check for any remaining containers
if docker ps -a | grep -q "openldr-lab-data"; then
    log_message "WARNING" "⚠ Some lab data containers still exist:"
    docker ps -a | grep "openldr-lab-data" | while read line; do
        log_message "WARNING" "  $line"
    done
else
    log_message "INFO" "✅ All lab data containers removed"
fi

# Check for any remaining volumes
if docker volume ls | grep -q "openldr-lab-data"; then
    log_message "WARNING" "⚠ Some lab data volumes still exist:"
    docker volume ls | grep "openldr-lab-data" | while read line; do
        log_message "WARNING" "  $line"
    done
else
    log_message "INFO" "✅ All lab data volumes removed"
fi

# Check for any remaining images
if docker images | grep -q "openldr-lab-data"; then
    log_message "WARNING" "⚠ Some lab data images still exist:"
    docker images | grep "openldr-lab-data" | while read line; do
        log_message "WARNING" "  $line"
    done
else
    log_message "INFO" "✅ All lab data images removed"
fi

# Display completion message
log_message "TASK" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}"
