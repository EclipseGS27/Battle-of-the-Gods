// The whole game on one page: choose, fight, again.
import * as THREE from 'three';
import { GODS, type GodId } from '../src/sim/data';
import { Bot, type Level } from '../src/sim/bot';
import { B, Fight, type Input, type Mode } from '../src/sim/sim';
import { KEYS } from './learn'; import { load } from './body'; import { Hud } from './hud'; import { SEAT, Stage } from './stage'; import { pads, read, settle, tapped, type Device } from './input'; import { music, mute, play, sound, wake } from './audio';

const $ = (id: string) => document.getElementById(id)!, IDS = Object.keys(GODS) as GodId[]; type Who = Device | Level | 'off' | 'still';
const seats: { god: GodId; who: Who }[] = [{ god: 'Cthulhu', who: 'keys' }, { god: 'Nyarlathotep', who: 'normal' }, { god: 'Hastur', who: 'off' }, { god: 'Ithaqua', who: 'off' }]; let mode: Mode = 'duel';
const NAMES: Record<Who, string> = { keys: 'Keyboard and mouse', keys2: 'Arrows and number pad', pad0: 'Controller 1', pad1: 'Controller 2', pad2: 'Controller 3', pad3: 'Controller 4', easy: 'Computer, easy', normal: 'Computer, normal', hard: 'Computer, hard', still: 'Training dummy', off: 'Empty' };
const human = (w: Who): w is Device => w.startsWith('keys') || w.startsWith('pad');
const HOW: [string, string][] = [['WASD, arrows or stick', 'Move'], ['Left click or X', 'Light: keep tapping for your string'], ['Right click or Y', 'Heavy: after a hit it launches. Hold it for a Smite'], ['Space or A', 'Jump: after a launch, follow them up'], ['Shift or B', 'Dash. When you are hit: Blink out, behind them'], ['F or LB', 'Aegis: tap as a Heavy glints'], ['Q, E, R or RB with X, Y, B', 'Three Miracles'], ['V or RT', 'Wrath, when your worship is full'], ['Tab or LT', 'Change target. Esc for the menu']];
const canvas = $('c') as HTMLCanvasElement, gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; let ratio = Math.min(devicePixelRatio, 1.5);
let stage: Stage | null = null, fight: Fight | null = null, hud: Hud | null = null, bots: (Bot | null)[] = [], done = 0, paused = false;
const size = () => { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); stage?.size(innerWidth, innerHeight); }; addEventListener('resize', size); size();

