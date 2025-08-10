# OpenLDR Web UI

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Author:** Association of Public Health Laboratories (APHL)

This openldr-web project contains all of the front end user interface (UI) components for the OpenLDR Data Collection & Management platform using Docker and Docker Compose.

## Table of Contents

- [Project Structure](#project-structure)
- [Web UI Overview](#web-ui-overview)
- [Prerequisites](#prerequisites)
- [Running the Web UI](#running-the-web-ui)
- [Web Components & Dependencies](#web-components--dependencies)
- [Troubleshooting & Monitoring](#troubleshooting--monitoring)
- [License](#license)

## Project Structure

```
openldr/
├── openldr-infrastructure-super/   # Infrastructure components
│   ├── openldr-apisix/             # API Gateway service
│   ├── openldr-minio/              # Object storage service
│   ├── openldr-kafka/              # Message broker service
│   ├── openldr-keycloak/           # Identity and access management service
│   ├── openldr-internal-database/  # Internal database service
│   ├── openldr-opensearch/         # Search and analytics service
│   ├── openldr-redis/              # Caching service
│   ├── .gitmodules                 # Git submodules configuration
│   ├── setup.sh        # Creates and defines env files to the environment (run first)
│   ├── init-all.sh     # Applies custome configs to infrastructure (run once after first start) 
│   ├── reset.sh        # Resets infrastructure components and REMOVES ALL DATA
│   ├── start.sh        # Starts infrastructure components
│   ├── stop.sh         # Stops infrastructure components
│   ├── .env.template   # Infrastructure environment variables (used by scripts and docker files)
│   └── README.md       # Global Infrastructure documentation
│
├── openldr-microservices-super/    # Custom Microservices (run after infrastructure is up)
│   ├── openldr-data-processing/    # Data processing microservice
│   ├── openldr-entity-services/    # Entity services microservice (CRUD for Web UI)
│   ├── openldr-external-storage/   # External storage microservice
│   ├── openldr-mapper/             # Mapper microservice
│   ├── openldr-notifications/      # *FUTURE* Notification service
│   ├── openldr-plugins/            # Plugin management
│   ├── openldr-terminology-mapping/ # Terminology mapping service
│   ├── openldr-validation/         # Validation microservice
│   ├── .gitmodules                 # Git submodules configuration
│   ├── .env.template   # Microservices environment variables (used by scripts and docker files)
│   ├── run-all.sh      # Runs all microservices
│   ├── stop.sh         # Stops all microservices
│   └── README.md       # Global Microservices documentation
│
├── openldr-web/                  # Frontend application (run after microservices are running)
│   ├── .react-router             # React Router configuration directory
│   ├── app/                      # Main application code
│   ├── public/                   # Static assets and public files
│   ├── react-router.config.ts    # React Router configuration
│   ├── tailwind.config.ts        # Tailwind CSS configuration
│   ├── tsconfig.json             # TypeScript configuration
│   ├── vite.config.ts            # Vite build tool configuration    
│   └── README.md   # Global Web UI documentation
│
└── openldr-lab-data/              # Central Lab Data Repository
    ├── openldr-lab-data-db/       # PostgreSQL database with JSON support for lab data analytics 
    ├── openldr-lab-data-api/      # RESTful API for data access
    ├── .env.template              # Environment configuration template
    ├── start.sh                   # Start database and API services
    ├── stop.sh                    # Stop services
    └── README.md   # Global Lab Data documentation

```

> **IMPORTANT**: See the openldr-infrastructure-super/README.md and openldr-microservices-super/README.md files to understand lower software layers


## Web UI Overview 

The OpenLDR Web UI is a modern React-based user interface that provides access to all OpenLDR Data Collection and Management functionality. Built with React Router, Tailwind CSS, and shadcn/ui components, it offers a clean and intuitive interface for operating the OpenLDR system. Key features include:

- Secure authentication and access control powered by Keycloak Identity and Access Management
- Dashboard for data feed message overview and monitoring  
- User management
- Notification management
- Entity setup and configureation (Facility, Project, Use Case)
- Data feed setup and configuration
- Manual data entry interface

The modular Web UI it is designed to be deployed on top of the infrastructure and microservices layers of the OpenLDR project. 


## Prerequisites

- OpenLDR Infrastructure & Microservices Super projects running
- Docker Desktop/Engine
- Docker Compose
- Git
- Bash shell
- Node.js LTS
- react-router


## Runnin the Web UI

root.tsx is the main entry to the react app

### Installation

Install the dependencies:

```bash
npm install
```

### Development

Start the development server with HMR (Hot Module Replacement):

```bash
npm run dev
```

The running application will be available at `http://localhost:5173`.

### Building for Production

Create a production build:

```bash
npm run build
```

### Docker Deployment

To build and run using Docker:

```bash
# For npm
docker build -t my-app .

# For pnpm
docker build -f Dockerfile.pnpm -t my-app .

# For bun
docker build -f Dockerfile.bun -t my-app .

# Run the container
docker run -p 3000:3000 my-app
```

The containerized application can be deployed to any platform that supports Docker.

### DIY Deployment

If you're familiar with deploying Node applications, the built-in app server is production-ready.

Make sure to deploy the output of `npm run build`

```
├── package.json
├── package-lock.json (or pnpm-lock.yaml, or bun.lockb)
├── build/
│   ├── client/    # Static assets
│   └── server/    # Server-side code
```


## Web Components & Dependencies 

The web project follows the fundimentals of a react-router project 📖 [React Router docs](https://reactrouter.com/).  Following is a quick outline of the folder structure we have adopted: 

```
└── openldr-web/         
    ├── .react-router    
    ├── app/             
    │   ├── components/     # Reusable UI components
    │   ├── hooks/          # React hooks (shadcn or custom)
    │   ├── lib/            # shared componets - (some auto generated by shadcn)       
    │   ├── restClients     # HTTP clients to call back-end services
    │   └── routes/         # Represent the pages of the UI
    └── ...
    
```

We use frameworks for UI components that you can pull into the code including:
- ui.shadcn.com - need to add to the ReadMe file as this was done during project bootstrapping https://ui.shadcn.com/docs/installation/react-router 
- zod.dev
- root.tsx is the main entry to the react app
- Has been configured for a simple default [Tailwind CSS](https://tailwindcss.com/) .


## Troubleshooting & Monitoring

```bash
# For message processing chain and/or other Microservices logs
docker logs openldr-data-processing
docker logs openldr-validation
docker logs openldr-mapper
docker logs openldr-external-storage

# View global microservices logs
cat $(ls -t *.log | head -1)
```

Common issues:
- Infrastructure or Microservices services not running
- Supporting UI framworks out of sync or miss-used

## License

This project is licensed under the Apache License, Version 2.0 - see the [LICENSE](LICENSE) file for details.