import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import {
  root, catalog, topicById, readJson, queryFor, withReader, verifyBundle,
  checkRetrieved, diagnosticLimitation,
} from './knolo-local.mjs';

if (!process.argv[2] || process.argv.length > 4) {
  process.stderr.write('Usage: node verify-case.mjs <diagnosis-directory> [proof-directory]\n');
  process.exitCode = 2;
} else {
  const dir = resolve(process.argv[2]);
  const proofDir = resolve(process.argv[3] ?? join(root, 'proof-v2'));
  const answer = readJson(join(dir, 'diagnosis.json'));
  const scenario = catalog.cases.find(c => c.id === answer.case);
  assert.ok(scenario, 'Unsupported case');
  assert.equal(answer.format, 'c-debug-diagnostic-v1');
  assert.equal(answer.status, 'evidence-retrieved-for-known-synthetic-case');
  assert.equal(answer.question, scenario.question);
  assert.equal(answer.suggestedCheck, scenario.check, 'Catalog guidance was altered');
  assert.equal(answer.limitation, diagnosticLimitation);
  assert.deepEqual(answer.evidence.map(e => e.id), scenario.topics);
  await withReader(proofDir, async ({info, home, call}) => {
    assert.deepEqual(answer.pin, info.pin);
    for (const evidence of answer.evidence) {
      const topic = topicById(evidence.id);
      const receipt = topic.id + '.receipt.json';
      const citation = topic.id + '.cite.json';
      // Never resolve filenames supplied by arbitrary diagnosis JSON.
      const evidenceProof = verifyBundle(join(dir, receipt), topic, info, home);
      assert.deepEqual(evidenceProof.verified, readJson(join(dir, topic.id + '.verify.json')));
      assert.deepEqual(evidenceProof.cited, readJson(join(dir, citation)));
      // Independently re-fetch the exact allowed object. No new receipt is needed.
      const hit = {objectId: evidenceProof.objectId, stateRoot: info.pin.stateRoot, match: 'all'};
      const object = await call('knolo_get', {
        imageId: 'skills', objectId: hit.objectId, stateRoot: hit.stateRoot,
      });
      const {locator, text} = checkRetrieved(object, hit, topic, info.pin);
      assert.deepEqual(evidence, {
        id: topic.id, query: queryFor(topic), note: topic.note, marker: topic.marker,
        locator, text, objectId: hit.objectId, receiptId: evidenceProof.receiptId,
        receipt, citation, witness: 'sh lab/test.sh ' + topic.lab,
      });
      console.log(topic.id + ': receipt, exact note, citation, and witness binding verified');
    }
    console.log('Diagnostic envelope verified for case ' + scenario.id + ' (not a correctness verdict).');
  });
}
