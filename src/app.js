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
let taskTab="today";
function ensureMeta(){state.meta=state.meta||{};state.meta.reviews=state.meta.reviews||{};state.meta.notes=state.meta.notes||{};state.meta.study=state.meta.study||{};return state.meta;}
ensureMeta();
const EYE='<svg class="icon" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';

function showSms(title,message,type){
  let box=document.getElementById("smsToasts");
  if(!box){box=document.createElement("div");box.id="smsToasts";box.className="sms-toasts";box.setAttribute("aria-live","polite");document.body.appendChild(box);}
  const icons={
    success:'<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
    lock:'<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    warning:'<svg viewBox="0 0 24 24"><path d="M12 3 2 21h20L12 3z"/><path d="M12 10v5M12 18h.01"/></svg>',
    info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/></svg>'
  };
  const toast=document.createElement("div");
  toast.className="sms-toast "+(type||"success");
  toast.setAttribute("role","status");
  toast.innerHTML='<div class="sms-icon">'+(icons[type]||icons.success)+'</div><div class="sms-body"><div class="sms-title"></div><div class="sms-message"></div><div class="sms-meta">now</div></div><button class="sms-close" type="button" aria-label="Close message">&times;</button>';
  toast.querySelector(".sms-title").textContent=title;
  toast.querySelector(".sms-message").textContent=message;
  const close=()=>{toast.classList.add("sms-hide");setTimeout(()=>toast.remove(),260);};
  toast.querySelector(".sms-close").onclick=close;
  box.appendChild(toast);
  requestAnimationFrame(()=>toast.classList.add("sms-show"));
  setTimeout(close,4300);
}

