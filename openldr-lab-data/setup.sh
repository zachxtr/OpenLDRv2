#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'
BLUE='\033[0;34m'

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Log file setup - use absolute path to ensure logs stay in the root directory
LOG_FILE="${SCRIPT_DIR}/$(date +%Y%m%d_%H%M%S)_lab_data_setup.log"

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
    local script_duration_str=$(format_duration $script_duration)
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
    echo "[$timestamp] [$level] [Runtime: $script_duration_str] $message" >> "$LOG_FILE"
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

# Function to clean up old log files
cleanup_logs() {
    local max_logs=${LOG_FILE_KEPT_NUMBER:-10}
    log_message "TASK" "Cleaning up old log files (keeping ${max_logs} most recent)..."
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
SCRIPT_START_TIME=$(date +%s)

log_message "TASK" "OpenLDR Lab Data Setup"

# Create .env from template if needed
if [ ! -f .env ]; then
    log_message "TASK" "Creating .env file from template..."
    if [ ! -f .env.template ]; then
        log_message "ERROR" ".env.template file not found"
        exit 1
    fi
    cp .env.template .env
    log_message "INFO" "Created .env file from template"
else
    log_message "INFO" ".env file already exists."
fi

# Ask about log file retention
log_message "TASK" "Configuring log file retention..."
echo -e "\n${YELLOW}Log File Retention${NC}"
echo -e "How many log files would you like to keep in the openldr-lab-data folder?"
echo -e "Note: Each log file contains detailed information about script outcomes."
read -p "Enter number (default is 10): " LOG_FILES_TO_KEEP
LOG_FILES_TO_KEEP=${LOG_FILES_TO_KEEP:-10}
if ! [[ "$LOG_FILES_TO_KEEP" =~ ^[0-9]+$ ]] || [ "$LOG_FILES_TO_KEEP" -lt 1 ]; then
    log_message "WARNING" "Invalid input. Using default value of 10."
    LOG_FILES_TO_KEEP=10
fi
update_env_file ".env" "LOG_FILE_KEPT_NUMBER" "$LOG_FILES_TO_KEEP"
log_message "INFO" "Log retention set to ${LOG_FILES_TO_KEEP} files"

# Set the environment variable and clean up old logs now that user has configured their desired retention setting
export LOG_FILE_KEPT_NUMBER="$LOG_FILES_TO_KEEP"
cleanup_logs

# Display completion message
log_message "TASK" "Setup script for environment configuration completed!"
log_message "INFO" "Log file: ${LOG_FILE}" 