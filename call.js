/* FF Chat 음성 통화 (Cloudflare Realtime SFU)
   방 위쪽 전화 버튼으로 들어가고 나가요. 들어온 사람은 Supabase presence 로 서로를 찾고,
   소리는 Cloudflare SFU 를 거쳐요. 중계 Worker: ff-chat-call */
(function(){
'use strict';
var W='https://ff-chat-call.frenchfries777mc.workers.dev';
var st=null, apiFn=null, cssOk=false;
function X(){ return window.FFCtx; }
function E(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function say(t){ var x=X(); if(x) x.toast(t); }
var PH='M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z';
var MIC='M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3';
function svg(d,z){ return '<svg width="'+(z||20)+'" height="'+(z||20)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'; }
function css(){
  if(cssOk) return; cssOk=true; var s=document.createElement('style');
  s.textContent='.cbtn.on{color:var(--fry)}.callbar{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;border-radius:99px;background:var(--panel,#121317);border:1px solid var(--line,#24262d);box-shadow:0 6px 24px rgba(0,0,0,.35);font-size:14px;color:var(--text,#eceef2);max-width:calc(100vw - 20px)}'
  +'.callbar .dot{width:8px;height:8px;border-radius:50%;background:#46d369;flex:none}.callbar .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:46vw}'
  +'.callbar button{flex:none;height:34px;min-width:34px;padding:0 12px;border-radius:99px;border:1px solid var(--line,#24262d);background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}'
  +'.callbar button.off{background:#3a1d1f;border-color:#6b2c30;color:#ff8a8f}.callbar button.lv{background:#e5484d;border-color:#e5484d;color:#fff;font-weight:700}';
  document.head.appendChild(s);
}
async function token(){ var s=await X().sb().auth.getSession(); return (s&&s.data&&s.data.session&&s.data.session.access_token)||''; }
async function api(method,path,rid,body){
  if(apiFn) return apiFn(method,path,rid,body);
  var t=await token();
  var r=await fetch(W+path+'?rid='+encodeURIComponent(rid),{method:method,headers:{'content-type':'application/json',authorization:'Bearer '+t},body:body?JSON.stringify(body):undefined});
  var j=await r.json().catch(function(){ return {}; });
  if(!r.ok) throw new Error(j.error||('http '+r.status));
  return j;
}
function others(){ if(!st) return []; var p=st.chan.presenceState(), a=[]; Object.keys(p).forEach(function(k){ if(k!==X().me().id&&p[k]&&p[k][0]) a.push(p[k][0].n||'?'); }); return a; }
function bar(){
  if(!st) return; if(!st.bar){ css(); var b=E('div','callbar'); b.appendChild(E('span','dot')); st.nm=E('span','nm','통화 중'); b.appendChild(st.nm);
    var mu=E('button','',''); mu.type='button'; mu.innerHTML=svg(MIC,16)+'<span>마이크</span>'; mu.onclick=function(){ var t=st.stream.getAudioTracks()[0]; if(!t) return; t.enabled=!t.enabled; mu.classList.toggle('off',!t.enabled); mu.lastChild.textContent=t.enabled?'마이크':'꺼짐'; }; b.appendChild(mu);
    var lv=E('button','lv','나가기'); lv.type='button'; lv.onclick=leave; b.appendChild(lv); document.body.appendChild(b); st.bar=b; }
  var o=others(); st.nm.textContent=(st.title||'통화')+' · '+(o.length?o.join(', ')+' 함께':'혼자');
}
function paintBtn(){ [].forEach.call(document.querySelectorAll('.cbtn'),function(b){ var x=X(), c=x&&x.cur(); b.classList.toggle('on',!!(st&&c&&st.rid===c.id)); }); }
var queue=Promise.resolve();
function pull(key,e){
  queue=queue.then(async function(){
    if(!st||st.pulled[key]===e.sid+e.tn) return; var s=st;
    await s.ready;   /* 내 연결이 붙은 뒤에만 남의 소리를 가져올 수 있어요 */
    var res=null;
    for(var i=0;i<4&&st===s;i++){
      try{ res=await api('POST','/sessions/'+s.sid+'/tracks/new',s.rid,{tracks:[{location:'remote',sessionId:e.sid,trackName:e.tn}]}); break; }
      catch(er){ if(!/425|not ready/i.test(String(er&&er.message))||i===3) throw er; await new Promise(function(r){ setTimeout(r,1500); }); }
    }
    if(!res) return;
    if(!st||st!==s) return;
    if(res.tracks&&res.tracks[0]&&res.tracks[0].errorCode){ throw new Error(res.tracks[0].errorDescription||'track'); }
    s.pulled[key]=e.sid+e.tn;
    if(res.tracks&&res.tracks[0]&&res.tracks[0].mid!=null) s.mids[res.tracks[0].mid]=key;
    if(res.requiresImmediateRenegotiation){
      await s.pc.setRemoteDescription(res.sessionDescription);
      var ans=await s.pc.createAnswer(); await s.pc.setLocalDescription(ans);
      await api('PUT','/sessions/'+s.sid+'/renegotiate',s.rid,{sessionDescription:{sdp:ans.sdp,type:'answer'}});
    }
  }).catch(function(){ /* 한 사람 연결이 실패해도 다음 사람은 계속 */ });
}
function sync(){
  if(!st) return; var p=st.chan.presenceState(), me=X().me().id;
  Object.keys(p).forEach(function(k){ if(k===me||!p[k]||!p[k][0]) return; var e=p[k][0]; if(e.sid&&e.tn) pull(k,e); });
  Object.keys(st.audios).forEach(function(k){ if(!p[k]){ var a=st.audios[k]; try{ a.srcObject=null; a.remove(); }catch(x){} delete st.audios[k]; delete st.pulled[k]; } });
  bar();
}
async function join(){
  var x=X(), room=x&&x.cur(); if(!room||st) return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.RTCPeerConnection){ say('이 브라우저는 음성 통화를 지원하지 않아요'); return; }
  var stream; try{ stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}); }catch(e){ say('마이크를 쓸 수 없어요. 브라우저에서 마이크를 허용해 주세요'); return; }
  var s={rid:room.id,title:x.roomTitle(room),stream:stream,pulled:{},mids:{},audios:{}}; st=s; say('통화에 들어가는 중…'); paintBtn();
  try{
    var ice=[{urls:'stun:stun.cloudflare.com:3478'}];
    try{ var tj=await api('POST','/turn',s.rid); if(tj&&tj.iceServers){ ice=[].concat(tj.iceServers).map(function(o){ var u=[].concat(o.urls||[]).filter(function(x){ return !/:53(\?|$)/.test(x); }); return {urls:u,username:o.username,credential:o.credential}; }).filter(function(o){ return o.urls.length; }); if(!ice.length) ice=[{urls:'stun:stun.cloudflare.com:3478'}]; } }catch(e){}
    var pc=new RTCPeerConnection({iceServers:ice,bundlePolicy:'max-bundle'}); s.pc=pc;
    pc.ontrack=function(ev){ var key=s.mids[ev.transceiver.mid]; if(!key) key='t'+ev.transceiver.mid; var a=s.audios[key]; if(!a){ a=document.createElement('audio'); a.autoplay=true; a.playsInline=true; document.body.appendChild(a); s.audios[key]=a; } a.srcObject=new MediaStream([ev.track]); var pr=a.play&&a.play(); if(pr&&pr.catch) pr.catch(function(){}); };
    s.ready=new Promise(function(ok){ var tm=setTimeout(ok,15000); s.readyOk=function(){ clearTimeout(tm); ok(); }; });
    pc.oniceconnectionstatechange=function(){ var c=pc.iceConnectionState; if(c==='connected'||c==='completed') s.readyOk(); if(st===s&&c==='failed'){ say('통화 연결이 끊겼어요'); leave(); } };
    s.sid=(await api('POST','/session/new',s.rid)).sessionId;
    var t=stream.getAudioTracks()[0], tr=pc.addTransceiver(t,{direction:'sendonly'});
    var offer=await pc.createOffer(); await pc.setLocalDescription(offer);
    s.tn='a'+x.me().id.replace(/-/g,'').slice(0,12);
    var res=await api('POST','/sessions/'+s.sid+'/tracks/new',s.rid,{sessionDescription:{sdp:offer.sdp,type:'offer'},tracks:[{location:'local',mid:tr.mid,trackName:s.tn}]});
    if(res.errorCode||(res.tracks&&res.tracks[0]&&res.tracks[0].errorCode)) throw new Error('publish');
    await pc.setRemoteDescription(res.sessionDescription);
    var nm=''; try{ nm=(x.names()[x.me().id])||''; }catch(e){}
    s.chan=x.sb().channel('ffcall:'+s.rid,{config:{presence:{key:x.me().id}}});
    s.chan.on('presence',{event:'sync'},sync);
    await new Promise(function(ok,no){ var to=setTimeout(function(){ no(new Error('chan')); },10000); s.chan.subscribe(function(stt){ if(stt==='SUBSCRIBED'){ clearTimeout(to); ok(); } else if(stt==='CHANNEL_ERROR'||stt==='TIMED_OUT'){ clearTimeout(to); no(new Error('chan')); } }); });
    await s.chan.track({sid:s.sid,tn:s.tn,n:nm||'나'});
    bar(); paintBtn();
    var o=others(); if(!o.length){ try{ var m=await x.sb().from('ffc_msgs').insert({room_id:s.rid,user_id:x.me().id,body:'음성 통화를 시작했어요. 위쪽 전화 버튼으로 들어올 수 있어요.',kind:'text'}).select(x.cols()).single(); var cx=x.cur(); if(m&&m.data&&cx&&cx.id===s.rid) x.add(m.data); }catch(e){} }
  }catch(e){ if(st===s){ leave(); say('통화를 시작하지 못했어요'); } }
}
function leave(){
  var s=st; if(!s) return; st=null;
  try{ if(s.chan){ s.chan.untrack(); X().sb().removeChannel(s.chan); } }catch(e){}
  try{ if(s.sid&&s.pc&&s.pc.getTransceivers){ var ts=s.pc.getTransceivers().filter(function(t){ return t.mid!=null&&t.direction==='sendonly'; }).map(function(t){ return {mid:t.mid}; }); if(ts.length) api('PUT','/sessions/'+s.sid+'/tracks/close',s.rid,{tracks:ts,force:true}).catch(function(){}); } }catch(e){}
  try{ s.pc&&s.pc.close(); }catch(e){}
  try{ s.stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
  Object.keys(s.audios).forEach(function(k){ try{ s.audios[k].srcObject=null; s.audios[k].remove(); }catch(e){} });
  if(s.bar) s.bar.remove(); paintBtn();
}
function button(){
  css(); var b=E('button','more cbtn'); b.type='button'; b.title='음성 통화'; b.setAttribute('aria-label','음성 통화'); b.innerHTML=svg(PH,20);
  b.onclick=function(e){ e.stopPropagation(); var c=X().cur(); if(!c) return; if(st&&st.rid===c.id){ leave(); return; } if(st) leave(); join(); };
  var c=X()&&X().cur(); if(st&&c&&st.rid===c.id) b.classList.add('on'); return b;
}
window.addEventListener('pagehide',function(){ leave(); });
window.FFCall={button:button,join:join,leave:leave,active:function(){ return !!st; },_setApi:function(f){ apiFn=f; }};
})();
