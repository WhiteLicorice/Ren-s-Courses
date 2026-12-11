const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const BASE='http://localhost:8091';
const pages=[['act3','/articles/cmsc-124-act3'],['lab','/articles/cmsc-124-lab1'],['ps','/articles/cmsc-125-ps1'],['course','/materials/cmsc-124'],['faqs','/faqs/']];
(async()=>{
 const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:2});
 for(const [k,path] of pages){
  const p=await c.newPage(); await p.goto(BASE+path,{waitUntil:'load'}); await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{
   const tables=[...document.querySelectorAll('table')].map(t=>({cols:t.querySelectorAll('thead th').length,over:t.scrollWidth-t.clientWidth,overflowX:getComputedStyle(t).overflowX,display:getComputedStyle(t).display,pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}));
   const pres=[...document.querySelectorAll('pre')].map(t=>({over:t.scrollWidth-t.clientWidth,overflowX:getComputedStyle(t).overflowX,pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}));
   return {tables,pres};
  });
  console.log(k,JSON.stringify(r));
  await p.close();
 }
 await b.close();
})();
