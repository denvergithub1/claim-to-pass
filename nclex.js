// Claim to Pass: NCLEX-RN prep. A page of its own, sharing the site's accounts, payments and look (backend.js, config.js).
(function(){
'use strict';
const PID='nclexrn',PLAN='c_'+PID,LKEY='ctp.nclex.v1',CFG=window.PB_CONFIG||{},PREV=!!window.NX_PREVIEW;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TOPICS=[['moc','Management of Care','15 to 21%'],['sic','Safety and Infection Prevention and Control','10 to 16%'],['hpm','Health Promotion and Maintenance','6 to 12%'],['psy','Psychosocial Integrity','6 to 12%'],['bcc','Basic Care and Comfort','6 to 12%'],['ppt','Pharmacological and Parenteral Therapies','13 to 19%'],['rrp','Reduction of Risk Potential','9 to 15%'],['pha','Physiological Adaptation','11 to 17%']];
const TN=Object.fromEntries(TOPICS.map(t=>[t[0],t[1]]));
const TYPES={mc:'Multiple choice',sata:'Select all that apply',sn:'Select a set number',ord:'Put in order',num:'Fill in the number',mx:'Matrix',cz:'Drop-down',hl:'Highlight',bt:'Bow-tie'};
const STEPS=['Recognize cues','Analyze cues','Prioritize hypotheses','Generate solutions','Take action','Evaluate outcomes'];
const VIEWS=[['start','Start'],['guide','Study guide'],['videos','Videos'],['practice','Practice'],['cases','Case studies'],['exams','Practice exams'],['cards','Flashcards'],['notes','Notes'],['review','Review later'],['links','Official links']];
const STU_ASK=/[?&]view=student/.test(location.search);let STU=false;
let C=null,Q={},FULL=false,db=null,U={id:null,admin:false},PAGE=null,PAGES=null,SUB=null,view='start',S=null,timer=0,remoteOk=false;
const fresh=()=>({v:1,owner:U.id||null,ans:{},saved:{},notes:{},cards:{},exams:{},vids:{},sess:null,up:0});
let D=fresh();

// ── saving ──
function readLocal(){try{const d=JSON.parse(localStorage.getItem(LKEY)||'null');return d&&d.v===1?{...fresh(),...d}:null}catch(e){return null}}
let saveT=0;
function save(now){D.up=Date.now();D.owner=U.id||null;try{localStorage.setItem(LKEY,JSON.stringify(D))}catch(e){}
 if(!db||!U.id||!remoteOk)return;clearTimeout(saveT);saveT=setTimeout(push,now?0:1500)}
async function push(){saveT=0;try{await db.doc('data/users/'+U.id+'/x_nclex').set({kind:'nclex',item:D})}catch(e){toast('Could not save to your account just now. Your work is kept in this browser.','warn')}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(S&&S.limit)keep();if(saveT){clearTimeout(saveT);push()}}});
function merge(a,b){const [o,n]=(a.up||0)<=(b.up||0)?[a,b]:[b,a],r={...fresh(),...n};
 for(const k of ['ans','notes','exams','saved','cards','vids']){r[k]={...(o[k]||{})};for(const [i,v] of Object.entries(n[k]||{})){const w=r[k][i];if(!w||!(w.t>v.t))r[k][i]=v}}
 return r}
const on=(m,i)=>!!(m[i]&&m[i].on),flip=(m,i,v)=>{m[i]={on:v===undefined?!on(m,i):v,t:Date.now()}};

// ── small helpers ──
function toast(t,k){const d=document.createElement('div');d.className='n '+(k||'');d.textContent=t;$('#notif').append(d);setTimeout(()=>d.remove(),5000)}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clock=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const pct=(a,b)=>b?Math.round(a/b*100):0;
const num=n=>String(Math.round(n*100)/100);
function money(n){try{return new Intl.NumberFormat(undefined,{style:'currency',currency:(BILL&&BILL.cur||'usd').toUpperCase()}).format(n)}catch(e){return '$'+Number(n).toFixed(2)}}
let BILL=null;
const bar=(p,l)=>`<div class="bar" role="img" aria-label="${esc(l||p+'%')}"><i style="width:${p}%"></i></div>`;
const price=()=>{const m=SUB&&SUB.price&&SUB.price[PLAN];return typeof m==='number'&&m>=0.5?m:PAGE?+PAGE.price||0:0};
function lockCard(what){const A=window.PB_ACCOUNT;let b;
 if(!PAGE||!PAGE.on)b='<p>This exam page is not open to students yet. Please check back soon.</p>';
 else b=`<p>You can try the ${C&&C.qs.length||0} sample questions, the first video, and part of the study guide now. ${what} with full access.</p><div class="row" style="margin-top:12px"><button class="btn btn-blue" data-act="buy">Get access for ${esc(money(price()))} a month</button>${A?'':'<span class="small muted">Payments open on the site\'s own web address.</span>'}</div><p class="small muted" style="margin:10px 0 0">Renews every month until you cancel. No refunds, except where the law requires. You can cancel any time on the main site under Profile, Your plans, Manage or cancel. That stops future charges, and you keep access until the end of the month you have paid for.</p>`;
 return `<div class="card lockcard" style="margin-top:14px"><h3>Full access</h3>${b}</div>`}

// ── scoring, the way the exam scores each item type ──
function score(q,r){const pm=(right,wrong,m)=>({p:Math.max(0,right-wrong),m});
 const hit=(a,x)=>(x||[]).filter(i=>a.includes(i)).length;
 if(q.y==='mc')return{p:r===q.a[0]?1:0,m:1};
 if(q.y==='num'){const v=parseFloat(String(r??'').replace(/,/g,''));return{p:Math.abs(v-q.v)<=(q.tol||0)+1e-9?1:0,m:1}}
 if(q.y==='ord')return{p:(r||[]).length===q.a.length&&r.every((x,i)=>x===q.a[i])?1:0,m:1};
 if(q.y==='sata'){const h=hit(q.a,r);return pm(h,(r||[]).length-h,q.a.length)}
 if(q.y==='hl'){const a=q.h.map((h,i)=>h[1]===1?i:-1).filter(i=>i>=0),h=hit(a,r);return pm(h,(r||[]).length-h,a.length)}
 if(q.y==='sn')return{p:hit(q.a,r),m:q.n};
 if(q.y==='cz')return{p:q.a.filter((x,i)=>r&&r[i]===x).length,m:q.a.length};
 if(q.y==='mx')return{p:q.rows.filter((x,i)=>r&&r[i]===x[1]).length,m:q.rows.length};
 if(q.y==='bt'){let p=0;for(const k of ['cond','act','mon'])p+=hit(q.p[k].a,r&&r[k]);return{p,m:5}}
 return{p:0,m:1}}
function ready(q,r){if(r==null)return false;
 if(q.y==='mc')return true;if(q.y==='num')return String(r).trim()!==''&&!isNaN(parseFloat(String(r).replace(/,/g,'')));
 if(q.y==='ord')return r.length===q.c.length;if(q.y==='sata'||q.y==='hl')return r.length>0;if(q.y==='sn')return r.length===q.n;
 if(q.y==='cz')return q.a.every((_,i)=>r[i]!=null);if(q.y==='mx')return q.rows.every((_,i)=>r[i]!=null);
 if(q.y==='bt')return (r.cond||[]).length===1&&(r.act||[]).length===2&&(r.mon||[]).length===2;return false}
function record(q,r){const s=score(q,r),o=D.ans[q.id];D.ans[q.id]={p:s.p,m:s.m,n:(o&&o.n||0)+1,t:Date.now()};return s}

