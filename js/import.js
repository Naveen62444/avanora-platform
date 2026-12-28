'use strict';
const HEADINGS=[['custom',/^(volunteer(ing)?( work| experience)?|leadership( and volunteering)?|languages( known)?|interests|hobbies( and interests)?|awards( and honou?rs)?|honou?rs|publications|achievements|references|extra ?curricular( activities)?|activities|declaration|additional information)$/i],['summary',/^((professional|personal|career|executive) )?(summary|profile|statement|objective)$|^about( me)?$|^my (journey|story)$/i],['experience',/^((work|professional|employment|relevant|career|internship) )?(experience|history)$|^(employment|internships?|work)$/i],['education',/^(education(al)?( (background|qualifications?|details|and training))?|academic (background|qualifications|details)|qualifications|academics)$/i],['projects',/^(\w+ )?projects?( work)?$/i],['skills',/^([\w]+ )?(skills?|competencies|technologies|expertise|proficiencies)( (and )?(abilities|tools|competencies|interests))?$/i],['certifications',/^((professional |online )?(certifications?|certificates|courses|training)( and (training|licen[cs]es|courses))?|licen[cs]es( and certifications)?)$/i]];
const MONTH='(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+|\\d{1,2}/)?';
const RANGE=new RegExp(`(${MONTH}(?:19|20)\\d{2})\\s*(?:-|–|—|\\bto\\b)\\s*(present|current|now|${MONTH}(?:19|20)\\d{2})`,'i');
const SINGLE=new RegExp(`(?:\\d{1,2}/|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+)(?:19|20)\\d{2}`,'i');
const isBullet=l=>/^[•▪●\-*–]/.test(l);

