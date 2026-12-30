import { pipeline } from 'node:stream/promises';
import { writeFileSync, mkdirSync } from 'node:fs';
// Windows-only compatibility host. No Electron or browser engine is loaded here.
import { createInterface } from 'node:readline';
import { TauriAdapter } from '../modules/updates/tauri-adapter.js';
import { EventEmitter } from 'node:events';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataRoot = path.join(process.env.APPDATA || os.homedir(), 'Cryon-Tauri-Preview');
let port = Number(process.env.CRYON_TAURI_PORT || 43827);
const token = process.env.CRYON_TAURI_TOKEN || crypto.randomBytes(32).toString('hex');
if(!/^[a-f0-9]{64}$/.test(token)||!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid private host configuration');
let origin = 'http://127.0.0.1:'+port;
const prefix = '/'+token+'/';
const handlers = new Map(), mediaHandlers = new Map(), clients = new Set();
const rootPaths = { appData:path.join(dataRoot,'instances'), userData:path.join(dataRoot,'state') };
const pkg = JSON.parse(await fs.readFile(path.join(ROOT,'package.json'),'utf8'));
let server, quitting=false, windowInstance=null, focused=true, activeCalls=0;
const nativeUpdater=process.env.CRYON_UPDATE_BRIDGE==='1'
  ? new TauriAdapter(action=>control('updater',{action})) : null;
function control(type,fields={}) { process.stdout.write('CRYON_CONTROL '+JSON.stringify({type,...fields})+'\n'); }
function rewrite(value){
  if(typeof value==='string')return value.replace(/^cryon-(wallpaper|partner):\/\/media\//,(_,kind)=>origin+prefix+'media/'+kind+'/');
  if(Array.isArray(value))return value.map(rewrite);
  if(value&&typeof value==='object' && !Buffer.isBuffer(value))return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rewrite(v)]));
  return value;
}
export const ipcMain={handle(channel,fn){if(handlers.has(channel))throw new Error('Duplicate handler '+channel);handlers.set(channel,fn);}};
export const protocol={registerSchemesAsPrivileged(){},handle(scheme,fn){mediaHandlers.set(scheme,fn);}};
export const app=Object.assign(new EventEmitter(),{
  nativeUpdater,
  updateSafe(){return activeCalls===0;},
  startupFailure(error){
    const code = String(error?.code||error?.name||'unknown').replace(/[^A-Za-z0-9_-]/g,'').slice(0,60);
    const message = String(error?.message||'Startup failed').replaceAll(token,'[redacted]').replace(/[\r\n]/g,' ').slice(0,400);
    try {
      mkdirSync(dataRoot,{recursive:true});
      writeFileSync(path.join(dataRoot,'startup.log'),new Date().toISOString()+' '+code+' '+message+'\n',{mode:0o600});
    }catch{}
    control('startup-error',{code});
  },
  closeDesktop(){control("window",{action:"exit"});},
  isPackaged:false,setName(){},getPath(name){if(!rootPaths[name])throw Error('Unknown app path');return rootPaths[name];},getVersion(){return pkg.version;},getAppPath(){return ROOT;},
  whenReady:async()=>{await Promise.all(Object.values(rootPaths).map(p=>fs.mkdir(p,{recursive:true})));},
  setLoginItemSettings(){/* intentionally unsupported; UI disables toggle */},
  quit(){if(quitting)return;const evt={defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};app.emit('before-quit',evt);if(evt.defaultPrevented)return;quitting=true;for(const c of clients)c.end();server?.close();process.exit(0);}
});
export const safeStorage={isEncryptionAvailable:()=>false,encryptString(){throw Error('Credential storage unavailable in this build');},decryptString(){throw Error('Credential storage unavailable in this build');}};
const base64ps=s=>Buffer.from(s,'utf16le').toString('base64');
const psExe=()=>path.join(process.env.SystemRoot || 'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
async function ps(script,data){if(process.platform!=='win32')throw Error('Native dialogs are Windows-only');const {stdout}=await run(psExe(),['-NoProfile','-NonInteractive','-STA','-EncodedCommand',base64ps('[Console]::OutputEncoding=[Text.Encoding]::UTF8; '+script)],{windowsHide:true,env:{...process.env,CRYON_NATIVE_INPUT:JSON.stringify(data)},maxBuffer:4*1024*1024});return stdout.trim();}
export const dialog={
 async showOpenDialog(...args){
  const opt=args.at(-1)||{};
  const result=await ps(`Add-Type -AssemblyName System.Windows.Forms
$o=$env:CRYON_NATIVE_INPUT|ConvertFrom-Json
if ($o.properties -contains 'openDirectory') { $d=New-Object System.Windows.Forms.FolderBrowserDialog; if($o.title){$d.Description=$o.title}; if($d.ShowDialog() -eq 'OK'){$d.SelectedPath|ConvertTo-Json -Compress}else{'null'} }
else { $d=New-Object System.Windows.Forms.OpenFileDialog; $d.Multiselect=$o.properties -contains 'multiSelections'; if($o.title){$d.Title=$o.title}; if($o.filters){$f=@(); foreach($i in $o.filters){$f+=([string]$i.name+'|'+(($i.extensions|ForEach-Object{'*.'+$_}) -join ';'))};$d.Filter=$f -join '|'}; if($d.ShowDialog() -eq 'OK'){ConvertTo-Json -InputObject @($d.FileNames) -Compress}else{'null'} }`,opt);
  const value=JSON.parse(result||'null');return {canceled:!value,filePaths:value?(Array.isArray(value)?value:[value]):[]};
 },
 async showMessageBox(...args){
  const o=args.at(-1)||{},buttons=o.buttons||['OK'];
  if(buttons.length===1){await ps(`Add-Type -AssemblyName System.Windows.Forms; $o=$env:CRYON_NATIVE_INPUT|ConvertFrom-Json; [void][System.Windows.Forms.MessageBox]::Show(($o.message+"\r\n"+$o.detail),$o.title)`,o);return {response:0};}
  const confirmIndex=buttons.findIndex(b=>!/^cancel$|^later$/i.test(b));const cancelIndex=Number.isInteger(o.cancelId)?o.cancelId:1-confirmIndex;
  const answer=await ps(`Add-Type -AssemblyName System.Windows.Forms; $o=$env:CRYON_NATIVE_INPUT|ConvertFrom-Json; [System.Windows.Forms.MessageBox]::Show(($o.message+"\r\n"+$o.detail+"\r\nYes = "+$o.confirmLabel),'CRYON CLIENT',[System.Windows.Forms.MessageBoxButtons]::YesNo,[System.Windows.Forms.MessageBoxIcon]::Warning,[System.Windows.Forms.MessageBoxDefaultButton]::Button2).ToString()`,{...o,confirmLabel:buttons[confirmIndex]});
  return {response:answer==='Yes'?confirmIndex:cancelIndex};
 }
};
export const shell={
 async openPath(file){try{const resolved=path.resolve(file);await fs.access(resolved);await ps('$o=$env:CRYON_NATIVE_INPUT|ConvertFrom-Json; Start-Process -FilePath $o.file',{file:resolved});return '';}catch(e){return e.message;}},
 async openExternal(raw){const url=new URL(raw);if(url.protocol!=='https:'||url.username||url.password)throw Error('Only HTTPS links supported');await ps('$o=$env:CRYON_NATIVE_INPUT|ConvertFrom-Json; Start-Process -FilePath $o.url',{url:url.href});}
};
// Use Windows GDI+ to decode and resize real PNG bytes; never trust an IHDR alone.
export const nativeImage={createFromBuffer(bytes){
 if(process.platform!=='win32')return {isEmpty:()=>true};
 const decode=(w,h)=>{
  const script=`Add-Type -AssemblyName System.Drawing
$o=[Console]::In.ReadToEnd()|ConvertFrom-Json
$m=[IO.MemoryStream]::new([Convert]::FromBase64String($o.data))
$i=[System.Drawing.Image]::FromStream($m,$true,$true)
try { if($o.width){$b=[System.Drawing.Bitmap]::new($i,[int]$o.width,[int]$o.height);try{$out=[IO.MemoryStream]::new();$b.Save($out,[Drawing.Imaging.ImageFormat]::Png);[Convert]::ToBase64String($out.ToArray())}finally{$b.Dispose()}} else {@{width=$i.Width;height=$i.Height}|ConvertTo-Json -Compress} } finally {$i.Dispose();$m.Dispose()}`;
  const result=spawnSync(psExe(),['-NoProfile','-NonInteractive','-EncodedCommand',base64ps(script)],{windowsHide:true,input:JSON.stringify({data:Buffer.from(bytes).toString('base64'),width:w,height:h}),encoding:'utf8',timeout:12000,maxBuffer:8*1024*1024});
  if(result.status!==0||result.error)throw Error('PNG decode failed');return result.stdout.trim();
 };
 let size;try{size=JSON.parse(decode());}catch{return {isEmpty:()=>true};}
 return {isEmpty:()=>false,getSize:()=>size,resize:({width,height})=>({toPNG:()=>Buffer.from(decode(width,height),'base64')})};
}};
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.woff2':'font/woff2','.ico':'image/x-icon'};
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function readBody(req){let total=0;const parts=[];for await(const chunk of req){total+=chunk.length;if(total>1024*1024)throw Error('Request too large');parts.push(chunk);}return JSON.parse(Buffer.concat(parts).toString('utf8'));}
const allowedRendererModules=new Set(['modules/chat/p2p-protocol.js','modules/chat/account-session.js','modules/launcher/download-progress.js','modules/launcher/cryon-builds.js','modules/partners/partner-ranking.js']);
const permittedLinkHosts=['github.com','minecraft.net','aka.ms','microsoft.com','live.com','xbox.com','modrinth.com','curseforge.com','emlproject.com','playit.gg'];
async function requestHandler(req,res){
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
 if(req.headers.host!=='127.0.0.1:'+port || !req.url?.startsWith(prefix) || req.headers['sec-fetch-site']==='cross-site')return json(res,404,{error:'Not found'});
 const pathname=decodeURIComponent(new URL(req.url,origin).pathname.slice(prefix.length));
 if(pathname==='rpc'){
  if(req.method!=='POST'||req.headers.origin!==origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(res,403,{error:'Denied'});
  if(nativeUpdater?.installing)return json(res,409,{error:'Installing launcher update'});
  activeCalls++;
  res.once('close',()=>{activeCalls--;});
  const {channel,args}=await readBody(req);
  if(typeof channel!=='string'||!Array.isArray(args)||args.length>16)return json(res,400,{error:'Invalid request'});
  if(channel==='auth:login')return json(res,409,{error:'Microsoft sign-in is unavailable in this build. Use the existing Electron launcher for purchased accounts.'});
  if(channel==='settings:save'&&args[0]?.startOnLogin===true)return json(res,409,{error:'Start on login is unavailable in this build.'});
  if(channel==='tauri:external'){
   const url=new URL(args[0]);if(url.protocol!=='https:'||!permittedLinkHosts.some(h=>url.hostname===h||url.hostname.endsWith('.'+h)))return json(res,403,{error:'External host not approved'});
   await shell.openExternal(url.href);return json(res,200,{value:true});
  }
  const handler=handlers.get(channel);if(!handler)return json(res,404,{error:'Unknown action'});
  const value=await handler({},...args);return json(res,200,{value:rewrite(value)});
 }
 if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'Method denied'});
 if(pathname==='events'){
  if(req.method!=='GET')return json(res,405,{error:'Method denied'});
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});res.write(': ready\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return;
 }
 if(pathname.startsWith('media/')){
  const match=/^media\/(wallpaper|partner)\/([a-zA-Z0-9_.-]+)$/.exec(pathname);
  if(!match)return json(res,404,{error:'Not found'});
  const scheme='cryon-'+match[1],handler=mediaHandlers.get(scheme);if(!handler)return json(res,404,{error:'Not found'});
  const result=await handler(new Request(scheme+'://media/'+match[2],{method:req.method,headers:req.headers.range?{range:req.headers.range}:{}}));
  res.writeHead(result.status,Object.fromEntries(result.headers));if(!result.body)return res.end();try { await pipeline(Readable.fromWeb(result.body),res); }
  catch(error){ if(!res.destroyed)res.destroy(error); }
  return;
 }
 if(!/^[A-Za-z0-9_./ -]+$/.test(pathname)||pathname.split('/').some(p=>p==='..'||p==='.'||!p))return json(res,404,{error:'Not found'});
 const allowed=pathname.startsWith('src/renderer/')||pathname.startsWith('assets/')||allowedRendererModules.has(pathname);
 const mime=MIME[path.extname(pathname).toLowerCase()];if(!allowed||!mime)return json(res,404,{error:'Not found'});
 const file=path.join(ROOT,pathname),stat=await fs.stat(file).catch(()=>null);if(!stat?.isFile())return json(res,404,{error:'Not found'});
 const cache=pathname.startsWith('assets/')?'private, max-age=86400, immutable':'no-store';
 const data=req.method==='HEAD'?null:await fs.readFile(file);
 res.writeHead(200,{'Content-Type':mime,'Cache-Control':cache,'Content-Length':stat.size});
 res.end(data);
}
export class BrowserWindow extends EventEmitter{
 constructor(){super();windowInstance=this;this.webContents=Object.assign(new EventEmitter(),{setWindowOpenHandler(){},openDevTools(){},send(channel,payload){const event='data: '+JSON.stringify({channel,payload:rewrite(payload)})+'\n\n';for(const c of clients){if(c.writableLength>2*1024*1024){c.end();clients.delete(c);}else c.write(event);}}});}
 static getAllWindows(){return windowInstance?[windowInstance]:[];}
 isDestroyed(){return false;} isFocused(){return focused;} isMinimized(){return false;}setTitleBarOverlay(){}
 show(){control('window',{action:'show'});}hide(){control('window',{action:'hide'});}focus(){control('window',{action:'focus'});}
 async loadFile(){
  server=http.createServer((req,res)=>requestHandler(req,res).catch(e=>{
    if(res.destroyed)return;
    if(!res.headersSent)json(res,500,{error:String(e.message||e).slice(0,1000)});
    else res.destroy();
  }));
  server.requestTimeout=0;
  const bind=number=>new Promise((resolve,reject)=>{
    function failed(error){server.off('listening',listening);reject(error);}
    function listening(){server.off('error',failed);resolve();}
    server.once('error',failed);
    server.once('listening',listening);
    server.listen(number,'127.0.0.1');
  });
  try{await bind(port);}
  catch(error){
    if(!['EADDRINUSE','EACCES'].includes(error.code))throw error;
    await bind(0);
  }
  port=server.address().port;
  origin='http://127.0.0.1:'+port;
  control('ready',{port,url:origin+prefix+'src/renderer/index.html'});
 }
}
const commands=createInterface({input:process.stdin,crlfDelay:Infinity});
commands.on('line',line=>{
  if(line==='quit')return app.quit();
  try {
    const event=JSON.parse(line);
    if(event.type==='focus')focused=event.focused!==false;
    else nativeUpdater?.receive(event);
  } catch { /* ignore malformed host events */ }
});
commands.on('close',()=>app.quit());

const heart=setInterval(()=>{for(const c of clients)c.write(': heartbeat\n\n');},15000);heart.unref();
