'use strict';
// Cartoon sky, weather and the floating weather button.
(()=>{
const sky=$('sky'),root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)');
const svg=(vb,body,cls)=>`<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const bird=svg('0 0 40 20','<path d="M2 12Q11 1 20 11Q29 1 38 12" fill="none" stroke="#24404f" stroke-width="3" stroke-linecap="round"/>','bird');
const heli=svg('0 0 120 70','<g stroke="#1d3242" stroke-width="2.5"><path d="M46 26H8l-4-12h8l8 8h30" fill="#e8705a"/><ellipse cx="72" cy="38" rx="32" ry="21" fill="#e8705a"/><path d="M80 22q22 3 22 17H80Z" fill="#bfe8ff"/><path d="M58 58v7M88 58v7M46 66h56M72 17V8" fill="none"/></g><rect class="rotor" x="22" y="6" width="100" height="4" rx="2" fill="#1d3242"/><circle class="beacon" cx="72" cy="62" r="3" fill="#ff4d4d"/>','heli');
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
sky.innerHTML='<canvas class="art day" width="1920" height="1080"></canvas><canvas class="art night" width="1920" height="1080"></canvas>'+many(26,i=>`<i class="star" style="left:${(i*137.5)%100}%;top:${(i*61.8)%48}%;animation-delay:${(i%11)*.37}s"></i>`)+'<i class="shoot s1"></i><i class="shoot s2"></i>'
  +many(5,i=>`<i class="flock b${i}">${bird}</i>`)+`<i class="chopper">${heli}</i>`+'<canvas class="precip"></canvas><i class="flash"></i>';

for(const [name,night] of [['day',false],['night',true]]){const img=new Image();img.onload=()=>World.paint(sky.querySelector('.art.'+name),img,night);img.src=`assets/${name}.jpg`}
if(World.LEVEL>=9){const t=document.createElement('canvas');t.width=t.height=160;const c=t.getContext('2d'),d=c.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=255}c.putImageData(d,0,0);
  const grain=h('i',{className:'grain'});grain.style.backgroundImage=`url(${t.toDataURL()})`;sky.append(h('i',{className:'vignette'}),grain)}

// rain and snow
const cv=sky.querySelector('canvas.precip'),ctx=cv.getContext('2d');let weather='clear',drops=[],raf=0;
function fall(){ctx.clearRect(0,0,cv.width,cv.height);const snow=weather==='snow';ctx.strokeStyle=root.dataset.theme==='dark'?'#a9cdf0aa':'#4d7596aa';ctx.fillStyle='#fff';ctx.lineWidth=1.3;
  for(const d of drops){if(snow){d.y+=d.v*.12;d.x+=Math.sin((d.y+d.v*40)/45)*.6;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,7);ctx.fill()}else{d.y+=d.v;d.x-=d.v*.18;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x+d.v*.3,d.y-d.v*1.6);ctx.stroke()}if(d.y>cv.height){d.y=-20;d.x=Math.random()*cv.width*1.2}}
  raf=requestAnimationFrame(fall)}
function setWeather(w){weather=w;sky.dataset.weather=w;cancelAnimationFrame(raf);ctx.clearRect(0,0,cv.width,cv.height);
  if(!['rain','storm','snow'].includes(w)||still.matches)return;cv.width=innerWidth;cv.height=innerHeight;
  drops=Array.from({length:w==='storm'?420:w==='snow'?180:240},()=>({x:Math.random()*cv.width*1.2,y:Math.random()*cv.height,v:9+Math.random()*9,r:1+Math.random()*2.5}));fall()}
addEventListener('resize',()=>setWeather(weather));

// one second of thunder, made in the browser
function thunder(){
  try{const A=new(window.AudioContext||window.webkitAudioContext)(),n=A.sampleRate,buf=A.createBuffer(1,n,n),a=buf.getChannelData(0);let last=0;
    for(let i=0;i<n;i++){const t=i/n;last=(last+(Math.random()*2-1)*.12)/1.03;a[i]=(last*3+(t<.08?(Math.random()*2-1)*.5:0))*(1-t)**2}
    const src=A.createBufferSource();src.buffer=buf;src.connect(A.destination);src.onended=()=>A.close();src.start()}catch(e){}
  if(!still.matches)sky.querySelector('.flash').animate([{opacity:0},{opacity:.75,offset:.08},{opacity:.1,offset:.2},{opacity:.5,offset:.28},{opacity:0}],{duration:1000});
}

// button
const box=h('div',{id:'weather'});
box.innerHTML=`<div class="w-menu"><p><strong>Sky controls</strong><br>Play with the weather behind the page. “Live” matches your local sky.</p><button type="button" data-w="live">📍 Use my live weather</button><button type="button" data-w="storm">⚡ Thunderstorm (with sound)</button><button type="button" data-w="rain">🌧️ Rain</button><button type="button" data-w="snow">❄️ Snow</button><button type="button" data-w="clear">☀️ Clear sky</button><p class="w-status" role="status"></p></div><button type="button" class="w-main" aria-label="Weather controls" aria-expanded="false">⚡</button><button type="button" class="w-x" aria-label="Hide weather button">×</button>`;
document.body.append(box);
const main=box.querySelector('.w-main'),status=box.querySelector('.w-status');
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem('avanora-'+k);localStorage.setItem('avanora-'+k,v)}catch(e){}};
const toggle=o=>{box.classList.toggle('open',o);main.setAttribute('aria-expanded',String(o))};
main.onclick=()=>toggle(!box.classList.contains('open'));
box.onmouseenter=()=>toggle(true);box.onmouseleave=()=>toggle(false);
if(matchMedia('(hover:hover)').matches)main.onclick=()=>toggle(true);
addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
addEventListener('pointerdown',e=>{if(!box.contains(e.target))toggle(false)});
const show=on=>{box.hidden=!on;pref('weather-button',on?'on':'off');const c=$('showWeather');if(c)c.checked=on};
box.querySelector('.w-x').onclick=()=>{show(false);toast('Weather button hidden. You can bring it back in Settings.')};
$('showWeather').onchange=e=>show(e.target.checked);show(pref('weather-button')!=='off');

let timer;
const kind=c=>c>=95?['storm','Thunderstorm']:(c>=71&&c<=77)||c===85||c===86?['snow','Snow']:(c>=51&&c<=67)||(c>=80&&c<=82)?['rain','Rain']:c>=2?['cloudy','Cloudy']:['clear','Clear'];
const dayTheme=dark=>{root.dataset.theme=dark?'dark':'light';$('dayNight').setAttribute('aria-checked',String(dark))};
function stopLive(){clearInterval(timer);pref('live','off')}
function live(){
  status.textContent='Finding your weather…';
  if(!navigator.geolocation)return status.textContent='This browser cannot share a location.';
  navigator.geolocation.getCurrentPosition(async pos=>{
    try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pos.coords.latitude.toFixed(2)}&longitude=${pos.coords.longitude.toFixed(2)}&current=weather_code,is_day,temperature_2m`);if(!r.ok)throw 0;
      const c=(await r.json()).current,[w,label]=kind(c.weather_code);setWeather(w);dayTheme(!c.is_day);status.textContent=`Live: ${label}, ${Math.round(c.temperature_2m)}°C, ${c.is_day?'daytime':'night'}. Data: Open-Meteo.`;
      pref('live','on');clearInterval(timer);timer=setInterval(live,600000)}
    catch(e){status.textContent='Live weather is unavailable right now.'}
  },()=>{stopLive();status.textContent='Location was not shared, so live weather is off.'},{timeout:10000,maximumAge:600000});
}
box.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const w=b.dataset.w;if(w==='live')return live();stopLive();setWeather(w);if(w==='storm')thunder();status.textContent=''});
$('dayNight').addEventListener('click',stopLive);
document.addEventListener('DOMContentLoaded',()=>{if(pref('live')==='on')live()});
setWeather('clear');
})();
