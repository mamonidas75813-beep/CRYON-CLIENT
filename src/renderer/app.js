import { createLaunchDownloadProgress } from '../../modules/launcher/download-progress.js';
import { CRYON_VERSIONS, getCryonBuild, isCryonLoaderBuildSupported } from '../../modules/launcher/cryon-builds.js';
import { initializeChat } from './chat.js';
import { createWallpaperController } from './wallpaper.js';
import { drawPlayer } from './player-render.js';
import { comparePinned, sortPartnerServersByLiveStatus } from '../../modules/partners/partner-ranking.js';
const api = window.nova;
const launchDownload = createLaunchDownloadProgress();
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const state = { settings: null, account: null, accounts: [], versions: [], selectedPreset: 'balanced', performance: null, installedMods: [], modBackups: [], modUpdates: [], modType: 'mod', catalogView: 'browse', catalogLoaded: false, catalogResults: [], selectedWorldFolder: '', profileNameTouched: false, selectedAuthMethod: 'microsoft', servers: [], selectedServerId: null, serverTab: 'overview', serverSystemInfo: null, serverJavaRuntimes: [], serverOnlineSince: {}, serverJavaInstallInProgress: false, serverLogs: [], serverFilePath: '', selectedServerFile: null, serverMonitorTimer: null, serverMetricsRefreshing: false, serverMemoryInitialized: false, playitStatus: null, playitClaimUrl: null, playitDownloading: false, javaInstallInProgress: false, selectedSkin: null, currentSkin: null, skinUploading: false, partnerTab: 'partners', partnerServers: [], communityServers: [], partnerServerStatus: {}, partnerPingTimer: null, partnerServersLoaded: false };
let partnerLoadSequence = 0;
const PRESETS = {
  low: { name: 'Low-end PC', renderDistance: 6, particles: 'minimal', entityDistance: 50, clouds: false, smoothLighting: false, vSync: false, fullscreen: false },
  balanced: { name: 'Balanced', renderDistance: 10, particles: 'decreased', entityDistance: 75, clouds: false, smoothLighting: true, vSync: false, fullscreen: false },
  high: { name: 'High FPS', renderDistance: 8, particles: 'minimal', entityDistance: 60, clouds: false, smoothLighting: false, vSync: false, fullscreen: false },
  extreme: { name: 'Extreme FPS', renderDistance: 5, particles: 'minimal', entityDistance: 50, clouds: false, smoothLighting: false, vSync: false, fullscreen: false },
  quality: { name: 'Quality', renderDistance: 16, simulationDistance: 12, particles: 'all', entityDistance: 100, clouds: true, smoothLighting: true, vSync: true, entityShadows: true, biomeBlend: true },
  custom: { name: 'Custom', renderDistance: 10, particles: 'decreased', entityDistance: 75, clouds: false, smoothLighting: true, vSync: false, fullscreen: false },
};

function partnerStatusText(server) {
  const ping = state.partnerServerStatus[server.id];
  if (ping?.online) return `${ping.playersOnline}/${ping.maxPlayers} online${ping.version ? ` · ${ping.version}` : ''}`;
  if (ping) return 'Offline · retrying status';
  return 'Checking server status…';
}

function renderPartnerServers() {
  const host = $('#partner-server-list');
  if (!host) return;
  host.replaceChildren();
  const servers = sortPartnerServersByLiveStatus(state.partnerServers, state.partnerServerStatus);
  // The overview rail shows the configured partner servers only.
  // No placeholder cards are shown; the area stays empty until another partner is added.
  for (const server of servers) {
    const card = document.createElement('article'); card.className = 'partner-server-card featured-partner';
    const logo = document.createElement('div'); logo.className = 'partner-server-logo';
    if (server.logoUrl) {
      const image = document.createElement('img'); image.src = server.logoUrl; image.alt = `${server.name} logo`; image.addEventListener('error', () => { logo.textContent = server.name.slice(0, 1).toUpperCase(); }); logo.append(image);
    } else { const fallback = document.createElement('span'); fallback.textContent = (server.name || 'S').slice(0, 1).toUpperCase(); logo.append(fallback); }
    const info = document.createElement('div'); info.className = 'partner-server-info';
    const titleRow = document.createElement('div'); titleRow.className = 'partner-server-title-row';
    const name = document.createElement('b'); name.textContent = server.name;
    const star = document.createElement('span'); star.className = 'partner-server-star'; star.textContent = '★'; star.title = 'Featured partner'; titleRow.append(star, name);
    const address = document.createElement('small'); address.className = 'partner-server-address'; address.textContent = server.address;
    const status = document.createElement('small'); status.className = 'partner-server-status';
    const ping = state.partnerServerStatus[server.id]; status.dataset.online = ping?.online ? 'true' : ping ? 'false' : 'unknown'; status.textContent = `● ${partnerStatusText(server)}`;
    info.append(titleRow, address, status);
    const actions = document.createElement('div'); actions.className = 'partner-server-actions';
    const play = document.createElement('button'); play.type = 'button'; play.className = 'partner-server-play'; play.textContent = '▶  Join';
    play.addEventListener('click', () => launchSelectedServer(server, play));
    actions.append(play); card.append(logo, info, actions); host.append(card);
  }
}

function makePartnerTile(server, isPartner, rank) {
  const card = document.createElement('article');
  card.className = 'cryon-network-card' + (isPartner && rank === 0 ? ' network-featured' : '');
  card.dataset.serverId = server.id;
  const backdrop = document.createElement('div'); backdrop.className = 'network-art atlas-'+((rank+6)%6);
  const videoBanner=Boolean(server.bannerUrl && server.bannerType?.startsWith('video/'));
  if(server.bannerUrl){
    const media=document.createElement(videoBanner?'video':'img');
    media.src=server.bannerUrl;
    if(videoBanner){card.classList.add('network-video');media.muted=true;media.defaultMuted=true;media.loop=true;media.autoplay=true;media.playsInline=true;media.preload='metadata';}
    else media.alt='';
    media.onerror=()=>{media.remove();};
    backdrop.append(media);
  }
  const shade=document.createElement('div');shade.className='network-shade';
  const identity=document.createElement('div');identity.className='network-identity';
  const logo=document.createElement('div');logo.className='network-logo';logo.textContent=server.name.slice(0,1).toUpperCase();
  if(!videoBanner&&(server.iconUrl||server.logoUrl)){const img=document.createElement('img');img.src=server.logoUrl||server.iconUrl;img.alt='';img.onload=()=>{logo.textContent='';logo.append(img);};}
  const info=document.createElement('div');info.className='network-copy';
  const name=document.createElement('h2');name.textContent=server.name;
  if(isPartner){
    const star=document.createElement('span');
    star.className='partner-server-star';
    star.textContent='★ ';
    star.setAttribute('aria-hidden','true');
    name.prepend(star);
  }
  const ping=state.partnerServerStatus[server.id];const count=document.createElement('span');count.className='network-status';count.dataset.online=ping?.online?'true':ping?'false':'unknown';count.textContent=ping?.online?new Intl.NumberFormat().format(ping.playersOnline)+' online':ping?'Offline':'Checking status';
  const address=document.createElement('small');address.textContent=server.address;
  info.append(name,count,address); if(!videoBanner)identity.append(logo); identity.append(info);
  const rankBadge=document.createElement('span');rankBadge.className='network-rank';rankBadge.textContent=isPartner&&$('#partner-sort-toggle').dataset.sort==='live'&&ping?.online?'#'+(rank+1):isPartner?'Partner':'Saved server';
  const play=document.createElement('button');play.type='button';play.className='network-join';play.textContent='▶ Play';play.addEventListener('click',()=>launchSelectedServer(server,play));
  const actions=document.createElement('div');actions.className='network-actions';actions.append(play);
  if(!isPartner){const remove=document.createElement('button');remove.type='button';remove.className='network-remove';remove.textContent='Remove';remove.addEventListener('click',async()=>{if(!confirm('Remove '+server.name+'?'))return;remove.disabled=true;try{const r=await api.removeCommunityServer(server.id);state.communityServers=r.servers||state.communityServers.filter(x=>x.id!==server.id);delete state.partnerServerStatus[server.id];renderPartnerDirectory();}catch(e){toast(e.message,'error');remove.disabled=false;}});actions.append(remove);}
  card.append(backdrop,shade,rankBadge,identity,actions);
  return card;
}

function renderPartnerDirectory() {
  const host = $('#partner-directory-grid');
  if (!host) return;
  const isPartnerTab = state.partnerTab === 'partners';
  $$('[data-partner-tab]').forEach(button => button.classList.toggle('active', button.dataset.partnerTab === state.partnerTab));
  const add = $('#partner-add-toggle');
  const form = $('#community-server-form');
  if (add) { add.hidden = isPartnerTab; add.textContent = '＋ Add your server'; }
  if (form) form.hidden = isPartnerTab || form.dataset.open !== 'true';

  const query = ($('#partner-directory-search')?.value || '').trim().toLowerCase();
  let servers = (isPartnerTab ? state.partnerServers : state.communityServers)
    .filter(server => `${server.name} ${server.address}`.toLowerCase().includes(query));
  if ($('#partner-sort-toggle')?.dataset.sort === 'name') {
    servers.sort((a, b) => (isPartnerTab && comparePinned(a,b)) || a.name.localeCompare(b.name));
  } else {
    servers = sortPartnerServersByLiveStatus(servers, state.partnerServerStatus);
  }

  const signature=JSON.stringify([isPartnerTab,servers.map(s=>[s.id,s.name,s.address,s.bannerUrl,s.bannerType,s.logoUrl,s.iconUrl])]);
  if(servers.length && host.dataset.bannerSignature===signature && host.children.length===servers.length){
    servers.forEach((server,rank)=>{
      const card=host.children[rank],ping=state.partnerServerStatus[server.id],status=card.querySelector('.network-status');
      status.dataset.online=ping?.online?'true':ping?'false':'unknown';
      status.textContent=ping?.online?new Intl.NumberFormat().format(ping.playersOnline)+' online':ping?'Offline':'Checking status';
      card.querySelector('.network-rank').textContent=isPartnerTab&&$('#partner-sort-toggle').dataset.sort==='live'&&ping?.online?'#'+(rank+1):isPartnerTab?'Partner':'Saved server';
    });return;
  }
  host.dataset.bannerSignature=signature;host.replaceChildren();
  if (!servers.length) {
    const empty = document.createElement('div'); empty.className = 'partner-directory-empty';
    const title = document.createElement('b'); title.textContent = query ? 'No matching servers' : isPartnerTab ? 'Partner servers are coming soon' : 'Your server list is empty';
    const note = document.createElement('small'); note.textContent = query ? 'Try a different name or server address.' : isPartnerTab ? 'Official partners are managed by the CRYON team.' : 'Add your favourite Minecraft server to keep it close.';
    empty.append(title, note); host.append(empty); $('#ref-partner-detail').hidden=true; return;
  }
  if (!servers.some(s=>s.id===state.refPartnerId)) state.refPartnerId=servers[0]?.id;
  servers.forEach((server,rank)=>host.append(makePartnerTile(server,isPartnerTab,rank)));
  $('#ref-partner-detail').hidden=true;
}

async function launchSelectedServer(server, button) {
  const profiles = state.settings?.profiles || [];
  const preferredId = state.settings?.activeProfileId;
  const profile = profiles.find(item => item.id === preferredId) || profiles.find(item => item.id === state.settings?.activeProfileId) || profiles[0];
  if (!profile) {
    toast('Create a Minecraft profile before joining a server.', 'warning');
    showPage('profiles');
    return;
  }
  const account = accountForProfile(profile);
  if (!account) {
    toast(`Assign an account to ${profile.name} before joining ${server.name}.`, 'warning');
    showPage('accounts');
    return;
  }
  if (account.type === 'offline') {
    toast(`Using Local account ${account.username}. Only servers that allow offline-mode authentication will accept it.`, 'warning');
  }
  await launchProfile(profile.id, server.id, button);
}

async function loadPartnerServers(force = false) {
  const sequence = ++partnerLoadSequence;
  try {
    const result = await api.listPartnerServers(force);
    if (sequence !== partnerLoadSequence) return;
    const oldAddresses = new Map([...state.partnerServers, ...state.communityServers].map(server => [server.id, server.address]));
    const nextAddresses = new Map([...(result.partners || []), ...(result.community || [])].map(server => [server.id, server.address]));
    for (const id of Object.keys(state.partnerServerStatus)) if (!nextAddresses.has(id) || oldAddresses.get(id) !== nextAddresses.get(id)) delete state.partnerServerStatus[id];
    const warning = $('#partner-config-error'); warning.hidden = !result.error; warning.textContent = result.error || '';setText('#partner-feed-url',result.feedUrl||'Not configured');const quick=$('#partner-quick-refresh');quick.title=result.error?'Refresh partners — '+result.error:'Refresh partners';
    setText('#partner-sync-status', result.source === 'online' ? 'Synced online · Updates automatically' : result.source === 'cache' ? 'Offline · Last synced list' : 'Bundled partner list');
    const manage=$('#partner-manage-feed');manage.hidden=!result.managementUrl;if(result.managementUrl)manage.href=result.managementUrl;else manage.removeAttribute('href');
    state.partnerServers = Array.isArray(result.partners) ? result.partners : [];
    state.communityServers = Array.isArray(result.community) ? result.community : [];
    state.partnerServersLoaded = true;
    renderPartnerServers(); renderPartnerDirectory();
    refreshPartnerServerStatus().catch(() => {});
  } catch (error) {
    if (sequence !== partnerLoadSequence) return;
    const warning = $('#partner-config-error'); warning.hidden = false; warning.textContent = error.message;
    for (const selector of ['#partner-server-list', '#partner-directory-grid']) {
      const host = $(selector); if (!host) continue;
      host.replaceChildren(); const message = document.createElement('div'); message.className = 'partner-server-empty'; message.textContent = `Could not load server list: ${error.message}`; host.append(message);
    }
  }
}
async function refreshPartnerServerStatus() {
  if (!state.partnerServersLoaded) return;
  const sequence = partnerLoadSequence;
  const servers = [...state.partnerServers, ...state.communityServers];
  await Promise.all(servers.map(async server => {
    let status;
    try { status = await api.pingPartnerServer(server.id); }
    catch { status = { id: server.id, online: false, playersOnline: 0, maxPlayers: 0 }; }
    if (sequence === partnerLoadSequence && [...state.partnerServers, ...state.communityServers].some(item => item.id === server.id && item.address === server.address)) state.partnerServerStatus[server.id] = status;
  }));
  if (sequence !== partnerLoadSequence) return;
  renderPartnerServers(); renderPartnerDirectory();
}

