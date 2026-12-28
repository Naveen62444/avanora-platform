'use strict';
// Movement drawn over the paintings. Positions use the paintings' 1920x1080 coordinates.
(()=>{
const sky=$('sky'),root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)');
const cv=h('canvas',{className:'life'});sky.insertBefore(cv,sky.querySelector('canvas.precip'));const g=cv.getContext('2d');
let W,H,S,ox,oy,last=0;
const R=(a,b)=>a+Math.random()*(b-a),X=x=>ox+x*S,Y=y=>oy+y*S,TAU=Math.PI*2;
function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;S=Math.max(W/1920,H/1080);ox=(W-1920*S)/2;oy=H-1080*S}
const make=(n,f)=>Array.from({length:n},f);
const glints=make(150,()=>({x:R(0,1920),y:R(742,1010),l:R(8,46),p:R(0,TAU),v:R(.8,2.4)}));
const flies=make(46,()=>({x:R(0,1920),y:R(860,1050),p:R(0,TAU),v:R(.3,1)}));
const lanterns=make(7,i=>({x:R(100,1820),y:R(100,700),v:R(7,15),p:R(0,TAU),s:R(.7,1.3)}));
const petals=make(34,()=>({x:R(0,1920),y:R(0,1080),v:R(16,40),p:R(0,TAU),s:R(3,7)}));
const butterflies=make(6,(_,i)=>({x:R(100,1820),y:R(830,990),p:R(0,TAU),c:['#ffb43b','#ff6f91','#fff1a8','#8ee3ff'][i%4]}));
const blades=make(190,(_,i)=>({x:i*10.2+R(-6,6),h:R(26,62)+Math.abs(i/95-1)**2*60,p:R(0,TAU)}));
const clouds=make(6,(_,i)=>({x:R(0,2200),y:R(40,430),s:R(.7,1.5),v:R(5,14)}));
const L=World.LEVEL;
const mist=make(16,()=>({x:R(0,1920),y:R(712,800),r:R(120,300),v:R(4,12)}));
const drips=make(70,()=>({x:R(0,1920),y:R(745,1040),p:R(0,1),v:R(.9,1.8)}));
// the view leans gently after the pointer
let px=0,py=0,tx=0,ty=0;addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5});
const rings=[];let nextFish=1.5,fish=null;
const dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const glow=(x,y,r,rgb,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(1,`rgba(${rgb},0)`);dot(x,y,r,q)};
function puff(c,night){for(const[dx,dy,r]of [[0,0,90],[80,-18,75],[150,6,95],[60,22,80],[-60,18,60]])glow(X(c.x+dx*c.s),Y(c.y+dy*c.s),r*c.s*S,night?'170,120,215':'255,255,255',night?.13:.3)}
function boat(t,night){
  const x=2050-(t*22+950)%2300,y=815+Math.sin(t*1.4)*3;g.save();g.translate(X(x),Y(y));g.scale(S,S);g.rotate(Math.sin(t*1.1)*.025);
  g.strokeStyle=night?'rgba(225,190,255,.5)':'rgba(255,255,255,.75)';g.lineWidth=2;for(let i=1;i<5;i++){g.beginPath();g.moveTo(45+i*34,14+i*2);g.lineTo(65+i*34+Math.sin(t*3+i)*6,14+i*2);g.stroke()}
  g.fillStyle=night?'#140f2e':'#6b4338';g.beginPath();g.moveTo(-50,0);g.lineTo(52,0);g.lineTo(32,18);g.lineTo(-34,18);g.fill();g.fillRect(-2,-78,4,80);
  g.fillStyle=night?'#4a3b7c':'#fff7ea';g.beginPath();g.moveTo(5,-76);g.quadraticCurveTo(52+Math.sin(t*2)*5,-40,44,-6);g.lineTo(5,-6);g.fill();g.beginPath();g.moveTo(-5,-60);g.lineTo(-36,-6);g.lineTo(-5,-6);g.fill();
  if(night){glow(30,-10,30,'255,190,110',.8);dot(30,-10,3,'#ffe9b0')}g.restore();
}
function frame(ms){
  requestAnimationFrame(frame);
  if(document.hidden||ms-last<32)return;const dt=Math.min(.06,(ms-last)/1000),t=ms/1000;last=ms;
  const night=root.dataset.theme==='dark',wet=['rain','storm','snow'].includes(sky.dataset.weather);
  g.clearRect(0,0,W,H);
  for(const c of clouds){c.x+=c.v*dt;if(c.x>2150)c.x=-300;puff(c,night)}
  // water: sparkles and the shimmering path of the moon or sun
  g.lineCap='round';
  for(const q of glints){const a=Math.max(0,Math.sin(t*q.v+q.p));g.strokeStyle=night?`rgba(255,205,245,${a*.75})`:`rgba(255,255,255,${a*.9})`;g.lineWidth=2*S;const x=q.x+Math.sin(t*.6+q.p)*14;g.beginPath();g.moveTo(X(x),Y(q.y));g.lineTo(X(x+q.l*a),Y(q.y));g.stroke()}
  for(let i=0;i<22;i++){const y=740+i*13,w=(16+i*3)*(1+.45*Math.sin(t*2.2+i*1.7)),x=(night?1560:1500)+Math.sin(t*1.5+i)*9;g.strokeStyle=night?'rgba(255,246,220,.3)':'rgba(255,250,215,.42)';g.lineWidth=3*S;g.beginPath();g.moveTo(X(x-w),Y(y));g.lineTo(X(x+w),Y(y));g.stroke()}
  // lights trembling on the water
  if(night&&L>=5){g.globalCompositeOperation='lighter';
    for(const [wx,wy,ws] of World.WINDOWS){const top=wy>730?770:730;for(let k=0;k<6;k++){const a=.16+.14*Math.sin(t*2.6+wx+k*1.9);g.fillStyle=`rgba(255,190,105,${a*(1-k/7)})`;g.fillRect(X(wx-ws+Math.sin(t*2+k+wx)*4),Y(top+k*11),ws*2*S,2.2*S)}}
    for(const [lx,ly] of World.LAMPS){for(let k=0;k<9;k++){const w=(7+k*1.6)*(1+.4*Math.sin(t*2.4+k*1.3+lx));g.fillStyle=`rgba(255,180,95,${.34*(1-k/10)})`;g.fillRect(X(lx-w+Math.sin(t*1.7+k)*4),Y(ly+66+k*12),w*2*S,2.4*S)}}
    g.globalCompositeOperation='source-over'}
  if(night&&L>=6)for(const [i,[lx,ly]] of World.LAMPS.entries())glow(X(lx),Y(ly-5),(38+Math.sin(t*7+i*2)*4+Math.sin(t*19+i)*2)*S,'255,188,100',.55);
  // drifting mist
  if(L>=7)for(const m of mist){m.x+=m.v*dt;if(m.x>2220)m.x=-300;g.save();g.translate(X(m.x),Y(m.y));g.scale(1,.16);glow(0,0,m.r*S,night?'196,160,236':'240,248,255',night?.09:.12);g.restore()}
  // rain meeting the lake
  if(L>=8&&(sky.dataset.weather==='rain'||sky.dataset.weather==='storm'))for(const d of drips){d.p+=d.v*dt;if(d.p>1){d.p=0;d.x=R(0,1920);d.y=R(745,1040)}const k=(d.y-690)/350,n=(2+d.p*20)*k;g.strokeStyle=`rgba(225,240,255,${(1-d.p)*.75})`;g.lineWidth=1.2*S;g.beginPath();g.ellipse(X(d.x),Y(d.y),n*S,n*.28*S,0,0,TAU);g.stroke();if(d.p<.18){g.beginPath();g.moveTo(X(d.x-3*k),Y(d.y-7*k));g.lineTo(X(d.x),Y(d.y));g.lineTo(X(d.x+3*k),Y(d.y-7*k));g.stroke()}}
  // fish and ripples
  nextFish-=dt;if(nextFish<0){fish={x:R(350,1700),y:R(800,950),t:0};nextFish=R(3,6);rings.push({x:fish.x,y:fish.y,t:0})}
  if(fish){fish.t+=dt;const k=fish.t/.9;if(k>=1){rings.push({x:fish.x+70,y:fish.y,t:0});fish=null}else{g.save();g.translate(X(fish.x+70*k),Y(fish.y-Math.sin(k*Math.PI)*55));g.rotate((k-.5)*2.2);g.scale(S,S);g.fillStyle=night?'#cdb6ff':'#35617f';g.beginPath();g.ellipse(0,0,13,5,0,0,TAU);g.moveTo(-11,0);g.lineTo(-20,-7);g.lineTo(-20,7);g.fill();g.restore()}}
  for(let i=rings.length;i--;){const r=rings[i];r.t+=dt;if(r.t>2.2){rings.splice(i,1);continue}for(let k=0;k<3;k++){const n=r.t*42-k*14;if(n<=0)continue;g.strokeStyle=`rgba(255,255,255,${(1-r.t/2.2)*.6})`;g.lineWidth=1.5*S;g.beginPath();g.ellipse(X(r.x),Y(r.y),n*S,n*.24*S,0,0,TAU);g.stroke()}}
  if(L>=4){const x=2050-(t*22+950)%2300;g.save();g.translate(X(x),Y(836));g.scale(1,.16);glow(0,0,80*S,'8,6,30',.55);g.restore()}
  if(L>=5){const x=2050-(t*22+950)%2300;g.fillStyle=night?'rgba(16,10,44,.4)':'rgba(70,50,60,.25)';for(let k=0;k<9;k++){const w=44*(1-k/10);g.fillRect(X(x-w+Math.sin(t*2.5+k)*5),Y(838+k*8),w*2*S,3.5*S)}}
  boat(t,night);
  if(L>=8){px+=(tx-px)*.05;py+=(ty-py)*.05;const move=`scale(1.025) translate(${(-px*14).toFixed(2)}px,${(-py*8).toFixed(2)}px)`;for(const c of sky.querySelectorAll('canvas.art,canvas.life'))c.style.transform=move}
  if(night){
    glow(X(521),Y(826),(60+Math.sin(t*9)*7+Math.sin(t*23)*4)*S,'255,185,100',.6);
    for(const l of lanterns){l.y-=l.v*dt;if(l.y<-40){l.y=690;l.x=R(100,1820)}const x=X(l.x+Math.sin(t*.5+l.p)*26),y=Y(l.y),k=l.s*S;glow(x,y,34*k,'255,170,90',.55);g.fillStyle='#ffc77a';g.beginPath();g.roundRect(x-7*k,y-10*k,14*k,19*k,5*k);g.fill()}
    if(!wet)for(const f of flies){const x=X(f.x+Math.sin(t*f.v+f.p)*45),y=Y(f.y+Math.cos(t*f.v*1.4+f.p)*26),a=.35+.65*Math.abs(Math.sin(t*2*f.v+f.p));glow(x,y,11*S,'225,255,140',a*.8);dot(x,y,1.8*S,`rgba(250,255,200,${a})`)}
  }else if(!wet){
    for(const p of petals){p.y+=p.v*dt;p.x+=(24+Math.sin(t+p.p)*30)*dt;if(p.y>1090){p.y=-10;p.x=R(-200,1800)}g.save();g.translate(X(p.x),Y(p.y));g.rotate(t*1.5+p.p);g.fillStyle='rgba(255,183,205,.9)';g.beginPath();g.ellipse(0,0,p.s*S,p.s*.55*S,0,0,TAU);g.fill();g.restore()}
    for(const b of butterflies){const x=X(b.x+Math.sin(t*.35+b.p)*150),y=Y(b.y+Math.sin(t*1.3+b.p)*30),f=.25+.75*Math.abs(Math.sin(t*11+b.p));g.fillStyle=b.c;for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*7*f*S,y-3*S,7*f*S,8*S,s*.4,0,TAU);g.fill();g.beginPath();g.ellipse(x+s*5*f*S,y+6*S,5*f*S,5*S,0,0,TAU);g.fill()}g.fillStyle='#3a2a24';g.fillRect(x-1,y-8*S,2,17*S)}
  }
  // grass swaying in the breeze
  g.fillStyle=night?'#0c0a22':'#26583e';
  for(const b of blades){const lean=Math.sin(t*1.6+b.x*.012+b.p*.3)*14;g.beginPath();g.moveTo(X(b.x-5),Y(1085));g.quadraticCurveTo(X(b.x),Y(1080-b.h*.6),X(b.x+lean),Y(1080-b.h));g.quadraticCurveTo(X(b.x+3),Y(1080-b.h*.5),X(b.x+6),Y(1085));g.fill()}
}
size();addEventListener('resize',size);
if(!still.matches)requestAnimationFrame(frame);
})();
