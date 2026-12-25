// Other colours for every god, earned by playing: the second by finishing the ten combo trials, the third by finishing Arcade. They change nothing in a fight.
// A skin repaints the god's own picture once, when it is loaded. After changing one, make its menu picture again: node tools/heroes.mjs dir Zeus-1 Zeus-2, then python3 tools/heroes.py dir.
import * as THREE from 'three';
import { GODS, type GodId } from '../src/sim/data';
import { cleared } from './arcade'; import { TRIALS } from '../src/sim/trials';

/** One paint: every colour with a hue between these two (degrees, may pass 360), a saturation and a lightness between these, becomes this. s and l: added to a multiple of what it was. */
interface Paint { hue: [number, number]; sat: [number, number]; light: [number, number]; to: { h?: number; s?: [number, number]; l?: [number, number] } }
interface Skin { name: string; paint?: Paint[]; /** The three colours the picture is multiplied by, and how much of its own colour it keeps: see GRADE in body.ts. */ grade?: [number, number, number, number]; tint?: string; /** Two colours for its button. */ chip: [string, string] }
const on = (hue: [number, number], sat: [number, number], light: [number, number], h?: number, s?: [number, number], l?: [number, number]): Paint => ({ hue, sat, light, to: { h, s, l } }), ALL: [number, number] = [0, 360], ANY: [number, number] = [0, 1];
export const SKINS: Record<GodId, [Skin, Skin]> = {
  Zeus: [{ name: 'Red robe', chip: ['#a3223a', '#f3efe6'], paint: [on([195, 290], [.04, 1], [.25, .66], 350, [.62, 0], [.8, 0])] }, { name: 'Black hair', chip: ['#efe6cf', '#26242c'], tint: '#ffd76a', paint: [on(ALL, [0, .3], [.74, 1], 240, [.1, 0], [.3, -.1]), on([195, 290], [.03, 1], [.25, .66], 42, [.3, 0], [.62, .5])] }],
  Poseidon: [{ name: 'Red and gold', chip: ['#7a1426', '#f0b43c'], tint: '#ffb84a', paint: [on([215, 275], [.2, 1], [0, .4], 350, [.75, 0], [1.4, .06]), on([160, 200], [.3, 1], [.2, .8], 42, [.85, 0], [1, .06])] }, { name: 'Blue skin', chip: ['#3fa7b8', '#28304f'], paint: [on([8, 32], [.28, 1], [.32, .8], 188, [.5, 0], [.95, 0]), on([0, 40], [.1, 1], [.06, .32], 250, [.35, 0], [1.1, 0])] }],
  Mars: [{ name: 'Blue cape', chip: ['#1f56c4', '#22242c'], tint: '#5a9dff', paint: [on([335, 372], [.45, 1], [.12, .7], 218, [.78, 0], [1.05, .02])] }, { name: 'Black and gold', chip: ['#17161b', '#e0ac3c'], tint: '#ffc64a', paint: [on([335, 372], [.45, 1], [.12, .7], 38, [.78, 0], [.95, 0]), on(ALL, [0, .3], [.2, .7], 250, [.1, 0], [.5, 0])] }],
  Janus: [{ name: 'Green', chip: ['#168a5c', '#f3ecd8'], paint: [on([245, 300], [.25, 1], [.12, .8], 152, [.8, 0], [1.05, 0])] }, { name: 'Reversed', chip: ['#191722', '#e6442e'], paint: [on([245, 300], [.25, 1], [.12, .8], 8, [.85, 0], [1.1, 0]), on([30, 65], [0, 1], [.82, 1], 345, [.55, 0], [.24, 0]), on(ALL, [0, .45], [0, .16], 40, [.14, 0], [-1.2, .86])] }],
  Anubis: [{ name: 'Black and red', chip: ['#24222a', '#c8283a'], tint: '#ff5a4a', paint: [on([15, 75], [0, 1], [.74, 1], 250, [.1, 0], [.26, 0]), on(ALL, [0, .3], [.45, 1], 250, [.1, 0], [.26, 0]), on([195, 250], [.3, 1], [.1, .8], 354, [.78, 0], [1.1, 0])] }, { name: 'Jade', chip: ['#2fa57e', '#efe9da'], tint: '#58e0ac', paint: [on([28, 58], [.35, 1], [.15, .8], 158, [.55, 0], [.95, 0]), on([195, 250], [.3, 1], [.1, .8], 172, [.8, 0], [.8, 0])] }],
  Sekhmet: [{ name: 'White lion', chip: ['#ece6da', '#2f7fd0'], tint: '#7cc4ff', paint: [on([345, 372], [.45, 1], [.12, .6], 208, [.7, 0], [1.15, .04]), on([18, 48], [.2, 1], [.42, .95], 38, [.22, 0], [.35, .6])] }, { name: 'Black panther', chip: ['#25202c', '#e0a52e'], tint: '#ffc04a', paint: [on([345, 372], [.45, 1], [.12, .6], 37, [.8, 0], [1.2, .02]), on([18, 48], [.2, 1], [.42, .95], 262, [.18, 0], [.32, 0])] }],
  Cthulhu: [{ name: 'Red', chip: ['#8e2f2c', '#3a1416'], grade: [.92, .36, .32, .3], tint: '#ff5a3c' }, { name: 'Bone', chip: ['#d8cca8', '#6b5f49'], grade: [1.12, 1, .78, .18], tint: '#ffe2a0' }],
  Nyarlathotep: [{ name: 'Green', chip: ['#4f9a3a', '#e07aa0'], tint: '#8cff5a', paint: [on([190, 300], [.05, 1], [0, 1], 104, [.46, 0], [.72, 0])] }, { name: 'Black and red', chip: ['#25222b', '#d8283c'], tint: '#ff3c4a', paint: [on([190, 300], [.05, 1], [0, 1], 345, [.25, 0], [.42, 0])] }],
  Hastur: [{ name: 'White robe', chip: ['#ece7da', '#8f8a80'], grade: [1.02, 1.02, 1.08, .16], tint: '#fff0c8' }, { name: 'Red robe', chip: ['#9c1f24', '#4a0f14'], paint: [on(ALL, [.1, 1], [0, 1], 356, [.95, .08], [.72, 0])], grade: [.95, .8, .78, 1], tint: '#ff4a3c' }],
  Ithaqua: [{ name: 'Fire', chip: ['#e06a2c', '#5a2418'], paint: [on([170, 280], [.03, 1], [0, 1], 16, [1.3, .22], [.8, 0])], tint: '#ff8a3c' }, { name: 'Night', chip: ['#4a3f86', '#b9a8ff'], paint: [on([170, 280], [.03, 1], [0, 1], 256, [1.1, .14], [.62, 0])], tint: '#a88cff' }],
};
/** What a skin asks for. n: 0 is the god as he comes, 1 the trials, 2 Arcade. */
export const ASKS = ['', 'Finish all ten combo trials with this god', 'Finish Arcade with this god'];
export function owned(g: GodId, n: number) { if (!n) return true; if (n === 2) return cleared(g) !== undefined; try { return (JSON.parse(localStorage.getItem('trials') ?? '{}')[g] ?? []).length >= TRIALS[g].length; } catch { return false; } }
const chosen = (): Partial<Record<GodId, number>> => { try { return JSON.parse(localStorage.getItem('skins') ?? '{}'); } catch { return {}; } };
/** The one this player wears with that god. */
export const worn = (g: GodId) => { const n = chosen()[g] ?? 0; return n === 1 || n === 2 ? (owned(g, n) ? n : 0) : 0; };
export const wear = (g: GodId, n: number) => { try { localStorage.setItem('skins', JSON.stringify({ ...chosen(), [g]: n })); } catch { /* a private window forgets */ } };
export const portrait = (g: GodId, n = 0) => `./hero/${g}${n ? `-${n}` : ''}.webp`;
const mugs = new Map<string, Promise<string>>();
/** The painted face beside the health bar, in the colours of a skin. Made once, in the browser. */
export function mug(g: GodId, n: number): Promise<string> {
  const k = `${g}-${n}`, S = SKINS[g][n - 1]; let p = mugs.get(k); if (p) return p;
  p = (async () => {
    const im = new Image(); im.src = `./models/${g}.webp`; await im.decode(); const c = (S.paint ? repaint(new THREE.Texture(im), S.paint).image : document.createElement('canvas')) as HTMLCanvasElement, x = c.getContext('2d')!; if (!S.paint) { c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0); }
    if (S.grade) { const [r, gr, b, keep] = S.grade, d = x.getImageData(0, 0, c.width, c.height), px = d.data; for (let i = 0; i < px.length; i += 4) { const l = px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; px[i] = (l + (px[i] - l) * keep) * r; px[i + 1] = (l + (px[i + 1] - l) * keep) * gr; px[i + 2] = (l + (px[i + 2] - l) * keep) * b; } x.putImageData(d, 0, 0); }
    return new Promise<string>((ok, no) => c.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : no(new Error('no picture'))), 'image/webp', .9));
  })(); mugs.set(k, p); p.catch(() => mugs.delete(k)); return p;
}
/** The buttons to choose one. */
export const chips = (g: GodId, now = worn(g)) => `<div class="skins" role="group" aria-label="Skin">${[0, 1, 2].map((n) => { const s = n ? SKINS[g][n - 1] : null, ok = owned(g, n), [a, b] = s?.chip ?? [GODS[g].color, '#1a1c28'], name = s?.name ?? 'Usual colors'; return `<button data-skin="${n}" aria-pressed="${n === now}" ${ok ? '' : 'aria-disabled="true"'} title="${ok ? name : `${name}. ${ASKS[n]}`}" aria-label="${ok ? name : `${name}, locked. ${ASKS[n]}`}" style="--a:${a};--b:${b}"></button>`; }).join('')}<span role="status">${now ? SKINS[g][now - 1].name : 'Skin'}</span></div>`;

