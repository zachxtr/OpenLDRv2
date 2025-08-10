#!/bin/bash

# Find and source the .env file dynamically
set -a
# First check if we're in the super project or submodule
if [ -f ".env" ]; then
    # We're in the super directory
    echo "Loading variables from .env file in current directory..."
    source .env
elif [ -f "../.env" ]; then
    # We're in the submodule directory
    echo "Loading variables from .env file in parent directory..."
    source ../.env
else
    echo "Error: .env file not found in current or parent directory."
    exit 1
fi
set +a

# Change to the directory containing this script
cd "$(dirname "$0")"

# Install dependencies
echo "Installing dependencies..."
npm install

# Create a global symlink for this package so other OpenLDR services can use 'npm link @openldr/database'
echo "Creating global symlink for @openldr/database package..."
npm link

# Wait for MySQL to be ready
echo "Waiting for MySQL to start listening..."
max_attempts=30
attempt=1

while [ $attempt -le $max_attempts ]; do
    echo "Attempt $attempt/$max_attempts: Checking MySQL availability..."
    
    # Try to connect and check if we can actually run a query
    if docker exec openldr-db mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" -e "SELECT 1;" &>/dev/null; then
        echo "MySQL is now available and accepting queries!"
        # Add an additional small delay to ensure full readiness
        sleep 5
        break
    fi
    
    if [ $attempt -eq $max_attempts ]; then
        echo "Failed to connect to MySQL after $max_attempts attempts."
        exit 1
    fi
    
    sleep 10  # Increased from 5 to 10 seconds
    attempt=$((attempt+1))
done

