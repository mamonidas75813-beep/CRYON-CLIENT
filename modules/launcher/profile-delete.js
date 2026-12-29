import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { getProfileRuntimePaths } from './paths.js';
const RESERVED = new Set(['minecraft','ssh','config','git','cache','local','vscode','nova','cryonclient','gnupg','aws','azure','npm','electron','mozilla','docker','gradle','m2','kube','var']);
async function statOrNull(file) {try{return await fs.lstat(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
export async function checkedProfileFolder(settings, profile, fallback) {
  if(!profile||!settings.profiles.some(p=>p.id===profile.id&&p.instanceName===profile.instanceName))throw new Error('Profile not found.');
  const runtime=getProfileRuntimePaths(settings,profile,fallback);
  if(RESERVED.has(runtime.rootName.toLowerCase())||path.dirname(runtime.folder)!==runtime.parent)throw new Error('Protected or invalid profile folder.');
  if(settings.profiles.some(p=>p.id!==profile.id&&getProfileRuntimePaths(settings,p,fallback).folder.toLowerCase()===runtime.folder.toLowerCase()))throw new Error('Profile folder is shared; cannot safely delete it.');
  const stat=await statOrNull(runtime.folder);
  if(stat){
    if(stat.isSymbolicLink()||!stat.isDirectory())throw new Error('Profile folder is a link or not a directory. Deletion refused.');
    const parent=await fs.realpath(runtime.parent);
    const actual=await fs.realpath(runtime.folder);
    if(path.dirname(actual)!==parent)throw new Error('Profile folder is outside its game directory.');
    const entries=await fs.readdir(runtime.folder);
    const known=['versions','mods','saves','options.txt','libraries','assets','logs','resourcepacks','shaderpacks','.cryon-options-pending','.cryon-bundled-mods-attempted','.nova-mods.json'];
    if(entries.length&&!entries.some(e=>known.includes(e)||e.startsWith('.cryon-')||e.startsWith('.nova-')))throw new Error('Folder does not look like a Minecraft instance. Deletion refused to protect unrelated files.');
  }
  return {...runtime,exists:!!stat};
}
export async function ensureNewProfileFolder(settings,profile,fallback) {
  const runtime=await checkedProfileFolder({...settings,profiles:[...settings.profiles,profile]},profile,fallback);
  if(runtime.exists)throw new Error('A folder already exists for this profile. Choose a different name or move the old folder first.');
  return runtime;
}
export async function deleteProfileWorkspace(settings,profile,fallback,commit) {
  const runtime=await checkedProfileFolder(settings,profile,fallback);
  if(!runtime.exists){await commit();return {folder:runtime.folder};}
  const tomb=path.join(runtime.parent,'.cryon-delete-'+crypto.randomUUID());
  await fs.rename(runtime.folder,tomb);
  try{await commit();}catch(e){await fs.rename(tomb,runtime.folder);throw e;}
  try{await fs.rm(tomb,{recursive:true,force:true,maxRetries:4,retryDelay:250});}
  catch(e){return {folder:runtime.folder,warning:'Windows could not remove all files. Delete the remaining folder manually: '+tomb};}
  return {folder:runtime.folder};
}

export async function ownedProfile(settings, profile, fallback) {
  const runtime=await checkedProfileFolder(settings,profile,fallback);
  if(!runtime.exists)return runtime;
  const marker=path.join(runtime.folder,'.cryon-profile.json');
  const stat=await statOrNull(marker);
  if(!stat?.isFile()||stat.size>8192)throw Error('No verified Cryon ownership record for '+profile.name+'. Folder preserved.');
  const data=JSON.parse(await fs.readFile(marker,'utf8'));
  if(data.id!==profile.id||data.instanceName!==profile.instanceName||data.version!==profile.version||data.loader!==profile.loader)
    throw Error('Profile identity mismatch. Folder preserved.');
  return runtime;
}

// Deliberately separate from the full uninstaller. Never recurse into a profile.
export async function clearProfileMods(settings, profile, fallback) {
  const runtime = await ownedProfile(settings, profile, fallback);
  if (!runtime.exists) return 0;
  const dir = path.join(runtime.folder, 'mods');
  const stat = await statOrNull(dir);
  if (stat && (!stat.isDirectory() || stat.isSymbolicLink() ||
      path.dirname(await fs.realpath(dir)) !== await fs.realpath(runtime.folder))) {
    throw Error('Unsafe mods directory. No files removed.');
  }
  const names = stat ? (await fs.readdir(dir, {withFileTypes:true}))
    .filter(entry => entry.isFile() && /\.jar(?:\.disabled)?$/i.test(entry.name))
    .map(entry => entry.name) : [];
  const manifest = path.join(dir, '.nova-mods.json');
  const info = await statOrNull(manifest);
  if (info && !info.isFile()) throw Error('Unsafe mod manifest. No files removed.');
  const data = info ? JSON.parse(await fs.readFile(manifest,'utf8')) : null;
  // Opt out of unfinished starter downloads even when the first download failed.
  const marker = path.join(runtime.folder,'.cryon-mods-cleared');
  try { await fs.writeFile(marker,profile.id,{flag:'wx'}); }
  catch (err) { if (err.code !== 'EEXIST' || !(await fs.lstat(marker)).isFile()) throw err; }
  let removed = 0;
  try {
    for (const name of names) {
      const file = path.join(dir,name);
      if (!(await fs.lstat(file)).isFile()) continue;
      await fs.unlink(file);
      removed++;
      if (data) {
        delete data[name];
        delete data[name.replace(/\.disabled$/i,'')];
      }
    }
  } finally {
    if (data && removed) {
      const temp = manifest+'.'+crypto.randomUUID()+'.tmp';
      await fs.writeFile(temp,JSON.stringify(data,null,2),{flag:'wx'});
      await fs.rename(temp,manifest);
    }
  }
  return removed;
}
