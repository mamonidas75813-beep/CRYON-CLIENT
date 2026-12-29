// Public Mojang data only; no credentials or bearer tokens reach the renderer.
export function officialTextureUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.hostname !== 'textures.minecraft.net' || !['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password || !/^\/texture\/[a-fA-F0-9]+$/.test(url.pathname)) return null;
    url.protocol = 'https:'; url.search = ''; url.hash = ''; return url.href;
  } catch { return null; }
}
export function parseSessionSkin(profile) {
  try {
    const value = profile?.properties?.find(item => item.name === 'textures')?.value;
    const skin = JSON.parse(Buffer.from(value, 'base64').toString('utf8')).textures?.SKIN;
    const url = officialTextureUrl(skin?.url);
    return url ? { url, variant: skin.metadata?.model === 'slim' ? 'slim' : 'classic' } : null;
  } catch { return null; }
}
export function versionArtworkIndex(payload) {
  const result = Object.create(null);
  for (const entry of Array.isArray(payload?.entries) ? payload.entries : []) {
    if (typeof entry.version !== 'string' || !/^[\w.-]{1,40}$/.test(entry.version) || result[entry.version]) continue;
    try {
      const url = new URL(entry.image?.url, 'https://launchercontent.mojang.com');
      if (url.origin !== 'https://launchercontent.mojang.com' || !/^\/(?:v2\/)?images\//.test(url.pathname) || url.username || url.password || !/\.(?:png|jpe?g|webp)$/i.test(url.pathname)) continue;
      result[entry.version] = url.href;
    } catch {}
  }
  return result;
}
