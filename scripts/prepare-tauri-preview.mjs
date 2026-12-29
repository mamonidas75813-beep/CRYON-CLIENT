import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'src-tauri','resources'),backend=path.join(out,'backend');
await fs.rm(out,{recursive:true,force:true});await fs.mkdir(backend,{recursive:true});
for(const name of ['assets','configs','modules','src']) await fs.cp(path.join(root,name),path.join(backend,name),{recursive:true});
await fs.mkdir(path.join(backend,'tauri'));await fs.copyFile(path.join(root,'tauri','host.mjs'),path.join(backend,'tauri','host.mjs'));
let main=await fs.readFile(path.join(backend,'src','main.js'),'utf8');
const importLine="import { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, nativeImage, protocol } from 'electron';";
if(!main.includes(importLine))throw Error('Existing Electron host changed: review compatibility port.');
main=main.replace(importLine,importLine.replace("'electron'","'../tauri/host.mjs'"));
await fs.writeFile(path.join(backend,'src','main.js'),main);
const preloadFile=path.join(backend,'src','preload.cjs');
let preload=await fs.readFile(preloadFile,'utf8');
const preloadImport="const { contextBridge, ipcRenderer } = require('electron');";
if(!preload.includes(preloadImport))throw Error('Renderer IPC bridge changed: review Tauri adapter.');
const adapter=await fs.readFile(path.join(root,'tauri','web-bridge.js'),'utf8');
preload=preload.replace(preloadImport,adapter);
await fs.writeFile(path.join(backend,'src','renderer','tauri-bridge.js'),preload);
let html=await fs.readFile(path.join(backend,'src','renderer','index.html'),'utf8');
html=html.replace('<script type="module" src="app.js"></script>','<script src="tauri-bridge.js"></script>\n  <script type="module" src="app.js"></script>');
html=html.replace('<title>CRYON CLIENT</title>','<title>CRYON CLIENT</title>');
// No untrusted renderer code gets native Tauri APIs. Web bridge restricts external URLs.
await fs.writeFile(path.join(backend,'src','renderer','index.html'),html);
const pkg=JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
await fs.writeFile(path.join(backend,'package.json'),JSON.stringify({name:'cryon-tauri-backend',private:true,type:'module',version:pkg.version,dependencies:{'eml-lib':'2.7.4'}},null,2));
// Copy a known lockfile's exact EML dependency closure, excluding Electron, updater and dev dependencies.
const originalLock=JSON.parse(await fs.readFile(path.join(root,'package-lock.json'),'utf8'));
const packages={'':{name:'cryon-tauri-backend',version:pkg.version,dependencies:{'eml-lib':'2.7.4'}}};
function include(name,parent=''){
 const candidates=[];let scope=parent;
 while(scope){candidates.push(scope+'/node_modules/'+name);const index=scope.lastIndexOf('/node_modules/');if(index<0)break;scope=scope.slice(0,index);}
 candidates.push('node_modules/'+name);
 const key=candidates.find(k=>originalLock.packages[k]);if(!key)throw Error('Missing locked dependency '+name);
 if(packages[key])return;
 const entry={...originalLock.packages[key]};delete entry.dev;delete entry.devOptional;delete entry.peer;packages[key]=entry;
 for(const dep of Object.keys(entry.dependencies||{}))include(dep,key);
}
include('eml-lib');
await fs.writeFile(path.join(backend,'package-lock.json'),JSON.stringify({name:'cryon-tauri-backend',version:pkg.version,lockfileVersion:3,requires:true,packages},null,2)+'\n');
if(!process.argv.includes('--stage-only')){
 if(process.platform!=='win32')throw Error('Run actual Tauri packaging on Windows x64.');
 // node executable comes from actions/setup-node or the developer's official Node installation.
 await fs.copyFile(process.execPath,path.join(out,'node.exe'));
 const r=spawnSync('npm.cmd',['ci','--omit=dev','--omit=optional','--ignore-scripts','--no-audit','--no-fund','--legacy-peer-deps'],{cwd:backend,stdio:'inherit',shell:true});
 if(r.status!==0)throw Error('Backend dependency install failed');
}
// Exclude source/dev art not referenced by renderer or starter pack (keep every existing runtime asset).
console.log('Staged Cryon Tauri backend; EML dependencies:',Object.keys(packages).length-1);
