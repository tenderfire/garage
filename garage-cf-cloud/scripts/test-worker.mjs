import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHandler,validRecipe,validSnapshot,validPublicRecipe,MAX_REQUEST_BYTES,MAX_SNAPSHOT_BYTES,MAX_PUBLIC_REQUEST_BYTES} from '../worker/index.js';
// Executes the actual SQL migrations and Worker queries against SQLite, with a
// minimal local shim for D1's async prepared-statement methods. No cloud account,
// deployed schema or genuine customer backup is contacted.
function setup(){
 const file=new DatabaseSync(':memory:');
 for(const path of ['0000_garages.sql','0001_creation_quota.sql','0002_turnstile_consumed.sql','0003_gallery.sql','0004_gallery_spray.sql'])
  file.exec(readFileSync(new URL('../migrations/'+path,import.meta.url),'utf8'));
 const DB={prepare(sql){const stmt=file.prepare(sql);return{bind(...params){const _run=()=>({success:true,meta:stmt.run(...params)});return{_run,async first(){return stmt.get(...params)??null;},async all(){return {results:stmt.all(...params)};},async run(){return _run();}}}}},
 async batch(statements){file.exec('BEGIN IMMEDIATE');try{const results=statements.map(s=>s._run());file.exec('COMMIT');return results;}catch(e){file.exec('ROLLBACK');throw e;}}};
 let now=1800000000000,challengeIndex=0,verifyCalls=[],assetsCalls=[];
 const origin='https://garage.owner.workers.dev',url=origin;
 let verifyBehavior=(req)=>({success:true,hostname:'garage.owner.workers.dev',action:req.response.startsWith('gallery-challenge-')?'garage-publish':'garage-create',challenge_ts:new Date(now).toISOString()});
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
  const init={method,headers:{...(options.noOrigin?{}:{Origin:origin}),...(body===undefined?{}:{'Content-Type':'application/json'}),...(token===undefined?{}:{Authorization:'Bearer '+token}),...(method==='POST'&&!options.noChallenge?{'X-Garage-Turnstile':options.challenge||((options.path||'').startsWith('/v1/gallery')?'gallery-challenge-':'test-challenge-')+(++challengeIndex)}:{}),...options.headers}};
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

const pub=(name='boxy-off-roader')=>({name,color:'#e44b43',wheels:{front:'original',rear:'mud'},door:'original',extra:['rack'],stickers:[]});
const authorPattern=/^ga1_[A-Za-z0-9_-]{43}$/;
async function publish(c,r=pub(),key){const res=await c.make('POST',{recipe:r},key,{path:'/v1/gallery'});assert.equal(res.status,201,await res.clone().text());const v=await res.json();assert.equal(v.entry.recipe.name,r.name);if(key)assert.equal(v.authorToken,undefined);else assert.match(v.authorToken,authorPattern);return v;}
test('gallery: voluntary publish, compact public list, detail, distinct hashed author, owner CRUD/independent personal backup',async()=>{
 const c=setup();try{
  const {token}=await create(c);const a=await publish(c),b=await publish(c,pub(),a.authorToken),other=await publish(c);
  assert.notEqual(a.authorToken,other.authorToken);assert.notEqual(token,a.authorToken);
  const aRows=c.file.prepare('SELECT * FROM gallery_authors').all();assert.equal(aRows.length,2);
  assert(aRows.every(r=>/^[a-f0-9]{64}$/.test(r.author_hash)));assert(!JSON.stringify(aRows).includes(a.authorToken));
  const eRows=c.file.prepare('SELECT * FROM gallery_entries').all();assert.equal(eRows.length,3);assert(!JSON.stringify(eRows).includes(a.authorToken));
  let r=await c.make('GET',undefined,undefined,{path:'/v1/gallery',noOrigin:true});assert.equal(r.status,200);
  let page=await r.json();assert.equal(page.entries.length,3);assert.equal(page.nextCursor,null);
  for(const x of page.entries)assert.deepEqual(Object.keys(x).sort(),['color','created','id','name','revision','updated']);
  assert(!JSON.stringify(page).includes(a.authorToken));assert(!JSON.stringify(page).includes('author_hash'));
  r=await c.make('GET',undefined,undefined,{path:'/v1/gallery/'+a.entry.id});assert.deepEqual(await r.json(),{entry:a.entry});
  r=await c.make('GET',undefined,a.authorToken,{path:'/v1/gallery/mine'});assert.equal(r.status,200);assert.deepEqual(new Set((await r.json()).entries.map(e=>e.id)),new Set([a.entry.id,b.entry.id]));
  assert.equal((await c.make('GET',undefined,token,{path:'/v1/gallery/mine'})).status,401);
  assert.equal((await c.make('GET',undefined,a.authorToken)).status,401);
  const update={...pub(),color:'#3ca969',extra:['aurora560']},path='/v1/gallery/'+a.entry.id,verifyCount=c.verifyCalls.length;
  assert.equal((await c.make('PUT',{recipe:update,revision:1},other.authorToken,{path})).status,404);
  assert.equal((await c.make('DELETE',undefined,other.authorToken,{path})).status,404);
  r=await c.make('PUT',{recipe:update,revision:1},a.authorToken,{path});assert.equal(r.status,429);
  c.advance(1200);r=await c.make('PUT',{recipe:update,revision:1},a.authorToken,{path});assert.equal(r.status,200);
  const updated=await r.json();assert.equal(updated.entry.revision,2);assert.deepEqual(updated.entry.recipe,update);
  r=await c.make('PUT',{recipe:pub(),revision:1},a.authorToken,{path});assert.equal(r.status,409);assert.deepEqual(await r.json(),{error:'conflict',entry:updated.entry});
  assert.equal((await c.make('DELETE',undefined,a.authorToken,{path})).status,204);
  assert.equal((await c.make('GET',undefined,undefined,{path})).status,404);
  assert.equal(c.verifyCalls.length,verifyCount);
  assert.equal((await c.make('GET',undefined,token)).status,200);
 }finally{c.close();}
});
test('gallery pagination cursor stable across equal timestamps; no duplicate or raw recipe in cards',async()=>{
 const c=setup();try{
  let key;const ids=[];
  for(let i=0;i<14;i++){const v=await publish(c,pub(),key);key=key||v.authorToken;ids.push(v.entry.id)}
  const pages=[];let cursor=null;
  do{const path='/v1/gallery?limit=5'+(cursor?'&cursor='+encodeURIComponent(cursor):'');const r=await c.make('GET',undefined,undefined,{path});assert.equal(r.status,200);const v=await r.json();cursor=v.nextCursor;pages.push(...v.entries)}while(cursor);
  assert.equal(pages.length,14);assert.deepEqual(new Set(pages.map(e=>e.id)),new Set(ids));
  assert.deepEqual(pages.map(e=>e.id),[...ids].sort().reverse());
  for(const q of ['?limit=13','?limit=0','?limit=2&limit=2','?other=1','?cursor=junk','?cursor=1800000000000.fake']){
   assert.equal((await c.make('GET',undefined,undefined,{path:'/v1/gallery'+q})).status,400)
  }
  let r=await c.make('GET',undefined,key,{path:'/v1/gallery/mine?limit=3'});assert.equal((await r.json()).entries.length,3);
 }finally{c.close();}
});
test('public structural recipe strictly rejects private models, unsupported selections, free-form fields/data',()=>{
 assert(validPublicRecipe(pub()));
 const cases=[{...pub(),name:'pajero-mk4-local'},{...pub(),name:'pajero-iii-local'},{...pub(),name:'tractor-backhoe'},{...pub(),name:'__proto__'},
  {...pub(),color:'#123abc'},{...pub(),color:'url(abc)'},{...pub(),door:'mesh-gate'},{...pub(),wheels:{front:'pajero-mt',rear:'mud'}},
  {...pub(),extra:['rack','roofbox']},{...pub(),extra:['plow','winch']},{...pub(),extra:['sleeper']},{...pub(),extra:['hello']},
  {...pub(),stickers:[{kind:'arbitrary',mesh:'Vehicle_Paint_Sand_body',pos:[1,0,0],normal:[1,0,0],size:.6}]},{...pub(),spray:null},{...pub(),thumbnail:'data:image/png;base64,abc'},{...pub(),title:'arbitrary label'},{...pub(),token:'test'}];
 for(const p of cases)assert(!validPublicRecipe(p),JSON.stringify(p));
 assert(validPublicRecipe({name:'delivery-van',color:null,wheels:{front:'mud',rear:'allterrain'},door:'double-glazed',extra:['flag','rack'],stickers:[]}));
});
test('public publish challenge action separate with atomic replay protection; invalid body or foreign owner denied',async()=>{
 const c=setup();try{
  const path='/v1/gallery',challenge='gallery-challenge-shared';
  let r=await c.make('POST',{recipe:pub()},undefined,{path,noChallenge:true});assert.equal(r.status,400);assert.equal((await r.json()).error,'challenge_required');
  r=await c.make('POST',{recipe:pub()},undefined,{path,challenge:'test-challenge-wrong-action'});assert.equal(r.status,400);assert.equal((await r.json()).error,'challenge_invalid');
  const results=await Promise.all([c.make('POST',{recipe:pub()},undefined,{path,challenge}),c.make('POST',{recipe:pub()},undefined,{path,challenge})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,400]);assert.equal(c.file.prepare('SELECT COUNT(*) n FROM gallery_entries').get().n,1);
  const v=await results.find(r=>r.status===201).json(),unknown='ga1_'+'A'.repeat(43),calls=c.verifyCalls.length;
  r=await c.make('POST',{recipe:pub()},unknown,{path});assert.equal(r.status,401);assert.equal(c.verifyCalls.length,calls);
  let chunks=0;const bad=new ReadableStream({pull(controller){chunks++;if(chunks>30){controller.close();return;}controller.enqueue(new Uint8Array(4096));}});
  r=await c.make('PUT',bad,unknown,{path:'/v1/gallery/'+v.entry.id});assert.equal(r.status,401);assert(chunks<=1);
  r=await c.make('POST',{recipe:{...pub(),color:'#123abc'}},v.authorToken,{path});assert.equal(r.status,400);assert.equal((await r.json()).error,'invalid_public_recipe');
  r=await c.make('POST',{recipe:pub()},v.authorToken,{path,headers:{'Content-Length':String(MAX_PUBLIC_REQUEST_BYTES+10)}});assert.equal(r.status,413);
  r=await c.make('OPTIONS',undefined,undefined,{path,headers:{Origin:'https://tenderfire.github.io','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type, authorization, x-garage-turnstile'}});assert.equal(r.status,204);
  r=await c.make('OPTIONS',undefined,undefined,{path:'/v1/gallery/'+v.entry.id,headers:{Origin:'https://tenderfire.github.io','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type, x-garage-turnstile'}});assert.equal(r.status,405);
 }finally{c.close();}
});
test('gallery author cap, global publication quota independent of private cloud and no duplicate CAS winner',async()=>{
 const c=setup();try{
  let a=await publish(c);for(let i=1;i<20;i++)await publish(c,pub(),a.authorToken);
  const verifyCount=c.verifyCalls.length;
  let r=await c.make('POST',{recipe:pub()},a.authorToken,{path:'/v1/gallery'});assert.equal(r.status,422);assert.equal((await r.json()).error,'author_capacity');assert.equal(c.verifyCalls.length,verifyCount);
  let b=await publish(c);for(let i=1;i<10;i++)await publish(c,pub(),b.authorToken);
  r=await c.make('POST',{recipe:pub()},b.authorToken,{path:'/v1/gallery'});assert.equal(r.status,429);assert(+r.headers.get('retry-after')>0);
  assert.equal(c.file.prepare('SELECT COUNT(*) n FROM gallery_entries').get().n,30);
  // Cloud save quota/record independently unaffected.
  assert(await create(c));
  c.advance(3600000);
  let path='/v1/gallery/'+a.entry.id;
  const r1={...pub(),color:'#f2bd34'},r2={...pub(),color:'#358bd0'};
  const updates=await Promise.all([c.make('PUT',{revision:1,recipe:r1},a.authorToken,{path}),c.make('PUT',{revision:1,recipe:r2},a.authorToken,{path})]);
  assert.deepEqual(updates.map(r=>r.status).sort(),[200,409]);
  const win=(await updates.find(r=>r.status===200).json()).entry,lose=(await updates.find(r=>r.status===409).json()).entry;
  assert.deepEqual(win,lose);assert.equal(win.revision,2);
  assert.equal((await c.make('DELETE',undefined,a.authorToken,{path})).status,204);
  await publish(c,pub(),a.authorToken);
 }finally{c.close();}
});
test('gallery global capacity rejects new publication without creating orphan author; owner deletion frees a slot',async()=>{
 const c=setup();try{
  const owner=await publish(c),db=c.file;const existing=db.prepare('SELECT * FROM gallery_entries LIMIT 1').get();
  for(let i=0;i<249;i++){
   // Seed a synthetic already-full gallery, not 249 Turnstile/API operations.
   const id='00000000-0000-4000-8000-'+String(i+1).padStart(12,'0');
   db.prepare('INSERT INTO gallery_entries(id,author_hash,revision,model_name,color,recipe,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(id,existing.author_hash,1,existing.model_name,existing.color,existing.recipe,existing.created_at,existing.updated_at);
  }
  assert.equal(db.prepare('SELECT COUNT(*) n FROM gallery_entries').get().n,250);
  const aBefore=db.prepare('SELECT COUNT(*) n FROM gallery_authors').get().n;
  const r=await c.make('POST',{recipe:pub()},undefined,{path:'/v1/gallery'});assert.equal(r.status,503);assert.equal((await r.json()).error,'gallery_capacity');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM gallery_authors').get().n,aBefore);assert.equal(db.prepare('SELECT COUNT(*) n FROM gallery_entries').get().n,250);
  assert.equal((await c.make('DELETE',undefined,owner.authorToken,{path:'/v1/gallery/'+owner.entry.id})).status,204);
  await publish(c);assert.equal(db.prepare('SELECT COUNT(*) n FROM gallery_entries').get().n,250);
 }finally{c.close();}
});

test('public fixed stickers use exact model paint surface, bounded quantized placement, known kind and explicit spray',async()=>{
 const {PUBLIC_MESHES}=await import('../public/gallery-mesh-catalog.js');
 const {projectPublicStickers}=await import('../public/gallery-catalog.js');
 const s={kind:'star',mesh:PUBLIC_MESHES['boxy-off-roader'][0],pos:[1.23456789,1.7,-.49],normal:[1,0,0],size:.7323456};
 assert(validPublicRecipe({...pub(),stickers:[s]}));
 const otherName=Object.values(PUBLIC_MESHES).flat().find(n=>!PUBLIC_MESHES['boxy-off-roader'].includes(n));
 for(const sticker of [
   {...s,mesh:'arbitrary name'},{...s,mesh:otherName},{...s,mesh:'https://example.test/x'},{...s,mesh:''},
   {...s,kind:'custom text'},{...s,pos:[21,0,0]},{...s,pos:[NaN,0,0]},{...s,normal:[0,0,0]},
   {...s,normal:[1,1,1]},{...s,size:1.2},{...s,size:.1},{...s,path:[0,1]},{...s,picture:'data:image/png;base64,abc'}
 ])assert(!validPublicRecipe({...pub(),stickers:[sticker]}),JSON.stringify(sticker));
 assert(!validPublicRecipe({...pub(),stickers:Array.from({length:25},()=>s)}));
 assert(validPublicRecipe({...pub(),stickers:[s],spray:[]}));
 const doorSticker={...s,mesh:'door_variant_double-glazed_0'};
 const doorRecipe={name:'delivery-van',color:null,wheels:{front:'original',rear:'original'},door:'double-glazed',extra:[],stickers:[doorSticker]};
 assert(validPublicRecipe(doorRecipe));assert(!validPublicRecipe({...doorRecipe,door:'glazed'}));assert(!validPublicRecipe({...doorRecipe,door:'original'}));
 assert.equal(projectPublicStickers(doorRecipe.name,doorRecipe.stickers,doorRecipe.door).omitted,0);
 assert.equal(projectPublicStickers(doorRecipe.name,doorRecipe.stickers,'original').omitted,1);
 const projected=projectPublicStickers('boxy-off-roader',[s,{...s,mesh:''}]);
 assert.equal(projected.omitted,1);assert.equal(projected.stickers.length,1);
 assert.equal(projected.stickers[0].pos[0],1.23457);assert.equal(projected.stickers[0].size,.73235);
 const c=setup();try{
  const v=await publish(c,{...pub(),stickers:[s]});
  assert.deepEqual(v.entry.recipe.stickers,projected.stickers);
  const item=await (await c.make('GET',undefined,undefined,{path:'/v1/gallery/'+v.entry.id})).json();
  assert.deepEqual(item.entry.recipe.stickers,projected.stickers);
  const list=await (await c.make('GET',undefined,undefined,{path:'/v1/gallery'})).json();
  assert.equal(list.entries[0].stickers,undefined); // compact cards don't transfer placements
  const p={...pub(),stickers:Array.from({length:24},()=>s)};
  c.advance(1200);const r=await c.make('PUT',{recipe:p,revision:1},v.authorToken,{path:'/v1/gallery/'+v.entry.id});
  assert.equal(r.status,200);assert.equal((await r.json()).entry.recipe.stickers.length,24);
 }finally{c.close();}
});

test('original Pajero service recipe is optional, exact and fixed palette only',()=>{
 const old={name:'boxy-off-roader',color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[]};
 const spec={...old,name:'pajero-iv-2011-original',service:{battery:'#dca944',FR:'#e06240'}};
 assert(validPublicRecipe(old));assert(validPublicRecipe(spec));assert(validRecipe({...old,spray:[]}));assert(validRecipe({...spec,spray:[]}));
 for(const bad of [{...old,service:spec.service},{...spec,service:{x:'#dca944'}},{...spec,service:{FR:'auth-token'}},{...spec,service:['#dca944']},{...spec,service:null}]){
  assert(!validPublicRecipe(bad));assert(!validRecipe({...bad,spray:[]}));
 }
});

test('gallery: spray validates exact public surface/material, affine brush geometry, bounded position/path and palette',async()=>{
 const {validPublicSpray,projectPublicSpray,normalizePublicRecipe,MAX_PUBLIC_SPRAY_DABS}=await import('../public/gallery-catalog.js');
 const {PUBLIC_SPRAY_SURFACES}=await import('../public/gallery-spray-surfaces.js');
 const {name,door}=pub(),n='Vehicle_Paint_Sand_body',s=PUBLIC_SPRAY_SURFACES[name][n];
 const centre=s.lo.map((v,i)=>(v+s.hi[i])/2),dab={n,p:s.path,i:0,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,...centre,1],c:'#358bd0'};
 assert(validPublicSpray(name,dab,door));
 assert(validPublicRecipe({...pub(),spray:[dab]}));
 const q=normalizePublicRecipe({...pub(),spray:[dab]});assert(q.spray?.length===1);assert(validPublicRecipe(q));
 for(const bad of [
  {...dab,n:'arbitrary mesh'},{...dab,n:'Vehicle_Paint_White'},{...dab,n:'https://example.com/a'},{...dab,n:'Vehicle_Paint_Red_body'},
  {...dab,p:[-1]},{...dab,p:[4096]},{...dab,p:[]},{...dab,p:Array(25).fill(0)},{...dab,p:['0']},{...dab,i:1},{...dab,i:64},
  {...dab,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,100,0,0,1]},
  {...dab,m:[10,0,0,0,0,10,0,0,0,0,10,0,...centre,1]},
  {...dab,m:[.2,0,0,0,.2,0,0,0,.2,0,0,0,...centre,1]},
  {...dab,m:[-.2,0,0,0,0,.2,0,0,0,0,.2,0,...centre,1]},
  {...dab,m:[.2,0,0,0,0,.2,0,0,0,0,.2,1,...centre,1]},
  {...dab,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,NaN,0,0,1]},
  {...dab,c:'#abcdef'},{...dab,c:'data:image/png;base64,abc'},{...dab,image:'base64'},
 ]){assert(!validPublicSpray(name,bad,door),JSON.stringify(bad));assert(!validPublicRecipe({...pub(),spray:[bad]}));}
 assert(!validPublicSpray('pajero-mk4-local',dab));
 assert(!validPublicRecipe({...pub(),spray:Array(MAX_PUBLIC_SPRAY_DABS+1).fill(dab)}));
 const variant=PUBLIC_SPRAY_SURFACES['delivery-van']['door_variant_double-glazed_0'];
 const vdab={...dab,n:'door_variant_double-glazed_0',p:variant.path,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,...variant.lo.map((x,i)=>(x+variant.hi[i])/2),1]};
 assert(validPublicSpray('delivery-van',vdab,'double-glazed'));
 assert(!validPublicSpray('delivery-van',vdab,'original'));
 assert.deepEqual(projectPublicSpray(name,[dab,{...dab,c:'#010203'}]),{spray:q.spray,omitted:1});
});
test('gallery: existing v17 migration preserves rows and 16KiB base recipe constraint without rewriting author/revision',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(readFileSync(new URL('../migrations/0003_gallery.sql',import.meta.url),'utf8'));
  const hash='a'.repeat(64),id='00000000-0000-4000-8000-000000000001',base=JSON.stringify(pub());
  db.prepare('INSERT INTO gallery_authors(author_hash,created_at) VALUES(?,?)').run(hash,1000);
  db.prepare('INSERT INTO gallery_entries(id,author_hash,revision,model_name,color,recipe,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,hash,7,pub().name,pub().color,base,1000,2000);
  const old=db.prepare('SELECT * FROM gallery_entries').get();
  db.exec(readFileSync(new URL('../migrations/0004_gallery_spray.sql',import.meta.url),'utf8'));
  const row=db.prepare('SELECT * FROM gallery_entries').get();
  assert.deepEqual({...row},{...old,spray:'[]'});
  assert.throws(()=>db.prepare('UPDATE gallery_entries SET recipe=?').run('a'.repeat(16385)),/CHECK/);
  assert.throws(()=>db.prepare('UPDATE gallery_entries SET spray=?').run('a'.repeat(524289)),/CHECK/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM gallery_authors').get().n,1);
 }finally{db.close();}
});
test('gallery: full dabs publish in separate bounded column, detail intact, list small, owner CAS/delete/legacy protection',async()=>{
 const {PUBLIC_SPRAY_SURFACES}=await import('../public/gallery-spray-surfaces.js');
 const name=pub().name,n='Vehicle_Paint_Sand_body',s=PUBLIC_SPRAY_SURFACES[name][n],centre=s.lo.map((x,i)=>(x+s.hi[i])/2);
 const dab={n,p:s.path,i:0,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,...centre,1],c:'#358bd0'};
 const painted={...pub(),spray:Array.from({length:1600},(_,i)=>({...dab,c:i%2?'#e44b43':'#358bd0'}))};
 const c=setup();try{
  const owner=await publish(c,painted),other=await publish(c);
  const path='/v1/gallery/'+owner.entry.id;
  const row=c.file.prepare('SELECT recipe,spray,revision FROM gallery_entries WHERE id=?').get(owner.entry.id);
  assert.equal(JSON.parse(row.recipe).spray,undefined);assert.equal(JSON.parse(row.spray).length,1600);assert(row.spray.length>16384);
  const get=await c.make('GET',undefined,undefined,{path});
  assert.equal(get.status,200);assert.deepEqual((await get.json()).entry,owner.entry);
  const list=await c.make('GET',undefined,undefined,{path:'/v1/gallery'}),plain=await list.text();
  assert(plain.length<1000);assert(!plain.includes('spray'));assert(!plain.includes('Vehicle_Paint'));
  c.advance(1200);
  let r=await c.make('PUT',{recipe:pub(),revision:1},owner.authorToken,{path});
  assert.equal(r.status,409);assert.equal((await r.json()).error,'spray_required');
  r=await c.make('PUT',{recipe:{...pub(),spray:[]},revision:1},other.authorToken,{path});assert.equal(r.status,404);
  assert.equal((await c.make('GET',undefined,undefined,{path})).status,200);
  const invalid=await c.make('PUT',{revision:1,recipe:{...pub(),spray:[{...dab,n:'some arbitrary mesh'}]}},owner.authorToken,{path});assert.equal(invalid.status,400);
  const a={...pub(),spray:[dab]},b={...pub(),spray:[{...dab,c:'#e44b43'}]};
  const outs=await Promise.all([c.make('PUT',{recipe:a,revision:1},owner.authorToken,{path}),c.make('PUT',{recipe:b,revision:1},owner.authorToken,{path})]);
  assert.deepEqual(outs.map(x=>x.status).sort(),[200,409]);
  const win=(await outs.find(x=>x.status===200).json()).entry,lose=(await outs.find(x=>x.status===409).json()).entry;
  assert.deepEqual(lose,win);assert.deepEqual((await (await c.make('GET',undefined,undefined,{path})).json()).entry,win);
  c.advance(1200);
  r=await c.make('PUT',{recipe:{...pub(),spray:[]},revision:2},owner.authorToken,{path});
  assert.equal(r.status,200);assert.equal((await r.json()).entry.recipe.spray,undefined);
  assert.equal(c.file.prepare('SELECT spray FROM gallery_entries WHERE id=?').get(owner.entry.id).spray,'[]');
  assert.equal((await c.make('DELETE',undefined,other.authorToken,{path})).status,404);
  assert.equal((await c.make('DELETE',undefined,owner.authorToken,{path})).status,204);
  assert.equal(c.file.prepare('SELECT COUNT(*) n FROM gallery_entries WHERE id=?').get(owner.entry.id).n,0);
 }finally{c.close();}
});

