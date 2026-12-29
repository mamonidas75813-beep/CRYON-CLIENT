import fs from 'node:fs/promises';
const old=(await fs.readFile('VERSION.txt','utf8')).trim();
const next=process.argv[2];
const stable=/^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})$/;
if(!stable.test(next)||!stable.test(old))throw Error('Use node scripts/bump-launcher.mjs X.Y.Z');
const a=old.split('.').map(Number),b=next.split('.').map(Number);
const i=a.findIndex((n,j)=>n!==b[j]);
if(i<0||b[i]<=a[i])throw Error('Choose a newer stable version.');
const edits=[];
for(const file of ['VERSION.txt','package.json','package-lock.json','src-tauri/tauri.conf.json','src-tauri/Cargo.toml','src/renderer/app.js']){
 let data=await fs.readFile(file,'utf8');
 if(!data.includes(old))throw Error('Version mismatch in '+file);
 if(file==='package-lock.json'){
   const lock=JSON.parse(data);
   if(lock.version!==old||lock.packages[''].version!==old)throw Error('Unexpected lockfile version');
   lock.version=next;lock.packages[''].version=next;
   data=JSON.stringify(lock,null,2)+'\n';
 } else data=data.replaceAll(old,next);
 edits.push([file,data]);
}
for(const [file,data] of edits)await fs.writeFile(file,data);
console.log('CRYON CLIENT '+next+' ready to commit. Run Publish auto-update after pushing.');
