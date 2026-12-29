import test from 'node:test';
import assert from 'node:assert/strict';
import { getDownloadProgress } from '../modules/launcher/download-progress.js';
test('Play download fill follows reported measured counts, not a timer',()=>{
  assert.equal(getDownloadProgress({total:{amount:200},downloaded:{amount:0}}),0);
  assert.equal(getDownloadProgress({total:{amount:200},downloaded:{amount:75}}),37);
  assert.equal(getDownloadProgress({total:{amount:200},downloaded:{amount:200}}),100);
  assert.equal(getDownloadProgress({total:10,downloaded:11}),100);
});
test('unknown or invalid download totals stay indeterminate',()=>{
  for(const payload of [{},{total:{amount:0},downloaded:{amount:1}},{total:100},{total:100,downloaded:-1},{total:{amount:2,unit:'MB'},downloaded:{amount:100,unit:'KB'}}]) assert.equal(getDownloadProgress(payload),null);
});
import { createLaunchDownloadProgress } from '../modules/launcher/download-progress.js';
test('aggregate version download uses bytes across independent EML batches',()=>{
  const p=createLaunchDownloadProgress();
  assert.equal(p.update('launch_download',{total:{amount:3,size:1000}}),0);
  assert.equal(p.update('download_progress',{total:{amount:1,size:600},downloaded:{amount:0,size:300}}),30);
  assert.equal(p.update('download_end',{downloaded:{amount:1,size:600}}),60);
  assert.equal(p.update('download_end',{downloaded:{amount:0,size:0}}),60);
  assert.equal(p.update('download_progress',{total:{amount:2,size:400},downloaded:{amount:1,size:100}}),70);
  assert.equal(p.update('download_end',{downloaded:{amount:2,size:400}}),100);
  p.reset();
  assert.equal(p.update('launch_download',{total:{amount:0,size:0}}),null);
});