function loadState(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.items)return s;}catch(e){}return{items:{},savedAt:null};}
function save(){state.savedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){showSms("Couldn't save","Your browser blocked saving. Download a backup to be safe.","warning");}}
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
  if(!checked){showSms("That tick is final","Once it's done, it stays done.","lock");render();return;}
  if(!isUnlocked(step)){showSms("Step "+pad(step.n)+" is locked","Finish Step "+pad(step.n-1)+" first. This opens after that.","lock");render();return;}
  const cur={...(state.items[item.id]||{})};
  const wasDone=isDone(item.id);
  cur[kind]=1;
  if(kind==="p")cur.l=1;
  const nowIso=new Date().toISOString();
  if(cur.l&&!cur.lAt)cur.lAt=nowIso;
  if(cur.p&&!cur.pAt)cur.pAt=nowIso;
  state.items[item.id]=cur;
  if(isDone(item.id)&&!wasDone){
    cur.doneAt=nowIso;
    const d=new Date();d.setDate(d.getDate()+1);
    ensureMeta().reviews[item.id]={stage:0,next:isoLocal(d)};
  }
  save();
  const nowDone=isDone(item.id);
  if(stepDone(step)&&step.n<1000){
    selectedStep=step.n+1;playSound("step");confetti();
    setTimeout(()=>showSms("Step "+pad(step.n)+" done","Nice work. Step "+pad(step.n+1)+" is open now.","success"),60);
  }else if(nowDone&&!wasDone){
    playSound("topic");
  }else{
    playSound("tick");
  }
  render();
}
function detailHtml(item){
  const topic=item.text,main=MAP[item.id].step.main;
  const parts=topic.split(/,|\/|\band\b/).map(x=>x.trim()).filter(x=>x.length>2).slice(0,4);
  let seed=0;for(const c of item.id)seed=(seed*31+c.charCodeAt(0))>>>0;
  const pick=(arr,k)=>arr[(seed+(k||0))%arr.length];
  const first=parts[0]||topic;
  const overview=pick([
    `This is about ${topic}. Don't just read it — by the end you should be able to do it yourself, explain it in simple words, and use it on a real client's site without breaking anything.`,
    `Here you learn ${topic} properly. The goal is simple: understand how it works, try it with your own hands, and know what to check before you call it done.`,
    `${topic} sits inside ${main}, and it comes up in real client work more often than you'd expect. Learn it well here and you'll save yourself trouble later.`,
    `Think of this as a working skill, not a theory topic. You'll learn ${topic}, build a small example, and check it the way you'd check work before sending it to a client.`
  ],1);
  const learn=parts.map((x,i)=>pick([
    `Get clear on ${x} — what it does, when you'd use it, and when you'd leave it alone.`,
    `Understand ${x} in plain words first, then look at how it behaves on a real site.`,
    `Learn ${x} well enough to explain it to a client without jargon.`
  ],i+2)).concat([
    `See how this fits into the rest of ${main}, so it doesn't feel like a loose piece.`,
    "Note the English words clients use for this, so you can talk about it confidently."
  ]);
  const practice=[
    pick([
      `Build a small, clean example of ${topic} from scratch. No copying a full tutorial — struggle a little, that's where the learning is.`,
      `Open a test site and do ${topic} yourself, start to finish. If you get stuck, note exactly where.`,
      `Make a tiny working version of ${topic} first. Small and working beats big and broken.`
    ],3),
    "Check it on mobile and desktop. Look at the console, try empty fields, and try it as a lower user role.",
    "Change one thing on purpose — a different layout, a longer title, a missing image — and make sure it still holds up.",
    "Write three short lines in your notes: what you did, what went wrong, and how you fixed it."
  ];
  const deliverable=pick([
    `When you're done, you should have a working example you can show someone, a screenshot or two, and notes clear enough that future-you understands them.`,
    `You should end with proof, not just a tick: a tested example, screenshots, and a short note you could reuse in your portfolio.`,
    `The finish line is a result you'd be comfortable showing a client — tested, tidy, and explained in your own words.`
  ],4);
  const tools=pick([
    "Keep it simple: VS Code, your browser's DevTools, and a local or staging site. Take a backup before you touch anything that matters.",
    "You'll mostly need VS Code, DevTools, and a safe test site. Work on staging first, live site last — always in that order.",
    "Use a test site, DevTools, and a backup you trust. The tools are basic; the habit of testing before delivery is the professional part."
  ],5);
  const mistakes=[
    "Watching a video and ticking it off without building anything.",
    "Checking only on desktop, then finding the mobile layout broken later.",
    "Trying it straight on a live client site with no backup.",
    "Adding a plugin or snippet you don't understand, then wondering why the site got slow or unsafe."
  ];
  const keywords=[main,topic].concat(parts).slice(0,7);
  const deep=pick([
    `Go one layer deeper: where does the data come from, where does it go, who can change it, and what happens when someone enters something wrong? That's the difference between knowing a setting and knowing the job.`,
    `Ask yourself what breaks first. Slow loading, a security hole, bad SEO, a confused visitor — think through each one and you'll handle this like a professional.`,
    `The surface is easy. The real skill is knowing the edge cases: long content, missing data, wrong permissions, and a client asking for "one small change" later.`
  ],6);
  const workflow=[
    "Write down what \"done\" looks like in one clear sentence before you start.",
    "Take a backup and work somewhere safe — local or staging.",
    `Build the smallest working version of ${topic} and test it straight away.`,
    "Then polish: mobile layout, accessibility, security, and speed.",
    "Finish with screenshots and a short note, so the work is easy to show and repeat."
  ];
  const checklist=[
    "Desktop looks right — no sideways scrolling, nothing overlapping.",
    "Mobile looks right — buttons, icons, ticks and dropdowns all easy to see and tap.",
    "Console and error log are clean, or you understand every warning left.",
    "Permissions, validation and backups checked. Nothing private is exposed.",
    "Page still loads fast — images, scripts and plugins under control.",
    "You can explain what you did to a client in two simple sentences."
  ];
  const scenario=pick([
    `Say a client asks for ${topic}. Don't jump in. Confirm what they actually want, do it on staging, show them, then move it live. That order keeps you safe and makes you look professional.`,
    `On a real job this usually arrives as a short message from a client. Your job: ask one or two clear questions, build it safely, test it, and send a short update with a screenshot.`,
    `A client won't care how clever the method is. They care that it works, looks right on their phone, and didn't break anything else. Work with that in mind.`
  ],7);
  const interview=[
    `How would you explain ${topic} to a client who knows nothing technical?`,
    "What do beginners usually get wrong here?",
    "How would you test this before handing it over?",
    "Does this affect speed, security, SEO or the visitor's experience? How?"
  ];
  const revision="Come back to it tomorrow from memory, again next week inside a small project, and once more in a month by teaching it out loud in simple English. That's how it sticks.";
  const lessons=[1,2].map(i=>`Round ${i}: do ${topic} again, but change the situation — a different kind of business, a different layout, a different user role. Notice what feels easier the second time.`);
  const exercises=[1,2].map(i=>`Exercise ${i}: rebuild it under one new condition, test it, and explain your choices in a few lines of English.`);
  const projects=[`Build one realistic piece of work using ${topic} — real content, real images, mobile and desktop checks, and a short delivery note like you'd send a client.`];
  const troubleshooting=[
    "Change not showing? Check cache first, then whether you edited the right place — staging and live are easy to mix up.",
    "Mobile layout broken? Look for fixed widths, oversized images and long words at around 360px wide.",
    "Button or icon invisible? It's usually contrast, a broken SVG, or something sitting on top of it.",
    "Form doing nothing? Check validation, email settings, spam protection, the console and the logs — in that order.",
    "Site suddenly slow? Check image sizes, new plugins, extra scripts and whether caching is still on."
  ];
  const glossary=[
    `${main}: the bigger area this topic belongs to.`,
    "Staging: a safe copy of a site where you test before touching the live one.",
    "Backup: a copy of files and database you can restore if something goes wrong.",
    "Responsive: the layout adapts cleanly to phone, tablet and desktop.",
    "Accessibility: people using a keyboard or screen reader can still use it."
  ];
  const studyNotes=[1,2].map(i=>`Note ${i}: write what ${topic} does, the exact steps or settings you used, one mistake you made, and where you'd use it next.`);
  const testCases=[1,2].map(i=>`Test ${i}: try it on desktop and mobile, with a keyboard, with wrong or empty data, as a lower user role, and after a refresh.`);
  const resources=[
    `Start with the official documentation for ${topic} before random blog posts.`,
    `Search "${main} best practices" and compare two or three trusted sources.`,
    "Keep the WordPress developer handbook, an accessibility checklist and a speed guide within reach."
  ];
  const clientEmail=`Subject: Update on ${topic}\n\nHi,\n\nThis is done and tested on desktop and mobile — layout, function, security and speed all checked. Please have a look and tell me if you'd like anything adjusted.\n\nThanks`;
  const proposal=`If you pitch this work, keep it plain: what the client gets, that you'll work on staging with a backup, test on mobile and desktop, share screenshots, and can look after it afterwards with maintenance.`;
  const masterclass=[1,2].map(i=>`Level ${i}: repeat ${topic} with a harder requirement and a time limit. Measure how clean the result is, fix the weak spots, and turn it into portfolio proof.`);
  const labs=[1,2].map(i=>`Lab ${i}: change one thing at a time, watch what happens, check the logs, and write down what you learned before changing the next thing.`);
  const business=["Clients pay for a correct result, clear updates and no surprises. Agree the scope, test before you deliver, and offer maintenance as the natural next step."];
  const outcome="Tick Learned when you truly understand it. Tick Practice only after you've built it, tested it and written your notes. Once ticked, it stays ticked — so be honest with yourself.";
  const list=(title,arr)=>arr&&arr.length?`<h4>${title}</h4><ul>${arr.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
  return `<div class="detail">
    <h4>What this is</h4><p>${esc(overview)}</p>
    ${list("What to learn",learn)}${list("Try it yourself",practice)}
    <h4>What you should have at the end</h4><p>${esc(deliverable)}</p>
    <h4>Tools I'd use</h4><p>${esc(tools)}</p>
    ${list("Mistakes to avoid",mistakes)}
    <h4>Search terms</h4><div class="keywords">${keywords.map(x=>`<span>${esc(x)}</span>`).join("")}</div>
    <h4>Go a bit deeper</h4><p>${esc(deep)}</p>
    ${list("How I'd do it on a real job",workflow)}${list("Quick check before you call it done",checklist)}
    <h4>If a client asks for this</h4><p>${esc(scenario)}</p>
    ${list("Questions you should be able to answer",interview)}
    <h4>Come back to it</h4><p>${esc(revision)}</p>
    ${list("Practice rounds",lessons)}${list("Exercises",exercises)}${list("One real project",projects)}
    ${list("When something goes wrong",troubleshooting)}${list("Words to know",glossary)}
    ${list("Your notes",studyNotes)}${list("Ways to test it",testCases)}
    ${list("Where to look it up",resources)}
    <h4>A short client update you can copy</h4><p>${esc(clientEmail).split("\\n").join("<br>")}</p>
    <h4>If you're pitching this work</h4><p>${esc(proposal)}</p>
    ${list("Take it further",masterclass)}${list("Small experiments",labs)}
    ${list("The business side",business)}
    <h4>Before you tick it</h4><p>${esc(outcome)}</p>
    <h4>Your note or proof link</h4>
    <textarea class="topic-note" data-note-id="${item.id}" placeholder="Write what you built, or paste your GitHub / portfolio link here...">${esc((state.meta&&state.meta.notes[item.id])||"")}</textarea>
  </div>`;
}
function itemRow(item,mode){
  const s=itemState(item.id),done=isDone(item.id),step=MAP[item.id].step,locked=!isUnlocked(step);
  const row=document.createElement("div");
  row.className="item"+(done?" done":"")+(done&&mode==="detail"?" collapsed":"");
  row.innerHTML=`<div class="topic">${mode==="daily"&&SCHEDULE[item.id]?`<strong>${SCHEDULE[item.id].time} (${SCHEDULE[item.id].mins} min) - </strong>`:""}${esc(item.text)}
    <span class="tag ${item.tag}">${item.tag}</span>${done?' <span class="tag MUST">DONE</span>':s.l?' <span class="tag IMPORTANT">IN PROGRESS</span>':locked?' <span class="tag OPTIONAL">LOCKED</span>':SCHEDULE[item.id]&&SCHEDULE[item.id].date<todayIso()?' <span class="tag MUST">MISSED</span>':' <span class="tag PROJECT">PENDING</span>'}<br>
    <span class="datebadge">${SCHEDULE[item.id]?SCHEDULE[item.id].date+" - "+SCHEDULE[item.id].time:""}</span>
    <span class="muted" style="font-size:13px"> | ${esc(step.main)} - Step ${pad(step.n)}</span></div>
    <label class="check${s.l?" done-label":""}"><input type="checkbox" data-kind="l" ${s.l?"checked disabled":""} ${locked&&!s.l?"disabled":""}>Learned</label>
    <label class="check${s.p?" done-label":""}"><input type="checkbox" data-kind="p" ${s.p?"checked disabled":""} ${locked&&!s.p?"disabled":""}>Practice</label>
    ${mode==="detail"?(done?`<button type="button" class="detail-toggle" aria-expanded="false"><svg class="icon" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><span>Show details</span></button><div class="detail-wrap" hidden>${detailHtml(item)}</div>`:detailHtml(item)):""}`;
  row.querySelectorAll("input").forEach(cb=>cb.onchange=()=>toggle(item,cb.dataset.kind,cb.checked));
  const noteEl=row.querySelector(".topic-note");
  if(noteEl){noteEl.onchange=()=>{ensureMeta().notes[item.id]=noteEl.value.trim();save();showSms("Note saved","Kept with this topic.","success");};}
  const dtgl=row.querySelector(".detail-toggle");
  if(dtgl){dtgl.onclick=()=>{const wrap=row.querySelector(".detail-wrap");const open=wrap.hidden;wrap.hidden=!open;row.classList.toggle("collapsed",!open);dtgl.setAttribute("aria-expanded",String(open));dtgl.querySelector("span").textContent=open?"Hide details":"Show details";syncPanelHeights();};}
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
  document.getElementById("savedText").textContent=state.savedAt?"Saved "+new Date(state.savedAt).toLocaleString():"Your ticks save on their own.";
  document.getElementById("planText").innerHTML=
    `Your plan runs <strong>${PLAN.start} to ${PLAN.end}</strong> — ${PLAN.studyDays} study days, 5000 topics, one step at a time.<br>
     <strong>Weekdays:</strong> study 8:00-10:00 AM, before office. Nothing is scheduled in your 11:00 AM-11:00 PM office hours.<br>
     <strong>Saturday:</strong> 10:00 AM-12:00 PM and 2:00-4:00 PM. <strong>Sunday:</strong> just revision and anything left over.<br>
     Finish a step fully — Learned and Practice — and the next one opens. Ticks don't come off once they're on.`;
  document.getElementById("soundLabel").textContent=soundOn?"Sound On":"Sound Off";
  renderDaily();renderMissed();renderSteps();renderDashboard();syncPanelHeights();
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
  const input=document.getElementById("taskDate");const maxDate=maxAllowedDate();input.min=PLAN.start;input.max=maxDate;if(taskDate<PLAN.start)taskDate=PLAN.start;if(taskDate>maxDate)taskDate=maxDate;input.value=taskDate;document.getElementById("prevDay").disabled=taskDate<=PLAN.start;document.getElementById("nextDay").disabled=taskDate>=maxDate;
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
  if(dt.getDay()===0){box.innerHTML='<div class="notice">Sunday is a light day — revise what you did this week and clear anything left over. No new topics today.</div>';return;}
  if(!daily.length){box.innerHTML='<div class="notice">Nothing is planned for this date. Pick a day inside your plan.</div>';return;}
  if(!remaining.length){box.innerHTML='<div class="notice"><strong>That is today done.</strong> Finished topics hide themselves here. The next day\'s work shows up on its own.</div>';return;}
  remaining.forEach(item=>box.appendChild(itemRow(item,"daily")));
}
function renderMissed(){
  const missed=missedItems();
  const box=document.getElementById("missedTasks");box.innerHTML="";
  if(!missed.length){box.innerHTML='<div class="notice"><strong>Nothing missed.</strong> You are on track — keep going the same way.</div>';return;}
  const info=document.createElement("div");info.className="notice";
  info.innerHTML=`<strong>${missed.length} missed topic${missed.length===1?"":"s"}.</strong> Clear these first. Showing the oldest ${Math.min(missed.length,50)} topics.`;
  box.appendChild(info);
  missed.slice(0,50).forEach(item=>box.appendChild(itemRow(item,"daily")));
}
function renderSteps(){
  const list=document.getElementById("stepsList");list.innerHTML="";
  const current=STEPS.find(s=>!stepDone(s))||STEPS[STEPS.length-1];
  selectedStep=current.n;
  const hd=document.createElement("h3");hd.className="main-heading";hd.textContent=current.main;list.appendChild(hd);
  const p=stepPct(current);
  const btn=document.createElement("button");
  btn.className="step-btn active";
  btn.innerHTML=`<div style="display:block;text-align:left;color:#0f172a">
    <span class="pill">OPEN</span>
    <div style="display:block;font-weight:900;font-size:17px;color:#0f172a">Step ${pad(current.n)}</div>
    <div style="display:block;margin-top:7px;color:#334155;font-size:13px;line-height:1.5;font-weight:600">${esc(current.title)}</div>
    <div style="display:block;margin-top:7px;color:#52627a;font-size:13px">${current.items.filter(i=>isDone(i.id)).length}/${current.items.length} topics - ${p}%</div>
    <div class="bar" style="margin-top:9px;width:100%"><i style="width:${p}%"></i></div></div>`;
  list.appendChild(btn);
  let lastMain=current.main;
  for(let n=current.n+1;n<=1000;n++){
    const future=STEPS[n-1];
    if(future.main!==lastMain){
      const fh=document.createElement("h3");fh.className="main-heading";fh.textContent=future.main;list.appendChild(fh);
      lastMain=future.main;
    }
    const locked=document.createElement("button");
    locked.className="step-btn locked"+(n===current.n+1?" next-locked":" future-locked");
    if(n===current.n+1){
      locked.innerHTML=`<div style="display:block;text-align:left;color:#0f172a">
        <span class="pill locked">LOCKED</span>
        <div style="display:block;font-weight:900;font-size:17px;color:#0f172a">Step ${pad(n)}</div>
        <div style="display:block;margin-top:7px;color:#52627a;font-size:13px">Locked: first complete Step ${pad(current.n)}</div></div>`;
    }else{
      locked.innerHTML=`<div class="future-step-row"><span class="future-step-num">Step ${pad(n)}</span><span class="pill locked">LOCKED</span></div>
        <div class="future-step-main">${esc(future.main)}</div>`;
    }
    locked.onclick=()=>showSms("Step "+pad(n)+" is locked","Finish Step "+pad(current.n)+" first. Steps open one by one.","lock");
    list.appendChild(locked);
  }
  const doneSteps=STEPS.filter(s=>s.n<current.n&&stepDone(s));
  if(doneSteps.length){
    const dh=document.createElement("h3");dh.className="main-heading";dh.textContent="Completed Steps";list.appendChild(dh);
    doneSteps.forEach(s=>{
      const b=document.createElement("button");b.className="step-btn complete future-locked";
      b.innerHTML=`<div class="future-step-row"><span class="future-step-num">Step ${pad(s.n)}</span><span class="pill done">DONE</span></div><div class="future-step-main">${esc(s.main)}</div>`;
      b.onclick=()=>showSms("Step "+pad(s.n)+" is done","Already finished. Nice — keep moving forward.","success");
      list.appendChild(b);
    });
  }
  const step=current;
  const detail=document.getElementById("stepDetail");
  const visible=step.items.filter(matches);
  detail.innerHTML=`<div class="main-heading" style="position:static">${esc(step.main)}</div>
    <div class="section-kicker" style="margin-top:16px">Current Step Detail</div>
    <h2>Step ${pad(step.n)}</h2>
    <div class="muted">${esc(step.title)}</div>
    <div class="muted" style="margin-top:10px">${step.items.filter(i=>isDone(i.id)).length}/${step.items.length} topics complete - ${stepPct(step)}%.
    ${step.n<1000?"Completing all topics will unlock Step "+pad(step.n+1)+".":"This is the final step."}</div>
    <div class="bar" style="margin:12px 0"><i style="width:${stepPct(step)}%"></i></div>`;
  if(!visible.length)detail.innerHTML+='<div class="notice">No topics match the current search or filter in this step.</div>';
  visible.forEach(item=>detail.appendChild(itemRow(item,"detail")));
}

function statusCounts(){
  const t=todayIso();let done=0,progress=0,pending=0,missed=0,locked=0;
  ALL.forEach(({item,step})=>{
    const s=itemState(item.id);
    if(isDone(item.id))done++;
    else if(s.l)progress++;
    else if(!isUnlocked(step))locked++;
    else if(SCHEDULE[item.id]&&SCHEDULE[item.id].date<t)missed++;
    else pending++;
  });
  const todayItems=ALL.map(x=>x.item).filter(i=>SCHEDULE[i.id]&&SCHEDULE[i.id].date===taskDate);
  const revDue=Object.entries(ensureMeta().reviews).filter(([id,r])=>isDone(id)&&r.next<=t).length;
  return{done,progress,pending,missed,locked,todayDone:todayItems.filter(i=>isDone(i.id)).length,todayTotal:todayItems.length,revDue};
}
function addDaysIso(iso,days){const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+days);return isoLocal(d);}
function weekRange(){const t=new Date(todayIso()+"T12:00:00");const dow=(t.getDay()+6)%7;const mon=new Date(t);mon.setDate(t.getDate()-dow);return{start:isoLocal(mon),end:addDaysIso(isoLocal(mon),6)};}
function studyDaysSet(){
  const days=new Set();
  ALL.forEach(({item})=>{const s=itemState(item.id);if(s.doneAt)days.add(s.doneAt.slice(0,10));});
  Object.entries(ensureMeta().study).forEach(([d,m])=>{if(m>0)days.add(d);});
  return days;
}
function currentStreak(){
  const days=studyDaysSet();let streak=0;let cur=todayIso();
  if(!days.has(cur))cur=addDaysIso(cur,-1);
  while(days.has(cur)){streak++;cur=addDaysIso(cur,-1);}
  return streak;
}
function tabItems(){
  const t=todayIso();
  if(search.trim()){
    const q=search.trim().toLowerCase();
    return ALL.filter(({item})=>item.text.toLowerCase().includes(q)&&(priority==="all"||item.tag===priority)).map(x=>x.item);
  }
  if(taskTab==="done")return ALL.map(x=>x.item).filter(i=>isDone(i.id)).sort((a,b)=>String(itemState(b.id).doneAt||"").localeCompare(String(itemState(a.id).doneAt||"")));
  if(taskTab==="progress")return ALL.map(x=>x.item).filter(i=>itemState(i.id).l&&!isDone(i.id));
  if(taskTab==="missed")return missedItems();
  if(taskTab==="today")return ALL.map(x=>x.item).filter(i=>SCHEDULE[i.id]&&SCHEDULE[i.id].date===taskDate);
  if(taskTab==="revision")return ALL.map(x=>x.item).filter(i=>isDone(i.id)&&ensureMeta().reviews[i.id]).sort((a,b)=>ensureMeta().reviews[a.id].next.localeCompare(ensureMeta().reviews[b.id].next));
  return ALL.filter(({item,step})=>!isDone(item.id)&&isUnlocked(step)).map(x=>x.item);
}
function renderDashboard(){
  const box=document.getElementById("statusCards");if(!box)return;
  const c=statusCounts();
  const cards=[["Today",c.todayDone+"/"+c.todayTotal,"today"],["Done",c.done,"done"],["In Progress",c.progress,"progress"],["Pending",c.pending,"pending"],["Missed",c.missed,"missed"],["Revision Due",c.revDue,"revision"]];
  box.innerHTML=cards.map(([label,val,tab])=>`<button type="button" class="status-card${tab&&taskTab===tab&&!search.trim()?" active":""}" data-card-tab="${tab}"><b>${val}</b><span>${label}</span></button>`).join("");
  box.querySelectorAll("[data-card-tab]").forEach(b=>b.onclick=()=>{if(b.dataset.cardTab){taskTab=b.dataset.cardTab;renderDashboard();}});
  document.querySelectorAll("#taskTabs button").forEach(b=>{
    b.classList.toggle("active",b.dataset.tab===taskTab&&!search.trim());
    b.onclick=()=>{taskTab=b.dataset.tab;renderDashboard();};
  });
  const items=tabItems();
  const labels={pending:"Pending — work you can do now",done:"Done — finished topics, newest first",progress:"In Progress — learned, practice still left",missed:"Missed — clear these first",today:"Topics for the selected day",revision:"Revision — come back to these so they stick"};
  document.getElementById("taskListMeta").textContent=(search.trim()?`Search results across all steps: ${items.length} topic(s).`:labels[taskTab]+`: ${items.length} topic(s).`)+(items.length>10?" Showing first 10 — search to narrow it down.":"");
  const list=document.getElementById("taskList");list.innerHTML="";
  if(!items.length){list.innerHTML='<div class="notice">Nothing here yet. As you work, topics will show up in the right list on their own.</div>';}
  items.slice(0,10).forEach(item=>{
    if(taskTab==="revision"&&!search.trim()){
      const r=ensureMeta().reviews[item.id];const due=r.next<=todayIso();
      const row=itemRow(item,"task");
      const bar=document.createElement("div");bar.className="revision-bar";
      bar.innerHTML=`<span>${due?"<strong>Due now</strong>":"Next review: "+esc(r.next)} · Round ${r.stage+1} of 4 (1, 7, 30, 90 days)</span>`;
      const btn=document.createElement("button");btn.type="button";btn.className="primary";btn.textContent="Reviewed";
      btn.disabled=!due;
      btn.onclick=()=>{
        const gaps=[1,7,30,90];const nextStage=Math.min(r.stage+1,3);
        ensureMeta().reviews[item.id]={stage:nextStage,next:addDaysIso(todayIso(),gaps[nextStage])};
        save();playSound("topic");showSms("Revision done","Next one is on "+ensureMeta().reviews[item.id].next+".","success");render();
      };
      bar.appendChild(btn);row.appendChild(bar);list.appendChild(row);
    }else list.appendChild(itemRow(item,"task"));
  });
  // week + streak + study time
  const wk=weekRange();
  const doneThisWeek=ALL.filter(({item})=>{const s=itemState(item.id);return s.doneAt&&s.doneAt.slice(0,10)>=wk.start&&s.doneAt.slice(0,10)<=wk.end;}).length;
  const plannedThisWeek=ALL.filter(({item})=>SCHEDULE[item.id]&&SCHEDULE[item.id].date>=wk.start&&SCHEDULE[item.id].date<=wk.end).length;
  const study=ensureMeta().study;
  const minsWeek=Object.entries(study).filter(([d])=>d>=wk.start&&d<=wk.end).reduce((a,[,m])=>a+m,0);
  const minsTotal=Object.values(study).reduce((a,m)=>a+m,0);
  const streak=currentStreak();
  document.getElementById("weekBox").innerHTML=`<h3>This week</h3>
    <div class="week-line"><span>Topics done</span><b>${doneThisWeek}${plannedThisWeek?" / "+plannedThisWeek+" planned":""}</b></div>
    <div class="bar" style="margin:8px 0"><i style="width:${plannedThisWeek?Math.min(100,Math.round(doneThisWeek/plannedThisWeek*100)):0}%"></i></div>
    <div class="week-line"><span>Study streak</span><b>${streak} day${streak===1?"":"s"}</b></div>
    <div class="week-line"><span>Focus time this week</span><b>${minsWeek} min</b></div>
    <div class="week-line"><span>Focus time total</span><b>${minsTotal} min</b></div>
    <div class="week-line"><span>XP</span><b>${c.done*10+Math.floor(minsTotal/5)} XP · Level ${Math.floor((c.done*10+Math.floor(minsTotal/5))/500)+1}</b></div>
    <div class="mini-chart">${[6,5,4,3,2,1,0].map(back=>{const d=addDaysIso(todayIso(),-back);const n=ALL.filter(({item})=>{const s=itemState(item.id);return s.doneAt&&s.doneAt.slice(0,10)===d;}).length;return `<div class="mini-col"><i style="height:${Math.max(6,n*14)}px"></i><span>${d.slice(8)}</span><b>${n}</b></div>`;}).join("")}</div>
    <div class="muted" style="font-size:12px;text-align:center">Last 7 days — topics done</div>`;
  const na=document.getElementById("nextAction");
  if(na){
    let msg,tab;
    if(c.missed>0){msg=`<strong>Do this first:</strong> ${c.missed} missed topic(s) are waiting. Clear them before new work.`;tab="missed";}
    else if(c.revDue>0){msg=`<strong>Revision time:</strong> ${c.revDue} topic(s) are due for revision today.`;tab="revision";}
    else if(c.todayTotal>c.todayDone){msg=`<strong>Today's plan:</strong> ${c.todayTotal-c.todayDone} topic(s) left for today. Start with the first one.`;tab="today";}
    else if(c.progress>0){msg=`<strong>Almost there:</strong> ${c.progress} topic(s) are learned — finish their practice.`;tab="progress";}
    else{msg=`<strong>All clear.</strong> Open your current step below and keep the streak going.`;tab="pending";}
    na.innerHTML=`<span>${msg}</span><button type="button" class="primary" id="nextActionBtn">Open</button>`;
    document.getElementById("nextActionBtn").onclick=()=>{taskTab=tab;renderDashboard();document.getElementById("systemPanel").scrollIntoView({behavior:"smooth",block:"start"});};
  }
  // achievements
  const doneSteps=STEPS.filter(stepDone).length;
  const ach=[["First topic done",c.done>=1],["First step done",doneSteps>=1],["100 topics done",c.done>=100],["500 topics done",c.done>=500],["1000 topics done",c.done>=1000],["2500 topics done",c.done>=2500],["7-day streak",streak>=7],["30-day streak",streak>=30],["10 focus sessions",minsTotal>=250],["All 5000 topics",c.done>=5000]];
  document.getElementById("achievements").innerHTML=ach.map(([label,ok])=>`<span class="badge${ok?" earned":""}">${ok?"✓":"○"} ${label}</span>`).join("");
  // category progress
  const cats={};ALL.forEach(({item,step})=>{cats[step.main]=cats[step.main]||{done:0,total:0};cats[step.main].total++;if(isDone(item.id))cats[step.main].done++;});
  document.getElementById("categoryProgress").innerHTML=Object.entries(cats).map(([name,v])=>`<div class="cat-row"><div class="week-line"><span>${esc(name)}</span><b>${v.done}/${v.total}</b></div><div class="bar"><i style="width:${pct(v.done,v.total)}%"></i></div></div>`).join("");
  // backup status
  const lb=ensureMeta().lastBackupAt;
  const daysSince=lb?Math.floor((Date.now()-new Date(lb).getTime())/86400000):null;
  document.getElementById("backupStatus").textContent=!lb?"No backup downloaded yet. Download one from Search and Filters below — it keeps your progress safe.":daysSince>=7?`Last backup was ${daysSince} days ago. Time for a fresh one.`:`Backup is fresh (${daysSince===0?"today":daysSince+" day(s) ago"}).`;
}
let timerLeft=25*60,timerInt=null;
function drawTimer(){const el=document.getElementById("timerDisplay");if(el)el.textContent=String(Math.floor(timerLeft/60)).padStart(2,"0")+":"+String(timerLeft%60).padStart(2,"0");}
function logStudy(mins){const t=todayIso();ensureMeta().study[t]=(ensureMeta().study[t]||0)+mins;save();}

