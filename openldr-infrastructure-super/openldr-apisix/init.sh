#!/bin/bash

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Find and source the .env file dynamically
set -a
if [ -f ".env" ]; then
    echo "Loading variables from .env file in current directory..."
    source .env
elif [ -f "../.env" ]; then
    echo "Loading variables from .env file in parent directory..."
    source ../.env
else
    echo "Error: .env file not found in current or parent directory."
    exit 1
fi
set +a

# Wait function for services to be ready with improved feedback
wait_for_service() {
    local host=$1
    local port=$2
    local service=$3
    local max_attempts=$4
    local attempt=1

    echo "Waiting for $service to be ready at $host:$port..."
    while ! curl -s "$host:$port" > /dev/null; do
        if [ $attempt -ge $max_attempts ]; then
            echo "Service $service not available after $max_attempts attempts, proceeding anyway..."
            break
        fi
        echo "Attempt $attempt/$max_attempts: $service not ready yet at $host:$port, waiting..."
        sleep 5
        attempt=$((attempt+1))
    done
    echo "$service is ready at $host:$port!"
}

# Set variables
APISIX_HOST="${HOST_IP:-localhost}"
KEYCLOAK_URL="${HOST_IP:-localhost}:${KEYCLOAK_PORT:-8080}"
ENTITY_SERVICE_URL="${HOST_IP:-localhost}:${USER_PROFILE_PORT:-3002}"
PLUGIN_URL="${HOST_IP:-localhost}:${PLUGIN_PORT:-3006}"
DATA_PROCESSING_URL="${HOST_IP:-localhost}:${DATA_PROCESSING_PORT:-3001}"

echo "Using KEYCLOAK URL: $KEYCLOAK_URL"

# Wait for services
wait_for_service "$APISIX_HOST" "${APISIX_PORT:-9080}" "APISIX" 30
wait_for_service "${HOST_IP:-localhost}" "${KEYCLOAK_PORT:-8080}" "Keycloak" 30

# Plugin configurations
APISIX_OIDC_CONNECT_CONFIG="\"openid-connect\": {
                                \"bearer_only\": true,
                                \"client_id\": \"${KEYCLOAK_CLIENT_ID}\",
                                \"client_secret\": \"${KEYCLOAK_CLIENT_SECRET}\",
                                \"discovery\": \"http://${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration\",
                                \"realm\": \"${KEYCLOAK_REALM}\"
                            }"

APISIX_CORS_CONFIG="\"cors\": {
                          \"allow_headers\": \"*\",
                          \"allow_methods\": \"GET,POST,PUT,DELETE,OPTIONS\",
                          \"allow_origins\": \"*\",
                          \"expose_headers\": \"*\",
                          \"max_age\": 3600
                        }"

# Array of route IDs that should not include openid-connect
EXCLUDED_OIDC_ROUTES=("user-datafeed-authentication-route")

# Function to check if a route ID is in the excluded OIDC routes array
is_excluded_oidc_route() {
    local route_id="$1"
    for excluded_id in "${EXCLUDED_OIDC_ROUTES[@]}"; do
        if [ "$route_id" == "$excluded_id" ]; then
            return 0
        fi
    done
    return 1
}

# Function to create route with feedback
create_route() {
    local route_id="$1"
    local route_name="$2"
    local route_data="$3"

    echo "Creating route: $route_name ($route_id)..."
    echo "API secret key: $APISIX_API_KEY"

    local admin_url="http://${APISIX_HOST}:9180/apisix/admin/routes"
    echo "Trying admin API at: $admin_url"

    local response=$(curl -s "$admin_url" -X PUT \
        -H "X-API-KEY: $APISIX_API_KEY" \
        -H "Content-Type: application/json" \
        -d "$route_data")

    if [[ "$response" == *"\"status\":1"* ]] || [[ "$response" == *"\"statuscode\":0"* ]] || [[ "$response" == *"\"status\":\"success\""* ]]; then
        echo "Successfully created route: $route_name"
        return 0
    else
        echo "Failed to create route: $route_name"
        echo "Response: $response"

        echo "Trying alternative admin API URL..."
        admin_url="http://${APISIX_HOST}:9180/apisix/admin/routes/$route_id"
        echo "Trying: $admin_url"

        response=$(curl -s "$admin_url" -X PUT \
            -H "X-API-KEY: $APISIX_API_KEY" \
            -H "Content-Type: application/json" \
            -d "$route_data")

        if [[ "$response" == *"\"status\":1"* ]] || [[ "$response" == *"\"statuscode\":0"* ]] || [[ "$response" == *"\"status\":\"success\""* ]]; then
            echo "Successfully created route with alternative URL: $route_name"
            return 0
        else
            echo "Failed with alternative URL too. Response: $response"
            return 1
        fi
    fi
}

