import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root=dirname(fileURLToPath(import.meta.url));
const dir=resolve(process.argv[2] ?? join(root,'proof'));
const cli=join(root,'node_modules','@knolo','cli','bin','knolo.mjs');
const image=join(dir,'skills.v5');
const pin=JSON.parse(readFileSync(join(dir,'pin.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(readFileSync(image)),pin.sha256);
const run=(args)=>{
  const r=spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',timeout:60000});
  assert.equal(r.error,undefined);
  assert.equal(r.status,0,r.stderr);
  return JSON.parse(r.stdout);
};
const imageProof=run(['verify',image]);
assert.equal(imageProof.verified,true);
assert.equal(imageProof.stateRoot,pin.stateRoot);
for(const name of ['array','string','pointer','integer','input']){
  const bundle=join(dir,name+'.receipt.json');
  const verify=run(['receipt','verify',bundle,'--pack',image]);
  const cite=run(['receipt','cite',bundle,'--pack',image]);
  assert.deepEqual(verify,JSON.parse(readFileSync(join(dir,name+'.verify.json'),'utf8')));
  assert.deepEqual(cite,JSON.parse(readFileSync(join(dir,name+'.cite.json'),'utf8')));
  assert.equal(verify.ok,true);
  assert.equal(verify.redactedCaller,true);
  assert.equal(verify.byteSha256,pin.sha256);
  assert.equal(verify.stateRoot,pin.stateRoot);
  assert.equal(cite.bundleSha256,'sha256-'+sha(readFileSync(bundle)));
  console.log(name+': archived verify/cite matched exactly');
}
