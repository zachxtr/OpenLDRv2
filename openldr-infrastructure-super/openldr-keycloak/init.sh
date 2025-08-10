#!/bin/bash

# Make sure envsubst is installed so we can use it to substitute the variables in the realm config file.
if ! command -v envsubst &> /dev/null; then
    echo "envsubst is required but not installed. Installing..."
    apt-get update && apt-get install -y gettext-base
fi

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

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

# Find and source the .env file dynamically
set -a
# First check if we're in the super project or submodule
if [ -f ".env" ]; then
    # We're in the super directory
    source .env
elif [ -f "../.env" ]; then
    # We're in the submodule directory
    source ../.env
else
    echo "Error: .env file not found in current or parent directory."
    exit 1
fi
set +a

# Wait for Keycloak to be up and running
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if curl -s -o /dev/null -w "%{http_code}" http://localhost:${KEYCLOAK_PORT} | grep -q "200\|301\|302"; then
        echo "Keycloak is up and running!"
        break
    fi
    attempt=$((attempt+1))
    echo "Waiting for Keycloak to be ready... (attempt $attempt/$max_attempts)"
    sleep 5
done

if [ $attempt -eq $max_attempts ]; then
    echo "Keycloak is not responding after maximum attempts. Exiting."
    exit 1
fi

# Get access token for admin operations
echo "Getting admin token..."
ADMIN_TOKEN=$(curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/realms/master/protocol/openid-connect/token" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "username=${KEYCLOAK_ADMIN_USER}&password=${KEYCLOAK_ADMIN_PASSWORD}&grant_type=password&client_id=admin-cli" \
    | grep -o '"access_token":"[^"]*' | awk -F':' '{print $2}' | tr -d '"')

if [ -z "$ADMIN_TOKEN" ]; then
    echo "Failed to get admin token. Check credentials or Keycloak configuration."
    exit 1
fi

echo "Successfully obtained admin token"

# Check if the OpenLDR realm already exists
echo "Checking if OpenLDR realm exists..."
REALM_EXISTS=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | grep -c "openldr")

if [ "$REALM_EXISTS" -gt 0 ]; then
    echo "OpenLDR realm already exists. Skipping import."
else
    # Import OpenLDR realm
    echo "Importing OpenLDR realm..."
    
    # Check if realm config file exists
    REALM_CONFIG_PATH="${SCRIPT_DIR}/realm-config/openldr-realm.json"
    
    if [ ! -f "$REALM_CONFIG_PATH" ]; then
        echo "Error: Realm config file not found at $REALM_CONFIG_PATH"
        exit 1
    else
        echo "Using realm config from: $REALM_CONFIG_PATH"
    fi
    
    # Create a temporary file with substituted variables
    TEMP_REALM_CONFIG="/tmp/openldr-realm-temp.json"
    envsubst < "$REALM_CONFIG_PATH" > "$TEMP_REALM_CONFIG"

    # Use the temporary file for the realm import
    curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        --data-binary @"$TEMP_REALM_CONFIG"

    # Clean up
    rm "$TEMP_REALM_CONFIG"
    
    if [ $? -eq 0 ]; then
        echo "Successfully imported OpenLDR realm"
    else
        echo "Failed to import OpenLDR realm"
        exit 1
    fi
fi

# Create Default openldr-client client for use by the MS
echo "Creating openldr-client client for use by the MS..."
curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "id": "'"${KEYCLOAK_CLIENT_ID}"'",
        "clientId": "'"${KEYCLOAK_CLIENT_ID}"'",
        "name": "OpenLDR System Client",
        "enabled": true,
        "clientAuthenticatorType": "client-secret",
        "secret": "'"${KEYCLOAK_CLIENT_SECRET}"'",
        "redirectUris": ["*"],
        "webOrigins": ["*"],
        "publicClient": false,
        "protocol": "openid-connect",
        "serviceAccountsEnabled": true,
        "authorizationServicesEnabled": true,
        "standardFlowEnabled": true,
        "directAccessGrantsEnabled": true
    }'

