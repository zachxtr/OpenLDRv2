IF NOT EXISTS (SELECT name FROM master.sys.databases WHERE name = 'openldrdata')
BEGIN
    CREATE DATABASE [openldrdata]
END
GO

USE [openldrdata]
GO

SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
IF NOT EXISTS (
	SELECT * FROM openldrdata.INFORMATION_SCHEMA.TABLES 
	WHERE TABLE_SCHEMA = 'dbo' 
	AND  TABLE_NAME = 'ASTResults'
	AND  TABLE_CATALOG = 'openldrdata'
)
BEGIN
	CREATE TABLE [dbo].[ASTResults](
		[DateTimeStamp] [datetime] NULL,
		[Versionstamp] [varchar](30) NULL,
		[LIMSDateTimeStamp] [datetime] NULL,
		[LIMSVersionstamp] [varchar](30) NULL,
		[RequestID] [varchar](26) NOT NULL,
		[OBRSetID] [int] NOT NULL,
		[OBXSetID] [int] NOT NULL,
		[OBXSubID] [int] NOT NULL,
		[LOINCCode] [varchar](30) NULL,
		[LIMSSubstanceCode] [varchar](50) NULL,
		[LIMSSubstanceName] [varchar](50) NULL,
		[LISMSSpecimenCode] [varchar](5) NULL,
		[LISMSSpecimenDesc] [varchar](30) NULL,
		[ORGANISM] [varchar](50) NULL,
		[LIMSOrganismCode] [varchar](50) NULL,
		[LIMSORGGroupCode] [varchar](50) NULL,
		[LIMSORGGroupName] [varchar](50) NULL,
		[BreakpointType] [varchar](10) NULL,
		[Methodology] [varchar](10) NULL,
		[Units] [varchar](10) NULL,
		[ASTValue] [varchar](10) NULL,
		[ASTResult] [varchar](5) NULL,
		[ASTDescription] [varchar](100) NULL,
		[ASTNotes] [varchar](250) NULL,
		[StandardizedCode] [varchar](100) NULL,
		[StandardizedSource] [varchar](100) NULL
	) ON [PRIMARY]
END
GO


IF NOT EXISTS (
	SELECT * FROM openldrdata.INFORMATION_SCHEMA.TABLES 
	WHERE TABLE_SCHEMA = 'dbo' 
	AND  TABLE_NAME = 'LabResults'
	AND  TABLE_CATALOG = 'openldrdata'
)
BEGIN
	CREATE TABLE [dbo].[LabResults](
		[DateTimeStamp] [datetime] NULL,
		[Versionstamp] [varchar](30) NULL,
		[LIMSDateTimeStamp] [datetime] NULL,
		[LIMSVersionStamp] [varchar](30) NULL,
		[RequestID] [varchar](26) NOT NULL,
		[OBRSetID] [int] NOT NULL,
		[OBXSetID] [int] NOT NULL,
		[OBXSubID] [int] NOT NULL,
		[LOINCCode] [varchar](30) NULL,
		[HL7ResultTypeCode] [varchar](2) NULL,
		[SIValue] [float] NULL,
		[SIUnits] [varchar](25) NULL,
		[SILoRange] [float] NULL,
		[SIHiRange] [float] NULL,
		[HL7AbnormalFlagCodes] [varchar](5) NULL,
		[DateTimeValue] [datetime] NULL,
		[CodedValue] [varchar](1) NULL,
		[ResultSemiquantitive] [int] NULL,
		[Note] [bit] NULL,
		[LIMSObservationCode] [varchar](10) NULL,
		[LIMSObservationDesc] [varchar](50) NULL,
		[LIMSRptResult] [varchar](80) NULL,
		[LIMSRptUnits] [varchar](25) NULL,
		[LIMSRptFlag] [varchar](25) NULL,
		[LIMSRptRange] [varchar](25) NULL,
		[LIMSCodedValue] [varchar](5) NULL,
		[WorkUnits] [float] NULL,
		[CostUnits] [float] NULL,
		[FirstPrinted] [datetime] NULL,
		[StandardizedCode] [varchar](100) NULL,
		[StandardizedSource] [varchar](100) NULL
	) ON [PRIMARY]
END
GO

