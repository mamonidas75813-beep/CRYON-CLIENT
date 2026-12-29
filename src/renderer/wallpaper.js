/** Keep video playback independent of profile/account settings and game launch. */
export function createWallpaperController(doc, api, isGameBusy) {
  const video = doc.getElementById('launcher-wallpaper-video');
  const shell = video.parentElement;
  const enabled = doc.getElementById('wallpaper-enabled');
  const name = doc.getElementById('wallpaper-name');
  const source = doc.getElementById('wallpaper-source');
  const status = doc.getElementById('wallpaper-status');
  const custom = doc.getElementById('wallpaper-custom');
  const reset = doc.getElementById('wallpaper-reset');
  let preferences = null, failed = false, pending = false, operationError = '', pageHidden = false;
  let playAttempt = 0;
  video.muted = true; video.defaultMuted = true; video.volume = 0; video.loop = true;
  video.addEventListener('volumechange', () => { if (!video.muted) video.muted = true; if (video.volume !== 0) video.volume = 0; });
  const show = visible => { video.hidden = !visible; shell.classList.toggle('wallpaper-video-visible', visible); };
  function updateStatus() {
    status.textContent = operationError || (!preferences ? 'Background settings unavailable.' :
      !preferences.enabled ? 'Static wallpaper active.' :
      failed ? 'Video could not play. Static wallpaper active; choose another video or restore the official background.' :
      isGameBusy() ? 'Animation paused while Minecraft runs.' :
      doc.hidden || pageHidden ? 'Animation paused while the launcher is hidden.' :
      'Animation enabled · always muted');
  }
  function sync() {
    const playing = preferences?.enabled && !failed && !isGameBusy() && !doc.hidden && !pageHidden;
    const attempt = ++playAttempt;
    if (playing) {
      video.play().catch(error => {
        if (attempt !== playAttempt || error.name === 'AbortError') return;
        failed = true; show(false); controls(); updateStatus();
      });
    } else video.pause();
    updateStatus();
  }
  function render(next) {
    if (!next) return;
    preferences = next;
    enabled.checked = Boolean(next.enabled);
    name.textContent = next.name;
    source.textContent = next.source === 'official' ? 'Official CRYON background' : 'Custom local video';
    if (!next.enabled) {
      ++playAttempt; video.pause(); video.removeAttribute('src'); video.load(); show(false); failed = false;
    } else if (video.getAttribute('src') !== next.url || failed) {
      failed = false; show(false); video.src = next.url; video.load();
    }
    sync();
  }
  function controls() {
    enabled.disabled = pending || !preferences;
    custom.disabled = pending || !preferences;
    reset.disabled = pending || !preferences || (preferences.source === 'official' && preferences.enabled && !failed);
  }
  async function change(action) {
    if (pending) return;
    pending = true; operationError = ''; controls();
    try { render(await action()); }
    catch (error) { operationError = error.message || 'Could not update the wallpaper.'; if (preferences) enabled.checked = preferences.enabled; }
    finally { pending = false; controls(); updateStatus(); }
  }
  enabled.addEventListener('change', () => change(() => api.setWallpaperEnabled(enabled.checked)));
  custom.addEventListener('click', () => change(() => api.pickWallpaper()));
  reset.addEventListener('click', () => change(() => api.resetWallpaper()));
  video.addEventListener('loadeddata', () => { if (preferences?.enabled && !failed) show(true); });
  video.addEventListener('error', () => { if (preferences?.enabled && video.getAttribute('src')) { failed = true; show(false); video.pause(); controls(); updateStatus(); } });
  doc.addEventListener('visibilitychange', sync);
  doc.defaultView.addEventListener('pagehide', () => { pageHidden = true; sync(); });
  doc.defaultView.addEventListener('pageshow', () => { pageHidden = false; sync(); });
  return {
    sync,
    async load() {
      if (typeof api.getWallpaper !== 'function') { updateStatus(); return; }
      await change(() => api.getWallpaper());
    },
  };
}