// ── one question ──
const mark=(ok,picked)=>ok?(picked?' ok':' ok missed'):picked?' bad':'';
function qBody(q,r,shown){const dis=shown?'disabled':'',L='ABCDEFGHIJ';let h='';
 const stem=t=>`<div class="q-text">${esc(t)}</div>`;
 if(['mc','sata','sn'].includes(q.y)){const has=i=>q.y==='mc'?r===i:(r||[]).includes(i),multi=q.y!=='mc';
  h=stem(q.q)+(q.y==='sn'?`<p class="small muted">Picked ${(r||[]).length} of ${q.n}</p>`:'')+`<div role="${multi?'group':'radiogroup'}" aria-label="Answers">`+q.c.map((c,i)=>{const ok=shown&&q.a.includes(i);
   return `<button class="choice ${shown?mark(ok,has(i)):has(i)?'sel':''}" role="${multi?'checkbox':'radio'}" aria-checked="${has(i)}" data-pick="${i}" ${dis}><b class="${multi?'sqb':''}">${multi?(has(i)?'✓':''):L[i]}</b><span>${esc(c)}${shown&&ok?` <em class="tagk">${has(i)?'Correct':multi?'Correct, not picked':'Correct answer'}</em>`:shown&&has(i)?' <em class="tagk">Your answer</em>':''}</span></button>`}).join('')+'</div>'}
 else if(q.y==='ord'){const o=r&&r.length?r:q.c.map((_,i)=>i);h=stem(q.q)+(shown?'':'<p class="small muted">Use the arrows to move a step up or down.</p>')+'<ol class="ordl">'+o.map((k,i)=>`<li class="${shown?(q.a[i]===k?'ok':'bad'):''}"><span class="on">${i+1}</span><span class="ot">${esc(q.c[k])}</span>${shown?'':`<button class="btn btn-ghost btn-sm" data-mv="${i},-1" ${i?'':'disabled'} aria-label="Move up: ${esc(q.c[k])}">↑</button><button class="btn btn-ghost btn-sm" data-mv="${i},1" ${i<o.length-1?'':'disabled'} aria-label="Move down: ${esc(q.c[k])}">↓</button>`}</li>`).join('')+'</ol>'+(shown?`<div class="small"><b>Correct order</b><ol class="cord">${q.a.map(k=>`<li>${esc(q.c[k])}</li>`).join('')}</ol></div>`:'')}
 else if(q.y==='num'){h=stem(q.q)+`<div class="row numr"><input type="text" inputmode="decimal" id="q-num" aria-label="Your answer" value="${esc(r??'')}" ${dis} autocomplete="off"><b>${esc(q.u||'')}</b></div>`+(shown?`<p style="margin-top:8px"><b>Correct answer:</b> ${Number(q.v).toLocaleString('en-US')} ${esc(q.u||'')}</p>`:'')}
 else if(q.y==='cz'){h='<div class="q-text">'+q.q.split(/(\{\d\})/).map(x=>{const m=/^\{(\d)\}$/.exec(x);if(!m)return esc(x);const j=+m[1],v=r&&r[j];
   return shown?`<span class="czs ${v===q.a[j]?'ok':'bad'}">${esc(v==null?'No answer':q.d[j][v])}</span>${v===q.a[j]?'':` <span class="czs ok">${esc(q.d[j][q.a[j]])}</span>`}`:`<select data-cz="${j}" aria-label="Blank ${j+1}"><option value="">Choose…</option>${q.d[j].map((o,i)=>`<option value="${i}" ${v===i?'selected':''}>${esc(o)}</option>`).join('')}</select>`}).join('')+'</div>'}
 else if(q.y==='mx'){h=stem(q.q)+`<div class="tbl"><table class="mxt"><thead><tr><th scope="col">Item</th>${q.cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.rows.map((w,i)=>`<tr><th scope="row">${esc(w[0])}</th>${q.cols.map((c,j)=>{const p=r&&r[i]===j;return `<td class="${shown?(w[1]===j?'ok':p?'bad':''):''}"><label><input type="radio" name="mx${i}" data-mx="${i},${j}" ${p?'checked':''} ${dis} aria-label="${esc(w[0])}: ${esc(c)}">${shown&&w[1]===j?'<span class="ck">✓</span>':''}</label></td>`}).join('')}</tr>`).join('')}</tbody></table></div>`}
 else if(q.y==='hl'){h=stem(q.q)+`<div class="hlt">${q.h.map((x,i)=>{if(x[1]==null)return esc(x[0]);const p=(r||[]).includes(i);return `<button class="hls ${shown?(x[1]===1?(p?'ok':'ok missed'):p?'bad':''):p?'on':''}" data-pick="${i}" aria-pressed="${p}" ${dis}>${esc(x[0])}</button>`}).join('')}</div>${shown?'<p class="small muted" style="margin-top:8px">Green phrases are the ones to highlight.</p>':''}`}
 else if(q.y==='bt'){const col=(k,t,n)=>{const g=q.p[k],p=r&&r[k]||[];return `<fieldset class="btc bt-${k}"><legend>${t} <span class="small muted">Pick ${n}</span></legend>${g.c.map((c,i)=>`<button class="choice ${shown?mark(g.a.includes(i),p.includes(i)):p.includes(i)?'sel':''}" data-bt="${k},${i},${n}" aria-pressed="${p.includes(i)}" ${dis}><b class="sqb">${p.includes(i)?'✓':''}</b><span>${esc(c)}${shown&&g.a.includes(i)&&!p.includes(i)?' <em class="tagk">Correct, not picked</em>':''}</span></button>`).join('')}</fieldset>`};
  h=stem(q.q)+`<div class="btie">${col('act','Actions to take',2)}${col('cond','Most likely condition',1)}${col('mon','What to monitor',2)}</div>`}
 return h}
function explain(q,r){const s=score(q,r),full=s.p===s.m;
 return `<div class="expl ${full?'':'bad'}" role="status"><b>${full?'Correct':s.p>0?'Partly correct':'Not correct'}</b>${s.m>1?` <span class="muted">${num(s.p)} of ${s.m} points</span>`:''}<div class="ex-sec"><div class="ex-h">Why</div>${esc(q.e)}</div>${q.x?`<div class="ex-sec"><div class="ex-h">Why the others are wrong</div>${esc(q.x)}</div>`:''}${q.k?`<div class="ex-sec ex-law"><div class="ex-h">Remember</div>${esc(q.k)}</div>`:''}</div>`}
function chart(q){const c=C.cases.find(x=>x.id===q.cs);if(!c)return '';const tabs=c.tabs.map((t,i)=>[t,i]).filter(([t])=>(t[2]||0)<=q.st);const cur=S&&S.tab!=null&&tabs.some(([,i])=>i===S.tab)?S.tab:tabs[0][1];
 return `<div class="chart card"><div class="small muted">Case study · question ${q.st+1} of 6</div><h3>${esc(c.title)}</h3><div class="ctabs" role="tablist">${tabs.map(([t,i])=>`<button role="tab" aria-selected="${i===cur}" data-tab="${i}">${esc(t[0])}${(t[2]||0)===q.st&&q.st?' <em>New</em>':''}</button>`).join('')}</div><div class="cbody" role="tabpanel">${c.tabs[cur][1]}</div></div>`}

