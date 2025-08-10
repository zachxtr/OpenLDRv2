// REFERENCE IMPLEMENTATION - NOT FOR PRODUCTION USE
// This file demonstrates supportedContentTypes and schemaStructure exports
// that we decided NOT to implement in the final design for the following reasons:
//
// 1. supportedContentTypes:
//    - Runtime Value: Minimal - the validate() function naturally fails with clear errors
//    - Maintenance Burden: Forces plugin authors to keep metadata in sync
//    - Redundant: Content type validation happens naturally during parsing/validation
//    - Better UX: Function-specific errors are more descriptive than generic "unsupported type"
//
// 2. schemaStructure:
//    - Runtime Value: Zero - not used anywhere in processing pipeline
//    - Documentation Value: Better handled in README, comments, or external tools
//    - Complexity: Adds maintenance overhead without functional benefit
//    - AI Generation: Can be derived from convert() function or external schema files
//
// DESIGN PRINCIPLE: "Less is more" - keep plugin interface minimal and focused
// Final interface: { validate, convert } - everything else is documentation/tooling

// Helper functions for date formatting
const formatDateTime = (hl7DateTime) => {
  if (!hl7DateTime) return null;
  // Convert HL7 datetime (YYYYMMDDHHMMSS) to ISO format
  const year = hl7DateTime.substring(0, 4);
  const month = hl7DateTime.substring(4, 6);
  const day = hl7DateTime.substring(6, 8);
  const hour = hl7DateTime.substring(8, 10);
  const minute = hl7DateTime.substring(10, 12);
  const second = hl7DateTime.substring(12, 14);
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

const formatDate = (hl7Date) => {
  if (!hl7Date) return null;
  // Convert HL7 date (YYYYMMDD) to ISO format
  const year = hl7Date.substring(0, 4);
  const month = hl7Date.substring(4, 6);
  const day = hl7Date.substring(6, 8);
  return `${year}-${month}-${day}`;
};

// Helper function to calculate age in years
const calculateAge = (birthDate) => {
  if (!birthDate) return null;
  const birth = new Date(formatDate(birthDate));
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
  }
  return age;
};

