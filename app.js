'use strict';
(() => {
  const VERSION = '2026.12.13-editorial-2';
  const KEY = 'camping-master-sv-v3';
  const LEGACY_MAP = {"0-0": "item-0001", "0-1": "item-0009", "0-2": "item-0010", "0-5": "item-0019", "0-6": "item-0022", "0-8": "item-0021", "1-0": "item-0037", "1-1": "item-0055", "1-2": "item-0056", "1-5": "item-0046", "1-7": "item-0048", "1-9": "item-0041", "2-2": "item-0152", "3-2": "item-0379", "3-3": "item-0380", "3-4": "item-0325", "3-6": "item-0307", "3-15": "item-0358", "4-1": "item-0470", "4-8": "item-0475", "5-0": "item-0433", "5-1": "item-0439", "5-2": "item-0440", "5-4": "item-0443", "5-6": "item-0457", "6-3": "item-0109", "6-6": "item-0129", "6-7": "item-0134", "7-0": "plan-0041", "7-1": "item-0887", "7-4": "plan-0011", "7-5": "plan-0021", "7-6": "plan-0022", "7-8": "plan-0121", "9-1": "item-0488", "9-2": "item-0490", "9-3": "item-0491", "9-4": "item-0495", "9-5": "item-0026"};
  const DATA = {inventory: [], planning: [], hacks: [], problems: []};
  const SECTIONS = ['planning', 'inventory', 'hacks', 'problems'];
  const allItems = new Map();
  let photos = {}, sources = new Map(), changedTimer, toastTimer;
  let state = {version: 3, checked: {}, trip: {}, energy: {}};
  let canStore = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.version === 3 && typeof raw.checked === 'object') state = {...state, ...raw};
  } catch (_) { canStore = false; }

  const $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-US');
  function node(tag, cls, txt) { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; }
  function externalLink(label, url, cls) { const a = node('a', cls, label); try {const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') a.href = u.href;} catch (_) {} a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); canStore = true; $('storage-status').textContent = 'Guardado automáticamente en este dispositivo.'; }
    catch (_) { canStore = false; $('storage-status').textContent = 'Este navegador no permite guardar. Descargá una copia de tu progreso al final de la página.'; }
  }
  function toast(message) {
    $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2100);
  }
  function statusText(type, yes) {
    return type === 'hacks' ? (yes ? 'Idea guardada' : 'Tocá para guardar') : type === 'problems' ? (yes ? 'Ya revisado' : 'Tocá para revisar') : type === 'planning' ? (yes ? 'Ya revisado' : 'Pendiente de revisar') : (yes ? 'Ya lo tengo' : 'Tocá para marcar');
  }
  function updateCard(card, yes) {
    card.classList.toggle('is-done', yes);
    const button = card.matches('button') ? card : card.querySelector('button');
    if (button) button.setAttribute('aria-pressed', String(yes));
    const item = allItems.get(card.dataset.itemId);
    if (button && item) button.setAttribute('aria-label', `${item.title}. ${statusText(card.dataset.type, yes)}. Tocar para ${yes ? 'desmarcar' : 'marcar'}.`);
    const label = card.querySelector('.item-status'); if (label) label.textContent = statusText(card.dataset.type, yes);
  }
  function updateProgress() {
    let total = 0, done = 0;
    SECTIONS.forEach(type => {
      const count = DATA[type].filter(x => state.checked[x.id]).length;
      const suffix = type === 'planning' ? (count===1?'lista':'listas') : type === 'hacks' ? (count===1?'guardada':'guardadas') : type === 'problems' ? (count===1?'revisada':'revisadas') : (count===1?'listo':'listos');
      const p = $(type + '-progress'); if (p) p.textContent = `${fmt(count)} ${suffix}`;
      document.querySelectorAll(`[data-count="${type}"]`).forEach(n => n.textContent = fmt(DATA[type].length));
      if (type === 'inventory' || type === 'planning') { total += DATA[type].length; done += count; }
    });
    $('overall-progress').max = Math.max(1,total); $('overall-progress').value = done;
    $('progress-title').textContent = done ? 'Cada cosa lista, una preocupación menos.' : 'Tu preparación empieza aquí';
    $('progress-text').textContent = `${fmt(done)} de ${fmt(total)} artículos y tareas marcados · ${total ? Math.round(done / total * 100) : 0} % de tu catálogo`;
  }
  function toggle(card) {
    const id = card.dataset.itemId;
    if (!allItems.has(id)) return;
    state.checked[id] = !state.checked[id];
    if (!state.checked[id]) delete state.checked[id];
    updateCard(card, Boolean(state.checked[id])); save(); updateProgress();
    toast(`${allItems.get(id).title}: ${state.checked[id] ? statusText(card.dataset.type, true).toLowerCase() : 'pendiente'}`);
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-toggle]'); if (!button) return;
    const card = button.closest('[data-item-id]'); if (card) toggle(card);
  });
  function groupBy(items, key) { const groups = new Map(); items.forEach(x => { const name = x[key] || 'Otros'; if (!groups.has(name)) groups.set(name, []); groups.get(name).push(x); }); return groups; }

  const usedPhotos = new Set();
  const photoAssignments = new Map();
  function assignPhotos(){ for(const type of ['inventory','planning','hacks','problems']) for(const item of DATA[type]){const p=photos[item.imageFamily];if(!p)continue;const key=p.atlas?`${p.atlas}:${p.x}:${p.y}`:p.path;const source=p.source||key;if(!key||usedPhotos.has(key)||usedPhotos.has(source))continue;usedPhotos.add(key);usedPhotos.add(source);photoAssignments.set(item.id,p);} }
  function setPhoto(el) {
    const p = photoAssignments.get(el.dataset.photoId);
    if (!p) { el.classList.remove('pending-photo'); el.classList.add('unavailable-photo'); return; }
    if (p.atlas) {
      const cols = p.cols || 5, rows = p.rows || 5;
      el.style.backgroundImage = `url("${p.atlas}")`;
      el.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
      el.style.backgroundPosition = `${cols === 1 ? 0 : p.x / (cols - 1) * 100}% ${rows === 1 ? 0 : p.y / (rows - 1) * 100}%`;
    } else if (p.path) {el.style.backgroundImage = `url("${p.path}")`; el.style.backgroundSize='contain'; el.style.backgroundPosition='center';}
    el.classList.remove('pending-photo');
  }
  const photoObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { setPhoto(e.target); photoObserver.unobserve(e.target); }
  }, {rootMargin: '1100px 0px'}) : null;
  function photo(item) {
    const el = node('span', 'object-photo pending-photo'); el.dataset.family = item.imageFamily; el.dataset.photoId=item.id;
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Foto de referencia: ${item.title}`);
    if (!photoAssignments.has(item.id)) { el.classList.remove('pending-photo'); el.classList.add('unavailable-photo'); el.removeAttribute('role'); el.removeAttribute('aria-label'); el.append(node('span','photo-needed','Foto individual pendiente')); } else if (photoObserver) photoObserver.observe(el); else setPhoto(el);
    return el;
  }
  function itemCard(item, type) {
    const card = node('button', 'item-card'); card.type = 'button'; card.dataset.itemId = item.id; card.dataset.type = type; card.dataset.toggle = '';
    card.append(photo(item), node('span', 'check-stamp', '✓'));
    card.querySelector('.check-stamp').setAttribute('aria-hidden','true');
    const info = node('span', 'item-info'); info.append(node('span', 'item-title', item.title), node('span', 'item-description', item.description), node('span', 'item-status', statusText(type, false)));
    card.append(info); updateCard(card, Boolean(state.checked[item.id])); return card;
  }
  function renderCatalog(type) {
    const frag = document.createDocumentFragment(); let idx = 0;
    for (const [category, entries] of groupBy(DATA[type], 'category')) {
      const section = node('section', 'category-block');
      const heading = node('div', 'category-heading'); const h = node('h3'); h.append(node('span','category-kicker', `CAPÍTULO ${String(++idx).padStart(2,'0')}`), document.createTextNode(category));
      heading.append(h, node('span','',`${fmt(entries.length)} ${type === 'planning' ? 'revisiones' : 'artículos'}`)); section.append(heading);
      for (const [sub, items] of groupBy(entries,'subcategory')) {
        const subsect = node('section', 'subcategory-block'); subsect.append(node('h4','subcategory-heading',sub)); const row = node('div','priority-layout');
        const grid = node('div','item-grid unified-grid');
        const sorted = [...items].sort((a,b)=>Number(a.priority==='principal')-Number(b.priority==='principal'));
        sorted.forEach(item => {const card=itemCard(item,type);card.classList.add(item.priority==='principal'?'essential':'extra'); const tag=node('span','priority-tag',item.priority==='principal'?'Principal':'Secundario');card.querySelector('.item-info').prepend(tag);grid.append(card);});
        row.append(grid);
        subsect.append(row); section.append(subsect);
      }
      frag.append(section);
    }
    $(type+'-content').replaceChildren(frag);
  }
  function attachSources(container, ids, label = 'Fuentes de apoyo') {
    if (!ids || !ids.length) return;
    const refs = ids.map(id => sources.get(id)).filter(Boolean); if (!refs.length) return;
    const p = node('p','knowledge-source',label + ': ');
    refs.forEach(s => p.append(externalLink(s.short || s.title || s.name || s.id, s.url)));
    container.append(p);
  }
  function knowledgeCard(item, type) {
    const card = node('article','knowledge-card'); card.dataset.itemId = item.id; card.dataset.type = type;
    const btn = node('button','knowledge-image-button'); btn.type='button'; btn.dataset.toggle=''; btn.append(photo(item),node('span','check-stamp','✓')); btn.querySelector('.check-stamp').setAttribute('aria-hidden','true'); card.append(btn);
    const body = node('div','knowledge-body'); const top=node('div','knowledge-topline');
    const status = type === 'hacks' ? (item.basis || 'idea propia') : (item.risk === 'urgente' ? 'PEDÍ AYUDA' : item.risk === 'precaución' ? 'CON PRECAUCIÓN' : 'SOLUCIÓN PRÁCTICA');
    top.append(node('span','', `${type === 'hacks' ? 'IDEA' : 'CASO'} ${item.id.split('-').pop()}`), node('span',`risk-${item.risk || 'bajo'}`,status.toUpperCase()));
    body.append(top,node('h4','knowledge-title',item.title),node('p','knowledge-summary',item.summary || item.symptom || ''));
    const ol=node('ol','knowledge-steps'); (item.steps || []).forEach(s=>ol.append(node('li','',s))); body.append(ol);
    if (type==='hacks') {const m=node('p','knowledge-materials'); m.append(node('strong','','LO QUE VAS A USAR'),document.createTextNode((item.materials||[]).join(' · '))); body.append(m);}
    else {
      if(item.prevention){const p=node('p','knowledge-prevention');p.append(node('strong','','PARA PREVENIRLO'),document.createTextNode(item.prevention));body.append(p);}
      if(item.escalate){const p=node('p','knowledge-escalation');p.append(node('strong','','CUÁNDO PEDIR AYUDA'),document.createTextNode(item.escalate));body.append(p);}
    }
    attachSources(body,item.sourceIds);
    card.append(body);updateCard(card,Boolean(state.checked[item.id]));return card;
  }
  function renderKnowledge(type) {
    const frag=document.createDocumentFragment();let idx=0;
    for(const [category,entries] of groupBy(DATA[type],'category')) {
      const group=node('section','knowledge-group');const heading=node('div','category-heading');const h=node('h3');h.append(node('span','category-kicker',`COLECCIÓN ${String(++idx).padStart(2,'0')}`),document.createTextNode(category));heading.append(h,node('span','',`${entries.length} ${type==='hacks'?'ideas':'situaciones'}`));group.append(heading);
      for(const [sub,items] of groupBy(entries,'subcategory')) {const s=node('section','knowledge-subgroup');s.append(node('h4','subcategory-heading',sub));const grid=node('div','knowledge-grid');items.forEach(x=>grid.append(knowledgeCard(x,type)));s.append(grid);group.append(s);}
      frag.append(group);
    }
    $(type+'-content').replaceChildren(frag);
  }
  function renderContacts(contacts) {
    $('contact-total').textContent=contacts.length;
    for(const [region,items] of groupBy(contacts,'group')) {
      const wrap=node('section');wrap.append(node('h3','contact-group-title',region));const grid=node('div','contact-grid');
      for(const x of items) {
        const card=node('article','contact-card'); card.append(node('span','contact-kind',x.kind),node('h4','',x.name),node('p','',x.coverage));
        const a=node('a','contact-telephone',x.displayPhone||x.phone); a.href='tel:'+x.phone.replace(/[^+\d]/g,'');a.setAttribute('aria-label',`Llamar a ${x.name}, ${x.displayPhone||x.phone}`);card.append(a,node('span','contact-hours',x.hours),externalLink('Fuente del contacto',x.source,'contact-source'));
        grid.append(card);
      }
      wrap.append(grid);$('contacts-content').append(wrap);
    }
  }
  function renderSources(lists) {
    const seen=new Set(); const frag=document.createDocumentFragment();
    lists.flat().forEach(s=>{
      if(!s.url||seen.has(s.url))return;seen.add(s.url);
      const card=node('article','source-card');card.append(node('strong','',s.title||s.name||s.id),node('p','',s.scope||s.description||s.note||s.notes||s.type||''),externalLink('Consultar fuente',s.url));frag.append(card);
    });
    $('sources-content').replaceChildren(frag);
    const credits=new Map();Object.entries(photos).forEach(([family,p])=>{const key=p.source||p.path||p.atlas+':'+p.x+':'+p.y;if(!credits.has(key))credits.set(key,{...p,families:[]});credits.get(key).families.push(family);});
    const cf=document.createDocumentFragment();let i=0;
    for(const p of credits.values()){
      const card=node('div','photo-credit');card.append(node('strong','',`FOTO ${String(++i).padStart(3,'0')} · ${(p.title||p.families[0]).replace(/^File:/,'')}`));
      card.append(document.createTextNode((p.artist||'Autor indicado en la fuente')+' · ')); if(p.licenseUrl)card.append(externalLink(p.license||'Licencia',p.licenseUrl));else card.append(document.createTextNode(p.license||'Ver condiciones en la fuente'));
      if(p.source){card.append(document.createTextNode(' · '),externalLink('Original',p.source));} cf.append(card);
    }
    $('photo-credits').replaceChildren(cf);
  }
  function setupTrip() {
    for(const el of $('trip-form').elements){if(!el.name)continue;el.value=state.trip[el.name]||'';el.addEventListener('input',()=>{state.trip[el.name]=el.value;clearTimeout(changedTimer);changedTimer=setTimeout(save,250);});}
  }
  const energyIds=['battery-ah','battery-volts','battery-use','battery-eff','fan-watts','phone-watts','led-watts','idle-watts'];
  function calculateEnergy() {
    const vals=energyIds.map(id=>Number($(id).value));
    const valid=energyIds.every((id,i)=>$(id).value!==''&&Number.isFinite(vals[i])&&vals[i]>=Number($(id).min)&&vals[i]<=Number($(id).max));
    if(!valid){$('runtime').textContent='Revisá los valores';$('energy-detail').textContent='Completá los campos dentro de los rangos indicados.';return;}
    energyIds.forEach(id=>state.energy[id]=$(id).value);
    const[ah,v,use,eff,fan,phone,led,idle]=vals;const ac=fan+3*phone+led;const draw=ac/(eff/100)+idle;const available=v*ah*(use/100);
    if(draw===0){$('runtime').textContent='Sin consumo';$('energy-detail').textContent='Agregá al menos una carga para calcular la autonomía.';return;}
    const hours=available/draw;const totalMinutes=Math.round(hours*60);const h=Math.floor(totalMinutes/60),m=totalMinutes%60;
    $('runtime').textContent=hours>999?'Más de 999 horas':`${h} h ${String(m).padStart(2,'0')} min`;
    $('energy-detail').textContent=`${ac.toFixed(0)} W en aparatos · ${draw.toFixed(1)} W estimados desde batería · ${available.toFixed(0)} Wh utilizables según tus supuestos.`;
  }
  function setupEnergy(){energyIds.forEach(id=>{if(state.energy[id]!==undefined)$(id).value=state.energy[id];$(id).addEventListener('input',()=>{calculateEnergy();clearTimeout(changedTimer);changedTimer=setTimeout(save,350);});});calculateEnergy();}
  $('prepare-offline').addEventListener('click', async () => {
    const button=$('prepare-offline'), message=$('offline-status');
    if(!('serviceWorker' in navigator)||!('caches' in window)){message.textContent='Este navegador no permite preparar la versión sin conexión.';return;}
    button.disabled=true;message.textContent='Preparando la descarga de la guía y sus fotos…';
    try{
      await navigator.serviceWorker.register('sw.js');
      const registration=await navigator.serviceWorker.ready;
      const listener=e=>{
        if(e.data?.type==='CACHE_PROGRESS')message.textContent=`Descargando ${e.data.done} de ${e.data.total} archivos. Mantené esta página abierta.`;
        if(e.data?.type==='CACHE_DONE'){message.textContent='Guía y fotografías listas para abrir sin conexión en este navegador. Conservá esta dirección y no borres los datos del sitio.';button.textContent='Actualizar copia sin conexión';button.disabled=false;navigator.serviceWorker.removeEventListener('message',listener);}
        if(e.data?.type==='CACHE_ERROR'){message.textContent='La descarga no se completó. Revisá la conexión e intentá de nuevo antes de salir.';button.disabled=false;navigator.serviceWorker.removeEventListener('message',listener);}
      };
      navigator.serviceWorker.addEventListener('message',listener);
      registration.active.postMessage({type:'CACHE_ALL'});
    }catch(error){message.textContent='No se pudo preparar la copia sin conexión. Mantené internet y volvé a intentarlo.';button.disabled=false;}
  });
  $('export-progress').addEventListener('click',()=>{
    const body=JSON.stringify({app:'Camping Master SV',exportedAt:new Date().toISOString(),...state},null,2);const url=URL.createObjectURL(new Blob([body],{type:'application/json'}));const a=node('a');a.href=url;a.download='mi-camping-progreso.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);$('backup-status').textContent='Copia descargada. Conservá el archivo para restaurarlo después.';
  });
  $('import-progress').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    try {
      if(file.size>2*1024*1024)throw new Error('El archivo es demasiado grande.');
      const raw=JSON.parse(await file.text());if(raw.version!==3||!raw.checked||typeof raw.checked!=='object'||Array.isArray(raw.checked))throw new Error('Elegí una copia exportada desde esta página.');
      for(const[id,value] of Object.entries(raw.checked))if(value===true&&allItems.has(id))state.checked[id]=true;
      if(raw.trip&&typeof raw.trip==='object')for(const el of $('trip-form').elements)if(el.name&&typeof raw.trip[el.name]==='string'){state.trip[el.name]=raw.trip[el.name].slice(0,3000);el.value=state.trip[el.name];}
      if(raw.energy && typeof raw.energy==='object') { for(const id of energyIds) {const value=Number(raw.energy[id]); if(raw.energy[id]!==undefined && Number.isFinite(value) && value>=Number($(id).min) && value<=Number($(id).max)) $(id).value=String(value);} calculateEnergy();}
      document.querySelectorAll('[data-item-id]').forEach(card=>updateCard(card,Boolean(state.checked[card.dataset.itemId])));save();updateProgress();$('backup-status').textContent='Copia restaurada. Se combinaron las marcas con tu progreso actual.';
    }catch(error){$('backup-status').textContent=error.message||'No se pudo leer la copia.';}finally{e.target.value='';}
  });
  window.addEventListener('storage',e=>{
    if(e.key!==KEY||!e.newValue)return;try{const incoming=JSON.parse(e.newValue);if(incoming.version!==3 || !incoming.checked || typeof incoming.checked!=='object')return;state={...incoming,trip:incoming.trip||{},energy:incoming.energy||{}};for(const el of $('trip-form').elements)if(el.name)el.value=state.trip[el.name]||'';energyIds.forEach(id=>$(id).value=state.energy[id]!==undefined?state.energy[id]:$(id).defaultValue);calculateEnergy();document.querySelectorAll('[data-item-id]').forEach(card=>updateCard(card,Boolean(state.checked[card.dataset.itemId])));updateProgress();}catch(_){}
  });
  async function getJSON(file){const response=await fetch(`data/${file}?v=${VERSION}`);if(!response.ok)throw new Error(`No se pudo cargar ${file} (${response.status}).`);return response.json();}
  async function start(){
    setupTrip();setupEnergy();
    if(!canStore)$('storage-status').textContent='El guardado no está disponible; podés descargar una copia de tu progreso.';
    try{
      const files=['inventory.json','planning.json','hacks.json','problems.json','photos.json','contacts.json','inventory-sources.json','hacks-sources.json','problems-sources.json'];
      const results=await Promise.all(files.map(getJSON));
      [DATA.inventory,DATA.planning,DATA.hacks,DATA.problems]=results.slice(0,4);photos=results[4];assignPhotos();
      results.slice(6).flat().forEach(s=>sources.set(s.id,s));
      SECTIONS.forEach(type=>DATA[type].forEach(item=>allItems.set(item.id,item)));
      if (!state.migratedLegacy) {
        try {const legacy=JSON.parse(localStorage.getItem('camping-sv')||'{}'); for(const [oldId,newId] of Object.entries(LEGACY_MAP)) if(legacy[oldId]&&allItems.has(newId)) state.checked[newId]=true;} catch(_) {}
        state.migratedLegacy=true; save();
      }
      renderCatalog('planning');renderContacts(results[5]);renderCatalog('inventory');
      await new Promise(requestAnimationFrame);renderKnowledge('hacks');
      await new Promise(requestAnimationFrame);renderKnowledge('problems');renderSources(results.slice(6));updateProgress();
      document.documentElement.dataset.ready='true';document.documentElement.dataset.version=VERSION;
    }catch(error){$('load-error').hidden=false;$('load-error').textContent='No se pudo cargar toda la guía. Revisá la conexión y recargá la página. Tu progreso guardado se conserva. '+error.message;$('progress-text').textContent='Esperando los datos de la guía.';console.error(error);}
  }
  start();
})();
