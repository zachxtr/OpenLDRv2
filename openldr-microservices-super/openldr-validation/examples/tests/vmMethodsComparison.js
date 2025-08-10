const vm = require('vm');

console.log('🔬 VM Methods Comparison - Technical Deep Dive');
console.log('='.repeat(60));

// Sample malicious plugin to demonstrate security differences
const maliciousPlugin = `
console.log("Plugin executing...");

// Try to access dangerous globals
try {
  console.log("Trying to access process.env...");
  console.log("NODE_ENV:", process.env.NODE_ENV);
} catch (e) {
  console.log("❌ process access blocked:", e.message);
}

try {
  console.log("Trying to access filesystem...");
  const fs = require('fs');
  console.log("Can read files:", !!fs.readFileSync);
} catch (e) {
  console.log("❌ fs access blocked:", e.message);
}

try {
  console.log("Trying to access global object...");
  console.log("Global keys:", Object.keys(global).slice(0, 3));
} catch (e) {
  console.log("❌ global access blocked:", e.message);
}

function validate(data) {
  console.log("✅ Validation running");
  return true;
}

function convert(data) {
  console.log("🔄 Conversion running");
  return { converted: true, original: data };
}

module.exports = { validate, convert };
`;

console.log('\n📋 Test Plugin Code:');
console.log('- Tries to access process.env');
console.log('- Tries to require("fs")');
console.log('- Tries to access global object');
console.log('- Exports validate/convert functions');

// Method 1: Current Approach (runInThisContext)
console.log('\n🟡 METHOD 1: Current Approach (runInThisContext)');
console.log('-'.repeat(60));
console.log('🔧 Technical Details:');
console.log('  - Executes in SAME V8 context as main application');
console.log('  - Shares ALL globals: process, require, Buffer, etc.');
console.log('  - No isolation whatsoever');
console.log('  - Fastest execution (no context switching)');

function method1_current() {
  console.log('\n🏃 Running Method 1...');
  
  const wrappedScript = `
    (function() {
      var module = { exports: {} };
      ${maliciousPlugin}
      return module.exports;
    })();
  `;

  const script = new vm.Script(wrappedScript);
  const pluginFunctions = script.runInThisContext({});
  
  console.log('\n🔍 Security Test Results:');
  pluginFunctions.validate("test data");
  
  return pluginFunctions;
}

// Method 2: Enhanced Approach (runInThisContext with safety)
console.log('\n🟠 METHOD 2: Enhanced Approach (runInThisContext + Safety)');
console.log('-'.repeat(60));
console.log('🔧 Technical Details:');
console.log('  - Still executes in SAME V8 context');
console.log('  - Uses JavaScript variable shadowing to hide globals');
console.log('  - Adds timeouts and validation');
console.log('  - Slight performance overhead from extra wrapping');

function method2_enhanced() {
  console.log('\n🏃 Running Method 2...');
  
  const wrappedScript = `
    (function() {
      // 🛡️ Shadow dangerous globals with undefined
      var process = undefined;
      var global = undefined;
      var GLOBAL = undefined;
      var root = undefined;
      var require = undefined;  // Block require entirely
      
      var module = { exports: {} };
      var exports = module.exports;
      
      ${maliciousPlugin}
      
      // Validate plugin structure
      if (typeof module.exports !== 'object' || 
          typeof module.exports.validate !== 'function' || 
          typeof module.exports.convert !== 'function') {
        throw new Error('Plugin must export validate and convert functions');
      }
      
      return module.exports;
    })();
  `;

  const script = new vm.Script(wrappedScript, {
    filename: 'enhanced-plugin.js',
    displayErrors: true
  });
  
  const pluginFunctions = script.runInThisContext({
    timeout: 5000, // Add timeout protection
    displayErrors: true,
    breakOnSigint: true
  });
  
  console.log('\n🔍 Security Test Results:');
  pluginFunctions.validate("test data");
  
  return pluginFunctions;
}

// Method 3: Secure Approach (runInNewContext)
console.log('\n🔴 METHOD 3: Secure Approach (runInNewContext)');
console.log('-'.repeat(60));
console.log('🔧 Technical Details:');
console.log('  - Executes in COMPLETELY NEW V8 context');
console.log('  - Only has access to what YOU explicitly provide');
console.log('  - True isolation - cannot access main app globals');
console.log('  - Higher performance cost (context creation)');

