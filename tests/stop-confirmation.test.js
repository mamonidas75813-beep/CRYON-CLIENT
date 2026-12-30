import test from 'node:test';
import assert from 'node:assert/strict';
import { createStopHandler } from '../modules/launcher/game-process.js';
function setup(){
  const counts={dialogs:0,signals:0,events:0};
  const launcher={child:{exitCode:null,signalCode:null},stop(){counts.signals++;this.stopRequested=true;return true;}};
  const state={launcher,startedAt:123};
  let answer=Promise.withResolvers();
  const stop=createStopHandler(()=>state,()=>{counts.dialogs++;return answer.promise;},()=>counts.events++);
  return {counts,state,stop,answer,reset(){return answer=Promise.withResolvers();}};
}
test('50 simultaneous stop requests show one dialog and signal once',async()=>{
  const {stop,answer,counts}=setup();
  const burst=Array.from({length:50},()=>stop(123));
  answer.resolve(true);
  assert.ok((await Promise.all(burst)).every(Boolean));
  assert.equal(await stop(123),false);
  assert.deepEqual(counts,{dialogs:1,signals:1,events:1});
});
test('No leaves game running and allows another attempt',async()=>{
  const t=setup();
  const p=t.stop(123);t.answer.resolve(false);
  assert.equal(await p,false);assert.equal(t.counts.signals,0);
  t.reset().resolve(true);assert.equal(await t.stop(123),true);
  assert.equal(t.counts.dialogs,2);
});
test('stale requests and replies cannot terminate a new session',async()=>{
  const t=setup();
  assert.equal(await t.stop(122),false);
  const p=t.stop(123);await Promise.resolve();
  t.state.startedAt=124;t.state.launcher={...t.state.launcher};
  t.answer.resolve(true);assert.equal(await p,false);
  assert.deepEqual(t.counts,{dialogs:1,signals:0,events:0});
});
test('normal game exit during confirmation does not signal or report a crash',async()=>{
  const t=setup();
  const p=t.stop(123);await Promise.resolve();t.state.launcher.child.exitCode=0;
  t.answer.resolve(true);assert.equal(await p,false);assert.equal(t.counts.signals,0);
});
test('a native dialog failure releases the lock',async()=>{
  const t=setup();const p=t.stop(123);t.answer.reject(new Error('dialog unavailable'));
  await assert.rejects(p,/dialog unavailable/);
  t.reset().resolve(true);assert.equal(await t.stop(123),true);
});
