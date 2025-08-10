#!/usr/bin/env node

/**
 * Test script to add sample records to the OpenLDR Lab Data database
 * 
 * This script creates:
 * - 3 sample patients
 * - 5 lab requests (some with multiple results)
 * - 12 lab results across different test types
 * 
 * Usage: node add-sample-records.js
 */

const http = require('http');

// Configuration
const API_BASE_URL = 'http://localhost:3009/api';
const API_TIMEOUT = 10000; // 10 seconds

// Test facility ID from infrastructure environment
const TEST_FACILITY_ID = '7a8b9c0d-1e2f-3a4b-5c6d-7e8f9a0b1c2d';

// Sample data
const samplePatients = [
  {
    patient_id: 'PAT001',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_data: {
      name: 'John Doe',
      date_of_birth: '1985-03-15',
      gender: 'M',
      address: '123 Main St, City, State',
      phone: '+1-555-0123',
      emergency_contact: {
        name: 'Jane Doe',
        relationship: 'Spouse',
        phone: '+1-555-0124'
      }
    }
  },
  {
    patient_id: 'PAT002',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_data: {
      name: 'Mary Smith',
      date_of_birth: '1992-07-22',
      gender: 'F',
      address: '456 Oak Ave, City, State',
      phone: '+1-555-0125',
      emergency_contact: {
        name: 'Bob Smith',
        relationship: 'Father',
        phone: '+1-555-0126'
      }
    }
  },
  {
    patient_id: 'PAT003',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_data: {
      name: 'David Johnson',
      date_of_birth: '1978-11-08',
      gender: 'M',
      address: '789 Pine Rd, City, State',
      phone: '+1-555-0127',
      emergency_contact: {
        name: 'Sarah Johnson',
        relationship: 'Sister',
        phone: '+1-555-0128'
      }
    }
  }
];

const sampleRequests = [
  {
    request_id: 'REQ001',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_id: 'PAT001',
    panel_code: 'CBC',
    panel_desc: 'Complete Blood Count',
    specimen_datetime: '2024-01-15T08:30:00Z',
    request_data: {
      ordering_physician: 'Dr. Smith',
      clinical_notes: 'Routine checkup',
      priority: 'routine'
    },
    mappings: {
      loinc_codes: ['58410-2', '789-8', '718-7'],
      snomed_codes: ['365653008', '365654002']
    }
  },
  {
    request_id: 'REQ002',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_id: 'PAT002',
    panel_code: 'CMP',
    panel_desc: 'Comprehensive Metabolic Panel',
    specimen_datetime: '2024-01-16T09:15:00Z',
    request_data: {
      ordering_physician: 'Dr. Johnson',
      clinical_notes: 'Diabetes monitoring',
      priority: 'routine'
    },
    mappings: {
      loinc_codes: ['24323-8', '24362-6', '24363-4'],
      snomed_codes: ['365654002', '365655001']
    }
  },
  {
    request_id: 'REQ003',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_id: 'PAT003',
    panel_code: 'LIPID',
    panel_desc: 'Lipid Panel',
    specimen_datetime: '2024-01-17T10:00:00Z',
    request_data: {
      ordering_physician: 'Dr. Williams',
      clinical_notes: 'Cardiovascular risk assessment',
      priority: 'routine'
    },
    mappings: {
      loinc_codes: ['24331-1', '2093-3', '2571-8'],
      snomed_codes: ['365656000', '365657004']
    }
  },
  {
    request_id: 'REQ004',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_id: 'PAT001',
    panel_code: 'TROP',
    panel_desc: 'Troponin I',
    specimen_datetime: '2024-01-18T14:20:00Z',
    request_data: {
      ordering_physician: 'Dr. Brown',
      clinical_notes: 'Chest pain evaluation',
      priority: 'urgent'
    },
    mappings: {
      loinc_codes: ['10839-9'],
      snomed_codes: ['365658009']
    }
  },
  {
    request_id: 'REQ005',
    facility_code: 'ZLB-USA',
    facility_id: TEST_FACILITY_ID,
    facility_name: 'Z-Lab-Facility',
    patient_id: 'PAT002',
    panel_code: 'COVID',
    panel_desc: 'COVID-19 PCR Test',
    specimen_datetime: '2024-01-19T11:45:00Z',
    request_data: {
      ordering_physician: 'Dr. Davis',
      clinical_notes: 'Pre-surgical screening',
      priority: 'routine'
    },
    mappings: {
      loinc_codes: ['94500-6'],
      snomed_codes: ['840539006']
    }
  }
];

