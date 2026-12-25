// Which key does what. The first key of each action is the one named on screen. Modelled on Naraka: Bladepoint and Sekiro: see docs/CONTROLS.md.
import { B } from '../src/sim/sim';
export type Seat = 'keys' | 'keys2';
export const ACTIONS = [['up', 'Move up'], ['down', 'Move down'], ['left', 'Move left'], ['right', 'Move right'], ['light', 'Light'], ['heavy', 'Heavy, hold to charge'], ['jump', 'Jump'], ['dash', 'Dash, or combo breaker when hit'], ['aegis', 'Block'], ['grab', 'Grab, or break free'], ['m1', 'Special 1'], ['m2', 'Special 2'], ['m3', 'Special 3'], ['wrath', 'Super'], ['swap', 'Change target']] as const;
export type Action = (typeof ACTIONS)[number][0]; export type Binds = Record<Action, string[]>;
export const BITS = Object.keys(B) as (keyof typeof B)[], SLOTS = 3;
/** Left hand and mouse first, then the right hand alone on the letters, then the spare buttons of a mouse. */
export const DEFAULTS: Record<Seat, Binds> = {
  keys: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], light: ['Mouse0', 'KeyJ'], heavy: ['Mouse2', 'KeyK'], jump: ['Space'], dash: ['ShiftLeft', 'KeyL', 'Mouse3'], aegis: ['KeyF', 'KeyH', 'Mouse4'], m1: ['KeyQ', 'KeyU'], m2: ['KeyE', 'KeyI'], m3: ['KeyR', 'KeyO'], wrath: ['KeyV', 'KeyP'], grab: ['KeyC', 'KeyN', 'Mouse1'], swap: ['Tab', 'WheelDown', 'WheelUp'] },
  keys2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], light: ['Numpad1'], heavy: ['Numpad2'], jump: ['Numpad0'], dash: ['Numpad3', 'NumpadDecimal'], aegis: ['NumpadEnter'], m1: ['Numpad4'], m2: ['Numpad5'], m3: ['Numpad6'], wrath: ['Numpad8', 'NumpadAdd'], grab: ['Numpad9'], swap: ['Numpad7'] },
};
const copy = (b: Binds) => Object.fromEntries(ACTIONS.map(([a]) => [a, [...b[a]]])) as Binds;
export const binds: Record<Seat, Binds> = { keys: copy(DEFAULTS.keys), keys2: copy(DEFAULTS.keys2) }, mouse = { speed: 1 };
/** Ctrl, Alt and the Windows key belong to the browser: Ctrl and W would close the game. */
export const allowed = (code: string) => !!code && !/^(Control|Alt|Meta|OS|Escape|F\d+$|Unidentified|ContextMenu)/.test(code);
let letters: { get(code: string): string | undefined } | null = null;
const NAMES: Record<string, string> = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse back', Mouse4: 'Mouse forward', WheelDown: 'Wheel down', WheelUp: 'Wheel up', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', NumpadEnter: 'Num Enter', NumpadDecimal: 'Num .', NumpadAdd: 'Num +' };
export const name = (code?: string) => (!code ? 'none' : NAMES[code] ?? (/^Numpad/.test(code) ? 'Num ' + code.slice(6) : letters?.get(code)?.toUpperCase() ?? code.replace(/^(Key|Digit)/, '')));
export interface Keys { light: string; heavy: string; jump: string; dash: string; aegis: string; grab: string; m: string[]; wrath: string; swap: string }
/** What the prompts and lessons call each button. Kept up to date in place. */
export const KEYS: Record<Seat | 'pad', Keys> = { keys: {} as Keys, keys2: {} as Keys, pad: { light: 'X', heavy: 'Y', jump: 'A', dash: 'B', aegis: 'LB', grab: 'LT', m: ['RB X', 'RB Y', 'RB B'], wrath: 'RT', swap: 'R3' } };
/** Both attack buttons of the mouse at once are an Aegis. */
export const both = (b: Binds) => b.light.some((c) => /^Mouse/.test(c)) && b.heavy.some((c) => /^Mouse/.test(c));
export function rename() { for (const s of ['keys', 'keys2'] as const) { const b = binds[s], n = (a: Action) => name(b[a][0]); Object.assign(KEYS[s], { light: n('light'), heavy: n('heavy'), jump: n('jump'), dash: n('dash'), aegis: n('aegis') + (both(b) ? ' or both clicks' : ''), grab: n('grab') + (b.grab.includes('Mouse1') && b.grab[0] !== 'Mouse1' ? ' or middle click' : ''), m: [n('m1'), n('m2'), n('m3')], wrath: n('wrath'), swap: n('swap') }); } }
/** Puts a key in one place, taking it out of wherever else it was, on either half of the keyboard. */
export function bind(s: Seat, a: Action, slot: number, code: string) { for (const t of ['keys', 'keys2'] as const) for (const [x] of ACTIONS) binds[t][x] = binds[t][x].filter((c, i) => c !== code && !(t === s && x === a && i === slot)); binds[s][a].splice(Math.min(slot, binds[s][a].length), 0, code); keep(); }
export function reset(s: Seat) { for (const [a] of ACTIONS) { const back = DEFAULTS[s][a]; for (const t of ['keys', 'keys2'] as const) if (t !== s) for (const [x] of ACTIONS) binds[t][x] = binds[t][x].filter((c) => !back.includes(c)); binds[s][a] = [...back]; } keep(); }
export function keep() { rename(); try { localStorage.setItem('keys', JSON.stringify({ binds, speed: mouse.speed })); } catch { /* a private window forgets */ } }
/** Anything saved that no longer makes sense is ignored. */
export function restore(text: string | null) { try { const x = JSON.parse(text ?? 'null'); if (!x) return; for (const s of ['keys', 'keys2'] as const) for (const [a] of ACTIONS) { const c = x.binds?.[s]?.[a]; if (Array.isArray(c)) binds[s][a] = c.filter((q) => typeof q === 'string' && allowed(q)).slice(0, SLOTS); } // an action newer than the save takes only keys that are still free
    const used = new Set((['keys', 'keys2'] as const).flatMap((s) => ACTIONS.flatMap(([a]) => (Array.isArray(x.binds?.[s]?.[a]) ? binds[s][a] : [])))); for (const s of ['keys', 'keys2'] as const) for (const [a] of ACTIONS) if (!Array.isArray(x.binds?.[s]?.[a])) binds[s][a] = binds[s][a].filter((c) => !used.has(c)); if (x.speed >= 0 && x.speed <= 3) mouse.speed = +x.speed; } catch { /* start from the defaults */ } finally { rename(); } }
rename();
if (typeof localStorage !== 'undefined' && typeof document !== 'undefined') { try { restore(localStorage.getItem('keys')); } catch { /* not allowed here */ } (navigator as unknown as { keyboard?: { getLayoutMap?(): Promise<typeof letters> } }).keyboard?.getLayoutMap?.().then((m) => { letters = m; rename(); }).catch(() => {}); }
