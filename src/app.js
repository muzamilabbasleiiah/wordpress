const KEY="mumzail-wordpress-checklist-v1";
const PASS_SHA256="bb76a06f60680c3b092808c40bd9723f5ddb91750248fcaf56b674ab6e086711";
const PASS_FALLBACK=5696103891622096;
const ALL=STEPS.flatMap(s=>s.items.map(i=>({item:i,step:s})));
const MAP={};ALL.forEach(x=>MAP[x.item.id]=x);
let state=loadState();
let selectedStep=firstOpenStep();
let search="",filter="all",priority="all";
let taskDate=defaultDate();
let soundOn=localStorage.getItem("wp-sound")!=="off";
const EYE='<svg class="icon" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';

function loadState(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.items)return s;}catch(e){}return{items:{},savedAt:null};}
function save(){state.savedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){alert("Data could not be saved.");}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function itemState(id){return state.items[id]||{};}
function isDone(id){const s=itemState(id);return !!(s.l&&s.p);}
function stepDone(step){return step.items.every(i=>isDone(i.id));}
function stepPct(step){return step.items.length?Math.round(step.items.filter(i=>isDone(i.id)).length/step.items.length*100):0;}
function isUnlocked(step){return step.n===1||stepDone(STEPS[step.n-2]);}
function firstOpenStep(){const s=STEPS.find(st=>isUnlocked(st)&&!stepDone(st));return s?s.n:1000;}
function pct(a,b){return b?Math.round(a/b*100):0;}
function pad(n){return String(n).padStart(4,"0");}
function isoLocal(dt){return dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");}
function todayIso(){return isoLocal(new Date());}
function defaultDate(){const t=todayIso();return t>=PLAN.start&&t<=PLAN.end?t:PLAN.start;}
function cyrb53(str,seed=0){let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(let i=0;i<str.length;i++){const ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0);}
async function sha256(pw){
  const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pw));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
