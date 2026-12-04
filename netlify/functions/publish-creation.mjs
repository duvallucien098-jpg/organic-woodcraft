import { timingSafeEqual } from 'node:crypto';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
function authorized(req){const secret=process.env.OW_PUBLISH_PASSWORD; const supplied=req.headers.get('authorization')||''; if(!secret||secret.length<24)return false;const a=Buffer.from('Bearer '+secret),b=Buffer.from(supplied);return a.length===b.length&&timingSafeEqual(a,b);}
async function graph(path,params){const r=await fetch('https://graph.facebook.com/v27.0/'+path,{method:'POST',body:new URLSearchParams({...params,access_token:process.env.META_PAGE_TOKEN}),signal:AbortSignal.timeout(15000)});const d=await r.json();if(!r.ok||d.error)throw new Error('Meta: '+(d.error?.code||r.status)+' / '+(d.error?.error_subcode||'—'));return d;}
export default async function(req){
 if(req.method!=='POST')return json({error:'Méthode refusée'},405);
 if(!authorized(req))return json({error:'Accès refusé'},401);
 if(!process.env.META_PAGE_TOKEN)return json({error:'Token Meta absent'},503);
 let d;try{d=await req.json()}catch{return json({error:'JSON invalide'},400)}
 if(!d||typeof d!=='object')return json({error:'Champs invalides'},400);
 const {title,description,imageUrl,destinations,dryRun}=d;
 if(typeof title!=='string'||!title.trim()||title.length>200||typeof description!=='string'||description.length>1800||!Array.isArray(destinations)||!destinations.length||destinations.some(x=>!['facebook','instagram'].includes(x)))return json({error:'Champs invalides'},400);
 let u;try{u=new URL(imageUrl);if(!['https://organic-woodcraft.fr','https://organic-woodcraft-wxpf.netlify.app'].includes(u.origin)||!((/^\/(showroom|accueil)\//.test(u.pathname)&&/\.(jpg|jpeg)$/i.test(u.pathname)&&!u.search)||(u.pathname==='/.netlify/functions/creations'&&/^\?photo=[a-f0-9-]{36}-[0-4]$/.test(u.search)))||u.username||u.password||u.hash)throw 0;}catch{return json({error:'Photo JPEG publique du site requise'},400)}
 const caption=title.trim()+'\n\n'+description.trim()+'\n\n'+u.origin+'/showroom';
 if(dryRun===true)return json({dryRun:true,caption,destinations:[...new Set(destinations)],imageUrl:u.href});
 const results={};
 for(const target of new Set(destinations)){try{
 if(target==='facebook'){const p=await graph('1531981313324723/photos',{url:u.href,caption});results[target]={ok:true,id:p.post_id||p.id};}
 else {const c=await graph('17841430643227570/media',{image_url:u.href,caption});const p=await graph('17841430643227570/media_publish',{creation_id:c.id});results[target]={ok:true,id:p.id};}
 }catch(e){results[target]={ok:false,error:e.message.startsWith('Meta:')?e.message:'Erreur réseau ou délai dépassé; vérifier la plateforme avant de réessayer'};}}
 return json({results});
}
