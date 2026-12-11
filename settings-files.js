/* Software: LICENSE-MIT.txt. */
(()=>{
'use strict';

const prefix='esakits.ipa.';
const format='esakits.ipa-keyboard.settings';
const profiles=['phone','desktop'];
const languages=new Set(['ja','en','pt-BR','fa','ja-osaka']);
const layoutFields={
 fontSize:'input-font',width:'panel-width',widthFont:'panel-width-font',
 height:'input-height',heightFont:'input-height-font'
};
const rules={fontSize:[16,120],width:[240,1200],widthFont:[16,120],height:[36,1200],heightFont:[16,120]};
const byId=id=>document.getElementById(id);
const selector=byId('languageSelect'),warnings=byId('warnToggle');
const save=byId('settingsFileSave'),choose=byId('settingsFileChoose'),input=byId('settingsFileInput');
const catalog=window.esaI18n;
const profileKey=(field,profile)=>layoutFields[field]+'.'+profile;
const defaults=profile=>({fontSize:profile==='phone'?22:32,width:profile==='phone'?320:440});
const storeKey=key=>prefix+key+'.v1';
function read(key){try{return localStorage.getItem(storeKey(key));}catch{return null;}}
function keep(key,value){try{localStorage.setItem(storeKey(key),value);}catch{}}
function storedNumber(key,[min,max]){
 const value=read(key),number=Number(value);
 return value!==null&&Number.isFinite(number)&&number>=min&&number<=max?number:null;
}
function storedPosition(){
 try{
  const p=JSON.parse(read('floating-editor'));
  if(p&&typeof p.x==='number'&&typeof p.y==='number'&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)return {x:p.x,y:p.y};
 }catch{}
 return null;
}
let baseLanguage=languages.has(read('language'))?read('language'):selector.value;
let statusKey='';
function label(){
 const t=key=>catalog.t(key,selector.value);
 byId('settingsFilesTitle').textContent=t('設定の引き継ぎ');
 save.textContent=t('設定ファイルを保存');
 choose.textContent=t('設定ファイルを読み込む');
 byId('settingsFileStatus').textContent=statusKey?t(statusKey):'';
}
function status(key){statusKey=key;label();}
selector.addEventListener('change',()=>{
 if(languages.has(selector.value)){
  baseLanguage=selector.value;keep('language',baseLanguage);
 }
 label();
});
warnings.addEventListener('change',()=>keep('warnings',warnings.checked?'1':'0'));
if(read('warnings')==='0')warnings.checked=false;
if(selector.value!==baseLanguage){
 selector.value=baseLanguage;
 selector.dispatchEvent(new Event('change',{bubbles:true}));
}
catalog.ready.then(label);
label();

function capture(){
 const profile=window.esaPanelGeometry.profile();
 const layout={};
 for(const type of profiles){
  const values=Object.fromEntries(Object.keys(layoutFields).map(field=>[field,storedNumber(profileKey(field,type),rules[field])]));
  if(type===profile||Object.values(values).some(value=>value!==null)){
   values.fontSize??=defaults(type).fontSize;
   values.width??=defaults(type).width;
   values.widthFont??=values.fontSize;
   if(values.height!==null)values.heightFont??=values.fontSize;
   else values.heightFont=null;
   layout[type]=values;
  }
 }
 layout[profile].fontSize=Number(byId('inputSizeSlider').value);
 return {
  format,version:1,sourceProfile:profile,layout,
  display:{
   language:baseLanguage,
   inverse:document.documentElement.dataset.inverse==='true',
   font:byId('ipaFontSelect').value,
   color:byId('inputColorPicker').value,
   highlight:Number(byId('glowStrengthSlider').value),
   warnings:warnings.checked,
   position:storedPosition()
  }
 };
}

const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const inRange=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;
function decode(raw){
 const data=JSON.parse(raw);
 if(!isObject(data)||data.format!==format||data.version!==1||!profiles.includes(data.sourceProfile)
   ||!isObject(data.display)||!isObject(data.layout)||!isObject(data.layout[data.sourceProfile]))throw Error('Settings format');
 const d=data.display;
 if(!languages.has(d.language)||typeof d.inverse!=='boolean'||typeof d.warnings!=='boolean'
   ||!window.esaIPAFonts.options.some(o=>o.key===d.font)
   ||typeof d.color!=='string'||!/^#[0-9a-f]{6}$/i.test(d.color)
   ||!inRange(d.highlight,0,100)
   ||!(d.position===null||(isObject(d.position)&&inRange(d.position.x,0,1)&&inRange(d.position.y,0,1))))throw Error('Display settings');
 const entries=new Map([
  ['language',d.language],['inverse',d.inverse?'1':'0'],['font',d.font],
  ['input-color',d.color],['glow-strength',String(d.highlight)],
  ['warnings',d.warnings?'1':'0'],
  ['floating-editor',d.position===null?null:JSON.stringify({x:d.position.x,y:d.position.y})]
 ]);
 for(const profile of profiles){
  const source=data.layout[profile]??data.layout[data.sourceProfile];
  if(!isObject(source))throw Error('Layout settings');
  const {fontSize,width,widthFont,height,heightFont}=source;
  if(!inRange(fontSize,...rules.fontSize)||!inRange(width,...rules.width)||!inRange(widthFont,...rules.widthFont)
    ||!(height===null?heightFont===null:inRange(height,...rules.height)&&inRange(heightFont,...rules.heightFont)))throw Error('Layout values');
  const values={
   fontSize:Math.min(profile==='phone'?60:120,fontSize),
   width:Math.min(profile==='phone'?640:1200,width),widthFont,height,heightFont
  };
  for(const [field,value] of Object.entries(values))entries.set(profileKey(field,profile),value===null?null:String(value));
 }
 return {display:d,entries};
}

function writeSettings(entries){
 const previous=[...entries].map(([key])=>[storeKey(key),localStorage.getItem(storeKey(key))]);
 const write=(key,value)=>value===null?localStorage.removeItem(key):localStorage.setItem(key,value);
 try{
  for(const [key,value] of entries)write(storeKey(key),value);
 }catch(error){
  for(const [key,value] of previous){try{write(key,value);}catch{}}
  throw error;
 }
}
function apply({display,entries}){
 writeSettings(entries);
 selector.value=display.language;
 selector.dispatchEvent(new Event('change',{bubbles:true}));
 warnings.checked=display.warnings;
 warnings.dispatchEvent(new Event('change',{bubbles:true}));
 window.dispatchEvent(new Event('esa-settings-import'));
 for(const [id,value,event] of [
  ['glowStrengthSlider',display.highlight,'input'],
  ['ipaFontSelect',display.font,'change'],
  ['inputColorPicker',display.color,'input']
 ]){
  const control=byId(id);
  control.value=String(value);
  control.dispatchEvent(new Event(event,{bubbles:true}));
 }
}

save.addEventListener('click',()=>{
 try{
  const url=URL.createObjectURL(new Blob([JSON.stringify(capture(),null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='ipa-keyboard-settings.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  status('設定ファイルを保存しました。');
 }catch{status('設定ファイルを保存できませんでした。');}
});
choose.addEventListener('click',()=>input.click());
input.addEventListener('change',async()=>{
 const file=input.files[0];
 input.value='';
 if(!file)return;
 choose.disabled=true;
 try{
  if(file.size>64*1024)throw Error('Settings file size');
  await catalog.ready;
  if(catalog.failed)throw Error('Catalog unavailable');
  apply(decode(await file.text()));
  status('設定を読み込みました。');
 }catch{status('設定を読み込めませんでした。IPA Keyboardの設定ファイルを選んでください。');}
 finally{choose.disabled=false;}
});
})();
