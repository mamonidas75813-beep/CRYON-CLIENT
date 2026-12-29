import fs from 'node:fs/promises';
import path from 'node:path';
import { BANNER_LIMIT, validBannerHeader } from '../modules/partners/banner-media.js';
export async function validatePartnerAssets(dir,partners){
 for(const row of partners)for(const [field,name] of [['logo',row.logo],['icon',row.icon],['banner',row.banner]]){
  if(!name)continue;
  const file=path.join(dir,'images',name),stat=await fs.lstat(file);
  if(!stat.isFile()||stat.size>(field==='banner'?BANNER_LIMIT:512*1024))throw new Error(name+': invalid file or exceeds size limit');
  const bytes=await fs.readFile(file);
  if(field==='banner'){if(!validBannerHeader(name,bytes))throw new Error(name+': invalid banner format');continue;}
  if(bytes.length<33||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.toString('ascii',12,16)!=='IHDR')throw new Error(name+': use a PNG up to 512 KB');
  const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  if(!w||!h||w>1024||h>1024||(field==='icon'&&(w!==64||h!==64)))throw new Error(name+': invalid logo/icon dimensions');
 }
}
