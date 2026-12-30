import {
  mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync,
  existsSync, realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';

export const root = dirname(fileURLToPath(import.meta.url));
export const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const writeJson = (path, obj) => writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const diagnosticLimitation = 'Receipts prove query record/replay and integrity, not correctness of C advice or the safety of an arbitrary program. No user code or private text is collected; only fixed public catalog queries were sent to local MCP.';
export const catalog = readJson(join(root, 'catalog.json'));
const ids = new Set();
const queries = new Set();
for (const topic of catalog.topics) {
  assert.match(topic.id, /^[a-z][a-z0-9-]*$/);
  assert.match(topic.note, /^[a-z][a-z0-9-]*$/);
  assert.match(topic.marker, /^[A-Z][0-9]{2}$/);
  assert.match(topic.query, /^[a-z]+ [a-z]+$/);
  assert.equal(topic.lab, topic.id);
  assert.ok(!ids.has(topic.id) && !queries.has(topic.query), 'Duplicate catalog topic or query');
  ids.add(topic.id);
  queries.add(topic.query);
}
const caseIds = new Set();
for (const c of catalog.cases) {
  assert.match(c.id, /^[a-z][a-z0-9-]*$/);
  assert.ok(!caseIds.has(c.id), 'Duplicate case id');
  caseIds.add(c.id);
  assert.ok(c.topics.length > 0 && c.topics.every(id => ids.has(id)));
  assert.equal(c.topics.length, new Set(c.topics).size);
}
export const topicById = id => {
  const topic = catalog.topics.find(t => t.id === id);
  assert.ok(topic, 'Unknown topic: ' + id);
  return topic;
};
export const queryFor = topic => '"' + topic.query + '"';
export const bin = (name, file) => join(root, 'node_modules', '@knolo', name, 'bin', file);
export const box = bin('box', 'knolo-box.mjs');
export const cli = bin('cli', 'knolo.mjs');
const mcp = bin('mcp', 'knolo-mcp.mjs');
const legacyPin = {
  sha256: '48da7672c871a9c888ef3dbeec6058ebc39df66aebf5a6180e77005989538a3b',
  stateRoot: 'sha256-c9ebfec8b2072d9239c0688a40f19f3f90bfd5eae94e99a7e0a8d0f4264d0414',
};
export const readerPolicy = {
  version: 1, default: 'deny',
  rules: [
    {effect: 'allow', action: 'query', principal: 'box:reader', kind: 'chunk'},
    {effect: 'allow', action: 'read', principal: 'box:reader', kind: 'chunk'},
  ],
};
export function localEnv(home) {
  // Do not forward credentials, API keys, app config or private user homes to child tools.
  const env = {};
  for (const key of ['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'WINDIR', 'ComSpec', 'LANG', 'LC_ALL']) {
    if (process.env[key] !== undefined) env[key] = process.env[key];
  }
  return {
    ...env, HOME: home, USERPROFILE: home,
    XDG_CONFIG_HOME: join(home, 'config'), XDG_CACHE_HOME: join(home, 'cache'),
    XDG_DATA_HOME: join(home, 'data'), XDG_STATE_HOME: join(home, 'state'),
    TMPDIR: home, TEMP: home, TMP: home,
  };
}
export function execTool(file, args, home) {
  const r = spawnSync(process.execPath, [file, ...args], {
    cwd: root, env: localEnv(home), encoding: 'utf8', timeout: 120000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) throw new Error(
    file.split(/[\\/]/).at(-1) + ' ' + args[0] + ' failed: ' + (r.error?.message || r.stderr || r.stdout)
  );
  return r.stdout.trim();
}
export const cliJson = (args, home) => JSON.parse(execTool(cli, args, home));

export function proofInfo(dir) {
  const image = join(dir, 'skills.v5');
  const pin = readJson(join(dir, 'pin.json'));
  assert.match(pin.sha256, /^[a-f0-9]{64}$/);
  assert.match(pin.stateRoot, /^sha256-[a-f0-9]{64}$/);
  assert.equal(sha(readFileSync(image)), pin.sha256, 'Pack byte digest does not match pin');
  const policy = readJson(join(dir, 'policy.json'));
  assert.deepEqual(policy, readerPolicy, 'Unexpected reader policy');
  const legacy = pin.sha256 === legacyPin.sha256 && pin.stateRoot === legacyPin.stateRoot;
  return { image, pin, policy, legacy };
}

export function verifyBundle(path, topic, info, home) {
  const bundle = readJson(path);
  const receipt = bundle.receipt;
  const q = queryFor(topic);
  assert.equal(bundle.version, 'knolo-receipt-bundle-v1');
  assert.equal(bundle.type, 'openclaw-knolo-query-v1');
  assert.equal(bundle.principal, 'box:reader');
  assert.deepEqual(bundle.policy, info.policy);
  assert.deepEqual(bundle.pack, {byteSha256: info.pin.sha256, stateRoot: info.pin.stateRoot});
  assert.equal(bundle.redacted.caller, true);
  assert.equal(receipt.query, q, 'Receipt is valid but belongs to a different catalog topic');
  assert.equal(receipt.match, 'all');
  assert.equal(receipt.hitCount, 1);
  assert.equal(receipt.queryResult.hits.length, 1);
  assert.equal(receipt.queryResult.plan.textQuery.terms.length, 1);
  assert.equal(receipt.queryResult.plan.textQuery.terms[0].text, topic.query);
  assert.equal(receipt.queryResult.plan.textQuery.terms[0].phrase, true);
  assert.equal(receipt.authorization.decision, 'allow');
  const hit = receipt.queryResult.hits[0];
  assert.match(hit.objectId, /^sha256-[a-f0-9]{64}$/);
  assert.equal(hit.kind, 'chunk');
  assert.deepEqual(receipt.authorization.allowedHits, [hit]);
  assert.deepEqual(receipt.authorization.deniedHits, []);
  assert.equal(receipt.returned.length, 1);
  assert.equal(receipt.returned[0].objectId, hit.objectId);
  const verified = cliJson(['receipt', 'verify', path, '--pack', info.image], home);
  const cited = cliJson(['receipt', 'cite', path, '--pack', info.image], home);
  assert.equal(verified.ok, true);
  assert.equal(verified.redactedCaller, true);
  assert.equal(verified.integrity, 'record-and-replay');
  assert.equal(verified.decision, 'allow');
  assert.equal(verified.receiptId, receipt.receiptId);
  assert.equal(verified.byteSha256, info.pin.sha256);
  assert.equal(verified.stateRoot, info.pin.stateRoot);
  assert.deepEqual(cited.pack, bundle.pack);
  assert.equal(cited.bundleSha256, 'sha256-' + sha(readFileSync(path)));
  return { verified, cited, objectId: hit.objectId, receiptId: receipt.receiptId };
}

export function checkRetrieved(object, hit, topic, pin) {
  assert.equal(hit.match, 'all');
  assert.equal(hit.stateRoot, pin.stateRoot);
  assert.equal(object.stateRoot, pin.stateRoot);
  const [locator, ...paras] = object.content.split('\n\n');
  assert.match(locator, new RegExp('^source: notes/' + topic.note + '/SKILL\\.md\\nlocator: lines '));
  const source = readFileSync(join(root, 'notes', topic.note, 'SKILL.md'), 'utf8');
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  assert.notEqual(body, source, 'Missing skill metadata');
  const normalize = s => s.trim().split('\n').map(line => line.trimEnd()).join('\n');
  const text = normalize(paras.join('\n\n'));
  assert.equal(text, normalize(body), 'MCP object body differs from original note');
  assert.ok(text.includes(topic.marker));
  return {locator, text};
}

export async function withReader(dir, action) {
  const info = proofInfo(dir);
  const home = mkdtempSync(join(tmpdir(), 'c-debug-reader-'));
  let server, lines;
  const pending = new Map();
  let counter = 0, stderr = '';
  const fail = reason => {
    for (const task of pending.values()) { clearTimeout(task.timer); task.reject(reason); }
    pending.clear();
  };
  try {
    const config = join(home, 'knolo-mcp.json');
    mkdirSync(join(home, 'audit'));
    execTool(cli, ['mount', 'add', 'sha256:' + info.pin.sha256, '--path', info.image,
      '--policy', join(dir, 'policy.json'), '--config', config, '--id', 'skills',
      '--agent', 'reader', '--audit-dir', join(home, 'audit')], home);
    server = spawn(process.execPath, [mcp, '--config', config], {
      cwd: root, env: localEnv(home), stdio: ['pipe', 'pipe', 'pipe'],
    });
    let closed = false;
    const completion = new Promise(resolve => server.once('close', () => { closed = true; resolve(); }));
    server.stderr.on('data', bytes => { stderr = (stderr + bytes).slice(-8192); });
    server.on('error', err => fail(err));
    server.stdin.on('error', err => fail(err));
    server.on('exit', code => fail(new Error('MCP server exited ' + code + ': ' + stderr)));
    lines = createInterface({input: server.stdout});
    lines.on('line', line => {
      let message;
      try { message = JSON.parse(line); } catch { return; }
      const task = pending.get(message.id);
      if (!task) return;
      pending.delete(message.id);
      clearTimeout(task.timer);
      if (message.error) task.reject(new Error(JSON.stringify(message.error)));
      else task.resolve(message.result);
    });
    function request(method, params) {
      return new Promise((resolve, reject) => {
        const id = ++counter;
        const timer = setTimeout(() => {
          pending.delete(id); reject(new Error('MCP request timed out: ' + method + ' ' + stderr));
        }, 30000);
        pending.set(id, {resolve, reject, timer});
        server.stdin.write(JSON.stringify({jsonrpc: '2.0', id, method, params}) + '\n');
      });
    }
    const init = await request('initialize', {protocolVersion: '2025-11-25', capabilities: {},
      clientInfo: {name: 'c-debug-field-notes', version: '2.0.0'}});
    assert.ok(init.protocolVersion);
    server.stdin.write(JSON.stringify({jsonrpc: '2.0', method: 'notifications/initialized'}) + '\n');
    async function call(name, args) {
      const result = await request('tools/call', {name, arguments: args});
      assert.ok(!result.isError, JSON.stringify(result));
      return result.structuredContent ?? JSON.parse(result.content[0].text);
    }
    const status = await call('knolo_status', {});
    assert.equal(status.mounts.length, 1);
    assert.equal(status.mounts[0].stateRoot, info.pin.stateRoot);
    const verified = await call('knolo_verify', {imageId: 'skills'});
    assert.equal(verified.results[0].valid, true);
    assert.equal(verified.results[0].byteSha256, info.pin.sha256);
    async function retrieve(topic, out) {
      if (info.legacy && catalog.topics.indexOf(topic) >= 5) throw new Error('Legacy pack lacks this topic; use proof-v2.');
      const search = await call('knolo_search', {query: queryFor(topic), limit: 5});
      assert.equal(search.hits.length, 1, 'Expected one specific topic hit');
      const hit = search.hits[0];
      const object = await call('knolo_get', {
        imageId: hit.imageId, objectId: hit.objectId, stateRoot: hit.stateRoot,
      });
      const {locator, text} = checkRetrieved(object, hit, topic, info.pin);
      const receipt = join(out, topic.id + '.receipt.json');
      execTool(cli, ['receipt', 'export', hit.receiptId, '--config', config, '--redact', '--out', receipt], home);
      const proof = verifyBundle(receipt, topic, info, home);
      assert.equal(proof.objectId, hit.objectId);
      assert.equal(proof.receiptId, hit.receiptId);
      writeJson(join(out, topic.id + '.verify.json'), proof.verified);
      writeJson(join(out, topic.id + '.cite.json'), proof.cited);
      return {id: topic.id, query: queryFor(topic), note: topic.note, marker: topic.marker,
        locator, text, objectId: hit.objectId, receiptId: hit.receiptId,
        receipt: topic.id + '.receipt.json', citation: topic.id + '.cite.json',
        witness: 'sh lab/test.sh ' + topic.lab};
    }
    try {
      return await action({info, home, call, retrieve});
    } finally {
      server.stdin.end();
      if (!closed) server.kill();
      let timeout;
      try { await Promise.race([completion, new Promise(resolve => {timeout = setTimeout(resolve, 2000);})]); }
      finally { clearTimeout(timeout); }
      if (!closed) server.kill('SIGKILL');
    }
  } finally {
    lines?.close();
    if (server && server.exitCode === null) server.kill();
    fail(new Error('MCP reader closed'));
    rmSync(home, {recursive: true, force: true});
  }
}

// A new output directory is required. Never overwrite an existing proof.
export async function freshDirectory(destination, action) {
  const out = resolve(destination);
  assert.ok(!existsSync(out), 'Output already exists: choose a fresh directory');
  mkdirSync(out);
  try { return await action(out); }
  catch (error) { rmSync(out, {recursive: true, force: true}); throw error; }
}

// Keep reviewer output out of the source tree when used for ad-hoc diagnostics.
export function assertSeparateOutput(dir, proof) {
  assert.notEqual(resolve(dir), realpathSync(proof), 'Output must be a fresh directory');
}
