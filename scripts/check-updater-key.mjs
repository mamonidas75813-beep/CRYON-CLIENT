import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {feedConfig} from './tauri-feed.mjs';
const [, ,file,repo]=process.argv;
const key=feedConfig(repo,readFileSync(file,'utf8')).pubkey;
const vars=JSON.parse(execFileSync('gh',['variable','list','--repo',repo,'--json','name,value'],{encoding:'utf8'}));
const previous=vars.find(v=>v.name==='CRYON_UPDATER_PUBLIC_KEY');
if(previous&&previous.value.trim()!==key)throw Error('Different signing key already configured. Restore your original signing key.');
