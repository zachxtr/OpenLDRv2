# OpenLDR Keycloak Service

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

This service provides identity and access management for OpenLDR using Keycloak with MySQL database backend.

## Components

- **Keycloak Server**: Identity and access management (latest version)
- **MySQL Database**: Dedicated database for Keycloak storage
- **Realm Configuration**: Pre-configured OpenLDR realm settings

## Configuration

### Environment Variables
Key variables managed in `.env`:
- `KEYCLOAK_PORT`: Server port (default: 8080)
- `KEYCLOAK_REALM`: Realm name (default: openldr-realm)
- `KEYCLOAK_CLIENT_ID`: System default client ID (openldr-client), used as realm-management client by microservices
- `KEYCLOAK_CLIENT_SECRET`: System default client secret for API access used by microservices
- `KEYCLOAK_DB_PORT`: Database port (default: 3311) 
- `KEYCLOAK_ADMIN_USER`: Admin account for Keycloak configuration
- `KEYCLOAK_ADMIN_PASSWORD`: Admin account password
- `KEYCLOAK_DB_ROOT_PASSWORD`: Database root password
- `KEYCLOAK_HOSTNAME`: Server hostname for service connections

### Realm Configuration
Located in `realm-config/`:
- `openldr-realm.json`: Core realm configuration file
- `openldr-realm.json.md`: Documentation detailing the realm configuration structure and settings

For detailed information about the realm configuration refer to `realm-config/openldr-realm.json.md`.

## Initialization Process

The `init.sh` script handles the service initialization:

1. **Environmental Variables**
   - Verifies `envsubst` is installed (installs if missing)
   - Locates and sources the `.env` file from current or parent directory
   - Sets up required environment variables

2. **Keycloak Server Health Check**
   - Waits for Keycloak to be available (up to 30 attempts)
   - Polls the server health endpoint
   - Exits if server is not responsive after maximum attempts

3. **Admin Authentication**
   - Obtains admin credentials from global .env 
   - Validates token acquisition success
   - Uses token for subsequent administrative operations

4. **Realm Management**
   - Checks if OpenLDR realm exists
   - Creates realm using configuration file if needed
   - Sets up main client with authorization settings
   - Configures role-based access control

5. **Test Setup**
   - Creates test data feed client with `data-feed` role
   - Creates dev users with appropriate roles
   - Verifies configuration success

The script includes error handling and validation at each step.

## Important Notes
- The initialization script is idempotent and can be run multiple times
- Realm configuration changes require server restart
- Client secrets should be securely stored and distributed
- Authorization rules are defined once at the realm level
- New clients inherit authorization settings from the main client
- Role assignments are enforced through defined policies

## Troubleshooting & Monitoring

### Accessing Admin Console
- URL: `http://localhost:8080/admin`
- Default credentials in `.env` file

### Bash Commands
```bash
# View Keycloak logs
docker logs openldr-keycloak

# View database logs
docker logs openldr-keycloak-db

# from the root of the openldr-infrastructure-super folder:
docker compose --env-file .env -f openldr-keycloak/docker-compose.yml down -v # this removes all data
docker compose --env-file .env -f openldr-keycloak/docker-compose.yml up -d 

# Re-init and add default data
./openldr-keycloak/init.sh

# Check Keycloak status
curl http://localhost:8080/health

# View realm configuration
curl http://localhost:8080/auth/realms/openldr-realm/.well-known/openid-configuration

# Check client registration
curl http://localhost:8080/auth/realms/openldr-realm/clients-registrations/default

# Example call to get client token
export CLIENT_TOKEN=$(curl -X POST \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=openldr-client" \
  -d "client_secret=8ZkagxxpVAvm3HW9LWq239h7Q3gQzh2Z" \
  "http://localhost:8080/realms/openldr-realm/protocol/openid-connect/token" | jq -r '.access_token')

# Use the token for API calls
curl -H "Authorization: Bearer $CLIENT_TOKEN" \
  "http://localhost:8080/admin/realms/openldr-realm/users"

# Example call to get admin token
export ADMIN_TOKEN=$(curl -X POST \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin" \
  -d "password=admin" \
  -d "grant_type=password" \
  -d "client_id=admin-cli" \
  "http://localhost:8080/realms/master/protocol/openid-connect/token" | jq -r '.access_token')

# Use the admin token for API calls
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:8080/admin/realms/openldr-realm/users"


## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.

