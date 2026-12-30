import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { catalog, root, queryFor, topicById, readJson, proofInfo, verifyBundle, localEnv } from '../knolo-local.mjs';

const archive = join(root, 'proof-v2');
const run = (file, args = []) => spawnSync(process.execPath, [join(root, file), ...args],
  {cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 8*1024*1024});
function checkRun(result, status = 0) {
  assert.equal(result.error, undefined);
  assert.equal(result.status, status, result.stderr + result.stdout);
}
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'c-debug-test-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  return dir;
}
function proofCopy(t) {
  const dir = temp(t);
  const proof = join(dir, 'proof');
  cpSync(archive, proof, {recursive: true});
  return proof;
}
function changeJson(path, fn) {
  const obj = readJson(path);
  fn(obj);
  writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
}
test('all eleven catalog cases have unique IDs, supported topic bindings, and witnesses', () => {
  assert.equal(catalog.topics.length, 9);
  assert.equal(catalog.cases.length, 11);
  assert.equal(new Set(catalog.cases.map(c => c.id)).size, 11);
  assert.ok(catalog.cases.some(c => c.topics.length > 1));
  for (const c of catalog.cases) {
    assert.ok(c.question.length && c.check.length);
    for (const id of c.topics) assert.equal(topicById(id).lab, id);
  }
});
test('new archive verifies all nine genuine bundles with exact topic binding', () => {
  const result = run('verify.mjs');
  checkRun(result);
  assert.match(result.stdout, /9 topic-bound receipt bundles verified/);
});
test('original submitted five-bundle pack remains valid and unmodified', () => {
  const result = run('verify.mjs', [join(root, 'proof')]);
  checkRun(result);
  assert.match(result.stdout, /5 topic-bound receipt bundles verified/);
  assert.match(result.stdout, /48da7672c871a9c888ef3dbeec6058ebc39df66aebf5a6180e77005989538a3b/);
});
test('a valid but mislabelled receipt/cite/verify triplet is rejected before replay', t => {
  const dir = proofCopy(t);
  for (const ext of ['receipt', 'cite', 'verify']) cpSync(join(dir, 'string.' + ext + '.json'), join(dir, 'array.' + ext + '.json'));
  const result = run('verify.mjs', [dir]);
  checkRun(result, 1);
  assert.match(result.stderr, /different catalog topic/);
});
test('modified image bytes fail independently of archived output', t => {
  const dir = proofCopy(t);
  const data = readFileSync(join(dir, 'skills.v5'));
  data[data.length - 1] ^= 1;
  writeFileSync(join(dir, 'skills.v5'), data);
  assert.throws(() => proofInfo(dir), /digest does not match pin/);
});
test('a stale state root fails the fresh official image verification', t => {
  const dir = proofCopy(t);
  changeJson(join(dir, 'pin.json'), pin => {
    pin.stateRoot = 'sha256-' + '0'.repeat(64);
  });
  const result = run('verify.mjs', [dir]);
  checkRun(result, 1);
  assert.match(result.stderr, /stateRoot|sha256-0000/);
});
test('a wider copied policy is rejected rather than accepted as reader evidence', t => {
  const dir = proofCopy(t);
  changeJson(join(dir, 'policy.json'), policy => { policy.default = 'allow'; });
  assert.throws(() => proofInfo(dir), /Unexpected reader policy/);
});
test('modified result root is rejected by official replay', t => {
  const dir = proofCopy(t);
  const file = join(dir, 'array.receipt.json');
  changeJson(file, bundle => { bundle.receipt.queryResult.resultRoot = 'sha256-' + '0'.repeat(64); });
  const home = temp(t);
  assert.throws(() => verifyBundle(file, topicById('array'), proofInfo(dir), home), /receipt failed/i);
});
test('modified archived citation output is detected even with valid receipt', t => {
  const dir = proofCopy(t);
  changeJson(join(dir, 'array.cite.json'), cite => { cite.bundleSha256 = 'sha256-' + '0'.repeat(64); });
  const result = run('verify.mjs', [dir]);
  checkRun(result, 1);
  assert.match(result.stderr, /bundleSha256/);
});
test('unknown case abstains, and an existing output is never overwritten', t => {
  const dir = temp(t);
  const dest = join(dir, 'result');
  const unknown = run('triage.mjs', ['unknown-case', dest]);
  checkRun(unknown, 2);
  assert.match(unknown.stderr, /No diagnosis was produced/);
  assert.ok(!existsSync(dest));
  mkdirSync(dest);
  writeFileSync(join(dest, 'sentinel'), 'keep me');
  const conflict = run('triage.mjs', ['reverse-wrap', dest]);
  checkRun(conflict, 1);
  assert.match(conflict.stderr, /Output already exists/);
  assert.equal(readFileSync(join(dest, 'sentinel'), 'utf8'), 'keep me');
});
for (const id of ['reverse-wrap', 'line-to-number', 'array-from-allocation']) {
  test('live multi-topic MCP diagnosis: ' + id, t => {
    const dir = temp(t);
    const dest = join(dir, 'new-result');
    const info = proofInfo(archive);
    const scenario = catalog.cases.find(c => c.id === id);
    const result = run('triage.mjs', [id, dest]);
    checkRun(result);
    const answer = readJson(join(dest, 'diagnosis.json'));
    assert.deepEqual(JSON.parse(result.stdout), answer);
    assert.equal(answer.case, id);
    assert.equal(answer.status, 'evidence-retrieved-for-known-synthetic-case');
    assert.equal(answer.suggestedCheck, scenario.check);
    assert.deepEqual(answer.pin, info.pin);
    assert.deepEqual(answer.evidence.map(e => e.id), scenario.topics);
    for (const evidence of answer.evidence) {
      const topic = topicById(evidence.id);
      assert.equal(evidence.query, queryFor(topic));
      assert.match(evidence.text, new RegExp(topic.marker));
      assert.match(evidence.locator, new RegExp('notes/' + topic.note));
      assert.equal(evidence.witness, 'sh lab/test.sh ' + topic.lab);
      const bundle = readJson(join(dest, evidence.receipt));
      assert.equal(bundle.receipt.query, queryFor(topic));
      assert.equal(bundle.redacted.caller, true);
      const receiptProof = verifyBundle(join(dest, evidence.receipt), topic, info, dir);
      assert.equal(receiptProof.receiptId, evidence.receiptId);
      assert.equal(receiptProof.objectId, evidence.objectId);
      assert.deepEqual(readJson(join(dest, evidence.citation)), receiptProof.cited);
    }
  });
}
test('legacy proof cannot falsely satisfy a new note', t => {
  const out = join(temp(t), 'output');
  const result = run('triage.mjs', ['undersized-allocation', out, join(root, 'proof')]);
  checkRun(result, 1);
  assert.match(result.stderr, /Legacy pack lacks this topic/);
  assert.ok(!existsSync(out), 'No partial proof may survive an unsuccessful diagnosis');
});
test('archived multi-topic diagnostic verifies its complete envelope and re-fetched sources', () => {
  const result = run('verify-case.mjs', [join(root, 'demo', 'line-to-number')]);
  checkRun(result);
  assert.match(result.stdout, /Diagnostic envelope verified for case line-to-number/);
});
test('tampering with an authored diagnosis check is rejected before mounting', t => {
  const dir = join(temp(t), 'result');
  cpSync(join(root, 'demo', 'line-to-number'), dir, {recursive: true});
  changeJson(join(dir, 'diagnosis.json'), x => { x.suggestedCheck = 'Accept the truncated prefix.'; });
  const result = run('verify-case.mjs', [dir]);
  checkRun(result, 1);
  assert.match(result.stderr, /Catalog guidance was altered/);
});
test('tampering with retrieved note text fails full diagnostic verification', t => {
  const dir = join(temp(t), 'result');
  cpSync(join(root, 'demo', 'line-to-number'), dir, {recursive: true});
  changeJson(join(dir, 'diagnosis.json'), x => { x.evidence[0].text = 'Unverified substitute'; });
  const result = run('verify-case.mjs', [dir]);
  checkRun(result, 1);
  assert.match(result.stderr, /Unverified substitute/);
});
