// Saves big transparent mochi renders (from scripts/art/sprites.html on the dev server) for store art.
// Run with `npm run dev` up: node scripts/store-art.mjs <outDir>   then python3 scripts/store-header.py
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2];
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9334;
mkdirSync(outDir, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(outDir, '.chrome')}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const wait = new Map();
const send = (method, params = {}) => new Promise((ok) => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  let url;
  for (let i = 0; i < 50 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!url) await sleep(200); }
  ws = new WebSocket(url); await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); wait.delete(d.id); });
  await send('Page.navigate', { url: 'http://localhost:5173/scripts/art/sprites.html' });
  let sprites;
  for (let i = 0; i < 40 && !sprites; i++) { await sleep(300); sprites = (await send('Runtime.evaluate', { expression: 'window.__sprites', returnByValue: true })).result.value; }
  for (const [k, v] of Object.entries(sprites)) writeFileSync(join(outDir, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log('saved', Object.keys(sprites).join(' '));
} finally { ws?.close(); chrome.kill(); }
