const assert=require('node:assert/strict');
require('../ipa-marks.js');
const m=globalThis.esaIPAMarks;
assert.equal(m.pairs.length,17);
for(const [lo,up]of m.pairs){
 for(const input of[lo,up])for(const [position,expected]of[['above',up],['below',lo]]){
  const r=m.resolve(String.fromCodePoint(input),position);
  assert.equal(r.text,String.fromCodePoint(expected));assert.deepEqual(r.notes,[]);assert.deepEqual(r.display,[]);
 }
 const lower=String.fromCodePoint(lo),upper=String.fromCodePoint(up);
 if(lo!==0x35c)assert(m.check('n'+lower+'\u033d'+upper).includes('duplicate'),'same-meaning forms share one function');
}
for(const [lo,up]of m.meanings)for(const [input,pos,expected]of[[lo,'above',up],[up,'below',lo]]){
 const r=m.resolve(String.fromCodePoint(input),pos);assert.equal(r.text,String.fromCodePoint(expected));assert.deepEqual(r.notes,['meaning']);assert.deepEqual(r.display,[]);
}
for(const c of[...'ʰʷʲˠˤⁿˡʼ˞','\u0334'])for(const pos of['above','below']){
 const r=m.resolve(c,pos);assert.equal(r.text,c);assert.deepEqual(r.notes,['unsupported','copy']);assert.equal(r.display[0].position,pos);
}
assert.deepEqual(m.resolve('\u033d','above').notes,[]);assert.deepEqual(m.resolve('\u033d','below').notes,['unsupported','copy']);
assert.equal(m.resolve('t\u035cs','above').text,'t\u0361s');
assert.equal(m.resolve('k\u0361p','below').text,'k\u035cp');
assert(m.check('n\u0325\u031f\u0325').includes('duplicate'));
assert(m.check('a\u0303\u0303').includes('duplicate'));
assert(m.check('ã\u0303').includes('duplicate'),'NFC and NFD marks compare equally without rewriting input');
assert(!m.check('n\u0325 n\u0325').includes('duplicate'));
for(const [a,b]of[[0x325,0x32c],[0x31f,0x320],[0x31d,0x31e],[0x318,0x319],[0x339,0x31c],[0x329,0x32f]]){
 const aa=String.fromCodePoint(a),bb=String.fromCodePoint(b);
 for(const text of['t'+aa+'\u033d'+bb,'t'+bb+'\u033d'+aa])assert(m.check(text).includes('conflict'));
}
assert(m.check('t\u035c\u0361s').includes('tieDuplicate'));
assert(m.check('t\u035c\u035c').includes('tieDuplicate'),'repeated incomplete tie also warns');
assert(m.check('\u035c\u035c').includes('tieDuplicate'));
assert.deepEqual(m.check('t\u035cst\u035cs'),[]);
assert.deepEqual(m.check('t\u0361s\u0361k'),[],'different junctions are not duplicates');
assert(m.check('\u035c').includes('tieBase'));assert(m.check('t\u0361').includes('tieBase'));assert(m.check('\u031f').includes('base'));
assert(m.check('ˈˈta').includes('duplicate'));assert(m.check('ˈˌta').includes('conflict'));assert.deepEqual(m.check('ˈtaˌka'),[]);
assert.deepEqual(m.check('˥˥ːː'),[],'tone letters and length repetitions are not automatically forbidden');
assert.equal(m.preview('\u035c'),'◌\u035c◌');assert.equal(m.preview('ʰ'),'◌ʰ');assert.equal(m.preview('t\u035cs'),'t\u035cs');
console.log('PASS MARK POSITIONS: 17 Unicode pairs, meaning changes, shoulder/side offsets, NFC, cluster-level duplicates and conflicts, tie endpoints and preview anchors');
