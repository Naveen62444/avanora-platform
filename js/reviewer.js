'use strict';
// CV Reviewer and Editor: separate from the builder. One step at a time; the original CV is never changed.
const Reviewer=(()=>{
  const KEY='avanora-review',K=Kit,{json,list,str,btn,table,tag,bullets,card,field,input,bar}=K;
  const STEPS=['Add CV and job','File check','Scorecard and proof','Recruiter view','Your answers','Rewrite','Final and download'];
  const RUBRIC=[['must','Must-haves shown with evidence',40],['six','6-second test: title, summary and latest role say "already does this job"',20],['results','Results, not duties',20],['words',"Uses the posting's words",10],['ats','ATS-safe format',10]];
  const blank=()=>({step:0,reached:0,src:null,job:{title:'',company:'',level:'',location:'',jd:''},terms:null,card:null,view:null,answers:{},draft:null,final:null,market:null,posts:'',design:{template:'minimal',accent:'#0e7f8c'}});
  let S=K.read(KEY,blank());
  const save=()=>K.write(KEY,S),persist=window.save;
  const box=()=>$('reviewBox');
  const goStep=n=>{S.step=n;S.reached=Math.max(S.reached,n);save();render();window.scrollTo(0,0)};
  const clearFrom=n=>{if(n<=1){S.terms=null;S.market=null}if(n<=2)S.card=null;if(n<=3){S.view=null;S.answers={}}S.draft=null;S.final=null;S.reached=Math.min(S.reached,n)};
  const cvText=()=>S.src.lines.join('\n').slice(0,30000);
  const jobText=()=>`JOB: ${S.job.title} at ${S.job.company}${S.job.level?', level '+S.job.level:''}${S.job.location?', '+S.job.location:''}\n${S.job.jd.slice(0,15000)}`;
  const material=()=>`CV:\n${cvText()}\n\nPROOF LIST:\n${K.proofText()||'(none)'}\n\n${jobText()}`;
  const answersText=()=>Object.entries(S.answers).filter(([,v])=>v&&String(v).trim()).map(([q,v])=>q+' -> '+v).join('\n');
  const next=(label,n,enabled=true)=>h('div',{className:'actions step-nav'},n>1?btn('Back',()=>goStep(n-2),'ghost'):null,h('button',{type:'button',textContent:label,disabled:!enabled,onclick:()=>goStep(n)}));
  const nav=n=>next('Continue to '+STEPS[n].toLowerCase(),n);

  /* 1: inputs */
  function step0(){
    const status=h('p',{className:'hint',role:'status',textContent:S.src?`Using: ${S.src.name}`:'No CV added yet.'});
    const use=src=>{clearFrom(1);S.src=src;save();status.textContent='Using: '+src.name};
    const file=h('input',{type:'file',id:'rvFile',accept:'.pdf,.docx,.txt,.md',onchange:async e=>{const f=e.target.files[0];if(!f)return;status.textContent='Reading your file…';try{use(await Checks.fromFile(f))}catch(err){status.textContent=err.message}}});
    const pick=K.cvSelect('',id=>{const d=store.docs.find(x=>x.id===id);if(d)use(Checks.fromDoc(d))},'Choose one of your Documents…');pick.id='rvPick';
    const paste=h('textarea',{rows:5,id:'rvPaste',onchange:e=>{if(e.target.value.trim().length>80)use(Checks.fromText(e.target.value))}});
    const set=k=>v=>{S.job[k]=v;clearFrom(1);save()};
    const f=(label,k,o)=>field(label,input(S.job[k],set(k),{id:'rv_'+k,...o}));
    const go=h('button',{type:'button',textContent:'Check my CV',onclick:()=>{
      if(!S.src)return toast('Add your CV first.');
      if(S.job.jd.trim().length<80)return toast('Paste the full job description. It is needed before any scoring or rewriting.');
      if(!S.job.title.trim())return toast('Add the exact job title from the post.');
      goStep(1)}});
    return[h('div',{className:'two'},
      card('Your CV',field('Upload a file (Word or PDF is best)',file),field('Or use one from Documents',pick),h('details',{},h('summary',{textContent:'Or paste text (layout cannot be checked)'}),paste),status,K.proofForm()),
      card('The job',f('Exact job title','title'),f('Company','company'),h('div',{className:'grid2'},f('Level (optional)','level'),f('Location or remote (optional)','location')),f('Full job description','jd',{rows:12,placeholder:'Paste the whole job post'}))),
      h('div',{className:'actions'},go)];
  }

  /* 2: file check */
  function localResult(){return Checks.all(S.src,S.job,S.terms||Checks.basicKeywords(S.job.jd))}
  function step1(){
    const r=localResult(),lines=S.src.lines.slice(0,15);
    const notes=[];
    if(S.src.facts.columns)notes.push('Columns are likely to be merged or reordered.');
    if(S.src.facts.tables)notes.push('Table cells may be read in an unexpected order.');
    if(S.src.facts.textboxes)notes.push('Text boxes may be read out of place or skipped.');
    if(S.src.facts.edgeContact)notes.push('Details in the header or footer may be lost.');
    if(S.src.facts.scan)notes.push('Nothing could be read: the file is an image.');
    const kwText=input((S.terms||Checks.basicKeywords(S.job.jd)).map(k=>k.term).join(', '),()=>{},{rows:3,id:'rvTerms'});
    const smart=K.run('✦ Read the keywords from the post with AI',async()=>{
      const j=await json(`List the hard skills, tools, certifications and industry terms in this job post, must-haves first, at most 35, no soft skills. Do not pad the list. For each give "variants": other wordings of the same thing that appear in the CV.\nJSON: {"terms":[{"term":"","must":true,"variants":[""]}]}\n\n${jobText()}\n\nCV:\n${cvText()}`);
      S.terms=list(j.terms).slice(0,35).map(t=>({term:str(t.term),must:!!t.must,variants:list(t.variants).map(str)})).filter(t=>t.term);save();render()},'ghost');
    return[
      card('Verdict',h('p',{className:'verdict'},tag(r.verdict)),h('p',{className:'hint',textContent:'These are checks, not an ATS score. Every company sets its software up differently.'}),table(['Check','Result','Proof','Exact fix'],r.checks.map(c=>[c.name,tag(c.result),c.proof,c.fix]))),
      card('What software reads first',h('pre',{id:'rvFirst',textContent:lines.join('\n')||'(no text could be read)'}),h('p',{className:'hint',textContent:(S.src.kind==='file'?'Taken in the file\'s own order, which is close to what an ATS sees. ':'')+(notes.join(' ')||'Nothing obviously scrambled, merged or lost.')})),
      r.problems.length?card('Layout problems',table(['Section','Line or element','What goes wrong','How to fix','Severity'],r.problems.map(p=>[p.section,p.line,p.problem,p.fix,tag(p.severity)]))):null,
      card('Keywords',table(['Keyword','Need','Status','Your line','Where it should go'],r.keywords.map(k=>[k.term,k.must?'Must-have':'Nice-to-have',tag(k.status),k.quote,k.where])),
        h('p',{className:'hint',textContent:S.terms?'List read by AI. Edit it if something is wrong.':'This is a basic list. Edit it, or let AI read the post.'}),kwText,h('div',{className:'actions'},btn('Use my edited list',()=>{S.terms=kwText.value.split(/,|\n/).map(t=>t.trim()).filter(Boolean).slice(0,35).map(term=>({term,must:true,variants:[]}));save();render()},'ghost')),smart),
      card('Dates',h('p',{textContent:r.dates.math}),r.dates.issues.length?table(['Job','Now','Problem','Fix'],r.dates.issues.map(i=>[i.job,i.now,i.problem,i.fix])):h('p',{textContent:'Your dates read cleanly.'})),
      card('Also check',h('h3',{textContent:'Dealbreakers'}),r.dealbreakers.length?bullets(r.dealbreakers):h('p',{textContent:'None found by these checks.'}),h('h3',{textContent:'Red flags'}),r.red.length?bullets(r.red):h('p',{textContent:'None found.'}),h('h3',{textContent:'What the post asks applicants to do'}),r.instructions.length?bullets(r.instructions):h('p',{textContent:'No special instructions spotted. Read the post once more.'}),h('p',{className:'hint',textContent:'Answer application-form questions truthfully: yes/no questions can screen you out before anyone opens your CV.'})),
      card('How your sections were sorted',h('p',{textContent:`${S.src.data.experience.length} jobs, ${S.src.data.education.length} education, ${S.src.data.projects.length} projects. The rewrite is built from these.`}),
        h('details',{},h('summary',{textContent:'Show what was read'}),h('pre',{textContent:resumeText(S.src.data)})),unplacedNote(),
        S.src.kind==='doc'?null:K.run('✦ Sort the sections again with AI',async()=>{S.src.data=await AI.extract(cvText());S.src.unplaced=[];clearFrom(2);save();render()},'ghost')),
      nav(2)];
  }

  const unplacedNote=()=>S.src.unplaced?.length?h('div',{className:'notice'},h('p',{textContent:'These lines did not fit any section and will not be in the new CV unless you add them:'}),h('pre',{textContent:S.src.unplaced.join('\n')})):null;
  /* 3: scorecard and proof */
  async function buildCard(){
    const j=await json(`Act as the hiring manager for this job. 1) Build the scorecard you would likely use: kinds "Knockout", "Required evidence", "Nice-to-have", "Claim needing proof". Quote the post for each line and set basis to "stated" or "my guess". 2) The one thing this hire most likely has to get done in their first 90 days. 3) Match every line to something true from the CV or proof list: rating "strong", "weak", "missing" or "contradicts", quoting the proof exactly, and what you would still ask. 4) Risky claims: inflated, a number with no starting point, a tool not shown in use, or dates/titles that do not line up.\nJSON: {"first90":"","lines":[{"kind":"","line":"","quote":"","basis":"","proof":"","rating":"","ask":""}],"risky":[{"claim":"","why":"","honest":""}]}\n\n${material()}`);
    S.card={first90:str(j.first90),lines:list(j.lines),risky:list(j.risky)};save();render();
  }
  function step2(){
    const c=S.card;
    return[card('Scorecard and your proof',h('p',{textContent:'The scorecard the hiring manager is likely using, with every line matched to something true about you.'}),K.needKey('The scorecard'),K.run(c?'Build it again':'Build the scorecard',buildCard)),
      c?card('First 90 days',h('p',{textContent:c.first90})):null,
      c?card('Line by line',table(['Scorecard line','From the post','Your proof','Rating','Still to ask'],c.lines.map(l=>[h('span',{},h('small',{textContent:str(l.kind)+' · '}),str(l.line)),`"${str(l.quote)}" (${str(l.basis)})`,l.proof||'—',tag(str(l.rating)),l.ask]))):null,
      c&&c.risky.length?card('Claims that could fall apart in an interview',table(['Claim','Why','Say it honestly'],c.risky.map(r=>[r.claim,r.why,r.honest]))):null,
      nav(3)];
  }

  /* 4: recruiter view and score */
  const clamp=(n,m)=>Math.max(0,Math.min(m,Math.round(+n||0)));
  const total=sc=>RUBRIC.reduce((n,[k,,m])=>n+clamp(sc?.[k]?.points,m),0);
  const meter=(label,sc)=>h('div',{className:'meter'},h('div',{className:'meter-main'},h('strong',{textContent:label}),h('b',{textContent:total(sc)}),h('code',{textContent:bar(total(sc),100)})),...RUBRIC.map(([k,name,m])=>h('div',{className:'meter-line'},h('code',{textContent:bar(clamp(sc?.[k]?.points,m),m)}),h('span',{textContent:`${clamp(sc?.[k]?.points,m)}/${m} ${name}. ${str(sc?.[k]?.why)}`}))));
  const scorePrompt=`Score the CV for this job with this rubric, honestly and without inflating: ${RUBRIC.map(([k,n,m])=>`"${k}" ${n} (0-${m})`).join('; ')}. First pick 5 to 7 must-haves and note their exact words. Give each rubric line points and a one-line reason.\n"score":{"must":{"points":0,"why":""},"six":{"points":0,"why":""},"results":{"points":0,"why":""},"words":{"points":0,"why":""},"ats":{"points":0,"why":""}},"musthaves":[{"words":"","shown":true,"evidence":""}]`;
  async function buildView(){
    const j=await json(`Act as a senior recruiter at ${S.job.company||'this company'}, then as its ATS and a hiring manager looking at CV number 200. Be brutally honest.\n${scorePrompt}\nAlso: the line where you would stop reading and why; strongest and weakest section, one line each; 3 red flags spotted in 10 seconds; the first thing you would doubt; the top 5 missing keywords; every skill you would screen for in order of importance with status "clear", "hidden" or "missing" (for hidden quote the line and rewrite it using only real facts); whether it likely passes the ATS and the parser risks; sections you would skip and why; pile "yes", "maybe" or "no"; for each section its weakest line, why, and what the job asks that the CV does not show; up to 8 quick questions for the candidate (which missing keywords they really used and where, real dates, numbers).\nJSON: {"score":{},"musthaves":[],"stop":{"line":"","why":""},"strongest":"","weakest":"","flags":[""],"doubt":"","missing":[""],"screen":[{"skill":"","status":"","line":"","rewrite":""}],"ats":{"likely":true,"risks":[""]},"skip":[{"section":"","why":""}],"pile":"","weak":[{"section":"","line":"","why":"","asks":""}],"questions":[""]}\n\n${material()}`);
    clearFrom(3);S.view=j;S.reached=3;save();render();
  }
  function market(){
    const posts=input(S.posts,v=>{S.posts=v;save()},{rows:5,id:'rvPosts',placeholder:'Paste 5 to 10 job posts, with a line of --- between them'});
    const shape='{"posts":[{"company":"","title":"","location":"","link":"","keywords":[{"k":"","type":"technical|tool|soft skill|certification"}]}],"grouped":"which words you counted as the same"}';
    const count=(j,links)=>{const seen=new Set(),kept=[];
      for(const p of list(j.posts)){const key=(str(p.company)+'|'+str(p.title)+'|'+str(p.location)).toLowerCase();if(seen.has(key)||!list(p.keywords).length)continue;if(links&&!links.has(str(p.link)))continue;seen.add(key);kept.push(p)}
      const tally={};for(const p of kept){const once=new Set();for(const k of list(p.keywords)){const term=str(k.k).trim(),id=term.toLowerCase();if(!id||once.has(id))continue;once.add(id);(tally[id]||={term,type:str(k.type),n:0}).n++}}
      const top=Object.values(tally).sort((a,b)=>b.n-a.n).slice(0,15);
      S.market={posts:kept.map(p=>[str(p.company),str(p.title),str(p.location),str(p.link)]),grouped:str(j.grouped),top};save();render()};
    const m=S.market;
    return h('details',{className:'card',open:!!m},h('summary',{textContent:'Optional: check the whole market, not one post'}),
      h('p',{className:'hint',textContent:'Counts which keywords appear across many posts. A website cannot read job boards by itself: paste posts, or let Claude search (your provider charges for this, and it may find far fewer than 50).'}),posts,
      h('div',{className:'actions'},
        K.run('Count keywords in my pasted posts',async()=>{if(S.posts.trim().length<200)throw Error('Paste the posts first.');count(await json(`Extract each separate job post below. Do not invent posts or links.\nJSON: ${shape}\n\n${S.posts.slice(0,60000)}`))}),
        K.run('Search the web with Claude',async()=>{const r=await AI.search(`Find current job posts for "${S.job.title}" in "${S.job.location||'United Kingdom'}"${S.job.level?' at '+S.job.level+' level':''}, up to 50, from company career pages and public job boards. Only include a post if you read its requirements, with the exact link from your search results. Never invent posts. Finish with one JSON object only: ${shape}`);const t=r.text;count(JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)),r.links)},'ghost')),
      m?h('div',{},h('p',{textContent:`Real count: ${m.posts.length} posts.`}),
        table(['Keyword','Type','Posts mentioning','On your CV?'],m.top.map(t=>{const hit=Checks.matchKeywords([{term:t.term}],S.src)[0];return[t.term,t.type,`${t.n} of ${m.posts.length}`,hit.status==='Missing'?tag('Missing'):h('span',{},tag(hit.status==='Exact'?'Yes':'Buried'),' '+hit.quote)]})),
        h('p',{className:'keyline',textContent:'KEYWORDS TO ADD: '+(m.top.filter(t=>Checks.matchKeywords([{term:t.term}],S.src)[0].status==='Missing').map(t=>t.term).join(', ')||'none')+' (only if true)'}),h('p',{className:'hint',textContent:m.grouped}),
        h('details',{},h('summary',{textContent:'Posts counted'}),table(['Company','Title','Location','Link'],m.posts.map(p=>[p[0],p[1],p[2],/^https?:\/\//.test(p[3])?h('a',{href:p[3],target:'_blank',rel:'noopener',textContent:'Open'}):'pasted'])))):null);
  }
  function step3(){
    const v=S.view;
    return[card('Recruiter and ATS view',h('p',{textContent:'A score out of 100 against this job. It is an AI estimate of fit, not an employer\'s ATS result.'}),K.needKey('The recruiter view'),K.run(v?'Review again':'Review as the recruiter',buildView)),
      ...(v?[card('Job match',meter('BEFORE',v.score)),
        card('In 10 seconds',h('h3',{textContent:'3 red flags'}),bullets(v.flags),h('h3',{textContent:'First doubt'}),h('p',{textContent:str(v.doubt)}),h('h3',{textContent:'Where I would stop reading'}),h('p',{textContent:`"${str(v.stop?.line)}" — ${str(v.stop?.why)}`}),h('p',{textContent:'Strongest: '+str(v.strongest)}),h('p',{textContent:'Weakest: '+str(v.weakest)}),h('h3',{textContent:'Top 5 missing keywords'}),h('p',{className:'chips'},...list(v.missing).slice(0,5).map(t=>h('span',{textContent:str(t)})))),
        card('Must-haves',table(['Exact words','Shown?','Evidence'],list(v.musthaves).map(m=>[m.words,tag(m.shown?'Yes':'Missing'),m.evidence]))),
        card('What the screener sees',table(['Screened for','Status','Buried line','So it cannot be missed'],list(v.screen).map(s=>[s.skill,tag(str(s.status)),s.line,s.rewrite]))),
        card('ATS and hiring manager',h('p',{},'Passes the ATS: ',tag(v.ats?.likely?'Likely':'At risk'),'   Pile: ',tag(str(v.pile)||'maybe')),bullets(v.ats?.risks),h('h3',{textContent:'Sections I would skip'}),table(['Section','Why'],list(v.skip).map(s=>[s.section,s.why])),h('h3',{textContent:'Weakest line in each section'}),table(['Section','Line','Why','The job asks for'],list(v.weak).map(w=>[w.section,w.line,w.why,w.asks])))]:[]),
      market(),nav(4)];
  }

  /* 5: questions before rewriting */
  function questions(){
    const d=S.src.data,out=[];
    for(const e of [...d.experience,...d.projects])for(const line of plain(e.text).split('\n')){const l=line.replace(/^•\s*/,'').trim();if(l.length>15&&!/\d/.test(l))out.push(`Numbers for "${l}" (${e.title||e.org}): how many, how often, how much faster, team size, what changed?`)}
    return{numbers:out.slice(0,12),quick:list(S.view?.questions).map(str).slice(0,8),keywords:localResult().keywords.filter(k=>k.status==='Missing').slice(0,12).map(k=>k.term)};
  }
  function step4(){
    const q=questions();
    const ask=(text,i)=>field(`${i+1}. ${text}`,input(S.answers[text],v=>{S.answers[text]=v;S.draft=null;S.final=null;save()},{rows:2,className:'ans'}));
    const kw=term=>{const key='Have you really used "'+term+'"?',sel=h('select',{onchange:()=>{S.answers[key]=sel.value;S.draft=null;save()}},new Option('Not answered',''),new Option('True: I have done it (say where below)','True'),new Option('Close: something similar, say it honestly','Close'),new Option("Don't have it: leave it off","Don't have"));sel.value=S.answers[key]||'';return field(term,sel)};
    return[card('Your numbers, before anything is rewritten',h('p',{textContent:'Ranges are fine ("about 20 to 30"). So is "I don\'t know". Anything left blank stays as [ADD: …] rather than being made up.'}),...(q.numbers.length?q.numbers.map(ask):[h('p',{textContent:'Every bullet already has a number.'})])),
      q.keywords.length?card('Missing keywords',h('div',{className:'grid2'},...q.keywords.map(kw)),field('Where did you use the ones marked True or Close?',input(S.answers.Where,v=>{S.answers.Where=v;S.draft=null;save()},{rows:3}))):null,
      q.quick.length?card('Quick questions from the review',...q.quick.map(ask)):null,
      nav(5)];
  }

  /* 6: rewrite */
  const sources=()=>cvText()+'\n'+K.proofText()+'\n'+answersText();
  async function buildDraft(){
    const d=S.src.data,entries=k=>d[k].map((e,i)=>({i,title:e.title,org:e.org,dates:[e.start,e.end].join(' - '),text:plain(e.text)}));
    const j=await json(`Rewrite this CV for the job. Rules: headline is the posting's title only if the experience supports it, else set headline_supported false and explain; summary is 3 lines max (line 1 who I am for this exact job, line 2 my single best result with the real number, line 3 why this role or company; nothing I could not back up in an interview); bullets use "Accomplished X, as measured by Y, by doing Z", start with the result, 1 to 2 lines, strong varied verbs, most relevant first; posting's words only where true, no stuffing; group skills the way the posting does; keep company names, job titles and dates exactly and do not inflate the role; propose cutting anything that does not help or could be on anyone's CV; one page if under 10 years; write like a person. Obey the answers: never add a keyword marked "Don't have".\nJSON: {"headline":"","headline_supported":true,"headline_note":"","summary":["","",""],"experience":[{"i":0,"bullets":[{"before":"","after":"","why":""}]}],"projects":[],"skills":[{"group":"","items":[""]}],"cuts":[{"section":"experience|projects|certifications|custom","i":0,"why":""}],"explain":[""],"left_off":[""]}\n\nENTRIES: ${JSON.stringify({experience:entries('experience'),projects:entries('projects'),certifications:entries('certifications'),custom:entries('custom')})}\n\nANSWERS:\n${answersText()||'(none)'}\n\n${material()}`);
    const src=sources(),bad=t=>newNumbers(t.replace(/\[ADD:[^\]]*\]/g,''),src);
    const block=k=>list(j[k]).filter(x=>d[k][x.i]&&list(x.bullets).length).map(x=>{const after=list(x.bullets).map(b=>str(b.after).replace(/^[•\-]\s*/,'')).join('\n');return{i:x.i,rows:list(x.bullets),after,use:!bad(after).length}});
    const summary=list(j.summary).slice(0,3).map(str).filter(Boolean).join('\n');
    const skills=list(j.skills).map(g=>(g.group?str(g.group)+': ':'')+list(g.items).map(str).join(', ')).join('\n');
    S.draft={headline:str(j.headline),headUse:!!j.headline_supported,note:str(j.headline_note),summary,sumUse:!bad(summary).length,experience:block('experience'),projects:block('projects'),skills,skillUse:true,cuts:list(j.cuts).filter(c=>d[c.section]?.[c.i]).map(c=>({...c,use:false})),explain:list(j.explain).map(str),leftOff:list(j.left_off).map(str)};
    S.final=null;save();render();
  }
  function proposal(label,obj,key,textKey,rows){
    const warn=h('p',{className:'warn'});
    const review=()=>{const t=obj[textKey],nums=newNumbers(t.replace(/\[ADD:[^\]]*\]/g,''),sources()),banned=t.match(K.BANNED),adds=t.match(/\[ADD:[^\]]*\]/g);
      warn.textContent=[nums.length?'Adds figures you never gave ('+nums.join(', ')+').':'',banned?'Contains banned words: '+banned.join(', ')+'.':'',adds?'Still to fill: '+adds.join(' '):''].filter(Boolean).join(' ')};
    const use=h('input',{type:'checkbox',checked:obj[key],onchange:e=>{obj[key]=e.target.checked;S.final=null;save()}});
    const area=input(obj[textKey],v=>{obj[textKey]=v;S.final=null;save();review()},{rows:rows||Math.max(3,obj[textKey].split('\n').length+1)});area.setAttribute('aria-label',label);
    review();return h('div',{className:'change'},h('label',{},use,' Use new '+label),area,warn);
  }
  function step5(){
    const d=S.draft,cv=S.src.data;
    const entries=k=>(d?.[k]||[]).map(x=>{const e=cv[k][x.i];return h('div',{},h('h3',{textContent:[e.title,e.org].filter(Boolean).join(', ')}),proposal('bullets for '+(e.title||e.org),x,'use','after'),h('details',{},h('summary',{textContent:'Before, after and why'}),table(['Before','After','Why'],x.rows.map(r=>[r.before,r.after,r.why]))))});
    return[card('Rewrite',h('p',{textContent:'Every change can be edited or unticked. Titles, employers and dates you have held stay as they are.'}),K.needKey('Rewriting'),K.run(d?'Rewrite again':'Rewrite my CV',buildDraft),
        AI.ready?null:btn('Edit a copy in the CV builder instead',()=>saveCopy(cv),'ghost')),
      ...(d?[card('Headline and summary',proposal('headline',d,'headUse','headline',1),d.note?h('p',{className:'hint',textContent:d.note}):null,proposal('summary (3 lines)',d,'sumUse','summary',4)),
        card('Experience',...entries('experience')),d.projects.length?card('Projects',...entries('projects')):null,
        card('Skills',proposal('skills',d,'skillUse','skills')),
        d.cuts.length?card('Suggested cuts (nothing is removed unless you tick it)',...d.cuts.map(c=>h('label',{},h('input',{type:'checkbox',checked:c.use,onchange:e=>{c.use=e.target.checked;S.final=null;save()}}),` Remove "${cv[c.section][c.i].title||cv[c.section][c.i].org}": ${str(c.why)}`))):null,
        d.explain.length?card('Be ready to explain these',bullets(d.explain)):null]:[]),
      d?nav(6):h('div',{className:'actions step-nav'},btn('Back',()=>goStep(4),'ghost'))];
  }

  /* 7: final */
  function build(){
    const d=S.draft,cv=normaliseResume(JSON.parse(JSON.stringify(S.src.data)));cv.photo='';
    const ul=t=>'<ul>'+t.split('\n').map(x=>x.replace(/^[•\-]\s*/,'').trim()).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>';
    if(d.headUse&&d.headline.trim())cv.headline=d.headline.trim();
    if(d.sumUse&&d.summary.trim())cv.summary=textToHtml(d.summary);
    if(d.skillUse&&d.skills.trim())cv.skills=ul(d.skills);
    for(const k of ['experience','projects'])for(const x of d[k])if(x.use)cv[k][x.i].text=ul(x.after);
    for(const e of cv.education){e.start=Checks.tidyDate(e.start);e.end=Checks.tidyDate(e.end)}
    for(const k of ['experience','projects','certifications','custom']){const drop=new Set(d.cuts.filter(c=>c.use&&c.section===k).map(c=>c.i));cv[k]=cv[k].filter((e,i)=>!drop.has(i));for(const e of cv[k]){e.start=Checks.tidyDate(e.start);e.end=Checks.tidyDate(e.end)}}
    return cv;
  }
  const doc=cv=>({...newDoc('resume',`Reviewed CV: ${S.job.title}${S.job.company?' at '+S.job.company:''}`,cv,S.design),styledWord:true});
  function designPicker(cv){
    const choose=change=>{Object.assign(S.design,change);save();const y=window.scrollY;render();window.scrollTo(0,y)};
    const cards=TEMPLATES.map(t=>{const sheet=h('div');paintPaper(sheet,{...doc(cv),design:design({...S.design,template:t})});
      const b=h('button',{type:'button',className:'design-card',onclick:()=>choose({template:t})},h('span',{className:'thumb'},sheet),h('strong',{textContent:t[0].toUpperCase()+t.slice(1)}));
      b.dataset.t=t;b.setAttribute('aria-pressed',String(S.design.template===t));return b});
    return card('Choose your design',h('p',{textContent:'Your words stay the same; only the look changes. All six are single column.'}),h('div',{className:'design-grid'},...cards),
      field('Accent colour',h('input',{type:'color',id:'rvAccent',value:S.design.accent,onchange:e=>choose({accent:e.target.value})})),
      h('p',{className:'hint',textContent:'The PDF matches the preview. The Word file keeps your font, colour and heading alignment, but not borders or side stripes.'}));
  }
  function saveCopy(cv){const x=doc(cv);store.docs.push(x);persist();go('#editor/'+x.id);toast('Saved as a new copy. Your original is unchanged.')}
  async function rescore(){
    const cv=build();
    const j=await json(`${scorePrompt}\nAlso: the 3 changes that moved the score most compared with the BEFORE score (one line each); gaps: must-haves not shown at all, each with what to add if they might have it and how to handle it honestly if not; blanks: a short list of questions answerable in one reply.\nJSON: {"score":{},"musthaves":[],"moved":[""],"gaps":[{"need":"","ifhave":"","ifnot":""}],"blanks":[""]}\n\nBEFORE: ${JSON.stringify(S.view?.score||{})}\n\nNEW CV:\n${resumeText(cv)}\n\n${jobText()}`);
    S.final={score:j.score,moved:list(j.moved),gaps:list(j.gaps),blanks:list(j.blanks)};save();render();
  }
  function step6(){
    if(!S.draft)return[card('Nothing to download yet',h('p',{textContent:'Create the rewrite in the previous step first.'})),h('div',{className:'actions'},btn('Back',()=>goStep(5),'ghost'))];
    const cv=build(),text=resumeText(cv),f=S.final;
    const after=Checks.all({...Checks.fromDoc(doc(cv)),data:cv},S.job,S.terms||Checks.basicKeywords(S.job.jd)),before=localResult();
    const blanks=text.match(/\[ADD:[^\]]*\]/g)||[];
    const ready=()=>!blanks.length||confirm(`${blanks.length} [ADD: …] blanks are still in the CV. Download anyway?`);
    const changed=[];for(const[k,label]of [['headline','Headline'],['summary','Summary'],['skills','Skills']])if(plain(cv[k])!==plain(S.src.data[k]||''))changed.push(label);
    for(const k of ['experience','projects'])for(const x of S.draft[k])if(x.use)changed.push('Bullets for '+(S.src.data[k][x.i].title||S.src.data[k][x.i].org));
    for(const c of S.draft.cuts)if(c.use)changed.push('Removed '+(S.src.data[c.section][c.i].title||S.src.data[c.section][c.i].org));
    const preview=h('div',{className:'rv-paper'}),sheet=h('div');paintPaper(sheet,doc(cv));preview.append(sheet);
    return[card('Before and after',...(f&&S.view?[meter('BEFORE',S.view.score),meter('AFTER',f.score)]:[K.needKey('The new score'),h('p',{className:'hint',textContent:'Score the new version with the same rubric as before.'})]),K.run(f?'Score again':'Score the new version',rescore),
        table(['Check','Before','After'],after.checks.map((c,i)=>[c.name,tag(before.checks[i].result),tag(c.result)]))),
      f?card('What moved the score',bullets(f.moved),h('h3',{textContent:'Honest gaps'}),f.gaps.length?table(['Must-have not shown','If you might have it','If you do not'],f.gaps.map(g=>[g.need,g.ifhave,g.ifnot])):h('p',{textContent:'None.'}),h('h3',{textContent:'Blanks to answer'}),f.blanks.length?bullets(f.blanks):h('p',{textContent:'None.'})):null,
      card('Changes',changed.length?bullets(changed):h('p',{textContent:'No changes are ticked.'}),S.draft.leftOff.length?h('div',{},h('h3',{textContent:'Left off because it is not shown to be true'}),bullets(S.draft.leftOff)):null),
      designPicker(cv),
      card('Your CV',unplacedNote(),blanks.length?h('p',{className:'warn',textContent:'Still to fill: '+[...new Set(blanks)].join(' ')}):null,preview,h('div',{className:'actions'},
        btn('Download Word (.docx)',()=>ready()&&exportAs('docx',doc(cv))),btn('Download PDF',()=>ready()&&exportAs('pdf',doc(cv))),btn('Save to Documents and edit',()=>saveCopy(cv),'ghost'),h('details',{className:'plain'},h('summary',{textContent:'Clean text'}),h('pre',{textContent:text}),K.copy(text)))),
      card('Next',h('p',{textContent:'Practise for this job, or plan how to close the gaps in two weeks.'}),h('div',{className:'actions'},btn('Practise the interview',()=>{for(const[id,v]of [['prepCompany',S.job.company],['prepRole',S.job.title],['prepJob',S.job.jd]]){$(id).value=v;$(id).dispatchEvent(new Event('input'))}go('#prepare')}))),
      h('div',{className:'actions step-nav'},btn('Back',()=>goStep(5),'ghost'),btn('Start a new review',()=>{if(confirm('Clear this review?')){S=blank();save();render()}},'ghost'))];
  }

  const VIEWS=[step0,step1,step2,step3,step4,step5,step6];
  function render(){
    if(!S.src||!S.job.jd)S.step=0;
    const steps=h('ol',{className:'steps'},...STEPS.map((t,i)=>h('li',{},h('button',{type:'button',disabled:i>S.reached,textContent:`${i+1}. ${t}`,onclick:()=>goStep(i),ariaCurrent:i===S.step?'step':'false'}))));
    box().replaceChildren(steps,...VIEWS[S.step]().filter(Boolean));
  }
  return{render,get state(){return S},weakLines:()=>list(S.card?.lines).filter(l=>/weak|missing|contradicts/i.test(l.rating))};
})();
