import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {creations,estimateCreation} from '../src/scripts/prix-creation.js';
const woods=JSON.parse(readFileSync(new URL('../src/data/woods-pricing.json',import.meta.url),'utf8'));
const oak=woods.find(w=>w.name==='Chêne de pays');
const base={...oak,length:60,width:35,thickness:20,finish:'Poncé sans traitement'};
test('approved accessories, minimum, and custom quote examples',()=>{
 const bed=estimateCreation({...base,kind:'lit'});
 assert.equal(bed.total,80);assert.equal(bed.accessory,15);
 assert.equal(estimateCreation({...base,kind:'lit',accessories:false}).total,65);
 const service=estimateCreation({...base,kind:'service',length:45,width:25});
 assert.equal(service.total,35);assert.equal(service.accessory,5);
 assert.equal(estimateCreation({...base,kind:'service',length:45,width:25,finish:'Verni'}).total,40.63);
 assert.equal(estimateCreation({...base,kind:'lit',quantity:3}).total,240);
});
test('all supported species, products, sizes, finishes, quantity and accessory combinations',()=>{
 let count=0;
 for(const [kind,t] of Object.entries(creations))for(const w of woods.filter(w=>!t.wood||t.wood.includes(w.name)))for(const [length,width,thickness] of [[10,8,10],[35,25,20],[45,25,20],[60,35,20],[120,60,80]])for(const quantity of [1,3,20])for(const accessories of [true,false]){
  const p={...w,kind,length,width,thickness,quantity,accessories};
  const dry=estimateCreation({...p,finish:'Poncé sans traitement'});
  const oiled=estimateCreation({...p,finish:'Huilé'});
  assert.ok(dry.custom>=t.minimum);assert.ok(dry.custom>=dry.wood);
  assert.equal(dry.accessory,accessories?t.accessory:0);assert.ok(oiled.unit>dry.unit);
  assert.equal(dry.total,Math.round(dry.unit*quantity*100)/100);
  if(!t.wood){const varnish=estimateCreation({...p,finish:'Verni'});assert.equal(varnish.total,oiled.total);assert.ok(varnish.unit>dry.unit);count++;}
  count+=2;
 }
 assert.equal(count,2880);
});
test('reject invalid or unsafe-to-assume variants',()=>{
 for(const patch of [{quantity:0},{quantity:21},{quantity:1.5},{length:0},{width:61},{thickness:NaN},{kind:'other'},{kind:'decoupe',finish:'Verni'},{kind:'apero',...woods.find(w=>w.name==='If')}])assert.throws(()=>estimateCreation({...base,kind:'service',...patch}));
});
