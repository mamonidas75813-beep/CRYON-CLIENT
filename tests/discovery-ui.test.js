import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sortPartnerServersByLiveStatus} from '../modules/partners/partner-ranking.js';
import {validateGlobalPartners} from '../modules/partners/global-partner-store.js';
const app=await readFile('src/renderer/app.js','utf8');
const html=await readFile('src/renderer/index.html','utf8');
test('exact installed project match, including disabled, excludes unidentified local files',()=>{
 const f=Function(app.match(/function matchingInstalled\(projectId, items\) \{[^\n]+\}/)[0]+';return matchingInstalled;')();
 const list=[{projectId:'a',enabled:false},{projectId:'b',enabled:true},{projectId:null,filename:'a.jar'}];
 assert.equal(f('a',list).length,1);assert.equal(f('a',list)[0].enabled,false);assert.equal(f('unknown',list).length,0);
 assert.match(app,/state\.inventoryContext===catalogContext\(\)/);assert.match(app,/seq!==catalogSeq\|\|context!==catalogContext\(\)/);
});
test('live ranking and featured first card',()=>{
 const rows=[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}];assert.deepEqual(sortPartnerServersByLiveStatus(rows,{a:{online:true,playersOnline:20},b:{online:true,playersOnline:300},c:{online:false}}).map(s=>s.id),['b','a','c']);
 assert.match(app,/isPartner && rank === 0/);assert.match(html,/id="partner-manage-feed"/);
});
test('optional banner validated as filename',()=>{
 const row={id:'a',name:'Server A',address:'play.example.com',banner:'banner.png'};
 assert.equal(validateGlobalPartners([row])[0].banner,'banner.png');
 assert.throws(()=>validateGlobalPartners([{...row,banner:'../secret.png'}]),/filename/);
});
