const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const BASE='http://localhost:8091';
const pages=[['act3','/articles/cmsc-124-act3'],['lab','/articles/cmsc-124-lab1'],['home','/'],['course','/materials/cmsc-124']];
(async()=>{
 const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:2});
 const out={};
 for(const [k,path] of pages){
  const p=await c.newPage();
  await p.goto(BASE+path,{waitUntil:'load'}); await p.waitForTimeout(800);
  out[k]=await p.evaluate(()=>{
   const rect=e=>e?{display:getComputedStyle(e).display,vis:getComputedStyle(e).visibility,op:getComputedStyle(e).opacity,w:Math.round(e.getBoundingClientRect().width*10)/10,h:Math.round(e.getBoundingClientRect().height*10)/10,x:Math.round(e.getBoundingClientRect().left*10)/10,y:Math.round(e.getBoundingClientRect().top*10)/10}:null;
   const det=document.querySelector('#mobile-toc-content')?.closest('details');
   const tocLinks=document.querySelectorAll('#mobile-toc-content a');
   const scroll=document.querySelector('#scroll-btn');
   const toggle=document.querySelector('#toggle-button');
   const ren=[...document.querySelectorAll('a')].find(a=>(a.textContent||'').trim()==='Ren');
   return {
     details:{open:det?det.open:null, rect:rect(det), summary:rect(det?.querySelector('summary')), contentDisplay:document.querySelector('#mobile-toc-content')?getComputedStyle(document.querySelector('#mobile-toc-content')).display:null},
     tocLinks:tocLinks.length, firstThree:[...tocLinks].slice(0,3).map(a=>({text:a.textContent.trim(),rect:rect(a)})),
     scrollBtn:rect(scroll), scrollBtnClass:scroll?.className||null,
     toggle:rect(toggle), toggleDisplay:toggle?getComputedStyle(toggle.closest('div')).display:null,
     ren:ren?{rect:rect(ren),text:ren.textContent.trim(),html:ren.outerHTML.slice(0,180)}:null,
     desktopNav:rect(document.querySelector('header nav')),
     mobileMenuLinks:[...document.querySelectorAll('#mobile-menu-container a')].map(a=>({text:a.textContent.replace(/\s+/g,' ').trim(),rect:rect(a)})),
     chipGaps:(()=>{const chips=[...document.querySelectorAll('.course-filter-chip,.filter-btn')];const r=chips.map(c=>c.getBoundingClientRect());const gaps=[];for(let i=1;i<r.length;i++){gaps.push(Math.round((r[i].left-r[i-1].right)*10)/10);}return gaps;})(),
     tableStats:[...document.querySelectorAll('table')].map(t=>({w:Math.round(t.getBoundingClientRect().width),sw:t.scrollWidth,cw:t.clientWidth,parentOverflow:getComputedStyle(t.parentElement).overflowX,cols:t.querySelectorAll('thead th').length})).slice(0,8),
   };
  });
  // scroll down and re-check scroll button
  await p.evaluate(()=>window.scrollTo(0,1200)); await p.waitForTimeout(400);
  out[k].scrollBtnAfterScroll=await p.evaluate(()=>{const e=document.querySelector('#scroll-btn');if(!e)return null;const r=e.getBoundingClientRect();return {display:getComputedStyle(e).display,opacity:getComputedStyle(e).opacity,w:Math.round(r.width),h:Math.round(r.height)};});
  await p.close();
 }
 console.log(JSON.stringify(out,null,1));
 await b.close();
})();
