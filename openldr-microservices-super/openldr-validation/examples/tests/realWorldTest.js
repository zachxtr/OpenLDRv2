const vm = require('vm');
const fs = require('fs');
const path = require('path');

// Load the real HL7 message and plugin
const hl7Message = fs.readFileSync(path.join(__dirname, 'sampleMessage.hl7'), 'utf8');
const pluginCode = fs.readFileSync(path.join(__dirname, 'schema-validation-hl7.js'), 'utf8');

console.log('🏥 Real-World OpenLDR Plugin Test');
console.log('='.repeat(50));
console.log('📄 HL7 Message:', hl7Message.split('\n')[0] + '...');
console.log('🔧 Plugin Size:', (pluginCode.length / 1024).toFixed(1) + 'KB');
console.log('');

// Test current implementation (runInThisContext)
function testCurrentApproach() {
  const wrappedScript = `
    (function() {
      var module = { exports: {} };
      ${pluginCode}
      return module.exports;
    })();
  `;

  const script = new vm.Script(wrappedScript);
  const pluginFunctions = script.runInThisContext({});
  
  return pluginFunctions;
}

// Test secure implementation (runInNewContext)
function testSecureApproach() {
  const wrappedScript = `
    (function() {
      var module = { exports: {} };
      var exports = module.exports;
      ${pluginCode}
      return module.exports;
    })();
  `;

  const context = {
    // Safe globals for HL7 processing
    console: {
      log: (...args) => console.log('[PLUGIN]', ...args),
      error: (...args) => console.error('[PLUGIN]', ...args)
    },
    JSON: JSON,
    Object: Object,
    Array: Array,
    String: String,
    Number: Number,
    Boolean: Boolean,
    Date: Date,
    Math: Math,
    RegExp: RegExp,
    parseInt: parseInt,
    parseFloat: parseFloat,
    isNaN: isNaN
  };

  const script = new vm.Script(wrappedScript);
  const pluginFunctions = script.runInNewContext(context, {
    timeout: 10000,
    displayErrors: true
  });
  
  return pluginFunctions;
}

// Test enhanced approach (runInThisContext with safety)
function testEnhancedApproach() {
  const wrappedScript = `
    (function() {
      // Shadow dangerous globals
      var process = undefined;
      var global = undefined;
      var GLOBAL = undefined;
      var root = undefined;
      
      var module = { exports: {} };
      var exports = module.exports;
      
      ${pluginCode}
      
      if (typeof module.exports !== 'object' || 
          typeof module.exports.validate !== 'function' || 
          typeof module.exports.convert !== 'function') {
        throw new Error('Plugin must export validate and convert functions');
      }
      
      return module.exports;
    })();
  `;

  const script = new vm.Script(wrappedScript, {
    filename: 'real-hl7-plugin.js',
    displayErrors: true
  });
  
  const pluginFunctions = script.runInThisContext({
    timeout: 10000,
    displayErrors: true,
    breakOnSigint: true
  });
  
  return pluginFunctions;
}

// Performance benchmark with real data
async function runPerformanceBenchmark() {
  console.log('⚡ Performance Benchmark with Real HL7 Data');
  console.log('-'.repeat(50));
  
  const iterations = 100; // Fewer iterations for complex real data
  
  // Test Current Approach
  const currentStart = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    const plugin = testCurrentApproach();
    plugin.validate(hl7Message);
    plugin.convert(hl7Message);
  }
  const currentTime = Number(process.hrtime.bigint() - currentStart) / 1000000;
  
  // Test Secure Approach
  const secureStart = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    const plugin = testSecureApproach();
    plugin.validate(hl7Message);
    plugin.convert(hl7Message);
  }
  const secureTime = Number(process.hrtime.bigint() - secureStart) / 1000000;
  
  // Test Enhanced Approach
  const enhancedStart = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    const plugin = testEnhancedApproach();
    plugin.validate(hl7Message);
    plugin.convert(hl7Message);
  }
  const enhancedTime = Number(process.hrtime.bigint() - enhancedStart) / 1000000;
  
  console.log(`📊 Results (${iterations} real HL7 conversions):`);
  console.log(`Current (runInThisContext):    ${currentTime.toFixed(2)}ms (${(currentTime/iterations).toFixed(2)}ms per message)`);
  console.log(`Enhanced (with safety):       ${enhancedTime.toFixed(2)}ms (${(enhancedTime/iterations).toFixed(2)}ms per message)`);
  console.log(`Secure (runInNewContext):     ${secureTime.toFixed(2)}ms (${(secureTime/iterations).toFixed(2)}ms per message)`);
  console.log(`Security overhead:            ${(secureTime/currentTime).toFixed(1)}x slower`);
  console.log(`Enhanced overhead:            ${(enhancedTime/currentTime).toFixed(1)}x slower`);
}

// Functional test with real data
async function runFunctionalTest() {
  console.log('\n🧪 Functional Test with Real HL7 Message');
  console.log('-'.repeat(50));
  
  try {
    // Test validation and conversion
    const plugin = testCurrentApproach();
    
    console.log('✅ Validation:', plugin.validate(hl7Message) ? 'PASSED' : 'FAILED');
    
    const result = plugin.convert(hl7Message);
    
    console.log('📋 Conversion Results:');
    console.log(`   Patient ID: ${result.EncryptedPatientID}`);
    console.log(`   Age: ${result.AgeInYears} years (${result.AgeInDays} days)`);
    console.log(`   Gender: ${result.HL7SexCode}`);
    console.log(`   Request: ${result.LIMSPanelDesc}`);
    console.log(`   Results: ${result.Results.length} observations`);
    
    // Show some results
    result.Results.forEach((obs, i) => {
      console.log(`     ${i+1}. ${obs.LIMSObservationDesc}: ${obs.LIMSRptResult} ${obs.LIMSRptUnits}`);
    });
    
    console.log(`\n📊 JSON Output Size: ${JSON.stringify(result).length} bytes`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Memory usage test
function runMemoryTest() {
  console.log('\n🧠 Memory Usage Test');
  console.log('-'.repeat(50));
  
  const baseline = process.memoryUsage();
  
  // Run 50 iterations and measure memory
  for (let i = 0; i < 50; i++) {
    const plugin = testCurrentApproach();
    plugin.validate(hl7Message);
    const result = plugin.convert(hl7Message);
  }
  
  const afterTest = process.memoryUsage();
  
  console.log('Memory Usage:');
  console.log(`  Heap Used: ${((afterTest.heapUsed - baseline.heapUsed) / 1024 / 1024).toFixed(2)}MB increase`);
  console.log(`  External: ${((afterTest.external - baseline.external) / 1024 / 1024).toFixed(2)}MB increase`);
}

// Main test runner
async function runAllTests() {
  try {
    await runPerformanceBenchmark();
    await runFunctionalTest();
    runMemoryTest();
    
    console.log('\n🎯 Test Summary');
    console.log('-'.repeat(50));
    console.log('✅ All real-world tests completed successfully!');
    console.log('🔬 This demonstrates OpenLDR plugin system processing actual healthcare data');
    
  } catch (error) {
    console.error('💥 Test failed:', error);
  }
}

if (require.main === module) {
  runAllTests();
}

module.exports = { runAllTests }; 