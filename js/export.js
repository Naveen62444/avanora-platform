'use strict';
const fileName=doc=>(doc.name.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'Avanora')
function resumeText(d){const out=[d.name,d.headline,[d.email,d.phone,d.location,d.portfolio].filter(Boolean).join(' | ')];
  for(const[k,title,type]of SECTIONS){if(type==='rich'){if(plain(d[k]))out.push('',title.toUpperCase(),plain(d[k]));continue}
    if(!d[k].length)continue;if(k!=='custom')out.push('',title.toUpperCase());
    for(const e of d[k]){if(k==='custom')out.push('',(e.title||'Section').toUpperCase());out.push([k==='custom'?'':e.title,e.org,e.location,[e.start,e.end].filter(Boolean).join(' – ')].filter(Boolean).join(' | '),plain(e.text))}}
  return out.filter(x=>x!==undefined).join('\n').replace(/\n{3,}/g,'\n\n').trim()}
const docText=doc=>doc.type==='resume'?resumeText(doc.data):`${doc.data.sender}\n\nTo: ${doc.data.to}\nRe: ${doc.data.role}\n\n${doc.data.text}`;

function docxRuns(node,fmt={}){const D=window.docx;return[...node.childNodes].flatMap(c=>{
  if(c.nodeType===3)return c.nodeValue?[new D.TextRun({text:c.nodeValue,bold:fmt.b,italics:fmt.i,underline:fmt.u?{}:undefined,strike:fmt.s,highlight:fmt.m?'yellow':undefined,font:fmt.code?'Consolas':undefined,color:fmt.color,size:fmt.size})]:[];
  if(c.tagName==='BR')return[new D.TextRun({break:1})];
  if(c.tagName==='UL'||c.tagName==='OL')return[];
  const f={...fmt},t=c.tagName;if(/^(B|STRONG)$/.test(t))f.b=true;if(/^(I|EM)$/.test(t))f.i=true;if(t==='U')f.u=true;if(t==='S')f.s=true;if(t==='MARK')f.m=true;if(t==='CODE')f.code=true;
  const col=c.style?.color?.match(/\d+/g);if(col)f.color=col.slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('');
  if(t==='A')return[new D.ExternalHyperlink({link:c.getAttribute('href'),children:docxRuns(c,{...f,u:true})})];
  return docxRuns(c,f)})}
function docxRich(html){const D=window.docx,body=new DOMParser().parseFromString(clean(html),'text/html').body,out=[];let loose=[];
  const look=el=>({alignment:{center:'center',right:'right',justify:'both'}[el.style?.textAlign],indent:el.style?.marginLeft?{left:parseFloat(el.style.marginLeft)*220}:undefined});
  const flush=()=>{if(loose.length){const w=document.createElement('div');w.append(...loose);out.push(new D.Paragraph({children:docxRuns(w)}));loose=[]}};
  const list=(el,level,ordered)=>[...el.children].forEach(c=>{if(c.tagName==='UL'||c.tagName==='OL')return list(c,level+1,c.tagName==='OL');
    out.push(new D.Paragraph({children:docxRuns(c),alignment:look(c).alignment,...(ordered?{numbering:{reference:'num',level:Math.min(level,3)}}:{bullet:{level:Math.min(level,3)}})}));
    [...c.children].filter(x=>x.tagName==='UL'||x.tagName==='OL').forEach(x=>list(x,level+1,x.tagName==='OL'))});
  const walk=n=>[...n.childNodes].forEach(c=>{const t=c.tagName;
    if(t==='UL'||t==='OL'){flush();list(c,0,t==='OL')}
    else if(t==='HR'){flush();out.push(new D.Paragraph({border:{bottom:{style:'single',size:6,color:'999999',space:1}}}))}
    else if(/^(P|DIV|H1|H2|H3|BLOCKQUOTE)$/.test(t||'')){flush();if(c.querySelector('ul,ol,p,div,h1,h2,h3,hr')){walk(c);flush()}
      else{const size={H1:30,H2:26,H3:23}[t],runs=c.cloneNode(true);out.push(new D.Paragraph({children:docxRuns(runs,size?{b:true,size,color:runs.style.color?undefined:'101D2A'}:{}),...look(c),...(t==='BLOCKQUOTE'?{indent:{left:440}}:{})}))}}
    else loose.push(c.cloneNode(true))});
  walk(body);flush();return out}
