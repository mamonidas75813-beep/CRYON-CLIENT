import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { CRYON_BUILDS, CRYON_VERSIONS, getCryonBuild, isCryonLoaderBuildSupported } from '../modules/launcher/cryon-builds.js';
import { normalizeProfile } from '../modules/launcher/profiles.js';
import { getGameInstancePath } from '../modules/launcher/paths.js';
import { installBundledCryonMods } from '../modules/mods/cryon-bundled.js';
import { listInstalledMods, removeInstalledMod } from '../modules/mods/modrinth.js';
const assets=path.resolve('assets/starter-mods/cryon');
test('21 unique releases and 63 exact SHA-256 verified Fabric preview JARs',async()=>{
 assert.deepEqual(new Set(CRYON_VERSIONS),new Set(['26.1','26.1.1','26.1.2','26.2','26.3','26.4','26.4.1','1.20.5','1.20.6','1.21',...Array.from({length:11},(_,i)=>'1.21.'+(i+1))]));
 for(const [version,build] of Object.entries(CRYON_BUILDS)){
  assert.deepEqual(new Set(build.mods.map(x=>x.id)),new Set(['cryonhud','cryonmenu','cryonfps']));
  for(const mod of build.mods) {
   const bytes=await fs.readFile(path.join(assets,'Fabric',version,mod.filename));
   assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),mod.sha256);
  }
 }
 assert.equal(getCryonBuild('1.21.1','forge'),null);
 assert.equal(getCryonBuild('26.99'),null);
});
test('Cryon category refuses incorrect loaders, versions and old loader builds',()=>{
 const p={name:'Cryon Test',category:'cryon',loader:'fabric',version:'1.21.11',loaderVersion:'0.18.0'};
 assert.equal(normalizeProfile(p).category,'cryon');
 for(const patch of [{loader:'forge'},{version:'1.20.4'},{loaderVersion:'0.16.10'}]) assert.throws(()=>normalizeProfile({...p,...patch}));
 assert.equal(isCryonLoaderBuildSupported('1.21.1','0.16.10'),true);
 assert.equal(isCryonLoaderBuildSupported('1.21.11','0.18.1'),true);
 assert.equal(getCryonBuild('26.4.1').javaMajor,25);
 assert.equal(getCryonBuild('26.4.1').minLoader,'0.20.1');
 assert.equal(isCryonLoaderBuildSupported('26.4.1','0.20.0'),false);
 assert.equal(isCryonLoaderBuildSupported('26.4.1','0.20.1'),true);
});
test('all supported profiles install exactly their matching three mods once; deleted mods remain deleted',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-bundle-'));
 try{
  for(const version of CRYON_VERSIONS){
   const profile=normalizeProfile({name:'Cryon '+version,category:'cryon',version,loader:'fabric'});
   const settings={gameDirectory:root,profiles:[profile],activeProfileId:profile.id,minecraftVersion:version,loader:'fabric'};
   const result=await installBundledCryonMods(settings,assets);
   assert.equal(result.installed,3);assert.equal(result.failed,0);
   const rows=await listInstalledMods(settings);
   assert.deepEqual(new Set(rows.map(x=>x.filename)),new Set(CRYON_BUILDS[version].mods.map(x=>x.filename)));
   for(const mod of CRYON_BUILDS[version].mods) assert.equal(crypto.createHash('sha256').update(await fs.readFile(path.join(getGameInstancePath(settings),'mods',mod.filename))).digest('hex'),mod.sha256);
   await removeInstalledMod(settings,rows[0].filename);
   assert.equal((await installBundledCryonMods(settings,assets)).alreadyAttempted,true);
   assert.equal((await listInstalledMods(settings)).length,2);
  }
 }finally{await fs.rm(root,{recursive:true,force:true})}
});