function toast(message, type = 'success') {
  const node = document.createElement('div'); node.className = `toast ${type}`; node.textContent = message;
  $('#toast-host').append(node); setTimeout(() => node.remove(), 4200);
}
function setText(selector, value) { const el = $(selector); if (el) el.textContent = value ?? ''; }
let refPageHistory = ['home'], refPageIndex = 0, refHistoryMove = false;
function showPage(page) {
  if (state.firstProfile) page='add-version';
  if(page==='mods' && state.settings && !state.settings.activeProfileId){page='profiles';toast('Create a profile first.');}
  if (!refHistoryMove && refPageHistory[refPageIndex] !== page) { refPageHistory = refPageHistory.slice(0, refPageIndex + 1); refPageHistory.push(page); refPageIndex++; }
  $('#ref-back').disabled = refPageIndex <= 0; $('#ref-forward').disabled = refPageIndex >= refPageHistory.length - 1;
  document.body.classList.toggle('home-active', page === 'home');
  $$('.page').forEach(node => node.classList.toggle('active', node.id === `page-${page}`));
  const navPage = page === 'add-version' ? 'profiles' : page === 'add-account' || page === 'cosmetics' ? 'accounts' : page;
  $$('.nav-item[data-page]').forEach(node => { const active = node.dataset.page === navPage; node.classList.toggle('active', active); if (active) node.setAttribute('aria-current', 'page'); else node.removeAttribute('aria-current'); });
  $('.main-area').scrollTop = 0;
  const titles = { home: 'Play', profiles: 'Profiles', 'add-version': 'Create Profile', accounts: 'Accounts', 'add-account': 'Add Account', partners: 'Partner Servers', chat: 'Chat', mods: 'Mods & Packs', performance: 'Performance Center', cosmetics: 'Skins', servers: 'Server Studio', settings: 'Settings' };
  setText('#page-title', titles[page] || 'Play');
  if (page === 'home') { renderLiveSkin('home', state.account); if(!Object.keys(versionArtwork).length)loadVersionArtwork(); }
  if (page === 'chat') chatController.setAccount(state.account);
  if (page === 'accounts') renderLiveSkin('account', state.accounts.find(a=>a.id===state.refAccountId)||state.account);
  if (page === 'partners') { renderPartnerDirectory(); loadPartnerServers(); }
  if (page === 'mods') {if(!state.catalogLoaded)loadCatalog('');else refreshMods();}
  if (page === 'performance') renderPerformance();
  if (page === 'cosmetics') refreshCurrentSkin().catch(error => setSkinStatus(error.message, 'error'));
  if (state.serverMonitorTimer) { clearInterval(state.serverMonitorTimer); state.serverMonitorTimer = null; }
  if (page === 'servers') { refreshServerPage().catch(error => toast(error.message, 'error')); state.serverMonitorTimer = setInterval(() => refreshServerMetrics().catch(() => {}), 2500); }
}
function updateProfileFromUI() {
  const version = $('#version-select').value;
  const loader = $('#loader-select').value;
  state.settings.minecraftVersion = version;
  state.settings.loader = loader;
  setText('#profile-tag', loader.toUpperCase());
  setText('#home-version', version);
  setText('#mod-filter-tag', `${loader.toUpperCase()} · ${version}`);
  updateHomeProfileSummary();
  setText('#catalog-profile-name', state.settings?.profiles?.find(item => item.id === state.settings.activeProfileId)?.name || 'CRYON Profile');
  setText('#catalog-profile-meta', `Minecraft ${version} · ${loader.toUpperCase()}`);
  const needsModLoader = state.modType === 'mod';
  const supportsCurrentCategory = !needsModLoader || loader !== 'vanilla';
  $('#mod-search-button').disabled = !supportsCurrentCategory;
  $('#import-local-mod').disabled = needsModLoader && loader === 'vanilla';
  $('#check-mod-updates').disabled = needsModLoader && loader === 'vanilla';
  $('#mod-loader-warning').hidden = supportsCurrentCategory;
  const compatibility = loaderCompatibility(version, loader);
  setText('#compatibility-note', compatibility.message);
  if (!state.gameBusy) { $('#play-button').disabled = !compatibility.ok; setText('#play-label', 'Play'); }
  const launchSub = $('#play-subtitle');
  if (launchSub) launchSub.textContent = loader === 'vanilla' ? 'Minecraft Java Edition' : 'Manage mods & packs';
  const modQuick = $('#home-mods-quick');
  if (modQuick) modQuick.hidden = loader === 'vanilla';
  const modsTab = $('[data-mod-type="mod"]');
  if (modsTab) modsTab.hidden = loader === 'vanilla';
  if (loader === 'vanilla' && state.modType === 'mod') { state.modType = 'resourcepack'; setModType('resourcepack'); }
}
function loaderCompatibility(version, loader) {
  const [major, minor] = version.split('.').map(Number);
  if (loader === 'vanilla') return { ok: true, message: 'Vanilla works across the supported Java Edition versions.' };
  if (loader === 'fabric' && (major < 1 || (major === 1 && minor < 14))) return { ok: false, message: 'Fabric is not available for this legacy version. Choose Forge or Vanilla.' };
  if (loader === 'quilt' && (major < 1 || (major === 1 && minor < 14))) return { ok: false, message: 'Quilt is not available for this legacy version.' };
  if (loader === 'neoforge' && (major < 1 || (major === 1 && minor < 20) || (major === 1 && minor === 20 && Number(version.split('.')[2] || 0) < 2))) return { ok: false, message: 'NeoForge requires Minecraft 1.20.2 or newer.' };
  return { ok: true, message: loader === 'vanilla' ? 'Vanilla profile ready.' : 'A compatible loader build will be detected automatically when possible.' };
}
let inventorySeq=0, catalogSeq=0;
const catalogContext=()=>JSON.stringify([state.settings?.activeProfileId,state.modType,state.modType==='datapack'?state.selectedWorldFolder:'']);
function matchingInstalled(projectId, items) { return items.filter(item=>item.projectId===projectId); }
function updateBrowseInstallBadges(){
  const known=state.inventoryContext===catalogContext();
  $$('#mod-search-results .natural-mod-install').forEach(button=>{
    if(button.dataset.pending==='true')return;
    const matches=known?matchingInstalled(button.dataset.projectId,state.installedMods):[];
    const installed=matches.length>0;
    button.disabled=!known||installed;button.classList.toggle('is-installed',installed);
    button.textContent=!known?'Checking…':installed?'✓ Installed':'Install';
    button.title=installed&&matches.every(x=>!x.enabled)?'Installed but disabled — manage in Installed tab':installed?'Already present in this profile':!known?'Checking profile inventory':'Install compatible release';
  });
}
async function refreshMods() {
  if(!state.settings?.activeProfileId){state.installedMods=[];state.inventoryContext=null;renderInstalledMods();return;}
  const seq=++inventorySeq,context=catalogContext(),type=state.modType,world=state.selectedWorldFolder;
  state.inventoryContext=null;updateBrowseInstallBadges();
  try {
    const items=type==='mod'?await api.listMods():(type==='datapack'&&!world?[]:await api.listCatalogItems(type,world||null));
    if(seq!==inventorySeq||context!==catalogContext())return;
    state.installedMods=items;state.inventoryContext=context;renderInstalledMods();updateBrowseInstallBadges();
    if(type==='mod')setText('#home-mods',items.length);
  }catch(error){if(seq===inventorySeq)toast(error.message,'error');return;}
  if (state.modType === 'mod') await refreshModBackups();
  else {
    const restore = $('#restore-mod-backup'); if (restore) restore.disabled = true;
    const row = $('.mod-backup-row'); if (row) row.hidden = true;
    const tools = $('#import-local-mod'); if (tools) tools.hidden = true;
    const update = $('#check-mod-updates'); if (update) update.hidden = state.modType === 'modpack';
    const backup = $('#backup-mods'); if (backup) backup.hidden = true;
  }
}
function renderInstalledMods() {
  const host = $('#installed-mods'); if (!host) return; host.replaceChildren();
  const type = state.modType;
  setText('#catalog-installed-title', `Installed ${({mod:'Mods',modpack:'Modpacks',resourcepack:'Resource Packs',shader:'Shaders',datapack:'Data Packs'})[type] || 'Items'}`);
  if (!state.installedMods.length) {
    const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = `Nothing installed in this profile yet. Browse Modrinth to add ${type === 'mod' ? 'mods' : `${type} content`}.`; host.append(empty); return;
  }
  for (const item of state.installedMods) {
    const row = document.createElement('div'); row.className = 'installed-row';
    const details = document.createElement('div'); details.className = 'installed-mod-details';
    const name = document.createElement('b'); name.className = 'file-name'; name.textContent = item.title || item.filename;
    const sub = document.createElement('small'); sub.className = 'mod-meta'; sub.textContent = `${item.filename} · ${item.source === 'local' ? 'Local file' : 'Modrinth'}${item.versionNumber ? ` · ${item.versionNumber}` : ''}`;
    details.append(name, sub);
    const label = document.createElement('span'); label.className = `disabled-label ${item.enabled ? 'enabled-label' : ''}`; label.textContent = item.enabled ? 'ENABLED' : 'DISABLED';
    const toggle = document.createElement('button'); toggle.className = 'small-ghost'; toggle.textContent = item.enabled ? 'Disable' : 'Enable';
    toggle.addEventListener('click', async () => {
      toggle.disabled = true;
      try {
        if (type === 'mod') await api.toggleMod(item.filename, !item.enabled);
        else await api.toggleCatalogItem(type, item.filename, !item.enabled, state.selectedWorldFolder || null);
        await refreshMods(); toast(`${item.title || item.filename} ${item.enabled ? 'disabled' : 'enabled'}.`);
      } catch (error) { toast(error.message, 'error'); } finally { toggle.disabled = false; }
    });
    const remove = document.createElement('button'); remove.className = 'small-ghost danger-button'; remove.textContent = type === 'modpack' ? 'Remove file' : 'Remove';
    remove.addEventListener('click', async () => {
      if (!confirm(type === 'modpack' ? `Remove the downloaded modpack archive ${item.filename}? Already installed pack files remain in this profile.` : `Remove ${item.filename} from this profile?`)) return;
      remove.disabled = true;
      try { if (type === 'mod') await api.removeMod(item.filename); else await api.removeCatalogItem(type, item.filename, state.selectedWorldFolder || null); await refreshMods(); toast('Item removed from this profile.'); }
      catch (error) { toast(error.message, 'error'); } finally { remove.disabled = false; }
    });
    if (type === 'modpack') row.append(details, remove); else row.append(details, label, toggle, remove);
    host.append(row);
  }
}
function currentModChannel() { return $('#mod-release-channel')?.value || 'release'; }
const MOD_TYPE_LABELS = { mod: 'Mods', modpack: 'Modpacks', resourcepack: 'Resource Packs', shader: 'Shaders', datapack: 'Data Packs' };
function setModType(type) {
  if (!Object.hasOwn(MOD_TYPE_LABELS, type)) return;
  state.modType = type; state.catalogLoaded = false;refModSeq++;$('#ref-mod-detail').hidden=true;
  const updatesHost = $('#mod-update-results'); if (updatesHost) { updatesHost.hidden = true; updatesHost.replaceChildren(); }
  $$('[data-mod-type]').forEach(button => button.classList.toggle('active', button.dataset.modType === type));
  $('#mod-search-input').placeholder = `Search ${MOD_TYPE_LABELS[type].toLowerCase()}…`;
  setText('#catalog-results-title', `Popular ${MOD_TYPE_LABELS[type]}`);
  const descriptions = { mod: 'Compatible mods for this profile', modpack: 'Modpacks install into this isolated profile', resourcepack: 'Stored in this profile’s resourcepacks folder', shader: 'Stored in this profile’s shaderpacks folder', datapack: 'Choose a saved world to install its data pack' };
  setText('#catalog-category-desc', descriptions[type]);
  const worldWrap = $('#datapack-world-wrapper');
  if (worldWrap) worldWrap.hidden = type !== 'datapack';
  if (type === 'datapack') refreshDatapackWorlds().then(()=>{if(state.modType==='datapack'){if(state.catalogView==='browse')loadCatalog($('#mod-search-input').value.trim());else refreshMods();}}); else state.selectedWorldFolder = '';
  const importButton = $('#import-local-mod'); if (importButton) importButton.hidden = type !== 'mod';
  const updateButton = $('#check-mod-updates'); if (updateButton) updateButton.hidden = type === 'modpack';
  const backupButton = $('#backup-mods'); if (backupButton) backupButton.hidden = type !== 'mod';
  const backupRow = $('.mod-backup-row'); if (backupRow) backupRow.hidden = type !== 'mod';
  updateProfileFromUI();
  if (!$('#page-mods').classList.contains('active')) return;
  if (state.catalogView === 'installed') refreshMods(); else loadCatalog('');
}
async function refreshDatapackWorlds() {
  const select = $('#datapack-world-select'); if (!select) return;
  const previous = state.selectedWorldFolder; select.replaceChildren();
  const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = 'Choose a saved world…'; select.append(placeholder);
  try {
    const worlds = await api.listProfileWorlds();
    for (const world of worlds) { const option = document.createElement('option'); option.value = world.folder; option.textContent = world.name; select.append(option); }
    state.selectedWorldFolder = worlds.some(world => world.folder === previous) ? previous : '';
    select.value = state.selectedWorldFolder;
    if (!worlds.length) setText('#catalog-category-desc', 'No saved worlds found in this profile. Launch once and create a world first.');
  } catch (error) { toast(`Could not list saved worlds: ${error.message}`, 'error'); }
}
async function loadCatalog(query = '') {
  const host = $('#mod-search-results'); if (!host) return;
  refModSeq++; $('#ref-mod-detail').hidden=true; $('#ref-mod-detail').textContent = 'Choose a project to view details.';
  const type = state.modType, seq=++catalogSeq, context=catalogContext();
  state.catalogLoaded=false;
  if (type === 'mod' && $('#loader-select').value === 'vanilla') {
    host.replaceChildren(); const message = document.createElement('div'); message.className = 'empty-state compact'; message.textContent = 'Mods require Fabric, Forge, NeoForge or Quilt. Select a compatible modded profile first.'; host.append(message); state.catalogLoaded = true; return;
  }
  const button = $('#mod-search-button'); if (button) { button.disabled = true; button.textContent = 'Loading…'; }
  host.replaceChildren(); const loading = document.createElement('div'); loading.className = 'empty-state'; loading.innerHTML = '<span>◌</span><b>Loading Modrinth projects…</b><small>Filtering against your selected Minecraft profile</small>'; host.append(loading);
  try {
    const [results]=await Promise.all([api.searchCatalog(query, {type,index:$('#mod-sort')?.value||'downloads'}),refreshMods()]);
    if(seq!==catalogSeq||context!==catalogContext())return;
    state.catalogResults=results;renderSearchResults(results);state.catalogLoaded=true;
  } catch (error) { if(seq!==catalogSeq||context!==catalogContext())return;host.replaceChildren(); const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = error.message; host.append(empty); toast(error.message, 'error'); }
  finally { if (button&&seq===catalogSeq) { button.disabled = false; button.textContent = 'Search'; } }
}
async function installSearchProject(project, versionId = null, button = null) {
  const installContext=catalogContext();
  if(state.inventoryContext!==installContext)return toast('Wait for installed-file check.','warning');
  if(matchingInstalled(project.project_id,state.installedMods).length)return toast('Already installed in this profile.');
  if (state.modType === 'datapack' && !state.selectedWorldFolder) return toast('Choose a saved world before installing a data pack.', 'warning');
  if (state.modType === 'modpack') {
    try { const existingMods = await api.listMods(); if (existingMods.length && !confirm('This profile already contains mods. Installing a modpack will add its files and may create conflicts. Recommended: create a fresh profile for this modpack. Continue anyway?')) return; }
    catch (error) { return toast(`Could not inspect the active profile before installing the pack: ${error.message}`, 'error'); }
  }
  if(installContext!==catalogContext())return;
  const oldText = button?.textContent;
  if (button) { button.disabled = true; button.textContent = 'Installing…'; }
  try {
    const result = state.modType === 'mod'
      ? await api.installMod(project.project_id, versionId, currentModChannel())
      : await api.installCatalogItem(project.project_id, state.modType, versionId, currentModChannel(), state.selectedWorldFolder || null);
    if (result.settings && installContext===catalogContext()) { state.settings = result.settings; applySettingsToForm(); }
    toast(`${project.title} ${result.versionNumber ? `(${result.versionNumber}) ` : ''}installed in this profile.`);
    await refreshMods();
  } catch (error) { toast(error.message, 'error'); }
  finally { if (button) { const installed=state.inventoryContext===catalogContext()&&matchingInstalled(project.project_id,state.installedMods).length>0;button.disabled=installed;button.textContent=installed?'✓ Installed':oldText||'Install'; }updateBrowseInstallBadges(); }
}
let refModSeq=0;
function renderSearchResults(results) {
  const host = $('#mod-search-results'); host.replaceChildren();
  refModSeq++; $('#ref-mod-detail').hidden=true;
  if (!results.length) { host.textContent = 'No compatible projects found. Try another search or select a compatible profile.'; return; }
  const category=state.modType;
  for (const project of results) {
    const card = document.createElement('article'); card.className='mod-card natural-mod-card';
    const imageWrap=document.createElement('button'); imageWrap.className='natural-mod-art';imageWrap.type='button';imageWrap.setAttribute('aria-label','View '+project.title);
    const image=document.createElement('img'); image.alt=''; image.loading='lazy'; image.decoding='async'; if(project.icon_url) image.src=project.icon_url; else imageWrap.textContent=project.title.slice(0,1); image.onerror=()=>{image.remove();imageWrap.textContent=project.title.slice(0,1);};if(project.icon_url)imageWrap.append(image);
    const info=document.createElement('div'); info.className='mod-info';
    const title=document.createElement('b'); title.textContent=project.title;
    const desc=document.createElement('p'); desc.textContent=project.description||'No description provided.';
    const meta=document.createElement('small');meta.textContent=[Number.isFinite(project.downloads)?'↓ '+new Intl.NumberFormat('en',{notation:'compact'}).format(project.downloads):'',project.author||'Modrinth',category==='mod'?loaderLabel(state.settings.loader):''].filter(Boolean).join(' · ');meta.title=meta.textContent;
    const install=document.createElement('button');install.type='button';install.className='button button-primary natural-mod-install';install.textContent='Checking…';install.dataset.projectId=project.project_id;
    imageWrap.addEventListener('click',()=>selectRefMod(project,card));title.addEventListener('click',()=>selectRefMod(project,card));
    install.addEventListener('click',async()=>{try{const selectedProfile=state.settings.activeProfileId;install.dataset.pending='true';install.disabled=true;install.textContent='Checking…';const versions=await api.getCatalogVersions(project.project_id,category,currentModChannel());if(state.modType!==category||state.settings.activeProfileId!==selectedProfile||!card.isConnected)return;if(!versions.length)throw new Error('No compatible version found.');await installSearchProject(project,versions[0].id,install);}catch(e){toast(e.message,'error');}finally{delete install.dataset.pending;updateBrowseInstallBadges();}});
    info.append(title,desc,meta);card.append(imageWrap,info,install);host.append(card);
  }
  updateBrowseInstallBadges();
}
async function selectRefMod(project, card) {
  const id=++refModSeq, type=state.modType, detail=$('#ref-mod-detail'); detail.hidden=false;
  $$('.ref-mod-row').forEach(el=>el.classList.toggle('selected',el===card)); detail.replaceChildren();
  const header=document.createElement('div');header.className='ref-mod-detail-head';
  const image=document.createElement('img');image.alt='';if(project.icon_url)image.src=project.icon_url;
  const title=document.createElement('div');const b=document.createElement('h2');b.textContent=project.title;const author=document.createElement('small');author.textContent='by '+(project.author||'Modrinth');title.append(b,author);header.append(image,title);
  const tags=document.createElement('div');tags.className='ref-mod-tags';for(const t of [state.settings?.loader,state.settings?.minecraftVersion,type]){const span=document.createElement('span');span.textContent=t||'—';tags.append(span);}
  const desc=document.createElement('p');desc.textContent=project.description||'No description provided.';
  const label=document.createElement('label');label.className='field';label.textContent='Version';const select=document.createElement('select');select.disabled=true;select.append(new Option('Loading compatible versions…',''));label.append(select);
  const actions=document.createElement('div');actions.className='inline-actions';const install=document.createElement('button');install.className='button button-primary';install.textContent='⇩ Install';install.disabled=true;
  const open=document.createElement('a');open.className='small-ghost';open.textContent='Modrinth ↗';if(project.project_url){open.href=project.project_url;open.target='_blank';open.rel='noreferrer';} actions.append(install,open);const close=document.createElement('button');close.className='small-ghost';close.textContent='Close details';close.addEventListener('click',()=>{refModSeq++;detail.hidden=true;});detail.append(header,tags,desc,label,actions,close);detail.scrollIntoView({block:'nearest',behavior:'smooth'});
  try{const versions=await api.getCatalogVersions(project.project_id,type,currentModChannel());if(id!==refModSeq||type!==state.modType)return;select.replaceChildren();for(const v of versions)select.append(new Option(v.version_number+' · '+(v.version_type||'release'),v.id));if(!versions.length)select.append(new Option('No compatible version',''));select.disabled=!versions.length;install.disabled=!versions.length||state.inventoryContext!==catalogContext()||matchingInstalled(project.project_id,state.installedMods).length>0; if(matchingInstalled(project.project_id,state.installedMods).length){install.textContent='✓ Installed';}install.addEventListener('click',()=>{if(select.value&&state.modType===type)installSearchProject(project,select.value,install);});}catch(e){if(id===refModSeq)select.replaceChildren(new Option('Unable to load versions',''));}
}

