// What each seat holds down. Every device ends up as the same thing: a direction in the world and a set of buttons.
import { B, type Input } from '../src/sim/sim';
export type Device = 'keys' | 'keys2' | 'pad0' | 'pad1' | 'pad2' | 'pad3';
const down = new Set<string>(), hits = new Set<string>();
/** Something was pressed since the last look. */
export const tapped = () => hits.size > 0;
addEventListener('keydown', (e) => { if (/^(Space|Tab|Arrow|Slash|Quote)/.test(e.code) && !(e.target instanceof HTMLSelectElement) && document.body.dataset.play) e.preventDefault(); if (!e.repeat) { down.add(e.code); hits.add(e.code); } });
addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', () => down.clear());
addEventListener('mousedown', (e) => { if ((e.target as HTMLElement).closest?.('button,select,a')) return; down.add('Mouse' + e.button); hits.add('Mouse' + e.button); }); addEventListener('mouseup', (e) => down.delete('Mouse' + e.button)); addEventListener('contextmenu', (e) => { if (document.body.dataset.play) e.preventDefault(); });
const KEYS: Record<'keys' | 'keys2', { move: string[]; b: [number, string[]][] }> = {
  keys: { move: ['KeyW', 'KeyS', 'KeyA', 'KeyD'], b: [[B.light, ['Mouse0', 'KeyJ']], [B.heavy, ['Mouse2', 'KeyK']], [B.jump, ['Space']], [B.dash, ['ShiftLeft', 'KeyL']], [B.aegis, ['KeyF']], [B.m1, ['KeyQ']], [B.m2, ['KeyE']], [B.m3, ['KeyR']], [B.wrath, ['KeyV']], [B.swap, ['Tab']]] },
  keys2: { move: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], b: [[B.light, ['Numpad1']], [B.heavy, ['Numpad2']], [B.jump, ['Numpad0']], [B.dash, ['Numpad3', 'NumpadDecimal']], [B.aegis, ['NumpadEnter']], [B.m1, ['Numpad4']], [B.m2, ['Numpad5']], [B.m3, ['Numpad6']], [B.wrath, ['Numpad8', 'NumpadAdd']], [B.swap, ['Numpad7']]] },
};
export const pads = () => [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected);
/** yaw: which way the camera looks, so that up on the stick is always away from you. A key tapped between two frames still counts. */
export function read(d: Device, yaw: number): Input {
  let sx = 0, sy = 0, b = 0;
  if (d === 'keys' || d === 'keys2') { const k = KEYS[d], on = (c: string) => down.has(c) || hits.has(c); sy = (on(k.move[0]) ? 1 : 0) - (on(k.move[1]) ? 1 : 0); sx = (on(k.move[3]) ? 1 : 0) - (on(k.move[2]) ? 1 : 0); for (const [bit, c] of k.b) if (c.some(on)) b |= bit; }
  else { const p = navigator.getGamepads()[+d[3]]; if (p) { sx = p.axes[0] ?? 0; sy = -(p.axes[1] ?? 0); const on = (i: number) => !!p.buttons[i]?.pressed; if (on(14)) sx = -1; if (on(15)) sx = 1; if (on(12)) sy = 1; if (on(13)) sy = -1;
    // RB held turns X, Y and B into the three Miracles
    if (on(5)) { if (on(2)) b |= B.m1; if (on(3)) b |= B.m2; if (on(1)) b |= B.m3; } else { if (on(2)) b |= B.light; if (on(3)) b |= B.heavy; if (on(1)) b |= B.dash; } if (on(0)) b |= B.jump; if (on(4)) b |= B.aegis; if (on(7)) b |= B.wrath; if (on(6) || Math.abs(p.axes[2] ?? 0) > .7) b |= B.swap; } }
  const m = Math.hypot(sx, sy); if (m < .25) return { x: 0, z: 0, b }; const k = Math.min(1, m) / m; sx *= k; sy *= k; const s = Math.sin(yaw), c = Math.cos(yaw), q = (n: number) => Math.round(n * 127) / 127; return { x: q(sy * s - sx * c), z: q(sy * c + sx * s), b };
}
export const settle = () => hits.clear();
