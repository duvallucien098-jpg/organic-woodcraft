/* Organic Woodcraft — real-time, dependency-free 3D projection of a configurable rectangular slab. */
import {estimatePlateau} from './prix-plateau.js';
const qs = id => document.getElementById(id);
const form=qs('plateau-calculator');
if(form) {
 const canvas=qs('model'), ctx=canvas.getContext('2d',{alpha:true}), swatch=qs('wood-swatch'), swctx=swatch.getContext('2d'), mini=qs('mini-swatch'), minictx=mini.getContext('2d');
 const ess=qs('essence'), stage=qs('stade'), tr=qs('traitement'), rotation=qs('rotation');
 const room=qs('scene'), roomBtn=qs('view-room'), plateBtn=qs('view-plate');
 const dimensions=['longueur','largeur','epaisseur'].map(qs);
 const formats={money:new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}),num:new Intl.NumberFormat('fr-FR',{maximumFractionDigits:6})};
 const labels=['Frais scié','Brut sec','Raboté','Poncé','Verni'];
 const descriptions=['Bois fraîchement scié, non sec.','Bois sec, brut de sciage.','Bois dégauchi et raboté, non poncé.','Surface poncée, sans vernis.','Surface poncée avec vernis compris (+ 50 €/m²).'];
 let requestedMode='room', lastTextureKey='', texture=null, renderFrame=0, latest=null;
 const W=1200,H=900;
 const realGrainIds={'Bouleau':0,'Châtaignier':1,'Chêne d’Amérique (type à confirmer)':2,'Chêne de pays':3,'Hêtre':4,'Merisier':5,'Peuplier':6,'Douglas':7};
 const atlas=new Image();atlas.onload=()=>{lastTextureKey='';refresh()};atlas.src='/configurateur/veinages-atelier.webp';
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const money=n=>formats.money.format(n);
 const num=n=>formats.num.format(n);
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const rgbString=(c,k=1)=>'rgb('+c.map(v=>Math.round(clamp(v*k,0,255))).join(',')+')';
 function seeded(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
 const hash=s=>Array.from(s).reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,1234);
 // Natural colour swatch rendered from procedural wood grain, not a purported photo.
 function makeTexture(name,color,finish){
   const t=document.createElement('canvas');t.width=768;t.height=384;
   const tc=t.getContext('2d'), r=seeded(hash(name)), base=rgb(color);
   const textureIndex=realGrainIds[name];
   if(textureIndex!==undefined&&atlas.complete&&atlas.naturalWidth===1920){
     tc.filter=['brightness(1.06) saturate(.80)','brightness(1.04) saturate(.90)','brightness(1.02)','brightness(1.03)','brightness(.94) saturate(1.06)'][finish]||'none';
     tc.drawImage(atlas,(textureIndex%4)*480,Math.floor(textureIndex/4)*240,480,240,0,0,t.width,t.height);
     tc.filter='none';return t;
   }
   const multiplier=[.98,1.02,1.03,1.05,.94][finish]??1;
   const b=base.map(v=>v*multiplier);const grad=tc.createLinearGradient(0,0,0,t.height);
   for(let i=0;i<=12;i++) grad.addColorStop(i/12,rgbString(b,.94+r()*.13));
   tc.fillStyle=grad;tc.fillRect(0,0,t.width,t.height);
   // Subtle plank-to-plank colour differences and lengthwise figure, with no fabricated photo attribution.
   for(let j=0;j<7;j++){
     let y=j*t.height/7;tc.fillStyle=rgbString(b,.91+r()*.2);tc.globalAlpha=.16;tc.fillRect(0,y,t.width,t.height/7);tc.globalAlpha=1;
     if(j){tc.strokeStyle='rgba(62,37,18,.10)';tc.beginPath();tc.moveTo(0,y);tc.lineTo(t.width,y+1);tc.stroke();}
   }
   for(let i=0;i<420;i++){
     let y=r()*t.height, amp=1+r()*7, freq=.005+r()*.015, phase=r()*9;
     tc.lineWidth=.25+r()*1.7;tc.strokeStyle=r()<.2?'rgba(246,219,168,'+(.03+r()*.14)+')':'rgba(59,33,16,'+(.028+r()*.15)+')';
     tc.beginPath(); for(let x=0;x<=t.width;x+=12){let yy=y+Math.sin(x*freq+phase)*amp+Math.sin(x*.023+phase*2)*amp*.3; if(x===0)tc.moveTo(x,yy);else tc.lineTo(x,yy)}tc.stroke();
   }
   const knots= /Douglas|If|Chêne|Châtaignier/.test(name)?2:1;
   for(let j=0;j<knots;j++){const x=120+r()*520,y=35+r()*300;
     for(let i=1;i<12;i++){
       tc.strokeStyle='rgba(70,36,14,'+(.13-i*.008)+')';tc.lineWidth=.7;tc.beginPath();tc.ellipse(x,y,i*(5.2+r()),i*1.15,.036*(r()-.5),0,Math.PI*2);tc.stroke();
     }
     tc.fillStyle='rgba(56,24,8,.13)';tc.beginPath();tc.ellipse(x,y,5,2,0,0,Math.PI*2);tc.fill();
   }
   if(finish<2){for(let i=0;i<100;i++){tc.fillStyle='rgba(255,249,221,.06)';tc.fillRect(r()*t.width,r()*t.height,3+r()*20,.8)}}
   return t;
 }
 const vec=(a,b)=>a.map((v,i)=>v-b[i]); const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
 const unit=a=>{let l=Math.hypot(...a);return a.map(v=>v/l)};
 function camera(mode){
   const pos=mode==='room'?[0,1.48,3.38]:[0,2.38,3.6], target=mode==='room'?[0,.73,0]:[0,.13,0];
   const forward=unit(vec(target,pos)), right=[1,0,0], up=[0,-forward[2],forward[1]], focal=mode==='room'?1110:890;
   return {pos,project(v){const d=vec(v,pos);const z=dot(d,forward);return [W/2+dot(d,right)*focal/z,H*.49-dot(d,up)*focal/z,z]}};
 }
 function polygon(c,points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();}
 function triangle(c,img,s0,s1,s2,d0,d1,d2){
   const x0=s0[0],y0=s0[1],x1=s1[0],y1=s1[1],x2=s2[0],y2=s2[1];
   const det=x0*(y1-y2)+x1*(y2-y0)+x2*(y0-y1);if(Math.abs(det)<.001)return;
   const coeff=(v0,v1,v2)=>[(v0*(y1-y2)+v1*(y2-y0)+v2*(y0-y1))/det,(v0*(x2-x1)+v1*(x0-x2)+v2*(x1-x0))/det,(v0*(x1*y2-x2*y1)+v1*(x2*y0-x0*y2)+v2*(x0*y1-x1*y0))/det];
   const [a,cx,e]=coeff(d0[0],d1[0],d2[0]),[b,d,f]=coeff(d0[1],d1[1],d2[1]);
   c.save();polygon(c,[d0,d1,d2]);c.clip();c.transform(a,b,cx,d,e,f);c.drawImage(img,0,0);c.restore();
 }
 function topTexture(c,face,project,tex){
   // Perspective-correct approximation: subdivide the real 3D surface and map two textured triangles per cell.
   const [a,b,d,e]=face.vertices, tw=tex.width,th=tex.height, NX=14,NY=7;
   const lerp=(u,v)=>a.map((x,i)=>(1-u)*(1-v)*x+u*(1-v)*b[i]+u*v*d[i]+(1-u)*v*e[i]);
   c.save();polygon(c,face.points);c.clip();c.fillStyle=c.createPattern(tex,'repeat');c.fillRect(0,0,W,H);
   for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){
     const u=i/NX,v=j/NY,u2=(i+1)/NX,v2=(j+1)/NY;
     const a0=[u*tw,v*th],a1=[u2*tw,v*th],a2=[u2*tw,v2*th],a3=[u*tw,v2*th];
     const b0=project(lerp(u,v)),b1=project(lerp(u2,v)),b2=project(lerp(u2,v2)),b3=project(lerp(u,v2));
     triangle(c,tex,a0,a1,a2,b0,b1,b2);triangle(c,tex,a0,a2,a3,b0,b2,b3);
   }c.restore();
 }
 function dimLine(c,p1,p2,txt){
   c.save();c.lineWidth=1.5;c.strokeStyle='#776e60';c.fillStyle='#645d51';c.setLineDash([5,4]);c.beginPath();c.moveTo(p1[0],p1[1]);c.lineTo(p2[0],p2[1]);c.stroke();c.setLineDash([]);
   for(const p of [p1,p2]){c.beginPath();c.arc(p[0],p[1],3,0,Math.PI*2);c.fill();}
   const x=(p1[0]+p2[0])/2,y=(p1[1]+p2[1])/2;c.font='600 23px system-ui';c.textAlign='center';c.textBaseline='middle';const w=c.measureText(txt).width+18;c.fillStyle='#fbf8ef';c.fillRect(x-w/2,y-14,w,28);c.fillStyle='#463f32';c.fillText(txt,x,y);c.restore();
 }
 function render(model){
   if(!ctx||!model||!texture)return;
   ctx.clearRect(0,0,W,H);
   const {length,width,thickness,color,finish,mode}=model;
   const l=length/100,w=width/100,t=thickness/1000;
   const scale=mode==='plate'?2.9/Math.max(l,w*1.35,t*3,.20):1;
   const L=l*scale,D=w*scale,T=t*scale;
   const angle=Number(rotation.value)*Math.PI/180, ca=Math.cos(angle),sa=Math.sin(angle);
   const rotate=(p)=>[p[0]*ca+p[2]*sa,p[1],-p[0]*sa+p[2]*ca];
   const shiftZ=mode==='room'?Math.min(0,.84-(Math.abs(sa)*L/2+Math.abs(ca)*D/2)):0;
   const place=p=>{const v=rotate(p);v[2]+=shiftZ;return v};
   const cam=camera(mode), project=cam.project, faces=[];
   const top=mode==='room'?.75:Math.max(T/2,.11)+T/2, bottom=top-T;
   const base=rgb(color).map(x=>x*([.98,1.02,1.03,1.05,.94][finish]||1));
   function box(x0,y0,z0,x1,y1,z1,material){
     const data=[
       {n:[0,1,0],f:'top',v:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]},
       {n:[0,-1,0],f:'bottom',v:[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]},
       {n:[0,0,1],f:'front',v:[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]},
       {n:[0,0,-1],f:'back',v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]]},
       {n:[1,0,0],f:'right',v:[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]]},
       {n:[-1,0,0],f:'left',v:[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]}];
     for(const face of data) addFace(face.v,face.n,face.f,material);
   }
   function addFace(localVertices,norm,kind,material){
     const vertices=localVertices.map(place),n=rotate(norm),center=vertices[0].map((_,i)=>vertices.reduce((v,p)=>v+p[i],0)/4);
     if(dot(n,vec(cam.pos,center))<=0)return;
     const points=vertices.map(project);if(points.some(p=>p[2]<=.1))return;
     faces.push({vertices,points,material,kind,normal:n,depth:points.reduce((s,p)=>s+p[2],0)/4});
   }
   // Rectangular steel tube along a 3D segment in the upright yz support plane.
   function metalTube(x,p,q,halfX,halfW){
     const [y0,z0]=p,[y1,z1]=q,dy=y1-y0,dz=z1-z0,mag=Math.hypot(dy,dz);
     if(mag<.001)return;
     const uy=-dz/mag*halfW,uz=dy/mag*halfW;
     const corners=[
       [x-halfX,y0+uy,z0+uz],[x+halfX,y0+uy,z0+uz],[x+halfX,y0-uy,z0-uz],[x-halfX,y0-uy,z0-uz],
       [x-halfX,y1+uy,z1+uz],[x+halfX,y1+uy,z1+uz],[x+halfX,y1-uy,z1-uz],[x-halfX,y1-uy,z1-uz]];
     const center=[x,(y0+y1)/2,(z0+z1)/2];
     for(const ids of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]){
       const v=ids.map(i=>corners[i]),c=v[0].map((_,i)=>v.reduce((sum,p)=>sum+p[i],0)/4);
       let n=unit(cross(vec(v[1],v[0]),vec(v[2],v[0])));
       if(dot(n,vec(c,center))<0)n=n.map(v=>-v);
       addFace(v,n,'side','metal');
     }
   }
   function hourglassSupport(x,z,bottom,tube){
     const mid=bottom*.52,dy=Math.min(bottom*.20,.133),dz=Math.min(z*.49,.14), topY=bottom-.026, baseY=tube;
     const halfX=Math.min(.034,tube*.9),halfW=tube*.60;
     const upper=[mid+dy,0],right=[mid,dz],lower=[mid-dy,0],left=[mid,-dz];
     const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
     // Two inverted triangles with a deliberately open diamond at the crossing.
     for(const [a,b] of [[upper,right],[right,lower],[lower,left],[left,upper]])metalTube(x,a,b,halfX,halfW);
     for(const [a,b] of [[[topY,-z],m(upper,left)],[[topY,z],m(upper,right)],[[baseY,-z],m(lower,left)],[[baseY,z],m(lower,right)]])metalTube(x,a,b,halfX,halfW);
     box(x-halfX*1.35,bottom-.025,-z-halfW,x+halfX*1.35,bottom,z+halfW,'metal');
     box(x-halfX,0,-z-halfW,x+halfX,2*tube,z+halfW,'metal');
   }
   function shadow(){
     const p=project(place([0,.005,0])),xl=project(place([L*.55,0,0])),zl=project(place([0,0,D*.55]));
     const dx=Math.hypot(xl[0]-p[0],xl[1]-p[1]),dy=Math.abs(zl[1]-p[1]);
     ctx.save();ctx.translate(p[0]+5,p[1]+8);ctx.scale(Math.max(dx,20),Math.max(dy*1.7,13));
     const g=ctx.createRadialGradient(0,0,.05,0,0,1.2);g.addColorStop(0,'rgba(39,29,18,.28)');g.addColorStop(.56,'rgba(39,29,18,.17)');g.addColorStop(1,'rgba(39,29,18,0)');ctx.fillStyle=g;ctx.fillRect(-1.3,-1.3,2.6,2.6);ctx.restore();
   }
   shadow();
   if(mode==='room'){
     const x=Math.max(.07,L/2-Math.min(L*.15,.22)), z=Math.max(.10,D/2-Math.min(D*.09,.075)), tube=Math.min(.033,L*.06,D*.09);
     for(const a of [-1,1]) {
       for(const b of [-1,1]){
         const p=project(place([a*x,.002,b*z]));
         const edge=project(place([a*x+tube,0,b*z]));
         const radius=Math.max(9,Math.hypot(edge[0]-p[0],edge[1]-p[1])*2.2);
         ctx.save();ctx.translate(p[0]+radius*.42,p[1]+2);ctx.scale(1.7,.58);
         const g=ctx.createRadialGradient(0,0,0,0,0,radius);g.addColorStop(0,'rgba(39,29,18,.27)');g.addColorStop(1,'rgba(39,29,18,0)');ctx.fillStyle=g;ctx.fillRect(-radius,-radius,2*radius,2*radius);ctx.restore();
       }
       hourglassSupport(a*x,z,bottom,tube);
     }
   }
   box(-L/2,bottom,-D/2,L/2,top,D/2,'wood');
   faces.sort((a,b)=>b.depth-a.depth);
   // Paint metal before wood to ensure tabletop occludes the tops of its legs, like a real opaque slab.
   const ordered=[...faces.filter(f=>f.material==='metal'),...faces.filter(f=>f.material==='wood')];
   for(const f of ordered){
     const {points,kind,material,normal}=f;
     polygon(ctx,points);
     if(material==='metal'){
       const k=.48+Math.max(0,dot(normal,unit([-.7,.9,.8])))*.43;
       ctx.fillStyle=rgbString([62,64,61],k);ctx.fill();ctx.strokeStyle='rgba(25,27,24,.34)';ctx.lineWidth=1;ctx.stroke();
     }else{
       const light=.63+Math.max(0,dot(normal,unit([-.6,1,.75])))*.40;
       ctx.fillStyle=rgbString(base,kind==='top'?1:light);ctx.fill();
       if(kind==='top'){
         topTexture(ctx,f,project,texture);
         ctx.save();polygon(ctx,points);ctx.clip();
         const gradient=ctx.createLinearGradient(0,points[0][1],W,points[2][1]);gradient.addColorStop(0,finish===4?'rgba(255,246,214,.25)':'rgba(255,245,206,.12)');gradient.addColorStop(.65,'rgba(255,255,255,0)');gradient.addColorStop(1,'rgba(54,32,14,.08)');ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);ctx.restore();
       } else {
         ctx.save();polygon(ctx,points);ctx.clip();
         // Long edges show the grain running along the board.
         if(kind==='front'||kind==='back'){for(let i=0;i<5;i++){const u=(i+1)/6;const a=points[0].map((x,j)=>x+(points[3][j]-x)*u),b=points[1].map((x,j)=>x+(points[2][j]-x)*u);ctx.strokeStyle=i%2?'rgba(66,39,19,.13)':'rgba(243,214,164,.18)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}}
         ctx.restore();
       }
       polygon(ctx,points);ctx.strokeStyle='rgba(62,40,20,.24)';ctx.lineWidth=1.05;ctx.stroke();
     }
   }
   if(mode==='plate'){
     const offset=Math.min(.23,Math.max(.08,D*.17)), y=bottom-.06;
     const pp=p=>project(place(p));
     dimLine(ctx,pp([-L/2,y,D/2+offset]),pp([L/2,y,D/2+offset]),num(length)+' cm');
     dimLine(ctx,pp([L/2+offset,y,-D/2]),pp([L/2+offset,y,D/2]),num(width)+' cm');
   }
 }
 function updateReference(option,finish){
   const name=option.textContent.trim(),color=option.dataset.color;
   qs('scene-title').textContent=name;qs('wood-name').textContent=name;qs('current-color').style.background=color;qs('wood-mini').style.background=color;
   qs('reference-photo').style.setProperty('--reference-color',color);
   const key=name+'|'+finish;
   if(key!==lastTextureKey){
     texture=makeTexture(name,color,finish);lastTextureKey=key;
     if(swctx){swctx.clearRect(0,0,768,384);swctx.drawImage(texture,0,0,768,384)}
     if(minictx){minictx.clearRect(0,0,144,96);minictx.drawImage(texture,0,0,144,96)}
   }
   const actual=realGrainIds[name]!==undefined&&atlas.complete&&atlas.naturalWidth===1920;
   qs('wood-photo-badge').textContent=actual?'VEINAGE DE L’ATELIER':'TEINTE INDICATIVE';
   qs('wood-caption').textContent=actual?'Veinage extrait du bois d’une création Organic Woodcraft, sans accessoires.':'Échantillon de teinte simulé, en attendant un veinage photographié de cette essence.';
   swatch.setAttribute('aria-label','Échantillon '+(actual?'de bois travaillé à l’atelier':'indicatif')+' : '+name);
   mini.setAttribute('aria-label','Aperçu de la teinte : '+name);
   document.querySelectorAll('.wood-chip').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.wood===name)));
 }
 function scheduleRender(){if(renderFrame)cancelAnimationFrame(renderFrame);renderFrame=requestAnimationFrame(()=>{renderFrame=0;render(latest);})}
 function refresh(){
   const option=ess.selectedOptions[0],name=option.textContent.trim(),finish=Number(stage.value),color=option.dataset.color;
   updateReference(option,finish);
   qs('stage-description').textContent=descriptions[finish];
   tr.disabled=finish===4;qs('treatment-label').classList.toggle('disabled',finish===4);
   qs('treatment-note').textContent=finish===4?'Le vernis est déjà inclus (+ 50 €/m²). Un éventuel traitement supplémentaire sera chiffré sur devis.':'Facultatif, calculé une seule fois sur la surface. Le prix « Verni » inclut déjà le vernis.';
   const [length,width,thickness]=dimensions.map(e=>Number(e.value)), valid=dimensions.every(e=>e.value.trim()!==''&&e.validity.valid&&Number.isFinite(Number(e.value))&&Number(e.value)>0);
   const submit=form.querySelector('button[type="submit"]');submit.disabled=!valid;
   if(!valid){qs('estimation').textContent='Saisissez des cotes valides';qs('scene-cost').textContent='—';qs('surface').textContent='—';qs('volume').textContent='—';qs('estimate-extra').textContent='Renseignez la longueur, la largeur et l’épaisseur.';return;}
   const {area,volume,varnish,treatment,amounts}=estimatePlateau({name,rates:JSON.parse(option.dataset.rates),length,width,thickness,finish,treated:tr.checked});
   const price=money(amounts[0])===money(amounts[1])?money(amounts[0]):money(amounts[0])+' à '+money(amounts[1]);
   qs('estimation').textContent=price;qs('scene-cost').textContent='Plateau · '+price;qs('surface').textContent=num(area)+' m²';qs('volume').textContent=num(volume)+' m³';
   qs('estimate-extra').textContent=finish===4?'Vernis inclus : '+money(varnish)+' (50 €/m²).':treatment?'Traitement inclus : '+money(treatment)+' (50 €/m²).':'Sans traitement complémentaire.';
   const fits=length>=60&&length<=310&&width>=35&&width<=150&&thickness<=150;
   const mode=requestedMode==='room'&&fits?'room':'plate';
   qs('scene-dims').textContent=(mode==='plate'?'Plateau · ':'')+num(length)+' × '+num(width)+' cm · '+num(thickness)+' mm';
   room.dataset.mode=mode;roomBtn.classList.toggle('active',mode==='room');roomBtn.setAttribute('aria-pressed',String(mode==='room'));plateBtn.classList.toggle('active',mode==='plate');plateBtn.setAttribute('aria-pressed',String(mode==='plate'));
   qs('scene-note').textContent=mode==='room'?'Piètement sablier à losange et décor illustratifs, non compris dans l’estimation du plateau. Les cotes réelles sont affichées ; le rendu du veinage est indicatif.':!fits&&requestedMode==='room'?'Ces dimensions sortent du gabarit de la table d’ambiance : vue du plateau seul, agrandie ou réduite pour rester lisible.':'Vue technique du plateau seul, à l’échelle adaptée à l’écran. Veinage et couleur indicatifs.';
   canvas.setAttribute('aria-label','Aperçu 3D '+name+', '+num(length)+' par '+num(width)+' centimètres, épaisseur '+num(thickness)+' millimètres, '+labels[finish]+'.');
   latest={name,length,width,thickness,color,finish,price,area,volume,mode,treatment,varnish};scheduleRender();
 }
 form.addEventListener('input',e=>{if(dimensions.includes(e.target)){const range=form.querySelector('[data-for="'+e.target.id+'"]');if(e.target.value!==''&&Number.isFinite(+e.target.value))range.value=clamp(+e.target.value,+range.min,+range.max);}
   if(e.target.matches('input[type="range"][data-for]')){qs(e.target.dataset.for).value=e.target.value;}refresh();});
 form.addEventListener('change',refresh);
 document.querySelectorAll('.wood-chip').forEach(button=>button.addEventListener('click',()=>{ess.value=button.dataset.wood;refresh()}));
 roomBtn.addEventListener('click',()=>{requestedMode='room';refresh()});plateBtn.addEventListener('click',()=>{requestedMode='plate';refresh()});
 rotation.addEventListener('input',scheduleRender);qs('reset-view').addEventListener('click',()=>{rotation.value=90;requestedMode='room';refresh()});
 form.addEventListener('submit',event=>{
   event.preventDefault();if(!form.reportValidity()||!latest)return;
   const s=latest,params=new URLSearchParams({configuration:'plateau',essence:s.name,longueur:String(s.length),largeur:String(s.width),epaisseur:String(s.thickness),finition:labels[s.finish],traitement:s.finish===4?'Vernis inclus (traitement supplémentaire sur devis)':s.treatment?'Traitement complémentaire souhaité':'Sans traitement complémentaire',estimation:s.price,visualisation:s.mode==='room'?'Table en situation (piètement à définir)':'Plateau seul'});
   window.location.href='/furnitures?'+params.toString()+'#demande-de-devis';
 });
 refresh();
}