test('isolated original Pajero cargo recipe preserves fixed slots and rejects sleeper+cargo conflicts',()=>{
 const b={name:'pajero-iv-2011-original',color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[]};
 for(const service of [{cargoL:'crate',cargoR:'bag'},{sleeper:'platform',battery:'#dca944'}]){assert(validPublicRecipe({...b,service}));assert(validRecipe({...b,service,spray:[]}));}
 for(const service of [{sleeper:'platform',cargoL:'mat'},{cargoL:'arbitrary'},{cargoA:'crate'}]){assert(!validPublicRecipe({...b,service}));assert(!validRecipe({...b,service,spray:[]}));}
});

test('legacy auto-sync cannot overwrite an extended service current/record; modern client can explicitly clear; old saves still writable',async()=>{
 const c=setup();try{
  const old=recipe('pajero-mk4-local');old.extra=['sleeper'];const a=await create(c,{...snapshot(),current:old});c.advance(1500);
  let r=await c.make('PUT',{revision:1,snapshot:{...snapshot(),current:{...old,color:'#445566'}}},a.token);assert.equal(r.status,200,'old private-model sleeper accessory must not trigger service guard');
  const ext={...recipe('pajero-iv-2011-original'),service:{cargoL:'crate',cargoR:'mat'}};const snap={...snapshot(),current:ext,records:[{id:'extended-service-record',created:c.now(),recipe:ext}]};const b=await create(c,snap);c.advance(1500);
  r=await c.make('GET',undefined,b.token);assert.equal(r.status,200);assert.deepEqual((await r.json()).snapshot,snap);
  // Old game.js cleanServiceSpec removes cargo/sleeper before projecting the
  // current recipe; simulate the exact lost-field payload issued by auto-sync.
  const oldRead={...ext};delete oldRead.service;const legacy={...snap,current:oldRead};r=await c.make('PUT',{revision:1,snapshot:legacy},b.token);assert.equal(r.status,428);assert.equal((await r.json()).error,'service_version_required');
  r=await c.make('GET',undefined,b.token);assert.deepEqual((await r.json()).snapshot,snap);
  r=await c.make('PUT',{revision:1,snapshot:legacy},b.token,{headers:{'X-Garage-Service-Version':'2'}});assert.equal(r.status,200);assert.deepEqual((await r.json()).snapshot,legacy);
 }finally{c.close();}
});
test('legacy author cannot erase a newly authored service recipe; version marker does not bypass ownership',async()=>{
 const c=setup();try{
 const ext={name:'pajero-iv-2011-original',color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[],service:{sleeper:'platform'}};const {entry,authorToken}=await publish(c,ext);c.advance(2000);const clean={...ext};delete clean.service;
 const path='/v1/gallery/'+entry.id;
 let r=await c.make('PUT',{revision:1,recipe:clean},authorToken,{path});assert.equal(r.status,428);assert.equal((await r.json()).error,'service_version_required');
 r=await c.make('GET',undefined,undefined,{path});assert.equal(r.status,200);assert.equal((await r.json()).entry.recipe.service.sleeper,'platform');
 r=await c.make('PUT',{revision:1,recipe:clean},'ga1_'+'A'.repeat(43),{path,headers:{'X-Garage-Service-Version':'2'}});assert.equal(r.status,401);
 r=await c.make('PUT',{revision:1,recipe:clean},authorToken,{path,headers:{'X-Garage-Service-Version':'2'}});assert.equal(r.status,200);assert(!('service' in (await r.json()).entry.recipe));
 r=await c.make('OPTIONS',undefined,undefined,{path,headers:{'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'authorization,content-type,x-garage-service-version'}});assert.equal(r.status,204);assert.match(r.headers.get('Access-Control-Allow-Headers'),/X-Garage-Service-Version/);
 }finally{c.close();}
});

test('Hilux service/cargo recipe remains bounded and forbids conflicting or foreign cargo',()=>{
 const old={name:'boxy-off-roader',color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[]};
 const hilux={...old,name:'hilux-2016-original'},cargo={...hilux,service:{cargoL:'crate',cargoR:'gear',RL:'#dba53e'}},rack={...hilux,service:{cargoRack:'dualspare'}};
 for(const r of [old,hilux,cargo,rack]){assert(validPublicRecipe(r));assert(validRecipe({...r,spray:[]}));}
 for(const bad of [{...old,name:'sedan',service:{cargoL:'crate'}},{...cargo,name:'pajero-iv-2011-original'},{...hilux,service:{cargoRack:'dualspare',cargoL:'crate'}},{...hilux,service:{cargoR:' arbitrary '}},{...hilux,service:{cargoX:'crate'}}]){assert(!validPublicRecipe(bad));assert(!validRecipe({...bad,spray:[]}));}
});

test('v21 client cannot erase unknown Hilux current/record or gallery entry; v22 version 3 can deliberately change it',async()=>{
 const c=setup();try{
 const hilux={...recipe('hilux-2016-original'),service:{cargoRack:'dualspare'}};const snap={...snapshot(),current:hilux};const a=await create(c,snap);c.advance(1500);
 const old={...snap,current:recipe('boxy-off-roader')};let r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'2'}});assert.equal(r.status,428);
 r=await c.make('GET',undefined,a.token);assert.deepEqual((await r.json()).snapshot,snap);
 r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'3'}});assert.equal(r.status,200);
 const pubhilux={name:'hilux-2016-original',color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[],service:{cargoRack:'dualspare'}};const {entry,authorToken}=await publish(c,pubhilux);c.advance(1500);const path='/v1/gallery/'+entry.id;
 const oldpub={...pubhilux};delete oldpub.service;r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'2'}});assert.equal(r.status,428);
 r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'3'}});assert.equal(r.status,200);
 }finally{c.close();}
});