# Initialize database schema from models
if node -e "require('./src/index.js').syncDatabase().then(() => process.exit())"; then
    echo "Database schema initialized successfully!"

    # Create test records
    echo "Creating default and test facility and users..."
    docker exec openldr-db mysql -uadmin -padmin openldr -e "
    -- Create OpenLDR Project
    INSERT INTO Project (
        projectId,
        projectName,
        description,
        isEnabled,
        createdAt,
        updatedAt
    ) VALUES (
        '${OPENLDR_PROJECT_ID}',
        'ELR',
        'Electronic Laboratory Reporting',
        TRUE,
        NOW(),
        NOW()
    );

    -- Create Use Cases
    INSERT INTO UseCase (
        useCaseId,
        useCaseName,
        description,
        isEnabled,
        createdAt,
        updatedAt
    ) VALUES (
        '${MANUAL_ENTRY_USE_CASE_ID}',
        'Manual Entry Lab Data',
        'Use case for manual data entry through the web interface for lab data',
        TRUE,
        NOW(),
        NOW()
    );

    INSERT INTO UseCase (
        useCaseId,
        useCaseName,
        description,
        isEnabled,
        createdAt,
        updatedAt
    ) VALUES (
        '${DATA_FEED_USE_CASE_ID}',
        'OpenLDRv2 HL7',
        'Use case for consuming HL7 messages from LIMS',
        TRUE,
        NOW(),
        NOW()
    );
    
    -- Create test schema plugins
    INSERT INTO Plugin (
        pluginId,
        pluginName,
        pluginType,
        pluginVersion,
        pluginMinioObjectPath,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_PLUGIN_SCHEMA_ID}',
        'Test Schema Plugin',
        'schema',
        '1.0.0',
        CONCAT('${TEST_PLUGIN_SCHEMA_ID}', '/schema-validation-hl7.js'),
        NOW(),
        NOW()
    );
    
    -- Create test mapper plugin
    INSERT INTO Plugin (
        pluginId,
        pluginName,
        pluginType,
        pluginVersion,
        pluginMinioObjectPath,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_PLUGIN_MAPPER_ID}',
        'Test Mapper Plugin',
        'mapper',
        '1.0.0',
        CONCAT('${TEST_PLUGIN_MAPPER_ID}', '/terminology-mapping-zlab.json'),
        NOW(),
        NOW()
    );

    -- Create test recipient plugin
    INSERT INTO Plugin (
        pluginId,
        pluginName,
        pluginType,
        pluginVersion,
        pluginMinioObjectPath,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_PLUGIN_RECIPIENT_ID}',
        'Test Recipient Plugin',
        'recipient',
        '1.0.0',
        CONCAT('${TEST_PLUGIN_RECIPIENT_ID}', '/recipient-lab-data.js'),
        NOW(),
        NOW()
    );

    -- Create manual entry recipient plugin
    INSERT INTO Plugin (
        pluginId,
        pluginName,
        pluginType,
        pluginVersion,
        pluginMinioObjectPath,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_PLUGIN_RECIPIENT_MANUAL_ENTRY_ID}',
        'Manual Entry Recipient Plugin',
        'recipient',
        '1.0.0',
        CONCAT('${TEST_PLUGIN_RECIPIENT_MANUAL_ENTRY_ID}', '/recipient-manual-entry-lab-data.js'),
        NOW(),
        NOW()
    );

    -- Create default manual entry facility
    INSERT INTO Facility (
        facilityId,
        facilityCode,
        facilityName,
        facilityType,
        description,
        countryCode,
        provinceCode,
        regionCode,
        districtCode,
        subDistrictCode,
        lattLong,
        createdAt,
        updatedAt
    ) VALUES (
        '${DEFAULT_MANUAL_ENTRY_FACILITY_ID}',
        'DEF001',
        'OpenLDR Manual Entry',
        'Default',
        'OpenLDR Default Facility for Manual Data Entry',
        'US',
        'FL',
        'DEF',
        'DEF',
        'DEF',
        '0,0',
        NOW(),
        NOW()
    );

    -- Create test facility
    INSERT INTO Facility (
        facilityId,
        facilityCode,
        facilityName,
        facilityType,
        description,
        countryCode,
        provinceCode,
        regionCode,
        districtCode,
        subDistrictCode,
        lattLong,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_FACILITY_ID}',
        'TEST001',
        'Z-Lab-Facility',
        'TEST',
        'Test Facility for Development',
        'US',
        'FL',
        'TEST',
        'TEST',
        'TEST',
        '0,0',
        NOW(),
        NOW()
    );

    -- Now create the default manual data entry feed for the default facilities
    INSERT INTO DataFeed (
        dataFeedId,
        facilityId,
        projectId,
        useCaseId,
        dataFeedName,
        schemaPluginId,
        mapperPluginId,
        recipientPluginId,
        isEnabled,
        isProtected,
        createdAt,
        updatedAt
    ) VALUES (
        '${DEFAULT_MANUAL_ENTRY_DATA_FEED_ID}',
        '${DEFAULT_MANUAL_ENTRY_FACILITY_ID}',
        '${OPENLDR_PROJECT_ID}',
        '${MANUAL_ENTRY_USE_CASE_ID}',
        'Manual Data Entry for Facility: OpenLDR Manual Entry',
        NULL,
        '${TEST_PLUGIN_MAPPER_ID}',
        '${TEST_PLUGIN_RECIPIENT_MANUAL_ENTRY_ID}',
        TRUE,
        TRUE,
        NOW(),
        NOW()
    );

    -- Now create the default manual data entry feed for the test facility
    INSERT INTO DataFeed (
        dataFeedId,
        facilityId,
        projectId,
        useCaseId,
        dataFeedName,
        schemaPluginId,
        mapperPluginId,
        recipientPluginId,
        isEnabled,
        isProtected,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_MANUAL_ENTRY_DATA_FEED_ID}',
        '${TEST_FACILITY_ID}',
        '${OPENLDR_PROJECT_ID}',
        '${MANUAL_ENTRY_USE_CASE_ID}',
        'Manual Data Entry for Facility: Z-Lab-Facility',
        NULL,
        '${TEST_PLUGIN_MAPPER_ID}',
        '${TEST_PLUGIN_RECIPIENT_MANUAL_ENTRY_ID}',
        TRUE,
        TRUE,
        NOW(),
        NOW()
    );
    
    -- Now create the test inbound data feed with references to the plugins, project, and use case
    INSERT INTO DataFeed (
        dataFeedId,
        facilityId,
        projectId,
        useCaseId,
        dataFeedName,
        schemaPluginId,
        mapperPluginId,
        recipientPluginId,
        isEnabled,
        createdAt,
        updatedAt
    ) VALUES (
        '${TEST_DATA_FEED_ID}',
        '${TEST_FACILITY_ID}',
        '${OPENLDR_PROJECT_ID}',
        '${DATA_FEED_USE_CASE_ID}',
        'Test Data Feed',
        '${TEST_PLUGIN_SCHEMA_ID}',
        '${TEST_PLUGIN_MAPPER_ID}',
        '${TEST_PLUGIN_RECIPIENT_ID}',
        TRUE,
        NOW(),
        NOW()
    );

    -- Create dev users
    INSERT INTO User (
        userId,
        firstName,
        lastName,
        email,
        phoneNumber,
        createdAt,
        updatedAt
    ) VALUES (
        '${DEV_USER_ZACH_ID}',
        'Zach',
        'Finn',
        'zfinn@ruvos.com',
        '+18505456406',
        NOW(),
        NOW()
    );

    INSERT INTO User (
        userId,
        firstName,
        lastName,
        email,
        phoneNumber,
        createdAt,
        updatedAt
    ) VALUES (
        '${DEV_USER_BRYNNE_ID}',
        'Brynne',
        'Prince',
        'bprince@ruvos.com',
        '+27219201234',
        NOW(),
        NOW()
    );"

    if [ $? -eq 0 ]; then
        echo "Test facility, users, data feed, plugins, use case, and project created successfully!"
    else
        echo "Failed to create test data."
        exit 1
    fi
else
    echo "Failed to initialize database schema."
    exit 1
fi

echo "Database initialization complete!"
exit 0
