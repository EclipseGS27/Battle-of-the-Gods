"""One dead legionary for Mars: takes the sculpt out of its A-pose into a shield wall stance, gives it a scutum and a pilum, and writes client/public/models/Legionary.glb.
python3 tools/sculpt/legionary.py SCULPT.glb   (the sculpt: Meshy, from art/gods/LEGIONARY-FRONT.webp, 6,000 triangles)"""
import sys, io, json, struct, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glbio import mesh, img
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../client/public/models/Legionary.glb'); H = 1.92
j, B, A, F = mesh(sys.argv[1]); P = A['POSITION'].astype(float); P *= 1 / np.ptp(P[:, 1]); P[:, 1] -= P[:, 1].min(); UV = A['TEXCOORD_0'] % 1
un = lambda v: np.array(v, float) / np.linalg.norm(v)
J = {'hip': (0, .47, 0), 'neck': (0, .80, 0)}
for s, m in (('L', 1), ('R', -1)): J |= {s + 'sh': (.10 * m, .735, -.01), s + 'el': (.178 * m, .635, 0), s + 'wr': (.25 * m, .545, .03), s + 'ti': (.30 * m, .46, .06), s + 'hi': (.05 * m, .46, 0), s + 'kn': (.08 * m, .29, .01), s + 'an': (.10 * m, .08, -.01), s + 'to': (.12 * m, .02, .06)}
J = {k: np.array(v, float) for k, v in J.items()}
SEG = [('body', 'hip', 'neck', .055)] + [(s + n, s + a, s + b, r) for s in 'LR' for n, a, b, r in (('ua', 'sh', 'el', 0), ('fa', 'el', 'wr', 0), ('ha', 'wr', 'ti', 0), ('th', 'hi', 'kn', 0), ('ca', 'kn', 'an', 0), ('fo', 'an', 'to', 0))]
D = []
for n, a, b, r in SEG: a, b = J[a], J[b]; u = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); D.append(np.maximum(np.linalg.norm(P - a - u[:, None] * (b - a), axis=1) - r, 1e-3))
D = np.array(D).T; W = 1 / D ** 5; ix = {s[0]: i for i, s in enumerate(SEG)}
for i, s in enumerate(SEG): # the kilt and the cloak stay with the body, no arm reaches across, no leg takes the other's cloth
    if s[0][0] in 'LR': W[:, i] *= np.clip(P[:, 0] * (1 if s[0][0] == 'L' else -1) / .03 + .5, 0, 1)
    if s[0][1:] in ('th', 'ca', 'fo'): W[:, i] *= np.clip((.40 - P[:, 1]) / .07, .0, 1) if s[0][1:] == 'th' else np.clip((.33 - P[:, 1]) / .05, 0, 1)
    if s[0][1:] in ('ua', 'fa', 'ha'): W[:, i] *= np.clip((np.abs(P[:, 0]) - .085) / .03, 0, 1)
W /= W.sum(1, keepdims=True)
def turn(a, b): a, b = un(a), un(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
lean = np.radians(9); RB = np.array([[1, 0, 0], [0, np.cos(lean), -np.sin(lean)], [0, np.sin(lean), np.cos(lean)]]); T = {'body': (RB, J['hip'] - RB @ J['hip'])}; put = lambda t, p: t[0] @ p + t[1]; N = {}
GO = {'Lua': (.30, -.62, .62), 'Lfa': (-.55, .10, .85), 'Lha': (-.6, .1, .75), 'Rua': (-.42, -.86, .22), 'Rfa': (-.05, .12, 1), 'Rha': (.2, .0, 1), 'Lth': (.12, -.93, .42), 'Lca': (.05, -1, -.10), 'Lfo': (.15, -.4, 1), 'Rth': (-.16, -.96, -.16), 'Rca': (-.05, -.86, -.45), 'Rfo': (-.2, -.7, .8)}
for s in 'LR':
    for chain, top in ((('ua', 'fa', 'ha'), 'sh'), (('th', 'ca', 'fo'), 'hi')):
        at = put(T['body'], J[s + top]) if chain[0] == 'ua' else J[s + top].copy()
        for n in chain:
            _, a, b, _ = SEG[ix[s + n]]; R = turn(J[b] - J[a], GO[s + n]); S = .62 if n == 'ha' else 1; T[s + n] = (R * S, at - S * R @ J[a]); N[s + a[1:]] = at; at = at + R @ (J[b] - J[a])
Q = sum(W[:, i:i + 1] * (P @ T[s[0]][0].T + T[s[0]][1]) for i, s in enumerate(SEG)); low = Q[:, 1].min(); Q[:, 1] -= low; Q *= H
arm = W[:, [ix['Rua'], ix['Rfa'], ix['Rha']]].sum(1); hold = lambda n: (put(T['R' + n if n == 'fa' else n], J['Rwr']) - [0, low, 0]) * H
hand = (put(T['Rha'], J['Rwr'] * .4 + J['Rti'] * .6) - [0, low, 0]) * H; grip = (put(T['Lha'], J['Lwr'] * .5 + J['Lti'] * .5) - [0, low, 0]) * H; sh = (put(T['body'], J['Rsh']) - [0, low, 0]) * H
# ---- paint box: the sculpt's own picture, and under it a strip of plain colours for what is added
S = 512; im = Image.new('RGB', (S, S + 32)); im.paste(img(j, B).resize((S, S), Image.LANCZOS)); C = ['#8c1626', '#c79a3c', '#6d6a70', '#4a2c1c', '#b9b7bd', '#5a0d18']
for i, c in enumerate(C): im.paste(Image.new('RGB', (32, 32), c), (i * 32, S))
swatch = lambda i: ((i * 32 + 16) / S, (S + 16) / (S + 32)); UV = UV * [1, S / (S + 32)]
V, U, X, I = [Q], [UV], [np.c_[np.full(len(Q), sh[1]), np.full(len(Q), sh[2]), np.where(arm > .04, 9 + .98 * (1 - arm), 0)]], [F]; n = len(Q)
def add(v, f, c, swing=False):
    global n; v = np.array(v, float); V.append(v); U.append(np.tile(swatch(c), (len(v), 1))); X.append(np.tile([sh[1], sh[2], 9.] if swing else [0, 0, 0.], (len(v), 1))); I.append(np.array(f, int) + n); n += len(v)
def grid(fn, nu, nv, c, flip=False, swing=False): v = [fn(a / nu, b / nv) for a in range(nu + 1) for b in range(nv + 1)]; f = []; [f.extend([(p, p + 1, p + nv + 1), (p + 1, p + nv + 2, p + nv + 1)]) for a in range(nu) for b in range(nv) for p in [a * (nv + 1) + b]]; add(v, [t[::-1] for t in f] if flip else f, c, swing)
# ---- scutum: a tall curved board, brass rim, spine and boss
w, h, cz = .31, .50, grip[2] + .10; cx, cy = grip[0] - .02, max(grip[1] - .10, h + .1)
def board(u, v, z=0., k=1.): a = (u * 2 - 1) * 1.0; return (cx + np.sin(a) / np.sin(1.) * w * k, cy + (v * 2 - 1) * h * k, cz + z - (1 - np.cos(a)) * .30)
grid(lambda u, v: board(u, v, -.02), 8, 1, 3); grid(lambda u, v: board(u, v, .015), 8, 1, 0, True)
for v0, v1 in ((0, .045), (.955, 1)): grid(lambda u, v: board(u, v0 + (v1 - v0) * v, .03, 1.02), 8, 1, 1, True)
for u0, u1 in ((0, .06), (.94, 1), (.465, .535)): grid(lambda u, v: board(u0 + (u1 - u0) * u, v, .03, 1.015), 1, 1, 1, True)
for s in (1, -1): # wings of the thunderbolt
    for t in (.72, .28): b = [board(.5 + s * .06, t - .05, .035), board(.5 + s * .06, t + .05, .035), board(.5 + s * .36, t + (.12 if t > .5 else -.12), .035), board(.5 + s * .22, t, .035)]; add(b, [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)], 1)
