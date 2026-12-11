/* Software: LICENSE-MIT.txt. */
(()=>{
'use strict';

const scriptURL=document.currentScript.src;
const locale='x-custom';
const select=document.getElementById('languageSelect');
const input=document.getElementById('translationFileInput');
const choose=document.getElementById('translationFileChoose');
const restore=document.getElementById('translationFileRestore');
const status=document.getElementById('translationFileStatus');
const title=document.getElementById('translationFileTitle');
const download=document.getElementById('translationTemplateDownload');
const catalog=window.esaI18n;

const labels={
 ja:['翻訳','翻訳テンプレートをダウンロード','翻訳Excelを読み込む','元の言語に戻す','適用中','指定のテンプレートから作った .xlsx を選んでください。言語名と訳文が少なくとも1件必要です。','項目IDや { } 内の語を確認してください'],
 en:['Translation','Download translation template','Load translation Excel','Restore original language','Active','Choose an .xlsx file made from the template, with a language name and at least one translation.','Check the item ID and any text in braces'],
 'pt-BR':['Tradução','Baixar modelo de tradução','Carregar tradução do Excel','Restaurar idioma original','Ativo','Selecione um arquivo .xlsx criado com o modelo, com o nome do idioma e pelo menos uma tradução.','Verifique o ID do item e o texto entre chaves'],
 fa:['ترجمه','بارگیری الگوی ترجمه','بارگذاری ترجمهٔ اکسل','بازگشت به زبان قبلی','فعال','یک فایل ‎.xlsx‎ ساخته‌شده از الگو، با نام زبان و دست‌کم یک ترجمه انتخاب کنید.','شناسهٔ مورد و متن داخل آکولادها را بررسی کنید'],
};
let readerPromise,previousLocale,option,revision=0;
let error=null;
function currentLabels(){
 const value=select.value===locale?previousLocale:select.value;
 return labels[value==='ja-osaka'?'ja':value]||labels.en;
}
function relabel(){
 const [heading,template,load,back,active,invalid,mismatch]=currentLabels();
 title.textContent=heading;
 download.textContent=template;
 choose.textContent=load;
 restore.textContent=back;
 restore.hidden=!option;
 status.textContent=error
  ? (error.id?mismatch+' ('+error.id+').':invalid)
  : (option?active+': '+option.textContent:'');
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
 const name=plainText(4,2);
 if(!name||name.length>80||/[\n\r]/.test(name))throw Error('Invalid language name');
 const headers=Array.from({length:range.e.c+1},(_,c)=>plainText(8,c));
 const idColumn=headers.indexOf('Item ID'),translationColumn=headers.indexOf('Translation');
 if(idColumn<0||translationColumn<0||headers.lastIndexOf('Item ID')!==idColumn||headers.lastIndexOf('Translation')!==translationColumn)throw Error('Missing headers');
 const direction=plainText(7,2);
 if(direction&&!['Left to right','Right to left'].includes(direction))throw Error('Invalid text direction');
 const entries=[];
 const ids=new Set();
 for(let row=9;row<=range.e.r;row++){
  const id=plainText(row,idColumn),text=plainText(row,translationColumn);
  if(!id&&!text)continue;
  if(!/^tr\d{4,}$/.test(id)||ids.has(id)||text.length>2000)throw Error('Invalid translation row');
  ids.add(id);
  if(text)entries.push([id,text]);
 }
 if(!entries.length)throw Error('No translations');
 return {name,entries,rtl:direction==='Right to left'};
}

function discard(){
 if(!option)return;
 option.remove();
 option=undefined;
 previousLocale=undefined;
 catalog.setCustomTranslations([]);
}
function changeLanguage(value){
 select.value=value;
 select.dispatchEvent(new Event('change',{bubbles:true}));
}
select.addEventListener('change',()=>{
 if(select.value!==locale)discard();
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
  const [{name,entries,rtl}]=await Promise.all([readTranslation(file),catalog.ready]);
  if(attempt!==revision)return;
  if(catalog.failed)throw Error('Catalog unavailable');
  const mismatch=catalog.setCustomTranslations(entries,rtl);
  if(mismatch){error={id:mismatch};return;}
  if(!option){
   previousLocale=select.value;
   option=new Option(name,locale);
   option.lang='und';
   select.add(option);
  }else option.textContent=name;
  changeLanguage(locale);
 }catch{
  if(attempt===revision)error={};
 }finally{
  choose.disabled=false;
  relabel();
 }
});
restore.addEventListener('click',()=>{
 if(!option)return;
 revision++;
 const value=previousLocale;
 discard();
 changeLanguage(value);
 choose.focus();
});
relabel();
})();