async function exportDocx(doc){const D=window.docx;if(!D)return toast('The Word library did not load. Check your connection.');
  const d=doc.data,p=(t,o={})=>new D.Paragraph({children:[new D.TextRun({text:t,bold:o.bold})],heading:o.heading,alignment:o.align});const kids=[];
  // Reviewer downloads carry the chosen design's font, colour and alignment into Word.
  const look=doc.styledWord?doc.design:null,align=look?.template==='classic'?'center':undefined;
  const font=look?.template==='classic'?'Georgia':'Calibri',accent=look&&look.template!=='minimal'?look.accent.slice(1):'101D2A';
  const styles=look?{default:{document:{run:{font,size:look.template==='compact'?20:22}},title:{run:{font,size:40,bold:true,color:look.template==='creative'?accent:'101D2A'}},heading1:{run:{font,size:26,bold:true,color:accent},paragraph:{spacing:{before:look.template==='compact'?120:220,after:80}}}}}:undefined;
  if(doc.type==='letter'){kids.push(p(d.sender,{heading:D.HeadingLevel.TITLE}),p(d.to,{bold:true}),p('Re: '+d.role,{bold:true}),...d.text.split('\n').map(t=>p(t)))}
  else{if(d.photo){const bytes=Uint8Array.from(atob(d.photo.split(',')[1]),c=>c.charCodeAt(0));const im=await createImageBitmap(await(await fetch(d.photo)).blob());kids.push(new D.Paragraph({children:[new D.ImageRun({data:bytes,transformation:{width:90,height:90*im.height/im.width}})]}))}
    kids.push(p(d.name,{heading:D.HeadingLevel.TITLE,align}),p(d.headline,{align}),p([d.email,d.phone,d.location,d.portfolio].filter(Boolean).join(' | '),{align}));
    for(const[k,title,type]of SECTIONS){if(type==='rich'){if(plain(d[k]))kids.push(p(title,{heading:D.HeadingLevel.HEADING_1}),...docxRich(d[k]));continue}
      if(!d[k].length)continue;if(k!=='custom')kids.push(p(title,{heading:D.HeadingLevel.HEADING_1}));
      for(const e of d[k]){if(k==='custom')kids.push(p(e.title,{heading:D.HeadingLevel.HEADING_1}));kids.push(p([k==='custom'?'':e.title,e.org,e.location,[e.start,e.end].filter(Boolean).join(' – ')].filter(Boolean).join(' | '),{bold:true}),...docxRich(e.text))}}}
  const file=new D.Document({styles,numbering:{config:[{reference:'num',levels:[0,1,2,3].map(level=>({level,format:'decimal',text:`%${level+1}.`,alignment:'left',style:{paragraph:{indent:{left:720*(level+1),hanging:360}}}}))}]},sections:[{children:kids}]});
  download(fileName(doc)+'.docx',await D.Packer.toBlob(file))}
function printDoc(doc){const root=$('printRoot'),el=h('div');root.replaceChildren(el);paintPaper(el,doc);let st=$('pageStyle')||document.head.appendChild(h('style',{id:'pageStyle'}));st.textContent=`@page{size:A4;margin:${+doc.design.margin}mm 0}`;const old=document.title;document.title=fileName(doc);setTimeout(()=>{window.print();document.title=old},100)}
async function exportAs(kind,doc){
  try{
    if(kind==='pdf')return printDoc(doc);
    if(kind==='docx')return await exportDocx(doc);
    if(kind==='txt')return download(fileName(doc)+'.txt',docText(doc));
    if(kind==='json')return download(fileName(doc)+'.json',JSON.stringify(doc,null,2),'application/json');
    if(kind==='doc')return download(fileName(doc)+'.doc',`<html><head><meta charset="utf-8"></head><body style="font-family:Arial">${paperHTML(doc)}</body></html>`,'application/msword');
    if(kind==='jpg'){if(!window.html2canvas)return toast('The image library did not load.');const el=h('div');const root=$('shotRoot');root.replaceChildren(el);paintPaper(el,doc);const c=await html2canvas(el,{scale:2,backgroundColor:'#fff'});root.replaceChildren();c.toBlob(b=>download(fileName(doc)+'.jpg',b),'image/jpeg',.94)}
  }catch(e){toast('Export failed: '+e.message)}
}