async function refreshModBackups() {
  try {
    state.modBackups = await api.listModBackups();
    const select = $('#mod-backup-select');
    const previous = select.value;
    select.replaceChildren();
    if (!state.modBackups.length) {
      const option = document.createElement('option'); option.value = ''; option.textContent = 'No backups available'; select.append(option);
    } else {
      for (const backup of state.modBackups) {
        const option = document.createElement('option'); option.value = backup.id;
        option.textContent = `${new Date(backup.createdAt).toLocaleString()} · ${backup.files} JAR(s)`;
        select.append(option);
      }
      if (state.modBackups.some(item => item.id === previous)) select.value = previous;
    }
    $('#restore-mod-backup').disabled = !state.modBackups.length;
  } catch (error) { toast(`Could not load mod backups: ${error.message}`, 'error'); }
}
function renderModUpdates(updates) {
  const host = $('#mod-update-results'); host.replaceChildren();
  host.hidden = !updates.length;
  if (!updates.length) return;
  const heading = document.createElement('div'); heading.className = 'mod-update-heading'; heading.textContent = 'Mod updates'; host.append(heading);
  for (const item of updates) {
    const row = document.createElement('div'); row.className = 'installed-row';
    const text = document.createElement('span'); text.className = 'file-name';
    text.textContent = item.error ? `${item.title}: ${item.error}` : `${item.title} · ${item.current} → ${item.latest}`;
    row.append(text);
    if (!item.error) {
      const apply = document.createElement('button'); apply.className = 'small-ghost'; apply.textContent = 'Update';
      apply.addEventListener('click', async () => {
        apply.disabled = true; apply.textContent = 'Updating…';
        try { await api.updateMod(item.projectId, currentModChannel()); toast(`${item.title} updated.`); await refreshMods(); const remaining = await api.checkModUpdates(currentModChannel()); renderModUpdates(remaining); }
        catch (error) { toast(error.message, 'error'); }
        finally { apply.disabled = false; apply.textContent = 'Update'; }
      });
      row.append(apply);
    }
    host.append(row);
  }
}
async function checkContentUpdates() {
  if (state.modType === 'mod') {
    const updates = await api.checkModUpdates(currentModChannel());
    renderModUpdates(updates);
    return updates.length;
  }
  if (state.modType === 'modpack') return 0;
  const updates = [];
  for (const item of state.installedMods) {
    if (!item.projectId || !item.versionId) continue;
    try {
      const versions = await api.getCatalogVersions(item.projectId, state.modType, currentModChannel());
      if (versions[0] && versions[0].id !== item.versionId) updates.push({ ...item, latestVersion: versions[0] });
    } catch (error) { updates.push({ ...item, error: error.message }); }
  }
  const host = $('#mod-update-results'); host.replaceChildren(); host.hidden = !updates.length;
  if (!updates.length) { toast('All managed items in this category are up to date.'); return 0; }
  const heading = document.createElement('div'); heading.className = 'mod-update-heading'; heading.textContent = `${MOD_TYPE_LABELS[state.modType]} updates`; host.append(heading);
  for (const item of updates) {
    const row = document.createElement('div'); row.className = 'installed-row';
    const label = document.createElement('span'); label.className = 'file-name';
    label.textContent = item.error ? `${item.title}: ${item.error}` : `${item.title} · ${item.versionNumber || 'installed'} → ${item.latestVersion.version_number}`;
    row.append(label);
    if (!item.error) {
      const apply = document.createElement('button'); apply.className = 'small-ghost'; apply.textContent = 'Update';
      apply.addEventListener('click', async () => {
        apply.disabled = true; apply.textContent = 'Updating…';
        try {
          const result = await api.installCatalogItem(item.projectId, state.modType, item.latestVersion.id, currentModChannel(), state.selectedWorldFolder || null);
          if (item.filename !== result.filename) await api.removeCatalogItem(state.modType, item.filename, state.selectedWorldFolder || null);
          if (!item.enabled) await api.toggleCatalogItem(state.modType, result.filename, false, state.selectedWorldFolder || null);
          toast(`${item.title} updated in this profile.`); await refreshMods(); await checkContentUpdates();
        } catch (error) { toast(error.message, 'error'); }
        finally { apply.disabled = false; apply.textContent = 'Update'; }
      });
      row.append(apply);
    }
    host.append(row);
  }
  return updates.length;
}
function renderPerformance() {
  const perf = {entityShadows:true,biomeBlend:true,simulationDistance:8,...(state.performance || PRESETS.balanced)};
  const host = $('#optimization-list'); host.replaceChildren();
  const suggestions = [
    ['Sodium', 'Rendering optimisation for Fabric and supported loaders.', 'AANobbMI'],
    ['Lithium', 'Game logic and server tick optimisations.', 'gvQqBUqZ'],
    ['FerriteCore', 'Reduces memory use in supported environments.', 'uXXizFIs'],
    ['Entity Culling', 'Skips rendering entities hidden from the camera.', 'NNAgCjsB'],
    ['ImmediatelyFast', 'Optimises immediate-mode rendering paths.', '5ZwdcRci'],
    ['ModernFix', 'Fixes and memory/performance improvements.', 'nmDcB62a'],
  ];
  const loader = state.settings?.loader || 'vanilla';
  const canInstall = ['fabric', 'forge', 'neoforge', 'quilt'].includes(loader);
  for (const [name, desc, projectId] of suggestions) {
    const item = document.createElement('div'); item.className = 'optimization-item';
    const icon = document.createElement('div'); icon.className = 'mod-icon'; icon.textContent = '◈';
    const body = document.createElement('div'); body.className = 'optimization-copy';
    const title = document.createElement('b'); title.textContent = name;
    const sub = document.createElement('small'); sub.textContent = desc;
    body.append(title, sub);
    const installed = (state.installedMods || []).some(mod => mod.projectId === projectId && mod.enabled);
    const button = document.createElement('button'); button.className = 'small-ghost optimization-install';
    button.textContent = installed ? 'Installed' : canInstall ? 'Install' : 'Choose modded profile';
    button.disabled = installed;
    button.addEventListener('click', async () => {
      if (!canInstall) {
        showPage('profiles');
        toast('Select or create a Fabric, Forge, NeoForge or Quilt profile before installing optimization mods.', 'warning');
        return;
      }
      button.disabled = true; button.textContent = 'Checking…';
      try {
        const versions = await api.getModVersions(projectId, 'release');
        if (!versions.length) throw new Error(`${name} has no release compatible with Minecraft ${state.settings.minecraftVersion} / ${loader}.`);
        button.textContent = 'Installing…';
        await api.installMod(projectId, versions[0].id, 'release');
        state.installedMods = await api.listMods();
        renderInstalledMods(); renderPerformance();
        toast(`${name} installed in ${state.settings.profiles.find(p => p.id === state.settings.activeProfileId)?.name || 'this profile'}.`);
      } catch (error) { toast(error.message, 'error'); button.disabled = false; button.textContent = 'Install'; }
    });
    item.append(icon, body, button); host.append(item);
  }
  setText('#home-performance', perf.name || 'Balanced');
  $$('.preset-card').forEach(el => el.classList.toggle('selected', el.dataset.preset === state.selectedPreset));
  $$('[data-perf-key]').forEach(el=>{el.checked=el.dataset.invert ? !perf[el.dataset.perfKey] : Boolean(perf[el.dataset.perfKey]);});
  $('#natural-simulation-distance').value=perf.simulationDistance||8; setText('#natural-simulation-value',$('#natural-simulation-distance').value+' chunks'); $('#natural-particle-effects').checked=perf.particles!=='minimal'; $('#ref-render-distance').value=perf.renderDistance||10; $('#ref-entity-distance').value=perf.entityDistance||75; setText('#ref-render-distance-value',$('#ref-render-distance').value+' chunks'); setText('#ref-entity-distance-value',$('#ref-entity-distance').value+'%');
}
function applySettingsToForm() {
  const settings = state.settings || {};
  $('#ram-min').value = settings.ramMin ?? 1024;
  $('#ram-max').value = settings.ramMax ?? 4096;
  setText('#ram-min-value', `${$('#ram-min').value} MB`);
  setText('#ram-max-value', `${$('#ram-max').value} MB`);
  $('#java-path').value = settings.javaPath || '';
  setText('#game-directory-label', settings.gameDirectory || 'Default profile folder (%APPDATA%)');
  $('#setting-start-on-login').checked = Boolean(settings.startOnLogin);
  $('#setting-hide-launcher').checked = Boolean(settings.hideLauncherOnGameStart);
  $('#setting-hide-character').checked = Boolean(settings.hide3DCharacter);
  $('#setting-fullscreen').checked = Boolean(settings.fullscreen);
  $('#setting-window-width').value = settings.windowWidth || 1280;
  $('#setting-window-height').value = settings.windowHeight || 720;
  $('#setting-java-args').value = settings.javaArgs || '';
  $('#setting-download-concurrency').value = settings.downloadConcurrency || 6;
  setText('#download-concurrency-value', $('#setting-download-concurrency').value);
  document.body.classList.toggle('hide-home-player-name', Boolean(settings.hide3DCharacter));
  const active = (settings.profiles || []).find(profile => profile.id === settings.activeProfileId);
  setText('#active-profile-directory-label', active ? `${active.name} · Minecraft ${active.version} · ${active.loader}` : 'No active profile');
  $('#loader-select').value = settings.loader || 'vanilla';
  populateVersionSelect($('#version-select'), settings.minecraftVersion || '26.3');
  $('#loader-version').value = settings.loaderVersion || '';
  renderProfiles();
  updateProfileFromUI();
  refreshActiveProfileFolderInfo();
}
async function refreshActiveProfileFolderInfo() {
  const active = (state.settings?.profiles || []).find(profile => profile.id === state.settings?.activeProfileId);
  if (!active) { setText('#active-profile-directory-label', 'No active profile'); return; }
  try {
    const info = await api.getProfileFolderInfo(active.id);
    setText('#active-profile-directory-label', info.installed
      ? `${info.folder} · Installed`
      : `${info.folder} · Not installed — press PLAY to download`);
  } catch (error) {
    setText('#active-profile-directory-label', `${active.name} · ${error.message}`);
  }
}
function populateVersionSelect(select, selected = '1.21.1') {
  if (!select) return;
  select.replaceChildren();
  const buckets = [
    ['Latest releases', id => /^(2[6-9]|[3-9]\d)\./.test(id) || /^1\.21\./.test(id)],
    ['Modern (1.20)', id => /^1\.20\./.test(id)],
    ['Modern (1.18–1.19)', id => /^1\.(18|19)\./.test(id)],
    ['Legacy (1.16.5)', id => id === '1.16.5'],
    ['Legacy PvP (1.12.2 / 1.8.9)', id => ['1.12.2', '1.8.9'].includes(id)],
    ['Other releases', () => true],
  ];
  const assigned = new Set();
  for (const [label, predicate] of buckets) {
    const group = document.createElement('optgroup'); group.label = label;
    for (const item of state.versions) if (!assigned.has(item.id) && predicate(item.id)) {
      const option = document.createElement('option'); option.value = item.id; option.textContent = item.id; group.append(option); assigned.add(item.id);
    }
    if (group.children.length) select.append(group);
  }
  if (![...select.options].some(option => option.value === selected)) {
    const option = document.createElement('option'); option.value = selected; option.textContent = `${selected} (saved)`; select.add(option, 0);
  }
  select.value = selected;
}
function accountForProfile(profile) {
  return state.account || null;
}
function updateHomeProfileSummary() {
  const profile = state.settings?.profiles?.find(item => item.id === state.settings.activeProfileId);
  const account = accountForProfile(profile);
  setText('#home-player-name', account?.username || 'CRYON PLAYER');
  setText('#natural-welcome-name', account?.username || 'Player');
  renderLiveSkin('home', account);
  setText('#natural-home-profile', profile?.name || 'Create a profile');
  const homeCards=$('#natural-home-profiles');homeCards.replaceChildren();
  for (const item of state.settings.profiles) {
    const button=document.createElement('button');button.className='natural-home-card official-version-card'+(item.id===profile.id?' selected':'');
    const art=document.createElement('img'); art.className='official-version-image'; art.alt=''; art.hidden=true; art.dataset.versionArt=item.version; button.append(art); applyVersionArt(art);
    const name=document.createElement('b');name.textContent=item.name;const meta=document.createElement('small');meta.textContent=loaderLabel(item.loader)+' · '+item.version;
    button.append(name,meta);button.addEventListener('click',async()=>{try{await selectProfileForShortcut(item.id);}catch(e){toast(e.message,'error');}});homeCards.append(button);
  }
  if(!state.settings.profiles.length){const add=document.createElement('button');add.className='natural-home-card new-profile-winter';add.textContent='＋ New Profile';add.addEventListener('click',()=>showPage('add-version'));homeCards.append(add);}
  const pv = $('#ref-mod-version'); pv.replaceChildren();
  for (const item of state.settings.profiles) { const o = document.createElement('option'); o.value = item.id; o.textContent = item.version + ' — ' + item.name + ' (' + loaderLabel(item.loader) + ')'; pv.append(o); }
  pv.value = profile?.id || ''; $('#ref-mod-loader').value = profile ? loaderLabel(profile.loader) : '—';
  setText('#rail-profile-name', profile?.name || 'No profile');
  setText('#rail-profile-sub', profile ? profile.loader.toUpperCase()+' · Minecraft '+profile.version : 'Create a profile');
  setText('#home-version', profile?.version || '—');
  // Header identity follows the active profile's assigned account, while Accounts retains the default identity selector.
  const headerAccount = account;
  setText('#account-name', headerAccount?.username || 'Not signed in');
  setText('#account-sub', headerAccount ? (headerAccount.type === 'offline' ? 'Offline local identity' : 'Microsoft account') : 'Assign an account');
  setText('#account-avatar', headerAccount?.username?.[0]?.toUpperCase() || 'N');
  setText('#account-action', headerAccount ? 'Manage' : 'Sign in');
}
function renderProfiles() {
  const profiles = state.settings?.profiles || [];
  const activeId = state.settings?.activeProfileId;
  const select = $('#active-profile-select');
  if (select) { select.replaceChildren(); for (const profile of profiles) { const option = document.createElement('option'); option.value = profile.id; option.textContent = profile.name; select.append(option); } select.value = activeId; }
  const host = $('#profile-list'); if (!host) return; host.replaceChildren();
  const query = ($('#profile-search')?.value || '').trim().toLowerCase();
  let visible = profiles.filter(profile => `${profile.name} ${profile.version} ${profile.loader}`.toLowerCase().includes(query));
  const sort = $('#profile-sort')?.value || 'version';
  visible = [...visible].sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'created' ? String(b.createdAt).localeCompare(String(a.createdAt)) : String(b.version).localeCompare(String(a.version), undefined, { numeric: true }));
  setText('#profile-count', `${profiles.length} PROFILE${profiles.length === 1 ? '' : 'S'}`);
  if (!query) {
    const create = document.createElement('button'); create.className = 'profile-create-tile'; create.innerHTML = '<span>＋</span><b>Create New Profile</b>';
    create.addEventListener('click', () => { resetProfileFormMode(); showPage('add-version'); }); host.append(create);
  }
  for (const profile of visible) {
    const card = document.createElement('article'); card.className = `profile-card${profile.id === activeId ? ' active' : ''}`;
    const top = document.createElement('div'); top.className = 'profile-card-top'; top.setAttribute('role', 'button'); top.setAttribute('tabindex', '0'); top.setAttribute('aria-label', `Select ${profile.name}`);
    const chooseProfile = async () => { try { await selectProfileForShortcut(profile.id); toast(`${profile.name} is now the active profile.`); } catch (error) { toast(error.message, 'error'); } };
    top.addEventListener('click', chooseProfile); top.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); chooseProfile(); } });
    const icon = document.createElement('div'); icon.className = 'natural-profile-art official-profile-art premium-version-cover'; const art=document.createElement('img');art.className='official-version-image';art.alt='';art.hidden=true;art.dataset.versionArt=profile.version;const fallback=document.createElement('span');fallback.className='profile-art-fallback';fallback.textContent=profile.version;icon.append(fallback,art);applyVersionArt(art);
    const heading = document.createElement('div'); heading.className = 'profile-card-heading';
    const name = document.createElement('b'); name.textContent = profile.name;
    const category = document.createElement('small'); category.textContent = `${profile.version} · ${profile.category === 'cryon' ? 'Cryon / ' : ''}${loaderLabel(profile.loader)}`;
    heading.append(name, category); top.append(icon, heading);
    if (profile.id === activeId) top.setAttribute('aria-current', 'true');
    const meta = document.createElement('div'); meta.className = 'profile-card-meta'; meta.textContent = `Minecraft ${profile.version} · ${profile.loader.toUpperCase()}${profile.loaderVersion ? ` ${profile.loaderVersion}` : profile.loader !== 'vanilla' ? ' · auto build' : ''}`;
    const installState = document.createElement('div'); installState.className = 'profile-install-state'; installState.textContent = 'Checking game files…';
    const folderPath = document.createElement('div'); folderPath.className = 'profile-card-path'; folderPath.textContent = 'Resolving actual game folder…';
    api.getProfileFolderInfo(profile.id).then(info => {
      installState.textContent = info.installed ? 'GAME INSTALLED' : info.pendingOptions ? 'FIRST RUN PENDING · PLAY TO FINISH' : info.exists ? 'INSTANCE FOLDER FOUND · INSTALL INCOMPLETE' : 'NOT INSTALLED · PLAY TO INSTALL';
      installState.classList.toggle('installed', info.installed);
      installState.title = info.folder;
      folderPath.textContent = info.folder; folderPath.title = info.folder;
    }).catch(() => { installState.textContent = 'PROFILE DIRECTORY UNAVAILABLE'; folderPath.textContent = 'Cannot resolve profile folder'; });
    const assigned = accountForProfile(profile); const accountLine = document.createElement('div'); accountLine.className = 'profile-card-account'; accountLine.textContent = `Account: ${assigned?.username || 'Use default account'}`;
    const actions = document.createElement('div'); actions.className = 'profile-card-actions';
    const play = document.createElement('button'); play.className = 'small-ghost'; play.textContent = '▷ Play'; play.addEventListener('click', () => launchProfile(profile.id));
    const mods = document.createElement('button'); mods.className = 'small-ghost'; mods.textContent = '♧ Mods'; mods.addEventListener('click', async () => { await selectProfileForShortcut(profile.id); setModType('mod'); showPage('mods'); });
    const packs = document.createElement('button'); packs.className = 'small-ghost'; packs.textContent = '▧ Resource packs'; packs.addEventListener('click', async () => { await selectProfileForShortcut(profile.id); setModType('resourcepack'); showPage('mods'); });
    const more = document.createElement('button'); more.className = 'small-ghost profile-more'; more.textContent = '•••'; more.title = 'Profile actions';
    const menu = document.createElement('div'); menu.className = 'profile-card-context-menu'; menu.hidden = true;
    const editProfile = document.createElement('button'); editProfile.textContent = '✎  Rename Profile';
    editProfile.addEventListener('click', async () => {
      try {
        if (state.settings.activeProfileId !== profile.id) state.settings = await api.selectProfile(profile.id);
        const nextName = window.prompt('New profile display name:', profile.name);
        if (!nextName?.trim()) return;
        state.settings = await api.updateActiveProfile({ name: nextName.trim() });
        renderProfiles(); 
        toast('Profile name updated. Its game folder remains unchanged.');
        menu.hidden = true;
      } catch (error) { toast(error.message, 'error'); }
    });
    const openFolder = document.createElement('button'); openFolder.textContent = '▱  Open Profile Folder';
    openFolder.addEventListener('click', async () => { try { const folder = await api.openProfileFolder(profile.id); menu.hidden = true; toast(`Opened ${folder}`); } catch (error) { toast(error.message, 'error'); } });
    const duplicateProfile = document.createElement('button'); duplicateProfile.textContent = '⧉  Duplicate Version';
    duplicateProfile.addEventListener('click', async () => {
      try {
        const result = await api.duplicateProfile(profile.id);
        state.settings = result.settings; applySettingsToForm(); await afterProfileSwitch(); renderProfiles();
        menu.hidden = true;
        toast(`${result.profile.name} created. Its game files will install separately on PLAY.`);
      } catch (error) { toast(error.message, 'error'); }
    });
    const clearMods = document.createElement('button');
    clearMods.className = 'danger-button';
    clearMods.textContent = 'Delete mods only';
    clearMods.title = 'Remove all enabled and disabled mod JARs in this profile. Keep worlds, settings and game files.';
    clearMods.addEventListener('click', async () => {
      clearMods.disabled = true;
      try {
        const count = await api.deleteProfile(profile.id);
        state.catalogLoaded = false;
        renderProfiles();
        toast(count + ' mod files removed. Profile and worlds kept.');
      } catch (error) { toast(error.message, 'error'); }
      finally { clearMods.disabled = false; }
    });
    const memoryProfile=document.createElement('button'); memoryProfile.textContent='RAM Allocation';
    memoryProfile.addEventListener('click',async()=>{try{
      const raw=window.prompt('RAM allocation in MB (1024–65536)',String(profile.ramMax||4096));
      if(raw===null)return; const ram=Number(raw); if(!Number.isInteger(ram)||ram<Math.max(1024,profile.ramMin||1024)||ram>65536)throw new Error('Enter a valid RAM allocation in MB.');
      await selectProfileForShortcut(profile.id); state.settings=await api.updateActiveProfile({ramMax:ram});applySettingsToForm();toast('RAM allocation saved.');menu.hidden=true;
    }catch(error){toast(error.message,'error');}});
    menu.append(editProfile, duplicateProfile, openFolder, memoryProfile, play, mods, packs, clearMods);
    more.addEventListener('click', event => { event.stopPropagation(); menu.hidden = !menu.hidden; });
    const explore = document.createElement('button'); explore.className = 'small-ghost'; explore.textContent = 'Explore'; explore.addEventListener('click', async () => { try { await selectProfileForShortcut(profile.id); setModType(profile.loader === 'vanilla' ? 'resourcepack' : 'mod'); showPage('mods'); } catch (error) { toast(error.message, 'error'); } });
    const settings = document.createElement('button'); settings.className = 'small-ghost'; settings.textContent = 'Settings'; settings.addEventListener('click', () => openProfileSettings(profile));
    actions.append(explore, settings, more); card.append(top, meta, installState, folderPath, accountLine, actions, menu); host.append(card);
  }
   updateHomeProfileSummary();
}
let profileSettingsId = null;
function openProfileSettings(profile) {
  profileSettingsId = profile.id;
  $('#profile-settings-name').value = profile.name;
  $('#profile-settings-ram').min = String(Math.max(1024, profile.ramMin || 1024));
  $('#profile-settings-ram').value = profile.ramMax || 4096;
  $('#profile-settings-dialog').showModal();
}
$('#close-profile-settings').addEventListener('click', () => $('#profile-settings-dialog').close());
$('#profile-settings-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#save-profile-settings');
  const name = $('#profile-settings-name').value.trim();
  const ramMax = Number($('#profile-settings-ram').value);
  if (!name || !Number.isInteger(ramMax) || ramMax < Number($('#profile-settings-ram').min) || ramMax > 65536) return toast('Enter a valid name and RAM allocation.', 'warning');
  button.disabled = true;
  try {
    await selectProfileForShortcut(profileSettingsId);
    state.settings = await api.updateActiveProfile({name, ramMax});
    applySettingsToForm(); await afterProfileSwitch(); renderProfiles();
    $('#profile-settings-dialog').close(); toast('Profile settings saved.');
  } catch (error) { toast(error.message, 'error'); }
  finally { button.disabled = false; }
});
$('#home-console-button').addEventListener('click', () => {
  const dialog = $('#game-console'); if (!dialog.open) dialog.showModal();
  const log = $('#launch-log'); log.scrollTop = log.scrollHeight;
});
$('#close-game-console').addEventListener('click', () => $('#game-console').close());
$('#open-console-log-folder').addEventListener('click', () => $('#open-logs-settings').click());
async function openGlassProfileFolder() {
  try {
    const id = state.settings?.activeProfileId;
    if (!id) throw new Error('Select a profile first.');
    await api.openProfileFolder(id);
  } catch (error) { toast(error.message, 'error'); }
}
$('#hero-open-folder').addEventListener('click', openGlassProfileFolder);
async function afterProfileSwitch() {
  catalogSeq++;refModSeq++;state.catalogLoaded=false;state.inventoryContext=null;$('#mod-search-results').replaceChildren();$('#ref-mod-detail').hidden=true;
  state.selectedWorldFolder = '';
  if (state.settings?.activeProfileId && state.modType === 'datapack') await refreshDatapackWorlds();
  await refreshMods();
  updateHomeProfileSummary();
  await refreshJavaRuntimeStatus().catch(error => setText('#java-detect-result', `Java compatibility refresh failed: ${error.message}`));
}
async function selectProfileForShortcut(id) {
  if (state.settings.activeProfileId !== id) { state.settings = await api.selectProfile(id); applySettingsToForm(); await afterProfileSwitch(); }
}
let accountQueue = Promise.resolve();
function chooseAccount(account) {
  // Persist in click order even when a previous account is still being saved.
  const change = accountQueue.then(async () => {
    const selected = await api.selectAccount(account.id);
    state.accounts = state.accounts.map(item => ({...item, active:item.id === account.id}));
    state.refAccountId = account.id;
    updateAccount(selected);
    renderAccounts();
  });
  accountQueue = change.catch(()=>{});
  return change;
}
function renderAccounts() {
  const current = state.accounts.find(account => account.id === state.refAccountId) || state.accounts.find(account => account.active) || state.account;
  state.refAccountId = current?.id;
  renderLiveSkin('account', current);
  setText('#glass-account-avatar', current?.username?.[0]?.toUpperCase() || '—');
  setText('#glass-account-name', current?.username || 'No account selected');
  setText('#glass-account-type', current ? ((current.type === 'offline' ? 'Offline account' : 'Microsoft account') + (current.active ? ' · Default' : '')) : 'Add a Minecraft account to get started.');
  $('#glass-manage-skin').disabled = !current; $('#ref-account-remove').disabled = !current;
  const host = $('#account-list'); if (!host) return; host.replaceChildren();
  setText('#account-count', `${state.accounts.length} ACCOUNT${state.accounts.length === 1 ? '' : 'S'}`);
  setText('#account-storage-status', $('#secure-status')?.textContent || 'OS-managed');
  const query = ($('#account-search')?.value || '').trim().toLowerCase();
  let accounts = state.accounts.filter(account => `${account.username} ${account.type}`.toLowerCase().includes(query));
  if ($('#account-sort')?.value === 'name') accounts.sort((a,b) => a.username.localeCompare(b.username));
  if (!accounts.length && state.accounts.length) { const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'No matching accounts.'; host.append(empty); }
  accounts.sort((a,b)=>Number(a.type==='offline')-Number(b.type==='offline'));
  let lastGroup='';
  for (const account of accounts) {
    const group=account.type==='offline'?'Offline Accounts':'Microsoft Accounts';
    if(group!==lastGroup){const heading=document.createElement('h3');heading.className='natural-account-group';heading.textContent=group;host.append(heading);lastGroup=group;}
    const row = document.createElement('div'); row.className = `account-row${account.id === state.refAccountId ? ' active' : ''}`; row.dataset.accountId = account.id; row.tabIndex = 0; 
    row.addEventListener('click', e => {
      if (!e.target.closest('button, .account-row-context-menu')) chooseAccount(account).catch(error=>toast(error.message,'error'));
    });
    row.addEventListener('keydown', e => {
      if (e.target === row && ['Enter',' '].includes(e.key)) {
        e.preventDefault();
        chooseAccount(account).catch(error=>toast(error.message,'error'));
      }
    });
    const avatar = document.createElement('div'); avatar.className = 'avatar'; avatar.textContent = account.username[0]?.toUpperCase() || 'N';
    const info = document.createElement('div'); info.className = 'account-row-info';
    const name = document.createElement('b'); name.textContent = account.username;
    
    const detail = document.createElement('small'); detail.textContent = `${account.type === 'offline' ? 'Local' : 'Microsoft'} account`;
    info.append(name, detail);
    if(account.active){const badge=document.createElement('span');badge.className='natural-default-badge';badge.textContent='Default';info.append(badge);}

    const actions = document.createElement('div'); actions.className = 'account-row-actions';
    const skins = document.createElement('button'); skins.type = 'button'; skins.className = 'account-skins-button'; skins.textContent = '▣  Skins';
    skins.setAttribute('aria-label', `Manage Minecraft skin for ${account.username}`);
    skins.addEventListener('click', async () => {
      skins.disabled = true; skins.textContent = 'Opening…';
      try {
        await chooseAccount(account);
        showPage('cosmetics');
        toast(`Skin manager opened for ${account.username}.`);
      } catch (error) {
        skins.disabled = false; skins.textContent = '▣  Skins';
        toast(error.message, 'error');
      }
    });

    const more = document.createElement('button'); more.type = 'button'; more.className = 'small-ghost account-more-button';
    more.textContent = '•••'; more.title = 'Account actions'; more.setAttribute('aria-label', `More actions for ${account.username}`);
    const menu = document.createElement('div'); menu.className = 'account-row-context-menu'; menu.hidden = true;
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'danger-button'; remove.textContent = '⌫  Remove account';
    remove.addEventListener('click', async () => {
      menu.hidden = true;
      if (!confirm(`Remove saved account ${account.username}? Your other saved accounts will remain.`)) return;
      try {
        const result = await api.removeAccount(account.id);
        state.account = result.account; state.accounts = result.accounts;
        if (result.settings) state.settings = result.settings;
        updateAccount(state.account); renderAccounts();  renderProfiles();
        toast('Account removed from CRYON.');
      } catch (error) { toast(error.message, 'error'); }
    });
    menu.append(remove);
    more.addEventListener('click', event => {
      event.stopPropagation();
      $$('.account-row-context-menu').forEach(other => { if (other !== menu) other.hidden = true; });
      menu.hidden = !menu.hidden;
    });
    menu.append(skins); actions.append(more); row.append(avatar, info, actions, menu); host.append(row);
  }
  if (!query) {
    const add = document.createElement('button'); add.className = 'account-add-tile';
    add.innerHTML = '<span>＋</span><b>ADD ACCOUNT</b>';
    add.addEventListener('click', () => { setAuthMethod('microsoft'); showPage('add-account'); });
    host.append(add);
  }
  
}
async function resolveLoaderInto(versionSelector, loaderSelector, buildSelector) {
  const version = $(versionSelector).value; const loader = $(loaderSelector).value;
  if (loader === 'vanilla') { $(buildSelector).value = ''; return ''; }
  const button = versionSelector === '#version-select' ? $('#resolve-home-loader') : $('#resolve-new-loader');
  if (button) { button.disabled = true; button.textContent = '…'; }
  try {
    const build = await api.resolveLoader(version, loader);
    $(buildSelector).value = build;
    if (versionSelector === '#version-select') await saveActiveProfileFromHome();
    toast(`${loader} ${build} selected for Minecraft ${version}.`); return build;
  } catch (error) { toast(error.message, 'error'); throw error; }
  finally { if (button) { button.disabled = false; button.textContent = 'Auto'; } }
}
async function saveActiveProfileFromHome() {
  const patch = { version: $('#version-select').value, loader: $('#loader-select').value, loaderVersion: $('#loader-version').value.trim() };
  state.settings = await api.updateActiveProfile(patch);
  renderProfiles(); updateProfileFromUI(); await refreshMods();
  await refreshJavaRuntimeStatus().catch(error => setText('#java-detect-result', `Java compatibility refresh failed: ${error.message}`));
}
function resetProfileFormMode() {
  state.profileNameTouched = false;
  const latest = state.versions.find(item => item.type === 'release')?.id || state.versions[0]?.id || '1.21.1';
  $('#new-version-search').value = '';
  $('#new-version-view').value = 'families';
  setCreationEdition('java');
  $('#new-profile-advanced').open = false;
  $('#new-profile-loader').value = loaderCompatibility(latest, 'fabric').ok ? 'fabric' : 'vanilla';
  selectCreationFamily(versionFamily(latest), latest);
  $('#new-profile-loader-version').value = '';
  $('#new-profile-memory').value = '3072';
  setText('#new-profile-memory-value', '3.0 GB');
  setGeneratedProfileName(true);
  renderVersionChoices();
}

