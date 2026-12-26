const API_BASE='https://dian.xxst.de/pg';
let API_KEY='';
try { API_KEY=sessionStorage.getItem('pg_badge_key')||''; } catch {}
let serial=0;
function configure(){
 if(document.getElementById('pg-key-panel'))return;
 const box=document.createElement('dialog');
 box.id='pg-key-panel';
 box.setAttribute('aria-label','额度设置');
 const root=document.createElement('div');
 box.append(root);
 const ui=root.attachShadow({mode:'open'});
 ui.innerHTML=`<style>
 *{box-sizing:border-box}
 form{padding:24px;color:#f3f3fc;font:14px/1.5 system-ui,"Microsoft YaHei",sans-serif;background:radial-gradient(ellipse at 0 0,#343155,transparent 65%),#191a25}
 header,footer{display:flex;align-items:center;gap:10px}
 b{font-size:18px;letter-spacing:.5px}
 svg{display:block;width:21px;height:21px}
 i{padding:9px;border-radius:13px;color:#c6baff;background:#a394ff22}
 button,input{font:inherit;color:inherit;border:none;border-radius:11px}
 button{cursor:pointer;padding:10px 17px;background:#ffffff0d;transition:background .15s}
 button:hover{background:#ffffff20}
 .x{margin-left:auto;background:transparent;color:#c3bfd3;font-size:23px;padding:0 8px}
 label{display:block;margin:23px 0 8px;font-weight:600}
 input{width:100%;padding:12px;background:#10111b;border:1px solid #444456;font-size:16px}
 input:focus{outline:2px solid #a294ff;outline-offset:1px}
 small{display:block;color:#b3b2c7;margin:10px 0 24px;font-size:12px}
 .clear{margin-right:auto;color:#ffaebc;padding:9px 3px;background:transparent}
 .save{background:#b9adff;color:#1c1834;font-weight:700;flex:1}
 .save:hover{background:#cdc5ff}
 </style><form method="dialog">
 <header><i><svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 1 3 14h8l-1 9 11-14h-8z"/></svg></i><b>额度设置</b><button class="x" value="cancel" formnovalidate aria-label="关闭">×</button></header>
 <label for="key">个人 Key</label>
 <input id="key" type="password" autocomplete="off" placeholder="粘贴你的 4n Key" required autofocus>
 <small>仅在当前标签页保存 · dian.xxst.de</small>
 <footer><button value="clear" class="clear" formnovalidate>清除</button><button value="cancel" formnovalidate>取消</button><button value="ok" class="save">保存</button></footer>
 </form>`;
 const k=ui.querySelector('input');
 ui.querySelector('form').onsubmit=e=>{e.preventDefault();box.close(e.submitter?.value||'ok');};
 k.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(k.value.trim())box.close('ok');}};
 ui.querySelector('.clear').hidden=!API_KEY;
 document.body.append(box);
 box.onclose=()=>{
  box.remove();
  if(box.returnValue==='clear')API_KEY='';
  else if(box.returnValue==='ok'&&k.value.trim())API_KEY=k.value.trim();
  else return;
  try { sessionStorage.setItem('pg_badge_key',API_KEY); } catch {}
  showBadge();
 };
 box.showModal();
 k.focus();
}
const POS_KEY = 'quota_badge_pos_v1';

let el = null;
let label = null;
let dragging = false;
let moved = false;

async function refresh(){
 if(!label || el.hidden)return;
 const id=++serial;
 label.classList.remove('qb-warn');
 label.title='点击刷新，齿轮配置';
 if(!API_KEY){label.textContent='⚡ 设置额度';return;}
 label.textContent='⚡ 查询中';
 try{
  const url=new URL(API_BASE+'/usage');

  const res=await fetch(url,{redirect:'error',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+API_KEY},signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error(res.status===401?'请检查 Key':'HTTP '+res.status);
  const d=await res.json();
  if(id!==serial)return;
  const {used,limit,remaining}=d;
  if(![used,limit,remaining].every(Number.isFinite))throw Error('请检查额度配置');
  label.textContent='⚡ '+(d.type==='daily'?'今日':'')+'剩余 '+remaining+' / '+limit;
  label.title=['已用 '+used+' 次',d.reset].filter(Boolean).join(' · ');
  label.classList.toggle('qb-warn',remaining<=limit*0.1);
 }catch(e){if(id===serial)label.textContent='⚡ '+(e instanceof TypeError?'查询失败':e.message);}
}

let anchored = true;
function keepVisible() {
  if (el.hidden) return;
  const view = window.visualViewport;
  const height = view?.height || innerHeight;
  const width = view?.width || innerWidth;
  const rect = el.getBoundingClientRect();
  if (anchored || rect.left < 0 || rect.top < 0 || rect.right > width || rect.bottom > height) {
    anchored = true;
    el.style.left = '12px';
    el.style.bottom = 'auto';
    el.style.top = Math.max(0, height - Math.min(110, height * .2) - rect.height) + 'px';
  }
}

function restorePos() {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (p && typeof p.left === 'number' && typeof p.top === 'number') {
      anchored = false;
      el.style.left = p.left + 'px';
      el.style.top = p.top + 'px';
      el.style.bottom = 'auto';
      el.style.right = 'auto';
    }
  } catch {}
}

