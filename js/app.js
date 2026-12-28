'use strict';
const PAGES=['home','documents','review','linkedin','editor','import','applications','match','prepare','assistant','settings'];
let current=null,zoom=1;
function modal(title,body){const m=$('modal');m.replaceChildren(h('div',{className:'modal-head'},h('h3',{textContent:title}),h('button',{type:'button',className:'ghost',textContent:'Close',onclick:()=>m.close()})),body);if(!m.open)m.showModal()}
function go(hash){if(location.hash===hash)route();else location.hash=hash}
function route(){
  let[page,id]=location.hash.replace(/^#\/?/,'').split('/');
  if(!PAGES.includes(page))page=({resume:'documents',letter:'documents',tracker:'applications',ai:'assistant'})[page]||'home';
  if(page==='editor'){current=store.docs.find(d=>d.id===id);if(!current)page='documents'}
  for(const p of PAGES)$('page-'+p).hidden=p!==page;
  document.body.dataset.page=page;
  document.querySelectorAll('[data-nav]').forEach(a=>a.setAttribute('aria-current',a.dataset.nav===(page==='editor'||page==='import'?'documents':page)?'page':'false'));
  ({documents:renderDocs,editor:openEditor,applications:renderApps,home:renderHome,match:renderPickers,assistant:renderAssistant,import:resetImport,review:Reviewer.render,linkedin:LinkedIn.render,prepare:Coach.render})[page]?.();
  window.scrollTo(0,0);
}

/* Documents */
let filter='all';
function renderDocs(){
  const q=$('docSearch').value.toLowerCase();
  const list=store.docs.filter(d=>(filter==='all'||d.type===filter)&&d.name.toLowerCase().includes(q)).sort((a,b)=>b.updated-a.updated);
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
  const grid=$('docGrid');grid.replaceChildren(h('button',{type:'button',className:'doc new',onclick:newDialog},h('span',{textContent:'+'}),h('strong',{textContent:'New document'})));
  for(const d of list){
    const thumb=h('div',{className:'thumb'}),sheet=h('div');paintPaper(sheet,d);thumb.append(sheet);
    const open=h('button',{type:'button',className:'thumb-btn',onclick:()=>go('#editor/'+d.id)},thumb);open.setAttribute('aria-label','Open '+d.name);
    const act=(t,fn)=>h('button',{type:'button',className:'ghost',textContent:t,onclick:fn});
    grid.append(h('div',{className:'doc'},open,h('strong',{textContent:d.name}),h('small',{textContent:(d.type==='resume'?'Resume':'Cover letter')+', edited '+new Date(d.updated).toLocaleDateString('en-GB')}),
      h('div',{className:'actions'},act('Rename',()=>{const n=prompt('Document name',d.name);if(n?.trim()){d.name=n.trim();save();renderDocs()}}),act('Duplicate',()=>{store.docs.push({...JSON.parse(JSON.stringify(d)),id:uid(),name:d.name+' copy',updated:Date.now()});save();renderDocs()}),act('Delete',()=>{if(confirm('Delete “'+d.name+'”? This cannot be undone.')){store.docs=store.docs.filter(x=>x!==d);save();renderDocs()}}))));
  }
}
function create(type,name,data,design){const d=newDoc(type,name,data,design);store.docs.push(d);save();$('reviewForm').replaceChildren();go('#editor/'+d.id);return d}
function newDialog(){
  let type=filter==='letter'?'letter':'resume';
  const name=h('input',{placeholder:'Untitled'});
  const pick=(t,title,sub)=>{const b=h('button',{type:'button',className:'pick'},h('strong',{textContent:title}),h('small',{textContent:sub}));b.dataset.t=t;b.onclick=()=>{type=t;mark()};return b};
  const picks=h('div',{className:'grid2'},pick('resume','Resume or CV','Your experience, laid out on a page.'),pick('letter','Cover letter','A letter for one job.'));
  const mark=()=>picks.querySelectorAll('.pick').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===type)));mark();
  const first=store.docs.find(d=>d.type==='resume');
  modal('New document',h('div',{},picks,h('label',{className:'f'},'Name',name),h('div',{className:'actions'},
    h('button',{type:'button',textContent:'Continue',onclick:()=>{$('modal').close();const title=name.value.trim()||(type==='resume'?'Untitled resume':'Untitled letter');if(type==='resume')return chooseDesign(null,t=>create(type,title,null,{template:t}));create(type,title,{to:'',role:'',text:'',sender:first?.data.name||''})}}),
    h('button',{type:'button',className:'ghost',textContent:'Import a file',onclick:()=>{$('modal').close();go('#import')}}))));
}

