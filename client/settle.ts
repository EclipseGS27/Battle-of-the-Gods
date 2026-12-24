// Keeps things apart. After a body is posed, its arms are lifted off its trunk, and what it holds is pushed out of legs, trunk, head, floor and shield;
// the arm then reaches after it, so a hand never leaves what it holds. Runs on every redraw, on whatever pose the moment brings.
import * as THREE from 'three';
import { PART, type Skin } from './hull';
const { max } = Math; const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const n = V(), r = V(), c = V(), a = V(), b = V(), d = V(), e = V(), x = V(), pq = Q(), dq = Q(), UP = new THREE.Vector3(0, 1, 0);
/** How much of the last correction is still there to begin with. */
const HARD = +(new URLSearchParams(location.search).get('hard') ?? 1); const KEEP = .86, FAR = .16, ROUND = 1.05;
export interface Item { o: THREE.Object3D; side: 'L' | 'R'; pts: THREE.Vector3[]; /** Half its size, about its middle. */ half: THREE.Vector3; mid: THREE.Vector3; shield: boolean; /** Worn round the wrist as well: the forearm is inside it. */ cuff: boolean; /** The spot on it that the hand closes round, and where in the world that is. */ at: THREE.Vector3; pos: THREE.Vector3; q: THREE.Quaternion; size: number; reach: number }
/** A shield as something to be kept off: a slab. */
class Slab { pos = V(); q = Q(); inv = Q(); half = V(); mid = V(); on = false;
  set(i: Item) { this.on = true; this.q.copy(i.q); this.inv.copy(i.q).invert(); this.half.copy(i.half).multiplyScalar(i.size); this.mid.copy(i.mid).sub(i.at).multiplyScalar(i.size); this.pos.copy(i.pos); }
  deep(p: THREE.Vector3, room: number, out: THREE.Vector3) { if (!this.on) return 0; x.copy(p).sub(this.pos).applyQuaternion(this.inv).sub(this.mid); const h = this.half; if (Math.abs(x.x) > h.x + room || Math.abs(x.y) > h.y + room || Math.abs(x.z) > h.z + room) return 0; const dx = h.x + room - Math.abs(x.x), dy = h.y + room - Math.abs(x.y), dz = h.z + room - Math.abs(x.z), s = x.z < 0 ? -1 : 1; if (dx < dz && dx < dy) { out.set(x.x < 0 ? -1 : 1, 0, 0).applyQuaternion(this.q); return dx; } if (dy < dz) { out.set(0, x.y < 0 ? -1 : 1, 0).applyQuaternion(this.q); return dy; } out.set(0, 0, s).applyQuaternion(this.q); return dz; } }