def ball(c, r, col, k=.7): grid(lambda u, v: (c[0] + r * np.sin(u * np.pi) * np.cos(v * 2 * np.pi), c[1] + r * np.cos(u * np.pi), c[2] + r * k * np.sin(u * np.pi) * np.sin(v * 2 * np.pi)), 5, 9, col, True)
ball((cx, cy, cz + .03), .10, 1)
# ---- pilum: shaft, long iron neck, point; upright in the fist, it comes down with the arm
def rod(p0, p1, r0, r1, c): e = p1 - p0; a = un(np.cross(e, [1, 0, .3])); b = un(np.cross(e, a)); grid(lambda u, v: p0 + e * u + (a * np.cos(v * 2 * np.pi) + b * np.sin(v * 2 * np.pi)) * (r0 + (r1 - r0) * u), 1, 6, c, False, True)
up = un([0, 1, .06]); at = lambda t: hand + up * t
for t0, t1, r0, r1, c in ((-.98, .62, .017, .017, 3), (.60, .74, .032, .028, 1), (.72, 1.16, .013, .011, 2), (1.10, 1.18, .012, .040, 4), (1.18, 1.38, .040, .001, 4)): rod(at(t0), at(t1), r0, r1, c)
V, U, X, I = np.vstack(V), np.vstack(U), np.vstack(X), np.vstack(I)
key = np.unique(np.round(V * 4e3).astype(int), axis=0, return_inverse=True)[1].ravel(); c = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); nn = np.zeros((key.max() + 1, 3)); [np.add.at(nn, key[I[:, k]], c) for k in range(3)]; NN = nn[key]; NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9
blob = bytearray(); bv, ac = [], []
def put_(a, typ, ct):
    while len(blob) % 4: blob.append(0)
    bv.append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)); blob.extend(a.tobytes()); x = dict(bufferView=len(bv) - 1, componentType=ct, count=len(a), type=typ)
    if typ == 'VEC3': x |= dict(min=a.min(0).tolist(), max=a.max(0).tolist())
    ac.append(x); return len(ac) - 1
fl = np.float32; at_ = dict(POSITION=put_(V.astype(fl), 'VEC3', 5126), NORMAL=put_(NN.astype(fl), 'VEC3', 5126), TEXCOORD_0=put_(U.astype(fl), 'VEC2', 5126), _SWING=put_(X.astype(fl), 'VEC3', 5126)); fi = put_(I.astype(np.uint16).reshape(-1), 'SCALAR', 5123)
o = io.BytesIO(); im.save(o, 'WEBP', quality=88, method=6)
while len(blob) % 4: blob.append(0)
bv.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(o.getvalue()))); blob.extend(o.getvalue())
while len(blob) % 4: blob.append(0)
J_ = dict(asset=dict(version='2.0', generator='Battle of the Gods'), extensionsUsed=['EXT_texture_webp'], extensionsRequired=['EXT_texture_webp'], scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='Legionary', mesh=0)], meshes=[dict(primitives=[dict(attributes=at_, indices=fi, material=0)])], materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0))], textures=[dict(extensions=dict(EXT_texture_webp=dict(source=0)))], images=[dict(mimeType='image/webp', bufferView=len(bv) - 1)], accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(blob))])
t = json.dumps(J_, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob)); print(len(I), 'triangles', os.path.getsize(OUT), V.min(0).round(2), V.max(0).round(2))
