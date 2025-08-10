#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get the directory where the script is located
MICROSERVICE_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
MICROSERVICES_SUPER_DIR="$( cd "$MICROSERVICE_DIR/.." && pwd )"
ROOT_DIR="$( cd "$MICROSERVICES_SUPER_DIR/.." && pwd )"

# Check if we're being called from run-all.sh
PARENT_COMMAND=$(ps -o comm= $PPID)
if [[ "$PARENT_COMMAND" == *"run-all.sh"* ]]; then
    SHOW_CHOICE=false
else
    SHOW_CHOICE=true
fi

# Check if container is already running
if [ "$(docker ps -q -f name=openldr-entity-services)" ]; then
    echo -e "${RED}Error: Container is already running.${NC}"
    echo -e "Stop it first with: ${BLUE}docker stop openldr-entity-services${NC}"
    exit 1
fi

# Check if container exists but is stopped
if [ "$(docker ps -aq -f status=exited -f name=openldr-entity-services)" ]; then
    echo -e "${YELLOW}Removing stopped container...${NC}"
    docker rm openldr-entity-services
fi

# Check for .env file 
if [ ! -f "$MICROSERVICES_SUPER_DIR/.env" ]; then
    echo -e "${RED}Error: .env file not found in $MICROSERVICES_SUPER_DIR${NC}"
    exit 1
fi

# Source the .env file to get the port
source "$MICROSERVICES_SUPER_DIR/.env"
PORT=${ENTITY_SERVICES_PORT:-3002}  # Default to 3002 if not set

# Determine run mode
if [ "$SHOW_CHOICE" = true ]; then
    echo -e "${BLUE}Select run mode:${NC}"
    echo -e "1) ${GREEN}Development${NC} (interactive with live reload)"
    echo -e "2) ${YELLOW}Test${NC} (detached with live reload)"
    echo -e "3) ${RED}Production${NC} (detached, no live reload)"
    read -p "Enter choice (1-3): " choice
else
    # Check if run-all.sh has specified a mode
    if [ -n "$OPENLDR_RUN_MODE_CHOICE" ]; then
        choice=$OPENLDR_RUN_MODE_CHOICE
        case $choice in
            2) echo -e "${YELLOW}Starting in Testing mode (from run-all.sh)...${NC}" ;;
            3) echo -e "${RED}Starting in Production mode (from run-all.sh)...${NC}" ;;
            *) echo -e "${RED}Invalid mode from run-all.sh, defaulting to Production...${NC}"; choice=3 ;;
        esac
    else
        echo -e "${BLUE}Starting in Production mode...${NC}"
        choice=3
    fi
fi

echo "Building from OpenLDR root directory: $ROOT_DIR"
cd $ROOT_DIR

# Clear the package-lock.json file as it can cause issues with the build
echo "Clearing package-lock.json..."
echo "" > $MICROSERVICE_DIR/package-lock.json

# Build with correct context
docker build -f $MICROSERVICE_DIR/Dockerfile -t openldr-entity-services .

# Return to microservice project directory
cd $MICROSERVICE_DIR

case $choice in
    1)
        echo -e "${GREEN}Starting in Development mode...${NC}"
        # Development mode: interactive with live reload
        docker run --rm -it \
            -p $PORT:$PORT \
            -v "$(pwd)"/src:/app/src \
            --network=openldr-network \
            --name openldr-entity-services \
            -e RUNNING_IN_CONTAINER=true \
            --env-file $MICROSERVICES_SUPER_DIR/.env \
            openldr-entity-services
        ;;
    2)
        echo -e "${YELLOW}Starting in Test mode...${NC}"
        # Test mode: detached with live reload
        docker run --rm -d -it \
            -p $PORT:$PORT \
            -v "$(pwd)"/src:/app/src \
            --network=openldr-network \
            --name openldr-entity-services \
            -e RUNNING_IN_CONTAINER=true \
            --env-file $MICROSERVICES_SUPER_DIR/.env \
            openldr-entity-services
        ;;
    3)
        echo -e "${RED}Starting in Production mode...${NC}"
        # Production mode: detached, no live reload
        docker run --rm -d \
            -p $PORT:$PORT \
            --network=openldr-network \
            --name openldr-entity-services \
            -e RUNNING_IN_CONTAINER=true \
            --env-file $MICROSERVICES_SUPER_DIR/.env \
            openldr-entity-services
        ;;
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

# Show container status based on mode
if [ $choice -eq 1 ]; then
    echo -e "${GREEN}Container running in interactive mode.${NC}"
    echo -e "Use ${BLUE}Ctrl+C${NC} to stop."
else
    echo -e "${GREEN}Container started in detached mode.${NC}"
    echo -e "Use ${BLUE}docker stop openldr-entity-services${NC} to stop."
    docker ps | grep openldr-entity-services
fi
