// Read-only source investigation; UI operations intentionally reproduce reported states.
const {chromium,webkit}=require('playwright');
const fs=require('node:fs');
const url=process.env.APP_URL||'http://127.0.0.1:8765/ipa-keyboard/';
fs.mkdirSync('qa-dec2',{recursive:true});
(async()=>{
 const records=[];
 for(const [engineName,engine]of Object.entries({chromium,webkit})){
  const browser=await engine.launch();
  for(const width of[393,1280]){
   const p=await browser.newPage({viewport:{width,height:width===393?844:720},serviceWorkers:'block'});
   await p.goto(url);await p.evaluate(()=>window.esaI18n.ready);await p.locator('#chartZoomToggle').waitFor({state:'visible'});
   await p.locator('#out').fill('ˈpʰãŋ̊');
   const f=p.frameLocator('#v83ChartFrame');await f.locator('#vowelQuadrilateral').waitFor();
   const result={engine:engineName,width,initial:await p.evaluate(()=>{let e=document.querySelector('#floatingEditor'),o=document.querySelector('#out');return{panel:{client:e.clientHeight,scroll:e.scrollHeight,overflow:getComputedStyle(e).overflowY},out:{client:o.clientHeight,scroll:o.scrollHeight,overflow:getComputedStyle(o).overflowY},header:document.querySelector('.app-header').getBoundingClientRect().toJSON()}})};
   result.links=await f.locator('a[href]').evaluateAll(as=>as.filter(a=>!a.href.startsWith(location.origin)).map(a=>({text:a.textContent.trim().slice(0,100),href:a.href,target:a.target,rel:a.rel,color:getComputedStyle(a).color})));
   result.vowel=await f.locator('#vowelQuadrilateral').evaluate(e=>({viewBox:e.getAttribute('viewBox'),paths:[...e.querySelectorAll('.official-vowel-rule')].map(x=>({id:x.dataset.officialDrawing,d:x.getAttribute('d')})),dots:[...e.querySelectorAll('.official-vowel-dot')].map(x=>({d:x.getAttribute('d'),transform:x.parentElement.getAttribute('transform')}))}));
   await p.locator('#settingsToggle').click();
   const minus=p.locator('[data-range="panelWidthSlider"][data-delta="-10"]'),plus=p.locator('[data-range="panelWidthSlider"][data-delta="10"]');
   result.widthButtons=[];
   for(const button of[minus,plus]){const before=await button.boundingBox();await button.click();const after=await button.boundingBox();result.widthButtons.push({delta:await button.getAttribute('data-delta'),before,after,dx:after.x-before.x,dy:after.y-before.y});}
   await p.locator('#settingsToggle').click();
   await p.locator('#chartZoomToggle').click();await f.locator('#chartZoomDialog').waitFor({state:'visible'});
   // Restore a user-saved top-edge placement through the same public geometry API.
   await p.evaluate(()=>window.esaPanelGeometry.move(190,8,true));
   if(width>700){
    await p.locator('#zoomMapToggle').click();
    if(!await p.locator('#zoomMinimap').isVisible())await p.locator('#zoomMapToggle').click();
    await p.locator('#zoomMinimap').click({position:{x:15,y:15}});
   }
   result.panelOcclusion=await p.evaluate(()=>{const g=document.querySelector('#inputPanelDrag'),r=g.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{grip:r.toJSON(),header:document.querySelector('.app-header').getBoundingClientRect().toJSON(),hit:e?.id||e?.className,reachable:!!e&&g.contains(e),panelZ:getComputedStyle(document.querySelector('#floatingEditor')).zIndex,headerZ:getComputedStyle(document.querySelector('.app-header')).zIndex,bounds:window.esaPanelGeometry.bounds()}});
   if(width>700){
    await p.evaluate(()=>{const m=document.querySelector('#zoomMinimap'),r=document.querySelector('#languagePickerButton').getBoundingClientRect();m.style.left=Math.max(0,r.right-200)+'px';m.style.top=r.bottom+8+'px';});
    await p.locator('#languagePickerButton').click();
    result.languageOcclusion=await p.locator('#languagePickerMenu').evaluate(e=>{const r=e.getBoundingClientRect();return{rect:r.toJSON(),z:getComputedStyle(e).zIndex,points:[20,60,100,140].map(y=>{const hit=document.elementFromPoint(r.left+30,r.top+y);return{y,hit:hit?.id||hit?.className,inMenu:!!hit&&e.contains(hit)}})}});
    await p.screenshot({path:`qa-dec2/${engineName}-${width}-overlap.png`});
    await p.locator('#languagePickerButton').press('Escape');
   }
   await p.evaluate(()=>window.esaPanelGeometry.move(100,100,true));
   await p.locator('#settingsToggle').click();
   result.overflowSettings=await p.locator('#floatingEditor').evaluate(e=>({client:e.clientHeight,scroll:e.scrollHeight,overflow:getComputedStyle(e).overflowY}));
   await p.locator('#settingsToggle').click();
   result.themes=[];
   for(const dark of[false,true]){
    if(await p.locator('#contrastToggle').getAttribute('aria-pressed')!==String(dark))await p.locator('#contrastToggle').click();
    const theme={dark};
    if(width>700)theme.language=await p.locator('#languagePickerButton').evaluate(e=>({outline:getComputedStyle(e).outline,shadow:getComputedStyle(e).boxShadow}));
    theme.slider=await f.locator('#chartZoomSlider').evaluate(e=>({track:getComputedStyle(e,'::-webkit-slider-runnable-track').backgroundImage,css:[...document.styleSheets].flatMap(s=>{try{return[...s.cssRules].map(r=>r.cssText)}catch{return[]}}).filter(t=>t.includes('#c8b6ef')||t.includes('--feedback-rgb')).slice(0,12)}));
    theme.links=await f.locator('.source-note a').evaluateAll(as=>as.map(a=>({text:a.textContent,color:getComputedStyle(a).color})));
    result.themes.push(theme);
   }
   await p.screenshot({path:`qa-dec2/${engineName}-${width}-dark.png`});
   records.push(result);console.log('COLLECTED INVESTIGATION',engineName,width,JSON.stringify({panel:result.panelOcclusion,buttons:result.widthButtons.map(x=>({delta:x.delta,dx:x.dx,dy:x.dy})),language:result.languageOcclusion,overflow:result.overflowSettings}));
   await p.close();
  }await browser.close();
 }fs.writeFileSync('qa-dec2/investigation.json',JSON.stringify(records,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
