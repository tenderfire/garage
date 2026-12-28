import {expansionVehicles} from './catalog-expansion.js?v=50-transport';
import {offroadModels} from './field-gear.js';
import {menuArt} from './menu-art.js?v=43-motion';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const caption = text => {
  const node = document.createElement('span');
  node.textContent = text;
  return node;
};
export function labelButton(button, text) {
  button.append(caption(text));
  return button;
}

const groups = [
  ['Все', null],
  ['Джипы', offroadModels.join(' ')],
  ['Техника', 'tracked-excavator tractor loader-tractor fleet-tractor forklift tipper-dump-truck flatbed-tow-truck fire-truck ambulance-van'],
  ['Автобусы и фургоны', 'school-bus vip-luxury-van delivery-van camper-van classic-camper-van-vinish ice-cream-truck minivan transporter-t6-original uaz-390995-combi-original vintage-truck'],
  ['Будущее', Object.keys(expansionVehicles).filter(id=>expansionVehicles[id].category==='fantasy').join(' ')],
  ['Легковые', 'retro-city-car']
];
function category(id) {
  const family=expansionVehicles[id]?.category;
  if(family==='special')return 2;
  if(family==='van')return 3;
  if(family==='fantasy')return 4;
  if(family==='road')return 5;
  const index = groups.findIndex(([,ids]) => ids?.split(' ').includes(id));
  return index < 0 ? groups.length-1 : index;
}

// Keep focus on the controls while swapping just the visible set of cars.
// Recalculate on rotation, retaining the first visible car on the new page.
export function showCars(cards, pic, button, models) {
  const body = $('sheet-body'), filters = $('categories'), pages = $('pages');
  let group = 0, page = 0, size = 0, count = 0, visible = cards;
  const previous = button(menuArt.arrow,'Предыдущие машины',()=>turn(-1),'arrow previous');
  const next = button(menuArt.arrow,'Следующие машины',()=>turn(1),'arrow');
  const dots = document.createElement('div');
  dots.setAttribute('role','status');
  pages.replaceChildren(previous, dots, next);
  pages.hidden = false;
  function paint() {
    count = Math.ceil(visible.length/size);
    page = Math.max(0, Math.min(page,count-1));
    previous.disabled = !page;
    next.disabled = page+1 >= count;
    pages.classList.toggle('single',count <= 1);
    dots.replaceChildren();
    dots.setAttribute('aria-label',`Страница ${page+1} из ${count}`);
    if (count > 10) dots.textContent = `${page+1} / ${count}`;
    else for (let i=0;i<count;i++) {
      const pip = document.createElement('i');
      if (i===page) pip.className = 'now';
      dots.append(pip);
    }
    // The card factory may set image.src, which initiates a request even
    // while the element is detached. Only construct cards on the displayed
    // page. Reuse visited cards (and decoded image elements) within this sheet.
    body.replaceChildren(...visible.slice(page*size,(page+1)*size).map(c=>c.node ||= c.create()));
    body.scrollTop = 0;
  }
  function turn(delta) {
    if (page+delta<0 || page+delta>=count) return;
    page+=delta;
    paint();
    if (delta>0 && next.disabled) previous.focus({preventScroll:true});
    if (delta<0 && previous.disabled) next.focus({preventScroll:true});
  }
  if (models) {
    filters.hidden = false;
    groups.forEach(([name,ids],i)=>{
      if (i && !cards.some(c=>category(c.id)===i)) return;
      const preferred = ids?.split(' ')[0];
      const representative = cards.some(c=>c.id===preferred)?preferred:cards.find(c=>category(c.id)===i)?.id;
      const b = button(i ? pic(representative) : menuArt.all, name, ()=>{
        if (group===i) return;
        group=i;
        visible = i ? cards.filter(c=>category(c.id)===i) : cards;
        // The illustration on a category is also its first playable choice.
        if (i) visible.sort((a,b)=>Number(b.id===representative)-Number(a.id===representative));
        page=0;
        for (const item of filters.children) item.setAttribute('aria-pressed',String(item===b));
        paint();
      },'category');
      b.setAttribute('aria-pressed',String(i===0));
      filters.append(b);
    });
  }
  function layout() {
    const cols = Math.max(2,Math.min(5,Math.floor(body.clientWidth/174)));
    const rows = Math.max(1,Math.min(4,Math.floor(body.clientHeight/128)));
    const start = page*size;
    size = cols*rows;
    page = Math.floor(start/size);
    body.classList.toggle('short-collection',!models && cards.length<=cols);
    body.style.setProperty('--columns',models?cols:Math.min(cols,cards.length));
    body.style.setProperty('--rows',rows);
    paint();
  }
  let start;
  body.onpointerdown = e=>{if(e.isPrimary) start=e;};
  body.onpointercancel = ()=>{start=null;};
  body.onpointerup = e=>{
    if (start?.pointerId!==e.pointerId) return;
    const dx=e.clientX-start.clientX, dy=e.clientY-start.clientY;
    start=null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.3) turn(dx>0?-1:1);
  };
  // Suppress selection on a swipe even at the end of the catalogue.
  const guard = e=>{
    if (e.detail && swipe) {e.preventDefault(); e.stopPropagation();}
  };
  let swipe=false;
  body.onpointermove = e=>{
    if (start?.pointerId===e.pointerId && Math.abs(e.clientX-start.clientX)>20) swipe=true;
  };
  const reset = ()=>{swipe=false;};
  body.addEventListener('pointerdown',reset);
  body.addEventListener('click',guard,true);
  layout();
  const observer = new ResizeObserver(layout);
  observer.observe(body);
  return ()=>{
    observer.disconnect();
    body.classList.remove('short-collection');
    body.onpointerdown=body.onpointermove=body.onpointercancel=body.onpointerup=null;
    body.removeEventListener('click',guard,true);
    body.removeEventListener('pointerdown',reset);
    pages.hidden=filters.hidden=true;
    filters.replaceChildren();
    pages.replaceChildren();
  };
}