function menu() {
  const m = $('menu'); m.hidden = false; delete document.body.dataset.play; const most = mode === 'war' ? 4 : 2; if (mode === 'war' && seats.filter((s) => s.who !== 'off').length < 3) { seats[2].who = 'normal'; seats[3].who = 'normal'; }
  m.innerHTML = `<header><h1>The Battle of the Gods<small>First trial: the Great Old Ones</small></h1><div class="modes" role="group" aria-label="Mode">${([['duel', 'Duel', 'One on one, first to two'], ['war', 'War', 'Up to four, most souls in 4 minutes'], ['practice', 'Practice', 'Learn a god, step by step']] as const).map(([k, a, b]) => `<button data-mode="${k}" aria-pressed="${mode === k}"><b>${a}</b><span>${b}</span></button>`).join('')}</div></header>
    <section class="seats">${seats.map((s, i) => { const g = GODS[s.god], off = i >= most || s.who === 'off'; return `<div class="seat${off ? ' off' : ''}" style="--c:${g.color};--p:${SEAT[i]}"><img src="./models/${s.god}.webp" alt="">${i < most ? `<button class="turn l" data-seat="${i}" data-by="-1" aria-label="Previous god">&lt;</button><button class="turn r" data-seat="${i}" data-by="1" aria-label="Next god">&gt;</button>` : ''}<div class="in"><h2>${g.name}</h2>${i < most ? `<div class="ease">${['', 'Easy to start', 'Takes a few fights', 'Hard to master'][g.ease]}</div>` : ''}<p>${i < most ? `${g.about}<br><b>${g.rule.name}.</b> ${g.rule.about}` : 'Seats three and four open in War.'}</p>${i < most ? `<select data-seat="${i}" aria-label="Who plays seat ${i + 1}">${(Object.keys(NAMES) as Who[]).filter((w) => (w !== 'off' || i > 1) && (w !== 'still' || mode === 'practice')).map((w) => `<option value="${w}"${w === s.who ? ' selected' : ''}>${NAMES[w]}</option>`).join('')}</select>` : ''}</div></div>`; }).join('')}</section>
    <footer><dl class="how">${HOW.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><button class="go" id="go">Fight</button></footer>`;
  m.onclick = (e) => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; wake(); play('select', .5); if (b.dataset.mode) { mode = b.dataset.mode as Mode; if (mode !== 'war') seats.forEach((s, i) => { if (i > 1) s.who = 'off'; }); if (mode === 'practice') seats[1].who = 'still'; else if (seats[1].who === 'still') seats[1].who = 'normal'; menu(); } else if (b.dataset.by) { const s = seats[+b.dataset.seat!]; s.god = IDS[(IDS.indexOf(s.god) + +b.dataset.by + IDS.length) % IDS.length]; menu(); } else if (b.id === 'go') void begin(); };
  m.onchange = (e) => { const x = e.target as HTMLSelectElement, i = +x.dataset.seat!, w = x.value as Who; if (human(w)) seats.forEach((s, j) => { if (j !== i && s.who === w) s.who = seats[i].who === 'off' ? 'normal' : seats[i].who; }); seats[i].who = w; menu(); };
}
async function begin() {
  const go = $('go') as HTMLButtonElement | null; if (go) { go.disabled = true; go.textContent = 'Waking the gods'; } const on = seats.filter((s, i) => s.who !== 'off' && (mode === 'war' || i < 2));
  try { const assets = await Promise.all(on.map((s) => load(s.god))); stage?.dispose(); fight = new Fight(mode, on.map((s) => s.god), (Date.now() & 0xffffff) | 1); const mine = on.flatMap((s, i) => (human(s.who) ? [i] : [])); stage = new Stage(gl, assets, fight, mine); bots = on.map((s, i) => (['easy', 'normal', 'hard'].includes(s.who) ? new Bot(i, s.who as Level, fight!.tick + Date.now() % 9973) : null));
    who = on.map((s) => s.who); hud = new Hud($('hud'), fight, mine, who.map((w) => KEYS[w.startsWith('pad') ? 'pad' : w === 'keys2' ? 'keys2' : 'keys']));
    size(); $('menu').hidden = true; $('over').hidden = true; document.body.dataset.play = '1'; (document.activeElement as HTMLElement | null)?.blur(); paused = false; done = 0; acc = 0; ready = 1.5; music(true); play('horn', .7); settle(); walk = mode === 'practice' ? 0 : stage.enter(); named = -1; if (walk) hud.quiet(true); else call(); }
  catch (e) { console.error(e); if (go) { go.disabled = false; go.textContent = 'Could not load. Try again'; } }
}
const call = () => { ready = 1.5; hud!.quiet(false); hud!.cry(mode === 'duel' ? 'Round 1' : mode === 'war' ? 'War' : 'Practice', '', '#e8c267', 1.4); };
let walk = 0, named = -1, who: Who[] = [], acc = 0, last = performance.now(), ready = 0, slow = 1, slowFor = 0, bad = 0; const inputs: Input[] = [];
function ask(title: string, color: string, first: string, resume: boolean, tip = '') { const o = $('over'); o.hidden = false; delete document.body.dataset.play; o.innerHTML = `<h2 style="text-shadow:0 0 .4em ${color}">${title}</h2>${tip ? `<p>${tip}</p>` : ''}<div class="row"><button class="go" id="a">${first}</button><button class="go two" id="b">Choose gods</button><button class="go two" id="m">${sound.on ? 'Sound off' : 'Sound on'}</button></div>`; $('a').onclick = () => { if (resume) { o.hidden = true; paused = false; document.body.dataset.play = '1'; music(true); } else void begin(); }; $('b').onclick = quit; $('m').onclick = () => { mute(sound.on); $('m').textContent = sound.on ? 'Sound off' : 'Sound on'; }; $('a').focus(); }
function quit() { $('over').hidden = true; $('hud').hidden = true; fight = null; hud = null; music(false); menu(); }
addEventListener('keydown', (e) => { if (e.code !== 'Escape' || !fight || done) return; if (paused) { $('over').hidden = true; paused = false; document.body.dataset.play = '1'; } else { paused = true; music(false); ask('Paused', '#5a6bff', 'Go on', true); } });
addEventListener('gamepadconnected', () => { const i = pads().length - 1; if (!fight && !seats.some((s) => s.who === `pad${i}`)) { const j = seats.findIndex((s, n) => !human(s.who) && (mode === 'war' || n < 2)); if (j >= 0) { seats[j].who = `pad${i}` as Who; menu(); } } });

function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; const s = fight, v = stage, h = hud; if (!s || !v || !h || paused) return;
  // a machine that cannot keep up draws fewer pixels, not fewer frames
  if (dt > 1 / 42) bad++; else bad = Math.max(0, bad - .4); if (bad > 45 && ratio > .7) { ratio = Math.max(.7, ratio * .82); bad = 0; size(); }
  if (walk > 0) { walk -= dt; const on = v.on; if (on >= 0 && on !== named) { named = on; h.name(on); } if (who.some((w) => human(w) && read(w as Device, 0).b) || tapped()) walk = 0; settle(); if (walk <= 0) { v.skip(); call(); } acc = 0; v.frame(dt, 1); h.draw(dt); return; }
  if (ready > 0) { ready -= dt; if (ready <= 0) { h.cry('Fight', '', '#ff5a4d', .8); play('slam', .8, .8); } }
  if (slowFor > 0) { slowFor -= dt; slow = .22; } else slow += (1 - slow) * Math.min(1, dt * 6); acc = Math.min(acc + dt * slow, .1);
  while (acc >= 1 / 60) { acc -= 1 / 60; s.fs.forEach((_, i) => { inputs[i] = ready > 0 || s.over >= 0 ? { x: 0, z: 0, b: 0 } : human(who[i]) ? read(who[i] as Device, v.yaw) : bots[i] ? bots[i]!.think(s) : { x: 0, z: 0, b: h.lesson?.swing ? B.heavy : 0 }; }); settle(); const ev = s.step(inputs); v.step(ev); h.step(ev);
    for (const e of ev) { if (e.k === 'ko' && s.mode !== 'war') slowFor = 1.1; else if (e.k === 'ko') slowFor = .35; else if (e.k === 'parry') slowFor = .14; else if (e.k === 'over') done = 5; } if (s.mode === 'duel' && s.wait === 1) { ready = 1.3; h.cry(s.round >= 2 ? 'Final Round' : 'Round 2', '', '#e8c267', 1.2); } }
  v.frame(dt, acc * 60, slow); h.draw(dt); if (done > 0 && (done -= dt) <= 0) { const f = s.fs[s.over]; done = 0; ask(`${GODS[f.god].name} reigns`, GODS[f.god].color, 'Again', false, h.coach?.tip); }
}
menu(); requestAnimationFrame(frame); for (const g of IDS) void load(g).catch(() => {});
