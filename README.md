## OpenLDR v2 — Monolithic Repository Overview

OpenLDR v2 is a modular, Docker-based platform for secure collection, processing, and management of laboratory data. This repository contains all layers:

- Lab Data: Central reporting database (PostgreSQL) and API
- Infrastructure Super: Core services (Keycloak, APISIX, MinIO, Kafka, OpenSearch, Redis, Internal DB)
- Microservices Super: Message processing pipeline and supporting services
- Web UI: React-based user interface

![OpenLDR System Diagram](openldr-docs/OpenLDRSystemVisual.jpeg)

### Prerequisites
- Docker and Docker Compose
- Git
- Node.js LTS (for Web UI)
- Linux/macOS or Windows with WSL2
- Suggested dev resources: 16GB RAM, 8 CPU cores

### Quick Start (run in order)
1) Infrastructure
```bash
cd openldr-infrastructure-super
./setup.sh
./start.sh
./init-all.sh
```

2) Microservices
```bash
cd ../openldr-microservices-super
./run-all.sh testing
```

3) Web UI
```bash
cd ../openldr-web
npm install
npm run dev
# App: http://localhost:5173
```

4) Lab Data 
```bash
cd ../openldr-lab-data
./setup.sh
./start.sh
# API health: http://localhost:3009/api/health
```

### Key URLs
- APISIX Dashboard: http://localhost:9000
- Keycloak: http://localhost:8080
- MinIO Console: http://localhost:7001
- OpenSearch Dashboards: http://localhost:5601
- Kafka Conduktor: http://localhost:8082
- Redis Insight: http://localhost:5540
- Web UI: http://localhost:5173
- Lab Data API: http://localhost:3009

### Environment & Notes
- Configure per-layer env via each `.env.template`; see those files for variables.
- `KEYCLOAK_HOSTNAME` must be an IP address for cross-service routing.
- Infrastructure creates the shared `openldr-network` used by microservices and lab data.

### Repository Layout
- openldr-lab-data/
- openldr-infrastructure-super/
- openldr-microservices-super/
- openldr-web/

Stack overview (bottom → top):

```mermaid
flowchart BT
  subgraph "Infrastructure & Data Persistence Layer"
    infra["openldr-infrastructure-super"]
    lab["openldr-lab-data"]
  end

  subgraph "Backend Microservices Layer"
    micro["openldr-microservices-super"]
  end

  subgraph "Frontend Web UI layer"
    web["openldr-web"]
  end

  infra --> micro
  lab --> micro
  micro --> web
```

### Docs
- Infrastructure: `openldr-infrastructure-super/README.md`
- Microservices: `openldr-microservices-super/README.md`
- Web UI: `openldr-web/README.md`
- Lab Data: `openldr-lab-data/README.md`

### License
Apache-2.0


