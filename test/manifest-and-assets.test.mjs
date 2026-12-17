import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const EXT_DIR = path.join(ROOT_DIR, 'extension');
const ASSETS_DIR = path.join(ROOT_DIR, 'store-assets');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

async function readPngDimensions(filePath) {
  const buf = await fs.readFile(filePath);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(buf.subarray(0, 8).equals(sig), `Not a valid PNG: ${filePath}`);
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

async function walkTextFiles(dir, results = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkTextFiles(full, results);
    } else if (/\.(json|js|mjs|html|css|md|sh|txt)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('manifest.json is valid MV3 with minimal permissions and strict CSP', async () => {
  const raw = await fs.readFile(path.join(EXT_DIR, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(raw);

  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.name.length <= 75);
  assert.ok(manifest.description.length > 0 && manifest.description.length <= 132);
  assert.equal(manifest.homepage_url, 'https://contextcat.app/read');
  assert.deepEqual(manifest.permissions, ['contextMenus']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.optional_permissions, undefined);
  assert.equal(manifest.optional_host_permissions, undefined);
  assert.equal(
    manifest.content_security_policy?.extension_pages,
    "script-src 'self'; object-src 'self'; base-uri 'none';",
  );
  assert.equal(manifest.background?.service_worker, 'background.js');
  assert.equal(manifest.action?.default_popup, 'popup.html');
});

test('extension HTML and JS contain zero inline scripts, eval, or innerHTML', async () => {
  const html = await fs.readFile(path.join(EXT_DIR, 'popup.html'), 'utf8');
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, 'Inline <script> detected in popup.html');
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, 'Inline event handler detected in popup.html');

  for (const rel of ['background.js', 'popup.js', 'lib/catalog.js']) {
    const src = await fs.readFile(path.join(EXT_DIR, rel), 'utf8');
    assert.doesNotMatch(src, /\beval\s*\(/, `eval() found in ${rel}`);
    assert.doesNotMatch(src, /\bnew\s+Function\b/, `new Function found in ${rel}`);
    assert.doesNotMatch(src, /\.innerHTML\b/, `innerHTML found in ${rel}`);
    assert.doesNotMatch(src, /\.outerHTML\b/, `outerHTML found in ${rel}`);
    assert.doesNotMatch(src, /insertAdjacentHTML\b/, `insertAdjacentHTML found in ${rel}`);
    assert.doesNotMatch(src, /document\.write\b/, `document.write found in ${rel}`);
  }
});

test('extension icons have exact required PNG dimensions', async () => {
  for (const size of [16, 32, 48, 128]) {
    const dims = await readPngDimensions(path.join(EXT_DIR, 'icons', `icon-${size}.png`));
    assert.deepEqual(dims, { width: size, height: size });
  }
});

test('Chrome Web Store screenshots and marquee tile have exact PNG dimensions', async () => {
  for (const file of [
    'screenshot-1-popup.png',
    'screenshot-2-danish-filter.png',
    'screenshot-3-stories.png',
  ]) {
    const dims = await readPngDimensions(path.join(ASSETS_DIR, file));
    assert.deepEqual(dims, { width: 1280, height: 800 }, `Wrong dimensions for ${file}`);
  }

  const marquee = await readPngDimensions(path.join(ASSETS_DIR, 'marquee-440x280.png'));
  assert.deepEqual(marquee, { width: 440, height: 280 });
});

test('dist zip package exists and contains required extension files', async () => {
  const manifest = JSON.parse(await fs.readFile(path.join(EXT_DIR, 'manifest.json'), 'utf8'));
  const zipPath = path.join(DIST_DIR, `contextcat-chrome-extension-v${manifest.version}.zip`);
  const stat = await fs.stat(zipPath);
  assert.ok(stat.size > 10000, 'Zip archive looks unexpectedly small');

  const listing = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

  for (const expected of [
    'manifest.json',
    'background.js',
    'popup.html',
    'popup.css',
    'popup.js',
    'lib/catalog.js',
    'icons/icon-16.png',
    'icons/icon-32.png',
    'icons/icon-48.png',
    'icons/icon-128.png',
  ]) {
    assert.ok(listing.includes(expected), `Missing ${expected} inside ${zipPath}`);
  }
});

test('STORE_LISTING.md contains required Chrome Web Store submission fields', async () => {
  const md = await fs.readFile(path.join(ROOT_DIR, 'STORE_LISTING.md'), 'utf8');
  assert.ok(md.includes('https://contextcat.app/read'));
  assert.ok(md.includes('https://contextcat.app/support'));
  assert.ok(md.includes('https://contextcat.app/privacy'));
  assert.ok(md.includes('Zero data collected'));
  assert.ok(md.includes('Education'));
});

test('zero forbidden author references exist anywhere in repository text files', async () => {
  const forbidden = ['caner', 'gulay'].join('');
  const files = await walkTextFiles(ROOT_DIR);
  assert.ok(files.length > 0);
  for (const file of files) {
    const content = await fs.readFile(file, 'utf8');
    assert.equal(
      content.toLowerCase().includes(forbidden),
      false,
      `Forbidden reference found in ${path.relative(ROOT_DIR, file)}`,
    );
  }
});
