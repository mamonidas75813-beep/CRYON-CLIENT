import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWallpaperController } from '../src/renderer/wallpaper.js';

class Target extends EventTarget {
  constructor() { super(); this.hidden = true; this.disabled = true; this.checked = false; this.textContent = ''; }
}
function fixture() {
  const nodes = Object.fromEntries(['launcher-wallpaper-video','wallpaper-enabled','wallpaper-name','wallpaper-source','wallpaper-status','wallpaper-custom','wallpaper-reset'].map(name => [name,new Target()]));
  const video = nodes['launcher-wallpaper-video'];
  let visible = false;
  Object.assign(video, { parentElement:{classList:{toggle:(_,v)=>{visible=v;}}}, getAttribute:()=>video.src ?? null,
    removeAttribute:()=>{delete video.src;}, load(){}, pause(){this.paused=true;}, async play(){this.paused=false;} });
  const doc = Object.assign(new EventTarget(), { hidden:false, defaultView:new EventTarget(), getElementById: id=>nodes[id] });
  let prefs = { enabled:true, source:'official', name:'CRYON Winter Fox', url:'cryon-wallpaper://media/official' };
  const api = { getWallpaper:async()=>prefs, setWallpaperEnabled:async enabled=>prefs={...prefs,enabled},
    pickWallpaper:async()=>prefs={enabled:true,source:'custom',name:'Custom video',url:'cryon-wallpaper://media/custom'},
    resetWallpaper:async()=>prefs={enabled:true,source:'official',name:'CRYON Winter Fox',url:'cryon-wallpaper://media/official'} };
  let busy = false;
  const controller = createWallpaperController(doc,api,()=>busy);
  const change = async (name,event) => {nodes[name].dispatchEvent(new Event(event));await new Promise(resolve=>setImmediate(resolve));};
  return {nodes,doc,video,controller,change,visible:()=>visible,setBusy:v=>{busy=v;controller.sync();}};
}
test('animation stays silent, hides on off, and pauses during game/hidden window', async () => {
  const f=fixture(); await f.controller.load();
  assert.equal(f.video.muted,true); assert.equal(f.video.volume,0); assert.equal(f.video.loop,true); assert.equal(f.video.paused,false);
  f.video.dispatchEvent(new Event('loadeddata')); assert.equal(f.visible(),true);
  f.setBusy(true); assert.equal(f.video.paused,true);
  f.setBusy(false); assert.equal(f.video.paused,false);
  f.doc.hidden=true; f.doc.dispatchEvent(new Event('visibilitychange')); assert.equal(f.video.paused,true);
  f.doc.hidden=false; f.doc.dispatchEvent(new Event('visibilitychange')); assert.equal(f.video.paused,false);
  f.nodes['wallpaper-enabled'].checked=false; await f.change('wallpaper-enabled','change');
  assert.equal(f.video.hidden,true); assert.equal(f.video.paused,true); assert.equal(f.video.src,undefined);
  await f.change('wallpaper-custom','click'); assert.equal(f.nodes['wallpaper-name'].textContent,'Custom video');
  await f.change('wallpaper-reset','click'); assert.equal(f.nodes['wallpaper-name'].textContent,'CRYON Winter Fox');
  f.video.dispatchEvent(new Event('error')); assert.equal(f.video.hidden,true);
  assert.match(f.nodes['wallpaper-status'].textContent,/Static wallpaper active/);
  assert.equal(f.nodes['wallpaper-reset'].disabled,false);
});
