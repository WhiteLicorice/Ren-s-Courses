const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
(async()=>{
 const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 const p=await c.newPage(); await p.goto('http://localhost:8091/',{waitUntil:'load'});
 const r=await p.evaluate(()=>{
   const out=[];
   for(const el of document.querySelectorAll('span')){
     const t=(el.textContent||'').trim();
     if(/^(Exp|Due):/.test(t)){
       const cs=getComputedStyle(el);
       out.push({text:t, cls:el.className, color:cs.color, bg:cs.backgroundColor, bgImg:cs.backgroundImage});
       if(out.length>2)break;
     }
   }
   return out;
 });
 console.log(JSON.stringify(r,null,1)); await b.close();
})();
