'use strict';
// Faded sample text fills anything still empty, in the editor preview only. It is never saved or exported.
const G='\u2063', gh=s=>G+s+G;
const list=(...a)=>'<ul>'+a.map(x=>`<li>${gh(x)}</li>`).join('')+'</ul>';
const SAMPLE={name:'Your Name',headline:'Your professional headline',email:'you@example.com',phone:'07000 000000',location:'Your town',portfolio:'linkedin.com/in/you',
  summary:`<p>${gh('Two or three sentences about who you are, what you do well and the role you want next.')}</p>`,
  skills:list('Your technical skills','Tools you use','Strengths with evidence'),
  experience:{title:'Job title',org:'Employer',location:'City',start:'Start',end:'Present',text:list('What you did, using a strong verb','A result you can stand behind')},
  education:{title:'Qualification',org:'University or school',location:'City',start:'Start',end:'End',text:`<p>${gh('Grade, modules or dissertation')}</p>`},
  projects:{title:'Project name',org:'Tools used',location:'',start:'Year',end:'',text:list('What you built and why it mattered')},
  certifications:{title:'Certificate name',org:'Issuer',location:'',start:'Year',end:'',text:''},
  custom:{title:'Languages',org:'',location:'',start:'',end:'',text:list('Language and level')}};
function withSample(d){
  const out={...d};
  for(const k of ['name','headline','email','phone','location','portfolio'])if(!d[k])out[k]=gh(SAMPLE[k]);
  for(const k of ['summary','skills'])if(!plain(d[k]))out[k]=SAMPLE[k];
  for(const[k,,type]of SECTIONS)if(type==='list')out[k]=(d[k].length?d[k]:[{}]).map(e=>{const x=entry(e);for(const f in x){const s=SAMPLE[k][f];if(!plain(x[f])&&s)x[f]=f==='text'?s:gh(s)}return x});
  return out;
}
function paintPreview(el,doc){
  const d=doc.data;
  paintPaper(el,{...doc,data:doc.type==='resume'?withSample(d):{sender:d.sender||gh('Your Name'),to:d.to||gh('Hiring manager, Company'),role:d.role||gh('Job title'),text:d.text||gh('Dear Hiring Manager,\n\nSay which role you want and why this employer.\n\nGive one or two real examples that match what they ask for.\n\nThank them and say what happens next.\n\nYours sincerely,\nYour name')}});
  el.innerHTML=el.innerHTML.replace(/\u2063([^\u2063]*)\u2063/g,'<span class="gh">$1</span>');
  if(doc.type==='resume'&&!d.photo)el.querySelector('header')?.insertAdjacentHTML('afterbegin','<span class="photo-gh gh">Photo (optional)</span>');
}

// Pick a design before writing.
function chooseDesign(data,done){
  let pick='modern';
  const grid=h('div',{className:'design-grid'});
  for(const t of TEMPLATES){
    const sheet=h('div');paintPreview(sheet,{type:'resume',data:data||blankResume(),design:design({template:t})});
    const b=h('button',{type:'button',className:'design-card',onclick:()=>{pick=t;mark()},ondblclick:()=>{$('modal').close();done(t)}},h('span',{className:'thumb'},sheet),h('strong',{textContent:t[0].toUpperCase()+t.slice(1)}));
    b.dataset.t=t;grid.append(b)}
  const mark=()=>grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===pick)));mark();
  modal('Choose your design',h('div',{},h('p',{textContent:'Pick a look to start with. You can change it at any time.'}),grid,h('div',{className:'actions'},h('button',{type:'button',textContent:'Use this design',onclick:()=>{$('modal').close();done(pick)}}))));
  $('modal').classList.add('wide');$('modal').addEventListener('close',()=>$('modal').classList.remove('wide'),{once:true});
}

// Page-change animations: a copy of the old page leaves and reveals the new one.
let lastFx=-1;
function swapDesign(change){
  const paper=$('paper'),wrap=$('sheetWrap');
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!paper.offsetWidth)return change();
  wrap.querySelectorAll('.fx').forEach(x=>x.remove());
  const layer=h('div',{className:'fx'}),copy=()=>{const c=paper.cloneNode(true);c.removeAttribute('id');c.classList.remove('focusing');c.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));return c};
  let old=copy();const height=paper.getBoundingClientRect().height;change();layer.append(old);wrap.append(layer);
  let n;do n=Math.floor(Math.random()*5);while(n===lastFx);lastFx=n;
  layer.dataset.fx=['turn','scan','shred','brush','toss'][n];
  const run=(el,frames,o)=>el.animate(frames,{fill:'forwards',easing:'ease-in-out',...o});
  const prop=(cls,text='')=>{const p=h('b',{className:cls,textContent:text});layer.append(p);return p};
  if(n===0){layer.style.perspective='1600px';old.style.transformOrigin='left center';run(old,[{transform:'rotateY(0)'},{transform:'rotateY(-105deg)',filter:'brightness(.6)'}],{duration:1000})}
  if(n===1){run(old,[{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(100% 0 0 0)'}],{duration:1200,easing:'linear'});run(prop('scanbar'),[{top:'0px'},{top:height+'px'}],{duration:1200,easing:'linear'})}
  if(n===2){old.remove();for(let i=0;i<14;i++){const s=copy();s.style.position='absolute';s.style.top='0';s.style.left='0';s.style.clipPath=`inset(0 ${100-(i+1)*100/14}% 0 ${i*100/14}%)`;layer.append(s);run(s,[{transform:'none',opacity:1},{transform:`translateY(${650+Math.random()*350}px) rotate(${Math.random()*10-5}deg)`,opacity:0}],{duration:900,delay:Math.random()*300,easing:'cubic-bezier(.6,0,1,.6)'})}}
  if(n===3){run(old,[{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:1300});const br=prop('brush','🖌️');run(br,[0,.25,.5,.75,1].map((t,i)=>({left:t*100+'%',top:(i%2?70:20)+'%'})),{duration:1300});for(let i=0;i<30;i++){const dot=prop('dust');dot.style.left=Math.random()*100+'%';dot.style.top=Math.random()*80+'%';run(dot,[{opacity:0,transform:'none'},{opacity:1},{opacity:0,transform:`translate(${40+Math.random()*60}px,${-30-Math.random()*50}px)`}],{duration:700,delay:i*25})}}
  if(n===4)run(old,[{transform:'none',opacity:1},{transform:'scale(.6) rotate(-12deg)',borderRadius:'40%',offset:.45},{transform:'translate(120%,-30%) scale(.05) rotate(220deg)',opacity:0}],{duration:1000});
  setTimeout(()=>layer.remove(),1450);
}
