# OCL Bulk Import Examples

This folder contains example files for testing the OpenLDR Terminology Mapping Service with Open Concept Lab (OCL).

The concept of bulk import is covered by OpenHIE here: [OpenHIE Technical Showcase for OCL](https://www.youtube.com/watch?v=J-b28DnP1Rs)

## Files

### `ocl-bulk-import-zlab-concepts.json`
First step: Organization, Source, and Concepts only. This file creates:

- **ZLAB Organization**: Medical terminology organization for USA healthcare
- **OpenLDR Source**: Source containing medical concepts  
- **8 Concepts**: Medical concepts with names, descriptions, and metadata

### `ocl-bulk-import-zlab-mappings.json`
Second step: Mappings only. This file creates:

- **18 Mappings**: Mappings to LOINC, SNOMED-CT, and UCUM standards using full concept URLs

**Note**: This two-step approach is recommended for OCL bulk imports to ensure concepts are created before mappings reference them.

## How to Use

### Step 1: Upload Concepts

1. Go to [OCL TermBrowser](https://app.openconceptlab.org/)
2. Login to your account
3. Navigate to **Bulk Import** (App menu → Bulk Import)
4. Choose **"Upload File"** mode
5. Select `ocl-bulk-import-zlab-concepts.json`
6. Set options:
   - **Update Existing**: Checked (to update if concepts exist)
   - **Queue ID**: Leave empty (or create a custom queue)
7. Click **Submit**
8. Wait for the import to complete

### Step 2: Upload Mappings

1. After the concepts import completes successfully, go back to **Bulk Import**
2. Choose **"Upload File"** mode
3. Select `ocl-bulk-import-zlab-mappings.json`
4. Set options:
   - **Update Existing**: Checked (to update if mappings exist)
   - **Queue ID**: Leave empty (or create a custom queue)
5. Click **Submit**

### Step 3: Test the Terminology Mapping Service

After both imports complete, test your service:

```bash
# Generate full terminology mapping
curl -X POST http://localhost:3007/terminology/generate \
  -H "Content-Type: application/json" \
  -d '{
    "orgId": "ZLAB",
    "sourceId": "OpenLDR",
    "limit": 1000
  }'
```

### Step 4: Expected Results

The service should return concepts and mappings that match the structure in your `terminology-mapping.json` file, including:

- **ZLB_MALARIA_001**: Malaria P.falciparum Test
- **ZLB_TEMP_HIGH**: Body Temperature  
- **ZLB_PARASITES**: Parasites Seen
- **ZLB_DRUG_RESIST**: Drug Resistance
- **ZLB_PARASITE_COUNT**: Parasite Count
- **ZLB_TREATMENT**: Recommended Treatment
- **ZLB_RESIST_CHLORO**: Chloroquine Resistance
- **ZLB_TREAT_ARTE**: Artemether-Lumefantrine

The response will have the optimized structure with concept codes as keys:

```json
{
  "success": true,
  "message": "Generated terminology mapping with 8 concepts and 18 mappings",
  "pluginFile": {
    "lastSync": "2024-12-01T10:30:00.000Z",
    "oclAPIUrl": "https://api.openconceptlab.org",
    "organization": "ZLAB",
    "source": "OpenLDR",
    "auth": { "type": "none" },
    "concepts": {
      "ZLB_MALARIA_001": {
        "concept": {
          "code": "ZLB_MALARIA_001",
          "name": "Malaria P.falciparum Test",
          "sourceUrl": "/orgs/ZLAB/sources/OpenLDR/concepts/ZLB_MALARIA_001/"
        },
        "mappings": [
          {
            "relationship": "SAME_AS",
            "externalId": "...",
            "toConceptCode": "664-3",
            "toConceptName": "Plasmodium falciparum [Presence] in Blood by Light microscopy",
            "toSourceName": "LOINC",
            "toSourceOwner": "Regenstrief"
          }
        ]
      }
    }
  }
}
```

## Notes

- **Full URLs**: Mappings use complete URLs to reference concepts (e.g., `https://api.openconceptlab.org/orgs/ZLAB/sources/OpenLDR/concepts/ZLB_MALARIA_001/`)
- **External references**: Mappings link to standard terminologies like LOINC, SNOMED-CT, and UCUM
- **Import order**: Always import concepts first, then mappings
- **Concept prefix**: All concepts use `ZLB_` prefix for ZLAB organization consistency