// Helper function to calculate age in days
const calculateAgeInDays = (birthDate) => {
  if (!birthDate) return null;
  const birth = new Date(formatDate(birthDate));
  const today = new Date();
  const diffTime = Math.abs(today - birth);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Simple HL7 Parser - self-contained in plugin
class HL7Message {
  constructor(message) {
    this.segments = message.split('\r').map(line => line.split('|'));
  }
  
  getSegment(type) {
    const segment = this.segments.find(seg => seg[0] === type);
    return segment ? {
      getField: (index) => segment[index] || ''
    } : null;
  }
  
  getSegments(type) {
    return this.segments
      .filter(seg => seg[0] === type)
      .map(segment => ({
        getField: (index) => segment[index] || ''
      }));
  }
}

// EXAMPLE: Schema structure definition (NOT EXPORTED in final design)
// This would be useful for AI generation tools or external documentation
// but adds unnecessary complexity to the runtime plugin interface
const schemaStructure = {
  DateTimeStamp: 'datetime',
  Versionstamp: 'string',
  LIMSDateTimeStamp: 'datetime',
  LIMSVersionstamp: 'string',
  RequestID: 'string',
  OBRSetID: 'integer',
  LIMSPanelCode: 'string',
  LIMSPanelDesc: 'string',
  HL7PriorityCode: 'string',
  SpecimenDateTime: 'datetime',
  RegisteredDateTime: 'datetime',
  ReceivedDateTime: 'datetime',
  AnalysisDateTime: 'datetime',
  AuthorisedDateTime: 'datetime',
  AdmitAttendDateTime: 'datetime',
  CollectionVolume: 'float',
  RequestingFacilityCode: 'string',
  ReceivingFacilityCode: 'string',
  LIMSPointOfCareDesc: 'string',
  RequestTypeCode: 'string',
  ICD10ClinicalInfoCodes: 'string',
  ClinicalInfo: 'string',
  HL7SpecimenSourceCode: 'string',
  LIMSSpecimenSourceCode: 'string',
  LIMSSpecimenSourceDesc: 'string',
  HL7SpecimenSiteCode: 'string',
  LIMSSpecimenSiteCode: 'string',
  LIMSSpecimenSiteDesc: 'string',
  WorkUnits: 'float',
  CostUnits: 'float',
  HL7SectionCode: 'string',
  HL7ResultStatusCode: 'string',
  RegisteredBy: 'string',
  TestedBy: 'string',
  AuthorisedBy: 'string',
  OrderingNotes: 'string',
  EncryptedPatientID: 'string',
  AgeInYears: 'integer',
  AgeInDays: 'integer',
  HL7SexCode: 'string',
  HL7EthnicGroupCode: 'string',
  Deceased: 'boolean',
  Newborn: 'boolean',
  HL7PatientClassCode: 'string',
  AttendingDoctor: 'string',
  TestingFacilityCode: 'string',
  ReferringRequestID: 'string',
  Therapy: 'string',
  LIMSAnalyzerCode: 'string',
  TargetTimeDays: 'integer',
  TargetTimeMins: 'integer',
  LIMSRejectionCode: 'string',
  LIMSRejectionDesc: 'string',
  LIMSFacilityCode: 'string',
  Repeated: 'integer',
  Results: {
    type: 'array',
    items: {
      DateTimeStamp: 'datetime',
      Versionstamp: 'string',
      LIMSDateTimeStamp: 'datetime',
      LIMSVersionStamp: 'string',
      RequestID: 'string',
      OBRSetID: 'integer',
      OBXSetID: 'integer',
      OBXSubID: 'integer',
      HL7ResultTypeCode: 'string',
      SIValue: 'float',
      SIUnits: 'string',
      SILoRange: 'float',
      SIHiRange: 'float',
      HL7AbnormalFlagCodes: 'string',
      ResultSemiquantitive: 'integer',
      Note: 'boolean',
      LIMSObservationCode: 'string',
      LIMSObservationDesc: 'string',
      LIMSRptResult: 'string',
      LIMSRptUnits: 'string',
      LIMSRptFlag: 'string',
      LIMSRptRange: 'string',
      LIMSCodedValue: 'string',
      WorkUnits: 'float',
      CostUnits: 'float'
    }
  }
};

const validate = (message) => {
  try {
      const hl7Message = new HL7Message(message);
      
      // Validate required segments
      const requiredSegments = ['MSH', 'PID', 'OBR'];
      for (const segment of requiredSegments) {
          if (!hl7Message.getSegment(segment)) {
              throw new Error(`Missing required segment: ${segment}`);
          }
      }

      // Validate MSH segment
      const msh = hl7Message.getSegment('MSH');
      if (!msh.getField(3) || !msh.getField(4) || !msh.getField(9)) {
          throw new Error('MSH segment missing required fields');
      }

      // Validate PID segment
      const pid = hl7Message.getSegment('PID');
      if (!pid.getField(3) || !pid.getField(5) || !pid.getField(7)) {
          throw new Error('PID segment missing required fields');
      }

      // Validate OBR segment
      const obr = hl7Message.getSegment('OBR');
      if (!obr.getField(2) || !obr.getField(4)) {
          throw new Error('OBR segment missing required fields');
      }

      // Validate OBX segments
      const obxSegments = hl7Message.getSegments('OBX');
      if (obxSegments.length === 0) {
          throw new Error('No OBX segments found');
      }

      for (const obx of obxSegments) {
          if (!obx.getField(3) || !obx.getField(5)) {
              throw new Error('OBX segment missing required fields');
          }
      }

      return true;
  } catch (error) {
      throw new Error(`Validation failed: ${error.message}`);
  }
};

const convert = (message) => {
  const hl7Message = new HL7Message(message);
  
  // Extract message header info
  const msh = hl7Message.getSegment('MSH');
  const pid = hl7Message.getSegment('PID');
  const obr = hl7Message.getSegment('OBR');
  const obxSegments = hl7Message.getSegments('OBX');

  // Convert to standardized format matching database schema
  const result = {
      DateTimeStamp: formatDateTime(msh.getField(7)),
      Versionstamp: msh.getField(12) || '1.0.0',
      LIMSDateTimeStamp: formatDateTime(msh.getField(7)),
      LIMSVersionstamp: msh.getField(12) || '01.00.00.000',
      RequestID: obr.getField(2),
      OBRSetID: parseInt(obr.getField(1)) || 1,
      LIMSPanelCode: obr.getField(4).split('^')[0],
      LIMSPanelDesc: obr.getField(4).split('^')[1] || '',
      HL7PriorityCode: obr.getField(5) || '',
      SpecimenDateTime: formatDateTime(obr.getField(7)),
      RegisteredDateTime: formatDateTime(obr.getField(7)),
      ReceivedDateTime: formatDateTime(obr.getField(7)),
      AnalysisDateTime: formatDateTime(obr.getField(7)),
      AuthorisedDateTime: null,
      AdmitAttendDateTime: null,
      CollectionVolume: parseFloat(obr.getField(13)) || 0.0,
      RequestingFacilityCode: msh.getField(3),
      ReceivingFacilityCode: msh.getField(4),
      LIMSPointOfCareDesc: obr.getField(16) || '',
      RequestTypeCode: obr.getField(4).split('^')[0] || '',
      ICD10ClinicalInfoCodes: obr.getField(13) || '',
      ClinicalInfo: obr.getField(13) || '',
      HL7SpecimenSourceCode: obr.getField(15) ? obr.getField(15).split('^')[0] : '',
      LIMSSpecimenSourceCode: obr.getField(15) ? obr.getField(15).split('^')[0] : '',
      LIMSSpecimenSourceDesc: obr.getField(15) ? obr.getField(15).split('^')[1] : '',
      HL7SpecimenSiteCode: obr.getField(15) ? obr.getField(15).split('^')[0] : '',
      LIMSSpecimenSiteCode: obr.getField(15) ? obr.getField(15).split('^')[0] : '',
      LIMSSpecimenSiteDesc: obr.getField(15) ? obr.getField(15).split('^')[1] : '',
      WorkUnits: 0.0,
      CostUnits: 0.0,
      HL7SectionCode: obr.getField(4) ? obr.getField(4).split('^')[0] : '',
      HL7ResultStatusCode: obr.getField(25) || '',
      RegisteredBy: obr.getField(16) || '',
      TestedBy: '',
      AuthorisedBy: obr.getField(16) || '',
      OrderingNotes: obr.getField(13) || '',
      EncryptedPatientID: pid.getField(3),
      AgeInYears: calculateAge(pid.getField(7)),
      AgeInDays: calculateAgeInDays(pid.getField(7)),
      HL7SexCode: pid.getField(8) || '',
      HL7EthnicGroupCode: pid.getField(10) || '',
      Deceased: false,
      Newborn: false,
      HL7PatientClassCode: pid.getField(2) || '',
      AttendingDoctor: obr.getField(16) || '',
      TestingFacilityCode: msh.getField(4),
      ReferringRequestID: obr.getField(3) || '',
      Therapy: obr.getField(13) || '',
      LIMSAnalyzerCode: obr.getField(24) || '',
      TargetTimeDays: 0,
      TargetTimeMins: 0,
      LIMSRejectionCode: '',
      LIMSRejectionDesc: '',
      LIMSFacilityCode: msh.getField(3),
      Repeated: 0,
      Results: obxSegments.map(obx => ({
          DateTimeStamp: formatDateTime(msh.getField(7)),
          Versionstamp: msh.getField(12) || '1.0.0',
          LIMSDateTimeStamp: formatDateTime(msh.getField(7)),
          LIMSVersionStamp: msh.getField(12) || '01.00.00.000',
          RequestID: obr.getField(2),
          OBRSetID: parseInt(obr.getField(1)) || 1,
          OBXSetID: parseInt(obx.getField(1)) || 1,
          OBXSubID: parseInt(obx.getField(4)) || 0,
          HL7ResultTypeCode: obx.getField(2) || '',
          SIValue: parseFloat(obx.getField(5)) || 0.0,
          SIUnits: obx.getField(6) || '',
          SILoRange: obx.getField(7) ? parseFloat(obx.getField(7).split('-')[0]) || 0.0 : 0.0,
          SIHiRange: obx.getField(7) ? parseFloat(obx.getField(7).split('-')[1]) || 0.0 : 0.0,
          HL7AbnormalFlagCodes: obx.getField(8) || '',
          ResultSemiquantitive: parseInt(obx.getField(5)) || 0,
          Note: false,
          LIMSObservationCode: obx.getField(3) ? obx.getField(3).split('^')[0] : '',
          LIMSObservationDesc: obx.getField(3) ? obx.getField(3).split('^')[1] : '',
          LIMSRptResult: obx.getField(5) || '',
          LIMSRptUnits: obx.getField(6) || '',
          LIMSRptFlag: obx.getField(8) || '',
          LIMSRptRange: obx.getField(7) || '',
          LIMSCodedValue: obx.getField(5) || '',
          WorkUnits: 0.0,
          CostUnits: 0.0
      }))
  };

  return result;
};

// EXAMPLE: These exports were considered but rejected for production use
// Final design exports only: { validate, convert }
module.exports = {
  validate,
  convert,
  // REMOVED FROM FINAL DESIGN - kept here for reference only:
  schemaStructure,           // Better handled in external documentation
  supportedContentTypes: ['application/hl7-v2']  // Redundant with validate() function
}; 