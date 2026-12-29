/* FF Chat 커넥터: 아래쪽 바, 커넥터 탭, Google 드라이브 / Notion / Notepia 연결 */
(function(){
'use strict';
var REDIR='https://chat.frenchfries777.com/connect/';
var G={client:'868749899058-vr3ga3vd7atis6hk9r32viovr5jq9i1j.apps.googleusercontent.com',key:'AIzaSyAfeQ-tDVhRjVKz-1nYLpKBdiXKyEPevMM',app:'868749899058',scope:'https://www.googleapis.com/auth/drive.file'};
var N={client:'444d872b-594c-8179-bf41-0037df40aa03',fn:'https://kebsbuvuutilitwlvxzv.supabase.co/functions/v1/chat-connect'};
var P={base:'https://notepia.frenchfries777.com',mcp:'https://notepia.frenchfries777.com/mcp',as:'https://taloric-knowledge.frenchfries777mc.workers.dev/notepia',auth:'https://notepia.frenchfries777.com/connect.html'};
var HOSTS=/^(drive\.google\.com|docs\.google\.com|(www\.)?notion\.so|[a-z0-9-]+\.notion\.site|notepia\.frenchfries777\.com)$/i;
var view='chats';

/* ---------- 저장소: 이 브라우저에만 저장해요 ---------- */
function get(){ try{ return JSON.parse(localStorage.getItem('ffc.conn')||'{}')||{}; }catch(e){ return {}; } }
function put(s){ try{ localStorage.setItem('ffc.conn',JSON.stringify(s)); }catch(e){} }
function tk(e){ return e&&typeof e==='object'?e:null; }
function X(){ return window.FFCtx; }
function say(t){ var x=X(); if(x) x.toast(t); }
function E(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function loadScript(src){ return new Promise(function(ok,no){ var s=document.createElement('script'); s.src=src; s.async=true; s.onload=ok; s.onerror=function(){ no(new Error('load')); }; document.head.appendChild(s); }); }
function rnd(n){ var a=new Uint8Array(n); crypto.getRandomValues(a); return Array.prototype.map.call(a,function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }
function b64u(buf){ var s=''; new Uint8Array(buf).forEach(function(c){ s+=String.fromCharCode(c); }); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }

/* ---------- 아이콘 ---------- */
var SV={
  drive:'<svg width="26" height="23" viewBox="0 0 87.3 78"><path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/><path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z" fill="#00ac47"/><path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/><path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/><path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/><path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/></svg>',
  notion:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.65.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z" fill="#000"/></svg>',
  notepia:'<svg width="26" height="26" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1d5bd8"/><path d="M10 24V8l12 16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 24V8" fill="none" stroke="#f2b827" stroke-width="2.4" stroke-linecap="round"/></svg>'
};
function ni(d,z){ return '<svg class="ic" width="'+(z||22)+'" height="'+(z||22)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'; }
var NAVI={chats:'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',explore:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM15.500 8.500l-2 5-5 2 2-5z',conn:'M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3'};

/* ---------- 스타일 ---------- */
var css='.nav{order:10;display:flex;border-top:1px solid var(--line);background:var(--panel);padding:6px 8px calc(6px + env(safe-area-inset-bottom,0px))}'
+'.nav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0;background:none;border:0;border-radius:10px;color:var(--dim);font-weight:600;font-size:11.5px;font-family:inherit;cursor:pointer;position:relative}'
+'.nav button.on{color:var(--fry)}.nav button:hover{background:var(--hov)}'
+'.side.cv .srch,.side.cv .tabs,.side.cv .chips,.side.ev .tabs,.side.ev .chips{display:none}'
+'.bd2>button.ok{width:100%;height:42px;border:0;border-radius:10px;background:var(--fry);color:#1a1405;font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}'
+'.vk{display:inline-block;vertical-align:-2px;margin-left:5px;color:var(--fry)}'
+'.cdev{margin-left:auto;font-size:13px;font-weight:600;color:var(--fry);text-decoration:none}.cvh{display:flex;align-items:center}.ci b{font-size:18px;font-weight:800;color:var(--fry)}'
+'.crow{padding:10px 0;border-bottom:1px solid var(--line)}.chd{display:flex;gap:8px;align-items:baseline;margin-bottom:8px}.chd span{font-size:13px;color:var(--dim)}.cfm{display:flex;gap:8px}.cfm input{flex:1;min-width:0}.cfm button{flex:none;height:40px;padding:0 14px;border-radius:10px;border:0;background:var(--fry);color:#1a1405;font-weight:700;font-family:inherit;cursor:pointer}.cout{margin:12px 0;padding:12px;border:1px solid var(--line);border-radius:10px;font-size:14px;white-space:pre-wrap;word-break:break-word;max-height:40vh;overflow:auto}'
+'.xh{display:flex;align-items:center;padding:6px 16px 10px;gap:8px}.xh b{flex:1;font-size:18px;font-weight:800}.xh button{height:30px;padding:0 12px;border-radius:10px;border:0;background:var(--fry);color:#1a1405;font-weight:700;font-size:13px;font-family:inherit;cursor:pointer}'
+'.xr{display:flex;gap:12px;align-items:center;padding:10px 16px}.xr .xm{flex:1;min-width:0}.xr .xm b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xr .xm span{display:block;font-size:13px;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xr .xj{height:30px;padding:0 12px;border-radius:10px;border:0;background:var(--fry);color:#1a1405;font-weight:700;font-size:13px;font-family:inherit;cursor:pointer;flex:none}.xr .xj.g{background:transparent;border:1px solid var(--line);color:var(--text)}'
+'.cvh{padding:6px 16px 10px;font-size:18px;font-weight:800}'
+'.cn{margin:0 16px 10px;border:1px solid var(--line);border-radius:16px;padding:14px;display:flex;gap:12px;align-items:flex-start}'
+'.cn .ci{flex:none;width:42px;height:42px;border-radius:13px;background:#fff;display:grid;place-items:center;overflow:hidden}'
+'.cn .cm{flex:1;min-width:0}.cn b{font-size:15px;display:block}.cn .by{font-size:12px;color:var(--dim);margin-top:1px}.cn p{margin:4px 0 0;color:var(--dim);font-size:13px;line-height:1.5}'
+'.cn .ca{display:flex;flex-direction:column;gap:6px;align-items:stretch}.cn .ca button{height:30px;padding:0 12px;border-radius:10px;border:0;background:var(--fry);color:#1a1405;font-weight:700;font-size:13px;font-family:inherit;cursor:pointer}.cn .ca button.g{background:transparent;border:1px solid var(--line);color:var(--text)}'
+'.ccard{display:flex;gap:10px;align-items:center;max-width:320px;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--s1);color:var(--text);text-decoration:none}'
+'.ccard .ci{flex:none;width:36px;height:36px;border-radius:10px;background:#fff;display:grid;place-items:center;overflow:hidden}.ccard .cm{min-width:0}.ccard b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ccard span{display:block;font-size:12px;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.cmd .box{max-height:80dvh}.cmd .bd2{padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:10px}.cmd h3{margin:0;padding:14px 14px 0}.cmd input[type=text],.cmd textarea{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:10px;color:var(--text);padding:10px 12px;font:inherit;outline:0}'
+'.cmd .rs{display:flex;flex-direction:column;gap:6px}.cmd .rr{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:none;color:var(--text);cursor:pointer}.cmd .rr:hover{background:var(--hov)}.cmd .rr span{font-size:12px;color:var(--dim)}'
+'.cmd .emp{color:var(--dim);font-size:13px;text-align:center;padding:14px}.cmd .row2{display:flex;gap:8px}.cmd .row2 button{flex:1;height:40px;border-radius:10px;border:1px solid var(--line);background:none;color:var(--text);font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}.cmd .row2 button.ok{background:var(--fry);color:#1a1405;border:0}';
function style(){ if(document.getElementById('ffcCss')) return; var s=document.createElement('style'); s.id='ffcCss'; s.textContent=css; document.head.appendChild(s); }

/* ---------- 모달 ---------- */
function modal(title){ var md=E('div','modal cmd'), box=E('div','box'); box.appendChild(E('h3','',title)); var bd=E('div','bd2'); box.appendChild(bd); md.appendChild(box); md.onclick=function(e){ if(e.target===md) md.remove(); }; document.body.appendChild(md); return {md:md,bd:bd,close:function(){ md.remove(); }}; }

/* ---------- 방 고르기 → 카드 보내기 ---------- */
function pickRoom(cb){
  var x=X(), rs=((x&&x.rooms())||[]).filter(function(r){ return !r.news; });
  if(!rs.length){ say('대화방이 없어요'); return; }
  var c=x.cur(); rs=rs.slice().sort(function(a,b){ return (c&&b.id===c.id)-(c&&a.id===c.id); });
  var m=modal('보낼 방 고르기'), l=E('div','rs');
  rs.forEach(function(r){ var b=E('button','rr'); b.type='button'; b.appendChild(E('b','',x.roomTitle(r))); b.onclick=function(){ m.close(); cb(r); }; l.appendChild(b); });
  m.bd.appendChild(l);
}
function sendCard(card){
  pickRoom(function(r){
    var body=(card.t||'링크')+' '+card.u;
    var x=X(); x.sb().from('ffc_msgs').insert({room_id:r.id,user_id:x.me().id,body:body.slice(0,2000),kind:'text',meta:{card:card}}).select(x.cols()).single().then(function(res){
      if(res.error){ say('보내지 못했어요'); return; }
      var cx=X().cur(); if(cx&&cx.id===r.id) X().add(res.data);
      say(X().roomTitle(r)+'에 보냈어요');
    });
  });
}

/* ---------- 채팅 속 카드 ---------- */
function card(c){
  if(!c||typeof c!=='object') return null; var u; try{ u=new URL(String(c.u)); }catch(e){ return null; }
  if(u.protocol!=='https:'||!HOSTS.test(u.hostname)) return null;
  var k=c.k==='notion'||c.k==='notepia'?c.k:'drive';
  var a=E('a','ccard'); a.href=u.href; a.target='_blank'; a.rel='noopener noreferrer';
  var ci=E('div','ci'); ci.innerHTML=SV[k]; a.appendChild(ci);
  var cm=E('div','cm'); cm.appendChild(E('b','',String(c.t||'제목 없음').slice(0,120))); cm.appendChild(E('span','',({drive:'Google 드라이브',notion:'Notion',notepia:'Notepia'})[k]+(c.d?' · '+String(c.d).slice(0,80):''))); a.appendChild(cm);
  return a;
}

/* ---------- Google 드라이브 ---------- */
function gToken(){
  var s=get(), d=tk(s.drive); if(d&&d.exp>Date.now()+60000) return Promise.resolve(d.t);
  return loadScript('https://accounts.google.com/gsi/client').then(function(){ return new Promise(function(ok,no){
    var t=google.accounts.oauth2.initTokenClient({client_id:G.client,scope:G.scope,callback:function(r){ if(r.error){ no(new Error(r.error)); return; } var s2=get(); s2.drive={t:r.access_token,exp:Date.now()+(r.expires_in||3600)*1000}; put(s2); ok(r.access_token); },error_callback:function(e){ no(new Error((e&&e.type)||'err')); }});
    t.requestAccessToken({prompt:''}); }); });
}
function gPick(tok){
  return loadScript('https://apis.google.com/js/api.js').then(function(){ return new Promise(function(ok){ gapi.load('picker',ok); }); }).then(function(){ return new Promise(function(ok){
    var v=new google.picker.DocsView().setIncludeFolders(true).setSelectFolderEnabled(false);
    new google.picker.PickerBuilder().addView(v).setOAuthToken(tok).setDeveloperKey(G.key).setAppId(G.app).setLocale('ko').setCallback(function(d){ if(d.action==='picked') ok(d.docs[0]); else if(d.action==='cancel') ok(null); }).build().setVisible(true); }); });
}
function useDrive(){
  gToken().then(gPick).then(function(f){
    if(!f) return; var tok=(tk(get().drive)||{}).t;
    var m=modal('파일 보내기'); m.bd.appendChild(E('b','',f.name));
    m.bd.appendChild(E('div','emp','링크를 받는 사람이 열려면 파일을 "링크가 있는 모든 사용자"에게 공유해야 해요.'));
    var r=E('div','row2'), a=E('button','ok','공유하고 보내기'), b=E('button','','링크만 보내기'); r.appendChild(b); r.appendChild(a); m.bd.appendChild(r);
    var go=function(){ m.close(); sendCard({k:'drive',t:f.name,u:f.url}); };
    b.onclick=go;
    a.onclick=function(){ fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(f.id)+'/permissions',{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone'})}).then(function(x){ if(!x.ok) say('공유 설정에 실패했어요. 링크만 보내요'); go(); }).catch(function(){ say('공유 설정에 실패했어요. 링크만 보내요'); go(); }); };
  }).catch(function(){ say('Google 연결에 실패했어요'); });
}

/* ---------- Notion ---------- */
function notionConnect(){
  var st=rnd(16); try{ localStorage.setItem('ffc.oa.'+st,JSON.stringify({id:'notion',t:Date.now()})); }catch(e){}
  location.href='https://api.notion.com/v1/oauth/authorize?client_id='+N.client+'&response_type=code&owner=user&redirect_uri='+encodeURIComponent(REDIR)+'&state='+st;
}
function nfn(body){ return fetch(N.fn,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){ return r.json().then(function(j){ if(!r.ok) throw new Error(j&&j.error||'err'); return j; }); }); }
function useNotion(){
  var tok=(tk(get().notion)||{}).token; if(!tok){ notionConnect(); return; }
  var m=modal('Notion 페이지 찾기'), q=E('input'); q.type='text'; q.placeholder='페이지 이름'; m.bd.appendChild(q); var l=E('div','rs'); m.bd.appendChild(l);
  var tm=0, run=function(){ nfn({a:'search',token:tok,q:q.value.trim()}).then(function(j){ l.innerHTML=''; var rs=j.results||[]; if(!rs.length){ l.appendChild(E('div','emp','찾은 페이지가 없어요')); return; }
      rs.forEach(function(x){ var b=E('button','rr'); b.type='button'; b.appendChild(E('b','',(x.icon?x.icon+' ':'')+(x.title||'제목 없음'))); if(x.edited) b.appendChild(E('span','',new Date(x.edited).toLocaleDateString('ko-KR'))); b.onclick=function(){ m.close(); sendCard({k:'notion',t:x.title||'제목 없음',u:x.url}); }; l.appendChild(b); });
    }).catch(function(e){ l.innerHTML=''; l.appendChild(E('div','emp',e.message==='unauthorized'?'Notion 연결이 끝났어요. 다시 연결해 주세요':'불러오지 못했어요')); if(e.message==='unauthorized'){ var s=get(); delete s.notion; put(s); } }); };
  q.oninput=function(){ clearTimeout(tm); tm=setTimeout(run,350); }; run(); q.focus();
}

/* ---------- Notepia (MCP, OAuth + PKCE) ---------- */
function pReg(){
  var s=get(), c=tk(s.notepiaClient); if(c&&c.id) return Promise.resolve(c.id);
  return fetch(P.as+'/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'FF Chat',redirect_uris:[REDIR],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none'})}).then(function(r){ return r.json(); }).then(function(j){ if(!j.client_id) throw new Error('reg'); var s2=get(); s2.notepiaClient={id:j.client_id}; put(s2); return j.client_id; });
}
function pConnect(){
  pReg().then(function(cid){ var ver=rnd(32), st=rnd(16);
    return crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)).then(function(h){
      try{ localStorage.setItem('ffc.oa.'+st,JSON.stringify({id:'notepia',ver:ver,cid:cid,t:Date.now()})); }catch(e){}
      location.href=P.auth+'?response_type=code&client_id='+encodeURIComponent(cid)+'&redirect_uri='+encodeURIComponent(REDIR)+'&code_challenge='+b64u(h)+'&code_challenge_method=S256&state='+st+'&scope='+encodeURIComponent('read write')+'&resource='+encodeURIComponent(P.mcp); });
  }).catch(function(){ say('Notepia 연결을 시작하지 못했어요'); });
}
function pTok(){
  var s=get(), t=tk(s.notepia); if(!t) return Promise.reject(new Error('none'));
  if(t.exp>Date.now()+30000) return Promise.resolve(t.access);
  if(!t.refresh) return Promise.reject(new Error('none'));
  return fetch(P.as+'/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:t.refresh,client_id:(tk(s.notepiaClient)||{}).id||''})}).then(function(r){ return r.json(); }).then(function(j){ if(!j.access_token) throw new Error('none'); var s2=get(); s2.notepia={access:j.access_token,refresh:j.refresh_token||t.refresh,exp:Date.now()+(j.expires_in||3600)*1000}; put(s2); return j.access_token; });
}
function mcpParse(r){ return r.text().then(function(tx){ var j=null; try{ j=JSON.parse(tx); }catch(e){ var ls=tx.split('\n').filter(function(x){ return x.indexOf('data:')===0; }); for(var i=ls.length-1;i>=0&&!j;i--){ try{ j=JSON.parse(ls[i].slice(5)); }catch(e2){} } } return j; }); }
function mcp(tok,method,params,sid,id){
  var h={'Content-Type':'application/json',Accept:'application/json, text/event-stream',Authorization:'Bearer '+tok}; if(sid) h['mcp-session-id']=sid;
  return fetch(P.mcp,{method:'POST',headers:h,body:JSON.stringify(id===null?{jsonrpc:'2.0',method:method,params:params||{}}:{jsonrpc:'2.0',id:id||1,method:method,params:params||{}})});
}
function pCall(name,args){
  return pTok().then(function(tok){
    return mcp(tok,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'FF Chat',version:'1'}}).then(function(r){
      if(r.status===401) throw new Error('none'); var sid=r.headers.get('mcp-session-id'); return mcpParse(r).then(function(){
        return mcp(tok,'notifications/initialized',{},sid,null).catch(function(){}).then(function(){ return mcp(tok,'tools/call',{name:name,arguments:args},sid,2); }); }); })
    .then(function(r){ if(r.status===401) throw new Error('none'); return mcpParse(r); }).then(function(j){ if(!j||j.error||!j.result) throw new Error('err'); return j.result; });
  });
}
function pItems(res){
  var out=[]; var txt=(res.content||[]).map(function(c){ return c&&c.text||''; }).join('\n');
  var sc=res.structuredContent; var arr=(sc&&(sc.notes||sc.results||sc.items))||null;
  if(!arr){ try{ var j=JSON.parse(txt); arr=Array.isArray(j)?j:(j.notes||j.results||j.items||null); }catch(e){} }
  if(arr) arr.forEach(function(n){ if(n&&(n.title||n.id)) out.push({id:n.id,title:String(n.title||'제목 없음'),ex:String(n.excerpt||n.snippet||'')}); });
  return {items:out,raw:txt};
}
function usePn(){
  var s=get(); if(!tk(s.notepia)){ pConnect(); return; }
  var m=modal('Notepia'), q=E('input'); q.type='text'; q.placeholder='노트 검색'; m.bd.appendChild(q); var l=E('div','rs'); m.bd.appendChild(l);
  var nb=E('button','rr'); nb.type='button'; nb.appendChild(E('b','','새 노트 저장')); nb.onclick=function(){ m.close(); newNote(); }; m.bd.appendChild(nb);
  var tm=0, run=function(){ pCall('search_notes',q.value.trim()?{query:q.value.trim(),limit:20}:{limit:20}).then(function(res){ l.innerHTML=''; var it=pItems(res).items; if(!it.length){ l.appendChild(E('div','emp','찾은 노트가 없어요')); return; }
      it.forEach(function(x){ var b=E('button','rr'); b.type='button'; b.appendChild(E('b','',x.title)); if(x.ex) b.appendChild(E('span','',x.ex.slice(0,80))); b.onclick=function(){ m.close(); sendCard({k:'notepia',t:x.title,u:P.base+'/',d:x.ex.slice(0,60)}); }; l.appendChild(b); });
    }).catch(function(e){ l.innerHTML=''; if(e.message==='none'){ var s2=get(); delete s2.notepia; put(s2); l.appendChild(E('div','emp','Notepia 연결이 끝났어요. 다시 연결해 주세요')); } else l.appendChild(E('div','emp','불러오지 못했어요')); }); };
  q.oninput=function(){ clearTimeout(tm); tm=setTimeout(run,350); }; run(); q.focus();
}
function newNote(){
  var m=modal('새 노트 저장'), t=E('input'); t.type='text'; t.placeholder='제목'; t.maxLength=200; var b=E('textarea'); b.rows=6; b.placeholder='내용'; m.bd.appendChild(t); m.bd.appendChild(b);
  var r=E('div','row2'), no=E('button','','취소'), ok=E('button','ok','저장'); r.appendChild(no); r.appendChild(ok); m.bd.appendChild(r); no.onclick=m.close;
  ok.onclick=function(){ if(!t.value.trim()){ say('제목을 적어 주세요'); return; } ok.disabled=true; pCall('create_note',{title:t.value.trim(),markdown:b.value}).then(function(){ m.close(); say('Notepia에 저장했어요'); }).catch(function(){ ok.disabled=false; say('저장하지 못했어요'); }); };
}

/* ---------- 연결 끝내기 (/connect/ 페이지에서 불러요) ---------- */
function finish(search){
  var q=new URLSearchParams(search||location.search), st=q.get('state')||'', code=q.get('code')||'', err=q.get('error');
  var raw=null; try{ raw=JSON.parse(localStorage.getItem('ffc.oa.'+st)||'null'); localStorage.removeItem('ffc.oa.'+st); }catch(e){}
  if(err) return Promise.reject(new Error('cancel'));
  if(!raw||!code||Date.now()-raw.t>15*60*1000) return Promise.reject(new Error('state'));
  if(raw.id==='notion') return nfn({a:'token',code:code,redirect_uri:REDIR}).then(function(j){ var s=get(); s.notion={token:j.token,ws:j.ws||''}; put(s); return 'notion'; });
  if(raw.id==='notepia') return fetch(P.as+'/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:code,redirect_uri:REDIR,client_id:raw.cid,code_verifier:raw.ver})}).then(function(r){ return r.json(); }).then(function(j){ if(!j.access_token) throw new Error('token'); var s=get(); s.notepia={access:j.access_token,refresh:j.refresh_token||'',exp:Date.now()+(j.expires_in||3600)*1000}; put(s); return 'notepia'; });
  return Promise.reject(new Error('state'));
}

/* ---------- 커넥터 탭 ---------- */
var LIST=[
  {id:'drive',name:'Google 드라이브',descr:'드라이브에서 파일을 골라 공유 링크로 전송',use:useDrive,conn:function(){ return !!tk(get().drive); }},
  {id:'notion',name:'Notion',descr:'내 Notion 페이지를 검색해 카드로 전송',use:useNotion,conn:function(){ return !!tk(get().notion); }},
  {id:'notepia',name:'Notepia',descr:'노트 검색과 새 노트 저장',use:usePn,conn:function(){ return !!tk(get().notepia); }}
];
function disconnect(id){ var s=get(); if(id==='drive'){ var d=tk(s.drive); if(d&&d.t&&window.google&&google.accounts) try{ google.accounts.oauth2.revoke(d.t); }catch(e){} delete s.drive; } if(id==='notion') delete s.notion; if(id==='notepia') delete s.notepia; put(s); paint(); say('연결을 해제했어요'); }
function paint(){
  var list=document.getElementById('list'); if(!list) return;
  if(view==='explore'){ paintExplore(list); return; }
  list.innerHTML='';
  var hd=E('div','cvh'); hd.appendChild(E('span','','커넥터')); var dv=E('a','cdev','개발자 페이지'); dv.href='/developer/'; hd.appendChild(dv); list.appendChild(hd);
  LIST.forEach(function(c){
    var on=c.conn(), w=E('div','cn'), ci=E('div','ci'); ci.innerHTML=SV[c.id]; w.appendChild(ci);
    var cm=E('div','cm'); cm.appendChild(E('b','',c.name)); cm.appendChild(E('div','by','공식')); cm.appendChild(E('p','',c.descr)); w.appendChild(cm);
    var ca=E('div','ca'), b=E('button',on?'g':'',on?'해제':'연결'); b.type='button';
    b.onclick=function(){ if(on) disconnect(c.id); else if(c.id==='drive') gToken().then(function(){ say('Google 드라이브를 연결했어요'); paint(); }).catch(function(){ say('Google 연결에 실패했어요'); }); else if(c.id==='notion') notionConnect(); else pConnect(); };
    ca.appendChild(b); w.appendChild(ca); list.appendChild(w);
  });
  DEV.forEach(function(c){
    var w=E('div','cn'), ci=E('div','ci'); if(/^data:image\/png;base64,/.test(c.icon||'')){ var im=E('img'); im.src=c.icon; im.alt=''; im.style.cssText='width:100%;height:100%;border-radius:inherit;object-fit:cover'; ci.appendChild(im); } else ci.appendChild(E('b','',(c.name||'?').slice(0,1))); w.appendChild(ci);
    var cm=E('div','cm'); var nb=E('b','',c.name); if(c.verified){ var ck=E('span','vk'); ck.title='인증됨'; ck.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>'; nb.appendChild(ck); } cm.appendChild(nb); cm.appendChild(E('div','by',c.author||'')); cm.appendChild(E('p','',c.descr||'')); w.appendChild(cm);
    var ins=devOn(c.id), ca=E('div','ca'), b=E('button',ins?'g':'',ins?'해제':'연결'); b.type='button'; b.onclick=function(){ devSet(c.id,!ins); paint(); say(ins?'연결을 해제했어요':c.name+'을 연결했어요'); }; ca.appendChild(b); w.appendChild(ca); list.appendChild(w);
  });
  loadDev();
  loadScript('https://accounts.google.com/gsi/client').catch(function(){}); loadScript('https://apis.google.com/js/api.js').catch(function(){});
}

/* ---------- 연결한 커넥터를 채팅창 + 버튼에 표시 ---------- */
function devOn(id){ var a=get().dev; return Array.isArray(a)&&a.indexOf(id)>=0; }
function devSet(id,on){ var s=get(), a=Array.isArray(s.dev)?s.dev.filter(function(x){ return x!==id; }):[]; if(on) a.push(id); s.dev=a; put(s); }
var SHORT={drive:'드라이브',notion:'Notion',notepia:'Notepia'};
function fillTools(box,closeFn){
  function tb(icon,name,fn){ var b=E('button','tb cnt'); b.type='button'; var i=E('span','tbi'); if(typeof icon==='string') i.innerHTML=icon; else i.appendChild(icon); b.appendChild(i); b.appendChild(E('span','',name)); b.title=name; b.onclick=function(e){ e.stopPropagation(); closeFn(); fn(); }; box.appendChild(b); }
  css0();
  LIST.forEach(function(c){ if(c.conn()) tb(SV[c.id],SHORT[c.id]||c.name,c.use); });
  DEV.forEach(function(c){ if(!devOn(c.id)) return; var ic; if(/^data:image\/png;base64,/.test(c.icon||'')){ ic=E('img'); ic.src=c.icon; ic.alt=''; } else ic=E('b','',(c.name||'?').slice(0,1)); tb(ic,c.name,function(){ useDev(c); }); });
}
function css0(){ if(document.getElementById('cnt-css')) return; var s=document.createElement('style'); s.id='cnt-css'; s.textContent='.tb.cnt .tbi svg,.tb.cnt .tbi img{width:21px;height:21px;border-radius:6px;display:block}.tb.cnt .tbi b{font-size:15px;font-weight:800;color:var(--fry)}'; document.head.appendChild(s); }

/* ---------- 개발자 커넥터 ---------- */
var DEV=[], devSig='';
function loadDev(){
  var x=X(); if(!x||!x.sb()) return;
  x.sb().rpc('ffc_conn_list').then(function(r){ if(r.error) return; var d=r.data||[], sg=JSON.stringify(d); if(sg===devSig) return; devSig=sg; DEV=d; if(view==='conn') paint(); });
}
function runDev(c,cmd,val,out,sendBtn){
  out.style.display='block'; out.textContent='실행 중'; sendBtn.style.display='none';
  var x=X();
  x.sb().auth.getSession().then(function(s){
    var tk=s&&s.data&&s.data.session&&s.data.session.access_token;
    return fetch(N.fn.replace('chat-connect','chat-conn-call'),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tk},body:JSON.stringify({cid:c.id,cmd:cmd,args:{text:val}})}).then(function(r){ return r.json().then(function(j){ return {r:r,j:j}; }); });
  }).then(function(o){
    var j=o.j; if(!j.ok){ out.textContent=j.error==='timeout'?'응답 시간 초과':j.error==='empty'?'받은 내용 없음':'실행 실패'; return; }
    var body=(j.title?j.title+'\n':'')+j.text+(j.url?(j.text||j.title?'\n':'')+j.url:'');
    out.textContent=body; sendBtn.style.display=''; sendBtn.onclick=function(){ sendText(body); };
  }).catch(function(){ out.textContent='실행 실패'; });
}
function sendText(body){
  pickRoom(function(r){
    var x=X(); x.sb().from('ffc_msgs').insert({room_id:r.id,user_id:x.me().id,body:body.slice(0,2000),kind:'text'}).select(x.cols()).single().then(function(res){
      if(res.error){ say('보내지 못했어요'); return; }
      var cx=X().cur(); if(cx&&cx.id===r.id) X().add(res.data);
      say(X().roomTitle(r)+'에 보냈어요');
    });
  });
}
function useDev(c){
  var m=modal(c.name), out=E('div','cout'), sb2=E('button','ok','방에 보내기'); sb2.type='button'; out.style.display='none'; sb2.style.display='none';
  (c.cmds||[]).forEach(function(cd){
    var row=E('div','crow'), h=E('div','chd'); h.appendChild(E('b','','/'+cd.name)); if(cd.descr) h.appendChild(E('span','',cd.descr)); row.appendChild(h);
    var f=E('div','cfm'), i=E('input'); i.type='text'; i.placeholder='값 (선택)'; i.maxLength=500; var b=E('button','','실행'); b.type='button'; b.onclick=function(){ runDev(c,cd.name,i.value,out,sb2); }; i.onkeydown=function(e){ if(e.key==='Enter') b.click(); };
    f.appendChild(i); f.appendChild(b); row.appendChild(f); m.bd.appendChild(row);
  });
  m.bd.appendChild(out); m.bd.appendChild(sb2);
}

/* ---------- 입력창 슬래시 명령 ---------- */
function callDev(cid,cmd,val){
  return X().sb().auth.getSession().then(function(s){
    var tk=s&&s.data&&s.data.session&&s.data.session.access_token;
    return fetch(N.fn.replace('chat-connect','chat-conn-call'),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tk},body:JSON.stringify({cid:cid,cmd:cmd,args:{text:val}})}).then(function(r){ return r.json(); });
  });
}
function findCmd(name){
  name=String(name||'').toLowerCase();
  for(var i=0;i<DEV.length;i++){ var cs=DEV[i].cmds||[]; for(var j=0;j<cs.length;j++){ if(String(cs[j].name).toLowerCase()===name) return {c:DEV[i],cd:cs[j]}; } }
  return null;
}
var slashBusy=false;
function slashRun(v){
  var m=/^\/(\S+)\s*([\s\S]*)$/.exec(v); if(!m) return Promise.resolve(0);
  var f=findCmd(m[1]); if(!f) return Promise.resolve(0);
  var x=X(), room=x.cur(); if(!room) return Promise.resolve(0);
  if(slashBusy) return Promise.resolve(-1);
  slashBusy=true; say(f.c.name+' 실행 중');
  return callDev(f.c.id,f.cd.name,m[2]).then(function(j){
    if(!j||!j.ok){ say(j&&j.error==='timeout'?'응답 시간 초과':j&&j.error==='empty'?'받은 내용 없음':'실행 실패'); return -1; }
    var body='/'+f.cd.name+(m[2]?' '+m[2]:'')+'\n'+(j.title?j.title+'\n':'')+j.text+(j.url?(j.text||j.title?'\n':'')+j.url:'');
    return x.sb().from('ffc_msgs').insert({room_id:room.id,user_id:x.me().id,body:body.slice(0,2000),kind:'text'}).select(x.cols()).single().then(function(res){
      if(res.error){ say('보내지 못했어요'); return -1; }
      var cx=X().cur(); if(cx&&cx.id===room.id) X().add(res.data); return 1;
    });
  }).catch(function(){ say('실행 실패'); return -1; }).then(function(r){ slashBusy=false; return r; });
}
function slash(ta){
  var pop=null, items=[], sel=0;
  function close(){ if(pop){ pop.remove(); pop=null; } items=[]; }
  function pick(i){ var it=items[i]; if(!it) return; ta.value='/'+it.name+' '; close(); ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length); ta.dispatchEvent(new Event('input')); }
  function paintP(){
    if(!pop){ pop=E('div','mnp'); document.body.appendChild(pop); } pop.innerHTML='';
    items.forEach(function(it,i){ var b=E('button',i===sel?'on':''); b.type='button'; b.appendChild(E('span','','/'+it.name)); b.appendChild(E('small','',(it.descr?it.descr+' · ':'')+it.by)); b.onmousedown=function(e){ e.preventDefault(); pick(i); }; pop.appendChild(b); });
    var r=ta.getBoundingClientRect(); pop.style.left=Math.max(8,r.left)+'px'; pop.style.bottom=(window.innerHeight-r.top+6)+'px';
  }
  function upd(){
    var m=/^\/([^\s]*)$/.exec(ta.value); if(!m){ close(); return; }
    var q=m[1].toLowerCase(), all=[]; DEV.forEach(function(c){ (c.cmds||[]).forEach(function(cd){ all.push({name:cd.name,descr:cd.descr||'',by:c.name}); }); });
    items=all.filter(function(it){ return !q||it.name.toLowerCase().indexOf(q)===0; }).slice(0,8); sel=0;
    if(!items.length){ close(); return; } paintP();
  }
  ta.addEventListener('input',upd); ta.addEventListener('blur',function(){ setTimeout(close,120); });
  ta.addEventListener('keydown',function(e){
    if(!pop||!items.length||e.isComposing) return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); e.stopImmediatePropagation(); sel=(sel+(e.key==='ArrowDown'?1:items.length-1))%items.length; paintP(); }
    else if(e.key==='Enter'||e.key==='Tab'){ e.preventDefault(); e.stopImmediatePropagation(); pick(sel); }
    else if(e.key==='Escape'){ e.preventDefault(); close(); }
  },true);
}

