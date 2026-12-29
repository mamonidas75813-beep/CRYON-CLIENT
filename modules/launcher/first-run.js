import fs from 'node:fs/promises';
import path from 'node:path';
import { getProfileRuntimePaths } from './paths.js';
import { hasInstalledProfileVersion } from './profile-layout.js';
import { createStarterProfiles, normalizeProfile } from './profiles.js';

const samples = new Set(createStarterProfiles().map(p => p.id));
export async function startupProfiles(settings) {
  const profiles = [];
  for (const profile of settings.profiles) {
    const folder = getProfileRuntimePaths(settings, profile).folder;
    if (!samples.has(profile.id) || await hasInstalledProfileVersion(folder, profile).catch(()=>false)
      || await fs.stat(path.join(folder,'options.txt')).then(s=>s.isFile(),()=>false)) profiles.push(profile);
  }
  if (profiles.length) return profiles;
  // Recover launcher-owned profiles after reinstall even if the settings file was lost.
  const entries = await fs.readdir(settings.gameDirectory,{withFileTypes:true}).catch(()=>[]);
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('.') || profiles.length>=50) continue;
    const folder=path.join(settings.gameDirectory,entry.name);
    try {
      const file=path.join(folder,'.cryon-profile.json');
      const stat=await fs.lstat(file);
      if(!stat.isFile() || stat.size>8192) continue;
      const profile=normalizeProfile(JSON.parse(await fs.readFile(file,'utf8')));
      if ('.'+profile.instanceName===entry.name && !profiles.some(p=>p.id===profile.id)) profiles.push(profile);
    } catch { /* Ignore unrelated folders and invalid metadata. */ }
  }
  return profiles;
}
export async function saveProfileIdentity(settings, profile) {
  const folder=getProfileRuntimePaths(settings,profile).folder;
  await fs.mkdir(folder,{recursive:true});
  await fs.writeFile(path.join(folder,'.cryon-profile.json'),JSON.stringify({...profile,accountId:null}),{mode:0o600,flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e;});
}
