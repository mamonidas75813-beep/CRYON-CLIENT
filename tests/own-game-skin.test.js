import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import {syncOwnGameSkin} from '../modules/cosmetics/own-game-skin.js';
test('own skin enabled once, username placeholder retained, switching removes only prior managed skin',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'cryon-own-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const skin={bytes:await fs.readFile(new URL('../assets/default-skins/steve.png',import.meta.url))};
 assert.equal((await syncOwnGameSkin(root,'PlayerOne',skin)).status,'missing-mod');
 await fs.mkdir(path.join(root,'mods'));await fs.writeFile(path.join(root,'mods','CustomSkinLoader-test.jar'),'');
 assert.equal((await syncOwnGameSkin(root,'PlayerOne',skin)).status,'not-enabled');
 const a=await syncOwnGameSkin(root,'PlayerOne',skin,{enable:true});assert.equal(a.status,'ready');
 const cfg=JSON.parse(await fs.readFile(path.join(root,'CustomSkinLoader','CustomSkinLoader.json'),'utf8'));assert.equal(cfg.loadlist[0].skin,'CryonOwnSkin/skins/{USERNAME}.png');assert.equal(cfg.loadlist[1].name,'Mojang');
 const b=await syncOwnGameSkin(root,'PlayerTwo',skin);assert.equal(b.status,'ready');assert.deepEqual(await fs.readFile(b.file),skin.bytes);await assert.rejects(fs.stat(a.file));
});
