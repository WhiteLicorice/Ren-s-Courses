const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const BASE='http://localhost:8091';
(async()=>{
 const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:2});
 for(const [k,path] of [['act3','/articles/cmsc-124-act3'],['lab','/articles/cmsc-124-lab1'],['faqs','/faqs/'],['ps','/articles/cmsc-125-ps1'],['course','/materials/cmsc-124']]){
  const p=await c.newPage(); await p.goto(BASE+path,{waitUntil:'load'}); await p.waitForTimeout(600);
  const r=await p.evaluate(()=>{
   const inClosedDetails=el=>{const d=el.closest('details');return d&&!d.open;};
   const vis=el=>{const cs=getComputedStyle(el);const r=el.getBoundingClientRect();return cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>0&&r.height>0&&!inClosedDetails(el)&&!el.closest('.sr-only');};
   const sizes={};
   for(const sel of ['p','li','td','th','code','pre code','.prose p','svg text','svg tspan']){
     const arr=[...document.querySelectorAll(sel)].filter(vis).map(e=>parseFloat(getComputedStyle(e).fontSize)).filter(x=>x>0);
     if(arr.length)sizes[sel]={n:arr.length,min:Math.min(...arr),max:Math.max(...arr)};
   }
   const small=[];
   for(const el of document.querySelectorAll('p,li,td,th,code,pre code,span,div')){
     if(!vis(el))continue;
     const t=(el.textContent||'').replace(/\s+/g,' ').trim(); if(!t)continue;
     const fs=parseFloat(getComputedStyle(el).fontSize); if(!(fs<14))continue;
     const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>0);
     if(!own)continue;
     small.push({sel:el.tagName.toLowerCase()+'.'+(el.className||'').split(' ').slice(0,2).join('.'),fs,text:t.slice(0,30),inDetails:!!el.closest('details')});
   }
   return {sizes,small:small.slice(0,20)};
  });
  console.log('\n==',k,JSON.stringify(r.sizes));
  for(const s of r.small)console.log('   ',s.fs,s.sel,'|',s.text,'details='+s.inDetails);
  await p.close();
 }
 await b.close();
})();