function selectedServer() {
  return state.servers.find(server => server.id === state.selectedServerId) || null;
}
function setServerStatus(status, message = '') {
  const current = status || 'offline';
  const server = selectedServer();
  const pill = $('#server-status-pill');
  if (pill) {
    pill.className = `server-status-pill ${current}`;
    pill.textContent = `● ${current.toUpperCase()}`;
  }
  const running = ['running', 'starting'].includes(current);
  $('#server-start-button').disabled = running || current === 'stopping';
  $('#server-stop-button').disabled = !running;
  $('#server-restart-button').disabled = current !== 'running';
  const banner = $('#server-operation-banner');
  const visible = ['starting', 'running', 'stopping', 'error'].includes(current);
  banner.hidden = !visible;
  banner.className = `server-operation-banner ${current}`;
  $('#server-operation-spinner').hidden = current === 'running' || current === 'error';
  $('#server-operation-stop').hidden = !['starting', 'running'].includes(current);
  $('#server-operation-stop').disabled = current !== 'running' && current !== 'starting';
  const versionLine = server ? `Minecraft ${server.version} · ${server.software.toUpperCase()}` : 'Minecraft server';
  const elapsed = server && state.serverOnlineSince[server.id] ? Math.max(0, Math.floor((Date.now() - state.serverOnlineSince[server.id]) / 1000)) : 0;
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const titles = { starting: 'PREPARING…', running: 'SERVER ONLINE', stopping: 'STOPPING SERVER…', error: 'START FAILED' };
  setText('#server-operation-title', titles[current] || 'SERVER');
  setText('#server-operation-subtitle', current === 'running' ? `${versionLine} · ${clock}` : (message || (current === 'starting' ? `Preparing ${server?.version || ''}-${server?.software || ''}` : current === 'stopping' ? `Stopping ${versionLine}` : message || versionLine)));
}
function renderServerHub(){
  const host=$('#server-hub-grid');if(!host)return;host.replaceChildren();
  const online=state.servers.filter(s=>s.status==='running').length;
  setText('#server-hub-count',state.servers.length+' servers · '+online+' online');
  if(!state.servers.length){const empty=document.createElement('p');empty.textContent='No servers yet. Create one to start hosting on this PC.';host.append(empty);return;}
  for(const server of state.servers){
    const card=document.createElement('article');card.className='server-hub-card';
    const title=document.createElement('h3');title.textContent=server.name;
    const status=document.createElement('span');status.className='server-hub-status '+(server.status==='running'?'online':'');status.textContent=server.status==='running'?'● Online':'● '+(server.status||'offline');
    const meta=document.createElement('p');meta.textContent=server.software.toUpperCase()+' · '+server.version;
    const details=document.createElement('div');details.className='server-hub-details';details.textContent=(Number(server.memoryMb)/1024).toFixed(1)+' GB RAM · Port '+server.port;
    const open=document.createElement('button');open.className='button button-primary';open.textContent='Open Dashboard';open.addEventListener('click',()=>openServerFromHub(server.id));
    card.append(status,title,meta,details,open);host.append(card);
  }
}
function showServerHub(){state.serverHubOpen=true;state.selectedServerId=null;state.serverTab='overview';$('#server-dashboard-panel').hidden=true;$('#server-create-panel').hidden=true;$('#server-hub').hidden=false;$('#server-workspace').hidden=true;renderServerHub();}
function openServerFromHub(id){if(!state.servers.some(server=>server.id===id))return;state.selectedServerId=id;state.serverHubOpen=false;$('#server-hub').hidden=true;$('#server-workspace').hidden=false;state.serverFilePath='';state.selectedServerFile=null;state.serverLogs=[];state.serverTab='overview';setText('#server-console-output','[CRYON] Selected '+(selectedServer()?.name||'server'));showServerDashboard();setServerTab('overview');refreshServerMetrics().catch(e=>toast(e.message,'error'));}
function renderServerList() {
  renderServerHub();
  const host = $('#server-list');
  host.replaceChildren();
  if (!state.servers.length) {
    const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'No local servers yet. Create one to get started.'; host.append(empty); return;
  }
  for (const server of state.servers) {
    const button = document.createElement('button'); button.type = 'button'; button.className = `server-list-item${server.id === state.selectedServerId ? ' active' : ''}`; button.dataset.serverId = server.id;
    const title = document.createElement('b'); title.textContent = server.name;
    const details = document.createElement('small'); details.textContent = `${server.software.toUpperCase()} · ${server.version} · ${Math.round(server.memoryMb / 1024 * 10) / 10} GB`;
    const status = document.createElement('span'); status.className = `server-list-status ${server.status === 'running' ? 'online' : server.status === 'error' ? 'error' : ''}`; status.textContent = server.status === 'running' ? '● ONLINE' : server.status === 'starting' ? '● STARTING' : server.status === 'stopping' ? '● STOPPING' : server.status === 'error' ? '● ERROR' : '● OFFLINE';
    button.append(title, details, status); host.append(button);
  }
}
async function refreshServerPage() {
  state.servers = await api.listServers();
  renderServerList();
  showServerHub();
  await refreshServerMetrics();
}
function renderServerDashboard() {
  const server = selectedServer(); if (!server) return;
  setText('#server-selected-name', server.name);
  $('#ref-server-name').value=server.name; $('#ref-server-software').value=server.software; $('#ref-server-version').value=server.version; $('#ref-server-port').value=server.port;
  setText('#server-selected-meta', `${server.software.toUpperCase()} · Minecraft ${server.version} · Port ${server.port}`);
  setText('#server-allocation-value', `${(Number(server.memoryMb) / 1024).toFixed(1)} GB`);
  if (server.status === 'running' && !state.serverOnlineSince[server.id]) state.serverOnlineSince[server.id] = Date.now();
  if (['offline', 'error'].includes(server.status)) delete state.serverOnlineSince[server.id];
  const total = state.serverSystemInfo?.totalMemoryMb || 8192;
  $('#server-allocation-meter').style.width = `${Math.min(100, Number(server.memoryMb) / total * 100)}%`;
  setServerStatus(server.status || 'offline');
  renderServerList();
}
const metricHistory={cpu:[],ram:[]};
function drawNaturalMetric(key,value){
  if(!Number.isFinite(value))return;
  const samples=metricHistory[key];samples.push(Math.min(100,Math.max(0,value)));if(samples.length>30)samples.shift();
  const canvas=document.getElementById('natural-'+key+'-chart');const c=canvas.getContext('2d');const w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
  c.strokeStyle='#'+'d4d4d4';c.lineWidth=2;c.beginPath();samples.forEach((p,i)=>{const x=samples.length===1?w: i*w/(samples.length-1),y=h-3-p*(h-6)/100;i?c.lineTo(x,y):c.moveTo(x,y);});if(samples.length===1){c.lineTo(w-5,h-3-samples[0]*(h-6)/100);}c.stroke();
}
async function refreshServerMetrics() {
  if (state.serverMetricsRefreshing) return;
  state.serverMetricsRefreshing = true;
  try {
  const system = await api.getServerSystemInfo(); state.serverSystemInfo = system;
  setText('#server-cpu-value', system.cpuPercent === null ? 'Measuring…' : `${system.cpuPercent}%`);
  const coreSummary = `${system.cpuPhysicalCores || '—'} physical / ${system.cpuLogicalCores || system.cpuCores || '—'} logical cores`;
  setText('#server-cpu-model', `${coreSummary}${system.cpuSpeedMhz ? ` · ${system.cpuSpeedMhz} MHz` : ''} · ${system.cpuModel} · ${system.detectionSource || 'system counters'}`);
  $('#server-cpu-meter').style.width = `${system.cpuPercent ?? 0}%`;
  const used = system.usedMemoryMb / 1024; const total = system.totalMemoryMb / 1024; const available = system.availableMemoryMb / 1024;
  const hostRamPercent = Number.isFinite(Number(system.memoryUsagePercent)) ? Number(system.memoryUsagePercent) : used / Math.max(1, total) * 100;
  drawNaturalMetric('cpu',system.cpuPercent);drawNaturalMetric('ram',hostRamPercent);
  setText('#server-create-host-ram-value', `${hostRamPercent.toFixed(1)}%`);
  setText('#server-create-host-ram-sub', `${used.toFixed(1)} / ${total.toFixed(1)} GB used · ${available.toFixed(1)} GB available`);
  const createRamMeter = $('#server-create-host-ram-meter');
  if (createRamMeter) createRamMeter.style.width = `${Math.max(0, Math.min(100, hostRamPercent))}%`;
  setText('#server-ram-value', `${hostRamPercent.toFixed(1)}%`);
  setText('#server-ram-sub', `${used.toFixed(1)} / ${total.toFixed(1)} GB used · ${available.toFixed(1)} GB available`);
  if (!state.serverMemoryInitialized || !$('#server-create-panel').hidden) { renderServerMemoryLimit(); state.serverMemoryInitialized = true; }
  $('#server-ram-meter').style.width = `${Math.max(0, Math.min(100, hostRamPercent))}%`;
  const server = selectedServer();
  if (server) {
    setServerStatus(server.status || 'offline');
    setText('#server-allocation-value', `${(Number(server.memoryMb) / 1024).toFixed(1)} GB`);
    $('#server-allocation-meter').style.width = `${Math.min(100, Number(server.memoryMb) / system.totalMemoryMb * 100)}%`;
    try {
      const processMetrics = await api.getServerProcessMetrics(server.id);
      if (processMetrics.available) {
        setText('#server-process-cpu-value', processMetrics.cpuPercent === null ? 'Measuring…' : `${processMetrics.cpuPercent}%`);
        setText('#server-process-cpu-sub', `Java process · ${system.cpuLogicalCores || system.cpuCores || '?'} logical CPU threads · normalized to host capacity`);
        $('#server-process-cpu-meter').style.width = `${Math.min(100, processMetrics.cpuPercent || 0)}%`;
        const serverRamPercent = processMetrics.memoryPercent ?? processMetrics.memoryMb / Math.max(1, system.totalMemoryMb) * 100;
        setText('#server-process-ram-value', `${serverRamPercent.toFixed(2)}%`);
        setText('#server-process-ram-sub', `${(processMetrics.memoryMb / 1024).toFixed(2)} GB Java working set · PID ${processMetrics.pid} · share of host RAM`);
        $('#server-process-ram-meter').style.width = `${Math.max(0, Math.min(100, serverRamPercent))}%`;
      } else {
        setText('#server-process-cpu-value', server.status === 'starting' ? 'Starting' : '—'); setText('#server-process-cpu-sub', processMetrics.note || 'Java process unavailable'); $('#server-process-cpu-meter').style.width = '0%';
        setText('#server-process-ram-value', '—'); setText('#server-process-ram-sub', processMetrics.note || 'Java process unavailable'); $('#server-process-ram-meter').style.width = '0%';
      }
      const ping = await api.pingServer(server.id);
      setText('#server-player-value', ping.online ? `${ping.playersOnline} / ${ping.maxPlayers}` : 'Offline');
      setText('#server-player-sub', ping.online ? `Minecraft status ping · ${ping.version || server.version}` : 'Waiting for the server process');
      $('#server-player-meter').style.width = ping.online && ping.maxPlayers ? `${Math.min(100, ping.playersOnline / ping.maxPlayers * 100)}%` : '0%';
    } catch {
      setText('#server-player-value', server.status === 'running' ? 'Loading…' : 'Offline');
      setText('#server-player-sub', 'Player count appears after the server finishes starting');
    }
  } else {
    setText('#server-allocation-value', '—'); setText('#server-player-value', '—');
  }
  } finally { state.serverMetricsRefreshing = false; }
}
async function showServerCreateForm() {
  state.serverHubOpen=false;$('#server-hub').hidden=true;$('#server-workspace').hidden=false;
  $('#server-empty-state').hidden = true;
  $('#server-dashboard-panel').hidden = true;
  $('#server-create-panel').hidden = false;
  renderServerMemoryLimit();
  $('#server-name').focus();
  try {
    await ensureCompatibleServerJava();
  } catch (error) {
    setText('#server-java-help', `Automatic Java setup could not complete: ${error.message}. You can retry the installation or select another installed runtime.`);
    toast(`Java runtime setup: ${error.message}`, 'error');
  }
}
function showServerDashboard() {
  state.serverHubOpen=false;$('#server-hub').hidden=true;$('#server-workspace').hidden=false;
  $('#server-empty-state').hidden = true;
  $('#server-create-panel').hidden = true;
  $('#server-dashboard-panel').hidden = false;
  renderServerDashboard();
}
function setServerTab(tab) {
  state.serverTab = tab;
  $$('.server-tab').forEach(button => button.classList.toggle('active', button.dataset.serverTab === tab));
  ['overview','console', 'plugins', 'mods', 'files', 'backups', 'network'].forEach(name => { $(`#server-tab-${name}`).hidden = name !== tab; });
  if (tab === 'files') loadServerFiles().catch(error => toast(error.message, 'error'));
  if (tab === 'plugins') { loadInstalledServerPlugins().catch(error => toast(error.message, 'error')); $('#server-plugin-query').focus(); }
  if (tab === 'mods') { if (selectedServer()?.software !== 'fabric') { $('#server-mod-results').textContent = 'This feature requires a Fabric server.'; } else { loadInstalledServerMods().catch(error => toast(error.message, 'error')); $('#server-mod-query').focus(); } }
  if (tab === 'backups') loadServerBackups().catch(error => toast(error.message, 'error'));
  if (tab === 'network') renderServerNetwork().catch(error => toast(error.message, 'error'));
}
async function createServerFromForm() {
  if (state.serverJavaInstallInProgress) { toast('Wait for Java installation to finish before creating this server.', 'warning'); return; }
  const button = $('#server-create-submit');
  const config = {
    name: $('#server-name').value.trim(), version: $('#server-version').value.trim(),
    software: $('#server-software').value, memoryMb: Number($('#server-memory-mb').value), javaPath: $('#server-java-runtime').value, performancePreset: $('#server-optimization').value,
    port: Number($('#server-port').value), maxPlayers: Number($('#server-max-players').value), acceptEula: $('#server-eula').checked,
    motd: $('#server-motd').value.trim(), difficulty: $('#server-difficulty').value, gameMode: $('#server-gamemode').value,
    worldSeed: $('#server-world-seed').value.trim(), worldType: $('#server-world-type').value,
    generateStructures: $('#server-generate-structures').checked, hardcore: $('#server-hardcore').checked,
    allowNether: $('#server-allow-nether').checked, enableCommandBlocks: $('#server-command-blocks').checked,
    spawnProtection: Number($('#server-spawn-protection').value),
    viewDistance: Number($('#server-view-distance').value), simulationDistance: Number($('#server-simulation-distance').value),
    onlineMode: $('#server-online-mode').value === 'true', whitelist: $('#server-whitelist').checked, pvp: $('#server-pvp').checked, allowFlight: $('#server-flight').checked,
  };
  button.disabled = true; button.textContent = 'Creating server…';
  $('#server-create-progress').hidden = false; $('#server-create-progress-fill').style.width = '8%'; setText('#server-create-progress-label', `Preparing Minecraft ${config.version} · ${config.software.toUpperCase()} server…`);
  try {
    const server = await api.createServer(config);
    state.servers = await api.listServers(); state.selectedServerId = server.id; state.serverTab = 'overview';
    $('#server-create-progress-fill').style.width = '100%'; setText('#server-create-progress-label', 'Server created successfully.');
    renderServerList(); showServerHub();
    toast(`${server.name} created. Press LAUNCH SERVER to boot Minecraft ${server.version}.`);
    setTimeout(() => { $('#server-create-progress').hidden = true; }, 1000);
  } catch (error) { toast(error.message, 'error'); setText('#server-create-progress-label', error.message); $('#server-create-progress-fill').style.width = '0%'; }
  finally { button.textContent = 'Download & Create Server'; renderServerMemoryLimit(); }
}
async function runServerAction(action) {
  const server = selectedServer(); if (!server) return;
  const buttons = ['#server-start-button', '#server-stop-button', '#server-restart-button']; buttons.forEach(selector => { $(selector).disabled = true; });
  try {
    if (action === 'start') { server.status = 'starting'; state.serverOnlineSince[server.id] = Date.now(); setServerStatus('starting', `Preparing Minecraft ${server.version} · ${server.software.toUpperCase()}`); await api.startServer(server.id); }
    else if (action === 'stop') { server.status = 'stopping'; setServerStatus('stopping', `Stopping Minecraft ${server.version}…`); await api.stopServer(server.id); }
    else { server.status = 'stopping'; setServerStatus('stopping', `Restarting Minecraft ${server.version}…`); await api.restartServer(server.id); }
    state.servers = await api.listServers(); renderServerDashboard();
    toast(action === 'start' ? 'Server process starting. Player status appears when it finishes loading.' : action === 'stop' ? 'Stop requested.' : 'Server restart requested.');
  } catch (error) {
    const current = selectedServer(); if (current) current.status = 'error';
    toast(error.message, 'error');
  }
  finally { buttons.forEach(selector => { $(selector).disabled = false; }); const latest = selectedServer(); if (latest) setServerStatus(latest.status || 'offline'); renderServerList(); }
}
function appendServerLog(event) {
  if (event.id !== state.selectedServerId) return;
  const host = $('#server-console-output'); if (!host) return;
  const stamp = new Date(event.time || Date.now()).toLocaleTimeString();
  const prefix = event.stream === 'stderr' ? '[ERR] ' : event.stream === 'system' ? '' : '';
  host.textContent = `${host.textContent}\n[${stamp}] ${prefix}${event.text}`.slice(-30000);
  host.scrollTop = host.scrollHeight;
}
async function sendServerCommand() {
  const server = selectedServer(); const input = $('#server-command-input');
  if (!server) return;
  const command = input.value.trim(); if (!command) return;
  try { await api.sendServerCommand(server.id, command); input.value = ''; }
  catch (error) { toast(error.message, 'error'); }
}
async function loadInstalledServerPlugins() {
  const server = selectedServer(); if (!server) return;
  const host = $('#server-installed-plugins'); host.replaceChildren();
  const result = await api.listServerPlugins(server.id);
  setText('#server-installed-plugin-count', result.plugins.length);
  if (!result.supported) {
    const note = document.createElement('div'); note.className = 'empty-state compact'; note.textContent = result.software === 'fabric' ? 'Fabric servers use Fabric mods, not Bukkit/Paper plugins. Open the Mods tab.' : 'Vanilla servers do not support Bukkit/Paper plugins. Use Paper or Purpur for plugins.'; host.append(note);
    $('#server-plugin-import').disabled = true; $('#server-plugin-search-button').disabled = true; $('#server-plugin-query').disabled = true; return;
  }
  $('#server-plugin-import').disabled = false; $('#server-plugin-search-button').disabled = false; $('#server-plugin-query').disabled = false;
  if (!result.plugins.length) { const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'No plugins installed in this server yet.'; host.append(empty); return; }
  for (const plugin of result.plugins) {
    const row = document.createElement('div'); row.className = 'server-installed-plugin-row';
    const name = document.createElement('b'); name.textContent = plugin.name;
    const size = document.createElement('small'); size.textContent = formatServerFileSize(plugin.size);
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'small-ghost danger-ghost'; remove.textContent = 'Remove';
    remove.addEventListener('click', async () => {
      if (!confirm(`Remove plugin ${plugin.name}?`)) return;
      try { await api.removeServerFile(server.id, plugin.path); await loadInstalledServerPlugins(); toast(`${plugin.name} removed. Restart the server if it is running.`); }
      catch (error) { toast(error.message, 'error'); }
    });
    row.append(name, size, remove); host.append(row);
  }
}

async function searchServerPlugins() {
  const server = selectedServer(); if (!server) return;
  if (server.software === 'vanilla') { $('#server-plugin-results').textContent = 'Plugin installation requires Paper or Purpur. Vanilla servers do not load Bukkit/Paper plugins.'; return; }
  const query = $('#server-plugin-query').value.trim();
  const host = $('#server-plugin-results'); host.replaceChildren();
  const loading = document.createElement('div'); loading.className = 'empty-state compact'; loading.textContent = 'Searching Modrinth plugins…'; host.append(loading);
  try {
    const results = await api.searchServerPlugins(server.id, query);
    host.replaceChildren();
    if (!results.length) { const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'No compatible plugin projects found for this query.'; host.append(empty); return; }
    for (const plugin of results) {
      const card = document.createElement('article'); card.className = 'server-plugin-card';
      if (plugin.iconUrl) { const icon = document.createElement('img'); icon.src = plugin.iconUrl; icon.alt = ''; card.append(icon); }
      else { const icon = document.createElement('div'); icon.className = 'server-plugin-icon'; icon.textContent = '▦'; card.append(icon); }
      const copy = document.createElement('div'); copy.className = 'server-plugin-copy';
      const name = document.createElement('b'); name.textContent = plugin.title;
      const description = document.createElement('p'); description.textContent = plugin.description || 'Modrinth plugin project';
      const downloads = document.createElement('small'); downloads.textContent = `${Number(plugin.downloads || 0).toLocaleString()} downloads · ${plugin.compatible ? 'Version listed' : 'Version compatibility not confirmed'}`;
      copy.append(name, description, downloads); card.append(copy);
      const install = document.createElement('button'); install.className = 'button button-secondary'; install.type = 'button'; install.textContent = 'Install'; install.addEventListener('click', async () => {
        install.disabled = true; install.textContent = 'Installing…';
        try { const result = await api.downloadServerPlugin(server.id, plugin.projectId); toast(`${result.filename} installed. Restart the server to load it.`); install.textContent = 'Installed'; await loadInstalledServerPlugins(); }
        catch (error) { toast(error.message, 'error'); install.disabled = false; install.textContent = 'Install'; }
      });
      card.append(install); host.append(card);
    }
  } catch (error) { host.replaceChildren(); const node = document.createElement('div'); node.className = 'empty-state compact'; node.textContent = error.message; host.append(node); }
}
async function loadServerFiles() {
  const server = selectedServer(); if (!server) return;
  const host = $('#server-file-list'); host.replaceChildren();
  setText('#server-file-current-path', `/${state.serverFilePath}`);
  $('#server-file-editor').hidden = true;
  const entries = await api.listServerFiles(server.id, state.serverFilePath);
  if (!entries.length) { const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'This folder is empty.'; host.append(empty); }
  for (const item of entries) {
    const row = document.createElement('div'); row.className = 'server-file-row'; row.dataset.filePath = item.path;
    const main = document.createElement('button'); main.type = 'button'; main.className = 'server-file-main'; main.dataset.fileAction = item.type === 'directory' ? 'open' : 'select'; main.dataset.filePath = item.path;
    const symbol = document.createElement('b'); symbol.textContent = item.type === 'directory' ? '▰' : '▤';
    const filename = document.createElement('span'); filename.textContent = item.name; main.append(symbol, filename);
    const size = document.createElement('small'); size.textContent = item.type === 'directory' ? 'Folder' : formatServerFileSize(item.size);
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'small-ghost'; edit.textContent = item.type === 'directory' ? 'Open' : 'Edit'; edit.dataset.fileAction = item.type === 'directory' ? 'open' : 'edit'; edit.dataset.filePath = item.path;
    row.append(main, size, edit); host.append(row);
  }
}
async function loadInstalledServerMods() {
  const server = selectedServer(); if (!server) return;
  const host = $('#server-installed-mods'); host.replaceChildren();
  if (server.software !== 'fabric') { host.textContent = 'Installed server mods are available for Fabric instances.'; setText('#server-installed-mod-count', '0'); return; }
  const files = await api.listServerFiles(server.id, 'mods').catch(() => []);
  const mods = files.filter(item => item.type === 'file' && item.name.toLowerCase().endsWith('.jar'));
  setText('#server-installed-mod-count', mods.length);
  if (!mods.length) { const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'No mods installed in this server yet.'; host.append(empty); return; }
  for (const mod of mods) {
    const row = document.createElement('div'); row.className = 'server-installed-plugin-row';
    const name = document.createElement('b'); name.textContent = mod.name;
    const size = document.createElement('small'); size.textContent = formatServerFileSize(mod.size);
    const remove = document.createElement('button'); remove.className = 'small-ghost danger-ghost'; remove.textContent = 'Remove';
    remove.addEventListener('click', async () => { if (!confirm(`Remove mod ${mod.name}?`)) return; try { await api.removeServerFile(server.id, `mods/${mod.name}`); await loadInstalledServerMods(); toast(`${mod.name} removed. Restart the server to apply changes.`); } catch (error) { toast(error.message, 'error'); } });
    row.append(name, size, remove); host.append(row);
  }
}

