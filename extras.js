/* FF Chat 추가 기능: 말풍선 꾸미기 · 약속 카드 · 방 AI 캐릭터 (window.FFX) */
(function(){
'use strict';
var FX={gold:['금테',50],neon:['네온',100],rainbow:['무지개',150],glit:['반짝',150],fire:['불꽃',200],ice:['얼음',100],sakura:['벚꽃',100],star:['별빛',120]};
var PCOL=['#8c9bff','#ff8fb8','#6fe3a1','#ffd34d','#ff8a3d','#6fc3ff'];
var PSTY=['친근한 반말','정중한 존댓말','장난꾸러기','시크하고 짧게','응원단장','옛날 선비'];
var cssOk=false, fxOwn=null, fxSel=null, fxLoad=false, pers={}, persRid=null, busy=false;
function X(){ return window.FFCtx; }
function E(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function say(t){ var x=X(); if(x) x.toast(t); }
function svg(d,z){ return '<svg width="'+(z||21)+'" height="'+(z||21)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'; }
var CAL='M5 5h14v14H5zM5 10h14M9 3v4M15 3v4', SPK='M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z';
function css(){
  if(cssOk) return; cssOk=true; var s=document.createElement('style');
  s.textContent=
  '.b.fx-gold{border:1.5px solid #e8c25a;box-shadow:0 0 8px rgba(232,194,90,.45)}'
  +'.b.fx-neon{border:1.5px solid #5aaaff;box-shadow:0 0 10px #5aaaff,inset 0 0 6px rgba(90,170,255,.35)}'
  +'.b.fx-rainbow{border:2px solid transparent;background:linear-gradient(var(--other),var(--other)) padding-box,linear-gradient(90deg,#f55,#fa4,#ee5,#5d7,#5af,#a6f,#f55) border-box;background-size:100% 100%,300% 100%;animation:fxr 4s linear infinite}'
  +'.m.me .b.fx-rainbow{background:linear-gradient(var(--mine),var(--mine)) padding-box,linear-gradient(90deg,#f55,#fa4,#ee5,#5d7,#5af,#a6f,#f55) border-box;background-size:100% 100%,300% 100%}'
  +'@keyframes fxr{to{background-position:0 0,300% 0}}'
  +'.b.fx-glit{position:relative;overflow:hidden;border:1px solid rgba(255,255,255,.35)}.b.fx-glit::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);transform:translateX(-120%);animation:fxg 2.8s ease-in-out infinite;pointer-events:none}'
  +'@keyframes fxg{60%,100%{transform:translateX(120%)}}'
  +'.b.fx-fire{border:1.5px solid #ff7a2e;animation:fxf 1.4s ease-in-out infinite}@keyframes fxf{0%,100%{box-shadow:0 0 6px #ff7a2e,0 -2px 10px rgba(255,200,60,.5)}50%{box-shadow:0 0 14px #ff4d1a,0 -4px 16px rgba(255,200,60,.8)}}'
  +'.b.fx-ice{border:1.5px solid #bfe9ff;box-shadow:0 0 10px rgba(150,220,255,.6),inset 0 0 8px rgba(200,240,255,.35)}'
  +'.b.fx-sakura{position:relative;border:1.5px solid #f9a8c9;box-shadow:0 0 8px rgba(249,168,201,.5)}.b.fx-sakura::after{content:"";position:absolute;right:6px;top:-4px;width:16px;height:16px;border-radius:50% 0 50% 50%;background:#f9a8c9;opacity:.9;transform:rotate(25deg)}'
  +'.b.fx-star{position:relative;overflow:hidden;border:1.5px solid #cfd6ff}.b.fx-star::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 12% 30%,#fff 0 1.5px,transparent 2px),radial-gradient(circle at 80% 20%,#fff 0 1.5px,transparent 2px),radial-gradient(circle at 60% 80%,#fff 0 1.5px,transparent 2px);animation:fxs 1.8s ease-in-out infinite}@keyframes fxs{50%{opacity:.2}}'
  +'@media(prefers-reduced-motion:reduce){.b[class*=fx-]{animation:none!important}.b[class*=fx-]::after{animation:none!important}}'
  +'.fxl{display:flex;flex-direction:column;gap:10px;padding:4px 16px 8px;max-height:60vh;overflow:auto}.fxr{display:flex;align-items:center;gap:10px}.fxr .b{flex:1;max-width:none}.fxr button{flex:none;min-width:84px;height:34px;border-radius:10px;border:1px solid var(--line);background:none;color:var(--text);font:inherit;font-size:13px;cursor:pointer}.fxr button.on{background:var(--fry);color:#1a1405;border-color:var(--fry);font-weight:700}.fxc{padding:0 16px 8px;font-size:13px;color:var(--dim)}'
  +'.plc{max-width:320px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--s1);color:var(--text)}.plc .pt{font-weight:700;font-size:15px;margin-bottom:2px}.plc .pw{font-size:13px;color:var(--dim)}.plc .pd{display:inline-block;margin:6px 0;padding:2px 9px;border-radius:99px;background:var(--fry);color:#1a1405;font-size:12px;font-weight:700}.plc .pd.end{background:var(--s2,#262626);color:var(--dim)}.plc .pb{display:flex;gap:6px;margin-top:8px}.plc .pb button{flex:1;height:34px;border-radius:10px;border:1px solid var(--line);background:none;color:var(--text);font:inherit;font-size:13px;cursor:pointer}.plc .pb button.on{background:var(--fry);color:#1a1405;border-color:var(--fry);font-weight:700}.plc .pn{margin-top:6px;font-size:12px;color:var(--dim);line-height:1.5}'
  +'.plnb{display:flex;align-items:center;gap:8px;margin:8px 16px 0;padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:var(--s1);color:var(--text);font-size:13px;cursor:pointer}.plnb b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.plnb span{color:var(--fry);font-weight:700}'
  +'.pcm .sw{display:flex;gap:8px;margin:8px 0}.pcm .sw button{width:30px;height:30px;border-radius:50%;border:2px solid transparent;cursor:pointer}.pcm .sw button.on{border-color:#fff}.pcm .chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.pcm .chips button{padding:5px 10px;border-radius:99px;border:1px solid var(--line);background:none;color:var(--text);font:inherit;font-size:12px;cursor:pointer}.pcm input[type=text],.pcm input:not([type]),.pcm textarea,.plm input,.plm textarea{width:100%;margin-bottom:8px;background:var(--s1);border:1px solid var(--line);border-radius:10px;color:var(--text);padding:9px 10px;font:inherit;font-size:14px;outline:0;box-sizing:border-box}.pcm textarea{min-height:64px;resize:vertical}.pcm .hn,.plm .hn{font-size:12px;color:var(--dim);margin:2px 0 8px}';
  document.head.appendChild(s);
}
function fmtErr(er,def){ var m=String((er&&er.message)||''); return /not enough/.test(m)?'Hub Coin이 모자라요':/owner only/.test(m)?'그룹은 방장만 바꿀 수 있어요':/bad name/.test(m)?'이름에는 공백과 @를 쓸 수 없어요':/Could not find|does not exist|schema cache/i.test(m)?'아직 준비 중이에요':def; }

/* ---------- 말풍선 꾸미기 ---------- */
async function fxRefresh(){ var x=X(); if(!x||!x.me()) return; fxLoad=true;
  try{ var r=await x.sb().from('ffc_fx').select('own,sel').eq('user_id',x.me().id).maybeSingle(); if(r.error){ fxOwn=null; fxSel=null; return; } var d=r.data; fxOwn=(d&&d.own)||[]; fxSel=(d&&d.sel&&fxOwn.indexOf(d.sel)>=0)?d.sel:null; }catch(e){ fxOwn=null; }
}
function fx(){ if(!fxLoad) fxRefresh(); return fxSel; }
function fxModal(){
  css(); var x=X(); if(!x||!x.me()) return;
  var md=E('div','modal'), box=E('div','box'); box.appendChild(E('h3','','말풍선 꾸미기'));
  var coin=E('div','fxc',''); box.appendChild(coin); var list=E('div','fxl'); box.appendChild(list);
  async function coins(){ try{ var c=await x.sb().from('ff_coins').select('coins').eq('user_id',x.me().id).maybeSingle(); coin.textContent='내 Hub Coin '+((c&&c.data&&c.data.coins)||0); }catch(e){} }
  function row(id,label,price){
    var r=E('div','fxr'), b=E('div','b'+(id?' fx-'+id:''),label); r.appendChild(b); var btn=E('button',''); btn.type='button';
    var owned=!id||(fxOwn&&fxOwn.indexOf(id)>=0), on=(fxSel||'')===(id||'');
    btn.textContent=on?'사용 중':owned?'쓰기':price+' 코인'; if(on) btn.classList.add('on');
    btn.onclick=async function(){ if(on) return; btn.disabled=true;
      if(!owned){ var r1=await x.sb().rpc('ffc_fx_buy',{p_fx:id}); if(r1.error){ btn.disabled=false; say(fmtErr(r1.error,'사지 못했어요')); return; } }
      else { var r2=await x.sb().rpc('ffc_fx_pick',{p_fx:id||''}); if(r2.error){ btn.disabled=false; say(fmtErr(r2.error,'바꾸지 못했어요')); return; } }
      await fxRefresh(); paint(); coins(); };
    r.appendChild(btn); return r; }
  function paint(){ list.innerHTML=''; list.appendChild(row('','기본',0)); Object.keys(FX).forEach(function(k){ list.appendChild(row(k,FX[k][0],FX[k][1])); }); }
  var act=E('div','act'), no=E('button','','닫기'); no.type='button'; no.onclick=function(){ md.remove(); }; act.appendChild(no); box.appendChild(act); md.appendChild(box); md.onclick=function(e){ if(e.target===md) md.remove(); }; document.body.appendChild(md);
  fxRefresh().then(function(){ if(fxOwn===null){ list.appendChild(E('div','fxc','아직 준비 중이에요')); return; } paint(); coins(); });
}
function decorate(rb,m){
  var meta=m&&m.meta; if(!meta||!rb) return;
  if(m.kind==='ai'&&meta.pn){ var ab=rb.classList&&rb.classList.contains('b')?rb:rb.querySelector&&rb.querySelector('.b'); if(ab&&/^#[0-9a-f]{6}$/i.test(meta.pc||'')) ab.style.borderColor=meta.pc; return; }
  var f=meta.fx; if(!f||!FX[f]) return; var b=rb.classList.contains('b')?rb:rb.querySelector('.b'); if(b&&!b.classList.contains('del')&&!b.classList.contains('ai')){ css(); b.classList.add('fx-'+f); }
}

/* ---------- 약속 카드 ---------- */
function pad(n){ return (n<10?'0':'')+n; }
var DOW=['일','월','화','수','목','금','토'];
function fmtAt(d){ var h=d.getHours(), ap=h<12?'오전':'오후', h12=h%12||12; return (d.getMonth()+1)+'월 '+d.getDate()+'일 ('+DOW[d.getDay()]+') '+ap+' '+h12+':'+pad(d.getMinutes()); }
function dday(d){ var a=new Date(); a.setHours(0,0,0,0); var b=new Date(d); b.setHours(0,0,0,0); var n=Math.round((b-a)/86400000); return n; }
function ddLabel(d){ if(d.getTime()<Date.now()-3600000) return ['끝난 약속',true]; var n=dday(d); return [n===0?'오늘':n===1?'내일':'D-'+n,false]; }
var RS=[['✅','참석'],['❌','불참'],['🤔','미정']];
function plan(m){
  var p=m.meta&&m.meta.plan; if(!p||typeof p.t!=='string'||typeof p.at!=='string') return null; var d=new Date(p.at); if(isNaN(d)) return null; css();
  var x=X(), c=E('div','plc'); c.appendChild(E('div','pt',String(p.t).slice(0,40))); c.appendChild(E('div','pw',fmtAt(d)+(p.p?' · '+String(p.p).slice(0,40):'')));
  var dl=ddLabel(d); c.appendChild(E('span','pd'+(dl[1]?' end':''),dl[0]));
  var rs=(x&&x.reacts()[m.id])||[], me=x&&x.me()&&x.me().id, bar=E('div','pb');
  RS.forEach(function(r){ var n=rs.filter(function(q){ return q.emoji===r[0]; }), mine=n.some(function(q){ return q.user_id===me; });
    var b=E('button',mine?'on':'',r[1]+' '+n.length); b.type='button'; b.onclick=async function(e){ e.stopPropagation(); if(!m.id) return; b.disabled=true;
      var cur=(x.reacts()[m.id]||[]); for(var i=0;i<RS.length;i++){ if(RS[i][0]!==r[0]&&cur.some(function(q){ return q.user_id===me&&q.emoji===RS[i][0]; })) await x.react(m,RS[i][0]); }
      await x.react(m,r[0]); };
    bar.appendChild(b); });
  c.appendChild(bar);
  var yes=rs.filter(function(q){ return q.emoji==='✅'; }).map(function(q){ return (x.names()[q.user_id]||'?'); });
  if(yes.length) c.appendChild(E('div','pn','참석 '+yes.slice(0,6).join(', ')+(yes.length>6?' 외 '+(yes.length-6)+'명':'')));
  return c;
}
function planModal(){
  css(); var x=X(), room=x&&x.cur(); if(!room) return;
  var md=E('div','modal plm'), box=E('div','box'); box.appendChild(E('h3','','약속 만들기'));
  var t=E('input'); t.type='text'; t.maxLength=30; t.placeholder='약속 이름';
  var d=E('input'); d.type='datetime-local'; var n=new Date(Date.now()+86400000); n.setMinutes(0,0,0); d.value=n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate())+'T'+pad(n.getHours())+':00';
  var p=E('input'); p.type='text'; p.maxLength=30; p.placeholder='장소 (선택)';
  [t,d,p].forEach(function(e){ box.appendChild(e); });
  var act=E('div','act'), no=E('button','','취소'), ok=E('button','ok','올리기'); no.type=ok.type='button'; act.appendChild(no); act.appendChild(ok); box.appendChild(act); md.appendChild(box);
  md.onclick=function(e){ if(e.target===md) md.remove(); }; no.onclick=function(){ md.remove(); };
  ok.onclick=async function(){ var tt=t.value.trim(); if(!tt){ say('약속 이름을 적어 주세요'); return; } var at=new Date(d.value); if(isNaN(at)||at.getTime()<Date.now()){ say('지금보다 뒤의 시간을 골라 주세요'); return; }
    ok.disabled=true; var r=await x.sendKind('text','약속 · '+tt+' · '+(at.getMonth()+1)+'/'+at.getDate(),{plan:{t:tt,at:at.toISOString(),p:p.value.trim()}}); if(!r){ ok.disabled=false; return; } md.remove(); };
  document.body.appendChild(md); t.focus();
}
function after(){
  var x=X(); if(!x||!x.cur()) return; var main=document.querySelector('#main'); if(!main) return;
  var old=main.querySelector('.plnb'); if(old) old.remove();
  var best=null; (x.msgs()||[]).forEach(function(m){ var p=m.meta&&m.meta.plan; if(!p||m.kind==='del') return; var d=new Date(p.at); if(isNaN(d)||d.getTime()<Date.now()-3600000) return; if(!best||d<best.d) best={m:m,d:d,t:p.t}; });
  if(best){ css(); var b=E('div','plnb'); b.appendChild(E('b','','약속 · '+String(best.t).slice(0,40))); b.appendChild(E('span','',ddLabel(best.d)[0])); b.onclick=function(){ var row=document.querySelector('[data-mid="'+best.m.id+'"]'); if(row){ row.scrollIntoView({block:'center',behavior:'smooth'}); row.classList.add('flash'); setTimeout(function(){ row.classList.remove('flash'); },1200); } };
    var anchor=main.querySelector('.notice')||main.querySelector('.ch'); if(anchor) anchor.after(b); }
  var id=x.cur().id; if(id!==persRid){ persRid=id; pers[id]=pers[id]||null; personaLoad(id); }
}

/* ---------- 방 AI 캐릭터 ---------- */
async function personaLoad(id){ var x=X(); try{ var r=await x.sb().from('ffc_rooms').select('persona').eq('id',id).maybeSingle(); if(r.error){ pers[id]=null; return; } var p=r.data&&r.data.persona; pers[id]=(p&&typeof p.n==='string')?{n:String(p.n).slice(0,12),s:String(p.s||'').slice(0,120),c:/^#[0-9a-f]{6}$/i.test(p.c||'')?p.c:PCOL[0]}:false; }catch(e){ pers[id]=null; } }
function maybePersona(v){
  var x=X(); if(!x||!x.cur()) return false; var room=x.cur(), p=pers[room.id]; if(!p||busy) return false;
  var pre='@'+p.n; if(v.indexOf(pre)!==0||/[A-Za-z0-9_가-힣]/.test(v.charAt(pre.length)||' ')) return false;
  var q=v.slice(pre.length).trim()||'안녕!'; busy=true; say(p.n+' 생각 중…');
  (async function(){ try{
    var ctx={'대화방':x.roomTitle(room),'부른 사람':x.names()[x.me().id]||''};
    (x.msgs()||[]).filter(function(m){ return !m.kind||m.kind==='text'||m.kind==='ai'; }).slice(-10).forEach(function(m,i){ ctx['최근 대화 '+(i+1)]=(m.kind==='ai'?(m.meta&&m.meta.pn||'Taloric'):(x.names()[m.user_id]||'?'))+': '+String(m.body).slice(0,300); });
    var r=await x.cfAI({a:'ask',q:q.slice(0,600),ctx:ctx,persona:{n:p.n,s:p.s}});
    if(!(r.status===200&&r.j.answer)){ say(r.j&&r.j.error==='daily_limit'?'오늘 AI를 쓸 수 있는 양을 다 썼어요':p.n+'이 답하지 못했어요'); return; }
    if(x.cur()&&x.cur().id===room.id) await x.sendKind('ai',String(r.j.answer).trim().slice(0,2000),{model:'persona',pn:p.n,pc:p.c,by:x.me().id,q:q.slice(0,200)});
  }catch(e){ say('답하지 못했어요'); } finally{ busy=false; } })();
  return true;
}
function personaModal(){
  css(); var x=X(), room=x&&x.cur(); if(!room) return;
  var cur=pers[room.id]||null, md=E('div','modal pcm'), box=E('div','box'); box.appendChild(E('h3','','방 AI 캐릭터'));
  var nm=E('input'); nm.type='text'; nm.maxLength=12; nm.placeholder='이름 (12자까지, 공백 없이)'; nm.value=cur?cur.n:'';
  var st=E('textarea'); st.maxLength=120; st.placeholder='말투와 성격 (120자까지)'; st.value=cur?cur.s:'';
  var chips=E('div','chips'); PSTY.forEach(function(s){ var c=E('button','',s); c.type='button'; c.onclick=function(){ st.value=s; }; chips.appendChild(c); });
  var col=cur?cur.c:PCOL[0], sw=E('div','sw'); PCOL.forEach(function(c){ var b=E('button',c===col?'on':''); b.type='button'; b.style.background=c; b.onclick=function(){ col=c; [].forEach.call(sw.children,function(k){ k.classList.remove('on'); }); b.classList.add('on'); }; sw.appendChild(b); });
  box.appendChild(nm); box.appendChild(chips); box.appendChild(st); box.appendChild(sw);
  box.appendChild(E('div','hn','방에서 @이름 뒤에 말을 쓰면 이 캐릭터가 답해요'));
  var act=E('div','act'), no=E('button','','닫기'), del=E('button','','지우기'), ok=E('button','ok','저장'); [no,del,ok].forEach(function(b){ b.type='button'; act.appendChild(b); }); box.appendChild(act); md.appendChild(box);
  md.onclick=function(e){ if(e.target===md) md.remove(); }; no.onclick=function(){ md.remove(); };
  async function save(clear){ var n=clear?'':nm.value.trim(); if(!clear&&!n){ say('이름을 적어 주세요'); return; } ok.disabled=del.disabled=true;
    var r=await x.sb().rpc('ffc_persona_set',{rid:room.id,nm:n,st:st.value.trim(),col:col}); ok.disabled=del.disabled=false; if(r.error){ say(fmtErr(r.error,'저장하지 못했어요')); return; }
    await personaLoad(room.id); md.remove(); say(clear?'지웠어요':'저장했어요'); }
  ok.onclick=function(){ save(false); }; del.onclick=function(){ save(true); };
  document.body.appendChild(md); nm.focus();
}

function tbtn(box,label,icon,fn,closeFn){ var b=E('button','tb'); b.type='button'; var i=E('span','tbi'); i.innerHTML=svg(icon,21); b.appendChild(i); b.appendChild(E('span','',label)); b.title=label; b.onclick=function(e){ e.stopPropagation(); closeFn(); fn(); }; box.appendChild(b); }
function fillTools(box,closeFn){ css(); tbtn(box,'약속',CAL,planModal,closeFn); tbtn(box,'꾸미기',SPK,fxModal,closeFn); }
window.FFX={fx:fx,decorate:decorate,plan:plan,after:after,maybePersona:maybePersona,personaModal:personaModal,fillTools:fillTools};
})();