# Get the client ID for openldr-client
echo "Getting client ID for openldr-client..."
CLIENT_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[] | select(.clientId=="'"${KEYCLOAK_CLIENT_ID}"'") | .id')

if [ -z "$CLIENT_ID" ]; then
    echo "Failed to get client ID for openldr-client"
    exit 1
fi

# Get the service account user ID
echo "Getting service account user ID..."
SERVICE_ACCOUNT_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients/${CLIENT_ID}/service-account-user" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.id')

if [ -z "$SERVICE_ACCOUNT_ID" ]; then
    echo "Failed to get service account user ID"
    exit 1
fi

# Get the realm-management client ID
echo "Getting realm-management client ID..."
REALM_MANAGEMENT_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[] | select(.clientId=="realm-management") | .id')

if [ -z "$REALM_MANAGEMENT_ID" ]; then
    echo "Failed to get realm-management client ID"
    exit 1
fi

# Get the manage-users and manage-clients role IDs
echo "Getting role IDs for manage-users and manage-clients..."
MANAGE_USERS_ROLE_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients/${REALM_MANAGEMENT_ID}/roles" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[] | select(.name=="manage-users") | .id')

MANAGE_CLIENTS_ROLE_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients/${REALM_MANAGEMENT_ID}/roles" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[] | select(.name=="manage-clients") | .id')

if [ -z "$MANAGE_USERS_ROLE_ID" ] || [ -z "$MANAGE_CLIENTS_ROLE_ID" ]; then
    echo "Failed to get role IDs"
    exit 1
fi

# Assign the roles to the service account
echo "Assigning roles to service account..."
curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users/${SERVICE_ACCOUNT_ID}/role-mappings/clients/${REALM_MANAGEMENT_ID}" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '[{"id":"'"${MANAGE_USERS_ROLE_ID}"'","name":"manage-users"},{"id":"'"${MANAGE_CLIENTS_ROLE_ID}"'","name":"manage-clients"}]'

if [ $? -eq 0 ]; then
    echo "Successfully assigned manage-users and manage-clients roles to openldr-client service account"
else
    echo "Failed to assign roles to service account"
    exit 1
fi

# Create Web UI Client
echo "Creating Web UI client..."
curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "id": "'"${KEYCLOAK_WEB_CLIENT_ID}"'",
        "clientId": "'"${KEYCLOAK_WEB_CLIENT_ID}"'",
        "name": "OpenLDR Web UI Client",
        "enabled": true,
        "redirectUris": ["*"],
        "webOrigins": ["*"],
        "publicClient": true,
        "protocol": "openid-connect",
        "serviceAccountsEnabled": false,
        "authorizationServicesEnabled": false,
        "standardFlowEnabled": true,
        "directAccessGrantsEnabled": true
    }'

# Create Manual Data Entry of Lab Results Data Feed Client
echo "Creating Manual Data Entry of Lab Results Data Feed client..."
curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "id": "'"${DEFAULT_MANUAL_ENTRY_DATA_FEED_ID}"'",
        "clientId": "'"${DEFAULT_MANUAL_ENTRY_DATA_FEED_ID}"'",
        "name": "Manual Data Entry of Lab Results",
        "enabled": true,
        "clientAuthenticatorType": "client-secret",
        "secret": "'"${DEFAULT_MANUAL_ENTRY_DATA_FEED_SECRET}"'",
        "redirectUris": ["*"],
        "webOrigins": ["*"],
        "publicClient": false,
        "protocol": "openid-connect",
        "serviceAccountsEnabled": true,
        "authorizationServicesEnabled": true,
        "standardFlowEnabled": true,
        "directAccessGrantsEnabled": true
    }'

# Create Test Data Feed Client (using id instead of clientId)
echo "Creating Test Data Feed client..."
curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "id": "'"${TEST_DATA_FEED_ID}"'", 
        "clientId": "'"${TEST_DATA_FEED_ID}"'",
        "name": "Test Data Feed",
        "enabled": true,
        "clientAuthenticatorType": "client-secret",
        "secret": "'"${TEST_DATA_FEED_SECRET}"'",
        "redirectUris": ["*"],
        "webOrigins": ["*"],
        "publicClient": false,
        "protocol": "openid-connect",
        "serviceAccountsEnabled": true,
        "authorizationServicesEnabled": true,
        "standardFlowEnabled": true,
        "directAccessGrantsEnabled": true
    }'