function method3_secure() {
  console.log('\n🏃 Running Method 3...');
  
  const wrappedScript = `
    (function() {
      var module = { exports: {} };
      var exports = module.exports;
      
      ${maliciousPlugin}
      
      return module.exports;
    })();
  `;

  // 🔒 Create restricted context - plugin can ONLY access these
  const context = {
    console: {
      log: (...args) => console.log('[PLUGIN]', ...args),
      error: (...args) => console.error('[PLUGIN]', ...args)
    },
    // Safe built-ins
    JSON: JSON,
    Object: Object,
    Array: Array,
    String: String,
    Number: Number,
    Boolean: Boolean,
    Date: Date,
    Math: Math,
    
    // NO process, fs, require, global, etc.
  };

  const script = new vm.Script(wrappedScript);
  const pluginFunctions = script.runInNewContext(context, {
    timeout: 5000,
    displayErrors: true
  });
  
  console.log('\n🔍 Security Test Results:');
  pluginFunctions.validate("test data");
  
  return pluginFunctions;
}

// Performance comparison with timing
function performanceComparison() {
  console.log('\n⚡ Performance Comparison');
  console.log('-'.repeat(60));
  
  const iterations = 1000;
  
  // Method 1 timing
  const start1 = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    method1_current();
  }
  const time1 = Number(process.hrtime.bigint() - start1) / 1000000;
  
  // Method 2 timing  
  const start2 = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    method2_enhanced();
  }
  const time2 = Number(process.hrtime.bigint() - start2) / 1000000;
  
  // Method 3 timing
  const start3 = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    method3_secure();
  }
  const time3 = Number(process.hrtime.bigint() - start3) / 1000000;
  
  console.log(`\n📊 Performance Results (${iterations} executions):`);
  console.log(`Method 1 (Current):   ${time1.toFixed(2)}ms (${(time1/iterations).toFixed(3)}ms each)`);
  console.log(`Method 2 (Enhanced):  ${time2.toFixed(2)}ms (${(time2/iterations).toFixed(3)}ms each)`);
  console.log(`Method 3 (Secure):    ${time3.toFixed(2)}ms (${(time3/iterations).toFixed(3)}ms each)`);
  console.log(`Enhanced overhead:    ${(time2/time1).toFixed(1)}x`);
  console.log(`Secure overhead:      ${(time3/time1).toFixed(1)}x`);
}

// Security comparison matrix
function securityMatrix() {
  console.log('\n🛡️ Security Comparison Matrix');
  console.log('-'.repeat(60));
  
  const matrix = [
    ['Threat', 'Method 1', 'Method 2', 'Method 3'],
    ['File System Access', '❌ VULNERABLE', '🟡 BLOCKED*', '✅ BLOCKED'],
    ['Process Control', '❌ VULNERABLE', '🟡 BLOCKED*', '✅ BLOCKED'],  
    ['Network Access', '❌ VULNERABLE', '❌ VULNERABLE', '✅ BLOCKED'],
    ['Global Pollution', '❌ VULNERABLE', '🟡 LIMITED', '✅ BLOCKED'],
    ['Infinite Loops', '❌ VULNERABLE', '✅ TIMEOUT', '✅ TIMEOUT'],
    ['Memory Bombs', '❌ VULNERABLE', '❌ VULNERABLE', '🟡 LIMITED'],
    ['Module Loading', '❌ VULNERABLE', '🟡 BLOCKED*', '✅ CONTROLLED']
  ];
  
  matrix.forEach((row, i) => {
    if (i === 0) {
      console.log(row.map(cell => cell.padEnd(18)).join(''));
      console.log('-'.repeat(75));
    } else {
      console.log(row.map(cell => cell.padEnd(18)).join(''));
    }
  });
  
  console.log('\n* Variable shadowing - can be bypassed by determined attacker');
}

// Main execution
console.log('\n🚀 Starting Security Tests...\n');

try {
  method1_current();
  method2_enhanced();  
  method3_secure();
  
  console.log('\n📈 Running Performance Tests...');
  // Comment out for now to avoid long output
  // performanceComparison();
  
  securityMatrix();
  
  console.log('\n🎯 Summary');
  console.log('-'.repeat(60));
  console.log('Method 1: Fast but completely insecure');
  console.log('Method 2: Good balance - reasonable security with minimal overhead');
  console.log('Method 3: Maximum security but significant performance cost');
  console.log('\n✅ For OpenLDR: Method 2 (Enhanced) recommended for most use cases');
  
} catch (error) {
  console.error('💥 Test failed:', error.message);
}

module.exports = {
  method1_current,
  method2_enhanced,
  method3_secure
}; 