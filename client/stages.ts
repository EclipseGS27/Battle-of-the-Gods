// The places there are to fight in. Add one here and it is in the menu; its picture is public/env/stage-<id>.webp (node tools/film.mjs, see CLAUDE.md).
import { Temple, type Arena } from './arena'; import { Lake } from './lake'; import { Field } from './field'; import { Plaza } from './plaza'; import { Ice } from './ice';
export const STAGES = {
  hand: { name: 'The Fettered Hand', about: 'A god was chained here, and the lake rose over it', make: (): Arena => new Lake() },
  field: { name: 'The Yellow Field', about: 'Grass over a battlefield, under two suns', make: (): Arena => new Field() },
  plaza: { name: 'The Gilded Lie', about: 'The sun never sets here. It was never there', make: (): Arena => new Plaza() },
  ice: { name: 'The Sleepless Ice', about: 'Lamps lit for nobody, and something under the lake', make: (): Arena => new Ice() },
  temple: { name: 'The Drowned Temple', about: 'Black sea, and a monument to each god', make: (): Arena => new Temple() },
};
export type StageId = keyof typeof STAGES;
