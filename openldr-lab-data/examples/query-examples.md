# OpenLDR Lab Data API Query Examples

This guide provides examples of how to query data from the OpenLDR Lab Data PostgreSQL API.

## Base URL
```
http://localhost:3009/api
```

## 1. Summary Statistics

### Get overall summary
```bash
curl "http://localhost:3009/api/query/summary"
```

### Get summary for specific facility
```bash
curl "http://localhost:3009/api/query/summary?facility_code=KAMPALA_HOSP"
```

## 2. Lab Requests Queries

### Get all requests (paginated)
```bash
curl "http://localhost:3009/api/query/requests?limit=10&offset=0"
```

### Get requests for specific facility
```bash
curl "http://localhost:3009/api/query/requests?facility_code=KAMPALA_HOSP&limit=20"
```

### Get requests for specific patient
```bash
curl "http://localhost:3009/api/query/requests?patient_id=P12345&facility_code=KAMPALA_HOSP"
```

### Get requests by panel type
```bash
curl "http://localhost:3009/api/query/requests?panel_code=ZLB_MALARIA_001"
```

### Get requests within date range
```bash
curl "http://localhost:3009/api/query/requests?date_from=2024-01-01&date_to=2024-12-31"
```

### Complex query with multiple filters
```bash
curl "http://localhost:3009/api/query/requests?facility_code=KAMPALA_HOSP&panel_code=ZLB_MALARIA_001&date_from=2024-03-01&date_to=2024-03-31&limit=50"
```

## 3. Lab Results Queries

### Get all results (paginated)
```bash
curl "http://localhost:3009/api/query/results?limit=10&offset=0"
```

### Get results for specific observation
```bash
curl "http://localhost:3009/api/query/results?observation_code=ZLB_MALARIA_001"
```

### Get results by facility
```bash
curl "http://localhost:3009/api/query/results?facility_code=KAMPALA_HOSP"
```

### Get results within date range
```bash
curl "http://localhost:3009/api/query/results?date_from=2024-03-01&date_to=2024-03-31"
```

## 4. Abnormal Results Queries

### Get all abnormal results
```bash
curl "http://localhost:3009/api/query/abnormal?limit=20"
```

### Get abnormal results for facility
```bash
curl "http://localhost:3009/api/query/abnormal?facility_code=KAMPALA_HOSP"
```

### Get abnormal results in date range
```bash
curl "http://localhost:3009/api/query/abnormal?date_from=2024-03-01&date_to=2024-03-31"
```

## 5. OCL Mapping Queries

### Query by concept code
```bash
curl "http://localhost:3009/api/query/ocm?concept_code=ZLB_MALARIA_001"
```

### Query by target concept code
```bash
curl "http://localhost:3009/api/query/ocm?to_concept_code=SNOMED_12345"
```

### Query by source name
```bash
curl "http://localhost:3009/api/query/ocm?to_source_name=SNOMED_CT"
```

## 6. Patient Queries

### Get all patients
```bash
curl "http://localhost:3009/api/patients?limit=20"
```

### Get patients by facility
```bash
curl "http://localhost:3009/api/patients?facility_code=KAMPALA_HOSP"
```

### Get specific patient
```bash
curl "http://localhost:3009/api/patients?patient_id=P12345&facility_code=KAMPALA_HOSP"
```

### Get patient by ID
```bash
curl "http://localhost:3009/api/patients/{patients_id}"
```

## 7. Advanced Query Examples

### Get malaria test results for a patient
```bash
curl "http://localhost:3009/api/query/results?facility_code=KAMPALA_HOSP&observation_code=ZLB_MALARIA_001&date_from=2024-01-01"
```

### Get all abnormal malaria results
```bash
curl "http://localhost:3009/api/query/abnormal?facility_code=KAMPALA_HOSP&date_from=2024-03-01&date_to=2024-03-31"
```

### Get requests with OCL mappings
```bash
curl "http://localhost:3009/api/query/ocm?concept_code=ZLB_MALARIA_001&to_source_name=SNOMED_CT"
```

## 8. Advanced Analytics Queries

### Get trends over time
```bash
curl "http://localhost:3009/api/query/trends?facility_code=KAMPALA_HOSP&date_from=2024-01-01&date_to=2024-12-31&group_by=month"
```

### Get patient history
```bash
curl "http://localhost:3009/api/query/patient-history?patient_id=P12345&facility_code=KAMPALA_HOSP&limit=50"
```

### Compare facilities
```bash
curl "http://localhost:3009/api/query/facility-comparison?facility_codes=KAMPALA_HOSP,OTHER_FACILITY&date_from=2024-01-01&date_to=2024-12-31"
```

## 9. Response Format

All API responses follow this format:

```json
{
  "data": [...],
  "pagination": {
    "total": 100,
    "limit": 50,
    "offset": 0,
    "has_more": true
  },
  "status_code": 200,
  "timestamp": "2024-03-15T10:30:00.000Z"
}
```

## 10. Error Handling

### 400 Bad Request
```json
{
  "error": "Bad Request",
  "message": "Missing required parameter",
  "status_code": 400,
  "timestamp": "2024-03-15T10:30:00.000Z"
}
```

### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Resource not found",
  "status_code": 404,
  "timestamp": "2024-03-15T10:30:00.000Z"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal Server Error",
  "message": "Database connection failed",
  "status_code": 500,
  "timestamp": "2024-03-15T10:30:00.000Z"
}
```

## 11. Query Parameters Reference

### Common Parameters
- `limit` (default: 50) - Number of results to return
- `offset` (default: 0) - Number of results to skip
- `facility_code` - Filter by facility code
- `date_from` - Start date (YYYY-MM-DD format)
- `date_to` - End date (YYYY-MM-DD format)

### Request-specific Parameters
- `patient_id` - Filter by patient ID
- `panel_code` - Filter by panel code

### Result-specific Parameters
- `observation_code` - Filter by observation code
- `rpt_flag` - Filter by result flag (H, L, A, R)

### OCL-specific Parameters
- `concept_code` - Filter by concept code
- `to_concept_code` - Filter by target concept code
- `to_source_name` - Filter by target source name

## 12. Performance Tips

1. **Use pagination** - Always use `limit` and `offset` for large datasets
2. **Filter by facility** - Use `facility_code` to reduce result set
3. **Use date ranges** - Filter by `date_from` and `date_to` for time-based queries
4. **Combine filters** - Use multiple filters to get precise results
5. **Use indexes** - The database has indexes on common query fields

## 13. Testing with Sample Data

To test these queries, first load sample data:

```bash
cd openldr-lab-data/examples/tests
./run-test-data.sh
```

This will populate the database with sample patients, requests, and results that you can query.

## 14. Running the Test Script

To test all query endpoints automatically:

```bash
cd openldr-lab-data/examples
npm install axios  # If not already installed
node test-queries.js
```

This will run through all the query examples and show you the results. 