import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHandler,validRecipe,validSnapshot,MAX_REQUEST_BYTES,MAX_SNAPSHOT_BYTES} from '../worker/index.js';
// Executes the actual SQL migrations and Worker queries against SQLite, with a
// minimal local shim for D1's async prepared-statement methods. No cloud account,
// deployed schema or genuine customer backup is contacted.
function setup(){
 const file=new DatabaseSync(':memory:');
 for(const path of ['0000_garages.sql','0001_creation_quota.sql','0002_turnstile_consumed.sql'])
  file.exec(readFileSync(new URL('../migrations/'+path,import.meta.url),'utf8'));
 const DB={prepare(sql){const stmt=file.prepare(sql);return{bind(...params){return{async first(){return stmt.get(...params)??null;},async run(){return{success:true,meta:stmt.run(...params)};}}}}}};
 let now=1800000000000,challengeIndex=0,verifyCalls=[],assetsCalls=[];
 const origin='https://garage.owner.workers.dev',url=origin;
 let verifyBehavior=(req)=>({success:true,hostname:'garage.owner.workers.dev',action:'garage-create',challenge_ts:new Date(now).toISOString()});
 const fetcher=async(path,req)=>{
  assert.equal(path,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  const body=JSON.parse(req.body);
  assert.deepEqual(Object.keys(body).sort(),['response','secret']);assert.equal(body.secret,'test-local-secret');
  assert.equal(req.method,'POST');assert.equal(req.redirect,'error');
  verifyCalls.push(body.response);
  const v=await verifyBehavior(body);return v instanceof Response?v:new Response(JSON.stringify(v));
 };
 const handle=createHandler(()=>now,fetcher);
 async function make(method='GET',body,token,options={}){
  const init={method,headers:{...(options.noOrigin?{}:{Origin:origin}),...(body===undefined?{}:{'Content-Type':'application/json'}),...(token===undefined?{}:{Authorization:'Bearer '+token}),...(method==='POST'&&!options.noChallenge?{'X-Garage-Turnstile':options.challenge||'test-challenge-'+(++challengeIndex)}:{}),...options.headers}};
  if(body!==undefined)init.body=typeof body==='string'||body instanceof ReadableStream?body:JSON.stringify(body);
  if(body instanceof ReadableStream)init.duplex='half';
  const env={DB,FRONT_ORIGIN:origin,TURNSTILE_SECRET:'test-local-secret',ASSETS:{async fetch(req){assetsCalls.push(req.url);return new Response('ASSET');}},...options.env};
  return handle(new Request((options.url||url)+(options.path||'/v1/garage'),init),env);
 }
 return {file,make,setNow:(v)=>now=v,advance:(ms)=>now+=ms,origin,verifyCalls,assetsCalls,setVerify:v=>{verifyBehavior=v;},now:()=>now,close:()=>file.close()};
}
const recipe=(name='boxy-off-roader')=>({name,color:null,wheels:{front:'original',rear:'mud'},extra:['rack'],door:'original',stickers:[{kind:'dino',mesh:'Body_Paint',pos:[0,1.3,-.4],normal:[1,0,0],size:.19}],spray:[{n:'Body_Paint',p:[0,2,4],i:0,m:[1,0,0,0,0,1,0,0,0,0,1,0,.2,0,0,1],c:'#aabbcc'}]});
const snapshot=(id='2bab2ee5-7536-4f4e-9f4d-6ebb83e04f21')=>({schema:1,records:[{id,recipe:recipe(),created:1800000000300}],completed:[0,1],storyDone:['quarry'],current:recipe('pajero-mk4-local')});
const tokenPattern=/^g1_[A-Za-z0-9_-]{43}$/;
async function create(c,s=snapshot()){const r=await c.make('POST',s);assert.equal(r.status,201);const v=await r.json();assert.match(v.token,tokenPattern);assert.equal(v.revision,1);assert.deepEqual(v.snapshot,s);return v;}
test('create, digest-at-rest, cross-device fetch, update & stale conflict, delete',async()=>{
 const c=setup();try{
  const {token}=await create(c);
  const rows=c.file.prepare('SELECT * FROM garages').all();assert.equal(rows.length,1);assert.notEqual(rows[0].key_hash,token);
  assert.match(rows[0].key_hash,/^[a-f0-9]{64}$/);assert.equal(JSON.stringify(rows).includes(token),false);
  let r=await c.make('GET',undefined,token,{headers:{Origin:'https://tenderfire.github.io'}});
  assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'https://tenderfire.github.io');assert.equal(r.headers.get('cache-control'),'no-store, private, max-age=0');assert.deepEqual(await r.json(),{revision:1,snapshot:snapshot()});
  r=await c.make('PUT',{revision:1,snapshot:snapshot('different-uuid-abcdef')},token);assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'2');
  c.advance(1200);const next=snapshot('different-uuid-abcdef');
  r=await c.make('PUT',{revision:1,snapshot:next},token);assert.equal(r.status,200);assert.deepEqual(await r.json(),{revision:2,snapshot:next});
  r=await c.make('PUT',{revision:1,snapshot:snapshot()},token);assert.equal(r.status,409);assert.deepEqual(await r.json(),{error:'conflict',revision:2,snapshot:next});
  const another=(await create(c,snapshot('second-garage-abcdef'))).token;
  assert.notEqual(another,token);assert.deepEqual((await (await c.make('GET',undefined,another)).json()).snapshot,snapshot('second-garage-abcdef'));
  assert.equal((await c.make('DELETE',undefined,token)).status,204);
  assert.equal((await c.make('GET',undefined,token)).status,401);
  assert.equal((await c.make('GET',undefined,another)).status,200);
 }finally{c.close();}
});
test('CAS two simultaneous writers from the same revision cannot drop a winner',async()=>{
 const c=setup();try{const {token}=await create(c);c.advance(1500);
  const a=snapshot('writer-one-uuid'),b=snapshot('writer-two-uuid');
  const results=await Promise.all([c.make('PUT',{revision:1,snapshot:a},token),c.make('PUT',{revision:1,snapshot:b},token)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const win=results.find(r=>r.status===200),lost=results.find(r=>r.status===409);const w=await win.json(),l=await lost.json();
  assert.equal(l.revision,2);assert.deepEqual(l.snapshot,w.snapshot);
  assert.deepEqual(await (await c.make('GET',undefined,token)).json(),w);
 }finally{c.close();}
});
test('CORS, preflight, forbidden query token, no credential exposure',async()=>{
 const c=setup();try{
  let r=await c.make('OPTIONS',undefined,undefined,{headers:{'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'authorization, content-type'}});
  assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),c.origin);assert.match(r.headers.get('access-control-allow-headers'),/Authorization/);
  r=await c.make('OPTIONS',undefined,undefined,{headers:{Origin:c.origin+'.evil.test','Access-Control-Request-Method':'POST'}});
  assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);
  assert.equal((await c.make('GET',undefined,undefined,{headers:{Origin:'null'}})).status,403);
  assert.equal((await c.make('GET',undefined,undefined,{path:'/v1/garage?token=unexpected'})).status,404);
  assert.equal((await c.make('GET')).status,401);
  const unknown='g1_'+'A'.repeat(43);r=await c.make('GET',undefined,unknown);assert.equal(r.status,401);assert.equal((await r.text()).includes(unknown),false);
  assert.equal((await c.make('PUT',{revision:1,snapshot:snapshot()})).status,401);
  assert.equal((await c.make('POST',snapshot(),unknown)).status,400);
  assert.equal((await c.make('POST',snapshot(),undefined,{headers:{'Content-Type':'text/plain'}})).status,415);
  assert.equal((await c.make('PATCH',snapshot())).status,405);
  assert.equal((await c.make('OPTIONS',undefined,undefined,{headers:{'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization, x-token'}})).status,400);
 }finally{c.close();}
});
test('strict recipe and shape validation rejects blobs, token fields, duplicates, malformed vectors',()=>{
 let r=recipe();assert(validRecipe(r));assert(validSnapshot(snapshot()));assert(!validRecipe({...r,thumbnail:'data:image/png;base64,abc'}));assert(!validRecipe({...r,glb:'stuff'}));
 assert(!validRecipe({...r,token:'secret'}));assert(!validRecipe({...r,name:'g1_'+'A'.repeat(43)}));
 assert(!validRecipe({...r,spray:[{...r.spray[0],n:'data:model/gltf-binary;base64,abcd'}]}));
 assert(!validRecipe({...r,spray:[{...r.spray[0],m:[0,2]}]}));assert(!validRecipe({...r,stickers:[{...r.stickers[0],size:5}]}));
 assert(!validRecipe({...r,color:'url(abc)'}));assert(!validSnapshot({...snapshot(),records:[snapshot().records[0],snapshot().records[0]]}));
 assert(!validSnapshot({...snapshot(),records:Array.from({length:121},(_,i)=>({...snapshot().records[0],id:'garagerecord-'+i}))}));
 assert(!validSnapshot({...snapshot(),records:[{...snapshot().records[0],thumbnail:'abc'}]}));
});
test('bounded streaming read accounts for bytes and rejects unsupported payloads',async()=>{
 const c=setup();try{
  let r=await c.make('POST','{"schema":1,"records":[],"completed":[],"storyDone":[],"foo":0}');assert.equal(r.status,400);
  r=await c.make('POST','{bad json');assert.equal(r.status,400);
  let chunks=0;
  const stream=new ReadableStream({pull(controller){chunks++;if(chunks>100){controller.close();return;}controller.enqueue(new Uint8Array(32768));}});
  r=await c.make('POST',stream);assert.equal(r.status,413);assert(chunks<100);
  r=await c.make('POST',snapshot(),undefined,{headers:{'Content-Length':String(MAX_REQUEST_BYTES+1)}});assert.equal(r.status,413);
  const big=recipe(),dab={n:'Body_Paint',p:[3],i:0,m:Array.from({length:16},(_,i)=>+(i/17).toFixed(5)),c:'#aabbcc'};big.spray=Array.from({length:1600},()=>dab);
  const s={schema:1,records:Array.from({length:10},(_,i)=>({id:'big-garage-'+i,recipe:big,created:1800000000000})),completed:[],storyDone:[]};
  const bytes=new TextEncoder().encode(JSON.stringify(s)).length;assert(bytes>MAX_SNAPSHOT_BYTES);
  assert.equal((await c.make('POST',s)).status,413);
  s.records=s.records.slice(0,3);r=await c.make('POST',s);assert.equal(r.status,201);
 }finally{c.close();}
});
test('global create quota is bounded and deletes do not replenish it',async()=>{
 const c=setup();try{
  const tokens=[];for(let i=0;i<20;i++)tokens.push((await create(c)).token);
  await c.make('DELETE',undefined,tokens[0]);
  let r=await c.make('POST',snapshot());assert.equal(r.status,429);assert(+r.headers.get('retry-after')>0);
  c.advance(3600000);r=await c.make('POST',snapshot());assert.equal(r.status,201);
 }finally{c.close();}
});

test('unknown and invalid PUT bearer are rejected before expensive body parsing',async()=>{
 const c=setup();try{
  const unknown='g1_'+'B'.repeat(43),invalid='not-a-token';
  for(const key of [unknown,invalid]){
   let r=await c.make('PUT','{bad JSON',key);assert.equal(r.status,401);
   assert.deepEqual(await r.json(),{error:'invalid_token'});
   r=await c.make('PUT','{}',key,{headers:{'Content-Length':String(MAX_REQUEST_BYTES+100)}});
   assert.equal(r.status,401);
   let chunks=0;
   const body=new ReadableStream({pull(controller){chunks++;if(chunks>100){controller.close();return;}controller.enqueue(new Uint8Array(32768));}});
   r=await c.make('PUT',body,key);
   assert.equal(r.status,401);assert(chunks<=1,'body was consumed before auth');
  }
  const {token}=await create(c);
  assert.equal((await c.make('PUT','{bad JSON',token)).status,400);
  assert.equal((await c.make('PUT','{}',token,{headers:{'Content-Length':String(MAX_REQUEST_BYTES+100)}})).status,413);
 }finally{c.close();}
});

test('Turnstile header required and validated before expensive JSON, never sent on auth operations',async()=>{
 const c=setup();try{
  let chunks=0;
  const stream=()=>new ReadableStream({pull(controller){chunks++;if(chunks>100){controller.close();return;}controller.enqueue(new Uint8Array(32768));}});
  let r=await c.make('POST',stream(),undefined,{noChallenge:true});assert.equal(r.status,400);assert.equal((await r.json()).error,'challenge_required');assert(chunks<=1);
  assert.equal(c.verifyCalls.length,0);
  chunks=0;c.setVerify(()=>({success:false,'error-codes':['invalid-input-response']}));
  r=await c.make('POST',stream());assert.equal(r.status,400);assert.equal((await r.json()).error,'challenge_invalid');assert(chunks<=1);
  assert.equal(c.verifyCalls.length,1);
  c.setVerify(()=>({success:true,hostname:'garage.owner.workers.dev',action:'garage-create',challenge_ts:new Date(c.now()).toISOString()}));
  const {token}=await create(c);const before=c.verifyCalls.length;
  assert.equal((await c.make('GET',undefined,token,{noOrigin:true})).status,200);
  c.advance(1200);assert.equal((await c.make('PUT',{revision:1,snapshot:snapshot()},token,{noOrigin:true})).status,200);
  assert.equal((await c.make('DELETE',undefined,token,{noOrigin:true})).status,204);
  assert.equal(c.verifyCalls.length,before);
 }finally{c.close();}
});
test('Turnstile matching hostname/action/timestamp exact, challenge failure closed',async()=>{
 const c=setup();try{
  const valid={success:true,hostname:'garage.owner.workers.dev',action:'garage-create',challenge_ts:new Date(c.now()).toISOString()};
  for(const result of [
   {...valid,hostname:'garage.owner.workers.dev.attacker.example'},
   {...valid,action:'other-action'},
   {...valid,challenge_ts:new Date(c.now()-300001).toISOString()},
   {...valid,challenge_ts:'not-a-date'},
   {...valid,challenge_ts:new Date(c.now()+30001).toISOString()},
   {success:false,'error-codes':['timeout-or-duplicate']}
  ]){c.setVerify(()=>result);let r=await c.make('POST',snapshot());assert.equal(r.status,400);assert.equal((await r.json()).error,'challenge_invalid');}
  for(const result of [
   {success:false,'error-codes':['internal-error']},
   {success:false,'error-codes':['invalid-input-secret']},
   new Response('bad upstream',{status:502}),
  ]){c.setVerify(()=>result);const r=await c.make('POST',snapshot());assert.equal(r.status,503);assert.equal((await r.json()).error,'challenge_unavailable');}
  c.setVerify(()=>{throw Error('network');});assert.equal((await c.make('POST',snapshot())).status,503);
  assert.equal((await c.make('POST',snapshot(),undefined,{env:{TURNSTILE_SECRET:''}})).status,503);
  c.setVerify(()=>({...valid,hostname:'tenderfire.github.io'}));
  const r=await c.make('POST',snapshot(),undefined,{headers:{Origin:'https://tenderfire.github.io'}});assert.equal(r.status,201);
  assert.equal(c.file.prepare('SELECT COUNT(*) c FROM garages').get().c,1);
 }finally{c.close();}
});
test('concurrent replay is prevented atomically; consumed digests pruned on verified creates',async()=>{
 const c=setup();try{
  const challenge='same-test-turnstile-proof';
  const results=await Promise.all([c.make('POST',snapshot(),undefined,{challenge}),c.make('POST',snapshot(),undefined,{challenge})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,400]);
  assert.equal(c.file.prepare('SELECT COUNT(*) c FROM garages').get().c,1);
  const row=c.file.prepare('SELECT * FROM consumed_turnstile_tokens').get();
  assert.match(row.key_hash,/^[a-f0-9]{64}$/);assert.notEqual(row.key_hash,challenge);assert.equal(JSON.stringify(row).includes(challenge),false);
  assert.equal(row.expires_at,c.now()+300000);
  const prior=c.verifyCalls.length;
  const repeat=await c.make('POST',snapshot(),undefined,{challenge});assert.equal(repeat.status,400);assert.equal(c.verifyCalls.length,prior);
  c.advance(300001);await create(c);
  assert.equal(c.file.prepare('SELECT COUNT(*) c FROM consumed_turnstile_tokens').get().c,1);
 }finally{c.close();}
});
test('static fallback and exact same-origin / approved prior-origin routing',async()=>{
 const c=setup();try{
  let r=await c.make('GET',undefined,undefined,{path:'/assets/models/dummy.glb',headers:{Origin:'https://arbitrary.example'}});
  assert.equal(r.status,200);assert.equal(await r.text(),'ASSET');assert.equal(c.assetsCalls.length,1);
  r=await c.make('GET',undefined,undefined,{path:'/health',noOrigin:true});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),null);
  const {token}=await create(c);
  r=await c.make('GET',undefined,token,{noOrigin:true,url:'https://unconfigured.owner.workers.dev'});assert.equal(r.status,403);
  const old='https://my-garage-workshop.tfirepp.chatgpt.site';
  r=await c.make('GET',undefined,token,{headers:{Origin:old}});assert.equal(r.status,403);
  r=await c.make('GET',undefined,token,{headers:{Origin:old},env:{ALLOW_OLD_SITES_ORIGIN:'true'}});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),old);
  r=await c.make('OPTIONS',undefined,undefined,{headers:{Origin:'https://tenderfire.github.io','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type, x-garage-turnstile'}});assert.equal(r.status,204);assert.match(r.headers.get('access-control-allow-headers'),/X-Garage-Turnstile/);
  r=await c.make('OPTIONS',undefined,undefined,{headers:{Origin:'https://tenderfire.github.io','Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'content-type, x-garage-turnstile'}});assert.equal(r.status,400);
  r=await c.make('GET',undefined,token,{env:{FRONT_ORIGIN:'invalid'},noOrigin:true});assert.equal(r.status,503);
 }finally{c.close();}
});
