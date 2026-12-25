// The places there are to fight in. Add one here and it is in the menu; its picture is public/env/stage-<id>.webp (node tools/film.mjs, see CLAUDE.md).
import { Temple, type Arena } from './arena'; import { Lake } from './lake'; import { Field } from './field'; import { Plaza } from './plaza'; import { Ice } from './ice';
export const STAGES = {
  hand: { name: 'Stone Hand', about: 'A lake around a giant stone hand', make: (): Arena => new Lake() },
  field: { name: 'Sword Field', about: 'Tall grass and giant swords at night', make: (): Arena => new Field() },
  plaza: { name: 'Golden Plaza', about: 'A city square at sunset', make: (): Arena => new Plaza() },
  ice: { name: 'Frozen Lake', about: 'Ice and lamps at night', make: (): Arena => new Ice() },
  temple: { name: 'Sunken Temple', about: 'A dark temple in the sea', make: (): Arena => new Temple() },
};
export type StageId = keyof typeof STAGES;
