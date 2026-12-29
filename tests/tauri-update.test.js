import test from 'node:test';
import assert from 'node:assert/strict';
import { TauriAdapter } from '../modules/updates/tauri-adapter.js';
import { LauncherUpdater } from '../modules/updates/launcher-updater.js';
import {feedConfig,releaseManifest} from '../scripts/tauri-feed.mjs';

test('native update waits for verification, idle app, unfocused window and grace period',async()=>{
  const commands=[];
  const driver=new TauriAdapter(command=>commands.push(command));
  let time=0,game=true,foreground=true;
  const manager=new LauncherUpdater({enabled:true,updater:driver,version:'1.0.0',now:()=>time,
    canRestart:()=>!game,canAutoRestart:()=>!foreground});
  const check=manager.check();
  driver.receive({type:'available',version:'1.0.1'});
  driver.receive({type:'progress',percent:55});
  assert.equal(manager.snapshot().percent,55);
  assert.throws(()=>driver.quitAndInstall(),/verified/);
  driver.receive({type:'ready',version:'1.0.1'});
  await check;
  assert.equal(manager.snapshot().status,'ready');
  assert.equal(manager.tryAutoInstall(),false);
  time+=60000;
  assert.equal(manager.tryAutoInstall(),false);
  game=false;
  assert.equal(manager.tryAutoInstall(),false);
  foreground=false;
  assert.equal(manager.tryAutoInstall(),true);
  assert.deepEqual(commands,['check','install']);
  driver.receive({type:'failed',message:'Failed to start setup'});
  assert.equal(manager.snapshot().status,'error');
});
test('rejected package cannot install and a later check can succeed',async()=>{
 const driver=new TauriAdapter(()=>{});
 const manager=new LauncherUpdater({enabled:true,updater:driver,version:'1.0.0'});
 const check=manager.check();
 driver.receive({type:'failed',message:'Invalid signature'});
 await check;
 assert.equal(manager.snapshot().status,'error');
 assert.throws(()=>driver.quitAndInstall(),/verified/);
 const retry=manager.check();
 driver.receive({type:'current'});
 await retry;
 assert.equal(manager.snapshot().status,'current');
});
test('no public key or mismatched signed version cannot produce a release',()=>{
 assert.throws(()=>feedConfig('owner/repo',''),/PUBLIC_KEY/);
 assert.throws(()=>releaseManifest('owner/repo','1.0.0','invalid'),/version/);
 assert.throws(()=>releaseManifest('owner/repo','1.0.0-beta','invalid'),/stable/);
});
