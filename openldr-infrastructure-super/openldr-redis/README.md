# OpenLDR Redis

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

Redis caching service for OpenLDR infrastructure, configured for future performance needs but not currently used in OpenLDRv2.

## Overview

This service provides Redis caching functionality for the OpenLDR platform. **Note: Redis is currently configured but not actively used in OpenLDRv2.** It is included in the infrastructure for future performance optimization needs.

When enabled, Redis can be used for:
- Session storage and management
- Temporary data caching
- Rate limiting and throttling
- Distributed locking
- Real-time data sharing between microservices

## Configuration

### Environment Variables
Key variables managed in `.env`:
- `REDIS_PORT`: Redis server port (default: 6379)
- `REDIS_PASSWORD`: Redis authentication password
- `REDIS_DB`: Default database number (default: 0)

## Usage

### Docker Commands
```bash
# Start Redis service
docker compose --env-file .env -f ./openldr-redis/docker-compose.yml up -d

# Stop Redis service
docker compose --env-file .env -f ./openldr-redis/docker-compose.yml down

# View Redis logs
docker logs openldr-redis

# Connect to Redis CLI
docker exec -it openldr-redis redis-cli
```

### Connection Examples
```bash
# Test Redis connection
redis-cli -h localhost -p 6379 ping

# Set and get a value
redis-cli -h localhost -p 6379 SET test "Hello OpenLDR"
redis-cli -h localhost -p 6379 GET test

# Monitor Redis commands
redis-cli -h localhost -p 6379 MONITOR
```

## Monitoring

### Health Checks
```bash
# Check Redis status
docker exec openldr-redis redis-cli ping

# View Redis info
docker exec openldr-redis redis-cli info

# Monitor memory usage
docker exec openldr-redis redis-cli info memory
```

### Performance Monitoring
- Monitor memory usage and eviction policies
- Track command statistics and latency
- Monitor connection counts and throughput

## Troubleshooting

### Common Issues
- **Memory pressure**: Monitor memory usage and adjust maxmemory settings
- **Connection limits**: Check maxclients configuration
- **Authentication errors**: Verify password configuration

### Debug Commands
```bash
# View Redis configuration
docker exec openldr-redis redis-cli CONFIG GET "*"

# Check Redis logs
docker logs openldr-redis

# Monitor Redis performance
docker exec openldr-redis redis-cli --latency
```

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.
