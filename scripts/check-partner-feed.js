import fs from 'node:fs/promises';
import path from 'node:path';
import { validateGlobalPartners } from '../modules/partners/global-partner-store.js';
import { validatePartnerAssets } from './partner-assets.js';
const dir = path.resolve(process.argv[2] || 'partner-feed');
const partners = validateGlobalPartners(JSON.parse((await fs.readFile(path.join(dir,'partners.json'),'utf8')).replace(/^\uFEFF/,'')));
await validatePartnerAssets(dir,partners);
console.log(`Feed valid: ${partners.length} official partner(s).`);
