import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? join(root, 'fresh-proof'));
if (existsSync(out)) throw new Error('Output already exists: choose a fresh directory');
mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'c-debug-knolo-'));
const publisher = join(temp, 'publisher');
const reader = join(temp, 'reader');
const bin = (name, file) => join(root, 'node_modules', '@knolo', name, 'bin', file);
const box = bin('box','knolo-box.mjs');
const cli = bin('cli','knolo.mjs');
const mcp = bin('mcp','knolo-mcp.mjs');
const env = home => ({...process.env, HOME:home, USERPROFILE:home});
const run = (file,args,home) => {
  const result = spawnSync(process.execPath,[file,...args],{cwd:root,env:env(home),encoding:'utf8',timeout:120000});
  if (result.error || result.status!==0) {
    throw new Error(file.split('/').at(-1)+' '+args[0]+' failed: '+(result.error?.message ?? result.stderr ?? result.stdout));
  }
  return result.stdout.trim();
};
const readJson = path => JSON.parse(readFileSync(path,'utf8'));
const writeJson = (name,obj) => writeFileSync(join(out,name),JSON.stringify(obj,null,2)+'\n');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const cases = [
 ['array','"boundary ledger"','array-boundary','A01'],
 ['string','"terminator ledger"','string-capacity','S02'],
 ['pointer','"destination ledger"','pointer-output','P03'],
 ['integer','"range ledger"','integer-range','I04'],
 ['input','"conversion ledger"','input-conversion','R05'],
];
let server;
try {
  mkdirSync(publisher); mkdirSync(reader);
  mkdirSync(join(publisher,'managed'));
  mkdirSync(join(reader,'audit'));
  const config=join(publisher,'box.config.json');
  run(box,['init','--config',config,'--skills',join(root,'notes'),'--managed-skills',join(publisher,'managed'),'--agent','publisher'],publisher);
  run(box,['build','--config',config],publisher);
  const boxDir=join(publisher,'.knolo','box');
  const pin=readJson(join(boxDir,'pins.json')).scopes.skills;
  // Copy the Apache-2.0 skills image locally without publishing it.
  run(box,['export','--config',config,'--out',join(publisher,'export'),'--license','Apache-2.0'],publisher);
  const image=join(out,'skills.v5');
  copyFileSync(join(publisher,'export','skills.v5'),image);
  copyFileSync(join(boxDir,'policy.json'),join(out,'policy.json'));
  assert.equal(sha(readFileSync(image)),pin.sha256);
  writeJson('pin.json',{sha256:pin.sha256,stateRoot:pin.stateRoot});
  writeFileSync(join(out,'image-verify.txt'),run(cli,['verify',image],reader)+'\n');
  const mount=join(reader,'knolo-mcp.json');
  run(cli,['mount','add','sha256:'+pin.sha256,'--path',image,'--policy',join(out,'policy.json'),'--config',mount,'--id','skills','--agent','reader','--audit-dir',join(reader,'audit')],reader);
  server=spawn(process.execPath,[mcp,'--config',mount],{cwd:root,env:env(reader),stdio:['pipe','pipe','pipe']});
  let id=0, stderr='';
  const pending=new Map();
  server.stderr.on('data',chunk=>{stderr+=chunk});
  server.on('exit',code=>{for(const [,p] of pending){clearTimeout(p.timer);p.reject(new Error('MCP server exited '+code+': '+stderr));}pending.clear();});
  createInterface({input:server.stdout}).on('line',line=>{
    let message;
    try {message=JSON.parse(line);} catch {return;}
    const task=pending.get(message.id);
    if(!task)return;
    pending.delete(message.id); clearTimeout(task.timer);
    if(message.error) task.reject(new Error(JSON.stringify(message.error)));
    else task.resolve(message.result);
  });
  function request(method,params) {
    const requestId=++id;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(requestId);reject(new Error('MCP request timed out: '+method+' '+stderr));},30000);
      pending.set(requestId,{resolve,reject,timer});
      server.stdin.write(JSON.stringify({jsonrpc:'2.0',id:requestId,method,params})+'\n');
    });
  }
  const initialized=await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'c-debug-field-notes',version:'1.0.0'}});
  assert.ok(initialized.protocolVersion);
  server.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  async function call(name,args) {
    const result=await request('tools/call',{name,arguments:args});
    assert.ok(!result.isError,JSON.stringify(result));
    return result.structuredContent ?? JSON.parse(result.content[0].text);
  }
  const status=await call('knolo_status',{});
  assert.equal(status.mounts[0].stateRoot,pin.stateRoot);
  const verified=await call('knolo_verify',{imageId:'skills'});
  assert.equal(verified.results[0].valid,true);
  assert.equal(verified.results[0].byteSha256,pin.sha256);
  const report=[];
  for (const [name,query,note,marker] of cases) {
    const search=await call('knolo_search',{query,limit:5});
    assert.equal(search.hits.length,1,JSON.stringify(search));
    const hit=search.hits[0];
    assert.equal(hit.match,'all');
    const object=await call('knolo_get',{imageId:hit.imageId,objectId:hit.objectId,stateRoot:hit.stateRoot});
    const source=readFileSync(join(root,'notes',note,'SKILL.md'),'utf8');
    assert.ok(object.content.includes(marker),JSON.stringify(object));
    const [locator,...textParts]=object.content.split('\n\n');
    assert.ok(locator.startsWith('source: notes/'+note+'/SKILL.md\nlocator: lines '),locator);
    const normalized=s=>s.trim().split('\n').map(line=>line.trimEnd()).join('\n');
    assert.equal(normalized(textParts.join('\n\n')),normalized(source.split('---\n')[2]),'MCP object body differs from original note');
    assert.equal(object.stateRoot,pin.stateRoot);
    const bundle=join(out,name+'.receipt.json');
    run(cli,['receipt','export',hit.receiptId,'--config',mount,'--redact','--out',bundle],reader);
    const verify=JSON.parse(run(cli,['receipt','verify',bundle,'--pack',image],reader));
    const cite=JSON.parse(run(cli,['receipt','cite',bundle,'--pack',image],reader));
    assert.equal(verify.ok,true);
    assert.equal(verify.byteSha256,pin.sha256);
    assert.equal(verify.stateRoot,pin.stateRoot);
    assert.equal(verify.redactedCaller,true);
    assert.equal(cite.pack.stateRoot,pin.stateRoot);
    assert.equal(cite.bundleSha256,'sha256-'+sha(readFileSync(bundle)));
    writeJson(name+'.verify.json',verify);
    writeJson(name+'.cite.json',cite);
    report.push({name,query,note,marker,objectId:hit.objectId,receiptId:hit.receiptId});
    console.log(name+': search/get/export/verify/cite PASS');
  }
  const noHit=await call('knolo_search',{query:'fictionalxylophone999',limit:5});
  assert.equal(noHit.hits.length,0);
  const tampered=join(reader,'tampered.v5');
  const data=readFileSync(image); data[data.length-1]^=1; writeFileSync(tampered,data);
  const reject=spawnSync(process.execPath,[cli,'receipt','verify',join(out,'array.receipt.json'),'--pack',tampered],{env:env(reader),encoding:'utf8'});
  assert.equal(reject.error,undefined);
  assert.ok(Number.isInteger(reject.status) && reject.status!==0);
  writeJson('query-checks.json',{checks:report,missingQueryReturnedZeroHits:true,tamperedImageRejected:true,tamperedImageExit:reject.status});
  console.log('Pin '+pin.sha256+' / '+pin.stateRoot);
} finally {
  if(server){server.stdin.end();server.kill();}
  rmSync(temp,{recursive:true,force:true});
}
