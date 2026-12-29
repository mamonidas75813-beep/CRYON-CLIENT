import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateGlobalPartners } from '../modules/partners/global-partner-store.js';
import { validatePartnerAssets } from './partner-assets.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [id,name,address,description='',logo='',icon='',banner='']=process.argv.slice(2);
const file=path.join(root,'partner-feed','partners.json');
const list=JSON.parse(await fs.readFile(file,'utf8'));
if(id==='--remove'){
  if(!name||!list.some(p=>p.id===name))throw new Error('Usage: npm run partner:remove -- PARTNER_ID (existing ID)');
  list.splice(list.findIndex(p=>p.id===name),1);
}else{
  if(!/^[a-z0-9_-]{1,80}$/.test(id||'')||!name||!address)throw new Error('Usage: npm run partner:add -- id "Name" host[:port] "Description" [logo.png] [icon.png] [banner.png|jpg|gif|webp|mp4|webm]');
  const record={id,name,address,description,...(logo?{logo}:{}),...(icon?{icon}:{}),...(banner?{banner}:{})};
  if(list.some(p=>p.id===id))throw new Error('Partner ID already exists; edit the JSON to update it.');
  list.push(record);
}
await validatePartnerAssets(path.join(root,'partner-feed'),validateGlobalPartners(list));
const json=JSON.stringify(list,null,2)+'\n';
const temp=file+'.tmp';await fs.writeFile(temp,json);await fs.rename(temp,file);
console.log('Partner feed updated. Commit and push the JSON to the configured source repository; no launcher release required.');
