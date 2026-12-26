// 额度悬浮窗：读取 /usage 并在右下角显示剩余次数
import { eventSource, event_types } from '../../../events.js';

const API_BASE='https://dian.xxst.de/pg';
let API_KEY=sessionStorage.getItem('pg_badge_key')||'';
let model=sessionStorage.getItem('pg_badge_model')||'';
let serial=0;
function configure(){
 const box=document.createElement('dialog');
 box.style.cssText='background:#222;color:white;padding:20px;border-radius:12px;max-width:90vw';
 box.innerHTML='<form method="dialog"><b>PG 额度 · dian.xxst.de</b><p>只填这个网关签发的 Key</p><input type="password" placeholder="个人 Key" autocomplete="off" required><p>日限额模型（总额度留空）</p><input type="text" placeholder="gemini-4-neon"><p><button value="ok">保存</button>　<button formnovalidate value="clear">清除</button>　<button formnovalidate value="cancel">取消</button></p></form>';
 document.body.append(box);
 const [k,m]=box.querySelectorAll('input');m.value=model;
 box.onclose=()=>{
  box.remove();
  if(box.returnValue==='clear'){API_KEY=model='';}
  else if(box.returnValue==='ok'&&k.value.trim()){API_KEY=k.value.trim();model=m.value.trim();}
  else return;
  sessionStorage.setItem('pg_badge_key',API_KEY);
  sessionStorage.setItem('pg_badge_model',model);
  refresh();
 };
 box.showModal();
}
const POS_KEY = 'quota_badge_pos_v1';

let el = null;
let label = null;
let dragging = false;
let moved = false;

async function refresh(){
 if(!label)return;
 const id=++serial;
 label.classList.remove('qb-warn');
 label.title='点击刷新，齿轮配置';
 if(!API_KEY){label.textContent='⚡ 点击配置';return;}
 label.textContent='⚡ 查询中';
 try{
  const url=new URL(API_BASE+'/usage');
  if(model)url.searchParams.set('model',model);
  const res=await fetch(url,{redirect:'error',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+API_KEY},signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error(res.status===401?'请检查 Key':'HTTP '+res.status);
  const d=await res.json();
  if(id!==serial)return;
  const {used,limit,remaining}=d;
  if(![used,limit,remaining].every(Number.isFinite))throw Error(model?'请核对模型':'请填写日限模型');
  label.textContent='⚡ '+(d.type==='daily'?'今日':'')+'剩余 '+remaining+' / '+limit;
  label.title=[d.model,'已用 '+used+' 次',d.reset].filter(Boolean).join(' · ');
  label.classList.toggle('qb-warn',remaining<=limit*0.1);
 }catch(e){if(id===serial)label.textContent='⚡ '+(e instanceof TypeError?'查询失败':e.message);}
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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