// Exact geometric sample of previously published Pajero identifiers including removed cladding and separated bumper.
test('revised Pajero still accepts previous paint/decal recipes and new bumper paint name',()=>{
 const old={"name":"pajero-iv-2011-original","color":null,"wheels":{"front":"original","rear":"original"},"extra":[],"door":"original","stickers":[{"kind":"dino","mesh":"pajero_bodyEXP001","pos":[-0.9092816939998585,0.55,-1.7000000000000002],"normal":[-0.7781226443850199,-0.5981216456256399,-0.19176977689234717],"size":0.42},{"kind":"dino","mesh":"Service_Door_FR_Paint_garage_paint","pos":[-0.8933957699215309,0.9,-0.05000000000000049],"normal":[-0.9988120305365584,-0.04871355034652148,-0.001231936716797577],"size":0.42},{"kind":"dino","mesh":"Service_Hood_Paint_garage_paint","pos":[-0.7306047833040452,1.2,1.2999999999999996],"normal":[-0.12190746442795701,0.9915188263107245,0.04504428030449207],"size":0.42},{"kind":"dino","mesh":"Service_Door_REAR_Paint_garage_paint","pos":[-0.7,0.8,-2.1156681647446427],"normal":[0.0004569005147057288,-0.001236542089365338,-0.999999131102413],"size":0.42},{"kind":"dino","mesh":"Spare_Wheel_Paint_garage_paint","pos":[-0.2799999999999998,0.8700000000000001,-2.448631076194386],"normal":[-0.6169455947253178,-0.3455085899205786,-0.7071081582333197],"size":0.42},{"kind":"star","mesh":"Service_Door_FL_Paint_garage_paint_side_cladding","pos":[0.9204148101597838,0.6477630436420441,0.4884704053401947],"normal":[0.9969605884129454,-0.07789658277852561,-0.001306729789123932],"size":0.36},{"kind":"star","mesh":"Service_Door_FR_Paint_garage_paint_side_cladding","pos":[-0.9204336811956253,0.6477630436420441,0.4884701669216156],"normal":[-0.9960146855203149,-0.08917978177567466,-0.0013087208683692886],"size":0.36},{"kind":"star","mesh":"Service_Door_RL_Paint_garage_paint_side_cladding","pos":[0.9208582228130986,0.6467826664447784,-0.3968805596232414],"normal":[0.9973154511847366,-0.07304825033505594,0.005083694638006503],"size":0.36},{"kind":"star","mesh":"Service_Door_RR_Paint_garage_paint_side_cladding","pos":[-0.920526088795441,0.6467909216880798,-0.3968806825578213],"normal":[-0.9969395416175363,-0.07809665401775057,0.0035302961134344533],"size":0.36},{"kind":"flame","mesh":"pajero_body","pos":[-0.5,0.65,2.3972576493399824],"normal":[-0.11874801048235452,7.831933278466797e-05,0.9929244200202576],"size":0.36},{"kind":"flame","mesh":"pajero_body","pos":[0.5,0.65,2.3971510361383093],"normal":[0.14336636118862922,-0.001745547287093568,0.9896681461703212],"size":0.36}],"spray":[{"n":"pajero_bodyEXP001","p":[62],"i":0,"m":[-0.04786,0,0.19419,0,-0.11615,0.16028,-0.02863,0,-0.15562,-0.11962,-0.03835,0,-0.90928,0.55,-1.7,1],"c":"#e44b43"},{"n":"Service_Door_FR_Paint_garage_paint","p":[14,5],"i":0,"m":[-0.00025,0,0.2,0,-0.00974,0.19976,-1e-05,0,-0.19976,-0.00974,-0.00025,0,-0.0384,0.07,-0.996,1],"c":"#e44b43"},{"n":"Service_Hood_Paint_garage_paint","p":[16,0],"i":0,"m":[0.19851,0.02441,0,0,-0.0011,0.00894,-0.1998,0,-0.02438,0.1983,0.00901,0,-0.7306,0.01,0.31,1],"c":"#e44b43"},{"n":"Service_Door_REAR_Paint_garage_paint","p":[1,5],"i":0,"m":[-0.2,0,-9e-05,0,0,0.2,-0.00025,0,9e-05,-0.00025,-0.2,0,0.075,-0.28,-0.01367,1],"c":"#e44b43"},{"n":"Spare_Wheel_Paint_garage_paint","p":[1,6,4],"i":0,"m":[-0.1507,0,0.13149,0,-0.04543,0.18768,-0.05207,0,-0.12339,-0.0691,-0.14142,0,-0.28,-0.155,-0.14863,1],"c":"#e44b43"},{"n":"Service_Door_FL_Paint_garage_paint_side_cladding","p":[12,6],"i":0,"m":[-0.00022,0,-0.17,0,0.01324,0.16948,-2e-05,0,0.16948,-0.01324,-0.00022,0,0.06541,-0.18224,-0.45753,1],"c":"#358bd0"},{"n":"Service_Door_FR_Paint_garage_paint_side_cladding","p":[14,6],"i":0,"m":[-0.00022,0,0.17,0,-0.01516,0.16932,-2e-05,0,-0.16932,-0.01516,-0.00022,0,-0.06543,-0.18224,-0.45753,1],"c":"#358bd0"},{"n":"Service_Door_RL_Paint_garage_paint_side_cladding","p":[13,6],"i":0,"m":[0.00087,0,-0.17,0,0.01242,0.16955,6e-05,0,0.16954,-0.01242,0.00086,0,0.06086,-0.18322,-0.26088,1],"c":"#358bd0"},{"n":"Service_Door_RR_Paint_garage_paint_side_cladding","p":[15,6],"i":0,"m":[0.0006,0,0.17,0,-0.01328,0.16948,5e-05,0,-0.16948,-0.01328,0.0006,0,-0.06053,-0.18321,-0.26088,1],"c":"#358bd0"},{"n":"pajero_body","p":[32],"i":0,"m":[0.1688,0,0.02019,0,0,0.17,-1e-05,0,-0.02019,1e-05,0.1688,0,-0.5,0.65,2.39726,1],"c":"#358bd0"},{"n":"pajero_body","p":[32],"i":0,"m":[0.16824,0,-0.02437,0,4e-05,0.17,0.00029,0,0.02437,-0.0003,0.16824,0,0.5,0.65,2.39715,1],"c":"#358bd0"}],"service":{}};
 assert(validPublicRecipe(old));assert(validRecipe(old));const bumper={...old,stickers:old.stickers.map(x=>x.mesh==='pajero_body'?{...x,mesh:'Body_PaintBumper_garage_paint'}:x),spray:old.spray};assert(validPublicRecipe(bumper));const dab={n:'Body_PaintBumper_garage_paint',p:[32],i:0,m:[0.1685,0,-0.02255,0,0.00001,0.17,0.00007,0,0.02255,-0.00007,0.1685,0,0.5,0.65,2.39895,1],c:'#358bd0'};assert(validPublicRecipe({...bumper,spray:[dab]}));
});

