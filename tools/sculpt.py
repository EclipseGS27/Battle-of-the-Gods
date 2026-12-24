"""Makes the things of the open-air stages that are too slow to make while the game loads.
  python3 tools/sculpt.py hand    the giant stone hand of the lake   -> client/public/env/hand.glb
  python3 tools/sculpt.py warden  the hooded statue of the plaza and the ice -> client/public/env/warden.glb
  python3 tools/sculpt.py skies   the clouds -> client/public/env/sky-*.webp
Needs numpy, pillow, scikit-image, scipy and fast-simplification. No photographs and no picture generators: everything here is arithmetic."""
import json, struct, sys
import numpy as np
OUT = 'client/public/env/'

# ---------------------------------------------------------------- the hand
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def capsule(p, a, b, ra, rb, flat=1.):
    a, b = np.array(a, 'f'), np.array(b, 'f'); d = b - a; q = p - a; h = np.clip((q @ d) / (d @ d), 0, 1); r = q - h[..., None] * d; r = r * np.array([1, 1, flat], 'f'); return np.sqrt((r * r).sum(-1)) - (ra + (rb - ra) * h)
def ball(p, c, s):
    s = np.array(s, 'f'); q = (p - np.array(c, 'f')) / s; n = np.sqrt((q * q).sum(-1)); return (n - 1) * s.min()
def value(p, f, seed):
    """Smooth 3D noise, 0 to 1."""
    from scipy.ndimage import map_coordinates
    g = np.random.default_rng(seed).random((32, 32, 32)).astype('f'); return map_coordinates(g, [(p[..., i] * f + 7.3 * i) for i in range(3)], order=1, mode='grid-wrap')

def fingers():
    """Every bone of the hand, in centimetres of a real one: palm towards +z, thumb towards +x."""
    F = []  # knuckle, lengths, thickness, curl of each joint, lean
    F.append(((3.3, 9.6, 0), (4.4, 2.7, 2.3), (1.05, .92, .84, .68), (4, 20, 16), 7))
    F.append(((1.1, 10.2, -.1), (4.9, 3.1, 2.4), (1.08, .95, .86, .7), (9, 14, 12), 1))
    F.append(((-1.1, 9.8, 0), (4.5, 2.9, 2.4), (1.02, .9, .82, .66), (20, 28, 20), -4))
    F.append(((-3.2, 8.7, .2), (3.6, 2.2, 2.0), (.9, .78, .7, .56), (14, 30, 26), -13))
    out = []
    for k, L, r, c, lean in F:
        p = np.array(k, 'd'); a = 0; j = [p.copy()]
        for n in range(3):
            a += np.radians(c[n]); l = np.radians(lean); d = np.array([np.sin(l) * np.cos(a), np.cos(l) * np.cos(a), np.sin(a)]); p = p + d * L[n]; j.append(p.copy())
        out.append((j, r))
    out.append(([np.array(x, 'd') for x in [(2.6, 2.4, .9), (5.3, 5.4, 1.9), (7.1, 8.3, 2.5), (7.7, 10.9, 3.2)]], (1.7, 1.35, 1.12, .82)))
    return out

