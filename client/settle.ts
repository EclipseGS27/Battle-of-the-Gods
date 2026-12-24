// Keeps things apart. After a body is posed, its arms are lifted off its trunk, and what it holds is pushed out of legs, trunk, head, floor and shield;
// the arm then reaches after it, so a hand never leaves what it holds. Runs on every redraw, on whatever pose the moment brings.
import * as THREE from 'three';
import { PART, type Skin } from './hull'; import { RANGE, WIDE, type Fit } from './fits';
const { max } = Math; const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const n = V(), r = V(), c = V(), a = V(), b = V(), d = V(), e = V(), x = V(), pq = Q(), dq = Q(), UP = new THREE.Vector3(0, 1, 0);
export interface Item { o: THREE.Object3D; side: 'L' | 'R'; pts: THREE.Vector3[]; /** Half its size, about its middle. */ half: THREE.Vector3; mid: THREE.Vector3; shield: boolean; /** Worn round the wrist as well: the forearm is inside it. */ cuff: boolean; /** The spot on it that the hand closes round, and where in the world that is. */ at: THREE.Vector3; pos: THREE.Vector3; q: THREE.Quaternion; size: number; reach: number }
/** A shield as something to be kept off: a slab. */
class Slab { pos = V(); q = Q(); inv = Q(); half = V(); mid = V(); on = false;
  set(i: Item) { this.on = true; this.q.copy(i.q); this.inv.copy(i.q).invert(); this.half.copy(i.half).multiplyScalar(i.size); this.mid.copy(i.mid).sub(i.at).multiplyScalar(i.size); this.pos.copy(i.pos); }
  deep(p: THREE.Vector3, room: number, out: THREE.Vector3) { if (!this.on) return 0; x.copy(p).sub(this.pos).applyQuaternion(this.inv).sub(this.mid); const h = this.half; if (Math.abs(x.x) > h.x + room || Math.abs(x.y) > h.y + room || Math.abs(x.z) > h.z + room) return 0; const dx = h.x + room - Math.abs(x.x), dy = h.y + room - Math.abs(x.y), dz = h.z + room - Math.abs(x.z), s = x.z < 0 ? -1 : 1; if (dx < dz && dx < dy) { out.set(x.x < 0 ? -1 : 1, 0, 0).applyQuaternion(this.q); return dx; } if (dy < dz) { out.set(0, x.y < 0 ? -1 : 1, 0).applyQuaternion(this.q); return dy; } out.set(0, 0, s).applyQuaternion(this.q); return dz; } }
