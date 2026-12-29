import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const [file,version]=process.argv.slice(2);
if(!file||!/^\d+\.\d+\.\d+$/.test(version||''))throw new Error('Usage: node scripts/release-metadata.js signed-setup.exe VERSION');
const filename=path.basename(file);if(filename!==`CRYON-CLIENT-Setup-${version}.exe`)throw new Error('Unexpected release installer filename');
const bytes=await fs.readFile(file),sha512=createHash('sha512').update(bytes).digest('base64');
const metadata={version,files:[{url:filename,sha512,size:bytes.length}],path:filename,sha512,releaseDate:new Date().toISOString()};
// JSON is valid YAML and avoids unsafe YAML interpolation. Hash FINAL signed bytes.
await fs.writeFile(path.join(path.dirname(file),'latest.yml'),JSON.stringify(metadata,null,2)+'\n');
