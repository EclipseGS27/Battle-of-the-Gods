// Several machines, one fight. Everybody runs the whole simulation and sends only what they hold down. Nobody waits for the others: what has not
// arrived is guessed (people mostly keep doing what they did), and when a guess was wrong the fight goes back to that frame and is played again
// before the next picture. Knows nothing of the browser or of how the bytes travel, so tests can run it over the worst line imaginable.
import type { Ev, Fight, Input } from '../sim/sim';
import { restore, save } from './state';

/** How many frames may be guessed before waiting is the lesser evil. */
export const FAR = 9;
const NONE: Input = { x: 0, z: 0, b: 0 }, same = (a: Input, b: Input) => a.x === b.x && a.z === b.z && a.b === b.b && a.pick === b.pick;
/** What travels: directions in 127ths, sixteen buttons, a pick. The one who pressed plays exactly what the others will read. */
export const tidy = (n: Input): Input => { const q = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 127) / 127 || 0, o: Input = { x: q(n.x), z: q(n.z), b: n.b & 0xffff }; if (n.pick !== undefined) o.pick = n.pick; return o; };

/** One datagram: every input the other side has not said it has, so a lost one costs nothing. */
export interface Note { /** The frame its sender is about to play. */ at: number; /** Up to which frame the sender has everything of the receiver's. */ ack: number; /** When it was sent, by the sender's clock, and the last such stamp it saw from the receiver and how long it sat on it. */ sent: number; echo: number; held: number; /** Two states to compare: the frame and its fingerprint. */ mark: number; print: number; from: number; seats: number[]; rows: Input[][] }
const HEAD = 42, SIGN = 0xb06;
export function pack(n: Note): Uint8Array {
  const c = n.rows[0]?.length ?? 0, a = new Uint8Array(HEAD + n.seats.length * (1 + c * 5)), v = new DataView(a.buffer);
  v.setInt32(0, n.at); v.setInt32(4, n.ack); v.setFloat64(8, n.sent); v.setFloat64(16, n.echo); v.setUint16(24, Math.min(65535, Math.round(n.held))); v.setInt32(26, n.mark); v.setUint32(30, n.print); v.setUint8(34, n.seats.length); v.setUint8(35, c); v.setUint16(36, SIGN); v.setInt32(38, n.from);
  let o = HEAD; n.seats.forEach((s, i) => { v.setUint8(o++, s); for (const q of n.rows[i]) { v.setInt8(o, Math.round(q.x * 127)); v.setInt8(o + 1, Math.round(q.z * 127)); v.setUint16(o + 2, q.b); v.setUint8(o + 4, q.pick ?? 255); o += 5; } }); return a;
}
/** Nothing that came over a wire is believed: a malformed one is no note at all. */
export function unpack(w: Uint8Array): Note | null { if (w.length < HEAD) return null; const v = new DataView(w.buffer, w.byteOffset, w.length), k = v.getUint8(34), c = v.getUint8(35); if (v.getUint16(36) !== SIGN || k > 4 || w.length !== HEAD + k * (1 + c * 5)) return null; const n: Note = { at: v.getInt32(0), ack: v.getInt32(4), sent: v.getFloat64(8), echo: v.getFloat64(16), held: v.getUint16(24), mark: v.getInt32(26), print: v.getUint32(30), from: v.getInt32(38), seats: [], rows: [] }; let o = HEAD; for (let i = 0; i < k; i++) { n.seats.push(v.getUint8(o++)); const r: Input[] = []; for (let j = 0; j < c; j++) { const p = v.getUint8(o + 4), q: Input = { x: v.getInt8(o) / 127, z: v.getInt8(o + 1) / 127, b: v.getUint16(o + 2) }; if (p < 4) q.pick = p; r.push(q); o += 5; } n.rows.push(r); } return n; }

const print = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** Which event is which, however late it comes. */
const tag = (e: Ev) => { const o = e as unknown as Record<string, unknown>; return [e.k, o.i, o.a, o.v, o.s, o.r, o.o, o.act, o.m, o.by].join(); };
export interface Peer { seats: number[]; /** Up to which frame it has everything of mine. */ ack: number; at: number; seen: number; stamp: number; stampAt: number; /** There and back, in milliseconds, and how much that wanders. */ ping: number; jitter: number; /** How many frames I am ahead of it. */ lead: number; lost: boolean }
export interface Saved { f: number; state: string }