// Keep job title, employer and town in their own boxes.
const TOWN=/^(?:Remote|Hybrid|London|Manchester|Birmingham|Leeds|Glasgow|Edinburgh|Liverpool|Bristol|(?:[A-Z][\p{L}.'-]*(?: [A-Z][\p{L}.'-]*){0,3}, ?){1,2}(?:UK|U\.K\.|United Kingdom|England|Scotland|Wales|India|USA|United States|Ireland|Canada|Australia|Germany))$/u;
const TRAILING=/^(.+?)(?:,| [-–—])\s*((?:London|[A-Z][\p{L}.'-]+),? (?:UK|United Kingdom|England|Scotland|Wales|India|USA|Ireland))$/u;
function sortHead(head,type){
  const names=[],places=[];
  head.forEach((part,i)=>{const t=i>0&&TOWN.test(part),m=!t&&part.match(TRAILING);
    if(t)places.push(part);else if(m&&m[1].includes(',')){names.push(m[1]);places.push(m[2])}else if(m&&i>0){names.push(m[1]);places.push(m[2])}else names.push(part)});
  if(type==='experience'&&names.length===1){const m=names[0].match(/^(.+?)(?:,\s+| at | @ | [—–] )(.+)$/);if(m)names.splice(0,1,m[1],m[2])}
  return{title:names[0]||'',org:names[1]||'',location:[...names.slice(2),...places].join(', ')};
}
function toEntries(lines,type){
  const groups=[];let cur=null;
  const start=()=>{cur={head:[],body:[],start:'',end:''};groups.push(cur)};
  lines.forEach((line,i)=>{
    if(isBullet(line)){if(!cur)start();cur.body.push(line);return}
    const range=line.match(RANGE),single=!range&&line.includes('|')&&line.match(SINGLE);
    const next=lines[i+1]||'';
    const dateOnly=l=>!!l&&RANGE.test(l)&&l.replace(RANGE,'').replace(/[\s|(),.–-]/g,'').length<3;
    const headsNext=!range&&!single&&line.length<90&&!/[.]$/.test(line)&&(dateOnly(next)||!isBullet(next)&&dateOnly(lines[i+2]));
    const piped=!range&&!single&&line.includes('|')&&line.length<170&&!/[.]$/.test(line)&&isBullet(next);
    if(piped&&(!cur||cur.body.length)){start();cur.head.push(...line.split('|').map(x=>x.trim()).filter(Boolean));return}
    if(!cur||headsNext&&(cur.body.length||cur.start)||(range||single)&&(cur.end||cur.body.length))start();
    if(range||single){cur.start=range?range[1]:'';cur.end=range?range[2]:single[0];const rest=line.replace(range?range[0]:single[0],'').replace(/\(\s*\)/g,'').split('|').map(x=>x.replace(/^[\s,–-]+|[\s,–-]+$/g,'')).filter(Boolean);cur.head.push(...rest)}
    else if(!cur.body.length&&cur.head.length<3&&line.length<90&&!/[.]$/.test(line))cur.head.push(...line.split('|').map(x=>x.trim()).filter(Boolean));
    else cur.body.push(line);
  });
  return groups.map(g=>entry({...sortHead(g.head,type),start:g.start,end:g.end,text:textToHtml(g.body.join('\n'))}));
}
// Re-join sentences that the page layout split over several lines.
function unwrap(lines){const out=[];for(const l of lines){const prev=out.at(-1);
  if(prev&&!isBullet(l)&&!RANGE.test(l)&&!l.includes('|')&&(/^[a-z(]/.test(l)||/,$/.test(prev)||(prev.length>70&&!/[.!?:]$/.test(prev)&&!prev.includes('|'))))out[out.length-1]=prev+' '+l;else out.push(l)}return out}
const EMAIL=/[\w.+-]+@[\w-]+\.[\w.]+/, PHONE=/\+?\(?\d[\d ()-]{8,16}\d/, LINK=/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[\w%-]+\/?/i;
const PLACE=/\b[A-Z][a-z]+(?: [A-Z][a-z]+)?, (?:United Kingdom|UK|England|Scotland|Wales|India|USA|United States|Ireland|Canada|Australia|Germany)\b/;
function parseText(raw,nameHint){
  const lines=String(raw).replace(/\r/g,'').replace(/\u00a0/g,' ').split('\n').map(x=>x.trim()).filter(x=>x&&!/^(page )?\d+( of \d+)?$/i.test(x));
  const d=blankResume(),all=lines.join('\n');
  d.email=(all.match(EMAIL)||[''])[0];d.portfolio=(all.match(LINK)||[''])[0];
  d.phone=((lines.find(l=>PHONE.test(l)&&!RANGE.test(l))||'').match(PHONE)||[''])[0];
  const person=x=>/^[\p{L} .'-]{4,50}$/u.test(x)&&x.trim().split(/\s+/).length>=2&&x.split(/\s+/).length<=5&&!/curriculum|resume|summary|profile|experience|education|skills/i.test(x);
  d.name=(nameHint&&person(nameHint)?nameHint:lines.slice(0,8).find(person))||'';
  // contact details belong in Personal details, not inside whichever section they sat beside
  const contact=l=>{const rest=l.replace(EMAIL,'').replace(LINK,'').replace(d.phone||/$^/,'').replace(/\b(e-?mail|phone|mobile|tel|contact( details| me)?|linkedin|github|address)\b/gi,'');
    if(d.name&&l.toLowerCase()===d.name.toLowerCase())return'';
    if(rest===l)return l;const left=rest.replace(/[\s|:•·,–-]+/g,' ').trim();const place=left.match(PLACE)||(left.length<40&&/,/.test(rest)?[left]:null);if(place&&!d.location)d.location=rest.replace(/^[\s|:•·–-]+|[\s|:•·,–-]+$/g,'');return place?'':left.length>25?left:''};
  const head=[],blocks=[];let cur=null;
  for(const line of lines){let key=line.replace(/^#+\s*|[:\s|]+$/g,'').replace(/&/g,'and');if(/^(\p{L} ){3,}\p{L}$/u.test(key))key=key.replace(/ /g,'');
    const hit=key.length<40&&HEADINGS.find(([,r])=>r.test(key));
    if(hit){cur={type:hit[0],label:key[0].toUpperCase()+key.slice(1).toLowerCase(),lines:[]};blocks.push(cur);continue}
    if(/^(contact( details| me)?|personal (details|information))$/i.test(key)){cur=null;continue}
    const kept=contact(line);if(kept)(cur?cur.lines:head).push(kept)}
  if(!d.location){const i=head.findIndex(l=>PLACE.test(l));if(i>=0){d.location=head[i].match(PLACE)[0];head.splice(i,1)}else d.location=(all.slice(0,600).match(PLACE)||[''])[0]}
  const rest=head.filter(x=>x!==d.name&&!/curriculum vitae|^resume$/i.test(x));
  if(rest[0]&&rest[0].length<80&&!/[.]$/.test(rest[0]))d.headline=rest.shift();
  if(!blocks.some(b=>b.type==='summary')&&rest.join(' ').length>80){d.summary=textToHtml(unwrap(rest).join('\n'));rest.length=0}
  for(const b of blocks){const L=unwrap(b.lines);if(!L.length)continue;
    if(b.type==='summary')d.summary+=textToHtml(L.some(isBullet)?L.join('\n'):L.join(' '));
    else if(b.type==='skills'){const items=b.lines.flatMap(l=>l.split(/\s*\|\s*|\s*[•▪●]\s*/)).map(x=>x.replace(/^[\-*–]\s*/,'').trim()).filter(Boolean);d.skills+='<ul>'+items.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>'}
    else if(b.type==='custom')d.custom.push(entry({title:b.label,text:textToHtml(L.map(l=>l.replace(/\s*\|\s*/g,', ')).join('\n'))}));
    else d[b.type].push(...toEntries(L,b.type))}
  if(!blocks.length)d.custom.push(entry({title:'Imported text (move into sections)',text:textToHtml(rest.join('\n'))}));
  return{data:d,unplaced:blocks.length?rest:[]};
}
function csv(text){const rows=[[]];let v='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){v+='"';i++}else q=false}else v+=c}else if(c==='"')q=true;else if(c===','){rows.at(-1).push(v);v=''}else if(c==='\n'){rows.at(-1).push(v.replace(/\r$/,''));v='';rows.push([])}else v+=c}rows.at(-1).push(v);
  const at=rows.findIndex(r=>r.length>1);if(at<0)return[];const[head,...body]=rows.slice(at);return body.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(head.map((k,i)=>[k.replace(/^\uFEFF/,''),r[i]||''])))}
async function linkedIn(file){
  if(!window.JSZip)throw Error('The ZIP library did not load.');
  const zip=await JSZip.loadAsync(await file.arrayBuffer());
  const get=async n=>{const f=Object.values(zip.files).find(f=>f.name.split('/').pop().toLowerCase()===n.toLowerCase());return f?csv(await f.async('string')):[]};
  const d=blankResume(),[p]=await get('Profile.csv');
  if(p){d.name=[p['First Name'],p['Last Name']].filter(Boolean).join(' ');d.headline=p.Headline||'';d.location=p['Geo Location']||'';d.summary=textToHtml(p.Summary)}
  d.email=((await get('Email Addresses.csv'))[0]||{})['Email Address']||'';
  d.experience=(await get('Positions.csv')).map(r=>entry({title:r.Title,org:r['Company Name'],location:r.Location,start:r['Started On'],end:r['Finished On']||'Present',text:textToHtml(r.Description)}));
  d.education=(await get('Education.csv')).map(r=>entry({title:r['Degree Name'],org:r['School Name'],start:r['Start Date'],end:r['End Date'],text:textToHtml([r.Notes,r.Activities].filter(Boolean).join('\n'))}));
  d.projects=(await get('Projects.csv')).map(r=>entry({title:r.Title,start:r['Started On'],end:r['Finished On'],text:textToHtml([r.Description,r.Url].filter(Boolean).join('\n'))}));
  d.certifications=(await get('Certifications.csv')).map(r=>entry({title:r.Name,org:r.Authority,start:r['Started On'],end:r['Finished On']}));
  d.skills=textToHtml((await get('Skills.csv')).map(r=>r.Name).join(', '));
  const langs=(await get('Languages.csv')).map(r=>[r.Name,r.Proficiency].filter(Boolean).join(' – '));
  if(langs.length)d.custom=[entry({title:'Languages',text:textToHtml(langs.join('\n'))})];
  if(!d.name&&!d.experience.length&&!d.education.length)throw Error('No LinkedIn profile files were found in that ZIP.');
  return d;
}
function fromJSON(j){
  if(j.type&&j.data)return{type:j.type,data:j.data,design:j.design};
  if(j.basics){const b=j.basics,m=(a,t,o)=>(a||[]).map(x=>entry({title:x[t],org:x[o],start:x.startDate,end:x.endDate,text:textToHtml([x.summary,x.description,...(x.highlights||[]).map(s=>'• '+s)].filter(Boolean).join('\n'))}));
    return{type:'resume',data:{name:b.name,headline:b.label,email:b.email,phone:b.phone,portfolio:b.url,location:b.location?.city,summary:b.summary,experience:m(j.work,'position','name'),education:(j.education||[]).map(x=>entry({title:[x.studyType,x.area].filter(Boolean).join(' '),org:x.institution,start:x.startDate,end:x.endDate})),projects:m(j.projects,'name','entity'),certifications:(j.certificates||[]).map(x=>entry({title:x.name,org:x.issuer,end:x.date})),skills:(j.skills||[]).map(s=>[s.name,(s.keywords||[]).join(', ')].filter(Boolean).join(': ')).join('\n')}}}
  if(j.name!==undefined||j.summary!==undefined||j.experience!==undefined)return{type:'resume',data:j};
  throw Error('This JSON is not a CV or cover letter Avanora understands.');
}
async function pdfText(file){
  if(!window.pdfjsLib)throw Error('The PDF library did not load.');
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;const pages=[];
  for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),width=page.view[2];
    pages.push({width,items:(await page.getTextContent()).items.filter(i=>i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width,size:Math.abs(i.transform[3])||i.height}))})}
  return layoutText(pages);
}
function rows(items){const out=[];for(const it of [...items].sort((a,b)=>b.y-a.y||a.x-b.x)){const r=out.at(-1);if(r&&Math.abs(r.y-it.y)<Math.max(3,it.size*.4))r.items.push(it);else out.push({y:it.y,items:[it]})}
  return out.map(r=>{let text='',end=null;for(const it of r.items.sort((a,b)=>a.x-b.x)){if(end!==null){const gap=it.x-end;text+=gap>Math.max(18,it.size*2)?' | ':gap>it.size*.15&&!/\s$/.test(text)?' ':''}text+=it.s;end=it.x+it.w}return{y:r.y,text:text.replace(/[ \t]{2,}/g,' ').trim()}})}
// A real sidebar has an empty vertical strip with plenty of text on both sides.
function gutter(items,width){const total=items.reduce((n,i)=>n+i.s.length,0);let best=null;
  for(let x=width*.22;x<width*.75;x+=4){const cross=items.filter(i=>i.x<x-1&&i.x+i.w>x+1),left=items.filter(i=>i.x+i.w<=x+1),right=items.filter(i=>i.x>=x-1);
    const share=Math.min(...[left,right].map(a=>a.reduce((n,i)=>n+i.s.length,0)))/total;
    if(cross.length<=3&&share>.15&&left.length>5&&right.length>5){const score=share-cross.length*.05;if(!best||score>best.score)best={x,score}}}
  return best?.x}
function layoutText(pages){
  let name='',size=0;const main=[],side=[];
  const first=pages[0]?.items||[];for(const i of first)if(i.size>size&&/\p{L}{2}/u.test(i.s))size=i.size;
  name=rows(first.filter(i=>i.size>size*.95)).map(r=>r.text.replace(/ \| /g,' '))[0]||'';
  for(const{items,width}of pages){const g=gutter(items,width);
    if(!g){main.push(...rows(items).map(r=>r.text));continue}
    const full=items.filter(i=>i.x<g-1&&i.x+i.w>g+1),top=full.length?Math.min(...full.map(i=>i.y)):Infinity;
    main.push(...rows(items.filter(i=>i.y>=top-2)).map(r=>r.text));
    const rest=items.filter(i=>i.y<top-2),L=rest.filter(i=>i.x<g),R=rest.filter(i=>i.x>=g),chars=a=>a.reduce((n,i)=>n+i.s.length,0);
    const [big,small]=chars(L)>chars(R)?[L,R]:[R,L];main.push(...rows(big).map(r=>r.text));side.push(...rows(small).map(r=>r.text))}
  return{text:[...main,...side].join('\n'),name};
}
async function readFile(file){
  if(file.size>10*1024*1024)throw Error('Choose a file under 10 MB.');
  const ext=file.name.split('.').pop().toLowerCase();
  if(ext==='zip')return{type:'resume',data:await linkedIn(file),raw:''};
  if(ext==='json')return{...fromJSON(JSON.parse(await file.text())),raw:''};
  let raw,hint='';
  if(ext==='pdf'){const p=await pdfText(file);raw=p.text;hint=p.name}
  else if(ext==='docx'){if(!window.mammoth)throw Error('The Word library did not load.');raw=(await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value}
  else if(ext==='txt'||ext==='md')raw=await file.text();
  else throw Error('Use a PDF, DOCX, TXT, MD, JSON or LinkedIn ZIP file.');
  if(raw.trim().length<20)throw Error('No readable text found. Scanned PDFs need text recognition (OCR) first.');
  const r=parseText(raw,hint);return{type:'resume',...r,raw};
}
