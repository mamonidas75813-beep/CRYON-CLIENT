import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = name => fs.readFileSync(new URL('../'+name, import.meta.url), 'utf8');
test('native window controls use a transparent overlay and theme-aware symbols', () => {
  const main=read('src/main.js');
  assert.match(main,/titleBarOverlay: \{ color: '#00000000', symbolColor:/);
  assert.match(main,/setTitleBarOverlay\(\{ color: '#00000000', symbolColor: theme === 'light'/);
  assert.match(read('src/preload.cjs'),/setWindowTheme: theme => ipcRenderer.invoke\('app:window-theme', theme\)/);
  assert.match(read('src/renderer/app.js'),/api\.setWindowTheme\?\.\(refTheme\)/);
});
test('sidebar is fully clear with no blur while active nav retains a faint highlight', () => {
  const css=read('src/renderer/natural-edition.css');
  assert.match(css,/html\[data-ref-theme\] \.sidebar \{\s*background: transparent !important;\s*backdrop-filter: none !important;/);
  assert.match(css,/html\[data-ref-theme\] \.sidebar \.nav-item\.active \{\s*background: color-mix\(in srgb, var\(--ref-accent\) 13%, transparent\)/);
});
