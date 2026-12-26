// Turnstile is intentionally lazy: children playing and returning garage owners
// never load the provider script. The adult clicks create before any challenge.
const SCRIPT='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading;
function provider(){if(window.turnstile?.render)return Promise.resolve(window.turnstile);
 if(loading)return loading;loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.async=true;script.defer=true;script.src=SCRIPT;script.referrerPolicy='no-referrer';
  const timer=setTimeout(()=>fail(),20000);const fail=()=>{clearTimeout(timer);script.remove();loading=null;reject(Error('Не удалось загрузить проверку Cloudflare. Повторите позже.'))};
  script.onerror=fail;script.onload=()=>{clearTimeout(timer);if(window.turnstile?.render)resolve(window.turnstile);else fail()};document.head.append(script);
 });return loading;
}
export function beginCreationChallenge(container,sitekey,{onToken,onError,action='garage-create'}){
 let disposed=false,id=null,api=null,consumed=false;
 const cancel=()=>{disposed=true;if(id!==null)try{api?.remove(id)}catch{};container.replaceChildren()};
 if(!sitekey){queueMicrotask(()=>{if(!disposed)onError('Облачное создание пока не настроено. Локальная игра работает.')});return cancel}
 const fail=message=>{if(disposed||consumed)return;cancel();onError(message)};
 provider().then(t=>{if(disposed||!container.isConnected)return;api=t;
  try{id=t.render(container,{sitekey,action,theme:'light',language:'ru',size:container.clientWidth<300?'compact':'flexible',appearance:'interaction-only',execution:'render',retry:'never','refresh-expired':'never','refresh-timeout':'never','response-field':false,'feedback-enabled':false,
    callback:token=>{if(disposed||consumed)return;consumed=true;if(typeof token!=='string'||!token||token.length>2048){cancel();onError('Проверка вернула неверный ответ. Попробуйте ещё раз.');return}cancel();onToken(token)},
    'error-callback':()=>fail('Проверка Cloudflare не завершилась. Попробуйте ещё раз.'),'expired-callback':()=>fail('Проверка истекла. Начните заново.'),'timeout-callback':()=>fail('Проверка не завершена. Начните заново.'),'unsupported-callback':()=>fail('Браузер не поддерживает проверку Cloudflare. Локальная игра работает.')});if(disposed&&id!==null)try{t.remove(id)}catch{}
  }catch{fail('Не удалось открыть проверку Cloudflare. Попробуйте ещё раз.')}
 }).catch(e=>fail(e.message));return cancel;
}
