import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';
import { root, catalog, readJson, queryFor, proofInfo, verifyBundle, cliJson } from './knolo-local.mjs';

const dir = resolve(process.argv[2] ?? join(root, 'proof-v2'));
const info = proofInfo(dir);
const home = mkdtempSync(join(tmpdir(), 'c-debug-verify-'));
try {
  const imageProof = cliJson(['verify', info.image], home);
  assert.equal(imageProof.verified, true);
  assert.equal(imageProof.stateRoot, info.pin.stateRoot);
  assert.deepEqual(imageProof, readJson(join(dir, 'image-verify.txt')));
  const topics = info.legacy ? catalog.topics.slice(0, 5) : catalog.topics;
  const summary = readJson(join(dir, 'query-checks.json'));
  assert.equal(summary.checks.length, topics.length);
  for (const [index, topic] of topics.entries()) {
    const result = verifyBundle(join(dir, topic.id + '.receipt.json'), topic, info, home);
    assert.deepEqual(result.verified, readJson(join(dir, topic.id + '.verify.json')));
    assert.deepEqual(result.cited, readJson(join(dir, topic.id + '.cite.json')));
    assert.deepEqual(summary.checks[index], {name: topic.id, query: queryFor(topic), note: topic.note,
      marker: topic.marker, objectId: result.objectId, receiptId: result.receiptId});
    console.log(topic.id + ': receipt replay, topic binding, archived cite matched');
  }
  assert.equal(summary.missingQueryReturnedZeroHits, true);
  assert.equal(summary.tamperedImageRejected, true);
  assert.ok(Number.isInteger(summary.tamperedImageExit) && summary.tamperedImageExit !== 0);
  console.log(topics.length + ' topic-bound receipt bundles verified; pack ' + info.pin.sha256);
} finally {
  rmSync(home, {recursive: true, force: true});
}
