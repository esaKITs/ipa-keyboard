const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const app=process.env.APP_URL||'http://127.0.0.1:8765/ipa-keyboard/';
fs.mkdirSync('qa-production',{recursive:true});
const linkResultsPath='qa-production/dec2-stage4-link-activation.jsonl';
fs.writeFileSync(linkResultsPath,'');
const settle=async p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const results=[];for(const[name,engine]of Object.entries({chromium,webkit})){const b=await engine.launch();for(const width of[320,393,768,1280]){const context=await b.newContext({viewport:{width,height:900},hasTouch:width<=393,serviceWorkers:'block'});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(app);await p.evaluate(()=>esaI18n.ready);const f=await(await p.locator('#v83ChartFrame').elementHandle()).contentFrame();await f.waitForFunction(()=>window.esaChartLocale);await p.locator('#out').fill('ˈpʰãŋ̊');
assert.equal(await f.locator('#creditsLicenses').getAttribute('open'),null,'Details starts collapsed');
for(const expanded of[false,true]){if((await p.locator('#chartZoomToggle').getAttribute('aria-expanded'))!==String(expanded))await p.locator('#chartZoomToggle').click();if(expanded)await f.waitForFunction(()=>document.querySelector('#chartZoomDialog').dataset.ready==='true');
for(const locale of['ja','en','pt-BR','fa','ja-osaka']){await p.locator('#languageSelect').selectOption(locale);await f.waitForFunction(v=>window.esaChartLocale===v,locale);
for(const dark of[false,true]){if((await p.locator('#contrastToggle').getAttribute('aria-pressed'))!==String(dark))await p.locator('#contrastToggle').click();await f.waitForFunction(v=>document.documentElement.dataset.inverse===String(v),dark);await settle(p);
const summary=f.locator('#creditsLicenses summary');assert.equal(await summary.textContent(),({'ja':'詳細情報','en':'Details','pt-BR':'Detalhes','fa':'جزئیات','ja-osaka':'詳細情報'})[locale]);
await f.locator('#creditsLicenses').evaluate(e=>e.open=true);await settle(p);
const data=await f.locator('#chartInformation').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),d=e.querySelector('details'),ds=getComputedStyle(d),link=e.querySelector('a');const scale=r.width/e.offsetWidth;const chart=e.ownerDocument.querySelector('#chart');const label=e.ownerDocument.querySelector('#diacritics th');const labelFont=parseFloat(getComputedStyle(label).fontSize)*chart.getBoundingClientRect().width/chart.offsetWidth;return{labelFont,informationWidth:r.width,scroll:e.scrollWidth,client:e.clientWidth,font:parseFloat(s.fontSize)*scale,detailsFont:parseFloat(ds.fontSize)*scale,lineHeight:ds.lineHeight,dir:e.dir,color:getComputedStyle(link).color,headings:[...e.querySelectorAll('.localized-details h3')].map(e=>e.textContent),license:e.querySelector('.license-details').textContent,mit:e.querySelector('.mit-license').textContent,links:[...e.querySelectorAll('a')].map(a=>({href:a.href,target:a.target,rel:a.rel})),parent:e.parentElement.id};});
assert(data.scroll<=data.client+1,'Information fits width '+JSON.stringify({name,width,expanded,locale,dark,data}));assert(data.font<data.labelFont&&data.detailsFont<data.labelFont,'Credits stay smaller than the diacritic label '+JSON.stringify({font:data.font,detailsFont:data.detailsFont,labelFont:data.labelFont}));assert(Math.abs(data.font-Math.min(10,data.labelFont*10/11))<.15,'Credits follow chart scale up to 10px');assert(Math.abs(data.detailsFont-data.font)<.15,'Overview and details use the same font size');assert.equal(data.dir,locale==='fa'?'rtl':'ltr');assert.equal(data.color,dark?'rgb(104, 66, 28)':'rgb(108, 75, 152)');assert.equal(data.parent,expanded?'zoomSourceFooter':'chartScaleContent');assert(data.license.includes('No endorsement by the International Phonetic Association is implied.'));assert(data.license.includes('Lucide'));assert(data.mit.includes('THE SOFTWARE IS PROVIDED "AS IS"'));for(const a of data.links){assert.equal(a.target,'_blank');assert(a.rel.includes('noopener')&&a.rel.includes('noreferrer'));}
if(expanded&&width>=768){await p.locator('#zoomMapDecrease').focus();await p.keyboard.press('Tab');const focus=await p.locator('#zoomMapIncrease').evaluate(e=>({visible:e.matches(':focus-visible'),color:getComputedStyle(e).outlineColor}));assert(focus.visible);assert.equal(focus.color,dark?'rgb(104, 66, 28)':'rgb(166, 128, 222)');data.mapFocus=focus;const track=await f.locator('#chartZoomSlider').evaluate(e=>({track:getComputedStyle(e,'::-webkit-slider-runnable-track').backgroundImage,accent:getComputedStyle(e).getPropertyValue('--zoom-track-active').trim()}));assert.equal(track.accent,dark?'#68421c':'#c8b6ef');data.track=track;}
results.push({engine:name,width,expanded,locale,dark,...data});
if(locale==='ja'&&[393,1280].includes(width)){await f.locator('#chartInformation').scrollIntoViewIfNeeded();await settle(p);await p.screenshot({path:`qa-production/dec2-stage4-${name}-${width}-${expanded?'expanded':'normal'}-${dark?'dark':'light'}-details.png`});}
await f.locator('#creditsLicenses').evaluate(e=>e.open=false);await settle(p);
}}
// Exercise the real anchors while controlling only the destination response.
await p.locator('#languageSelect').selectOption('en');
await f.waitForFunction(()=>window.esaChartLocale==='en');
await f.locator('#creditsLicenses').evaluate(e=>e.open=true);
await p.evaluate(()=>window.esaPanelGeometry.move(8,0,true));
await settle(p);