test('verified prior JAR upgrades preserve disabled state, backup, and deleted/custom mods',async()=>{
 const {replaceVerifiedBundledMod}=await import('../modules/mods/modrinth.js');
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-upgrade-'));
 try {
  const profile=normalizeProfile({name:'update-test',category:'cryon',version:'1.21.1',loader:'fabric'});
  const settings={gameDirectory:root,profiles:[profile],activeProfileId:profile.id,minecraftVersion:'1.21.1',loader:'fabric'};
  const mods=path.join(getGameInstancePath(settings),'mods');await fs.mkdir(mods,{recursive:true});
  const old=Buffer.from('old verified bytes'), next=Buffer.from('new verified bytes');
  const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
  const previous={filename:'CryonHUD-old.jar',sha256:hash(old)};
  const replacement={id:'cryonhud',name:'Cryon HUD',version:'0.4.3',filename:'CryonHUD-new.jar',sha256:hash(next)};
  const source=path.join(root,'new.jar');await fs.writeFile(source,next);
  assert.equal((await replaceVerifiedBundledMod(settings,previous,replacement,source)).status,'absent');
  const existing=path.join(mods,previous.filename+'.disabled');
  await fs.writeFile(existing,'custom');
  assert.equal((await replaceVerifiedBundledMod(settings,previous,replacement,source)).status,'custom-or-current');
  await fs.writeFile(existing,old);
  const result=await replaceVerifiedBundledMod(settings,previous,replacement,source);
  assert.equal(result.status,'updated');assert.equal(result.filename,replacement.filename+'.disabled');
  assert.deepEqual(await fs.readFile(result.backup),old);
  assert.deepEqual(await fs.readFile(path.join(mods,result.filename)),next);
  assert.equal((await listInstalledMods(settings)).length,1);
  assert.equal((await listInstalledMods(settings))[0].enabled,false);
  await removeInstalledMod(settings,result.filename);
  assert.equal((await replaceVerifiedBundledMod(settings,previous,replacement,source)).status,'absent');
 } finally {await fs.rm(root,{recursive:true,force:true});}
});

test('standard Fabric profiles get all three matching JARs on first Play, without duplicates',async t=>{
 const {compatibleCryonPack}=await import('../modules/launcher/cryon-builds.js');
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-fabric-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 for(const version of CRYON_VERSIONS){
  const build=CRYON_BUILDS[version];
  const profile=normalizeProfile({name:'Fabric '+version,category:'standard',version,loader:'fabric',loaderVersion:build.minLoader});
  assert.equal(compatibleCryonPack(profile),build);
  for(const loader of ['quilt','forge','vanilla','neoforge'])assert.equal(compatibleCryonPack({...profile,loader}),null);
  assert.equal(compatibleCryonPack({...profile,loaderVersion:'0.14.0'}),null);
  const settings={gameDirectory:root,profiles:[profile],activeProfileId:profile.id,minecraftVersion:version,loader:'fabric'};
  const first=await installBundledCryonMods(settings,assets,{retry:true});
  assert.equal(first.installed,3);
  assert.deepEqual((await listInstalledMods(settings)).map(x=>x.filename).sort(),build.mods.map(x=>x.filename).sort());
  await removeInstalledMod(settings,build.mods[0].filename);
  await installBundledCryonMods(settings,assets,{retry:true});
  assert.equal((await listInstalledMods(settings)).length,2);
 }
 assert.equal(compatibleCryonPack({version:'1.19.4',loader:'fabric',loaderVersion:'0.20.1'}),null);
});

test('ESC update ships the correct trio and identifies the preceding bundle',()=>{
 for(const build of Object.values(CRYON_BUILDS)){
  assert.equal(build.mods.length,3);
  for(const [id,current,old] of [['cryonhud','0.4.9','0.4.7'],['cryonmenu','0.2.9','0.2.6']]){
   const mod=build.mods.find(m=>m.id===id);
   assert.equal(mod.version,current);
   assert.ok(mod.previous.some(m=>m.filename===mod.filename.replace(current,old)));
  }
 }
});

test('old profiles receive FPS once without restoring removed mods on every supported release',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-fps-upgrade-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 for(const version of CRYON_VERSIONS){
  const profile=normalizeProfile({name:'FPS '+version,category:'cryon',version,loader:'fabric'});
  const settings={gameDirectory:root,profiles:[profile],activeProfileId:profile.id,minecraftVersion:version,loader:'fabric'};
  const dir=getGameInstancePath(settings);
  await fs.mkdir(dir,{recursive:true});
  await fs.writeFile(path.join(dir,'.cryon-bundled-mods-attempted'),JSON.stringify({pending:[]}));
  const play=()=>installBundledCryonMods(settings,assets,{retry:true});
  assert.equal((await play()).installed,1);
  const fps=CRYON_BUILDS[version].mods.find(m=>m.id==='cryonfps');
  assert.equal(fps.version,'1.0.0');
  assert.deepEqual((await listInstalledMods(settings)).map(m=>m.filename),[fps.filename]);
  await removeInstalledMod(settings,fps.filename);
  assert.equal((await play()).installed,0);
 }
});
