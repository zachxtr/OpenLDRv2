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
    return `${year}-${month}-${day}T${hour}:${minute}:${second}Z`;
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

// Define the schema structure that aligns with the database model
const schemaStructure = {
    requests: {
        DateTimeStamp: 'datetime',
        Versionstamp: 'string',
        LIMSDateTimeStamp: 'datetime',
        LIMSVersionstamp: 'string',
        RequestID: 'string',
        OBRSetID: 'integer',
        LOINCPanelCode: 'string',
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
        Repeated: 'integer'
    },
    labResults: {
        DateTimeStamp: 'datetime',
        Versionstamp: 'string',
        LIMSDateTimeStamp: 'datetime',
        LIMSVersionStamp: 'string',
        RequestID: 'string',
        OBRSetID: 'integer',
        OBXSetID: 'integer',
        OBXSubID: 'integer',
        LOINCCode: 'string',
        HL7ResultTypeCode: 'string',
        SIValue: 'float',
        SIUnits: 'string',
        SILoRange: 'float',
        SIHiRange: 'float',
        HL7AbnormalFlagCodes: 'string',
        DateTimeValue: 'datetime',
        CodedValue: 'string',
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
    },
    monitoring: {
        DateTimeStamp: 'datetime',
        Versionstamp: 'string',
        LIMSDateTimeStamp: 'datetime',
        LIMSVersionstamp: 'string',
        RequestID: 'string',
        OBRSetID: 'integer',
        OBXSetID: 'integer',
        OBXSubID: 'integer',
        LOINCCode: 'string',
        ORGANISM: 'string',
        SurveillanceCode: 'string',
        SpecimenDateTime: 'datetime',
        LIMSObservationCode: 'string',
        LIMSObservationDesc: 'string',
        LIMSOrganismGroup: 'string',
        CodedValue: 'string',
        ResultSemiquantitive: 'integer',
        ResultNotConfirmed: 'boolean',
        ResistantDrugs: 'string',
        IntermediateDrugs: 'string',
        SensitiveDrugs: 'string',
        MDRCode: 'string'
    }
};

