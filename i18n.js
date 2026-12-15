(function(){
'use strict';
const url=new URL('translations.csv',document.currentScript.src).href;
try{if(parent!==window&&parent.esaI18n?.url===url){window.esaI18n=parent.esaI18n;return;}}catch(e){}
let records=[],failed=false,imported=new Map();const maps=new Map();
const langs={ja:'ja',en:'en',fa:'fa','pt-BR':'pt_BR','ja-osaka':'ja_osaka'};
const ipaExamples={
 tr0046:['sʼ'],tr0053:['ʃ','x'],tr0083:['e̝','ɹ̝'],tr0086:['e̞','β̞'],tr0091:['ŋ̊']
};
const sharedChartTranslations={tr0053:'tr0184',tr0091:'tr0185'};
const templateTokens={
 position:'位置',symbol:'記号',sourceLink:'資料リンク',originalLink:'原作リンク',
 licenseLink:'ライセンスリンク',languageName:'言語名',itemId:'項目ID'
};
const fixedNames=['Doulos SIL','Andika','Noto Sans JP','IPA Keyboard','esaKITs','Tetsuya Esaki',
 'T. Esaki','University of Yamanashi','Weston Ruter','MIT License','CC BY-SA 4.0','.xlsx'];
function parse(text){
 const rows=[];let row=[],cell='',quoted=false;
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}
  else if(c==='"')quoted=true;
  else if(c===','){row.push(cell);cell='';}
  else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}
  else cell+=c;
 }
 if(quoted)throw Error('Unclosed CSV quotation');
 if(row.length||cell){row.push(cell.replace(/\r$/,''));rows.push(row);}
 const headers=rows.shift()||[];
 for(const h of ['id','scope','ja','en','fa','pt_BR','ja_osaka'])if(!headers.includes(h))throw Error('Missing translation column '+h);
 const ids=new Set(),keys=new Set();return rows.filter(r=>r.some(Boolean)).map(r=>{
  if(r.length!==headers.length)throw Error('Invalid translation row width');
  const value=Object.fromEntries(headers.map((h,i)=>[h,r[i]]));
  if(!value.id||!value.ja||ids.has(value.id))throw Error('Invalid translation id');ids.add(value.id);
  for(const scope of value.scope.split(/\s+/)){if(!['ui','chart','panel'].includes(scope))throw Error('Invalid translation scope');const key=scope+'\n'+value.ja.trim();if(keys.has(key))throw Error('Duplicate translation key');keys.add(key);}
  return Object.freeze(value);
 });
}
function rows(scope){return records.filter(r=>r.scope.split(/\s+/).includes(scope));}
function isCustom(locale){return imported.has(locale);}
function hasLocale(locale){return Object.hasOwn(langs,locale)||isCustom(locale);}
// Protect credit records, not every sentence that mentions the brand.
const fixedCreditIds=new Set(['tr0187','tr0215']);
function isFixedCredit(row){return fixedCreditIds.has(row.id);}
function value(row,locale){
 if(!row)return '';
 const custom=imported.get(locale);
 if(!custom)return row[langs[locale]||'ja'];
 if(isFixedCredit(row))return row.en||row.ja;
 const exact=custom.entries.get(row.id);
 if(exact)return exact;
 const shared=custom.entries.get(sharedChartTranslations[row.id]);
 if(shared)return shared.replace(/\{([^{}]+)\}/g,(token,key)=>ipaExamples[row.id].includes(key)?key:token);
 return row.en||row.ja;
}
function t(ja,locale='ja',scope='ui'){
 if(!maps.has(scope))maps.set(scope,new Map(rows(scope).map(r=>[r.ja.trim(),r])));
 return value(maps.get(scope).get(ja.trim()),locale)||ja;
}
const ready=fetch(url).then(r=>{if(!r.ok)throw Error('Translation download failed');return r.text();}).then(text=>{
 records=Object.freeze(parse(text));maps.clear();return records;
}).catch(error=>{failed=true;console.warn('Translations unavailable; Japanese display retained.',error);return records;});
function isRtl(locale){return locale==='fa'||imported.get(locale)?.rtl===true;}
function setCustomTranslations(languages){
 const byId=new Map(records.map(record=>[record.id,record]));
 const next=new Map();
 const tokens=text=>[...text.matchAll(/\{([^{}]+)\}/g)].map(match=>match[1]).sort().join('\n');
 for(const language of languages){
  const entries=new Map();
  for(const [id,text] of language.entries){
   const record=byId.get(id);
   if(!record||isFixedCredit(record)||entries.has(id))return {name:language.name,id};
   const source=record.en||record.ja;
   const examples=ipaExamples[id]||[];
   const expected=examples.reduce((text,symbol)=>text.replace(symbol,()=>`{${symbol}}`),source);
   const translated=text.replace(/\{([^{}]+)\}/g,(token,key)=>
    Object.hasOwn(templateTokens,key)?`{${templateTokens[key]}}`:token);
   if(tokens(expected)!==tokens(translated)||
      (expected.match(/[{}]/g)||[]).length!==(translated.match(/[{}]/g)||[]).length||
      fixedNames.some(name=>source.includes(name)&&!translated.includes(name))){
    return {name:language.name,id};
   }
   const display=translated.replace(/\{([^{}]+)\}/g,(token,key)=>examples.includes(key)?key:token);
   entries.set(id,display);
  }
  next.set(language.locale,{entries,rtl:language.rtl});
 }
 imported=next;
 return null;
}
window.esaI18n=Object.freeze({url,ready,rows,t,value,hasLocale,isCustom,isRtl,setCustomTranslations,get failed(){return failed;}});
})();
