CREATE DATABASE IF NOT EXISTS openldr;

USE openldr;

/*-- OPENLDR Database Schema ----------------------------------------*/
CREATE TABLE IF NOT EXISTS `Requests` (
  `DateTimeStamp` datetime NULL
  ,`Versionstamp` varchar(30) NULL
  ,`LIMSDateTimeStamp` datetime NULL
  ,`LIMSVersionstamp` varchar(30) NULL
  ,`RequestID` varchar(26)
  ,`OBRSetID` int
  ,`LOINCPanelCode` varchar(10) NULL
  ,`LIMSPanelCode` varchar(10) NULL
  ,`LIMSPanelDesc` varchar(50) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`PriorityCodeConceptID` varchar(100) NULL
  ,`PriorityCode` char(1) NULL
  /*-- -----------------------------------------------------*/
  ,`SpecimenDateTime` datetime NULL
  ,`LIMSPreReg_RegistrationDateTime` datetime NULL
  ,`LIMSPreReg_ReceivedDateTime` datetime NULL
  ,`LIMSPreReg_RegistrationFacilityCode` varchar(15) NULL
  ,`RegisteredDateTime` datetime NULL
  ,`ReceivedDateTime` datetime NULL
  ,`AnalysisDateTime` datetime NULL
  ,`AuthorisedDateTime` datetime NULL
  ,`AdmitAttendDateTime` datetime NULL
  ,`CollectionVolume` float NULL
  ,`LIMSPointOfCareDesc` varchar(50) NULL
  ,`RequestTypeCode` varchar(3) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`ICDxClinicalInfoConceptID` varchar(50) NULL
  ,`ICDxClinicalInfo` varchar(50) NULL
  /*-- -----------------------------------------------------*/
  ,`ClinicalInfo` varchar(250) NULL
  ,`RegisteredBy` varchar(250) NULL
  ,`TestedBy` varchar(250) NULL
  ,`AuthorisedBy` varchar(250) NULL
  ,`OrderingNotes` varchar(250) NULL
  ,`EncryptedPatientID` varchar(64) NULL
  ,`AgeInYears` int NULL
  ,`AgeInDays` int NULL
  ,`Deceased` bit NULL
  ,`Newborn` bit NULL
  ,`AttendingDoctor` varchar(50) NULL
  ,`ReferringRequestID` varchar(25) NULL
  ,`Therapy` varchar(250) NULL
  ,`LIMSAnalyzerCode` varchar(10) NULL
  ,`TargetTimeDays` int NULL
  ,`TargetTimeMins` int NULL
  ,`LIMSRejectionCode` varchar(10) NULL
  ,`LIMSRejectionDesc` varchar(250) NULL
  ,`LIMSFacilityCode` varchar(15) NULL
  ,`Repeated` tinyint NULL
  ,`LIMSVendorCode` varchar(4) NULL
  ,`RequestingFacilityNationalCode` varchar(15) NULL
  ,`FirstPrinted` datetime NULL
  ,`RequestingFacilityCode` varchar(15) NULL
  ,`ReceivingFacilityCode` varchar(10) NULL
  ,`TestingFacilityCode` varchar(10) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`SpecimenSourceCodeConceptID` varchar(100) NULL
  ,`SpecimenSourceCode` varchar(10) NULL
  /*-- -----------------------------------------------------*/
  ,`LIMSSpecimenSourceCode` varchar(10) NULL
  ,`LIMSSpecimenSourceDesc` varchar(50) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`SpecimenSiteCodeConceptID` varchar(100) NULL
  ,`SpecimenSiteCode` varchar(10) NULL
  /*-- -----------------------------------------------------*/
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`SectionCodeConceptID` varchar(100) NULL
  ,`SectionCode` varchar(3) NULL
  /*-- -----------------------------------------------------*/
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`ResultStatusCodeConceptID` varchar(100) NULL
  ,`ResultStatusCode` char(1) NULL
  /*-- -----------------------------------------------------*/
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`SexCodeConceptID` varchar(100) NULL
  ,`SexCode` varchar(10) NULL
  /*-- -----------------------------------------------------*/
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`EthnicGroupCodeConceptID` varchar(100) NULL
  ,`EthnicGroupCode` char(3) NULL
  /*-- -----------------------------------------------------*/
  /*-- -----------------------------------------------------*/
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`PatientClassCodeConceptID` varchar(100) NULL
  ,`PatientClassCode` char(1) NULL
  /*-- -----------------------------------------------------*/
, PRIMARY KEY (`RequestID`, `OBRSetID`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `LabResults` (
  `DateTimeStamp` datetime NULL
  ,`Versionstamp` varchar(30) NULL
  ,`LIMSDateTimeStamp` datetime NULL
  ,`LIMSVersionStamp` varchar(30) NULL
  ,`RequestID` varchar(26)
  ,`OBRSetID` int
  ,`OBXSetID` int
  ,`OBXSubID` int
  ,`LOINCCode` varchar(30) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`ResultTypeCodeConceptID` varchar(100) NULL
  ,`ResultTypeCode` varchar(2) NULL
  /*-- -----------------------------------------------------*/
  ,`SIValue` float NULL
  ,`SIUnits` varchar(25) NULL
  ,`SILoRange` float NULL
  ,`SIHiRange` float NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`AbnormalFlagCodesConceptID` varchar(100) NULL
  ,`AbnormalFlagCodes` varchar(5) NULL
  /*-- -----------------------------------------------------*/
  ,`DateTimeValue` datetime NULL
  ,`CodedValue` varchar(1) NULL
  ,`ResultSemiquantitive` int NULL
  ,`Note` bit NULL
  ,`LIMSObservationCode` varchar(10) NULL
  ,`LIMSObservationDesc` varchar(50) NULL
  ,`LIMSRptResult` varchar(80) NULL
  ,`LIMSRptUnits` varchar(25) NULL
  ,`LIMSRptFlag` varchar(25) NULL
  ,`LIMSRptRange` varchar(25) NULL
  ,`LIMSCodedValue` varchar(5) NULL
  ,`WorkUnits` float NULL
  ,`CostUnits` float NULL
  ,`FirstPrinted` datetime NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`ConceptID` varchar(100) NULL
  /*-- -----------------------------------------------------*/
, PRIMARY KEY (`RequestID`, `OBRSetID`, `OBXSetID`, `OBXSubID`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `Monitoring` (
  `DateTimeStamp` datetime NULL
  ,`Versionstamp` varchar(30) NULL
  ,`LIMSDateTimeStamp` datetime NULL
  ,`LIMSVersionstamp` varchar(30) NULL
  ,`RequestID` varchar(26)
  ,`OBRSetID` int
  ,`OBXSetID` int
  ,`OBXSubID` int
  ,`LOINCCode` varchar(30) NULL
  ,`ORGANISM` varchar(50) NULL
  ,`SurveillanceCode` varchar(5) NULL
  ,`SpecimenDateTime` datetime NULL
  ,`LIMSObservationCode` varchar(25) NULL
  ,`LIMSObservationDesc` varchar(50) NULL
  ,`LIMSOrganismGroup` varchar(25) NULL
  ,`CodedValue` varchar(1) NULL
  ,`ResultSemiquantitive` int NULL
  ,`ResultNotConfirmed` bit NULL
  ,`ResistantDrugs` varchar(250) NULL
  ,`IntermediateDrugs` varchar(250) NULL
  ,`SensitiveDrugs` varchar(250) NULL
  ,`MDRCode` char(1) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`ConceptID` varchar(100) NULL
  /*-- -----------------------------------------------------*/
, PRIMARY KEY (`RequestID`, `OBRSetID`, `OBXSetID`, `OBXSubID`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `ASTResults` (
  `DateTimeStamp` datetime NULL
  ,`Versionstamp` varchar(30) NULL
  ,`LIMSDateTimeStamp` datetime NULL
  ,`LIMSVersionstamp` varchar(30) NULL
  ,`RequestID` varchar(26)
  ,`OBRSetID` int
  ,`OBXSetID` int
  ,`OBXSubID` int
  ,`LOINCCode` varchar(30) NULL
  ,`LIMSSubstanceCode` varchar(50) NULL
  ,`LIMSSubstanceName` varchar(50) NULL
  ,`LISMSSpecimenCode` varchar(5) NULL
  ,`LISMSSpecimenDesc` varchar(30) NULL
  ,`ORGANISM` varchar(50) NULL
  ,`LIMSOrganismCode` varchar(50) NULL
  ,`LIMSORGGroupCode` varchar(50) NULL
  ,`LIMSORGGroupName` varchar(50) NULL
  ,`BreakpointType` varchar(10) NULL
  ,`Methodology` varchar(10) NULL
  ,`Units` varchar(50) NULL
  ,`ASTValue` varchar(10) NULL
  ,`ASTResult` varchar(5) NULL
  ,`ASTDescription` varchar(100) NULL
  ,`ASTNotes` varchar(250) NULL
  /*-- Links to OCL: concepts table, conceptid hash column -*/
  ,`ConceptID` varchar(100) NULL
  /*-- -----------------------------------------------------*/
, PRIMARY KEY (`RequestID`, `OBRSetID`, `OBXSetID`, `OBXSubID`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `Patients` (
  `DateTimeStamp` datetime NULL
  ,`Versionstamp` varchar(30) NULL
  ,`LIMSDateTimeStamp` datetime NULL
  ,`LIMSVersionStamp` varchar(30) NULL
  ,`RequestID` varchar(26)
  ,`REFNO` varchar(56) NULL
  ,`REGISTEREDDATE` datetime NULL
  ,`LOCATION` varchar(15) NULL
  ,`WARD` varchar(5) NULL
  ,`HOSPID` varchar(26) NULL
  ,`NATIONALITY` varchar(5) NULL
  ,`NATIONALID` varchar(26) NULL
  ,`UNIQUEID` varchar(31) NULL
  ,`SURNAME` varchar(31) NULL
  ,`FIRSTNAME` varchar(31) NULL
  ,`INITIALS` varchar(16) NULL
  ,`REFDRCODE` varchar(5) NULL
  ,`REFDR` varchar(41) NULL
  ,`MEDAID` varchar(5) NULL
  ,`MEDAIDNO` varchar(26) NULL
  ,`BILLACCNO` varchar(23) NULL
  ,`DOB` datetime NULL
  ,`DOBType` varchar(25) NULL
  ,`TELHOME` varchar(20) NULL
  ,`TELWORK` varchar(20) NULL
  ,`MOBILE` varchar(20) NULL
  ,`EMAIL` varchar(60) NULL
  ,`HealthcareNo` varchar(25) NULL
  ,`UUID` varchar(50) NULL
, PRIMARY KEY (`RequestID`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `VersionControl` (
  `DateTimeStamp` datetime NULL
  ,`VersionActivationDate` datetime NULL
  ,`VERBase` int
  ,`VERUpdate` int
  ,`VERBuild` int
  ,`VersionStamp` varchar(20) NULL
, PRIMARY KEY (`VERBase`, `VERUpdate`, `VERBuild`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci; 
/*-- --------------------------------------------*/


/*-- OCL Database Schema --------------------------------------------*/
CREATE DATABASE IF NOT EXISTS ocl;

USE ocl;


/*-- Create Authentication/Permissions Tables*/
CREATE TABLE IF NOT EXISTS auth_groups (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(150) NOT NULL,
    permissions JSON NOT NULL DEFAULT ('{}')
);

CREATE TABLE IF NOT EXISTS auth_permissions (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL,
    content_type_id integer NOT NULL,
    codename VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_tokens (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    _key VARCHAR(255) NOT NULL,
    created text,
    user_id CHAR(36) NOT NULL
);

CREATE TABLE IF NOT EXISTS client_configurations (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name text NOT NULL,
    type VARCHAR(255) NOT NULL,
    resource_id integer NOT NULL,
    config json not null default ('{}'),
    created_at timestamp NOT NULL,
    updated_at timestamp NOT NULL,
    is_active boolean NOT NULL,
    is_default boolean NOT NULL,
    created_by_id bigint NOT NULL,
    resource_type_id integer NOT NULL,
    updated_by_id bigint NOT NULL,
    description text,
    is_template boolean NOT NULL,
    public boolean NOT NULL,
    CONSTRAINT client_configurations_resource_id_check CHECK ((resource_id >= 0))
);
/*-- --------------------------------------------*/


/*-- Create Organizations Table*/
CREATE TABLE IF NOT EXISTS organizations (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    id VARCHAR(255) NOT NULL,
    public_access VARCHAR(16) NOT NULL,
    name text NOT NULL,
    company text,
    website text,
    location text,
    members json,
    created_on timestamp NOT NULL,
    updated_on timestamp NOT NULL,
    url text,
    extras json not null default ('{}'),
    created_by CHAR(36) NOT NULL,
    updated_by CHAR(36) NOT NULL,
    sources_url text,
    public_sources bigint,
    collections_url text,
    public_collections bigint,
    logo_url text,
    description text,
    text text,
    is_active boolean NOT NULL,
    overview json not null default ('{}'),
    checksums json default ('{}')
);
/*-- --------------------------------------------*/


/*-- Create Sources Table*/
CREATE TABLE IF NOT EXISTS sources (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    id VARCHAR(255) NOT NULL,
    name text NOT NULL,
    full_name text,
    description text,
    source_type text,
    custom_validation_schema VARCHAR(100) NOT NULL,
    public_access VARCHAR(16) NOT NULL,
    default_locale text NOT NULL,
    supported_locales json,
    website text,
    url text,
    parent CHAR(36),
    created_on timestamp NOT NULL,
    updated_on timestamp NOT NULL,
    created_by CHAR(36) NOT NULL,
    updated_by CHAR(36) NOT NULL,
    extras json not null default ('{}'),
    external_id text,
    versions_url VARCHAR(200),
    version VARCHAR(255) NOT NULL,
    concepts_url VARCHAR(200),
    mappings_url VARCHAR(200),
    canonical_url VARCHAR(200),
    identifier json not null default ('{}'),
    publisher text,
    contact json not null default ('{}'),
    jurisdiction json not null default ('{}'),
    purpose text,
    copyright text,
    content_type text,
    revision_date timestamp,
    logo_url text,
    text text,
    experimental boolean,
    case_sensitive boolean,
    collection_reference VARCHAR(100),
    hierarchy_meaning VARCHAR(50),
    compositional boolean,
    version_needed boolean,

    hierarchy_root_id CHAR(36),
    meta json not null default ('{}'),
    snapshot json not null default ('{}'),
    checksums json default ('{}'),
    is_active boolean NOT NULL,
    released boolean,
    retired boolean NOT NULL,
    is_latest_version boolean NOT NULL,
    active_concepts integer,
    active_mappings integer
);
/*-- --------------------------------------------*/


/*-- Create Concepts Table*/
CREATE TABLE IF NOT EXISTS concepts (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    checksums json default ('{}'),
    id VARCHAR(255) NOT NULL,
    external_id text,
    concept_class text NOT NULL,
    datatype text NOT NULL,
    url text,
    retired boolean NOT NULL,
    parent CHAR(36),
    names json not null default ('{}'),
    descriptions json default ('{}'),
    version VARCHAR(255) NOT NULL,
    created_on timestamp NOT NULL,
    updated_on timestamp NOT NULL,
    created_by CHAR(36) NOT NULL,
    updated_by CHAR(36) NOT NULL,
    public_access VARCHAR(16) NOT NULL,
    extras json not null default ('{}'),
    is_active boolean NOT NULL,
    released boolean,
    is_latest_version boolean NOT NULL,
    comment text,
    versioned_object_id CHAR(36),
    /*-- Links to OpenLDR------------------------*/
    /* 
      This should be a hash that makes the item unique.
      It should be a hash of 
        - id
        - name
        - concept_class
        - datatype
        - version
        - updated_on
        - is_active
      Concept_id should be indexed to allow for fast lookups
    */
    concept_id VARCHAR(255) NOT NULL
);

/*ALTER TABLE concepts
    ADD CONSTRAINT concepts_id_parent_is_latest_version_uniq UNIQUE (id, parent, is_latest_version);
-- --------------------------------------------*/


/*-- Create Users Table*/
CREATE TABLE IF NOT EXISTS user_profiles (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    password VARCHAR(128) NOT NULL,
    last_login timestamp,
    is_superuser boolean NOT NULL,
    username VARCHAR(150) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    is_staff boolean NOT NULL,
    is_active boolean NOT NULL,
    date_joined timestamp NOT NULL,
    public_access VARCHAR(16) NOT NULL,
    created_on timestamp NOT NULL,
    updated_on timestamp NOT NULL,
    extras json not null default ('{}'),
    url text,
    company text,
    location text,
    preferred_locale text,
    created_by CHAR(36) NOT NULL,
    updated_by CHAR(36) NOT NULL,
    website text,
    logo_url text,
    verified boolean NOT NULL,
    verification_token text,
    deactivated_on timestamp,
    checksums json
);
/*-- --------------------------------------------*/


/*-- Create Mappings Table*/
CREATE TABLE IF NOT EXISTS mappings (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    id VARCHAR(255) NOT NULL,
    public_access VARCHAR(16) NOT NULL,
    created_on timestamp NOT NULL,
    updated_on timestamp NOT NULL,
    is_active boolean NOT NULL,
    extras json not null default ('{}'),
    url text,
    version VARCHAR(255) NOT NULL,
    released boolean,
    retired boolean NOT NULL,
    is_latest_version boolean NOT NULL,
    custom_validation_schema text,
    map_type text NOT NULL,

    external_id text,
    comment text,
    created_by CHAR(36) NOT NULL,
    parent CHAR(36) NOT NULL,
    updated_by CHAR(36) NOT NULL,
    versioned_object_id bigint,

    from_source_url text,
    from_source_version text,
    from_source CHAR(36),

    to_source_url text,
    to_source_version text,
    to_source CHAR(36),

    from_concept_code text,
    from_concept_name text,
    from_concept CHAR(36),

    to_concept_code text,
    to_concept_name text,
    to_concept CHAR(36),

    checksums json default ('{}')
);
/*-- --------------------------------------------*/


/*-- Create Mappings Table*/
CREATE TABLE IF NOT EXISTS toggles (
    _id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name text NOT NULL,
    dev boolean NOT NULL,
    qa boolean NOT NULL,
    demo boolean NOT NULL,
    staging boolean NOT NULL,
    who_staging boolean NOT NULL,
    production boolean NOT NULL,
    updated_on timestamp,
    updated_by CHAR(36) NOT NULL,
    is_active boolean NOT NULL
);
/*-- --------------------------------------------*/



/*-- Examples OCL: Concepts------------------------------------
ID        | Name              | Class                 | DataType    | UpdatedOn   | Version | Active  | ConceptID |
----------+-------------------+-----------------------+-------------+-------------+---------+---------+-----------+
1534      | Male gender       | Misc                  | N/A         | 2024-01-01  | 1.0     | False   | fakehash1 | <--Source : Ceil
1534      | Male              | Misc                  | N/A         | 2025-01-01  | 2.0     | True    | fakehash2 | <--Source : Ceil
ABC1      | M                 | Gender                | N/A         | 2014-01-01  | 1.0     | True    | fakehash3 | <--Source : LIS1
g-m       | male              | AdministrativeGender  | CodeSystem  | 2023-03-26  | R5      | True    | fakehash4 | <--Source : HL7 Fhir
routine   | Routine           | RequestPriority       | CodeSystem  | 2023-03-26  | R5      | True    | fakehash5 | <--Source : HL7 Fhir
H         | Above high normal | HL70078               | N/A         | 2020-01-01  | 2.5.1   | True    | fakehash6 | <--Source : HL7
N46       | Male infertility  | XIV                   | N/A         | 2023-03-26  | 10      | True    | fakehash7 | <--Source : ICD10
unlinked  | Unlinked          | dictionary            | N/A         | 2014-01-01  | 10      | True    | fakehash8 | <--Source : OpenLDR
-- -----------------------------------------------------------------------------------------------------*/

/*-- Examples OpenLDR: Requests------------------------------------
[
  {
    ...
    "PriorityCodeConceptID": "fakehash5",
    "PriorityCode": "R",
    ...
    "ICDxClinicalInfoConceptID": "fakehash6",
    "ICDxClinicalInfo": "N46",
    ...
    "SexCodeConceptID": "fakehash2",
    "SexCode": "g-m",
    ...
    "Results": [
      {
        ...
        "AbnormalFlagCodesConceptID": "fakehash6",
        "AbnormalFlagCodes": "high",
        ...
        "LIMSObservationDesc": "Wrong facility name",
        "LIMSRptResult": "Rejection",
        "ConceptID": "fakehash8"
      }
    ]
    ...
  }
]
-- -----------------------------------------------------------------------------------------------------*/