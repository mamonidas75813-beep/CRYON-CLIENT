import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {bannerType,validBannerHeader,bannerURL,BANNER_LIMIT} from '../modules/partners/banner-media.js';
import {GlobalPartnerStore,validateGlobalPartners} from '../modules/partners/global-partner-store.js';
const mp4=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(32)]);
test('all still and animated formats, restricted name and correct media signature',()=>{
 const row={id:'server',name:'Server',address:'play.example.com'};
 for(const ext of ['png','jpg','jpeg','gif','webp','mp4','webm']){const banner='my-banner.'+ext;assert.equal(validateGlobalPartners([{...row,banner}])[0].banner,banner);assert.ok(bannerType(banner));}
 assert.equal(bannerURL('../secret.mp4'),'');assert.throws(()=>validateGlobalPartners([{...row,banner:'test.svg'}]));
 assert.ok(validBannerHeader('clip.mp4',mp4));assert.equal(validBannerHeader('clip.webm',mp4),false);assert.equal(validBannerHeader('clip.mp4',mp4,BANNER_LIMIT+1),false);
});
test('approved remote video range requests, offline cache and blocked unrelated paths',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-banner-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const sourceFile=path.join(root,'source.json'),seedFile=path.join(root,'seed.json');
 const url='https://example.test/feed/partners.json',row={id:'clip',name:'Video Server',address:'play.example.com',banner:'clip.mp4'};
 await fs.writeFile(sourceFile,JSON.stringify({url}));await fs.writeFile(seedFile,'[]');
 let offline=false,downloads=0;
 const fetcher=async target=>{if(offline)throw Error('offline');if(target===url)return new Response(JSON.stringify([row]));downloads++;return new Response(mp4);};
 const create=()=>new GlobalPartnerStore({directory:path.join(root,'cache'),sourceFile,seedFile,bundledAssets:root,fetcher});
 let store=create();await store.refresh();
 const req=()=>new Request(bannerURL('clip.mp4'),{headers:{range:'bytes=4-7'}});
 let res=await store.mediaResponse(req());assert.equal(res.status,206);assert.equal(res.headers.get('content-type'),'video/mp4');assert.equal(Buffer.from(await res.arrayBuffer()).toString(),'ftyp');
 assert.equal(downloads,1);
 offline=true;store=create();await store.refresh();res=await store.mediaResponse(req());assert.equal(res.status,206);assert.equal(Buffer.from(await res.arrayBuffer()).toString(),'ftyp');
 assert.equal((await store.mediaResponse(new Request(bannerURL('unknown.mp4')))).status,404);
 assert.equal((await store.mediaResponse(new Request(bannerURL('clip.mp4'),{headers:{range:'bytes=999-'}}))).status,416);
});