/* ---------- 탐색: 오픈 채팅방 ---------- */
var openOk=false, exQ=null, exRes=[], exSeq=0, exTm=0, exErr=false;
function lqVal(){ var i=document.getElementById('lq'); return i?i.value.trim():''; }
function exFetch(){
  var q=lqVal(), my=++exSeq;
  X().sb().rpc('ffc_open_list',{q:q,lim:30}).then(function(r){ if(my!==exSeq||view!=='explore') return; exErr=!!r.error; exRes=r.error?[]:(r.data||[]); exQ=q; drawExplore(); });
}
function exGo(x){
  var xx=X();
  if(x.joined){ setView('chats'); xx.openRoom(x.id); return; }
  xx.sb().rpc('ffc_open_join',{rid:x.id}).then(function(r){
    if(r.error){ var m=String(r.error.message||''); say(m.indexOf('banned')>=0?'이 방에는 들어갈 수 없어요':m.indexOf('full')>=0?'방이 가득 찼어요':'들어가지 못했어요'); return; }
    xx.loadRooms().then(function(){ setView('chats'); xx.openRoom(x.id); });
  });
}
function drawExplore(){
  var h=document.getElementById('exl'); if(!h) return; h.innerHTML='';
  if(exErr){ h.appendChild(E('div','empty','불러오지 못했어요')); return; }
  if(!exRes.length){ h.appendChild(E('div','empty',lqVal()?'찾는 오픈 채팅방이 없어요':'아직 오픈 채팅방이 없어요')); return; }
  exRes.forEach(function(x){
    var r=E('div','xr'), av=E('span','av',String(x.name||'?').slice(0,1)); r.appendChild(av);
    var m=E('div','xm'); m.appendChild(E('b','',x.name||'오픈 채팅방')); m.appendChild(E('span','',x.descr||'')); m.appendChild(E('span','',x.members+'명')); r.appendChild(m);
    var b=E('button','xj'+(x.joined?' g':''),x.joined?'열기':'들어가기'); b.type='button'; b.onclick=function(){ exGo(x); }; r.appendChild(b); h.appendChild(r);
  });
}
function paintExplore(list){
  list.innerHTML='';
  var hd=E('div','xh'); hd.appendChild(E('b','','탐색')); var nb=E('button','','만들기'); nb.type='button'; nb.onclick=createOpen; hd.appendChild(nb); list.appendChild(hd);
  var h=E('div'); h.id='exl'; list.appendChild(h); drawExplore();
  if(lqVal()!==exQ){ clearTimeout(exTm); exTm=setTimeout(exFetch,exQ===null?0:300); }
}
function createOpen(){
  var m=modal('오픈 채팅방 만들기'), n=E('input'); n.type='text'; n.placeholder='방 이름'; n.maxLength=30; var d=E('input'); d.type='text'; d.placeholder='방 소개 (선택)'; d.maxLength=100; m.bd.appendChild(n); m.bd.appendChild(d);
  var r=E('div','row2'), no=E('button','','취소'), ok=E('button','ok','만들기'); r.appendChild(no); r.appendChild(ok); m.bd.appendChild(r); no.onclick=m.close;
  ok.onclick=function(){ var nm=n.value.trim(); if(!nm){ say('방 이름을 적어 주세요'); return; } ok.disabled=true;
    X().sb().rpc('ffc_create_open',{gname:nm,gdescr:d.value.trim()}).then(function(res){ if(res.error){ ok.disabled=false; say('만들지 못했어요'); return; } m.close(); exQ=null; X().loadRooms().then(function(){ setView('chats'); X().openRoom(res.data); }); }); };
  n.focus();
}
function addExplore(){
  var nav=document.getElementById('nav'); if(!nav||nav.querySelector('[data-v=explore]')) return;
  var b=E('button'); b.type='button'; b.setAttribute('data-v','explore'); b.innerHTML=ni(NAVI.explore)+'<span>탐색</span>'; b.onclick=function(){ setView('explore'); };
  nav.insertBefore(b,nav.querySelector('[data-v=conn]'));
}
function ready(){
  var x=X(); if(!x||!x.sb()) return; loadDev(); if(openOk) return;
  x.sb().rpc('ffc_open_list',{q:'',lim:1}).then(function(r){ if(!r.error){ openOk=true; addExplore(); } });
}

