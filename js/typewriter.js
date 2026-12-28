'use strict';
// Home page: an original typewriter, drawn in SVG, that types a sample CV in exactly five seconds.
const Typewriter=(()=>{
  const NS='http://www.w3.org/2000/svg',TOTAL=5,LEAD=.2,TAIL=.45,RETURN=.07,INK='#2c3a48';
  const LINES=[['Your Name','name',44],['Your professional headline','sub',63],['you@example.com   07000 000000   Your town','soft',80],['linkedin.com/in/you','soft',93],
    ['Summary','head',118],['Two or three sentences about who you are, what you','body',137],['do well and the role you want next.','body',150],
    ['Experience','head',173],['Job title','strong',191],['Employer','soft',204,'Start – Present'],['•  What you did, using a strong verb','body',218],['•  A result you can stand behind','body',231],
    ['Education','head',254],['Qualification','strong',272],['University or school','soft',285,'Start – End'],['Grade, modules or dissertation','body',298],
    ['Projects','head',321],['Project name','strong',339],['•  What you built and why it mattered','body',352],
    ['Skills','head',375],['•  Your technical skills and tools you use','body',393]];
  const STYLE={name:[21,700,'#17212b'],sub:[11,600,'#1d242c'],soft:[9.5,400,'#66707a'],head:[10.5,700,'#0e7f8c'],strong:[10,700,'#1d242c'],body:[10,400,'#1d242c']};
  const CX=380,STRIKE=432,LEFT=180,WIDTH=400,TEXT=LEFT+18;
  const el=(tag,at={},parent)=>{const n=document.createElementNS(NS,tag);for(const k in at)n.setAttribute(k,at[k]);parent?.append(n);return n};
  const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>v*v*(3-2*v);

  // when each line is typed
  const layout=LINES.map(([text,kind,y,right=''])=>({text,kind,y,right,n:text.length+right.length}));
  const chars=layout.reduce((n,l)=>n+l.n,0),perChar=(TOTAL-LEAD-TAIL-RETURN*(LINES.length-1))/chars;
  let t=LEAD;for(const l of layout){l.start=t;l.end=t+l.n*perChar;t=l.end+RETURN}

  let frame=0,run=0;
  function build(){
    const svg=el('svg',{viewBox:'40 0 680 650',role:'img','aria-label':'A typewriter typing a sample CV'});
    const defs=el('defs',{},svg);
    const grad=(id,stops,x2=0,y2=1)=>{const g=el('linearGradient',{id,x1:0,y1:0,x2,y2},defs);stops.forEach(([o,c])=>el('stop',{offset:o,'stop-color':c},g))};
    grad('twBody',[[0,'#bfe3ea'],[.45,'#86bfd0'],[1,'#4d8ba6']]);grad('twDeck',[[0,'#f4fbfc'],[1,'#a9d5e0']]);
    grad('twRed',[[0,'#f4848a'],[.45,'#d8404c'],[1,'#96222f']]);grad('twShade',[[0,'rgba(30,20,50,0)'],[1,'rgba(30,20,50,.28)']]);grad('twWell',[[0,'#1f4458'],[1,'#35667e']]);grad('twMetal',[[0,'#f2f4f6'],[1,'#8b97a3']]);
    const line={stroke:INK,'stroke-width':2.2,'stroke-linejoin':'round'};

    // paper (moves with the carriage)
    el('rect',{x:0,y:-200,width:760,height:660},el('clipPath',{id:'twPage'},defs));
    const carriage=el('g',{'clip-path':'url(#twPage)'},svg),paper=el('g',{},carriage);
    el('rect',{x:LEFT,y:0,width:WIDTH,height:480,rx:2,fill:'#fff'},paper);
    el('rect',{x:LEFT,y:0,width:WIDTH,height:6,fill:'#0e7f8c'},paper);
    const put=(l,x)=>{const [size,weight,fill]=STYLE[l.kind];return el('text',{x,y:l.y,'font-size':size,'font-weight':weight,fill,'xml:space':'preserve'},paper)};
    const texts=layout.map(l=>put(l,TEXT)),rights=layout.map(l=>l.right?put(l,LEFT+WIDTH-18):null);
    const rules=layout.map(l=>l.kind==='head'?el('rect',{x:TEXT,y:l.y+5,width:0,height:1,fill:'#0e7f8c'},paper):null);
    // right-hand dates: find where they start so they type left to right
    const align=()=>layout.forEach((l,k)=>{const n=rights[k];if(!n)return;n.textContent=l.right;n.setAttribute('x',LEFT+WIDTH-18-n.getComputedTextLength());n.textContent=''});

    // body
    el('path',{d:'M165 478 Q380 452 595 478 L636 700 Q642 735 604 740 L156 740 Q118 735 124 700 Z',fill:'url(#twBody)',...line},svg);
    el('path',{d:'M180 484 Q380 462 580 484 L590 540 Q380 522 170 540 Z',fill:'url(#twDeck)',...line},svg);
    for(const [x,y2,r] of [[220,700,34],[540,520,26],[590,665,30],[300,500,18]])el('ellipse',{cx:x,cy:y2,rx:r*1.5,ry:r*.6,fill:'#fff',opacity:.16},svg);

    // panel gaps, scratches and wear
    const level=window.World?World.LEVEL:9;
    if(level>=2){let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
      el('path',{d:'M172 548 Q380 529 588 548',fill:'none',stroke:'#2f6276','stroke-width':1.6},svg);el('path',{d:'M172 550.5 Q380 531.500 588 550.500',fill:'none',stroke:'#fff','stroke-width':1,opacity:.6},svg);
      for(let i=0;i<90;i++){const edge=i<60,x=edge?(rnd()<.5?140+rnd()*44:578+rnd()*44):180+rnd()*400,y2=edge?490+rnd()*150:486+rnd()*56,len=3+rnd()*9;el('path',{d:`M${x} ${y2}l${len} ${-1-rnd()*3}`,stroke:i%3?'#fff':'#234a5c','stroke-width':.8,opacity:.55},svg)}
      for(const [x,y2] of [[188,492],[572,492],[182,532],[578,532]]){el('circle',{cx:x,cy:y2,r:4,fill:'url(#twMetal)',stroke:INK,'stroke-width':1},svg);el('path',{d:`M${x-2.500} ${y2+1.500}l5 -3`,stroke:INK,'stroke-width':1},svg)}}
    // warm light from the upper right, cool shade on the left
    if(level>=3){el('path',{d:'M595 478 L636 700',stroke:'#ffd9a0','stroke-width':4,'stroke-linecap':'round',opacity:.85},svg);el('path',{d:'M165 478 L124 700 L190 710 L205 480 Z',fill:'#14214a',opacity:.22},svg)}
    // type basket and typebars
    el('path',{d:'M292 472 Q380 560 468 472 Z',fill:'#22333f',...line},svg);
    const bars=[];for(let i=0;i<19;i++){const a=Math.PI*(.1+.8*i/18),bx=CX-Math.cos(a)*78,by=472+Math.sin(a)*40,rx=CX-Math.cos(a)*30,ry=474+Math.sin(a)*8;
      const g=el('g',{},svg),stem=el('line',{x1:bx,y1:by,x2:rx,y2:ry,stroke:'#c9d2da','stroke-width':1.8},g),head=el('rect',{x:-3,y:-4,width:6,height:8,rx:1.5,fill:'url(#twMetal)',stroke:INK,'stroke-width':.8,transform:`translate(${rx} ${ry})`},g);
      bars.push({bx,by,rx,ry,stem,head,hit:-9})}

    // ribbon spools
    const spools=[248,512].map(x=>{el('circle',{cx:x,cy:505,r:19,fill:'url(#twMetal)',...line},svg);const g=el('g',{},svg);for(const a of [0,60,120])el('line',{x1:x-13,y1:505,x2:x+13,y2:505,stroke:INK,'stroke-width':2,transform:`rotate(${a} ${x} 505)`},g);el('circle',{cx:x,cy:505,r:4,fill:'#d8404c'},svg);return{g,x}});

    // roller, knobs and return lever (also on the carriage, drawn over the paper)
    const front=el('g',{},svg);
    el('rect',{x:LEFT-30,y:440,width:WIDTH+60,height:34,rx:12,fill:'url(#twRed)',...line},front);
    el('rect',{x:LEFT-22,y:446,width:WIDTH+44,height:5,rx:2.5,fill:'#fff',opacity:.35},front);
    const knobs=[LEFT-44,LEFT+WIDTH+44].map(x=>{el('circle',{cx:x,cy:457,r:19,fill:'url(#twRed)',...line},front);const g=el('g',{},front);el('path',{d:`M${x-11} 457H${x+11}M${x} 446V468`,stroke:'#fff','stroke-width':2.4,opacity:.8},g);return{g,x}});
    const lever=el('g',{},front);
    el('path',{d:`M${LEFT-40} 444 L${LEFT-58} 404 L${LEFT-92} 396`,fill:'none',stroke:INK,'stroke-width':9,'stroke-linecap':'round','stroke-linejoin':'round'},lever);
    el('path',{d:`M${LEFT-40} 444 L${LEFT-58} 404 L${LEFT-92} 396`,fill:'none',stroke:'#d9e0e6','stroke-width':4.5,'stroke-linecap':'round','stroke-linejoin':'round'},lever);
    el('circle',{cx:LEFT-94,cy:396,r:8,fill:'url(#twMetal)',...line},lever);
    if(level>=4)el('rect',{x:LEFT,y:424,width:WIDTH,height:16,fill:'url(#twShade)'},front);
    // paper guide at the strike point
    el('path',{d:`M${CX-20} 476 L${CX-15} 446 L${CX-6} 446 L${CX-6} 462 L${CX+6} 462 L${CX+6} 446 L${CX+15} 446 L${CX+20} 476 Z`,fill:'url(#twMetal)',...line},svg);
    const ding=el('g',{opacity:0},svg);el('path',{d:'M596 418l12-14M608 434l19-6M582 408l3-17',stroke:'#f6b73c','stroke-width':4,'stroke-linecap':'round',fill:'none'},ding);

    // keyboard
    el('path',{d:'M180 556 Q380 540 580 556 L608 718 Q380 728 152 718 Z',fill:'url(#twWell)',...line},svg);
    const keys={};
    [['1234567890',578,32,1],['QWERTYUIOP',611,34,.98],['ASDFGHJKL.',644,35,1],['ZXCVBNM,@-',676,36,1]].forEach(([row,ky,gap],r)=>[...row].forEach((c,i)=>{
      const x=CX-(row.length-1)*gap/2+i*gap+(r-1.5)*3;
      el('line',{x1:x,y1:ky,x2:x,y2:ky+17,stroke:'#9fb6c2','stroke-width':3},svg);
      el('ellipse',{cx:x,cy:ky+17,rx:8,ry:2.5,fill:'#000',opacity:.3},svg);
      const g=el('g',{},svg),cap=el('ellipse',{cx:x,cy:ky,rx:13.5,ry:11.5,fill:'#fbeecb',...line},g);
      el('text',{x,y:ky+4,'text-anchor':'middle','font-family':'Georgia,serif','font-size':11,'font-weight':700,fill:INK},g).textContent=c;
      keys[c]={g,cap,hit:-9}}));
    const spaceG=el('g',{},svg),spaceCap=el('rect',{x:270,y:698,width:220,height:15,rx:7.5,fill:'#f2cf6b',...line},spaceG);
    keys[' ']={g:spaceG,cap:spaceCap,hit:-9,fill:'#f2cf6b'};
    const keyList=Object.values(keys);

    let done=0,last=-1;
    function draw(now,dt){
      // which line, and how many letters
      let i=0;while(i<layout.length-1&&now>=layout[i].end+RETURN)i++;
      const l=layout[i],returning=clamp((now-l.end)/RETURN),typed=Math.floor(clamp((now-l.start)/(l.end-l.start))*l.n);
      layout.forEach((m,k)=>{const n=k<i?m.n:k===i?typed:0;texts[k].textContent=m.text.slice(0,n);if(rights[k])rights[k].textContent=m.right.slice(0,Math.max(0,n-m.text.length));if(rules[k])rules[k].setAttribute('width',(WIDTH-36)*n/m.n)});
      // press keys and swing typebars for each new letter
      let count=typed;for(let k=0;k<i;k++)count+=layout[k].n;
      for(let c=done;c<count;c++){let k=c,m=0;while(k>=layout[m].n){k-=layout[m].n;m++}
        const ch=(layout[m].text+layout[m].right)[k].toUpperCase(),key=keys[ch]||keys[{'•':'.','|':'-',':':'.'}[ch]]||keys[' '];
        if(c>=count-3){key.hit=now;if(ch!==' ')bars[(ch.charCodeAt(0)*7)%bars.length].hit=now}}
      done=count;
      for(const k of keyList){const p=clamp(1-(now-k.hit)/.14);k.g.setAttribute('transform',`translate(0 ${(p*8).toFixed(2)})`);k.cap.setAttribute('fill',p>.45?'#ffd166':k.fill||'#fbeecb')}
      for(const b of bars){const q=(now-b.hit)/.085,p=q>0&&q<1?Math.sin(q*Math.PI):0,x=b.rx+(CX-b.rx)*p,y2=b.ry+(STRIKE+14-b.ry)*p;b.stem.setAttribute('x2',x);b.stem.setAttribute('y2',y2);b.head.setAttribute('transform',`translate(${x} ${y2})`)}
      // paper feed: roll in, up one line at each return, then lift clear at the end
      const next=layout[i+1],lineY=l.y+(next?(next.y-l.y)*ease(returning):0),lift=ease(clamp((now-(TOTAL-TAIL))/TAIL)),roll=ease(clamp(now/LEAD));
      const top=STRIKE-lineY*roll-lift*30;
      paper.setAttribute('transform',`translate(0 ${top.toFixed(2)})`);
      // carriage: glides left as letters land, slides back on the return
      const along=typed/l.n,target=lift>0?0:returning>0&&next?-42+84*ease(returning):42-84*along;
      draw.x=dt?draw.x+(target-draw.x)*Math.min(1,dt*22):target;
      const shift=`translate(${draw.x.toFixed(2)} 0)`;carriage.setAttribute('transform',shift);front.setAttribute('transform',shift);
      const swing=next&&returning>0&&returning<1?Math.sin(returning*Math.PI):0;
      lever.setAttribute('transform',`rotate(${(swing*22).toFixed(2)} ${LEFT-40} 444)`);ding.setAttribute('opacity',swing.toFixed(2));
      const turn=(STRIKE-top)*3;knobs.forEach(k=>k.g.setAttribute('transform',`rotate(${turn} ${k.x} 457)`));
      spools.forEach((s,n)=>s.g.setAttribute('transform',`rotate(${(count*9*(n?-1:1))%360} ${s.x} 505)`));
    }
    draw.x=0;
    return{svg,draw,align,reset:()=>{done=0;draw.x=42;keyList.forEach(k=>k.hit=-9);bars.forEach(b=>b.hit=-9)}};
  }
  function mount(box){
    cancelAnimationFrame(frame);const id=++run,m=build();
    const again=h('button',{type:'button',className:'ghost small tw-again',textContent:'↻ Type it again',onclick:()=>mount(box)});
    box.replaceChildren(m.svg,again);m.align();
    m.reset();
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){m.draw(TOTAL,0);again.hidden=true;return}
    let begin=null,prev=0;m.draw(0,0);
    const tick=ts=>{if(id!==run)return;begin??=ts;const now=Math.min(TOTAL,(ts-begin)/1000);m.draw(now,now-prev);prev=now;
      if(now<TOTAL)frame=requestAnimationFrame(tick);else{m.draw(TOTAL,.5);box.dataset.done='1'}};
    delete box.dataset.done;frame=requestAnimationFrame(tick);
  }
  return{mount,TOTAL};
})();
