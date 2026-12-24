"""Turns Meshy clips (rigged .glb, or .bvh from text to motion) into motion any god can wear.

python3 tools/motion/bake.py CLIPS_DIR [--all]

Reads every clip, and writes client/public/motion.bin (numbers) and client/motion.json (where each clip starts).
Without --all only the clips named in client/moves.ts are kept, so the players download no more than the game plays.

A frame, 30 a second: 15 turns (hip, chest, head, then upper arm, forearm, hand, thigh, calf, foot, left before right),
each the turn from a T-pose facing +Z to now, in the world; then hip, left foot and right foot in leg lengths, measured from
the middle between the feet. Facing is taken out: a clip looks the way it hits. Nothing in it belongs to one skeleton.
"""
import json, re, struct, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SRC = {'glb': dict(hip='Hips', neck='Neck', head='Head', L='Left', R='Right', ua='Arm', fa='ForeArm', ha='Hand', th='UpLeg', ca='Leg', fo='Foot'),
       'bvh': dict(hip='Hips', neck='Neck1', head='Head', L='Left', R='Right', ua='Arm', fa='ForeArm', ha='Hand', th='Leg', ca='Shin', fo='Foot')}

def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
def qinv(q): return q * np.array([-1, -1, -1, 1.])
def qrot(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)
def from_matrix(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2; x = np.sqrt(max(0, 1 + m[0, 0] - m[1, 1] - m[2, 2])) / 2
    y = np.sqrt(max(0, 1 - m[0, 0] + m[1, 1] - m[2, 2])) / 2; z = np.sqrt(max(0, 1 - m[0, 0] - m[1, 1] + m[2, 2])) / 2
    q = np.array([np.copysign(x, m[2, 1] - m[1, 2]), np.copysign(y, m[0, 2] - m[2, 0]), np.copysign(z, m[1, 0] - m[0, 1]), w]); return q / np.linalg.norm(q)
def axis(a, deg): h = np.radians(deg) / 2; q = np.zeros(np.shape(h) + (4,)); q[..., 'XYZ'.index(a)] = np.sin(h); q[..., 3] = np.cos(h); return q

def short(x): return x.get('name', '').split(':')[-1]
def read_glb(path):
    """name -> (rest turns, rest places, turns over time, places over time), all in the world, at 30 a second"""
    b = path.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); blob = b[28+n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; assert a['componentType'] == 5126
        return np.frombuffer(blob, np.float32, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c).astype(float)
    N = j['nodes']; up = {c: i for i, x in enumerate(N) for c in x.get('children', [])}; skin = j['skins'][0]; ibm = acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    rest = {}
    for i, m in zip(skin['joints'], ibm): w = np.linalg.inv(m); s = np.linalg.norm(w[:3, 0]); rest[short(N[i])] = (from_matrix(w[:3, :3] / s), w[:3, 3])
    order = []
    def walk(i): order.append(i); [walk(c) for c in N[i].get('children', [])]
    for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r)
    for a in j['animations']:
        ch = {(c['target']['node'], c['target']['path']): a['samplers'][c['sampler']] for c in a['channels']}; end = max(acc(s['input'])[-1, 0] for s in a['samplers']); T = np.arange(0, end + 1e-4, 1 / 30); Q, P, S = {}, {}, {}
        for i in order:
            x = N[i]
            def val(path, d):
                s = ch.get((i, path)); 
                if not s: return np.tile(np.array(x.get(path, d), float), (len(T), 1))
                t, v = acc(s['input'])[:, 0], acc(s['output']); 
                if path == 'rotation':
                    v = v.copy()
                    for k in range(1, len(v)): v[k] *= np.sign(v[k] @ v[k-1]) or 1
                o = np.stack([np.interp(T, t, v[:, c]) for c in range(v.shape[1])], -1); return o / np.linalg.norm(o, axis=-1, keepdims=True) if path == 'rotation' else o
            q, p, s = val('rotation', [0, 0, 0, 1]), val('translation', [0, 0, 0]), val('scale', [1, 1, 1])[:, :1]
            if i in up: u = up[i]; P[i] = P[u] + qrot(Q[u], p * S[u]); Q[i] = qmul(Q[u], q); S[i] = S[u] * s
            else: Q[i], P[i], S[i] = q, p, s
        yield a['name'], rest, {short(N[i]): (Q[i], P[i]) for i in order}

def read_bvh(path):
    lines = path.read_text().split('\n'); J = []; stack = []; k = 0
    while not lines[k].startswith('MOTION'):
        w = lines[k].split()
        if w and w[0] in ('ROOT', 'JOINT'): J.append(dict(name=w[1], up=stack[-1] if stack else -1, ch=[])); cur = len(J) - 1
        elif w and w[0] == 'End': J.append(dict(name='', up=stack[-1], ch=[])); cur = len(J) - 1
        elif w and w[0] == '{': stack.append(cur)
        elif w and w[0] == '}': stack.pop()
        elif w and w[0] == 'OFFSET': J[stack[-1]]['off'] = np.array(w[1:4], float)
        elif w and w[0] == 'CHANNELS': J[stack[-1]]['ch'] = w[2:]
        k += 1
    dt = float(lines[k+2].split()[-1]); M = np.array([l.split() for l in lines[k+3:] if l.strip()], float); assert abs(dt - 1 / 30) < 1e-3, dt
    rest, now, c = {}, [], 0; R = []
    for x in J:
        n = len(M); p = np.tile(x['off'], (n, 1)); q = np.tile([0, 0, 0, 1.], (n, 1))
        for ch in x['ch']:
            if ch.endswith('position'): p[:, 'XYZ'.index(ch[0])] = M[:, c]
            else: q = qmul(q, axis(ch[0], M[:, c]))
            c += 1
        r = x['off'] + (R[x['up']] if x['up'] >= 0 else 0); R.append(r)
        if x['up'] >= 0: Q, P = now[x['up']]; p = P + qrot(Q, p); q = qmul(Q, q)
        now.append((q, p)); rest[x['name']] = (np.array([0, 0, 0, 1.]), r)
    yield path.stem, rest, {x['name']: now[i] for i, x in enumerate(J)}

