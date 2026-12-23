import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {estimatePlateau} from '../src/scripts/prix-plateau.js';
const source=readFileSync(new URL('../src/pages/calculateur.astro',import.meta.url),'utf8');
const woods=JSON.parse(source.match(/const woods = (\[[\s\S]*?\]);\nconst initial/)[1]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
test('twelve woods × five preparation stages × eight sets of dimensions × two treatment settings',()=>{
 const sizes=[[180,90,40],[200,50,27],[400,20,20],[500,20,20],[200,60,40],[60,35,25],[45,30,20],[310,150,60]];
 assert.equal(woods.length,12);
 for(const {name,rates} of woods)for(const [length,width,thickness] of sizes){
   let last=[0,0];let base={name,rates,length,width,thickness};
   const area=length*width/10000, volume=area*thickness/1000;
   assert.ok(rates[0][0]>=600&&rates[1][0]>=950&&rates[2][0]>=1900);
   for(let finish=0;finish<5;finish++){
     const a=estimatePlateau({...base,finish}),b=estimatePlateau({...base,finish,treated:true});
     close(a.area,area);close(a.volume,volume);assert.ok(a.amounts[0]<=a.amounts[1]);
     assert.ok(a.amounts[0]>=last[0]&&a.amounts[1]>=last[1],name+' '+finish+' prix décroissant');
     if(finish<3){close(a.amounts[0],rates[finish][0]*volume);close(a.amounts[1],rates[finish][1]*volume);}
     if(finish===4){close(a.amounts[0]-last[0],50*area);close(b.amounts[0],a.amounts[0]);assert.ok(a.amounts[0]>last[0]);close(a.varnish,50*area);}
     else{close(b.amounts[0]-a.amounts[0],50*area);close(b.treatment,50*area);}
     last=a.amounts;
   }
 }
});
test('client Douglas 26 board 4m and 9 board 5m',()=>{
 const w=woods.find(w=>w.name==='Douglas');const p=l=>estimatePlateau({...w,length:l,width:20,thickness:20,finish:2}).amounts[0];
 close(p(400),30.4);close(p(500),38);close(26*p(400)+9*p(500),1132.4);
});
test('both oaks share the approved sanded rate and add varnish on useful surface',()=>{
 for(const w of woods.filter(w=>w.name.startsWith('Chêne'))){
   const b={...w,length:200,width:60,thickness:40};
   close(estimatePlateau({...b,finish:3}).amounts[0],576);
   close(estimatePlateau({...b,finish:3,treated:true}).amounts[0],636);
   close(estimatePlateau({...b,finish:4,treated:true}).amounts[0],636);
 }
});
test('rejects invalid dimensions',()=>assert.throws(()=>estimatePlateau({name:'Douglas',rates:[],length:0,width:50,thickness:20,finish:2})));

