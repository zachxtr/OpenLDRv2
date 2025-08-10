const vm = require('vm');

const simplePlugin = `
function validate(data) {
  return data && typeof data === 'object';
}

function convert(data) {
  return { ...data, processed: true };
}

module.exports = { validate, convert };
`;

const wrappedScript = `
(function() {
  var module = { exports: {} };
  ${simplePlugin}
  return module.exports;
})();
`;

function benchmarkThisContext(iterations = 1000) {
  const start = process.hrtime.bigint();
  
  for (let i = 0; i < iterations; i++) {
    const script = new vm.Script(wrappedScript);
    const pluginFunctions = script.runInThisContext({});
    pluginFunctions.validate({ test: true });
    pluginFunctions.convert({ test: true });
  }
  
  const end = process.hrtime.bigint();
  return Number(end - start) / 1000000; // Convert to milliseconds
}

function benchmarkNewContext(iterations = 1000) {
  const start = process.hrtime.bigint();
  
  for (let i = 0; i < iterations; i++) {
    const context = {
      JSON: JSON,
      Object: Object,
      // Minimal context for this test
    };
    
    const script = new vm.Script(wrappedScript);
    const pluginFunctions = script.runInNewContext(context);
    pluginFunctions.validate({ test: true });
    pluginFunctions.convert({ test: true });
  }
  
  const end = process.hrtime.bigint();
  return Number(end - start) / 1000000; // Convert to milliseconds
}

function runBenchmarks() {
  console.log('🔬 Performance Benchmark: runInThisContext() vs runInNewContext()');
  console.log('='.repeat(65));
  
  const iterations = 1000;
  
  console.log(`Running ${iterations} plugin executions...`);
  
  const thisContextTime = benchmarkThisContext(iterations);
  const newContextTime = benchmarkNewContext(iterations);
  
  console.log(`\n📊 Results:`);
  console.log(`runInThisContext():  ${thisContextTime.toFixed(2)}ms`);
  console.log(`runInNewContext():   ${newContextTime.toFixed(2)}ms`);
  console.log(`Overhead:            ${(newContextTime / thisContextTime).toFixed(1)}x slower`);
  
  console.log(`\n💡 Per-execution averages:`);
  console.log(`runInThisContext():  ${(thisContextTime / iterations).toFixed(3)}ms per execution`);
  console.log(`runInNewContext():   ${(newContextTime / iterations).toFixed(3)}ms per execution`);
}

if (require.main === module) {
  runBenchmarks();
}

module.exports = { runBenchmarks }; 