const snapshot=async()=>({
  input:await p.locator('#out').inputValue(),
  panel:await p.locator('#floatingEditor').evaluate(e=>({
    left:e.style.left,top:e.style.top,width:e.style.width
  })),
  page:await p.evaluate(()=>({x:scrollX,y:scrollY})),
  view:await f.evaluate(()=>{
    const viewport=document.querySelector('#zoomViewport');
    return {
      x:viewport.scrollLeft,y:viewport.scrollTop,
      zoom:document.querySelector('#chartZoomSlider').value,
      normal:document.querySelector('#chartScaleShell').dataset.zoom,
      details:document.querySelector('#creditsLicenses').open
    };
  })
});
const destinations=[
  'https://creativecommons.org/licenses/by-sa/4.0/',
  'https://www.internationalphoneticassociation.org/IPAcharts/common_files/pdfs/pdfs_IPA_charts_T/IPA_Kiel_jpn.pdf'
];
for(const url of destinations){
  const link=f.locator(`#chartInformation a[href="${url}"]`).first();
  await link.evaluate(a=>a.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
  await settle(p);
  const box=await link.boundingBox();
  assert(box,'Expected the external link to have a layout box');
  const center={x:box.x+box.width/2,y:box.y+box.height/2};
  const label=JSON.stringify({engine:name,width,expanded,url});
  assert.equal(await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,center),
    'v83ChartFrame','Link must be clear of floating controls '+label);
  assert(await link.evaluate(a=>{
    const box=a.getBoundingClientRect();
    return a.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
  }),'Link must be in the visible chart viewport '+label);

  const before=await snapshot();
  await context.route(url,route=>route.fulfill({
    status:200,contentType:'text/html',body:'<!doctype html><title>External link test fixture</title>'
  }));
  const [popup]=await Promise.all([
    context.waitForEvent('page',{timeout:10000}),
    width<=393?p.touchscreen.tap(center.x,center.y):p.mouse.click(center.x,center.y)
  ]);
  await popup.waitForLoadState();
  assert.equal(popup.url(),url);
  assert.equal(await popup.evaluate(()=>opener),null);
  await popup.close();
  const after=await snapshot();
  assert.deepEqual(after,before,'External link retains input, zoom, scroll, panel and details state '+label);
  await context.unroute(url);
  fs.appendFileSync(linkResultsPath,
    JSON.stringify({engine:name,width,expanded,url,input:width<=393?'tap':'click',before,after})+'\n');
}
await f.locator('#creditsLicenses').evaluate(e=>e.open=false);
// Restore the panel position before the next header-driven mode change.
await p.locator('#inputPanelDrag').press('Home');
await settle(p);
}
assert.equal(await p.locator('#out').inputValue(),'ˈpʰãŋ̊');assert.deepEqual(errors,[]);console.log('PASS DEC2 STAGE4',name,width,'5 locales, 2 themes, normal/expanded, readable footer, licenses, safe links, retained state');await context.close();}await b.close();}fs.writeFileSync('qa-production/dec2-stage4-results.json',JSON.stringify(results,null,2));})().catch(e=>{console.error(e);process.exit(1)});