// ── sessions: practice, case studies and practice exams all run here ──
function begin(o){stopTimer();S={i:0,resp:{},shown:{},used:0,limit:0,tab:null,...o};keep();go('run')}
function keep(){if(!S||S.review||S.done)return;const o={kind:S.kind,name:S.name,ids:S.ids,i:S.i,resp:S.resp,shown:S.shown,used:S.used,limit:S.limit,ex:S.ex,t:Date.now()};if(S.kind==='exam')D.exams[S.ex]={...(D.exams[S.ex]||{}),run:o,t:Date.now()};else D.sess=o;save()}
function dropRun(){if(S.kind==='exam')D.exams[S.ex]={...D.exams[S.ex],run:null,t:Date.now()};else D.sess=null}
function stopTimer(){clearInterval(timer);timer=0}
function startTimer(){stopTimer();if(!S||!S.limit||S.done||S.review)return;let last=Date.now();timer=setInterval(()=>{const n=Date.now(),d=(n-last)/1000;last=n;if(view!=='run'||!S)return stopTimer();if(d<5)S.used+=d;else S.used+=1;const el=$('#clock');if(el){const l=S.limit-S.used;el.textContent=clock(l);el.classList.toggle('low',l<300)}if(S.used>=S.limit){toast('Time is up.','warn');finish()}else if(Math.floor(S.used)%20===0)keep()},1000)}
const live=()=>S.kind==='study'||S.kind==='case';   // answers shown as you go
function renderRun(){const el=$('#v-run');if(!S){el.innerHTML='<div class="empty">Pick a set of questions from Practice.</div>';return}
 if(S.done){el.innerHTML=results();return}
 const q=Q[S.ids[S.i]],r=S.resp[q.id],shown=S.review||S.shown[q.id],n=S.ids.length,last=S.i===n-1,fwd=!live()&&!S.review;
 el.innerHTML=`<div class="run-h"><h2>${esc(S.name)}</h2><div class="row">${S.limit&&!S.review?`<span class="small muted">Time left</span><span class="timer" id="clock">${clock(S.limit-S.used)}</span>`:''}<button class="btn btn-ghost btn-sm" data-act="${S.review?'back-res':'pause'}">${S.review?'Back to results':'Save and close'}</button></div></div>
 <div class="qprog"><span class="small">Question ${S.i+1} of ${n}</span>${bar(pct(S.i+(shown?1:0),n),'Progress')}</div>
 <div class="${q.cs?'caseg':''}">${q.cs?chart(q):''}<div class="q-card" id="qcard"><div class="q-top">${live()||S.review?`<span class="q-topic">${esc(TN[q.t])}</span><span>${esc(q.s)}</span>`:''}<span class="pill">${TYPES[q.y]}</span>${q.cs?`<span class="pill amber">${STEPS[q.st]}</span>`:''}</div>
 <div id="qbody">${qBody(q,r,shown)}</div>${shown?explain(q,r):''}
 <div class="q-actions">${fwd?`<button class="btn btn-blue" data-act="next" id="q-next" ${ready(q,r)?'':'disabled'}>${last?'Finish':'Next question'}</button>`
  :`<button class="btn btn-ghost" data-act="prev" ${S.i?'':'disabled'}>Previous</button>${shown?`<button class="btn btn-blue" data-act="next">${last?(S.review?'Back to results':'See results'):'Next question'}</button>`:`<button class="btn btn-blue" data-act="check" id="q-next" ${ready(q,r)?'':'disabled'}>Check answer</button><button class="btn btn-ghost" data-act="skip">${last?'Finish':'Skip'}</button>`}`}
 <button class="btn btn-ghost" data-act="save" aria-pressed="${on(D.saved,q.id)}">${on(D.saved,q.id)?'Saved for later ✓':'Review later'}</button><button class="btn btn-ghost" data-act="note">Add a note</button></div>
 ${fwd?'<p class="small muted" style="margin-top:10px">Like the real exam, you can\'t go back to a question. Answers and scores show at the end.</p>':''}</div></div>`;
 if(S.limit&&!S.review&&!timer)startTimer()}
function setR(q,v){S.resp[q.id]=v;const y=scrollY;const keepFocus=document.activeElement&&document.activeElement.dataset?{...document.activeElement.dataset}:null;$('#qbody').innerHTML=qBody(q,v,false);const b=$('#q-next');if(b)b.disabled=!ready(q,v);
 if(keepFocus)for(const [k,x] of Object.entries(keepFocus)){const f=$(`#qbody [data-${k}="${CSS.escape(x)}"]`);if(f&&!f.disabled){f.focus({preventScroll:true});break}}scrollTo(0,y);keep()}
function finish(){stopTimer();if(!S||S.done)return;const by={};let p=0,m=0,full=0,ans=0;
 S.ids.forEach(id=>{const q=Q[id],has=S.resp[id]!=null&&ready(q,S.resp[id]);if(live()&&!S.shown[id])return;const s=has?(live()?score(q,S.resp[id]):record(q,S.resp[id])):{p:0,m:score(q,null).m};if(has)ans++;p+=s.p;m+=s.m;if(s.p===s.m)full++;const b=by[q.t]=by[q.t]||{p:0,m:0};b.p+=s.p;b.m+=s.m});
 S.res={p,m,full,ans,by,n:S.ids.length};S.done=true;
 if(S.kind==='exam')D.exams[S.ex]={run:null,last:{...S.res,used:Math.round(S.used),at:Date.now(),resp:S.resp},t:Date.now()};else D.sess=null;
 save(true);go('run',true)}
function results(){const r=S.res;
 return `<h2>${esc(S.name)}: results</h2><div class="grid g2"><div class="card"><div class="ovtop"><h3>Your score</h3><span class="ovpct">${pct(r.p,r.m)}%</span></div>${bar(pct(r.p,r.m))}<p style="margin-top:12px">${num(r.p)} of ${r.m} points. ${r.full} of ${r.ans} answered questions fully correct${r.ans<r.n?`, and ${r.n-r.ans} not answered`:''}.${S.used?` Time used: ${clock(S.used)}.`:''}</p>${S.kind==='exam'?'<p class="small muted">The real NCLEX-RN has no percentage score. It picks each question to match your ability and decides pass or fail. Use this score to see what to study next.</p>':''}
 <div class="row" style="margin-top:14px"><button class="btn btn-blue" data-act="rev">Review the questions</button>${S.kind==='study'||S.kind==='timed'?'<a class="btn btn-ghost" href="#practice">New practice set</a>':S.kind==='exam'?'<a class="btn btn-ghost" href="#exams">All practice exams</a>':'<a class="btn btn-ghost" href="#cases">All case studies</a>'}</div></div>
 <div class="card"><h3>By topic</h3>${TOPICS.filter(t=>r.by[t[0]]).map(t=>{const b=r.by[t[0]],v=pct(b.p,b.m);return `<div class="trow"><span>${t[1]}</span>${bar(v)}<span class="n">${v}%</span></div>`}).join('')||'<p class="muted">Check some answers to see this.</p>'}</div></div>
 <div class="card" style="margin-top:14px"><h3>Question by question</h3>${S.ids.map((id,i)=>{const q=Q[id],a=S.resp[id],h=a!=null&&ready(q,a)&&(!live()||S.shown[id]),s=score(q,a),c=!h?'':s.p===s.m?'green':s.p?'amber':'red';return `<button class="vitem" data-rev="${i}"><span class="pill ${c}">${!h?'Not answered':s.m>1?num(s.p)+' of '+s.m:s.p?'Correct':'Missed'}</span> ${esc(q.q.replace(/\{\d\}/g,'____').slice(0,150))}</button>`}).join('')}</div>`}

