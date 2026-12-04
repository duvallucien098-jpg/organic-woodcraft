const initialStock=[{name:'Planches à découper',done:27,pending:0},{name:'Plateaux de lit',done:0,pending:3},{name:'Plateaux de service',done:0,pending:4},{name:'Dessous de plat',done:0,pending:2},{name:'Paires de boucles d’oreilles',done:0,pending:0}];let stock=initialStock;try{const saved=JSON.parse(localStorage.getItem('ow-stock-v1'));if(Array.isArray(saved)&&saved.length===initialStock.length)stock=saved}catch{};const sr=document.getElementById('stockrows');function totals(){
  const done=stock.reduce((sum,item)=>sum+item.done,0);
  const pending=stock.reduce((sum,item)=>sum+item.pending,0);
  const total=done+pending;
  const rate=total?Math.round(done/total*100):0;
  document.getElementById('stocktotal').textContent=done+' terminés • '+pending+' en cours';
  document.getElementById('done-count').textContent=done;
  document.getElementById('pending-count').textContent=pending;
  document.getElementById('all-count').textContent=total;
  document.getElementById('market-progress').value=rate;
  document.getElementById('market-rate').textContent=rate+' %';
  document.querySelector('[data-stock-done]').textContent=done;
  document.querySelector('[data-stock-pending]').textContent=pending;
  document.querySelector('[data-stock-all]').textContent=total;
  document.querySelector('[data-market-progress]').value=rate;
  document.querySelector('[data-market-rate]').textContent=rate+' %';
};stock.forEach((s,i)=>{const a=document.createElement('article'),h=document.createElement('h3');h.textContent=s.name;a.append(h);for(const [k,t] of [['done','Terminés'],['pending','En cours']]){const l=document.createElement('label'),n=document.createElement('input');l.textContent=t;n.type='number';n.min='0';n.step='1';n.value=s[k];n.oninput=()=>{stock[i][k]=Math.max(0,Math.floor(Number(n.value)||0));totals()};l.append(n);a.append(l)}sr.append(a)});totals();document.getElementById('stockexport').onclick=()=>{const csv='Création;Terminés;En cours\n'+stock.map(s=>[s.name,s.done,s.pending].join(';')).join('\n');const u=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='organic-woodcraft-marche-noel.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};document.getElementById('stocksave').onclick=()=>{try{localStorage.setItem('ow-stock-v1',JSON.stringify(stock));document.getElementById('stockstatus').textContent='Suivi enregistré sur cet appareil.'}catch{document.getElementById('stockstatus').textContent='Stockage indisponible.'}};
const key='ow-drafts-v1';let drafts=[];try{drafts=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(drafts))drafts=[]}catch{}
const form=document.getElementById('draft'),status=document.getElementById('status');function persist(next){try{localStorage.setItem(key,JSON.stringify(next));drafts=next;render();return true}catch{status.textContent='Stockage local indisponible.';return false}}
document.getElementById('exportdrafts').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(drafts,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='organic-woodcraft-brouillons.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
function render(){const root=document.getElementById('drafts');root.replaceChildren();document.getElementById('count').textContent=drafts.length + (drafts.length === 1 ? ' brouillon local' : ' brouillons locaux');if(!drafts.length)root.textContent='Aucun brouillon.';drafts.forEach((d,i)=>{const a=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),b=document.createElement('button'),c=document.createElement('button');h.textContent=d.title;p.textContent=[d.wood,d.description,d.price?d.price+' €':'',d.dest.join(' • ')].filter(Boolean).join('\n');b.textContent='Copier le texte';b.onclick=async()=>{try{await navigator.clipboard.writeText(d.title+'\n'+p.textContent);b.textContent='Copié'}catch{b.textContent='Copie indisponible'}};c.textContent='Supprimer';c.onclick=()=>{if(confirm('Supprimer ce brouillon ?'))persist(drafts.filter((_,j)=>j!==i))};a.append(h,p,b,c);root.append(a)})}
let urls=[];document.getElementById('photos').onchange=e=>{urls.forEach(URL.revokeObjectURL);urls=[];const p=document.getElementById('preview');p.replaceChildren();Array.from(e.target.files).slice(0,12).forEach(f=>{if(!f.type.startsWith('image/'))return;const u=URL.createObjectURL(f);urls.push(u);const img=document.createElement('img');img.src=u;img.alt=f.name;p.append(img)})};
form.onsubmit=e=>{e.preventDefault();const f=new FormData(form);const d={title:String(f.get('title')).trim(),wood:String(f.get('wood')),description:String(f.get('description')),price:String(f.get('price')),dest:f.getAll('dest')};if(!d.title)return;if(persist([d,...drafts]))status.textContent='Brouillon enregistré. Les photos ne sont pas conservées.'};render();
const tabLinks = [...document.querySelectorAll('.tab-bar a')];
function updateTab() {
  const view = location.hash || '#accueil';
  const selected = {'#stock':'#stats','#outils':'#parametres'}[view] || view;
  tabLinks.forEach(link=>{
    if(link.hash === selected) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.getElementById(view.slice(1))?.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange', updateTab);
updateTab();
