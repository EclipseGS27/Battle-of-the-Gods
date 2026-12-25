import { describe, expect, it } from 'vitest';
import { GOD_IDS, RULES as R } from '../src/sim/data';
import { prove, TRIALS } from '../src/sim/trials';

describe('combo trials', () => {
  it.each(GOD_IDS)('%s: ten different trials, and every one works on every god, and with every press up to six frames late', (g) => {
    const all = TRIALS[g]; expect(all).toHaveLength(10); expect(new Set(all.map((x) => x.steps.join())).size).toBe(10); const bad: string[] = [];
    all.forEach((x, n) => { for (const v of GOD_IDS) for (const late of [0, 3, 6]) { const r = prove(g, v, x.steps, late); if (!r.ok) bad.push(`${n + 1} ${x.name} on ${v}, ${late} frames late: stops at ${x.steps[r.at]} (${r.at + 1} of ${x.steps.length})`); else if (r.dmg > R.hp / 2 || r.t > 400) bad.push(`${n + 1} ${x.name}: ${r.dmg} damage in ${r.t} frames is too much for the one being hit`); } });
    expect(bad).toEqual([]);
  });
});