/* Editor */
const TEMPLATES=['modern','classic','minimal','executive','compact','creative'];
const touched=()=>{current.updated=Date.now();save();updateAts();$('saveState').textContent=saveFailed?'Not saved':'Saved';paint()};
let activeSec=null;
function paint(){
  if(!current)return;paintPreview($("paper"),current);$("paper").style.zoom=zoom;highlight(activeSec);
  requestAnimationFrame(()=>{const p=$('paper');if(!p.offsetWidth)return;const probe=h('div');$('shotRoot').replaceChildren(probe);paintPaper(probe,current);const real=probe.scrollHeight;$('shotRoot').replaceChildren();const page=p.offsetWidth*297/210,m=current.design.margin*96/25.4;
    const pages=Math.max(1,Math.ceil((real-m-2)/(1122.5-m)));$('pageCount').textContent=pages===1?'1 A4 page':'About '+pages+' A4 pages';
    p.style.minHeight=page+'px';$('breaks').replaceChildren(...Array.from({length:pages-1},(_,i)=>{const b=h('i');b.style.top=(page+i*(page-m))*zoom+'px';b.dataset.label='Page '+(i+2);return b}))});
}
function highlight(sec){
  activeSec=sec;const p=$('paper');p.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));
  const el=sec&&p.querySelector(`[data-sec="${sec}"]`);p.classList.toggle('focusing',!!el);if(el)el.classList.add('on');return el;
}
// Saving a section clears the blur and zooms out to show the whole CV.
let editZoom=null;
function finishSection(){
  save();if(saveFailed)return;$('saveState').textContent='Saved';
  document.activeElement?.blur();highlight(null);
  const before=editZoom??zoom;
  setZoom(Math.min(before,($('stage').clientHeight-80)/Math.max(1123,$('paper').scrollHeight)));
  editZoom=before;$('stage').scrollTo({top:0,behavior:'smooth'});toast('Section saved.');
}
function resumeZoom(){if(editZoom!==null){const z=editZoom;editZoom=null;setZoom(z)}}
function setZoom(z){zoom=Math.min(1.5,Math.max(.35,z));$('sheetWrap').style.zoom=1;$('paper').style.zoom=zoom;$('zoomText').textContent=Math.round(zoom*100)+'%';paint()}
function openEditor(){
  if(!current)return;activeSec=null;editZoom=null;$('docName').value=current.name;$('saveState').textContent='Saved';
  const form=$('writePane');
  if(current.type==='resume')resumeForm(form,current.data,touched,new Set(['basics']),finishSection);
  else{const t=h('textarea',{rows:16,value:current.data.text});t.oninput=()=>{current.data.text=t.value;touched()};
    const draft=h('button',{type:'button',className:'ghost',textContent:'✦ Draft from my latest CV',onclick:async e=>{const cv=store.docs.filter(d=>d.type==='resume').sort((a,b)=>b.updated-a.updated)[0];if(!cv)return toast('Create a CV first.');if(t.value.trim()&&!confirm('Replace the letter text?'))return;const doc=current;e.target.disabled=true;try{const out=await AI.call(AI.RULES,`Write a concise cover letter for ${doc.data.role||'the role'} at ${doc.data.to||'the company'} using only this CV. Plain text.\n\n${resumeText(cv.data)}`);doc.data.text=out;save();if(current===doc)openEditor()}catch(err){toast(err.message)}e.target.disabled=false}});
    const box=h('div',{className:'sec'},field('Your name',current.data,'sender',touched),field('Recipient or company',current.data,'to',touched),field('Job title',current.data,'role',touched),h('label',{className:'f'},'Letter',t),draft);box.dataset.sec='letter';box.append(doneButton(finishSection));form.replaceChildren(box)}
  const s=current.design;
  $('templates').replaceChildren(...TEMPLATES.map(t=>{const b=h('button',{type:'button',className:'tpl',onclick:()=>{if(s.template===t)return;highlight(null);swapDesign(()=>{s.template=t;touched()});openDesign()}},h('i',{className:'mini t-'+t}),t[0].toUpperCase()+t.slice(1));b.dataset.t=t;return b}));
  for(const k of ['accent','size','leading','margin','gap']){const i=$('d-'+k);i.value=s[k];i.oninput=()=>{s[k]=k==='accent'?i.value:+i.value;touched()}}
  openDesign();tab('write');updateAts();
  setZoom(Math.min(1,($('stage').clientWidth-40)/794||1));
}
function openDesign(){document.querySelectorAll('.tpl').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===current.design.template)))}
function tab(t){document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));for(const x of ['write','design','check'])$(x+'Pane').hidden=x!==t;if(t==='check')renderCheck();if(t!=='write')highlight(null)}
function atsChecks(doc){
  const d=doc.data,roles=d.experience,bullets=roles.flatMap(e=>plain(e.text).split('\n')).map(x=>x.replace(/^•\s*/,'')).filter(Boolean),words=plain(d.summary).split(/\s+/).filter(Boolean).length;
  const date=/^(present|current|((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* |\d{1,2}\/)?(19|20)\d{2})$/i;
  return[[d.name&&d.email&&d.phone,'Name, email and phone are filled in'],[d.location,'Location is given'],[words>=30&&words<=80,'Summary is 30 to 80 words (now '+words+')'],[roles.length,'Work experience is listed'],
    [roles.length&&roles.every(e=>e.title&&e.org),'Every role has a title and employer'],[roles.length&&roles.every(e=>date.test(e.start.trim())&&date.test(e.end.trim())),'Every role has clear start and end dates'],
    [bullets.length&&bullets.filter(b=>/^(\w+ed|led|built|ran|made|won|cut|grew|managed?|deliver|support|maintain|coordinat|develop|analy[sz]|creat|design|train)/i.test(b)).length>=bullets.length/2,'At least half of role bullets start with an action verb'],
    [bullets.some(b=>/\d/.test(b)),'Some achievements include a number'],[d.education.length,'Education is listed'],[plain(d.skills),'Skills are listed'],[!d.photo,'No photo (recommended for UK applications)'],
    [resumeText(d).split(/\s+/).length<=900,'Length is within about two pages']];
}
function updateAts(){const b=$('atsChip');if(current?.type!=='resume'){b.hidden=true;return}const c=atsChecks(current);b.hidden=false;b.textContent='ATS checks '+c.filter(x=>x[0]).length+'/'+c.length}
function renderCheck(){
  const box=$('checkPane'),d=current.data,issues=[];
  if(current.type==='resume'){for(const[k,l]of [['name','your name'],['email','an email address'],['phone','a phone number']])if(!d[k])issues.push('Add '+l+'.');if(!plain(d.summary))issues.push('Add a short summary.');if(!d.experience.length)issues.push('Add at least one role.');if(!d.education.length)issues.push('Add your education.');d.experience.forEach(e=>{if(!e.start)issues.push(`“${e.title||'A role'}” has no start date.`);if(!plain(e.text))issues.push(`“${e.title||'A role'}” has no description.`)})}
  else if(d.text.length<200)issues.push('The letter is very short.');
  const out=h('div',{className:'ai-out',role:'status'}),ats=current.type==='resume'?h('ul',{className:'ats'},...atsChecks(current).map(([ok,t])=>h('li',{className:ok?'ok':'todo',textContent:t}))):null,job=h('textarea',{rows:6,placeholder:'Paste a job description (optional)'});
  box.replaceChildren(...(ats?[h('h3',{textContent:'ATS readiness'}),h('p',{className:'hint',textContent:'Common good practice. No check can guarantee how a particular employer system reads a CV.'}),ats]:[]),h('h3',{textContent:'Structure check'}),h('ul',{},...(issues.length?issues:['No structural gaps found.']).map(t=>h('li',{textContent:t}))),h('h3',{textContent:'AI review'}),job,h('button',{type:'button',textContent:'Review with AI',onclick:async()=>{out.textContent='Reviewing…';try{out.textContent=await AI.call(AI.RULES,`Review this document. List clarity and ATS readability fixes, then evidenced matches and gaps against the job if one is given.\n\nDOCUMENT:\n${docText(current)}\n\nJOB:\n${job.value}`)}catch(e){out.textContent=e.message}}}),out);
}
function fitOnePage(){
  const s=current.design,before={...s};const fits=()=>{paintPaper($("paper"),current);const p=$('paper');return p.scrollHeight<=p.offsetWidth*297/210+2};
  while(!fits()){if(s.gap>8)s.gap-=2;else if(s.margin>10)s.margin-=1;else if(s.leading>1.25)s.leading=+(s.leading-.05).toFixed(2);else if(s.size>9.5)s.size-=.5;else{Object.assign(s,before);paint();return toast('Too long for one readable page. Shorten some entries. Nothing was changed.')}}
  openEditor();tab('design');touched();toast('Fitted to one page.');
}

/* Import */
let draft=null;
function resetImport(){draft=null;$('reviewForm').replaceChildren();$('review').hidden=true;$('drop').hidden=false;$('importFile').value=''}
async function handleFile(file){
  if(!file)return;const status=$('importStatus');status.textContent='Reading '+file.name+'…';
  try{draft=await readFile(file);draft.name=file.name.replace(/\.\w+$/,'');draft.data=draft.type==='resume'?normaliseResume(draft.data):{to:'',role:'',text:'',sender:'',...draft.data};status.textContent='';showReview()}
  catch(e){status.textContent=e.message}
}
function showReview(){
  $('drop').hidden=true;$('review').hidden=false;const box=$('reviewForm'),side=$('reviewSide');
  if(draft.type==='resume')resumeForm(box,draft.data,()=>{},new Set(['basics','experience','education','skills','summary']));else box.replaceChildren(h('p',{textContent:'Cover letter ready to create.'}));
  side.replaceChildren();
  if(draft.unplaced?.length)side.append(h('h3',{textContent:'Not placed yet'}),h('pre',{textContent:draft.unplaced.join('\n')}));
  if(draft.raw){const ai=h('button',{type:'button',textContent:'✦ Sort again with AI',onclick:async()=>{if(!AI.ready)return AI.call('','').catch(()=>{});const d=draft;ai.disabled=true;ai.textContent='Reading with AI…';try{d.data=await AI.extract(d.raw);d.unplaced=[];if(draft===d)showReview()}catch(e){toast(e.message);ai.disabled=false;ai.textContent='✦ Sort again with AI'}}});
    side.append(h('p',{className:'hint',textContent:'Check each section. For unusual layouts, AI sorting is usually more accurate. It sends this CV text to your AI provider.'}),ai,h('details',{},h('summary',{textContent:'Original text'}),h('pre',{textContent:draft.raw})))}
}

/* Applications */
const COLS=['company','role','location','url','date','status','priority','followup','sponsorship','notes'];
function renderApps(){
  $('applicationRows').replaceChildren(...store.applications.map(a=>{const tr=h('tr');for(const k of ['company','role','date','status','followup','sponsorship','notes'])tr.append(h('td',{textContent:a[k]||''}));tr.append(h('td',{},h('button',{type:'button',className:'ghost',textContent:'Delete',onclick:()=>{if(confirm('Delete this application?')){store.applications.splice(store.applications.indexOf(a),1);save();renderApps()}}})));return tr}));
  $('noApps').hidden=!!store.applications.length;
}
const csvSafe=s=>{const v=String(s??'');return'"'+(/^[=+@\-\t\r]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"'};

/* Apply early */
const EARLY=['Search the job title and location','All filters: turn on "Under 10 applicants"','Set Date posted to past 24 hours or past week, then show results','Turn on "Set alert" at the top of the results','Read every application-form question and answer it truthfully'];
function setupEarly(){
  const done=new Set(readJSON('avanora-early')||[]),link=$('earlyLink');
  const url=()=>link.href='https://www.linkedin.com/jobs/search/?'+new URLSearchParams({keywords:$('earlyRole').value,location:$('earlyPlace').value,f_TPR:'r86400'});
  $('earlyRole').oninput=$('earlyPlace').oninput=url;url();
  $('earlyList').replaceChildren(...EARLY.map((t,i)=>h('label',{},h('input',{type:'checkbox',checked:done.has(i),onchange:e=>{e.target.checked?done.add(i):done.delete(i);localStorage.setItem('avanora-early',JSON.stringify([...done]))}}),t)));
}
const EXTRA=['avanora-review','avanora-proof','avanora-linkedin','avanora-coach','avanora-early'];

/* Job match and assistant */
function renderPickers(){for(const id of ['matchCv','askCv']){const s=$(id),v=s.value;s.replaceChildren(...store.docs.filter(d=>d.type==='resume').map(d=>new Option(d.name,d.id)));if(v)s.value=v;if(s.selectedIndex<0)s.selectedIndex=0}}
const picked=id=>store.docs.find(d=>d.id===$(id).value);
function renderAssistant(){renderPickers();$('aiSettingsBox').replaceChildren(KeyHelp.button(),AI.settings())}
function analyse(){
  const doc=picked('matchCv'),jd=$('jobDescription').value.trim(),box=$('findings');
  if(!doc)return box.textContent='Create or import a CV first.';
  if(jd.length<40)return box.textContent='Paste a job description of at least 40 characters.';
  const cv=resumeText(doc.data).toLowerCase();const stop=new Set('with from this that your their will have should must experience years role work working able using and the for you are our can plus into knowledge skills strong good including requirements essential desirable responsibilities team based about position company degree ability'.split(' '));
  const tokens=[...new Set((jd.toLowerCase().match(/[a-z][a-z+#.\-]{2,}/g)||[]).map(x=>x.replace(/[.\-]+$/,'')).filter(x=>x.length>1&&!stop.has(x)))];
  const has=t=>new RegExp('(^|[^a-z0-9+#])'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9+#])').test(cv);
  const yes=tokens.filter(has),no=tokens.filter(t=>!has(t));
  const chips=a=>h('p',{className:'chips'},...a.slice(0,40).map(t=>h('span',{textContent:t})));
  box.replaceChildren(h('p',{textContent:`${yes.length} of ${tokens.length} keywords appear in this CV. This is a word comparison, not a suitability score.`}),h('h3',{textContent:'Found'}),chips(yes),h('h3',{textContent:'Missing: add only if true'}),chips(no));
}

function renderHome(){Typewriter.mount($('heroType'))}

document.addEventListener('DOMContentLoaded',()=>{
  const root=document.documentElement,sw=$('dayNight');
  const theme=v=>{root.dataset.theme=v;sw.setAttribute('aria-checked',String(v==='dark'));try{localStorage.setItem('avanora-theme',v)}catch(e){}};
  theme(localStorage.getItem('avanora-theme')==='light'?'light':'dark');sw.onclick=()=>theme(root.dataset.theme==='dark'?'light':'dark');
  const lang=$('language');lang.value=localStorage.getItem('avanora-language')||'en';
  lang.onchange=()=>{const t=AV_I18N[lang.value]||AV_I18N.en;root.lang=lang.value;root.dir=['ar','ur'].includes(lang.value)?'rtl':'ltr';localStorage.setItem('avanora-language',lang.value);
    const idx={home:0,documents:1,applications:3,match:4,prepare:5,assistant:6};document.querySelectorAll('[data-nav] span').forEach(s=>{const k=s.parentElement.dataset.nav;if(k in idx)s.textContent=k==='documents'&&lang.value==='en'?'Documents':t[idx[k]]})};lang.onchange();
  let g=0;setInterval(()=>{if(document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches)return;g=(g+1)%AV_GREETINGS.length;const x=AV_GREETINGS[g];$('greeting').textContent=Array.isArray(x)?x[1]:x},3500);
  document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;renderDocs()});
  $('docSearch').oninput=renderDocs;$('newDoc').onclick=newDialog;
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
  $('docName').onchange=()=>{current.name=$('docName').value.trim()||current.name;$('docName').value=current.name;touched()};
  document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>{b.closest('details')?.removeAttribute('open');exportAs(b.dataset.export,current)});
  $('zoomIn').onclick=()=>{editZoom=null;setZoom(zoom+.1)};$('zoomOut').onclick=()=>{editZoom=null;setZoom(zoom-.1)};$('fitOne').onclick=fitOnePage;$('atsChip').onclick=()=>tab('check');
  $('writePane').addEventListener('focusin',e=>{const sec=e.target.closest('[data-sec]')?.dataset.sec;if(!sec||e.target.closest('.done'))return;resumeZoom();const el=highlight(sec);if(el){const st=$('stage');st.scrollTo({top:st.scrollTop+el.getBoundingClientRect().top-st.getBoundingClientRect().top-80,behavior:'smooth'})}});
  document.addEventListener('pointerdown',e=>{if(current&&!e.target.closest('#writePane,#paper,#modal'))highlight(null)});
  $('paper').onclick=e=>{const s=e.target.closest('[data-sec]');if(!s)return;e.preventDefault();resumeZoom();tab('write');const key=s.dataset.sec,top=key.split(':')[0];const d=$('writePane').querySelector(`details[data-sec="${top}"]`);if(d)d.open=true;const t=$('writePane').querySelector(`[data-sec="${key}"]`)||d;t?.scrollIntoView({block:'start',behavior:'smooth'});t?.querySelector('input:not([type=file]),textarea,.rt-area')?.focus({preventScroll:true});highlight(key)};
  const drop=$('drop');$('importFile').onchange=e=>handleFile(e.target.files[0]);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');handleFile(e.dataTransfer.files[0])};
  $('createImport').onclick=()=>{const d=draft;if(d.type!=='resume'||d.design)return create(d.type,d.name,d.data,d.design);chooseDesign(d.data,t=>create(d.type,d.name,d.data,{template:t}))};$('cancelImport').onclick=resetImport;
  $('applicationForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(!d.company.trim()||!d.role.trim())return;store.applications.push(d);save();renderApps();e.target.reset()};
  $('csv').onclick=()=>download('Avanora_Applications.csv','\ufeff'+[COLS.map(csvSafe).join(','),...store.applications.map(a=>COLS.map(k=>csvSafe(a[k])).join(','))].join('\r\n'),'text/csv;charset=utf-8');
  $('backup').onclick=()=>download('Avanora_Backup.json',JSON.stringify({...store,prepare:readJSON('avanora-prepare-v1'),extra:Object.fromEntries(EXTRA.map(k=>[k,readJSON(k)]))},null,2),'application/json');
  $('restore').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(!Array.isArray(o.docs)&&!(o.resume&&Array.isArray(o.applications)))throw Error('This is not an Avanora backup.');if(!confirm('Replace everything in this browser with the backup?'))return;store=migrate(o);save();if(o.prepare)localStorage.setItem('avanora-prepare-v1',JSON.stringify(o.prepare));for(const k of EXTRA)if(o.extra?.[k])localStorage.setItem(k,JSON.stringify(o.extra[k]));location.reload()}catch(err){toast('Restore failed: '+err.message)}e.target.value=''};
  $('analyse').onclick=analyse;setupEarly();
  $('ask').onclick=async()=>{const out=$('answer'),doc=picked('askCv'),q=$('question').value.trim();if(!q)return out.textContent='Type a question first.';out.textContent='Thinking…';try{out.textContent=await AI.call(AI.RULES,`CV:\n${doc?resumeText(doc.data):'(none)'}\n\nQUESTION:\n${q}`)}catch(e){out.textContent=e.message}};
  window.addEventListener('hashchange',route);route();
});