IF NOT EXISTS (
	SELECT * FROM openldrdata.INFORMATION_SCHEMA.TABLES 
	WHERE TABLE_SCHEMA = 'dbo' 
	AND  TABLE_NAME = 'Monitoring'
	AND  TABLE_CATALOG = 'openldrdata'
)
BEGIN
	CREATE TABLE [dbo].[Monitoring](
		[DateTimeStamp] [datetime] NULL,
		[Versionstamp] [varchar](30) NULL,
		[LIMSDateTimeStamp] [datetime] NULL,
		[LIMSVersionstamp] [varchar](30) NULL,
		[RequestID] [varchar](26) NOT NULL,
		[OBRSetID] [int] NOT NULL,
		[OBXSetID] [int] NOT NULL,
		[OBXSubID] [int] NOT NULL,
		[LOINCCode] [varchar](30) NULL,
		[ORGANISM] [varchar](50) NULL,
		[SurveillanceCode] [varchar](5) NULL,
		[SpecimenDateTime] [datetime] NULL,
		[LIMSObservationCode] [varchar](25) NULL,
		[LIMSObservationDesc] [varchar](50) NULL,
		[LIMSOrganismGroup] [varchar](25) NULL,
		[CodedValue] [varchar](1) NULL,
		[ResultSemiquantitive] [int] NULL,
		[ResultNotConfirmed] [bit] NULL,
		[ResistantDrugs] [varchar](250) NULL,
		[IntermediateDrugs] [varchar](250) NULL,
		[SensitiveDrugs] [varchar](250) NULL,
		[MDRCode] [char](1) NULL,
		[StandardizedCode] [varchar](100) NULL,
		[StandardizedSource] [varchar](100) NULL
	) ON [PRIMARY]
END
GO

IF NOT EXISTS (
	SELECT * FROM openldrdata.INFORMATION_SCHEMA.TABLES 
	WHERE TABLE_SCHEMA = 'dbo' 
	AND  TABLE_NAME = 'Patients'
	AND  TABLE_CATALOG = 'openldrdata'
)
BEGIN
	CREATE TABLE [dbo].[Patients](
		[DateTimeStamp] [datetime] NULL,
		[Versionstamp] [varchar](30) NULL,
		[LIMSDateTimeStamp] [datetime] NULL,
		[LIMSVersionStamp] [varchar](30) NULL,
		[RequestID] [varchar](26) NOT NULL,
		[REFNO] [varchar](56) NULL,
		[REGISTEREDDATE] [datetime] NULL,
		[LOCATION] [varchar](15) NULL,
		[WARD] [varchar](5) NULL,
		[HOSPID] [varchar](26) NULL,
		[NATIONALITY] [varchar](5) NULL,
		[NATIONALID] [varchar](26) NULL,
		[UNIQUEID] [varchar](31) NULL,
		[SURNAME] [varchar](31) NULL,
		[FIRSTNAME] [varchar](31) NULL,
		[INITIALS] [varchar](16) NULL,
		[REFDRCODE] [varchar](5) NULL,
		[REFDR] [varchar](41) NULL,
		[MEDAID] [varchar](5) NULL,
		[MEDAIDNO] [varchar](26) NULL,
		[BILLACCNO] [varchar](23) NULL,
		[DOB] [datetime] NULL,
		[DOBType] [varchar](25) NULL,
		[TELHOME] [varchar](20) NULL,
		[TELWORK] [varchar](20) NULL,
		[MOBILE] [varchar](20) NULL,
		[EMAIL] [varchar](60) NULL,
		[HealthcareNo] [varchar](25) NULL,
		[UUID] [varchar](50) NULL
	) ON [PRIMARY]
END
GO

