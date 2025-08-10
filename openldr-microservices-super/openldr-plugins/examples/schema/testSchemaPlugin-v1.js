// async function init() {
//   console.log('Plugin initialized');
//   return 'This is what the init function returned'
// }
//
// async function validate(input) {
//   console.log('Schema validator called!');
//
//   return input['resourceType'];
// }
//
// async function transform(input) {
//   console.log('Schema transform called!');
//   input['resourceType'] = 'How are you?';
//   return input;
// }

function validate(fhirData) {
  const errors = [];

  // Check basic structure
  if (!fhirData || typeof fhirData !== 'object') {
    errors.push('Input must be a valid JSON object');
    return { valid: false, errors };
  }

  // Required fields
  if (fhirData.resourceType !== 'ServiceRequest') {
    errors.push('resourceType must be "ServiceRequest"');
  }
  if (!fhirData.id) {
    errors.push('id is required');
  }
  if (!fhirData.status) {
    errors.push('status is required');
  }
  if (!fhirData.code || !fhirData.code.coding || !fhirData.code.coding[0]) {
    errors.push('code.coding[0] is required');
  }
  if (!fhirData.subject || !fhirData.subject.reference) {
    errors.push('subject.reference is required');
  }

  // Optional but expected fields with warnings
  if (!fhirData.identifier || !fhirData.identifier[0]?.value) {
    errors.push('Warning: identifier[0].value is recommended for tracking');
  }
  if (!fhirData.specimen || !fhirData.specimen[0]?.reference) {
    errors.push('Warning: specimen[0].reference is recommended');
  }

  return {
    valid: errors.length === 0 || errors.every(e => e.startsWith('Warning')),
    errors
  };
}

function convert(fhirData) {
  // const { valid, errors } = validateServiceRequest(fhirData);
  // if (!valid) {
  //   throw new Error(`Validation failed: ${errors.join(', ')}`);
  // }

  // Helper to resolve contained resources by reference
  const resolveContained = (ref) => {
    if (!ref.startsWith('#')) return null;
    const id = ref.substring(1);
    return fhirData.contained?.find(r => r.id === id) || null;
  };

  // Extract specimen data
  const specimenRef = fhirData.specimen?.[0]?.reference;
  const specimen = specimenRef ? resolveContained(specimenRef) : null;

  // Extract fasting status from contained Observation
  const fastingObs = fhirData.contained?.find(r => r.resourceType === 'Observation' && r.id === 'fasting');

  return {
    recordType: 'LabOrder',
    orderId: fhirData.id,
    externalOrderId: fhirData.identifier?.[0]?.value || null,
    status: fhirData.status,
    test: {
      codeSystem: fhirData.code.coding[0].system,
      code: fhirData.code.coding[0].code,
      description: fhirData.code.text || fhirData.code.coding[0].display || null
    },
    patientId: fhirData.subject.reference,
    orderedDate: fhirData.occurrenceDateTime || null,
    requesterId: fhirData.requester?.reference || null,
    performerId: fhirData.performer?.[0]?.reference || null,
    reason: fhirData.reasonCode?.[0]?.coding?.[0] ? {
      codeSystem: fhirData.reasonCode[0].coding[0].system,
      code: fhirData.reasonCode[0].coding[0].code,
      description: fhirData.reasonCode[0].coding[0].display || null
    } : null,
    specimen: specimen ? {
      id: specimen.identifier?.[0]?.value || null,
      typeCodeSystem: specimen.type?.coding?.[0]?.system || null,
      typeCode: specimen.type?.coding?.[0]?.code || null,
      typeDescription: specimen.type?.coding?.[0]?.display || null,
      collectionDate: specimen.collection?.collectedDateTime || null
    } : null,
    fastingStatus: fastingObs ? {
      codeSystem: fastingObs.code.coding[0].system,
      code: fastingObs.code.coding[0].code,
      value: fastingObs.valueCodeableConcept?.coding?.[0]?.display || null
    } : null,
    notes: fhirData.note?.[0]?.text || null
  };
}

// Export the plugin functions
module.exports = {
  validate,
  convert
};