export class Session {
  /** The frame to be played next. */ cur = 0; readonly peers = new Map<string, Peer>(); private rows: Input[][]; private have: number[]; private used: Input[][] = []; private snaps = new Map<number, string>(); private dirty = Infinity; private said = new Map<number, string[]>(); private prints = new Map<number, number>(); private marked = 0; private heard = new Map<string, [number, number]>();
  /** For the screen: frames played again just now, the most lately, and how long everything has stood still waiting. */ again = 0; worst = 0; waiting = 0; private gone = new Set<number>();
  /** Two machines disagree about a frame that is over. */ onSplit: ((frame: number) => void) | null = null;
  constructor(readonly fight: Fight, readonly mine: number[], others: Record<string, number[]>, private send: (peer: string, bytes: Uint8Array) => void, /** Frames between pressing and doing, the same for all. Enough to hide most of the way, too little to feel. */ readonly delay = 2, now = 0) {
    const n = fight.fs.length; this.rows = Array.from({ length: n }, () => Array.from({ length: delay }, () => NONE)); this.have = Array.from({ length: n }, () => delay - 1); for (const k in others) this.peers.set(k, { seats: others[k], ack: delay - 1, at: 0, seen: now, stamp: 0, stampAt: now, ping: 0, jitter: 0, lead: 0, lost: false }); }
  /** Every input up to here is known: nothing before this will ever be played again. */
  get sure() { return Math.min(...this.have.map((h, i) => (this.gone.has(i) ? Infinity : h)), this.cur + 1e6); }
  private guess(s: number, f: number): Input { if (this.gone.has(s) && f > this.have[s]) return NONE; const r = this.rows[s], h = this.have[s]; if (f <= h) return r[f]; const l = r[h] ?? NONE; return l.pick === undefined ? l : { x: l.x, z: l.z, b: l.b }; }
  private play(f: number): Ev[] { this.snaps.set(f, save(this.fight)); this.snaps.delete(f - FAR - 130); const u = this.used[f] = this.rows.map((_, s) => this.guess(s, f)); return this.fight.step(u); }
  /** Goes back to the first wrong guess. What happens now that did not happen the first time is handed on; what was shown and never was fades by itself. */
  private mend(): Ev[] { const out: Ev[] = []; if (this.dirty >= this.cur) { this.dirty = Infinity; this.again = 0; return out; } const from = this.dirty, s = this.snaps.get(from); this.dirty = Infinity; if (s === undefined) return out; this.again = this.cur - from; this.worst = Math.max(this.worst, this.again); restore(this.fight, s);
    const known: string[] = []; for (let f = from - 4; f < this.cur + 1; f++) known.push(...(this.said.get(f) ?? [])); for (let f = from; f < this.cur; f++) { const tags: string[] = []; for (const e of this.play(f)) { const t = tag(e), i = known.indexOf(t); if (i >= 0) known.splice(i, 1); else out.push(e); tags.push(t); } this.said.set(f, tags); } return out; }
  /** One frame on, if that is allowed: null means wait. held: what each of my seats holds down. */
  advance(held: Input[], now: number): Ev[] | null {
    if (this.cur - this.sure > FAR) { this.waiting++; if (this.dirty < this.cur) { const e = this.mend(); this.tell(now); return e.length ? e : null; } this.tell(now); return null; } this.waiting = 0;
    this.mine.forEach((s, i) => { if (this.have[s] < this.cur + this.delay) { this.rows[s][++this.have[s]] = tidy(held[i] ?? NONE); } });
    const late = this.mend(), ev = this.play(this.cur); this.said.set(this.cur, ev.map(tag)); this.said.delete(this.cur - 60); this.cur++; this.compare(); this.tell(now); return late.length ? [...late, ...ev] : ev;
  }
  private compare() { const F = this.marked + 30; if (this.cur > F && this.sure >= F - 1 && this.dirty > F && this.snaps.has(F)) { this.marked = F; this.prints.set(F, print(this.snaps.get(F)!)); this.prints.delete(F - 900); for (const [f, p] of this.heard.values()) this.judge(f, p); } }
  private judge(f: number, p: number) { const q = this.prints.get(f); if (q !== undefined && q !== p) { this.prints.delete(f); this.onSplit?.(f); } }
  /** Says to everybody what they have not yet said they have. */
  tell(now: number) { for (const [id, p] of this.peers) { if (p.lost) continue; const from = p.ack + 1, to = Math.min(Math.min(...this.mine.map((s) => this.have[s])), from + 60); this.send(id, pack({ at: this.cur, ack: Math.min(...p.seats.map((s) => this.have[s]), 1e9), sent: now, echo: p.stamp, held: now - p.stampAt, mark: this.marked, print: this.prints.get(this.marked) ?? 0, from, seats: this.mine, rows: this.mine.map((s) => this.rows[s].slice(from, to + 1)) })); } }
  receive(id: string, bytes: Uint8Array, now: number) {
    const p = this.peers.get(id), n = unpack(bytes); if (!p || !n || p.lost) return; p.seen = now; if (n.sent > p.stamp) { p.stamp = n.sent; p.stampAt = now; } if (n.echo) { const rtt = Math.max(0, now - n.echo - n.held); p.jitter += (Math.abs(rtt - p.ping) - p.jitter) * .08; p.ping = p.ping ? p.ping + (rtt - p.ping) * .1 : rtt; }
    if (n.at >= p.at) { p.at = n.at; p.lead += (this.cur - (n.at + p.ping / 2 / (1000 / 60)) - p.lead) * .1; } p.ack = Math.max(p.ack, Math.min(n.ack, this.cur + this.delay));
    n.seats.forEach((s, i) => { if (!p.seats.includes(s) || this.gone.has(s)) return; n.rows[i].forEach((q, j) => { const f = n.from + j; if (f !== this.have[s] + 1 || f > this.cur + 600) return; this.rows[s][f] = q; this.have[s] = f; if (f < this.cur && this.used[f] && !same(this.used[f][s], q)) this.dirty = Math.min(this.dirty, f); }); });
    if (n.mark && n.print) { this.heard.set(id, [n.mark, n.print]); this.judge(n.mark, n.print); }
  }
  /** Machines drift: whoever is ahead of the others runs a hair slower until they have caught up, so that nobody guesses more than the rest. */
  get pace() { let l = 0; for (const p of this.peers.values()) if (!p.lost) l = Math.max(l, p.lead); return l > .6 ? Math.max(.9, 1 - l * .025) : 1; }
  /** The fight as it stood before frame f. */
  at(f: number) { return this.snaps.get(f) ?? (f === this.cur ? save(this.fight) : ''); }
  /** The last frame of theirs that has come. */
  had(id: string) { return Math.max(-1, ...(this.peers.get(id)?.seats.map((s) => this.have[s]) ?? [])); }
  /** For tests: makes this machine disagree, from the last certain frame on. */
  spoil(how: (f: Fight) => void) { const { f, state } = this.whole(); restore(this.fight, state); how(this.fight); this.snaps.set(f, save(this.fight)); this.dirty = f; this.mend(); }
  /** The whole fight at the last frame that is certain, for somebody who came to disagree. */
  whole(): Saved { const f = Math.max(0, Math.min(this.sure + 1, this.cur, this.dirty)); return { f, state: this.snaps.get(f) ?? save(this.fight) }; }
  adopt(s: Saved) { if (!Number.isInteger(s.f) || s.f < 0) return; this.snaps.set(s.f, s.state); this.prints.clear(); this.heard.clear(); this.marked = Math.max(this.marked, Math.ceil(s.f / 30) * 30); if (s.f >= this.cur) { restore(this.fight, s.state); this.cur = s.f; this.dirty = Infinity; for (const m of this.mine) while (this.have[m] < this.cur - 1) this.rows[m][++this.have[m]] = NONE; } else this.dirty = s.f; }
  /** Somebody has left for good: from frame f on that seat holds nothing. */
  leave(id: string, f = Math.max(-1, ...(this.peers.get(id)?.seats.map((s) => this.have[s] + 1) ?? []))) { const p = this.peers.get(id); if (!p || p.lost) return f; p.lost = true; for (const s of p.seats) { this.gone.add(s); if (this.have[s] >= f) { this.have[s] = f - 1; } this.rows[s].length = Math.max(0, Math.min(this.rows[s].length, f)); for (let k = f; k < this.cur; k++) if (this.used[k] && !same(this.used[k][s], NONE)) { this.dirty = Math.min(this.dirty, k); break; } } return f; }
}