export function shelfArrows(tray, shelf, button, x, y) {
  const back=button(menuArt.arrow,'Предыдущие детали',()=>move(-1),'arrow previous');
  const next=button(menuArt.arrow,'Следующие детали',()=>move(1),'arrow');
  tray.prepend(back);
  tray.append(next);
  const vertical=()=>getComputedStyle(shelf).flexDirection==='column';
  function move(dir) {
    const axis=vertical()?'top':'left';
    const length=vertical()?shelf.clientHeight:shelf.clientWidth;
    shelf.scrollBy({[axis]:dir*Math.max(48,length-24),behavior:reducedMotion.matches?'instant':'smooth'});
  }
  function update() {
    const pos=vertical()?shelf.scrollTop:shelf.scrollLeft;
    const end=vertical()?shelf.scrollHeight-shelf.clientHeight:shelf.scrollWidth-shelf.clientWidth;
    back.disabled=pos<1;
    next.disabled=pos>=end-1;
  }
  function measure() {
    back.hidden=next.hidden=true;
    const overflow=vertical()?shelf.scrollHeight>shelf.clientHeight+1:shelf.scrollWidth>shelf.clientWidth+1;
    back.hidden=next.hidden=!overflow;
    update();
  }
  measure();
  shelf.scrollLeft=x;
  shelf.scrollTop=y;
  update();
  shelf.onscroll=update;
  const observer=new ResizeObserver(()=>{
    const pos=[shelf.scrollLeft,shelf.scrollTop];
    measure();
    shelf.scrollLeft=pos[0];
    shelf.scrollTop=pos[1];
    update();
  });
  observer.observe(tray);
  return ()=>observer.disconnect();
}

export function sheetFocus(modal) {
  const underlying=[...modal.parentElement.children].filter(el=>el!==modal && el.id!=='announce' && el.id!=='fullhelp');
  let opener;
  return open=>{
    if (open && modal.hidden) opener=document.activeElement;
    modal.hidden=!open;
    for(const node of underlying) node.inert=open;
    if (open) $('close').focus({preventScroll:true});
    else if (opener?.isConnected) opener.focus({preventScroll:true});
  };
}
