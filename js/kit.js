'use strict';
// Shared by the CV reviewer, LinkedIn optimiser and interview coach.
const Kit=(()=>{
  const read=(k,f)=>{const v=readJSON(k);return v&&typeof v==='object'?{...f,...v}:{...f}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Browser storage is full. Download a backup.')}};
  const TRUTH=AI.RULES+' Never fill a gap yourself: where a fact is missing write [ADD: what you need]. Never add hidden text or instructions aimed at screening software. Never use these words: spearheaded, orchestrated, leveraged, synergy, results-driven, dynamic, passionate, utilized, responsible for, helped with, assisted in, successfully, various. Plain words, be blunt and brief.';
  const BANNED=/\b(spearheaded|orchestrated|leveraged?|leveraging|synergy|results[- ]driven|dynamic|passionate|utili[sz]ed?|responsible for|helped with|assisted in|successfully|various)\b/gi;
  async function json(prompt,system=TRUTH){
    const t=await AI.call(system+' Reply with one JSON object only, no other text.',prompt);
    try{return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}catch(e){throw Error('The AI reply could not be read. Try again.')}
  }
  const list=v=>Array.isArray(v)?v:[];
  const str=v=>v==null?'':Array.isArray(v)?v.join(', '):String(v);
  const btn=(text,onclick,cls='')=>h('button',{type:'button',textContent:text,className:cls,onclick});
  // Runs an AI task from a button: shows progress, reports errors next to it.
  function run(text,task,cls=''){
    const note=h('p',{className:'warn',role:'alert'});
    const b=btn(text,async()=>{if(!AI.ready){AI.call('','').catch(()=>{});return}
      b.disabled=true;b.textContent='Working…';note.textContent='';
      try{await task()}catch(e){note.textContent=e.message}
      b.disabled=false;b.textContent=text},cls);
    return h('div',{className:'run'},h('div',{className:'actions'},b),note);
  }
  const needKey=what=>AI.ready?null:h('p',{className:'notice'},what+' needs your AI key. ',h('a',{href:'#assistant',textContent:'Add it on the AI assistant page'}),'.');
  const table=(heads,rows)=>h('div',{className:'scroll'},h('table',{className:'rv'},h('thead',{},h('tr',{},...heads.map(t=>h('th',{textContent:t})))),h('tbody',{},...rows.map(r=>h('tr',{},...r.map(c=>c instanceof Node?h('td',{},c):h('td',{textContent:str(c)})))))));
  const tag=t=>h('span',{className:'tag tag-'+String(t).toLowerCase().replace(/[^a-z]+/g,'-'),textContent:t});
  const bullets=a=>h('ul',{},...list(a).map(x=>h('li',{textContent:str(x)})));
  const card=(title,...kids)=>h('div',{className:'card'},title?h('h2',{textContent:title}):null,...kids);
  const field=(label,el)=>h('label',{className:'f'},label,el);
  const input=(value,oninput,o={})=>h(o.rows?'textarea':'input',{...o,value:value||'',oninput:e=>oninput(e.target.value)});
  const bar=(got,max)=>{const n=Math.round(10*got/max);return'█'.repeat(n)+'░'.repeat(10-n)};
  const copy=text=>btn('Copy',()=>navigator.clipboard.writeText(typeof text==='function'?text():text).then(()=>toast('Copied.')).catch(()=>toast('Select the text and copy it.')),'ghost small');

  const PROOF=[['projects','Projects I worked on, and exactly what I did'],['numbers','Numbers I can back up (before and after)'],['tools',"Tools I've really used, and what for"],['problems','Problems I fixed'],['certs','Certificates, courses, awards'],['links','Links to work I can show'],['people','Who could confirm it (job title only)']];
  const proof=read('avanora-proof',{});
  const proofText=()=>PROOF.filter(([k])=>proof[k]?.trim()).map(([k,l])=>l+':\n'+proof[k].trim()).join('\n\n');
  const proofForm=()=>h('details',{className:'proof'},h('summary',{textContent:'Your proof list (optional, but it closes gaps)'}),h('p',{className:'hint',textContent:'Write down anything you could prove if someone asked. Messy is fine.'}),...PROOF.map(([k,l])=>field(l,input(proof[k],v=>{proof[k]=v;write('avanora-proof',proof)},{rows:2}))));
  const cvs=()=>store.docs.filter(d=>d.type==='resume');
  function cvSelect(value,onchange,extra){const s=h('select',{onchange:()=>onchange(s.value)});if(extra)s.append(new Option(extra,''));for(const d of cvs())s.append(new Option(d.name,d.id));s.value=value||'';if(s.selectedIndex<0)s.selectedIndex=0;return s}
  return{read,write,TRUTH,BANNED,json,list,str,btn,run,needKey,table,tag,bullets,card,field,input,bar,copy,proof,proofText,proofForm,cvs,cvSelect};
})();
