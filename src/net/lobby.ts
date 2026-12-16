// Talks to the room server: who is waiting, create a room, join one, or take a quick game. Once two players are
// paired it hands back a Link that only carries game messages between them.
import type { MapId } from '../data/maps';
import { NET } from '../data/net';
import type { Tier } from '../data/rules';
import type { MetaBonus, Mode } from '../guardians/game';
import type { Link } from './session';

export interface PlayerInfo { name: string; stars: number; profile: MetaBonus | null }
/** `stage` set = the host wants help on that journey stage; otherwise a co-op Challenge or Level 1 run. */
export interface RoomCfg { mode: Mode; map: MapId; tier: Tier; noWait: boolean; stage?: number }
export interface RoomInfo { id: number; name: string; stars: number; minStars: number; cfg: RoomCfg }
/** `self` is exactly what this phone told the server; the other phone plays with that same copy. */
/** `reportPeer` reports the partner's name (it is blocked for this player too). */
export interface StartInfo { me: 0 | 1; seed: number; cfg: RoomCfg; peer: PlayerInfo; self: PlayerInfo; link: Link; report: (wave: number) => void; reportPeer: () => void }
/** One row of a ranking. Players with the same score share a place: 1, 1, 3. */
export interface RankRow { pos: number; name: string; score: number }
/** The 6 co-op rankings (key `map|tier`) and the overall one, from the room server. */
/** `me`: this player's own row on each ranking (any place, not only the top 10), or null where they have no score. */
export interface Boards { maps: Record<string, RankRow[]>; overall: RankRow[]; weight: Record<Tier, number>; me: { overall: RankRow | null; maps: Record<string, RankRow | null> } }

export class Lobby {
  private ws: WebSocket;
  private link: Link | null = null;
  private open = false;
  private queue: unknown[] = [];
  rooms: RoomInfo[] = [];
  /** Rankings, once asked for with askBoards(). */
  boards: Boards | null = null;
  /** Room id this player is waiting in, or null. */
  waiting: number | null = null;
  /** Code of this player's private room while waiting in it, or null. */
  code: string | null = null;
  state: 'connecting' | 'ready' | 'offline' = 'connecting';
  onUpdate: () => void = () => {};
  onStart: (s: StartInfo) => void = () => {};
  onError: (msg: string) => void = () => {};
  /** The server would not use this player's name (rude, or reported by several players) and gave a stand-in. */
  onRenamed: (name: string) => void = () => {};

  /** `blocked`: names this player reported; the server never matches them. */
  constructor(private url: string, private me: PlayerInfo, blocked: string[] = []) {
    this.ws = new WebSocket(url);
    this.ws.onopen = () => {
      this.open = true; this.state = 'ready';
      this.raw({ t: 'hello', ...me, blocked, ver: NET.ver });
      for (const m of this.queue) this.raw(m);
      this.queue = [];
      this.onUpdate();
    };
    this.ws.onmessage = (ev) => {
      let m: { t: string; [k: string]: unknown };
      try { m = JSON.parse(String(ev.data)); } catch { return; }
      if (m.t === 'rooms') { this.rooms = m.rooms as RoomInfo[]; this.onUpdate(); }
      else if (m.t === 'board') { this.boards = m.boards as Boards; this.onUpdate(); }
      else if (m.t === 'waiting') { this.waiting = m.id as number; this.code = (m.code as string | null) ?? null; this.onUpdate(); }
      else if (m.t === 'renamed') { this.me = { ...this.me, name: String(m.name) }; this.onRenamed(this.me.name); this.onUpdate(); }
      else if (m.t === 'error') { this.onError(String(m.msg)); this.onUpdate(); }
      else if (m.t === 'relay') this.link?.onMessage(m.d);
      else if (m.t === 'left') this.link?.onPeerLeft();
      else if (m.t === 'start') {
        this.waiting = null; this.code = null;
        const link: Link = {
          send: (d) => this.raw({ t: 'relay', d }),
          onMessage: () => {}, onPeerLeft: () => {},
          close: () => this.close(),
        };
        this.link = link;
        this.onStart({ me: m.me as 0 | 1, seed: m.seed as number, cfg: m.cfg as RoomCfg, peer: m.peer as PlayerInfo, self: this.me, link, report: (wave) => this.raw({ t: 'result', wave }), reportPeer: () => this.report((m.peer as PlayerInfo).name) });
      }
    };
    const down = () => {
      const had = this.link;
      this.open = false; this.state = 'offline'; this.waiting = null; this.link = null;
      had?.onPeerLeft();
      this.onUpdate();
    };
    this.ws.onclose = down;
    this.ws.onerror = () => { /* onclose follows */ };
  }

  private raw(m: unknown): void {
    if (this.open) this.ws.send(JSON.stringify(m)); else if (this.state === 'connecting') this.queue.push(m);
  }
  refresh(): void { this.raw({ t: 'list' }); }
  askBoards(): void { this.raw({ t: 'board' }); }
  /** Report a player's name to the server. After the game the link may be closed: then a short new connection sends it. */
  report(name: string): void {
    if (this.open && this.ws.readyState === WebSocket.OPEN) { this.raw({ t: 'report', name }); return; }
    try {
      const ws = new WebSocket(this.url);
      ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', ...this.me })); ws.send(JSON.stringify({ t: 'report', name })); window.setTimeout(() => ws.close(), 1000); };
      ws.onerror = () => { /* offline: the name stays blocked on this phone */ };
    } catch { /* offline */ }
  }
  create(cfg: RoomCfg, minStars: number): void { this.raw({ t: 'create', cfg, minStars }); }
  join(id: number): void { this.raw({ t: 'join', id }); }
  /** Open a private room: it gets a code to share and is not listed or quick-matched. */
  createPrivate(cfg: RoomCfg): void { this.raw({ t: 'create', cfg, minStars: 0, private: true }); }
  joinCode(code: string): void { this.raw({ t: 'joinCode', code }); }
  /** Join the first waiting host with at least `minStars`; if nobody fits, wait in a room of your own. */
  quick(cfg: RoomCfg, minStars: number): void { this.raw({ t: 'quick', cfg, minStars }); }
  cancel(): void { this.waiting = null; this.code = null; this.raw({ t: 'cancel' }); this.onUpdate(); }
  close(): void {
    this.link = null;
    try { this.ws.close(); } catch { /* already closed */ }
  }
}
