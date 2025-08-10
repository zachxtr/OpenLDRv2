// OpenLDR Lab Data Recipient Plugin
// Simple plugin to store mapped lab data in the lab data database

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
      'User-Agent': 'OpenLDR-Lab-Data-Plugin/1.0.0'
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
 * Extract patient data for API
 */
function extractPatient(requestData) {
  // Use facility information from metadata if available, otherwise fall back to request data
  const facilityCode = requestData._metadata?.facility?.facility_code || 
                      requestData.LIMSFacilityCode || 
                      requestData.RequestingFacilityCode;
  
  return {
    patient_id: requestData.EncryptedPatientID,
    facility_code: facilityCode,
    patient_data: {
      age_years: requestData.AgeInYears,
      age_days: requestData.AgeInDays,
      sex: requestData.HL7SexCode,
      ethnic_group: requestData.HL7EthnicGroupCode,
      patient_class: requestData.HL7PatientClassCode,
      deceased: requestData.Deceased || false,
      newborn: requestData.Newborn || false,
      attending_doctor: requestData.AttendingDoctor,
      therapy: requestData.Therapy,
      clinical_info: requestData.ClinicalInfo,
      icd10_codes: requestData.ICD10ClinicalInfoCodes
    }
  };
}

/**
 * Extract lab request data for API
 */
function extractRequest(requestData) {
  // Use facility information from metadata if available, otherwise fall back to request data
  const facilityCode = requestData._metadata?.facility?.facility_code || 
                      requestData.LIMSFacilityCode || 
                      requestData.RequestingFacilityCode;
  const facilityId = requestData._metadata?.facility?.facility_id || null;
  const facilityName = requestData._metadata?.facility?.facility_name || 
                      requestData.RequestingFacilityCode;
  
  return {
    request_id: requestData.RequestID,
    facility_code: facilityCode,
    facility_id: facilityId,
    facility_name: facilityName,
    patient_id: requestData.EncryptedPatientID,
    panel_code: requestData.LIMSPanelCode,
    panel_desc: requestData.LIMSPanelDesc,
    specimen_datetime: requestData.SpecimenDateTime,
    request_data: {
      obr_set_id: requestData.OBRSetID,
      hl7_priority_code: requestData.HL7PriorityCode,
      request_type_code: requestData.RequestTypeCode,
      hl7_section_code: requestData.HL7SectionCode,
      hl7_result_status_code: requestData.HL7ResultStatusCode,
      collection_volume: requestData.CollectionVolume,
      specimen_source_code: requestData.HL7SpecimenSourceCode,
      lims_specimen_source_code: requestData.LIMSSpecimenSourceCode,
      lims_specimen_source_desc: requestData.LIMSSpecimenSourceDesc,
      specimen_site_code: requestData.HL7SpecimenSiteCode,
      lims_specimen_site_code: requestData.LIMSSpecimenSiteCode,
      lims_specimen_site_desc: requestData.LIMSSpecimenSiteDesc,
      requesting_facility: requestData.RequestingFacilityCode,
      receiving_facility: requestData.ReceivingFacilityCode,
      testing_facility: requestData.TestingFacilityCode,
      lims_point_of_care: requestData.LIMSPointOfCareDesc,
      registered_by: requestData.RegisteredBy,
      tested_by: requestData.TestedBy,
      authorised_by: requestData.AuthorisedBy,
      attending_doctor: requestData.AttendingDoctor,
      ordering_notes: requestData.OrderingNotes,
      referring_request_id: requestData.ReferringRequestID,
      lims_analyzer_code: requestData.LIMSAnalyzerCode,
      target_time_days: requestData.TargetTimeDays,
      target_time_mins: requestData.TargetTimeMins,
      lims_rejection_code: requestData.LIMSRejectionCode,
      lims_rejection_desc: requestData.LIMSRejectionDesc,
      repeated: requestData.Repeated || 0,
      work_units: requestData.WorkUnits || 0,
      cost_units: requestData.CostUnits || 0,
      date_time_stamp: requestData.DateTimeStamp,
      version_stamp: requestData.Versionstamp,
      lims_date_time_stamp: requestData.LIMSDateTimeStamp,
      lims_version_stamp: requestData.LIMSVersionstamp,
      registered_datetime: requestData.RegisteredDateTime,
      received_datetime: requestData.ReceivedDateTime,
      analysis_datetime: requestData.AnalysisDateTime,
      authorised_datetime: requestData.AuthorisedDateTime,
      admit_attend_datetime: requestData.AdmitAttendDateTime
    },
    mappings: requestData._mappings || null
  };
}

/**
 * Extract lab result data for API
 */
function extractResult(resultData, labRequestsId) {
  return {
    lab_requests_id: labRequestsId,
    obx_set_id: resultData.OBXSetID,
    observation_code: resultData.LIMSObservationCode,
    observation_desc: resultData.LIMSObservationDesc,
    rpt_result: resultData.LIMSRptResult,
    rpt_units: resultData.LIMSRptUnits,
    rpt_flag: resultData.LIMSRptFlag,
    result_timestamp: resultData.DateTimeStamp || new Date().toISOString(),
    result_data: {
      obr_set_id: resultData.OBRSetID,
      obx_sub_id: resultData.OBXSubID,
      hl7_result_type_code: resultData.HL7ResultTypeCode,
      si_value: resultData.SIValue,
      si_units: resultData.SIUnits,
      si_lo_range: resultData.SILoRange,
      si_hi_range: resultData.SIHiRange,
      lims_rpt_range: resultData.LIMSRptRange,
      lims_coded_value: resultData.LIMSCodedValue,
      hl7_abnormal_flag_codes: resultData.HL7AbnormalFlagCodes,
      result_semiquantitive: resultData.ResultSemiquantitive,
      note: resultData.Note || false,
      work_units: resultData.WorkUnits || 0,
      cost_units: resultData.CostUnits || 0,
      date_time_stamp: resultData.DateTimeStamp,
      version_stamp: resultData.Versionstamp,
      lims_date_time_stamp: resultData.LIMSDateTimeStamp,
      lims_version_stamp: resultData.LIMSVersionStamp
    }
  };
}

/**
 * Main processing function
 * @param {Object} messageContent - The mapped lab data message with metadata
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
    if (messageContent.EncryptedPatientID) {
      const patientData = extractPatient(messageContent);
      const patientResponse = await apiCall('/api/patients', 'POST', patientData);
      if (patientResponse.success && patientResponse.data && patientResponse.data.data) {
        result.record_ids.patients.push(patientResponse.data.data.patients_id);
      }
      result.processed.patients++;
    }

    // Store request if request ID exists
    if (messageContent.RequestID) {
      const requestData = extractRequest(messageContent);
      const requestResponse = await apiCall('/api/requests', 'POST', requestData);
      if (requestResponse.success && requestResponse.data && requestResponse.data.data) {
        result.record_ids.requests.push(requestResponse.data.data.lab_requests_id);
        labRequestsId = requestResponse.data.data.lab_requests_id;
      }
      result.processed.requests++;
    }

    // Store results if they exist and we have a lab_requests_id
    if (messageContent.Results && Array.isArray(messageContent.Results) && labRequestsId) {
      for (const resultItem of messageContent.Results) {
        const resultData = extractResult(resultItem, labRequestsId);
        const resultResponse = await apiCall('/api/results', 'POST', resultData);
        if (resultResponse.success && resultResponse.data && resultResponse.data.data) {
          result.record_ids.results.push(resultResponse.data.data.lab_results_id);
        }
        result.processed.results++;
      }
    } else if (messageContent.Results && Array.isArray(messageContent.Results) && !labRequestsId) {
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