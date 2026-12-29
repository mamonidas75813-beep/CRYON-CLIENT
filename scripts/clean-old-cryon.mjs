import {readFile,unlink,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {CRYON_BUILDS} from '../modules/launcher/cryon-builds.js';
const root = new URL('../assets/starter-mods/cryon/Fabric/',import.meta.url);
let removed = 0;
for (const [version, build] of Object.entries(CRYON_BUILDS)) {
  for (const mod of build.mods) {
    const dir = new URL(version+'/',root);
    const hash = async url => createHash('sha256').update(await readFile(url)).digest('hex');
    if (await hash(new URL(mod.filename,dir)) !== mod.sha256) throw Error('Invalid replacement '+mod.filename);
    for (const old of mod.previous || []) {
      const file = new URL(old.filename,dir);
      try {
        if (!(await lstat(file)).isFile() || await hash(file) !== old.sha256) {
          console.warn('Preserved modified file',old.filename);
          continue;
        }
        await unlink(file);
        removed++;
      } catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
  }
}
console.log('Removed '+removed+' verified legacy JARs from launcher assets.');
