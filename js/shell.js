// Sign-in window open and close
(()=>{const d=$('accountDialog');$('openAccount').onclick=()=>d.showModal();$('closeAccount').onclick=$('continueGuest').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d)d.close()});
if(!window.AVANORA_CONFIG?.supabaseUrl)$('accountStatus').textContent='Sign-in is not set up yet. Add your Supabase URL and publishable key to config.js.';})();
