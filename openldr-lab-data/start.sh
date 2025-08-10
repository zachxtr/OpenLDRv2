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
LOG_FILE="${SCRIPT_DIR}/$(date +%Y%m%d_%H%M%S)_lab_data_start.log"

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
    local max_logs=${LOG_FILE_KEPT_NUMBER:-10}  # Use LOG_FILE_KEPT_NUMBER from .env, default to 10 if not set
    
    log_message "INFO" "Cleaning up old log files (keeping ${max_logs} most recent)..."
    # List all log files, sort by modification time (newest first), and keep only the most recent ones
    find "$SCRIPT_DIR" -name "*lab_data_*.log" -type f -printf '%T+ %p\n' | \
    sort -r | \
    tail -n +$((max_logs + 1)) | \
    cut -d' ' -f2- | \
    xargs -r rm -f
    
    log_message "INFO" "Log cleanup successful"
}

# Function to check if rebuild is needed
check_rebuild_needed() {
    local api_dir="openldr-lab-data-api"
    
    # Check if API container exists
    if ! docker image inspect openldr-lab-data-api:latest >/dev/null 2>&1; then
        log_message "INFO" "API container image not found - rebuild needed"
        return 0
    fi
    
    # Get container creation time
    local container_time=$(docker inspect openldr-lab-data-api:latest --format='{{.Created}}' 2>/dev/null)
    if [ $? -ne 0 ]; then
        log_message "INFO" "Could not get container creation time - rebuild needed"
        return 0
    fi
    
    # Convert to timestamp
    local container_timestamp=$(date -d "$container_time" +%s 2>/dev/null)
    if [ $? -ne 0 ]; then
        log_message "INFO" "Could not parse container timestamp - rebuild needed"
        return 0
    fi
    
    # Check if any source files are newer than container
    local newest_source=$(find "$api_dir/src" -type f -name "*.js" -exec stat -c %Y {} \; | sort -nr | head -1 2>/dev/null)
    if [ $? -eq 0 ] && [ "$newest_source" -gt "$container_timestamp" ]; then
        log_message "INFO" "Source files are newer than container - rebuild needed"
        return 0
    fi
    
    # Check package.json changes
    local package_time=$(stat -c %Y "$api_dir/package.json" 2>/dev/null)
    if [ $? -eq 0 ] && [ "$package_time" -gt "$container_timestamp" ]; then
        log_message "INFO" "package.json is newer than container - rebuild needed"
        return 0
    fi
    
    log_message "INFO" "No rebuild needed - container is up to date"
    return 1
}

