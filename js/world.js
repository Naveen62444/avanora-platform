'use strict';
// Scenery and lighting painted over the two background pictures, once per theme.
// Preview the stages with ?level=0 (original) to ?level=9 (everything).
window.World=(()=>{
  const q=new URLSearchParams(location.search).get('level'),LEVEL=q===null||isNaN(+q)?9:Math.max(0,Math.min(9,Math.floor(+q)));
  const W=1920,H=1080,TAU=Math.PI*2,HORIZON=718;
  const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  // fixed places, shared with the moving layer
  const LAMPS=[[125,883],[385,860],[522,826]],CABIN={x:1700,y:752},BOAT={x:640,y:916};
  const R0=seeded(7),HOUSES=Array.from({length:19},(_,i)=>({x:640+i*32+R0()*18,y:716+R0()*5,w:13+R0()*13,h:8+R0()*9,lit:R0()<.55}));
  const WINDOWS=[...HOUSES.filter(o=>o.lit).map(o=>[o.x+o.w/2,o.y-o.h*.5,o.w*.22]),[CABIN.x-30,CABIN.y-20,7],[CABIN.x+16,CABIN.y-20,7]];

  function paint(cv,img,night){
    const g=cv.getContext('2d'),R=seeded(night?41:23),r=(a,b)=>a+R()*(b-a);
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill()};
    const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill()};
    const shade=(x,y,rx,ry,a)=>{g.save();g.translate(x,y);g.scale(1,ry/rx);const s=g.createRadialGradient(0,0,0,0,0,rx);s.addColorStop(0,`rgba(8,6,24,${a})`);s.addColorStop(1,'rgba(8,6,24,0)');g.fillStyle=s;g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore()};
    const glow=(x,y,rad,rgb,a)=>{g.save();g.globalCompositeOperation=night?'lighter':'screen';const s=g.createRadialGradient(x,y,0,x,y,rad);s.addColorStop(0,`rgba(${rgb},${a})`);s.addColorStop(1,`rgba(${rgb},0)`);oval(x,y,rad,rad,s);g.restore()};
    const fade=(y0,y1,stops,mode='source-over')=>{g.save();g.globalCompositeOperation=mode;const s=g.createLinearGradient(0,y0,0,y1);stops.forEach(([o,c])=>s.addColorStop(o,c));rect(0,y0,W,y1-y0,s);g.restore()};
    g.drawImage(img,0,0,W,H);if(!LEVEL)return;
    const C=night?{far:'#2c2560',mid:'#1b1646',near:'#0e0b28',roof:'#3d2a5c',wood:'#171031',rim:'#9a7bd8',reed:'#0c0a22',leaf:'#2d2a63'}
                 :{far:'#356f75',mid:'#2b5f5c',near:'#214c3c',roof:'#a9584a',wood:'#4a2f2b',rim:'#ffe3ae',reed:'#26583e',leaf:'#4f8f5c'};
    const pine=(x,y,h,c)=>{for(let k=0;k<3;k++){const t=y-h+k*h*.24,w=h*(.14+k*.07);poly(c,[x,t],[x+w,t+h*.42],[x-w,t+h*.42])}rect(x-1,y-h*.16,2,h*.16,c)};

    // LEVEL 1: fill the world, far to near
    const things=()=>{
      for(let i=0;i<150;i++){const x=r(575,1310);pine(x,722+r(-3,5),r(12,30),C.far)}
      for(const o of HOUSES){rect(o.x,o.y-o.h,o.w,o.h,C.mid);poly(C.roof,[o.x-3,o.y-o.h],[o.x+o.w/2,o.y-o.h-o.w*.5],[o.x+o.w+3,o.y-o.h]);
        if(o.lit)rect(o.x+o.w*.35,o.y-o.h*.72,o.w*.26,o.h*.38,night?'#ffc566':'#f6e7c4')}
      // cabin on the right bank
      for(let i=0;i<34;i++)pine(r(1590,1860),CABIN.y+r(-22,0),r(34,82),i%2?C.near:C.mid);
      oval(CABIN.x,CABIN.y+4,150,13,C.near);
      rect(CABIN.x-52,CABIN.y-36,100,38,night?'#24173f':'#7a4a3a');poly(C.roof,[CABIN.x-64,CABIN.y-34],[CABIN.x-6,CABIN.y-72],[CABIN.x+60,CABIN.y-34]);
      rect(CABIN.x+24,CABIN.y-68,9,22,C.mid);
      for(const x of [-37,9]){rect(CABIN.x+x,CABIN.y-27,15,15,night?'#ffcb72':'#cfe6f2');rect(CABIN.x+x+7,CABIN.y-27,1.5,15,C.near);rect(CABIN.x+x,CABIN.y-20,15,1.5,C.near)}
      rect(CABIN.x-13,CABIN.y-23,14,25,C.near);
      // dock lamps
      for(const [x,y] of LAMPS.slice(0,2)){rect(x-3,y,6,52,C.wood);rect(x-8,y-13,16,15,C.near);rect(x-5,y-10,10,10,night?'#ffd48a':'#f4ecd2');poly(C.near,[x-11,y-13],[x,y-22],[x+11,y-13])}
      // moored rowing boat
      const{x,y}=BOAT;poly(night?'#1d1238':'#8c4f3f',[x-66,y],[x+68,y-3],[x+44,y+21],[x-44,y+21]);rect(x-62,y-1,126,4,C.rim);
      for(const k of [-28,14])rect(x+k,y+3,20,3,C.near);g.strokeStyle=C.wood;g.lineWidth=2.5;g.beginPath();g.moveTo(x-62,y+2);g.quadraticCurveTo(x-80,y+6,565,880);g.stroke();
      // rocks, lily pads and cattails
      for(let i=0;i<16;i++){const x2=i<9?r(0,330):r(1520,1900),y2=r(996,1028),a=r(14,40);oval(x2,y2,a,a*.42,C.near);oval(x2-a*.2,y2-a*.16,a*.55,a*.14,night?'#4b3d86':'#7f9c8c')}
      for(let i=0;i<46;i++){const x2=R()<.5?r(690,980):r(1380,1800),y2=r(952,1012),a=r(8,19)*(y2/1000);g.fillStyle=C.leaf;g.beginPath();g.moveTo(x2,y2);g.ellipse(x2,y2,a,a*.34,0,.35,TAU-.1);g.fill();if(R()<.16){oval(x2,y2-4,5,4,'#f3a9cf');oval(x2,y2-5,2,2,'#fff1b8')}}
      for(let i=0;i<120;i++){const x2=i%2?r(0,250)**1:r(1640,W),base=H,h=r(60,190),lean=r(-22,22);g.strokeStyle=C.reed;g.lineWidth=r(1.5,3.5);g.beginPath();g.moveTo(x2,base);g.quadraticCurveTo(x2+lean*.2,base-h*.6,x2+lean,base-h);g.stroke();if(R()<.28){g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x2+lean*.86,base-h*.9);g.lineTo(x2+lean*.97,base-h*.99);g.stroke();g.lineCap='butt'}}
    };
    // LEVEL 4 and 5 go under the objects: contact shadows and reflections
    if(LEVEL>=5){const off=document.createElement('canvas');off.width=W;off.height=H;const o=off.getContext('2d');
      const mirror=(x,y,w,top)=>{const h=y-top;for(let k=0;k<h;k+=3){const d=k/h;o.globalAlpha=.5*(1-d*.8);o.drawImage(cv,x,y-k-3,w,3,x+Math.sin((y+k)*.23)*(1+d*7),y+k,w,3)}};
      things();mirror(560,722,780,660);mirror(1550,CABIN.y+10,340,650);
      g.drawImage(img,0,0,W,H);g.drawImage(off,0,0);mirror.done=true}
    if(LEVEL>=4){for(const [x,y,a,b] of [[955,724,400,12],[CABIN.x,CABIN.y+12,170,17],[BOAT.x,BOAT.y+26,105,16],[280,930,340,26],[130,1030,230,34],[1760,1030,230,34]])shade(x,y,a,b,night?.6:.38)}
    if(LEVEL>=5){const{x,y}=BOAT;g.save();g.globalAlpha=.34;g.translate(0,2*(y+21));g.scale(1,-1);poly(C.near,[x-66,y],[x+68,y-3],[x+44,y+21],[x-44,y+21]);for(const [lx,ly] of LAMPS)rect(lx-3,ly,6,52,C.wood);g.restore()}
    things();

    // LEVEL 2: textures
    if(LEVEL>=2){
      // water grain, finer in the distance
      for(let i=0;i<1500;i++){const d=R()**1.6,y=744+d*270,w=4+d*46;rect(r(0,W),y,w,.6+d*1.6,R()<.5?(night?'rgba(235,190,255,.13)':'rgba(255,255,255,.2)'):(night?'rgba(15,8,55,.14)':'rgba(25,75,130,.11)'))}
      // dock boards: gaps, grain, nails, moss
      const deck=x=>931-x*.0613;
      for(let x=4;x<562;x+=19+r(0,5)){rect(x,deck(x)-12,1.6,26,'rgba(0,0,0,.6)');rect(x+2,deck(x)-12,1,25,night?'rgba(150,120,210,.25)':'rgba(255,215,170,.3)');oval(x+8,deck(x)-4,1.6,1.6,'rgba(200,190,210,.45)')}
      for(let i=0;i<260;i++){const x=r(0,556);rect(x,deck(x)+r(-11,11),r(5,22),.8,night?'rgba(165,135,215,.2)':'rgba(215,160,120,.35)')}
      for(const x of [66,196,326,446,556]){for(let k=0;k<14;k++)rect(x-5+r(0,9),r(850,945),1,r(6,20),'rgba(0,0,0,.35)');for(let k=0;k<12;k++)oval(x+r(-6,6),deck(x)+r(20,32),r(1.5,4),r(1,2.5),night?'rgba(70,110,120,.5)':'rgba(90,140,80,.7)')}
      // plank lines and wear on the cabin and boat
      for(let y=CABIN.y-33;y<CABIN.y;y+=6)rect(CABIN.x-52,y,100,1,'rgba(0,0,0,.3)');
      for(let i=0;i<60;i++)rect(BOAT.x+r(-52,46),BOAT.y+r(4,19),r(3,12),.8,'rgba(255,220,200,.22)');
    }
    // LEVEL 3: one main light, cool shade, haze at the horizon
    if(LEVEL>=3){
      fade(560,790,[[0,'rgba(255,190,200,0)'],[.66,night?'rgba(214,140,214,.16)':'rgba(226,242,255,.20)'],[1,'rgba(255,190,200,0)']]);
      glow(night?1560:1505,night?170:175,night?430:520,night?'170,160,255':'255,221,150',night?.22:.4);
      glow(night?1560:1505,870,330,night?'205,190,255':'255,226,165',night?.16:.3);
      fade(760,H,[[0,'rgba(0,0,0,0)'],[1,night?'rgba(8,10,48,.34)':'rgba(10,52,92,.2)']]);
      for(const x of [66,196,326,446,556])rect(x+4,849-(x>540?34:0),2.5,58,C.rim);
    }
    // LEVEL 6: lights
    if(LEVEL>=6&&night){
      for(const [x,y,s] of WINDOWS){glow(x,y,s*6,'255,178,80',.5);for(let k=0;k<13;k++){const yy=(y>730?766:728)+k*(y>730?9:6);rect(x-s*(.7-k*.03)+Math.sin(k*2.1)*3,yy,s*(1.6-k*.08),2,`rgba(255,190,100,${.62*(1-k/13)})`)}}
      for(const [x,y] of LAMPS){glow(x,y-5,120,'255,166,72',.42);glow(x,y-5,26,'255,224,160',.85);glow(x,y+88,90,'255,160,70',.2)}
    }
    // LEVEL 7: lamp cones
    if(LEVEL>=7&&night)for(const [x,y] of LAMPS){const s=g.createLinearGradient(0,y,0,y+95);s.addColorStop(0,'rgba(255,205,130,.26)');s.addColorStop(1,'rgba(255,205,130,0)');g.save();g.globalCompositeOperation='lighter';poly(s,[x-5,y],[x+5,y],[x+56,y+95],[x-56,y+95]);g.restore()}
    // LEVEL 9: colour grade
    if(LEVEL>=9){
      g.save();g.globalCompositeOperation='soft-light';
      const s=g.createLinearGradient(0,0,0,H);s.addColorStop(0,'rgba(0,128,140,.35)');s.addColorStop(.62,'rgba(255,170,80,.45)');s.addColorStop(1,'rgba(0,112,128,.55)');rect(0,0,W,H,s);
      g.globalCompositeOperation='saturation';rect(0,0,W,H,'rgba(128,128,128,.07)');g.restore();
      if(night){oval(1560,170,38,38,'#fffbe8');glow(1560,170,90,'225,215,255',.3)}
    }
  }
  return{LEVEL,paint,LAMPS,WINDOWS,CABIN,BOAT,HORIZON};
})();
