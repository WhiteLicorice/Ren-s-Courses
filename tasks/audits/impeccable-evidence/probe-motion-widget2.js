const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const BASE='http://localhost:8091';
(async()=>{
 const b=await chromium.launch();
 // reduced motion probe
 for(const rm of ['reduce','no-preference']){
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:rm});
  const p=await c.newPage(); await p.goto(BASE+'/',{waitUntil:'load'}); await p.waitForTimeout(600);
  const res=await p.evaluate(()=>{
   const g=document.querySelector('.glitch-target');
   return {
    matches:matchMedia('(prefers-reduced-motion: reduce)').matches,
    glitchAnimation:g?getComputedStyle(g,'::before').animationDuration:null,
    glitchTransition:g?getComputedStyle(g).transitionDuration:null,
    htmlScrollBehavior:getComputedStyle(document.documentElement).scrollBehavior,
    bodyTransition:getComputedStyle(document.querySelector('body > div')).transitionDuration,
   };
  });
  console.log('RM',rm,JSON.stringify(res));
  await c.close();
 }
 // both widgets, all steps, page movement
 const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:2});
 const p=await c.newPage(); await p.goto(BASE+'/articles/cmsc-124-act3',{waitUntil:'load'});
 // scroll second widget into view, wait for both
 await p.evaluate(()=>document.querySelectorAll('[data-interactive-diagram]')[1].scrollIntoView({block:'center'}));
 await p.waitForFunction(()=>[...document.querySelectorAll('[data-interactive-diagram]')].every(w=>w.dataset.diagramInitialized==='true'),{timeout:60000}).catch(()=>{});
 const init=await p.evaluate(()=>[...document.querySelectorAll('[data-interactive-diagram]')].map(w=>({title:w.querySelector('h2').textContent,init:w.dataset.diagramInitialized,layout:w.dataset.diagramLayout,controlsH:w.querySelector('[data-diagram-controls]').getBoundingClientRect().height,steps:w.querySelectorAll('[data-diagram-step]').length,status:w.querySelector('[data-diagram-status]').textContent})));
 console.log('INIT2',JSON.stringify(init));
 const moves=await p.evaluate(async()=>{
  const w=document.querySelectorAll('[data-interactive-diagram]')[1];
  w.scrollIntoView({block:'center'}); await new Promise(r=>setTimeout(r,400));
  const snap=()=>({y:Math.round(window.scrollY),doc:document.documentElement.scrollHeight,top:Math.round(w.getBoundingClientRect().top),status:w.querySelector('[data-diagram-status]').textContent});
  const out=[]; out.push(snap());
  const next=w.querySelector('[data-diagram-action="next"]');
  for(let i=0;i<3;i++){ if(next.disabled)break; next.click(); await new Promise(r=>setTimeout(r,500)); out.push(snap()); }
  const prev=w.querySelector('[data-diagram-action="previous"]');
  for(let i=0;i<3;i++){ if(prev.disabled)break; prev.click(); await new Promise(r=>setTimeout(r,500)); out.push(snap()); }
  return out;
 });
 console.log('MOVES',JSON.stringify(moves,null,1));
 await b.close();
})();