def hand():
    st = .11; lo, hi = np.array([-7., -5.5, -4.5]), np.array([10.5, 22.5, 9.]); ax = [np.arange(lo[i], hi[i], st, 'f') for i in range(3)]; p = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    d = capsule(p, (0, -7, -.3), (0, 1, -.1), 2.7, 2.35, 1.25); fs = fingers()
    for (j, r), w in zip(fs[:4], (1.5, 1.45, 1.4, 1.35)): d = smin(d, capsule(p, (j[0][0] * .55, 1.2, 0), j[0], 1.75, w, 1.2), .9)
    d = smin(d, ball(p, (2.7, 3.9, 1.15), (2.0, 3.0, 1.6)), .8); d = smin(d, ball(p, (-2.6, 3.9, .9), (1.7, 3.2, 1.45)), .8); d = smin(d, ball(p, (0, 8.9, .75), (4.1, 1.15, 1.15)), .7)
    for n, (j, r) in enumerate(fs):
        f = None
        for i in range(3):
            if n == 3 and i == 2: continue  # the little finger lost its tip long ago
            c = capsule(p, j[i], j[i + 1], r[i], r[i + 1]); f = c if f is None else smin(f, c, .22)
            f = smin(f, ball(p, j[i] + np.array([0, 0, -.25]), (r[i] * 1.12, r[i] * .95, r[i] * 1.05)), .25)
            if i: f = smax(f, -capsule(p, j[i] + np.array([-1.6, 0, r[i] * 1.05]), j[i] + np.array([1.6, 0, r[i] * 1.05]), .17, .17), .15)
            if i < 2 or n != 3:
                m = (j[i] + j[i + 1]) / 2 + np.array([0, 0, .22 * r[i]]); f = smin(f, ball(p, m, (r[i] * .95, np.linalg.norm(j[i + 1] - j[i]) * .4, r[i] * .98)), .3)
        d = smin(d, f, .5 if n < 4 else .9)
    # the lines of the palm
    for a, b in [((-3.9, 7.3, 1.9), (2.2, 8.3, 2.2)), ((-3.4, 5.6, 2.3), (4.2, 7.0, 2.2)), ((.6, 1.2, 2.5), (3.7, 6.7, 2.3))]: d = smax(d, -capsule(p, a, b, .16, .16), .25)
    # and an eye, cut in the middle of it, that never quite shut
    e = p - np.array([-.25, 5.9, 0], 'f'); lens = np.maximum(np.hypot(e[..., 0], e[..., 1] - 1.55), np.hypot(e[..., 0], e[..., 1] + 1.55)) - 2.45; front = p[..., 2] > .4
    d = np.where(front, smax(d, -np.maximum(np.abs(lens) - .13, 1.1 - p[..., 2]), .1), d); iris = np.hypot(e[..., 0], e[..., 1]); d = np.where(front, smax(d, -np.maximum(iris - .52, 1.05 - p[..., 2]), .08), d)
    # weather, chisel marks and cracks
    d += (value(p, .9, 1) - .5) * .34 + (value(p, 2.6, 2) - .5) * .16; crack = np.abs(value(p, .55, 3) - .5) + .35 * np.abs(value(p, 1.7, 4) - .5); d += .3 * np.clip(1 - crack / .045, 0, 1); d += .12 * np.floor(value(p, 1.4, 5) * 4) / 4
    def eye(v): lx = np.maximum(np.hypot(v[:, 0] + .25, v[:, 1] - 7.45), np.hypot(v[:, 0] + .25, v[:, 1] - 4.35)) - 2.45; return np.maximum(((np.hypot(v[:, 0] + .25, v[:, 1] - 5.9) < .5) & (v[:, 2] > .8)), .55 * ((np.abs(lx) < .13) & (v[:, 2] > .8)))
    carve('hand', d, lo, st, 26000, eye)

def carve(name, d, lo, st, faces, lit):
    """From a solid to a mesh. The vertex colours: red, how open each spot is to the sky; green, what glows during a Wrath."""
    from skimage.measure import marching_cubes
    from scipy.ndimage import map_coordinates
    import fast_simplification
    v, f, n, _ = marching_cubes(d, 0, spacing=(st,) * 3); v = v + lo; f = f[:, ::-1]; v, f = fast_simplification.simplify(v.astype('f'), f.astype('i4'), target_count=faces); v = v.astype('d')
    t = v[f]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, f[:, i], fn)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; at = lambda q: map_coordinates(d, ((q - lo) / st).T, order=1, mode='nearest')
    if (at(v + n * .3) - at(v - n * .3)).mean() < 0: f = f[:, ::-1]; n = -n
    ao = np.ones(len(v))
    for s, w in ((.25, .5), (.6, .4), (1.4, .35), (2.6, .3)): ao -= w * np.clip(1 - at(v + n * s) / s, 0, 1)
    e = lit(v).astype('f'); write(OUT + name + '.glb', v, n, np.stack([np.clip(ao, 0, 1), e, 0 * e], 1), f); print(name, len(v), 'points', len(f), 'triangles')

