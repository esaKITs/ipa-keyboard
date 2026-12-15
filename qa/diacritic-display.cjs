const{chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const app=process.env.APP_URL||'http://127.0.0.1:8765/ipa-keyboard/';fs.mkdirSync('qa-production',{recursive:true});
async function idle(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
async function reset(p,text='n',caret=text.length){await p.evaluate(({text,caret})=>{const o=document.getElementById('out');o.value=text;o.setSelectionRange(caret,caret);o.dispatchEvent(new Event('input'));o.dispatchEvent(new Event('click'));document.getElementById('toast').classList.remove('show');},{text,caret});}
async function add(p,s,pos){await p.locator(`#diaPosition [data-pos="${pos}"]`).evaluate(e=>e.click());await p.evaluate(s=>esaChartInsert(s),s);await idle(p);}
(async()=>{for(const[name,engine]of Object.entries({chromium,webkit})){
 const browser=await engine.launch({headless:true});
 for(const width of[393,1280]){
  const p=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.copiedIPA=text}}));
  await p.goto(app);await p.evaluate(async()=>{await esaI18n.ready;await esaDisplayPositions.ready;await document.fonts.ready;});
  const f=await(await p.locator('#v83ChartFrame').elementHandle()).contentFrame();await f.waitForFunction(()=>window.__v831PopupState);
  for(const font of['doulos','andika']){
   await p.locator('#settingsToggle').evaluate(e=>e.click());await p.locator(`#ipaFontChoices [data-ipa-font="${font}"]`).evaluate(e=>e.click());await p.waitForFunction(key=>document.documentElement.dataset.ipaFont===key&&document.getElementById('ipaFontSelect').getAttribute('aria-busy')==='false',font);await p.locator('#settingsToggle').evaluate(e=>e.click());
   const checks=await p.evaluate(()=>{
    const out=document.getElementById('out'),cases=[];
    for(const [lo,up]of esaIPAMarks.pairs)for(const input of[lo,up])for(const [pos,target]of[['above',up],['below',lo]]){
     const value=lo===0x35c?'ts':'ŋ',caret=lo===0x35c?1:1;
     out.value=value;out.setSelectionRange(caret,caret);out.dispatchEvent(new Event('input'));out.dispatchEvent(new Event('click'));
     document.querySelector(`#diaPosition [data-pos="${pos}"]`).click();esaChartInsert(String.fromCodePoint(input));
     cases.push({text:out.value,expected:value.slice(0,caret)+String.fromCodePoint(target)+value.slice(caret),positions:esaDisplayPositions.capture()});
    }
    return cases;
   });
   assert.equal(checks.length,68);for(const c of checks){assert.equal(c.text,c.expected);assert.deepEqual(c.positions,[],'portable pairs never use display offsets');}
   await reset(p,'ts',1);await add(p,'\u035c','above');assert.equal(await p.locator('#out').inputValue(),'t\u0361s');await p.locator('#copy').click();assert.equal(await p.evaluate(()=>copiedIPA),'t\u0361s');
   await reset(p,'n');await add(p,'\u0324','above');assert.equal(await p.locator('#out').inputValue(),'n\u0308');assert((await p.locator('#toast').textContent()).includes('別の意味になります。'));assert.deepEqual(await p.evaluate(()=>esaDisplayPositions.capture()),[]);
   for(const pos of['above','below'])for(const dark of[false,true]){
    if((await p.locator('#contrastToggle').getAttribute('aria-pressed'))!==String(dark))await p.locator('#contrastToggle').click();
    await reset(p,'ŋ');await add(p,'ʰ',pos);assert.equal(await p.locator('#out').inputValue(),'ŋʰ');assert((await p.locator('#toast').textContent()).includes('画面内のみ有効'));
    const geometry=await p.locator('.display-mark:visible').evaluate(e=>{const r=e.getBoundingClientRect(),base=e.closest('.display-cluster').querySelector('.display-base').getBoundingClientRect();return{width:r.width,height:r.height,position:e.dataset.position,center:Math.abs((r.left+r.right-base.left-base.right)/2)};});assert(geometry.width>0&&geometry.height>0&&geometry.center<1&&geometry.position===pos,JSON.stringify(geometry));
    await p.locator('#copy').click();assert.equal(await p.evaluate(()=>copiedIPA),'ŋʰ');assert((await p.locator('#toast').textContent()).includes('Word'));
   }
   if((await p.locator('#contrastToggle').getAttribute('aria-pressed'))==='true')await p.locator('#contrastToggle').click();
  }
  for(const[base,sym,key,caret]of[
   ['n\u0325\u031f','\u0325','重複'],['n\u0325','\u030a','重複'],['t\u0325\u031f','\u032c','相反'],['t\u035cs','\u0361','同じ記号が重複',2],['t\u035c','\u035c','同じ記号が重複'],['','\u031f','付ける文字がありません'],['','\u035c','文字が足りません']]){
   await reset(p,base,caret===undefined?base.length:caret);await add(p,sym,'auto');assert((await p.locator('#toast').textContent()).includes(key),base+'/'+sym+': '+await p.locator('#toast').textContent());
  }
  for(const locale of['ja','en','fa','pt-BR','ja-osaka']){
   await p.locator('#languageSelect').selectOption(locale);await reset(p);await add(p,'\u0324','above');const expected=await p.evaluate(locale=>esaI18n.t(esaIPAMarks.messages.meaning,locale),locale);assert.equal(await p.locator('#toast').textContent(),expected);
  }
  await p.locator('#languageSelect').selectOption('ja');await p.locator('#warnToggle').evaluate(e=>{e.checked=false;e.dispatchEvent(new Event('change'));});
  await reset(p);await add(p,'\u0324','above');assert(!(await p.locator('#toast').getAttribute('class')).includes('show'),'warning preference respected');
  await reset(p);await add(p,'ʰ','below');assert((await p.locator('#toast').textContent()).includes('画面内のみ有効'),'copy constraint is informational even with warnings off');assert(!(await p.locator('#toast').textContent()).includes('想定されて'));
  await p.locator('#warnToggle').evaluate(e=>e.checked=true);
  await reset(p,'t');await add(p,'ʰ','below');await p.locator('#undo').evaluate(e=>e.click());assert.equal(await p.locator('#out').inputValue(),'t');await p.locator('#redo').evaluate(e=>e.click());assert.equal(await p.locator('#out').inputValue(),'tʰ');assert.equal((await p.evaluate(()=>esaDisplayPositions.capture()))[0].position,'below');
  await reset(p,'n');await add(p,'\u0329','above');await p.locator('#undo').evaluate(e=>e.click());assert.equal(await p.locator('#out').inputValue(),'n');await p.locator('#redo').evaluate(e=>e.click());assert.equal(await p.locator('#out').inputValue(),'n\u030d');assert.deepEqual(await p.evaluate(()=>esaDisplayPositions.capture()),[]);
  // The popup must show ink centred in the body, not a bare combining glyph in the neck.
  for(const sym of['\u035c','\u0361','ʰ','\u031f']){
   const key=f.locator('[data-v83-sym="'+sym+'"]').first();await key.scrollIntoViewIfNeeded();await key.dispatchEvent('pointerdown',{pointerType:'touch',button:0});
   const popup=await f.locator('#v831SymbolPopup').evaluate(e=>{const t=e.querySelector('.preview-symbol text'),svg=t.ownerSVGElement.viewBox.baseVal,c=document.createElement('canvas').getContext('2d'),style=getComputedStyle(t);c.font=style.fontSize+' '+style.fontFamily;const m=c.measureText(t.textContent),y=Number(t.getAttribute('y')),top=y-m.actualBoundingBoxAscent,bottom=y+m.actualBoundingBoxDescent;return{text:t.textContent,top,bottom,center:(top+bottom)/2,body:svg.height};});
   assert.equal(popup.text,await f.evaluate(sym=>esaIPAMarks.preview(sym),sym));assert(popup.top>=1&&popup.bottom<=54&&Math.abs(popup.center-27.5)<1,JSON.stringify(popup));
   if(sym==='\u035c')await p.screenshot({path:`qa-production/portable-marks-${name}-${width}.png`});await key.dispatchEvent('pointercancel',{pointerType:'touch'});
  }
  // v84 features: ten imported languages, RTL metadata, new warning translation and settings round-trip.
  await p.locator('#translationFileInput').setInputFiles(require('node:path').resolve('qa/fixtures/ten-languages.xlsx'));await p.waitForFunction(()=>document.querySelector('#languageSelect').options.length===15);assert.equal(await p.locator('#languageSelect').inputValue(),'x-custom-1');
  await reset(p);await add(p,'\u0324','above');assert.equal(await p.locator('#toast').textContent(),'CUSTOM MEANING 1');
  await p.locator('#languageSelect').selectOption('x-custom-10');assert.equal(await p.evaluate(()=>esaI18n.isRtl('x-custom-10')),true);
  await p.locator('#languageSelect').selectOption('en');await p.locator('#ipaFontChoices [data-ipa-font="andika"]').evaluate(e=>e.click());await p.waitForFunction(()=>document.getElementById('ipaFontSelect').value==='andika'&&document.getElementById('ipaFontSelect').getAttribute('aria-busy')==='false');
  const download=p.waitForEvent('download');await p.locator('#settingsFileSave').evaluate(e=>e.click());const saved=await download,settingsPath=await saved.path();const data=JSON.parse(fs.readFileSync(settingsPath,'utf8'));assert.equal(data.display.font,'andika');
  await p.locator('#ipaFontChoices [data-ipa-font="doulos"]').evaluate(e=>e.click());await p.waitForFunction(()=>document.getElementById('ipaFontSelect').value==='doulos');await p.locator('#settingsFileInput').setInputFiles(settingsPath);await p.waitForFunction(()=>document.getElementById('ipaFontSelect').value==='andika');assert.equal(await p.locator('#languageSelect option').count(),15,'settings import retains imported languages');
  await p.locator('#translationFileRestore').evaluate(e=>e.click());assert.equal(await p.locator('#languageSelect option').count(),5);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS PORTABLE MARKS',name,width,'both fonts/themes, 17 pairs, clipboard, warnings, popup ink bounds, undo/redo, 10 Excel languages, RTL, settings transfer');
 }
 await browser.close();
}})().catch(e=>{console.error(e);process.exit(1)});