# Create Default Manual Data Entry of Lab Results Data Feed Client
echo "Creating Default Manual Data Entry of Lab Results Data Feed client..."
curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "id": "'"${TEST_MANUAL_ENTRY_DATA_FEED_ID}"'",
        "clientId": "'"${TEST_MANUAL_ENTRY_DATA_FEED_ID}"'",
        "name": "Test Manual Entry Data Feed",
        "enabled": true,
        "clientAuthenticatorType": "client-secret",
        "secret": "'"${TEST_MANUAL_ENTRY_DATA_FEED_SECRET}"'",
        "redirectUris": ["*"],
        "webOrigins": ["*"],
        "publicClient": false,
        "protocol": "openid-connect",
        "serviceAccountsEnabled": true,
        "authorizationServicesEnabled": true,
        "standardFlowEnabled": true,
        "directAccessGrantsEnabled": true
    }'

# Create Dev Users
echo "Creating Dev Users..."

# Check if Zach user already exists
echo "Checking if Zach user exists..."
ZACH_EXISTS=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users?username=zfinn@ruvos.com" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq '. | length')

if [ "$ZACH_EXISTS" -eq 0 ]; then
    echo "Creating Zach user..."
    curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "username": "zfinn@ruvos.com",
            "email": "zfinn@ruvos.com",
            "firstName": "Zach",
            "lastName": "Finn",
            "enabled": true,
            "emailVerified": true,
            "credentials": [{
                "type": "password",
                "value": "openldr123",
                "temporary": false
            }],
            "realmRoles": ["user"]
        }'
else
    echo "Zach user already exists, skipping creation"
fi

# Check if Brynne user already exists
echo "Checking if Brynne user exists..."
BRYNNE_EXISTS=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users?username=bprince@ruvos.com" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq '. | length')

if [ "$BRYNNE_EXISTS" -eq 0 ]; then
    echo "Creating Brynne user..."
    curl -s -X POST "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "username": "bprince@ruvos.com",
            "email": "bprince@ruvos.com",
            "firstName": "Brynne",
            "lastName": "Prince",
            "enabled": true,
            "emailVerified": true,
            "credentials": [{
                "type": "password",
                "value": "openldr123",
                "temporary": false
            }],
            "realmRoles": ["user"]
        }'
else
    echo "Brynne user already exists, skipping creation"
fi

# Get actual user IDs for database sync
echo "Getting actual user IDs..."
ZACH_ACTUAL_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users?username=zfinn@ruvos.com" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[0].id')
BRYNNE_ACTUAL_ID=$(curl -s -X GET "http://localhost:${KEYCLOAK_PORT}/admin/realms/${KEYCLOAK_REALM}/users?username=bprince@ruvos.com" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[0].id')

echo "Actual Zach ID: $ZACH_ACTUAL_ID"
echo "Actual Brynne ID: $BRYNNE_ACTUAL_ID"

# Update .env file with actual user IDs
echo "Updating .env file with actual user IDs..."
# Determine which .env file to update
if [ -f ".env" ]; then
    ENV_FILE=".env"
elif [ -f "../.env" ]; then
    ENV_FILE="../.env"
else
    echo "Error: .env file not found for updating user IDs."
    exit 1
fi

update_env_file "$ENV_FILE" "DEV_USER_ZACH_ID" "$ZACH_ACTUAL_ID"
update_env_file "$ENV_FILE" "DEV_USER_BRYNNE_ID" "$BRYNNE_ACTUAL_ID"
echo "Successfully updated .env file with actual Keycloak user IDs"   

# Add success checks
if [ $? -eq 0 ]; then
    echo "Successfully created test facility client and user"
else
    echo "Error creating test facility client and user"
    exit 1
fi

echo "Keycloak initialization complete!"
exit 0 