import woods from '../data/woods-pricing.json';
import {creations,estimateCreation} from './prix-creation.js';
const $=id=>document.getElementById(id);
const form=$('creation-form');
if(form){
 const species=$('creation-wood'), finish=$('creation-finish'), accessory=$('creation-accessories'), qty=$('creation-qty');
 const dims=['creation-length','creation-width','creation-thick'].map($);
 const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n);
 const num=n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n);
 const ids={'Bouleau':0,'Châtaignier':1,'Chêne d’Amérique (type à confirmer)':2,'Chêne de pays':3,'Hêtre':4,'Merisier':5,'Peuplier':6,'Douglas':7};
 const atlas=new Image();atlas.onload=()=>refresh();atlas.src='/configurateur/veinages-atelier.webp';
 const canvas=$('creation-drawing'),c=canvas.getContext('2d'),g=$('creation-grain').getContext('2d');
 let latest=null;
 const kind=()=>form.querySelector('input[name=kind]:checked').value;
 function syncType(reset){
   const t=creations[kind()];
   $('creation-title').textContent=t.label;$('creation-photo').src=t.photo;$('creation-photo').alt='Exemple de réalisation : '+t.label.toLowerCase();
   if(reset){dims.forEach((el,i)=>el.value=String(t.defaults[i]));accessory.checked=true}
   for(const opt of species.options){opt.disabled=!!t.wood&&!t.wood.includes(opt.value);opt.hidden=opt.disabled}
   if(species.selectedOptions[0].disabled)species.value='Chêne de pays';
   finish.options[2].disabled=!!t.wood;finish.options[2].hidden=!!t.wood;
   if(finish.selectedOptions[0].disabled)finish.value='Huilé';
   $('accessory-row').hidden=!t.accessory;
   $('accessory-label').textContent=t.accessoryLabel+' · + '+money(t.accessory)+' / pièce';
   $('line-accessory-row').hidden=!t.accessory;
   $('line-accessory-label').textContent=t.accessoryLabel;
   $('usage-note').textContent=t.wood?'Essence et finition adaptées au contact alimentaire à confirmer ensemble. Vernis non proposé pour cet usage.':'Le choix des accessoires, la finition et leur adaptation à l’usage sont confirmés sur devis.';
 }
 function path(ctx,points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
 function fill(points,color){path(c,points);c.fillStyle=color;c.fill()}
 function draw(model,wood){
   const {length:L,width:D,thickness:T,kind,accessories,finish}=model;
   const i=Object.hasOwn(ids,wood.name)?ids[wood.name]:undefined,ready=i!==undefined&&atlas.complete&&atlas.naturalWidth===1920;
   g.fillStyle=wood.color;g.fillRect(0,0,160,80);
   if(ready){g.drawImage(atlas,i%4*480,Math.floor(i/4)*240,480,240,0,0,160,80)}
   $('grain-note').textContent=ready?'Veinage réel de l’atelier · rendu indicatif':'Teinte indicative · veinage à confirmer';
   c.clearRect(0,0,700,440);
   const scl=Math.min(480/(L+D*.45),210/(D*.54+T/10));
   const u=L*scl,v=D*scl*.45,h=D*scl*.54,t=T/10*scl;
   const x=(700-u-v)/2,y=155-h/2+(kind==='lit'&&accessories?-24:8);
   const A=[x+v,y],B=[x+u+v,y],C=[x+u,y+h],E=[x,y+h],d=p=>[p[0],p[1]+t];
   c.save();c.shadowColor='#74644e55';c.shadowBlur=24;fill([[x-12,y+h+t+14],[x+u+24,y+h+t+14],[x+u+v+14,y+t+36],[x+v-12,y+t+36]],'#b2a38c55');c.restore();
   if(kind==='lit'&&accessories){for(const p of [A,B,E,C]){c.beginPath();c.strokeStyle='#35383a';c.lineWidth=10;c.lineCap='round';c.moveTo(p[0],p[1]+t-4);c.lineTo(p[0],p[1]+t+60);c.stroke()}}
   fill([E,C,d(C),d(E)],'#946b41');fill([B,C,d(C),d(B)],'#765436');
   path(c,[A,B,C,E]);c.save();c.clip();c.fillStyle=wood.color;c.fillRect(x,y,u+v,h);
   if(ready){c.translate(A[0],A[1]);c.transform(u/160,0,-v/80,h/80,0,0);if(finish!=='Poncé sans traitement')c.filter='brightness(.94) saturate(1.05)';c.drawImage(g.canvas,0,0);c.filter='none'}
   c.restore();path(c,[A,B,C,E]);c.strokeStyle='#7c613e';c.lineWidth=1.5;c.stroke();
   if(kind==='service'&&accessories){for(const f of [.08,.92]){const xx=A[0]+u*f-v*.24,yy=y+h*.24;c.strokeStyle='#2e3031';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(xx,yy);c.lineTo(xx,yy-14);c.lineTo(xx-v*.52,yy+h*.52-14);c.lineTo(xx-v*.52,yy+h*.52);c.stroke()}}
   c.font='600 19px system-ui';c.fillStyle='#504b40';c.textAlign='center';c.fillText(num(L)+' × '+num(D)+' cm',350,380);c.font='15px system-ui';c.fillText('Épaisseur '+num(T)+' mm'+(kind==='lit'&&accessories?' · 4 pieds':kind==='service'&&accessories?' · 2 poignées':''),350,408);
 }
 function refresh(){
   const w=woods.find(w=>w.name===species.value);
   $('creation-species').textContent=species.value;
   const [length,width,thickness]=dims.map(el=>el.valueAsNumber);
   const input={kind:kind(),name:w.name,rates:w.rates,length,width,thickness,finish:finish.value,accessories:accessory.checked&&!$('accessory-row').hidden,quantity:qty.valueAsNumber};
   try{
     if(!form.checkValidity())throw new RangeError();
     const e=estimateCreation(input);latest={...input,estimate:e};
     $('creation-total').textContent=money(e.total);
     $('line-base').textContent=money(e.custom);$('line-finish').textContent=money(e.finishing);$('line-accessory').textContent=money(e.accessory);$('line-unit').textContent=money(e.unit);
     $('creation-error').hidden=true;$('creation-quote').disabled=false;
     draw(input,w);
   }catch{
     latest=null;for(const id of ['creation-total','line-base','line-finish','line-accessory','line-unit'])$(id).textContent='—';
     $('creation-error').textContent='Vérifiez les dimensions, l’essence, la finition et la quantité. Pour une pièce hors format, demandez un devis personnalisé.';
     $('creation-error').hidden=false;$('creation-quote').disabled=true;c.clearRect(0,0,700,440);
   }
 }
 const preselected=new URLSearchParams(location.search).get('modele');
 if(Object.hasOwn(creations,preselected)){form.querySelector('input[value="'+preselected+'"]').checked=true;}
 syncType(true);refresh();
 form.addEventListener('change',e=>{if(e.target.name==='kind')syncType(true);refresh()});
 form.addEventListener('input',e=>{if(e.target.name!=='kind')refresh()});
 form.addEventListener('submit',e=>{
   e.preventDefault();if(!latest)return;
   const m=latest,q=new URLSearchParams({configuration:'creation',modele:m.kind,essence:m.name,longueur:String(m.length),largeur:String(m.width),epaisseur:String(m.thickness),finition:m.finish,accessoires:m.accessories?creations[m.kind].accessoryLabel:'Sans accessoire',quantite:String(m.quantity),estimation:money(m.estimate.total)});
   location.href='/furnitures/?'+q.toString()+'#demande-de-devis';
 });
}
