import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const [main,html,renderer,css]=await Promise.all(['src/main.js','src/renderer/index.html','src/renderer/app.js','src/renderer/natural-edition.css'].map(p=>readFile(p,'utf8')));
test('create only saves metadata and Play installs the game and starter mods',()=>{
 const create=main.slice(main.indexOf("ipcMain.handle('profiles:create'"),main.indexOf("ipcMain.handle('profiles:duplicate'"));
 const launch=main.slice(main.indexOf("ipcMain.handle('launcher:launch'"),main.indexOf('async function writeLaunchLog'));
 assert.doesNotMatch(create,/installDefaultFabricPerformanceMods|installGameFiles|installBundledCryonMods/);
 assert.match(launch,/await installBundledCryonMods/);
 assert.match(launch,/starter_progress/);
 assert.match(renderer,/setPlayProgress\(payload.phase,pct\)/);
 assert.match(launch,/installDefaultFabricPerformanceMods\(settings,\{retry:true,onProgress\}\)/);
});
test('Store is disabled, and the Play console opens on request',()=>{
 assert.match(html,/data-page="partners"[^>]*>[\s\S]*?data-page="chat"/);assert.match(html,/coming-soon-nav" disabled[^>]*>[\s\S]*?Store/);
 const home=html.slice(html.indexOf('id="page-home"'),html.indexOf('id="page-chat"'));
 assert.match(home,/id="play-button"[\s\S]*?id="home-console-button"/);
 assert.doesNotMatch(home,/id="launch-progress"|id="natural-home-loader"/);
 assert.match(html,/<dialog class="cryon-ui-dialog" id="game-console"[\s\S]*?id="launch-progress" hidden/);
 assert.match(renderer,/api\.stopGame\(run\.startedAt\)/);
 assert.match(css,/#server-workspace\[hidden\]/);
});
test('legacy nature covers and loader icon files are bundled',async()=>{
 const match=renderer.match(/function legacyCoverForVersion\(version\) \{[\s\S]*?\n\}/);
 assert.ok(match);const cover=Function(match[0]+'; return legacyCoverForVersion;')();
 for(let i=1;i<=12;i++){const path=cover('1.'+i+'.2');assert.equal(path,'../../assets/legacy-covers/1.'+i+'.jpg');assert.equal((await readFile(path.replace('../../',''))).readUInt16BE(0),0xffd8);}
 assert.equal(cover('1.13'),null);
 for(const loader of ['vanilla','fabric','forge','neoforge','quilt']){assert.ok(html.includes('assets/loader-icons/'+loader+'.png'));assert.equal((await readFile('assets/loader-icons/'+loader+'.png')).readUInt32BE(0),0x89504e47);}
});
