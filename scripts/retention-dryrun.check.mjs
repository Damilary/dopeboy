import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSyntheticReport } from './retention-dryrun.mjs';
const runner = fileURLToPath(new URL('./retention-dryrun.mjs', import.meta.url));
const now = '2026-10-28T00:00:00.000Z';
const dependencies = {hold:false,dispute:false,linkedTransaction:false,linkedRequest:false,financialEvidence:false,replayEvidence:false,supportEvidence:false};
const record = (recordClass, extra={}) => ({recordClass,policyRevision:11,dependencies,lastActivityAt:'2026-09-28T00:00:00.000Z',...extra});
const payload = records => ({mode:'synthetic',referenceTime:now,records});
const run = (input, args=[]) => spawnSync(process.execPath, [runner,...args], {input,encoding:'utf8',maxBuffer:2*1024*1024});
const rejected = input => {const p=run(typeof input === 'string' ? input : JSON.stringify(input)); assert.equal(p.status,1); assert.equal(p.stdout,''); assert.ok(p.stderr.endsWith('Invalid synthetic input or arguments\n')); assert.equal(p.stderr.includes('secret'),false); assert.equal(p.stderr.includes('private-marker'),false);};
test('pure report uses evaluator', () => assert.equal(createSyntheticReport(payload([record('RT01')])).rows[0].decision,'removal_candidate'));
test('synthetic process reports approved subsets and independent RT03 clocks', () => {const p=run(JSON.stringify(payload([record('RT01'),record('RT02'),record('RT03',{requestState:'closed',closedAt:'2026-07-30T00:00:00.000Z'}),record('RT07',{accepted:false,closureBasisResolved:true,closedAt:'2026-07-30T00:00:00.000Z'})]))); assert.equal(p.status,0); const out=JSON.parse(p.stdout); assert.equal(out.mode,'synthetic'); assert.equal(out.advisory,true); assert.equal(out.actionAuthorization,'NONE'); assert.deepEqual(out.rows.map(x=>x.decision),['removal_candidate','removal_candidate','minimization_review','removal_candidate']); assert.deepEqual(out.rows[2].candidates,['archive_candidate','minimization_review']); assert.deepEqual(out.rows.map(x=>x.index),[0,1,2,3]); assert.equal(out.counts.removal_candidate,3); assert.equal(out.counts.minimization_review,1); assert.deepEqual(out.candidateCounts,{removal_candidate:3,archive_candidate:1,minimization_review:1}); });
test('unapproved class pending and absent or held dependencies preserve', () => {const out=createSyntheticReport(payload([record('RT14'),{recordClass:'RT01',policyRevision:11,lastActivityAt:'2026-09-28T00:00:00.000Z'},record('RT01',{dependencies:{...dependencies,hold:true}})])); assert.deepEqual(out.rows.map(x=>x.decision),['policy_pending','preserve','preserve']); assert.deepEqual(out.rows.map(x=>x.candidates),[[],[],[]]); assert.deepEqual(out.candidateCounts,{removal_candidate:0,archive_candidate:0,minimization_review:0}); });
test('missing or wrong revision preserves',()=> { for(const revision of [undefined,10]) {const x=record('RT01'); if(revision===undefined) delete x.policyRevision; else x.policyRevision=revision; assert.equal(createSyntheticReport(payload([x])).rows[0].decision,'preserve');} });
test('help succeeds without input',()=>{const p=run('', ['--help']); assert.equal(p.status,0); assert.match(p.stdout,/Usage/);});
test('invalid arguments are generic',()=>rejectedArgs());
function rejectedArgs(){const p=run('', ['--bad']); assert.equal(p.status,1); assert.ok(p.stderr.endsWith('Invalid synthetic input or arguments\n')); assert.equal(p.stderr.includes('secret'),false); assert.equal(p.stderr.includes('private-marker'),false);}
test('malformed input generic without raw echo',()=>rejected('{"private-marker":'));
test('over 1 MiB rejected',()=>rejected(' '.repeat(1024*1024+1)));
test('more than 1000 records rejected',()=>rejected(payload(Array.from({length:1001},()=>record('RT01')))));
test('non synthetic rejected',()=>rejected({...payload([]),mode:'live'}));
test('extra top key with PII rejected without echo',()=>rejected({...payload([]),email:'secret@example.test'}));
test('extra record PII rejected without echo',()=>rejected(payload([record('RT01',{email:'secret@example.test'})])));
test('unknown dependency rejected',()=>rejected(payload([record('RT01',{dependencies:{...dependencies,other:'secret'}})])));
test('unknown record class rejected',()=>rejected(payload([record('secret')])));
test('unknown state rejected',()=>rejected(payload([record('RT03',{requestState:'secret'})])));
test('noncanonical timestamp rejected',()=>rejected(payload([record('RT01',{lastActivityAt:'2026-09-28'})])));
test('invalid clock rejected',()=>rejected({...payload([]),referenceTime:'2026-02-30T00:00:00.000Z'}));
for (const [key,value] of [['policyRevision','11'],['accepted','false'],['closureBasisResolved',1],['dependencies',[]],['dependencies',{hold:'false'}],['lastActivityAt',null]]) test(`type confusion ${key} rejected`,()=>rejected(payload([record('RT01',{[key]:value})])));
for (const value of [null,[],{},'secret',4]) test(`bad record shape ${JSON.stringify(value)} rejected`,()=>rejected(payload([value])));
test('missing top field rejected',()=>rejected({mode:'synthetic',records:[]}));
test('empty list valid',()=>assert.equal(createSyntheticReport(payload([])).rows.length,0));


test('import guard does not consume stdin or produce CLI output', () => { const p=spawnSync(process.execPath,['--input-type=module','-e',`await import(${JSON.stringify(new URL('./retention-dryrun.mjs', import.meta.url).href)})`],{input:'invalid synthetic payload',encoding:'utf8'}); assert.equal(p.status,0); assert.equal(p.stdout,''); assert.equal(p.stderr.includes('Invalid synthetic input'),false); });
