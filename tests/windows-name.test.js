import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Windows product and launch window use CRYON CLIENT and retain existing identity',()=>{
 const config=JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8'));
 assert.equal(config.productName,'CRYON CLIENT');
 assert.equal(config.identifier,'com.cryonclient.tauripreview');
 assert.match(readFileSync('src-tauri/src/main.rs','utf8'),/\.title\("CRYON CLIENT"\)/);
 assert.match(readFileSync('tauri/host.mjs','utf8'),/'Cryon-Tauri-Preview'/);
});
