# OpenLDR Lab Data - Test Scripts

This directory contains test scripts for the OpenLDR Lab Data system.

## Files

- `add-sample-records.js` - Node.js script to add sample data to the database
- `run-test-data.sh` - Shell script to run the test data script with proper checks
- `README.md` - This documentation file

## Quick Start

### Prerequisites

1. **OpenLDR Lab Data API must be running**
   ```bash
   cd openldr-lab-data
   ./start.sh
   ```

2. **Node.js must be installed**
   ```bash
   node --version
   ```

### Running the Test Script

#### Option 1: Using the shell script (Recommended)
```bash
# from the project root

./examples/tests/run-test-data.sh
```

## What the Script Does

The test script creates realistic sample data including:

### Patients (3 records)
- John Doe (PAT001) - City General Hospital
- Mary Smith (PAT002) - City General Hospital  
- David Johnson (PAT003) - Community Medical Center

### Lab Requests (5 records)
- **REQ001**: Complete Blood Count (CBC) for John Doe
- **REQ002**: Comprehensive Metabolic Panel (CMP) for Mary Smith
- **REQ003**: Lipid Panel for David Johnson
- **REQ004**: Troponin I for John Doe (urgent)
- **REQ005**: COVID-19 PCR Test for Mary Smith

### Lab Results (12 records)
- **CBC Results**: WBC, RBC, HGB, PLT
- **CMP Results**: Glucose, Creatinine, ALT
- **Lipid Results**: Total Cholesterol, HDL, LDL
- **Troponin**: Troponin I
- **COVID**: SARS-CoV-2 RNA

## Sample Data Details

### Patient Data Structure
```json
{
  "patient_id": "PAT001",
  "facility_code": "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d",
  "patient_data": {
    "name": "John Doe",
    "date_of_birth": "1985-03-15",
    "gender": "M",
    "address": "123 Main St, City, State",
    "phone": "+1-555-0123",
    "emergency_contact": {
      "name": "Jane Doe",
      "relationship": "Spouse",
      "phone": "+1-555-0124"
    }
  }
}
```

**API Response:**
```json
{
  "message": "Patient created successfully",
  "data": {
    "patients_id": "uuid-here",
    "patient_id": "PAT001",
    "facility_code": "7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d",
    "created_at": "2024-01-15T10:30:00.000Z"
  },
  "status_code": 201,
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Lab Request Data Structure
```json
{
  "request_id": "REQ001",
  "facility_code": "FAC001",
  "facility_id": "FAC001",
  "facility_name": "City General Hospital",
  "patient_id": "PAT001",
  "panel_code": "CBC",
  "panel_desc": "Complete Blood Count",
  "specimen_datetime": "2024-01-15T08:30:00Z",
  "request_data": {
    "ordering_physician": "Dr. Smith",
    "clinical_notes": "Routine checkup",
    "priority": "routine"
  },
  "mappings": {
    "loinc_codes": ["58410-2", "789-8", "718-7"],
    "snomed_codes": ["365653008", "365654002"]
  }
}
```

### Lab Result Data Structure
```json
{
  "lab_requests_id": 1,
  "obx_set_id": "CBC001",
  "observation_code": "WBC",
  "observation_desc": "White Blood Cell Count",
  "rpt_result": "7.2",
  "rpt_units": "K/uL",
  "rpt_flag": "N",
  "result_timestamp": "2024-01-15T10:30:00Z",
  "result_data": {
    "reference_range": "4.5-11.0",
    "method": "Automated hematology analyzer",
    "instrument": "Sysmex XN-1000"
  }
}
```

## Testing the API

After running the script, you can test the API endpoints:

### List all records
```bash
# Get all patients
curl http://localhost:3009/api/patients

# Get all lab requests
curl http://localhost:3009/api/requests

# Get all lab results
curl http://localhost:3009/api/results
```

### Filter records
```bash
# Get patients from specific facility
curl "http://localhost:3009/api/patients?facility_code=FAC001"

# Get requests for specific patient
curl "http://localhost:3009/api/requests?patient_id=PAT001"

# Get results for specific request
curl "http://localhost:3009/api/results?lab_requests_id=1"
```

### Epidemiological analysis
```bash
# Get epidemiological summary
curl http://localhost:3009/api/analytics/epidemiological
```

## Error Handling

The script includes comprehensive error handling:

- **API Health Check**: Verifies the API is running before proceeding
- **Duplicate Detection**: Handles cases where records already exist
- **Request Validation**: Validates data before sending to API
- **Timeout Protection**: Prevents hanging on slow responses
- **Detailed Logging**: Shows progress and any errors encountered

## Troubleshooting

### API Not Running
```
❌ API is not running on port 3009
💡 Please start the lab data API first:
   cd openldr-lab-data
   ./start.sh
```

### Node.js Not Installed
```
❌ Node.js is not installed. Please install Node.js to run this script.
```

### Database Connection Issues
If you see database connection errors, ensure:
1. PostgreSQL container is running
2. Database credentials are correct in `.env` file
3. Network connectivity between containers

### Port Conflicts
If port 3009 is already in use, check:
1. No other services are using the port
2. Update the port in `.env` file if needed
3. Restart the lab data system

## Customization

You can modify the sample data by editing `add-sample-records.js`:

1. **Add more patients**: Extend the `samplePatients` array
2. **Add more test types**: Extend the `sampleRequests` array
3. **Add more results**: Extend the `sampleResults` array
4. **Change data values**: Modify the test values to match your needs

## Cleanup

To remove test data, you can:
1. Drop and recreate the database
2. Use the API DELETE endpoints (if implemented)
3. Manually delete records via SQL

```bash
# Restart the system to get a clean database
cd openldr-lab-data
./stop.sh
./start.sh
``` 