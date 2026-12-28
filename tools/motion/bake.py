"""Turns motion capture (.bvh) into motion any god can wear.

python3 tools/motion/bake.py SOURCES_DIR

SOURCES_DIR holds what docs/CREDITS.md links to, unpacked:
  accad/   Male2_*.bvh       Open Motion Project, ACCAD, The Ohio State University (CC BY 3.0)     named a_...
  cmu/     02_07.bvh, ...    CMU Graphics Lab Motion Capture Database, Bruce Hahne's BVH release   named c_...
  style/   Monk/Monk_FR.bvh  100STYLE, Ian Mason (CC BY 4.0), with its Frame_Cuts.csv              named s_...
Folders may be nested. Reads client/moves.ts for what the game plays, and writes client/public/motion.bin (numbers) and
client/motion.json (for each window: where it starts, how many frames, and the frame of the recording it starts on).

A blow is a window of its recording round the three frames named in moves.ts (wind-up, blow, rest), kept as clip@blow and turned so that
the limb that strikes goes forward. s_X_ID and s_X_FR / FW are loops: the stretch that closes on itself best, with the seam blended;
s_X_FR+c_09_06 is the first one's trunk and arms over the second one's legs.
A frame, 60 a second: 15 turns (hip, chest, head, then upper arm, forearm, hand, thigh, calf, foot, left before right), each the turn
from a T-pose facing +Z to now, in the world; then hip, left foot and right foot in leg lengths. Nothing in it belongs to one skeleton.
"""
import csv, json, re, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
X, Y, Z = np.eye(3)
NAMES = {'a': dict(hip='Hips', chest='Spine1', head='Head', ua='{}Arm', fa='{}ForeArm', ha='{}Hand', th='{}UpLeg', ca='{}Leg', fo='{}Foot'),
         's': dict(hip='Hips', chest='Chest4', head='Head', ua='{}Shoulder', fa='{}Elbow', ha='{}Wrist', th='{}Hip', ca='{}Knee', fo='{}Ankle')}
NAMES['c'] = NAMES['a']
SIDES = ('Left', 'Right')
ORDER = [('hip', ''), ('chest', ''), ('head', '')] + [(j, s) for s in SIDES for j in ('ua', 'fa', 'ha', 'th', 'ca', 'fo')]
LIMB = {'Lh': (3, X, .33, .3), 'Rh': (9, -X, .33, .3), 'Lf': (6, -Y, .5, .5), 'Rf': (12, -Y, .5, .5)}

