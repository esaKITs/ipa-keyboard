/* IPA mark positions and advisory checks. Software: LICENSE-MIT.txt.
 * Unicode 17 §7.9; IPA chart; L2/24-080. extIPA is outside this app's scope.
 * Position variants use real Unicode characters; arbitrary display offsets do not.
 */
(()=>{
'use strict';
const pairs=[[0x325,0x30a],[0x32a,0x346],[0x339,0x357],[0x31c,0x351],
 [0x31f,0x1ac8],[0x329,0x30d],[0x32f,0x311],[0x31d,0x1df5],[0x31e,0x1adb],
 [0x318,0x1ae0],[0x319,0x1ae1],[0x320,0x1ae2],[0x33a,0x1ae3],
 [0x33b,0x1ae4],[0x33c,0x1ae5],[0x32e,0x306],[0x35c,0x361]];
const meanings=[[0x324,0x308],[0x330,0x303],[0x32c,0x30c],[0x2cc,0x2c8]];
const variants=new Map(),changed=new Map();
for(const pair of pairs)for(const cp of pair)variants.set(String.fromCodePoint(cp),pair.map(n=>String.fromCodePoint(n)));
for(const pair of meanings)for(const cp of pair)changed.set(String.fromCodePoint(cp),pair.map(n=>String.fromCodePoint(n)));
const shoulders=new Set([... 'ʰʷʲˠˤⁿˡʼ']);
const side=new Set(['˞','\u0334']);
const ties=new Set(['\u035c','\u0361']);
const separators=new Set([... 'ˈˌːˑ|‖.‿˥˦˧˨˩ꜜꜛ↗↘']);
const messages=Object.freeze({
 meaning:'別の意味になります。',unsupported:'そのような使用は想定されていません。',
 copy:'この位置の変更は画面内のみ有効です。Wordなどに貼り付けると、本来の位置に戻ります。',
 duplicate:'同じ補助記号が重複しています。意図した指定か確認してください。',
 conflict:'相反する補助記号が付いています。同じ音への指定か確認してください。',
 tieDuplicate:'同じ2文字に連結記号が重複しています。',
 tieBase:'連結する文字が足りません。',base:'補助記号を付ける文字がありません。'
});
const combining=c=>/\p{M}/u.test(c)||(/[\u1ab0-\u1aff\u1dc0-\u1dff]/u.test(c));
const movable=c=>combining(c)||shoulders.has(c)||side.has(c);
const applicable=text=>[...text].some(c=>movable(c)||changed.has(c));
const native=c=>variants.has(c)?(c===variants.get(c)[0]?'below':'above'):
 changed.has(c)?(c===changed.get(c)[0]?'below':'above'):
 shoulders.has(c)?'shoulder':side.has(c)?'side':combining(c)?'above':'inline';
const canonical=c=>variants.get(c)?.[0]||c;
function resolve(text,position='auto'){
 const notes=[],display=[];let value='';
 const note=key=>{if(!notes.includes(key))notes.push(key);};
 for(const c of text){let next=c;
  if(position==='above'||position==='below'){
   const pair=variants.get(c)||changed.get(c);
   if(pair){next=pair[position==='above'?1:0];if(changed.has(c)&&next!==c)note('meaning');}
   else if(movable(c)&&native(c)!==position){
    display.push({offset:value.length,char:c,position});note('unsupported');note('copy');
   }
  }
  value+=next;
 }
 return {text:value,display,notes,applicable:applicable(text)};
}
// NFD is for comparison only. Keep UTF-16 offsets into the untouched source text.
function tokens(text){let offset=0;const result=[];
 for(const c of text){for(const n of c.normalize('NFD'))result.push({char:n,start:offset,end:offset+c.length});offset+=c.length;}
 return result;
}
const opposites=new Map([['\u0325','\u032c'],['\u031f','\u0320'],['\u031d','\u031e'],
 ['\u0318','\u0319'],['\u0339','\u031c'],['\u0329','\u032f']].flatMap(([a,b])=>[[a,b],[b,a]]));
function check(text,start=0,end=text.length){
 const ts=tokens(text),groups=[],orphan=[],links=new Map(),notes=[];let current=null,boundary=0,stress=[];
 const touched=t=>t.start<end&&t.end>start;
 const add=key=>{if(!notes.includes(key))notes.push(key);};
 for(let i=0;i<ts.length;i++){
  const t=ts[i],c=t.char;
  if(ties.has(c)){
   let j=i+1;while(j<ts.length&&movable(ts[j].char))j++;
   const right=ts[j];
   const validRight=right&&!separators.has(right.char)&&/[\p{L}\p{N}]/u.test(right.char);
   if(!current||!validRight){
    if(touched(t))add('tieBase');
   }
   const key=(current?current.start:'empty'+boundary)+':'+(validRight?right.start:'pending');
   const list=links.get(key)||[];list.push(t);links.set(key,list);
  }else if(movable(c)){
   if(current)current.marks.push(t);else orphan.push(t);
  }else if(c==='ˈ'||c==='ˌ'){stress.push(t);current=null;}
  else if(separators.has(c)||!/[\p{L}\p{N}]/u.test(c)){current=null;boundary=t.end;stress=[];}
  else{
   if(stress.length>1&&stress.some(touched))add(new Set(stress.map(t=>t.char)).size>1?'conflict':'duplicate');
   stress=[];current={start:t.start,base:t,marks:[]};groups.push(current);
  }
 }
 for(const g of groups){
  if(!touched(g.base)&&!g.marks.some(touched))continue;
  const seen=new Set();
  for(const t of g.marks){const c=canonical(t.char);
   if(seen.has(opposites.get(c)))add('conflict');
   if(seen.has(c))add('duplicate');seen.add(c);
  }
 }
 for(const list of links.values())if(list.length>1&&list.some(touched))add('tieDuplicate');
 if(orphan.some(t=>touched(t)&&combining(t.char)))add('base');
 return notes;
}
function preview(text){
 if([...text].length!==1)return text;
 if(ties.has(text))return '◌'+text+'◌';
 if(combining(text)||shoulders.has(text)||side.has(text))return '◌'+text;
 if(text==='ˈ'||text==='ˌ')return text+'◌';
 return text;
}
globalThis.esaIPAMarks=Object.freeze({pairs,meanings,messages,resolve,check,preview,combining,movable,applicable,native,canonical});
})();