// ── views ──
const HTML={
start(){const qs=C.qs,done=qs.filter(q=>D.ans[q.id]).length,ex=Object.entries(D.exams).filter(([,e])=>e.run),rows=[];
 if(D.sess)rows.push(`<div class="resitem"><div><b>${esc(D.sess.name)}</b><div class="small muted">Question ${D.sess.i+1} of ${D.sess.ids.length}</div></div><button class="btn btn-blue btn-sm" data-act="resume">Continue</button></div>`);
 ex.forEach(([i,e])=>rows.push(`<div class="resitem"><div><b>${esc(e.run.name)}</b><div class="small muted">Question ${e.run.i+1} of ${e.run.ids.length}, ${clock(e.run.limit-e.run.used)} left</div></div><button class="btn btn-blue btn-sm" data-exam="${i}">Continue</button></div>`));
 return adminBox()+`<div class="hero"><div class="card"><h2>NCLEX-RN prep</h2><p>${FULL?C.qs.length:C.total||C.qs.length} original practice questions, 9 case studies, 3 full practice exams, short videos and flashcards, matched to the test plan that runs from April 2026 through March 2029.</p><div class="row" style="margin-top:18px"><a class="btn btn-blue" href="#practice">Start practicing</a><a class="btn btn-ghost" href="#videos">Watch the videos</a></div>
 <div class="stats"><div class="stat"><b>85–150</b><span>questions on the exam</span></div><div class="stat"><b>5 h</b><span>including breaks</span></div><div class="stat"><b>3</b><span>scored case studies</span></div></div></div>
 <div class="card"><h3>Your progress</h3><div class="ovtop"><span>${done} of ${qs.length} questions tried</span><span class="ovpct">${pct(done,qs.length)}%</span></div>${bar(pct(done,qs.length))}<p class="small muted" style="margin-top:12px">Videos watched: ${C.videos.filter(v=>on(D.vids,v.id)).length} of ${C.videos.length}<br>Flashcards you know: ${C.cards.filter(c=>on(D.cards,c.id)).length} of ${C.cards.length}</p>${plan()}</div></div>
 ${rows.length?`<div class="card resume" style="margin-top:16px"><h3>Pick up where you left off</h3>${rows.join('')}</div>`:''}
 ${FULL?'':lockCard('Get all 550 questions, the case studies, practice exams, videos and flashcards')}
 <div class="card" style="margin-top:16px"><h3>Your strengths by topic</h3>${TOPICS.map(t=>{const a=qs.filter(q=>q.t===t[0]&&D.ans[q.id]).map(q=>D.ans[q.id]),v=pct(a.reduce((s,x)=>s+x.p/x.m,0),a.length);return `<div class="trow"><span>${t[1]} <span class="small muted">${t[2]}</span></span>${bar(v,a.length?v+'%':'Not started')}<span class="n">${a.length?v+'%':'New'}</span></div>`}).join('')}<p class="small muted" style="margin-top:10px">The percentages next to each topic are its share of the exam.</p></div>`},
guide(){return `<h2>Study guide</h2><p class="muted">The main points for each part of the 2026 test plan, in plain words. Lab ranges differ a little between hospitals.</p><div class="toolbar" style="margin:14px 0"><input type="search" id="g-find" placeholder="Search the guide" aria-label="Search the guide"></div><div id="g-list">${C.guide.map((g,i)=>`<details class="card faq gd" ${i?'':'open'}><summary>${TN[g.id]} <span class="pill">${TOPICS.find(t=>t[0]===g.id)[2]}</span></summary><div class="gdb"><p>${esc(g.intro)}</p><div class="grid g2">${g.secs.map(s=>`<div class="gs"><h4>${esc(s[0])}</h4><ul class="tips">${s[1].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div><button class="btn btn-ghost btn-sm" data-topic="${g.id}">Practice this topic</button></div></details>`).join('')}${C.labs.length?`<details class="card faq gd"><summary>Lab values to know</summary><div class="gdb"><div class="tbl"><table><thead><tr><th>Test</th><th>Usual adult range</th><th>What to think of</th></tr></thead><tbody>${C.labs.map(l=>`<tr><td><b>${esc(l[0])}</b></td><td>${esc(l[1])}</td><td>${esc(l[2])}</td></tr>`).join('')}</tbody></table></div></div></details>`:''}</div>${FULL?'':lockCard('Read all 8 topics and the lab values')}`},
videos(){const c=C.videos.find(v=>v.id===curV)||C.videos[0];return `<h2>Videos</h2><p class="muted">Nine short videos, each about a minute, with captions.</p><div class="player" style="margin-top:14px"><div><video id="vid" controls playsinline preload="metadata" aria-label="${esc(c.title)}"></video><h3 style="margin-top:12px">${esc(c.title)}</h3><p class="muted small">${esc(c.sub)}</p><p class="small" id="vid-st" role="status"></p><details class="small"><summary>Read the words</summary><div id="vid-tx" style="margin-top:8px"></div></details></div><div class="card plist">${C.videos.map((v,i)=>`<button class="vitem ${v===c?'cur':''}" data-vid="${v.id}">${esc(v.title)}${on(D.vids,v.id)?' <span class="pill green">Watched</span>':''}<small>${clock(v.len)}${!FULL&&i?' · Full access':''}</small></button>`).join('')}</div></div>${!FULL?lockCard('Watch all 9 videos'):''}`},
practice(){const f=PF,n=pool().length;return `<h2>Practice</h2><p class="muted">Study mode shows the answer and the reason after each question. Timed mode saves them for the end and allows 2 minutes a question.</p><div class="card" style="margin-top:14px"><div class="toolbar">
 <div><label class="f" for="pf-t">Topic</label><select id="pf-t"><option value="">All topics</option>${TOPICS.map(t=>`<option value="${t[0]}" ${f.t===t[0]?'selected':''}>${t[1]}</option>`).join('')}</select></div>
 <div><label class="f" for="pf-y">Question type</label><select id="pf-y"><option value="">All types</option>${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${f.y===k?'selected':''}>${v}</option>`).join('')}</select></div>
 <div><label class="f" for="pf-w">Which questions</label><select id="pf-w">${[['','All'],['new','Not tried yet'],['miss','Missed'],['saved','Review later']].map(o=>`<option value="${o[0]}" ${f.w===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>
 <div><label class="f" for="pf-n">How many</label><select id="pf-n">${[10,25,50,85,999].map(o=>`<option value="${o}" ${f.n===o?'selected':''}>${o===999?'All of them':o}</option>`).join('')}</select></div>
 <div><label class="f" for="pf-m">Mode</label><select id="pf-m"><option value="study" ${f.m==='study'?'selected':''}>Study</option><option value="timed" ${f.m==='timed'?'selected':''}>Timed</option></select></div></div>
 ${FULL?`<label class="chk" style="margin-top:10px"><input type="checkbox" id="pf-x" ${f.x?'checked':''}> Keep the practice exam questions for the practice exams</label>`:''}
 <div class="row" style="margin-top:14px"><button class="btn btn-blue" data-act="go" ${n?'':'disabled'}>Start</button><span class="muted" id="pf-c">${n} question${n===1?'':'s'} match</span></div></div>${D.sess?`<div class="card resume" style="margin-top:16px"><div class="resitem"><div><b>${esc(D.sess.name)}</b><div class="small muted">Question ${D.sess.i+1} of ${D.sess.ids.length}. Starting a new set replaces it.</div></div><button class="btn btn-blue btn-sm" data-act="resume">Continue</button></div></div>`:''}${FULL?'':lockCard('Practice with all 550 questions')}`},
cases(){return `<h2>Case studies</h2><p class="muted">Each case has a chart and 6 questions, one for each step of clinical judgment. New chart tabs open as the case moves on.</p>${FULL?`<div class="notice">Each case is also part of a practice exam. To keep the exams fresh, take the exam first.</div><div class="grid g3" style="margin-top:14px">${C.cases.map((c,i)=>{const a=C.qs.filter(q=>q.cs===c.id&&D.ans[q.id]);const p=a.reduce((s,q)=>s+D.ans[q.id].p,0),m=a.reduce((s,q)=>s+D.ans[q.id].m,0);return `<div class="exam"><h4>${esc(c.title)}</h4><p class="small muted">Practice exam ${i%3+1}. ${a.length?a.length+' of 6 answered, '+num(p)+' of '+m+' points':'Not started'}</p><button class="btn btn-blue btn-sm" style="margin-top:10px" data-case="${c.id}">${a.length?'Do it again':'Start'}</button></div>`}).join('')}</div>`:lockCard('Work through all 9 case studies')}`},
exams(){return `<h2>Practice exams</h2><p class="muted">Three exams of 85 questions, the shortest length of the real one. Each has 3 case studies, topic shares from the 2026 test plan and a 5-hour clock. No question appears in more than one exam.</p>${FULL?`<div class="grid g3" style="margin-top:14px">${C.exams.map((x,i)=>{const e=D.exams[i]||{};return `<div class="exam"><h4>Practice exam ${i+1}</h4><p class="small muted">85 questions, up to 5 hours${e.last?`<br>Last score: <b>${pct(e.last.p,e.last.m)}%</b> on ${new Date(e.last.at).toLocaleDateString()}`:''}${e.run?`<br>In progress: question ${e.run.i+1}, ${clock(e.run.limit-e.run.used)} left`:''}</p><div class="row" style="margin-top:10px"><button class="btn btn-blue btn-sm" data-exam="${i}">${e.run?'Continue':e.last?'Take it again':'Start'}</button>${e.run?`<button class="btn btn-ghost btn-sm" data-restart="${i}">${RST===i?'Press again to start over':'Start over'}</button>`:''}${e.last?`<button class="btn btn-ghost btn-sm" data-exres="${i}">See results</button>`:''}</div></div>`}).join('')}</div><p class="small muted" style="margin-top:14px">The clock stops when you save and close. The real exam keeps going during breaks, and it changes in length and difficulty as you answer. These exams have a fixed length.</p>`:lockCard('Take all 3 practice exams')}`},
cards(){const L=deck(),c=L[F.i%Math.max(1,L.length)];return `<h2>Flashcards</h2><div class="toolbar" style="margin-top:12px"><div><label class="f" for="fc-t">Topic</label><select id="fc-t"><option value="">All topics</option>${TOPICS.filter(t=>C.cards.some(x=>x.t===t[0])).map(t=>`<option value="${t[0]}" ${F.t===t[0]?'selected':''}>${t[1]}</option>`).join('')}</select></div><label class="chk"><input type="checkbox" id="fc-u" ${F.u?'checked':''}> Only cards I don't know yet</label></div>${c?`<div class="fcwrap"><button class="fcard ${F.b?'back':''}" data-act="flip"><span class="fc-side">${F.b?'Answer':'Question'}</span><span class="fc-text ${(F.b?c.b:c.f).length<60?'l':'m'}">${esc(F.b?c.b:c.f)}</span></button><p class="small muted" style="margin:8px 0">Card ${F.i%L.length+1} of ${L.length}. ${esc(TN[c.t])}. Press the card to turn it over.</p><div class="row"><button class="btn btn-ghost" data-act="fprev">Previous</button><button class="btn btn-ghost" data-act="again">Show me again</button><button class="btn btn-blue" data-act="know">I know this</button></div></div>`:`<div class="card empty">You know every card here.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn btn-ghost" data-act="freset">Start these cards over</button></div></div>`}${FULL?'':lockCard('Study all 90 flashcards')}`},
notes(){const L=Object.entries(D.notes).filter(([,n])=>!n.del).sort((a,b)=>b[1].t-a[1].t);const n=D.notes[curN];return `<h2>Notes</h2><div class="row" style="margin-bottom:14px"><button class="btn btn-blue" data-act="newnote">New note</button></div>${L.length?`<div class="notes"><div>${L.map(([i,x])=>`<button class="nitem ${i===curN?'cur':''}" style="width:100%;text-align:left;font:inherit;color:inherit" data-note="${i}"><h4>${esc(x.title||'Untitled')}</h4><p>${esc(x.text||'')}</p></button>`).join('')}</div><div class="card">${n&&!n.del?`<label class="f" for="nt-t">Title</label><input type="text" id="nt-t" maxlength="120" value="${esc(n.title||'')}"><label class="f" for="nt-x">Note</label><textarea id="nt-x" rows="10" maxlength="8000">${esc(n.text||'')}</textarea><div class="row" style="margin-top:10px">${n.q&&Q[n.q]?`<button class="btn btn-ghost btn-sm" data-openq="${n.q}">Open the question</button>`:''}<button class="btn btn-ghost btn-sm" data-act="delnote">Delete note</button><span class="small muted">Saved as you type</span></div>`:'<p class="muted">Pick a note to read or edit it.</p>'}</div></div>`:'<div class="card empty">No notes yet. Press New note, or Add a note under any question.</div>'}`},
review(){const L=C.qs.filter(q=>on(D.saved,q.id)),M=C.qs.filter(missed);const row=q=>`<button class="vitem" data-openq="${q.id}">${esc(q.q.replace(/\{\d\}/g,'____').slice(0,170))}<small>${esc(TN[q.t])} · ${esc(q.s)}</small></button>`;return `<h2>Review later</h2><div class="grid g2"><div class="card"><h3>Saved questions <span class="pill">${L.length}</span></h3>${L.length?`<button class="btn btn-blue btn-sm" data-set="saved">Practice these</button><div class="plist">${L.map(row).join('')}</div>`:'<p class="muted">Press Review later under a question to save it here.</p>'}</div><div class="card"><h3>Missed questions <span class="pill red">${M.length}</span></h3>${M.length?`<button class="btn btn-blue btn-sm" data-set="miss">Practice these</button><div class="plist">${M.map(row).join('')}</div>`:'<p class="muted">Questions you miss, in full or in part, show up here.</p>'}</div></div>`},
links(){const l=(u,t,d)=>`<a href="${u}" target="_blank" rel="noopener">${t}<small>${d}</small></a>`;return `<h2>Official links</h2><div class="grid g2"><div class="card links"><h3>From the exam makers</h3>${l('https://www.nclex.com/prepare.page','Prepare for the NCLEX','Start here. Registration steps and official study aids')}${l('https://www.nclex.com/files/2026_rn_test-plan.pdf','2026 NCLEX-RN test plan (PDF)','The official list of what is on the exam, April 2026 to March 2029')}${l('https://home.pearsonvue.com/ncsbn/sample-test/ngn/enu','Official sample test','Try the real screens and question types')}${l('https://www.nclex.com/next-generation-nclex.page','Next Generation NCLEX','How case studies and partial credit work')}${l('https://www.nclex.com/files/2026_NCLEX_Candidate_Bulletin_English.pdf','2026 candidate bulletin (PDF)','ID rules, fees, test day and results')}${l('https://www.nclex.com/passing-standard.page','Passing standard','The current standard runs through March 31, 2029')}</div><div class="card links"><h3>Free to read</h3>${l('https://openstax.org/details/books/fundamentals-nursing','OpenStax: Fundamentals of Nursing','Free textbook')}${l('https://wtcs.pressbooks.pub/nursingfundamentals/','Open RN: Nursing Fundamentals','Free textbook')}${l('https://wtcs.pressbooks.pub/nursingmpc/','Open RN: Nursing Management and Professional Concepts','Free textbook')}${l('https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines','American Heart Association CPR guidelines','The 2025 update')}${l('https://www.cdc.gov/vaccines/hcp/imz-schedules/index.html','CDC vaccine schedules','Check here for current vaccine ages')}${l('https://www.uspreventiveservicestaskforce.org/uspstf/recommendation-topics','U.S. Preventive Services Task Force','Current screening advice')}</div></div>`},
run(){renderRun();return null}};
const missed=q=>D.ans[q.id]&&D.ans[q.id].p<D.ans[q.id].m;
let curV=null,curN=null,RST=null,F={i:0,t:'',u:false,b:false},PF={t:'',y:'',w:'',n:10,m:'study',x:true};
const deck=()=>C.cards.filter(c=>(!F.t||c.t===F.t)&&(!F.u||!on(D.cards,c.id)));
function pool(){const ex=PF.x&&FULL&&!PF.w?new Set(C.exams.flat()):null;return C.qs.filter(q=>!q.cs&&(!PF.t||q.t===PF.t)&&(!PF.y||q.y===PF.y)&&!(ex&&ex.has(q.id))&&(!PF.w||(PF.w==='new'?!D.ans[q.id]&&!(PF.x&&FULL&&exSet().has(q.id)):PF.w==='miss'?missed(q):on(D.saved,q.id))))}
const exSet=()=>exSet.c||(exSet.c=new Set(C.exams.flat()));
function plan(){const left=C.qs.filter(q=>!D.ans[q.id]).length;if(!FULL||!left)return '';const d=Math.ceil(left/25);return `<div class="eta"><div class="eta-h">Study plan</div>At 25 questions a day you finish in about ${d} day${d===1?'':'s'}.</div>`}
let ASK=false;
function adminBox(){if(PREV)return '';if(STU)return `<div class="notice">You are seeing this page the way a student without a plan sees it when it is on. <a href="nclex.html">Back to admin</a></div>`;if(!U.admin)return '';
 if(!FULL)return `<div class="card adm"><h3>Admin: this page is off</h3><p>The questions are not in Supabase yet, so it can't be turned on. Do steps 1 and 2 of README-NCLEX (the SQL, then the three folders), then reload this page.</p></div>`;
 const on=!!(PAGE&&PAGE.on),pr=price()>=.5?'at '+money(price())+' a month':'free';
 return `<div class="card adm"><div class="ovtop"><h3>Admin: this page is ${on?'on':'off'}</h3><span class="pill ${on?'green':'amber'}">${on?'On for students':'Only you can open it'}</span></div><p>${on?'Students can see it, '+esc(pr)+'. If you turn it off, anyone already paying keeps access.':'Look around first. When you are happy with it, press Turn on and students can get it, '+esc(pr)+'.'}</p><div class="row" style="margin-top:12px"><button class="btn ${on?'btn-ghost':'btn-green'}" data-act="flipOn">${ASK?'Press again to turn '+(on?'off':'on, '+esc(pr)):on?'Turn off':'Turn on'}</button><a class="btn btn-ghost" href="nclex.html?view=student">See it as a student</a><a class="btn btn-ghost" href="index.html#home">Change the price</a></div></div>`}

function render(){if(!C)return;$$('.view').forEach(v=>v.classList.toggle('active',v.id==='v-'+view));menu(false);$$('#nav a,.tabbar a').forEach(a=>{const c=a.getAttribute('href')==='#'+view;a.classList.toggle('active',c);if(c)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const h=HTML[view]();if(h!=null)$('#v-'+view).innerHTML=h;if(view==='videos')loadVid();
 const s=$('#cnt-review');if(s)s.textContent=C.qs.filter(q=>on(D.saved,q.id)).length}
function go(v,same){if(view==='run'&&v!=='run')stopTimer();const ch=view!==v;view=v;if(location.hash!=='#'+v)try{history[location.hash?'pushState':'replaceState'](null,'',location.search+'#'+v)}catch(e){};render();if(ch||same)scrollTo(0,0);trackView(v)}
function menu(o){$('#side').classList.toggle('open',o);$('#menu-b').setAttribute('aria-expanded',!!o)}
$('#menu-b').onclick=()=>menu(!$('#side').classList.contains('open'));
function route(){let v=location.hash.slice(1);if(!VIEWS.some(x=>x[0]===v)&&v!=='run')v='start';if(v==='run'&&!S)v='practice';if(v!==view||!C)go(v)}
addEventListener('hashchange',route);addEventListener('popstate',route);
function trackView(v){const A=window.PB_ACCOUNT;if(!A||!A.track||v==='run')return;try{const g=(k,s)=>{let x=s.getItem(k);if(!x){x=Math.random().toString(36).slice(2,12)+Date.now().toString(36);s.setItem(k,x)}return x};A.track({vid:g('pbsc.vid',localStorage),sid:g('pbsc.sid',sessionStorage),view:'nclex'+v,ref:'',dev:matchMedia('(max-width: 760px)').matches?'mobile':'desktop'})}catch(e){}}

// ── files: private storage on the live site, plain files in the preview ──
async function fileUrl(p){if(PREV)return p;const P=window.PB_CONTENT;return P?P.url(p):null}
let vidUrl=null;
async function loadVid(){const c=C.videos.find(v=>v.id===curV)||C.videos[0],el=$('#vid'),st=$('#vid-st');if(!FULL&&c!==C.videos[0]){st.textContent='This video opens with full access.';return}
 const u=await fileUrl('videos/'+c.id+'.mp4');if($('#vid')!==el)return;if(!u){st.textContent='This video could not load. Try again in a minute.';return}
 let tx=window.NX_CAPS&&NX_CAPS[c.id];if(!tx)try{const cu=await fileUrl('captions/'+c.id+'.txt');if(cu)tx=await fetch(cu).then(r=>r.ok?r.text():'')}catch(e){}
 if($('#vid')!==el)return;if(tx){if(vidUrl)URL.revokeObjectURL(vidUrl);vidUrl=URL.createObjectURL(new Blob([tx],{type:'text/vtt'}));const t=document.createElement('track');t.kind='captions';t.label='English';t.srclang='en';t.src=vidUrl;t.default=true;el.append(t);$('#vid-tx').textContent=tx.split('\n').filter(l=>l&&!/^WEBVTT|^\d+$|-->/.test(l)).join(' ')}
 el.src=u;el.onerror=()=>{st.textContent='This video could not load. Try again in a minute.'};el.onended=()=>{flip(D.vids,c.id,true);save();const b=$(`[data-vid="${c.id}"]`);if(b&&!b.querySelector('.pill'))b.querySelector('small').insertAdjacentHTML('beforebegin',' <span class="pill green">Watched</span>')}}
async function load(){if(window.NX_COURSE){setC(window.NX_COURSE,true);return}
 const get=async p=>{const u=await fileUrl(p);if(!u)return null;try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
 const full=canOpen()?await get('data/course.json'):null;if(full){setC(full,true);return}
 if(!U.admin&&!(PAGE&&PAGE.on))return;   // off: closed to students, sample included
 const s=await get('data/sample.json');if(s)setC(s,false)}
function setC(c,full){C=c;FULL=full;Q=Object.fromEntries(c.qs.map(q=>[q.id,q]));exSet.c=null}
const PAID=['active','trialing','past_due','comp'];
function canOpen(){if(U.admin)return true;if(PAGE&&PAGE.on&&!(+PAGE.price>=0.5))return true;const s=SUB&&SUB[PLAN];return !!(s&&PAID.includes(s.status)&&(!s.until||s.until>Date.now()-3*864e5))}

// ── clicks and typing ──
const START={exam(i){const e=D.exams[i];if(e&&e.run&&e.run.ids.every(x=>Q[x])){S={...structuredClone(e.run),tab:null};go('run',true);return}begin({kind:'exam',ex:+i,name:'Practice exam '+(+i+1),ids:C.exams[i],limit:18000})},
 set(qs,name){PF.w='';begin({kind:'study',name,ids:shuf(qs).map(q=>q.id)})}};
document.addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t||!C&&!t.closest('#askpanel,#askbtn'))return;const d=t.dataset,q=S&&!S.done&&Q[S.ids[S.i]];
 if(d.pick!=null&&q){const i=+d.pick;if(q.y==='mc')setR(q,i);else{let r=(S.resp[q.id]||[]).slice();if(r.includes(i))r=r.filter(x=>x!==i);else if(q.y==='sn'&&r.length>=q.n){toast('Pick only '+q.n+'. Take one off first.','warn');return}else r.push(i);setR(q,r)}return}
 if(d.bt&&q){const [k,i,n]=d.bt.split(',');const r={cond:[],act:[],mon:[],...(S.resp[q.id]||{})};let a=r[k].slice();if(a.includes(+i))a=a.filter(x=>x!==+i);else if(+n===1)a=[+i];else if(a.length>=+n){toast('Pick only '+n+'. Take one off first.','warn');return}else a.push(+i);setR(q,{...r,[k]:a});return}
 if(d.mv&&q){const [i,s]=d.mv.split(',').map(Number),r=(S.resp[q.id]||q.c.map((_,k)=>k)).slice();[r[i],r[i+s]]=[r[i+s],r[i]];setR(q,r);return}
 if(d.tab!=null&&S){S.tab=+d.tab;const x=scrollY;renderRun();scrollTo(0,x);const b=$(`[data-tab="${d.tab}"]`);b&&b.focus({preventScroll:true});return}
 if(d.rev!=null){S.review=true;S.done=false;S.i=+d.rev;go('run',true);return}
 if(d.exam!=null){START.exam(d.exam);return}
 if(d.restart!=null){if(RST!==+d.restart){RST=+d.restart;render();return}RST=null;D.exams[d.restart]={...D.exams[d.restart],run:null,t:Date.now()};START.exam(d.restart);return}
 if(d.exres!=null){const l=D.exams[d.exres].last;S={kind:'exam',ex:+d.exres,name:'Practice exam '+(+d.exres+1),ids:C.exams[d.exres],i:0,resp:l.resp||{},shown:{},used:l.used,limit:0,res:l,done:true};go('run',true);return}
 if(d.case){const c=C.cases.find(x=>x.id===d.case);begin({kind:'case',name:c.title,ids:[1,2,3,4,5,6].map(n=>c.id+'-'+n)});return}
 if(d.topic){PF={...PF,t:d.topic,w:'',y:''};go('practice');return}
 if(d.set){const w=d.set;START.set(C.qs.filter(q=>w==='saved'?on(D.saved,q.id):missed(q)),w==='saved'?'Saved questions':'Missed questions');return}
 if(d.openq){const x=Q[d.openq];if(x)begin({kind:'study',name:'One question',ids:[x.id]});return}
 if(d.vid){curV=d.vid;render();return}
 if(d.note){curN=d.note;render();return}
 if(d.act&&ACT[d.act])ACT[d.act](t,q)});
const ACT={
 go(){const p=shuf(pool()).slice(0,PF.n),n=PF.t?TN[PF.t]:'Mixed practice';begin({kind:PF.m,name:PF.w==='miss'?'Missed questions':PF.w==='saved'?'Saved questions':n,ids:p.map(q=>q.id),limit:PF.m==='timed'?p.length*120:0})},
 check(t,q){const r=S.resp[q.id];if(!ready(q,r))return;S.shown[q.id]=1;record(q,r);keep();renderRun();const x=$('.expl');x&&x.scrollIntoView({block:'nearest'})},
 next(){if(S.i>=S.ids.length-1){if(S.review){S.review=false;S.done=true;go('run',true)}else finish();return}S.i++;S.tab=null;keep();renderRun();scrollTo(0,0)},
 skip(){ACT.next()},prev(){if(S.i){S.i--;S.tab=null;keep();renderRun();scrollTo(0,0)}},
 pause(){const k=S.kind;keep();save(true);stopTimer();S=null;go(k==='exam'?'exams':k==='case'?'cases':'practice')},
 'back-res'(){S.review=false;S.done=true;go('run',true)},
 rev(){S.review=true;S.done=false;S.i=0;go('run',true)},
 save(t,q){flip(D.saved,q.id);save();t.textContent=on(D.saved,q.id)?'Saved for later ✓':'Review later';t.setAttribute('aria-pressed',on(D.saved,q.id));$('#cnt-review').textContent=C.qs.filter(q=>on(D.saved,q.id)).length},
 note(t,q){const i='n'+Date.now().toString(36);D.notes[i]={title:TN[q.t]+': '+q.s,text:'',q:q.id,t:Date.now()};curN=i;if(!S.review)keep();save();go('notes');$('#nt-x').focus()},
 newnote(){const i='n'+Date.now().toString(36);D.notes[i]={title:'',text:'',t:Date.now()};curN=i;save();render();$('#nt-t').focus()},
 delnote(t){if(t.dataset.sure){D.notes[curN]={del:1,t:Date.now()};curN=null;save();render()}else{t.dataset.sure=1;t.textContent='Press again to delete'}},
 resume(){if(!D.sess||!D.sess.ids.every(x=>Q[x])){D.sess=null;save();render();return}S={...structuredClone(D.sess),tab:null};go('run',true)},
 flip(){F.b=!F.b;render();$('.fcard').focus()},know(){const L=deck(),c=L[F.i%L.length];flip(D.cards,c.id,true);if(!F.u)F.i++;F.b=false;save();render()},again(){const L=deck(),c=L[F.i%L.length];if(on(D.cards,c.id)){flip(D.cards,c.id,false);save()}F.i++;F.b=false;render()},fprev(){const n=deck().length;F.i=(F.i-1+n)%n;F.b=false;render()},
 freset(){C.cards.filter(c=>!F.t||c.t===F.t).forEach(c=>flip(D.cards,c.id,false));F.i=0;save();render()},
 async buy(t){if(STU){toast('This is the student view, so payment is not opened.');return}const A=window.PB_ACCOUNT;if(!A)return;if(!A.signedIn()){A.open('up');return}t.disabled=true;try{await A.checkout(PLAN)}catch(e){toast('Could not open the payment page: '+e.message,'err');t.disabled=false}},
 async flipOn(t){if(!ASK){ASK=true;render();return}ASK=false;t.disabled=true;const want=!(PAGE&&PAGE.on);try{await savePage({on:want});toast(want?'It is on. Students can see it now.':'It is off. New students can\'t see it.')}catch(e){toast('Could not save. Try again.','err')}render()}};
// the page's entry on the home page (cfg/pages). Made the first time the admin opens this page with its files in place, always off.
async function savePage(ch){const d=await db.doc('cfg/pages').get(),o=d.exists?d.data():{},L=Array.isArray(o.list)?o.list:[];const base={id:PID,name:'NCLEX-RN prep',desc:'The registered nurse licensing exam: original practice questions, case studies, 3 practice exams, short videos and flashcards for the 2026 test plan.',price:30,on:false,at:Date.now(),nq:550};
 const cur=L.find(p=>p.id===PID)||base,now={...cur,url:'nclex.html',...ch};await db.doc('cfg/pages').set({...o,list:L.some(p=>p.id===PID)?L.map(p=>p.id===PID?now:p):[...L,now],up:Date.now()});PAGE=now}
document.addEventListener('change',e=>{const t=e.target,q=S&&!S.done&&S.ids&&Q[S.ids[S.i]];if(!C)return;
 if(t.dataset.cz!=null&&q){const r=(S.resp[q.id]||q.a.map(()=>null)).slice();r[+t.dataset.cz]=t.value===''?null:+t.value;setR(q,r);return}
 if(t.dataset.mx&&q){const [i,j]=t.dataset.mx.split(',').map(Number),r=(S.resp[q.id]||q.rows.map(()=>null)).slice();r[i]=j;setR(q,r);return}
 const m={'pf-t':'t','pf-y':'y','pf-w':'w','pf-m':'m'}[t.id];if(m)PF[m]=t.value;if(t.id==='pf-n')PF.n=+t.value;if(t.id==='pf-x')PF.x=t.checked;if(/^pf-/.test(t.id)){const id=t.id;render();$('#'+id).focus()}
 if(t.id==='fc-t'){F.t=t.value;F.i=0;F.b=false;render()}if(t.id==='fc-u'){F.u=t.checked;F.i=0;F.b=false;render()}});
document.addEventListener('input',e=>{const t=e.target,q=S&&!S.done&&S.ids&&Q[S.ids[S.i]];
 if(t.id==='q-num'&&q){S.resp[q.id]=t.value;$('#q-next').disabled=!ready(q,t.value);keep()}
 if((t.id==='nt-t'||t.id==='nt-x')&&curN){D.notes[curN]={...D.notes[curN],title:$('#nt-t').value,text:$('#nt-x').value,t:Date.now()};save()}
 if(t.id==='g-find'){const v=t.value.trim().toLowerCase();$$('#g-list li,#g-list tbody tr').forEach(l=>{l.hidden=!!v&&!l.textContent.toLowerCase().includes(v)});$$('.gs').forEach(s=>{const h=!!v&&s.querySelector('h4').textContent.toLowerCase().includes(v);if(h)s.querySelectorAll('li').forEach(l=>l.hidden=false);s.hidden=!!v&&![...s.querySelectorAll('li')].some(l=>!l.hidden)});$$('.gd').forEach((g,i)=>{const any=!!v&&[...g.querySelectorAll('li,tbody tr')].some(l=>!l.hidden);g.hidden=!!v&&!any;g.open=v?any:i===0})}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='q-num'){const b=$('#q-next');if(b&&!b.disabled)b.click()}});

// ── Ask admin, into the same inbox as the main site ──
let asks=[],NCFG=null;
$('#askbtn').onclick=()=>{const o=$('#askpanel').classList.toggle('open');$('#askbtn').setAttribute('aria-expanded',o);$('#askbtn').textContent=o?'Close':'Ask admin';if(o){const c=ctx();$('#ask-ctx-row').hidden=!c;if(c)$('#ask-ctx-l').textContent='Attach '+c.label;$('#ask-txt').focus()}};
function ctx(){if(view==='run'&&S&&!S.done){const q=Q[S.ids[S.i]];return{k:'q',id:'nclex-'+q.id,label:'NCLEX-RN question '+q.id,text:q.q.slice(0,600)}}return null}
function renderAsks(){$('#ask-mine').innerHTML=asks.length?'<h3 style="margin-top:14px">Your questions</h3>'+asks.slice().reverse().map(x=>`<div class="thread"><div class="small muted">${new Date(x.at).toLocaleDateString()}${x.ctx?' · '+esc(x.ctx.label):''}</div>${esc(x.text)}${x.reply?`<div class="reply"><b>Admin:</b> ${esc(x.reply.text)}</div>`:'<div class="small muted">Waiting for a reply.</div>'}</div>`).join(''):''}
$('#ask-send').onclick=async()=>{const x=$('#ask-txt').value.trim(),st=$('#ask-st');if(!x){st.textContent='Type your question first.';return}if(!db||!U.id){st.textContent=PREV?'This is a preview, so questions are not sent.':'Sign in to send a question.';return}
 const b=$('#ask-send');b.disabled=true;st.textContent='Sending…';try{const ref=db.doc('asks/'+U.id),s=await ref.get(),items=s.exists?[...(s.data().items||[])]:[];const c=ctx();items.push({id:Math.random().toString(36).slice(2,10),text:x.slice(0,4000),ctx:c&&$('#ask-ctx').checked?c:{k:'page',id:'nclex',label:'NCLEX-RN page'},contact:'',at:Date.now()});await ref.set({items,up:Date.now()});$('#ask-txt').value='';st.textContent=`Sent. The admin replies within ${CFG.replyHours||24} hours, and the reply shows up below.`;
  if(NCFG&&NCFG.on&&NCFG.topic)fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:NCFG.topic,title:'New Ask admin question',message:'Someone sent a question on the study site. Open the Admin inbox to answer it.',priority:4})}).catch(()=>{})}catch(e){st.textContent='Could not send right now. Try again in a minute.'}b.disabled=false};

