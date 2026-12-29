import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = name => readFile(new URL('../src/renderer/' + name, import.meta.url), 'utf8');
test('Play removes the old profile picker and adjacent button, retaining cards and console', async () => {
  const html = await read('index.html');
  const app = await read('app.js');
  assert.doesNotMatch(html, /class="home-profile-pill"|natural-edit-profile|id="home-profile-menu"|id="home-profile-shortcuts"/);
  assert.doesNotMatch(app, /home-profile-pill|home-profile-menu|home-profile-shortcuts/);
  for (const id of ['play-button','home-console-button','natural-home-profiles']) assert.match(html, new RegExp('id="'+id+'"'));
  assert.match(html, /data-page="profiles"/);
});
test('account toolbar is transparent while notification and account controls remain', async () => {
  const css = await read('natural-edition.css');
  const html = await read('index.html');
  assert.match(css, /\.topbar \.top-actions,\.topbar \.account-chip\{background:transparent!important;backdrop-filter:none!important;border:0!important;box-shadow:none!important\}/);
  for (const id of ['ref-notifications','account-avatar','account-name','account-action']) assert.match(html, new RegExp('id="'+id+'"'));
});