test('Transporter public model, real mesh surfaces and cargo choices are strict; v3 cannot overwrite',async()=>{
 const base={name:'transporter-t6-original',color:'#358bd0',wheels:{front:'steel',rear:'allterrain'},extra:['rack'],door:'original',stickers:[],service:{cargoL:'crate',cargoR:'gear',FR:'#dba53e'}};
 assert(validPublicRecipe(base));assert(validRecipe({...base,spray:[]}));
 for(const bad of [{...base,service:{cargoRack:'dualspare'}},{...base,service:{cargoL:'bag'}},{...base,extra:['winch']},{...base,door:'glazed'},{...base,wheels:{front:'crawler',rear:'steel'}}])assert(!validPublicRecipe(bad));
 const c=setup();try{
  const snap={...snapshot(),current:{...base,spray:[]}};const a=await create(c,snap);c.advance(1500);
  const old={...snap,current:recipe('boxy-off-roader')};let r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'3'}});assert.equal(r.status,428);
  r=await c.make('GET',undefined,a.token);assert.deepEqual((await r.json()).snapshot,snap);
  r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'4'}});assert.equal(r.status,200);
  const {entry,authorToken}=await publish(c,base);c.advance(1500);const path='/v1/gallery/'+entry.id;
  const oldpub={...base};delete oldpub.service;r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'3'}});assert.equal(r.status,428);
  r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'4'}});assert.equal(r.status,200);
 }finally{c.close();}
});

