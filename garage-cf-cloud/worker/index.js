import {fieldGear} from './field-gear.js';
import {cargoCompatible,validServiceSpec,validPublicRecipe,normalizePublicRecipe} from './catalog.js';
// Anonymous opt-in garage backups. Cloudflare D1 holds only bounded recipes and
// the SHA-256 digest of a random bearer key, never models, thumbnail pixels or identity.
import {MAX_PUBLIC_SPRAY_BYTES} from '../public/gallery-catalog.js';
export {validPublicRecipe};
const PAGES_ORIGIN='https://tenderfire.github.io',OLD_SITES_ORIGIN='https://my-garage-workshop.tfirepp.chatgpt.site';
const VERIFY_URL='https://challenges.cloudflare.com/turnstile/v0/siteverify';
const CHALLENGE_ACTION='garage-create',CHALLENGE_PUBLISH='garage-publish',CHALLENGE_TTL_MS=300000,MAX_CHALLENGE_LENGTH=2048;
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
const TOKEN=/^g1_[A-Za-z0-9_-]{43}$/, AUTHOR_TOKEN=/^ga1_[A-Za-z0-9_-]{43}$/;
const encoder=new TextEncoder();
const jsonType=/^application\/json(?:\s*;|\s*$)/i;
const owned=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
// Capability marker only; the established bearer ownership and CAS checks remain mandatory.
function supportsService(req,minimum){
 const header=req.headers.get('X-Garage-Service-Version');
 return /^(?:[2-9]|10|11|12|13|14|15)$/.test(header)&&Number(header)>=minimum;
}
const publicPajero=name=>name==='pajero-iv-adapted'||name==='pajero-iv-studio';
const newPanel=n=>n==='Service_Hood_Paint_garage_paint'||n==='Spare_Wheel_garage_paint_Pajero';
function recipeNeeds11(r){
 if(!publicPajero(r?.name))return false;
 if(Object.keys(r.service||{}).length)return true;
 return r.name==='pajero-iv-adapted'&&(r.spray?.some(d=>newPanel(d.n))||r.stickers?.some(s=>newPanel(s.mesh)));
}
// Both UPDATEs compare the revision read here. Keep prior combinations
// editable by v14, but prevent it dropping newly available attachments.
const originalEquipment=new Map([
 ['shaman-8x8',['snowblower','lighttower']],['toros-4x4',['snowblower','bogtipper']],
 ...['taiga-4x4','pajero-iv-adapted','pajero-iv-studio'].map(n=>[n,['rooftent','boattow']])
]);
function unsupportedGear(req,r){
 if(supportsService(req,15))return false;
 if(r?.name==='tundra-6x6')return true;
 const allowed=supportsService(req,14)?originalEquipment.get(r?.name):null;
 return r?.extra?.some(t=>fieldGear.includes(t)&&!allowed?.includes(t));
}
function incompatibleSnapshot(req,text){
 const legacy=!supportsService(req,9);
 const preWorkshop=!supportsService(req,11);
 const unsupported=r=>unsupportedGear(req,r)||(preWorkshop&&recipeNeeds11(r))||(legacy&&recipeNeeds9(r));
 try{
  const v=JSON.parse(text);
  return unsupported(v.current)||v.records.some(r=>unsupported(r.recipe));
 }catch{return true;}
}
const hasShaman=text=>typeof text==='string'&&text.includes('"name":"shaman-8x8"');
const hasToros=text=>typeof text==='string'&&text.includes('"name":"toros-4x4"');
const hasTaiga=text=>typeof text==='string'&&text.includes('"name":"taiga-4x4"');
// V9 extends previous models' actual capabilities. An older client can read a
// new recipe but must not overwrite those newly representable fields.
const serviceV9Wheels=Object.freeze({'uaz-390995-combi-original':['mudplus','crawler','extreme','sand'],'niva-legend-2021-original':['mudplus','crawler','extreme','sand'],'hilux-2016-original':['extreme','sand'],'soft-top-4x4':['extreme'],'rock-crawler':['extreme'],'expedition-truck':['extreme']});
const oldServiceModels=new Set(['pajero-iv-2011-original','pajero-iv-2011-remastered','hilux-2016-original','transporter-t6-original','niva-legend-2021-original','uaz-390995-combi-original']);
const recipeNeeds9=r=>{if(!r||typeof r!=='object')return false;const n=r.name,extraW=serviceV9Wheels[n];if(extraW&&Object.values(r.wheels||{}).some(w=>extraW.includes(w)))return true;const k=Object.keys(r.service||{});if(!k.length)return false;if(n==='niva-legend-2021-original')return k.some(x=>x!=='battery');if(n==='uaz-390995-combi-original')return k.some(x=>!['cargoL','cargoR'].includes(x));if(n==='transporter-t6-original')return ['FL','FR','RL','RR'].some(x=>['stock','reinforced'].includes(r.service[x]));return !oldServiceModels.has(n);};
const recipeNeeds9Text=text=>{try{return recipeNeeds9(JSON.parse(text));}catch{return true}};
const hasUazText=text=>typeof text==='string'&&text.includes('"name":"uaz-390995-combi-original"');
const hasNivaText=text=>typeof text==='string'&&text.includes('"name":"niva-legend-2021-original"');
const hasPhysicalSuspensionText=text=>typeof text==='string'&&/"(?:FL|FR|RL|RR)"\s*:\s*"(?:stock|lifted|reinforced)"/.test(text);
const hasRemasteredText=text=>typeof text==='string'&&text.includes('"name":"pajero-iv-2011-remastered"');
const hasTransporterText=text=>typeof text==='string'&&text.includes('"name":"transporter-t6-original"');
const hasHiluxText=text=>typeof text==='string'&&text.includes('"name":"hilux-2016-original"');
const hasExtendedServiceText=text=>typeof text==='string'&&/"(?:cargoL|cargoR|sleeper)"\s*:\s*"(?:crate|bag|mat|platform)"/.test(text);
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
const slug=v=>typeof v==='string'&&SLUG.test(v)&&!TOKEN.test(v)&&!AUTHOR_TOKEN.test(v);
const meshName=v=>typeof v==='string'&&v.length<=180&&!/[\x00-\x1f\x7f]/.test(v)&&!/(?:^data:|^https?:\/\/|ga?1_[A-Za-z0-9_-]{43})/i.test(v)&&!/^[A-Za-z0-9+/=_-]{120,}$/.test(v);
const noDuplicate=(a)=>new Set(a).size===a.length;
const sticker=v=>exact(v,STICKER_KEYS)&&slug(v.kind)&&meshName(v.mesh)&&vector(v.pos,3)&&vector(v.normal,3)&&typeof v.size==='number'&&v.size>.05&&v.size<2;
const spray=v=>exact(v,SPRAY_KEYS)&&meshName(v.n)&&Array.isArray(v.p)&&v.p.length<=24&&v.p.every(i=>int(i,0,4095))&&int(v.i,0,63)&&vector(v.m,16)&&typeof v.c==='string'&&HEX.test(v.c);
export function validRecipe(v){
 return exact(v,REQUIRE,['service'])&&(!owned(v,'service')||validServiceSpec(v.name,v.service))&&slug(v.name)&&(v.color===null||typeof v.color==='string'&&HEX.test(v.color))&&
 exact(v.wheels,WHEEL_KEYS)&&slug(v.wheels.front)&&slug(v.wheels.rear)&&
 Array.isArray(v.extra)&&v.extra.length<=64&&v.extra.every(slug)&&noDuplicate(v.extra)&&cargoCompatible(v)&&slug(v.door)&&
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
function requireJson(req,limit=MAX_REQUEST_BYTES){
 if(!jsonType.test(req.headers.get('Content-Type')||''))throw new RequestError(415,'unsupported_media_type');
 const n=req.headers.get('Content-Length');if(n!==null&&(!/^\d+$/.test(n)||Number(n)>limit))throw new RequestError(413,'payload_too_large');
 if(!req.body)throw new RequestError(400,'invalid_request');
}
async function boundedJSON(req,limit=MAX_REQUEST_BYTES){
 requireJson(req,limit);const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true}),parts=[];let total=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;
   if(total>limit){await reader.cancel();throw new RequestError(413,'payload_too_large');}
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
function auth(req,pattern=TOKEN){const h=req.headers.get('Authorization')||'';const m=/^Bearer (.+)$/i.exec(h);return m&&pattern.test(m[1])?m[1]:null;}
function token(prefix='g1_'){const bytes=crypto.getRandomValues(new Uint8Array(32));return prefix+btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');}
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
async function verifyCreation(req,env,expectedHost,db,now,fetcher,action=CHALLENGE_ACTION){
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
 if(result.hostname!==expectedHost||result.action!==action||!Number.isFinite(issued)||issued>checked+30000||checked-issued>CHALLENGE_TTL_MS)throw new RequestError(400,'challenge_invalid');
 // Every successful validation prunes a bounded batch of expired digests;
 // no cron or background activity. One atomic key claim across concurrent calls.
 await db.prepare(`DELETE FROM consumed_turnstile_tokens WHERE key_hash IN
  (SELECT key_hash FROM consumed_turnstile_tokens WHERE expires_at<=? LIMIT 100)`).bind(checked).run();
 const claim=await db.prepare('INSERT INTO consumed_turnstile_tokens(key_hash,expires_at) VALUES(?,?) ON CONFLICT(key_hash) DO NOTHING').bind(digest,checked+CHALLENGE_TTL_MS).run();
 if(countChange(claim)!==1)throw new RequestError(400,'challenge_invalid');
}

// Public gallery is an entirely separate, opt-in entity. Its small recipe is
// a finite structured configuration of first-party catalog models. Free-form
// Text, uploaded thumbnails, private models and arbitrary RGB are absent.
// Fixed catalog stickers and bounded structured paint brush dabs are shared;
// the user's own cloud/local recipe remains untouched.
export const MAX_PUBLIC_RECIPE_BYTES=16384,MAX_PUBLIC_REQUEST_BYTES=MAX_PUBLIC_RECIPE_BYTES+MAX_PUBLIC_SPRAY_BYTES+512;
const MAX_PUBLIC_ENTRIES=250,MAX_AUTHOR_ENTRIES=20,MAX_AUTHORS=1000,PUBLISH_PER_HOUR=30,MAX_GALLERY_PAGE=12;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function publicRecipe(v){
 if(!validPublicRecipe(v))throw new RequestError(400,'invalid_public_recipe');
 const normalized=normalizePublicRecipe(v);
 const {spray=[] ,...base}=normalized;
 const text=JSON.stringify(base),sprayText=JSON.stringify(spray);
 if(encoder.encode(text).byteLength>MAX_PUBLIC_RECIPE_BYTES||encoder.encode(sprayText).byteLength>MAX_PUBLIC_SPRAY_BYTES)throw new RequestError(413,'payload_too_large');
 return {recipe:normalized,text,sprayText};
}
const CARD_COLUMNS='id,model_name,color,revision,created_at,updated_at';
function card(row){return{id:row.id,name:row.model_name,color:row.color,created:row.created_at,updated:row.updated_at,revision:row.revision};}
function detail(row){const recipe=JSON.parse(row.recipe);if(row.spray&&row.spray!=='[]')recipe.spray=JSON.parse(row.spray);return{id:row.id,recipe,created:row.created_at,updated:row.updated_at,revision:row.revision};}
function itemResponse(origin,status,id,recipe,created,updated,revision,authorToken=null){
 return response(origin,status,{...(authorToken?{authorToken}:{}),entry:{id,recipe,created,updated,revision}});
}
function readPageParams(url){
 const keys=[...url.searchParams.keys()];
 if(keys.some(k=>!['cursor','limit'].includes(k))||!noDuplicate(keys))throw new RequestError(400,'invalid_page');
 let limit=MAX_GALLERY_PAGE;
 if(url.searchParams.has('limit')){
  const raw=url.searchParams.get('limit');if(!/^\d{1,2}$/.test(raw)||!int(Number(raw),1,MAX_GALLERY_PAGE))throw new RequestError(400,'invalid_page');
  limit=Number(raw);
 }
 let before=null;
 if(url.searchParams.has('cursor')){
  const raw=url.searchParams.get('cursor'),m=/^(\d{1,16})\.([0-9a-f-]{36})$/.exec(raw);
  if(!m||!UUID.test(m[2])||!int(Number(m[1]),0,8640000000000000))throw new RequestError(400,'invalid_page');
  before={created:Number(m[1]),id:m[2]};
 }
 return {limit,before};
}
function galleryRoute(path){
 if(path==='/v1/gallery')return {type:'list',methods:['GET','POST']};
 if(path==='/v1/gallery/mine')return {type:'mine',methods:['GET']};
 const m=/^\/v1\/gallery\/([^/]+)$/.exec(path);
 if(m&&UUID.test(m[1]))return{type:'item',id:m[1],methods:['GET','PUT','DELETE']};
 return null;
}
async function authorHash(req,db){
 const secret=auth(req,AUTHOR_TOKEN);if(!secret)return null;
 const h=await hash(secret);
 return await db.prepare('SELECT author_hash FROM gallery_authors WHERE author_hash=?').bind(h).first()?h:null;
}
async function galleryPage(db,url,ownerHash=null){
 const {limit,before}=readPageParams(url);let where=[],params=[];
 if(ownerHash){where.push('author_hash=?');params.push(ownerHash)}
 if(before){where.push('(created_at<? OR (created_at=? AND id<?))');params.push(before.created,before.created,before.id)}
 const query='SELECT '+CARD_COLUMNS+' FROM gallery_entries'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY created_at DESC,id DESC LIMIT ?';
 const result=await db.prepare(query).bind(...params,limit+1).all(),rows=result.results||[],more=rows.length>limit,visible=rows.slice(0,limit),last=visible.at(-1);
 return {entries:visible.map(card),nextCursor:more&&last?String(last.created_at)+'.'+last.id:null};
}
async function galleryQuota(db,ms,claim=false){
 const hour=Math.floor(ms/HOUR_MS);
 if(!claim){
  const q=await db.prepare('SELECT used FROM gallery_publish_quota WHERE singleton=1 AND window_id=?').bind(hour).first();
  return !q||q.used<PUBLISH_PER_HOUR;
 }
 const q=await db.prepare(`INSERT INTO gallery_publish_quota(singleton,window_id,used) VALUES(1,?,1)
 ON CONFLICT(singleton) DO UPDATE SET window_id=excluded.window_id,
 used=CASE WHEN gallery_publish_quota.window_id=excluded.window_id THEN gallery_publish_quota.used+1 ELSE 1 END
 WHERE gallery_publish_quota.window_id<excluded.window_id OR (gallery_publish_quota.window_id=excluded.window_id AND gallery_publish_quota.used<?)
 RETURNING used`).bind(hour,PUBLISH_PER_HOUR).first();
 return !!q;
}
const countForAuthor=(db,h)=>db.prepare('SELECT COUNT(*) AS n FROM gallery_entries WHERE author_hash=?').bind(h).first();
const galleryRate=(origin,ms)=>rate(origin,((Math.floor(ms/HOUR_MS)+1)*HOUR_MS-ms)/1000);
const unknownAuthor=origin=>response(origin,401,{error:'invalid_author_token'},{'WWW-Authenticate':'Bearer'});
const missingEntry=origin=>response(origin,404,{error:'not_found'});
const capacity=origin=>response(origin,503,{error:'gallery_capacity'});
async function galleryHandler(req,route,url,origin,front,env,db,now,fetcher){
 const {type,id}=route;
 if(!route.methods.includes(req.method))return response(origin,405,{error:'method_not_allowed'},{Allow:route.methods.concat('OPTIONS').join(', ')});
 if((type==='item'||req.method!=='GET')&&url.search)return response(origin,404,{error:'not_found'});
 if(req.method==='GET'){
  if(type==='list')return response(origin,200,await galleryPage(db,url));
  if(type==='mine'){
   const h=await authorHash(req,db);return h?response(origin,200,await galleryPage(db,url,h)):unknownAuthor(origin);
  }
  const row=await db.prepare('SELECT id,recipe,spray,revision,created_at,updated_at FROM gallery_entries WHERE id=?').bind(id).first();
  return row?response(origin,200,{entry:detail(row)}):missingEntry(origin);
 }
 if(req.method==='POST'){
  requireJson(req,MAX_PUBLIC_REQUEST_BYTES);
  // On an existing author, reject invalid/unknown key before Turnstile or body.
  const hasBearer=req.headers.has('Authorization');let h=hasBearer?await authorHash(req,db):null;
  if(hasBearer&&!h)return unknownAuthor(origin);
  if(h&&(await countForAuthor(db,h)).n>=MAX_AUTHOR_ENTRIES)return response(origin,422,{error:'author_capacity'});
  const ms0=now();
  if(!(await galleryQuota(db,ms0)))return galleryRate(origin,ms0);
  // One validated challenge for each voluntary public publication; not for
  // listing, existing owner edits or removal. Global proof replay protection.
  await verifyCreation(req,env,new URL(origin||front).hostname,db,now,fetcher,CHALLENGE_PUBLISH);
  const ms=now();
  if(!(await galleryQuota(db,ms,true)))return galleryRate(origin,ms);
  const body=await boundedJSON(req,MAX_PUBLIC_REQUEST_BYTES);
  if(!exact(body,['recipe']))throw new RequestError(400,'invalid_request');
  const {recipe,text,sprayText}=publicRecipe(body.recipe);
  const newKey=!h?token('ga1_'):null;if(newKey)h=await hash(newKey);
  const eid=crypto.randomUUID();
  const insert=db.prepare(`INSERT INTO gallery_entries(id,author_hash,revision,model_name,color,recipe,spray,created_at,updated_at)
   SELECT ?,?,1,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM gallery_authors WHERE author_hash=?)
    AND (SELECT COUNT(*) FROM gallery_entries)< ? AND (SELECT COUNT(*) FROM gallery_entries WHERE author_hash=?)< ?`)
   .bind(eid,h,recipe.name,recipe.color,text,sprayText,ms,ms,h,MAX_PUBLIC_ENTRIES,h,MAX_AUTHOR_ENTRIES);
  let result;
  if(newKey){
   // Author and first entry are inserted in the same D1 transactional batch.
   // Preserve the author token only if that first item was actually published.
   const author=db.prepare(`INSERT INTO gallery_authors(author_hash,created_at)
     SELECT ?,? WHERE (SELECT COUNT(*) FROM gallery_authors)< ? AND (SELECT COUNT(*) FROM gallery_entries)< ?`).bind(h,ms,MAX_AUTHORS,MAX_PUBLIC_ENTRIES);
   const results=await db.batch([author,insert]);if(countChange(results[0])!==1)return capacity(origin);result=results[1];
  }else result=await insert.run();
  if(countChange(result)!==1){if(!newKey&&(await countForAuthor(db,h)).n>=MAX_AUTHOR_ENTRIES)return response(origin,422,{error:'author_capacity'});return capacity(origin)}
  return itemResponse(origin,201,eid,recipe,ms,ms,1,newKey);
 }
 const h=await authorHash(req,db);if(!h)return unknownAuthor(origin);
 if(req.method==='DELETE'){
  const changed=await db.prepare('DELETE FROM gallery_entries WHERE id=? AND author_hash=?').bind(id,h).run();
  return countChange(changed)===1?response(origin,204):missingEntry(origin);
 }
 // Author and entry ownership pre-checked before parsing; the CAS UPDATE repeats
 // both checks atomically. Another author can never alter this public record.
 const old=await db.prepare('SELECT revision,created_at,updated_at,spray,recipe FROM gallery_entries WHERE id=? AND author_hash=?').bind(id,h).first();
 if(!old)return missingEntry(origin);
 const body=await boundedJSON(req,MAX_PUBLIC_REQUEST_BYTES);
 if(!exact(body,['revision','recipe'])||!int(body.revision,1,Number.MAX_SAFE_INTEGER-1))throw new RequestError(400,'invalid_request');
 const {recipe,text,sprayText}=publicRecipe(body.recipe),ms=now(),explicitSpray=owned(body.recipe,'spray'),modern=supportsService(req,2),hiluxModern=supportsService(req,3),transportModern=supportsService(req,4),remasteredModern=supportsService(req,5),physicalModern=supportsService(req,6),nivaModern=supportsService(req,7),uazModern=supportsService(req,8),v9Modern=supportsService(req,9);
 if(old.revision===body.revision&&unsupportedGear(req,JSON.parse(old.recipe)))return response(origin,428,{error:'service_version_required'});
 if(old.revision===body.revision&&(!modern&&hasExtendedServiceText(old.recipe)||!hiluxModern&&hasHiluxText(old.recipe)||!transportModern&&hasTransporterText(old.recipe)||!remasteredModern&&hasRemasteredText(old.recipe)||!physicalModern&&hasPhysicalSuspensionText(old.recipe)||!nivaModern&&hasNivaText(old.recipe)||!uazModern&&hasUazText(old.recipe)||!v9Modern&&recipeNeeds9Text(old.recipe)||!supportsService(req,10)&&hasTaiga(old.recipe)||!supportsService(req,12)&&hasToros(old.recipe)||!supportsService(req,13)&&hasShaman(old.recipe)||!supportsService(req,11)&&publicPajero(JSON.parse(old.recipe).name)))return response(origin,428,{error:'service_version_required'});
 // A legacy client cannot silently erase a painted entry: it must send the
 // spray field (including [] when explicitly clearing it). Repeat the condition
 // in the CAS update to prevent races.
 const changed=await db.prepare(`UPDATE gallery_entries SET recipe=?,spray=?,model_name=?,color=?,revision=revision+1,updated_at=?
  WHERE id=? AND author_hash=? AND revision=? AND updated_at<=? AND (?=1 OR spray='[]') AND (?=1 OR (instr(recipe,'"cargoL":')=0 AND instr(recipe,'"cargoR":')=0 AND instr(recipe,'"sleeper":"platform"')=0)) AND (?=1 OR instr(recipe,'"name":"hilux-2016-original"')=0) AND (?=1 OR instr(recipe,'"name":"transporter-t6-original"')=0) AND (?=1 OR instr(recipe,'"name":"pajero-iv-2011-remastered"')=0) AND (?=1 OR (instr(recipe,'"FL":"stock"')=0 AND instr(recipe,'"FL":"lifted"')=0 AND instr(recipe,'"FL":"reinforced"')=0 AND instr(recipe,'"FR":"stock"')=0 AND instr(recipe,'"FR":"lifted"')=0 AND instr(recipe,'"FR":"reinforced"')=0 AND instr(recipe,'"RL":"stock"')=0 AND instr(recipe,'"RL":"lifted"')=0 AND instr(recipe,'"RL":"reinforced"')=0 AND instr(recipe,'"RR":"stock"')=0 AND instr(recipe,'"RR":"lifted"')=0 AND instr(recipe,'"RR":"reinforced"')=0)) AND (?=1 OR instr(recipe,'"name":"niva-legend-2021-original"')=0) AND (?=1 OR instr(recipe,'"name":"uaz-390995-combi-original"')=0) AND (?=1 OR instr(recipe,'"name":"taiga-4x4"')=0) AND (?=1 OR instr(recipe,'"name":"toros-4x4"')=0) AND (?=1 OR instr(recipe,'"name":"shaman-8x8"')=0)`).bind(text,sprayText,recipe.name,recipe.color,ms,id,h,body.revision,ms-MIN_UPDATE_MS,explicitSpray?1:0,modern?1:0,hiluxModern?1:0,transportModern?1:0,remasteredModern?1:0,physicalModern?1:0,nivaModern?1:0,uazModern?1:0,supportsService(req,10)?1:0,supportsService(req,12)?1:0,supportsService(req,13)?1:0).run();
 if(countChange(changed)===1)return itemResponse(origin,200,id,recipe,old.created_at,ms,body.revision+1);
 const row=await db.prepare('SELECT id,recipe,spray,revision,created_at,updated_at FROM gallery_entries WHERE id=? AND author_hash=?').bind(id,h).first();
 if(!row)return missingEntry(origin);
 if(row.revision!==body.revision)return response(origin,409,{error:'conflict',entry:detail(row)});
 if(!modern&&hasExtendedServiceText(row.recipe)||!hiluxModern&&hasHiluxText(row.recipe)||!transportModern&&hasTransporterText(row.recipe)||!remasteredModern&&hasRemasteredText(row.recipe)||!physicalModern&&hasPhysicalSuspensionText(row.recipe)||!nivaModern&&hasNivaText(row.recipe)||!uazModern&&hasUazText(row.recipe)||!v9Modern&&recipeNeeds9Text(row.recipe)||!supportsService(req,10)&&hasTaiga(row.recipe)||!supportsService(req,12)&&hasToros(row.recipe)||!supportsService(req,13)&&hasShaman(row.recipe)||!supportsService(req,11)&&publicPajero(JSON.parse(row.recipe).name))return response(origin,428,{error:'service_version_required'});
 if(!explicitSpray&&row.spray!=='[]')return response(origin,409,{error:'spray_required',entry:detail(row)});
 return rate(origin,(row.updated_at+MIN_UPDATE_MS-ms)/1000);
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
  const gallery=galleryRoute(url.pathname),garage=url.pathname==='/v1/garage';
  if(!gallery&&(!garage||url.search))return response(origin,404,{error:'not_found'});
  if(garage&&url.search)return response(origin,404,{error:'not_found'});
  if(req.method==='OPTIONS'){
   const method=(req.headers.get('Access-Control-Request-Method')||'').toUpperCase();
   if(!origin||!METHODS.includes(method)||method==='OPTIONS'||(gallery&&!gallery.methods.includes(method)))return response(origin,405,{error:'method_not_allowed'});
   const wanted=(req.headers.get('Access-Control-Request-Headers')||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
   if(wanted.some(n=>n!=='authorization'&&n!=='content-type'&&!(n==='x-garage-turnstile'&&method==='POST')&&!(n==='x-garage-service-version'&&method==='PUT')))return response(origin,400,{error:'invalid_headers'});
   return response(origin,204,undefined,{'Access-Control-Allow-Methods':gallery?gallery.methods.concat('OPTIONS').join(', '):'GET, POST, PUT, DELETE, OPTIONS','Access-Control-Allow-Headers':method==='POST'?'Authorization, Content-Type, X-Garage-Turnstile':method==='PUT'?'Authorization, Content-Type, X-Garage-Service-Version':'Authorization, Content-Type','Access-Control-Max-Age':'600'});
  }
  if(!METHODS.includes(req.method))return response(origin,405,{error:'method_not_allowed'},{Allow:'GET, POST, PUT, DELETE, OPTIONS'});
  const db=env.DB;
  if(!db?.prepare)return response(origin,503,{error:'service_unavailable'});
  try{
   if(gallery)return await galleryHandler(req,gallery,url,origin,front,env,db,now,fetcher);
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
   // This pre-read is only needed for old clients and uses the same revision
   // checked atomically by the subsequent UPDATE. A concurrent change will fail CAS.
   if(!supportsService(req,15)&&exists.revision===body.revision){const prior=await select(db,h);if(prior&&prior.revision===body.revision&&incompatibleSnapshot(req,prior.snapshot))return response(origin,428,{error:'service_version_required'});}
   const ms=now();
   // Atomic compare-and-swap AND rate limit in one SQL statement. A stale
   // client can see the newer revision but cannot overwrite it.
   const result=await db.prepare(`UPDATE garages SET snapshot=?, revision=revision+1, updated_at=?
      WHERE key_hash=? AND revision=? AND updated_at<=? AND (?=1 OR (instr(snapshot,'"cargoL":')=0 AND instr(snapshot,'"cargoR":')=0 AND instr(snapshot,'"sleeper":"platform"')=0)) AND (?=1 OR instr(snapshot,'"name":"hilux-2016-original"')=0) AND (?=1 OR instr(snapshot,'"name":"transporter-t6-original"')=0) AND (?=1 OR instr(snapshot,'"name":"pajero-iv-2011-remastered"')=0) AND (?=1 OR (instr(snapshot,'"FL":"stock"')=0 AND instr(snapshot,'"FL":"lifted"')=0 AND instr(snapshot,'"FL":"reinforced"')=0 AND instr(snapshot,'"FR":"stock"')=0 AND instr(snapshot,'"FR":"lifted"')=0 AND instr(snapshot,'"FR":"reinforced"')=0 AND instr(snapshot,'"RL":"stock"')=0 AND instr(snapshot,'"RL":"lifted"')=0 AND instr(snapshot,'"RL":"reinforced"')=0 AND instr(snapshot,'"RR":"stock"')=0 AND instr(snapshot,'"RR":"lifted"')=0 AND instr(snapshot,'"RR":"reinforced"')=0)) AND (?=1 OR instr(snapshot,'"name":"niva-legend-2021-original"')=0) AND (?=1 OR instr(snapshot,'"name":"uaz-390995-combi-original"')=0) AND (?=1 OR instr(snapshot,'"name":"taiga-4x4"')=0) AND (?=1 OR instr(snapshot,'"name":"toros-4x4"')=0) AND (?=1 OR instr(snapshot,'"name":"shaman-8x8"')=0)`).bind(text,ms,h,body.revision,ms-MIN_UPDATE_MS,supportsService(req,2)?1:0,supportsService(req,3)?1:0,supportsService(req,4)?1:0,supportsService(req,5)?1:0,supportsService(req,6)?1:0,supportsService(req,7)?1:0,supportsService(req,8)?1:0,supportsService(req,10)?1:0,supportsService(req,12)?1:0,supportsService(req,13)?1:0).run();
   if(countChange(result)===1)return snapshotResponse(origin,200,body.revision+1,text);
   const row=await select(db,h);
   if(!row)return response(origin,401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer'});
   if(row.revision!==body.revision)return snapshotResponse(origin,409,row.revision,row.snapshot,{error:'conflict'});
   if(!supportsService(req,2)&&hasExtendedServiceText(row.snapshot)||!supportsService(req,3)&&hasHiluxText(row.snapshot)||!supportsService(req,4)&&hasTransporterText(row.snapshot)||!supportsService(req,5)&&hasRemasteredText(row.snapshot)||!supportsService(req,6)&&hasPhysicalSuspensionText(row.snapshot)||!supportsService(req,7)&&hasNivaText(row.snapshot)||!supportsService(req,8)&&hasUazText(row.snapshot)||!supportsService(req,15)&&incompatibleSnapshot(req,row.snapshot)||!supportsService(req,10)&&hasTaiga(row.snapshot)||!supportsService(req,12)&&hasToros(row.snapshot)||!supportsService(req,13)&&hasShaman(row.snapshot))return response(origin,428,{error:'service_version_required'});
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
