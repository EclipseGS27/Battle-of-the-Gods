// Recorded sounds only (docs/CREDITS.md says where each came from). A missing file is silently skipped.
let ctx: AudioContext | null = null, out: GainNode | null = null, song: HTMLAudioElement | null = null; const store = new Map<string, Promise<AudioBuffer | null>>(), last = new Map<string, number>();
export const sound = { on: true };
/** Browsers only allow sound after a click or a key. */
export function wake() { if (!ctx) { try { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = .75; const c = ctx.createDynamicsCompressor(); out.connect(c).connect(ctx.destination); } catch { ctx = null; } } void ctx?.resume(); }
const get = (n: string) => { let p = store.get(n); if (!p) { p = fetch(`./sfx/${n}.mp3`).then(async (r) => (r.ok && ctx ? ctx.decodeAudioData(await r.arrayBuffer()) : null)).catch(() => null); store.set(n, p); } return p; };
/** Never the same recording twice in a row, or a combo sounds like a machine. */
const MANY: Record<string, string[]> = { claw: ['claw', 'claw2', 'claw3'], fist: ['fist', 'fist2', 'fist3'], blade: ['blade', 'blade2'] };
export function play(name: string, vol = 1, rate = 1, pan = 0) {
  if (!sound.on || !ctx || !out) return; const many = MANY[name], n = many ? many[Math.floor(Math.random() * many.length)] : name, t = performance.now(); if (t - (last.get(name) ?? -1e9) < 45) return; last.set(name, t);
  void get(n).then((b) => { if (!b || !ctx || !out) return; const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = vol * .6; p.pan.value = Math.max(-.7, Math.min(.7, pan)); s.connect(g).connect(p).connect(out); s.start(); });
}
export function music(on: boolean) { if (!song) { if (!on) return; song = new Audio('./music/battle.mp3'); song.loop = true; song.volume = .22; } if (on && sound.on) void song.play().catch(() => {}); else song.pause(); }
export function mute(v: boolean) { sound.on = !v; if (out) out.gain.value = v ? 0 : .75; music(!v); }