def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
def qinv(q): return q * np.array([-1, -1, -1, 1.])
def qrot(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
def unit(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def axis(a, deg): h = np.radians(deg) / 2; q = np.zeros(np.shape(h) + (4,)); q[..., 'XYZ'.index(a)] = np.sin(h); q[..., 3] = np.cos(h); return q
def between(a, b): a, b = unit(a), unit(b); return unit(np.append(np.cross(a, b), 1 + a @ b))
def mean(q): return np.linalg.eigh(q.T @ q)[1][:, -1]
def smooth(q):
    """The same turns, never jumping to the other of the two ways of writing them."""
    q = q.copy(); q[1:] *= np.cumprod(np.where(np.sum(q[1:] * q[:-1], -1) < 0, -1, 1), 0)[..., None]; return q
def from_matrix(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2; x = np.sqrt(max(0, 1 + m[0, 0] - m[1, 1] - m[2, 2])) / 2
    y = np.sqrt(max(0, 1 - m[0, 0] + m[1, 1] - m[2, 2])) / 2; z = np.sqrt(max(0, 1 - m[0, 0] - m[1, 1] + m[2, 2])) / 2
    return unit(np.array([np.copysign(x, m[2, 1] - m[1, 2]), np.copysign(y, m[0, 2] - m[2, 0]), np.copysign(z, m[1, 0] - m[0, 1]), w]))

def read(path):
    head, body = path.read_text().split('MOTION', 1); J, stack, cur = [], [], 0
    for line in head.split('\n'):
        w = line.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT', 'End'): J.append(dict(name=w[1] if w[0] != 'End' else '_' + J[stack[-1]]['name'], up=stack[-1] if stack else -1, ch=[])); cur = len(J) - 1
        elif w[0] == '{': stack.append(cur)
        elif w[0] == '}': stack.pop()
        elif w[0] == 'OFFSET': J[stack[-1]]['off'] = np.array(w[1:4], float)
        elif w[0] == 'CHANNELS': J[stack[-1]]['ch'] = w[2:]
    lines = body.strip().split('\n'); n = sum(len(x['ch']) for x in J); M = np.array(' '.join(lines[2:]).split(), float)
    return J, M[:len(M) // n * n].reshape(-1, n), float(lines[1].split()[-1])
def world(J, M):
    """Every joint's turn and place, in the world."""
    n, c, G = len(M), 0, []
    for x in J:
        p = np.tile(x['off'], (n, 1)); q = np.tile([0, 0, 0, 1.], (n, 1))
        for ch in x['ch']:
            if ch.endswith('position'): p[:, 'XYZ'.index(ch[0])] = M[:, c]
            else: q = qmul(q, axis(ch[0], M[:, c]))
            c += 1
        if x['up'] >= 0: a, b = G[x['up']]; p = b + qrot(a, p); q = qmul(a, q)
        G.append((q, p))
    return {x['name']: g[0] for x, g in zip(J, G)}, {x['name']: g[1] for x, g in zip(J, G)}

def rest_t(k, Q, P):
    """How each bone is turned in the skeleton's own T-pose (CMU: its first frame; 100STYLE: no turns at all)."""
    N, C = NAMES[k], {j: qinv(Q[NAMES[k][j]][0]) for j in ('hip', 'chest', 'head')}
    for s, d in zip(SIDES, (X, -X)):
        q = lambda j: qinv(Q[N[j].format(s)][0]); at = lambda j: P[N[j].format(s)][0]
        for a, b, e in (('ua', 'fa', d), ('fa', 'ha', d), ('th', 'ca', -Y), ('ca', 'fo', -Y)): C[a + s] = qmul(q(a), between(e, at(b) - at(a)))
        C['ha' + s] = qmul(q('ha'), between(d, at('ha') - at('fa'))); C['fo' + s] = q('fo')
    return C
def rest_bends(k, files, stand):
    """The same for ACCAD, which comes without a T-pose: trunk, head and feet from him standing still, limbs from the axis his elbows and knees really bend about."""
    N = NAMES[k]; J, M, _ = read(stand); Q, P = world(J, M); side = lambda a: P[N[a].format('Left')] - P[N[a].format('Right')]; v = (side('th') + side('ua')).mean(0)
    y = axis('Y', -np.degrees(np.arctan2(-v[2], v[0]))); still = lambda j: qinv(mean(smooth(qmul(np.tile(y, (len(M), 1)), Q[j])))); C = {j: still(N[j]) for j in ('hip', 'chest', 'head')}; H = {}
    for s in SIDES: C['fo' + s] = still(N['fo'].format(s))
    for f in files:
        J, M, _ = read(f); Q, P = world(J, M[::max(1, len(M) // 300)])
        for s in SIDES:
            for a, b, c in (('ua', 'fa', 'ha'), ('th', 'ca', 'fo')):
                A, B, D = (P[N[z].format(s)] for z in (a, b, c)); bend = np.cross(unit(B - A), unit(D - B)); far = np.linalg.norm(bend, axis=1) > .35
                for z in (a, b): H.setdefault((z, s), []).append(qrot(qinv(Q[N[z].format(s)]), bend)[far])
                if a == 'ua': H.setdefault(('ha', s), []).append(qmul(qinv(Q[N[b].format(s)]), Q[N[c].format(s)]))
    off = {x['name']: x['off'] for x in J}
    def basis(c, h): c = unit(c); h = unit(h - c * (h @ c)); return np.stack([c, h, np.cross(c, h)], 1)
    for s, d in zip(SIDES, (1, -1)):
        for a, b, c, h in (('ua', 'fa', X * d, -Y * d), ('fa', 'ha', X * d, -Y * d), ('th', 'ca', -Y, X), ('ca', 'fo', -Y, X)):
            C[a + s] = from_matrix(basis(off[N[b].format(s)], np.concatenate(H[(a, s)]).mean(0)) @ basis(c, h).T)
        C['ha' + s] = qmul(qinv(mean(np.concatenate(H[('ha', s)]))), C['fa' + s])
    return C

def wear(k, C, Q, P):
    """The 15 turns, and hip, left and right foot in leg lengths, of every frame."""
    N = NAMES[k]; T = np.stack([smooth(qmul(Q[N[j].format(s)], np.tile(C[j + s], (len(Q[N['hip']]), 1)))) for j, s in ORDER], 1)
    g = lambda j, s: P[N[j].format(s)]; leg = np.linalg.norm(g('th', 'Left') - g('ca', 'Left'), axis=1).mean() + np.linalg.norm(g('ca', 'Left') - g('fo', 'Left'), axis=1).mean()
    p = np.stack([(g('th', 'Left') + g('th', 'Right')) / 2, g('fo', 'Left'), g('fo', 'Right')], 1); p[..., 1] -= np.percentile(np.minimum(p[:, 1, 1], p[:, 2, 1]), 3); return T, p / leg
def sixty(T, p, dt):
    """Sixty frames a second: every second one of 120, or a cubic curve through 30."""
    if dt < 1 / 90: s = round(1 / 60 / dt); return T[::s], p[::s]
    if dt < 1 / 50: return T, p
    n = len(T); u = np.arange((n - 1) * 2 + 1) / 2; i = np.minimum(u.astype(int), n - 2)
    def curve(v): w = (u - i).reshape((-1,) + (1,) * (v.ndim - 1)); a, b, c, d = v[np.maximum(i - 1, 0)], v[i], v[i + 1], v[np.minimum(i + 2, n - 1)]; return .5 * (2 * b + (c - a) * w + (2 * a - 5 * b + 4 * c - d) * w * w + (3 * b - a - 3 * c + d) * w ** 3)
    return unit(curve(T)), curve(p)
def turned(T, p, deg): q = axis('Y', -np.asarray(deg, float)); q = np.broadcast_to(q, (len(T), 4))[:, None]; return qmul(np.broadcast_to(q, T.shape), T), qrot(np.broadcast_to(q, p.shape[:2] + (4,)), p)
def low_pass(v, s): r = int(3 * s); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); return np.stack([np.convolve(np.pad(c, r, 'edge'), k, 'valid') for c in v.T], 1)
def limb(T, name, i): o, d, a, b = LIMB[name]; return qrot(T[i, o], a * d) + qrot(T[i, o + 1], b * d)

def strike(T, p, w, b, e, kind):
    """A window round a blow, turned so that it goes forward. The ground follows the feet slowly: a step is a step, and the body still stays with its god."""
    a, z = max(0, w - 12), min(len(T), e + 3); T, p = T[a:z], p[a:z].copy(); i = b - a; hit = limb(T, kind, i) + (0 if kind[1] == 'f' else .28 * qrot(T[i, 0], Y) + .32 * qrot(T[i, 1], Y) + .2 * qrot(T[i, 1], X if kind[0] == 'L' else -X))
    ahead = unit(hit[[0, 2]]) + .35 * unit(qrot(T[i, 2], Z)[[0, 2]]); T, p = turned(T, p, np.degrees(np.arctan2(ahead[0], ahead[1]))) # and a little where he looks
    mid = low_pass((p[:, 1] + p[:, 2]) / 2, 9); p[..., 0] -= mid[:, None, 0]; p[..., 2] -= mid[:, None, 2]; return T, p, a
def loop(T, p, still):
    """The stretch that closes on itself best: one stride of two steps, or some seconds of standing."""
    f = qrot(T[:, 0], np.tile(Z, (len(T), 1))); yaw = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); seam = 45 if still else 8
    if still: h = qrot(T[:, 2], np.tile(Z, (len(T), 1))); g = f + h; T, p = turned(T, p, np.degrees(np.arctan2(g[:, 0].mean(), g[:, 2].mean()))); path = None
    else: yaw = low_pass(yaw[:, None], 25)[:, 0]; step = np.diff(p[:, 0], axis=0, prepend=p[:1, 0]); T, p = turned(T, p - p[:, :1] * [1, 0, 1], np.degrees(yaw)); path = np.cumsum(np.hypot(step[:, 0], step[:, 2]))
    F = np.concatenate([T.reshape(len(T), -1), 2 * p.reshape(len(p), -1)], 1); V = np.diff(F, axis=0); best = (9e9, 0, 0)
    if still: ks = range(260, min(420, len(T) - seam - 5), 4)
    else:
        lo = 26; curve = np.array([np.linalg.norm(F[k:] - F[:-k], axis=1).mean() for k in range(lo, min(116, len(F) - 12))]); k0 = lo + next(i for i in range(1, len(curve) - 1) if curve[i] <= curve[i-1] and curve[i] <= curve[i+1] and curve[i] < curve.min() * 1.25); ks = range(k0 - 3, k0 + 4)
    for k in ks:
        n = len(V) - k
        d = np.linalg.norm(F[k:k + n] - F[:n], axis=1) + 6 * np.linalg.norm(V[k:k + n] - V[:n], axis=1) + (0 if still else 2 * np.abs(yaw[k:k + n] - yaw[:n]))
        i = int(np.argmin(d[seam:])) + seam if n > seam else 0; best = min(best, (float(d[i]), i, k)) if n > seam else best
    err, i, k = best; A, B = T[i:i + k + 1].copy(), p[i:i + k + 1].copy() # the last frames turn into what came before the first
    for j in range(seam):
        u = (j + 1) / seam; u = u * u * (3 - 2 * u); at = k - seam + 1 + j; src = i - seam + 1 + j; s = np.where(np.sum(A[at] * T[src], -1, keepdims=True) < 0, -1, 1); A[at] = unit(A[at] * (1 - u) + T[src] * s * u); B[at] = B[at] * (1 - u) + p[src] * u
    if still: m = (B[:, 1] + B[:, 2]).mean(0) / 2; B[..., 0] -= m[0]; B[..., 2] -= m[2]
    return A, B, err, 0 if still else path[i + k] - path[i]
REACH = 1.12
def onto(top, legs):
    """Somebody's way of carrying himself over the legs of a real run: the same stride, matched foot to foot, so that arms still answer the legs under them. The run is stretched a little, because gods are fast."""
    (A, a), (B, b) = top, legs; n = len(B) - 1; beat = lambda p: np.angle(np.sum((p[:-1, 1, 2] - p[:-1, 2, 2]) * np.exp(-2j * np.pi * np.arange(len(p) - 1) / (len(p) - 1))))
    u = (np.arange(n) / n + (beat(b) - beat(a)) / (2 * np.pi)) % 1 * (len(A) - 1); i = u.astype(int); u = (u - i)[:, None, None]; j = i + 1; s = np.where(np.sum(A[i] * A[j], -1, keepdims=True) < 0, -1, 1)
    up = unit(A[i] * (1 - u) + A[j] * s * u); T, p = B.copy(), b.copy(); own = [1, 2, 3, 4, 5, 9, 10, 11]; T[:n, own] = up[:, own]; T[n] = T[0]; T = np.stack([smooth(T[:, q]) for q in range(15)], 1); p[..., 2] *= REACH; return T, p

def main():
    src = Path(sys.argv[1]); files = {k: {f.stem: f for f in (src / d).rglob('*.bvh')} for k, d in (('a', 'accad'), ('c', 'cmu'), ('s', 'style'))}; text = (ROOT / 'client/moves.ts').read_text()
    blows = sorted({(m[1], int(m[2]), int(m[3]), int(m[4]), m[5]) for m in re.finditer(r"\['([ac]_\w+)', (\d+), (\d+), (\d+), '([LR][hf])'", text)}); loops = sorted(set(re.findall(r"'(s_\w+_(?:ID|F[RW]|S[RW])(?:\+\w+)?)'", text))); cuts = {r['STYLE_NAME']: r for r in csv.DictReader(open(next((src / 'style').rglob('Frame_Cuts.csv'))))}
    accad = files['a']; Ca = rest_bends('a', [accad[k] for k in sorted(accad) if re.match(r'Male2_([EG]\d|C3_)', k)], accad['Male2_A1_Stand']); out, index, at, ready = [], {}, 0, {}
    def load(name):
        if name in ready: return ready[name]
        k, n = name[0], name[2:]; J, M, dt = read(files[k]['Male2_' + n if k == 'a' else n]); C = Ca
        if k == 'c': C = rest_t(k, *world(J, M[:1])); M = M[1:]
        if k == 's': C = rest_t(k, *world(J, M[:1] * 0)); r = cuts[n[:-3]]; M = M[int(r[n[-2:] + '_START']):int(r[n[-2:] + '_STOP'])][:4200]
        ready[name] = sixty(*wear(k, C, *world(J, M)), dt); return ready[name]
    def keep(key, T, p, first):
        nonlocal at
        n = len(T); out.append(np.concatenate([np.round(T.reshape(n, 60) * 32767), np.round(np.clip(p.reshape(n, 9), -4, 4) * 8000)], 1).astype('<i2').tobytes()); index[key] = [at, n, first]; at += n
    for c, w, b, e, kind in blows: keep(f'{c}@{b}', *strike(*load(c), w, b, e, kind))
    for c in loops:
        top, _, legs = c.partition('+'); T, p, err, far = loop(*load(top), top.endswith('ID'))
        if legs: run = loop(*load(legs), False); (T, p), err, far = onto((T, p), run[:2]), run[2], run[3] * REACH
        keep(c, T, p, 0); print(f'{c:24} {len(T) - 1:4} frames, seam {err:.2f}, a stride of {far:.2f} leg lengths')
    (ROOT / 'client/public/motion.bin').write_bytes(b''.join(out)); (ROOT / 'client/motion.json').write_text(json.dumps(index, separators=(',', ':')) + '\n'); print(len(index), 'windows', at, 'frames', at * 138 // 1024, 'KB')
main()
