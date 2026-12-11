const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
(async()=>{
 const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:2});
 const p=await c.newPage(); await p.goto('http://localhost:8091/articles/cmsc-124-act3',{waitUntil:'load'});
 await p.evaluate(()=>document.querySelectorAll('[data-interactive-diagram]')[1].scrollIntoView({block:'center'}));
 await p.waitForFunction(()=>[...document.querySelectorAll('[data-interactive-diagram]')].every(w=>w.dataset.diagramInitialized==='true'),{timeout:60000}).catch(()=>{});
 const rows=await p.evaluate(async()=>{
  const w=document.querySelectorAll('[data-interactive-diagram]')[1];
  w.scrollIntoView({block:'center'}); await new Promise(r=>setTimeout(r,300));
  const after=w.nextElementSibling||w.parentElement;
  const snap=()=>{
   const step=w.querySelector('[data-diagram-step]:not([hidden])');
   const vp=step.querySelector('[data-diagram-viewport]');
   const stage=step.querySelector('.diagram-stage');
   const desc=step.querySelector('p.mt-2');
   return {
    status:w.querySelector('[data-diagram-status]').textContent,
    widgetH:Math.round(w.getBoundingClientRect().height*10)/10,
    stageH:Math.round(stage.getBoundingClientRect().height*10)/10,
    viewportH:Math.round(vp.getBoundingClientRect().height*10)/10,
    descH:desc?Math.round(desc.getBoundingClientRect().height*10)/10:null,
    afterTop:after?Math.round(after.getBoundingClientRect().top*10)/10:null,
   };
  };
  const out=[snap()];
  const next=w.querySelector('[data-diagram-action="next"]');
  for(let i=0;i<3;i++){if(next.disabled)break;next.click();await new Promise(r=>setTimeout(r,500));out.push(snap());}
  return out;
 });
 console.log(JSON.stringify(rows,null,1));
 await b.close();
})();
