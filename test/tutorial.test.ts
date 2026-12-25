import { describe, expect, it } from 'vitest';
import { GOD_IDS, GODS, RULES as R, type GodId } from '../src/sim/data';
import { B, Fight, type Input } from '../src/sim/sim';
import { Demo, Run, type Step } from '../src/sim/trials';
import { Lesson } from '../client/learn';

const up = (g: GodId): Step[] => ['l1', 'l2', 'launch', 'jump', ...GODS[g].air] as Step[];
/** What a player would try for each step, by its name. */
function tries(name: string, g: GodId): Step[] | 'block' | 'parry' | 'escape' | 'dash' {
  if (name === 'Block') return 'block'; if (name === 'Perfect block') return 'parry'; if (name === 'Combo breaker') return 'escape'; if (/^Dash after/.test(name)) return ['smite', 'dash']; if (name === 'Dash') return 'dash';
  if (name === 'Light' || (/only/.test(name) && !['Nyarlathotep', 'Zeus', 'Mars', 'Janus', 'Ithaqua'].includes(g))) return GODS[g].string as Step[];
  if (/only/.test(name)) return g === 'Nyarlathotep' ? ['m1'] : g === 'Zeus' ? ['l1', 'm1'] : g === 'Mars' ? ['l1', 'l2', 'l3', 'l4'] : g === 'Janus' ? ['m2'] : up(g);
  if (name === 'Launcher') return ['l1', 'l2', 'launch']; if (name === 'Air combo') return up(g); if (name === 'After the slam') return [...up(g), 'l1']; if (/^Grab|^Throw/.test(name)) return ['throw']; if (name === 'Charged Heavy') return ['smite']; if (/^Super/.test(name)) return ['wrath']; return [`m${name[8]}` as Step];
}
describe('the tutorial', () => {
  it.each(GOD_IDS)('%s: every step can be done, with the dummy it is given', (g) => {
    const s = new Fight('practice', [g, 'Hastur'], 5), l = new Lesson(s, 0), slow: string[] = []; s.drill();
    while (l.task) { const t = l.task, how = tries(t.name, g), from = l.at; if (t.full) s.drill(2.2, 100); let run = new Run(Array.isArray(how) ? how : []), demo = new Demo(run), wait = 0, n = 0; const next = () => { const f = s.fs[0], ready = /only/.test(t.name) && (g === 'Mars' ? f.legion >= 5 : g === 'Nyarlathotep' && f.rule > 0); run = new Run(ready ? (g === 'Mars' ? ['heavy'] : ['l1', 'launch']) : (how as Step[])); demo = new Demo(run); };
      for (; n < 3000 && l.at === from; n++) { const f = s.fs[0], d = s.fs[1], x = d.x - f.x, z = d.z - f.z, far = Math.hypot(x, z); let o: Input = { x: 0, z: 0, b: 0 };
        if (how === 'block') o.b = B.aegis; else if (how === 'parry') { const m = s.move(d); if (m?.hits && d.t >= m.hits[0].at - 6 && d.t < m.hits[0].at - 4) o.b = B.aegis; } else if (how === 'escape') { if (f.combo > 1 && n % 3) o.b = B.dash; } else if (how === 'dash') o = { x: x / far, z: z / far, b: n % 9 < 2 ? B.dash : 0 };
        else { if (run.done || run.lost) { if (++wait > 70 && f.act === 'idle' && f.div > 60) { next(); wait = 0; } } else o = demo.think(s); if (far > 2 && f.act === 'idle' && !/^Special|^Super/.test(t.name)) { o.x = x / far; o.z = z / far; } }
        const ev = s.step([o, l.dummy()]); if (Array.isArray(how)) { run.step(ev, s); if (run.at === 0 && n % 200 === 199) next(); } if (l.step(ev)) l.next(); }
      if (l.at === from) { slow.push(t.name); l.at++; } }
    expect(slow).toEqual([]);
  });
});
