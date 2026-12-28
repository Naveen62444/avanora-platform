'use strict';
// One ATS-friendly CV and cover letter per job. The base CV is never changed.
function keywords(jd,cvText){
  const stop=new Set('with from this that your their will have should must experience years role work working able using and the for you are our can plus into knowledge skills strong good including requirements essential desirable responsibilities team based about position company degree ability who what join looking ideal candidate opportunity apply within across'.split(' '));
  const words=[...new Set((jd.toLowerCase().match(/[a-z][a-z+#.\-]*[a-z+#]/g)||[]).filter(x=>x.length>1&&!stop.has(x)))];
  const cv=cvText.toLowerCase(),has=t=>new RegExp('(^|[^a-z0-9+#])'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9+#])').test(cv);
  return{found:words.filter(has),missing:words.filter(w=>!has(w))};
}
// Most relevant first. Only the order changes.
function reorder(html,words){
  const doc=new DOMParser().parseFromString(clean(html),'text/html'),score=li=>words.filter(w=>li.textContent.toLowerCase().includes(w)).length;
  doc.body.querySelectorAll('ul').forEach(ul=>[...ul.children].sort((a,b)=>score(b)-score(a)).forEach(li=>ul.append(li)));
  return clean(doc.body.innerHTML);
}
function basicLetter(cv,job,found){
  const first=cv.experience[0],points=first?plain(first.text).split('\n').map(x=>x.replace(/^•\s*/,'')).filter(Boolean).slice(0,3):[];
  return['Dear Hiring Manager,',`I am applying for the ${job.role} position at ${job.company}.`,plain(cv.summary),
    first?`As ${first.title}${first.org?' at '+first.org:''}, my work included:\n${points.map(p=>'• '+p).join('\n')}`:'',
    found.length?`Areas of my CV that relate to your advert include ${found.slice(0,6).join(', ')}.`:'',
    '[Add one or two sentences on why you want to work for this employer.]','I would welcome the chance to discuss my application.',`Yours sincerely,\n${cv.name}`].filter(Boolean).join('\n\n');
}
const newNumbers=(text,source)=>[...new Set(text.match(/\d+(?:[.,]\d+)?%?/g)||[])].filter(n=>!source.includes(n));
async function aiTailor(cv,job){
  const t=await AI.call(AI.RULES+' Reply with JSON only.',`Tailor this CV to the job. Keep it ATS friendly: plain wording, strong action verbs, the advert's terms only where the CV already shows that skill or experience. Return {"summary":"…","skills":["…"],"experience":[{"i":0,"bullets":["…"]}],"projects":[{"i":0,"bullets":["…"]}],"letter":"a cover letter of under 300 words in plain text"}. "i" is the position in the CV's list.

CV JSON:
${JSON.stringify({name:cv.name,summary:plain(cv.summary),skills:plain(cv.skills),experience:cv.experience.map(e=>({title:e.title,org:e.org,text:plain(e.text)})),projects:cv.projects.map(e=>({title:e.title,text:plain(e.text)})),education:cv.education.map(e=>[e.title,e.org])})}

JOB: ${job.role} at ${job.company}
${job.jd}`);
  return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));
}
async function tailor(base,job){
  const cv=normaliseResume(JSON.parse(JSON.stringify(base.data))),source=resumeText(cv),match=keywords(job.jd,source);
  const changes=[],add=(label,before,after,apply)=>{if(after&&plain(after)!==plain(before))changes.push({label,before,after,apply})};
  let letter,usedAI=false;
  if(AI.ready){
    const r=await aiTailor(cv,job);usedAI=true;letter=String(r.letter||'');
    const ul=a=>'<ul>'+(Array.isArray(a)?a:[]).map(x=>`<li>${esc(String(x).replace(/^[•\-]\s*/,''))}</li>`).join('')+'</ul>';
    add('Summary',cv.summary,textToHtml(r.summary),v=>cv.summary=v);
    if(r.skills?.length)add('Skills',cv.skills,ul(r.skills),v=>cv.skills=v);
    for(const k of ['experience','projects'])for(const x of r[k]||[])if(cv[k][x.i]&&x.bullets?.length)add(cv[k][x.i].title||k,cv[k][x.i].text,ul(x.bullets),v=>cv[k][x.i].text=v);
  }else{
    const words=match.found;
    for(const[label,obj,key]of [['Skills, most relevant first',cv,'skills'],...cv.experience.map(e=>[e.title+', most relevant first',e,'text'])]){const after=reorder(obj[key],words);if(after!==clean(obj[key]))changes.push({label,before:obj[key],after,apply:v=>obj[key]=v})}
    letter=basicLetter(cv,job,words);
  }
  review(base,cv,job,match,changes,letter,usedAI,source);
}
function review(base,cv,job,match,changes,letter,usedAI,source){
  const box=h('div',{});
  box.append(h('p',{textContent:usedAI?'Untick anything that is not true. You can edit each suggestion.':'No AI key added, so your wording is unchanged: relevant items move to the top and the letter is a starting draft. Add a key on the AI assistant page for tailored wording.'}),
    h('p',{className:'hint',textContent:`${match.found.length} advert keywords are already in your CV. Not found: ${match.missing.slice(0,15).join(', ')||'none'}. Add these only if they are true.`}));
  for(const c of changes){
    const use=h('input',{type:'checkbox',checked:true}),before=h('div',{className:'rt-area'}),after=h('div',{className:'rt-area suggestion',contentEditable:'true'});
    before.innerHTML=clean(c.before);after.innerHTML=clean(c.after);c.use=use;c.node=after;
    const nums=newNumbers(plain(c.after),source);if(nums.length)use.checked=false;
    box.append(h('div',{className:'change'},h('label',{},use,' Use new '+c.label),nums.length?h('p',{className:'warn',textContent:'Unticked: it adds figures not in your CV ('+nums.join(', ')+').'}):null,h('details',{},h('summary',{textContent:'Current'}),before),after));
  }
  const text=h('textarea',{rows:14,value:letter}),track=h('input',{type:'checkbox',checked:true});
  box.append(h('label',{className:'f'},'Cover letter',text),h('label',{},track,' Add to my applications as Saved'),h('div',{className:'actions'},h('button',{type:'button',textContent:'Create CV and letter',onclick:()=>{
    for(const c of changes)if(c.use.checked)c.apply(clean(c.node.innerHTML));
    cv.photo='';const label=job.role+' at '+job.company;
    const doc=newDoc('resume','CV: '+label,cv,{...base.design,template:'minimal',accent:'#1f2933'});
    const let_=newDoc('letter','Cover letter: '+label,{to:job.company,role:job.role,text:text.value,sender:cv.name});
    store.docs.push(doc,let_);
    if(track.checked)store.applications.push({company:job.company,role:job.role,location:'',url:'',date:'',status:'Saved',priority:'Medium',followup:'',sponsorship:'',notes:'CV and cover letter prepared'});
    save();$('modal').close();go('#editor/'+doc.id);toast('Created. Your original CV is unchanged.')}})));
  modal('Review your tailored application',box);$('modal').classList.add('wide');$('modal').addEventListener('close',()=>$('modal').classList.remove('wide'),{once:true});
}
document.addEventListener('DOMContentLoaded',()=>{
  $('tailor').onclick=async e=>{
    const base=store.docs.find(d=>d.id===$('matchCv').value),job={company:$('jobCompany').value.trim(),role:$('jobRole').value.trim(),jd:$('jobDescription').value.trim().slice(0,15000)};
    if(!base)return toast('Create or import a CV first.');
    if(!job.company||!job.role||job.jd.length<40)return toast('Add the company, job title and job description.');
    const b=e.target;b.disabled=true;b.textContent='Tailoring…';
    try{await tailor(base,job)}catch(err){toast('Could not tailor: '+err.message)}
    b.disabled=false;b.textContent='Create CV and cover letter for this job';
  };
});
