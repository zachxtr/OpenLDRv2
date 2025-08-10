// OpenLDR Manual Entry Recipient Plugin
// Plugin to store manual entry lab data in the lab data database

/**
 * Configuration - hardcoded for security context compatibility
 */
const CONFIG = {
  apiUrl: 'http://openldr-lab-data-api:3009'
};

/**
 * HTTP client for API calls
 */
async function apiCall(endpoint, method = 'GET', data = null) {
  const url = `${CONFIG.apiUrl}${endpoint}`;
  
  try {
    const headers = {
      'User-Agent': 'OpenLDR-Manual-Entry-Plugin/1.0.0'
    };
    
    const response = await http.request(method, url, data ? JSON.stringify(data) : null, headers);
    
    if (response.ok) {
      try {
        const responseData = JSON.parse(response.data);
        return { success: true, data: responseData };
      } catch (e) {
        return { success: true, data: response.data };
      }
    } else {
      // Pass through the full error response
      throw new Error(`HTTP ${response.status}: ${response.data}`);
    }
  } catch (error) {
    throw new Error(`API call failed: ${error.message}`);
  }
}

/**
 * Calculate age from date of birth
 */
function calculateAge(dob) {
  if (!dob) return null;
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

/**
 * Convert sex to HL7 format
 */
function convertSexToHL7(sex) {
  if (!sex) return 'UNK';
  const sexMap = {
    'male': 'M',
    'female': 'F',
    'm': 'M',
    'f': 'F',
    'Male': 'M',
    'Female': 'F'
  };
  return sexMap[sex.toLowerCase()] || 'UNK';
}

/**
 * Generate a unique request ID for manual entry
 */
function generateRequestId(patientId, panelCode, timestamp) {
  const date = new Date(timestamp || Date.now()).toISOString().split('T')[0].replace(/-/g, '');
  const time = new Date().getTime().toString().slice(-6);
  return `ME_${patientId}_${panelCode}_${date}_${time}`;
}

/**
 * Extract patient data for API from manual entry format
 * Only requires: patient_id, facility_code, patient_data (JSONB)
 */
function extractPatient(manualData) {
  const facilityCode = manualData.labFacilityCode || manualData._metadata?.facility?.facility_code || 'MANUAL_ENTRY';
  
  // Calculate age from DOB if provided
  const ageInYears = manualData.dob ? calculateAge(manualData.dob) : null;
  
  return {
    patient_id: manualData.patientId,
    facility_code: facilityCode,
    patient_data: {
      // Store all patient-related data in JSONB
      firstName: manualData.firstName,
      lastName: manualData.lastName,
      dob: manualData.dob,
      sex: manualData.sex,
      sexCode: convertSexToHL7(manualData.sex),
      age_years: ageInYears
    }
  };
}

/**
 * Extract lab request data for API from manual entry format
 * Only requires: request_id, facility_code (others are optional)
 */
function extractRequest(manualData) {
  const facilityCode = manualData.labFacilityCode || manualData._metadata?.facility?.facility_code || 'MANUAL_ENTRY';
  const facilityId = manualData._metadata?.facility?.facility_id || null;
  const facilityName = manualData._metadata?.facility?.facility_name || 'Manual Entry Facility';
  
  // Use provided request ID or generate one
  const requestId = manualData.requestId || generateRequestId(manualData.patientId, manualData.panelCode);
  
  return {
    request_id: requestId,
    facility_code: facilityCode,
    facility_id: facilityId,
    facility_name: facilityName,
    patient_id: manualData.patientId,
    panel_code: manualData.panelCode,
    panel_desc: manualData.panelDescription || manualData.panelCode,
    specimen_datetime: manualData.specimenDate ? new Date(manualData.specimenDate).toISOString() : null,
    request_data: {
      // Store all request-related data in JSONB
      orderProvider: manualData.orderProvider,
      interpretation: manualData.interpretation
    },
    mappings: manualData._mappings || null
  };
}

/**
 * Extract lab result data for API from manual entry format
 * Only requires: lab_requests_id (others are optional)
 */
function extractResult(manualData, labRequestsId) {
  const requestId = manualData.requestId || generateRequestId(manualData.patientId, manualData.panelCode);
  
  return {
    lab_requests_id: labRequestsId,
    obx_set_id: 1, // Default to 1 since obxSetId is not in default message
    observation_code: manualData.observationCode,
    observation_desc: manualData.observationDescription || manualData.observationCode,
    rpt_result: manualData.results,
    rpt_units: manualData.resultUnits,
    rpt_flag: null, // Default to null since resultFlag is not in default message
    result_timestamp: new Date().toISOString(),
    result_data: {
      // Store all result-related data in JSONB
      referenceRange: manualData.referenceRange,
      interpretation: manualData.interpretation
    }
  };
}

/**
 * Main processing function for manual entry data
 * @param {Object} messageContent - The manual entry data with metadata
 * @returns {Object} - Processing result with record IDs
 */
async function process(messageContent) {
  const result = {
    success: true,
    processed: { patients: 0, requests: 0, results: 0 },
    errors: [],
    record_ids: {
      patients: [],
      requests: [],
      results: []
    }
  };

  try {
    let labRequestsId = null;

    // Store patient if patient ID exists
    if (messageContent.patientId) {
      const patientData = extractPatient(messageContent);
      const patientResponse = await apiCall('/api/patients', 'POST', patientData);
      if (patientResponse.success && patientResponse.data && patientResponse.data.data) {
        result.record_ids.patients.push(patientResponse.data.data.patients_id);
      }
      result.processed.patients++;
    }

    // Store request (always create for manual entry)
    const requestData = extractRequest(messageContent);
    const requestResponse = await apiCall('/api/requests', 'POST', requestData);
    if (requestResponse.success && requestResponse.data && requestResponse.data.data) {
      result.record_ids.requests.push(requestResponse.data.data.lab_requests_id);
      labRequestsId = requestResponse.data.data.lab_requests_id;
    }
    result.processed.requests++;

    // Store result (always create for manual entry)
    if (labRequestsId && messageContent.results) {
      const resultData = extractResult(messageContent, labRequestsId);
      const resultResponse = await apiCall('/api/results', 'POST', resultData);
      if (resultResponse.success && resultResponse.data && resultResponse.data.data) {
        result.record_ids.results.push(resultResponse.data.data.lab_results_id);
      }
      result.processed.results++;
    } else if (!labRequestsId) {
      result.errors.push('Cannot store results: lab_requests_id not available');
    }

    // Add processing completion timestamp
    result.processing_completed = new Date().toISOString();

  } catch (error) {
    result.success = false;
    result.errors.push(error.message);
    result.processing_completed = new Date().toISOString();
  }

  // Return the result object - this will be merged with metadata by the external storage service
  return result;
}

module.exports = { process }; 