test('Remastered independent model, strict recipe and v4 overwrite guard',async()=>{
 const base={name:'pajero-iv-2011-remastered',color:'#358bd0',wheels:{front:'steel',rear:'allterrain'},extra:['rack'],door:'original',stickers:[],service:{cargoL:'crate',cargoR:'bag',FR:'#dba53e'}};
 assert(validPublicRecipe(base));assert(validRecipe({...base,spray:[]}));
 for(const bad of [{...base,service:{cargoRack:'dualspare'}},{...base,service:{cargoL:'gear'}},{...base,extra:['winch']},{...base,door:'glazed'},{...base,wheels:{front:'cream',rear:'steel'}}])assert(!validPublicRecipe(bad));
 const c=setup();try{
  const snap={...snapshot(),current:{...base,spray:[]}};const a=await create(c,snap);c.advance(1500);
  const old={...snap,current:recipe('boxy-off-roader')};let r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'4'}});assert.equal(r.status,428);
  r=await c.make('GET',undefined,a.token);assert.deepEqual((await r.json()).snapshot,snap);
  r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'5'}});assert.equal(r.status,200);
  const {entry,authorToken}=await publish(c,base);c.advance(1500);const path='/v1/gallery/'+entry.id;
  const oldpub={...base};delete oldpub.service;r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'4'}});assert.equal(r.status,428);
  r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'5'}});assert.equal(r.status,200);
 }finally{c.close();}
});

