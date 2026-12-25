// What a player can set for themselves, kept in the browser, and the page where it is set. Opened from the menu, from a pause and from an online fight.
import { keep as keepMouse, mouse } from './binds';
import { play, preview, volume, wake } from './audio';
import { prefs, save, usual } from './prefs';

type Slide = 'master' | 'effects' | 'music' | 'shake' | 'flash';
const SLIDES: [Slide, string, string][] = [['master', 'Master volume', 'Everything you hear'], ['effects', 'Sound effects', 'Hits, specials and menu clicks'], ['music', 'Music', 'The song during a fight'], ['shake', 'Camera shake', 'How hard the camera shakes on a hit'], ['flash', 'Screen flashes', 'Bright flashes on heavy hits']];
const QUALITY = [['auto', 'Automatic'], ['high', 'Sharp'], ['low', 'Fast']] as const, CAMERA = [['side', 'From the side'], ['behind', 'Behind your god']] as const, pct = (v: number) => `${Math.round(v * 100)}%`;
let shut: (() => void) | null = null;

/** Draws the page. `keys` opens the page of keys and must come back here; `changed` is told when the picture has to be made again. */
export function settings(o: { keys: (back: () => void) => void; changed: () => void; back: () => void }) {
  const at = document.getElementById('binds')!, q = <T extends HTMLElement>(s: string) => at.querySelector<T>(s)!; at.hidden = false; at.onclick = null;
  const row = (id: string, name: string, about: string, value: number, max: number, text: string) => `<label for="s-${id}"><b>${name}</b><small>${about}</small></label><input id="s-${id}" type="range" min="0" max="${max}" step=".05" value="${value}"><output for="s-${id}">${text}</output>`;
  const draw = () => {
    at.innerHTML = `<div class="sheet prefs"><header><h2>Settings</h2></header><div class="set">${SLIDES.map(([k, n, a]) => row(k, n, a, prefs[k], 1, pct(prefs[k]))).join('')}${row('speed', 'Mouse speed', 'How fast the camera turns with the mouse', mouse.speed, 3, pct(mouse.speed))}
      <span><b>Picture quality</b><small>Fast helps a slow computer</small></span><div class="modes" role="group" aria-label="Picture quality">${QUALITY.map(([k, n]) => `<button data-q="${k}" aria-pressed="${prefs.quality === k}">${n}</button>`).join('')}</div>
      <span><b>Camera</b><small>For one on one fights. Brawl is always seen from behind</small></span><div class="modes" role="group" aria-label="Camera">${CAMERA.map(([k, n]) => `<button data-cam="${k}" aria-pressed="${prefs.camera === k}">${n}</button>`).join('')}</div></div>
      <div class="row"><button class="go" id="s-done">Done</button><button class="go two" id="s-keys">Change keys</button>${document.fullscreenEnabled ? `<button class="go two" id="s-full">${document.fullscreenElement ? 'Leave full screen' : 'Full screen'}</button>` : ''}<button class="go two" id="s-usual">Reset settings</button></div></div>`;
    for (const [k] of SLIDES) { const r = q<HTMLInputElement>(`#s-${k}`), out = r.nextElementSibling!; r.oninput = () => { wake(); prefs[k] = +r.value; out.textContent = pct(prefs[k]); volume(); save(); if (k === 'music' || k === 'master') preview(true); }; r.onchange = () => { if (k === 'effects' || k === 'master') play('fist', .8); }; }
    const r = q<HTMLInputElement>('#s-speed'); r.oninput = () => { mouse.speed = +r.value; r.nextElementSibling!.textContent = pct(mouse.speed); keepMouse(); };
    at.querySelectorAll<HTMLElement>('[data-q]').forEach((b) => { b.onclick = () => { prefs.quality = b.dataset.q as typeof prefs.quality; save(); o.changed(); draw(); q(`[data-q=${prefs.quality}]`).focus(); }; });
    at.querySelectorAll<HTMLElement>('[data-cam]').forEach((b) => { b.onclick = () => { prefs.camera = b.dataset.cam as typeof prefs.camera; save(); draw(); q(`[data-cam=${prefs.camera}]`).focus(); }; });
    q('#s-done').onclick = close; q('#s-keys').onclick = () => { shut = null; preview(false); o.keys(() => settings(o)); };
    const f = at.querySelector<HTMLElement>('#s-full'); if (f) f.onclick = () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => { if (shut) { draw(); q('#s-full').focus(); } }).catch(() => {}); };
    q('#s-usual').onclick = () => { Object.assign(prefs, usual); mouse.speed = 1; save(); keepMouse(); volume(); o.changed(); draw(); q('#s-usual').focus(); };
  };
  const close = () => { shut = null; preview(false); at.hidden = true; o.back(); };
  shut = close; draw(); q('#s-done').focus();
}
// Esc closes this page and nothing behind it
if (typeof document !== 'undefined') addEventListener('keydown', (e) => { if (e.code === 'Escape' && shut) { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);
