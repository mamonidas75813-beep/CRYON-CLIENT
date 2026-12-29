import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../src/renderer/index.html', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/renderer/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/renderer/style.css', import.meta.url), 'utf8');
const classyTheme = await readFile(new URL('../src/renderer/classy-theme.css', import.meta.url), 'utf8');

test('sidebar uses original inline vector icons for each launcher category', () => {
  for (const key of ['home', 'profiles', 'accounts', 'partners', 'mods', 'servers', 'settings']) {
    assert.match(html, new RegExp(`nav-icon-${key}[^>]*><svg`));
  }
});

test('desktop overview is a fixed-height no-page-scroll canvas with responsive fallback', () => {
  assert.match(app, /classList\.toggle\('home-active', page === 'home'\)/);
  assert.match(css, /body\.home-active \{ height: 100vh; height: 100dvh; overflow: hidden; \}/);
  assert.match(css, /@media \(max-width: 900px\)/);
});

test('launch controls retain their base styling', () => {
  assert.match(css, /\.home-launch-button,\s*\.home-launch-button:enabled[\s\S]*?background: linear-gradient\(112deg, #989898/);
});


test('Obsidian neutral theme is loaded after the base stylesheet without changing renderer markup', () => {
  assert.match(html, /href="style\.css"[\s\S]*href="classy-theme\.css"/);
  assert.match(classyTheme, /--bg:\s*#0e0e0e/);
  assert.match(classyTheme, /--panel:\s*#161616/);
  assert.match(classyTheme, /\.home-launch-button,\s*\.home-launch-button:enabled[\s\S]*background: linear-gradient\(112deg, #919191/);
  assert.match(classyTheme, /prefers-reduced-motion/);
});

test('server creation automatically provisions a missing compatible Java runtime', () => {
  assert.match(app, /async function ensureCompatibleServerJava\(\)/);
  assert.match(app, /if \(!compatible && !state\.serverJavaInstallInProgress\)[\s\S]*?await installServerJavaMajor\(required\)/);
  assert.match(app, /async function showServerCreateForm\(\)[\s\S]*?await ensureCompatibleServerJava\(\)/);
  assert.match(app, /\$\('#server-version'\)\.addEventListener\('change', \(\) => ensureCompatibleServerJava\(\)/);
});


test('category selector uses larger FastClient-inspired icon-first navigation', () => {
  assert.match(classyTheme, /\.sidebar\s*\{[\s\S]*?width:\s*100px\s*!important/);
  assert.match(classyTheme, /\.nav-item\s*\{[\s\S]*?height:\s*72px\s*!important/);
  assert.match(classyTheme, /\.nav-icon svg\s*\{[\s\S]*?width:\s*25px\s*!important/);
  assert.match(classyTheme, /\.nav-item\.active:after\s*\{\s*display:\s*none/);
  assert.match(html, /data-page="profiles"/);
  assert.match(html, /data-page="accounts"/);
});


test('Performance is restored to the primary rail; Skins is opened from account cards', () => {
  assert.match(html, /data-page="performance"/);
  assert.doesNotMatch(html, /data-page="cosmetics"/);
  assert.match(html, /data-page="accounts">← Back to accounts/);
  assert.match(app, /const skins = document\.createElement\('button'\)/);
  assert.match(app, /skins\.textContent = '▣  Skins'/);
  assert.match(app, /const selected = await api\.selectAccount\(account\.id\)/);
  assert.match(app, /showPage\('cosmetics'\)/);
  assert.match(app, /page === 'cosmetics' \? 'accounts'/);
  assert.match(app, /cosmetics: 'Skins'/);
  assert.match(classyTheme, /\.account-skins-button/);
  assert.match(classyTheme, /\.account-row-context-menu/);
});


test('Partners is a dedicated directory with separate featured and personal server categories', () => {
  assert.match(html, /data-page="partners"/);
  assert.match(html, /id="page-partners"/);
  assert.match(html, /id="partner-directory-grid"/);
  assert.match(html, /id="partner-directory-search"/);
  assert.match(html, /data-partner-tab="partners"/);
  assert.match(html, /data-partner-tab="community"/);
  assert.match(app, /function renderPartnerDirectory\(\)/);
  assert.match(app, /async function launchSelectedServer\(server, button\)/);
  assert.match(app, /await launchProfile\(profile\.id, server\.id, button\)/);
  assert.ok(app.includes("const preferredId = state.settings?.activeProfileId"));
  assert.match(classyTheme, /\.partner-directory-grid\s*\{[\s\S]*?grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});

test('direct server launch passes EML-compatible Minecraft args and records the join target', async () => {
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /const serverLaunchArgs = launchServer \? buildServerLaunchArgs\(launchServer, request\.version\) : \[\]/);
  assert.match(main, /minecraft:\s*\{[^}]*args:\s*serverLaunchArgs/s);
  assert.match(main, /Direct multiplayer launch requested:/);
});

test('Partner directory uses the Natural Edition list and visible Join actions', () => {
  assert.match(html, /<h1>Partners<\/h1>/);
  assert.match(html, /placeholder="Search partners/);
  assert.match(html, /Become a Partner/);
  assert.match(html, /data-partner-tab="partners"/);
  assert.match(html, /data-partner-tab="community"/);
  assert.match(html, /id="partner-directory-grid"/);
  assert.match(classyTheme, /\.partner-directory-grid\s*\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/s);
  assert.match(classyTheme, /\.partner-tile-play\s*\{[^}]*opacity:1\s*!important/s);
  assert.match(app, /play\.addEventListener\('click',[\s\S]*?launchSelectedServer\(server, play\)/);
});

test('Partner PLAY reports Minecraft start at the actual process launch event and explains offline-account limits', async () => {
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(app, /Only servers that allow offline-mode authentication will accept it/);
  assert.match(main, /onStart: \(\) => \{[\s\S]*?state: 'starting', startedAt: gameStartedAt/);
  assert.doesNotMatch(main, /await launcher\.launch\(\);[\s\S]*?send\('launcher:status', \{ state: 'starting'/);
  assert.match(main, /EML resolved Minecraft process arguments/);
  assert.match(main, /quickPlay\/cryon-partner-last-join\.json/);
});


test('overview right rail contains only partner servers and no unrelated quick-access cards', () => {
  const homeRail = html.match(/<aside class="home-rail"[\s\S]*?<\/aside>/)?.[0] || '';
  assert.match(homeRail, /id="partner-server-list"/);
  assert.doesNotMatch(homeRail, /rail-community|rail-store|rail-link|rail-status|partner-view-all/);
});

test('partner PLAY action is rendered in a separate row under the server logo', () => {
  assert.match(app, /actions\.className='network-actions';actions\.append\(play\)/);
  assert.match(classyTheme, /\.partner-tile-action-row/);
  assert.match(classyTheme, /\.partner-tile-play\s*\{[\s\S]*?position:static !important/);
});

test('partner page defaults to live ranking and has a live status refresh', () => {
  assert.match(html, /id="partner-sort-toggle" type="button" data-sort="live"/);
  assert.match(app, /sortPartnerServersByLiveStatus\(servers, state\.partnerServerStatus\)/);
  assert.match(app, /setInterval\(\(\) => loadPartnerServers\(\)\.catch\(\(\) => \{\}\), 60000\)/);
});

test('Emerald Glass restores nine linked categories and a search-free topbar', async () => {
  const theme = await readFile(new URL('../src/renderer/emerald-glass.css', import.meta.url), 'utf8');
  assert.match(html, /href="classy-theme\.css"[\s\S]*href="emerald-glass\.css"/);
  const nav = html.match(/<nav class="nav-list"[\s\S]*?<\/nav>/)[0];
  assert.equal([...nav.matchAll(/data-page="/g)].length, 9);
  const header = html.match(/<header class="topbar"[\s\S]*?<\/header>/)[0];
  assert.doesNotMatch(header, /type="search"/);
  assert.match(theme, /\.sidebar \.nav-item \{[^}]*background:transparent!important/);
  assert.match(html, /id="profile-search" type="search" aria-label="Search profiles"/);
  assert.match(html, /id="account-search" type="search" hidden/);
  assert.match(html, /class="partner-directory-search"/);
  assert.match(html, /id="catalog-browse-panel">\s*<div class="catalog-search-tools"/);
  assert.doesNotMatch(html, /id="glass-profile-editor"|id="profile-account-assignments"/);
  assert.match(app, /api\.updateActiveProfile\(\{ name: nextName\.trim\(\)/);
  assert.match(app, /buildGlassSettingsNavigation\(\)/);
});

test('Obsidian uses black Play and measured neutral download fill, retaining wallpaper',async()=>{
 const natural=await readFile(new URL('../src/renderer/natural-edition.css',import.meta.url),'utf8');
 assert.match(natural,/#play-button:not\(\.game-running\):not\(\.is-preparing\)[\s\S]*?background:linear-gradient\(145deg,#303030,#171717\)/);
 assert.match(natural,/\.play-download-fill::-webkit-progress-value\s*\{background:linear-gradient\(90deg,#535353,#777777\)/);
 assert.match(html,/data-accent="#d4d4d4"/);
 assert.doesNotMatch(html,/data-accent="#97f2dc"/);
 assert.match(html,/id="launcher-wallpaper-video"/);
});

test('account row selects the default and last click wins',async()=>{
 const {runInNewContext}=await import('node:vm');
 const state={accounts:[{id:'a'},{id:'b'}]};
 const saved=[];
 const choose=runInNewContext(app.slice(app.indexOf('let accountQueue ='),app.indexOf('function renderAccounts()'))+'\nchooseAccount',{
   state,api:{selectAccount:async id=>{
     if(id==='a')await new Promise(resolve=>setTimeout(resolve,10));
     saved.push(id);
     return {id};
   }},updateAccount:account=>{state.account=account;},renderAccounts:()=>{}
 });
 await Promise.all(state.accounts.map(choose));
 assert.deepEqual(saved,['a','b']);
 assert.equal(state.refAccountId,'b');
 assert.equal(state.account.id,'b');
 assert.equal(state.accounts.filter(a=>a.active)[0].id,'b');
 assert.match(app,/row\.addEventListener\('click', e => \{\s+if \(!e.target.closest\('button, .account-row-context-menu'\)\) chooseAccount\(account\)/);
 assert.doesNotMatch(html,/id="ref-account-default"/);
});
