'use strict';
const LinkedIn=(()=>{
  const KEY='avanora-linkedin',K=Kit,{json,list,str,btn,card,field,input}=K;
  const blank=()=>({job:'',chat:[],summary:'',profile:'',profileName:'',diag:null,out:null});
  let S=K.read(KEY,blank());
  const save=()=>K.write(KEY,S);
  const talk=()=>S.chat.map(m=>(m.me?'ME: ':'COACH: ')+m.t).join('\n');
  async function turn(){
    const j=await json(`Act as my career coach and interview me ONE question at a time about: the job I want next; what I have actually achieved, with numbers where I have them; what makes me different from others going for it. Ask a follow-up whenever my answer is vague. Do not write profile text yet. When you have enough (usually 5 to 9 answers), set ready true and give a short summary of what you learned.\nJSON: {"ready":false,"question":"","summary":""}\n\nJOB I WANT: ${S.job||'(not said yet)'}\nPROOF LIST:\n${K.proofText()||'(none)'}\nCONVERSATION:\n${talk()||'(none yet)'}`);
    if(j.ready){S.summary=str(j.summary);S.chat.push({t:'Ready. '+S.summary})}else S.chat.push({t:str(j.question)});
    save();render();
  }
  function interview(){
    const log=h('div',{className:'chat'},...S.chat.map(m=>h('p',{className:m.me?'me':'them',textContent:m.t})));
    const answer=h('textarea',{rows:3,id:'liAnswer',placeholder:'Your answer'});
    const waiting=S.chat.length&&!S.chat.at(-1).me&&!S.summary;
    let body;
    if(!S.chat.length)body=K.run('Start the interview',turn);
    else if(waiting)body=h('div',{},answer,K.run('Send answer',async()=>{const t=answer.value.trim();if(!t)throw Error('Write an answer first.');S.chat.push({me:true,t});save();await turn()}));
    else if(!S.summary)body=K.run('Continue',turn);
    return card('1. Let it interview you',h('p',{textContent:'Answer every question. This is where the good material comes from.'}),log,body);
  }
  function diagnosis(){
    const status=h('p',{className:'hint',role:'status',textContent:S.profileName?'Read: '+S.profileName:'On LinkedIn: open your profile, click More (or Resources), then Save to PDF. A profile link will not work.'});
    const file=h('input',{type:'file',accept:'.pdf',id:'liFile',onchange:async e=>{const f=e.target.files[0];if(!f)return;status.textContent='Reading…';try{const t=(await pdfText(f)).text;if(t.length<100)throw Error('No readable text found in that PDF.');S.profile=t.slice(0,20000);S.profileName=f.name;S.diag=null;S.out=null;save();status.textContent='Read: '+f.name}catch(err){status.textContent=err.message}}});
    return card('2. Find what is hurting you',field('Your profile (PDF)',file),status,
      K.run('Find the top 3 problems',async()=>{if(!S.profile)throw Error('Upload your profile PDF first.');if(!S.job.trim())throw Error('Say which job you want first.');
        const j=await json(`Look at my LinkedIn profile the way a recruiter would, for the job I want. Give the top 3 things hurting my chances.\nJSON: {"problems":[{"what":"","why":"","change":""}]}\n\nJOB I WANT:\n${S.job}\n\nPROFILE:\n${S.profile}`);S.diag=list(j.problems).slice(0,3);save();render()}),
      S.diag?K.table(['What','Why it hurts','What to change'],S.diag.map(p=>[p.what,p.why,p.change])):null);
  }
  async function rewrite(){
    if(!S.profile&&!S.chat.some(m=>m.me))throw Error('Do the interview or upload your profile first.');
    const j=await json(`Using everything below, write: 3 headline options, each under 220 characters (the role I want, what I am best at, one real proof point); an About section under 2000 characters whose first 2 lines make a recruiter click "see more", first person, plain words; my top 3 experience bullets, each with a real result. Use the words a recruiter would search. Only use what I said or what is on my profile; write [ADD: ...] for any missing number.\nJSON: {"headlines":["","",""],"about":"","bullets":["","",""]}\n\nJOB I WANT:\n${S.job}\n\nINTERVIEW:\n${talk()}\n\nPROOF LIST:\n${K.proofText()}\n\nPROFILE:\n${S.profile}`);
    S.out={headlines:list(j.headlines).slice(0,3).map(str),about:str(j.about),bullets:list(j.bullets).slice(0,3).map(str)};save();render();
  }
  function editable(label,value,max,onchange,rows){
    const count=h('small',{className:'hint'}),area=input(value,v=>{onchange(v);save();show()},{rows});area.setAttribute('aria-label',label);
    function show(){const bad=area.value.match(K.BANNED),figs=newNumbers(area.value.replace(/\[ADD:[^\]]*\]/g,''),talk().replace(/^COACH:.*$/gm,'')+S.profile+K.proofText());
      count.textContent=(max?`${area.value.length} / ${max} characters`:'')+(max&&area.value.length>max?' — too long':'')+(figs.length?' — check these figures, you never gave them: '+figs.join(', '):'')+(bad?' — banned words: '+bad.join(', '):'');count.classList.toggle('warn',!!(figs.length||bad||max&&area.value.length>max))}
    show();return h('div',{className:'change'},h('strong',{textContent:label}),area,count,h('div',{},K.copy(()=>area.value)));
  }
  function result(){
    const o=S.out;
    return card('3. Rewrite it',h('p',{textContent:'Fact check everything, then copy what you approve into LinkedIn yourself.'}),K.run(o?'Rewrite again':'Write my headline, About and bullets',rewrite),
      o?h('div',{},...o.headlines.map((t,i)=>editable('Headline option '+(i+1),t,220,v=>o.headlines[i]=v,2)),editable('About',o.about,2000,v=>o.about=v,10),...o.bullets.map((t,i)=>editable('Experience bullet '+(i+1),t,0,v=>o.bullets[i]=v,2))):null);
  }
  function render(){
    $('linkedinBox').replaceChildren(...[K.needKey('The LinkedIn optimiser'),card('The job you want',field('Paste the job post, or the title and industry',input(S.job,v=>{S.job=v;save()},{rows:4,id:'liJob'})),K.proofForm()),interview(),diagnosis(),result(),
      h('div',{className:'actions'},btn('Start over',()=>{if(confirm('Clear the LinkedIn work?')){S=blank();save();render()}},'ghost'))].filter(Boolean));
  }
  return{render};
})();
