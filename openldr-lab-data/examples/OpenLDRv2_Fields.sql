CREATE TABLE `requests` (
  `DateTimeStamp` datetime DEFAULT NULL,
  `Versionstamp` varchar(30) DEFAULT NULL,
  `LIMSDateTimeStamp` datetime DEFAULT NULL,
  `LIMSVersionstamp` varchar(30) DEFAULT NULL,
  `PatientID` varchar(255) NOT NULL,  --
  `RequestID` varchar(26) NOT NULL,
  `OBRSetID` int NOT NULL,
  `PanelCode` varchar(10) DEFAULT NULL, --changed from LIMSPanelCode
  `PanelDesc` varchar(50) DEFAULT NULL, --changed from LIMSPanelDesc
  --??`PriorityCode` char(1) DEFAULT NULL,
  `SpecimenDateTime` datetime DEFAULT NULL,
  `RegisteredDateTime` datetime DEFAULT NULL,
  `ReceivedDateTime` datetime DEFAULT NULL,
  `AnalysisDateTime` datetime DEFAULT NULL,
  `AuthorisedDateTime` datetime DEFAULT NULL,
  `PointOfCare` varchar(50) DEFAULT NULL, --changed from LIMSPointOfCareDesc
  `RegisteredBy` varchar(250) DEFAULT NULL,
  `TestedBy` varchar(250) DEFAULT NULL,
  `AuthorisedBy` varchar(250) DEFAULT NULL,
  --???`OrderingNotes` varchar(250) DEFAULT NULL,
  `AgeInYears` int DEFAULT NULL,
  `AgeInDays` int DEFAULT NULL,
  --???`ReferringRequestID` varchar(25) DEFAULT NULL,
  `RejectionCode` varchar(10) DEFAULT NULL, -- revised to json --rename field? --changed from LIMSRejectionCode
  --`RejectionDesc` varchar(250) DEFAULT NULL, --changed from LIMSRejectionDesc
  `RequestingLabCode` varchar(15) DEFAULT NULL, --changed from RequestingFacilityCode
  `TestingLabCode` varchar(10) DEFAULT NULL, --changed from TestingFacilityCode
  `SpecimenSourceCode` varchar(10) DEFAULT NULL, --changed from LIMSSpecimenSourceCode
  `SpecimenSourceDesc` varchar(50) DEFAULT NULL, --changed from LIMSSpecimenSourceDesc
  `SexCode` varchar(10) DEFAULT NULL
);


CREATE TABLE `labresults` (
  `DateTimeStamp` datetime DEFAULT NULL,
  `Versionstamp` varchar(30) DEFAULT NULL,
  `LIMSDateTimeStamp` datetime DEFAULT NULL,
  `LIMSVersionStamp` varchar(30) DEFAULT NULL,
  `RequestID` varchar(26) NOT NULL,
  `OBRSetID` int NOT NULL,
  `OBXSetID` int NOT NULL,
  `OBXSubID` int NOT NULL,
  `ObservationCode` varchar(10) DEFAULT NULL, --changed from LIMSObservationCode
  `ObservationDesc` varchar(50) DEFAULT NULL, --changed from LIMSObservationDesc
  `RptResult` varchar(80) DEFAULT NULL, --changed from LIMSRptResult
  `RptUnits` varchar(25) DEFAULT NULL, --changed from LIMSRptUnits
  `CodedValue` varchar(5) DEFAULT NULL --changed from LIMSCodedValue
);


-- CREATE TABLE `dataextensions` (
--   `DateTimeStamp` datetime DEFAULT NULL,
--   `Versionstamp` varchar(30) DEFAULT NULL,
--   `RequestID` varchar(26) NOT NULL,
--   `DataGroup` varchar(26) NOT NULL,
--   `DataCode` varchar(26) NOT NULL,
--   `DataName` varchar(50) NOT NULL,
--   `DataValue` varchar(1024) NOT NULL
-- );
