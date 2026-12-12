// Store screenshots: drives the dev build (npm run dev) in headless Chrome at 440×956 @3x = 1320×2868 (App Store 6.9").
// Run: node scripts/store-shots.mjs <save.json> <outDir> [scene ...]
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [saveFile, outDir, ...only] = process.argv.slice(2);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9333, URL0 = 'http://localhost:5173/';
mkdirSync(outDir, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(outDir, '.chrome')}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const wait = new Map();
async function connect() {
  for (let i = 0; i < 50; i++) { try { const t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = t.find((x) => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(200); }
  throw new Error('chrome did not start');
}
const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; wait.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(outDir, name + '.png'), Buffer.from(r.data, 'base64')); console.log('saved', name); };
const click = (sel, text) => js(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent!==null);const e=${text ? `els.find(e=>e.textContent.includes(${JSON.stringify(text)}))` : 'els[0]'};if(!e)throw new Error('no '+${JSON.stringify(sel + ' ' + (text ?? ''))});e.click();return true})()`);
const fresh = async () => {
  await send('Page.navigate', { url: URL0 }); await sleep(1500);
  await js(`localStorage.clear(); localStorage.setItem('mochi-guardians-save-v1', ${JSON.stringify(readFileSync(saveFile, 'utf8').trim())}); localStorage.setItem('mochi-tester-energy-2026-12-12','1'); true`);
  await send('Page.navigate', { url: URL0 }); await sleep(2000);
};
const play = async () => { await click('[data-act="start"]'); await sleep(1500); await js(`document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show')); true`); };

const SCENES = {
  async home() { await fresh(); await shot('home'); },
  async team() { await fresh(); await click('button[data-tab="mochi"]'); await sleep(1200); await shot('team'); },
  async battle() {
    await fresh(); await click('[data-act="stage"]'); await sleep(800); await play();
    await js(`(async()=>{const g=window.game; g.gold=99999;
      const spots=[]; for(let y=0;y<13;y++)for(let x=0;x<9;x++) if(g.map.buildable(x,y)&&!g.towerAt(x,y)) spots.push([x,y]);
      const ids=g.loadout ?? ['pip','taro','ichi','mimi','goma','wabi'];
      const near=(x,y)=>g.map.lanes.some(l=>l.cells.some(([cx,cy])=>Math.abs(cx-x)+Math.abs(cy-y)===1));
      const good=spots.filter(([x,y])=>near(x,y)); let k=0;
      for (const [x,y] of good.filter((_,i)=>i%2===0).slice(0,9)) { const t=g.build(x,y,ids[k++%ids.length]); if(t){ for(let i=0;i<k%4;i++) g.upgrade(t);} }
      g.gold=842; g.wave=7; g.startWave(); return true})()`);
    await sleep(6500); await js(`window.game.sel=null; window.game.onChange?.(); true`); await sleep(300); await shot('battle');
  },
  async upgrade() {
    await fresh(); await click('[data-act="stage"]'); await sleep(800); await play();
    await js(`(()=>{const g=window.game; g.gold=99999;
      const spots=[]; for(let y=0;y<13;y++)for(let x=0;x<9;x++) if(g.map.buildable(x,y)&&!g.towerAt(x,y)&&g.map.lanes.some(l=>l.cells.some(([cx,cy])=>Math.abs(cx-x)+Math.abs(cy-y)===1))) spots.push([x,y]);
      const ids=['pip','ichi','mimi','taro','goma','wabi']; let t0=null;
      spots.filter((_,i)=>i%2===0).slice(0,6).forEach(([x,y],i)=>{const t=g.build(x,y,ids[i]); if(i===2){g.upgrade(t); t0=t;} else if(t&&i%2) g.upgrade(t);});
      g.gold=465; g.wave=3; g.startWave(); window.__t0=t0; return true})()`);
    await sleep(5000);
    await js(`(()=>{const g=window.game,t=window.__t0; g.sel={tower:t}; g.onChange?.(); return true})()`); await sleep(700); await shot('upgrade');
  },
  async boss() {
    await fresh(); await click('[data-act="stage"]'); await sleep(800); await play();
    await js(`(()=>{const g=window.game; g.gold=99999;
      const spots=[]; for(let y=0;y<13;y++)for(let x=0;x<9;x++) if(g.map.buildable(x,y)&&!g.towerAt(x,y)&&g.map.lanes.some(l=>l.cells.some(([cx,cy])=>Math.abs(cx-x)+Math.abs(cy-y)===1))) spots.push([x,y]);
      const ids=['pip','ichi','mimi','taro','goma','wabi'];
      spots.filter((_,i)=>i%2===1).slice(0,8).forEach(([x,y],i)=>{const t=g.build(x,y,ids[i%6]); if(t){g.upgrade(t); g.upgrade(t);} });
      g.gold=1260; g.wave=9; g.startWave(); return true})()`);
    await sleep(14000); await js(`window.game.sel=null; window.game.onChange?.(); true`); await sleep(300); await shot('boss');
  },
  async challenge() { await fresh(); await click('[data-act="play"][data-mode="challenge"]:not([data-coop])'); await sleep(1200); await shot('challenge'); },
  async coop() {
    await fresh(); await click('[data-act="play"][data-coop="1"]'); await sleep(1000); await click('[data-act="start"]'); await sleep(1500);
    await js(`document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'));(()=>{const g=window.game; g.gold=99999; g.gold2=99999;
      const spots=[]; for(let y=0;y<13;y++)for(let x=0;x<9;x++) if(g.map.buildable(x,y)&&!g.towerAt(x,y)&&g.map.lanes.some(l=>l.cells.some(([cx,cy])=>Math.abs(cx-x)+Math.abs(cy-y)===1))) spots.push([x,y]);
      const ids=['pip','ichi','mimi','taro','goma','wabi'];
      spots.filter((_,i)=>i%2===0).slice(0,12).forEach(([x,y],i)=>{const t=g.build(x,y,ids[i%6], g.zone? (g.zone(x,y)===1?1:0):0); if(t&&i%3) g.upgrade(t);});
      g.gold=520; g.gold2=470; g.wave=6; g.startWave(); return true})()`);
    await sleep(7000); await js(`window.game.sel=null; window.game.onChange?.(); true`); await sleep(300); await shot('coop');
  },
};

try {
  ws = new WebSocket(await connect());
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); const w = wait.get(d.id); if (w) { wait.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); } });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 440, height: 956, deviceScaleFactor: 3, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  for (const [name, fn] of Object.entries(SCENES)) if (!only.length || only.includes(name)) { try { await fn(); } catch (e) { console.log('FAIL', name, e.message); } }
} finally { ws?.close(); chrome.kill(); }
