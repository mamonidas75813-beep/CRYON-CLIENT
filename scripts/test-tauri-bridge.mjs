import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const backend=path.join(root,'src-tauri/resources/backend');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-tauri-bridge-'));
const token=crypto.randomBytes(32).toString('hex'),port=43831,origin='http://127.0.0.1:'+port,prefix=origin+'/'+token+'/';
// CI checks the real EML constructor and launcher IPC without downloading Minecraft.
const offline=path.join(temp,'offline.mjs');
await fs.writeFile(offline,"globalThis.fetch=async u=>{if(String(u).includes('api.modrinth.com'))return Response.json([]);throw Error('Offline integration test');};");
const eml=await import(pathToFileURL(path.join(backend,'node_modules/eml-lib/index.js')).href);
await fs.appendFile(offline,"\nimport {Launcher} from "+JSON.stringify(pathToFileURL(path.join(backend,'node_modules/eml-lib/index.js')).href)+";Launcher.prototype.launch=async function(){throw Error('Test stop before game downloads '+this.config.minecraft.args.join(' '))};");
const {instanceEngine}=await import('../modules/launcher/instance-engine.js');
const expected=path.join(temp,'instances','.my_profile');
const TestEngine=instanceEngine(eml.Launcher,expected);
const engine=new TestEngine({root:'my_profile',minecraft:{version:'1.21.1',loader:{loader:'fabric',version:'0.16.10'}},account:new eml.CrackAuth().auth('CryonTest'),java:{install:'auto'},memory:{min:1024,max:3072},window:{width:1280,height:720}});
assert.equal(engine.config.root,expected);
assert.ok(engine.config.java.absolutePath.startsWith(expected));
for(const restart of [false,true]){
const processChild=spawn(process.execPath,['--import',pathToFileURL(offline).href,path.join(backend,'src/main.js')],{cwd:backend,env:{...process.env,APPDATA:temp,CRYON_UPDATE_BRIDGE:restart?'1':'0',CRYON_TAURI_TOKEN:token,CRYON_TAURI_PORT:String(port)},stdio:['pipe','pipe','pipe']});
let logs='';processChild.stderr.on('data',b=>logs+=b.toString());const reader=createInterface({input:processChild.stdout});
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Startup timed out: '+logs)),30000);reader.on('line',line=>{if(line.startsWith('CRYON_CONTROL ')&&JSON.parse(line.slice(14)).type==='ready'){clearTimeout(timeout);resolve();}});processChild.once('exit',code=>{clearTimeout(timeout);reject(Error('Host exited '+code+': '+logs));});});
 const rpc=async(channel,...args)=>{const response=await fetch(prefix+'rpc',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({channel,args})});const body=await response.json();assert.equal(response.ok,true,JSON.stringify(body));return body.value;};
 assert.equal((await fetch(origin+'/rpc')).status,404);
 assert.equal((await fetch(prefix+'rpc',{method:'POST',headers:{origin:'https://example.org','Content-Type':'application/json'},body:'{}'})).status,403);
 assert.equal((await fetch(prefix+'src/renderer/index.html')).status,200);
 const winter = await fetch(prefix+'assets/backgrounds/new-profile-winter.webp');
 assert.equal(winter.status,200);
 assert.match(winter.headers.get('content-type'), /image\/webp/);
 assert.deepEqual(Buffer.from(await winter.arrayBuffer()),await fs.readFile(path.join(root,'assets/backgrounds/new-profile-winter.webp')));
 assert.equal((await fetch(prefix+'src/renderer/tauri-bridge.js')).status,200);
 assert.equal((await fetch(prefix+'modules/launcher/cryon-builds.js')).status,200);
 assert.equal((await fetch(prefix+'src/main.js')).status,404);
 const state=await rpc('app:get-state');if(restart){
   reader.on('line',line=>{
     if(line.startsWith('CRYON_CONTROL ') && JSON.parse(line.slice(14)).type==='updater'){
       processChild.stdin.write(JSON.stringify({type:'current'})+'\n');
     }
   });
   assert.equal((await rpc('updates:check')).status,'current');
   assert.equal(state.account.username,'CryonTest');
   assert.equal(state.settings.profiles.length,1);
   assert.equal(state.settings.profiles[0].name,'Preview Test');
   console.log('PASS: saved profile survives a full host restart.');
   continue;
 }
 assert.equal(state.settings.profiles.length,0);
 const account=await rpc('auth:offline-login','CryonTest');assert.equal(account.username,'CryonTest');
 const input={name:'Preview Test',version:'1.21.1',loader:'fabric',loaderVersion:'0.16.10'};
 const profile=await rpc('profiles:create',input);
 assert.deepEqual(await fs.readdir(path.join(profile.folder,'mods')),[]);
 assert.deepEqual(await fs.readdir(path.join(profile.folder,'versions')),[]);
 assert.equal((await rpc('mods:list')).length,0);
 await rpc('auth:offline-login','SecondTest');
 assert.equal((await rpc('auth:select',account.id)).username,'CryonTest');
 const {partners}=await rpc('partner-servers:list');
 assert.deepEqual(partners.map(p=>p.address),['play.elitesmp.fun','play.bloommc.fun']);
 const {inspectMinecraftServerList}=await import('../modules/partners/partner-servers.js');
 for (const partner of partners) {
   assert.ok(partner.logoUrl.startsWith('data:image/png;base64,'));
   const banner=await fetch(partner.bannerUrl);
   assert.equal(banner.status,200);
   assert.equal(banner.headers.get('content-type'),'image/webp');
   await banner.arrayBuffer();
   await assert.rejects(rpc('launcher:launch',{profileId:profile.profile.id,partnerServerId:partner.id}),
     err=>err.message.includes('Test stop before game downloads --quickPlayMultiplayer '+partner.address+' '));
   const saved=inspectMinecraftServerList(await fs.readFile(path.join(profile.folder,'servers.dat')));
   assert.deepEqual(saved.map(p=>p.name),['§6★ §fEliteMC','§6★ §fBloomMC']);
   assert.ok(saved.every(p=>p.icon));
 }
 console.log('PASS: partner artwork, direct launch arguments and two gold-star pins.');
 const jars=await fs.readdir(path.join(profile.folder,'mods'));
 console.log('PASS: first Play installs bundled mods before game download.');
 assert.ok(jars.some(x=>x.startsWith('CryonHUD')));
 assert.ok(jars.some(x=>x.startsWith('CryonMenu')));
 assert.ok(jars.some(x=>x.startsWith('CryonFPS')));
 const old=path.join(profile.folder,'mods','old.jar');
 await fs.writeFile(old,'old');
 const world=path.join(profile.folder,'saves','Test','level.dat');
 await fs.mkdir(path.dirname(world),{recursive:true});
 await fs.writeFile(world,'keep');
 assert.equal(await rpc('profiles:delete',profile.profile.id),4);
 assert.equal(await fs.readFile(world,'utf8'),'keep');
 assert.equal((await rpc('profiles:list')).activeProfileId,profile.profile.id);
 await assert.rejects(fs.stat(old),{code:'ENOENT'});
 assert.equal((await rpc('mods:list')).length,0);
 console.log('PASS: only mods removed, active profile and world retained.');
 const list=await rpc('profiles:list');assert.ok(list.profiles.some(p=>p.name==='Preview Test'));
 const wallpaper=await rpc('wallpaper:get');assert.ok(wallpaper.url.startsWith(prefix+'media/wallpaper/'));
 const media=await fetch(wallpaper.url,{headers:{range:'bytes=0-31'}});assert.equal(media.status,206);assert.equal((await media.arrayBuffer()).byteLength,32);
 assert.equal((await fetch(prefix+'rpc',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({channel:'auth:login',args:[]})})).status,409);
 console.log('PASS: local host, origin/token isolation, renderer assets, offline account, profile creation, video ranges, and explicit unsupported Microsoft sign-in.');
}finally{
 if(processChild.exitCode===null){
   const closed=new Promise(resolve=>processChild.once('exit',resolve));
   processChild.stdin.end('quit\n');
   const timer=setTimeout(()=>processChild.kill(),5000);
   await closed;clearTimeout(timer);
 }
}

}
await fs.rm(temp,{recursive:true,force:true});
