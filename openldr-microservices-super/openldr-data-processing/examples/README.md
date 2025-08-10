# OpenLDR Data Processing Examples

This folder contains examples and testing utilities for the OpenLDR data processing service's universal data ingestion capabilities.

## 🧪 Testing Scripts

### `tests/` - Content Type Validation
- `testSupportedContentType.sh` - **Comprehensive test** of all supported content types
- `testUnsupportedContentType.sh` - **Validation test** for content type rejection
- `createTestMessages.sh` - **Volume testing** with simple JSON messages for metadata viewing and monitoring

## 📁 Content Type Examples

### `hl7/` - HL7 v2 Messages
- `createTestHL7MessagesViaGateway.sh` - Gateway routing examples
- `sampleMessage.hl7` - Sample HL7 v2 message

### `fhir-json/` - FHIR R4 Bundles  
- `createFHIRMessages.sh` - Generate FHIR R4 test messages
- `sampleFHIRBundle.json` - Complete FHIR bundle with Patient, DiagnosticReport, Observation

### `manual-entry/` - Form-Based Data
- `createManualEntryMessages.sh` - Test script using X-User-Id and X-Facility-Id headers
- `sampleManualEntryMessage.json` - JSON structure for manual form submissions

## 🎯 What Each Content Type Shows

- **HL7**: Industry-standard laboratory messaging format (application/hl7-v2)
- **FHIR**: Modern healthcare interoperability standard (application/fhir+json)  
- **Manual Entry**: Web form and user input scenarios (application/json)

**Comprehensive validation of OpenLDR's universal data ingestion:**

- **Positive testing**: Verify all supported content types process correctly
- **Negative testing**: Confirm unsupported types are properly rejected
- **Content validation**: Ensure proper MIME type handling and error responses
- **Message tracking**: All tests demonstrate metadata tracking and monitoring

All examples demonstrate OpenLDR's content type validation with proper error handling and successful processing paths. 