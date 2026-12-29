import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {inspectMinecraftSkin} from './skin-manager.js';
const ENTRY='CRYON Own Skin';
const filename='CustomSkinLoader.json';
const hash=b=>createHash('sha256').update(b).digest('hex');
const missing=e=>e.code==='ENOENT';
export async function hasSkinLoader(root){return (await fs.readdir(path.join(root,'mods')).catch(()=>[])).some(n=>/customskinloader.*\.jar$/i.test(n));}
async function regularRead(file){
 try{const info=await fs.lstat(file);if(!info.isFile()||info.isSymbolicLink()||info.size>8*1024*1024)throw Error('Unsafe skin path.');return await fs.readFile(file);}catch(e){if(missing(e))return null;throw e;}
}
async function atomic(file,bytes){const temp=file+'.'+randomUUID()+'.tmp';try{await fs.writeFile(temp,bytes,{flag:'wx'});await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true}).catch(()=>{});}}
/** Only a dedicated local username-dependent path is managed. Never use a fixed texture for every player. */
export async function syncOwnGameSkin(root, username, skin, {enable=false}={}){
 if(!/^[A-Za-z0-9_]{3,16}$/.test(username))throw Error('Invalid offline username.');
 if(!await hasSkinLoader(root))return {status:'missing-mod'};
 const base=path.join(root,'CustomSkinLoader'), dir=path.join(base,'CryonOwnSkin'), skins=path.join(dir,'skins'), marker=path.join(dir,'managed.json');
 await fs.mkdir(root,{recursive:true});const real=await fs.realpath(root);
 for(const folder of [base,dir,skins]){
  await fs.mkdir(folder,{recursive:true});
  const resolved=await fs.realpath(folder);if(!resolved.startsWith(real+path.sep))throw Error('Skin path escapes the profile.');
  if((await fs.lstat(folder)).isSymbolicLink())throw Error('Skin directory cannot be a symbolic link.');
 }
 const priorBytes=await regularRead(marker);let prior=null;
 if(priorBytes){prior=JSON.parse(priorBytes.toString());if(!/^[A-Za-z0-9_]{3,16}$/.test(prior.username)||!/^[a-f0-9]{64}$/.test(prior.hash))throw Error('Invalid managed skin metadata.');}
 if(!enable&&!prior)return {status:'not-enabled'};
 if(!skin)return {status:'no-skin'};
 inspectMinecraftSkin(skin.bytes);
 const configFile=path.join(base,filename), configBytes=await regularRead(configFile);
 let config=configBytes?JSON.parse(configBytes.toString()):{loadlist:[{name:'Mojang',type:'MojangAPI',apiRoot:'https://api.mojang.com/',sessionRoot:'https://sessionserver.mojang.com/'}]};
 if(!Array.isArray(config.loadlist))throw Error('Skin loader configuration has no loadlist. No configuration changed.');
 const entry={name:ENTRY,type:'Legacy',checkPNG:true,skin:'CryonOwnSkin/skins/{USERNAME}.png',model:'auto'};
 const currentPath=path.join(skins,username+'.png'),current=await regularRead(currentPath);
 if(current&&!(prior?.username===username&&hash(current)===prior.hash)&&!current.equals(skin.bytes))throw Error('Existing unmanaged skin file. No overwrite performed.');
 if(prior&&prior.username!==username){const priorPath=path.join(skins,prior.username+'.png'),bytes=await regularRead(priorPath);if(bytes&&hash(bytes)!==prior.hash)throw Error('Previous managed skin was modified externally. Remove it manually before switching.');if(bytes)await fs.rm(priorPath);}
 await atomic(currentPath,skin.bytes);
 const updated=[entry,...config.loadlist.filter(item=>item?.name!==ENTRY)];
 if(JSON.stringify(updated)!==JSON.stringify(config.loadlist)){
  if(configBytes){const backup=configFile+'.cryon-backup';try{await fs.writeFile(backup,configBytes,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}}
  await atomic(configFile,JSON.stringify({...config,loadlist:updated},null,2));
 }
 await atomic(marker,JSON.stringify({username,hash:hash(skin.bytes)}));
 return {status:'ready',file:currentPath};
}
