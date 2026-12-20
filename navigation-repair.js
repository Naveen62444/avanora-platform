/* Avanora navigation repair. Load after all existing scripts. */
(() => {
  'use strict';
  const routes = {
    home: ['home','landing'],
    resume: ['resume','builder','studio'],
    letter: ['letter','cover'],
    applications: ['applications','tracker','jobs'],
    review: ['review','match'],
    prepare: ['prepare','interview'],
    ai: ['ai','assistant','ai-assistant']
  };
  const labels = {home:'Home',resume:'Resume Studio',letter:'Cover Letter',applications:'Applications',review:'Job Match',prepare:'Prepare',ai:'AI Assistant'};
  const normalize = s => (s||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-');
  const routeOf = raw => {
    const s=normalize(raw).replace(/^-|-$/g,'');
    for(const [route,aliases] of Object.entries(routes)) if(route===s||aliases.includes(s)) return route;
    if(s.includes('resume')||s.includes('cv-studio')) return 'resume';
    if(s.includes('cover')) return 'letter';
    if(s.includes('application')) return 'applications';
    if(s.includes('job-match')) return 'review';
    if(s.includes('prepare')) return 'prepare';
    if(s.includes('ai-assistant')) return 'ai';
    return null;
  };
  const panels=()=>Array.from(document.querySelectorAll('section.tab, [data-page-panel]'));
  function target(route){return panels().find(el=>routeOf(el.id||el.dataset.pagePanel)===route) || document.getElementById(route);}
  function show(route, updateHash=true){
    route=routeOf(route)||'home';
    const chosen=target(route);
    if(!chosen){console.warn('Avanora: missing panel',route);return;}
    for(const panel of panels()){
      const active=panel===chosen;
      panel.hidden=!active;
      panel.classList.toggle('hidden',!active);
      panel.style.setProperty('display',active?'':'none');
    }
    document.querySelectorAll('.landing-only, [data-home-only]').forEach(el=>{
      // Keep homepage content hidden everywhere else, except elements inside the active panel.
      if(chosen.contains(el))return;
      el.hidden=route!=='home';
      el.style.setProperty('display',route==='home'?'':'none');
    });
    document.querySelectorAll('nav button, nav a, [data-tab]').forEach(el=>{
      const r=routeOf(el.dataset.tab||el.dataset.page||el.getAttribute('href')?.replace(/^#/, '')||el.textContent);
      if(!r)return;
      const active=r===route;
      el.classList.toggle('active',active);
      el.setAttribute('aria-current',active?'page':'false');
      el.setAttribute('aria-selected',String(active));
    });
    document.title=`${labels[route]} | Avanora`;
    if(updateHash && location.hash!==`#${route}`) history.pushState({avanoraRoute:route},'',`#${route}`);
    window.scrollTo({top:0,behavior:'instant'});
  }
  function findButton(event){return event.target.closest('button[data-tab], a[data-tab], nav button, nav a, [data-page]');}
  document.addEventListener('click',e=>{
    const button=findButton(e);if(!button)return;
    const route=routeOf(button.dataset.tab||button.dataset.page||button.getAttribute('href')?.replace(/^#/, '')||button.textContent);
    if(!route)return;
    e.preventDefault();e.stopImmediatePropagation();show(route);
  },true);
  window.addEventListener('popstate',()=>show(location.hash.slice(1),false));
  window.addEventListener('hashchange',()=>show(location.hash.slice(1),false));
  document.addEventListener('DOMContentLoaded',()=>show(location.hash.slice(1),false));
  window.AvanoraNavigate=show;
})();
