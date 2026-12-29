import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function feedConfig(repo,publicKey){
  if(!/^[\w-]+\/[\w.-]+$/.test(repo)||repo.includes('..'))throw Error('Invalid GitHub repository');
  const pubkey=String(publicKey||'').trim();
  const decoded=Buffer.from(pubkey,'base64').toString().trim().split(/\r?\n/);
  if(decoded.length!==2||!decoded[0].startsWith('untrusted comment: minisign public key:')||
    Buffer.from(decoded[1],'base64').length!==42)throw Error('Set CRYON_UPDATER_PUBLIC_KEY using SETUP-AUTOUPDATE.cmd first.');
  return {pubkey,requireSignedVersion:true,windows:{installMode:'passive'},
    endpoints:['https://github.com/'+repo+'/releases/latest/download/latest.json']};
}
export function releaseManifest(repo,version,signature){
  if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Expected a stable version.');
  const lines=Buffer.from(signature,'base64').toString().trim().split(/\r?\n/);
  if(lines.length!==4||!lines[2].split('\t').includes('version:'+version))throw Error('Signature has no matching version.');
  const url='https://github.com/'+repo+'/releases/download/v'+version+'/CRYON-CLIENT-Setup-'+version+'.exe';
  return {version,notes:'CRYON CLIENT '+version,pub_date:new Date().toISOString(),platforms:{'windows-x86_64':{signature:signature.trim(),url}}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const repo=process.env.GITHUB_REPOSITORY;
  const updater=feedConfig(repo,process.env.CRYON_UPDATER_PUBLIC_KEY);
  const version=JSON.parse(await fs.readFile('package.json','utf8')).version;
  const config=JSON.parse(await fs.readFile('src-tauri/tauri.conf.json','utf8'));
  if(config.version!==version||(await fs.readFile('VERSION.txt','utf8')).trim()!==version||
      !(await fs.readFile('src-tauri/Cargo.toml','utf8')).includes('version = "'+version+'"'))throw Error('Launcher version mismatch.');
  if(process.argv[2]==='configure'){
    config.plugins={...config.plugins,updater};
    await fs.writeFile('src-tauri/tauri.conf.json',JSON.stringify(config,null,2)+'\n');
  }else if(process.argv[2]==='manifest'){
    const signature=await fs.readFile('release-out/CRYON-CLIENT-Setup-'+version+'.exe.sig','utf8');
    const keyId = value => Buffer.from(Buffer.from(value,'base64').toString().split(/\r?\n/)[1]||'','base64').subarray(2,10);
    if(!keyId(updater.pubkey).equals(keyId(signature)))throw Error('Signing identity does not match installer public key.');
    await fs.writeFile('release-out/latest.json',JSON.stringify(releaseManifest(repo,version,signature),null,2)+'\n');
  }else throw Error('Use configure or manifest');
}
