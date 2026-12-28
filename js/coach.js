'use strict';
// CARL stories, a six-story bank, the mock interview and a two-week gap plan (on the Prepare page).
const Coach=(()=>{
  const KEY='avanora-coach',K=Kit,{json,list,str,btn,card,field,input,table,bullets}=K;
  const blank=()=>({cv:'',project:'',need:[],draft:{c:'',a:'',r:'',l:''},stories:[],map:[],mode:'carl',mock:null,plan:null});
  let S=K.read(KEY,blank());
  const save=()=>K.write(KEY,S);
  const job=()=>`${$('prepRole').value||'(role not given)'} at ${$('prepCompany').value||'(company not given)'}\n${$('prepJob').value.slice(0,8000)}`;
  const cv=()=>{const d=store.docs.find(x=>x.id===S.cv)||K.cvs()[0];return d?resumeText(d.data).slice(0,20000):''};
  const storyText=s=>`${s.title}\nContext: ${s.c}\nAction: ${s.a}\nResult: ${s.r}\nLearning: ${s.l}`;
  const toStory=j=>({title:str(j.title),c:str(j.context),a:str(j.action),r:str(j.result),l:str(j.learning)});
  const words=s=>[s.c,s.a,s.r,s.l].join(' ').split(/\s+/).filter(Boolean).length;

  function carl(){
    const d=S.draft,f=(label,k)=>field(label,input(d[k],v=>{d[k]=v;save()},{rows:2,id:'carl_'+k}));
    return card('Turn a project into a CARL story',h('p',{textContent:'Context, Action, Result, Learning: about 90 seconds out loud.'}),
      field('Describe the project in a few lines',input(S.project,v=>{S.project=v;save()},{rows:3,id:'carlProject'})),
      K.run('✦ Draft my story',async()=>{if(S.project.trim().length<20)throw Error('Describe the project first.');
        const j=await json(`Turn this project into a short CARL interview story, about 90 seconds aloud (under 220 words). Context 1-2 lines; Action with "I" not "we"; Result with the real number; Learning and what I now do differently. Use only what I tell you. If a number or fact is missing, list a question for it in "need" instead of guessing.\nJSON: {"title":"","context":"","action":"","result":"","learning":"","need":[""]}\n\nMY PROJECT:\n${S.project}\n\nPROOF LIST:\n${K.proofText()}`);
        S.draft=toStory(j);S.need=list(j.need).map(str);save();render()}),
      S.need.length?h('div',{className:'notice'},h('p',{textContent:'Add these to the description above, then draft again:'}),bullets(S.need)):null,
      f('C — Context','c'),f('A — Action (what I did)','a'),f('R — Result','r'),f('L — Learning','l'),
      h('div',{className:'actions'},btn('Add to my story bank',()=>{if(!d.a.trim())return toast('Describe your action first.');S.stories.push({title:d.title||S.project.slice(0,60)||'Story '+(S.stories.length+1),c:d.c,a:d.a,r:d.r,l:d.l});S.draft=blank().draft;S.project='';S.need=[];save();render()})));
  }
  function bank(){
    return card('Story bank (6 stories cover most questions)',
      field('CV to build from',K.cvSelect(S.cv,v=>{S.cv=v;save()})),
      K.run('✦ Build 6 stories from my CV',async()=>{if(!cv())throw Error('Create or import a CV first.');
        const j=await json(`From my CV, pick the 6 projects or wins that best fit this job and turn each into a CARL story. Use only facts given; write [ADD: ...] for anything missing. Then say which story answers each question: a time you failed; a conflict with a coworker; your biggest result; leading without authority; a tough deadline; one question specific to this role.\nJSON: {"stories":[{"title":"","context":"","action":"","result":"","learning":""}],"map":[{"question":"","story":"","note":""}],"need":[""]}\n\nJOB: ${job()}\n\nCV:\n${cv()}\n\nPROOF LIST:\n${K.proofText()}`);
        S.stories=list(j.stories).slice(0,6).map(toStory);S.map=list(j.map);S.need=list(j.need).map(str);save();render()}),
      S.map.length?table(['Question','Tell this story','Note'],S.map.map(m=>[m.question,m.story,m.note])):null,
      ...S.stories.map((s,i)=>h('details',{className:'story'},h('summary',{textContent:`${s.title} (about ${Math.round(words(s)/2.3)} seconds)`}),h('pre',{textContent:storyText(s)}),h('div',{className:'actions'},K.copy(storyText(s)),btn('Edit',()=>{S.draft={...s};S.stories.splice(i,1);save();render();$('carl_c').focus()},'ghost small'),btn('Remove',()=>{S.stories.splice(i,1);save();render()},'ghost small')))),
      S.stories.length?null:h('p',{className:'hint',textContent:'No stories yet.'}));
  }

  /* mock interview */
  const MODES={carl:['CARL practice: 5 questions',5],weak:['Weak spots: 5 questions on your gaps',5],full:['Full interview: 8 scored questions',8]};
  async function start(){
    const n=MODES[S.mode][1],gaps=Reviewer.weakLines().map(l=>l.line).join('; ');
    const spec={carl:'behavioural questions answerable with CARL stories',weak:'questions about the candidate\'s weakest spots for this job'+(gaps?': '+gaps:''),full:'questions: 1 to 5 the hardest role or technical questions (at least 2 based on the CV), 6 to 8 behavioural starting "Tell me about a time"'}[S.mode];
    const j=await json(`You are the hiring manager. Write exactly ${n} ${spec}. For each say what a good answer needs.\nJSON: {"questions":[{"q":"","needs":""}]}\n\nJOB: ${job()}\n\nCV:\n${cv()}`);
    const qs=list(j.questions).slice(0,n);if(!qs.length)throw Error('No questions came back. Try again.');
    S.mock={mode:S.mode,qs,i:0,log:[],pushed:'',first:'',paused:false,again:null,end:null};save();render();
  }
  async function grade(answer){
    const m=S.mock,q=m.qs[m.i],low=answer.trim().toLowerCase();
    if(low==='pause'){m.paused=true;save();return render()}
    if(low==='again'){repeat();return render()}
    const full=m.pushed?m.first+'\nFOLLOW-UP: '+m.pushed+'\n'+answer:answer;
    const j=await json(`Grade this interview answer. Scale: 1-3 did not answer; 4-5 vague; 6-7 solid but missing a number, decision or result; 8-9 specific with proof; 10 would hire. Most first answers deserve 4-6. ${m.pushed?'':'If the answer is vague, set vague true and give one push-back question.'} "stronger" must use only the candidate's facts, with [ADD: ...] where missing. "carl" says whether each CARL part was covered.\nJSON: {"vague":false,"pushback":"","score":5,"reason":"","worked":"","change":"","stronger":"","carl":{"context":true,"action":true,"result":false,"learning":false}}\n\nQUESTION: ${q.q}\nGOOD ANSWER NEEDS: ${q.needs}\nANSWER:\n${full}\n\nCV:\n${cv()}`);
    if(j.vague&&!m.pushed&&j.pushback){m.pushed=str(j.pushback);m.first=answer;save();return render()}
    const entry={q:q.q,a:full,score:Math.max(1,Math.min(10,Math.round(+j.score||1))),reason:str(j.reason),worked:str(j.worked),change:str(j.change),stronger:str(j.stronger),carl:j.carl||{}};
    if(m.again!=null){entry.was=m.log[m.again].score;m.log[m.again]=entry;m.again=null}else m.log.push(entry);
    m.i=m.log.length;m.pushed=m.first='';save();render();
  }
  function repeat(){const m=S.mock;if(!m.log.length)return toast('Answer a question first.');m.again=m.log.length-1;m.i=m.again;m.pushed=m.first='';m.end=null;save()}
  async function finish(){
    const m=S.mock,j=await json(`The interview is over. Give a verdict "yes", "maybe" or "no"; the 3 weakest answers quoting the candidate's own words; 3 questions to practise; a short study plan; and which answer or story was strongest.\nJSON: {"verdict":"","weakest":[{"quote":"","why":""}],"practise":[""],"plan":[""],"strongest":""}\n\nJOB: ${job()}\n\n${m.log.map((e,i)=>`Q${i+1}: ${e.q}\nA: ${e.a}\nScore ${e.score}`).join('\n\n')}`);
    m.end=j;save();render();
  }
  function voice(area){
    const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;
    let rec=null;const b=btn('🎤 Speak my answer',()=>{if(rec)return rec.stop();rec=new R();rec.continuous=true;rec.lang='en-GB';
      rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)area.value+=(area.value?' ':'')+e.results[i][0].transcript.trim()};
      rec.onend=()=>{rec=null;b.textContent='🎤 Speak my answer'};rec.onerror=()=>toast('The microphone could not be used. Type instead.');rec.start();b.textContent='■ Stop recording'},'ghost');
    return h('div',{},b,h('small',{className:'hint',textContent:' Your browser turns speech into text, and may send audio to its own speech service.'}));
  }
  const feedback=(e,i)=>h('div',{className:'change'},h('strong',{textContent:`Q${i+1}. ${e.q}`}),h('p',{},h('b',{className:'score',textContent:e.score+'/10'}),' '+e.reason+(e.was!=null?` (was ${e.was}/10)`:'')),h('p',{textContent:'Worked: '+e.worked}),h('p',{textContent:'Change: '+e.change}),
    h('p',{className:'chips'},...['context','action','result','learning'].map(k=>h('span',{textContent:(e.carl[k]?'✓ ':'✗ ')+k}))),h('details',{},h('summary',{textContent:'A stronger version'}),h('p',{textContent:e.stronger})));
  function mock(){
    const m=S.mock,mode=h('select',{id:'mockMode',onchange:()=>{S.mode=mode.value;save()}},...Object.entries(MODES).map(([k,[t]])=>new Option(t,k)));mode.value=S.mode;
    const parts=[field('Type of interview',mode),h('p',{className:'hint',textContent:'Uses the company, role and requirements in your interview plan above. Type "pause" for help or "again" to repeat a question.'}),K.run(m?'Start a new interview':'Start the interview',start)];
    if(m){
      parts.push(...m.log.map(feedback));
      if(m.i<m.qs.length){
        const area=h('textarea',{rows:5,id:'mockAnswer',placeholder:'Your answer'});
        parts.push(h('div',{className:'question'},h('strong',{textContent:`Question ${m.i+1} of ${m.qs.length}${m.again!=null?' (again)':''}`}),h('p',{textContent:m.pushed||m.qs[m.i].q})),
          m.paused?h('div',{className:'notice'},h('p',{textContent:'Paused. A good answer needs: '+str(m.qs[m.i].needs)}),btn('Resume',()=>{m.paused=false;save();render()})):h('div',{},area,voice(area),K.run('Submit answer',async()=>{if(!area.value.trim())throw Error('Write or speak your answer first.');await grade(area.value)}),
            h('div',{className:'actions'},btn('Pause',()=>{m.paused=true;save();render()},'ghost small'),btn('Again (last question)',()=>{repeat();render()},'ghost small'))));
      }else{
        const avg=(m.log.reduce((n,e)=>n+e.score,0)/m.log.length).toFixed(1);
        parts.push(h('h3',{textContent:`Average ${avg}/10`}),m.end?h('div',{},h('p',{textContent:'Would I hire you? '+str(m.end.verdict)}),h('p',{textContent:'Strongest: '+str(m.end.strongest)}),table(['Your words','Why it was weak'],list(m.end.weakest).map(w=>[w.quote,w.why])),h('h3',{textContent:'Practise these'}),bullets(m.end.practise),h('h3',{textContent:'Study plan'}),bullets(m.end.plan)):K.run('Get my results',finish),btn('Again (last question)',()=>{repeat();render()},'ghost small'));
      }
    }
    return card('Mock interview',...parts);
  }
  function gaps(){
    const weak=Reviewer.weakLines();
    return card('Close the gaps (2-week plan)',h('p',{textContent:weak.length?`${weak.length} weak or missing items from your latest CV review.`:'Build the scorecard in the CV reviewer to fill this in.'}),
      weak.length?K.run('✦ Plan the next 2 weeks',async()=>{const j=await json(`For each gap: is it a dealbreaker for this role? If it can honestly be closed within 2 weeks give the fastest way (free course, small project to show, or how to talk about related experience); otherwise how to handle it in an interview. Do not invent course links.\nJSON: {"plan":[{"gap":"","dealbreaker":true,"closable":true,"action":""}]}\n\nJOB: ${job()}\n\nGAPS:\n${weak.map(l=>l.line+' ('+l.rating+')').join('\n')}\n\nCV:\n${cv()}`);S.plan=list(j.plan);save();render()}):null,
      S.plan?table(['Gap','Dealbreaker?','Can close in 2 weeks?','What to do'],S.plan.map(p=>[p.gap,p.dealbreaker?'Yes':'No',p.closable?'Yes':'No',p.action])):null);
  }
  function render(){$('coachBox').replaceChildren(...[K.needKey('Drafting stories and the mock interview'),h('div',{className:'two'},carl(),bank()),mock(),gaps()].filter(Boolean))}
  return{render};
})();
