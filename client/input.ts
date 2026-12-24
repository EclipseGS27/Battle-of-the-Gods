// What each seat holds down. Every device ends up as the same thing: a direction in the world and a set of buttons.
import { B, type Input } from '../src/sim/sim';
import { BITS, binds, mouse, type Seat } from './binds';
export type Device = Seat | 'pad0' | 'pad1' | 'pad2' | 'pad3';
const down = new Set<string>(), hits = new Set<string>(), when = new Map<string, number>(), playing = () => !!document.body.dataset.play;
/** Something was pressed since the last look. */
export const tapped = () => hits.size > 0;
/** While a key is being chosen, the next press goes here and nowhere else. */
let ear: ((code: string) => void) | null = null; export const listen = (f: typeof ear) => { ear = f; };
const press = (code: string, e: Event) => { if (ear) { e.preventDefault(); e.stopImmediatePropagation(); const f = ear; ear = null; f(code); return; } down.add(code); hits.add(code); when.set(code, e.timeStamp); };
const button = (e: Event) => !!(e.target as HTMLElement).closest?.('button,select,a,input');
addEventListener('keydown', (e) => { if (ear) return press(e.code, e); if (playing() && !e.ctrlKey && !e.metaKey && !/^(F\d+|Escape)$/.test(e.code)) e.preventDefault(); if (!e.repeat) press(e.code, e); }, true);
addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', () => down.clear());
// the middle button would scroll, and the side buttons would leave the page
addEventListener('mousedown', (e) => { if (ear) return press('Mouse' + e.button, e); if (e.button && (playing() || e.button > 2)) e.preventDefault(); if (!button(e)) press('Mouse' + e.button, e); }, true);
addEventListener('mouseup', (e) => { if (e.button > 2) e.preventDefault(); down.delete('Mouse' + e.button); }); addEventListener('auxclick', (e) => { if (playing() || e.button > 2) e.preventDefault(); }); addEventListener('contextmenu', (e) => { if (playing() || !button(e)) e.preventDefault(); });
let wheel = 0; addEventListener('wheel', (e) => { const now = performance.now(), code = e.deltaY > 0 ? 'WheelDown' : 'WheelUp'; if (!e.deltaY || (!ear && !playing()) || now - wheel < 180) return; wheel = now; press(code, e); down.delete(code); }, { passive: false });

// ---- the mouse looks round, and a flick picks somebody else
let turn = 0, still = 9, sweep = 0, flicked = -999, side = 0;
addEventListener('mousemove', (e) => { if (!playing()) return; const x = Math.max(-300, Math.min(300, e.movementX)); turn = Math.max(-.7, Math.min(.7, turn - x * .0021 * mouse.speed)); if (x) still = 0; sweep += x; const now = performance.now(); if (Math.abs(sweep) > 260 && now - flicked > 450) { side = Math.sign(sweep); flicked = now; sweep = 0; } });
/** How far the mouse has turned the view away from where the camera would look by itself. It stays while the hand moves and for a second after, then comes home. */
export function glance(dt: number) { still += dt; sweep *= Math.exp(-dt * 14); if (still > 1) turn *= Math.exp(-dt * 1.8); return turn; }
/** A quick flick of the mouse, once: -1 left, 1 right. */
export const flick = () => { const s = side; side = 0; return s; };
export const home = () => { turn = sweep = side = 0; };

export const pads = () => [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected);
/** yaw: which way the camera looks, so that up on the stick is always away from you. A key tapped between two frames still counts. */
export function read(d: Device, yaw: number): Input {
  let sx = 0, sy = 0, b = 0;
  if (d === 'keys' || d === 'keys2') {
    const k = binds[d], on = (c: string) => down.has(c) || hits.has(c), late = (c: string[]) => Math.max(0, ...c.filter(on).map((x) => when.get(x) ?? 1));
    // both ways at once: the newer key wins, so turning round never stops you dead
    const way = (a: number, z: number) => (a === z ? 0 : a > z ? 1 : -1); sy = way(late(k.up), late(k.down)); sx = way(late(k.right), late(k.left));
    for (const a of BITS) if (k[a].some(on)) b |= B[a];
    // both attack buttons of the mouse together are an Aegis, as in Naraka
    const m = (c: string[]) => late(c.filter((x) => x.startsWith('Mouse'))), l = m(k.light), h = m(k.heavy); if (l && h && Math.abs(l - h) < 60) b = b & ~(B.light | B.heavy) | B.aegis;
  }
  else { const p = navigator.getGamepads()[+d[3]]; if (p) { sx = p.axes[0] ?? 0; sy = -(p.axes[1] ?? 0); const on = (i: number) => !!p.buttons[i]?.pressed; if (on(14)) sx = -1; if (on(15)) sx = 1; if (on(12)) sy = 1; if (on(13)) sy = -1;
    // RB held turns X, Y and B into the three Miracles
    if (on(5)) { if (on(2)) b |= B.m1; if (on(3)) b |= B.m2; if (on(1)) b |= B.m3; } else { if (on(2)) b |= B.light; if (on(3)) b |= B.heavy; if (on(1)) b |= B.dash; } if (on(0)) b |= B.jump; if (on(4)) b |= B.aegis; if (on(7)) b |= B.wrath; if (on(6)) b |= B.grab; if (on(11) || Math.abs(p.axes[2] ?? 0) > .7) b |= B.swap; } }
  const m = Math.hypot(sx, sy); if (m < .25) return { x: 0, z: 0, b }; const k = Math.min(1, m) / m; sx *= k; sy *= k; const s = Math.sin(yaw), c = Math.cos(yaw), q = (n: number) => Math.round(n * 127) / 127; return { x: q(sy * s - sx * c), z: q(sy * c + sx * s), b };
}
export const settle = () => hits.clear();
