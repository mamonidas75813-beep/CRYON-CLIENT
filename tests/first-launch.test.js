import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {startupProfiles,saveProfileIdentity} from '../modules/launcher/first-run.js';
import {createDefaultSettings,sanitizeSettings} from '../modules/settings/settings.js';
import {normalizeProfile} from '../modules/launcher/profiles.js';
import {getGameInstancePath} from '../modules/launcher/paths.js';
import {installBundledCryonMods} from '../modules/mods/cryon-bundled.js';
import {installDefaultFabricPerformanceMods} from '../modules/mods/modrinth.js';
async function setup(t){
 const gameDirectory=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-first-'));
 t.after(()=>fs.rm(gameDirectory,{recursive:true,force:true}));
 return {...createDefaultSettings(),gameDirectory};
}
test('first launch excludes sample cards, restart and settings recovery keep a real profile', async t=>{
 const s=await setup(t);
 assert.deepEqual(await startupProfiles(s),[]);
 const p=normalizeProfile({name:'My World',version:'1.21.1',loader:'vanilla'});
 const saved=sanitizeSettings({...s,profiles:[p],activeProfileId:p.id});
 await saveProfileIdentity(saved,p);
 assert.equal((await startupProfiles(JSON.parse(JSON.stringify(saved))))[0].id,p.id);
 assert.equal((await startupProfiles(s))[0].id,p.id);
});
test('already installed sample version bypasses onboarding',async t=>{
 const s=await setup(t), p=s.profiles[0];
 const dir=path.join(getGameInstancePath(s),'versions',p.version);
 await fs.mkdir(dir,{recursive:true});
 await fs.writeFile(path.join(dir,p.version+'.json'),JSON.stringify({id:p.version}));
 await fs.writeFile(path.join(dir,p.version+'.jar'),'fixture');
 assert.equal((await startupProfiles(s))[0].id,p.id);
});
test('Play retries only previously failed Modrinth projects',async t=>{
 const s=await setup(t);
 s.loader='fabric';s.minecraftVersion='1.21.1';s.activeProfileId=s.profiles[1].id;
 let retry=false;const requests=[];
 t.mock.method(globalThis,'fetch',async url=>{
   const id=new URL(url).pathname.split('/')[3];requests.push(id);
   if(!retry && id==='AANobbMI')throw Error('network interrupted');
   return Response.json([]);
 });
 assert.equal((await installDefaultFabricPerformanceMods(s)).failed,1);
 requests.length=0;retry=true;
 const again=await installDefaultFabricPerformanceMods(s,{retry:true});
 assert.deepEqual(requests,['AANobbMI']);assert.equal(again.failed,0);
 requests.length=0;
 await installDefaultFabricPerformanceMods(s,{retry:true});assert.deepEqual(requests,[]);
});
test('failed bundled copies recover once, removed files stay removed',async t=>{
 const s=await setup(t);s.loader='fabric';s.minecraftVersion='1.21.1';s.activeProfileId=s.profiles[1].id;
 assert.equal((await installBundledCryonMods(s,path.join(s.gameDirectory,'absent'))).failed,2);
 const assets=path.resolve('assets/starter-mods/cryon');
 const result=await installBundledCryonMods(s,assets,{retry:true});assert.equal(result.installed,2);
 const file=path.join(getGameInstancePath(s),'mods',result.results[0].filename);
 await fs.unlink(file);
 assert.equal((await installBundledCryonMods(s,assets,{retry:true})).installed,0);
 await assert.rejects(fs.stat(file),{code:'ENOENT'});
});
