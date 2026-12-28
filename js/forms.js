'use strict';
function h(tag,props={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(x=>x!=null));return e}
function field(label,obj,key,onChange,type='text'){const i=h('input',{type,value:obj[key]||''});i.oninput=()=>{obj[key]=i.value;onChange()};return h('label',{className:'f'},label,i)}

// The CV form, shared by the editor and the import review screen.
const TIPS={basics:'Use your full name, one phone number and a professional email. UK employers usually expect no photo.',summary:'Aim for 30 to 80 words: who you are, your strongest evidence and the role you want.',experience:'Newest first. Start each bullet with an action verb and give a number where you truly have one.',education:'Newest first. Give each qualification its own entry.',projects:'Name the tools you used and what changed because of the project.',skills:'List skills by name, using the wording of the job advert only where it is true for you.',certifications:'Add the issuer and year.',custom:'Volunteering, languages or awards. Keep it relevant.'};
function resumeForm(box,data,onChange,open=new Set(['basics']),onDone){
  const draw=()=>{
    box.replaceChildren();
    const section=(key,title,count)=>{const d=h('details',{className:'sec',open:open.has(key)},h('summary',{},title,count?h('em',{textContent:count}):null));d.dataset.sec=key;d.append(h('p',{className:'hint',textContent:TIPS[key]}));d.ontoggle=()=>d.open?open.add(key):open.delete(key);box.append(d);return d};
    const b=section('basics','Personal details');
    const photo=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp'});
    photo.onchange=()=>{const f=photo.files[0];if(!f)return;shrink(f).then(url=>{data.photo=url;onChange();draw()}).catch(()=>toast('That image could not be read.'))};
    const rm=data.photo?h('button',{type:'button',className:'ghost',textContent:'Remove photo',onclick:()=>{data.photo='';onChange();draw()}}):null;
    b.append(h('div',{className:'photo-row'},data.photo?h('img',{src:data.photo,alt:'Your photo'}):null,h('label',{className:'f'},'Photo (optional)',photo),rm),
      h('div',{className:'grid2'},...[['name','Full name'],['headline','Headline'],['email','Email','email'],['phone','Phone','tel'],['location','Location'],['portfolio','Website or LinkedIn']].map(([k,l,t])=>field(l,data,k,onChange,t))));
    for(const[key,title,type]of SECTIONS){
      if(type==='rich'){section(key,title).append(rich(title,data,key,onChange));continue}
      const d=section(key,title,data[key].length||'');
      data[key].forEach((e,i)=>{
        const move=n=>{const a=data[key];[a[i],a[i+n]]=[a[i+n],a[i]];open.add(key);onChange();draw()};
        const btn=(t,label,fn,off)=>{const x=h('button',{type:'button',className:'ghost',textContent:t,title:label,disabled:!!off,onclick:fn});x.setAttribute('aria-label',label);return x};
        const card=h('div',{className:'entry'},
          h('div',{className:'entry-head'},h('strong',{textContent:e.title||ENTRY[key][0]+' '+(i+1)}),btn('↑','Move up',()=>move(-1),i===0),btn('↓','Move down',()=>move(1),i===data[key].length-1),btn('Remove','Remove entry',()=>{if(confirm('Remove this entry?')){data[key].splice(i,1);onChange();draw()}})),
          h('div',{className:'grid2'},field(ENTRY[key][0],e,'title',onChange),field(ENTRY[key][1],e,'org',onChange),field('Start',e,'start',onChange),field('End (or Present)',e,'end',onChange),field('Location',e,'location',onChange)),
          rich('Description',e,'text',onChange));
        card.dataset.sec=key+':'+i;d.append(card)});
      d.append(h('button',{type:'button',className:'add',textContent:'+ Add '+(key==='custom'?'section':title.toLowerCase().replace(/s$/,'')),onclick:()=>{data[key].push(entry());open.add(key);onChange();draw()}}));
    }
    if(onDone)box.querySelectorAll('details.sec').forEach(d=>d.append(doneButton(()=>{open.delete(d.dataset.sec);d.open=false;onDone(d)})));
  };
  draw();
}
function doneButton(fn){return h('button',{type:'button',className:'done',textContent:'Save section',onclick:fn})}
function shrink(file){return new Promise((ok,no)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const s=Math.min(1,480/Math.max(img.width,img.height)),c=h('canvas',{width:img.width*s,height:img.height*s});c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',.88))};img.onerror=no;img.src=url})}

function paperHTML(doc){
  const d=doc.data;
  if(doc.type==='letter')return`<div data-sec="letter"><h1>${esc(d.sender||'Your name')}</h1><p class="meta">${esc(new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}))}</p><p><strong>${esc(d.to||'Recipient')}</strong></p><p><strong>Re: ${esc(d.role||'Application')}</strong></p><div class="letter-body">${esc(d.text||'Write your cover letter here.')}</div></div>`;
  let out=`<header data-sec="basics">${d.photo?`<img src="${d.photo}" alt="">`:''}<h1>${esc(d.name||'Your name')}</h1>${d.headline?`<p class="headline">${esc(d.headline)}</p>`:''}<p class="meta">${[d.email,d.phone,d.location,d.portfolio].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}</p></header>`;
  for(const[key,title,type]of SECTIONS){
    if(type==='rich'){if(plain(d[key]))out+=`<section data-sec="${key}"><h2>${title}</h2><div>${clean(d[key])}</div></section>`;continue}
    if(!d[key].length)continue;
    out+=`<section data-sec="${key}">${key==='custom'?'':`<h2>${title}</h2>`}`+d[key].map((e,i)=>`<article data-sec="${key}:${i}">${key==='custom'?`<h2>${esc(e.title||'Section')}</h2>`:''}<div class="row"><strong>${esc(key==='custom'?e.org:e.title)}</strong><span>${esc([e.start,e.end].filter(Boolean).join(' – '))}</span></div><div class="row sub"><span>${key==='custom'?'':esc(e.org)}</span><span>${esc(e.location)}</span></div><div>${clean(e.text)}</div></article>`).join('')+'</section>';
  }
  return out;
}
function paintPaper(el,doc){const s=doc.design;el.className='paper t-'+s.template;el.style.cssText=`--a:${/^#[0-9a-f]{6}$/i.test(s.accent)?s.accent:'#0e7f8c'};--fs:${+s.size}pt;--lh:${+s.leading};--m:${+s.margin}mm;--gap:${+s.gap}px`;el.innerHTML=paperHTML(doc)}
