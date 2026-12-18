/* Software: LICENSE-MIT.txt. */
(()=>{
'use strict';

const scriptURL=document.currentScript.src;
const select=document.getElementById('languageSelect');
const input=document.getElementById('translationFileInput');
const choose=document.getElementById('translationFileChoose');
const restore=document.getElementById('translationFileRestore');
const status=document.getElementById('translationFileStatus');
const title=document.getElementById('translationFileTitle');
const download=document.getElementById('translationTemplateDownload');
const catalog=window.esaI18n;

let readerPromise,baseLocale=select.value,options=[],revision=0;
let error=null;
function relabel(){
 const t=key=>catalog.t(key,select.value);
 title.textContent=t('翻訳');
 download.textContent=t('翻訳テンプレートをダウンロード');
 choose.textContent=t('翻訳Excelを読み込む');
 restore.textContent=t('追加した言語を解除');
 restore.hidden=!options.length;
 const option=options.find(option=>option.value===select.value);
 const message=error
  ? (error.id
     ? t('項目ID・波括弧内の表記・固有名を確認してください（{項目ID}）。').replace('{項目ID}',()=>error.id)
     : t('指定の .xlsx テンプレートを使い、言語ごとに異なる名前と訳文を少なくとも1件入力してください。'))
  : (option?t('翻訳を適用中: {言語名}').replace('{言語名}',()=>option.textContent):'');
 const detail=error?.name?`${error.name} — ${message}`:message;
 if(status.textContent!==detail)status.textContent=detail;
}

function loadReader(){
 if(!readerPromise)readerPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=new URL('third_party/sheetjs/xlsx.mini.min.js',scriptURL).href;
  script.onload=()=>window.XLSX?resolve(window.XLSX):reject();
  script.onerror=()=>{script.remove();reject();};
  document.head.appendChild(script);
 }).catch(error=>{readerPromise=undefined;throw error;});
 return readerPromise;
}
async function readTranslation(file){
 if(!/\.xlsx$/i.test(file.name)||file.size>1024*1024)throw Error('Workbook type or size');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes[0]!==0x50||bytes[1]!==0x4b)throw Error('Workbook signature');
 const xlsx=await loadReader();
 const book=xlsx.read(bytes,{sheets:['Translations'],sheetRows:1001,cellHTML:false,cellStyles:false,cellFormula:true});
 const sheet=book.Sheets.Translations;
 if(!sheet?.['!ref'])throw Error('Missing Translations sheet');
 const range=xlsx.utils.decode_range(sheet['!fullref']||sheet['!ref']);
 if(range.e.r>999||range.e.c>31)throw Error('Workbook dimensions');
 const cell=(r,c)=>sheet[xlsx.utils.encode_cell({r,c})];
 function plainText(r,c){
  const item=cell(r,c);
  if(!item||item.v==null||item.t==='z')return '';
  if(item.f||typeof item.v!=='string')throw Error('Expected text');
  return item.v.trim();
 }
 // Accept the original ID-before-languages template and the revised ID-last template.
 const idColumn=[3,13].filter(column=>{
  const header=cell(8,column);
  return header&&!header.f&&header.v==='Item ID';
 });
 if(idColumn.length!==1)throw Error('Missing headers');
 const idIndex=idColumn[0];
 const columns=Array.from({length:10},(_,index)=>index+(idIndex===3?4:3));
 const validHeader=(column,index)=>{
  const header=cell(8,column),fallback=`Language ${index+1}`;
  if(!header?.f)return plainText(8,column)===fallback;
  // Recognize only our display formula. Never evaluate workbook formulas.
  const nameCell=xlsx.utils.encode_cell({r:4,c:column});
  return header.f.replace(/^=/,'')===`IF(${nameCell}="","${fallback}",${nameCell})`;
 };
 if(!columns.every(validHeader)){
  throw Error('Missing headers');
 }
 const rows=[];
 const ids=new Set();
 for(let row=9;row<=range.e.r;row++){
  const id=plainText(row,idIndex);
  if(!id&&!columns.some(column=>cell(row,column)?.v!=null))continue;
  if(!/^tr\d{4,}$/.test(id)||ids.has(id))throw Error('Invalid translation row');
  ids.add(id);
  rows.push({row,id});
 }
 const languages=[];
 const names=new Set([...select.options].filter(option=>!options.includes(option)).map(option=>option.textContent.normalize('NFC').toLowerCase()));
 for(const column of columns){
  const name=plainText(4,column);
  const entries=[];
  for(const {row,id} of rows){
   let value;
   try{value=plainText(row,column);}catch{throw {id,name};}
   if(value.length>2000)throw {id,name};
   if(value)entries.push([id,value]);
  }
  if(!name&&!entries.length)continue;
  const key=name.normalize('NFC').toLowerCase();
  if(!name||name.length>80||/[\n\r]/.test(name)||names.has(key)||!entries.length)throw {name};
  names.add(key);
  const direction=plainText(7,column);
  if(direction&&!['Left to right','Right to left'].includes(direction))throw {name};
  languages.push({name,entries,rtl:direction==='Right to left',locale:`x-custom-${columns.indexOf(column)+1}`});
 }
 if(!languages.length)throw Error('No translations');
 return languages;
}

function removeOptions(){
 for(const option of options)option.remove();
 options=[];
}
function changeLanguage(value){
 select.value=value;
 select.dispatchEvent(new Event('change',{bubbles:true}));
}
select.addEventListener('change',()=>{
 if(!catalog.isCustom(select.value))baseLocale=select.value;
 error=null;
 relabel();
});
choose.addEventListener('click',()=>input.click());
input.addEventListener('change',async()=>{
 const file=input.files[0];
 input.value='';
 if(!file)return;
 const attempt=++revision;
 choose.disabled=true;
 error=null;
 try{
  const [languages]=await Promise.all([readTranslation(file),catalog.ready]);
  if(attempt!==revision)return;
  if(catalog.failed)throw Error('Catalog unavailable');
  const current=options.find(option=>option.value===select.value)?.textContent;
  const mismatch=catalog.setCustomTranslations(languages);
  if(mismatch){error=mismatch;return;}
  removeOptions();
  options=languages.map(language=>{
   const option=new Option(language.name,language.locale);
   option.lang='und';
   option.dir=language.rtl?'rtl':'ltr';
   select.add(option);
   return option;
  });
  changeLanguage((options.find(option=>option.textContent===current)||options[0]).value);
 }catch(problem){
  if(attempt===revision)error={id:problem?.id,name:problem?.name};
 }finally{
  choose.disabled=false;
  relabel();
 }
});
restore.addEventListener('click',()=>{
 if(!options.length)return;
 revision++;
 const value=catalog.isCustom(select.value)?baseLocale:select.value;
 removeOptions();
 catalog.setCustomTranslations([]);
 changeLanguage(value);
 choose.focus();
});
catalog.ready.then(relabel);
relabel();
})();
