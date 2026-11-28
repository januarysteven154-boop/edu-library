/* EDU LIBRARY MW - Reminders v1.0
   Students set reminders (what, date, time, repeat). The phone buzzes and shows a notification when it is time,
   even when the app is closed. Reminders are saved on the phone for each signed-in username.
   The Android app rings them (window.EduNative); on a computer or in a browser they are saved but do not ring.
   It is opened from the bell (Notifications) panel. index.html loads this file on demand at #/reminders. */
(function(){
"use strict";
var KEY="edu_reminders_v1_";
var CLOCK="\u23F0";
var BELL="\uD83D\uDD14";
var BIN="\uD83D\uDDD1\uFE0F";
var TICK="\u2713";
var asked=false;
var root=null;

function log(e){if(window.eduLog)window.eduLog(e);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function who(){
  try{var u=window.EduAcct&&window.EduAcct.user&&window.EduAcct.user();return u?String(u).toLowerCase():"guest";}
  catch(e){log(e);return "guest";}
}
function load(){
  try{
    var r=localStorage.getItem(KEY+who());
    var a=r?JSON.parse(r):[];
    return Array.isArray(a)?a:[];
  }catch(e){log(e);return [];}
}
function save(list){
  var ok=false;
  try{localStorage.setItem(KEY+who(),JSON.stringify(list));ok=true;}
  catch(e){log(e);}
  if(typeof window.eduRemSync==="function")window.eduRemSync(); /* tells the phone's alarm clock */
  return ok;
}
function native(){return window.EduNative&&typeof window.EduNative.sync==="function"?window.EduNative:null;}
function genId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function pad(n){return (n<10?"0":"")+n;}
function stepOf(r){return r==="daily"?864e5:(r==="weekly"?6048e5:0);}
function nextAt(r){
  var at=Number(r.at)||0,st=stepOf(r.repeat),now=Date.now();
  if(st){while(at<=now)at+=st;}
  return at;
}
function isDone(r){return !stepOf(r.repeat)&&(Number(r.at)||0)<=Date.now();}
function dayStart(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();}
function fmtWhen(ts){
  var d=new Date(ts),n=new Date();
  if(isNaN(d))return "";
  var t=pad(d.getHours())+":"+pad(d.getMinutes());
  var diff=Math.round((dayStart(d)-dayStart(n))/864e5);
  if(diff===0)return "Today, "+t;
  if(diff===1)return "Tomorrow, "+t;
  try{return d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})+", "+t;}
  catch(e){log(e);return d.toDateString()+", "+t;}
}
function repLabel(r){return r==="daily"?"Every day":(r==="weekly"?"Every week":"Once");}
function dval(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function tval(d){return pad(d.getHours())+":"+pad(d.getMinutes());}

function css(){
  if(document.getElementById("enrStyle"))return;
  var s=document.createElement("style");
  s.id="enrStyle";
  s.textContent=
".enr{padding:4px 0 90px;animation:enrIn .45s cubic-bezier(.2,.8,.2,1) both}"+
".enr-hero{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;margin:4px 0 14px;padding:16px;border-radius:18px;color:#fff;border:1px solid rgba(255,214,140,.55);background:linear-gradient(135deg,#f25e1e,#c4482a 55%,#5b2156);box-shadow:0 0 22px rgba(249,184,31,.22)}"+
".enr-hero:after{content:'';position:absolute;top:0;bottom:0;left:0;width:45%;background:linear-gradient(110deg,transparent,rgba(255,255,255,.22),transparent);transform:translateX(-130%);animation:enrShine 5s ease-in-out 1.2s infinite}"+
".enr-hi{flex:none;width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:32px;line-height:1;background:rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35);animation:enrRing 2.6s ease-in-out infinite;transform-origin:50% 12%}"+
".enr-hero b{display:block;font-size:18px;text-shadow:0 1px 3px rgba(0,0,0,.35)}"+
".enr-hero small{display:block;margin-top:3px;font-size:12.5px;color:#ffe9c7}"+
".enr-warn{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:11px 12px;border-radius:14px;font-size:13px;line-height:1.4;border:1px solid rgba(249,184,31,.55);background:rgba(249,184,31,.14);color:inherit;animation:enrIn .4s ease both}"+
".enr-warn span{flex:1}"+
".enr-warn button{flex:none;border:0;border-radius:10px;padding:9px 12px;font-size:13px;font-weight:800;color:#3a1238;background:linear-gradient(135deg,#f9b81f,#f77864)}"+
".enr-new{display:block;width:100%;margin:0 0 14px;border:0;border-radius:14px;padding:13px;font-size:15px;font-weight:800;color:#3a1238;background:linear-gradient(135deg,#f9b81f,#f77864);animation:enrGlow 2.8s ease-in-out infinite;transition:transform .15s ease}"+
".enr-new:active{transform:scale(.97)}"+
".enr-form{margin:0 0 14px;padding:14px;border-radius:16px;border:1px solid rgba(244,195,121,.35);background:linear-gradient(135deg,rgba(249,184,31,.12),rgba(93,28,87,.85));animation:enrIn .35s cubic-bezier(.2,.8,.2,1) both}"+
".enr-form label{display:block;margin:10px 2px 5px;font-size:12px;font-weight:700;color:var(--sub)}"+
".enr-form label:first-child{margin-top:0}"+
".enr-in{width:100%;box-sizing:border-box;padding:12px 13px;border-radius:12px;border:1px solid rgba(244,195,121,.3);background:rgba(255,255,255,.08);color:var(--ink);font-family:inherit;font-size:16px;outline:none;transition:border-color .2s ease,box-shadow .2s ease}"+
".enr-in:focus{border-color:#f9b81f;box-shadow:0 0 0 3px rgba(249,184,31,.22)}"+
".enr-2{display:flex;gap:10px}.enr-2>div{flex:1;min-width:0}"+
".enr-chips{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 4px}"+
".enr-chip{border:1px solid rgba(244,195,121,.4);background:rgba(255,255,255,.08);color:inherit;border-radius:20px;padding:8px 12px;font-size:12.5px;font-weight:700;font-family:inherit;transition:transform .15s ease}"+
".enr-chip:active{transform:scale(.94)}"+
".enr-err{min-height:18px;margin:10px 2px 0;font-size:13px;color:#ff9a8a}"+
".enr-btns{display:flex;gap:10px;margin-top:8px}"+
".enr-btns button{flex:1;padding:12px;border-radius:12px;border:1px solid rgba(244,195,121,.3);background:rgba(255,255,255,.08);color:inherit;font-size:14px;font-weight:700;font-family:inherit;transition:transform .15s ease}"+
".enr-btns button:active{transform:scale(.95)}"+
".enr-btns button.go{border:0;color:#3a1238;background:linear-gradient(135deg,#f9b81f,#f77864)}"+
".enr-c{display:flex;align-items:center;gap:12px;margin:0 0 10px;padding:13px 12px;border-radius:16px;border:1px solid rgba(244,195,121,.28);background:linear-gradient(135deg,rgba(249,184,31,.12),rgba(93,28,87,.85));box-shadow:0 0 16px rgba(249,184,31,.08);opacity:0;animation:enrIn .5s cubic-bezier(.2,.8,.2,1) forwards}"+
".enr-c.done{opacity:.6;animation:none;opacity:.6}"+
".enr-i{flex:none;width:42px;height:42px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:22px;background:rgba(255,255,255,.12)}"+
".enr-m{flex:1;min-width:0}"+
".enr-m b{display:block;font-size:15.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"+
".enr-m small{display:block;margin-top:3px;font-size:12.5px;color:var(--sub)}"+
".enr-m small em{font-style:normal;color:#f9b81f;font-weight:700}"+
".enr-x{flex:none;border:0;background:rgba(255,255,255,.1);color:inherit;width:38px;height:38px;border-radius:12px;font-size:17px;transition:transform .15s ease}"+
".enr-x:active{transform:scale(.88)}"+
".enr-empty{text-align:center;padding:30px 12px 10px;color:var(--sub);font-size:14px}"+
".enr-empty i{display:block;font-style:normal;font-size:54px;line-height:1;margin-bottom:10px;animation:enrRing 2.6s ease-in-out infinite;transform-origin:50% 12%}"+
".enr-empty small{display:block;margin-top:6px;font-size:12.5px}"+
".enr-foot{margin:14px 4px 0;text-align:center;font-size:12px;color:var(--sub)}"+
"body.light .enr-in,body.light .enr-chip,body.light .enr-btns button{background:#fff;border-color:rgba(30,70,160,.22)}"+
"body.light .enr-btns button.go{background:linear-gradient(135deg,#f9b81f,#f77864);border:0}"+
"body.light .enr-c,body.light .enr-form{background:#fff;border-color:rgba(30,70,160,.18);box-shadow:none}"+
"body.light .enr-x{background:rgba(0,0,0,.06)}"+
"@keyframes enrIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}"+
"@keyframes enrRing{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(14deg)}20%{transform:rotate(-12deg)}30%{transform:rotate(9deg)}40%{transform:rotate(-6deg)}50%{transform:rotate(3deg)}}"+
"@keyframes enrShine{0%{transform:translateX(-130%)}60%,100%{transform:translateX(330%)}}"+
"@keyframes enrGlow{0%,100%{box-shadow:0 0 0 rgba(249,184,31,0)}50%{box-shadow:0 0 16px rgba(249,184,31,.65)}}"+
"@media (prefers-reduced-motion:reduce){.enr,.enr *{animation:none!important;transition:none!important}.enr-c{opacity:1!important}}";
  document.head.appendChild(s);
}

function head(){
  if(typeof window.setHeader==="function"){
    window.setHeader('<button class="back" onclick="location.hash=\'#/library\'">\u2190</button><h2>'+CLOCK+' Reminders</h2>');
  }
  if(typeof window.setActiveNav==="function")window.setActiveNav("library");
}

function sortedList(list){
  var act=[],done=[];
  list.forEach(function(r){(isDone(r)?done:act).push(r);});
  act.sort(function(a,b){return nextAt(a)-nextAt(b);});
  done.sort(function(a,b){return (Number(b.at)||0)-(Number(a.at)||0);});
  return act.concat(done);
}

/* ---------- page ---------- */
function banner(){
  var N=native(),b=document.getElementById("enrBan");
  if(!b)return;
  if(!N){
    b.innerHTML='<div class="enr-warn"><span>Reminders ring only in the EDU Library Android app. You can still save them here.</span></div>';
    return;
  }
  var on=true;
  try{on=!!N.canNotify();}catch(e){log(e);}
  b.innerHTML=on?"":'<div class="enr-warn"><span>Notifications are off, so reminders cannot ring. Turn them on.</span><button type="button" data-a="perm">Turn on</button></div>';
}

function drawList(first){
  var box=document.getElementById("enrL");
  if(!box)return;
  var rows=sortedList(load());
  if(!rows.length){
    box.innerHTML='<div class="enr-empty"><i>'+BELL+'</i>No reminders yet<small>Tap New reminder to set your first one.</small></div>';
    return;
  }
  box.innerHTML=rows.map(function(r,k){
    var done=isDone(r);
    var when=done?(TICK+" Done"):fmtWhen(nextAt(r));
    var rep=stepOf(r.repeat)?" \u00b7 "+repLabel(r.repeat):"";
    return '<div class="enr-c'+(done?' done':'')+'"'+(first&&!done?' style="animation-delay:'+Math.min(k,8)*60+'ms"':'')+'>'+
      '<span class="enr-i">'+(done?TICK:CLOCK)+'</span>'+
      '<div class="enr-m"><b>'+esc(r.title)+'</b><small>'+(done?'':'<em>')+esc(when)+(done?'':'</em>')+esc(rep)+'</small></div>'+
      '<button type="button" class="enr-x" data-a="del" data-id="'+esc(r.id)+'" aria-label="Delete reminder">'+BIN+'</button></div>';
  }).join("");
}

function openForm(){
  var f=document.getElementById("enrF");
  if(!f)return;
  var d=new Date(Date.now()+3600000);
  d.setMinutes(0,0,0);
  f.innerHTML=
    '<div class="enr-form">'+
      '<label for="enrW">What should we remind you about?</label>'+
      '<input id="enrW" class="enr-in" type="text" maxlength="80" placeholder="Example: Maths revision" autocomplete="off">'+
      '<label>Quick pick</label>'+
      '<div class="enr-chips">'+
        '<button type="button" class="enr-chip" data-a="chip" data-k="1h">In 1 hour</button>'+
        '<button type="button" class="enr-chip" data-a="chip" data-k="eve">This evening 18:00</button>'+
        '<button type="button" class="enr-chip" data-a="chip" data-k="morn">Tomorrow 06:00</button>'+
      '</div>'+
      '<div class="enr-2"><div><label for="enrD">Date</label><input id="enrD" class="enr-in" type="date" value="'+dval(d)+'"></div>'+
      '<div><label for="enrT">Time</label><input id="enrT" class="enr-in" type="time" value="'+tval(d)+'"></div></div>'+
      '<label for="enrR">Repeat</label>'+
      '<select id="enrR" class="enr-in"><option value="none">Once</option><option value="daily">Every day</option><option value="weekly">Every week</option></select>'+
      '<div class="enr-err" id="enrErr"></div>'+
      '<div class="enr-btns"><button type="button" data-a="cancel">Cancel</button><button type="button" class="go" data-a="save">Save reminder</button></div>'+
    '</div>';
  var nb=document.getElementById("enrNew");
  if(nb)nb.style.display="none";
  try{document.getElementById("enrW").focus();}catch(e){log(e);}
}
function closeForm(){
  var f=document.getElementById("enrF");
  if(f)f.innerHTML="";
  var nb=document.getElementById("enrNew");
  if(nb)nb.style.display="";
}
function chip(k){
  var d=new Date(),n=new Date();
  if(k==="1h"){d=new Date(Date.now()+3600000);}
  else if(k==="eve"){d.setHours(18,0,0,0);if(d.getTime()<=n.getTime()+60000)d=new Date(d.getTime()+864e5);}
  else{d=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,6,0,0,0);}
  var D=document.getElementById("enrD"),T=document.getElementById("enrT");
  if(D)D.value=dval(d);
  if(T)T.value=tval(d);
}
function setErr(t){var e=document.getElementById("enrErr");if(e)e.textContent=t||"";}

function saveForm(){
  var w=document.getElementById("enrW"),D=document.getElementById("enrD"),T=document.getElementById("enrT"),R=document.getElementById("enrR");
  var title=String(w&&w.value||"").trim();
  if(!title){setErr("Write what to remind you about.");return;}
  var dp=String(D&&D.value||"").split("-"),tp=String(T&&T.value||"").split(":");
  if(dp.length!==3||tp.length<2){setErr("Choose a date and a time.");return;}
  var when=new Date(+dp[0],+dp[1]-1,+dp[2],+tp[0],+tp[1],0,0);
  if(isNaN(when.getTime())){setErr("Choose a date and a time.");return;}
  if(when.getTime()<=Date.now()+15000){setErr("Choose a time that has not passed yet.");return;}
  var list=load();
  if(list.length>=60){setErr("You have too many reminders. Delete some first.");return;}
  var rep=R&&R.value==="daily"?"daily":(R&&R.value==="weekly"?"weekly":"none");
  list.push({id:genId(),title:title,at:when.getTime(),repeat:rep,created:Date.now()});
  var ok=save(list);
  closeForm();
  drawList(false);
  var N=native();
  if(N){
    try{if(!N.canNotify()&&!asked){asked=true;N.askPermission();}}catch(e){log(e);}
    banner();
  }
  if(!ok)setMsg("Could not save. Your phone storage may be full.");
  else setMsg(TICK+" Reminder saved for "+fmtWhen(when.getTime()));
}
function setMsg(t){
  var m=document.getElementById("enrMsg");
  if(m)m.textContent=t||"";
}

function remove(id){
  var list=load().filter(function(r){return r&&r.id!==id;});
  save(list);
  drawList(false);
  setMsg("");
}

function onClick(ev){
  var b=ev.target&&ev.target.closest?ev.target.closest("[data-a]"):null;
  if(!b)return;
  var a=b.getAttribute("data-a");
  if(a==="new"){setMsg("");openForm();}
  else if(a==="cancel")closeForm();
  else if(a==="save")saveForm();
  else if(a==="chip")chip(b.getAttribute("data-k"));
  else if(a==="del")remove(b.getAttribute("data-id"));
  else if(a==="perm"){
    var N=native();
    if(!N)return;
    try{
      if(!asked){asked=true;N.askPermission();}
      else N.openSettings();
    }catch(e){log(e);}
  }
}

function openPage(app){
  css();
  head();
  /* forget one-time reminders that finished more than a day ago */
  var all=load(),keep=all.filter(function(r){return r&&r.id&&r.title&&(stepOf(r.repeat)||(Number(r.at)||0)>Date.now()-864e5);});
  if(keep.length!==all.length)save(keep);
  var active=keep.filter(function(r){return !isDone(r);}).length;
  app.innerHTML=
    '<div class="enr">'+
      '<div class="enr-hero"><span class="enr-hi">'+CLOCK+'</span><div><b>My Reminders</b><small>'+
        (active?active+(active===1?" reminder is set":" reminders are set"):"Never forget to study.")+'</small></div></div>'+
      '<div id="enrBan"></div>'+
      '<button type="button" id="enrNew" class="enr-new" data-a="new">+ New reminder</button>'+
      '<div id="enrF"></div>'+
      '<div class="enr-foot" id="enrMsg" style="margin:0 0 10px;color:#f9b81f;font-weight:700"></div>'+
      '<div id="enrL"></div>'+
      '<p class="enr-foot">Your phone buzzes and shows a notification when it is time.</p>'+
    '</div>';
  root=app.querySelector?app.querySelector(".enr"):null;
  if(root)root.addEventListener("click",onClick);
  banner();
  drawList(true);
  if(typeof window.eduRemSync==="function")window.eduRemSync();
}

window.addEventListener("eduNotifPermission",banner);
document.addEventListener("visibilitychange",function(){if(!document.hidden)banner();});

window.EduReminders={open:function(app){openPage(app);}};
})();
