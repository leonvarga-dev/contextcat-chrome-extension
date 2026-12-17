#!/usr/bin/env node
// Standalone headless Chromium (Playwright chrome-headless-shell) CDP screenshot generator.
// Never touches the user's Chrome profile. Captures real extension popup states and composes
// 3x 1280x800 Chrome Web Store screenshots + 1x 440x280 small promo tile.

import http from 'node:http';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const EXT_DIR = path.join(ROOT_DIR, 'extension');
const OUT_DIR = path.join(ROOT_DIR, 'store-assets');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function findHeadlessChromium() {
  if (process.env.CHROME_BIN && fsSync.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  const home = os.homedir();
  const cacheDirs = [
    path.join(home, 'Library', 'Caches', 'ms-playwright'),
    path.join(home, '.cache', 'ms-playwright'),
  ];
  for (const dir of cacheDirs) {
    if (!fsSync.existsSync(dir)) continue;
    for (const entry of fsSync.readdirSync(dir)) {
      if (entry.startsWith('chromium_headless_shell-')) {
        for (const arch of [
          'chrome-headless-shell-mac-arm64',
          'chrome-headless-shell-mac-x64',
          'chrome-linux',
        ]) {
          const bin = path.join(dir, entry, arch, 'chrome-headless-shell');
          if (fsSync.existsSync(bin)) return bin;
        }
      }
    }
  }
  for (const bin of [
    '/opt/homebrew/bin/chromium',
    '/usr/local/bin/chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ]) {
    if (fsSync.existsSync(bin)) return bin;
  }
  throw new Error('No headless Chromium binary found. Set CHROME_BIN or install Playwright Chromium.');
}

async function launchCdpSession() {
  const chromeBin = findHeadlessChromium();
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'contextcat-cws-'));
  const proc = spawn(
    chromeBin,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--disable-background-networking',
      '--disable-default-apps',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  const wsUrl = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(
      () => reject(new Error(`Timed out starting headless Chromium:\n${stderrBuf}`)),
      15000,
    );
    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Headless Chromium exited early (${code}):\n${stderrBuf}`));
    });
  });

  const baseHttp = wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '');
  const targets = await (await fetch(`${baseHttp}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) {
    throw new Error('Could not find CDP page target.');
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params);
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function onceEvent(method, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${method}`)), timeoutMs);
      const set = listeners.get(method) || new Set();
      const handler = (params) => {
        clearTimeout(timer);
        set.delete(handler);
        resolve(params);
      };
      set.add(handler);
      listeners.set(method, set);
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');

  async function navigate(url) {
    const loadPromise = onceEvent('Page.loadEventFired');
    await send('Page.navigate', { url });
    await loadPromise;
    await evaluate('document.fonts.ready.then(() => true)');
    await new Promise((r) => setTimeout(r, 80));
  }

  async function setContent(html) {
    const { frameTree } = await send('Page.getFrameTree');
    const loadPromise = onceEvent('Page.loadEventFired');
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
    await loadPromise;
    await evaluate('document.fonts.ready.then(() => true)');
    await new Promise((r) => setTimeout(r, 120));
  }

  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Runtime exception: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  async function setViewport(width, height, deviceScaleFactor = 2) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile: false,
    });
  }

  async function screenshotPng(clip) {
    const params = { format: 'png', fromSurface: true };
    if (clip) params.clip = clip;
    const { data } = await send('Page.captureScreenshot', params);
    return Buffer.from(data, 'base64');
  }

  async function close() {
    try {
      ws.close();
    } catch {}
    try {
      proc.kill('SIGTERM');
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
    await fs.rm(userDataDir, { recursive: true, force: true });
  }

  return { navigate, setContent, evaluate, setViewport, screenshotPng, close };
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, 'http://127.0.0.1');
        const relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
        const filePath = path.resolve(rootDir, relPath || 'popup.html');
        if (!filePath.startsWith(rootDir)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const data = await fs.readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function capturePopupState(cdp, baseUrl, query = '') {
  await cdp.setViewport(380, 600, 2);
  await cdp.navigate(`${baseUrl}/popup.html${query}`);
  const metrics = await cdp.evaluate(`(() => {
    const app = document.querySelector('.app');
    const rect = app.getBoundingClientRect();
    return {
      width: Math.ceil(rect.width),
      height: Math.ceil(rect.height),
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      heading: document.getElementById('selected-heading').textContent,
      badge: document.getElementById('match-badge').textContent,
      cards: document.querySelectorAll('.story-card').length,
      serialVisible: !document.getElementById('serial-strip').hidden,
    };
  })()`);

  if (metrics.width > 380 || metrics.scrollWidth > 380) {
    throw new Error(`Popup overflows width: ${JSON.stringify(metrics)}`);
  }
  if (metrics.height > 596 || metrics.scrollHeight > 600) {
    throw new Error(`Popup exceeds Chrome 600px max height: ${JSON.stringify(metrics)}`);
  }

  await cdp.setViewport(380, metrics.height, 2);
  const png = await cdp.screenshotPng({ x: 0, y: 0, width: 380, height: metrics.height, scale: 1 });
  return { png, metrics };
}

function buildFontFaceCss(fonts) {
  return `
    @font-face {
      font-family: "Lora";
      font-style: normal;
      font-weight: 400 700;
      src: url("data:font/woff2;base64,${fonts.regular}") format("woff2");
    }
    @font-face {
      font-family: "Lora";
      font-style: italic;
      font-weight: 400 700;
      src: url("data:font/woff2;base64,${fonts.italic}") format("woff2");
    }
  `;
}

function buildScreenshotShell({ fontsCss, iconDataUrl, eyebrow, headline, subtitle, extrasHtml, rightHtml }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  ${fontsCss}
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    width: 1280px;
    height: 800px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    background: #F4F1EA;
    color: #1C1A17;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 800px;
    padding: 58px 72px;
    display: grid;
    grid-template-columns: 1fr 446px;
    gap: 56px;
    align-items: center;
    background:
      radial-gradient(circle at 12% 16%, rgba(194, 87, 42, 0.08), transparent 44%),
      radial-gradient(circle at 86% 82%, rgba(42, 92, 138, 0.08), transparent 46%),
      #F4F1EA;
  }
  .top-rule {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 6px;
    background: linear-gradient(90deg, #C2572A 0%, #C2572A 62%, #2A5C8A 62%, #2A5C8A 100%);
  }
  .left {
    display: flex;
    flex-direction: column;
    gap: 22px;
    z-index: 2;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .brand-row img {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    border: 1px solid #DFD9CE;
    box-shadow: 0 3px 10px rgba(28, 26, 23, 0.08);
  }
  .brand-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .brand-title {
    font-family: "Lora", Georgia, serif;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #1C1A17;
  }
  .eyebrow {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #C2572A;
  }
  h1 {
    margin: 0;
    font-family: "Lora", Georgia, serif;
    font-size: 50px;
    font-weight: 700;
    line-height: 1.09;
    letter-spacing: -0.025em;
    color: #1C1A17;
  }
  .subtitle {
    margin: 0;
    font-size: 19px;
    line-height: 1.5;
    color: #4E4942;
    max-width: 580px;
  }
  .bullet-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 4px;
  }
  .bullet {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 16px;
    color: #2C2924;
    font-weight: 500;
  }
  .bullet-dot {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: #FFFFFF;
    border: 1px solid #DED8CC;
    color: #C2572A;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    flex-shrink: 0;
  }
  .lang-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    margin-top: 4px;
  }
  .lang-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 8px 13px;
    border-radius: 999px;
    background: #FFFFFF;
    border: 1px solid #DDD7CB;
    font-size: 14px;
    font-weight: 600;
    color: #1C1A17;
  }
  .lang-pill .code {
    font-size: 11px;
    font-weight: 700;
    color: #C2572A;
    letter-spacing: 0.05em;
  }
  .lang-pill.accent {
    background: #1C1A17;
    border-color: #1C1A17;
    color: #FAFAF8;
  }
  .lang-pill.accent .code {
    color: #F2A17E;
  }
  .level-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 4px;
  }
  .level-card {
    padding: 13px 15px;
    border-radius: 12px;
    background: #FFFFFF;
    border: 1px solid #E2DCD0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .level-tag {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .level-tag.t-a { color: #C2572A; }
  .level-tag.t-b { color: #2A5C8A; }
  .level-tag.t-c { color: #1C1A17; }
  .level-name {
    font-family: "Lora", Georgia, serif;
    font-size: 16px;
    font-weight: 700;
    color: #1C1A17;
  }
  .level-desc {
    font-size: 13px;
    color: #666057;
  }
  .trust-strip {
    display: flex;
    align-items: center;
    gap: 16px;
    padding-top: 12px;
    border-top: 1px solid #DFD9CD;
    font-size: 13.5px;
    color: #666057;
    font-weight: 500;
  }
  .trust-strip strong {
    color: #1C1A17;
  }
  .right {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 2;
  }
  .browser-bezel {
    width: 422px;
    background: #ECEAE3;
    border: 1px solid #D5CFC3;
    border-radius: 18px;
    padding: 12px 20px 20px;
    box-shadow: 0 26px 64px rgba(28, 26, 23, 0.16), 0 4px 14px rgba(28, 26, 23, 0.08);
  }
  .toolbar-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    padding: 0 2px;
  }
  .traffic {
    display: flex;
    gap: 6px;
  }
  .traffic span {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #D4CEC2;
  }
  .url-pill {
    flex: 1;
    margin: 0 14px;
    height: 24px;
    border-radius: 999px;
    background: #FAFAF8;
    border: 1px solid #DCD6C9;
    display: flex;
    align-items: center;
    padding: 0 12px;
    font-size: 11.5px;
    color: #746E64;
  }
  .ext-pin {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: #FFFFFF;
    border: 1.5px solid #C2572A;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 6px rgba(194, 87, 42, 0.22);
  }
  .ext-pin img {
    width: 18px;
    height: 18px;
    border-radius: 4px;
  }
  .popup-frame {
    width: 380px;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid #D7D1C5;
    box-shadow: 0 16px 36px rgba(28, 26, 23, 0.16);
    background: #FAFAF8;
  }
  .popup-frame img {
    width: 380px;
    height: auto;
    display: block;
  }
  .callout-bar {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 13px 16px;
    border-radius: 12px;
    background: #1C1A17;
    color: #FAFAF8;
    box-shadow: 0 10px 24px rgba(28, 26, 23, 0.14);
  }
  .callout-bar .cb-word {
    font-family: "Lora", Georgia, serif;
    font-size: 18px;
    font-weight: 700;
    color: #F2A17E;
    white-space: nowrap;
    padding-right: 14px;
    border-right: 1px solid rgba(255, 255, 255, 0.16);
  }
  .callout-bar .cb-kicker {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #F2A17E;
    margin-bottom: 2px;
  }
  .callout-bar .cb-def {
    font-size: 13px;
    line-height: 1.38;
    color: #E5DFD5;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="top-rule"></div>
    <div class="left">
      <div class="brand-row">
        <img src="${iconDataUrl}" alt="ContextCat">
        <div class="brand-meta">
          <span class="eyebrow">${eyebrow}</span>
          <span class="brand-title">ContextCat Chrome Extension</span>
        </div>
      </div>
      <h1>${headline}</h1>
      <p class="subtitle">${subtitle}</p>
      ${extrasHtml}
    </div>
    <div class="right">
      ${rightHtml}
    </div>
  </div>
</body>
</html>`;
}

function buildMarqueeHtml({ fontsCss, iconDataUrl }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  ${fontsCss}
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    width: 440px;
    height: 280px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    background: #F4F1EA;
    color: #1C1A17;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .tile {
    position: relative;
    width: 440px;
    height: 280px;
    padding: 26px 28px 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background:
      radial-gradient(circle at 90% 18%, rgba(194, 87, 42, 0.14), transparent 52%),
      radial-gradient(circle at 10% 92%, rgba(42, 92, 138, 0.12), transparent 52%),
      #FAFAF8;
  }
  .bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 5px;
    background: linear-gradient(90deg, #C2572A 0%, #C2572A 65%, #2A5C8A 65%, #2A5C8A 100%);
  }
  .top {
    display: flex;
    align-items: center;
    gap: 13px;
  }
  .top img {
    width: 52px;
    height: 52px;
    border-radius: 13px;
    border: 1px solid #DFD9CE;
    box-shadow: 0 4px 12px rgba(28, 26, 23, 0.08);
  }
  .kicker {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #C2572A;
    margin-bottom: 2px;
  }
  .name {
    font-family: "Lora", Georgia, serif;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #1C1A17;
  }
  h1 {
    margin: 0;
    font-family: "Lora", Georgia, serif;
    font-size: 31px;
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.02em;
    color: #1C1A17;
  }
  .sub {
    margin: 6px 0 0;
    font-size: 13.5px;
    color: #554F47;
  }
  .pills {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .pill {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 4px 9px;
    border-radius: 6px;
    border: 1px solid transparent;
  }
  .p-a { color: #C2572A; background: #FBF0EB; border-color: #EAC8B8; }
  .p-b { color: #2A5C8A; background: #EDF3F9; border-color: #C3D6E8; }
  .p-c { color: #1C1A17; background: #EFECE4; border-color: #D4CFC4; }
  .p-z { margin-left: auto; color: #666057; font-size: 11px; font-weight: 600; }
</style>
</head>
<body>
  <div class="tile">
    <div class="bar"></div>
    <div class="top">
      <img src="${iconDataUrl}" alt="ContextCat">
      <div>
        <div class="kicker">39-Language Reading Companion</div>
        <div class="name">ContextCat</div>
      </div>
    </div>
    <div>
      <h1>Graded Short Stories.<br>Tap Any Word.</h1>
      <p class="sub">Free Episode 1 stories in Chrome — zero tracking.</p>
    </div>
    <div class="pills">
      <span class="pill p-a">A1–A2</span>
      <span class="pill p-b">B1–B2</span>
      <span class="pill p-c">C1</span>
      <span class="p-z">contextcat.app</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderScene(cdp, html, width, height, outPath) {
  await cdp.setViewport(width, height, 1);
  await cdp.setContent(html);
  const png = await cdp.screenshotPng({ x: 0, y: 0, width, height, scale: 1 });
  await fs.writeFile(outPath, png);
  console.log(`Saved ${path.relative(ROOT_DIR, outPath)} (${width}x${height}, ${png.length} bytes)`);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer(EXT_DIR);
  const cdp = await launchCdpSession();

  try {
    // 1. Capture live extension popup in 3 real states & assert zero scrollbars under 600px
    const spanishShot = await capturePopupState(cdp, baseUrl, '?lang=es');
    console.log('Popup [es]:', spanishShot.metrics);

    const danishShot = await capturePopupState(cdp, baseUrl, '?q=danish');
    console.log('Popup [q=danish]:', danishShot.metrics);

    const englishShot = await capturePopupState(cdp, baseUrl, '?lang=en');
    console.log('Popup [en]:', englishShot.metrics);

    const [iconBuf, loraRegBuf, loraItBuf] = await Promise.all([
      fs.readFile(path.join(EXT_DIR, 'icons', 'icon-128.png')),
      fs.readFile(path.join(EXT_DIR, 'fonts', 'lora-latin.woff2')),
      fs.readFile(path.join(EXT_DIR, 'fonts', 'lora-italic-latin.woff2')),
    ]);

    const iconDataUrl = `data:image/png;base64,${iconBuf.toString('base64')}`;
    const fontsCss = buildFontFaceCss({
      regular: loraRegBuf.toString('base64'),
      italic: loraItBuf.toString('base64'),
    });

    const spanishDataUrl = `data:image/png;base64,${spanishShot.png.toString('base64')}`;
    const danishDataUrl = `data:image/png;base64,${danishShot.png.toString('base64')}`;
    const englishDataUrl = `data:image/png;base64,${englishShot.png.toString('base64')}`;

    const framePopup = (imgUrl, addrLabel, extraOverlay = '') => `
      <div class="browser-bezel">
        <div class="toolbar-row">
          <div class="traffic"><span></span><span></span><span></span></div>
          <div class="url-pill">${addrLabel}</div>
          <div class="ext-pin"><img src="${iconDataUrl}" alt=""></div>
        </div>
        <div class="popup-frame"><img src="${imgUrl}" alt="ContextCat popup"></div>
      </div>
      ${extraOverlay}
    `;

    // Screenshot 1: Popup Overview (Spanish default)
    await renderScene(
      cdp,
      buildScreenshotShell({
        fontsCss,
        iconDataUrl,
        eyebrow: 'Free Browser Reading Companion',
        headline: 'Read graded short stories in 39 languages.',
        subtitle:
          'Pick your target language from the toolbar and launch Episode 1 free in Chrome — where every word explains itself in context.',
        extrasHtml: `
          <div class="bullet-list">
            <div class="bullet"><span class="bullet-dot">1</span><span>Instant 39-language picker with popular quick picks</span></div>
            <div class="bullet"><span class="bullet-dot">2</span><span>3 CEFR-graded stories (A1–A2, B1–B2, C1) per language</span></div>
            <div class="bullet"><span class="bullet-dot">3</span><span>Zero tracking — requests only the contextMenus permission</span></div>
          </div>
          <div class="trust-strip">
            <span><strong>Zero data collected</strong></span>
            <span>&middot;</span>
            <span>No account required</span>
            <span>&middot;</span>
            <span>iOS &amp; Android companion</span>
          </div>
        `,
        rightHtml: framePopup(spanishDataUrl, 'contextcat.app/read/es'),
      }),
      1280,
      800,
      path.join(OUT_DIR, 'screenshot-1-popup.png'),
    );

    // Screenshot 2: Instant Danish Filter
    await renderScene(
      cdp,
      buildScreenshotShell({
        fontsCss,
        iconDataUrl,
        eyebrow: 'Zero-Latency Local Search',
        headline: 'Jump to any of 39 languages in a keystroke.',
        subtitle:
          'Type an English name, native script, or ISO code like “danish”, “dansk”, “ja”, or “sk” — your graded Episode 1 stories update instantly.',
        extrasHtml: `
          <div class="lang-pills">
            <span class="lang-pill accent"><span class="code">DA</span>Danish · Dansk</span>
            <span class="lang-pill"><span class="code">JA</span>Japanese · 日本語</span>
            <span class="lang-pill"><span class="code">NL</span>Dutch · Nederlands</span>
            <span class="lang-pill"><span class="code">SK</span>Slovak · Slovenčina</span>
            <span class="lang-pill"><span class="code">KO</span>Korean · 한국어</span>
            <span class="lang-pill"><span class="code">IS</span>Icelandic · Íslenska</span>
            <span class="lang-pill"><span class="code">PT-BR</span>Portuguese (BR)</span>
            <span class="lang-pill"><span class="code">+32</span>More languages</span>
          </div>
          <div class="trust-strip">
            <span><strong>100% local filtering</strong></span>
            <span>&middot;</span>
            <span>Right-click any page to open the 39-language reader</span>
          </div>
        `,
        rightHtml: framePopup(danishDataUrl, 'contextcat.app/read/da'),
      }),
      1280,
      800,
      path.join(OUT_DIR, 'screenshot-2-danish-filter.png'),
    );

    // Screenshot 3: Graded Stories (A1-C1 + English Daily Serial)
    await renderScene(
      cdp,
      buildScreenshotShell({
        fontsCss,
        iconDataUrl,
        eyebrow: 'A1–C1 Graded Progression',
        headline: 'Every level covered — plus daily English.',
        subtitle:
          'Start with Lost Things Office, step up to The Swap or Margin Notes, and read Yuki in London in English. Continue Episode 2+ and import PDFs in the mobile app.',
        extrasHtml: `
          <div class="level-grid">
            <div class="level-card">
              <span class="level-tag t-a">A1–A2 · Beginner</span>
              <span class="level-name">Lost Things Office</span>
              <span class="level-desc">Clear, natural everyday phrasing in all 39 languages.</span>
            </div>
            <div class="level-card">
              <span class="level-tag t-b">B1–B2 · Intermediate</span>
              <span class="level-name">The Swap</span>
              <span class="level-desc">Suspenseful dialogue with real idioms in context.</span>
            </div>
            <div class="level-card">
              <span class="level-tag t-c">C1 · Advanced</span>
              <span class="level-name">Margin Notes</span>
              <span class="level-desc">Literary prose, nuance, and subtle cultural cues.</span>
            </div>
            <div class="level-card">
              <span class="level-tag t-b">A2–B1 · English Serial</span>
              <span class="level-name">Yuki in London</span>
              <span class="level-desc">Bite-sized daily English chapters for steady reading.</span>
            </div>
          </div>
          <div class="callout-bar">
            <div class="cb-word">“tagged”</div>
            <div>
              <div class="cb-kicker">Tap-to-Explain Browser Reader</div>
              <div class="cb-def">Labelled with a luggage tag — explained for this exact sentence, not a generic dictionary list.</div>
            </div>
          </div>
        `,
        rightHtml: framePopup(englishDataUrl, 'contextcat.app/read/en'),
      }),
      1280,
      800,
      path.join(OUT_DIR, 'screenshot-3-stories.png'),
    );

    // Marquee 440x280
    await renderScene(
      cdp,
      buildMarqueeHtml({ fontsCss, iconDataUrl }),
      440,
      280,
      path.join(OUT_DIR, 'marquee-440x280.png'),
    );
  } finally {
    await cdp.close();
    await new Promise((r) => server.close(r));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
