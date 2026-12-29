import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const [app,html,css]=await Promise.all(['src/renderer/app.js','src/renderer/index.html','src/renderer/natural-edition.css'].map(p=>readFile(p,'utf8')));
test('release families preserve exact patch releases and exclude snapshots',()=>{
 const slice=app.slice(app.indexOf('function versionFamily('),app.indexOf('function selectCreationFamily('));
 const state={versions:[{id:'1.21.11',type:'release'},{id:'1.21.1',type:'release'},{id:'1.20.4',type:'release'},{id:'1.21.1',type:'release'},{id:'26.1-snapshot-1',type:'snapshot'},{id:'26.1',type:'release'}]};
 const result=vm.runInNewContext(slice+';JSON.stringify([...creationReleaseGroups()].map(([k,v])=>[k,v.map(x=>x.id)]))',{state});
 assert.deepEqual(JSON.parse(result),[['1.21',['1.21.11','1.21.1']],['1.20',['1.20.4']],['26.1',['26.1']]]);
});
test('creation UI supplies exact version selection, all supported loaders, and advanced settings',()=>{
 assert.match(html,/id="new-version-search"/);
 for(const loader of ['vanilla','fabric','forge','neoforge','quilt']) assert.match(html,new RegExp('data-create-loader="'+loader+'"'));
 assert.match(html,/id="new-profile-version"/);assert.match(html,/id="new-profile-advanced"/);
 assert.match(app,/!loaderCompatibility\(version, loader.value\).ok/);
 assert.match(app,/state.profileNameTouched/);
});
test('profile actions and actual live console remain wired',()=>{
 assert.ok(app.indexOf('host.append(create);',app.indexOf('function renderProfiles'))<app.indexOf('for (const profile of visible)',app.indexOf('function renderProfiles')));
 assert.match(app,/openProfileSettings\(profile\)/);
 assert.match(html,/id="play-label">Play</);
 assert.match(app,/dialog.showModal\(\)/);assert.match(app,/log.textContent =/);
 assert.match(css,/#page-home .home-console-button/);
});
test('all-release mode displays every exact release with a selectable card',()=>{
 const source=app.slice(app.indexOf('function versionCardEntries('),app.indexOf('function renderVersionChoices('));
 const result=vm.runInNewContext(source+';JSON.stringify(versionCardEntries(new Map([["1.21",[{id:"1.21.11"},{id:"1.21.1"}]],["1.8",[{id:"1.8.9"}]]]),"","all"))');
 assert.deepEqual(JSON.parse(result).map(x=>x.version),['1.21.11','1.21.1','1.8.9']);
 assert.ok(JSON.parse(result).every(x=>x.exact));
 const search=vm.runInNewContext(source+';JSON.stringify(versionCardEntries(new Map([["1.21",[{id:"1.21.11"},{id:"1.21.1"}]]]),"1.21.1","families"))');
 assert.equal(JSON.parse(search)[0].version,'1.21.1');
});
test('CRYON edition reuses the creation form with the bundled version list',()=>{
 assert.match(html,/data-create-edition="cryon"/);
 assert.match(html,/id="cryon-edition-panel"[^>]*hidden/);
 assert.match(app,/state.creationEdition === 'cryon' \? CRYON_VERSIONS.map/);
 assert.match(app,/\$\('#java-edition-panel'\).hidden = false/);
 assert.match(app,/category: state.creationEdition === 'cryon' \? 'cryon' : 'standard'/);
});
test('every exact patch and family receives bundled CRYON art fallback even offline',()=>{
 const source=app.slice(app.indexOf('function coverSceneForVersion('),app.indexOf('function applyVersionArt('));
 const values=vm.runInNewContext(source+';JSON.stringify(["1.0","1.8.9","1.21.11","26.4.1"].map(coverSceneForVersion))');
 assert.ok(JSON.parse(values).every(x=>Number.isInteger(x)&&x>=0&&x<=5));
 assert.match(css,/premium-version-cover\[data-cover-scene\].*natural-atlas\.png/);
 assert.match(app,/parent.dataset.artSource='CRYON artwork'/);
 assert.match(app,/Official artwork/);
});
test('top bar contains exactly six profile choices and no duplicated loader panel',()=>{
 const start=html.indexOf('class="profile-loader-bar"');
 const end=html.indexOf('id="cryon-edition-panel"',start);
 const bar=html.slice(start,end);
 assert.deepEqual([...bar.matchAll(/data-create-(?:edition|loader)="([^"]+)"/g)].map(m=>m[1]),['cryon','vanilla','fabric','forge','neoforge','quilt']);
 assert.equal([...html.matchAll(/data-create-loader="/g)].length,5);
 assert.ok(start<html.indexOf('id="java-edition-panel"'));
 assert.match(css,/#page-add-version .profile-loader-bar\{display:grid;grid-template-columns:minmax\(0,1.18fr\) repeat\(5,minmax\(0,1fr\)\)/);
});
test('custom client choice forces Fabric and normal choice reopens standard releases',()=>{
 const source=app.slice(app.indexOf('function setCreationEdition('),app.indexOf('function versionFamily('));
 const custom={dataset:{createEdition:'cryon'},classList:{toggle(_k,v){custom.selected=v;}},setAttribute(){}};
 const elements=Object.fromEntries(['#cryon-edition-panel','#java-edition-panel','#new-profile-loader-version','#new-version-search','#new-version-view','#new-profile-loader'].map(k=>[k,{hidden:false,value:''}]));
 const state={versions:[{id:'26.3',type:'release'}]};
 const calls=[];
 const context={$:id=>elements[id],$$:()=>[custom],state,CRYON_VERSIONS:['1.21.11'],versionFamily:v=>v,selectCreationFamily:(_f,v)=>calls.push(v),renderVersionChoices(){}};
 vm.runInNewContext(source+";setCreationEdition('cryon')",context);
 assert.equal(custom.selected,true);assert.equal(elements['#new-profile-loader'].value,'fabric');assert.equal(elements['#new-version-view'].value,'all');
 vm.runInNewContext(source+";setCreationEdition('java')",context);
 assert.equal(custom.selected,false);assert.equal(elements['#cryon-edition-panel'].hidden,true);assert.deepEqual(calls,['1.21.11','26.3']);
 assert.match(app,/setCreationEdition\('java'\);\s*\$\('#new-profile-loader'\).value = button.dataset.createLoader/);
});