const sampleResults = [
  // CBC Results for REQ001
  {
    lab_requests_id: null, // Will be set after request creation
    obx_set_id: 1,
    observation_code: 'WBC',
    observation_desc: 'White Blood Cell Count',
    rpt_result: '7.2',
    rpt_units: 'K/uL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-15T10:30:00Z',
    result_data: {
      reference_range: '4.5-11.0',
      method: 'Automated hematology analyzer',
      instrument: 'Sysmex XN-1000'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 2,
    observation_code: 'RBC',
    observation_desc: 'Red Blood Cell Count',
    rpt_result: '4.8',
    rpt_units: 'M/uL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-15T10:30:00Z',
    result_data: {
      reference_range: '4.2-5.8',
      method: 'Automated hematology analyzer',
      instrument: 'Sysmex XN-1000'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 3,
    observation_code: 'HGB',
    observation_desc: 'Hemoglobin',
    rpt_result: '14.2',
    rpt_units: 'g/dL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-15T10:30:00Z',
    result_data: {
      reference_range: '12.0-16.0',
      method: 'Automated hematology analyzer',
      instrument: 'Sysmex XN-1000'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 4,
    observation_code: 'PLT',
    observation_desc: 'Platelet Count',
    rpt_result: '250',
    rpt_units: 'K/uL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-15T10:30:00Z',
    result_data: {
      reference_range: '150-450',
      method: 'Automated hematology analyzer',
      instrument: 'Sysmex XN-1000'
    }
  },

  // CMP Results for REQ002
  {
    lab_requests_id: null,
    obx_set_id: 1,
    observation_code: 'GLU',
    observation_desc: 'Glucose',
    rpt_result: '95',
    rpt_units: 'mg/dL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-16T11:45:00Z',
    result_data: {
      reference_range: '70-100',
      method: 'Enzymatic',
      instrument: 'Cobas c501'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 2,
    observation_code: 'CRE',
    observation_desc: 'Creatinine',
    rpt_result: '0.9',
    rpt_units: 'mg/dL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-16T11:45:00Z',
    result_data: {
      reference_range: '0.6-1.2',
      method: 'Jaffe',
      instrument: 'Cobas c501'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 3,
    observation_code: 'ALT',
    observation_desc: 'Alanine Aminotransferase',
    rpt_result: '25',
    rpt_units: 'U/L',
    rpt_flag: 'N',
    result_timestamp: '2024-01-16T11:45:00Z',
    result_data: {
      reference_range: '7-55',
      method: 'Enzymatic',
      instrument: 'Cobas c501'
    }
  },

  // Lipid Results for REQ003
  {
    lab_requests_id: null,
    obx_set_id: 1,
    observation_code: 'CHOL',
    observation_desc: 'Total Cholesterol',
    rpt_result: '180',
    rpt_units: 'mg/dL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-17T12:30:00Z',
    result_data: {
      reference_range: '<200',
      method: 'Enzymatic',
      instrument: 'Cobas c501'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 2,
    observation_code: 'HDL',
    observation_desc: 'HDL Cholesterol',
    rpt_result: '55',
    rpt_units: 'mg/dL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-17T12:30:00Z',
    result_data: {
      reference_range: '>40',
      method: 'Enzymatic',
      instrument: 'Cobas c501'
    }
  },
  {
    lab_requests_id: null,
    obx_set_id: 3,
    observation_code: 'LDL',
    observation_desc: 'LDL Cholesterol',
    rpt_result: '110',
    rpt_units: 'mg/dL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-17T12:30:00Z',
    result_data: {
      reference_range: '<100',
      method: 'Calculated',
      instrument: 'Cobas c501'
    }
  },

  // Troponin Results for REQ004
  {
    lab_requests_id: null,
    obx_set_id: 1,
    observation_code: 'TROP',
    observation_desc: 'Troponin I',
    rpt_result: '0.02',
    rpt_units: 'ng/mL',
    rpt_flag: 'N',
    result_timestamp: '2024-01-18T16:45:00Z',
    result_data: {
      reference_range: '<0.04',
      method: 'Immunoassay',
      instrument: 'Abbott Architect'
    }
  },

  // COVID Results for REQ005
  {
    lab_requests_id: null,
    obx_set_id: 1,
    observation_code: 'COVID',
    observation_desc: 'SARS-CoV-2 RNA',
    rpt_result: 'Not Detected',
    rpt_units: '',
    rpt_flag: 'N',
    result_timestamp: '2024-01-19T14:20:00Z',
    result_data: {
      reference_range: 'Not Detected',
      method: 'Real-time PCR',
      instrument: 'Cepheid GeneXpert'
    }
  }
];

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3009,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: API_TIMEOUT
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          resolve({ status: res.statusCode, data: response });
        } catch (error) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

// Main function to add sample records
async function addSampleRecords() {
  console.log('🚀 Starting to add sample records to OpenLDR Lab Data database...\n');

  try {
    // Step 1: Add patients
    console.log('📋 Adding patients...');
    const patientIds = [];
    for (const patient of samplePatients) {
      try {
        const response = await makeRequest('POST', '/patients', patient);
        if (response.status === 201) {
          console.log(`  ✅ Patient ${patient.patient_id} created successfully`);
          patientIds.push(patient.patient_id);
        } else if (response.status === 409) {
          console.log(`  ⚠️  Patient ${patient.patient_id} already exists`);
          patientIds.push(patient.patient_id);
        } else {
          console.log(`  ❌ Failed to create patient ${patient.patient_id}: ${response.status}`);
        }
      } catch (error) {
        console.log(`  ❌ Error creating patient ${patient.patient_id}: ${error.message}`);
      }
    }

    // Step 2: Add lab requests
    console.log('\n🔬 Adding lab requests...');
    const requestIds = [];
    for (const request of sampleRequests) {
      try {
        const response = await makeRequest('POST', '/requests', request);
        if (response.status === 201) {
          console.log(`  ✅ Request ${request.request_id} created successfully`);
          // Get the lab_requests_id for linking results
          if (response.data && response.data.data) {
            requestIds.push(response.data.data.lab_requests_id);
          }
        } else if (response.status === 409) {
          console.log(`  ⚠️  Request ${request.request_id} already exists`);
          // Try to get the existing request ID
          try {
            const getResponse = await makeRequest('GET', `/requests?request_id=${request.request_id}&facility_code=${request.facility_code}`);
            if (getResponse.status === 200 && getResponse.data.data.length > 0) {
              // Find the request with the exact request_id
              const found = getResponse.data.data.find(r => r.request_id === request.request_id);
              if (found) {
                requestIds.push(found.lab_requests_id);
              } else {
                console.log(`  ❌ Could not find matching request_id for ${request.request_id}`);
              }
            } else {
              console.log(`  ❌ Could not retrieve existing request ${request.request_id}`);
            }
          } catch (error) {
            console.log(`  ❌ Could not retrieve existing request ${request.request_id}: ${error.message}`);
          }
        } else {
          console.log(`  ❌ Failed to create request ${request.request_id}: ${response.status}`);
        }
      } catch (error) {
        console.log(`  ❌ Error creating request ${request.request_id}: ${error.message}`);
      }
    }

    // Step 3: Add lab results
    console.log('\n📊 Adding lab results...');
    let resultCount = 0;
    
    // Create a mapping of obx_set_id to request_id for proper distribution
    const resultToRequestMapping = {
      1: 'REQ001',  // CBC results go to REQ001
      2: 'REQ002',  // CMP results go to REQ002  
      3: 'REQ003', // Lipid results go to REQ003
      4: 'REQ004',  // Troponin results go to REQ004
      5: 'REQ005'  // COVID results go to REQ005
    };
    
    // Create a mapping of request_id to lab_requests_id
    const requestIdToDbIdMapping = {};
    for (let i = 0; i < sampleRequests.length; i++) {
      if (requestIds[i]) {
        requestIdToDbIdMapping[sampleRequests[i].request_id] = requestIds[i];
      }
    }
    
    // Debug: Show the mappings
    console.log('  🔍 Request ID mappings:');
    for (const [requestId, dbId] of Object.entries(requestIdToDbIdMapping)) {
      console.log(`     ${requestId} → ${dbId}`);
    }
    
    for (const result of sampleResults) {
      const requestId = resultToRequestMapping[result.obx_set_id];
      const labRequestsId = requestIdToDbIdMapping[requestId];
      
      if (labRequestsId) {
        result.lab_requests_id = labRequestsId;
        
        try {
          const response = await makeRequest('POST', '/results', result);
          if (response.status === 201) {
            console.log(`  ✅ Result ${result.observation_code} created successfully for ${requestId}`);
            resultCount++;
          } else {
            console.log(`  ❌ Failed to create result ${result.observation_code}: ${response.status}`);
            if (response.data && response.data.message) {
              console.log(`     Error: ${response.data.message}`);
            }
          }
        } catch (error) {
          console.log(`  ❌ Error creating result ${result.observation_code}: ${error.message}`);
        }
      } else {
        console.log(`  ⚠️  Skipping result ${result.observation_code} - no valid request ID for ${requestId}`);
      }
    }

    // Step 4: Summary
    console.log('\n📈 Summary:');
    console.log(`  • Patients: ${patientIds.length}/${samplePatients.length}`);
    console.log(`  • Lab Requests: ${requestIds.length}/${sampleRequests.length}`);
    console.log(`  • Lab Results: ${resultCount}/${sampleResults.length}`);

    // Step 5: Verify data
    console.log('\n🔍 Verifying data...');
    try {
      const patientsResponse = await makeRequest('GET', '/patients');
      const requestsResponse = await makeRequest('GET', '/requests');
      const resultsResponse = await makeRequest('GET', '/results');

      if (patientsResponse.status === 200) {
        console.log(`  📋 Total patients in database: ${patientsResponse.data.pagination.total}`);
      }
      if (requestsResponse.status === 200) {
        console.log(`  🔬 Total requests in database: ${requestsResponse.data.pagination.total}`);
      }
      if (resultsResponse.status === 200) {
        console.log(`  📊 Total results in database: ${resultsResponse.data.pagination.total}`);
      }
    } catch (error) {
      console.log(`  ❌ Error verifying data: ${error.message}`);
    }

    console.log('\n✅ Sample data addition script completed!');

  } catch (error) {
    console.error('\n❌ Error adding sample records:', error.message);
    process.exit(1);
  }
}

// Check if API is running
async function checkApiHealth() {
  try {
    const response = await makeRequest('GET', '/health');
    if (response.status === 200) {
      console.log('✅ API is running and healthy');
      return true;
    }
  } catch (error) {
    console.log('❌ API is not responding');
    return false;
  }
  return false;
}

// Main execution
async function main() {
  console.log('🔍 Checking API health...');
  const isHealthy = await checkApiHealth();
  
  if (!isHealthy) {
    console.log('\n❌ Please make sure the OpenLDR Lab Data API is running:');
    console.log('   cd openldr-lab-data');
    console.log('   ./start.sh');
    console.log('\n   Then run this script again.');
    process.exit(1);
  }

  await addSampleRecords();
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { addSampleRecords, makeRequest }; 