function syncPanelHeights(){
  const left=document.querySelector(".steps-panel"),right=document.getElementById("stepDetail");
  if(!left||!right)return;
  if(window.innerWidth<=900){left.style.height="";return;}
  left.style.height="0px";
  const h=right.offsetHeight;
  left.style.height=h+"px";
}
window.addEventListener("resize",syncPanelHeights);
window.addEventListener("load",syncPanelHeights);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(syncPanelHeights);
async function login(){
  const err=document.getElementById("loginError");
  const lockUntil=Number(localStorage.getItem("wp-app-lock-until")||0);
  if(Date.now()<lockUntil){
    err.textContent="Access denied.";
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
      err.textContent="Wrong password. That's 1 of 3 tries.";
    }else if(fails===2){
      err.textContent="Wrong again — 2 of 3. One more and access will be denied.";
      showSms("Wrong password again","One more wrong try and access will be denied.","warning");
    }else{
      localStorage.setItem("wp-app-lock-until",String(Date.now()+24*60*60*1000));
      localStorage.setItem("wp-app-fails","0");
      err.textContent="Access denied.";
      document.getElementById("forgotPanel").style.display="block";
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
document.getElementById("search").addEventListener("input",e=>{search=e.target.value;renderSteps();renderDashboard();});
document.getElementById("filter").addEventListener("change",e=>{filter=e.target.value;renderSteps();});
document.getElementById("priority").addEventListener("change",e=>{priority=e.target.value;renderSteps();renderDashboard();});
document.getElementById("taskDate").addEventListener("change",e=>{
  const maxDate=maxAllowedDate();
  if(e.target.value<PLAN.start){taskDate=PLAN.start;}
  else if(e.target.value>maxDate){showSms("Finish today first","Tomorrow opens once today's topics are done.","lock");taskDate=maxDate;}
  else taskDate=e.target.value;
  renderDaily();
});
document.getElementById("prevDay").onclick=()=>{if(taskDate<=PLAN.start)return;const d=new Date(taskDate+"T12:00:00");d.setDate(d.getDate()-1);taskDate=isoLocal(d);if(taskDate<PLAN.start)taskDate=PLAN.start;renderDaily();};
document.getElementById("nextDay").onclick=()=>{
  const d=new Date(taskDate+"T12:00:00");d.setDate(d.getDate()+1);
  const next=isoLocal(d),maxDate=maxAllowedDate();
  if(next>maxDate){showSms("Finish today first","Tomorrow opens once today's topics are done.","lock");return;}
  taskDate=next;renderDaily();
};
document.getElementById("todayBtn").onclick=()=>{taskDate=defaultDate();renderDaily();};
document.getElementById("exportBtn").onclick=()=>{
  ensureMeta().lastBackupAt=new Date().toISOString();save();renderDashboard();
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="wordpress-1000-steps-backup.json";a.click();URL.revokeObjectURL(a.href);
};
document.getElementById("importBtn").onclick=()=>document.getElementById("importFile").click();
document.getElementById("importFile").addEventListener("change",e=>{
  const file=e.target.files[0];if(!file)return;
  file.text().then(txt=>{
    try{const s=JSON.parse(txt);if(!s||typeof s.items!=="object")throw 0;state=s;ensureMeta();save();selectedStep=firstOpenStep();render();showSms("Backup is in","Your progress is updated.","success");}
    catch(err){showSms("That file won't work","It doesn't look like a progress backup.","warning");}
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
    msg.textContent="Sending it to GitHub...";
    await ghPut(path,code,message);
    msg.textContent="Done — your code is on GitHub: "+path;
    playSound("step");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("ghSyncBtn").onclick=async()=>{
  const msg=document.getElementById("ghMsg");
  try{msg.textContent="Saving your progress to GitHub...";
    await ghPut("progress/progress.json",JSON.stringify(state,null,2),"Sync learning progress");
    msg.textContent="Progress saved to GitHub.";playSound("topic");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("ghLoadBtn").onclick=async()=>{
  const msg=document.getElementById("ghMsg");
  try{msg.textContent="Getting your progress from GitHub...";
    const txt=await ghGet("progress/progress.json");
    const s=JSON.parse(txt);if(!s||typeof s.items!=="object")throw new Error("Invalid progress file.");
    state=s;ensureMeta();save();selectedStep=firstOpenStep();render();
    msg.textContent="Got it — progress loaded from GitHub.";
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
  try{msg.textContent="Sending your backup to Drive...";
    const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
    const r=await driveUpload("wordpress-1000-steps-backup.json",blob,"application/json");
    msg.textContent="Backup saved in Drive: "+r.name;playSound("topic");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("driveUploadBtn").onclick=async()=>{
  const msg=document.getElementById("driveMsg");
  try{
    const file=document.getElementById("driveFile").files[0];
    if(!file)throw new Error("Select a file first.");
    msg.textContent="Sending the file to Drive...";
    const r=await driveUpload(file.name,file,file.type);
    msg.textContent="File saved in Drive: "+r.name;playSound("topic");
  }catch(e){msg.textContent=e.message;}
};
document.getElementById("sendCodeBtn").onclick=()=>{
  const email=document.getElementById("recoveryEmail").value.trim();
  const msg=document.getElementById("forgotMsg");
  if(!email){msg.textContent="Type your email first.";return;}
  msg.textContent="Email recovery setup is pending. Connect Gmail/email service first; the code will be sent only to your configured email.";
};
document.getElementById("resetPasswordBtn").onclick=async()=>{
  const msg=document.getElementById("forgotMsg");
  msg.textContent="Password reset will work after email code setup is connected and verified.";
};
render();

document.getElementById("timerBtn").onclick=()=>{
  const btn=document.getElementById("timerBtn");
  if(timerInt){clearInterval(timerInt);timerInt=null;btn.textContent="Start";return;}
  btn.textContent="Pause";
  timerInt=setInterval(()=>{
    timerLeft--;drawTimer();
    if(timerLeft<=0){
      clearInterval(timerInt);timerInt=null;timerLeft=25*60;drawTimer();btn.textContent="Start";
      logStudy(25);playSound("step");showSms("Focus done","25 minutes logged. Take a short break.","success");renderDashboard();
    }
  },1000);
};
document.getElementById("timerReset").onclick=()=>{if(timerInt)clearInterval(timerInt);timerInt=null;timerLeft=25*60;drawTimer();document.getElementById("timerBtn").textContent="Start";};
document.getElementById("logTimeBtn").onclick=()=>{logStudy(15);showSms("Time logged","15 minutes added to today.","success");renderDashboard();};
document.getElementById("reportBtn").onclick=()=>{
  const rows=[["Step","Main Heading","Topic","Status","Scheduled Date","Done Date","Note"]];
  ALL.forEach(({item,step})=>{
    const s=itemState(item.id);
    const status=isDone(item.id)?"Done":s.l?"In Progress":!isUnlocked(step)?"Locked":SCHEDULE[item.id]&&SCHEDULE[item.id].date<todayIso()?"Missed":"Pending";
    rows.push([pad(step.n),step.main,item.text,status,SCHEDULE[item.id]?SCHEDULE[item.id].date:"",s.doneAt?s.doneAt.slice(0,10):"",ensureMeta().notes[item.id]||""]);
  });
  const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(",")).join("\n");
  const blob=new Blob([csv],{type:"text/csv"});const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="wordpress-progress-report.csv";a.click();URL.revokeObjectURL(a.href);
  showSms("Report ready","Your progress report is downloaded.","success");
};
document.getElementById("copySummaryBtn").onclick=async()=>{
  const c=statusCounts();
  const text=`My WordPress learning progress: ${c.done}/5000 topics done, ${c.pending} pending now, ${c.progress} in progress, ${c.missed} missed, streak ${currentStreak()} day(s).`;
  try{await navigator.clipboard.writeText(text);showSms("Summary copied","Paste it anywhere you like.","success");}
  catch(e){showSms("Copy did not work","Your browser blocked copying.","warning");}
};
drawTimer();