async function searchServerMods() {
  const server = selectedServer(); if (!server) return;
  if (server.software !== 'fabric') { $('#server-mod-results').textContent = 'Fabric mods require a Fabric server.'; return; }
  const query = $('#server-mod-query').value.trim(); const host = $('#server-mod-results');
  if (!query) { toast('Enter a mod name to search.', 'warning'); return; }
  host.textContent = 'Searching Modrinth for Fabric mods…';
  try {
    const results = await api.searchServerMods(server.id, query); host.replaceChildren();
    if (!results.length) { host.textContent = 'No compatible Fabric mods were found.'; return; }
    for (const mod of results) {
      const card = document.createElement('article'); card.className = 'server-plugin-card';
      if (mod.iconUrl) { const icon = document.createElement('img'); icon.src = mod.iconUrl; icon.alt = ''; card.append(icon); }
      else { const icon = document.createElement('div'); icon.className = 'server-plugin-icon'; icon.textContent = '◇'; card.append(icon); }
      const copy = document.createElement('div'); copy.className = 'server-plugin-copy';
      const title = document.createElement('b'); title.textContent = mod.title;
      const description = document.createElement('p'); description.textContent = mod.description || 'No description provided.';
      const meta = document.createElement('small'); meta.textContent = `${Number(mod.downloads || 0).toLocaleString()} downloads · ${mod.compatible ? 'Fabric · server compatible' : 'Server compatibility not confirmed'}`;
      copy.append(title, description, meta);
      const install = document.createElement('button'); install.className = 'button button-secondary'; install.textContent = 'Install'; install.disabled = !mod.compatible;
      install.addEventListener('click', async () => { install.disabled = true; install.textContent = 'Installing…'; try { const result = await api.downloadServerMod(server.id, mod.projectId); install.textContent = 'Installed'; toast(`${result.filename} installed. Restart the server to load it.`); } catch (error) { install.disabled = false; install.textContent = 'Install'; toast(error.message, 'error'); } });
      card.append(copy, install); host.append(card);
    }
  } catch (error) { host.textContent = error.message; toast(error.message, 'error'); }
}

async function loadServerBackups() {
  const server = selectedServer(); if (!server) return;
  const host = $('#server-backup-list'); host.replaceChildren();
  const backups = await api.listServerBackups(server.id);
  if (!backups.length) { const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = 'No backups created yet.'; host.append(empty); }
  for (const backup of backups) {
    const row = document.createElement('div'); row.className = 'server-backup-row';
    const info = document.createElement('div');
    const title = document.createElement('b'); title.textContent = new Date(backup.createdAt).toLocaleString();
    const detail = document.createElement('small'); detail.textContent = `${backup.included.length} items · ${(Number(backup.bytes || 0) / 1024 / 1024).toFixed(1)} MB captured · Local snapshot`;
    info.append(title, detail);
    const restore = document.createElement('button'); restore.className = 'small-ghost'; restore.textContent = 'Restore';
    restore.disabled = ['running', 'starting', 'stopping'].includes(server.status);
    restore.addEventListener('click', async () => {
      if (!confirm(`Restore this backup into ${server.name}? Existing matching world/config files will be copied to a rollback folder first.`)) return;
      restore.disabled = true; try { const result = await api.restoreServerBackup(server.id, backup.id); toast(`Backup restored. Previous files saved in ${result.rollbackDirectory}.`); await loadServerBackups(); } catch (error) { toast(error.message, 'error'); restore.disabled = false; }
    });
    row.append(info, restore); host.append(row);
  }
  $('#server-backup-create').disabled = ['running', 'starting', 'stopping'].includes(server.status);
}

async function renderServerNetwork() {
  const server = selectedServer(); if (!server) return;
  const port = Number(server.port) || 25565; const addresses = state.serverSystemInfo?.localIpv4Addresses || [];
  setText('#server-localhost-address', `127.0.0.1:${port}`);
  setText('#server-lan-address', addresses.length ? addresses.map(address => `${address}:${port}`).join(' · ') : 'No LAN IPv4 detected');
  setText('#server-network-port', `${port} / TCP`);
  setText('#playit-local-port', String(port));
  $('#server-public-address').value = server.publicAddress || '';
  $('#server-public-address-copy').disabled = !server.publicAddress;
  const playit = await api.getPlayitStatus();
  updatePlayitPanel(playit);
}

function updatePlayitPanel(status = state.playitStatus || {}) {
  state.playitStatus = status;
  setText('#playit-agent-status', status.message || (status.installed ? 'Playit agent installed.' : 'Playit agent is not installed.'));
  $('#playit-download-button').disabled = Boolean(status.running) || state.playitDownloading === true;
  $('#playit-start-button').disabled = !status.installed || Boolean(status.running);
  $('#playit-stop-button').disabled = !status.running;
  if (status.claimUrl || state.playitClaimUrl) {
    state.playitClaimUrl = status.claimUrl || state.playitClaimUrl;
    $('#playit-claim-row').hidden = false;
  }
  const server = selectedServer();
  if (status.detectedAddress && server && !$('#server-public-address').value.trim()) {
    $('#server-public-address').value = status.detectedAddress;
  }
}

async function refreshJavaRuntimeStatus() {
  const result = await api.detectJava();
  const runtimes = await api.listJavaRuntimes();
  const select = $('#settings-java-runtime');
  const selectedPath = String(state.settings?.javaPath || '');
  const active = state.settings?.profiles?.find(profile => profile.id === state.settings.activeProfileId);
  const required = requiredJavaForServerVersion(active?.version || '1.21.8');
  select.replaceChildren();
  const automatic = document.createElement('option'); automatic.value = ''; automatic.textContent = 'Automatic · Let Minecraft select a compatible Java version'; select.append(automatic);
  for (const runtime of Array.isArray(runtimes) ? runtimes : []) {
    const option = document.createElement('option'); option.value = runtime.executable;
    const compatible = Number(runtime.major) >= required;
    option.textContent = `Java ${runtime.version || runtime.major} · ${runtime.source || 'Detected installation'} · ${compatible ? 'Compatible' : `Needs Java ${required}+ for this version`}`;
    select.append(option);
  }
  select.value = [...select.options].some(option => option.value === selectedPath) ? selectedPath : '';
  $('#java-path').value = selectedPath;
  const button = $('#install-java-21');
  button.textContent = `↓ Install Java ${required}`;
  if (result.found && Number(result.major) >= required) {
    setText('#java-detect-result', `✓ ${result.version || `Java ${result.major}`} detected. Compatible with Minecraft ${active?.version || 'selected profile'} (Java ${required}+).`);
    setText('#home-java', result.version || `Java ${result.major}`);
  } else if (result.found) {
    setText('#java-detect-result', `⚠ Java ${result.major} detected, but Minecraft ${active?.version || 'selected profile'} needs Java ${required} or newer. CRYON can install the matching runtime or use automatic Java management.`);
    setText('#home-java', result.version || `Java ${result.major}`);
  } else {
    setText('#java-detect-result', `${result.message || 'No Java runtime detected.'} CRYON can use automatic Java management or install Java ${required}.`);
    setText('#home-java', 'Automatic');
  }
  return result;
}

