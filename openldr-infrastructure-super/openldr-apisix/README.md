# OpenLDR Apache APISIX Gateway

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

API Gateway service for OpenLDR infrastructure, providing unified routing, authentication, and request processing for all microservices with dynamic plugin-based configuration.

## Configuration

### Core Components
- **APISIX**: The core API gateway service (ports 9080 HTTP, 9443 HTTPS)
- **Dashboard**: Web interface for route management (port 9000) 
- **etcd**: Configuration storage and service discovery backend (port 2379)

### Route Configuration
Routes are managed through a plugin-driven model stored in `apisix_conf/init-routes/`:
- `user-routes.json`: User management endpoints
- `facility-routes.json`: Facility management endpoints
- `datafeed-routes.json`: Data feed configuration endpoints
- `plugin-routes.json`: Plugin management endpoints
- `project-routes.json`: Project management endpoints
- `usecase-routes.json`: Use case management endpoints
- `external-routes.json`: External integration endpoints

### Authentication
All protected routes use OpenID Connect (OIDC) with Keycloak:
- Bearer token validation for authenticated endpoints
- Realm-based authorization (`openldr-realm`)
- Client-based access control (`openldr-client`)
- Automatic user profile injection

### Custom Plugins
Located in `apisix_conf/custom_plugins/`:
- **JWT Encryption**: Encrypts JWT tokens after authentication
- **Metadata Enhancement**: Adds user context and facility information
- **MinIO Storage**: Stores enriched requests for audit and processing

## Initialization
The `init.sh` script handles:
1. APISIX service startup verification
2. etcd connectivity testing
3. Dynamic route creation from JSON configuration files
4. Plugin registration and activation
5. Dashboard configuration
6. Authentication integration with Keycloak

### Environment Variables
Key variables managed in `.env`:
- `APISIX_PORT`: Main API gateway port (default: 9180)
- `APISIX_ADMIN_PORT`: Admin API port (default: 9080)
- `APISIX_HTTPS_PORT`: HTTPS port (default: 9443)
- `APISIX_DASHBOARD_PORT`: Dashboard port (default: 9000)
- `APISIX_API_KEY`: Admin API access key
- `APISIX_CPU_LIMIT`: CPU resource limit
- `APISIX_MEMORY`: Memory resource limit


### SSL Configuration [EXAMPLE]

APISIX has built in SSL support for external endpoint protection.  This step should be done using the configured APISIX Dashbard and documntation.  Following is are additinoal system details to help start the process: 

#### **SSL Setup**
- **Certificates**: Self-signed certificates located in `certs/` directory
- **Certificate files**: `apisix.crt` and `apisix.key`
- **Permissions**: Certificate files should have proper read permissions
  ```bash
  chmod 644 certs/apisix.crt
  chmod 600 certs/apisix.key
  ```

#### **SSL Routes**
- **External routes**: Use HTTPS on port 9443 for encrypted external access
- **Internal routes**: Use HTTP on port 9180 for internal network access
- **SSL termination**: APISIX handles SSL termination and forwards to upstream services

#### **SSL Route Files**
- `external-routes-ssl.json`: SSL-enabled external endpoints
  - `/api/v1/openldr/event/msg` - Data processing endpoint (HTTPS)
  - `/api/v1/openldr/auth/token` - Authentication endpoint (HTTPS)

#### **Testing SSL Endpoints**
```bash
# Test SSL authentication endpoint
curl -k https://localhost:9443/api/v1/openldr/auth/token

# Test SSL data processing endpoint
curl -k https://localhost:9443/api/v1/openldr/event/msg
```

**Note**: Use `-k` flag to ignore self-signed certificate warnings in development.


## Troubleshooting & Monitoring

### Accessing Admin Interfaces
- **Dashboard**: `http://localhost:9000`
- **Admin API**: `http://localhost:9080/apisix/admin`
- **Main Gateway**: `http://localhost:9180`

### Bash Commands
```bash
# Docker up/down commands from infrastructure super
docker compose --env-file .env -f ./openldr-apisix/docker-compose.yml down
docker compose --env-file .env -f ./openldr-apisix/docker-compose.yml down -v # Stop Services and Remove Volumes
docker compose --env-file .env -f ./openldr-apisix/docker-compose.yml up -d

# Run initialization for routes
./openldr-apisix/init.sh

# View APISIX logs
docker logs openldr-apisix

# View etcd logs  
docker logs openldr-apisix-etcd

# View dashboard logs
docker logs openldr-apisix-dashboard

# Test route connectivity
curl -H "Authorization: Bearer <token>" http://localhost:9180/api/v1/openldr/user/health
```

==================================================================================================

# OpenLDR API Gateway Architecture

This gateway serves as the unified entry point for all OpenLDR microservices, handling cross-cutting concerns and providing a plugin-driven configuration model for flexible deployment scenarios.

## Features

- **Dynamic Route Management**: Plugin-based route configuration enabling environment-specific deployments
- **Unified Authentication**: OIDC integration with Keycloak for centralized authentication
- **Request Enhancement**: Custom Lua plugins for JWT encryption and metadata enrichment  
- **Service Discovery**: Automatic routing to microservices based on URL patterns
- **Real-time Configuration**: Dashboard interface for live route testing and monitoring

## Plugin-Driven Architecture

OpenLDR uses a **plugin-driven configuration model** that replaces traditional static configuration:

### Route Management Flow
1. **Route Plugins** define service endpoints and authentication requirements
2. **Configuration Plugins** manage environment-specific settings  
3. **Enhancement Plugins** add custom processing logic (JWT encryption, metadata injection)

### Benefits
- **Environment Flexibility**: Different route configurations per deployment environment
- **Zero Downtime Updates**: Dynamic route changes without service restart
- **Microservice Integration**: Automatic route generation based on service discovery
- **Version Management**: Route versioning and rollback capabilities

## Integration Points

### Upstream Services
- **Keycloak**: Authentication and authorization
- **User Profile Service**: User and facility management
- **Plugin Service**: Dynamic plugin and route management
- **Data Processing Services**: Message ingestion and processing
- **MinIO**: Request storage and audit logging

### Custom Processing Pipeline
The gateway includes custom Lua plugins that:
- **Encrypt JWT tokens** after authentication for secure downstream processing
- **Add metadata** to requests including user context and facility information
- **Store enriched requests** in MinIO for audit and processing pipelines

## Development Workflow

### Route Management
1. **Define Routes**: Create route plugins through JSON configuration files
2. **Test Configuration**: Use APISIX Dashboard for real-time testing
3. **Deploy Changes**: Routes automatically applied through plugin system
4. **Monitor Traffic**: Dashboard provides real-time traffic and error monitoring

### Custom Plugin Development
For custom processing requirements:
1. Develop Lua plugins in the `apisix_conf/custom_plugins/` directory
2. Test plugins using the dashboard interface
3. Deploy through the plugin management system

## Important Notes
- **Single Entry Point**: All external API access goes through APISIX
- **Authentication Required**: Most routes require valid OIDC tokens
- **Plugin Dependencies**: Route configuration depends on the plugin service being available
- **etcd Storage**: Route configurations persisted in etcd for high availability
- **Development Access**: Dashboard available for route testing and monitoring

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.