interface Touch { r: THREE.Vector3; n: THREE.Vector3; hit: number; own: boolean }
export class Settle {
  private slab = new Slab(); private own: Record<'L' | 'R', number[]> = { L: [], R: [] }; private armed: boolean;
  constructor(private bones: Map<string, THREE.Object3D>, readonly skin: Skin, readonly items: Item[], arms: boolean) { this.armed = items.some((i) => i.side === 'R' && !i.shield && !i.cuff); const h = skin.h; if (arms) for (let i = 0, j = 0; i < h.n; i++) if (h.arm[i] && j++ % (h.n > 9500 ? 9 : 4) === 0) this.own[h.part[i] < 4 ? 'L' : 'R'].push(i); }
  private world(o: THREE.Object3D, w: THREE.Quaternion) { o.parent!.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(w)); o.updateMatrixWorld(true); }
  private turn(o: THREE.Object3D, by: THREE.Quaternion) { const w = o.getWorldQuaternion(Q()); this.world(o, by.clone().multiply(w)); }
  /** Bends an arm so its wrist comes to `to`, elbow towards `hint`. The hand keeps the way it faces. */
  reach(s: string, to: THREE.Vector3, hint?: THREE.Vector3) {
    const ua = this.bones.get(`${s}_Upperarm`), fa = this.bones.get(`${s}_Forearm`), ha = this.bones.get(`${s}_Hand`); if (!ua || !fa || !ha) return; const A = ua.getWorldPosition(V()), E = fa.getWorldPosition(V()), W = ha.getWorldPosition(V()), hq = ha.getWorldQuaternion(Q()), l1 = A.distanceTo(E), l2 = E.distanceTo(W);
    const u = to.clone().sub(A), full = u.length(), dist = Math.min((l1 + l2) * .995, Math.max(Math.abs(l1 - l2) + .02 * l1, full)); u.divideScalar(full || 1); const h = (hint ?? E).clone().sub(A); h.addScaledVector(u, -h.dot(u)); if (h.lengthSq() < 1e-6) h.set(0, -1, 0).addScaledVector(u, u.y); h.normalize();
    const k = (l1 * l1 + dist * dist - l2 * l2) / (2 * dist), y = Math.sqrt(Math.max(0, l1 * l1 - k * k)), E2 = A.clone().addScaledVector(u, k).addScaledVector(h, y); this.turn(ua, Q().setFromUnitVectors(E.sub(A).normalize(), E2.clone().sub(A).normalize()));
    const E3 = fa.getWorldPosition(V()), W3 = ha.getWorldPosition(V()), goal = A.addScaledVector(u, dist); this.turn(fa, Q().setFromUnitVectors(W3.sub(E3).normalize(), goal.sub(E3).normalize())); this.world(ha, hq);
  }
  private root = Q();
  /** A move begins: what the table says, and nothing left over. */
  begin(key: string) { this.key = key; this.rest.fill(0); }
  forget() { this.key = '-'; this.v.fill(0); this.rest.fill(0); }
  /** What the table says has to give, and what is left of the last thing it said when it goes over to another. */
  private v = new Array<number>(WIDE).fill(0); rest = new Array<number>(WIDE).fill(0); private key = '';
  lead(f: Fit | undefined, dt: number) { const z = Math.exp(-dt * 16); if ((f?.key ?? '') !== this.key) { this.key = f?.key ?? ''; for (let i = 0; i < WIDE; i++) this.rest[i] = this.v[i] - ((f?.home ?? f?.v)?.[i] ?? 0); } for (let i = 0; i < WIDE; i++) { this.rest[i] *= z; this.v[i] = (f?.v[i] ?? 0) + this.rest[i]; } }
  private swivel(s: 'L' | 'R', by: number, aside?: THREE.Vector3) { const ua = this.bones.get(`${s}_Upperarm`), fa = this.bones.get(`${s}_Forearm`), ha = this.bones.get(`${s}_Hand`); if (!ua || !fa || !ha) return; if (Math.abs(by) < .004 && !aside) return; const A = ua.getWorldPosition(V()), E = fa.getWorldPosition(V()), W = ha.getWorldPosition(V()); if (aside) W.add(aside); E.sub(A).applyQuaternion(Q().setFromAxisAngle(W.clone().sub(A).normalize(), by)).add(A); this.reach(s, W, E); }
  private veer(i: Item) { const o = i.side === 'R' ? 8 : 11, v = this.v, l = Math.hypot(v[o], v[o + 1], v[o + 2]); if (l < .004) return false; i.q.premultiply(dq.setFromAxisAngle(e.set(v[o] / l, v[o + 1] / l, v[o + 2] / l).applyQuaternion(this.root), l)); return true; }
  // --- worked out beforehand, by fit.ts: every arm and weapon tried this way and that until nothing touches
  search: { near: { v: number[]; far: number }[]; tries: number; from: number[][]; found: number[]; cost: number; at0: number; /** Counts what really crosses, slowly. */ truth?: () => number } | null = null;
  private kept: [THREE.Object3D, THREE.Vector3, THREE.Quaternion][] = []; private list: Item[] = [];
  private keep() { this.kept.length = 0; for (const s of ['L', 'R']) for (const b of ['Upperarm', 'Forearm', 'Hand']) { const o = this.bones.get(`${s}_${b}`); if (o) this.kept.push([o, o.position.clone(), o.quaternion.clone()]); } for (const i of this.items) this.kept.push([i.o, i.o.position.clone(), i.o.quaternion.clone()]); }
  /** Arms and weapons back as the pose had them. */
  undo() { for (const [o, p, q] of this.kept) { o.position.copy(p); o.quaternion.copy(q); } for (const s of ['L', 'R']) this.bones.get(`${s}_Upperarm`)?.updateMatrixWorld(true); }
  /** Arms and weapons as the pose has them, and then as v says. */
  private put(v: number[], T: number, seat: (i: Item, back: boolean) => void, second: () => boolean) {
    const S = this.skin; this.undo(); this.v = v; this.both = false; this.slab.on = false; for (const [s, o] of [['L', 0], ['R', 4]] as const) if (this.own[s].length) this.swivel(s, v[o + 3], V().set(v[o], v[o + 1], v[o + 2]).multiplyScalar(T).applyQuaternion(this.root));
    for (const i of this.list) { seat(i, false); if (i.size < .05) continue; if (this.veer(i)) seat(i, true); if (i.shield) this.slab.set(i); } if (this.list.length && second()) { this.both = true; this.swivel('L', v[3]); } S.move(T, 'L'); S.move(T, 'R'); }
  /** How much of anything is in anything, all of it added up. */
  private touch(T: number, ground: number | null, thin = 1) { const S = this.skin; let c = 0; const room = .004 * T; this.fine = this.search && thin === 1 ? .015 * T : 0; const add = (k: number) => { const x = k / T * 100; c += x + x * x; };
    for (const i of this.list) { if (i.size < .05) continue; const b0 = i.side === 'L' ? 1 : 4, hand = 1 << b0 + 2, fore = 1 << b0 + 1; for (let j = 0; j < i.pts.length; j += thin) { const p = i.pts[j]; a.copy(p).sub(i.at).multiplyScalar(i.size).applyQuaternion(i.q).add(i.pos); const close = i.shield || i.cuff || p.distanceTo(i.at) * i.size < .075 * T, k = S.deep(a, room, hand | (close ? fore : 0) | (this.both && i.side === 'R' ? 8 : 0), n, this.fine), g = i.shield ? 0 : this.slab.deep(a, room, b), h = ground === null ? 0 : ground - a.y; if (k > 0 || g > 0) add(max(k, g)); if (h > 0) add(h); } }
    for (const s of ['L', 'R'] as const) for (let j = 0; j < this.own[s].length; j += thin) { a.fromArray(S.p, this.own[s][j] * 3); const k = S.deep(a, room, s === 'L' ? 0b1110 : 0b1110000, n); if (k > .002 * T) add(k); }
    return c * thin; }
  private seek(T: number, ground: number | null, seat: (i: Item, back: boolean) => void, second: () => boolean) {
    const Z = this.search!, list = this.list, parts: number[] = [], U = [.09, .09, .09, .6, .09, .09, .09, .6, .4, .4, .4, .4, .4, .4];
    const cost = (v: number[], limit = Infinity) => { this.put(v, T, seat, second); let c = this.touch(T, ground) * (Z.truth ? .25 : 1); parts[0] = c; for (let i = 0; i < WIDE; i++) { c += .35 * (v[i] / U[i]) ** 2; for (const q of Z.near) c += 1.6 / q.far * ((v[i] - q.v[i]) / (U[i] * .35)) ** 2; } if (Z.truth && c < limit) { const n = Z.truth(); parts[0] = n; c += n * .6; } return c; };
    const zero = new Array<number>(WIDE).fill(0); let best = zero, bc = cost(zero); Z.at0 = parts[0]; let bt = parts[0]; for (const v of Z.from) { const c = cost(v); if (c < bc) { bc = c; best = v; bt = parts[0]; } }
    let seed = 1; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; const x = Math.imul(seed ^ seed >>> 12, 0x297a2d39); return ((x ^ x >>> 15) >>> 0) / 4294967296; }, gauss = () => rnd() + rnd() + rnd() + rnd() - 2, items = list.some((i) => i.size > .05), groups = [[0, 1, 2, 3], [4, 5, 6, 7], ...(items ? [[8, 9, 10], [4, 5, 6, 7, 8, 9, 10]] : []), ...(list.some((i) => i.side === 'L') ? [[11, 12, 13], [0, 1, 2, 3, 11, 12, 13]] : [])];
    const climb = (start: number[], c0: number, tries: number, wide: number) => { let v = start, c = c0, t = Infinity; const step = groups.map(() => wide); for (let k = 0; k < tries; k++) { const g = k % groups.length, w = v.slice(); for (const i of groups[g]) w[i] = Math.max(-RANGE[i], Math.min(RANGE[i], w[i] + gauss() * step[g] * RANGE[i])); const x = cost(w, c); if (x < c) { c = x; v = w; t = parts[0]; step[g] = Math.min(.8, step[g] * 1.7); } else step[g] = Math.max(.012, step[g] * .88); } return [v, c, t] as const; };
    if (bc > .15) { const try_ = (s: number[], c0: number, n: number, wide: number) => { const [v, c, t] = climb(s, c0, n, wide); if (c < bc) { bc = c; best = v; bt = t; } }; try_(best, bc, Z.tries, .25); if (bt > 2) for (let r = 0; r < 3 && bt > 2; r++) { const s = zero.map((_, i) => gauss() * RANGE[i] * .45); try_(s, cost(s), Z.tries, .5); try_(best, bc, Z.tries / 2, .1); } }
    this.put(best, T, seat, second); this.v = best.slice(); Z.found = best.slice(); Z.cost = bt;
  }
  both = false;
  /** How deep anything still is, in heights: [what is held, arms]. */
  left(T: number, ground: number | null): [number, number] { const S = this.skin; let h = 0, m = 0; S.move(T); this.slab.on = false; for (const i of this.items) if (i.shield && i.size > .05) this.slab.set(i);
    for (const i of this.items) { if (i.size < .05) continue; const b0 = i.side === 'L' ? 1 : 4, hand = 1 << b0 + 2, fore = 1 << b0 + 1; for (const p of i.pts) { a.copy(p).sub(i.at).multiplyScalar(i.size).applyQuaternion(i.q).add(i.pos); const close = i.shield || i.cuff || p.distanceTo(i.at) * i.size < .09 * T; const k = S.deep(a, 0, hand | (close ? fore : 0) | (this.both && i.side === 'R' ? 8 : 0), n); if (k > h) h = k; if (!i.shield) h = max(h, this.slab.deep(a, 0, b)); void ground; } }
    for (const s of ['L', 'R'] as const) for (const i of this.own[s]) { a.fromArray(S.p, i * 3); m = max(m, S.deep(a, 0, s === 'L' ? 0b1110 : 0b1110000, n)); } return [h / T, m / T]; }
  /** ground: the height of the floor, or null in the air. hand: how a thing sits in a hand, both ways. */
  tick(T: number, ground: number | null, facing: THREE.Quaternion, seat: (i: Item, back: boolean) => void, second: () => boolean) {
    const S = this.skin; this.list = [...this.items].sort((p, q) => +q.shield - +p.shield); this.root.copy(facing); S.move(T); this.keep(); if (this.search) { this.seek(T, ground, seat, second); return; }
    this.put(this.v, T, seat, second);
  }
  private fine = 0;
}
