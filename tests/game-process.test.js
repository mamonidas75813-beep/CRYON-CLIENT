import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createManagedLauncher, redactGameArgs } from '../modules/launcher/game-process.js';
class FakeLauncher extends EventEmitter { config={root:'/tmp'}; }
test('tracked child starts only on spawn, streams console, and stops only itself', async()=>{
 const child=new EventEmitter();child.stdout=new EventEmitter();child.stderr=new EventEmitter();child.exitCode=null;child.signalCode=null;
 let kills=0,starts=0,exits=0;child.kill=(signal)=>{assert.equal(signal,'SIGTERM');kills++;return true;};
 const Managed=createManagedLauncher(FakeLauncher,{spawnProcess:()=>child,onStart:()=>starts++,onExit:()=>exits++});
 const instance=new Managed(), logs=[];instance.on('launch_data',line=>logs.push(line));let code;
 instance.on('launch_close',value=>code=value);
 const result=instance.run('java',[]);assert.equal(starts,0);child.emit('spawn');assert.equal(starts,1);
 child.stdout.emit('data',Buffer.from('hello world'));assert.deepEqual(logs,['hello world']);
 assert.equal(instance.stop(),true);assert.equal(instance.stop(),false);assert.equal(kills,1);child.emit('close',null);await result;assert.equal(exits,1);assert.equal(code,0);assert.equal(instance.stop(),false);
});
test('redacts game session arguments',()=>assert.deepEqual(redactGameArgs(['--accessToken','secret','--username','name','--xuid','abc']),['--accessToken','[redacted]','--username','name','--xuid','[redacted]']));
