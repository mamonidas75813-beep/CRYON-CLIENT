import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { saveOfflineSkin, readOfflineSkin, resetOfflineSkin, exportOfflineSkin } from '../modules/cosmetics/offline-skins.js';
const png=await fs.readFile(new URL('../assets/default-skins/steve.png',import.meta.url));
test('offline skin persists per account and reset restores no custom texture',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-skins-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 assert.equal(await readOfflineSkin(dir,'one'),null);
 await saveOfflineSkin(dir,'one',png,'classic');
 assert.deepEqual((await readOfflineSkin(dir,'one')).bytes,png);
 assert.equal(await readOfflineSkin(dir,'two'),null);
 await resetOfflineSkin(dir,'one'); assert.equal(await readOfflineSkin(dir,'one'),null);
 await assert.rejects(saveOfflineSkin(dir,'one',Buffer.from('bad'),'classic'));
});
test('mod export needs compatible mod file and avoids overwriting custom texture',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-skins-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 await assert.rejects(exportOfflineSkin(dir,'Player',png),/install/i);
 await fs.mkdir(path.join(dir,'mods')); await fs.writeFile(path.join(dir,'mods','CustomSkinLoader-test.jar'),'');
 const file=await exportOfflineSkin(dir,'Player',png);assert.deepEqual(await fs.readFile(file),png);
 assert.equal(await exportOfflineSkin(dir,'Player',png),file);
 await fs.writeFile(file,'existing');await assert.rejects(exportOfflineSkin(dir,'Player',png),/different skin/);
 await assert.rejects(exportOfflineSkin(dir,'../oops',png),/Invalid/);
});
