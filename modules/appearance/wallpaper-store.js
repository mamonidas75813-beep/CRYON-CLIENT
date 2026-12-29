import fs from 'node:fs/promises';
import { createReadStream, constants } from 'node:fs';
import { Readable } from 'node:stream';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const OFFICIAL = 'CRYON Winter Fox';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BYTES = 200 * 1024 * 1024;
const DEFAULT = () => ({ enabled: true, source: 'official', custom: null });
function validCustom(value) {
  return value && UUID.test(value.id) && ['mp4', 'webm'].includes(value.ext) && typeof value.name === 'string';
}

export class WallpaperStore {
  constructor(directory, officialFile) {
    this.directory = directory;
    this.officialFile = officialFile;
    this.configFile = path.join(directory, 'preferences.json');
    this.value = DEFAULT();
    this.queue = Promise.resolve();
  }
  customFile(value) { return path.join(this.directory, value.id + '.' + value.ext); }
  async init() {
    await fs.mkdir(this.directory, { recursive: true });
    try {
      const saved = JSON.parse(await fs.readFile(this.configFile, 'utf8'));
      this.value.enabled = typeof saved.enabled === 'boolean' ? saved.enabled : true;
      if (saved.source === 'custom' && validCustom(saved.custom) && (await fs.stat(this.customFile(saved.custom))).isFile()) {
        this.value.source = 'custom'; this.value.custom = saved.custom;
      }
    } catch { /* Missing, stale or malformed preferences use the bundled video. */ }
    return this.get();
  }
  get() {
    const custom = this.value.source === 'custom' ? this.value.custom : null;
    return { enabled: this.value.enabled, source: custom ? 'custom' : 'official',
      name: custom?.name || OFFICIAL, url: 'cryon-wallpaper://media/' + (custom?.id || 'official') };
  }
  mutate(work) {
    const next = this.queue.then(work);
    this.queue = next.catch(() => {});
    return next;
  }
  async commit(next) {
    const temp = this.configFile + '.' + randomUUID() + '.tmp';
    try {
      await fs.writeFile(temp, JSON.stringify(next, null, 2), { flag: 'wx' });
      await fs.rename(temp, this.configFile);
      this.value = next;
    } finally { await fs.rm(temp, { force: true }).catch(() => {}); }
    return this.get();
  }
  setEnabled(enabled) {
    if (typeof enabled !== 'boolean') throw new TypeError('Expected a boolean.');
    return this.mutate(() => this.commit({ ...this.value, enabled }));
  }
  useOfficial() {
    return this.mutate(async () => {
      const old = this.value.custom;
      const result = await this.commit({ enabled: true, source: 'official', custom: null });
      if (old) await fs.rm(this.customFile(old), { force: true }).catch(() => {});
      return result;
    });
  }
  importCustom(file) {
    return this.mutate(async () => {
      const ext = path.extname(file).slice(1).toLowerCase();
      if (!['mp4', 'webm'].includes(ext)) throw new Error('Select an MP4 or WebM video.');
      const stat = await fs.stat(file);
      if (!stat.isFile() || stat.size < 12 || stat.size > MAX_BYTES) throw new Error('Choose a regular video file up to 200 MB.');
      const handle = await fs.open(file, 'r');
      try {
        const head = Buffer.alloc(12);
        await handle.read(head, 0, head.length, 0);
        if (ext === 'mp4' ? head.toString('ascii', 4, 8) !== 'ftyp' : head.readUInt32BE(0) !== 0x1a45dfa3) {
          throw new Error('The file does not appear to be a valid ' + ext.toUpperCase() + ' video.');
        }
      } finally { await handle.close(); }
      const custom = { id: randomUUID(), ext, name: path.basename(file).slice(0, 160) };
      const dest = this.customFile(custom);
      const old = this.value.custom;
      try {
        await fs.copyFile(file, dest, constants.COPYFILE_EXCL);
        const result = await this.commit({ enabled: true, source: 'custom', custom });
        if (old) await fs.rm(this.customFile(old), { force: true }).catch(() => {});
        return result;
      } catch (error) { await fs.rm(dest, { force: true }).catch(() => {}); throw error; }
    });
  }
  async response(request) {
    const url = new URL(request.url);
    if (url.protocol !== 'cryon-wallpaper:' || url.host !== 'media' || url.username || url.password || url.search || url.hash) return new Response(null, { status: 404 });
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    let file, ext;
    if (url.pathname === '/official') { file = this.officialFile; ext = 'webm'; }
    else if (this.value.custom && url.pathname === '/' + this.value.custom.id) { file = this.customFile(this.value.custom); ext = this.value.custom.ext; }
    else return new Response(null, { status: 404 });
    let size;
    try { const stat = await fs.stat(file); if (!stat.isFile() || stat.size === 0) throw new Error(); size = stat.size; }
    catch { return new Response(null, { status: 404 }); }
    const headers = { 'Content-Type': ext === 'mp4' ? 'video/mp4' : 'video/webm', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    let start = 0, end = size - 1, status = 200;
    const range = request.headers.get('range');
    if (range) {
      const fail = () => new Response(null, { status: 416, headers: { ...headers, 'Content-Range': 'bytes */' + size } });
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return fail();
      if (!match[1]) {
        const suffix = Number(match[2]); if (!Number.isSafeInteger(suffix) || suffix <= 0) return fail();
        start = Math.max(0, size - suffix);
      } else {
        start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) return fail();
      }
      status = 206; headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
    }
    headers['Content-Length'] = String(end - start + 1);
    return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file, { start, end })), { status, headers });
  }
}
