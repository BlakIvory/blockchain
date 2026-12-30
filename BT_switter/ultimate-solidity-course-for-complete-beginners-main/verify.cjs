const fs = require('fs');
const path = require('path');
const solc = require('solc');
const files = fs.readdirSync('Exercises').filter(f => f.endsWith('.sol')).sort();
let failed = false;
for (const file of files) {
  const input = {
    language: 'Solidity',
    sources: {[file]: {content: fs.readFileSync(path.join('Exercises', file), 'utf8')}},
    settings: {outputSelection: {'*': {'*': ['abi', 'evm.bytecode.object']}}}
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), {import: name => {
    try { return {contents: fs.readFileSync(require.resolve(name), 'utf8')}; }
    catch { return {error: 'Import not found: ' + name}; }
  }}));
  const errors = (output.errors || []).filter(e => e.severity === 'error');
  if (errors.length) { failed = true; console.error('FAIL', file, errors.map(e => e.formattedMessage).join('\n')); }
  else console.log('OK', file);
}
if (failed) process.exitCode = 1;
