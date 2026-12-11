const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const BASE='http://localhost:8091';
(async()=>{
 const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:2});
 const p=await c.newPage(); await p.goto(BASE+'/articles/cmsc-124-lab1',{waitUntil:'load'}); await p.waitForTimeout(700);
 // find widest table and inspect children
 const table=await p.evaluate(()=>{
  let worst=null;
  for(const t of document.querySelectorAll('table')){
    if(!worst||t.scrollWidth-t.clientWidth>worst.over)worst={el:t,over:t.scrollWidth-t.clientWidth};
  }
  if(!worst)return null;
  const t=worst.el;
  const cells=[...t.querySelectorAll('th,td')].map(c=>({tag:c.tagName,text:c.textContent.trim().slice(0,40),w:Math.round(c.getBoundingClientRect().width),sw:c.scrollWidth,cw:c.clientWidth,overflow:getComputedStyle(c).overflowX})).sort((a,b)=>b.sw-a.sw).slice(0,8);
  const r=t.getBoundingClientRect();
  return {over:worst.over,rect:{w:r.width,right:r.right,left:r.left},tableOverflow:getComputedStyle(t).overflowX,tableLayout:getComputedStyle(t).tableLayout,cells,html:t.outerHTML.slice(0,300)};
 });
 console.log('TABLE',JSON.stringify(table,null,1));
 // check clipping: elementFromPoint at table right edge beyond viewport? 
 const clip=await p.evaluate(()=>{
  const t=[...document.querySelectorAll('table')].sort((a,b)=>(b.scrollWidth-b.clientWidth)-(a.scrollWidth-a.clientWidth))[0];
  const r=t.getBoundingClientRect();
  const points=[];
  for(const x of [r.right-2,r.right+5,r.right+20,357]){
    const el=document.elementFromPoint(x, r.top+20);
    points.push({x,el:el?el.tagName+'.'+(el.className||'').split(' ').slice(0,2).join('.'):null});
  }
  return {r:{left:r.left,right:r.right,top:r.top},points};
 });
 console.log('CLIP',JSON.stringify(clip,null,1));
 // open mobile menu and measure
 await p.click('#toggle-button'); await p.waitForTimeout(300);
 const menu=await p.evaluate(()=>{
  const c=document.querySelector('#mobile-menu-container');
  const links=[...c.querySelectorAll('a')].map(a=>{const r=a.getBoundingClientRect();return {text:a.textContent.replace(/\s+/g,' ').trim(),w:Math.round(r.width),h:Math.round(r.height),display:getComputedStyle(a).display};});
  const close=document.querySelector('#close-mobile-menu-button').getBoundingClientRect();
  const theme=document.querySelector('#mobile-menu-container .theme-toggle-btn').getBoundingClientRect();
  return {containerDisplay:getComputedStyle(c).display,links,close:{w:Math.round(close.width),h:Math.round(close.height)},theme:{w:Math.round(theme.width),h:Math.round(theme.height)}};
 });
 console.log('MENU',JSON.stringify(menu,null,1));
 await b.close();
})();
