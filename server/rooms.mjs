// Mochi Guardians room server. Keeps a list of open rooms, pairs two players, then only passes
// their messages to each other: the game itself runs on the two phones. No accounts yet: a player's name, stars
// and upgrades are whatever their phone reports.
import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';
import { allBoards, record } from './ranking.mjs';
import { loadBoard, loadReports, saveBoard as storeBoard, saveReports as storeReports } from './store.mjs';
import { BLOCK_MAX, REPORT_HIDE, REPORT_MAX_PER_CONN, cleanName, nameBlocked } from './names.mjs';

/** Co-op maps that have rankings (src/data/maps.ts COOP_MAPS). */
// 'lanes'/'twin' are the 9 × 13 boards of game version 1; version 2 phones use the 10 × 15 ones.
const COOP_MAPS = ['lanes', 'twin', 'coopLanes', 'coopBridges', 'coopLShoes', 'coopInsider', 'coopTough', 'coopKeys'];
let board = await loadBoard();
const saveBoard = () => storeBoard(board).catch((e) => console.error('ranking not saved', e));
const reports = await loadReports();
const saveReports = () => storeReports(reports).catch((e) => console.error('reports not saved', e));
/** A name enough different players reported: kept off the rankings, and its owner plays under a stand-in name. */
const hidden = (name) => (reports[name]?.by.length ?? 0) >= REPORT_HIDE;
/** The name a player gets on this server: tidied, and swapped for "Mochi1234" if it is rude or was reported. */
const serverName = (raw) => {
  const n = cleanName(raw);
  return n.length >= 3 && !nameBlocked(n) && !hidden(n) ? n : 'Mochi' + (1000 + ((Math.random() * 9000) | 0));
};
/** Rankings without hidden or rude names (older entries may hold one). */
const shownBoard = () => Object.fromEntries(Object.entries(board).filter(([n]) => !hidden(n) && !nameBlocked(n)));

const PORT = +(process.env.PORT ?? 8787);
// Plain HTTP answers "ok" (for the host's health checks); phones upgrade to a WebSocket on the same port.
const http = createServer((_, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok'); });
const wss = new WebSocketServer({ server: http });
http.listen(PORT);
// Phones that vanish without closing (lost signal, app killed) are dropped after one missed ping.
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.alive === false) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 30000);
let nextId = 1;
/** id -> { id, host, cfg, minStars } */
const rooms = new Map();

const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
const listing = (ver) => [...rooms.values()].filter((r) => !r.code && r.host.ver === ver).map((r) => ({ id: r.id, name: r.host.me.name, stars: r.host.me.stars, minStars: r.minStars, cfg: r.cfg }));
const broadcast = () => { for (const c of wss.clients) if (c.me && !c.peer) send(c, { t: 'rooms', rooms: listing(c.ver) }); };

function closeRoom(ws) {
  if (ws.room) { rooms.delete(ws.room.id); ws.room = null; broadcast(); }
}
function pair(room, guest) {
  const host = room.host;
  rooms.delete(room.id); host.room = null;
  host.peer = guest; guest.peer = host;
  // An endless co-op game (not stage help) goes on the rankings when it ends; both names get the score.
  const ranked = !room.cfg?.stage && COOP_MAPS.includes(room.cfg?.map);
  host.game = ranked ? { map: room.cfg.map, tier: room.cfg.tier ?? 'easy', partner: guest.me.name } : null;
  guest.game = ranked ? { map: room.cfg.map, tier: room.cfg.tier ?? 'easy', partner: host.me.name } : null;
  const seed = (Math.random() * 2 ** 31) | 0;
  send(host, { t: 'start', me: 0, seed, cfg: room.cfg, peer: guest.me });
  send(guest, { t: 'start', me: 1, seed, cfg: room.cfg, peer: host.me });
  broadcast();
}
function unpair(ws) {
  const p = ws.peer;
  if (!p) return;
  ws.peer = null; p.peer = null;
  send(p, { t: 'left' });
}
// Private room codes: 4 letters, no look-alikes (I, L, O, 0, 1).
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
function newCode() {
  for (;;) {
    const c = Array.from({ length: 4 }, () => ABC[(Math.random() * ABC.length) | 0]).join('');
    if (![...rooms.values()].some((r) => r.code === c)) return c;
  }
}
/** Either player reported the other: they are never matched. */
const blocks = (a, b) => a.blocked.includes(b.me.name) || b.blocked.includes(a.me.name);
// Phones on different game versions never meet (old phones send no version: 1).
const fits = (room, me, wantStars) => !room.code && room.host.ver === me.ver && room.host !== me && !blocks(room.host, me) && me.me.stars >= room.minStars && room.host.me.stars >= wantStars;

wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(String(raw)); } catch { return; }
    if (m.t === 'hello') {
      ws.me = { name: serverName(m.name), stars: Math.max(0, Math.min(900, m.stars | 0)), profile: m.profile ?? null };
      ws.blocked = Array.isArray(m.blocked) ? m.blocked.slice(-BLOCK_MAX).map((n) => cleanName(n)) : [];
      ws.reports = 0;
      ws.ver = Math.max(1, m.ver | 0);
      // The phone shows its own name; tell it when the server had to use a stand-in.
      if (ws.me.name !== cleanName(m.name)) send(ws, { t: 'renamed', name: ws.me.name });
      send(ws, { t: 'rooms', rooms: listing(ws.ver) });
    } else if (!ws.me) return;
    else if (m.t === 'relay') { if (ws.peer) send(ws.peer, { t: 'relay', d: m.d }); }
    else if (m.t === 'list') send(ws, { t: 'rooms', rooms: listing(ws.ver) });
    else if (m.t === 'board') send(ws, { t: 'board', boards: allBoards(shownBoard(), COOP_MAPS, ws.me.name) });
    else if (m.t === 'report') {
      const name = cleanName(m.name);
      if (!name || name === ws.me.name || ws.reports >= REPORT_MAX_PER_CONN) return;
      ws.reports++;
      if (!ws.blocked.includes(name)) ws.blocked.push(name);
      const r = (reports[name] ??= { by: [], at: 0 });
      if (!r.by.includes(ws.me.name)) r.by.push(ws.me.name);
      r.at = Date.now();
      console.log(`name report: "${name}" by "${ws.me.name}" (${r.by.length})`);
      saveReports();
    }
    else if (m.t === 'result') {
      // Either phone may report; the second report of the same game is a no-op.
      const gm = ws.game, wave = Math.floor(+m.wave);
      if (!gm || !(wave > 0) || wave > 100000) return;
      ws.game = null;
      if (ws.peer?.game) ws.peer.game = null;
      const a = record(board, ws.me.name, gm.map, gm.tier, wave), b = record(board, gm.partner, gm.map, gm.tier, wave);
      if (a || b) saveBoard();
    }
    else if (m.t === 'create') {
      if (ws.peer) return;
      closeRoom(ws);
      const code = m.private ? newCode() : null;
      ws.room = { id: nextId++, host: ws, cfg: m.cfg ?? {}, minStars: code ? 0 : Math.max(0, m.minStars | 0), code };
      rooms.set(ws.room.id, ws.room);
      send(ws, { t: 'waiting', id: ws.room.id, code });
      broadcast();
    } else if (m.t === 'joinCode') {
      const c = String(m.code ?? '').toUpperCase().trim();
      const r = [...rooms.values()].find((x) => x.code && x.code === c);
      if (!r || ws.peer) return send(ws, { t: 'error', msg: 'No room with that code. Check the letters.' });
      if (r.host === ws) return send(ws, { t: 'error', msg: 'That is your own room.' });
      if (r.host.ver !== ws.ver) return send(ws, { t: 'error', msg: 'One of you needs to update Mochi Guardians first.' });
      closeRoom(ws);
      pair(r, ws);
    } else if (m.t === 'join') {
      const r = rooms.get(m.id);
      if (!r || ws.peer) return send(ws, { t: 'error', msg: 'That room is gone.' });
      if (blocks(r.host, ws)) return send(ws, { t: 'error', msg: 'That room is gone.' });
      if (!fits(r, ws, 0)) return send(ws, { t: 'error', msg: `That room asks for ${r.minStars} stars or more.` });
      closeRoom(ws);
      pair(r, ws);
    } else if (m.t === 'quick') {
      if (ws.peer) return;
      const want = Math.max(0, m.minStars | 0);
      // Co-op quick match pairs players who picked the same difficulty; a stage helper request takes anyone.
      const tier = m.cfg?.tier ?? 'easy';
      const r = [...rooms.values()].find((x) => fits(x, ws, want) && (x.cfg?.stage || (x.cfg?.tier ?? 'easy') === tier));
      if (r) { closeRoom(ws); pair(r, ws); return; }
      // Nobody waiting who fits: open a room with the same filter and wait.
      closeRoom(ws);
      ws.room = { id: nextId++, host: ws, cfg: m.cfg ?? {}, minStars: want };
      rooms.set(ws.room.id, ws.room);
      send(ws, { t: 'waiting', id: ws.room.id });
      broadcast();
    } else if (m.t === 'cancel') closeRoom(ws);
    else if (m.t === 'leave') { closeRoom(ws); unpair(ws); send(ws, { t: 'rooms', rooms: listing(ws.ver) }); }
  });
  ws.on('close', () => { closeRoom(ws); unpair(ws); });
});
console.log(`Mochi Guardians room server on port ${PORT}`);
