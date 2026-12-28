'use strict';
// Step-by-step instructions for getting and connecting each provider's key.
const KeyHelp=(()=>{
  const link=(text,href)=>h('a',{href,textContent:text,target:'_blank',rel:'noopener'});
  const GUIDES=[
    {id:'anthropic',name:'Claude (Anthropic)',cost:'Paid. You add credit first. A Claude Pro subscription does not include it.',steps:[
      ['Sign in or create an account at ',link('platform.claude.com','https://platform.claude.com')],
      ['Add credit on the ',link('Billing page','https://platform.claude.com/spending/billing')],
      ['Open ',link('API keys','https://platform.claude.com/settings/keys'),', press Create key and copy it straight away'],
      ['Here, choose Claude (Anthropic), paste the key and press Test key']]},
    {id:'openai',name:'OpenAI (ChatGPT)',cost:'Paid. A ChatGPT subscription does not include API use.',steps:[
      ['Sign in at ',link('platform.openai.com','https://platform.openai.com')],
      ['In Settings, open Billing and add credit'],
      ['Open ',link('API keys','https://platform.openai.com/api-keys'),', press Create new secret key and copy it (it is shown only once)'],
      ['Here, choose OpenAI, paste the key and press Test key']]},
    {id:'gemini',name:'Google Gemini',cost:'Has a free tier with limits. No card needed.',steps:[
      ['Sign in with a Google account at ',link('Google AI Studio','https://aistudio.google.com/apikey')],
      ['Press Create API key and copy it'],
      ['Here, choose Google Gemini, paste the key and press Test key'],
      ['If it says the model is not available, type the model name the message suggests into the Model box']],
      note:['Google limits how its API may be used, including for apps offered to people in the UK and Europe. Read the ',link('Gemini API terms','https://ai.google.dev/gemini-api/terms'),'.']},
    {id:'openrouter',name:'OpenRouter',cost:'One key for many models. Some are free with daily limits; others need credit.',steps:[
      ['Sign up at ',link('openrouter.ai','https://openrouter.ai')],
      ['Open ',link('Keys','https://openrouter.ai/settings/keys'),', press Create and copy the key'],
      ['Here, choose OpenRouter and paste the key'],
      ['To stay free, put a model name ending in :free in the Model box (pick one on openrouter.ai/models), then press Test key']]}
  ];
  const PROBLEMS=[
    ['"Rejected this API key"','Choose the provider first, then paste: changing provider empties the box. Check the key is complete and belongs to that provider.'],
    ['Quota, credit or "429" messages','You have run out of credit or hit a limit. Check billing, or wait and try again.'],
    ['"Model not available"','Providers retire models. Type a current model name into the Model box.'],
    ['Nothing connects','Check your internet. Open Avanora from a web address, not by double-clicking the file.']];
  function open(){
    const chosen=document.querySelector('#aiSettingsBox select')?.value;
    modal('How to connect your AI key',h('div',{className:'keyhelp'},
      h('p',{textContent:'A key is like a password that lets Avanora use your AI account. You only need one of these.'}),
      location.protocol==='file:'?h('p',{className:'warn',textContent:'You opened Avanora as a file. Sign-in will not work this way, and AI may not either. Run it from a web address instead.'}):null,
      ...GUIDES.map(g=>h('details',{open:g.id===chosen},h('summary',{textContent:g.name}),h('p',{className:'hint',textContent:g.cost}),h('ol',{},...g.steps.map(s=>h('li',{},...s))),g.note?h('p',{className:'hint'},...g.note):null)),
      h('h3',{textContent:'If something goes wrong'}),...PROBLEMS.map(([q,a])=>h('p',{},h('strong',{textContent:q+': '}),a)),
      h('h3',{textContent:'Keep it safe'}),h('p',{textContent:'Never share your key, post a screenshot of it or put it in your code. Avanora forgets it when you close the tab. If it leaks, delete it on the provider\'s site and make a new one.'})));
  }
  const button=()=>h('button',{type:'button',id:'keyHelp',className:'ghost',textContent:'❓ Get help: how to get a key',onclick:open});
  return{button,open};
})();