function showBadge() {
  el.hidden = false;
  refresh();
  keepVisible();
}
function hideBadge() {
  el.hidden = true;
  serial++;
}
function installSettings() {
  function addButton(parent) {
    if (!parent || parent.querySelector('.pg-quota-open')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pg-quota-open';
    button.textContent = '⚡ 设置额度';
    button.style.cssText = 'display:block!important;width:fit-content;padding:6px 10px;margin:4px 0;border:1px solid #9287cf;border-radius:15px;background:#292640;color:#eeeaff;font:600 13px/1.4 system-ui;cursor:pointer';
    button.onclick = e => { e.stopPropagation(); configure(); };
    parent.prepend(button);
  }
  function mount() {
    const menu = document.getElementById('extensionsMenu');
    if (menu && !menu.querySelector('#pg-quota-toggle')) {
      const item = document.createElement('div');
      item.id = 'pg-quota-toggle';
      item.className = 'list-group-item flex-container flexGap5';
      item.setAttribute('role','button');
      item.tabIndex = 0;
      item.innerHTML = '<i class="fa-solid fa-bolt"></i><span>额度悬浮窗</span>';
      item.onclick = () => {
        if (!el.hidden) return hideBadge();
        showBadge();
        if (!API_KEY) configure();
      };
      item.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
      };
      menu.prepend(item);
    }
    addButton(document.getElementById('extensions_settings'));
    for (const row of document.querySelectorAll('.extension_block')) {
      if (row.querySelector('.extension_name')?.textContent.trim() === '额度悬浮窗') {
        addButton(row.querySelector('.extension_text_block') || row);
      }
    }
  }
  mount();
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        const selector = '.extension_block,.extension_name,#extensions_settings,#extensionsMenu';
        if (node.matches(selector) || node.querySelector(selector)) return mount();
      }
    }
  }).observe(document.body, { childList:true, subtree:true });
}

function init() {
  installSettings();
  if (document.getElementById('quota-badge')) return;
  el = document.createElement('div');
  el.id = 'quota-badge';
  el.hidden = true;
  label = document.createElement('span');
  label.textContent = '⚡ 设置额度';
  el.appendChild(label);
  document.body.appendChild(el);
  const edit=document.createElement('button');
  edit.textContent='⚙';edit.title='配置额度服务';
  edit.style.cssText='border:0;background:transparent;color:inherit;cursor:pointer;padding:0 4px';
  edit.onpointerdown=e=>e.stopPropagation();edit.onclick=configure;el.append(edit);

  const close = edit.cloneNode(false);
  close.textContent = '×';
  close.title = '隐藏额度悬浮窗';
  close.setAttribute('aria-label', close.title);
  close.onpointerdown = e => e.stopPropagation();
  close.onclick = hideBadge;
  el.append(close);
  restorePos();
  window.addEventListener('resize', keepVisible);
  window.visualViewport?.addEventListener('resize', keepVisible);
  if (window.ResizeObserver) new ResizeObserver(keepVisible).observe(el);
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;

  el.addEventListener('pointerdown', (ev) => {
    dragging = true;
    moved = false;
    el.classList.add('dragging');
    el.setPointerCapture?.(ev.pointerId);
    const rect = el.getBoundingClientRect();
    startX = ev.clientX;
    startY = ev.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    el.style.left = origLeft + 'px';
    el.style.top = origTop + 'px';
    el.style.bottom = 'auto';
    el.style.right = 'auto';
    ev.preventDefault();
  });
  el.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    anchored = false;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    el.style.left = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, origLeft + dx)) + 'px';
    el.style.top = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, origTop + dy)) + 'px';
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('dragging');
    if (moved) {
      localStorage.setItem(POS_KEY, JSON.stringify({
        left: parseFloat(el.style.left) || 0,
        top: parseFloat(el.style.top) || 0,
      }));
    } else if(!API_KEY || !API_BASE){configure();} else {
      refresh();
    }
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  import('../../../events.js').then(({ eventSource, event_types }) => {
    eventSource.on(event_types.GENERATION_ENDED, refresh);
    if (event_types.MESSAGE_RECEIVED !== undefined) eventSource.on(event_types.MESSAGE_RECEIVED, refresh);
  }).catch(e => console.warn('[quota-badge] event hook failed', e));
  setInterval(refresh, 60000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