// ── start up ──
async function readPage(){const d=await db.doc('cfg/pages').get().catch(()=>null);PAGES=d&&d.exists?d.data().list||[]:[];PAGE=PAGES.find(p=>p&&p.id===PID)||null}
async function boot(){$('#nav').innerHTML=VIEWS.map(v=>`<a href="#${v[0]}">${v[1]}${v[0]==='review'?'<span class="cnt" id="cnt-review">0</span>':''}</a>`).join('');
 const wait=$('#wait');let user=null;
 if(!PREV&&window.claude&&window.claude.use&&window.PB_ACCOUNT){try{db=await claude.use('db');user=await claude.use('user')}catch(e){db=null}}
 if(user){U.id=await user.id();U.admin=await user.canEdit();if(U.admin&&STU_ASK){STU=true;U.admin=false}}
 const L=readLocal();if(L&&(!U.id&&!L.owner||L.owner===U.id||!L.owner))D=L;   // never show another account's work
 if(!PREV&&!db){wait.innerHTML=window.PB_ACCOUNT?'<div class="card"><h2>NCLEX-RN prep</h2><p>Sign in or create an account to open this page.</p><div class="row" style="margin-top:14px"><button class="btn btn-blue" id="w-in">Sign in</button><button class="btn btn-ghost" id="w-up">Create account</button><a class="btn btn-ghost" href="index.html">Claim to Pass home</a></div></div>':'<div class="card">This page needs the site\'s accounts. Fill in config.js first.</div>';if(window.PB_ACCOUNT){$('#w-in').onclick=()=>PB_ACCOUNT.open('in');$('#w-up').onclick=()=>PB_ACCOUNT.open('up')}return}
 if(db){const [,sb,bl]=await Promise.all([readPage(),db.doc('subs/'+U.id).get().catch(()=>null),db.doc('cfg/billing').get().catch(()=>null)]);SUB=!STU&&sb&&sb.exists?sb.data():null;if(STU)PAGE={price:30,...(PAGE||{}),on:true};BILL=bl&&bl.exists?bl.data():null;
  try{const [m,r]=await Promise.all([db.doc('data/users/'+U.id+'/x_nclex').get(),db.doc('data/users/'+U.id+'/reset').get()]);remoteOk=true;const at=r.exists&&+r.data().at||0,mine=m.exists&&m.data()?m.data().item:null;if(at>(D.reset||0)){D={...fresh(),reset:at};if(mine&&(mine.reset||0)>=at)D=mine}else if(mine)D=merge(D,mine);D.owner=U.id;D=Object.assign(fresh(),D);save()}catch(e){toast('Your account could not load. Work is kept in this browser for now.','warn')}
  db.doc('asks/'+U.id).onSnapshot(s=>{asks=s.exists?s.data().items||[]:[];renderAsks()},()=>{});db.doc('cfg/notify').get().then(s=>{NCFG=s.exists?s.data():null}).catch(()=>{})}
 await load();
 if(U.admin&&FULL&&!PREV&&!(PAGE&&PAGE.ready&&PAGE.url))try{await savePage({ready:Date.now()})}catch(e){}
 if(!C){if(U.admin){wait.innerHTML=adminBox();return}wait.innerHTML='<div class="card"><h2>NCLEX-RN prep</h2><p>This exam page is not open yet. Please check back soon.</p><p><a href="index.html">Back to Claim to Pass</a></p></div>';return}
 wait.remove();document.body.classList.add('up');view='';route();
 const paid=new URLSearchParams(location.search).get('paid');if(paid&&!FULL&&db){toast('Thank you. Opening your full access…');for(let i=0;i<15&&!FULL;i++){await new Promise(r=>setTimeout(r,4000));const s=await db.doc('subs/'+U.id).get().catch(()=>null);SUB=s&&s.exists?s.data():SUB;if(canOpen())await load()}if(FULL){history.replaceState(null,'',location.pathname+location.hash);render();toast('Your full access is on.')}else toast('Your payment is still being confirmed. Reload this page in a minute.','warn')}}
boot();
})();
