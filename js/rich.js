'use strict';
// Rich text box: icon toolbar, "more" menu, markdown shortcuts and a character count.
const RichText=(()=>{
  const COLORS=[['#1d242c','Black'],['#dc2626','Red'],['#ea580c','Orange'],['#16a34a','Green'],['#2563eb','Blue'],['#7c3aed','Purple'],['#6b7280','Grey']];
  const P={bold:'<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',italic:'<path d="M11 5h7M6 19h7M14.500 5l-5 14"/>',underline:'<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
    link:'<path d="M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M8 12h8"/>',ul:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',ol:'<path d="M11 6h9M11 12h9M11 18h9M4 4.500l1.500-.5v5M4 15h2.500L4 19h3"/>',
    more:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',spark:'<path d="M11 4l2 5.500L18.500 11 13 13l-2 5.500L9 13l-5.500-2L9 9.500zM19 4v4M17 6h4"/>',strike:'<path d="M4 12h16M16 6.500C15 5 13.500 4.500 12 4.500c-2.500 0-4 1.300-4 3.200 0 1.600 1 2.500 3 3.100M8 17c.8 1.700 2.300 2.500 4.200 2.500 2.600 0 4.300-1.300 4.300-3.400 0-.8-.2-1.500-.7-2"/>',
    code:'<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',mark:'<path d="M9 14l-4 4v2h5l2-2M8 12l8-8 5 5-8 8z"/>',left:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',center:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',right:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',justify:'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
    para:'<path d="M13 4v16M17 4v16M19 4H9.500a4.500 4.500 0 0 0 0 9H13"/>',h1:'<path d="M4 6v12M12 6v12M4 12h8M17 11l2-1v8"/>',h2:'<path d="M3 6v12M11 6v12M3 12h8M15 11c.5-1.500 5-1.700 5 .8 0 2-3.500 3.500-5 6.200h5"/>',h3:'<path d="M3 6v12M11 6v12M3 12h8M15 10.500h5l-3 3c2 0 3 1 3 2.300 0 2.400-4 2.800-5 1"/>',
    indent:'<path d="M11 6h9M11 12h9M4 18h16M4 6l4 3-4 3"/>',outdent:'<path d="M11 6h9M11 12h9M4 18h16M8 6L4 9l4 3"/>',hr:'<path d="M4 12h16"/>',clear:'<path d="M6 6V4h12v2M12 4l-3 16M6 20h6M15 15l5 5M20 15l-5 5"/>',undo:'<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>',redo:'<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>',check:'<path d="M5 12l5 5 9-10"/>'};
  const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const BLOCK='p,div,h1,h2,h3,li';
  let openMenu=null;
  const closeMenu=()=>{openMenu?.remove();openMenu=null};
  addEventListener('pointerdown',e=>{if(openMenu&&!openMenu.contains(e.target)&&!e.target.closest('.rt-more'))closeMenu()});
  addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
  addEventListener('scroll',e=>{if(openMenu&&e.target.contains?.(openMenu.anchor))closeMenu()},true);
  addEventListener('hashchange',closeMenu);

  function make(label,obj,key,onChange){
    const area=h('div',{className:'rt-area',contentEditable:'true',role:'textbox'});area.setAttribute('aria-label',label);area.setAttribute('aria-multiline','true');area.innerHTML=clean(obj[key]);
    const count=h('span');let md=true,saved=null;
    const sync=()=>{obj[key]=clean(area.innerHTML);count.textContent=area.textContent.length+' characters';onChange();state()};
    const inside=n=>n&&area.contains(n);
    const remember=()=>{const s=getSelection();if(s.rangeCount&&inside(s.anchorNode))saved=s.getRangeAt(0).cloneRange()};
    const restore=()=>{area.focus({preventScroll:true});if(saved&&inside(saved.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(saved)}};
    const exec=(c,v,css=false)=>{restore();document.execCommand('styleWithCSS',false,css);document.execCommand(c,false,v);remember();sync()};
    const up=(sel)=>{const s=getSelection();let n=s.anchorNode;n=n?.nodeType===3?n.parentNode:n;const hit=n?.closest?.(sel);return hit&&hit!==area&&inside(hit)?hit:null};
    // wrap or unwrap the selected text (code and highlight)
    function toggleWrap(tag){
      restore();const s=getSelection();if(!s.rangeCount||s.isCollapsed)return toast('Select some text first.');
      const range=s.getRangeAt(0),nodes=[],w=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);
      while(w.nextNode())if(range.intersectsNode(w.currentNode))nodes.push(w.currentNode);
      const parts=nodes.map(n=>{const a=n===range.startContainer?range.startOffset:0,b=n===range.endContainer?range.endOffset:n.length;if(b<=a)return null;if(b<n.length)n.splitText(b);return a?n.splitText(a):n}).filter(Boolean);
      const all=parts.every(n=>n.parentNode.closest(tag));
      for(const n of parts){const old=n.parentNode.closest(tag);if(all){if(old?.isConnected)old.replaceWith(...old.childNodes)}else if(!old){const el=document.createElement(tag);n.replaceWith(el);el.append(n)}}
      if(parts.length){const r=document.createRange();r.setStartBefore(parts[0]);r.setEndAfter(parts.at(-1));s.removeAllRanges();s.addRange(r)}
      remember();sync();
    }
    function indent(dir){
      restore();if(up('li'))return exec(dir>0?'indent':'outdent');
      if(!up(BLOCK))document.execCommand('formatBlock',false,'p');
      const r=getSelection().getRangeAt(0);let blocks=[...area.querySelectorAll(BLOCK)].filter(b=>r.intersectsNode(b));if(!blocks.length)blocks=[up(BLOCK)].filter(Boolean);
      for(const b of blocks){const n=Math.max(0,Math.min(4,(parseFloat(b.style.marginLeft)||0)/2+dir));b.style.marginLeft=n?n*2+'em':''}
      remember();sync();
    }
    function clear(){
      restore();document.execCommand('removeFormat');document.execCommand('unlink');document.execCommand('formatBlock',false,'p');
      const r=getSelection().rangeCount?getSelection().getRangeAt(0):null;
      if(r){area.querySelectorAll('code,mark,span,font,s,strike').forEach(e=>{if(r.intersectsNode(e))e.replaceWith(...e.childNodes)});area.querySelectorAll('[style]').forEach(e=>{if(r.intersectsNode(e))e.removeAttribute('style')})}
      remember();sync();
    }
    function link(){
      remember();const r=saved;const url=prompt('Link address','https://');if(!url||!/^(https?:|mailto:)/i.test(url))return;restore();
      const empty=!r||r.collapsed;exec(empty?'insertHTML':'createLink',empty?`<a href="${esc(url)}">${esc(url)}</a>`:url);
    }
    const style=()=>(up('h1,h2,h3')?.tagName||'P').toLowerCase();
    const align=()=>up('[style*="text-align"]')?.style.textAlign||'left';

    const bar=h('div',{className:'rt-bar',role:'toolbar'}),toggles=[];
    const button=(cls,name,title,fn)=>{const b=h('button',{type:'button',className:cls,title});b.setAttribute('aria-label',title);b.innerHTML=icon(name);b.onmousedown=e=>{e.preventDefault();remember()};b.onclick=fn;bar.append(b);return b};
    for(const[name,title,cmd]of [['bold','Bold','bold'],['italic','Italic','italic'],['underline','Underline','underline']])toggles.push([button('rt-i',name,title,()=>exec(cmd)),cmd]);
    button('rt-i','link','Add link',link);
    toggles.push([button('rt-i','ul','Bullet list',()=>exec('insertUnorderedList')),'insertUnorderedList']);
    toggles.push([button('rt-i','ol','Numbered list',()=>exec('insertOrderedList')),'insertOrderedList']);
    const more=button('rt-i rt-more','more','More formatting',()=>openMenu?closeMenu():menu());
    const ai=h('button',{type:'button',className:'rt-ai'});ai.innerHTML=icon('spark')+'<span>Improve</span>';ai.onclick=()=>AI.improve(label,area,sync);bar.append(ai);

    function menu(){
      const m=h('div',{className:'rt-menu',role:'menu'});
      const item=(name,text,fn,on)=>{const b=h('button',{type:'button',role:'menuitem',className:on?'on':''});b.innerHTML=icon(name)+`<span>${text}</span>`+(on?icon('check'):'');b.onmousedown=e=>e.preventDefault();b.onclick=()=>{closeMenu();fn()};m.append(b)};
      const title=t=>m.append(h('p',{textContent:t})),line=()=>m.append(h('hr'));
      restore();
      item('strike','Strikethrough',()=>exec('strikeThrough'),document.queryCommandState('strikeThrough'));
      item('code','Code',()=>toggleWrap('code'),!!up('code'));
      item('mark','Highlight',()=>toggleWrap('mark'),!!up('mark'));
      line();title('Text color');
      const row=h('div',{className:'rt-colors'});for(const[c,n]of COLORS){const b=h('button',{type:'button',title:n});b.setAttribute('aria-label',n+' text');b.style.background=c;b.onmousedown=e=>e.preventDefault();b.onclick=()=>{closeMenu();exec('foreColor',c,true)};row.append(b)}m.append(row);
      line();title('Text alignment');
      const a=align();for(const[k,t,c]of [['left','Align left','justifyLeft'],['center','Align center','justifyCenter'],['right','Align right','justifyRight'],['justify','Justify','justifyFull']])item(k,t,()=>exec(c,null,true),a===k);
      line();title('Text style');
      const st=style();for(const[k,n,t]of [['p','para','Paragraph'],['h1','h1','Heading 1'],['h2','h2','Heading 2'],['h3','h3','Heading 3']])item(n,t,()=>exec('formatBlock',k),st===k);
      line();item('indent','Indent',()=>indent(1));item('outdent','Outdent',()=>indent(-1));item('hr','Horizontal line',()=>{restore();getSelection().collapseToEnd();remember();exec('insertHorizontalRule')});
      line();item('clear','Clear formatting',clear);item('undo','Undo',()=>exec('undo'));item('redo','Redo',()=>exec('redo'));
      document.body.append(m);openMenu=m;m.anchor=more;
      const r=more.getBoundingClientRect(),below=innerHeight-r.bottom-12,above=r.top-12,down=below>=300||below>=above;
      m.style.maxHeight=Math.min(420,down?below:above)+'px';m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=(down?r.bottom+6:r.top-6-m.offsetHeight)+'px';
    }
    function state(){
      if(!inside(getSelection().anchorNode))return;
      for(const[b,c]of toggles){const on=document.queryCommandState(c);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
    }
    // markdown: "- ", "1. ", "# ", "---", **bold**, *italic*, `code`
    function shortcuts(){
      const s=getSelection(),n=s.anchorNode;if(!md||!s.isCollapsed||!n||n.nodeType!==3||!inside(n))return;
      const before=n.data.slice(0,s.anchorOffset).replace(/\u00a0/g,' ');
      let first=true;for(let c=n;c!==area;c=c.parentNode){if(c.previousSibling){first=false;break}if(c.parentNode!==area&&c.parentNode.matches(BLOCK))break}
      const select=(from,to)=>{const r=document.createRange();r.setStart(n,from);r.setEnd(n,to);s.removeAllRanges();s.addRange(r)};
      const start=first&&!up('li')&&{'- ':['insertUnorderedList'],'* ':['insertUnorderedList'],'1. ':['insertOrderedList'],'# ':['formatBlock','h1'],'## ':['formatBlock','h2'],'### ':['formatBlock','h3'],'---':['insertHorizontalRule']}[before];
      if(start){select(0,before.length);document.execCommand('delete');document.execCommand(start[0],false,start[1]);return}
      for(const[re,tag]of [[/\*\*([^*]+)\*\*$/,'strong'],[/(?<!\*)\*([^*\s][^*]*)\*$/,'em'],[/`([^`]+)`$/,'code']]){const m=before.match(re);if(!m)continue;
        select(before.length-m[0].length,before.length);document.execCommand('insertHTML',false,`<${tag}>${esc(m[1])}</${tag}>\u200b`);return}
    }
    area.oninput=e=>{if(e.inputType==='insertText')shortcuts();sync()};
    area.onkeyup=area.onmouseup=()=>{remember();state()};
    area.onblur=remember;
    area.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
    const mdButton=h('button',{type:'button',textContent:'Markdown shortcuts on'});mdButton.setAttribute('aria-pressed','true');mdButton.onclick=()=>{md=!md;mdButton.textContent='Markdown shortcuts '+(md?'on':'off');mdButton.setAttribute('aria-pressed',String(md))};
    count.textContent=area.textContent.length+' characters';
    return h('div',{className:'f'},h('span',{textContent:label}),h('div',{className:'rt'},bar,area,h('div',{className:'rt-foot'},mdButton,count)));
  }
  return{make,COLORS};
})();
const rich=RichText.make;
