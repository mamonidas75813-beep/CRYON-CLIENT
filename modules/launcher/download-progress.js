// EML emits one launch_download total, then several downloader batches
// (Java, libraries, assets, etc.) that each reset their own counters.
function nonnegative(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
function count(value) { return nonnegative(typeof value === 'object' && value !== null ? value.amount : value); }
function ratio(downloaded, total) {
  return total > 0 && downloaded !== null ? Math.min(100, Math.floor(downloaded / total * 100)) : null;
}
export function getDownloadProgress(payload = {}) {
  const bytes = nonnegative(payload.total?.size);
  if (bytes > 0) return ratio(nonnegative(payload.downloaded?.size), bytes);
  const totalUnit = payload.total?.unit, downloadedUnit = payload.downloaded?.unit;
  if (totalUnit && downloadedUnit && totalUnit !== downloadedUnit) return null;
  return ratio(count(payload.downloaded ?? payload.transferred), count(payload.total));
}
export function createLaunchDownloadProgress() {
  let total = null, completed = { size: 0, amount: 0 };
  return {
    reset() { total = null; completed = { size: 0, amount: 0 }; },
    update(type, payload = {}) {
      if (type === 'launch_download') {
        total = payload.total ?? null;
        completed = { size: 0, amount: 0 };
        return (nonnegative(total?.size) > 0 || count(total) > 0) ? 0 : null;
      }
      if (!total) return type === 'download_progress' ? getDownloadProgress(payload) : null;
      if (type !== 'download_progress' && type !== 'download_end') return null;
      const downloaded = payload.downloaded ?? {};
      const size = nonnegative(downloaded.size), amount = count(downloaded);
      const current = { size: size === null ? null : completed.size + size, amount: amount === null ? null : completed.amount + amount };
      if (type === 'download_end') {
        if (current.size !== null) completed.size = current.size;
        if (current.amount !== null) completed.amount = current.amount;
      }
      return getDownloadProgress({ total, downloaded: current });
    }
  };
}