test('remastered surface names and bounds are separate from obsolete Pajero geometry',async()=>{
 const {validPublicSpray,validPublicSticker}=await import('../public/gallery-catalog.js');
 const {PUBLIC_SPRAY_SURFACES}=await import('../public/gallery-spray-surfaces.js');
 const name='pajero-iv-2011-remastered',surfaces=PUBLIC_SPRAY_SURFACES[name];assert.equal(Object.keys(surfaces).length,13);
 for(const [n,s] of Object.entries(surfaces)){
  const centre=s.lo.map((v,i)=>(v+s.hi[i])/2),dab={n,p:s.path,i:0,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,...centre,1],c:'#358bd0'};
  assert(validPublicSpray(name,dab),n);assert(!validPublicSpray(name,{...dab,m:[...dab.m.slice(0,12),100,0,0,1]}));
 }
 assert(!validPublicSticker(name,{kind:'star',mesh:'Body_PaintBumper_garage_paint',pos:[0,.65,2.4],normal:[0,0,1],size:.3}));
 assert(PUBLIC_SPRAY_SURFACES['pajero-iv-2011-original'].Body_PaintBumper_garage_paint);
});

test('physical suspension bounded by real model type; marker5 can read but cannot drop new variant on sync or gallery PUT',async()=>{
 const p={name:'pajero-iv-2011-original',color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[],service:{FR:'lifted',FL:'stock'}};const h={...p,name:'hilux-2016-original',service:{RL:'reinforced',FL:'lifted'}},r={...p,name:'pajero-iv-2011-remastered'};
 for(const a of [p,h,r]){assert(validPublicRecipe(a));assert(validRecipe({...a,spray:[]}));}
 for(const a of [{...p,service:{RL:'reinforced'}},{...h,service:{RL:'lifted'}},{...h,service:{FL:'reinforced'}},{...p,service:{FR:'arbitrary'}},{...p,name:'transporter-t6-original'}])assert(!validPublicRecipe(a));
 const c=setup();try{
 const snap={...snapshot(),current:{...p,spray:[]}};const a=await create(c,snap);c.advance(1500);const clean={...p};delete clean.service;const old={...snap,current:{...clean,spray:[]}};
 let z=await c.make('GET',undefined,a.token);assert.deepEqual((await z.json()).snapshot,snap);z=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'5'}});assert.equal(z.status,428);z=await c.make('GET',undefined,a.token);assert.deepEqual((await z.json()).snapshot,snap);z=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'6'}});assert.equal(z.status,200);
 const {entry,authorToken}=await publish(c,p);c.advance(1500);const path='/v1/gallery/'+entry.id;z=await c.make('PUT',{revision:1,recipe:clean},authorToken,{path,headers:{'X-Garage-Service-Version':'5'}});assert.equal(z.status,428);z=await c.make('GET',undefined,undefined,{path});assert.deepEqual((await z.json()).entry.recipe.service,p.service);z=await c.make('PUT',{revision:1,recipe:clean},authorToken,{path,headers:{'X-Garage-Service-Version':'6'}});assert.equal(z.status,200);
 }finally{c.close();}
});

test('Niva independent model, actual surfaces and supported service choices; old v6 writes protected',async()=>{
 const base={name:'niva-legend-2021-original',color:'#3ca969',wheels:{front:'steel',rear:'allterrain'},extra:['rack'],door:'original',stickers:[],service:{battery:'#dca944'}};
 assert(validPublicRecipe(base));assert(validRecipe({...base,spray:[]}));
 for(const bad of [{...base,service:{FL:'lifted'}},{...base,service:{sleeper:'platform'}},{...base,extra:['aurora560']},{...base,extra:['caravan']},{...base,wheels:{front:'pajero-mt',rear:'steel'}}])assert(!validPublicRecipe(bad));
 const {validPublicSpray}=await import('../public/gallery-catalog.js');const {PUBLIC_SPRAY_SURFACES}=await import('../public/gallery-spray-surfaces.js');const surfaces=PUBLIC_SPRAY_SURFACES[base.name];assert.equal(Object.keys(surfaces).length,6);
 for(const [n,s] of Object.entries(surfaces)){
  const centre=s.lo.map((v,i)=>(v+s.hi[i])/2),dab={n,p:s.path,i:0,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,...centre,1],c:'#358bd0'};assert(validPublicSpray(base.name,dab));assert(!validPublicSpray(base.name,{...dab,m:[...dab.m.slice(0,12),100,0,0,1]}));}
 const c=setup();try{
  const snap={...snapshot(),current:{...base,spray:[]}};const a=await create(c,snap);c.advance(1500);const old={...snap,current:recipe('boxy-off-roader')};let r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'6'}});assert.equal(r.status,428);
  r=await c.make('GET',undefined,a.token);assert.deepEqual((await r.json()).snapshot,snap);
  r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'7'}});assert.equal(r.status,200);
  const {entry,authorToken}=await publish(c,base);c.advance(1500);const path='/v1/gallery/'+entry.id;
  const oldpub={...base};delete oldpub.service;r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'6'}});assert.equal(r.status,428);
  r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'7'}});assert.equal(r.status,200);
 }finally{c.close();}
});

