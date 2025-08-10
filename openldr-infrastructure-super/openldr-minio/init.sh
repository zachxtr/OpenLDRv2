#!/bin/bash

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
INFRA_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"
MICROSERVICES_ENV="${INFRA_ROOT}/../openldr-microservices-super/.env"

# Find and source the .env file dynamically
set -a
# First check if we're in the super project or submodule
if [ -f "${INFRA_ROOT}/.env" ]; then
    # We're in the super directory
    echo "Loading variables from infrastructure .env file..."
    source "${INFRA_ROOT}/.env"
elif [ -f "${INFRA_ROOT}/../.env" ]; then
    # We're in the submodule directory
    echo "Loading variables from .env file in parent directory..."
    source "${INFRA_ROOT}/../.env"
else
    echo "Error: .env file not found in infrastructure directory."
    exit 1
fi
set +a

# Check if we're running inside the MinIO container
if [ -f "/usr/bin/mc" ]; then
    echo "Running inside MinIO container, using local mc client..."
    MC_CMD="mc"
else
    echo "Running outside MinIO container, using Docker to execute commands..."
    # Check if the MinIO container is running
    if ! docker ps | grep -q openldr-minio; then
        echo "Error: MinIO container (openldr-minio) is not running."
    fi
    MC_CMD="docker exec openldr-minio mc"
fi

# Function to wait for MinIO to be ready
wait_for_minio() {
    echo "Waiting for MinIO to be ready..."
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        echo "Attempt $attempt/$max_attempts: Waiting 5 seconds before checking MinIO..."
        sleep 5
        
        if $MC_CMD admin info myminio; then
            echo "MinIO is ready!"
            return 0
        fi
        echo "MinIO not ready yet..."
        attempt=$((attempt+1))
    done
    
    echo "Failed to connect to MinIO after $max_attempts attempts"
    return 1
}

# Function to create user with retries
create_user() {
    local username=$1
    local secret_key=$2
    local max_attempts=5
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        echo "Attempt $attempt/$max_attempts: Creating user ${username}"
        
        # Check if user exists before removing
        if $MC_CMD admin user list myminio | grep -q "${username}"; then
            echo "User ${username} exists, removing it first..."
            $MC_CMD admin user remove myminio "${username}"
        else
            echo "User ${username} does not exist, proceeding with creation..."
        fi
        
        # Create new user
        if $MC_CMD admin user add myminio "${username}" "${secret_key}"; then
            echo "Successfully created user ${username}"
            return 0
        fi
        
        echo "Failed attempt $attempt. Retrying..."
        sleep 5
        attempt=$((attempt+1))
    done
    
    echo "Failed to create user ${username} after $max_attempts attempts"
    return 1
}

# Function to attach policy with retries
attach_policy() {
    local username=$1
    local policy=$2
    local max_attempts=5
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        echo "Attempt $attempt/$max_attempts: Attaching policy ${policy} to user ${username}"
        
        if $MC_CMD admin policy attach myminio "${policy}" --user "${username}"; then
            echo "Successfully attached policy ${policy} to user ${username}"
            return 0
        fi
        
        echo "Failed attempt $attempt. Retrying..."
        sleep 5
        attempt=$((attempt+1))
    done
    
    echo "Failed to attach policy to user ${username} after $max_attempts attempts"
    return 1
}

# Function to configure single Kafka notification with retries
configure_kafka_notification() {
    local notification_id=$1
    local topic=$2
    local max_attempts=5
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        echo "Attempt $attempt/$max_attempts: Configuring Kafka notification for ${topic}"
        
        if $MC_CMD admin config set myminio notify_kafka:${notification_id} brokers="kafka1:19092" topic="${topic}" version="0.10.2.0"; then
            echo "Successfully configured Kafka notification for ${topic}"
            return 0
        fi
        
        echo "Failed attempt $attempt. Retrying..."
        sleep 5
        attempt=$((attempt+1))
    done
    
    echo "Failed to configure Kafka notification for ${topic} after $max_attempts attempts"
    return 1
}

