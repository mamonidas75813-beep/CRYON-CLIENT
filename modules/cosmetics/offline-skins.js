import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { inspectMinecraftSkin, normalizeSkinVariant } from './skin-manager.js';
const fileFor=(directory,id)=>path.join(directory,createHash('sha256').update(String(id)).digest('hex')+'.json');
export async function saveOfflineSkin(directory,id,buffer,variant){
  const info=inspectMinecraftSkin(buffer);
  const record={variant:normalizeSkinVariant(variant,info.legacy),texture:Buffer.from(buffer).toString('base64')};
  await fs.mkdir(directory,{recursive:true});const file=fileFor(directory,id),temp=file+'.'+randomUUID()+'.tmp';
  try{await fs.writeFile(temp,JSON.stringify(record),{mode:0o600});await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true}).catch(()=>{});}
  return record;
}
export async function readOfflineSkin(directory,id){
  try{const file=fileFor(directory,id);if((await fs.stat(file)).size>7*1024*1024)return null;const record=JSON.parse(await fs.readFile(file,'utf8'));const bytes=Buffer.from(record.texture,'base64');const info=inspectMinecraftSkin(bytes);return{bytes,variant:normalizeSkinVariant(record.variant,info.legacy)};}catch{return null;}
}
export async function resetOfflineSkin(directory,id){await fs.rm(fileFor(directory,id),{force:true});}
export async function exportOfflineSkin(gameRoot,username,bytes){
  if(!/^[A-Za-z0-9_]{3,16}$/.test(username))throw new Error('Invalid offline username.');
  inspectMinecraftSkin(bytes);
  const modDir=path.join(gameRoot,'mods');
  const mods=await fs.readdir(modDir).catch(()=>[]);
  if(!mods.some(name=>/customskinloader.*\.jar$/i.test(name)))throw new Error('Install compatible CustomSkinLoader in this profile first (Mods & Packs).');
  const root=path.join(gameRoot,'CustomSkinLoader','LocalSkin','skins');
  await fs.mkdir(root,{recursive:true});
  const realRoot=await fs.realpath(root),realGame=await fs.realpath(gameRoot);
  if(!realRoot.startsWith(realGame+path.sep))throw new Error('Skin directory must be inside the game profile.');
  const file=path.join(realRoot,username+'.png');
  // Do not follow a user-supplied symlink or silently overwrite a different mod skin.
  try{const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink())throw new Error('Existing skin path is not a regular file.');const prior=await fs.readFile(file);if(prior.equals(bytes))return file;throw new Error('A different skin already exists in this profile. Remove or rename it in the profile folder first.');}catch(e){if(e.code!=='ENOENT')throw e;}
  await fs.writeFile(file,bytes,{flag:'wx'});return file;
}