test('UAZ Combi independent model: precise paint surfaces, precise model-specific service, old v7 writes protected',async()=>{
 const base={name:'uaz-390995-combi-original',color:'#3ca969',wheels:{front:'steel',rear:'allterrain'},extra:['rack'],door:'original',stickers:[],service:{cargoL:'crate',cargoR:'gear'}};
 assert(validPublicRecipe(base));assert(validRecipe({...base,spray:[]}));
 for(const bad of [{...base,service:{FL:'lifted'}},{...base,service:{battery:'#ffffff'}},{...base,service:{cargoRack:'dualspare'}},{...base,service:{sleeper:'platform'}},{...base,extra:['aurora560']},{...base,extra:['caravan']},{...base,wheels:{front:'pajero-mt',rear:'steel'}}])assert(!validPublicRecipe(bad));
 const {validPublicSpray}=await import('../public/gallery-catalog.js');const {PUBLIC_SPRAY_SURFACES}=await import('../public/gallery-spray-surfaces.js');const surfaces=PUBLIC_SPRAY_SURFACES[base.name];assert.equal(Object.keys(surfaces).length,7);
 for(const [n,s] of Object.entries(surfaces)){
  const centre=s.lo.map((v,i)=>(v+s.hi[i])/2),dab={n,p:s.path,i:0,m:[.2,0,0,0,0,.2,0,0,0,0,.2,0,...centre,1],c:'#358bd0'};assert(validPublicSpray(base.name,dab));assert(!validPublicSpray(base.name,{...dab,m:[...dab.m.slice(0,12),100,0,0,1]}));}
 const c=setup();try{
  const snap={...snapshot(),current:{...base,spray:[]}};const a=await create(c,snap);c.advance(1500);const old={...snap,current:recipe('boxy-off-roader')};let r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'7'}});assert.equal(r.status,428);
  r=await c.make('GET',undefined,a.token);assert.deepEqual((await r.json()).snapshot,snap);
  r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'8'}});assert.equal(r.status,200);
  const {entry,authorToken}=await publish(c,base);c.advance(1500);const path='/v1/gallery/'+entry.id;
  const oldpub={...base};delete oldpub.service;r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'7'}});assert.equal(r.status,428);
  r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'8'}});assert.equal(r.status,200);
 }finally{c.close();}
});

// V9 preserves newly representable saved parts and wheels without forcing all old clients off existing records.
test('v9 supports real new/Vinish service and preserves it from v8 overwrite',async()=>{
 const base={name:'niva-legend-2021-original',color:null,wheels:{front:'crawler',rear:'steel'},extra:[],door:'original',stickers:[],service:{FL:'reinforced',cargoL:'crate'}};
 const vinish={...base,name:'boxy-off-roader',service:{FR:'lifted',cargoR:'gear'}},uaz={...base,name:'uaz-390995-combi-original',service:{FL:'reinforced',battery:'#dca944',cargoL:'gear'}},t6={...base,name:'transporter-t6-original',wheels:{front:'steel',rear:'allterrain'},service:{FL:'reinforced',RL:'stock'}};
 const van={...base,name:'ambulance-van',wheels:{front:'original',rear:'original'},service:{FL:'air-heavy',RR:'stock',cargoL:'crate'}},bus={...base,name:'school-bus',wheels:{front:'original',rear:'original'},service:{FR:'reinforced',cargoR:'gear'}},tipper={...base,name:'tipper-dump-truck',wheels:{front:'original',rear:'original'},service:{F2L:'reinforced',R2R:'stock',workLoad:'gravel',cargoL:'crate'}};
 for(const a of [base,vinish,uaz,t6,van,bus,tipper]){assert(validPublicRecipe(a));assert(validRecipe({...a,spray:[]}));}
 for(const a of [{...van,service:{FL:'lifted'}},{...bus,service:{FR:'air-heavy'}},{...bus,service:{F2L:'reinforced'}},{...tipper,service:{RL:'lifted'}},{...tipper,service:{workLoad:'crawler'}},{...bus,service:{workLoad:'gravel'}}])assert(!validPublicRecipe(a));
 for(const a of [{...base,name:'sedan'},{...uaz,service:{FL:'lifted'}},{...t6,service:{RL:'lifted'}},{...vinish,service:{cargoRack:'dualspare'}}])assert(!validPublicRecipe(a));
 const c=setup();try{const snap={...snapshot(),current:{...base,spray:[]}};const a=await create(c,snap);c.advance(1500);const old={...snap,current:recipe('boxy-off-roader')};let r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'8'}});assert.equal(r.status,428);r=await c.make('GET',undefined,a.token);assert.deepEqual((await r.json()).snapshot,snap);r=await c.make('PUT',{revision:1,snapshot:old},a.token,{headers:{'X-Garage-Service-Version':'9'}});assert.equal(r.status,200);
 const {entry,authorToken}=await publish(c,vinish);c.advance(1500);const path='/v1/gallery/'+entry.id;const oldpub={...vinish};delete oldpub.service;r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'8'}});assert.equal(r.status,428);r=await c.make('GET',undefined,undefined,{path});assert.deepEqual((await r.json()).entry.recipe.service,vinish.service);r=await c.make('PUT',{revision:1,recipe:oldpub},authorToken,{path,headers:{'X-Garage-Service-Version':'9'}});assert.equal(r.status,200);
 }finally{c.close();}
});

for(const {car,version:minVersion} of [
 {version:15,car:{...taiga(),extra:['snowblower','lighttower','towhitch']}},
 {version:10,car:taiga()},
 {version:12,car:toros()},
 {version:13,car:shaman()},
 {version:14,car:{...shaman(),extra:['snowblower','lighttower']}},
 {version:14,car:{...toros(),extra:['bogtipper']}},
 {version:14,car:{...taiga(),extra:['rooftent','boattow','towhitch']}}
])test(car.name+' v'+minVersion+' accepts measured surfaces and guards cloud and gallery writes from older clients',async()=>{
 const [dab]=car.spray;
 assert(validRecipe(car));
 assert(validPublicRecipe(car));
 for(const invalid of [{extra:['rack','roofbox']},{service:{sleeper:'platform',cargoL:'bag'}},
   {service:{RR:'reinforced'}},{service:{F2R:'reinforced'}},{service:{F3L:'lifted'}},
   {stickers:[{...car.stickers[0],mesh:'Seat'}]},
   {spray:[{...dab,n:'uaz_body'}]},{spray:[{...dab,p:[dab.p[0],2]}]},{spray:[{...dab,m:[...dab.m.slice(0,14),3,1]}]}])
   assert(!validPublicRecipe({...car,...invalid}));
 const c=setup();
 try{
   const snap={...snapshot(),current:car},a=await create(c,snap);
   const {entry,authorToken}=await publish(c,car);
   const path='/v1/gallery/'+entry.id;
   c.advance(1500);
   for(const [version,status] of [[String(minVersion-1),428],[String(minVersion),200]]){
     const headers={'X-Garage-Service-Version':version};
     const updated={...car,service:{sleeper:'platform',RL:'stock'}};
     const backup=await c.make('PUT',{revision:1,snapshot:{...snap,current:updated}},a.token,{headers});
     assert.equal(backup.status,status);
     const gallery=await c.make('PUT',{revision:1,recipe:updated},authorToken,{path,headers});
     assert.equal(gallery.status,status);
     const read=await c.make('GET',undefined,undefined,{path});
     const stored=(await read.json()).entry.recipe;
     assert.deepEqual(stored.service,status===200?updated.service:car.service);
     assert.deepEqual(stored.extra,[...car.extra].sort());
     assert.deepEqual(stored.spray,[dab]);
   }
 }finally{c.close();}
});

