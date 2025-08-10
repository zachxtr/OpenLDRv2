FROM node:lts-bullseye-slim

WORKDIR /app

# Copy paths are relative to the openLDR project root that is shared by the microservices and infrastructure super projects.
# this structure allows for a reliable sharing of the shared internal database package in the infrastructure super project when building the microservices.
COPY openldr-microservices-super/openldr-external-storage/. .
COPY openldr-infrastructure-super/openldr-internal-database /database

# Install database package first
WORKDIR /database
RUN npm install
RUN npm link

# Install service dependencies
WORKDIR /app
RUN npm install
# Remove any existing wrong symlink
RUN rm -rf node_modules/@openldr/database  
# Create fresh link
RUN npm link @openldr/database            

RUN npm install -g nodemon

CMD ["nodemon", "src/index.js"]