// Anonymous opt-in garage backups. Cloudflare D1 holds only bounded recipes and
// the SHA-256 digest of a random bearer key, never models, thumbnail pixels or identity.
const PAGES_ORIGIN='https://tenderfire.github.io',OLD_SITES_ORIGIN='https://my-garage-workshop.tfirepp.chatgpt.site';
const VERIFY_URL='https://challenges.cloudflare.com/turnstile/v0/siteverify';
const CHALLENGE_ACTION='garage-create',CHALLENGE_TTL_MS=300000,MAX_CHALLENGE_LENGTH=2048;
function frontOrigin(env){
 try{const u=new URL(env.FRONT_ORIGIN);return u.protocol==='https:'&&u.origin===env.FRONT_ORIGIN&&!u.username&&!u.password&&!u.search&&!u.hash?u.origin:null;}
 catch{return null}
}
function originAllowed(origin,front,env){return origin===front||origin===PAGES_ORIGIN||(env.ALLOW_OLD_SITES_ORIGIN==='true'&&origin===OLD_SITES_ORIGIN);}
export const MAX_SNAPSHOT_BYTES=1536*1024,MAX_REQUEST_BYTES=MAX_SNAPSHOT_BYTES+512,MAX_RECORDS=120;
const MAX_GARAGES=250,CREATE_PER_HOUR=20,MIN_UPDATE_MS=1200,HOUR_MS=3600000;
const SAFE_HEADERS=Object.freeze({'Cache-Control':'no-store, private, max-age=0','Pragma':'no-cache','Vary':'Origin','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
const METHODS=['GET','POST','PUT','DELETE','OPTIONS'];
const REQUIRE=['name','color','wheels','extra','door','stickers','spray'];
const SLUG=/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/;
const HEX=/^#[0-9a-f]{6}$/i;
const TOKEN=/^g1_[A-Za-z0-9_-]{43}$/;
const encoder=new TextEncoder();
const jsonType=/^application\/json(?:\s*;|\s*$)/i;
const owned=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const EMPTY=Object.freeze([]),STICKER_KEYS=['kind','mesh','pos','normal','size'],SPRAY_KEYS=['n','p','i','m','c'],RECORD_KEYS=['id','recipe','created'],WHEEL_KEYS=['front','rear'],SNAP_KEYS=['schema','records','completed','storyDone'],SNAP_OPT=['current'];
const exact=(v,required,optional=EMPTY)=>{
 if(!plain(v))return false;
 const n=Object.keys(v);
 if(n.length<required.length||n.length>required.length+optional.length||!required.every(k=>owned(v,k)))return false;
 return n.length===required.length||n.every(k=>required.includes(k)||optional.includes(k));
};
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const number=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<10000;
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(number);
const slug=v=>typeof v==='string'&&SLUG.test(v)&&!TOKEN.test(v);
const meshName=v=>typeof v==='string'&&v.length<=180&&!/[\x00-\x1f\x7f]/.test(v)&&!/(?:^data:|^https?:\/\/|g1_[A-Za-z0-9_-]{43})/i.test(v)&&!/^[A-Za-z0-9+/=_-]{120,}$/.test(v);
const noDuplicate=(a)=>new Set(a).size===a.length;
const sticker=v=>exact(v,STICKER_KEYS)&&slug(v.kind)&&meshName(v.mesh)&&vector(v.pos,3)&&vector(v.normal,3)&&typeof v.size==='number'&&v.size>.05&&v.size<2;
const spray=v=>exact(v,SPRAY_KEYS)&&meshName(v.n)&&Array.isArray(v.p)&&v.p.length<=24&&v.p.every(i=>int(i,0,4095))&&int(v.i,0,63)&&vector(v.m,16)&&typeof v.c==='string'&&HEX.test(v.c);
export function validRecipe(v){
 return exact(v,REQUIRE)&&slug(v.name)&&(v.color===null||typeof v.color==='string'&&HEX.test(v.color))&&
 exact(v.wheels,WHEEL_KEYS)&&slug(v.wheels.front)&&slug(v.wheels.rear)&&
 Array.isArray(v.extra)&&v.extra.length<=64&&v.extra.every(slug)&&noDuplicate(v.extra)&&slug(v.door)&&
 Array.isArray(v.stickers)&&v.stickers.length<=24&&v.stickers.every(sticker)&&
 Array.isArray(v.spray)&&v.spray.length<=1600&&v.spray.every(spray);
}
const record=v=>exact(v,RECORD_KEYS)&&typeof v.id==='string'&&v.id.length>=8&&v.id.length<=80&&slug(v.id)&&int(v.created,0,8640000000000000)&&validRecipe(v.recipe);
export function validSnapshot(v){
 return exact(v,SNAP_KEYS,SNAP_OPT)&&v.schema===1&&
 Array.isArray(v.records)&&v.records.length<=MAX_RECORDS&&v.records.every(record)&&noDuplicate(v.records.map(r=>r.id))&&
 Array.isArray(v.completed)&&v.completed.length<=256&&v.completed.every(n=>int(n,0,10000))&&noDuplicate(v.completed)&&
 Array.isArray(v.storyDone)&&v.storyDone.length<=256&&v.storyDone.every(slug)&&noDuplicate(v.storyDone)&&
 (!owned(v,'current')||validRecipe(v.current));
}

class RequestError extends Error{constructor(status,error){super(error);this.status=status;this.code=error;}}
function requireJson(req){
 if(!jsonType.test(req.headers.get('Content-Type')||''))throw new RequestError(415,'unsupported_media_type');
 const n=req.headers.get('Content-Length');if(n!==null&&(!/^\d+$/.test(n)||Number(n)>MAX_REQUEST_BYTES))throw new RequestError(413,'payload_too_large');
 if(!req.body)throw new RequestError(400,'invalid_request');
}
async function boundedJSON(req){
 requireJson(req);const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true}),parts=[];let total=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;
   if(total>MAX_REQUEST_BYTES){await reader.cancel();throw new RequestError(413,'payload_too_large');}
   parts.push(decoder.decode(value,{stream:true}));
  }
  parts.push(decoder.decode());return JSON.parse(parts.join(''));
 }catch(e){if(e instanceof RequestError)throw e;throw new RequestError(400,'invalid_request');}
 finally{reader.releaseLock();}
}
function serializeSnapshot(value){
 if(!validSnapshot(value))throw new RequestError(400,'invalid_snapshot');
 const text=JSON.stringify(value);
 if(encoder.encode(text).byteLength>MAX_SNAPSHOT_BYTES)throw new RequestError(413,'payload_too_large');
 return text;
}
function cors(origin,add={}){
 return {...SAFE_HEADERS,...(origin?{'Access-Control-Allow-Origin':origin,'Access-Control-Expose-Headers':'Retry-After'}:{}),...add};
}
function response(origin,status,value,add={}){
 if(value===undefined)return new Response(null,{status,headers:cors(origin,add)});
 return new Response(JSON.stringify(value),{status,headers:cors(origin,{'Content-Type':'application/json; charset=utf-8',...add})});
}
function rate(origin,retryAfter,code='rate_limited'){return response(origin,429,{error:code},{'Retry-After':String(Math.max(1,Math.ceil(retryAfter)))});}
function auth(req){const h=req.headers.get('Authorization')||'';const m=/^Bearer (.+)$/i.exec(h);return m&&TOKEN.test(m[1])?m[1]:null;}
function token(){const bytes=crypto.getRandomValues(new Uint8Array(32));return 'g1_'+btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');}
async function hash(t){const b=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(t)));return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');}
// All stored snapshot JSON passed the strict validator and is canonicalized.
// Embed that already-serialized value to avoid a second large parse/stringify
// on GET, conflict and successful write within the Workers Free CPU budget.
function snapshotResponse(origin,status,revision,text,additional={}){
 const prefix=JSON.stringify({...additional,revision}).slice(0,-1);
 return new Response(prefix+',"snapshot":'+text+'}',{status,headers:cors(origin,{'Content-Type':'application/json; charset=utf-8'})});
}
function select(db,h){return db.prepare('SELECT revision, snapshot, updated_at FROM garages WHERE key_hash=?').bind(h).first();}
function countChange(result){return Number(result?.meta?.changes||0);}