function taiga(){
 const dab={n:'Service_Hood_garage_paint_Taiga',p:[10,1],i:0,c:'#f2bd34',
    m:[.2,0,0,0,0,0,-.2,0,0,.2,0,0,.2,.01,.5,1]};
 const car={name:'taiga-4x4',color:'#358bd0',wheels:{front:'extreme',rear:'pajero-mt'},
   door:'original',extra:['rackspare','winch','trailer'],service:{FL:'lifted',cargoR:'bag',battery:'#526c7c'},
   stickers:[{kind:'star',mesh:'Taiga_Porcelain',pos:[0,1.98,-.2],normal:[0,1,0],size:.6}],spray:[dab]};
 return car;
}

function shaman(){
 const car=toros();
 const hood='Service_Hood_garage_paint_Shaman';
 return {...car,name:'shaman-8x8',
   service:{...car.service,F2R:'lifted',R2L:'stock',F2L:'stock',R2R:'lifted'},
   stickers:[{...car.stickers[0],mesh:hood,pos:[.2,1.685,2.624]}],
   spray:[{...car.spray[0],n:hood}]};
}

function toros(){
 const hood='Service_Hood_garage_paint_Toros';
 return {name:'toros-4x4',color:'#358bd0',wheels:{front:'extreme',rear:'sand'},
   door:'original',extra:['cargo','light'],service:{FL:'lifted',cargoR:'bag',battery:'#526c7c'},
   stickers:[{kind:'star',mesh:hood,pos:[.2,.012,.42],normal:[0,1,0],size:.4}],
   spray:[{n:hood,p:[8,1],i:0,c:'#f2bd34',m:[.2,0,0,0,0,0,-.2,0,0,.2,0,0,.2,.012,.42,1]}]};
}

test('Pajero Garage and Studio keep workshop data and their distinct hood surfaces across cloud and gallery updates',async()=>{
 for(const [name,root] of [['pajero-iv-adapted',10],['pajero-iv-studio',9]]){
  const hood='Service_Hood_Paint_garage_paint';
  const dab={n:hood,p:[root,0],i:0,c:'#358bd0',m:[.2,0,0,0,0,0,-.2,0,0,.2,0,0,.12,1.1,1.6,1]};
  const car={name,color:null,wheels:{front:'pajero-mt',rear:'steel'},door:'original',extra:['rackspare','trailer'],
   service:{battery:'#526c7c',FR:'lifted',cargoL:'crate',cargoR:'bag'},
   stickers:[{kind:'star',mesh:hood,pos:[.12,1.1,1.6],normal:[0,1,0],size:.6}],spray:[dab]};
  assert(validRecipe(car)&&validPublicRecipe(car));
  for(const service of [{FR:'reinforced'},{cargoL:'bag',sleeper:'platform'},{battery:'#ffffff'}]){
   assert(!validRecipe({...car,service}));
   assert(!validPublicRecipe({...car,service}));
  }
  assert(!validPublicRecipe({...car,spray:[{...dab,p:[19-root,0]}]}));
  assert(!validPublicRecipe({...car,extra:['sleeper']}));
  if(name==='pajero-iv-adapted')assert(!validRecipe({...car,extra:['sleeper']}));
  else assert(!validPublicRecipe({...car,wheels:{front:'extreme',rear:'steel'}}));
  const c=setup();
  try{
   const snap=snapshot();
   if(name==='pajero-iv-adapted')snap.records[0].recipe=car;
   else snap.current=car;
   const {token}=await create(c,snap),{entry,authorToken}=await publish(c,car);
   const path='/v1/gallery/'+entry.id;
   const bed=name==='pajero-iv-adapted'?{extra:['sleeper'],service:{FR:'stock'}}:{service:{FR:'stock',sleeper:'platform'}};
   const updated={...car,...bed},next={...snap,current:updated};
   c.advance(1600);
   for(const [version,status] of [['10',428],['11',200]]){
    const headers={'X-Garage-Service-Version':version};
    const payload=status===428?snapshot():next;
    assert.equal((await c.make('PUT',{revision:1,snapshot:payload},token,{headers})).status,status);
    const saved=await (await c.make('GET',undefined,token)).json();
    assert.deepEqual(saved.snapshot,status===428?snap:next);
    assert.equal((await c.make('PUT',{revision:1,recipe:updated},authorToken,{path,headers})).status,status);
    const read=await (await c.make('GET',undefined,undefined,{path})).json();
    assert.deepEqual(read.entry.recipe.service,status===428?car.service:updated.service);
    assert.deepEqual(read.entry.recipe.spray,[dab]);
   }
  }finally{c.close();}
 }
});

test('v10 can still save a plain Garage but cannot erase new panel paint without service fields',async()=>{
 const c=setup();
 try{
  const car={...recipe('pajero-iv-adapted'),stickers:[],spray:[]};
  const snap={...snapshot(),current:car}, {token}=await create(c,snap);
  const headers={'X-Garage-Service-Version':'10'};
  c.advance(1600);
  assert.equal((await c.make('PUT',{revision:1,snapshot:snap},token,{headers})).status,200);
  const sticker={...recipe().stickers[0],mesh:'Spare_Wheel_garage_paint_Pajero'};
  const painted={...snap,current:{...car,stickers:[sticker]}};
  c.advance(1600);
  assert.equal((await c.make('PUT',{revision:2,snapshot:painted},token,{headers:{'X-Garage-Service-Version':'11'}})).status,200);
  c.advance(1600);
  assert.equal((await c.make('PUT',{revision:3,snapshot:snap},token,{headers})).status,428);
 }finally{c.close();}
});

test('expedition gear follows model and slot limits and survives a legacy collection sync',async()=>{
 for(const name of ['taiga-4x4','pajero-iv-adapted','pajero-iv-studio']){
  const car={...pub(name),extra:['rooftent','boattow','towhitch'],spray:[]};
  assert(validPublicRecipe(car));
  for(const extra of ['trailer','rack','lighttower'])assert(!validPublicRecipe({...car,extra:[...car.extra,extra]}));
 }
 assert(validPublicRecipe({...shaman(),extra:['bogtipper']}));
 assert(validPublicRecipe({...toros(),extra:['lighttower']}));
 assert(!validPublicRecipe({...pub('sedan'),extra:['rooftent']}));
 const c=setup();
 try{
  const snap=snapshot();
  snap.records[0].recipe={...toros(),extra:['bogtipper']};
  const {token}=await create(c,snap);
  c.advance(1500);
  const replace=version=>c.make('PUT',{revision:1,snapshot:snapshot()},token,
   {headers:{'X-Garage-Service-Version':String(version)}});
  assert.equal((await replace(13)).status,428);
  assert.equal((await replace(14)).status,200);
 }finally{c.close();}
});

test('v15 protects six-wheel and legacy off-road builds in both stores',async()=>{
 for(const name of ['tundra-6x6','rock-crawler','boxy-off-roader']){
  const service=name==='tundra-6x6'?{R2L:'lifted',R2R:'stock'}:{};
  const car={...pub(name),service,extra:['rooftent','snowblower','bogtipper'],spray:[]};
  assert(validPublicRecipe(car),name);
  if(name==='tundra-6x6')for(const bad of [{F2L:'lifted'},{sleeper:'platform'}])assert(!validPublicRecipe({...car,service:bad}));
  for(const t of ['plow','winch','trailer','rack'])assert(!validPublicRecipe({...car,extra:[...car.extra,t]}));
  const c=setup();
  try{
   const snap=snapshot();snap.records[0].recipe=car;
   const {token}=await create(c,snap);
   const {entry,authorToken}=await publish(c,car);
   assert.deepEqual(entry.recipe.extra,[...car.extra].sort());
   c.advance(1600);
   for(const [version,status] of [['14',428],['15',200]]){
    const headers={'X-Garage-Service-Version':version};
    assert.equal((await c.make('PUT',{revision:1,snapshot:snapshot()},token,{headers})).status,status);
    assert.equal((await c.make('PUT',{revision:1,recipe:pub()},authorToken,{path:'/v1/gallery/'+entry.id,headers})).status,status);
   }
  }finally{c.close();}
 }
});
