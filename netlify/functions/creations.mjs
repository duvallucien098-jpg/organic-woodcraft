import {getStore} from '@netlify/blobs';
import {timingSafeEqual,randomUUID} from 'node:crypto';
const json=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
function authorized(req){const s=process.env.OW_PUBLISH_PASSWORD;if(!s||s.length<24)return false;const a=Buffer.from('Bearer '+s),b=Buffer.from(req.headers.get('authorization')||'');return a.length===b.length&&timingSafeEqual(a,b);}
export default async function(req){
 const url=new URL(req.url);
 if(req.method!=='GET'&&req.method!=='POST')return json({error:'Méthode refusée'},405);
 if(req.method==='POST'&&!authorized(req))return json({error:'Accès refusé'},401);
 const store=getStore({name:'ow-creations',consistency:'strong'});
 if(req.method==='GET'){
 const photo=url.searchParams.get('photo');
 if(photo){if(!/^[a-f0-9-]{36}-[0-4]$/.test(photo))return json({error:'Photo inconnue'},404);const data=await store.get('photo/'+photo,{type:'arrayBuffer'});return data?new Response(data,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=86400'}}):json({error:'Photo inconnue'},404);}
 const items=[];for await(const page of store.list({prefix:'creation/',paginate:true})){for(const blob of page.blobs){const item=await store.get(blob.key,{type:'json'});if(item)items.push(item);}}
 return json(items.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));
 }
 let form;try{form=await req.formData()}catch{return json({error:'Formulaire invalide'},400)}
 const fields={};for(const [key,max] of Object.entries({title:200,description:1800,wood:100,dimensions:100,finish:100,price:50})){const v=form.get(key);if(typeof v!=='string'||v.length>max)return json({error:'Champ invalide : '+key},400);fields[key]=v.trim();}
 const photos=form.getAll('photos');if(!fields.title||photos.length<1||photos.length>5)return json({error:'Titre et 1 à 5 photos requis'},400);
 const buffers=[];let total=0;for(const photo of photos){if(typeof photo==='string'||photo.type!=='image/jpeg'||photo.size>1500000)return json({error:'JPEG de 1,5 Mo maximum'},400);const b=new Uint8Array(await photo.arrayBuffer());total+=b.length;if(b.length<4||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217||total>3500000)return json({error:'JPEG invalide ou taille totale excessive'},400);buffers.push(b);}
 const id=randomUUID();const images=[];for(let i=0;i<buffers.length;i++){const key=id+'-'+i;await store.set('photo/'+key,buffers[i]);images.push('/.netlify/functions/creations?photo='+key);}
 const item={id,...fields,images,createdAt:new Date().toISOString()};await store.setJSON('creation/'+id,item);return json(item,201);
}
