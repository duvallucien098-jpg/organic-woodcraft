import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/publish-creation.mjs';
const password='test-only-password-not-for-production';
const payload={title:'Planche test',description:'Simulation',imageUrl:'https://organic-woodcraft.fr/showroom/test.jpg',destinations:['facebook','instagram'],dryRun:true};
const request=(body=payload,token=password,method='POST')=>new Request('https://organic-woodcraft.fr/.netlify/functions/publish-creation',{method,headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify(body)}:{})});
test('publication endpoint safety',async()=>{
 const old=process.env.OW_PUBLISH_PASSWORD,meta=process.env.META_PAGE_TOKEN,original=globalThis.fetch;
 process.env.OW_PUBLISH_PASSWORD=password;process.env.META_PAGE_TOKEN='test-only';
 let calls=0;globalThis.fetch=async()=>{calls++;throw Error('Unexpected network request')};
 try{
 assert.equal((await handler(request(payload,'incorrect'))).status,401);
 assert.equal((await handler(request(payload,password,'GET'))).status,405);
 assert.equal((await handler(request({...payload,imageUrl:'https://example.com/photo.jpg'}))).status,400);
 assert.equal((await handler(request({...payload,destinations:['invalid']}))).status,400);
 const response=await handler(request());assert.equal(response.status,200);assert.equal((await response.json()).dryRun,true);assert.equal(calls,0);
 delete process.env.META_PAGE_TOKEN;assert.equal((await handler(request())).status,503);
 }finally{globalThis.fetch=original;if(old===undefined)delete process.env.OW_PUBLISH_PASSWORD;else process.env.OW_PUBLISH_PASSWORD=old;if(meta===undefined)delete process.env.META_PAGE_TOKEN;else process.env.META_PAGE_TOKEN=meta;}
});