def wear(kind, rest, now):
    """The 15 turns and 3 places of every frame."""
    n = SRC[kind]; X, Y, Z = np.eye(3); at = lambda k: rest[k][1]; turn = lambda k: qmul(now[k][0], np.tile(qinv(rest[k][0]), (len(now[k][0]), 1)))
    def limb(k, child, d): return qmul(turn(k), np.tile(between(d, at(child) - at(k)), (len(now[k][0]), 1)))
    if __import__('os').environ.get('DBG'): print({k: np.round(rest[k][1], 2).tolist() for k in rest if 'Hand' not in k or k.endswith('Hand')})
    chest = 'Spine2' if kind == 'glb' else 'Chest'; Q = [turn(n['hip']), turn(chest), turn(n['head'])]; arms, legs = [], []
    for s, d in (('L', X), ('R', -X)):
        ua, fa, ha = (n[s] + n[k] for k in ('ua', 'fa', 'ha')); th, ca, fo = (n[s] + n[k] for k in ('th', 'ca', 'fo'))
        arms += [limb(ua, fa, d), limb(fa, ha, d), qmul(turn(ha), np.tile(between(d, at(ha) - at(fa)), (len(now[ha][0]), 1)))]; legs += [limb(th, ca, -Y), limb(ca, fo, -Y), turn(fo)]
    Q = np.stack(Q + arms[:3] + legs[:3] + arms[3:] + legs[3:], 1); lf, rf, hip = (now[k][1].copy() for k in (n['L'] + n['fo'], n['R'] + n['fo'], n['hip'])); leg = at(n['hip'])[1] - at(n['L'] + n['fo'])[1]; low = at(n['L'] + n['fo'])[1]
    hf = qrot(Q[:, 2], np.tile(Z, (len(Q), 1))) + .5 * qrot(Q[:, 1], np.tile(Z, (len(Q), 1))); yaw = np.arctan2(hf[:, 0].mean(), hf[:, 2].mean()); y = axis('Y', -np.degrees(yaw)); Y_ = np.tile(y, (len(Q), 1)) # it looks where it hits
    Q = qmul(np.tile(y, Q.shape[:2] + (1,)), Q); P = np.stack([qrot(Y_, p) for p in (hip, lf, rf)], 1); mid = (P[:, 1] + P[:, 2]) / 2; P[..., 0] -= mid[:, None, 0]; P[..., 2] -= mid[:, None, 2]; P[..., 1] -= low; P /= leg
    return Q, P, mid / leg

def main():
    src = Path(sys.argv[1]); every = '--all' in sys.argv; used = set(re.findall(r"[\"'`]([a-z0-9_]+)[\"'`]", (ROOT / 'client/moves.ts').read_text())) if not every else None; out, index, table = [], {}, []; at = 0; clips = []
    names = json.loads((ROOT / 'tools/motion/library.json').read_text())
    for f in sorted(src.glob('*.glb')):
        ids = json.loads(f.with_suffix('.json').read_text())
        for i, (nm, r, w) in zip(ids, read_glb(f)): clips.append((names.get(str(i), re.sub('[^a-z0-9]+', '_', nm.lower())), 'glb', r, w))
    for f in sorted(src.glob('*.bvh')): clips += [(nm, 'bvh', r, w) for nm, r, w in read_bvh(f)]
    for name, kind, r, w in clips:
        if used is not None and name not in used: continue
        Q, P, mid = wear(kind, r, w); n = len(Q); a = np.concatenate([np.round(Q.reshape(n, 60) * 32767), np.round(np.clip(P.reshape(n, 9), -4, 4) * 8000)], 1).astype('<i2'); out.append(a.tobytes()); index[name] = [at, n]; at += n
        arm = {s: P[:, 0] + .55 * qrot(Q[:, o], np.tile([d, 0, 0], (n, 1))) + .55 * qrot(Q[:, o+1], np.tile([d, 0, 0], (n, 1))) for s, o, d in (('L', 3, 1.), ('R', 9, -1.))}
        sp = {**{s + 'hand': np.linalg.norm(np.diff(v, axis=0), axis=1) * 30 for s, v in arm.items()}, 'Lfoot': np.linalg.norm(np.diff(P[:, 1] - P[:, 0], axis=0), axis=1) * 30, 'Rfoot': np.linalg.norm(np.diff(P[:, 2] - P[:, 0], axis=0), axis=1) * 30}
        k = max(sp, key=lambda s: sp[s].max()); v = np.convolve(sp[k], [.25, .5, .25], 'same'); top = [i for i in range(1, n - 2) if v[i] == v[max(0, i-6):i+7].max() and v[i] > .45 * v.max()]
        table.append(f'{name:16} {n:4} {k:6} ' + ' '.join(f'{i}({v[i]:.1f})' for i in top))
    (ROOT / 'client/public/motion.bin').write_bytes(b''.join(out)); (ROOT / 'client/motion.json').write_text(json.dumps(index, separators=(',', ':'))); print('\n'.join(table)); print(len(index), 'clips', at, 'frames', at * 138 // 1024, 'KB')
main()
