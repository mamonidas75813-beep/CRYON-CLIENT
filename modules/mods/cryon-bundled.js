import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { getGameInstancePath } from '../launcher/paths.js';
import { getCryonBuild } from '../launcher/cryon-builds.js';
import { importLocalMod, listInstalledMods, replaceVerifiedBundledMod } from './modrinth.js';

/** Save pending bundled files separately so completed installs stay removed. */
export async function installBundledCryonMods(settings, assetRoot, { onProgress, retry=false } = {}) {
  const build = getCryonBuild(settings.minecraftVersion, settings.loader);
  if (!build) throw new Error('No bundled Cryon build for this Minecraft version and loader.');
  const root = getGameInstancePath(settings);
  await fs.mkdir(root, { recursive: true });
  const marker=path.join(root,'.cryon-bundled-mods-attempted');
  const included=build.mods.map(mod=>mod.id);
  let pending=[...included];
  const saveProgress=async()=>{
    await fs.writeFile(marker+'.tmp',JSON.stringify({pending,included}),{mode:0o600});
    await fs.rename(marker+'.tmp',marker);
  };
  const empty={alreadyAttempted:true,installed:0,skipped:0,failed:0,results:[]};
  if (retry && await fs.lstat(path.join(root,'.cryon-mods-cleared')).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  })) return empty;
  if (retry) {
    const old=await fs.readFile(marker,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
    // Legacy timestamps cannot distinguish a deletion from a failed install.
    if (old!==null) {
      // Old packs offered only HUD and Menu. Add new IDs once, without
      // re-creating any previously offered mod that the player removed.
      const saved=old.trimStart().startsWith('{')?JSON.parse(old):{pending:[]};
      const known=saved.included ?? ['cryonhud','cryonmenu'];
      if(!Array.isArray(saved.pending)||!Array.isArray(known))throw Error('Invalid Cryon install record');
      pending=included.filter(id=>saved.pending.includes(id)||!known.includes(id));
      if(!pending.length)return empty;
      await saveProgress();
    }
  }
  try { if(!retry || !(await fs.stat(marker).catch(()=>null)))await fs.writeFile(marker,JSON.stringify({pending,included}),{flag:'wx',mode:0o600}); }
  catch (error) { if (error.code === 'EEXIST') return { alreadyAttempted: true, installed: 0, skipped: 0, failed: 0, results: [] }; throw error; }
  const results = [];
  for (const mod of build.mods) {
    if(!pending.includes(mod.id))continue;
    let result = { name: mod.name, filename: mod.filename };
    try {
      const installed = await listInstalledMods(settings);
      // Refuse to introduce duplicate mod IDs into a reused game folder.
      if (installed.some(row => row.filename.toLowerCase().startsWith(mod.id))) {
        result.status = 'already-present';
      } else {
        const source = path.join(assetRoot, 'Fabric', settings.minecraftVersion, mod.filename);
        const bytes = await fs.readFile(source);
        if (crypto.createHash('sha256').update(bytes).digest('hex') !== mod.sha256) throw new Error('Bundled JAR checksum mismatch.');
        const imported = await importLocalMod(settings, source);
        result = { ...result, filename: imported.filename, status: 'installed' };
      }
    } catch (error) { result.status = 'failed'; result.message = String(error.message || error); }
    if(result.status!=='failed'){
      pending=pending.filter(id=>id!==mod.id);
      await saveProgress();
    }
    results.push(result);
    try { onProgress?.({ ...result, completed: results.length, total: build.mods.length }); } catch { /* progress cannot interrupt install */ }
  }
  return { installed: results.filter(x => x.status === 'installed').length, skipped: results.filter(x => x.status === 'already-present').length, failed: results.filter(x => x.status === 'failed').length, results };
}


export async function upgradeBundledCryonMods(settings, assetRoot) {
  const build = getCryonBuild(settings.minecraftVersion, settings.loader);
  if (!build) return [];
  const results = [];
  for (const mod of build.mods) {
    for (const previous of mod.previous || []) {
      try {
        const source = path.join(assetRoot,'Fabric',settings.minecraftVersion,mod.filename);
        results.push({name:mod.name,...await replaceVerifiedBundledMod(settings,previous,mod,source)});
        if (results.at(-1).status === "updated") break;
      } catch(error) { results.push({name:mod.name,status:'failed',message:String(error.message||error)}); }
    }
  }
  return results;
}