# Function to generate route JSON
generate_route_data() {
    local id="$1"
    local uri="$2"
    local name="$3"
    local methods="$4"
    local rewrite_uri_0="$5"
    local rewrite_uri_1="$6"
    local upstream_url="$7"
    local auth_required="$8"


    # Initialize plugins
    local plugins=""
    if ! is_excluded_oidc_route "$id"; then
        plugins="$APISIX_OIDC_CONNECT_CONFIG, $APISIX_CORS_CONFIG"
    else
        plugins="$APISIX_CORS_CONFIG"
    fi

    # Add proxy-rewrite plugin
    plugins="$plugins, \"proxy-rewrite\": {
        \"regex_uri\": [
            \"^$rewrite_uri_0\",
            \"$rewrite_uri_1\"
        ],
        \"use_real_request_uri_unsafe\": false
    }"

    # Substitute upstream_url variable
    local resolved_upstream_url
    local host
    local port
    case "$upstream_url" in
        "\${ENTITY_SERVICE_URL}")
            resolved_upstream_url="$ENTITY_SERVICE_URL"
            host="${HOST_IP:-localhost}"
            port="${USER_PROFILE_PORT:-3002}"
            ;;
        "\${PLUGIN_URL}")
            resolved_upstream_url="$PLUGIN_URL"
            host="${HOST_IP:-localhost}"
            port="${PLUGIN_PORT:-3006}"
            ;;
        "\${DATA_PROCESSING_URL}")
            resolved_upstream_url="$DATA_PROCESSING_URL"
            host="${HOST_IP:-localhost}"
            port="${DATA_PROCESSING_PORT:-3001}"
            ;;
        "\${KEYCLOAK_URL}")
            resolved_upstream_url="$KEYCLOAK_URL"
            host="${HOST_IP:-localhost}"
            port="${KEYCLOAK_PORT:-8080}"
            ;;
        *)
            resolved_upstream_url="$upstream_url"
            host="${HOST_IP:-localhost}"
            port="8080"
            ;;
    esac

    if [ "$id" == "user-datafeed-authentication-route" ] || [ "$id" == "user-datafeed-authentication-route-ssl" ]; then
        echo "{
            \"id\": \"$id\",
            \"uri\": \"$uri\",
            \"name\": \"$name\",
            \"methods\": $methods,
            \"plugins\": { $plugins },
            \"upstream\": {
                \"type\": \"roundrobin\",
                \"nodes\": [
                    {
                        \"host\": \"$HOST_IP\",
                        \"port\": 8080,
                        \"weight\": 1
                    }
                ],
                \"scheme\": \"http\",
                \"pass_host\": \"node\",
                \"hash_on\": \"vars\",
                \"upstream_host\": \"$HOST_IP:8080\"
            },
            \"status\": 1
        }"
    else
        if [ "$resolved_upstream_url" == "$KEYCLOAK_URL" ]; then
            echo "{
                \"id\": \"$id\",
                \"uri\": \"$uri\",
                \"name\": \"$name\",
                \"methods\": $methods,
                \"plugins\": { $plugins },
                \"upstream\": {
                    \"type\": \"roundrobin\",
                    \"nodes\": { \"$resolved_upstream_url\": 1 },
                    \"scheme\": \"http\",
                    \"pass_host\": \"node\",
                    \"upstream_host\": \"$resolved_upstream_url\"
                },
                \"status\": 1
            }"
        else
            echo "{
                \"id\": \"$id\",
                \"uri\": \"$uri\",
                \"name\": \"$name\",
                \"methods\": $methods,
                \"plugins\": { $plugins },
                \"upstream\": {
                    \"type\": \"roundrobin\",
                    \"nodes\": { \"$resolved_upstream_url\": 1 }
                },
                \"status\": 1
            }"
        fi
    fi
}

# Process JSON files in init-routes directory
if [ ! -d "${SCRIPT_DIR}/apisix_conf/init-routes" ]; then
    echo "Error: apisix_conf/init-routes directory not found at ${SCRIPT_DIR}/apisix_conf/init-routes"
    exit 1
fi

for json_file in "${SCRIPT_DIR}/apisix_conf/init-routes"/*.json; do
    if [ ! -f "$json_file" ]; then
        echo "No JSON files found in ${SCRIPT_DIR}/apisix_conf/init-routes directory."
        continue
    fi
    echo "Processing $json_file..."
    jq -c '.[]' "$json_file" | while read -r route; do
        id=$(echo "$route" | jq -r '.id')
        uri=$(echo "$route" | jq -r '.uri')
        name=$(echo "$route" | jq -r '.name')
        methods=$(echo "$route" | jq '.methods')
        rewrite_uri_0=$(echo "$route" | jq -r '.rewrite_uri[0]')
        rewrite_uri_1=$(echo "$route" | jq -r '.rewrite_uri[1]')
        upstream_url=$(echo "$route" | jq -r '.upstream_url')
        auth_required=$(echo "$route" | jq -r '.auth_required // "true"')
        ssl_enabled=$(echo "$route" | jq -r '.ssl_enabled // "false"')

        route_data=$(generate_route_data "$id" "$uri" "$name" "$methods" "$rewrite_uri_0" "$rewrite_uri_1" "$upstream_url" "$auth_required")
        create_route "$id" "$name" "$route_data"
    done
done

echo "APISIX routes configuration complete!"
exit 0