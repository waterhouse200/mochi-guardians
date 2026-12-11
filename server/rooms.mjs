// Mochi Guardians room server (development). Keeps a list of open rooms, pairs two players, then only passes
// their messages to each other: the game itself runs on the two phones. No accounts yet: a player's name, stars
// and upgrades are whatever their phone reports.
import { WebSocketServer } from 'ws';

const PORT = +(process.env.PORT ?? 8787);
const wss = new WebSocketServer({ port: PORT });
let nextId = 1;
/** id -> { id, host, cfg, minStars } */
const rooms = new Map();

const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
const listing = () => [...rooms.values()].map((r) => ({ id: r.id, name: r.host.me.name, stars: r.host.me.stars, minStars: r.minStars, cfg: r.cfg }));
const broadcast = () => { const rs = listing(); for (const c of wss.clients) if (c.me && !c.peer) send(c, { t: 'rooms', rooms: rs }); };

function closeRoom(ws) {
  if (ws.room) { rooms.delete(ws.room.id); ws.room = null; broadcast(); }
}
function pair(room, guest) {
  const host = room.host;
  rooms.delete(room.id); host.room = null;
  host.peer = guest; guest.peer = host;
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
const fits = (room, me, wantStars) => room.host !== me && me.me.stars >= room.minStars && room.host.me.stars >= wantStars;

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(String(raw)); } catch { return; }
    if (m.t === 'hello') {
      ws.me = { name: String(m.name ?? 'Mochi').slice(0, 16), stars: Math.max(0, Math.min(900, m.stars | 0)), profile: m.profile ?? null };
      send(ws, { t: 'rooms', rooms: listing() });
    } else if (!ws.me) return;
    else if (m.t === 'relay') { if (ws.peer) send(ws.peer, { t: 'relay', d: m.d }); }
    else if (m.t === 'list') send(ws, { t: 'rooms', rooms: listing() });
    else if (m.t === 'create') {
      if (ws.peer) return;
      closeRoom(ws);
      ws.room = { id: nextId++, host: ws, cfg: m.cfg ?? {}, minStars: Math.max(0, m.minStars | 0) };
      rooms.set(ws.room.id, ws.room);
      send(ws, { t: 'waiting', id: ws.room.id });
      broadcast();
    } else if (m.t === 'join') {
      const r = rooms.get(m.id);
      if (!r || ws.peer) return send(ws, { t: 'error', msg: 'That room is gone.' });
      if (!fits(r, ws, 0)) return send(ws, { t: 'error', msg: `That room asks for ${r.minStars} stars or more.` });
      closeRoom(ws);
      pair(r, ws);
    } else if (m.t === 'quick') {
      if (ws.peer) return;
      const want = Math.max(0, m.minStars | 0);
      const r = [...rooms.values()].find((x) => fits(x, ws, want));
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
console.log(`Mochi Guardians room server on ws://localhost:${PORT}`);
