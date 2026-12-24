// For the animator, not the player: every pose of a god on one sheet. look.html?god=Hastur&acts=l1,l2,smite
import * as THREE from 'three';
import { GODS, type GodId, type MoveId } from '../src/sim/data';
import { Fight, type Act } from '../src/sim/sim';
import { Body, load } from './body'; import { pose, show } from './poses';
const p = new URLSearchParams(location.search), god = (p.get('god') ?? 'Cthulhu') as GodId, acts = (p.get('acts') ?? 'idle,run,l1,l2,l3,l4').split(',') as (Act | 'run')[], cols = +(p.get('cols') ?? 6), S = +(p.get('size') ?? 210), view = +(p.get('view') ?? 55);
const c = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(cols * S, acts.length * S); r.setScissorTest(true); r.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#6d7484'); const sun = new THREE.DirectionalLight('#fff', 3); sun.position.set(5, 8, 3.5); scene.add(sun, new THREE.HemisphereLight('#cfe', '#223', 1)); const g = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshStandardMaterial({ color: '#454a55' })); g.rotation.x = -Math.PI / 2; scene.add(g);
const cam = new THREE.PerspectiveCamera(22, 1, .1, 100), a = view * Math.PI / 180;
void load(god).then((x) => { const s = new Fight('war', [god, 'Cthulhu']), f = s.fs[0];
  acts.forEach((act, row) => { const scene2 = (act as string) === 'enter' || (act as string) === 'win', m = act === 'run' || act === 'idle' || act === 'guard' || act === 'held' || scene2 ? null : GODS[god].moves[act as MoveId], H = m?.hits?.length ? Math.min(...m.hits.map((h) => h.at)) : m?.cast?.[0]?.at ?? 10, T = m?.total ?? 40, at = scene2 ? ((act as string) === 'enter' ? [10, 34, 56, 76, 96, 112] : [8, 18, 30, 50, 90, 130]) : !m ? [2, 8, 14, 20, 26, 34] : act === 'wrath' || act === 'throw' || act === 'm2' || act === 'm3' ? [0, 1, 2, 3, 4, 5].map((i) => Math.round((i + .5) / 6 * T)) : [Math.round(H * .55), H - 1, H + 1, H + 4, H + 9, T - 4];
    const b = new Body(x, GODS[god].tall, GODS[god].color); scene.add(b.root); f.act = act === 'run' ? 'idle' : act; f.vy = act === 'fly' ? 3 : 0; let run = 0, col = 0;
    for (let t = -20; t <= at[cols - 1]; t++) { const v = act === 'run' ? 7 : 0; run += .16; f.t = t; const q = t < 0 ? pose({ ...f, act: 'idle' }, 0, run, v, 0) : scene2 ? show(god, act as unknown as 'enter', t) : pose(f, t, run, v, 0); b.tick(1 / 60, q, false); if (t !== at[col]) continue;
      const k = act === 'wrath' ? 1.3 : 1; cam.position.set(Math.sin(a) * 9 * k, 2.2, Math.cos(a) * 9 * k); cam.lookAt(0, GODS[god].tall * .5, 0); r.setViewport(col * S, (acts.length - 1 - row) * S, S, S); r.setScissor(col * S, (acts.length - 1 - row) * S, S, S); r.render(scene, cam); col++; }
    scene.remove(b.root); }); document.title = 'done'; });
