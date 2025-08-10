# Dockerfile
FROM node:lts-bullseye-slim

# Set working directory
WORKDIR /app

# Copy paths are relative to the openLDR project root that is shared by the microservices and infrastructure super projects.
# this structure allows for a reliable sharing of the shared internal database package in the infrastructure super project when building the microservices.
COPY openldr-microservices-super/openldr-terminology-mapping/. .

# Install service dependencies
RUN npm install

RUN npm install -g nodemon

CMD ["nodemon", "src/index.js"]