IF NOT EXISTS (
	SELECT * FROM openldrdata.INFORMATION_SCHEMA.TABLES 
	WHERE TABLE_SCHEMA = 'dbo' 
	AND  TABLE_NAME = 'Requests'
	AND  TABLE_CATALOG = 'openldrdata'
)
BEGIN
	CREATE TABLE [dbo].[Requests](
		[DateTimeStamp] [datetime] NULL,
		[Versionstamp] [varchar](30) NULL,
		[LIMSDateTimeStamp] [datetime] NULL,
		[LIMSVersionstamp] [varchar](30) NULL,
		[RequestID] [varchar](26) NOT NULL,
		[OBRSetID] [int] NOT NULL,
		[LOINCPanelCode] [varchar](10) NULL,
		[LIMSPanelCode] [varchar](10) NULL,
		[LIMSPanelDesc] [varchar](50) NULL,
		[HL7PriorityCode] [char](1) NULL,
		[SpecimenDateTime] [datetime] NULL,
		[LIMSPreReg_RegistrationDateTime] [datetime] NULL,
		[LIMSPreReg_ReceivedDateTime] [datetime] NULL,
		[LIMSPreReg_RegistrationFacilityCode] [varchar](15) NULL,
		[RegisteredDateTime] [datetime] NULL,
		[ReceivedDateTime] [datetime] NULL,
		[AnalysisDateTime] [datetime] NULL,
		[AuthorisedDateTime] [datetime] NULL,
		[AdmitAttendDateTime] [datetime] NULL,
		[CollectionVolume] [float] NULL,
		[RequestingFacilityCode] [varchar](15) NULL,
		[ReceivingFacilityCode] [varchar](10) NULL,
		[LIMSPointOfCareDesc] [varchar](50) NULL,
		[RequestTypeCode] [varchar](3) NULL,
		[ICD10ClinicalInfoCodes] [varchar](50) NULL,
		[ClinicalInfo] [varchar](250) NULL,
		[HL7SpecimenSourceCode] [varchar](10) NULL,
		[LIMSSpecimenSourceCode] [varchar](10) NULL,
		[LIMSSpecimenSourceDesc] [varchar](50) NULL,
		[HL7SpecimenSiteCode] [varchar](10) NULL,
		[LIMSSpecimenSiteCode] [varchar](10) NULL,
		[LIMSSpecimenSiteDesc] [varchar](50) NULL,
		[WorkUnits] [float] NULL,
		[CostUnits] [float] NULL,
		[HL7SectionCode] [varchar](3) NULL,
		[HL7ResultStatusCode] [char](1) NULL,
		[RegisteredBy] [varchar](250) NULL,
		[TestedBy] [varchar](250) NULL,
		[AuthorisedBy] [varchar](250) NULL,
		[OrderingNotes] [varchar](250) NULL,
		[EncryptedPatientID] [varchar](64) NULL,
		[AgeInYears] [int] NULL,
		[AgeInDays] [int] NULL,
		[HL7SexCode] [char](1) NULL,
		[HL7EthnicGroupCode] [char](3) NULL,
		[Deceased] [bit] NULL,
		[Newborn] [bit] NULL,
		[HL7PatientClassCode] [char](1) NULL,
		[AttendingDoctor] [varchar](50) NULL,
		[TestingFacilityCode] [varchar](10) NULL,
		[ReferringRequestID] [varchar](25) NULL,
		[Therapy] [varchar](250) NULL,
		[LIMSAnalyzerCode] [varchar](10) NULL,
		[TargetTimeDays] [int] NULL,
		[TargetTimeMins] [int] NULL,
		[LIMSRejectionCode] [varchar](10) NULL,
		[LIMSRejectionDesc] [varchar](250) NULL,
		[LIMSFacilityCode] [varchar](15) NULL,
		[Repeated] [tinyint] NULL,
		[LIMSVendorCode] [varchar](4) NULL,
		[RequestingFacilityNationalCode] [varchar](15) NULL,
		[FirstPrinted] [datetime] NULL
	) ON [PRIMARY]
END
GO

IF NOT EXISTS (
	SELECT * FROM openldrdata.INFORMATION_SCHEMA.TABLES 
	WHERE TABLE_SCHEMA = 'dbo' 
	AND  TABLE_NAME = 'VersionControl'
	AND  TABLE_CATALOG = 'openldrdata'
)
BEGIN
	CREATE TABLE [dbo].[VersionControl](
		[DateTimeStamp] [datetime] NULL,
		[VersionActivationDate] [datetime] NULL,
		[VERBase] [int] NULL,
		[VERUpdate] [int] NULL,
		[VERBuild] [int] NULL,
		[VersionStamp] [varchar](20) NULL
	) ON [PRIMARY]
END
GO
