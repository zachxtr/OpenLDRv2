# OpenLDR Entity Services - Examples

This folder contains test scripts and examples for the OpenLDR Entity Services microservice.

## 🧪 Test Scripts

### `testDataFeedCreation.sh` - Data Feed Creation Tests

A comprehensive test script that validates data feed creation with null/empty plugin values. This script specifically tests the fix for foreign key constraint issues when creating data feeds without all plugin types.

**What it tests:**
- Creating data feeds with all plugin IDs as `null`
- Creating data feeds with all plugin IDs as empty strings (`""`)
- Mixed null and empty values
- Manual data entry scenarios (no plugins required)

**Prerequisites:**
- Entity Services microservice running on port 3002
- Infrastructure setup with test data (uses hardcoded test facility ID from `.env`)
- `jq` installed for JSON parsing
- `curl` available for API calls

**Usage:**
```bash
# Make sure you're in the OpenLDR root directory
cd /path/to/openldr

# Run the test script
./openldr-microservices-super/openldr-entity-services/examples/testDataFeedCreation.sh
```

**What the script does:**
1. ✅ Checks if Entity Services is running
2. 🔍 Verifies test facility exists (uses hardcoded ID from `.env`)
3. 🧪 Runs 4 different test scenarios
4. 📊 Shows detailed results and summary
5. 💡 Provides helpful debugging commands

**Expected Output:**
- Green ✓ for successful data feed creation
- Red ✗ for failed attempts
- Detailed JSON responses for debugging
- Summary with pass/fail counts

**Example Test Scenarios:**

1. **All Null Plugins**: Tests creating a data feed where all plugin fields are explicitly `null`
2. **Empty String Plugins**: Tests with empty strings (`""`) which should be converted to `null`
3. **Mixed Values**: Combination of null and empty string values
4. **Manual Entry Simulation**: Typical manual data entry scenario without automated processing plugins

## 🔧 Troubleshooting

**Script fails with "Entity Services not responding":**
- Make sure the entity services microservice is running
- Check if it's accessible at `http://localhost:3002`
- Verify the port configuration

**Test facility not found warning:**
- The script uses a hardcoded test facility ID from `.env` file
- If the facility doesn't exist, the script will continue but tests may fail
- Use: `curl -s http://localhost:3002/facility | jq '.'` to check existing facilities
- Ensure your infrastructure setup has created the test data properly

**JSON parsing errors:**
- Install `jq`: `sudo apt-get install jq` (Ubuntu/Debian) or `brew install jq` (macOS)

## 🔧 Test Data Configuration

The script uses hardcoded test IDs from the `.env` file:
- **Facility ID**: `TEST_FACILITY_ID` - The test facility for data feed creation
- **Project ID**: `OPENLDR_PROJECT_ID` - The default OpenLDR project
- **Use Case ID**: `MANUAL_ENTRY_USE_CASE_ID` - Manual data entry use case

This approach ensures consistent, predictable testing without requiring dynamic facility lookup or creation.

## 📖 Background

This test script was created to validate the fix for foreign key constraint issues when creating data feeds with optional plugin references. The original error was:

```
"Cannot add or update a child row: a foreign key constraint fails (`openldr`.`DataFeed`, CONSTRAINT `DataFeed_ibfk_2` FOREIGN KEY (`schemaPluginId`) REFERENCES `Plugin` (`pluginId`))"
```

The fix involved:
- Removing database-level foreign key constraints for plugin fields
- Adding proper null handling in the application layer
- Converting empty strings to `null` values
- Updating validation logic to handle optional plugins

## 🚀 Next Steps

After running the tests successfully, you can:
- View created data feeds: `curl -s http://localhost:3002/dataFeed | jq '.'`
- Test with the web UI to ensure UI integration works
- Create additional test scenarios as needed 