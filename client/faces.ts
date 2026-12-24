// Where the face is in each portrait of public/models, so that every frame shows the face and is filled to its edges.
import type { GodId } from '../src/sim/data';
/** The middle of the face from the left and from the top, and how much of the picture's width the frame shows: all as parts of the picture. */
const FACE: Record<GodId, [number, number, number]> = {
  Cthulhu: [.45, .15, .47], Nyarlathotep: [.585, .2, .56], Hastur: [.46, .175, .52], Ithaqua: [.64, .15, .52], Zeus: [.64, .31, .7], Poseidon: [.4, .31, .74], Mars: [.62, .31, .74], Janus: [.37, .29, .72], Anubis: [.58, .28, .76], Sekhmet: [.61, .31, .74],
};
export const face = (g: GodId) => { const [x, y, w] = FACE[g]; return `<img class="mug" src="./models/${g}.webp" alt="" style="--x:${x * 100}%;--y:${y * 100}%;--w:${1 / w}">`; };
