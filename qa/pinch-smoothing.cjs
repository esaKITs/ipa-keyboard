'use strict';
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const app=process.env.APP_URL||'http://127.0.0.1:8765/ipa-keyboard/';
const baseline=process.env.PINCH_BASELINE_URL;
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
fs.mkdirSync('qa-production',{recursive:true});
async function ready(page,url){
 await page.goto(url);await page.evaluate(()=>esaI18n.ready);
 const frame=await(await page.locator('#v83ChartFrame').elementHandle()).contentFrame();
 await frame.waitForFunction(()=>typeof esaSetLocale==='function');await frame.evaluate(()=>document.fonts.ready);await frame.waitForFunction(()=>window.__ipaLineAudit?.fontFamily===esaIPAFonts.family(document.documentElement.dataset.ipaFont));await settle(page);return frame;
}
async function inlineSample(page,frame){
 await page.locator('#out').fill('t͜s');await page.locator('#out').blur();
 return frame.evaluate(async()=>{
  const shell=document.getElementById('chartScaleShell'),content=document.getElementById('chartScaleContent');
  let draws=0,heights=0;const mo=new MutationObserver(rs=>draws+=rs.length);mo.observe(content,{attributes:true,attributeFilter:['style']});
  const onHeight=e=>{if(e.source===window&&e.data?.kind==='esa-chart-height')heights++;};parent.addEventListener('message',onHeight);
  function send(type,points){const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:points.map(([x,y])=>({clientX:x,clientY:y}))});shell.dispatchEvent(e);}
  const r=shell.getBoundingClientRect(),c=content.getBoundingClientRect(),sc=new DOMMatrix(getComputedStyle(content).transform).a;
  const mx=r.left+shell.clientWidth/2,my=r.top+Math.min(200,shell.clientHeight*.4),cx=(mx-c.left)/sc,cy=(my-c.top)/sc;
  const host=frameElement.getBoundingClientRect(),targetY=host.top+my,frameHeight=frameElement.clientHeight,parentY=parent.scrollY;
  send('touchstart',[[mx-45,my],[mx+45,my]]);
  const samples=[];
  for(let frame=0;frame<5;frame++){
   for(let i=1;i<=8;i++){const n=frame*8+i,d=45*(1+n/40),dy=n*.3;send('touchmove',[[mx-d,my+dy],[mx+d,my+dy]]);}
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const box=content.getBoundingClientRect(),s=new DOMMatrix(getComputedStyle(content).transform).a;
   samples.push({drift:frameElement.getBoundingClientRect().top+box.top+cy*s-(targetY+(frame+1)*8*.3),frameHeight:frameElement.clientHeight,parentY:parent.scrollY});
  }
  const result={draws,heights,samples,frameHeight,parentY,zoom:Number(shell.dataset.zoom),transform:content.style.transform};
  // Keep the latest move even when release arrives before the queued paint.
  send('touchmove',[[mx-94.5,my+12],[mx+94.5,my+12]]);send('touchend',[]);
  mo.disconnect();parent.removeEventListener('message',onHeight);
  return result;
 });
}
async function fullSample(frame){return frame.evaluate(async()=>{
 const viewport=document.getElementById('zoomViewport'),chart=document.getElementById('chart'),slider=document.getElementById('chartZoomSlider');
 slider.value='1.8';slider.dispatchEvent(new Event('input',{bubbles:true}));viewport.scrollLeft=80;viewport.scrollTop=120;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 let draws=0;const mo=new MutationObserver(rs=>draws+=rs.length);mo.observe(chart,{attributes:true,attributeFilter:['style']});
 function send(type,points){const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:points.map(([x,y])=>({clientX:x,clientY:y}))});viewport.dispatchEvent(e);}
 const rect=viewport.getBoundingClientRect(),old=chart.getBoundingClientRect(),sc=new DOMMatrix(getComputedStyle(chart).transform).a;
 const mx=rect.left+viewport.clientWidth*.5,my=rect.top+viewport.clientHeight*.45,cx=(mx-old.left)/sc,cy=(my-old.top)/sc;
 send('touchstart',[[mx-45,my],[mx+45,my]]);
 for(let i=1;i<=12;i++)send('touchmove',[[mx-45*(1+i/24),my],[mx+45*(1+i/24),my]]);
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const next=chart.getBoundingClientRect(),s=new DOMMatrix(getComputedStyle(chart).transform).a;
 const result={draws,dx:next.left+cx*s-mx,dy:next.top+cy*s-my,zoom:Number(slider.value)};
 send('touchmove',[[mx-72,my],[mx+72,my]]);send('touchend',[[mx,my]]);result.lastZoom=Number(slider.value);
 const before=viewport.scrollTop;send('touchmove',[[mx,my-50]]);send('touchend',[]);result.pan=viewport.scrollTop-before;mo.disconnect();return result;
 });}