function formatServerFileSize(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
async function openServerTextFile(relativePath) {
  const server = selectedServer(); if (!server) return;
  try {
    const file = await api.readServerFile(server.id, relativePath);
    state.selectedServerFile = relativePath;
    setText('#server-file-editor-name', relativePath);
    $('#server-file-editor-content').value = file.content;
    $('#server-file-editor').hidden = false;
    $('#server-file-delete').disabled = false;
  } catch (error) { toast(error.message, 'error'); }
}
async function saveServerTextFile() {
  const server = selectedServer(); if (!server || !state.selectedServerFile) return;
  try {
    await api.writeServerFile(server.id, state.selectedServerFile, $('#server-file-editor-content').value);
    toast('Server file saved.');
    $('#server-file-editor').hidden = true; state.selectedServerFile = null; $('#server-file-delete').disabled = true;
  } catch (error) { toast(error.message, 'error'); }
}
async function deleteSelectedServerFile() {
  const server = selectedServer(); if (!server || !state.selectedServerFile) return;
  if (!confirm(`Delete ${state.selectedServerFile}? This cannot be undone.`)) return;
  try { await api.removeServerFile(server.id, state.selectedServerFile); state.selectedServerFile = null; $('#server-file-delete').disabled = true; $('#server-file-editor').hidden = true; await loadServerFiles(); toast('File deleted.'); }
  catch (error) { toast(error.message, 'error'); }
}
function getServerMemoryBounds() {
  const system = state.serverSystemInfo || {};
  const total = Math.max(0, Number(system.totalMemoryMb) || 0);
  const available = Math.max(0, Number(system.availableMemoryMb) || 0);
  // The selector represents installed physical RAM, not free RAM right now.
  // Real-time availability is enforced by the main process when Start is pressed.
  return { total, available, max: total };
}
function syncServerMemoryControls(source = 'slider') {
  const slider = $('#server-memory'); const number = $('#server-memory-mb');
  const min = 512; const max = Math.max(min, Number(slider.max) || min);
  if (source === 'number' && number.value.trim() === '') return;
  let value = Number(source.startsWith('number') ? number.value : slider.value);
  if (!Number.isFinite(value)) return;
  if (source === 'number' && (value < min || value > max)) return;
  value = Math.max(min, Math.min(max, Math.round(value)));
  slider.value = String(value); number.value = String(value);
  setText('#server-memory-value', `${(value / 1024).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')} GB selected`);
  const percent = max > min ? (value - min) / (max - min) * 100 : 0;
  slider.style.setProperty('--memory-progress', `${percent}%`);
}
function renderServerMemoryLimit() {
  const { total, available, max } = getServerMemoryBounds();
  const slider = $('#server-memory'); const number = $('#server-memory-mb');
  const selectableMax = Math.max(512, max || 512);
  slider.min = '512'; slider.max = String(selectableMax); slider.step = '1';
  number.min = '512'; number.max = String(selectableMax); number.step = '1';
  const current = Number(number.value || slider.value) || 3584;
  const clamped = Math.max(512, Math.min(selectableMax, current));
  slider.value = String(clamped); number.value = String(clamped);
  setText('#server-memory-min-label', '512 MB');
  setText('#server-memory-max-label', `${max.toLocaleString()} MB max`);
  setText('#server-memory-installed-label', total ? `Installed: ${total.toLocaleString()} MB` : 'Detecting installed RAM…');
  const disabled = total < 512;
  $('#server-create-submit').disabled = disabled;
  setText('#server-memory-help', disabled
    ? 'CRYON could not detect at least 512 MB of installed RAM. Refresh system detection before creating a server.'
    : `You can select up to all installed RAM (${(total / 1024).toFixed(1)} GB). Server creation does not depend on free RAM. When you press Start, CRYON checks that Windows has at least ${(clamped / 1024).toFixed(2)} GB available, plus any other running CRYON server allocations. Leave memory for Windows and background apps.`);
  syncServerMemoryControls('slider');
}
function requiredJavaForServerVersion(version) {
  const [major = 1, minor = 0, patch = 0] = String(version || '').split('.').map(Number);
  if (major >= 26) return 25;
  if (major > 1 || minor >= 21 || (minor === 20 && patch >= 5)) return 21;
  if (minor >= 18) return 17;
  if (minor === 17) return 16;
  return 8;
}
async function refreshServerJavaRuntimes() {
  const select = $('#server-java-runtime');
  const previous = select.value;
  const required = requiredJavaForServerVersion($('#server-version').value);
  setText('#server-java-requirement', `Minecraft ${$('#server-version').value} requires Java ${required} or newer.`);
  const runtimes = await api.listJavaRuntimes();
  state.serverJavaRuntimes = Array.isArray(runtimes) ? runtimes : [];
  select.replaceChildren();
  const automatic = document.createElement('option'); automatic.value = ''; automatic.textContent = 'Automatic · Choose compatible runtime'; select.append(automatic);
  for (const runtime of state.serverJavaRuntimes) {
    const option = document.createElement('option'); option.value = runtime.executable;
    const compatible = Number(runtime.major) >= required;
    option.textContent = `Java ${runtime.version || runtime.major} · ${compatible ? 'Compatible' : `Needs Java ${required}+`} · ${runtime.vendor || 'Detected'}`;
    option.disabled = !compatible;
    option.dataset.major = String(runtime.major);
    select.append(option);
  }
  const installedMajors = new Set(state.serverJavaRuntimes.map(runtime => Number(runtime.major)));
  const downloadableMajors = [8, 16, 17, 21, 25].filter(major => major >= required && !installedMajors.has(major));
  if (downloadableMajors.length) {
    const group = document.createElement('optgroup'); group.label = 'Install when selected · Eclipse Temurin';
    for (const major of downloadableMajors) {
      const option = document.createElement('option'); option.value = `install:${major}`;
      option.textContent = `Java ${major} · Download and install automatically`;
      option.dataset.installMajor = String(major);
      group.append(option);
    }
    select.append(group);
  }
  const priorStillAvailable = [...select.options].some(option => option.value === previous && !option.disabled && !option.dataset.installMajor);
  select.value = priorStillAvailable ? previous : '';
  const compatible = state.serverJavaRuntimes.filter(runtime => Number(runtime.major) >= required).sort((a, b) => a.major - b.major);
  const exact = compatible.find(runtime => Number(runtime.major) === required);
  const chosen = state.serverJavaRuntimes.find(runtime => runtime.executable === select.value);
  setText('#server-java-help', chosen
    ? `Selected Java ${chosen.major} (${chosen.version}). This runtime will be saved only for this server.`
    : compatible.length
      ? `Automatic mode will use Java ${exact?.major || compatible[0].major} (${exact?.version || compatible[0].version}) for this server. Select another Java version below to download it automatically.`
      : `No compatible Java ${required}+ installation found. CRYON will download and install Java ${required} automatically when you open this creation step.`);
  const install = $('#server-java-install');
  install.textContent = state.serverJavaInstallInProgress ? 'Installing Java…' : `↓ Install Java ${required}`;
  install.disabled = state.serverJavaInstallInProgress || Boolean(exact);
  install.title = exact ? `Java ${required} is already installed.` : `Download and verify Eclipse Temurin Java ${required}.`;
}

async function ensureCompatibleServerJava() {
  await refreshServerJavaRuntimes();
  const required = requiredJavaForServerVersion($('#server-version').value);
  const compatible = state.serverJavaRuntimes.some(runtime => Number(runtime.major) >= required);
  if (!compatible && !state.serverJavaInstallInProgress) {
    setText('#server-java-help', `No compatible Java ${required}+ runtime found. CRYON is downloading and installing Java ${required} automatically.`);
    await installServerJavaMajor(required);
  }
}

async function installServerJavaMajor(major) {
  if (state.serverJavaInstallInProgress) return;
  const version = Number(major);
  if (![8, 16, 17, 21, 25].includes(version) || version < requiredJavaForServerVersion($('#server-version').value)) {
    throw new Error(`Java ${version} is not compatible with Minecraft ${$('#server-version').value}.`);
  }
  const select = $('#server-java-runtime');
  const installButton = $('#server-java-install');
  const createButton = $('#server-create-submit');
  const createWasDisabled = createButton.disabled;
  state.serverJavaInstallInProgress = true;
  select.disabled = true; installButton.disabled = true; createButton.disabled = true;
  $('#server-java-progress').hidden = false;
  $('#server-java-progress-fill').style.width = '3%';
  setText('#server-java-progress-label', `Preparing Temurin Java ${version}…`);
  setText('#server-java-help', `Installing Java ${version}. CRYON will select it for this server after verification.`);
  try {
    const installed = await api.installJavaMajor(version);
    await refreshServerJavaRuntimes();
    select.value = installed.executable;
    setText('#server-java-help', `Java ${installed.major} (${installed.version}) installed, verified and selected for this server only.`);
    $('#server-java-progress-fill').style.width = '100%';
    setText('#server-java-progress-label', `Java ${installed.version || installed.major} ready. This runtime is selected for this server.`);
    toast(`Java ${installed.major} installed and selected for this server.`);
  } catch (error) {
    setText('#server-java-progress-label', `Installation failed: ${error.message}`);
    setText('#server-java-help', `Java ${version} installation failed. Choose an installed runtime or retry the download. ${error.message}`);
    toast(`Java ${version} installation failed: ${error.message}`, 'error');
    await refreshServerJavaRuntimes().catch(() => {});
  } finally {
    state.serverJavaInstallInProgress = false;
    select.disabled = false; createButton.disabled = createWasDisabled;
    await refreshServerJavaRuntimes().catch(() => { installButton.disabled = false; });
    // refreshServerJavaRuntimes preserves the selected executable after a successful install.
  }
}
function applyServerOptimizationPreset() {
  const preset = $('#server-optimization').value;
  const settings = { 'low-resource': [6, 4], balanced: [8, 6], performance: [10, 8] };
  if (settings[preset]) {
    $('#server-view-distance').value = String(settings[preset][0]);
    $('#server-simulation-distance').value = String(settings[preset][1]);
  }
}



function setSkinStatus(message, type = 'info') {
  const status = $('#skin-status');
  if (status) { status.textContent = message; status.dataset.state = type; }
}

function renderSkinControls() {
  const account = state.account;
  const microsoft = account?.type === 'microsoft';
  const offline=account?.type==='offline';
  $('#skin-upload-button').disabled = !state.selectedSkin || (!microsoft&&!offline) || state.skinUploading;
  $('#skin-upload-button').textContent=offline?'Save offline skin':'Upload Skin to Minecraft';
  $('#offline-skin-reset').hidden=!offline; $('#offline-skin-export').hidden=!offline;
  $('#offline-skin-reset').disabled=state.skinUploading;$('#offline-skin-export').disabled=state.skinUploading;
  $('#skin-choose-button').disabled = state.skinUploading;
  $('#skin-variant').disabled = state.skinUploading || Boolean(state.selectedSkin?.legacy);
  $('#skin-refresh-button').disabled = state.skinUploading || !account;
  setText('#skin-upload-hint', microsoft
    ? `Uploading to ${account.username || 'your Microsoft Minecraft account'} changes the official account skin. Other players can see it after Minecraft refreshes the profile.`
    : 'Offline skin saves to this PC. Enable in-game skin installs compatible CustomSkinLoader in the selected modded profile and syncs your own skin before launch. No skin upload.');
  setText('#skin-current-account', account?.username || 'No account selected');
}

async function refreshCurrentSkin() {
  renderSkinControls();
  if (!state.account) {
    state.currentSkin = null;
    $('#skin-current-image').hidden = true;
    $('#skin-current-placeholder').hidden = false;
    setText('#skin-account-state', state.account?.type === 'offline' ? 'OFFLINE ACCOUNT' : 'SIGN IN REQUIRED');
    setText('#skin-current-variant', 'Official account skin is available after Microsoft sign-in.');
    return;
  }
  setText('#skin-account-state', 'LOADING');
  try {
    const current = await api.getCurrentSkin();
    state.currentSkin = current;
    if (current?.url) {
      $('#skin-current-image').src = current.url;
      $('#skin-current-image').hidden = false;
      $('#skin-current-placeholder').hidden = true;
      setText('#skin-current-variant', current.source==='official-default'?'Official default Steve':current.source==='offline-local'?'Saved on this PC':`${String(current.variant || 'classic').toUpperCase()} · ACTIVE ON YOUR MINECRAFT ACCOUNT`);
      setText('#skin-account-state', 'ACTIVE');
    } else {
      $('#skin-current-image').hidden = true;
      $('#skin-current-placeholder').hidden = false;
      setText('#skin-current-variant', 'No active skin was returned by the Minecraft profile.');
      setText('#skin-account-state', 'NO SKIN');
    }
  } catch (error) {
    $('#skin-current-image').hidden = true;
    $('#skin-current-placeholder').hidden = false;
    setText('#skin-account-state', 'UNAVAILABLE');
    setText('#skin-current-variant', error.message || 'Could not load the current account skin.');
    throw error;
  }
}

async function chooseSkinFile() {
  try {
    const selected = await api.pickSkinFile();
    if (!selected) return;
    state.selectedSkin = selected;
    $('#skin-selected-preview').src = selected.previewUrl;
    $('#skin-selected-preview').hidden = false;
    $('#skin-selected-placeholder').hidden = true;
    setText('#skin-selected-name', selected.fileName);
    setText('#skin-selected-size', `PNG · ${selected.width}×${selected.height}${selected.legacy ? ' · legacy layout (Classic only)' : ''}`);
    $('#skin-variant').value = selected.legacy ? 'classic' : (selected.variant || 'classic');
    renderSkinControls();
    setSkinStatus(state.account?.type==='offline'?'Skin image validated. Save it for this offline account.':'Skin image validated. Upload it to apply it to your Minecraft account.', 'success');
  } catch (error) { setSkinStatus(error.message, 'error'); toast(error.message, 'error'); }
}

async function uploadSelectedSkin() {
  if (!state.selectedSkin) return setSkinStatus('Choose a PNG skin first.', 'error');
  if (!state.account) return setSkinStatus('Select an account first.', 'error');
  const offline=state.account.type==='offline';
  state.skinUploading = true; renderSkinControls(); setSkinStatus('Uploading skin to Minecraft…', 'info');
  try {
    const result = await (offline?api.saveOfflineSkin($('#skin-variant').value):api.uploadSkin($('#skin-variant').value));
    if (result?.currentSkin) state.currentSkin = result.currentSkin;
    state.selectedSkin = null;
    $('#skin-selected-preview').hidden = true;
    $('#skin-selected-placeholder').hidden = false;
    setText('#skin-selected-name', 'No file selected');
    setText('#skin-selected-size', 'PNG · 64×64 or legacy 64×32');
    setSkinStatus(offline?'Offline skin saved locally.':'Skin uploaded successfully to your Microsoft Minecraft account.', 'success');
    toast(offline?'Offline skin saved.':'Minecraft skin uploaded successfully.');
    skinPreviewCache.delete(state.account?.id);
    renderLiveSkin('home', state.account, true); renderLiveSkin('account', state.account, true);
    await refreshCurrentSkin();
  } catch (error) { setSkinStatus(error.message, 'error'); toast(error.message, 'error'); }
  finally { state.skinUploading = false; renderSkinControls(); }
}

async function initialize() {
  document.body.classList.add('home-active');
  document.body.classList.toggle('tauri-start',location.protocol==='http:');
  try {
    const initial = await api.getState();
    state.gameBusy = Boolean(initial.launcherRunning); wallpaper.sync();
    state.settings = initial.settings; state.account = initial.account; state.accounts = initial.accounts || [];
    setText('#app-version', `v${initial.appVersion || '0.11.35'}`);
    state.performance = state.settings.performance || PRESETS.balanced;
    state.selectedPreset = state.settings.performancePreset || 'balanced';
    
    setText('#secure-status', initial.secureStorageAvailable ? 'OS-managed' : 'Unavailable (session only)');
    loadVersionArtwork();
    const freshVersions = api.getVersions().catch(() => null);
    const cached = await api.getCachedVersions().catch(() => []);
    state.versions = cached.length ? cached : [...new Set([...CRYON_VERSIONS,'1.20.4','1.19.4','1.16.5','1.12.2','1.8.9'])].map(id=>({id,type:'release'}));
    populateVersionSelect($('#server-version'), state.versions.find(item => item.type === 'release')?.id || '1.21.4');
    const activeProfile = state.settings.profiles.find(item => item.id === state.settings.activeProfileId) || state.settings.profiles[0];
    populateVersionSelect($('#version-select'), activeProfile?.version || state.settings.minecraftVersion);
    populateVersionSelect($('#new-profile-version'), state.versions.find(item => item.type === 'release')?.id || '1.21.1');
    resetProfileFormMode();
    applySettingsToForm(); updateAccount(initial.account); renderAccounts(); setAuthMethod('microsoft');
    state.firstProfile = !state.settings.profiles.length;
    document.body.classList.toggle('first-profile',state.firstProfile);
    if (state.firstProfile) { setCreationEdition('cryon'); showPage('add-version'); }
    document.body.classList.add('boot-complete');
    setTimeout(()=>document.body.classList.remove('booting'),160);
    void loadPartnerServers().catch(()=>{});
    if (state.partnerPingTimer) clearInterval(state.partnerPingTimer);
    state.partnerPingTimer = setInterval(() => loadPartnerServers().catch(() => {}), 60000);
    refreshJavaRuntimeStatus().catch(error => setText('#java-detect-result', `Java detection unavailable: ${error.message}`));
    renderPerformance(); 
    setText('#versions-source', cached.length ? 'Cached releases' : 'Bundled releases');
    freshVersions.then(result => {
      if (!result?.versions?.length || result.source === 'offline-fallback') return;
      state.versions = result.versions;
      for (const id of ['#server-version','#version-select','#new-profile-version']) {
        const select = $(id);
        if (!state.profileSetup && select !== document.activeElement)
          populateVersionSelect(select, select.value || state.versions[0].id);
      }
      if (!state.profileSetup && state.creationEdition !== 'cryon') renderVersionChoices();
      setText('#versions-source', result.source === 'mojang' ? 'Mojang manifest' : 'Cached releases');
    }).catch(error => console.warn('Version refresh failed',error.message));
    await refreshMods(); renderPerformance();
    if(initial.launcherRunning && initial.gameStartedAt){state.gameBusy=true;state.gameRunning=true;$('#play-button').disabled=false;$('#play-button').classList.add('game-running');setText('#play-label','Stop Game');setText('.play-symbol','■');startGameClock(initial.gameStartedAt);if(initial.gameStopping)markStopping();}
  } catch (error) { document.body.classList.remove('booting'); toast(`Launcher initialization: ${error.message}`, 'error'); }
}
function updateAccount(account) {
  const previousAccountId = state.account?.id || null;
  state.account = account;
  chatController.setAccount(account);
  if (previousAccountId !== (account?.id || null) && state.selectedSkin) {
    state.selectedSkin = null;
    if ($('#skin-selected-preview')) $('#skin-selected-preview').hidden = true;
    if ($('#skin-selected-placeholder')) $('#skin-selected-placeholder').hidden = false;
    setText('#skin-selected-name', 'No file selected');
    setText('#skin-selected-size', 'PNG · 64×64 or legacy 64×32');
  }
  if ($('#skin-upload-button')) renderSkinControls();
  setText('#auth-status', account ? (account.type === 'offline' ? 'Offline local identity' : 'Microsoft connected') : 'Not connected');
  updateHomeProfileSummary();
}

function loaderLabel(loader) {
  return ({ vanilla: 'Vanilla', fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt' })[loader] || 'Vanilla';
}
function autoProfileName(version, loader) {
  return `${version}-${loaderLabel(loader)}`;
}
function setGeneratedProfileName(force = false) {
  const input = $('#new-profile-name');
  if (!input) return;
  if (force || !state.profileNameTouched) {
    let generated = state.creationEdition === 'cryon' ? 'Cryon-' + $('#new-profile-version').value + '-Fabric' : autoProfileName($('#new-profile-version').value, $('#new-profile-loader').value);
    const existing = new Set((state.settings?.profiles || []).map(item => item.name.toLowerCase()));
    if (existing.has(generated.toLowerCase())) {
      let suffix = 2;
      while (existing.has(`${generated}-${suffix}`.toLowerCase())) suffix += 1;
      generated = `${generated}-${suffix}`;
    }
    input.value = generated;
  }
  const folderSlug = input.value.normalize('NFKC').trim().toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 48).replace(/_+$/g, '') || 'profile';
  setText('#new-profile-folder-preview', `.${folderSlug}`);
  const submit = $('#create-profile');
  if (submit && !state.profileSetup) { submit.textContent = 'Create Profile'; submit.disabled = !$('#new-profile-version').value; }
}
function setCreationEdition(edition) {
  if (state.profileSetup) return;
  const cryon = edition === 'cryon';
  const changed = (state.creationEdition === 'cryon') !== cryon;
  state.creationEdition = cryon ? 'cryon' : 'java';
  $('#cryon-edition-panel').hidden = !cryon;
  $('#java-edition-panel').hidden = false;
  $$('[data-create-edition]').forEach(button => {
    const selected = cryon && button.dataset.createEdition === 'cryon';
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  if (changed) {
    state.profileNameTouched = false;
    $('#new-profile-loader-version').value = '';
    $('#new-version-search').value = '';
    $('#new-version-view').value = cryon ? 'all' : 'families';
    if (cryon) {
      $('#new-profile-loader').value = 'fabric';
      selectCreationFamily(versionFamily(CRYON_VERSIONS[0]), CRYON_VERSIONS[0]);
    } else {
      const latest = state.versions.find(item => item.type === 'release')?.id || '1.21.1';
      selectCreationFamily(versionFamily(latest), latest);
    }
    renderVersionChoices();
  }
}
function versionFamily(id) { return /^\d+\.\d+(?:\.\d+)?$/.test(id) ? id.split('.').slice(0,2).join('.') : id; }
function creationReleaseGroups() {
  const groups = new Map();
  const releases = state.creationEdition === 'cryon' ? CRYON_VERSIONS.map(id => ({ id, type: 'release' })) : state.versions.filter(item => item.type === 'release');
  for (const item of releases) {
    const family = versionFamily(item.id);
    if (!groups.has(family)) groups.set(family, []);
    if (!groups.get(family).some(version => version.id === item.id)) groups.get(family).push(item);
  }
  return groups;
}
function selectCreationFamily(family, preferred = '') {
  const select = $('#new-profile-version');
  const versions = creationReleaseGroups().get(family) || [];
  select.replaceChildren();
  for (const release of versions) {
    const option = document.createElement('option'); option.value = release.id; option.textContent = release.id; select.append(option);
  }
  select.value = versions.some(item => item.id === preferred) ? preferred : (versions[0]?.id || '');
  syncCreationSelection();
}
function syncCreationSelection() {
  const version = $('#new-profile-version').value;
  const loader = $('#new-profile-loader');
  const cryon = state.creationEdition === 'cryon';
  if (cryon) loader.value = 'fabric';
  else if (version && !loaderCompatibility(version, loader.value).ok) loader.value = 'vanilla';
  $$('#page-add-version [data-create-loader]').forEach(button => {
    button.disabled = !version || !loaderCompatibility(version, button.dataset.createLoader).ok;
    const selected = !cryon && loader.value === button.dataset.createLoader;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  $('#create-loader-build').hidden = loader.value === 'vanilla';
  const build = getCryonBuild(version, loader.value);
  setText('#new-profile-compat', build ? 'Fabric ' + build.minLoader + '+ · Java ' + build.javaMajor + ' · Preview builds' : version ? loaderCompatibility(version,loader.value).message : 'No release available.');
  setText('#starter-pack-note', build ? 'First Play installs Minecraft, CryonHUD, CryonMenu and compatible mods.' : loader.value === 'fabric' ? 'First Play installs Minecraft and compatible mods.' : 'First Play installs Minecraft and required game files.');
  setText('#create-version-title', version ? 'Minecraft ' + version : 'Choose a release');
  const img = $('#create-version-image');
  if (img.dataset.versionArt !== version) {
    img.hidden = true; img.parentElement.classList.remove('has-official-art'); img.parentElement.dataset.relatedArt = '';
    img.dataset.versionArt = version; applyVersionArt(img);
  }
  setGeneratedProfileName();
}
function versionCardEntries(groups, query, mode) {
  const entries = [];
  for (const [family, versions] of groups) {
    if (mode === 'all') {
      for (const version of versions) if (!query || version.id.toLowerCase().includes(query)) {
        entries.push({ family, version: version.id, label: version.id, count: 1, exact: true });
      }
    } else if (!query || family.toLowerCase().includes(query) || versions.some(item => item.id.toLowerCase().includes(query))) {
      const matching = versions.find(item => item.id.toLowerCase() === query);
      entries.push({ family, version: matching?.id || versions[0].id, label: family, count: versions.length, exact: false, matched: Boolean(matching) });
    }
  }
  return entries;
}
function renderVersionChoices() {
  const host = $('#new-version-choices'); if (!host) return;
  const scroll = host.scrollTop; host.replaceChildren();
  const selected = $('#new-profile-version').value;
  const query = $('#new-version-search').value.trim().toLowerCase();
  const mode = $('#new-version-view').value;
  const entries = versionCardEntries(creationReleaseGroups(), query, mode);
  setText('#version-choice-count', entries.length + (mode === 'all' ? ' releases' : ' release families'));
  for (const item of entries) {
    const isSelected = item.exact ? selected === item.version : versionFamily(selected) === item.family;
    const button = document.createElement('button'); button.type = 'button';
    button.className = 'version-choice-card' + (isSelected ? ' selected' : '');
    button.dataset.versionId = item.exact ? item.version : item.family; button.setAttribute('aria-pressed', String(isSelected));
    button.setAttribute('aria-label', 'Minecraft ' + item.label + (item.exact ? '' : ' release family'));
    const art = document.createElement('span'); art.className = 'version-choice-art premium-version-cover';
    const placeholder = document.createElement('span'); placeholder.className = 'version-cover-placeholder'; placeholder.textContent = 'MINECRAFT JAVA';
    const cover = document.createElement('img'); cover.className = 'official-version-image'; cover.alt = ''; cover.hidden = true; cover.dataset.versionArt = item.version; art.append(placeholder, cover); applyVersionArt(cover);
    const caption = document.createElement('span'); caption.className = 'cover-version-caption'; caption.textContent = item.label; art.append(caption);
    const detail = document.createElement('span'); detail.className = 'version-choice-detail';
    const title = document.createElement('span'); title.className = 'version-choice-title'; title.textContent = state.creationEdition === 'cryon' ? 'Cryon Client · Fabric' : item.exact ? 'Java Edition' : 'Minecraft ' + item.label;
    const count = document.createElement('small'); count.textContent = item.exact ? (state.creationEdition === 'cryon' ? '2 bundled mods · Preview' : 'Release') : item.count + (item.count === 1 ? ' release' : ' releases');
    detail.append(title,count); button.append(art,detail);
    button.addEventListener('click', () => {
      if (state.profileSetup) return;
      $('#new-profile-loader-version').value = '';
      selectCreationFamily(item.family, item.exact || item.matched ? item.version : (versionFamily(selected) === item.family ? selected : item.version));
      renderVersionChoices();
    });
    host.append(button);
  }
  if (!entries.length) {
    const empty = document.createElement('div'); empty.className = 'empty-state compact'; empty.textContent = query ? 'No matching releases.' : 'No Minecraft releases available. Check your connection.'; host.append(empty);
  }
  host.scrollTop = scroll;
}
function setAuthMethod(method) {
  state.selectedAuthMethod = method === 'local' ? 'local' : 'microsoft';
  $('#auth-method-microsoft')?.classList.toggle('selected', state.selectedAuthMethod === 'microsoft');
  $('#auth-method-local')?.classList.toggle('selected', state.selectedAuthMethod === 'local');
  $('#microsoft-auth-panel').hidden = state.selectedAuthMethod !== 'microsoft';
  $('#local-auth-panel').hidden = state.selectedAuthMethod !== 'local';
}

$$('[data-page]').forEach(button => button.addEventListener('click', () => showPage(button.dataset.page)));
$('#server-hub-create').addEventListener('click',showServerCreateForm);$('#server-hub-back').addEventListener('click',showServerHub);
$('#server-new-button').addEventListener('click', showServerCreateForm);
$('#server-empty-create').addEventListener('click', showServerCreateForm);
$('#server-create-cancel').addEventListener('click', () => { $('#server-create-panel').hidden = true; showServerHub(); });
$('#server-list').addEventListener('click', async event => {
  const button = event.target.closest('[data-server-id]'); if (!button) return;
  state.selectedServerId = button.dataset.serverId; state.serverFilePath = ''; state.selectedServerFile = null; state.serverTab = 'overview';
  state.servers = await api.listServers(); renderServerList(); showServerDashboard(); setServerTab('overview');
  setText('#server-console-output', `[CRYON] Selected ${selectedServer()?.name || 'server'}.`);
  refreshServerMetrics().catch(error => toast(error.message, 'error'));
});
$('#server-create-submit').addEventListener('click', createServerFromForm);
$('#server-memory').addEventListener('input', () => syncServerMemoryControls('slider'));
$('#server-memory-mb').addEventListener('input', () => syncServerMemoryControls('number'));
$('#server-memory-mb').addEventListener('change', () => syncServerMemoryControls('number-commit'));
$('#server-version').addEventListener('change', () => ensureCompatibleServerJava().catch(error => { setText('#server-java-help', `Automatic Java setup failed: ${error.message}`); toast(error.message, 'error'); }));
$('#server-java-runtime').addEventListener('change', async () => {
  const value = $('#server-java-runtime').value;
  const installMatch = /^install:(8|16|17|21|25)$/.exec(value);
  if (installMatch) { await installServerJavaMajor(Number(installMatch[1])).catch(error => setText('#server-java-help', error.message)); return; }
  if (!value) await ensureCompatibleServerJava().catch(error => setText('#server-java-help', error.message));
  else await refreshServerJavaRuntimes().catch(error => setText('#server-java-help', error.message));
});
$('#server-optimization').addEventListener('change', applyServerOptimizationPreset);
$('#server-view-distance').addEventListener('input', () => { if ($('#server-optimization').value !== 'custom') $('#server-optimization').value = 'custom'; });
$('#server-simulation-distance').addEventListener('input', () => { if ($('#server-optimization').value !== 'custom') $('#server-optimization').value = 'custom'; });
$('#server-java-install').addEventListener('click', () => installServerJavaMajor(requiredJavaForServerVersion($('#server-version').value)).catch(error => setText('#server-java-help', error.message)));
$('#server-operation-stop').addEventListener('click', () => runServerAction('stop'));
$('#server-start-button').addEventListener('click', () => runServerAction('start'));
$('#server-stop-button').addEventListener('click', () => runServerAction('stop'));
$('#server-restart-button').addEventListener('click', () => runServerAction('restart'));
$('#server-open-folder').addEventListener('click', async () => { const server = selectedServer(); if (server) try { await api.openServerFolder(server.id); } catch (error) { toast(error.message, 'error'); } });
$('#server-delete-button').addEventListener('click', async () => {
  const server = selectedServer(); if (!server) return;
  if (!confirm(`Permanently delete ${server.name} and all its server files, worlds and plugins? This cannot be undone.`)) return;
  try {
    await api.deleteServer(server.id); state.selectedServerId = null; state.serverFilePath = ''; state.selectedServerFile = null;
    state.servers = await api.listServers(); state.selectedServerId = state.servers[0]?.id || null;
    renderServerList(); await refreshServerPage(); toast('Server and its local files deleted.');
  } catch (error) { toast(error.message, 'error'); }
});
$$('[data-server-tab]').forEach(button => button.addEventListener('click', () => setServerTab(button.dataset.serverTab)));
$('#server-command-send').addEventListener('click', sendServerCommand);
$('#server-command-input').addEventListener('keydown', event => { if (event.key === 'Enter') sendServerCommand(); });
$('#server-console-clear').addEventListener('click', () => { $('#server-console-output').textContent = '[CRYON] Console view cleared.'; state.serverLogs = []; });
$('#playit-download-button').addEventListener('click', async () => {
  const button = $('#playit-download-button'); button.disabled = true; state.playitDownloading = true;
  $('#playit-download-progress').hidden = false; $('#playit-download-progress-fill').style.width = '3%'; setText('#playit-download-progress-label', 'Checking official Playit release…');
  try { const result = await api.downloadPlayitAgent(); toast(`Playit ${result.version} downloaded and verified.`); updatePlayitPanel(await api.getPlayitStatus()); }
  catch (error) { setText('#playit-download-progress-label', `Download failed: ${error.message}`); toast(error.message, 'error'); }
  finally { state.playitDownloading = false; button.disabled = false; }
});
$('#playit-start-button').addEventListener('click', async () => {
  state.playitClaimUrl = null; $('#playit-claim-row').hidden = true; $('#playit-agent-output').textContent = '[CRYON] Starting Playit agent…';
  try { await api.startPlayitAgent(); updatePlayitPanel(await api.getPlayitStatus()); toast('Playit agent started. Complete the account claim if CRYON shows a link.'); }
  catch (error) { toast(`Playit start failed: ${error.message}`, 'error'); }
});
$('#playit-stop-button').addEventListener('click', async () => {
  try { await api.stopPlayitAgent(); updatePlayitPanel(await api.getPlayitStatus()); toast('Playit agent stopped.'); }
  catch (error) { toast(error.message, 'error'); }
});
$('#playit-open-dashboard').addEventListener('click', async () => { try { await api.openPlayitDashboard(); } catch (error) { toast(error.message, 'error'); } });
$('#playit-claim-open').addEventListener('click', async () => { if (!state.playitClaimUrl) return; try { await api.openPlayitClaim(state.playitClaimUrl); } catch (error) { toast(error.message, 'error'); } });
$('#server-public-address-save').addEventListener('click', async () => {
  const server = selectedServer(); if (!server) return;
  try {
    const address = await api.saveServerPublicAddress(server.id, $('#server-public-address').value);
    state.servers = await api.listServers();
    $('#server-public-address').value = address;
    $('#server-public-address-copy').disabled = !address;
    toast(address ? `Public address saved: ${address}` : 'Public address cleared.');
  } catch (error) { toast(error.message, 'error'); }
});
$('#server-public-address-copy').addEventListener('click', async () => {
  const value = $('#server-public-address').value.trim(); if (!value) return;
  try { await navigator.clipboard.writeText(value); toast('Public address copied.'); }
  catch { toast('Clipboard access is unavailable. Select and copy the address manually.', 'warning'); }
});
api.onJavaInstallProgress(progress => {
  $('#java-install-progress').hidden = false;
  if (Number.isFinite(progress.percent)) $('#java-install-progress-fill').style.width = `${Math.max(3, Math.min(100, progress.percent))}%`;
  else $('#java-install-progress-fill').style.width = '35%';
  setText('#java-install-progress-label', progress.message || `Java setup: ${progress.stage || 'working'}…`);
  if ($('#server-java-progress') && !$('#server-java-progress').hidden) {
    $('#server-java-progress-fill').style.width = `${Math.max(3, Math.min(100, Number(progress.percent) || 35))}%`;
    setText('#server-java-progress-label', progress.message || `Preparing Java ${requiredJavaForServerVersion($('#server-version').value)}…`);
  }
});
api.onPlayitDownloadProgress(progress => {
  $('#playit-download-progress').hidden = false;
  if (Number.isFinite(progress.percent)) $('#playit-download-progress-fill').style.width = `${Math.max(3, Math.min(100, progress.percent))}%`;
  setText('#playit-download-progress-label', progress.message || 'Downloading Playit agent…');
});
api.onPlayitStatus(status => updatePlayitPanel(status));
api.onPlayitLog(payload => {
  const output = $('#playit-agent-output');
  output.textContent = `${output.textContent}\n${payload.text || ''}`.slice(-18000);
  output.scrollTop = output.scrollHeight;
  if (payload.claimUrl) { state.playitClaimUrl = payload.claimUrl; $('#playit-claim-row').hidden = false; }
  if (payload.detectedAddress && !$('#server-public-address').value.trim()) $('#server-public-address').value = payload.detectedAddress;
});
$('#server-plugin-search-button').addEventListener('click', searchServerPlugins);
$('#server-plugin-query').addEventListener('keydown', event => { if (event.key === 'Enter') searchServerPlugins(); });
$('#server-mod-search-button').addEventListener('click', searchServerMods);
$('#server-mod-query').addEventListener('keydown', event => { if (event.key === 'Enter') searchServerMods(); });
$('#server-backup-create').addEventListener('click', async () => { const server = selectedServer(); if (!server) return; const button = $('#server-backup-create'); button.disabled = true; button.textContent = 'Creating…'; try { const backup = await api.createServerBackup(server.id); toast(`Backup created: ${backup.id}`); await loadServerBackups(); } catch (error) { toast(error.message, 'error'); } finally { button.disabled = false; button.textContent = '＋ Create Backup'; } });
$('#server-plugin-import').addEventListener('click', async () => {
  const server = selectedServer(); if (!server) return;
  try { const result = await api.importServerPlugin(server.id); if (result) { toast(`${result} copied to plugins/. Restart the server to load it.`); await loadInstalledServerPlugins(); } }
  catch (error) { toast(error.message, 'error'); }
});
$('#server-file-open-folder').addEventListener('click', async () => { const server = selectedServer(); if (server) try { await api.openServerFolder(server.id); } catch (error) { toast(error.message, 'error'); } });
$('#server-file-upload').addEventListener('click', async () => { const server = selectedServer(); if (!server) return; try { const result = await api.uploadServerFile(server.id, state.serverFilePath); if (result) { await loadServerFiles(); toast(`${result} uploaded to this server folder.`); } } catch (error) { toast(error.message, 'error'); } });
$('#server-file-up').addEventListener('click', async () => { if (!state.serverFilePath) return; state.serverFilePath = state.serverFilePath.split('/').slice(0, -1).join('/'); state.selectedServerFile = null; $('#server-file-delete').disabled = true; await loadServerFiles().catch(error => toast(error.message, 'error')); });
$('#server-file-list').addEventListener('click', async event => {
  const action = event.target.closest('[data-file-action]'); if (!action) return;
  const relativePath = action.dataset.filePath;
  if (action.dataset.fileAction === 'open') { state.serverFilePath = relativePath; state.selectedServerFile = null; $('#server-file-delete').disabled = true; await loadServerFiles().catch(error => toast(error.message, 'error')); }
  else if (action.dataset.fileAction === 'edit') await openServerTextFile(relativePath);
  else { state.selectedServerFile = relativePath; $('#server-file-delete').disabled = false; $$('.server-file-row').forEach(row => row.classList.toggle('selected', row.dataset.filePath === relativePath)); }
});
$('#server-file-editor-cancel').addEventListener('click', () => { $('#server-file-editor').hidden = true; state.selectedServerFile = null; $('#server-file-delete').disabled = true; });
$('#server-file-editor-save').addEventListener('click', saveServerTextFile);
$('#server-file-delete').addEventListener('click', deleteSelectedServerFile);
api.onServerLog(appendServerLog);
api.onServerCreateProgress(progress => {
  if (!$('#server-create-progress') || $('#server-create-progress').hidden) return;
  const pct = progress.stage === 'download' ? 55 : progress.stage === 'resolve' ? 20 : 35;
  $('#server-create-progress-fill').style.width = `${pct}%`;
  setText('#server-create-progress-label', progress.message || (progress.stage === 'download' ? 'Downloading server JAR…' : 'Preparing local server…'));
});
api.onServerStatus(event => {
  const server = state.servers.find(item => item.id === event.id);
  if (server) server.status = event.status;
  if (event.status === 'starting' && !state.serverOnlineSince[event.id]) state.serverOnlineSince[event.id] = Date.now();
  if (['offline', 'error'].includes(event.status)) delete state.serverOnlineSince[event.id];
  renderServerList();
  if (event.id === state.selectedServerId) setServerStatus(event.status, event.message);
});
document.addEventListener('click', () => $$('.profile-card-context-menu').forEach(menu => { menu.hidden = true; }));
$('#account-action').addEventListener('click', () => showPage(state.account ? 'accounts' : 'add-account'));
$('#microsoft-login').addEventListener('click', async () => {
  const button = $('#microsoft-login'); button.disabled = true; button.textContent = 'Opening Microsoft sign in…';
  try { state.account = await api.login(); const data = await api.getState(); state.accounts = data.accounts || []; updateAccount(state.account); renderAccounts(); showPage('accounts'); toast('Microsoft account added.'); }
  catch (error) { toast(error.message, 'error'); }
  finally { button.disabled = false; button.textContent = 'Sign in with Microsoft'; }
});
$('#offline-login').addEventListener('click', async () => {
  const button = $('#offline-login'); button.disabled = true;
  try { state.account = await api.offlineLogin($('#offline-username').value); const data = await api.getState(); state.accounts = data.accounts || []; updateAccount(state.account); renderAccounts(); showPage('accounts'); toast('Local offline identity created.'); }
  catch (error) { toast(error.message, 'error'); } finally { button.disabled = false; }
});
$('#active-profile-select').addEventListener('change', async () => {
  try { state.settings = await api.selectProfile($('#active-profile-select').value); applySettingsToForm(); await afterProfileSwitch(); renderProfiles(); toast('Active profile changed.'); }
  catch (error) { toast(error.message, 'error'); }
});
async function persistSelectedProfile() {
  updateProfileFromUI();
  try { await saveActiveProfileFromHome(); }
  catch (error) { toast(error.message, 'error'); }
}
$('#version-select').addEventListener('change', async () => {
  if ($('#loader-select').value !== 'vanilla') { $('#loader-version').value = ''; try { await resolveLoaderInto('#version-select', '#loader-select', '#loader-version'); } catch { /* manual build can be entered */ } }
  else await persistSelectedProfile();
});
$('#loader-select').addEventListener('change', async () => {
  $('#loader-version').value = '';
  if ($('#loader-select').value !== 'vanilla') {
    try { await resolveLoaderInto('#version-select', '#loader-select', '#loader-version'); }
    catch { /* allow user to enter a compatible loader build manually */ }
  } else await persistSelectedProfile();
});
$('#loader-version').addEventListener('change', persistSelectedProfile);
$('#resolve-home-loader').addEventListener('click', async () => { try { await resolveLoaderInto('#version-select', '#loader-select', '#loader-version'); } catch { /* surfaced in toast */ } });
$('#new-profile-name').addEventListener('input', () => {
  state.profileNameTouched = true;
  setGeneratedProfileName();
});
$('#new-profile-version').addEventListener('change', () => {
  $('#new-profile-loader-version').value = '';
  syncCreationSelection();
  renderVersionChoices();
});
$('#new-profile-loader').addEventListener('change', () => {
  $('#new-profile-loader-version').value = '';
  syncCreationSelection();
});
$$('[data-create-loader]').forEach(button => button.addEventListener('click', () => {
  if (state.profileSetup || button.disabled) return;
  setCreationEdition('java');
  $('#new-profile-loader').value = button.dataset.createLoader;
  $('#new-profile-loader').dispatchEvent(new Event('change'));
}));
$('#new-version-search').addEventListener('input', () => { $('#new-version-choices').scrollTop = 0; renderVersionChoices(); });
$('#new-version-view').addEventListener('change', () => { $('#new-version-choices').scrollTop = 0; renderVersionChoices(); });
$$('[data-create-edition]').forEach(button => button.addEventListener('click', () => setCreationEdition(button.dataset.createEdition)));
$('#resolve-new-loader').addEventListener('click', async () => {
  if ($('#new-profile-loader').value === 'vanilla') return;
  try { await resolveLoaderInto('#new-profile-version', '#new-profile-loader', '#new-profile-loader-version'); }
  catch { /* the loader can be resolved again when the profile is created or launched */ }
});
$('#new-profile-memory').addEventListener('input', () => setText('#new-profile-memory-value', `${(Number($('#new-profile-memory').value) / 1024).toFixed(1)} GB`));
$('#create-profile').addEventListener('click', async () => {
  if (state.profileSetup || $('#java-edition-panel').hidden) return;
  const button = $('#create-profile'); button.disabled = true; $('#starter-pack-progress').hidden = true; state.profileSetup = true;
  try {
    const profile = {
      name: $('#new-profile-name').value.trim(), category: state.creationEdition === 'cryon' ? 'cryon' : 'standard',
      version: $('#new-profile-version').value, loader: $('#new-profile-loader').value,
      loaderVersion: $('#new-profile-loader-version').value.trim(),
      ramMin: 1024, ramMax: Number($('#new-profile-memory').value),
    };
    if (!profile.version || !loaderCompatibility(profile.version, profile.loader).ok) throw new Error('Select a compatible release and loader.');
    if (profile.loader !== 'vanilla' && !profile.loaderVersion) {
      button.textContent = 'Finding compatible loader…';
      try { profile.loaderVersion = await api.resolveLoader(profile.version, profile.loader); }
      catch (error) { throw new Error(`Couldn't find a compatible ${profile.loader} build for ${profile.version}. ${error.message}`); }
    }
    if (profile.category === 'cryon' && (!getCryonBuild(profile.version, profile.loader) || !isCryonLoaderBuildSupported(profile.version, profile.loaderVersion))) throw new Error('Select a supported Cryon release with a compatible stable Fabric Loader build.');
    button.textContent = 'Saving profile…';

    const result = await api.createProfile(profile);
    const first=state.firstProfile;
    state.firstProfile=false;
    document.body.classList.remove('first-profile');
    state.settings = result.settings; applySettingsToForm();
    renderProfiles(); showPage(first?'home':'profiles');
    await afterProfileSwitch();
    toast(result.profile.name + ' saved. Press Play to download and launch.', 'success');
  } catch (error) { toast(error.message, 'error'); }
  finally { state.profileSetup=false; $('#starter-pack-progress').hidden=true; button.disabled = false; setGeneratedProfileName(); }
});
async function launchProfile(profileId, partnerServerId = null, sourceButton = null) {
  if(state.gameBusy || state.profileSetup)return toast('Wait for the current game or profile setup to finish.','warning');
  const profiles = state.settings?.profiles || [];
  const profile = profiles.find(item => item.id === profileId) || profiles.find(item => item.id === state.settings?.activeProfileId) || profiles[0];
  if (!profile) { toast('Create or select a Minecraft profile first.', 'error'); showPage('profiles'); return; }
  const account = accountForProfile(profile);
  if (!account) { setAuthMethod('microsoft'); showPage('add-account'); return toast(`Add or select an account for ${profile.name} first.`, 'warning'); }
  try {
    if (state.settings.activeProfileId !== profile.id) { state.settings = await api.selectProfile(profile.id); applySettingsToForm(); await afterProfileSwitch(); }
  } catch (error) { return toast(error.message, 'error'); }
  state.gameBusy=true; state.gameRunning=false; wallpaper.sync(); showPage('home');
  const playButton = $('#play-button'); playButton.disabled = true; if (sourceButton) { sourceButton.disabled = true; sourceButton.textContent = 'LAUNCHING…'; }
  launchDownload.reset(); setPlayProgress('Preparing…'); setText('#play-subtitle', `Preparing ${profile.version}-${loaderLabel(profile.loader)}`);
  setText('.play-symbol', '◌'); $('#launch-progress').hidden = false; $('#progress-fill').style.width = '0%'; setText('#progress-label', `Preparing ${profile.version}-${loaderLabel(profile.loader)}…`); setText('#progress-percent', '0%'); $('#launch-log').textContent = '';
  try {
    if (partnerServerId) {
      const server = [...state.partnerServers, ...state.communityServers].find(item => item.id === partnerServerId);
      setText('#progress-label', `Preparing ${profile.version} and joining ${server?.name || 'the selected server'}…`);
    }
    // The main process reports the actual game-start event separately. EML's
    // launch promise resolves only after the Minecraft process exits, so do not
    // overwrite the closed status with a late 'started' message here.
    await api.launch({ profileId: profile.id, ...(partnerServerId ? { partnerServerId } : {}) });
  }
  catch (error) {
    toast(error.message, 'error'); setText('#progress-label', `Launch failed: ${error.message}`);
    setText('#play-label', 'Play'); setText('.play-symbol', '▷');
    finishGameUI();
  }
  finally { if (sourceButton) { sourceButton.disabled = false; sourceButton.textContent = '▶  PLAY'; } }
}
// Progress lives inside the existing Cryon Play button, not below it.
function setPlayProgress(label = '', percent = null) {
  const button = $('#play-button'), bar = $('#play-download-fill'), number = $('#play-download-percent');
  const active = Boolean(label);
  button.classList.toggle('is-preparing', active);
  bar.hidden = !active;
  number.hidden = !active || percent === null;
  if (percent === null) bar.removeAttribute('value'); else bar.value = percent;
  number.textContent = percent === null ? '' : percent + '%';
  if (active) {
    setText('#play-label', label);
    button.setAttribute('aria-label', label + (percent === null ? '' : ' ' + percent + ' percent'));
  } else button.removeAttribute('aria-label');
}
let gameClock = null;
let activeRun = null;
function markStopping(){
  if (!activeRun) return;
  activeRun.stopping = true;
  setPlayProgress();
  $('#play-button').disabled = true;
  setText('#play-label','Stopping…');
}
function startGameClock(startedAt){
  if (activeRun?.startedAt !== startedAt) activeRun = { startedAt, pending:false, stopping:false };
  clearInterval(gameClock);
  const tick=()=>{const seconds=Math.max(0,Math.floor((Date.now()-startedAt)/1000));const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60;setText('#game-timer',(h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));};
  $('#game-timer').hidden=false;tick();gameClock=setInterval(tick,1000);
}
function finishGameUI(){
  activeRun = null;
  launchDownload.reset();setPlayProgress();clearInterval(gameClock);gameClock=null;state.gameBusy=false;state.gameRunning=false;wallpaper.sync();
  $('#game-timer').hidden=true;$('#play-button').classList.remove('game-running');$('#play-button').disabled=!loaderCompatibility(state.settings?.minecraftVersion||'1.21.8',state.settings?.loader||'vanilla').ok;
  setText('#play-label','Play');setText('.play-symbol','▷');
}
$('#play-button').addEventListener('click', async () => {
  if(state.gameRunning){
    const run = activeRun;
    if (!run || run.pending || run.stopping) return;
    run.pending = true;
    $('#play-button').disabled = true;
    try {
      const accepted = await api.stopGame(run.startedAt);
      if (activeRun === run && accepted) markStopping();
    } catch(error) {
      if (activeRun === run) toast(error.message,'error');
    } finally {
      run.pending = false;
      if (activeRun === run && !run.stopping) $('#play-button').disabled = false;
    }
    return;
  }
  if(!state.gameBusy&&state.settings)launchProfile(state.settings.activeProfileId);
});

api.onLauncherStatus(status => {
  if(!state.gameBusy && !['closed','error'].includes(status.state))state.gameBusy=true;
  wallpaper.sync();
  $('#launch-progress').hidden = false; setText('#progress-label', status.message || status.state); setText('#engine-status', status.state === 'error' ? 'Error' : status.state);
  if (['resolving', 'preparing', 'installing'].includes(status.state)) {
    $('#play-button').disabled=true; setPlayProgress('Preparing…');
    const profile = state.settings?.profiles?.find(item => item.id === state.settings.activeProfileId);
    if (profile) setText('#play-subtitle', `Preparing ${profile.version}-${loaderLabel(profile.loader)}`);
    setText('.play-symbol', '◌');
  }
  if (status.state === 'starting') {
    if (activeRun?.startedAt === status.startedAt && activeRun) return;
    setPlayProgress();
    state.gameBusy=true;state.gameRunning=true;$('#play-button').disabled=false;$('#play-button').classList.add('game-running');startGameClock(status.startedAt || Date.now());
    setText('#play-label', 'Stop Game');
    const profile = state.settings?.profiles?.find(item => item.id === state.settings.activeProfileId);
    if (profile) setText('#play-subtitle', `${profile.version}-${loaderLabel(profile.loader)} · In game`);
    setText('.play-symbol', '■');
    $('#progress-fill').style.width = '100%'; refreshActiveProfileFolderInfo();
  }
  if(status.state==='stopping') markStopping();
  if (status.state === 'closed' || status.state === 'error') {
    finishGameUI();
    setText('#play-label', 'Play'); setText('.play-symbol', '▷');
    const profile = state.settings?.profiles?.find(item => item.id === state.settings.activeProfileId);
    if (profile) setText('#play-subtitle', profile.loader === 'vanilla' ? 'Minecraft Java Edition' : 'Manage mods & packs');
  }
  if (status.state === 'closed') {setText('#progress-percent','');refreshActiveProfileFolderInfo();}
  if (status.state === 'installing' || status.state === 'preparing' || status.state === 'resolving') $('#progress-fill').style.width = '2%';
  if (status.state === 'error') toast(status.message || 'Minecraft launch failed.', 'error');
});
api.onLauncherEvent(event => {
  const payload = event.payload || {};
  if (event.type === 'starter_progress') {
    if (!state.gameBusy || state.gameRunning) return;
    const pct = payload.total > 0 ? Math.min(100,Math.round(100*payload.completed/payload.total)) : null;
    setPlayProgress(payload.phase,pct);
    setText('#progress-label',payload.phase);
    setText('#progress-percent',pct === null ? '' : pct+'%');
    $('#progress-fill').style.width=(pct ?? 0)+'%';
    return;
  }
  if (['launch_download','download_progress','download_end'].includes(event.type)) {
    const pct = launchDownload.update(event.type, payload);
    if (state.gameBusy && !state.gameRunning) setPlayProgress('Downloading…', pct);
    $('#progress-fill').style.width = pct === null ? '0%' : pct + '%';
    setText('#progress-percent', pct === null ? '' : pct + '%');
    setText('#progress-label', `Downloading ${payload.type || 'Minecraft files'}`);
  } else {
    const stages = {
      launch_compute_download: ['Checking files…', 'Checking installed files…'],
      launch_install_loader: ['Installing loader…', `Installing ${payload.type || 'mod loader'} ${payload.loaderVersion || ''}…`],
      launch_check_java: ['Checking Java…', 'Checking / preparing Java runtime…'],
      launch_copy_assets: ['Preparing assets…', 'Preparing game assets…'],
      launch_extract_natives: ['Extracting…', 'Extracting native libraries…'],
      launch_patch_loader: ['Preparing loader…', 'Patching mod loader…'],
      launch_launch: ['Starting…', 'Minecraft game process is starting.'],
    };
    if (Object.hasOwn(stages, event.type)) {
      const [buttonLabel, consoleLabel] = stages[event.type];
      if (state.gameBusy && !state.gameRunning) setPlayProgress(buttonLabel);
      setText('#progress-label', consoleLabel);
      if (event.type === 'launch_launch') $('#progress-fill').style.width = '100%';
    }
  }
  if (event.type === 'launch_data' || event.type === 'launch_debug' || event.type === 'download_error' || event.type === 'patch_error') {
    const log = $('#launch-log'); log.textContent = `${log.textContent}\n${typeof payload === 'string' ? payload : JSON.stringify(payload)}`.trim().slice(-60000); log.scrollTop = log.scrollHeight;
  }
  if (event.type === 'launch_crash') toast('Minecraft reported a crash. Open launcher logs for details.', 'error');
  if (event.type === 'download_error' || event.type === 'patch_error') toast(payload.message || 'A game file failed to download or patch.', 'error');
});
api.onAccountsUpdated(accounts => { state.accounts = accounts || []; const active=state.accounts.find(item=>item.active)||null;state.refAccountId=active?.id;updateAccount(active);renderAccounts();renderSkinControls(); });
api.onNotice(notice => toast(notice.message, notice.type || 'warning'));
$('#mod-search-button').addEventListener('click', () => loadCatalog($('#mod-search-input').value.trim()));
$('#mod-search-input').addEventListener('keydown', event => { if (event.key === 'Enter') $('#mod-search-button').click(); });
$('#refresh-mods').addEventListener('click', () => { if (state.catalogView === 'installed') refreshMods(); else loadCatalog($('#mod-search-input').value.trim()); });
$$('[data-mod-type]').forEach(button => button.addEventListener('click', () => setModType(button.dataset.modType)));
$$('[data-catalog-view]').forEach(button => button.addEventListener('click', async () => {
  state.catalogView = button.dataset.catalogView;
  $$('[data-catalog-view]').forEach(item => item.classList.toggle('active', item === button));
  $('#catalog-browse-panel').hidden = state.catalogView !== 'browse'; $('#catalog-installed-panel').hidden = state.catalogView !== 'installed';
  if (state.catalogView === 'installed') await refreshMods(); else if (!state.catalogLoaded) await loadCatalog(''); else await refreshMods();
}));
$('#mod-sort').addEventListener('change', () => loadCatalog($('#mod-search-input').value.trim()));
$('#mod-release-channel').addEventListener('change', () => { if (state.catalogView === 'browse') loadCatalog($('#mod-search-input').value.trim()); });
$('#datapack-world-select').addEventListener('change', async () => { state.selectedWorldFolder = $('#datapack-world-select').value; if(state.catalogView==='browse')await loadCatalog($('#mod-search-input').value.trim());else await refreshMods(); });
$('#profile-search').addEventListener('input', renderProfiles); $('#profile-sort').addEventListener('change', renderProfiles);
$('#skin-choose-button').addEventListener('click', chooseSkinFile);
$('#skin-upload-button').addEventListener('click', uploadSelectedSkin);
$('#offline-skin-reset').addEventListener('click',async()=>{try{await api.resetOfflineSkin();skinPreviewCache.delete(state.account?.id);await refreshCurrentSkin();renderLiveSkin('home',state.account,true);renderLiveSkin('account',state.account,true);toast('Default Steve restored in launcher. Existing mod-exported PNGs remain unchanged.');}catch(e){toast(e.message,'error');}});
$('#offline-skin-export').addEventListener('click',async()=>{const button=$('#offline-skin-export');if(!confirm('Enable local in-game skin for this profile? A compatible CustomSkinLoader mod will be downloaded if missing.'))return;button.disabled=true;button.textContent='Preparing skin…';try{await api.exportOfflineSkin();toast('Local in-game skin enabled. Launch Minecraft to see your skin.');}catch(e){toast(e.message,'error');}finally{button.disabled=false;button.textContent='Enable in-game skin';}});

$('#skin-refresh-button').addEventListener('click', () => refreshCurrentSkin().catch(error => setSkinStatus(error.message, 'error')));
$('#skin-variant').addEventListener('change', () => { if (state.selectedSkin && !state.selectedSkin.legacy) setSkinStatus(`Ready to upload using the ${$('#skin-variant').value} model.`, 'info'); });
$('#account-search').addEventListener('input', renderAccounts); $('#account-sort').addEventListener('change', renderAccounts);
$('#auth-method-microsoft').addEventListener('click', () => setAuthMethod('microsoft'));
$('#auth-method-local').addEventListener('click', () => setAuthMethod('local'));
$$('[data-page="add-account"]').forEach(button => button.addEventListener('click', () => { setAuthMethod('microsoft'); showPage('add-account'); }));
$('#open-create-profile').addEventListener('click', () => { resetProfileFormMode(); showPage('add-version'); });
$('#backup-mods').addEventListener('click', async () => { const button = $('#backup-mods'); button.disabled = true; try { const backup = await api.backupMods(); toast(`Mod backup created: ${backup.split(/[\\/]/).pop()}`); await refreshModBackups(); } catch (e) { toast(e.message, 'error'); } finally { button.disabled = false; } });
$('#import-local-mod').addEventListener('click', async () => { const button = $('#import-local-mod'); button.disabled = true; try { const imported = await api.importLocalMod(); if (!imported) return; await refreshMods(); toast(`${imported.filename} imported into this profile.`); } catch (e) { toast(e.message, 'error'); } finally { button.disabled = false; } });
$('#restore-mod-backup').addEventListener('click', async () => { const backupId = $('#mod-backup-select').value; if (!backupId) return; if (!confirm('Restore this backup? CRYON will first create a backup of the current mods folder.')) return; const button = $('#restore-mod-backup'); button.disabled = true; try { await api.restoreModBackup(backupId); await refreshMods(); toast('Mod backup restored.'); } catch (e) { toast(e.message, 'error'); } finally { button.disabled = false; } });
$('#check-mod-updates').addEventListener('click', async () => { const button = $('#check-mod-updates'); button.disabled = true; button.textContent = 'Checking…'; try { const count = await checkContentUpdates(); if (count) toast(`${count} update(s) available.`); } catch (e) { toast(e.message, 'error'); } finally { button.disabled = false; button.textContent = 'Check updates'; } });
$$('.preset-card').forEach(card => card.addEventListener('click', () => { state.selectedPreset = card.dataset.preset; state.performance = {...PRESETS[state.selectedPreset]}; renderPerformance(); }));
$('#save-performance').addEventListener('click', async () => { try { state.performance = await api.savePerformance({ ...state.performance, preset: state.selectedPreset }); await api.saveSettings({ performancePreset: state.selectedPreset }); renderPerformance(); toast('Performance profile saved.'); } catch (e) { toast(e.message, 'error'); } });
$('#pick-game-directory').addEventListener('click', async () => { const path = await api.pickGameDirectory(); if (path) { state.settings.gameDirectory = path; setText('#game-directory-label', path); refreshActiveProfileFolderInfo(); await refreshMods(); toast('Game data parent folder updated.'); } });
$('#pick-java').addEventListener('click', async () => { const path = await api.pickJava(); if (path) { state.settings.javaPath = path; await refreshJavaRuntimeStatus(); setText('#home-java', 'Custom'); } });
$('#settings-java-runtime').addEventListener('change', async () => {
  const select = $('#settings-java-runtime'); select.disabled = true;
  try { const result = await api.selectJavaRuntime(select.value); state.settings = result.settings || state.settings; $('#java-path').value = result.javaPath || ''; await refreshJavaRuntimeStatus(); setText('#home-java', result.runtime?.version || (result.javaPath ? 'Custom' : 'Auto')); toast(result.javaPath ? `Java ${result.runtime?.major || ''} selected for the launcher.` : 'Automatic Java selection enabled.'); }
  catch (error) { toast(error.message, 'error'); await refreshJavaRuntimeStatus(); }
  finally { select.disabled = false; }
});
$('#detect-java').addEventListener('click', async () => { setText('#java-detect-result', 'Detecting…'); try { await refreshJavaRuntimeStatus(); } catch (error) { setText('#java-detect-result', error.message); } });
$('#install-java-21').addEventListener('click', async () => {
  const button = $('#install-java-21');
  if (state.javaInstallInProgress) return;
  const active = state.settings?.profiles?.find(profile => profile.id === state.settings.activeProfileId);
  const major = requiredJavaForServerVersion(active?.version || '1.21.8');
  state.javaInstallInProgress = true; button.disabled = true;
  $('#java-install-progress').hidden = false; $('#java-install-progress-fill').style.width = '3%'; setText('#java-install-progress-label', `Preparing secure Java ${major} download…`);
  try {
    const installed = await api.installJavaMajor(major);
    const selection = await api.selectJavaRuntime(installed.executable);
    state.settings = selection.settings || state.settings;
    applySettingsToForm();
    $('#java-install-progress-fill').style.width = '100%';
    setText('#java-install-progress-label', `${installed.vendor || 'Eclipse Temurin'} Java ${installed.version || installed.major} installed, verified and selected.`);
    await refreshJavaRuntimeStatus();
    toast(`Java ${installed.major} installed and selected for Minecraft ${active?.version || 'your profile'}.`);
  } catch (error) {
    setText('#java-install-progress-label', `Installation failed: ${error.message}`);
    toast(`Java ${major} installation failed: ${error.message}`, 'error');
  } finally { state.javaInstallInProgress = false; button.disabled = false; }
});
$('#ram-min').addEventListener('input', () => setText('#ram-min-value', `${$('#ram-min').value} MB`));
$('#ram-max').addEventListener('input', () => setText('#ram-max-value', `${$('#ram-max').value} MB`));
$('#setting-download-concurrency').addEventListener('input', () => setText('#download-concurrency-value', $('#setting-download-concurrency').value));
$('#save-settings').addEventListener('click', async () => {
  const ramMin = Number($('#ram-min').value), ramMax = Number($('#ram-max').value);
  const windowWidth = Number($('#setting-window-width').value), windowHeight = Number($('#setting-window-height').value);
  const concurrency = Number($('#setting-download-concurrency').value);
  if (!Number.isInteger(ramMin) || !Number.isInteger(ramMax) || ramMin < 512 || ramMax < ramMin || ramMax > 65536) return toast('RAM must be valid: min ≥ 512 MB, max ≥ min and ≤ 65536 MB.', 'error');
  if (!Number.isInteger(windowWidth) || windowWidth < 640 || windowWidth > 7680 || !Number.isInteger(windowHeight) || windowHeight < 480 || windowHeight > 4320) return toast('Window dimensions are outside the allowed range.', 'error');
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 16) return toast('Modpack download concurrency must be 1–16.', 'error');
  try {
    state.settings = await api.saveSettings({
      ramMin, ramMax, windowWidth, windowHeight, javaPath: $('#java-path').value.trim(),
      startOnLogin: $('#setting-start-on-login').checked,
      hideLauncherOnGameStart: $('#setting-hide-launcher').checked,
      hide3DCharacter: $('#setting-hide-character').checked,
      fullscreen: $('#setting-fullscreen').checked,
      javaArgs: $('#setting-java-args').value,
      downloadConcurrency: concurrency,
    });
    applySettingsToForm(); setText('#settings-feedback', 'Saved successfully.'); toast('Settings saved.');
  } catch (e) { toast(e.message, 'error'); }
});
$('#open-logs').addEventListener('click', () => api.openLogs());
$('#open-logs-settings').addEventListener('click', () => api.openLogs());
$('#open-game-directory').addEventListener('click', async () => { try { await api.openGameDirectory(); } catch (e) { toast(e.message, 'error'); } });
$('#open-install-directory').addEventListener('click', async () => { try { await api.openInstallDirectory(); } catch (e) { toast(e.message, 'error'); } });
$('#open-config-directory').addEventListener('click', async () => { try { await api.openConfigDirectory(); } catch (e) { toast(e.message, 'error'); } });
$('#open-active-profile-folder').addEventListener('click', async () => { try { await api.openProfileFolder(state.settings.activeProfileId); } catch (e) { toast(e.message, 'error'); } });
for(const id of ['partner-refresh','partner-quick-refresh'])$('#'+id).addEventListener('click',async()=>{const button=$('#'+id);button.disabled=true;try{await loadPartnerServers(true);}finally{button.disabled=false;}});

$$('[data-partner-tab]').forEach(button => button.addEventListener('click', () => {
  state.partnerTab = button.dataset.partnerTab === 'community' ? 'community' : 'partners';
  $('#partner-directory-search').value = '';
  renderPartnerDirectory();
}));
$('#partner-directory-search').addEventListener('input', renderPartnerDirectory);
$('#partner-sort-toggle').addEventListener('click', () => {
  const button = $('#partner-sort-toggle');
  button.dataset.sort = button.dataset.sort === 'name' ? 'live' : 'name';
  button.innerHTML = button.dataset.sort === 'live' ? '● <span>Live ranking</span>' : 'A–Z <span>Name</span>';
  renderPartnerDirectory();
});
$('#partner-add-toggle').addEventListener('click', () => {
  if (state.partnerTab === 'partners') return;
  const form = $('#community-server-form'); form.dataset.open = form.dataset.open === 'true' ? 'false' : 'true';
  form.hidden = form.dataset.open !== 'true';
  if (!form.hidden) $('#community-server-name').focus();
});
$('#community-server-cancel').addEventListener('click', () => {
  const form = $('#community-server-form'); form.dataset.open = 'false'; form.hidden = true;
});
$('#community-server-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#community-server-save'); button.disabled = true; button.textContent = 'Saving…';
  try {
    await api.addCommunityServer({ name: $('#community-server-name').value, address: $('#community-server-address').value });
    $('#community-server-name').value = ''; $('#community-server-address').value = '';
    $('#community-server-form').dataset.open = 'false'; $('#community-server-form').hidden = true;
    state.partnerTab = 'community'; await loadPartnerServers(); toast('Server added to Your Servers.');
  } catch (error) { toast(error.message, 'error'); }
  finally { button.disabled = false; button.textContent = 'Add server'; }
});

function renderLauncherUpdate(value) {
  setText('#launcher-update-status', value.message);
  const progress = $('#launcher-update-progress');
  progress.hidden = value.status !== 'downloading'; progress.value = value.percent || 0;
  $('#launcher-update-check').disabled = ['disabled', 'checking', 'downloading', 'ready', 'installing'].includes(value.status);
  $('#launcher-update-install').hidden = value.status !== 'ready';
  $('#launcher-update-banner').hidden = value.status !== 'ready';
  if (value.status === 'ready') $('#launcher-update-banner').textContent = `Update v${value.version} ready · Restart`;
}
api.onUpdateState(renderLauncherUpdate);
api.getUpdateState().then(renderLauncherUpdate).catch(error => setText('#launcher-update-status', error.message));
$('#launcher-update-check').addEventListener('click', () => api.checkLauncherUpdate().then(renderLauncherUpdate).catch(error => toast(error.message, 'error')));
const installLauncherUpdate = () => api.installLauncherUpdate().catch(error => toast(error.message, 'warning'));
$('#launcher-update-install').addEventListener('click', installLauncherUpdate);
$('#launcher-update-banner').addEventListener('click', installLauncherUpdate);
$('#cryon-uninstall').addEventListener('click',async event=>{
  const button=event.currentTarget;
  button.disabled=true;
  try { await api.uninstall(); }
  catch(error){toast(error.message,'error');state.settings=(await api.getState()).settings;applySettingsToForm();}
  finally{button.disabled=false;}
});
function buildGlassSettingsNavigation() {
  const page = $('#page-settings');
  const labels = [...page.querySelectorAll(':scope > .settings-section-label')];
  const layout = document.createElement('div'); layout.className = 'glass-settings-layout';
  const nav = document.createElement('nav'); nav.className = 'glass-settings-nav'; nav.setAttribute('aria-label', 'Settings sections');
  const content = document.createElement('div'); content.className = 'glass-settings-content';
  const save = page.querySelector('.settings-save-row');
  const sections = [];
  for (const label of labels) {
    const group = document.createElement('section'); group.className = 'glass-settings-group';
    const body = label.nextElementSibling;
    const button = document.createElement('button'); button.type = 'button'; button.className = 'glass-settings-tab';
    button.dataset.originalLabel=label.textContent.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); button.textContent=({'Appearance':'Appearance','Launcher Updates':'Downloads','General':'Launcher','Performance':'Memory','Java Runtime':'Java','Game Window':'Game','Directories':'Advanced'})[button.dataset.originalLabel]||button.dataset.originalLabel;
    nav.append(button); content.append(group); group.append(label, body); sections.push({ group, button });
    button.addEventListener('click', () => select(group));
  }
  function select(target) {
    for (const { group, button } of sections) {
      group.hidden = group !== target;
      button.classList.toggle('active', group === target);
      if (group === target) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    }
  }
  const game = sections.find(x=>x.button.textContent==='Game');
  const memory = sections.find(x=>x.button.textContent==='Memory');
  if(game&&memory){game.group.append(...memory.group.children);memory.group.remove();memory.button.remove();sections.splice(sections.indexOf(memory),1);}
  for(const name of ['Appearance','Launcher','Game','Java','Downloads','Advanced']){
    const section=sections.find(x=>x.button.textContent===name);if(section)nav.append(section.button);
  }
  const accounts=document.createElement('button');accounts.type='button';accounts.className='glass-settings-tab';accounts.textContent='Accounts';
  accounts.addEventListener('click',()=>showPage('accounts'));nav.insertBefore(accounts,nav.lastElementChild);
  layout.append(nav, content); page.insertBefore(layout, save); select(sections[0].group);
}
$('#glass-manage-skin').addEventListener('click', () => {
  const button = $('.account-row.active .account-skins-button');
  if (button) button.click();
});
function applyGlassAppearance() {
  const opacity = Number($('#glass-transparency').value);
  const blur = $('#glass-blur').checked;
  document.documentElement.style.setProperty('--glass-opacity', String(opacity / 100));
  document.documentElement.style.setProperty('--glass-blur', blur ? '12px' : '0px');
  setText('#glass-transparency-value', opacity + '%');
  try { localStorage.setItem('cryon-natural-glass', JSON.stringify({ opacity, blur })); } catch {}
}
try {
  const saved = JSON.parse(localStorage.getItem('cryon-natural-glass') || 'null');
  if (saved && Number.isFinite(saved.opacity)) $('#glass-transparency').value = String(Math.max(45, Math.min(95, saved.opacity)));
  if (saved && typeof saved.blur === 'boolean') $('#glass-blur').checked = saved.blur;
} catch {}
$('#glass-transparency').addEventListener('input', applyGlassAppearance);
$('#glass-blur').addEventListener('change', applyGlassAppearance);
applyGlassAppearance();
buildGlassSettingsNavigation();
function renderRefPartnerDetail(server) {
  const host=$('#ref-partner-detail');host.replaceChildren();
  if(!server){host.textContent='Choose a server to view details.';return;}
  const art=document.createElement('div');art.className='ref-partner-art atlas-'+((state.partnerServers.indexOf(server)+6)%6);if(server.logoUrl){const im=document.createElement('img');im.src=server.logoUrl;im.alt='';art.append(im);}
  const panelTitle=document.createElement('h3');panelTitle.textContent='Selected Server';const h=document.createElement('h2');h.textContent=server.name;const d=document.createElement('p');d.textContent=server.description||server.address;const statusEl=document.createElement('small');statusEl.textContent=partnerStatusText(server);
  const join=document.createElement('button');join.className='button button-primary';join.textContent='▷ Join Server';join.addEventListener('click',()=>launchSelectedServer(server,join));host.append(panelTitle,art,h,statusEl,d,join);
}
function openRefSettings(label) { showPage('settings'); const btn=$$('.glass-settings-tab').find(b=>b.dataset.originalLabel===label||b.textContent===label);btn?.click(); }
$('#ref-server-folder').addEventListener('click',()=>$('#server-open-folder').click());
$('#ref-server-backup').addEventListener('click',()=>setServerTab('backups'));
$('#ref-back').addEventListener('click',()=>{if(refPageIndex>0){refHistoryMove=true;showPage(refPageHistory[--refPageIndex]);refHistoryMove=false;}});
$('#ref-forward').addEventListener('click',()=>{if(refPageIndex<refPageHistory.length-1){refHistoryMove=true;showPage(refPageHistory[++refPageIndex]);refHistoryMove=false;}});
$('#ref-back').disabled=true;$('#ref-forward').disabled=true;
$('#ref-download').addEventListener('click',()=>openRefSettings('Launcher Updates'));$('#ref-notifications').addEventListener('click',()=>openRefSettings('Launcher Updates'));$('#ref-help').addEventListener('click',()=>api.openLogs().catch(e=>toast(e.message,'error')));$('#ref-update-card').addEventListener('click',()=>openRefSettings('Launcher Updates'));
$('#ref-account-remove').addEventListener('click',()=>$('.account-row.active .account-row-context-menu .danger-button')?.click());
$('#ref-ms-login').addEventListener('click',()=>{setAuthMethod('microsoft');showPage('add-account');$('#microsoft-login').click();});
$('#ref-add-microsoft').addEventListener('click',()=>{setAuthMethod('microsoft');showPage('add-account');});$('#ref-add-offline').addEventListener('click',()=>{setAuthMethod('local');showPage('add-account');});
$('#ref-mod-version').addEventListener('change',async()=>{try{await selectProfileForShortcut($('#ref-mod-version').value);state.catalogLoaded=false;await loadCatalog($('#mod-search-input').value);}catch(e){toast(e.message,'error');}});
const themeKeys=['dark','light','transparent'];let refTheme='transparent',refAccent=String('#'+'d4d4d4');try{refTheme=localStorage.getItem('cryon-natural-theme')||'transparent';refAccent=localStorage.getItem('cryon-natural-accent')||('#'+'d4d4d4');}catch{}
function applyRefTheme(){if(!$$('[data-accent]').some(el=>el.dataset.accent===refAccent))refAccent='#'+'d4d4d4';if(!themeKeys.includes(refTheme))refTheme='transparent';document.documentElement.dataset.refTheme=refTheme;api.setWindowTheme?.(refTheme)?.catch(()=>{});document.documentElement.style.setProperty('--ref-accent',refAccent);$$('[data-theme-choice]').forEach(el=>el.classList.toggle('selected',el.dataset.themeChoice===refTheme));$$('[data-accent]').forEach(el=>el.classList.toggle('selected',el.dataset.accent===refAccent));try{localStorage.setItem('cryon-natural-theme',refTheme);localStorage.setItem('cryon-natural-accent',refAccent);}catch{}}
$$('[data-theme-choice]').forEach(el=>el.addEventListener('click',()=>{refTheme=el.dataset.themeChoice;applyRefTheme();}));$$('[data-accent]').forEach(el=>{el.style.background=el.dataset.accent;el.addEventListener('click',()=>{refAccent=el.dataset.accent;applyRefTheme();});});applyRefTheme();
$$('[data-perf-tab]').forEach(el=>el.addEventListener('click',()=>{$$('[data-perf-tab]').forEach(b=>b.classList.toggle('selected',b===el));for(const name of ['optimizer','game','java','system'])$(`#ref-perf-${name}`).hidden=name!==el.dataset.perfTab;}));
function changeRefPerf(patch){state.performance={...(state.performance||PRESETS.balanced),...patch};state.selectedPreset='custom';renderPerformance();}
$$('[data-perf-key]').forEach(el=>el.addEventListener('change',()=>changeRefPerf({[el.dataset.perfKey]:el.dataset.invert?!el.checked:el.checked})));
$('#natural-simulation-distance').addEventListener('input',e=>changeRefPerf({simulationDistance:Number(e.target.value)}));$('#natural-particle-effects').addEventListener('change',e=>changeRefPerf({particles:e.target.checked?'all':'minimal'}));
$('#ref-render-distance').addEventListener('change',e=>changeRefPerf({renderDistance:Number(e.target.value)}));$('#ref-entity-distance').addEventListener('change',e=>changeRefPerf({entityDistance:Number(e.target.value)}));
$('#ref-perf-reset').addEventListener('click',()=>{state.selectedPreset='balanced';state.performance={...PRESETS.balanced};renderPerformance();});$('#ref-perf-apply').addEventListener('click',()=>$('#save-performance').click());$('#ref-open-java').addEventListener('click',()=>openRefSettings('Java Runtime'));
const skinPreviewCache = new Map();
const skinPreviewSequence = {home:0, account:0};
let versionArtwork = Object.create(null);
function coverSceneForVersion(version) {
  const [major = 0, minor = 0, patch = 0] = String(version).split('.').map(Number);
  return ((major * 3 + minor * 5 + patch) % 6 + 6) % 6;
}
function legacyCoverForVersion(version) {
  const match = /^1\.(\d+)(?:\.\d+)?$/.exec(String(version));
  if (!match) return null;
  const minor = Number(match[1]);
  return minor >= 0 && minor <= 12 ? '../../assets/legacy-covers/1.' + Math.max(1, minor) + '.jpg' : null;
}
const failedArt = new Map();
function applyVersionArt(img) {
  img.decoding = 'async';
  const version=img.dataset.versionArt || '';
  const parent=img.parentElement;
  const premium=parent?.classList.contains('premium-version-cover');
  if (premium) {
    parent.dataset.coverScene=String(coverSceneForVersion(version));
    parent.dataset.artSource='CRYON artwork';
    parent.dataset.relatedArt='';
    parent.classList.remove('has-official-art');
    img.hidden=true;
  }
  const legacy=legacyCoverForVersion(version);
  if(legacy){
    const reveal=()=>{if(img.dataset.versionArt!==version)return;img.hidden=false;parent?.classList.add('has-official-art');if(parent){parent.dataset.artSource='CRYON nature artwork';parent.dataset.relatedArt='';}img.title='Original CRYON nature artwork for Minecraft '+version;};
    img.onload=reveal;img.onerror=()=>{if(img.dataset.versionArt===version){img.hidden=true;parent?.classList.remove('has-official-art');}};
    if(img.getAttribute('src')!==legacy)img.src=legacy;else if(img.complete&&img.naturalWidth)reveal();
    return;
  }
  const bundled=['1.21.1','1.21.8','1.21.11'];
  const artUrl=v=>bundled.includes(v)?'../../assets/version-artwork/'+v+'.jpg':versionArtwork[v];
  const family=version.split('.').slice(0,2).join('.');
  const patch=v=>Number(v.split('.')[2]||0);
  const related=bundled.filter(v=>v!==version && v.split('.').slice(0,2).join('.')===family)
    .sort((a,b)=>Math.abs(patch(a)-patch(version))-Math.abs(patch(b)-patch(version)))[0];
  const sources=[version,related].filter(Boolean);
  let i=0;
  const current=()=>img.dataset.versionArt===version;
  const fallback=()=>{if(!current())return;img.hidden=true;img.onerror=null;img.removeAttribute('src');parent?.classList.remove('has-official-art');if(premium){parent.dataset.artSource='CRYON artwork';parent.dataset.relatedArt='';}};
  const display=()=>{
    if(!current())return;
    const v=sources[i++],url=artUrl(v);
    if(!url || failedArt.get(url)>Date.now()){if(i<sources.length)return display();fallback();return;}
    img.onload=()=>{if(!current())return;img.hidden=false;parent?.classList.add('has-official-art');img.title=v===version?'Official Minecraft '+version+' artwork':'Related Minecraft '+v+' artwork';if(parent){parent.dataset.relatedArt=v===version?'':v;if(premium)parent.dataset.artSource=v===version?'Official artwork':'Related '+v+' artwork';}};
    img.onerror=()=>{if(!current())return;failedArt.set(url,Date.now()+60000);if(i<sources.length)display();else fallback();};
    if(img.getAttribute('src')!==url)img.src=url;else if(img.complete&&img.naturalWidth)img.onload();else if(img.complete)img.onerror();
  };display();
}
async function loadVersionArtwork(){
  try{if(!api.getVersionArtwork)return;versionArtwork=await api.getVersionArtwork()||{};$$('[data-version-art]').forEach(applyVersionArt);}catch{}
}
async function renderLiveSkin(place, account, force=false) {
  const canvas=$('#'+place+'-skin-model'), status=$('#'+place+'-skin-status');
  if(!canvas||!status)return;
  const id=account?.id;
  if(!id){++skinPreviewSequence[place];canvas.hidden=true;status.hidden=false;status.textContent='Select an account';return;}
  const token=++skinPreviewSequence[place];
  const key=id;
  const cached=skinPreviewCache.get(key);
  if(!force&&cached&&Date.now()-cached.time<120000&&canvas.dataset.skinAccount===key&&!canvas.hidden)return;
  canvas.hidden=true;status.hidden=false;status.textContent='Loading player skin…';
  try{
    let entry=skinPreviewCache.get(key);
    if(force||!entry||Date.now()-entry.time>120000){
      const promise=api.getPlayerPreview?api.getPlayerPreview(id):Promise.resolve({status:'none'});
      entry={time:Date.now(),promise};skinPreviewCache.set(key,entry);
      promise.catch(()=>{if(skinPreviewCache.get(key)===entry)skinPreviewCache.delete(key);});
    }
    const result=await entry.promise;
    if(token!==skinPreviewSequence[place])return;
    if(result?.status!=='ready'||!result.texture){
      status.textContent=account.type==='offline'?'No public skin for this offline name':'No current skin available';return;
    }
    const image=new Image();
    image.src=result.texture;await image.decode();
    if(token!==skinPreviewSequence[place])return;
    drawPlayer(canvas,image,result.variant);canvas.dataset.skinAccount=key;canvas.hidden=false;
    status.textContent=({ 'offline-local':'Saved offline skin','official-default':'Default Minecraft skin · Steve','public-name':'Public username skin · offline account' })[result.source]||'Current Minecraft skin';
  }catch(error){if(token===skinPreviewSequence[place])status.textContent='Skin unavailable · check connection';}
}
const wallpaper = createWallpaperController(document, api, () => Boolean(state.gameBusy));
wallpaper.load();
const chatController=initializeChat();
initialize();