async function passwordOk(pw){
  const custom=localStorage.getItem("wp-custom-pass-hash");
  if(window.crypto&&crypto.subtle){
    return await sha256(pw)===(custom||PASS_SHA256);
  }
  return !custom&&cyrb53(pw)===PASS_FALLBACK;
}
function playSound(kind){
  if(!soundOn)return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    const ctx=playSound.ctx||(playSound.ctx=new AC());
    if(ctx.state==="suspended")ctx.resume();
    const notes=kind==="step"?[523.25,659.25,783.99,1046.5]:kind==="topic"?[659.25,880]:[880];
    notes.forEach((freq,i)=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.value=freq;
      const t=ctx.currentTime+i*0.13;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(0.22,t+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.28);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+0.3);
    });
  }catch(e){}
}
function confetti(){
  const box=document.createElement("div");box.className="confetti";
  const colors=["#2563eb","#7c3aed","#db2777","#22c55e","#f59e0b"];
  for(let i=0;i<70;i++){
    const p=document.createElement("i");
    p.style.left=Math.random()*100+"%";
    p.style.background=colors[i%colors.length];
    p.style.animationDelay=(Math.random()*0.35)+"s";
    box.appendChild(p);
  }
  document.body.appendChild(box);setTimeout(()=>box.remove(),2300);
}
function toggle(item,kind,checked){
  const step=MAP[item.id].step;
  if(!checked){alert("Completed ticks cannot be undone. This keeps your progress strict and honest.");render();return;}
  if(!isUnlocked(step)){alert("This step is locked. First complete Step "+pad(step.n-1)+" with Learned and Practice.");render();return;}
  const cur={...(state.items[item.id]||{})};
  const wasDone=isDone(item.id);
  cur[kind]=1;
  if(kind==="p")cur.l=1;
  state.items[item.id]=cur;save();
  const nowDone=isDone(item.id);
  if(stepDone(step)&&step.n<1000){
    selectedStep=step.n+1;playSound("step");confetti();
    setTimeout(()=>alert("Congratulations! Step "+pad(step.n)+" is complete. Step "+pad(step.n+1)+" is now unlocked."),60);
  }else if(nowDone&&!wasDone){
    playSound("topic");
  }else{
    playSound("tick");
  }
  render();
}
function detailHtml(item){
  const d=item.detail;if(!d)return"";
  const list=(title,arr)=>arr&&arr.length?`<h4>${title}</h4><ul>${arr.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
  return `<div class="detail">
    <h4>Overview</h4><p>${esc(d.overview)}</p>
    ${list("What to Learn",d.learn)}${list("Practice Task",d.practice)}
    <h4>Deliverable</h4><p>${esc(d.deliverable)}</p>
    <h4>Tools and Professional Method</h4><p>${esc(d.tools)}</p>
    ${list("Common Mistakes",d.mistakes)}
    <h4>Search Keywords</h4><div class="keywords">${d.keywords.map(x=>`<span>${esc(x)}</span>`).join("")}</div>
    <h4>Deep Understanding</h4><p>${esc(d.deep)}</p>
    ${list("Professional Workflow",d.workflow)}${list("Quality Checklist",d.checklist)}
    <h4>Client Scenario</h4><p>${esc(d.scenario)}</p>
    ${list("Interview and Client Questions",d.interview)}
    <h4>Revision Plan</h4><p>${esc(d.revision)}</p>
    ${list("Complete Lessons",d.lessons)}${list("Exercises",d.exercises)}${list("Projects",d.projects)}
    ${list("Troubleshooting Guide",d.troubleshooting)}${list("Glossary",d.glossary)}
    ${list("Study Notes",d.studyNotes)}${list("Test Cases",d.testCases)}
    ${list("Resources and Search Guide",d.resources)}
    <h4>Client Email Template</h4><p>${esc(d.clientEmail).split("\\n").join("<br>")}</p>
    <h4>Proposal Points</h4><p>${esc(d.proposal)}</p>
    ${list("Masterclass Practice",d.masterclass)}${list("Hands-On Labs",d.labs)}
    ${list("Business and Client Lessons",d.business)}
    <h4>Completion Rule</h4><p>${esc(d.outcome)}</p>
  </div>`;
}
function itemRow(item,mode){
  const s=itemState(item.id),done=isDone(item.id),step=MAP[item.id].step,locked=!isUnlocked(step);
  const row=document.createElement("div");
  row.className="item"+(done?" done":"");
  row.innerHTML=`<div class="topic">${mode==="daily"&&SCHEDULE[item.id]?`<strong>${SCHEDULE[item.id].time} (${SCHEDULE[item.id].mins} min) - </strong>`:""}${esc(item.text)}
    <span class="tag ${item.tag}">${item.tag}</span>${locked?' <span class="tag OPTIONAL">LOCKED</span>':""}${done?' <span class="tag MUST">COMPLETED</span>':""}<br>
    <span class="datebadge">${SCHEDULE[item.id]?SCHEDULE[item.id].date+" - "+SCHEDULE[item.id].time:""}</span>
    <span class="muted" style="font-size:13px"> | ${esc(step.main)} - Step ${pad(step.n)}</span></div>
    <label class="check${s.l?" done-label":""}"><input type="checkbox" data-kind="l" ${s.l?"checked disabled":""} ${locked&&!s.l?"disabled":""}>Learned</label>
    <label class="check${s.p?" done-label":""}"><input type="checkbox" data-kind="p" ${s.p?"checked disabled":""} ${locked&&!s.p?"disabled":""}>Practice</label>
    ${mode==="detail"?detailHtml(item):""}`;
  row.querySelectorAll("input").forEach(cb=>cb.onchange=()=>toggle(item,cb.dataset.kind,cb.checked));
  return row;
}
function matches(item){
  const s=itemState(item.id);
  if(search&&!item.text.toLowerCase().includes(search.trim().toLowerCase()))return false;
  if(priority!=="all"&&item.tag!==priority)return false;
  if(filter==="remaining"&&isDone(item.id))return false;
  if(filter==="done"&&!isDone(item.id))return false;
  if(filter==="learned-no-practice"&&!(s.l&&!s.p))return false;
  return true;
}
function missedItems(){
  const t=todayIso();
  if(t<=PLAN.start)return[];
  return ALL.map(x=>x.item).filter(i=>SCHEDULE[i.id]&&SCHEDULE[i.id].date<t&&!isDone(i.id));
}
function render(){
  const unlocked=sessionStorage.getItem("wp-app-unlocked")==="1";
  document.getElementById("loginWrap").style.display=unlocked?"none":"flex";
  document.getElementById("app").style.display=unlocked?"block":"none";
  if(!unlocked)return;
  const done=ALL.filter(x=>isDone(x.item.id)).length;
  const completedSteps=STEPS.filter(stepDone).length;
  const missed=missedItems().length;
  const overall=pct(done,ALL.length);
  document.getElementById("stats").innerHTML=
    `<div class="stat"><b>${overall}%</b>Overall complete</div>
     <div class="stat"><b>${completedSteps}/1000</b>Steps complete</div>
     <div class="stat"><b>${done}/5000</b>Topics complete</div>
     <div class="stat"><b>${missed}</b>Missed topics</div>`;
  document.getElementById("overallBar").style.width=overall+"%";
  document.getElementById("savedText").textContent=state.savedAt?"Last saved: "+new Date(state.savedAt).toLocaleString():"Auto-save is ready.";
  document.getElementById("planText").innerHTML=
    `<strong>1000-Step Plan:</strong> ${PLAN.start} to ${PLAN.end}, ${PLAN.studyDays} study days, 5000 topics.<br>
     <strong>Monday to Friday:</strong> 8:00-10:00 AM study. Office hours 11:00 AM-11:00 PM are protected, with no study scheduled.<br>
     <strong>Saturday:</strong> 10:00 AM-12:00 PM and 2:00-4:00 PM. <strong>Sunday:</strong> revision and backlog only.<br>
     <strong>Strict rule:</strong> the next step unlocks only when every topic in the current step is marked Learned and Practice. Completed ticks cannot be undone.`;
  document.getElementById("soundLabel").textContent=soundOn?"Sound On":"Sound Off";
  renderDaily();renderMissed();renderSteps();
}
function dayComplete(date){
  const items=ALL.map(x=>x.item).filter(i=>SCHEDULE[i.id]&&SCHEDULE[i.id].date===date);
  return items.length===0||items.every(i=>isDone(i.id));
}
function maxAllowedDate(){
  const t=todayIso();
  if(t<PLAN.start)return PLAN.start;
  if(dayComplete(t)){
    const d=new Date(t+"T12:00:00");d.setDate(d.getDate()+1);return isoLocal(d);
  }
  return t;
}
function renderDaily(){
  const input=document.getElementById("taskDate");const maxDate=maxAllowedDate();input.max=maxDate;if(taskDate>maxDate)taskDate=maxDate;input.value=taskDate;document.getElementById("nextDay").disabled=taskDate>=maxDate;
  const dt=new Date(taskDate+"T12:00:00");
  const dayName=dt.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const slot=dt.getDay()===0?"11:00 AM-12:00 PM revision":dt.getDay()===6?"10:00 AM-12:00 PM and 2:00-4:00 PM":"8:00-10:00 AM";
  const daily=ALL.map(x=>x.item).filter(i=>SCHEDULE[i.id]&&SCHEDULE[i.id].date===taskDate);
  const remaining=daily.filter(i=>!isDone(i.id));
  const completed=daily.length-remaining.length;
  const isToday=taskDate===todayIso();
  document.getElementById("todayBanner").innerHTML=
    `<div><div class="section-kicker">${isToday?"Current Day":"Selected Day"}</div>
     <strong style="font-size:20px">${dayName}</strong><br>
     <span class="muted">${slot} | ${daily.length} assigned topics | ${completed} completed | ${remaining.length} remaining</span></div>
     <div class="pill ${remaining.length?"":"done"}" style="float:none;font-size:13px;padding:9px 13px">${remaining.length?"IN PROGRESS":"DAY COMPLETE"}</div>`;
  const box=document.getElementById("dailyTasks");box.innerHTML="";
  if(dt.getDay()===0){box.innerHTML='<div class="notice">Sunday is for revision and backlog. No new topics are assigned today.</div>';return;}
  if(!daily.length){box.innerHTML='<div class="notice">No topics are scheduled for this date. Please choose a date inside the plan.</div>';return;}
  if(!remaining.length){box.innerHTML='<div class="notice"><strong>Excellent.</strong> Every topic for this day is complete, so completed topics are hidden from this list. The next study day will appear automatically on its date.</div>';return;}
  remaining.forEach(item=>box.appendChild(itemRow(item,"daily")));
}
function renderMissed(){
  const missed=missedItems();
  const box=document.getElementById("missedTasks");box.innerHTML="";
  if(!missed.length){box.innerHTML='<div class="notice"><strong>No missed topics.</strong> You are on track. Keep following the daily plan strictly.</div>';return;}
  const info=document.createElement("div");info.className="notice";
  info.innerHTML=`<strong>${missed.length} missed topic${missed.length===1?"":"s"}.</strong> Complete these first. Showing the oldest ${Math.min(missed.length,50)} topics.`;
  box.appendChild(info);
  missed.slice(0,50).forEach(item=>box.appendChild(itemRow(item,"daily")));
}
function renderSteps(){
  const list=document.getElementById("stepsList");list.innerHTML="";
  let lastMain="";
  STEPS.forEach(step=>{
    if(step.main!==lastMain){
      lastMain=step.main;
      const hd=document.createElement("h3");hd.className="main-heading";hd.textContent=step.main;list.appendChild(hd);
    }
    const unlocked=isUnlocked(step),done=stepDone(step),p=stepPct(step);
    const btn=document.createElement("button");
    btn.className="step-btn"+(selectedStep===step.n?" active":"")+(done?" complete":"")+(!unlocked?" locked":"");
    btn.innerHTML=`<span class="pill ${done?"done":unlocked?"":"locked"}">${done?"DONE":unlocked?"OPEN":"LOCKED"}</span>
      <span><span class="step-num">${step.n}</span><span class="step-title">Step ${pad(step.n)}</span></span>
      <span class="step-topics">${esc(step.title)}</span>
      <span class="step-meta">${step.items.filter(i=>isDone(i.id)).length}/${step.items.length} topics - ${p}% ${unlocked?"":"| Locked: first complete Step "+pad(step.n-1)}</span>
      <span class="bar" style="margin-top:9px;width:100%"><i style="width:${p}%"></i></span>`;
    btn.onclick=()=>{selectedStep=step.n;renderSteps();document.getElementById("stepDetail").scrollIntoView({behavior:"smooth",block:"start"});};
    list.appendChild(btn);
  });
  const step=STEPS[selectedStep-1];
  const detail=document.getElementById("stepDetail");
  const visible=(search.trim()||filter!=="all"||priority!=="all")?ALL.map(x=>x.item).filter(matches).slice(0,50):step.items.filter(matches);
  detail.innerHTML=`<div class="main-heading" style="position:static">${esc(step.main)}</div>
    <div class="section-kicker" style="margin-top:16px">Current Step Detail</div>
    <h2>Step ${pad(step.n)}</h2>
    <div class="muted">${esc(step.title)}</div>
    ${isUnlocked(step)?"":'<div class="notice" style="margin:12px 0">This step is locked, but all text is visible. Ticks will be enabled after the previous step is complete.</div>'}
    <div class="muted" style="margin-top:10px">${step.items.filter(i=>isDone(i.id)).length}/${step.items.length} topics complete - ${stepPct(step)}%.
    ${step.n<1000?"Completing all topics will unlock Step "+pad(step.n+1)+".":"This is the final step."}</div>
    <div class="bar" style="margin:12px 0"><i style="width:${stepPct(step)}%"></i></div>`;
  if(search.trim()||filter!=="all"||priority!=="all"){
    const note=document.createElement("div");note.className="notice";
    note.textContent="Filter result: "+visible.length+" topic(s) shown across all 1000 steps.";
    detail.appendChild(note);
  }
  if(!visible.length)detail.innerHTML+='<div class="notice">No topics match the current search or filter.</div>';
  visible.forEach(item=>detail.appendChild(itemRow(item,"detail")));
}
async function login(){
  const err=document.getElementById("loginError");
  const lockUntil=Number(localStorage.getItem("wp-app-lock-until")||0);
  if(Date.now()<lockUntil){
    const hours=Math.ceil((lockUntil-Date.now())/3600000);
    err.textContent="Access blocked for 24 hours after 3 incorrect attempts. Try again in about "+hours+" hour(s), or use Forgot Password.";
    document.getElementById("forgotPanel").style.display="block";
    return;
  }
  const pw=document.getElementById("loginPassword").value;
  if(await passwordOk(pw)){
    sessionStorage.setItem("wp-app-unlocked","1");
    localStorage.removeItem("wp-app-fails");localStorage.removeItem("wp-app-lock-until");
    document.getElementById("loginPassword").value="";err.textContent="";playSound("topic");render();
  }else{
    const fails=Number(localStorage.getItem("wp-app-fails")||0)+1;
    localStorage.setItem("wp-app-fails",String(fails));
    if(fails===1){
      err.textContent="Warning: incorrect password. Attempt 1 of 3.";
    }else if(fails===2){
      err.textContent="Alert: incorrect password. Attempt 2 of 3. One more incorrect attempt will block access for 24 hours.";
      alert("Alert: incorrect password. Attempt 2 of 3. One more incorrect attempt will block access for 24 hours.");
    }else{
      localStorage.setItem("wp-app-lock-until",String(Date.now()+24*60*60*1000));
      localStorage.setItem("wp-app-fails","0");
      err.textContent="Access blocked for 24 hours after 3 incorrect attempts. Use Forgot Password to recover access by email code.";
      document.getElementById("forgotPanel").style.display="block";
      alert("Access blocked for 24 hours after 3 incorrect attempts.");
    }
  }
}
document.getElementById("loginBtn").onclick=login;
document.getElementById("loginPassword").addEventListener("keydown",e=>{if(e.key==="Enter")login();});
document.getElementById("showPassword").onclick=()=>{
  const inp=document.getElementById("loginPassword");
  inp.type=inp.type==="password"?"text":"password";
  document.getElementById("showPassword").innerHTML=EYE+(inp.type==="password"?"Show":"Hide");
};
document.getElementById("lockBtn").onclick=()=>{sessionStorage.removeItem("wp-app-unlocked");render();};
document.getElementById("soundBtn").onclick=()=>{
  soundOn=!soundOn;localStorage.setItem("wp-sound",soundOn?"on":"off");
  document.getElementById("soundLabel").textContent=soundOn?"Sound On":"Sound Off";
  if(soundOn)playSound("topic");
};
document.getElementById("search").addEventListener("input",e=>{search=e.target.value;renderSteps();});
document.getElementById("filter").addEventListener("change",e=>{filter=e.target.value;renderSteps();});
document.getElementById("priority").addEventListener("change",e=>{priority=e.target.value;renderSteps();});
document.getElementById("taskDate").addEventListener("change",e=>{
  const maxDate=maxAllowedDate();
  if(e.target.value>maxDate){alert("Complete all topics for the current day first. The next day is locked until then.");taskDate=maxDate;}
  else taskDate=e.target.value;
  renderDaily();
});
document.getElementById("prevDay").onclick=()=>{const d=new Date(taskDate+"T12:00:00");d.setDate(d.getDate()-1);taskDate=isoLocal(d);renderDaily();};
document.getElementById("nextDay").onclick=()=>{
  const d=new Date(taskDate+"T12:00:00");d.setDate(d.getDate()+1);
  const next=isoLocal(d),maxDate=maxAllowedDate();
  if(next>maxDate){alert("Complete all topics for the current day first. The next day is locked until then.");return;}
  taskDate=next;renderDaily();
};
document.getElementById("todayBtn").onclick=()=>{taskDate=defaultDate();renderDaily();};
document.getElementById("exportBtn").onclick=()=>{
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="wordpress-1000-steps-backup.json";a.click();URL.revokeObjectURL(a.href);
};
document.getElementById("importBtn").onclick=()=>document.getElementById("importFile").click();
document.getElementById("importFile").addEventListener("change",e=>{
  const file=e.target.files[0];if(!file)return;
  file.text().then(txt=>{
    try{const s=JSON.parse(txt);if(!s||typeof s.items!=="object")throw 0;state=s;save();selectedStep=firstOpenStep();render();alert("Backup imported successfully.");}
    catch(err){alert("This is not a valid backup file.");}
  });
  e.target.value="";
});

function ghConfig(){
  return{owner:document.getElementById("ghOwner").value.trim(),
    repo:document.getElementById("ghRepo").value.trim(),
    branch:document.getElementById("ghBranch").value.trim()||"main",
    token:document.getElementById("ghToken").value.trim()};
}
function b64(str){return btoa(unescape(encodeURIComponent(str)));}
async function ghPut(path,content,message){
  const c=ghConfig();
  if(!c.owner||!c.repo||!c.token)throw new Error("Enter GitHub owner, repository and token first.");
  const url=`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  const headers={Authorization:"Bearer "+c.token,Accept:"application/vnd.github+json","Content-Type":"application/json"};
  let sha;
  const getRes=await fetch(url+"?ref="+encodeURIComponent(c.branch),{headers});
  if(getRes.ok){const data=await getRes.json();sha=data.sha;}
  const body={message,content:b64(content),branch:c.branch};
  if(sha)body.sha=sha;
  const res=await fetch(url,{method:"PUT",headers,body:JSON.stringify(body)});
  if(!res.ok)throw new Error("GitHub push failed ("+res.status+"). Check token permission, repository and branch.");
  return res.json();
}
async function ghGet(path){
  const c=ghConfig();
  if(!c.owner||!c.repo||!c.token)throw new Error("Enter GitHub owner, repository and token first.");
  const url=`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${path}?ref=${encodeURIComponent(c.branch)}`;
  const res=await fetch(url,{headers:{Authorization:"Bearer "+c.token,Accept:"application/vnd.github+json"}});
  if(!res.ok)throw new Error("GitHub load failed ("+res.status+").");
  const data=await res.json();
  return decodeURIComponent(escape(atob(data.content.replace(/\n/g,""))));
}
document.getElementById("ghPushBtn").onclick=async()=>{
  const msg=document.getElementById("ghMsg");
  try{
    const step=STEPS[selectedStep-1];
    const path=document.getElementById("ghPath").value.trim()||("practice/step-"+pad(step.n)+"/practice.txt");
    const code=document.getElementById("practiceCode").value;
    if(!code.trim())throw new Error("Paste your practice code first.");
    const message=document.getElementById("ghMessage").value.trim()||("Step "+pad(step.n)+": "+step.title.slice(0,120));
    msg.textContent="Pushing to GitHub...";
    await ghPut(path,code,message);
    msg.textContent="Practice code pushed to GitHub successfully: "+path;
    playSound("step");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("ghSyncBtn").onclick=async()=>{
  const msg=document.getElementById("ghMsg");
  try{msg.textContent="Syncing progress to GitHub...";
    await ghPut("progress/progress.json",JSON.stringify(state,null,2),"Sync learning progress");
    msg.textContent="Progress synced to GitHub successfully.";playSound("topic");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("ghLoadBtn").onclick=async()=>{
  const msg=document.getElementById("ghMsg");
  try{msg.textContent="Loading progress from GitHub...";
    const txt=await ghGet("progress/progress.json");
    const s=JSON.parse(txt);if(!s||typeof s.items!=="object")throw new Error("Invalid progress file.");
    state=s;save();selectedStep=firstOpenStep();render();
    msg.textContent="Progress loaded from GitHub successfully.";
  }catch(e){msg.textContent=e.message;}
};
async function driveUpload(name,blob,type){
  const token=document.getElementById("driveToken").value.trim();
  const folder=document.getElementById("driveFolder").value.trim();
  if(!token)throw new Error("Google sign-in setup is required first. Enter a Google access token for this session.");
  const metadata={name};if(folder)metadata.parents=[folder];
  const form=new FormData();
  form.append("metadata",new Blob([JSON.stringify(metadata)],{type:"application/json"}));
  form.append("file",blob);
  const res=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
    {method:"POST",headers:{Authorization:"Bearer "+token},body:form});
  if(!res.ok)throw new Error("Google Drive upload failed ("+res.status+"). Check sign-in and folder permission.");
  return res.json();
}
document.getElementById("driveBackupBtn").onclick=async()=>{
  const msg=document.getElementById("driveMsg");
  try{msg.textContent="Uploading progress backup to Google Drive...";
    const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
    const r=await driveUpload("wordpress-1000-steps-backup.json",blob,"application/json");
    msg.textContent="Progress backup uploaded to Google Drive: "+r.name;playSound("topic");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("driveUploadBtn").onclick=async()=>{
  const msg=document.getElementById("driveMsg");
  try{
    const file=document.getElementById("driveFile").files[0];
    if(!file)throw new Error("Select a file first.");
    msg.textContent="Uploading file to Google Drive...";
    const r=await driveUpload(file.name,file,file.type);
    msg.textContent="File uploaded to Google Drive: "+r.name;playSound("topic");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("sendCodeBtn").onclick=()=>{
  const email=document.getElementById("recoveryEmail").value.trim();
  const msg=document.getElementById("forgotMsg");
  if(!email){msg.textContent="Enter your email address first.";return;}
  msg.textContent="Email recovery setup is pending. Connect Gmail/email service first; the code will be sent only to your configured email.";
};
document.getElementById("resetPasswordBtn").onclick=async()=>{
  const msg=document.getElementById("forgotMsg");
  msg.textContent="Password reset will work after email code setup is connected and verified.";
};
render();