def warden():
    """A robed giant, hooded, leaning on a sword: 20 units tall, facing +z."""
    st = .14; lo, hi = np.array([-5.4, -.6, -4.4]), np.array([5.4, 22.4, 4.8]); p = np.stack(np.meshgrid(*[np.arange(lo[i], hi[i], st, 'f') for i in range(3)], indexing='ij'), -1); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    a = np.arctan2(z, x); low = np.clip(1 - y / 12.5, 0, 1); fold = (.3 * np.sin(a * 13 + .35 * y + 1.6 * value(p, .3, 11)) + .13 * np.sin(a * 29 - .5 * y)) * low
    d = capsule(p, (0, 0, -.2), (0, 11.5, -.1), 3.5, 1.75, 1.18) - fold; d = np.maximum(d, -y - .3); d = smin(d, capsule(p, (0, 10.8, 0), (0, 13.4, 0), 1.9, 2.05, 1.2), .7)
    belt = np.abs(y - 10.6) - .28; d = np.minimum(d, np.maximum(capsule(p, (0, 10, 0), (0, 11.4, 0), 2.12, 2.0, 1.2), belt))
    for s in (-1, 1):
        d = smin(d, capsule(p, (s * 2.2, 13.4, .1), (s * 2.75, 10.9, 1.1), .8, .72), .3); d = smin(d, capsule(p, (s * 2.75, 10.9, 1.1), (s * .75, 11.5, 2.85), .74, .4), .2); d = smin(d, ball(p, (s * .3, 11.5 + .3 * s, 3.0), (.5, .42, .5)), .12)
    # a mantle over the shoulders, its hem hanging in points
    hem = 12.5 + .9 * np.abs(np.sin(a * 4.5)); m = capsule(p, (0, 15.4, 0), (0, 12.6, .1), 1.3, 2.7, 1.3) - .1 * np.sin(a * 18) * np.clip((15 - y) / 3, 0, 1); d = smin(d, np.maximum(m, hem - y), .12)
    # the sword it leans on
    d = np.minimum(d, np.maximum(np.abs(x) + 1.9 * np.abs(z - 3) - .78, np.maximum(-y - .3, y - 9.2))); d = np.minimum(d, capsule(p, (-2.1, 9.05, 3), (2.1, 9.05, 3), .3, .3)); d = np.minimum(d, capsule(p, (0, 9, 3), (0, 11.6, 3), .24, .24)); d = np.minimum(d, ball(p, (0, 11.9, 3), (.5, .5, .4)))
    # hood, and nothing in it but two eyes
    hood = smin(ball(p, (0, 16.7, .2), (1.75, 2.15, 1.85)), capsule(p, (0, 14.9, .1), (0, 13.9, .2), 1.8, 2.4, 1.2), .7); hood = smin(hood, capsule(p, (0, 18.1, -.2), (0, 19.5, -1.1), .9, .15), .6); hood = smax(hood, -ball(p, (0, 16.4, 1.9), (1.12, 1.6, 1.75)), .12); hood = np.minimum(hood, ball(p, (0, 16.3, .3), (.8, 1.2, .8)))
    d = smin(d, hood, .15)
    # rays behind the head: whoever it was, it was prayed to
    for i in range(9): t = np.radians(-80 + 20 * i); L = 4.5 if i % 2 == 0 else 3.5; d = np.minimum(d, capsule(p, (0, 16.8, -1), (np.sin(t) * L, 16.8 + np.cos(t) * L, -1.1), .3, .09))
    r = np.hypot(x, y - 16.8); d = np.minimum(d, np.hypot(r - 2.7, z + 1.05) - .17)
    d += (value(p, .8, 12) - .5) * .2 + (value(p, 2.4, 13) - .5) * .1; crack = np.abs(value(p, .5, 14) - .5) + .35 * np.abs(value(p, 1.6, 15) - .5); d += .22 * np.clip(1 - crack / .035, 0, 1)
    carve('warden', d, lo, st, 17000, lambda v: (np.minimum(np.hypot(v[:, 0] - .36, (v[:, 1] - 16.6) * 1.6), np.hypot(v[:, 0] + .36, (v[:, 1] - 16.6) * 1.6)) < .3) & (v[:, 2] > .6) & (v[:, 2] < 1.5))

