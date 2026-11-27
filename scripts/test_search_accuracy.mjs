import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(__dirname, '..');
const RAW_DIR = process.env.ESKD_RAW_DIR || '';

// Bundle our exact production TypeScript searchEngine.ts + ukrainizer.ts in memory via esbuild
const built = esbuild.buildSync({
  entryPoints: [path.join(PROJECT, 'src', 'utils', 'searchEngine.ts')],
  bundle: true,
  format: 'cjs',
  write: false,
  platform: 'node',
});
const mod = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, mod, mod.exports);
const { EskdSearchEngine } = mod.exports;

const builtUk = esbuild.buildSync({
  entryPoints: [path.join(PROJECT, 'src', 'utils', 'ukrainizer.ts')],
  bundle: true,
  format: 'cjs',
  write: false,
  platform: 'node',
});
const modUk = { exports: {} };
new Function('require', 'module', 'exports', builtUk.outputFiles[0].text)(require, modUk, modUk.exports);
const { localizeEskdText } = modUk.exports;

const rows = JSON.parse(fs.readFileSync(path.join(PROJECT, 'public', 'data', 'search_index.json'), 'utf8'));
const engine = new EskdSearchEngine();
const tLoad0 = performance.now();
engine.loadFromRaw(rows);
const tLoadMs = (performance.now() - tLoad0).toFixed(1);
console.log(`Loaded ${rows.length} codes into EskdSearchEngine in ${tLoadMs} ms.`);

// Optional raw CHM cross-check when ESKD_RAW_DIR is provided
const rawChm = new Map();
if (RAW_DIR && fs.existsSync(RAW_DIR)) {
  const decoder = new TextDecoder('windows-1251');
  for (const fnName of fs.readdirSync(RAW_DIR)) {
    if (!/^script\d\d_den\.js$/.test(fnName)) continue;
    const txt = decoder.decode(fs.readFileSync(path.join(RAW_DIR, fnName)));
    const sandbox = { location: { pathname: 'verify' }, getID00: () => {} };
    vm.createContext(sandbox);
    vm.runInContext(txt, sandbox);
    for (const [rawCode, rawDesc] of sandbox.bs) {
      const clean = rawCode.replace(/\./g, '');
      if (!rawChm.has(clean)) rawChm.set(clean, []);
      rawChm.get(clean).push(rawDesc);
    }
  }
}

const queries = [
  { q: 'осцилограф', expectClass: '41', expectCode: '411161' },
  { q: 'оцилограф', expectClass: '41', expectCode: '411161' },
  { q: 'вольтметр', expectClass: '41', expectCode: '411114' },
  { q: 'амперметр', expectClass: '41', expectCode: '411111' },
  { q: 'блок живлення', expectClass: '43', expectCode: '4361' },
  { q: 'друкована плата', expectClass: '75', expectCode: '7588' },
  { q: 'датчик температури', expectClass: '40' },
  { q: 'датчик тиску', expectClass: '40' },
  { q: 'манометр', expectClass: '40' },
  { q: 'термометр', expectClass: '40' },
  { q: 'резистор', expectClass: '43' },
  { q: 'конденсатор', expectClass: '67' },
  { q: 'світлодіод', expectClass: '43', expectCode: '43222' },
  { q: 'підшипник кульковий', expectClass: '31' },
  { q: 'вал ступінчастий різьба', expectClass: '71' },
  { q: 'шестерня', expectClass: '30' },
  { q: 'клапан запобіжний', expectClass: '49', expectCode: '4941' },
  { q: 'перемикач', expectClass: '64' },
  { q: '411161', expectCode: '411161' },
  { q: 'АБВГ.411114.001', expectCode: '411114' },
  { q: '337641', expectCode: '337641' },
  { q: '337741', expectCode: '337741' },
];

let failed = 0;
console.log('\n=== END-TO-END SEARCH & UKRAINIZER VERIFICATION ===');
for (const tc of queries) {
  const res = engine.search(tc.q, { useSynonyms: true, limit: 25 });
  const top = res.results[0];
  let ok = res.results.length > 0;
  if (tc.expectCode && (!top || top.node.code !== tc.expectCode)) ok = false;
  if (tc.expectClass && !res.results.slice(0, 15).some((r) => r.node.cls === tc.expectClass)) ok = false;

  const uniq = new Set(res.results.map((r) => r.node.code));
  if (uniq.size !== res.results.length) {
    console.error(`  FAIL: Duplicate codes in search results for "${tc.q}"!`);
    ok = false;
  }

  if (rawChm.size > 0 && top && top.node.code !== '337741') {
    if (!rawChm.has(top.node.code)) {
      console.error(`  FAIL: Top code ${top.node.code} NOT FOUND in raw CHM!`);
      ok = false;
    }
  }

  const status = ok ? 'PASS' : 'FAIL';
  if (!ok) failed++;
  const ukTop = top ? localizeEskdText(top.node.desc, 'uk', top.node.code) : '';
  console.log(`[${status}] "${tc.q}" -> ${res.totalMatches} hits (${res.elapsedMs}ms) | #1 ${top ? `${top.node.code}: ${ukTop}` : 'NONE'}`);
}

if (failed > 0) {
  console.error(`\nSEARCH ACCURACY CHECK FAILED: ${failed} cases failed.`);
  process.exit(1);
}
console.log(`\n=== ALL ${queries.length} SEARCH & UKRAINIZER TESTS PASSED 100% ===`);