# Function to check if database needs initialization
check_database_init() {
    local db_container="openldr-lab-data-db"
    
    # Check if database container exists and is running
    if ! docker ps | grep -q "$db_container"; then
        log_message "INFO" "Database container not running - initialization needed"
        return 0
    fi
    
    # Check if database has been initialized by looking for tables
    local table_count=$(docker exec "$db_container" psql -U "${POSTGRES_USER:-lab_data_user}" -d "${POSTGRES_DB:-openldr_lab_data}" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')
    
    if [ "$table_count" = "0" ] || [ -z "$table_count" ]; then
        log_message "INFO" "Database has no tables - initialization needed"
        return 0
    fi
    
    log_message "INFO" "Database already initialized with $table_count tables"
    return 1
}

# Function to check system environment resources
check_environment() {
    log_message "INFO" "Reviewing system environment resources..."
    
    # Check available memory
    local available_mem=$(free -m | awk '/Mem:/ {print $7}')
    if [ "$available_mem" -lt 1024 ]; then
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
log_message "INFO" "Loading environment variables..."
set -a
source .env
set +a
log_message "INFO" "Environment variables loaded successfully"

# Clean up old logs before starting
cleanup_logs

# Check system resources
check_environment

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    log_message "ERROR" "Docker is not running. Please start Docker and try again."
    exit 1
fi
log_message "INFO" "Docker availability confirmed"

# Create network if it doesn't exist
if ! docker network ls | grep -q "${DOCKER_NETWORK_NAME}"; then
    log_message "TASK" "Creating Docker network: ${DOCKER_NETWORK_NAME}"
    if docker network create ${DOCKER_NETWORK_NAME}; then
        log_message "INFO" "Docker network created successfully: ${DOCKER_NETWORK_NAME}"
        # Add a small delay to ensure network is fully propagated
        sleep 2
    else
        log_message "ERROR" "Failed to create Docker network: ${DOCKER_NETWORK_NAME}"
        exit 1
    fi
else
    log_message "INFO" "Docker network already exists: ${DOCKER_NETWORK_NAME}"
fi

# Start the database first
log_message "INFO" "Starting OpenLDR Lab Data Database..."
cd openldr-lab-data-db
if docker compose up -d; then
    log_message "INFO" "Database containers started"
    
    # Wait for database to be ready
    log_message "INFO" "Waiting for database to be ready..."
    sleep 10
    
    # Check database health
    if docker exec openldr-lab-data-db pg_isready -U "${POSTGRES_USER:-lab_data_user}" -d "${POSTGRES_DB:-openldr_lab_data}" > /dev/null 2>&1; then
        log_message "INFO" "Database health check successful"
    else
        log_message "WARNING" "Database may not be fully ready yet. Check logs with: docker logs openldr-lab-data-db"
    fi
else
    log_message "ERROR" "Failed to start database. Check logs with: docker logs openldr-lab-data-db"
    exit 1
fi
cd ..

# Check if database needs initialization
log_message "INFO" "Checking database initialization status..."
if check_database_init; then
    log_message "INFO" "Initializing database schema..."
    # The database will automatically run init scripts from /docker-entrypoint-initdb.d
    # when it starts for the first time
    log_message "INFO" "Database initialization will occur automatically on first startup"
else
    log_message "INFO" "Database already initialized"
fi

# Check if API rebuild is needed
log_message "INFO" "Checking if API rebuild is needed..."
if check_rebuild_needed; then
    log_message "INFO" "Building API container..."
    cd openldr-lab-data-api
    
    # Ensure package-lock.json exists
    if [ ! -f package-lock.json ]; then
        log_message "WARNING" "package-lock.json not found. Running npm install to generate it..."
        npm install
        log_message "INFO" "package-lock.json generated"
    fi
    
    # Build the API container
    if docker compose build --no-cache; then
        log_message "INFO" "API container build successful"
    else
        log_message "ERROR" "Failed to build API container"
        exit 1
    fi
    cd ..
else
    log_message "INFO" "API container is up to date"
fi

# Start the API
log_message "INFO" "Starting OpenLDR Lab Data API..."
cd openldr-lab-data-api
if docker compose up -d; then
    log_message "INFO" "API containers started"
    
    # Wait for API to be ready
    log_message "INFO" "Waiting for API to be ready..."
    sleep 10
    
    # Check API health with retries
    max_retries=5
    retry_count=0
    api_ready=false
    
    while [ $retry_count -lt $max_retries ] && [ "$api_ready" = false ]; do
        if curl -s http://localhost:${API_PORT:-3009}/api/health > /dev/null 2>&1; then
            log_message "INFO" "API health check successful"
            log_message "INFO" "API endpoint: http://localhost:${API_PORT:-3009}"
            api_ready=true
        else
            retry_count=$((retry_count + 1))
            log_message "WARNING" "API not ready yet (attempt $retry_count/$max_retries). Waiting..."
            sleep 5
        fi
    done
    
    if [ "$api_ready" = false ]; then
        log_message "WARNING" "API may not be fully ready yet. Check logs with: docker logs openldr-lab-data-api"
    fi
else
    log_message "ERROR" "Failed to start API. Check logs with: docker logs openldr-lab-data-api"
    exit 1
fi
cd ..

# Display container status
log_message "INFO" "Container Status:"
docker ps --no-trunc --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.ID}}\t{{.Ports}}\t{{.Command}}" | grep "openldr-lab-data" | tee -a "$LOG_FILE"

# Display completion message
log_message "INFO" "Script completed!"
log_message "INFO" "Log file: ${LOG_FILE}"

# Display service URLs
log_message "INFO" "Service URLs:"
log_message "INFO" "- Lab Data API: http://localhost:${API_PORT:-3009}"
log_message "INFO" "- Database: localhost:${POSTGRES_PORT:-5432}" 