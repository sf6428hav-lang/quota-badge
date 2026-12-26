// 额度悬浮窗：读取 /usage 并在右下角显示剩余次数
import { eventSource, event_types } from '../../../events.js';

let API_BASE = sessionStorage.getItem('qb_url') || '';
let API_KEY = sessionStorage.getItem('qb_key') || '';
function configure(){
 const address=prompt('额度服务地址（不含 /usage）',API_BASE);
 if(address===null)return;
 if(!address.trim()){
  API_BASE=API_KEY='';
  sessionStorage.removeItem('qb_url');sessionStorage.removeItem('qb_key');
  return refresh();
 }
 let url;
 try{url=new URL(address.trim())}catch{return alert('地址无效')}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)return alert('请填写有效服务地址');
 if(url.protocol==='http:'&&!confirm('HTTP 会明文传输密钥，建议改用 HTTPS。仍要继续吗？'))return;
 const box=document.createElement('dialog');
 box.innerHTML='<form method="dialog"><label>额度查询密钥 <input type="password" autocomplete="off" required></label><button value="ok">确定</button><button formnovalidate value="cancel">取消</button></form>';
 document.body.append(box);
 box.onclose=()=>{
 const key=box.querySelector('input').value.trim();box.remove();
 if(box.returnValue!=='ok'||!key)return;
 API_BASE=url.href.replace(/\/+$/,'').replace(/\/usage$/,'');API_KEY=key;
 sessionStorage.setItem('qb_url',API_BASE);sessionStorage.setItem('qb_key',key);refresh();
 };
 box.showModal();
}
const POS_KEY = 'quota_badge_pos_v1';

let el = null;
let label = null;
let dragging = false;
let moved = false;

function fmt(used, limit) {
  return `⚡ ${used} / ${limit}`;
}

async function refresh() {
  if (!label) return;
  if (!API_KEY || !API_BASE){label.textContent='⚡ 点击配置';return;}
  try {
    const r = await fetch(`${API_BASE}/usage`, { redirect:'error', cache:'no-store', headers: { Authorization: `Bearer ${API_KEY}` } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const used = Number(d.used || 0);
    const limit = Number(d.limit || 0);
    const left = Number(d.remaining != null ? d.remaining : limit - used);
    label.textContent = fmt(used, limit);
    label.title = `剩余 ${left} 次`;
    label.classList.toggle('qb-warn', left <= Math.max(3, Math.floor(limit * 0.1)));
  } catch (e) {
    label.textContent = '⚡ -- / --';
    label.title = '额度查询失败: ' + e.message;
  }
}

function restorePos() {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (p && typeof p.left === 'number' && typeof p.top === 'number') {
      el.style.left = p.left + 'px';
      el.style.top = p.top + 'px';
      el.style.bottom = 'auto';
      el.style.right = 'auto';
    }
  } catch {}
}

function init() {
  if (document.getElementById('quota-badge')) return;
  el = document.createElement('div');
  el.id = 'quota-badge';
  label = document.createElement('span');
  label.textContent = '⚡ -- / --';
  el.appendChild(label);
  document.body.appendChild(el);
  restorePos();
  const edit=document.createElement('button');
  edit.textContent='⚙';edit.title='配置额度服务';
  edit.style.cssText='border:0;background:transparent;color:inherit;cursor:pointer;padding:0 4px';
  edit.onpointerdown=e=>e.stopPropagation();edit.onclick=configure;el.append(edit);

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
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    el.style.left = Math.max(0, Math.min(window.innerWidth - 60, origLeft + dx)) + 'px';
    el.style.top = Math.max(0, Math.min(window.innerHeight - 30, origTop + dy)) + 'px';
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

  refresh();

  try {
    eventSource.on(event_types.GENERATION_ENDED, refresh);
    if (event_types.MESSAGE_RECEIVED !== undefined) eventSource.on(event_types.MESSAGE_RECEIVED, refresh);
  } catch (e) {
    console.warn('[quota-badge] event hook failed', e);
  }
  setInterval(refresh, 60000);
}

jQuery(() => init());