const hsl = (r: number, g: number, b: number): [number, number, number] => { const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const part = (h: number, s: number, l: number, n: number) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
/** Repaints a picture. Worked out once for 64 steps of each colour, then looked up. */
export function repaint(src: THREE.Texture, paint: Paint[]): THREE.Texture {
  const from = src.image as CanvasImageSource & { width: number; height: number }, c = document.createElement('canvas'); c.width = from.width; c.height = from.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(from, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), px = d.data, N = 64, table = new Uint8Array(N * N * N * 3), done = new Uint8Array(N * N * N), unit = (v: number) => Math.max(0, Math.min(1, v));
  for (let i = 0; i < px.length; i += 4) {
    const k = ((px[i] >> 2) * N + (px[i + 1] >> 2)) * N + (px[i + 2] >> 2);
    if (!done[k]) { const r = (px[i] >> 2) / 63, g = (px[i + 1] >> 2) / 63, b = (px[i + 2] >> 2) / 63, [h, s, l] = hsl(r, g, b), p = paint.find((q) => ((h >= q.hue[0] && h <= q.hue[1]) || h + 360 <= q.hue[1]) && s >= q.sat[0] && s <= q.sat[1] && l >= q.light[0] && l <= q.light[1]); let o = [r, g, b]; if (p) { const H = p.to.h ?? h, S = p.to.s ? unit((p.to.s[1] ? s * p.to.s[0] + p.to.s[1] : p.to.s[0])) : s, L = p.to.l ? unit(l * p.to.l[0] + p.to.l[1]) : l; o = [part(H, S, L, 0), part(H, S, L, 8), part(H, S, L, 4)]; } done[k] = p ? 2 : 1; table[k * 3] = o[0] * 255; table[k * 3 + 1] = o[1] * 255; table[k * 3 + 2] = o[2] * 255; }
    if (done[k] === 2) { px[i] = table[k * 3]; px[i + 1] = table[k * 3 + 1]; px[i + 2] = table[k * 3 + 2]; }
  }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = src.flipY; t.colorSpace = src.colorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT; t.minFilter = src.minFilter; t.magFilter = src.magFilter; t.anisotropy = src.anisotropy; t.channel = src.channel; return t;
}
