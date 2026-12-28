import { pathToFileURL } from 'node:url';
import { evaluateRetention, RECORD_CLASSES } from '../src/lib/commerce/retention-policy.ts';

const MAX_BYTES = 1024 * 1024;
const topKeys = new Set(['mode', 'referenceTime', 'records']);
const recordKeys = new Set(['recordClass', 'policyRevision', 'lastActivityAt', 'closedAt', 'requestState', 'accepted', 'closureBasisResolved', 'dependencies']);
const dependencyKeys = new Set(['hold', 'dispute', 'linkedTransaction', 'linkedRequest', 'financialEvidence', 'replayEvidence', 'supportEvidence']);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const onlyKeys = (value, keys) => Object.keys(value).every(key => keys.has(key));
const utc = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value;
};
function validRecord(record) {
  if (!object(record) || !onlyKeys(record, recordKeys) || !RECORD_CLASSES.includes(record.recordClass)) return false;
  if ('policyRevision' in record && (!Number.isSafeInteger(record.policyRevision) || record.policyRevision < 0)) return false;
  for (const key of ['lastActivityAt', 'closedAt']) if (key in record && !utc(record[key])) return false;
  if ('requestState' in record && !['open', 'closed'].includes(record.requestState)) return false;
  for (const key of ['accepted', 'closureBasisResolved']) if (key in record && typeof record[key] !== 'boolean') return false;
  if ('dependencies' in record && (!object(record.dependencies) || !onlyKeys(record.dependencies, dependencyKeys) || Object.values(record.dependencies).some(value => typeof value !== 'boolean'))) return false;
  return true;
}
export function createSyntheticReport(input) {
  if (!object(input) || !onlyKeys(input, topKeys) || Object.keys(input).length !== 3 || input.mode !== 'synthetic' || !utc(input.referenceTime) || !Array.isArray(input.records) || input.records.length > 1000 || !input.records.every(validRecord)) throw new Error('Invalid input');
  const rows = input.records.map((record, index) => ({ index, ...evaluateRetention(record, input.referenceTime) }));
  const counts = { preserve: 0, policy_pending: 0, removal_candidate: 0, archive_candidate: 0, minimization_review: 0 };
  // counts summarize primary decisions; candidateCounts count each independently eligible candidate.
  const candidateCounts = { removal_candidate: 0, archive_candidate: 0, minimization_review: 0 };
  for (const row of rows) {
    counts[row.decision]++;
    for (const candidate of row.candidates) candidateCounts[candidate]++;
  }
  return { mode: 'synthetic', advisory: true, actionAuthorization: 'NONE', counts, candidateCounts, rows };
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') { process.stdout.write('Usage: node scripts/retention-dryrun.mjs < synthetic.json\n'); return; }
  if (args.length) throw new Error('Invalid arguments');
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('Input too large');
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  process.stdout.write(JSON.stringify(createSyntheticReport(input)) + '\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { process.stderr.write('Invalid synthetic input or arguments\n'); process.exitCode = 1; });
}
