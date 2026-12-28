'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const KEY='avanora-v1';
const SECTIONS=[['summary','Summary','rich'],['experience','Experience','list'],['education','Education','list'],['projects','Projects','list'],['skills','Skills','rich'],['certifications','Certifications','list'],['custom','Custom sections','list']];
const ENTRY={experience:['Job title','Employer'],education:['Qualification','School or university'],projects:['Project name','Organisation or tech'],certifications:['Certificate','Issuer'],custom:['Section heading','Subheading']};

// Only simple formatting survives, so imported or restored files cannot inject scripts.
function clean(html){
  const doc=new DOMParser().parseFromString(String(html||''),'text/html');
  const ok=new Set(['B','STRONG','I','EM','U','S','CODE','MARK','H1','H2','H3','HR','UL','OL','LI','P','BR','DIV','A','BLOCKQUOTE','SPAN']);
  const colors=['#1d242c','#dc2626','#ea580c','#16a34a','#2563eb','#7c3aed','#6b7280'];
  const hex=v=>{const m=String(v||'').match(/^rgb\((\d+), ?(\d+), ?(\d+)\)$/);return m?'#'+m.slice(1).map(x=>(+x).toString(16).padStart(2,'0')).join(''):String(v||'').toLowerCase()};
  const walk=n=>[...n.childNodes].map(c=>{
    if(c.nodeType===3)return esc(c.nodeValue.replace(/\u200b/g,''));
    if(c.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT'].includes(c.tagName))return'';
    let inner=walk(c),tag=c.tagName;
    if(tag==='STRIKE'||tag==='DEL')tag='S';
    const st=c.style,color=hex(st.color||c.getAttribute('color')),styles=[];
    if(colors.includes(color))styles.push('color: '+color);
    if(/^(P|DIV|H1|H2|H3|LI)$/.test(tag)){const al=st.textAlign||c.getAttribute('align');if(/^(left|center|right|justify)$/.test(al||''))styles.push('text-align: '+al);if(/^[2468]em$/.test(st.marginLeft))styles.push('margin-left: '+st.marginLeft)}
    const attr=styles.length?` style="${styles.join('; ')}"`:'';
    if(tag==='FONT'||tag==='SPAN')return attr?`<span${attr}>${inner}</span>`:inner;
    if(!ok.has(tag))return inner;
    const t=tag.toLowerCase();
    if(t==='br'||t==='hr')return`<${t}>`;
    if(t==='a'){const h=c.getAttribute('href')||'';return/^(https?:|mailto:)/i.test(h)?`<a href="${esc(h)}" target="_blank" rel="noopener">${inner}</a>`:inner}
    return`<${t}${attr}>${inner}</${t}>`}).join('');
  return walk(doc.body);
}
const textToHtml=t=>{let out='',list=false;for(const raw of String(t||'').split('\n')){const line=raw.trim();if(!line)continue;const b=line.match(/^[•▪●\-*–]\s*(.*)/);if(b){if(!list){out+='<ul>';list=true}out+=`<li>${esc(b[1])}</li>`}else{if(list){out+='</ul>';list=false}out+=`<p>${esc(line)}</p>`}}return out+(list?'</ul>':'')};
const plain=html=>{const d=new DOMParser().parseFromString(clean(html).replace(/<li>/g,'• ').replace(/<li [^>]*>/g,'• ').replace(/<\/(p|li|div|h[1-3]|blockquote)>|<br>|<hr>/g,'\n'),'text/html');return d.body.textContent.replace(/\n{2,}/g,'\n').trim()};

const blankResume=()=>({name:'',headline:'',email:'',phone:'',location:'',portfolio:'',photo:'',summary:'',skills:'',experience:[],education:[],projects:[],certifications:[],custom:[]});
const entry=(o={})=>({title:'',org:'',location:'',start:'',end:'',text:'',...o});
const design=(o={})=>({template:'modern',accent:'#0e7f8c',size:10.5,leading:1.5,margin:16,gap:14,...o});
const newDoc=(type,name,data,d)=>({id:uid(),type,name,updated:Date.now(),data:data||(type==='resume'?blankResume():{to:'',role:'',text:'',sender:''}),design:design(d)});

// Bring any saved shape (old or new) into the current one.
function normaliseResume(r={}){
  const out=blankResume();
  for(const k of ['name','headline','email','phone','location','portfolio'])out[k]=String(r[k]||'');
  out.photo=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo||'')?r.photo:'';
  for(const k of ['summary','skills'])out[k]=/<\/?[a-z]/i.test(r[k]||'')?clean(r[k]):textToHtml(r[k]);
  for(const [k,,type] of SECTIONS)if(type==='list'){const v=r[k];out[k]=Array.isArray(v)?v.map(e=>{const x=entry();for(const f in x)x[f]=String(e?.[f]||'');x.text=clean(x.text);return x}):v?[entry({text:textToHtml(v)})]:[]}
  return out;
}
function migrate(saved){
  const st={docs:[],applications:[]};
  if(!saved)return st;
  st.applications=Array.isArray(saved.applications)?saved.applications:[];
  if(Array.isArray(saved.docs)){st.docs=saved.docs.map(d=>({...newDoc(d.type==='letter'?'letter':'resume',String(d.name||'Untitled')),id:/^[a-z0-9]+$/.test(d.id)?d.id:uid(),updated:+d.updated||Date.now(),design:design(d.design),data:d.type==='letter'?{to:'',role:'',text:'',sender:'',...d.data}:normaliseResume(d.data)}));return st}
  const r=saved.resume||{};
  if(Object.entries(r).some(([k,v])=>v&&!['template','accent'].includes(k)))st.docs.push(newDoc('resume',r.name?r.name+' CV':'My CV',normaliseResume(r),{template:r.template||'modern',accent:r.accent||'#0e7f8c'}));
  const l=saved.letter||{};
  if(l.text||l.to||l.role)st.docs.push(newDoc('letter','Cover letter'+(l.to?' for '+l.to:''),{to:l.to||'',role:l.role||'',text:l.text||'',sender:r.name||''}));
  return st;
}
const readJSON=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
let store=(()=>{const raw=readJSON(KEY);const st=migrate(raw);if(raw&&!raw.docs){try{localStorage.setItem(KEY+'-before-upgrade',JSON.stringify(raw))}catch(e){}}
  for(const v of readJSON('avanora-versions')||[])if(!raw?.docs)st.docs.push(newDoc('resume',String(v.name),normaliseResume(v.resume)));return st})();
let saveFailed=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(store));saveFailed=false}catch(e){if(!saveFailed)alert('Browser storage is full. Download a backup, then remove large photos or old documents.');saveFailed=true}}
save();
function download(name,content,type='text/plain;charset=utf-8'){const u=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
let toastTimer;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3500)}
