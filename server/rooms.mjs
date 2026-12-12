// Mochi Guardians room server. Keeps a list of open rooms, pairs two players, then only passes
// their messages to each other: the game itself runs on the two phones. No accounts yet: a player's name, stars
// and upgrades are whatever their phone reports.
import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';
import { allBoards, record } from './ranking.mjs';
import { loadBoard, saveBoard as storeBoard } from './store.mjs';

/** Co-op maps that have rankings (src/data/maps.ts COOP_MAPS). */
const COOP_MAPS = ['lanes', 'twin'];
let board = await loadBoard();
const saveBoard = () => storeBoard(board).catch((e) => console.error('ranking not saved', e));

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
const listing = () => [...rooms.values()].filter((r) => !r.code).map((r) => ({ id: r.id, name: r.host.me.name, stars: r.host.me.stars, minStars: r.minStars, cfg: r.cfg }));
const broadcast = () => { const rs = listing(); for (const c of wss.clients) if (c.me && !c.peer) send(c, { t: 'rooms', rooms: rs }); };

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
const fits = (room, me, wantStars) => !room.code && room.host !== me && me.me.stars >= room.minStars && room.host.me.stars >= wantStars;

wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(String(raw)); } catch { return; }
    if (m.t === 'hello') {
      ws.me = { name: String(m.name ?? 'Mochi').slice(0, 16), stars: Math.max(0, Math.min(900, m.stars | 0)), profile: m.profile ?? null };
      send(ws, { t: 'rooms', rooms: listing() });
    } else if (!ws.me) return;
    else if (m.t === 'relay') { if (ws.peer) send(ws.peer, { t: 'relay', d: m.d }); }
    else if (m.t === 'list') send(ws, { t: 'rooms', rooms: listing() });
    else if (m.t === 'board') send(ws, { t: 'board', boards: allBoards(board, COOP_MAPS, ws.me.name) });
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
      closeRoom(ws);
      pair(r, ws);
    } else if (m.t === 'join') {
      const r = rooms.get(m.id);
      if (!r || ws.peer) return send(ws, { t: 'error', msg: 'That room is gone.' });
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
    else if (m.t === 'leave') { closeRoom(ws); unpair(ws); send(ws, { t: 'rooms', rooms: listing() }); }
  });
  ws.on('close', () => { closeRoom(ws); unpair(ws); });
});
console.log(`Mochi Guardians room server on port ${PORT}`);