def write(path, v, n, c, f):
    parts = [v.astype('<f4'), n.astype('<f4'), np.concatenate([c, np.ones((len(c), 1))], 1).astype('<f4'), f.astype('<u4').reshape(-1)]; blob = b''.join(x.tobytes() for x in parts); at = 0; views = []
    for i, x in enumerate(parts): views.append(dict(buffer=0, byteOffset=at, byteLength=x.nbytes, target=34963 if i == 3 else 34962)); at += x.nbytes
    acc = [dict(bufferView=i, componentType=5126, count=len(v), type=t) for i, t in enumerate(('VEC3', 'VEC3', 'VEC4'))] + [dict(bufferView=3, componentType=5125, count=f.size, type='SCALAR')]; acc[0].update(min=v.min(0).tolist(), max=v.max(0).tolist())
    j = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, COLOR_0=2), indices=3)])], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))])).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob)

# ---------------------------------------------------------------- the skies
W, H, TOP = 3072, 1024, 62.  # the whole way round, from the horizon up to 62 degrees
def fbm(w, h, cells, seed, octaves=5):
    from scipy.ndimage import zoom
    out = np.zeros((h, w), 'f'); k = .5; r = np.random.default_rng(seed)
    for _ in range(octaves):
        cy, cx = cells; g = r.random((cy + 1, cx)).astype('f'); g = np.concatenate([g, g[:, :1]], 1); y, x = np.linspace(0, cy, h, endpoint=False), np.linspace(0, cx, w, endpoint=False); i, j = y.astype(int), x.astype(int); a, b = y - i, x - j; a, b = (a * a * (3 - 2 * a))[:, None], (b * b * (3 - 2 * b))[None]
        out += k * ((g[i][:, j] * (1 - b) + g[i][:, j + 1] * b) * (1 - a) + (g[i + 1][:, j] * (1 - b) + g[i + 1][:, j + 1] * b) * a); k /= 2; cells = (cy * 2, cx * 2)
    return out / out.max()