# Function to update microservices .env file
update_microservices_env() {
    local key=$1
    local value=$2
    
    if [ -f "$MICROSERVICES_ENV" ]; then
        echo "Updating $key in microservices .env file..."
        if grep -q "^${key}=" "$MICROSERVICES_ENV"; then
            sed -i "s|^${key}=.*|${key}=${value}|" "$MICROSERVICES_ENV"
        else
            echo "${key}=${value}" >> "$MICROSERVICES_ENV"
        fi
    else
        echo "Error: Could not find microservices environment file at $MICROSERVICES_ENV"
        echo "Current paths:"
        echo "Script directory: $SCRIPT_DIR"
        echo "Infrastructure root: $INFRA_ROOT"
        echo "Expected microservices .env: $MICROSERVICES_ENV"
        return 1
    fi
}

# ==========================================
# Main Execution Flow
# ==========================================

# Wait for MinIO to be ready
echo "Waiting for MinIO to start listening..."
max_attempts=30
attempt=1

# Use localhost with the mapped port for external access
MINIO_HOST="localhost"

while [ $attempt -le $max_attempts ]; do
    echo "Attempt $attempt/$max_attempts: Checking MinIO availability..."
    
    curl_status=$(curl -s -o /dev/null -w %{http_code} http://${MINIO_HOST}:${MINIO_API_PORT}/minio/health/live)
    echo "MinIO listener HTTP state: $curl_status (waiting for 200)"
    
    if [ $curl_status -eq 200 ]; then
        echo "MinIO is now available!"
        break
    fi
    
    if [ $attempt -eq $max_attempts ]; then
        echo "Failed to connect to MinIO after $max_attempts attempts."
    fi
    
    sleep 5
    attempt=$((attempt+1))
done

# Check if we can connect to MinIO directly
echo "Testing direct connection to MinIO..."
if curl -s "http://${MINIO_HOST}:${MINIO_API_PORT}/minio/health/live" | grep -q "give-it-a-second"; then
    echo "MinIO is responding correctly."
else
    echo "Warning: MinIO response is not as expected."
fi

# Configure the MinIO client alias
echo "Configuring MinIO client alias..."
echo "Using URL: http://${MINIO_HOST}:${MINIO_API_PORT}"

# Try to connect to MinIO using the container's internal network
if [ "$MC_CMD" = "docker exec openldr-minio mc" ]; then
    echo "Using container's internal network for MinIO connection..."
    $MC_CMD alias set myminio "http://minio:9000" "${MINIO_ROOT_USER}" "${MINIO_ROOT_PASSWORD}"
else
    echo "Using external network for MinIO connection..."
    $MC_CMD alias set myminio "http://${MINIO_HOST}:${MINIO_API_PORT}" "${MINIO_ROOT_USER}" "${MINIO_ROOT_PASSWORD}"
fi

#  Create policies for microservices from config directory
if ! $MC_CMD admin policy create myminio bucket-delete-object-delete-policy "/opt/config/bucket-delete-object-delete-policy.json"; then
    echo "Error creating bucket-delete-object-delete-policy"
fi

if ! $MC_CMD admin policy create myminio bucket-control-policy "/opt/config/bucket-control-policy.json"; then
    echo "Error creating bucket-control-policy"
fi

if ! $MC_CMD admin policy create myminio object-control-policy "/opt/config/object-control-policy.json"; then
    echo "Error creating object-control-policy"
fi

echo "All policies created."

# Create access keys for microservices and attach policies
echo "Creating access keys for microservices and attaching policies..."

# Generate secret keys first
DATA_PROCESSING_ACCESS_KEY="data-processing-service"
DATA_PROCESSING_SECRET_KEY=$(openssl rand -base64 32)
echo "Generated DATA_PROCESSING_SECRET_KEY: ${DATA_PROCESSING_SECRET_KEY}"

VALIDATION_ACCESS_KEY="validation-service"
VALIDATION_SECRET_KEY=$(openssl rand -base64 32)
echo "Generated VALIDATION_SECRET_KEY: ${VALIDATION_SECRET_KEY}"

MAPPER_ACCESS_KEY="mapper-service"
MAPPER_SECRET_KEY=$(openssl rand -base64 32)
echo "Generated MAPPER_SECRET_KEY: ${MAPPER_SECRET_KEY}"

EXTERNAL_STORAGE_ACCESS_KEY="external-storage-service"
EXTERNAL_STORAGE_SECRET_KEY=$(openssl rand -base64 32)
echo "Generated EXTERNAL_STORAGE_SECRET_KEY: ${EXTERNAL_STORAGE_SECRET_KEY}"

ENTITY_SERVICES_ACCESS_KEY="entity-services-service"
ENTITY_SERVICES_SECRET_KEY=$(openssl rand -base64 32)
echo "Generated ENTITY_SERVICES_SECRET_KEY: ${ENTITY_SERVICES_SECRET_KEY}"

PLUGIN_ACCESS_KEY="plugin-service"
PLUGIN_SECRET_KEY=$(openssl rand -base64 32)
echo "Generated PLUGIN_SECRET_KEY: ${PLUGIN_SECRET_KEY}"

# Create users
create_user "$DATA_PROCESSING_ACCESS_KEY" "$DATA_PROCESSING_SECRET_KEY"
create_user "$VALIDATION_ACCESS_KEY" "$VALIDATION_SECRET_KEY"
create_user "$MAPPER_ACCESS_KEY" "$MAPPER_SECRET_KEY"
create_user "$EXTERNAL_STORAGE_ACCESS_KEY" "$EXTERNAL_STORAGE_SECRET_KEY"
create_user "$ENTITY_SERVICES_ACCESS_KEY" "$ENTITY_SERVICES_SECRET_KEY"
create_user "$PLUGIN_ACCESS_KEY" "$PLUGIN_SECRET_KEY"
# Attach policies
attach_policy "$DATA_PROCESSING_ACCESS_KEY" "object-control-policy"
attach_policy "$VALIDATION_ACCESS_KEY" "object-control-policy"
attach_policy "$MAPPER_ACCESS_KEY" "object-control-policy"
attach_policy "$EXTERNAL_STORAGE_ACCESS_KEY" "object-control-policy"
attach_policy "$ENTITY_SERVICES_ACCESS_KEY" "object-control-policy"
attach_policy "$ENTITY_SERVICES_ACCESS_KEY" "bucket-control-policy"
attach_policy "$ENTITY_SERVICES_ACCESS_KEY" "bucket-delete-object-delete-policy"
attach_policy "$PLUGIN_ACCESS_KEY" "object-control-policy"
attach_policy "$PLUGIN_ACCESS_KEY" "bucket-control-policy"
attach_policy "$PLUGIN_ACCESS_KEY" "bucket-delete-object-delete-policy"

# Update the microservices .env file with the generated keys
echo "Updating microservices environment file..."

# Update access keys and secrets
update_microservices_env "DATA_PROCESSING_MINIO_ACCESS_KEY" "${DATA_PROCESSING_ACCESS_KEY}"
update_microservices_env "DATA_PROCESSING_MINIO_SECRET_KEY" "${DATA_PROCESSING_SECRET_KEY}"

update_microservices_env "VALIDATION_MINIO_ACCESS_KEY" "${VALIDATION_ACCESS_KEY}"
update_microservices_env "VALIDATION_MINIO_SECRET_KEY" "${VALIDATION_SECRET_KEY}"

update_microservices_env "MAPPER_MINIO_ACCESS_KEY" "${MAPPER_ACCESS_KEY}"
update_microservices_env "MAPPER_MINIO_SECRET_KEY" "${MAPPER_SECRET_KEY}"

update_microservices_env "EXTERNAL_STORAGE_MINIO_ACCESS_KEY" "${EXTERNAL_STORAGE_ACCESS_KEY}"
update_microservices_env "EXTERNAL_STORAGE_MINIO_SECRET_KEY" "${EXTERNAL_STORAGE_SECRET_KEY}"

update_microservices_env "ENTITY_SERVICES_MINIO_ACCESS_KEY" "${ENTITY_SERVICES_ACCESS_KEY}"
update_microservices_env "ENTITY_SERVICES_MINIO_SECRET_KEY" "${ENTITY_SERVICES_SECRET_KEY}"

update_microservices_env "PLUGIN_MINIO_ACCESS_KEY" "${PLUGIN_ACCESS_KEY}"
update_microservices_env "PLUGIN_MINIO_SECRET_KEY" "${PLUGIN_SECRET_KEY}"

# Set up Kafka notification target
echo "Configuring MinIO Kafka notifications..."

# Configure each notification target separately
# NOTE: these are the topics that the microservices will be listening to and the MinIO ids that will be used to configure the notifications on new buckets
configure_kafka_notification "raw-kafka-notification" "raw-inbound"
configure_kafka_notification "validated-kafka-notification" "validated-inbound"
configure_kafka_notification "mapped-kafka-notification" "mapped-inbound"
configure_kafka_notification "processed-kafka-notification" "processed-inbound"

# Restart MinIO container after all notifications are configured
echo "Restarting MinIO container to apply notification settings..."
docker compose --env-file "${INFRA_ROOT}/.env" -f "${SCRIPT_DIR}/docker-compose.yml" restart minio

# Wait for MinIO to be ready again after restart
echo "Waiting for MinIO to be ready..."
wait_for_minio

# Create plugins bucket
echo "Creating plugins bucket..."
if $MC_CMD mb myminio/plugins --ignore-existing; then
    echo "Successfully created/verified plugins bucket"
    
    # Upload test plugin files
    echo "Uploading test plugin files..."
    
    # Check if source files exist in the container
    if docker exec openldr-minio ls -l /opt/config/test-files/schema-validation-hl7.js > /dev/null 2>&1; then
        echo "Found schema plugin file in container"
        if docker exec openldr-minio mc cp /opt/config/test-files/schema-validation-hl7.js myminio/plugins/${TEST_PLUGIN_SCHEMA_ID}/; then
            echo "Successfully uploaded test schema plugin"
        else
            echo "Error uploading test schema plugin"
        fi
    else
        echo "Error: Schema plugin file not found in container at /opt/config/test-files/schema-validation-hl7.js"
    fi
    
    if docker exec openldr-minio ls -l /opt/config/test-files/terminology-mapping-zlab.json > /dev/null 2>&1; then
        echo "Found mapper plugin file in container"
        if docker exec openldr-minio mc cp /opt/config/test-files/terminology-mapping-zlab.json myminio/plugins/${TEST_PLUGIN_MAPPER_ID}/; then
            echo "Successfully uploaded test mapper plugin"
        else
            echo "Error uploading test mapper plugin"
        fi
    else
        echo "Error: Mapper plugin file not found in container at /opt/config/test-files/terminology-mapping-zlab.json"
    fi
    
    if docker exec openldr-minio ls -l /opt/config/test-files/recipient-lab-data.js > /dev/null 2>&1; then
        echo "Found recipient plugin file in container"
        if docker exec openldr-minio mc cp /opt/config/test-files/recipient-lab-data.js myminio/plugins/${TEST_PLUGIN_RECIPIENT_ID}/; then
            echo "Successfully uploaded test recipient plugin"
        else
            echo "Error uploading test recipient plugin"
        fi
    else
        echo "Error: Recipient plugin file not found in container at /opt/config/test-files/recipient-lab-data.js"
    fi
    
    if docker exec openldr-minio ls -l /opt/config/test-files/recipient-manual-entry-lab-data.js > /dev/null 2>&1; then
        echo "Found manual entry recipient plugin file in container"
        if docker exec openldr-minio mc cp /opt/config/test-files/recipient-manual-entry-lab-data.js myminio/plugins/${TEST_PLUGIN_RECIPIENT_MANUAL_ENTRY_ID}/; then
            echo "Successfully uploaded manual entry recipient plugin"
        else
            echo "Error uploading manual entry recipient plugin"
        fi
    else
        echo "Error: Manual entry recipient plugin file not found in container at /opt/config/test-files/recipient-manual-entry-lab-data.js"
    fi
else
    echo "Error creating plugins bucket"
fi

# Create Default Manual Data Entry Bucket
if [ -z "${DEFAULT_MANUAL_ENTRY_FACILITY_ID}" ]; then
    echo "Warning: DEFAULT_MANUAL_ENTRY_FACILITY_ID is not set in .env file"
else
    # Create default buckets if they don't exist
    echo "Creating default buckets..."
    DEFAULT_MANUAL_ENTRY_FACILITY_LOWER=$(echo "${DEFAULT_MANUAL_ENTRY_FACILITY_ID}" | tr '[:upper:]' '[:lower:]' | tr '_' '-')

    if $MC_CMD mb myminio/${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER} --ignore-existing; then
        echo "Successfully created/verified bucket ${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER}"
        
        # Configure event notifications for specific object key prefixes
        echo "Setting up event notifications..."
        # Make the paths more specific to avoid overlap
        $MC_CMD event add myminio/${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER}/raw/ arn:minio:sqs::raw-kafka-notification:kafka --event put --prefix "raw/"
        $MC_CMD event add myminio/${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER}/validated/ arn:minio:sqs::validated-kafka-notification:kafka --event put --prefix "validated/"
        $MC_CMD event add myminio/${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER}/mapped/ arn:minio:sqs::mapped-kafka-notification:kafka --event put --prefix "mapped/"
        $MC_CMD event add myminio/${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER}/processed/ arn:minio:sqs::processed-kafka-notification:kafka --event put --prefix "processed/"
    else    
        echo "Error creating bucket ${DEFAULT_MANUAL_ENTRY_FACILITY_LOWER}"
    fi
fi

# Create Test Facility Bucket
if [ -z "${TEST_FACILITY_ID}" ]; then
    echo "Warning: TEST_FACILITY_ID is not set in .env file"
else
    # Create default buckets if they don't exist
    echo "Creating default buckets..."
    TEST_FACILITY_LOWER=$(echo "${TEST_FACILITY_ID}" | tr '[:upper:]' '[:lower:]' | tr '_' '-')

    if $MC_CMD mb myminio/${TEST_FACILITY_LOWER} --ignore-existing; then
        echo "Successfully created/verified bucket ${TEST_FACILITY_LOWER}"
        
        # Configure event notifications for specific object key prefixes
        echo "Setting up event notifications..."
        # Make the paths more specific to avoid overlap
        $MC_CMD event add myminio/${TEST_FACILITY_LOWER}/raw/ arn:minio:sqs::raw-kafka-notification:kafka --event put --prefix "raw/"
        $MC_CMD event add myminio/${TEST_FACILITY_LOWER}/validated/ arn:minio:sqs::validated-kafka-notification:kafka --event put --prefix "validated/"
        $MC_CMD event add myminio/${TEST_FACILITY_LOWER}/mapped/ arn:minio:sqs::mapped-kafka-notification:kafka --event put --prefix "mapped/"
        $MC_CMD event add myminio/${TEST_FACILITY_LOWER}/processed/ arn:minio:sqs::processed-kafka-notification:kafka --event put --prefix "processed/"
    else
        echo "Error creating bucket ${TEST_FACILITY_LOWER}"
    fi
fi

# Restart MinIO container after all notifications are configured
echo "Restarting MinIO container to apply bucket settings..."
docker compose --env-file "${INFRA_ROOT}/.env" -f "${SCRIPT_DIR}/docker-compose.yml" restart minio

echo "MinIO initialization script completed!" 