const validate = (message, parser) => {
    try {
        const hl7Message = new parser.HL7Message(message);
        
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

const convert = (message, parser) => {
    const hl7Message = new parser.HL7Message(message);
    
    // Extract message header info
    const msh = hl7Message.getSegment('MSH');
    const pid = hl7Message.getSegment('PID');
    const obr = hl7Message.getSegment('OBR');
    const obxSegments = hl7Message.getSegments('OBX');

    // Convert to standardized format matching database schema
    const result = {
        requests: {
            DateTimeStamp: formatDateTime(msh.getField(7)),
            Versionstamp: msh.getField(12),
            LIMSDateTimeStamp: formatDateTime(msh.getField(7)),
            LIMSVersionstamp: msh.getField(12),
            RequestID: obr.getField(2),
            OBRSetID: parseInt(obr.getField(1)) || 1,
            LOINCPanelCode: obr.getField(4).split('^')[0],
            LIMSPanelCode: obr.getField(4).split('^')[0],
            LIMSPanelDesc: obr.getField(4).split('^')[1],
            HL7PriorityCode: obr.getField(5),
            SpecimenDateTime: formatDateTime(obr.getField(7)),
            RegisteredDateTime: formatDateTime(obr.getField(7)),
            ReceivedDateTime: formatDateTime(obr.getField(7)),
            AnalysisDateTime: formatDateTime(obr.getField(7)),
            AuthorisedDateTime: formatDateTime(obr.getField(7)),
            AdmitAttendDateTime: formatDateTime(obr.getField(7)),
            CollectionVolume: parseFloat(obr.getField(13)) || null,
            RequestingFacilityCode: msh.getField(3),
            ReceivingFacilityCode: msh.getField(4),
            LIMSPointOfCareDesc: obr.getField(16),
            RequestTypeCode: obr.getField(4).split('^')[0],
            ICD10ClinicalInfoCodes: obr.getField(13),
            ClinicalInfo: obr.getField(13),
            HL7SpecimenSourceCode: obr.getField(15).split('^')[0],
            LIMSSpecimenSourceCode: obr.getField(15).split('^')[0],
            LIMSSpecimenSourceDesc: obr.getField(15).split('^')[1],
            HL7SpecimenSiteCode: obr.getField(15).split('^')[0],
            LIMSSpecimenSiteCode: obr.getField(15).split('^')[0],
            LIMSSpecimenSiteDesc: obr.getField(15).split('^')[1],
            WorkUnits: 0,
            CostUnits: 0,
            HL7SectionCode: obr.getField(4).split('^')[0],
            HL7ResultStatusCode: obr.getField(25),
            RegisteredBy: obr.getField(16),
            TestedBy: obr.getField(16),
            AuthorisedBy: obr.getField(16),
            OrderingNotes: obr.getField(13),
            EncryptedPatientID: pid.getField(3),
            AgeInYears: calculateAge(pid.getField(7)),
            AgeInDays: calculateAgeInDays(pid.getField(7)),
            HL7SexCode: pid.getField(8),
            HL7EthnicGroupCode: pid.getField(10),
            Deceased: false,
            Newborn: false,
            HL7PatientClassCode: pid.getField(2),
            AttendingDoctor: obr.getField(16),
            TestingFacilityCode: msh.getField(4),
            ReferringRequestID: obr.getField(3),
            Therapy: obr.getField(13),
            LIMSAnalyzerCode: obr.getField(24),
            TargetTimeDays: 0,
            TargetTimeMins: 0,
            LIMSRejectionCode: '',
            LIMSRejectionDesc: '',
            LIMSFacilityCode: msh.getField(3),
            Repeated: 0
        },
        labResults: obxSegments.map(obx => ({
            DateTimeStamp: formatDateTime(msh.getField(7)),
            Versionstamp: msh.getField(12),
            LIMSDateTimeStamp: formatDateTime(msh.getField(7)),
            LIMSVersionStamp: msh.getField(12),
            RequestID: obr.getField(2),
            OBRSetID: parseInt(obr.getField(1)) || 1,
            OBXSetID: parseInt(obx.getField(1)) || 1,
            OBXSubID: parseInt(obx.getField(4)) || 1,
            LOINCCode: obx.getField(3).split('^')[0],
            HL7ResultTypeCode: obx.getField(2),
            SIValue: parseFloat(obx.getField(5)) || null,
            SIUnits: obx.getField(6),
            SILoRange: parseFloat(obx.getField(7).split('-')[0]) || null,
            SIHiRange: parseFloat(obx.getField(7).split('-')[1]) || null,
            HL7AbnormalFlagCodes: obx.getField(8),
            DateTimeValue: formatDateTime(obx.getField(14)),
            CodedValue: obx.getField(5),
            ResultSemiquantitive: parseInt(obx.getField(5)) || null,
            Note: false,
            LIMSObservationCode: obx.getField(3).split('^')[0],
            LIMSObservationDesc: obx.getField(3).split('^')[1],
            LIMSRptResult: obx.getField(5),
            LIMSRptUnits: obx.getField(6),
            LIMSRptFlag: obx.getField(8),
            LIMSRptRange: obx.getField(7),
            LIMSCodedValue: obx.getField(5),
            WorkUnits: 0,
            CostUnits: 0
        })),
        monitoring: obxSegments.map(obx => ({
            DateTimeStamp: formatDateTime(msh.getField(7)),
            Versionstamp: msh.getField(12),
            LIMSDateTimeStamp: formatDateTime(msh.getField(7)),
            LIMSVersionstamp: msh.getField(12),
            RequestID: obr.getField(2),
            OBRSetID: parseInt(obr.getField(1)) || 1,
            OBXSetID: parseInt(obx.getField(1)) || 1,
            OBXSubID: parseInt(obx.getField(4)) || 1,
            LOINCCode: obx.getField(3).split('^')[0],
            ORGANISM: obx.getField(5),
            SurveillanceCode: '',
            SpecimenDateTime: formatDateTime(obx.getField(14)),
            LIMSObservationCode: obx.getField(3).split('^')[0],
            LIMSObservationDesc: obx.getField(3).split('^')[1],
            LIMSOrganismGroup: '',
            CodedValue: obx.getField(5),
            ResultSemiquantitive: parseInt(obx.getField(5)) || null,
            ResultNotConfirmed: false,
            ResistantDrugs: '',
            IntermediateDrugs: '',
            SensitiveDrugs: '',
            MDRCode: ''
        }))
    };

    return result;
};

module.exports = {
    validate,
    convert,
    schemaStructure
}; 