def sky(name, sun, clouds, seed, streaks):
    """Clouds are heaps of balls with smaller balls growing on them, lit from where the sun stands. Red: light. Green: how solid. Blue: how near."""
    from PIL import Image
    from scipy.ndimage import gaussian_filter
    r = np.random.default_rng(seed); px = W / 360; depth = np.full((H, W), -1e9, 'f'); light = np.zeros((H, W), 'f'); near = np.zeros((H, W), 'f'); warp = [(fbm(W, H, (14, 42), seed + n, 6) - .5) * 1.5 for n in (1, 2)]
    for az, base, size, stretch, z in sorted(clouds, key=lambda c: c[4]):
        balls = []; L = np.array([(sun[0] - az + 180) % 360 - 180, sun[1] - base - size * .4]); L = L / (np.hypot(*L) + 1e-6)
        for _ in range(int(9 * stretch)):
            u = r.normal() * .5; q = size * r.uniform(.3, .62) * max(.3, 1 - .55 * abs(u)); balls.append((az + u * size * stretch, base + q * .45 + r.random() * size * .75 * max(0, 1 - u * u), q, r.uniform(-.2, .2) * size, 0))
        for lv, many in ((1, 6), (2, 3)):
            for b in [b for b in balls if b[4] == lv - 1]:
                for _ in range(many): a = r.uniform(-.35, np.pi + .35); q = b[2] * r.uniform(.4, .66); balls.append((b[0] + np.cos(a) * b[2] * .68, max(base + q * .3, b[1] + np.sin(a) * b[2] * .68), q, b[3] + r.uniform(0, .6) * b[2], lv))
        for bx, by, q, bz, _ in balls:
            cx, cy, R = bx * px, H - by / TOP * H, q * px; x0, x1 = int(cx - R * 1.25), int(cx + R * 1.25) + 1; y0, y1 = max(0, int(cy - R * 1.25)), min(H, int(cy + R * 1.25) + 1)
            if y1 <= y0: continue
            xs = np.arange(x0, x1) % W; ys = np.arange(y0, y1); X, Y = np.meshgrid(np.arange(x0, x1), ys); ix = np.ix_(ys, xs); dx = (X - cx) / R + warp[0][ix] * .55; dy = (cy - Y) / R + warp[1][ix] * .55; dd = dx * dx + dy * dy; hit = dd < 1; hz = np.sqrt(np.maximum(0, 1 - dd)); dep = z * 1000 + bz + hz * q; win = hit & (dep > depth[ix])
            lit = (dx * L[0] + dy * L[1]) * .62 + hz * .22 + .2; lit = lit * .8 + .42 * np.clip((by + dy * q - base) / size, 0, 1.2) - .1
            for arr, val in ((depth, dep), (light, lit), (near, np.full(dep.shape, z))): t = arr[ix]; t[win] = val[win]; arr[ix] = t
    a = gaussian_filter((depth > -1e8).astype('f'), .8, mode=('nearest', 'wrap')); y = np.linspace(TOP, 0, H)[:, None]; light = gaussian_filter(light, 2.2, mode=('nearest', 'wrap')) + (fbm(W, H, (48, 144), seed + 3, 4) - .5) * .3
    # the underside of a heap melts into the haze
    if streaks:
        s = fbm(W, H, (26, 10), seed + 5, 6) * .75 + .25 * fbm(W, H, (60, 40), seed + 6, 4); s = np.clip((s - .57) / .16, 0, 1) * np.clip((y - 14) / 12, 0, 1) * streaks; light = np.where(s * (1 - a) > .02, light * a + (1 - a) * (.5 + .4 * s), light); a = np.maximum(a, s * .8)
    a *= np.clip((TOP - y) / 12, 0, 1); im = np.stack([np.clip(light, 0, 1), np.clip(a, 0, 1), np.clip(near, 0, 1)], -1); Image.fromarray((im * 255).astype('u1')).save(OUT + f'sky-{name}.webp', quality=88, method=6); print(name)
def skies():
    r = np.random.default_rng(12); C = [(r.uniform(0, 360), r.uniform(0, 3), r.uniform(4, 8), r.uniform(2, 3.6), .2 + .2 * r.random()) for _ in range(22)]; sky('lake', (LAKE_SUN), C, 3, .9)
    r = np.random.default_rng(31); C = [(r.uniform(0, 360), r.uniform(-1, 3), r.uniform(5, 9), r.uniform(1.4, 2.6), .1 + .2 * r.random()) for _ in range(20)] + [(i * 40 + r.uniform(-9, 9), r.uniform(5, 13), r.uniform(11, 17), r.uniform(1.3, 2.3), .5 + .5 * r.random()) for i in range(9)]; sky('field', (FIELD_SUN), C, 9, .5)

def skies2():
    r = np.random.default_rng(77); C = [(r.uniform(0, 360), r.uniform(-1, 2), r.uniform(5, 10), r.uniform(2, 3.4), .1 + .2 * r.random()) for _ in range(24)] + [(a, b, k, 1.5, .6 + .4 * r.random()) for a, b, k in ((235, 5, 19), (264, 3, 12), (345, 4, 16), (20, 7, 13), (70, 3, 20), (125, 6, 14), (175, 4, 19))]; sky('dusk', DUSK_SUN, C, 17, 1.)
# where each sun stands: degrees round from +x towards +z, degrees up. The same numbers are in lake.ts, field.ts and plaza.ts
LAKE_SUN, FIELD_SUN, DUSK_SUN = (278., 13.), (294., 11.), (293., 9.)
if __name__ == '__main__': [dict(hand=hand, warden=warden, skies=skies, dusk=skies2)[k]() for k in sys.argv[1:] or ['hand', 'warden', 'skies', 'dusk']]
