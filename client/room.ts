// Who is playing together, and the lines between them. Players find each other by a five-letter code at a public meeting point (PeerJS); from then on everything goes
// straight from one machine to the other. Two lines to everybody: one that never loses a word, for the room, and one that never waits, for the fight.
import { Peer, type DataConnection } from 'peerjs';
import { GODS, type GodId } from '../src/sim/data';
import { STAGES, type StageId } from './stages';

export interface Guest { id: string; name: string; god: GodId; ready: boolean; /** Which colours: 0, 1 or 2. */ skin: number }
export interface Table { guests: Guest[]; stage: StageId; war: boolean; playing: boolean }
/** Everything a machine needs to start the very same fight as the others. */
export interface Start { ids: string[]; names: string[]; gods: GodId[]; skins: number[]; seed: number; stage: StageId; mode: 'duel' | 'war'; delay: number }
type Word = { t: 'me'; name: string; god: string; ready: boolean; skin?: number } | { t: 'room'; table: Table } | { t: 'start'; start: Start } | { t: 'loaded'; seed: number } | { t: 'ping' | 'pong'; s: number } | { t: 'lost'; id: string; had: number } | { t: 'state'; f: number; state: string } | { t: 'no'; why: string } | { t: 'bye' };
interface Line { ctl?: DataConnection; fast?: DataConnection; ping: number; seen: number }
export const MOST = 4; const NAME = 'battle-of-the-gods-1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', IDS = Object.keys(GODS) as GodId[];
const isGod = (x: unknown): x is GodId => IDS.includes(x as GodId), isStage = (x: unknown): x is StageId => typeof x === 'string' && Object.hasOwn(STAGES, x), clean = (x: unknown) => String(x ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14) || 'Someone';
/** Nothing the others say is believed as it stands: it is read into a fresh room, field by field. */
const skinOf = (n: unknown) => (n === 1 || n === 2 ? n : 0);
const readTable = (x: Table): Table => ({ guests: (Array.isArray(x?.guests) ? x.guests : []).slice(0, MOST).map((g) => ({ id: String(g.id), name: clean(g.name), god: isGod(g.god) ? g.god : 'Zeus', ready: !!g.ready, skin: skinOf(g.skin) })), stage: isStage(x?.stage) ? x.stage : 'hand', war: !!x?.war, playing: !!x?.playing });
const readStart = (x: Start): Start | null => { const n = x?.ids?.length; return n >= 2 && n <= MOST && x.gods?.length === n && x.gods.every(isGod) && isStage(x.stage) && Number.isFinite(x.seed) ? { ids: x.ids.map(String), names: x.ids.map((_, i) => clean(x.names?.[i])), gods: x.gods, skins: x.gods.map((_, i) => skinOf(x.skins?.[i])), seed: x.seed >>> 0, stage: x.stage, mode: x.mode === 'war' || n > 2 ? 'war' : 'duel', delay: Math.max(1, Math.min(5, x.delay | 0)) } : null; };

