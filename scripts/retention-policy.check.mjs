import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRetention, RECORD_CLASSES } from '../src/lib/commerce/retention-policy.ts';

const now = '2026-10-28T00:00:00.000Z';
const clear = Object.freeze({ hold: false, dispute: false, linkedTransaction: false, linkedRequest: false, financialEvidence: false, replayEvidence: false, supportEvidence: false });
const input = (recordClass, extra = {}) => ({ recordClass, policyRevision: 11, dependencies: clear, lastActivityAt: '2026-09-28T00:00:00.000Z', requestState: 'open', ...extra });
const evaluate = (x, clock = now) => evaluateRetention(x, clock);
for (const id of RECORD_CLASSES) test(`${id} is recognized`, () => assert.equal(evaluate(input(id)).recordClass, id));
for (const id of ['RT04','RT05','RT06','RT08','RT09','RT10','RT11','RT12','RT13','RT14']) test(`${id} period remains pending`, () => assert.equal(evaluate(input(id)).decision, 'policy_pending'));
for (const id of ['RT01','RT02']) {
  test(`${id} exact 30 days is a candidate`, () => assert.equal(evaluate(input(id)).decision, 'removal_candidate'));
  test(`${id} before 30 days preserves`, () => assert.equal(evaluate(input(id, {lastActivityAt:'2026-09-28T00:00:00.001Z'})).decision, 'preserve'));
}
test('RT03 archive is not cancellation or removal', () => assert.equal(evaluate(input('RT03')).decision, 'archive_candidate'));
test('RT03 before 30 days preserves', () => assert.equal(evaluate(input('RT03',{lastActivityAt:'2026-09-28T00:00:00.001Z'})).decision, 'preserve'));
test('RT03 exact 90 days after closure is review only', () => assert.equal(evaluate(input('RT03',{requestState:'closed',closedAt:'2026-07-30T00:00:00.000Z'})).decision, 'minimization_review'));
test('RT03 closed inactive 30 days before 90 is archive only', () => assert.deepEqual(evaluate(input('RT03',{requestState:'closed',closedAt:'2026-07-30T00:00:00.001Z'})).candidates, ['archive_candidate']));
const quote = extra => input('RT07', { accepted:false, closureBasisResolved:true, closedAt:'2026-07-30T00:00:00.000Z', ...extra });
test('RT07 exact 90 days unaccepted is candidate', () => assert.equal(evaluate(quote()).decision, 'removal_candidate'));
test('RT07 before 90 days preserves', () => assert.equal(evaluate(quote({closedAt:'2026-07-30T00:00:00.001Z'})).decision, 'preserve'));
test('accepted quote and acceptance evidence preserve', () => assert.equal(evaluate(quote({accepted:true})).reasonCodes[0], 'ACCEPTED_QUOTE_PRESERVED'));
test('unknown quote acceptance preserves', () => assert.equal(evaluate(quote({accepted:null})).decision, 'preserve'));
test('unresolved closure basis preserves', () => assert.equal(evaluate(quote({closureBasisResolved:false})).decision, 'preserve'));
for (const key of Object.keys(clear)) test(`${key} blocks candidate`, () => assert.equal(evaluate(input('RT01',{dependencies:{...clear,[key]:true}})).decision,'preserve'));
for (const key of Object.keys(clear)) test(`unknown ${key} blocks candidate`, () => { const d={...clear}; delete d[key]; assert.equal(evaluate(input('RT01',{dependencies:d})).reasonCodes[0],'UNKNOWN_DEPENDENCIES'); });
test('unknown class preserved without echoing data', () => assert.equal(evaluate(input('secret')).recordClass,'UNKNOWN'));
test('invalid clock preserves', () => assert.equal(evaluate(input('RT01'),'2026-10-28').decision,'preserve'));
test('wrong revision preserves', () => assert.equal(evaluate(input('RT01',{policyRevision:10})).decision,'preserve'));
for (const value of [undefined,null,'2026-09-28','2026-09-28T01:00:00+01:00','2026-02-30T00:00:00.000Z','2026-10-29T00:00:00.000Z']) test(`invalid or future timestamp ${String(value)} preserves`, () => assert.equal(evaluate(input('RT01',{lastActivityAt:value})).decision,'preserve'));
test('missing dependencies preserve', () => assert.equal(evaluate(input('RT01',{dependencies:null})).decision,'preserve'));
test('no mutation, raw data, or action authorization', () => { const x=Object.freeze(input('RT01',{privateText:'sensitive'})); const before=JSON.stringify(x); const out=evaluate(x); assert.equal(JSON.stringify(x),before); assert.equal(out.actionAuthorization,'NONE'); assert.equal(JSON.stringify(out).includes('sensitive'),false); assert.ok(Object.isFrozen(out)); });

test('RT03 unknown state preserves', () => assert.equal(evaluate(input('RT03',{requestState:null})).decision,'preserve'));
test('RT03 invalid closure permits only independently eligible archive', () => assert.deepEqual(evaluate(input('RT03',{requestState:'closed'})).candidates,['archive_candidate']));


test('RT03 both clocks expose both candidates with review primary', () => { const r=evaluate(input('RT03',{requestState:'closed',closedAt:'2026-07-30T00:00:00.000Z'})); assert.equal(r.decision,'minimization_review'); assert.deepEqual(r.candidates,['archive_candidate','minimization_review']); });
test('RT03 valid closure and missing activity permits only review', () => assert.deepEqual(evaluate(input('RT03',{requestState:'closed',closedAt:'2026-07-30T00:00:00.000Z',lastActivityAt:undefined})).candidates,['minimization_review']));
test('blocked and pending expose no candidates', () => { assert.deepEqual(evaluate(input('RT03',{dependencies:{...clear,hold:true}})).candidates,[]); assert.deepEqual(evaluate(input('RT14')).candidates,[]); });
test('candidate array is immutable', () => { const c=evaluate(input('RT03')).candidates; assert.ok(Object.isFrozen(c)); assert.throws(() => c.push('removal_candidate'), TypeError); });
