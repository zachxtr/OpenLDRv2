#!/bin/bash

docker build -t openldr-web .
docker run --rm \
    -d \
    -p 3000:3000 \
    --network=openldr-network \
    --name openldr-web \
    -e RUNNING_IN_CONTAINER=true \
    --env-file .env \
    openldr-web