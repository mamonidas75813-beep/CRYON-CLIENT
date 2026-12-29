import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { WallpaperStore } from '../modules/appearance/wallpaper-store.js';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'cryon-wallpaper-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const video = path.join(root, 'official.webm');
  const bytes = Buffer.from([0x1a,0x45,0xdf,0xa3,1,2,3,4,5,6,7,8,9,10,11,12]);
  await fs.writeFile(video, bytes);
  const dir = path.join(root, 'managed');
  const store = new WallpaperStore(dir, video);
  await store.init();
  return { root, video, bytes, dir, store };
}
test('bundled background defaults on, persists disable and restores official', async t => {
  const { store, dir, video } = await fixture(t);
  assert.equal(store.get().enabled, true);
  assert.equal(store.get().source, 'official');
  await store.setEnabled(false);
  const reopened = new WallpaperStore(dir, video);
  await reopened.init();
  assert.equal(reopened.get().enabled, false);
  await reopened.useOfficial();
  assert.equal(reopened.get().enabled, true);
  assert.throws(() => reopened.setEnabled('true'), TypeError);
});
test('custom wallpaper is copied, persists and cannot access arbitrary paths', async t => {
  const { store, root, dir, video } = await fixture(t);
  const input = path.join(root, 'custom.mp4');
  const bytes = Buffer.from('0000ftyp1234567890');
  await fs.writeFile(input, bytes);
  const selected = await store.importCustom(input);
  assert.equal(selected.name, 'custom.mp4');
  assert.equal(selected.source, 'custom');
  await fs.unlink(input);
  const reopened = new WallpaperStore(dir, video);
  await reopened.init();
  assert.deepEqual(reopened.get(), selected);
  const response = await reopened.response(new Request(selected.url));
  assert.equal(response.headers.get('Content-Type'), 'video/mp4');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
  for (const invalid of ['cryon-wallpaper://else/official', 'cryon-wallpaper://media/secret.txt', 'cryon-wallpaper://media/official?path=x']) {
    assert.equal((await reopened.response(new Request(invalid))).status, 404);
  }
  await reopened.useOfficial();
  assert.equal((await reopened.response(new Request(selected.url))).status, 404);
});
test('byte-range and HEAD replies support video seeking', async t => {
  const { store, bytes } = await fixture(t);
  const url = store.get().url;
  for (const [range, start, end] of [['bytes=0-5',0,5],['bytes=7-',7,15],['bytes=-4',12,15],['bytes=14-999',14,15]]) {
    const reply = await store.response(new Request(url,{ headers:{ Range:range } }));
    assert.equal(reply.status,206);
    assert.equal(reply.headers.get('Content-Range'), 'bytes '+start+'-'+end+'/16');
    assert.deepEqual(Buffer.from(await reply.arrayBuffer()),bytes.subarray(start,end+1));
  }
  for (const range of ['bytes=20-', 'bytes=9-1', 'bytes=-0','bytes=1-2,4-5']) assert.equal((await store.response(new Request(url,{ headers:{ Range:range } }))).status,416);
  const head = await store.response(new Request(url,{ method:'HEAD' }));
  assert.equal(head.status,200); assert.equal(head.headers.get('content-length'),'16'); assert.equal(head.body,null);
});
test('reject invalid imports without replacing current preferences', async t => {
  const { store, root } = await fixture(t);
  const initial = store.get();
  const bad = path.join(root, 'wrong.mp4'); await fs.writeFile(bad, 'not a real video');
  await assert.rejects(store.importCustom(bad), /valid MP4/);
  await assert.rejects(store.importCustom(path.join(root,'bad.exe')), /MP4 or WebM/);
  assert.deepEqual(store.get(), initial);
});
