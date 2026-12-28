'use strict';
// Checks that run in the browser without AI: what software reads, layout, keywords, dates and file type.
const Checks=(()=>{
  const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const NAMES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const ICONS=/[\uE000-\uF8FF]|(?![©®™])\p{Extended_Pictographic}/u;
  const CONTACT=/[\w.+-]+@[\w-]+\.\w+|\+?\d[\d ()-]{8,}\d/;

  async function pdf(file){
    const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    const out={lines:[],pages:doc.numPages,columns:false,images:false,edgeContact:false};
    for(let n=1;n<=doc.numPages;n++){
      const page=await doc.getPage(n),[,,width,height]=page.view,items=(await page.getTextContent()).items;
      let line='',y=null;const flush=()=>{if(line.trim())out.lines.push(line.replace(/\s+/g,' ').trim());line=''};
      for(const i of items){const iy=i.transform[5];if(y!==null&&Math.abs(iy-y)>3)flush();y=iy;line+=i.str;if(i.hasEOL)flush();
        if(CONTACT.test(i.str)&&(iy<height*.05||iy>height*.955))out.edgeContact=true}
      flush();
      const boxes=items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width}));
      if(gutter(boxes,width))out.columns=true;
      try{const ops=(await page.getOperatorList()).fnArray,O=pdfjsLib.OPS;if(ops.some(f=>f===O.paintImageXObject||f===O.paintJpegXObject||f===O.paintInlineImageXObject))out.images=true}catch(e){}
    }
    out.scan=out.lines.join('').length<100*out.pages;
    return out;
  }
  async function docx(file){
    const zip=await JSZip.loadAsync(await file.arrayBuffer()),xml=async n=>new DOMParser().parseFromString(await zip.file(n).async('string'),'application/xml');
    const tags=(d,t)=>[...d.getElementsByTagName('w:'+t)];
    const textOf=p=>[...p.getElementsByTagName('*')].map(e=>e.nodeName==='w:t'?e.textContent:e.nodeName==='w:tab'||e.nodeName==='w:br'?' ':'').join('');
    const d=await xml('word/document.xml');let edge='';
    for(const n of Object.keys(zip.files))if(/^word\/(header|footer)\d*\.xml$/.test(n))edge+=' '+tags(await xml(n),'p').map(textOf).join(' ');
    return{lines:tags(d,'p').map(p=>textOf(p).replace(/\s+/g,' ').trim()).filter(Boolean),
      tables:tags(d,'tbl').length>0,columns:tags(d,'cols').some(c=>+c.getAttribute('w:num')>1),textboxes:tags(d,'txbxContent').length>0,
      images:d.getElementsByTagName('pic:pic').length>0,edgeContact:CONTACT.test(edge),edgeText:edge.trim(),
      hidden:tags(d,'vanish').length>0||tags(d,'color').some(c=>/^f{6}$/i.test(c.getAttribute('w:val')||''))};
  }
  async function fromFile(file){
    const ext=file.name.split('.').pop().toLowerCase();
    if(!['pdf','docx','txt','md'].includes(ext))throw Error('Use a PDF, Word (.docx) or text file.');
    if(file.size>10*1024*1024)throw Error('Choose a file under 10 MB.');
    let info={},data;
    if(ext==='pdf'){if(!window.pdfjsLib)throw Error('The PDF library did not load.');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';info=await pdf(file)}
    else if(ext==='docx'){if(!window.JSZip)throw Error('The ZIP library did not load.');info=await docx(file)}
    else info={lines:(await file.text()).split(/\r?\n/).map(x=>x.trim()).filter(Boolean)};
    let unplaced=[];if(info.scan)data=blankResume();else{const r=await readFile(file);data=r.data;unplaced=r.unplaced||[]}
    const {lines,...facts}=info;
    return{kind:'file',name:file.name,ext,lines,facts,data,unplaced};
  }
  function fromDoc(doc){
    const data=normaliseResume(JSON.parse(JSON.stringify(doc.data)));
    return{kind:'doc',name:doc.name,ext:'avanora',lines:resumeText(data).split('\n').filter(Boolean),facts:{images:!!data.photo},data};
  }
  const fromText=text=>{const r=parseText(text);return{kind:'text',name:'Pasted text',ext:'paste',lines:text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),facts:{},data:r.data,unplaced:r.unplaced}};

  /* dates */
  function when(s,isEnd){
    s=String(s||'').trim().toLowerCase();if(!s)return null;
    const now=new Date();if(/present|current|now/.test(s))return{m:now.getFullYear()*12+now.getMonth(),style:'Present'};
    let x=s.match(/^([a-z]{3})[a-z]*\.?,?\s+((?:19|20)\d\d)$/);if(x&&MONTHS.includes(x[1]))return{m:+x[2]*12+MONTHS.indexOf(x[1]),style:'Mon YYYY'};
    x=s.match(/^(\d{1,2})[/.-]((?:19|20)\d\d)$/);if(x&&x[1]>=1&&x[1]<=12)return{m:+x[2]*12+(+x[1])-1,style:'MM/YYYY'};
    x=s.match(/^((?:19|20)\d\d)-(\d\d)/);if(x)return{m:+x[1]*12+(+x[2]-1),style:'YYYY-MM'};
    x=s.match(/(19|20)\d\d/);if(x)return{m:+x[0]*12+(isEnd?11:0),style:/^\d{4}$/.test(s)?'Year only':'Other',rough:true};
    return{style:'Other',rough:true};
  }
  const show=m=>NAMES[m%12]+' '+Math.floor(m/12);
  const tidyDate=s=>{const w=when(s);return!w||w.rough?s:w.style==='Present'?'Present':show(w.m)};
  function dates(data){
    const issues=[],jobs=[],styles=new Set();
    for(const e of data.experience){
      const name=[e.title,e.org].filter(Boolean).join(', ')||'Unnamed job',a=when(e.start),b=when(e.end,true),shown=[e.start,e.end].filter(Boolean).join(' - ')||'no dates';
      if(!a||!b){issues.push({job:name,now:shown,problem:'A start or end date is missing',fix:'[ADD: month and year]'});continue}
      for(const w of [a,b])if(w.style!=='Present')styles.add(w.style);
      if(a.rough||b.rough)issues.push({job:name,now:shown,problem:'No month, so software may miscount your experience',fix:[e.start,e.end].map((s,i)=>(i?b:a).rough?'[ADD: month] '+(String(s).match(/(19|20)\d\d/)||[s])[0]:tidyDate(s)).join(' - ')});
      if(a.m!=null&&b.m!=null&&b.m>=a.m)jobs.push({name,from:a.m,to:b.m,rough:a.rough||b.rough});
    }
    if(styles.size>1)issues.push({job:'All jobs',now:[...styles].join(', '),problem:'Mixed date formats',fix:'Use one format everywhere, such as Jan 2023 - Mar 2025'});
    jobs.sort((x,y)=>x.from-y.from);
    const blocks=[];
    for(const j of jobs){const last=blocks.at(-1);
      if(last&&j.from<=last.to+1){if(j.from<last.to)issues.push({job:j.name,now:show(j.from)+' - '+show(j.to),problem:'Overlaps another job (counted once)',fix:'Fine if true. Check the dates match LinkedIn.'});last.to=Math.max(last.to,j.to)}
      else{if(last)issues.push({job:j.name,now:show(last.to)+' to '+show(j.from),problem:'Gap of '+(j.from-last.to-1)+' months before this job',fix:'Be ready to explain it. Add study or other work if true.'});blocks.push({from:j.from,to:j.to})}}
    const months=blocks.reduce((n,b)=>n+b.to-b.from+1,0);
    const math=blocks.map(b=>`${show(b.from)} to ${show(b.to)} = ${b.to-b.from+1} months`).join('; ')+(blocks.length?`. Total ${months} months = ${(months/12).toFixed(1)} years${jobs.some(j=>j.rough)?' (estimate: some dates have no month)':''}.`:'No dated jobs were found.');
    return{issues,math,years:months/12};
  }

  /* keywords */
  const KNOWN='python|sql|excel|power bi|tableau|r|java|javascript|typescript|c\\+\\+|c#|react|node\\.js|html|css|git|docker|kubernetes|aws|azure|gcp|linux|snowflake|databricks|spark|hadoop|airflow|dbt|etl|machine learning|deep learning|nlp|statistics|data analysis|data analytics|data visuali[sz]ation|data modelling|data cleaning|dashboards?|reporting|forecasting|a/b testing|pandas|numpy|scikit-learn|tensorflow|pytorch|jira|confluence|agile|scrum|kanban|prince2|itil|six sigma|lean|sap|salesforce|sharepoint|power automate|power apps|vba|looker|qlik|sas|spss|matlab|figma|crm|kpis?|budgeting|procurement|compliance|risk assessment|health and safety|iosh|nebosh|facilities management|stakeholder management|project management|vendor management|contract management|stock control|scheduling|rostering|customer service|cash handling|merchandising|first aid|gdpr|audit'.split('|');
  const bare=s=>s.replace(/\\/g,'').replace(/\[sz\]/g,'s').replace(/s\?$/,'');
  const pattern=t=>new RegExp('(^|[^a-z0-9+#])'+t.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'[\\s-]+')+'s?($|[^a-z0-9+#])','i');
  function basicKeywords(jd){
    const found=KNOWN.filter(k=>new RegExp('(^|[^a-z0-9+#])'+k+'($|[^a-z0-9+#])','i').test(jd)).map(bare);
    const acronyms=(jd.match(/\b[A-Z][A-Z0-9]{1,5}\b/g)||[]).filter(a=>!/^(UK|US|USA|EU|WE|OUR|YOU|THE|AND|OR|ROLE|JOB)$/.test(a)&&!/\d{2}/.test(a)&&!found.some(f=>f.split(' ').includes(a.toLowerCase())));
    const desirable=jd.search(/desirable|nice to have|preferred|bonus/i);
    return[...new Set([...found.map(t=>jd.match(new RegExp(pattern(t).source,'i'))?.[0].replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9+#]+$/g,'')||t),...acronyms])].slice(0,35).map(term=>({term,must:desirable<0||jd.toLowerCase().indexOf(term.toLowerCase())<desirable,variants:[]}));
  }
  function matchKeywords(list,src){
    const d=src.data,bulletLines=[...d.experience,...d.projects].flatMap(e=>plain(e.text).split('\n').concat(e.title));
    const skills=plain(d.skills),all=src.lines;
    return list.map(k=>{
      const find=(t,lines)=>lines.find(l=>pattern(t).test(l));
      let quote=find(k.term,bulletLines),status=quote&&'Exact',where='Keep it in that bullet';
      if(!quote)for(const v of k.variants||[]){quote=find(v,all);if(quote){status='Different wording';where=`Use "${k.term}" where it is true`;break}}
      if(!status&&pattern(k.term).test(skills)){quote=find(k.term,skills.split('\n'))||'';status='Only in skills list';where='Show it in a bullet where you used it'}
      if(!status){quote=find(k.term,all);if(quote){status='Exact';where='Add a bullet showing you used it'}else{status='Missing';quote='';where='Add to a bullet and skills only if true'}}
      return{term:k.term,must:!!k.must,status,quote,where,variants:k.variants||[]};
    });
  }

  /* the five checks */
  const STANDARD=/^(summary|experience|work experience|education|skills|projects|certifications)$/i;
  const CREATIVE=/^(my (journey|story|toolbox|superpowers)|what i('ve)? (do|done|bring)|where i('ve)? (been|worked)|toolbox|superpowers|career journey)$/i;
  const advice=k=>/summary|profile|about|objective|journey|story/i.test(k)?'Summary':/experience|history|employment|work|worked|been|done/i.test(k)?'Experience':/educat|academic|qualif/i.test(k)?'Education':/skill|competenc|expertise|technolog|tool|superpower/i.test(k)?'Skills':'';
  function all(src,job,terms){
    const d=src.data,f=src.facts,text=src.lines.join('\n'),lower=text.toLowerCase(),problems=[];
    const add=(section,line,problem,fix,severity)=>problems.push({section,line,problem,fix,severity});
    const checks=[];const check=(name,result,proof,fix)=>checks.push({name,result,proof,fix});

    const top=[d.headline,plain(d.summary)].join('\n'),title=job.title.trim();
    if(title&&top.toLowerCase().includes(title.toLowerCase()))check('Job title','Pass',`Yours: "${d.headline||plain(d.summary).slice(0,90)}"`,'Leave it.');
    else{const words=title.toLowerCase().split(/\W+/).filter(w=>w.length>2),close=words.filter(w=>top.toLowerCase().includes(w));
      check('Job title','Fix',`Theirs: "${title}". Yours: "${d.headline||'(no headline)'}"${close.length?' (close match)':''}`,`Make "${title}" your headline if your experience backs it up. Do not rename jobs you have held.`)}

    const found=[];
    if(f.scan){found.push('Scanned image');add('Whole file','No selectable text','Software cannot read a scan','Export a text PDF or Word file from the original','High')}
    if(f.columns){found.push('Columns');add('Page layout','Two or more columns (likely)','Lines from both columns can merge','Use one column, top to bottom','High')}
    if(f.tables){found.push('Tables');add('Page layout','Table','Cells can be read out of order','Replace with plain lines and bullets','High')}
    if(f.textboxes){found.push('Text boxes');add('Page layout','Text box','Text may be skipped','Move the text into the page body','High')}
    if(f.images){found.push('Photo or graphics');add('Page layout','Image','Software cannot read pictures or skill bars','Remove it and use words','Medium')}
    if(f.edgeContact){found.push('Contacts in header or footer');add('Contact details',f.edgeText||'Contact details at the page edge','Headers and footers are often ignored (likely)','Put contact details at the top of the page body','High')}
    const icon=src.lines.find(l=>ICONS.test(l));if(icon){found.push('Icons or emojis');add('Text',icon,'Icons turn into junk characters','Use words','Medium')}
    for(const line of src.lines){const k=line.replace(/[:|\s]+$/,'').replace(/&/g,'and').trim();if(k.length>40||STANDARD.test(k))continue;
      if(CREATIVE.test(k)||HEADINGS.some(([t,r])=>t!=='custom'&&r.test(k))){const to=advice(k);if(to){found.push(`Heading "${k}"`);add('Heading',line,'Not a standard heading',`Rename to "${to}"`,'Low')}}}
    if(!d.email)add('Contact details','(none found)','No email address could be read','Add it at the top as plain text','High');
    if(!d.experience.length)add('Experience','(not found)','No experience section could be read','Use the heading "Experience" with title, employer and dates together','High');
    for(const e of d.experience)if(!e.title||!e.org)add('Experience',e.title||e.org||plain(e.text).slice(0,60),'Job title and employer do not clearly belong together','Put title, employer and dates on adjacent lines','Medium');
    if(src.kind==='text')check('Layout',"Can't tell",'Pasted text has no layout','Upload the Word or PDF file.');
    else check('Layout',found.length||!d.email?'Fix':'Pass',found.join(', ')||(src.kind==='doc'?'Avanora exports one column with standard headings':'One column, no tables or graphics detected'),found.length?'See the layout table.':!d.email?'Add readable contact details.':'Leave it.');

    const kw=matchKeywords(terms,src),missing=kw.filter(k=>k.status==='Missing'),mustMissing=missing.filter(k=>k.must);
    check('Keywords',!kw.length?"Can't tell":mustMissing.length||kw.filter(k=>k.status==='Exact').length<kw.length*.6?'Fix':'Pass',`${kw.filter(k=>k.status==='Exact').length} of ${kw.length} shown word for word; ${missing.length} missing`,missing.length?'Add only the ones that are true: '+missing.slice(0,6).map(k=>k.term).join(', '):'Leave it.');

    const wantsPdf=/\b(in|as|a) pdf\b|pdf (format|only|file)|\.pdf\b/i.test(job.jd),wantsWord=/\.docx?\b|word (format|document|file|only)|in word\b/i.test(job.jd);
    const send=wantsPdf&&!wantsWord?'PDF (the post asks for it)':wantsWord?'Word (the post asks for it)':'Word (.docx), as the post does not say';
    check('File',f.scan?'Fix':'Pass',f.scan?'Your file is a scan or image':src.kind==='file'?`${src.name} has readable text`:src.kind==='doc'?'Made in Avanora, readable text':'Pasted text',`Send ${send}.`);

    const dt=dates(d);
    const asks=[...job.jd.matchAll(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?years?/gi)].map(m=>+m[1]).filter(n=>n<25);const need=asks.length?Math.max(...asks):0;
    const badDates=dt.issues.some(i=>/missing|No month|Mixed/.test(i.problem));
    check('Dates',!d.experience.length?"Can't tell":badDates?'Fix':'Pass',dt.math+(need?` The post asks for ${need} years.`:''),badDates?'See the date table.':'Leave them.');

    const dealbreakers=[];
    if(need&&dt.years<need)dealbreakers.push(`The post asks for ${need} years. Your dated jobs add up to ${dt.years.toFixed(1)}, and not all of it may count as relevant.`);
    if(/\b(degree|bachelor|master'?s|msc|bsc)\b/i.test(job.jd)&&!d.education.length)dealbreakers.push('The post mentions a degree and no education section was read.');
    for(const s of job.jd.match(/[^.\n]*\b(licen[cs]e|right to work|security clearance|sc cleared|chartered|must be based|driving licen[cs]e)\b[^.\n]*/gi)||[])if(!lower.includes((s.match(/licen[cs]e|clearance|chartered/i)||['\u0000'])[0].toLowerCase()))dealbreakers.push('Check you meet this: "'+s.trim()+'"');

    const red=[];
    if(f.hidden)red.push('Hidden or white text was found. Remove it: it gets caught.');
    const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),cvWords=' '+norm(text)+' ',jw=norm(job.jd).split(' ');
    for(let i=0;i+9<=jw.length;i++){const s=jw.slice(i,i+9).join(' ');if(cvWords.includes(' '+s+' ')){red.push(`Copied from the job post: "${s}…"`);break}}
    for(const k of kw){const n=(lower.match(new RegExp(pattern(k.term).source,'gi'))||[]).length;if(n>=7)red.push(`"${k.term}" appears ${n} times, which reads as stuffing.`)}
    const banned=[...new Set((text.match(Kit.BANNED)||[]).map(x=>x.toLowerCase()))];if(banned.length)red.push('Overused phrases to cut: '+banned.join(', '));

    const instructions=(job.jd.match(/[^.\n!?]*\b(subject line|in your (application|cover letter)|please (include|answer|attach|state|quote|send|tell)|reference (number|code)|apply with|closing date)\b[^.\n!?]*/gi)||[]).map(s=>s.trim());
    const fixes=checks.filter(c=>c.result==='Fix').length,high=problems.some(p=>p.severity==='High');
    const verdict=!fixes&&!dealbreakers.length?'Ready to send':fixes<=2&&!high?'Small fixes':'Big fixes';
    const order={High:0,Medium:1,Low:2};problems.sort((a,b)=>order[a.severity]-order[b.severity]);
    return{checks,problems,keywords:kw,dates:dt,dealbreakers,red,instructions,verdict,banned};
  }
  return{fromFile,fromDoc,fromText,all,matchKeywords,basicKeywords,dates,tidyDate};
})();