(async()=>{
 for(const [name,engine]of Object.entries(process.env.ONLY_CHROMIUM?{chromium}:{chromium,webkit})){
  const browser=await engine.launch(name==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{headless:true});
  try{
   if(baseline&&name==='chromium'){
    const p=await browser.newPage({viewport:{width:393,height:900},isMobile:true,hasTouch:true,serviceWorkers:'block'});const f=await ready(p,baseline);const r=await inlineSample(p,f);console.log('BASELINE INLINE',JSON.stringify(r));await p.close();
   }
   for(const width of[320,393,1280]){
    const p=await browser.newPage({viewport:{width,height:900},isMobile:width<700,hasTouch:true,serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
    const f=await ready(p,app);const geometry=await f.locator('.vowel-dynamic-glyph').evaluateAll(es=>es.map(e=>[e.dataset.pdfX,e.dataset.pdfY,e.getAttribute('x'),e.getAttribute('y')]));
    for(const dark of[false,true]){
     if(dark){await p.locator('#contrastToggle').click();await settle(p);}
     const r=await inlineSample(p,f);
     assert(r.draws<=6,'at most one inline transform per burst/frame: '+JSON.stringify(r));
     assert.equal(r.heights,0,'no asynchronous iframe height reports during pinch');assert(Math.abs(r.zoom-2)<.001);
     for(const sample of r.samples){assert(Math.abs(sample.drift)<1.6,'finger anchor drift '+JSON.stringify(r));assert.equal(sample.frameHeight,r.frameHeight);assert.equal(sample.parentY,r.parentY);}
     await p.waitForFunction(()=>document.getElementById('v83ChartFrame').classList.contains('zoom-fullscreen'));await f.waitForFunction(()=>document.getElementById('chartZoomDialog').dataset.ready==='true');
     assert(Math.abs(Number(await f.locator('#chartZoomSlider').inputValue())-2.1)<.001,'pending last inline update retained');assert.equal(await p.locator('#out').inputValue(),'t͜s');
     const full=await fullSample(f);assert(full.draws<=2,'one viewer transform for 12 moves');assert(Math.abs(full.dx)<1.6&&Math.abs(full.dy)<1.6,'viewer anchor retained '+JSON.stringify(full));assert(Math.abs(full.zoom-2.7)<.001);assert(Math.abs(full.lastZoom-2.88)<.001,'last queued viewer move retained');assert(full.pan>45,'one-finger pan after pinch');
     await p.screenshot({path:`qa-production/pinch-${name}-${width}-${dark?'dark':'light'}.png`});
     await p.locator('#chartZoomToggle').evaluate(e=>e.click());await p.waitForFunction(()=>!document.getElementById('v83ChartFrame').classList.contains('zoom-fullscreen'));await settle(p);
     assert.equal(await f.locator('#chartScaleShell').getAttribute('data-inline-gesture'),null);assert.equal(await p.locator('#out').inputValue(),'t͜s');assert.notEqual(await p.evaluate(()=>getComputedStyle(document.body).overflow),'hidden');
     assert.deepEqual(await f.locator('.vowel-dynamic-glyph').evaluateAll(es=>es.map(e=>[e.dataset.pdfX,e.dataset.pdfY,e.getAttribute('x'),e.getAttribute('y')])),geometry);
     console.log('PASS PINCH',name,width,dark?'dark':'light',JSON.stringify({inlineDraws:r.draws,maxAnchorDrift:Math.max(...r.samples.map(s=>Math.abs(s.drift))),viewer:full}));
    }
    // Closing mid-gesture cancels the queued zoom, instead of painting into normal mode.
    await p.locator('#chartZoomToggle').evaluate(e=>e.click());await f.waitForFunction(()=>document.getElementById('chartZoomDialog').dataset.ready==='true');
    await f.evaluate(()=>{const v=document.getElementById('zoomViewport');for(const type of['touchstart','touchmove']){const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:type==='touchstart'?[{clientX:80,clientY:300},{clientX:180,clientY:300}]:[{clientX:40,clientY:300},{clientX:220,clientY:300}]});v.dispatchEvent(e);}document.getElementById('zoomClose').click();});
    await settle(p);assert.equal(await f.locator('#chart').evaluate(e=>e.style.transform),'');
    // A button-triggered viewer opening also cancels a pending inline paint.
    await f.evaluate(()=>{const shell=document.getElementById('chartScaleShell');for(const type of['touchstart','touchmove']){const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:type==='touchstart'?[{clientX:80,clientY:200},{clientX:180,clientY:200}]:[{clientX:40,clientY:200},{clientX:220,clientY:200}]});shell.dispatchEvent(e);}document.getElementById('chartZoomOpen').click();document.getElementById('zoomClose').click();});
    await settle(p);assert.equal(await f.locator('#chartScaleShell').getAttribute('data-inline-gesture'),null);assert.equal(await f.locator('#chartScaleShell').getAttribute('data-zoom'),'1');assert.equal(await f.locator('#chart').evaluate(e=>e.style.transform),'');assert.deepEqual(errors,[]);
    if(name==='chromium'&&width===393){
     const cdp=await p.context().newCDPSession(p),height=await p.locator('#v83ChartFrame').evaluate(e=>e.clientHeight);
     const points=d=>[{id:1,x:150-d,y:300},{id:2,x:150+d,y:300}];
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(40)});
     for(const d of[44,48,52,56,60,64,68,72]){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(d)});await settle(p);assert.equal(await p.locator('#v83ChartFrame').evaluate(e=>e.clientHeight),height);}
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await f.waitForFunction(()=>document.getElementById('chartZoomDialog').dataset.ready==='true');await settle(p);
     assert(Math.abs(Number(await f.locator('#chartZoomSlider').inputValue())-1.8)<.03,'trusted touch pinch retains final scale');assert.equal(await p.locator('#out').inputValue(),'t͜s');
     const before=await f.locator('#zoomViewport').evaluate(e=>e.scrollTop);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:90,y:540}]});
     for(const y of[520,500,480,460]){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:90,y}]});await settle(p);}
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert(await f.locator('#zoomViewport').evaluate(e=>e.scrollTop)>before+50);assert.equal(await p.locator('#out').inputValue(),'t͜s');await cdp.detach();console.log('PASS TRUSTED TOUCH: native Chromium two-finger input, fixed frame footprint, final scale, one-finger scroll and no accidental symbols');
    }
    await p.close();
   }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exit(1)});
