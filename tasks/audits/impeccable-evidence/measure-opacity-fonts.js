const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const fs=require('fs');
const BASE='http://localhost:8091';
const PAGES=[['home','/'],['materials','/materials/'],['course','/materials/cmsc-124'],['calendar','/calendar/'],['faqs','/faqs/'],['bookings','/bookings/'],['act3','/articles/cmsc-124-act3'],['lab','/articles/cmsc-124-lab1'],['ps','/articles/cmsc-125-ps1']];
const SCAN=()=>{
 const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const cache=new Map();
 const resolve=s=>{if(cache.has(s))return cache.get(s);ctx.clearRect(0,0,1,1);ctx.fillStyle='#000';ctx.fillStyle=s;ctx.fillRect(0,0,1,1);const p=ctx.getImageData(0,0,1,1).data;const o={r:p[0],g:p[1],b:p[2],a:p[3]/255};cache.set(s,o);return o;};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
 const ratio=(a,b)=>{const l1=lum(a),l2=lum(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)};
 const blend=(fg,bg,a)=>({r:Math.round(fg.r*a+bg.r*(1-a)),g:Math.round(fg.g*a+bg.g*(1-a)),b:Math.round(fg.b*a+bg.b*(1-a))});
 const inClosed=el=>{const d=el.closest('details');return d&&!d.open;};
 const vis=el=>{const cs=getComputedStyle(el);const r=el.getBoundingClientRect();return cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>=1&&r.height>=1&&!inClosed(el)&&!el.closest('.sr-only')&&parseFloat(cs.opacity)>0;};
 const sel=el=>{let s=el.tagName.toLowerCase();if(el.id)s+='#'+el.id;const c=(el.getAttribute('class')||'').split(/\s+/).filter(Boolean).slice(0,3);if(c.length)s+='.'+c.join('.');return s;};
 const opacityFrom=(el)=>{let o=1,n=el;while(n&&n!==document.documentElement){o*=parseFloat(getComputedStyle(n).opacity)||1;n=n.parentElement;}return o;};
 const bgInfo=el=>{
   const stack=[];let n=el;let bgImage=null,imageNode=null;
   while(n){
     const cs=getComputedStyle(n);const c=resolve(cs.backgroundColor);
     if(c.a>0)stack.push({c,a:c.a*opacityFrom(n)});
     if(!bgImage&&cs.backgroundImage&&cs.backgroundImage!=='none'){bgImage=cs.backgroundImage.slice(0,80);imageNode=sel(n);}
     if(c.a===1&&opacityFrom(n)===1)break;
     n=n.parentElement;
   }
   let base={r:255,g:255,b:255};
   for(let i=stack.length-1;i>=0;i--)base=blend(stack[i].c,base,stack[i].a);
   return {rgb:base,bgImage,imageNode};
 };
 const items=[];
 for(const el of document.querySelectorAll('body *')){
   if(!vis(el))continue;
   const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>0);if(!own)continue;
   const cs=getComputedStyle(el);const fgRaw=resolve(cs.color);const op=opacityFrom(el);const bg=bgInfo(el);
   const a=fgRaw.a*op;const fg=blend(fgRaw,bg.rgb,a);const rt=ratio(fg,bg.rgb);
   const px=parseFloat(cs.fontSize);const bold=parseInt(cs.fontWeight,10)>=700;const large=px>=24||(bold&&px>=18.66);const need=large?3:4.5;
   if(rt<need)items.push({sel:sel(el),text:(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,40),color:cs.color,opacity:Math.round(op*1000)/1000,fg:`rgb(${fg.r}, ${fg.g}, ${fg.b})`,bg:`rgb(${bg.rgb.r}, ${bg.rgb.g}, ${bg.rgb.b})`,bgImage:bg.bgImage,px:Math.round(px*10)/10,bigText:large,ratio:Math.round(rt*100)/100,need});
 }
 items.sort((a,b)=>a.ratio-b.ratio);
 // all visible text sizes
 const sizes=[];
 for(const el of document.querySelectorAll('body *')){
   if(!vis(el))continue;
   const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>0);if(!own)continue;
   const px=parseFloat(getComputedStyle(el).fontSize);if(!(px>0))continue;
   sizes.push({px:Math.round(px*100)/100,sel:sel(el),text:(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,32)});
 }
 sizes.sort((a,b)=>a.px-b.px);
 return {theme:document.documentElement.getAttribute('data-theme'),violations:items.slice(0,40),total:items.length,smallest:sizes.slice(0,15)};
};
(async()=>{
 const b=await chromium.launch();const out=[];
 for(const theme of ['dark','light']){
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:1,colorScheme:theme});
  await c.addInitScript(t=>{try{localStorage.setItem('user-theme',t)}catch(e){}},theme);
  for(const [k,path] of PAGES){
   const p=await c.newPage();await p.goto(BASE+path,{waitUntil:'load'});await p.waitForTimeout(900);
   out.push({page:k,theme,...await p.evaluate(SCAN)});await p.close();
  }
  await c.close();
 }
 fs.writeFileSync('C:/Users/Ren/AppData/Local/Temp/impeccable-audit-scratch/opacity-fonts.json',JSON.stringify(out,null,2));
 console.log('done');await b.close();
})();