/* ---------- 아래쪽 바 ---------- */
function setView(v){
  var prev=view; view=v; var app=document.getElementById('app'); var side=app&&app.querySelector('.side'); if(side){ side.classList.toggle('cv',v==='conn'); side.classList.toggle('ev',v==='explore'); }
  var li=document.getElementById('lq'); if(li){ li.placeholder=v==='explore'?'오픈 채팅방 찾기':'대화, 친구 검색'; if((prev==='explore')!==(v==='explore')){ li.value=''; exQ=null; li.dispatchEvent(new Event('input')); } }
  [].forEach.call(document.querySelectorAll('#nav button'),function(b){ b.classList.toggle('on',b.getAttribute('data-v')===v); });
  if(X()) X().paintList();
}
function mount(app){
  style(); var side=app.querySelector('.side'); if(!side||document.getElementById('nav')) return;
  var nav=E('div','nav'); nav.id='nav';
  [['chats','채팅'],['conn','커넥터']].forEach(function(x){ var b=E('button'); b.type='button'; b.setAttribute('data-v',x[0]); b.className=x[0]==='chats'?'on':''; b.innerHTML=ni(NAVI[x[0]])+'<span>'+x[1]+'</span>'; b.onclick=function(){ setView(x[0]); }; nav.appendChild(b); });
  side.appendChild(nav);
  if(openOk) addExplore();
  if(/[?&]conn=/.test(location.search)){ setView('conn'); try{ history.replaceState(null,'',location.pathname); }catch(e){} }
}

window.FFConn={fillTools:fillTools,slash:slash,slashRun:slashRun,ready:ready,mount:mount,paint:paint,view:function(){ return view; },card:card,finish:finish,setView:setView};
})();
