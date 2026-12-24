import json,re,datetime
from pathlib import Path
from collections import Counter,OrderedDict
home=Path.home();folder=home/"workspace/wordpress-1000-steps"
old=(home/"workspace/wordpress-72-steps/data.js").read_text(encoding="utf-8")
m=re.search(r"const STEPS=(.*?);\nconst SCHEDULE",old,re.S); OLD=json.loads(m.group(1))
def main_for(n):
    ranges=[(2,"HTML Learning"),(4,"CSS Learning"),(7,"JavaScript Learning"),(9,"PHP Learning"),
    (11,"Git Learning"),(13,"GitHub and Developer Tools"),(16,"Full-Stack Foundations"),
    (21,"WordPress Basics"),(26,"WordPress Design and Editor"),(31,"WordPress Features"),
    (33,"ACF Learning"),(36,"WooCommerce Learning"),(39,"Website Types"),(41,"SEO Learning"),
    (45,"Speed and Security"),(49,"Hosting, Marketing and Analytics"),(54,"Theme and Plugin Development"),
    (61,"APIs and Advanced WordPress"),(65,"Client Work"),(69,"Troubleshooting and Launch"),
    (72,"Business and Practice Projects")]
    for end,name in ranges:
        if n<=end:return name
cats=OrderedDict()
for s in OLD:
    for item in s["items"]:
        cats.setdefault(main_for(s["n"]),[]).append(dict(item))
base_total=sum(len(v) for v in cats.values());print("base",base_total)
SUFFIXES=[
 "core concepts and professional terminology","step-by-step practical setup","advanced options and edge cases",
 "mobile and desktop responsive testing","accessibility and user experience checks","security hardening and permission checks",
 "speed optimisation and performance testing","SEO impact and search visibility","troubleshooting common errors",
 "client delivery workflow and documentation","portfolio project implementation","interview preparation and explanation practice",
 "maintenance, updates and long-term management","automation and workflow improvement","real business website scenario",
 "quality assurance checklist and final review"]
# expand each category proportionally to exactly 5000
targets={};assigned=0
for i,(cat,items) in enumerate(cats.items()):
    if i==len(cats)-1:targets[cat]=5000-assigned
    else:
        targets[cat]=round(len(items)*5000/base_total);assigned+=targets[cat]