interface Touch { r: THREE.Vector3; n: THREE.Vector3; hit: number; own: boolean }
export class Settle {
  private slab = new Slab(); private own: Record<'L' | 'R', number[]> = { L: [], R: [] }; private armed: boolean;
  constructor(private bones: Map<string, THREE.Object3D>, readonly skin: Skin, readonly items: Item[], arms: boolean) { this.armed = items.some((i) => i.side === 'R' && !i.shield && !i.cuff); const h = skin.h; if (arms) for (let i = 0, j = 0; i < h.n; i++) if (h.arm[i] && j++ % 4 === 0) this.own[h.part[i] < 4 ? 'L' : 'R'].push(i); }
  private world(o: THREE.Object3D, w: THREE.Quaternion) { o.parent!.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(w)); o.updateMatrixWorld(true); }
  private turn(o: THREE.Object3D, by: THREE.Quaternion) { const w = o.getWorldQuaternion(Q()); this.world(o, by.clone().multiply(w)); }
  /** Bends an arm so its wrist comes to `to`, elbow towards `hint`. The hand keeps the way it faces. */
  reach(s: string, to: THREE.Vector3, hint?: THREE.Vector3) {
    const ua = this.bones.get(`${s}_Upperarm`), fa = this.bones.get(`${s}_Forearm`), ha = this.bones.get(`${s}_Hand`); if (!ua || !fa || !ha) return; const A = ua.getWorldPosition(V()), E = fa.getWorldPosition(V()), W = ha.getWorldPosition(V()), hq = ha.getWorldQuaternion(Q()), l1 = A.distanceTo(E), l2 = E.distanceTo(W);
    const u = to.clone().sub(A), full = u.length(), dist = Math.min((l1 + l2) * .995, Math.max(Math.abs(l1 - l2) + .02 * l1, full)); u.divideScalar(full || 1); const h = (hint ?? E).clone().sub(A); h.addScaledVector(u, -h.dot(u)); if (h.lengthSq() < 1e-6) h.set(0, -1, 0).addScaledVector(u, u.y); h.normalize();
    const k = (l1 * l1 + dist * dist - l2 * l2) / (2 * dist), y = Math.sqrt(Math.max(0, l1 * l1 - k * k)), E2 = A.clone().addScaledVector(u, k).addScaledVector(h, y); this.turn(ua, Q().setFromUnitVectors(E.sub(A).normalize(), E2.clone().sub(A).normalize()));
    const E3 = fa.getWorldPosition(V()), W3 = ha.getWorldPosition(V()), goal = A.addScaledVector(u, dist); this.turn(fa, Q().setFromUnitVectors(W3.sub(E3).normalize(), goal.sub(E3).normalize())); this.world(ha, hq);
  }
  /** Out of the trunk, the head, the legs and each other with forearms and hands: every spot of their skin is asked. */
  private arms(T: number, last = false) {
    const S = this.skin, was: Record<string, [THREE.Vector3, THREE.Vector3]> = {}, root = this.root;
    if (!last) for (const s of ['L', 'R'] as const) { const fa = this.bones.get(`${s}_Forearm`), ha = this.bones.get(`${s}_Hand`); if (!fa || !ha || !this.own[s].length) continue; const W = ha.getWorldPosition(V()), E = fa.getWorldPosition(V()); was[s] = [W, E]; const g = this.gave[s]; if (g[0].lengthSq() + g[1].lengthSq() > (.002 * T) ** 2) { this.reach(s, g[0].clone().applyQuaternion(root).multiplyScalar(KEEP).add(W), g[1].clone().applyQuaternion(root).multiplyScalar(KEEP).add(E)); S.move(T, s); } }
    for (let k = 0; k < 3 * HARD; k++) { let any = false;
      for (const s of ['L', 'R'] as const) { const fa = this.bones.get(`${s}_Forearm`), ha = this.bones.get(`${s}_Hand`); if (!fa || !ha || !this.own[s].length) continue; const mask = s === 'L' ? 0b1110 : 0b1110000, W = ha.getWorldPosition(V()), E = fa.getWorldPosition(V()), l = E.distanceTo(W); let mW = 0, mE = 0; const dW = V(), dE = V();
        for (const i of this.own[s]) { a.fromArray(S.p, i * 3); const m = S.deep(a, .004 * T, mask, n); if (m < .005 * T) continue; if (S.hit === PART.body && n.y < 0) n.setY(n.y * .3).normalize(); const f = Math.max(0, Math.min(1, r.copy(a).sub(E).dot(c.copy(W).sub(E)) / (l * l))); if (m > mW && f > .3) { mW = m; dW.copy(n); } if (m > mE && f < .5) { mE = m; dE.copy(n); } }
        if (!mW && !mE) continue; any = true; const kept = last && this.items.some((i) => i.side === s && i.size > .05) || (last && s === 'L' && this.both); if (!kept) W.addScaledVector(dW, mW * 1.1); E.addScaledVector(mE > mW * .5 ? dE : dW, max(mE, mW * (kept ? 1 : .4)) * (kept ? 2 : 1.1)); this.reach(s, W, E); S.move(T, s); }
      if (!any) break; }
    if (last) return; pq.copy(root).invert(); for (const s of ['L', 'R'] as const) if (was[s]) { this.gave[s][0].copy(this.bones.get(`${s}_Hand`)!.getWorldPosition(a).sub(was[s][0]).applyQuaternion(pq)); this.gave[s][1].copy(this.bones.get(`${s}_Forearm`)!.getWorldPosition(a).sub(was[s][1]).applyQuaternion(pq)); }
  }
  /** What had to give last time, seen from the body: the next redraw starts from there, so nothing is worked out twice and nothing jitters. */
  private gave: Record<string, [THREE.Vector3, THREE.Vector3]> = { L: [V(), V()], R: [V(), V()] }; private root = Q(); private slid = new Map<Item, { p: THREE.Vector3; q: THREE.Quaternion }>();
  forget() { for (const s of ['L', 'R']) for (const v of this.gave[s]) v.set(0, 0, 0); this.slid.clear(); }
  /** One rigid thing against everything it may not be in. */
  private push(i: Item, T: number, ground: number | null) {
    const S = this.skin, b0 = i.side === 'L' ? 1 : 4, mine = 1 << b0 | 1 << b0 + 1, hand = 1 << b0 + 2, near = hand | mine, mask = i.shield || i.cuff ? hand | 1 << b0 + 1 : hand, room = (i.shield ? .012 : .007) * T, inertia = (i.reach * i.size) ** 2 * .3; if (this.armed && !i.shield && i.side === 'R') { /* the other hand may hold it too */ }
    const skip = this.both ? 1 << 3 : 0, near_ = (p: THREE.Vector3) => { a.copy(p).sub(i.at).multiplyScalar(i.size).applyQuaternion(i.q).add(i.pos); return S.any(a) || (this.slab.on && !i.shield) || (ground !== null && a.y < ground + .1 * T); }, pts = i.pts.filter(near_); for (let k = 0; k < 6; k++) { const hits: Touch[] = []; let deepest: Touch | null = null;
      for (const p of pts) { a.copy(p).sub(i.at).multiplyScalar(i.size).applyQuaternion(i.q).add(i.pos); const d0 = i.shield ? 9 : p.distanceTo(i.at) * i.size, close = d0 < .15 * T; let hit = S.deep(a, room, (close ? near : mask) | (i.side === 'R' ? skip : 0), n), own = hit > 0 && !!(mine >> S.hit & 1); if (!i.shield) { const q = this.slab.deep(a, room, b); if (q > hit) { hit = q; n.copy(b); own = false; } } if (ground !== null && ground + .004 * T - a.y > hit) { hit = ground + .004 * T - a.y; n.copy(UP); own = false; }
        if (hit <= 1e-4 * T) continue; const t = { r: a.clone().sub(i.pos), n: n.clone(), hit, own }; hits.push(t); if (!deepest || hit > deepest.hit) deepest = t; }
      if (!deepest || deepest.hit < .003 * T) break; const move = V(), spin = V(); let m = 0; // a shaft through the middle of a body is pushed from both sides: it leaves by the nearest, and all of it together
      for (const t of hits) { if (t.n.dot(deepest.n) < .1 && t.r.dot(deepest.r) > 0) continue; d.copy(t.r).cross(t.n); const g = (t.own ? 0 : 1) + d.lengthSq() / inertia; if (g < .04) continue; const w = t.hit * t.hit; m += w; if (!t.own) move.addScaledVector(t.n, w * t.hit / g); spin.addScaledVector(d, w * t.hit / g / inertia); }
      if (!m) break; move.multiplyScalar(1.15 / m); spin.multiplyScalar(1.15 / m); i.pos.add(move); const s = spin.length(); if (s > 1e-6) { dq.setFromAxisAngle(e.copy(spin).divideScalar(s), Math.min(.4, s)); i.q.premultiply(dq); } }
  }
  both = false;
  /** ground: the height of the floor, or null in the air. hand: how a thing sits in a hand, both ways. */
  tick(T: number, ground: number | null, facing: THREE.Quaternion, seat: (i: Item, back: boolean) => void, second: () => boolean) {
    const S = this.skin, list = [...this.items].sort((p, q) => +q.shield - +p.shield), back = Q(), raw = new Map<Item, { p: THREE.Vector3; q: THREE.Quaternion }>(); this.root.copy(facing); back.copy(facing).invert(); S.move(T); this.arms(T); this.slab.on = false; this.both = false; if (!list.length) return;
    for (let k = 0; k < 3 * HARD; k++) { let any = false; this.slab.on = false; for (const i of list) { seat(i, false); if (i.size < .05) continue; const p0 = i.pos.clone(), q0 = i.q.clone(); if (!k) { raw.set(i, { p: p0, q: q0 }); const w = this.slid.get(i); if (w) { i.pos.add(a.copy(w.p).multiplyScalar(KEEP).applyQuaternion(facing)); dq.identity().slerp(w.q, KEEP); i.q.premultiply(dq.premultiply(facing).multiply(back)); } } this.push(i, T, ground); if (i.shield) this.slab.set(i); const o = raw.get(i)!; let w = this.slid.get(i); if (!w) this.slid.set(i, w = { p: V(), q: Q() }); w.p.copy(i.pos).sub(o.p).applyQuaternion(back); w.q.copy(back).multiply(i.q).multiply(pq.copy(o.q).invert()).multiply(facing); if (w.p.length() > FAR * T) w.p.setLength(FAR * T); const turned = 2 * Math.acos(Math.min(1, Math.abs(w.q.w))); if (turned > ROUND) w.q.slerp(dq.identity(), 1 - ROUND / turned); if (p0.distanceTo(i.pos) > .0015 * T || q0.angleTo(i.q) > .005) { seat(i, true); any = true; S.move(T, i.side); } } if (!k && second()) { this.both = true; S.move(T, 'L'); any = true; } if (!any) break; }
    this.arms(T, true);
  }
}
