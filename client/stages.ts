// The places there are to fight in. Add one here and it is in the menu; its picture is public/env/stage-<id>.webp (node tools/film.mjs, see CLAUDE.md).
import { Temple, type Arena } from './arena'; import { Lake } from './lake'; import { Field } from './field';
export const STAGES = {
  hand: { name: 'The Fettered Hand', about: 'A god was chained here, and the lake rose over it', make: (): Arena => new Lake() },
  field: { name: 'The Yellow Field', about: 'Grass over a battlefield, under two suns', make: (): Arena => new Field() },
  temple: { name: 'The Drowned Temple', about: 'Black sea, and a monument to each god', make: (): Arena => new Temple() },
};
export type StageId = keyof typeof STAGES;