flat=[]
for cat,items in cats.items():
    expanded=list(items);idx=0
    while len(expanded)<targets[cat]:
        src=items[idx%len(items)];suffix=SUFFIXES[(idx//len(items))%len(SUFFIXES)]
        expanded.append({"id":f"NEW-{len(flat)+len(expanded)+1}","text":f"{src['text']} - {suffix}","tag":src["tag"]})
        idx+=1
    for item in expanded:flat.append({"item":item,"main":cat})
assert len(flat)==5000,len(flat)
print(Counter(x["main"] for x in flat))
# 1000 steps x 5 topics
steps=[]
for i in range(1000):
    chunk=flat[i*5:(i+1)*5]
    steps.append({"n":i+1,"main":chunk[0]["main"],
      "title":" + ".join(x["item"]["text"] for x in chunk),
      "items":[x["item"] for x in chunk]})
# schedule: office protected
DUR={"MUST":12,"IMPORTANT":10,"ADVANCED":15,"OPTIONAL":8,"PROJECT":30}
START=datetime.date(2027,1,4);schedule={};daily={};d=START;idx=0
def fmt(mins):
    h,m=divmod(mins,60);return f"{h%12 or 12}:{m:02d} {'AM' if h<12 else 'PM'}"
while idx<len(flat):
    wd=d.weekday();cap=120 if wd<5 else (240 if wd==5 else 0)
    if cap:
        used=0;todays=[]
        while idx<len(flat) and used+DUR[flat[idx]["item"]["tag"]]<=cap:
            item=flat[idx]["item"];mins=DUR[item["tag"]]
            start_min=(8*60+used) if wd<5 else (10*60+used if used<120 else 14*60+(used-120))
            schedule[item["id"]]={"date":d.isoformat(),"time":fmt(start_min),"mins":mins}
            todays.append(item);used+=mins;idx+=1
        if todays:daily[d.isoformat()]=todays
    if idx<len(flat):d+=datetime.timedelta(days=1)
PLAN={"start":START.isoformat(),"end":d.isoformat(),"studyDays":len(daily),"steps":1000,"topics":5000}
print("plan",PLAN)

def detail(main,topic):
    parts=[x.strip() for x in re.split(r",|/|\band\b",topic) if len(x.strip())>2][:4] or [topic]
    return {
 "overview":f"This topic teaches {topic} as part of {main}. The professional goal is to understand the concept, build it without help, test it on mobile and desktop, and deliver it safely for an international client with clear documentation and measurable quality.",
 "learn":[f"Understand {p}: what it is, when to use it, how it works in a real project, and what can go wrong if it is configured incorrectly." for p in parts]+[
   f"Connect this topic with the complete {main} workflow so the skill is learned as part of a professional system, not in isolation.",
   "Learn the professional English vocabulary needed to explain this topic clearly to clients, managers and other developers."],
 "practice":[f"Build a small working example of {topic} yourself from a clean test environment, without copying a complete tutorial solution.",
   "Test desktop and mobile layouts, browser console, error logs, empty states, error states and different user roles.",
   "Change one requirement on purpose and update the solution professionally, then document what changed and why.",
   "Write short English notes covering the problem, solution, tools, tests and final result for your portfolio."],
 "deliverable":f"Final deliverable: a tested, documented result that demonstrates {topic}, with screenshots and notes ready for portfolio or client review.",
 "tools":"Recommended tools: VS Code, browser DevTools, LocalWP or staging, backup system and a written QA checklist. Always test before live delivery.",
 "mistakes":["Watching a tutorial and marking the topic complete without building it yourself.",
   "Testing only on desktop and ignoring mobile alignment, icons, dropdowns and overflow.",
   "Working directly on a live client website without backup, staging or rollback plan.",
   "Using plugins or code snippets without understanding security, speed and maintenance impact."],
 "keywords":list(dict.fromkeys([main,topic]+parts+["WordPress best practices","client project"]))[:7],
 "deep":f"Deep understanding: {topic} is not only a setting, tag, function or plugin option. In professional work you must understand input, process, output, failure cases and maintenance cost. Ask what data enters the system, where it is stored, who can change it, how it is displayed, how it is secured, and how it affects speed, SEO and user experience.",
 "workflow":["Read the requirement and write the expected result in one clear English sentence.",
   "Prepare a safe test environment, take a backup and record the starting state.",
   f"Build the smallest working version of {topic} and test it immediately.",
   "Improve mobile layout, accessibility, security, speed and edge cases one layer at a time.",
   "Document the final method with screenshots and short English notes before marking complete."],
 "checklist":["Desktop layout checked with no horizontal scrolling, overlap or clipped text.",
   "Mobile layout checked and all buttons, icons, ticks and dropdowns are clearly visible.",
   "Console and error logs checked; warnings fixed or clearly understood.",
   "Security checked for permissions, validation, escaping, backups and private data.",
   "Performance checked for images, scripts, queries and unnecessary plugins.",
   "Client explanation prepared in simple professional English."],
 "scenario":f"Client scenario: an international client asks for {topic} and expects a clean result, clear update and no damage to the existing website. Confirm the requirement, work on staging, test mobile and desktop, share progress and deliver with documentation.",
 "interview":[f"How would you explain {topic} to a non-technical client in two simple sentences?",
   "What common mistakes do developers make here, and how do you prevent them?",
   "How would you test this feature before client delivery?",
   "How does this topic affect security, speed, SEO or user experience?"],
 "revision":"Revision plan: repeat after one day from memory, after one week inside a small project, and after one month by teaching it in simple English.",
 "lessons":[f"Lesson {i+1}: professional mastery of {topic} requires deliberate practice. Repeat the core task with a different business type, layout, user role and failure case. Record time, errors and quality checks. Compare your result with professional websites and improve design, code or settings, security, speed and client communication in every repetition." for i in range(2)],
 "exercises":[f"Exercise {i+1}: build, test and document {topic} under a new condition, then explain the result in professional English and save proof for your portfolio." for i in range(8)],
 "projects":[f"Project {i+1}: create a realistic business feature using {topic}, with real content, mobile and desktop testing, security checks, speed checks and a client delivery note." for i in range(4)],
 "troubleshooting":["Change does not appear: check cache, correct location, user role and staging versus live.",
   "Mobile layout breaks: check fixed widths, images, long words, grid columns and overflow at 360px.",
   "Button or icon invisible: check colour contrast, SVG code, z-index and focus states.",
   "Feature fails silently: check validation, email, spam protection, console and server logs.",
   "Website becomes slow: check images, plugins, scripts, queries, caching and external requests.",
   "Security warning: check permissions, updates, passwords, exposed files and unsafe input."],
 "glossary":[f"{main}: the main learning area containing this topic.",
   "Staging: a safe website copy for testing before live changes.",
   "Backup: files and database copy that can be restored after damage.",
   "Responsive design: layout that adapts cleanly to mobile, tablet and desktop.",
   "Accessibility: design and code that keyboard and screen-reader users can use.",
   "Validation and escaping: checking input and safely displaying data."],
 "studyNotes":[f"Study note {i+1}: summarise {topic}, record exact settings or code, errors faced, fixes applied, client explanation and the next project where this skill will be repeated." for i in range(8)],
 "testCases":[f"Test case {i+1}: verify {topic} on desktop, mobile, keyboard navigation, invalid data, lower user role, refresh, cache clear and long-content conditions." for i in range(8)],
 "resources":[f"Search official documentation for {topic} before random blog posts.",
   f"Search {main} best practices and compare professional opinions.",
   "Search WordPress developer handbook, accessibility checklist, responsive testing, security checklist and speed optimisation guide."],
 "clientEmail":f"Subject: Update on {topic}\\n\\nHello,\\n\\nI have completed the requested work related to {topic}. It has been tested on desktop and mobile, including layout, functionality, security and performance. Please review the result and let me know if you would like any adjustment.\\n\\nThank you.",
 "proposal":f"Proposal points for {topic}: confirm the business goal, define the deliverable, work on staging with backup, test mobile and desktop, check security and speed, provide screenshots and offer maintenance after delivery.",
 "masterclass":[f"Masterclass {i+1}: repeat {topic} with harder requirements, measure quality, remove weaknesses, document the professional method and turn the result into portfolio proof that international clients can trust." for i in range(8)],
 "labs":[f"Lab {i+1}: change one variable at a time in {topic}, observe mobile and desktop results, check logs, write the conclusion, restore the correct version and repeat with a harder condition." for i in range(8)],
 "business":[f"Business lesson {i+1}: clients pay for correct results, clear communication, safe delivery and confidence. Define scope, avoid unlimited revisions, test before delivery and offer maintenance as the next step." for i in range(2)],
 "outcome":"Completion rule: tick Learned only after you understand the concept, and Practice only after you build, test and document it yourself. Completed ticks cannot be undone."}

for step in steps:
    for item in step["items"]:
        d=detail(step["main"],item["text"])
        for k in ["projects","studyNotes","labs","business"]:d.pop(k,None)
        d["lessons"]=d["lessons"][:2];d["masterclass"]=d["masterclass"][:2]
        d["exercises"]=d["exercises"][:2];d["testCases"]=d["testCases"][:2]
        item["detail"]=d
data_out=f"const STEPS={json.dumps(steps,ensure_ascii=False)};\nconst SCHEDULE={json.dumps(schedule)};\nconst PLAN={json.dumps(PLAN)};\n"
css=(folder/"styles.css").read_text(encoding="utf-8")
app=(folder/"app.js").read_text(encoding="utf-8")
template=(folder/"template.html").read_text(encoding="utf-8")
single=template.replace("__CSS__",css).replace("__DATA__",data_out).replace("__APP__",app)
out=home/"workspace/your_files/wordpress-1000-steps-app.html"
out.write_text(single,encoding="utf-8")
print(out,out.stat().st_size,round(out.stat().st_size/1048576,2),"MB")
