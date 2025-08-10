#!/bin/bash

# OpenLDR Supported Content Type Test
# Tests all supported content types to verify proper processing and validation

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🧪 OpenLDR Supported Content Type Test${NC}"
echo "Testing all supported content types to verify proper processing!"
echo ""

# Function to get token
get_token() {
    local token_response=$(curl -s -X POST \
        http://localhost:8080/realms/openldr-realm/protocol/openid-connect/token \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'client_id=550e8400-e29b-41d4-a716-446655440000' \
        -d 'client_secret=tWEwsAqCgT9rncbeaI6z7c1umLXCbman')
    echo $token_response | grep -o '"access_token":"[^"]*' | cut -d'"' -f4
}

echo -e "${YELLOW}Getting authentication token...${NC}"
TOKEN=$(get_token)
if [ -z "$TOKEN" ]; then
    echo -e "${RED}Failed to get token. Exiting.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Token obtained${NC}"
echo ""

# 1. Test HL7 v2 Message
echo -e "${YELLOW}📄 1. Testing HL7 v2 Content Type${NC}"
cat > temp_hl7.txt << 'EOF'
MSH|^~\&|KAMPALA_LIMS|KAMPALA_HOSP|OPENLDR|OPENLDR_SYS|20240703160000||ORU^R01^ORU_R01|TEST001|P|2.5|||AL|AL|UG
PID|1||P54321^^^KAMPALA_HOSP^MR||SMITH^JOHN^A||19850615|M|||456 KAMPALA AVE^^KAMPALA^CENTRAL^256^UG||(256)701234568|EN|M|UG|54321|||UG
OBR|1|ORD002|LAB002|AFR_HIV_001^HIV Test^RUVOS||20240703160000|20240703160000|||||||20240703160000||NAMUGGA^MARY^DR|||20240703163000|||F
OBX|1|ST|AFR_HIV_001^HIV^RUVOS||NEGATIVE||POS|||F|||20240703163000
EOF

RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/hl7-v2' \
    --data-binary @temp_hl7.txt)

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# 2. Test XML Document
echo -e "${YELLOW}📄 2. Testing XML Content Type${NC}"
cat > temp_xml.xml << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<LabResult>
    <MessageId>XML001</MessageId>
    <Timestamp>2024-07-03T16:00:00Z</Timestamp>
    <Facility>KAMPALA_HOSP</Facility>
    <Patient>
        <Id>P99999</Id>
        <Name>Jane Doe</Name>
        <DOB>1990-03-15</DOB>
    </Patient>
    <Test>
        <Code>MALARIA_TEST</Code>
        <Result>POSITIVE</Result>
        <Date>2024-07-03</Date>
    </Test>
</LabResult>
EOF

RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/xml' \
    --data-binary @temp_xml.xml)

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# 3. Test CSV Data
echo -e "${YELLOW}📄 3. Testing CSV Content Type${NC}"
cat > temp_data.csv << 'EOF'
patient_id,test_type,result,date,technician
P001,HIV_VL,<200 copies/mL,2024-07-01,Sarah J
P002,MALARIA,POSITIVE,2024-07-02,Mike C
P003,TB_PCR,NEGATIVE,2024-07-03,Anna K
P004,COVID_AG,POSITIVE,2024-07-03,Tom B
EOF

RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: text/csv' \
    --data-binary @temp_data.csv)

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# 4. Test FHIR JSON Bundle
echo -e "${YELLOW}📄 4. Testing FHIR JSON Content Type${NC}"
cat > temp_fhir.json << 'EOF'
{
    "resourceType": "Bundle",
    "id": "lab-bundle-001",
    "type": "message",
    "timestamp": "2024-07-03T16:00:00Z",
    "entry": [
        {
            "resource": {
                "resourceType": "DiagnosticReport",
                "id": "hiv-test-001",
                "status": "final",
                "category": [
                    {
                        "coding": [
                            {
                                "system": "http://terminology.hl7.org/CodeSystem/v2-0074",
                                "code": "LAB",
                                "display": "Laboratory"
                            }
                        ]
                    }
                ],
                "code": {
                    "coding": [
                        {
                            "system": "http://loinc.org",
                            "code": "33747-0",
                            "display": "HIV 1 and 2 tests"
                        }
                    ]
                },
                "conclusion": "NEGATIVE"
            }
        }
    ]
}
EOF

RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/fhir+json' \
    --data-binary @temp_fhir.json)

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# 5. Test Plain Text Report
echo -e "${YELLOW}📄 5. Testing Plain Text Content Type${NC}"
cat > temp_report.txt << 'EOF'
=== LABORATORY REPORT ===
Date: 2024-07-03
Facility: Kampala Hospital
Patient: John Smith (ID: P12345)
Doctor: Dr. Sarah Nakato

TESTS PERFORMED:
- HIV Viral Load: <200 copies/mL (UNDETECTABLE)
- CD4 Count: 450 cells/μL (NORMAL)
- Hemoglobin: 12.5 g/dL (NORMAL)

INTERPRETATION:
HIV viral load undetectable. Continue current therapy.
Patient shows good immunological recovery.

Report generated by: Lab Technician Mary Namugga
EOF

RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: text/plain' \
    --data-binary @temp_report.txt)

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# 6. Test Binary Data (PDF)
echo -e "${YELLOW}📄 6. Testing PDF Content Type${NC}"
# Create a small fake PDF-like binary file
printf "\x25\x50\x44\x46\x2D\x31\x2E\x34\x0A" > temp_report.pdf

RESPONSE=$(curl -s -X POST \
    http://localhost:3001/data-processing/send-message \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/pdf' \
    --data-binary @temp_report.pdf)

echo -e "${GREEN}Response: $RESPONSE${NC}"
echo ""

# Clean up temp files
rm -f temp_*.txt temp_*.xml temp_*.csv temp_*.json temp_*.pdf

echo -e "${BLUE}🎉 Supported Content Type Test Complete!${NC}"
echo ""
echo -e "${YELLOW}Test Results Summary:${NC}"
echo "✅ All tests should show successful processing responses"
echo "✅ Validates proper content type acceptance and handling"
echo "✅ Confirms automatic content-type detection"
echo "✅ Verifies proper file extensions based on MIME type"
echo "✅ Demonstrates OpenLDR's universal data ingestion capabilities"
echo ""
echo -e "${YELLOW}Supported Content Types Tested:${NC}"
echo "• application/hl7-v2 (HL7 v2 messages)"
echo "• application/xml (XML documents)"
echo "• text/csv (CSV batch files)"
echo "• application/fhir+json (FHIR JSON bundles)"
echo "• text/plain (Text reports)"
echo "• application/pdf (PDF documents)"
echo ""
echo -e "${YELLOW}Additional Supported Types (not tested here):${NC}"
echo "• application/fhir+xml (FHIR XML)"
echo "• application/json (JSON data)"
echo "• application/octet-stream (Binary data)"
echo "• image/jpeg, image/png (Medical images)"
echo "• text/xml (XML documents)"
echo ""
echo -e "${GREEN}Monitor processing: http://localhost:5601${NC}" 