// The global fixed-hour create allowance records no visitor identifiers, IPs or logs.
// One SQL statement handles the quota under simultaneous creates. A failed
// insertion may consume a slot (conservative), never silently creates extra.
async function reserveCreation(db,now){
 const hour=Math.floor(now/HOUR_MS);
 const row=await db.prepare(`INSERT INTO creation_quota(singleton,window_id,used) VALUES(1,?,1)
 ON CONFLICT(singleton) DO UPDATE SET window_id=excluded.window_id,
 used=CASE WHEN creation_quota.window_id=excluded.window_id THEN creation_quota.used+1 ELSE 1 END
 WHERE creation_quota.window_id<excluded.window_id OR (creation_quota.window_id=excluded.window_id AND creation_quota.used<?)
 RETURNING used`).bind(hour,CREATE_PER_HOUR).first();
 return !!row;
}
// The provider independently enforces freshness and single-use. The indexed
// database digest check prevents duplicate local creation even under a
// concurrent replay or unexpected repeated provider success, without storing
// raw Turnstile tokens, IP addresses, or identity.
async function verifyCreation(req,env,expectedHost,db,now,fetcher){
 const raw=req.headers.get('X-Garage-Turnstile')||'';
 if(!raw)throw new RequestError(400,'challenge_required');
 if(raw.length>MAX_CHALLENGE_LENGTH||!/^[!-~]+$/.test(raw))throw new RequestError(400,'challenge_invalid');
 if(typeof env.TURNSTILE_SECRET!=='string'||!env.TURNSTILE_SECRET)throw new RequestError(503,'challenge_unavailable');
 const digest=await hash(raw);
 const seen=await db.prepare('SELECT expires_at FROM consumed_turnstile_tokens WHERE key_hash=?').bind(digest).first();
 if(seen&&seen.expires_at>now())throw new RequestError(400,'challenge_invalid');
 let result;
 try{
  // Exactly challenge + secret. Never pass snapshot, bearer, IP or other req.
  const verify=await fetcher(VERIFY_URL,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:raw}),signal:AbortSignal.timeout(7000)});
  if(!verify.ok)throw Error('Siteverify failed');
  result=await verify.json();
 }catch{throw new RequestError(503,'challenge_unavailable');}
 if(!result||result.success!==true){
  if(result?.['error-codes']?.includes?.('internal-error')||result?.['error-codes']?.includes?.('invalid-input-secret')||result?.['error-codes']?.includes?.('missing-input-secret'))throw new RequestError(503,'challenge_unavailable');
  throw new RequestError(400,'challenge_invalid');
 }
 const checked=now(),issued=Date.parse(result.challenge_ts);
 if(result.hostname!==expectedHost||result.action!==CHALLENGE_ACTION||!Number.isFinite(issued)||issued>checked+30000||checked-issued>CHALLENGE_TTL_MS)throw new RequestError(400,'challenge_invalid');
 // Every successful validation prunes a bounded batch of expired digests;
 // no cron or background activity. One atomic key claim across concurrent calls.
 await db.prepare(`DELETE FROM consumed_turnstile_tokens WHERE key_hash IN
  (SELECT key_hash FROM consumed_turnstile_tokens WHERE expires_at<=? LIMIT 100)`).bind(checked).run();
 const claim=await db.prepare('INSERT INTO consumed_turnstile_tokens(key_hash,expires_at) VALUES(?,?) ON CONFLICT(key_hash) DO NOTHING').bind(digest,checked+CHALLENGE_TTL_MS).run();
 if(countChange(claim)!==1)throw new RequestError(400,'challenge_invalid');
}
export function createHandler(now=()=>Date.now(),fetcher=fetch){
 return async function handler(req,env={}){
  const origin=req.headers.get('Origin'),url=new URL(req.url),front=frontOrigin(env),apiPath=url.pathname.startsWith('/v1/')||url.pathname==='/v1'||url.pathname==='/health';
  // Static assets are served directly by Cloudflare when matched; the Worker
  // fallback covers misses without invoking D1 or requiring a credential.
  if(!apiPath){return env.ASSETS?.fetch?env.ASSETS.fetch(req):response(null,404,{error:'not_found'});}
  if(!front)return response(null,503,{error:'service_unavailable'});
  if(url.origin!==front)return response(null,403,{error:'origin_not_allowed'});
  // Same-origin GET/fetch often omits Origin. Destination must still be the
  // configured exact HTTPS worker origin. CORS is not an auth boundary.
  if(origin!==null&&!originAllowed(origin,front,env))return response(null,403,{error:'origin_not_allowed'});
  if(url.pathname==='/health'&&req.method==='GET'&&!url.search)return response(origin,200,{status:'ok'});
  if(url.pathname!=='/v1/garage'||url.search)return response(origin,404,{error:'not_found'});
  if(req.method==='OPTIONS'){
   const method=(req.headers.get('Access-Control-Request-Method')||'').toUpperCase();
   if(!origin||!METHODS.includes(method)||method==='OPTIONS')return response(origin,405,{error:'method_not_allowed'});
   const wanted=(req.headers.get('Access-Control-Request-Headers')||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
   if(wanted.some(n=>n!=='authorization'&&n!=='content-type'&&!(n==='x-garage-turnstile'&&method==='POST')))return response(origin,400,{error:'invalid_headers'});
   return response(origin,204,undefined,{'Access-Control-Allow-Methods':'GET, POST, PUT, DELETE, OPTIONS','Access-Control-Allow-Headers':method==='POST'?'Authorization, Content-Type, X-Garage-Turnstile':'Authorization, Content-Type','Access-Control-Max-Age':'600'});
  }
  if(!METHODS.includes(req.method))return response(origin,405,{error:'method_not_allowed'},{Allow:'GET, POST, PUT, DELETE, OPTIONS'});
  const db=env.DB;
  if(!db?.prepare)return response(origin,503,{error:'service_unavailable'});
  try{
   if(req.method==='POST'){
    if(req.headers.has('Authorization'))return response(origin,400,{error:'invalid_request'});
    // Header-based challenge lets us authenticate abuse protection before
    // JSON body parsing (especially important under Workers Free's CPU cap).
    requireJson(req); // only headers/body presence, no read
    // Once the global window is full, avoid provider calls and body reads.
    // The later atomic quota claim remains authoritative under concurrency.
    const ms0=now(),hour0=Math.floor(ms0/HOUR_MS),quota=await db.prepare('SELECT used FROM creation_quota WHERE singleton=1 AND window_id=?').bind(hour0).first();
    if(quota&&quota.used>=CREATE_PER_HOUR)return rate(origin,((hour0+1)*HOUR_MS-ms0)/1000);
    await verifyCreation(req,env,new URL(origin||front).hostname,db,now,fetcher);
    const ms=now();
    if(!(await reserveCreation(db,ms)))return rate(origin,((Math.floor(ms/HOUR_MS)+1)*HOUR_MS-ms)/1000);
    const snapshot=await boundedJSON(req),text=serializeSnapshot(snapshot);
    const secret=token(),h=await hash(secret);
    const result=await db.prepare(`INSERT INTO garages(key_hash,revision,snapshot,created_at,updated_at)
      SELECT ?,1,?,?,? WHERE (SELECT COUNT(*) FROM garages)< ?`).bind(h,text,ms,ms,MAX_GARAGES).run();
    if(countChange(result)!==1)return response(origin,503,{error:'backup_capacity'});
    return snapshotResponse(origin,201,1,text,{token:secret});
   }
   const secret=auth(req);if(!secret)return response(origin,401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer'});
   const h=await hash(secret);
   if(req.method==='GET'){const row=await select(db,h);if(!row)return response(origin,401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer'});return snapshotResponse(origin,200,row.revision,row.snapshot);}
   if(req.method==='DELETE'){
    const result=await db.prepare('DELETE FROM garages WHERE key_hash=?').bind(h).run();
    if(countChange(result)!==1)return response(origin,401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer'});
    return response(origin,204);
   }
   // Authenticate before reading a potentially large JSON body. This indexed
   // lookup brings no snapshot bytes into the Worker, and is only an early
   // denial: the subsequent atomic UPDATE still checks key/revision/time.
   const exists=await db.prepare('SELECT revision FROM garages WHERE key_hash=?').bind(h).first();
   if(!exists)return response(origin,401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer'});
   const body=await boundedJSON(req);
   if(!exact(body,['revision','snapshot'])||!int(body.revision,1,Number.MAX_SAFE_INTEGER-1))throw new RequestError(400,'invalid_request');
   const text=serializeSnapshot(body.snapshot);
   const ms=now();
   // Atomic compare-and-swap AND rate limit in one SQL statement. A stale
   // client can see the newer revision but cannot overwrite it.
   const result=await db.prepare(`UPDATE garages SET snapshot=?, revision=revision+1, updated_at=?
      WHERE key_hash=? AND revision=? AND updated_at<=?`).bind(text,ms,h,body.revision,ms-MIN_UPDATE_MS).run();
   if(countChange(result)===1)return snapshotResponse(origin,200,body.revision+1,text);
   const row=await select(db,h);
   if(!row)return response(origin,401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer'});
   if(row.revision!==body.revision)return snapshotResponse(origin,409,row.revision,row.snapshot,{error:'conflict'});
   return rate(origin,(row.updated_at+MIN_UPDATE_MS-ms)/1000);
  }catch(e){
   if(e instanceof RequestError)return response(origin,e.status,{error:e.code});
   // Never log a thrown exception, request or stored value: DB errors may
   // contain bound values, and the request Authorization contains the key.
   return response(origin,503,{error:'service_unavailable'});
  }
 };
}
export default {fetch:createHandler()};
