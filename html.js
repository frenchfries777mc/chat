/* FF Chat HTML 보내기와 바로 플레이
   HTML 파일이나 코드를 보내면 말풍선에 카드가 생기고, 플레이를 누르면 막힌 작은 창(sandbox) 안에서 실행해요.
   창 안에서는 이 사이트의 로그인, 저장값, 인터넷 연결에 닿을 수 없어요. */
(function(){
'use strict';
var MAXRAW=400000, MAXPACK=120000;
var CSP="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https://unpkg.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src https://0.peerjs.com wss://0.peerjs.com; frame-src 'none'; form-action 'none'";
var cssOk=false, player=null;
function X(){ return window.FFCtx; }
function E(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function say(t){ var x=X(); if(x) x.toast(t); }
var CODE='M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14', PLAY='M7 5l12 7-12 7z';
function svg(d,z){ return '<svg width="'+(z||20)+'" height="'+(z||20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'; }
function css(){
  if(cssOk) return; cssOk=true; var s=document.createElement('style');
  s.textContent='.hcard{display:flex;gap:10px;align-items:center;max-width:320px;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--s1);color:var(--text)}'
  +'.hcard .hi{flex:none;width:36px;height:36px;border-radius:10px;background:var(--s2,#1d1f25);color:var(--fry);display:grid;place-items:center}.hcard .hm{min-width:0;flex:1}.hcard b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hcard span.hs{display:block;font-size:12px;color:var(--dim)}'
  +'.hcard button{flex:none;height:34px;padding:0 12px;border-radius:10px;border:0;background:var(--fry);color:#1a1405;font-weight:700;font-size:13px;font-family:inherit;cursor:pointer;display:flex;align-items:center;gap:5px}'
  +'.hplay{position:fixed;z-index:70;top:64px;left:8px;right:8px;margin:0 auto;max-width:720px;height:min(62vh,540px);display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;background:#000;overflow:hidden;box-shadow:0 10px 36px rgba(0,0,0,.5)}'
  +'.hplay .hb{display:flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;background:var(--panel,#121317);border-bottom:1px solid var(--line);font-size:13px;color:var(--text)}.hplay .hb b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
  +'.hplay .hb button{height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:none;color:inherit;font:inherit;font-size:12px;cursor:pointer}.hplay.hfull{top:0;left:0;right:0;max-width:none;height:100%;border-radius:0;border:0}.hplay iframe{flex:1;width:100%;border:0;background:#fff}'
  +'.hmd textarea{width:100%;min-height:150px;resize:vertical;background:var(--s1);border:1px solid var(--line);border-radius:10px;color:var(--text);padding:10px;font:12px/1.5 ui-monospace,Consolas,monospace;outline:0}.hmd input[type=text]{width:100%;margin-bottom:8px}.hmd .hn{font-size:12px;color:var(--dim);margin:6px 0}'
  +'.tb.hbt .tbi svg{width:21px;height:21px}';
  document.head.appendChild(s);
}
/* 글자 ↔ 압축 글자 */
function b64(u8){ var s='', i=0; for(;i<u8.length;i+=8192) s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192)); return btoa(s); }
function unb64(t){ var s=atob(t), u=new Uint8Array(s.length); for(var i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; }
async function pack(text){
  var raw=new TextEncoder().encode(text);
  if(window.CompressionStream){
    var cs=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip')), buf=new Uint8Array(await new Response(cs).arrayBuffer());
    return {z:'gz',d:b64(buf),s:raw.length};
  }
  return {z:'raw',d:b64(raw),s:raw.length};
}
async function unpack(h){
  var u=unb64(String(h.d||''));
  if(h.z==='gz'){ if(!window.DecompressionStream) throw new Error('old'); var ds=new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')); return new TextDecoder().decode(await new Response(ds).arrayBuffer()); }
  return new TextDecoder().decode(u);
}
function kb(n){ return n>=1024?Math.round(n/1024)+'KB':n+'B'; }
function titleOf(t){ var m=/<title[^>]*>([\s\S]*?)<\/title>/i.exec(t); return (m&&m[1].trim().replace(/\s+/g,' ').slice(0,40))||''; }

/* 보내기 창 */
function sendModal(){
  css(); var x=X(), room=x&&x.cur(); if(!room) return;
  var md=E('div','modal hmd'), box=E('div','box'); box.appendChild(E('h3','','HTML 보내기'));
  var ti=E('input'); ti.type='text'; ti.placeholder='제목 (비우면 HTML의 title)'; ti.maxLength=40;
  var ta=E('textarea'); ta.placeholder='HTML 코드를 붙여넣거나 아래에서 파일을 고르세요'; ta.spellcheck=false;
  var fi=E('input'); fi.type='file'; fi.accept='.html,.htm,text/html'; fi.style.cssText='margin-top:8px;width:100%;font-size:13px';
  var note=E('div','hn','받는 사람은 플레이를 눌러야 실행돼요. 창 안에서는 PeerJS 서버 외의 인터넷과 이 사이트의 정보에 닿지 않아요. 압축 후 120KB까지.');
  fi.onchange=function(){ var f=fi.files&&fi.files[0]; if(!f) return; if(f.size>MAXRAW){ say('파일이 너무 커요 (400KB까지)'); fi.value=''; return; } var r=new FileReader(); r.onload=function(){ ta.value=String(r.result||''); if(!ti.value) ti.value=titleOf(ta.value)||f.name.replace(/\.html?$/i,'').slice(0,40); }; r.readAsText(f); };
  [ti,ta,fi,note].forEach(function(e){ box.appendChild(e); });
  var act=E('div','act'), no=E('button','','취소'), pv=E('button','','미리보기'), ok=E('button','ok','보내기'); [no,pv,ok].forEach(function(b){ b.type='button'; act.appendChild(b); }); box.appendChild(act); md.appendChild(box);
  md.onclick=function(e){ if(e.target===md) md.remove(); }; no.onclick=function(){ md.remove(); };
  pv.onclick=function(){ var t=ta.value; if(!t.trim()){ say('HTML을 넣어 주세요'); return; } open({n:ti.value.trim()||titleOf(t)||'미리보기',raw:t}); };
  ok.onclick=async function(){
    var t=ta.value; if(!t.trim()){ say('HTML을 넣어 주세요'); return; } if(t.length>MAXRAW){ say('코드가 너무 커요 (400KB까지)'); return; }
    ok.disabled=true; var n=ti.value.trim()||titleOf(t)||'HTML';
    try{ var p=await pack(t); if(p.d.length>MAXPACK){ ok.disabled=false; say('압축해도 너무 커요. 120KB 안으로 줄여 주세요'); return; }
      var r=await x.sb().from('ffc_msgs').insert({room_id:room.id,user_id:x.me().id,body:('HTML · '+n).slice(0,200),kind:'text',meta:{html:{n:n.slice(0,40),z:p.z,d:p.d,s:p.s}}}).select(x.cols()).single();
      if(r.error){ ok.disabled=false; say('보내지 못했어요'); return; }
      var cx=x.cur(); if(cx&&cx.id===room.id) x.add(r.data); md.remove();
    }catch(e){ ok.disabled=false; say('보내지 못했어요'); }
  };
  document.body.appendChild(md); ta.focus();
}

/* 플레이어: 말풍선 밖에 떠 있어서 새 메시지가 와도 게임이 안 꺼져요 */
function srcdoc(html){ var meta='<meta http-equiv="Content-Security-Policy" content="'+CSP+'">'; return meta+html; }
async function open(h){
  css(); close(); var html;
  try{ html=h.raw!=null?h.raw:await unpack(h); }catch(e){ say('이 브라우저에서는 열 수 없어요'); return; }
  var w=E('div','hplay'), bar=E('div','hb'); bar.appendChild(E('b','',h.n||'HTML'));
  var fs=E('button','','전체화면'), sh=E('button','','공유'), rl=E('button','','다시 시작'), cl=E('button','','닫기'); [fs,sh,rl,cl].forEach(function(b){ b.type='button'; bar.appendChild(b); });
  var fr=document.createElement('iframe'); fr.setAttribute('sandbox','allow-scripts allow-pointer-lock'); fr.setAttribute('allow','autoplay; fullscreen'); fr.setAttribute('allowfullscreen',''); fr.referrerPolicy='no-referrer'; fr.srcdoc=srcdoc(html);
  fr.onload=function(){ try{ fr.focus(); }catch(e){} };
  var big=false; function fit(on){ big=on; w.classList.toggle('hfull',on); fs.textContent=on?'작게':'전체화면'; }
  fs.onclick=function(){ if(big){ if(document.fullscreenElement&&document.exitFullscreen) document.exitFullscreen(); fit(false); return; } fit(true); var f=w.requestFullscreen||w.webkitRequestFullscreen; if(f){ try{ var r=f.call(w); if(r&&r.catch) r.catch(function(){}); }catch(e){} } };
  var onfs=function(){ if(!document.fullscreenElement&&big) fit(false); }; document.addEventListener('fullscreenchange',onfs); w._off=function(){ document.removeEventListener('fullscreenchange',onfs); };
  sh.onclick=async function(){ var name=((h.n||'game').replace(/[\\/:*?\"<>|]/g,'')||'game')+'.html', f=new File([html],name,{type:'text/html'});
    try{ if(navigator.canShare&&navigator.canShare({files:[f]})){ await navigator.share({files:[f],title:h.n||'HTML'}); return; } }catch(e){ if(e&&e.name==='AbortError') return; }
    var a=document.createElement('a'); a.href=URL.createObjectURL(f); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); },4000); say('파일로 저장했어요'); };
  rl.onclick=function(){ fr.srcdoc=srcdoc(html); };
  cl.onclick=close; w.appendChild(bar); w.appendChild(fr); document.body.appendChild(w); player=w;
}
function close(){ if(player){ if(player._off) player._off(); var f=player.querySelector('iframe'); if(f) f.srcdoc=''; player.remove(); player=null; } }

/* 말풍선 카드 */
function card(h){
  if(!h||typeof h!=='object'||typeof h.d!=='string'||h.d.length>MAXPACK+10) return null;
  css(); var c=E('div','hcard'), i=E('div','hi'); i.innerHTML=svg(CODE,20); c.appendChild(i);
  var m=E('div','hm'); m.appendChild(E('b','',String(h.n||'HTML').slice(0,40))); m.appendChild(E('span','hs','HTML · '+kb(+h.s||0))); c.appendChild(m);
  var b=E('button',''); b.type='button'; b.innerHTML=svg(PLAY,14)+'<span>플레이</span>'; b.onclick=function(e){ e.stopPropagation(); open({n:h.n,z:h.z,d:h.d}); }; c.appendChild(b);
  return c;
}
function fillTools(box,closeFn){
  css(); var b=E('button','tb hbt'); b.type='button'; var i=E('span','tbi'); i.innerHTML=svg(CODE,21); b.appendChild(i); b.appendChild(E('span','','HTML')); b.title='HTML 보내기'; b.onclick=function(e){ e.stopPropagation(); closeFn(); sendModal(); }; box.appendChild(b);
}
window.FFHtml={card:card,fillTools:fillTools,open:open,close:close};
})();