export class Room {
  table: Table; id = ''; readonly lines = new Map<string, Line>(); private peer?: Peer; private beat = 0; private woke = 0; patience = 25000; private loaded = new Set<string>(); private shut = false;
  onChange = () => {}; onStart = (_: Start) => {}; onLoaded = () => {}; onGone = (_: string) => {}; onEnd = (_: string) => {}; onBytes = (_id: string, _b: Uint8Array) => {}; onLost = (_from: string, _id: string, _had: number) => {}; onState = (_id: string, _f: number, _s: string) => {};
  private constructor(readonly code: string, readonly host: boolean, readonly me: Guest, stage: StageId) { this.table = { guests: [me], stage, war: false, playing: false }; }
  /** Opens a room, or goes into one. Says no with a sentence a player can use. */
  static async open(me: Omit<Guest, 'id' | 'ready'>, code = '', stage: StageId = 'hand'): Promise<Room> {
    const host = !code, my = { ...me, name: clean(me.name), id: '', ready: false }; for (let go = 0; ; go++) { const c = code.toUpperCase() || Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => ABC[n % ABC.length]).join(''), room = new Room(c, host, my, stage); try { await room.enter(); return room; } catch (e) { room.close(); if (!host || go > 2 || (e as { type?: string }).type !== 'unavailable-id') throw e instanceof Error && !(e as { type?: string }).type ? e : new Error(({ 'peer-unavailable': 'There is no room with that code. Check the letters, or ask your friend for a new link.', 'browser-incompatible': 'This browser cannot connect to other players. Try Chrome, Edge or Firefox.' } as Record<string, string>)[(e as { type?: string }).type ?? ''] ?? 'Could not reach the meeting point. Check your connection and try again.'); } } }
  private enter() { return new Promise<void>((ok, no) => {
    const late = setTimeout(() => no(new Error('That took too long. The room may be closed, or a firewall is in the way.')), 20000), done = () => { clearTimeout(late); this.beat = window.setInterval(() => this.pulse(), 1000); ok(); }, p = this.peer = this.host ? new Peer(NAME + this.code) : new Peer();
    p.on('open', (id) => { this.id = this.me.id = id; if (this.host) return done(); this.dial(NAME + this.code); const was = this.onChange; this.onChange = () => { this.onChange = was; done(); }; this.onEnd = (why) => no(new Error(why)); });
    p.on('error', (e) => { clearTimeout(late); no(e); }); p.on('connection', (c) => this.take(c)); p.on('disconnected', () => { if (!this.shut) setTimeout(() => { if (!this.shut && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); }); }); }
  private dial(id: string) { if (this.lines.has(id)) return; this.lines.set(id, { ping: 0, seen: performance.now() }); this.take(this.peer!.connect(id, { label: 'ctl', reliable: true, serialization: 'json' })); this.take(this.peer!.connect(id, { label: 'fast', reliable: false, serialization: 'raw' })); }
  private take(c: DataConnection) {
    let l = this.lines.get(c.peer); if (!l) { if (this.lines.size >= 8) { c.close(); return; } this.lines.set(c.peer, l = { ping: 0, seen: performance.now() }); } const line = l, ctl = c.label === 'ctl'; if (ctl) line.ctl = c; else line.fast = c;
    c.on('open', () => { line.seen = performance.now(); if (ctl && !this.host) this.tell(c.peer, { t: 'me', name: this.me.name, god: this.me.god, ready: this.me.ready, skin: this.me.skin }); });
    c.on('data', (d) => { line.seen = performance.now(); if (ctl) this.hear(c.peer, d as Word); else if (d instanceof ArrayBuffer) this.onBytes(c.peer, new Uint8Array(d)); }); c.on('close', () => { if (ctl) this.drop(c.peer); }); }
  tell(id: string, w: Word) { const c = this.lines.get(id)?.ctl; if (c?.open) void c.send(w); }
  all(w: Word) { for (const id of this.lines.keys()) this.tell(id, w); }
  /** For the fight. A line that is choking is left alone for a moment: the next one says it all again. */
  fast(id: string, b: Uint8Array) { const c = this.lines.get(id)?.fast; if (c?.open && (c.dataChannel?.bufferedAmount ?? 0) < 20000) void c.send(b); }
  private hear(id: string, w: Word) {
    const boss = id === NAME + this.code; switch (w?.t) {
      case 'ping': return this.tell(id, { t: 'pong', s: w.s }); case 'pong': { const l = this.lines.get(id)!, n = performance.now() - w.s; l.ping = l.ping ? l.ping + (n - l.ping) * .3 : n; return this.onChange(); }
      case 'me': { if (!this.host) return; let g = this.table.guests.find((x) => x.id === id); if (!g) { const why = this.table.guests.length >= MOST ? 'That room is full.' : this.table.playing ? 'They are in the middle of a fight. Try again when it is over.' : ''; if (why) { this.tell(id, { t: 'no', why }); return; } this.table.guests.push(g = { id, name: '', god: 'Zeus', ready: false, skin: 0 }); } g.name = clean(w.name); if (isGod(w.god)) g.god = w.god; g.ready = !!w.ready; g.skin = skinOf(w.skin); return this.share(); }
      case 'room': { if (!boss) return; this.table = readTable(w.table); const g = this.table.guests.find((x) => x.id === this.id); if (g) this.me.ready = g.ready && this.me.ready; for (const x of this.table.guests) if (x.id < this.id && !this.lines.has(x.id)) this.dial(x.id); return this.onChange(); }
      case 'start': { const s = boss && readStart(w.start); if (s) this.onStart(s); return; }
      case 'loaded': this.loaded.add(id + w.seed); return this.onLoaded(); case 'lost': return this.onLost(id, String(w.id), w.had | 0); case 'state': if (typeof w.state === 'string') this.onState(id, w.f, w.state); return;
      case 'no': if (boss) { this.onEnd(clean(w.why).length ? String(w.why).slice(0, 90) : 'The room said no.'); this.close(); } return; case 'bye': return this.drop(id); } }
  /** Silence means somebody is gone, but not while a slow machine wakes a stage, and never when it was this machine that slept. A closed page says so itself. */
  private pulse() { const now = performance.now(); if (now - this.woke > 3000) for (const l of this.lines.values()) l.seen = now; this.woke = now; for (const [id, l] of [...this.lines]) { this.tell(id, { t: 'ping', s: now }); if (now - l.seen > this.patience) this.drop(id); } }
  private drop(id: string) { const l = this.lines.get(id); if (!l || this.shut) return; this.lines.delete(id); l.ctl?.close(); l.fast?.close(); this.onGone(id); if (this.host) { this.table.guests = this.table.guests.filter((g) => g.id !== id); this.share(); } else if (id === NAME + this.code && !this.table.playing) { this.onEnd('The room was closed by its owner.'); this.close(); } }
  // --- what the player does
  share() { if (this.host) this.all({ t: 'room', table: this.table }); this.onChange(); }
  change(x: Partial<Pick<Guest, 'god' | 'ready' | 'skin'>>) { Object.assign(this.me, x); if (this.host) this.share(); else { this.tell(NAME + this.code, { t: 'me', name: this.me.name, god: this.me.god, ready: this.me.ready, skin: this.me.skin }); const g = this.table.guests.find((y) => y.id === this.id); if (g) Object.assign(g, x); this.onChange(); } }
  get able() { const g = this.table.guests; return this.host && g.length > 1 && !this.table.playing && g.every((x) => x === this.me || x.ready); }
  ping(id: string) { return this.lines.get(id)?.ping ?? 0; }
  start() { if (!this.able) return; const g = this.table.guests, worst = Math.max(...g.map((x) => this.ping(x.id))) * (g.length > 2 ? 1.3 : 1), s: Start = { ids: g.map((x) => x.id), names: g.map((x) => x.name), gods: g.map((x) => x.god), skins: g.map((x) => x.skin), seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 8 | 1, stage: this.table.stage, mode: this.table.war || g.length > 2 ? 'war' : 'duel', delay: worst < 70 ? 1 : worst < 130 ? 2 : worst < 200 ? 3 : 4 }; this.table.playing = true; for (const x of g) x.ready = false; this.share(); this.all({ t: 'start', start: s }); this.onStart(s); }
  say(seed: number) { this.loaded.add(this.id + seed); this.all({ t: 'loaded', seed }); this.onLoaded(); }
  everyone(ids: string[], seed: number) { return ids.every((i) => this.loaded.has(i + seed) || !(i === this.id || this.lines.has(i))); }
  /** The fight is over for me; the owner opens the room again. */
  rest() { this.me.ready = false; if (this.host) { this.table.playing = false; this.share(); } else if (!this.lines.has(NAME + this.code)) { this.onEnd('The room was closed by its owner.'); this.close(); } }
  close() { if (this.shut) return; this.all({ t: 'bye' }); this.shut = true; clearInterval(this.beat); const p = this.peer; setTimeout(() => p?.destroy(), 150); this.lines.clear(); }
}
