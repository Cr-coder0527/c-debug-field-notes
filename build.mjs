import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {
  root, sha, box, cli, execTool, localEnv, catalog, readJson, writeJson,
  freshDirectory, withReader, readerPolicy,
} from './knolo-local.mjs';

await freshDirectory(process.argv[2] ?? join(root, 'fresh-proof-v2'), async out => {
  const publisher = mkdtempSync(join(tmpdir(), 'c-debug-publisher-'));
  try {
    mkdirSync(join(publisher, 'managed'));
    const config = join(publisher, 'box.config.json');
    execTool(box, ['init', '--config', config, '--skills', join(root, 'notes'),
      '--managed-skills', join(publisher, 'managed'), '--agent', 'publisher'], publisher);
    execTool(box, ['build', '--config', config], publisher);
    const boxDir = join(publisher, '.knolo', 'box');
    const pin = readJson(join(boxDir, 'pins.json')).scopes.skills;
    execTool(box, ['export', '--config', config, '--out', join(publisher, 'export'),
      '--license', 'Apache-2.0'], publisher);
    const image = join(out, 'skills.v5');
    copyFileSync(join(publisher, 'export', 'skills.v5'), image);
    copyFileSync(join(boxDir, 'policy.json'), join(out, 'policy.json'));
    assert.equal(sha(readFileSync(image)), pin.sha256);
    assert.deepEqual(readJson(join(out, 'policy.json')), readerPolicy);
    writeJson(join(out, 'pin.json'), {sha256: pin.sha256, stateRoot: pin.stateRoot});
    writeFileSync(join(out, 'image-verify.txt'), execTool(cli, ['verify', image], publisher) + '\n');
    const checks = await withReader(out, async ({retrieve, call, home}) => {
      const report = [];
      for (const topic of catalog.topics) {
        const result = await retrieve(topic, out);
        const {id, query, note, marker, objectId, receiptId} = result;
        report.push({name: id, query, note, marker, objectId, receiptId});
        console.log(id + ': live MCP search/get + receipt export/verify/cite PASS');
      }
      const noHit = await call('knolo_search', {query: 'fictionalxylophone999', limit: 5});
      assert.equal(noHit.hits.length, 0);
      const tampered = join(home, 'mismatched.v5');
      const data = readFileSync(image);
      data[data.length - 1] ^= 1;
      writeFileSync(tampered, data);
      const reject = spawnSync(process.execPath,
        [cli, 'receipt', 'verify', join(out, 'array.receipt.json'), '--pack', tampered],
        {env: localEnv(home), encoding: 'utf8', timeout: 60000});
      assert.equal(reject.error, undefined);
      assert.ok(Number.isInteger(reject.status) && reject.status !== 0);
      return {checks: report, missingQueryReturnedZeroHits: true,
        tamperedImageRejected: true, tamperedImageExit: reject.status};
    });
    writeJson(join(out, 'query-checks.json'), checks);
    console.log('Pin ' + pin.sha256 + ' / ' + pin.stateRoot);
  } finally {
    rmSync(publisher, {recursive: true, force: true});
  }
});
