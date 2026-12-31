"""Bakes the game's people from MakeHuman's CC0 assets into public/models/. Only needed to change them, not to run the game.

  python scripts/bake_humans.py <makehuman/makehuman/data> <unpacked makehuman_system_assets_cc0.zip>
Needs Pillow. Sources: https://github.com/makehumancommunity/makehuman and
https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip (both CC0 1.0).
"""
import base64, json, math, os, re, struct, sys, random
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
D, P = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models')
os.makedirs(OUT, exist_ok=True)
sub = lambda a, b: (a[0]-b[0], a[1]-b[1], a[2]-b[2]); add = lambda a, b: (a[0]+b[0], a[1]+b[1], a[2]+b[2]); mul = lambda a, k: (a[0]*k, a[1]*k, a[2]*k)
dot = lambda a, b: a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; cross = lambda a, b: (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
size = lambda a: math.sqrt(dot(a, a)); unit = lambda a: mul(a, 1/(size(a) or 1)); ease = lambda t: (lambda u: u*u*(3-2*u))(max(0, min(1, t)))

def obj(path):
    v, vt, faces, group = [], [], [], None
    for line in open(path, encoding='utf8', errors='ignore'):
        s = line.split()
        if not s: continue
        if s[0] == 'v': v.append(tuple(map(float, s[1:4])))
        elif s[0] == 'vt': vt.append((float(s[1]), float(s[2])))
        elif s[0] == 'g': group = s[1]
        elif s[0] == 'f': faces.append((group, [(int(a[0])-1, int(a[1])-1) for a in (c.split('/') for c in s[1:])]))
    return v, vt, faces
BASE, BASE_UV, BASE_FACES = obj(D+'3dobjs/base.obj')
N = len(BASE)
def target(name):
    out = {}
    for line in open(D+'targets/'+name+'.target'):
        s = line.split()
        if len(s) == 4 and s[0].isdigit(): out[int(s[0])] = tuple(map(float, s[1:]))
    return out
def blend(*parts):
    out = {}
    for t, k in parts:
        for i, d in (target(t) if isinstance(t, str) else t).items(): out[i] = add(out.get(i, (0, 0, 0)), mul(d, k))
    return out

# ---- the rig, boiled down from 163 bones to 26
SK = json.load(open(D+'rigs/default.mhskel')); RAW = json.load(open(D+'rigs/default_weights.mhw'))['weights']
BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'jaw']; SIDE = ['clavicle', 'arm', 'fore', 'hand', 'fingers', 'tips', 'thigh', 'shin', 'foot', 'toe']
for s in 'RL': BONES += [b+'.'+s for b in SIDE]
PARENT = {'spine': 'pelvis', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'jaw': 'head', 'clavicle': 'chest', 'arm': 'clavicle', 'fore': 'arm', 'hand': 'fore', 'fingers': 'hand', 'tips': 'fingers', 'thigh': 'pelvis', 'shin': 'thigh', 'foot': 'shin', 'toe': 'foot'}
def simple(name):
    s = name[-2:] if name[-2:] in ('.L', '.R') else ''
    b = name[:-2] if s else name
    for test, to in [(r'root|pelvis|spine05', 'pelvis'), (r'spine0[34]', 'spine'), (r'spine0[12]|breast', 'chest'), (r'neck', 'neck'), (r'^head$', 'head'), (r'^jaw$', 'jaw')]:
        if re.search(test, b): return to
    for test, to in [(r'clavicle|shoulder', 'clavicle'), (r'upperarm', 'arm'), (r'lowerarm', 'fore'), (r'wrist|metacarpal|finger1', 'hand'), (r'finger[2-5]-1', 'fingers'), (r'finger[2-5]-[23]', 'tips'), (r'upperleg', 'thigh'), (r'lowerleg', 'shin'), (r'^foot', 'foot'), (r'toe', 'toe')]:
        if s and re.search(test, b): return to+s
    return simple(SK['bones'][name]['parent'])
W = [{} for _ in range(N)]
for name, list_ in RAW.items():
    b = BONES.index(simple(name))
    for v, w in list_: W[v][b] = W[v].get(b, 0)+w
def top4(w):
    best = sorted(w.items(), key=lambda e: -e[1])[:4]; t = sum(e[1] for e in best) or 1
    return {b: k/t for b, k in best} if best else {4: 1}
W = [top4(w) for w in W]
def joint(V, name, end='head'):
    ids = SK['joints'][SK['bones'][name][end]]; return mul((sum(V[i][0] for i in ids), sum(V[i][1] for i in ids), sum(V[i][2] for i in ids)), 1/len(ids))
def joints(V):
    J = {'spine': joint(V, 'spine04'), 'chest': joint(V, 'spine02'), 'neck': joint(V, 'neck01'), 'head': joint(V, 'head'), 'jaw': joint(V, 'jaw')}
    for s in 'RL':
        for b, m in [('clavicle', 'clavicle'), ('arm', 'upperarm01'), ('fore', 'lowerarm01'), ('hand', 'wrist'), ('fingers', 'finger3-1'), ('tips', 'finger3-2'), ('thigh', 'upperleg01'), ('shin', 'lowerleg01'), ('foot', 'foot'), ('toe', 'toe2-1')]: J[b+'.'+s] = joint(V, m+'.'+s)
    J['pelvis'] = mul(add(J['thigh.R'], J['thigh.L']), .5)
    return J

# ---- six bodies
def macro(sex, muscle, weight, ideal, tall, age='young'):
    parts = [(f'macrodetails/caucasian-{sex}-{age}', 1)]
    m = {'min': max(0, 1-2*muscle), 'average': 1-abs(2*muscle-1), 'max': max(0, 2*muscle-1)}; w = {'min': max(0, 1-2*weight), 'average': 1-abs(2*weight-1), 'max': max(0, 2*weight-1)}
    for a, x in m.items():
        for b, y in w.items():
            if x*y > .001:
                parts.append((f'macrodetails/universal-{sex}-{age}-{a}muscle-{b}weight', x*y))
                parts.append((f'macrodetails/proportions/{sex}-{age}-{a}muscle-{b}weight-idealproportions', x*y*ideal))
                if tall: parts.append((f'macrodetails/height/{sex}-{age}-{a}muscle-{b}weight-{"max" if tall > 0 else "min"}height', x*y*abs(tall)))
    return blend(*parts)
SHAPES = [macro('male', .52, .36, .35, .16), macro('male', .62, .5, .4, .08), macro('male', .72, .66, .3, .1), macro('female', .48, .38, .4, .1), macro('female', .54, .48, .4, .02), macro('female', .62, .66, .3, .04), macro('male', .5, .45, .2, 0, 'child'), macro('female', .5, .45, .2, 0, 'child')] # two children last
def quat_between(a, b):
    a, b = unit(a), unit(b); c = cross(a, b); w = 1+dot(a, b); n = math.sqrt(dot(c, c)+w*w); return (c[0]/n, c[1]/n, c[2]/n, w/n)
def turn(q, v):
    u = q[:3]; t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t))
def qmul(a, b): return (a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2])
def axis(a, angle): return (*mul(a, math.sin(angle/2)), math.cos(angle/2))
def stand(J):
    """From MakeHuman's A-pose to standing with the arms down: a world rotation and a new place for every bone."""
    R, T = {}, {}
    for b in BONES:
        base, s = (b[:-2], b[-1]) if b[-2:] in ('.L', '.R') else (b, ''); k = 1 if s == 'L' else -1
        parent = PARENT.get(base); pb = parent if parent in J else (parent+'.'+s if parent else None)
        q = R[pb] if pb else (0, 0, 0, 1)
        nxt = {'arm': 'fore', 'fore': 'hand', 'hand': 'fingers', 'thigh': 'shin', 'shin': 'foot'}.get(base)
        if nxt:
            to = {'arm': (k*.115, -1, -.03), 'fore': (k*.03, -1, .2), 'hand': (-k*.02, -1, .16), 'thigh': (k*.012, -1, .02), 'shin': (k*.02, -1, -.05)}[base]
            q = qmul(quat_between(turn(q, sub(J[nxt+'.'+s], J[b])), to), q)
            if base in ('fore', 'hand'): q = qmul(axis(unit(to), k*(.5 if base == 'fore' else .45)), q) # palms to the thighs
        if base == 'clavicle': q = axis((0, 0, 1), k*-.09) # shoulders settle once the arms are down
        if base == 'foot': q = axis((0, 1, 0), k*-.06)
        R[b] = q; T[b] = add(T[pb], turn(R[pb], sub(J[b], J[pb]))) if pb else J[b]
        if base == 'arm': T[b] = add(T[b], (-k*.1, 0, 0))
    return R, T
def posed(points, weights, J, R, T):
    out = []
    for p, w in zip(points, weights):
        x = (0, 0, 0)
        for b, k in w.items(): n = BONES[b]; x = add(x, mul(add(turn(R[n], sub(p, J[n])), T[n]), k))
        out.append(x)
    return out

# ---- things that are worn follow the body through three of its corners each
def worn(path):
    folder, name = P+path+'/', path.split('/')[-1]; scale, verts, gone, mode, objfile = {}, [], set(), None, name+'.obj'
    for line in open(folder+name+'.mhclo', encoding='utf8'):
        s = line.split()
        if not s or s[0] == '#': continue
        if s[0] == 'obj_file': objfile = s[1]
        elif s[0].endswith('_scale'): scale['xyz'.index(s[0][0])] = (int(s[1]), int(s[2]), float(s[3]))
        elif s[0] == 'verts': mode = 'v'
        elif s[0] == 'delete_verts': mode = 'd'
        elif s[0] in ('material', 'weights', 'name', 'z_depth', 'max_pole', 'uuid', 'tag', 'basemesh'): continue
        elif not re.match(r'^[\d-]', s[0]): continue
        elif mode == 'v':
            if len(s) == 1: verts.append(((int(s[0]),)*3, (1, 0, 0), (0, 0, 0)))
            else: verts.append((tuple(map(int, s[:3])), tuple(map(float, s[3:6])), tuple(map(float, s[6:9])) if len(s) >= 9 else (0, 0, 0)))
        elif mode == 'd':
            t = line.replace('-', ' - ').split(); i = 0
            while i < len(t):
                if i+2 < len(t) and t[i+1] == '-': gone.update(range(int(t[i]), int(t[i+2])+1)); i += 3
                else: gone.add(int(t[i])); i += 1
    v, vt, faces = obj(folder+objfile)
    assert len(v) == len(verts), (path, len(v), len(verts))
    weights = []
    for ids, k, _ in verts:
        w = {}
        for i, a in zip(ids, k):
            for b, x in W[i].items(): w[b] = w.get(b, 0)+x*max(0, a)
        weights.append(top4(w))
    return dict(fit=verts, scale=scale, gone=gone, uv=vt, faces=[f for _, f in faces], weights=weights, n=len(v))
def fitted(item, V):
    k = [abs(V[item['scale'][a][0]][a]-V[item['scale'][a][1]][a])/item['scale'][a][2] if a in item['scale'] else 1 for a in range(3)]
    return [tuple(sum(V[i][a]*w for i, w in zip(ids, ws))+off[a]*k[a] for a in range(3)) for ids, ws, off in item['fit']]
def normals(points, faces):
    out = [(0, 0, 0)]*len(points)
    for f in faces:
        ids = [c[0] for c in f]; n = cross(sub(points[ids[1]], points[ids[0]]), sub(points[ids[2]], points[ids[0]]))
        if len(ids) == 4: n = add(n, cross(sub(points[ids[2]], points[ids[0]]), sub(points[ids[3]], points[ids[0]])))
        for i in ids: out[i] = add(out[i], n)
    return [unit(n) for n in out]
def pieces(item):
    root = list(range(item['n']))
    def find(i):
        while root[i] != i: root[i] = root[root[i]]; i = root[i]
        return i
    for f in item['faces']:
        for c in f[1:]: root[find(c[0])] = find(f[0][0])
    groups = {}
    for i in range(item['n']): groups.setdefault(find(i), []).append(i)
    return sorted(groups.values(), key=len, reverse=True)

shirt, jacket = worn('clothes/male_casualsuit02'), worn('clothes/male_casualsuit05')
shoes = [worn('clothes/shoes01'), worn('clothes/shoes02')]
HAIR = ['short02', 'short04', 'ponytail01', 'bob02', 'long01', 'braid01', 'afro01']
hair = [worn('hair/'+n) for n in HAIR]; brows = [worn('eyebrows/eyebrow00'+n) for n in '148']; lashes = worn('eyelashes/eyelashes01'); eyes = worn('eyes/low-poly')
V1 = [add(BASE[i], SHAPES[1].get(i, (0, 0, 0))) for i in range(N)]
def parts_of(item):
    p = fitted(item, V1); out = []
    for ids in pieces(item):
        ys = [p[i][1] for i in ids]; zs = [p[i][2] for i in ids]; xs = [p[i][0] for i in ids]; out.append((len(ids), round(min(ys), 1), round(max(ys), 1), round(max(xs), 1), ids))
    return out
for name, item in [('shirt', shirt), ('jacket', jacket)]: print(name, [p[:4] for p in parts_of(item)])
if len(sys.argv) > 3 and sys.argv[3] == 'look':
    for sx in range(6):
        V = [add(BASE[i], SHAPES[sx].get(i, (0, 0, 0))) for i in range(N)]; ys = [V[i][1] for i in range(13380)]; print('height', sx, round((max(ys)-min(ys))/10, 3))
    ids = [c for g, f in BASE_FACES if g == 'body' for c in f]
    for label, test in [('head', lambda p: p[1] > 5.6 and abs(p[0]) < 2), ('hand', lambda p: abs(p[0]) > 4)]:
        uv = [BASE_UV[t] for v, t in ids if test(BASE[v])]; print(label, len(set(v for v, t in ids if test(BASE[v]))), [round(f(u[a] for u in uv), 3) for a in (0, 1) for f in (min, max)])
        if label == 'hand':
            for lo in (0, .5): part = [u for u in uv if lo <= u[0] < lo+.5]; print('  ', lo, part and [round(f(u[a] for u in part), 3) for a in (0, 1) for f in (min, max)])
    for item in (shirt, jacket): keep = [i for i in range(13380) if i not in item['gone']]; print('left', len(keep), round(min(V1[i][1] for i in keep if abs(V1[i][0]) < 1), 2))
    sys.exit()
FEET = {i for i in range(13380) if BASE[i][1] < -5.5}
KEPT = [(f, all(BASE[v][1] > 5.5 and abs(BASE[v][0]) < 2.2 for v, _ in f)) for g, f in BASE_FACES if g == 'body' and not any(v in FEET or (v in shirt['gone'] and v in jacket['gone']) for v, _ in f)]
if len(sys.argv) > 3 and sys.argv[3] == 'uv':
    t = Image.open(P+'skins/young_caucasian_male/young_lightskinned_male_diffuse.png').convert('RGB'); m = Image.new('L', t.size); d = ImageDraw.Draw(m)
    for f, head in KEPT: d.polygon([(BASE_UV[c][0]*2048, (1-BASE_UV[c][1])*2048) for _, c in f], fill=255 if head else 160)
    Image.composite(t, Image.new('RGB', t.size, 'navy'), m).resize((1000, 1000)).save('human.tmp.src/uv.png'); print(len(KEPT), sum(h for _, h in KEPT)); sys.exit()

# ---- skin: only the head, neck and hands are ever seen, so only those go into the game
AW, AH = 2048, 1024
BOX = [ # left, top, right, bottom in the source; where in the atlas; scale; turned on its side
    (.630, .170, 1.0, .862, 0, 0, 1.0, True), (.240, .015, .520, .185, 0, 768, .74, False), (.355, .795, .770, .995, 440, 768, .62, False),
    (.750, .857, .930, .995, 980, 768, .7, False), (.004, .360, .158, .458, 1250, 768, .6, False), (.004, .138, .030, .207, 1460, 768, 1, False), (.732, .138, .758, .207, 1530, 768, 1, False)]
def atlas_uv(uv):
    x, y = uv[0], 1-uv[1]
    for l, t, r, b, ax, ay, k, side in BOX:
        if l <= x <= r and t <= y <= b:
            px, py = (x-l)*2048*k, (y-t)*2048*k
            if side: px, py = py, (r-l)*2048*k-px
            return (ax+px)/AW, (ay+py)/AH
    raise ValueError(uv)
def atlas(path):
    t = Image.open(path).convert('RGB').resize((2048, 2048), Image.LANCZOS); out = Image.new('RGB', (AW, AH), t.getpixel((1500, 1040)))
    for l, top, r, b, ax, ay, k, side in BOX:
        c = t.crop((round(l*2048), round(top*2048), round(r*2048), round(b*2048)))
        if side: c = c.transpose(Image.ROTATE_90)
        out.paste(c.resize((round(c.width*k), round(c.height*k)), Image.LANCZOS), (ax, ay))
    return out
save = lambda im, name, q=80: im.save(os.path.join(OUT, name+'.webp'), quality=q, method=6)
if 'notex' not in sys.argv:
    for age in ('young', 'middleage', 'old'):
        for race in ('caucasian', 'asian', 'african'):
            for sex in ('male', 'female'):
                folder = f'{P}skins/{age}_{race}_{sex}/'; save(atlas(folder+[f for f in os.listdir(folder) if f.endswith('.png')][0]), f'skin-{age}-{race}-{sex}', 74)
    def grey(im, mean):
        """Neutral cloth or hair, so that the game can dye it any color."""
        g = ImageOps.autocontrast(im.convert('L'), 1); h = g.histogram(); m = sum(i*n for i, n in enumerate(h))/sum(h); return g.point(lambda v: min(255, int(v*mean/m)))
    def region(item, ids, px):
        m = Image.new('L', (px, px)); d = ImageDraw.Draw(m); ids = set(ids)
        for f in item['faces']:
            if f[0][0] in ids: d.polygon([(item['uv'][c][0]*px, (1-item['uv'][c][1])*px) for _, c in f], fill=255)
        return m.filter(ImageFilter.MaxFilter(9))
    random.seed(4)
    noise = Image.effect_noise((1024, 1024), 26).filter(ImageFilter.GaussianBlur(.6))
    for name, item, plain in [('hoodie', shirt, True), ('jacket', jacket, False), ('coat', jacket, True)]:
        n = 'male_casualsuit02' if item is shirt else 'male_casualsuit05'; f = f'{P}clothes/{n}/{n}_'
        col, ao = Image.open(f+'diffuse.png').convert('RGB').resize((1024, 1024), Image.LANCZOS), Image.open(f+'ao.png').convert('L').resize((1024, 1024), Image.LANCZOS)
        top = region(item, [i for p in parts_of(item) if p is not None and (p[0] > 1000 or p[1] > 4) for i in p[4]], 1024)
        if plain: cloth = ImageChops.multiply(Image.new('L', col.size, 226), ao.point(lambda v: int(90+v*.647))); cloth = cloth if name == 'coat' else ImageChops.overlay(cloth, noise)
        else: cloth = ImageChops.multiply(ImageOps.autocontrast(col.convert('L')).point(lambda v: min(255, int(95+v*.75))), ao.point(lambda v: int(80+v*.686)))
        rest_ = ImageChops.multiply(col, Image.merge('RGB', [ao.point(lambda v: int(80+v*.686))]*3))
        pants = region(item, [p for p in parts_of(item) if p[1] < -5][0][4], 1024); denim = grey(col, 1).convert('L'); denim = ImageChops.multiply(col.convert('L').point(lambda v: min(255, int(70+v*1.1))), ao.point(lambda v: int(80+v*.686)))
        rest_.paste(Image.merge('RGB', [denim]*3), (0, 0), pants); rest_.paste(Image.merge('RGB', [cloth]*3), (0, 0), top); save(rest_, 'cloth-'+name, 82)
        if name != 'coat': save(Image.open(f+'normal.png').convert('RGB').resize((1024, 1024), Image.LANCZOS), 'cloth-'+name+'-normal', 84)
    for i, n in enumerate(['shoes01', 'shoes02']): save(Image.open(f'{P}clothes/{n}/{n}_diffuse.png').convert('RGB').resize((512, 512), Image.LANCZOS), f'shoes-{i}')
    for n in HAIR:
        im = Image.open(P+f'hair/{n}/'+[f for f in os.listdir(P+'hair/'+n) if f.endswith('diffuse.png')][0]).convert('RGBA'); px = 1024 if n in ('short02', 'short04', 'bob02', 'afro01') else 512
        im = im.resize((px, px), Image.LANCZOS); a = im.getchannel('A'); solid = Image.new('RGB', im.size, (90, 90, 90)); solid.paste(im.convert('RGB'), (0, 0), a); g = ImageOps.autocontrast(solid.convert('L'), 1).point(lambda v: int(70+v*.72)); save(Image.merge('RGBA', [g, g, g, a]), 'hair-'+n, 80)
    for i, n in enumerate('148'): im = Image.open(P+f'eyebrows/eyebrow00{n}/eyebrow00{n}.png').convert('RGBA').resize((256, 256), Image.LANCZOS); g = Image.new('L', im.size, 200); save(Image.merge('RGBA', [g, g, g, im.getchannel('A')]), f'brow-{i}', 85)
    im = Image.open(P+'eyelashes/eyelashes01/eyelashes01.png').convert('RGBA').resize((256, 256), Image.LANCZOS); save(im, 'lashes', 85)
    for n in ('brown', 'green', 'blue', 'grey'): save(Image.open(P+f'eyes/materials/{n}_eye.png').convert('RGB').resize((256, 256), Image.LANCZOS), 'eye-'+n, 85)

# ---- one file with all the shapes
blob, META = bytearray(), {'bones': BONES, 'parents': [-1]+[BONES.index(PARENT[b[:-2]]+(b[-2:] if PARENT[b[:-2]] not in PARENT and PARENT[b[:-2]] != 'pelvis' and PARENT[b[:-2]]+b[-2:] in BONES or PARENT[b[:-2]]+b[-2:] in BONES else '')) if b[-2:] in ('.L', '.R') else BONES.index(PARENT[b]) for b in BONES[1:]], 'arrays': {}}
def put(name, kind, values):
    while len(blob) % 4: blob.append(0)
    values = list(values); META['arrays'][name] = [kind, len(blob), len(values)]; blob.extend(struct.pack(f'<{len(values)}{kind}', *values))
q16 = lambda v, k: max(-32767, min(32767, round(v*k)))
flat = lambda ps: (q16(c-o, 16000) for p in ps for c, o in zip(p, (0, .95, 0)))
def put_weights(name, ws):
    put(name+'.bones', 'B', (b for w in ws for b in (list(w)+[0]*4)[:4])); put(name+'.weights', 'B', (round(k*255) for w in ws for k in (list(w.values())+[0]*4)[:4]))
def triangles(name, faces, uv_of=lambda c: c):
    """Corners that share a place but not a spot on the texture become separate vertices."""
    seen, place, uvs, tris = {}, [], [], []
    for f in faces:
        ids = []
        for c in f:
            if c not in seen: seen[c] = len(place); place.append(c[0]); uvs.append(uv_of(c))
            ids.append(seen[c])
        for i in range(1, len(ids)-1): tris += [ids[0], ids[i], ids[i+1]]
    put(name+'.place', 'H', place); put(name+'.uv', 'H', (max(0, min(65535, round(x*65535))) for u in uvs for x in u)); put(name+'.index', 'H', tris)

need = {v for f, _ in KEPT for v, _ in f}
for item in hair+brows+[lashes, eyes]:
    need.update(i for ids, _, _ in item['fit'] for i in ids); need.update(i for a in item['scale'].values() for i in a[:2])
REF = sorted(need); AT = {v: i for i, v in enumerate(REF)}
triangles('skin', [[(AT[v], t) for v, t in f] for f, _ in KEPT], lambda c: atlas_uv(BASE_UV[c[1]])); put_weights('skin', [W[v] for v in REF])
for name, item in [('hair-'+n, h) for n, h in zip(HAIR, hair)]+[(f'brow-{i}', b) for i, b in enumerate(brows)]+[('lashes', lashes), ('eyes', eyes)]:
    triangles(name, item['faces'], lambda c, item=item: (item['uv'][c[1]][0], 1-item['uv'][c[1]][1])); put_weights(name, item['weights'])
    put(name+'.fit', 'H', (AT[i] for ids, _, _ in item['fit'] for i in ids)); put(name+'.mix', 'f', (k for _, ks, _ in item['fit'] for k in ks)); put(name+'.off', 'h', (q16(o, 10000) for _, _, off in item['fit'] for o in off))
    META[name] = {'scale': [[AT[item['scale'][a][0]], AT[item['scale'][a][1]], item['scale'][a][2]/10] for a in range(3)]}

# faces: what each slider moves. Nothing below the throat follows, so clothes always fit
hold = [ease((BASE[v][1]-5.75)/.75) if abs(BASE[v][0]) < 2.5 else 0 for v in range(N)]
both = lambda n: [(n.replace('#', s), 1) for s in 'lr']
pair = lambda n, a='incr', b='decr': [(n+'-'+a, .5), (n+'-'+b, -.5)]
pairs = lambda n, a='incr', b='decr': [e for s in 'lr' for e in pair(n.replace('#', s), a, b)]
M = 'macrodetails/'
MORPHS = {
    'african-male': [(M+'african-male-young', 1), (M+'caucasian-male-young', -1)], 'asian-male': [(M+'asian-male-young', 1), (M+'caucasian-male-young', -1)], 'african-female': [(M+'african-female-young', 1), (M+'caucasian-female-young', -1)], 'asian-female': [(M+'asian-female-young', 1), (M+'caucasian-female-young', -1)],
    'old-male': [(M+'caucasian-male-old', 1), (M+'caucasian-male-young', -1)], 'old-female': [(M+'caucasian-female-old', 1), (M+'caucasian-female-young', -1)],
    'square': [('head/head-square', 1)], 'oval': [('head/head-oval', 1)], 'long': [('head/head-rectangular', 1)], 'round': [('head/head-round', 1)], 'tapered': [('head/head-triangular', 1)], 'full': pair('head/head-fat'), 'wide': pair('head/head-scale-horiz'),
    'nose-wide': pair('nose/nose-scale-horiz'), 'nose-long': pair('nose/nose-scale-vert'), 'nose-deep': pair('nose/nose-scale-depth'), 'nose-hump': pair('nose/nose-hump'), 'nose-tip': pair('nose/nose-point', 'up', 'down'), 'nose-big': pair('nose/nose-volume'),
    'mouth-wide': pair('mouth/mouth-scale-horiz'), 'lips': pair('mouth/mouth-upperlip-volume')+pair('mouth/mouth-lowerlip-volume'), 'mouth-high': pair('mouth/mouth-trans', 'up', 'down'), 'mouth-smile': pair('mouth/mouth-angles', 'up', 'down'),
    'chin-wide': pair('chin/chin-width'), 'chin-out': pair('chin/chin-prominent'), 'chin-long': pair('chin/chin-height'), 'jaw': pair('chin/chin-bones'), 'cheekbones': pairs('cheek/#-cheek-bones'), 'cheeks': pairs('cheek/#-cheek-volume'),
    'eyes-big': pairs('eyes/#-eye-scale'), 'eyes-tilt': pairs('eyes/#-eye-corner2', 'up', 'down'), 'eyes-apart': pairs('eyes/#-eye-trans', 'out', 'in'), 'eye-bags': pairs('eyes/#-eye-bag'), 'brow-low': pair('eyebrows/eyebrows-trans', 'down', 'up'), 'brow-heavy': pair('eyebrows/eyebrows-trans', 'forward', 'backward'), 'brow-angry': pair('eyebrows/eyebrows-angle', 'down', 'up'),
    'forehead': pair('forehead/forehead-scale-vert'), 'temples': pair('forehead/forehead-temple'),
    'blink': [(f'expression/units/caucasian/eye-{s}-closure', 1) for s in ('left', 'right')], 'snarl': [(f'expression/units/caucasian/{n}', k) for n, k in [('mouth-open', .75), ('nose-left-elevation', .8), ('nose-right-elevation', .8), ('eyebrows-left-down', .8), ('eyebrows-right-down', .8), ('mouth-upward-retraction', .6)]],
}
META['morphs'] = list(MORPHS)
for name, parts in MORPHS.items():
    moved = [(AT[i], mul(d, hold[i]/10)) for i, d in blend(*parts).items() if i in AT and hold[i]]
    moved = [(i, d) for i, d in moved if size(d) > .00006]
    put('morph-'+name+'.at', 'H', (i for i, _ in moved)); put('morph-'+name+'.by', 'h', (q16(c, 200000) for _, d in moved for c in d))
# where stubble grows, the lips, the eye sockets and the scalp, for the shader
lip = blend(*MORPHS['lips']); most = max(size(d) for d in lip.values()); front = [i for i in range(13380)]
eye = [joint(BASE, 'eye.'+s) for s in 'LR']; strong = [i for i in lip if size(lip[i]) > most*.45]; my = sum(BASE[i][1] for i in strong)/len(strong); chin = min((BASE[i][1] for i in front if BASE[i][2] > 1 and abs(BASE[i][0]) < .2 and BASE[i][1] > 5.8))
nose_y = my+.26; eye_y = sum(e[1] for e in eye)/2
zones = []
for v in REF:
    x, y, z = BASE[v]; l = min(1, size(lip.get(v, (0, 0, 0)))/most*2.2) if v < 13380 else 0
    b = ease((nose_y-y+.05)/.16)*ease((y-chin+.95)/.55)*ease((z+.02)/.35)*(1-l)
    if y > my-.05: b *= ease((z-.15)/.3) if abs(x) > .62 else ease((.75-abs(x))/.25)
    b *= 1-ease((y-my+.75*max(0, 1-abs(x)/.8))/.5)*ease((abs(x)-.42)/.12)*ease((1.05-abs(x))/.25)*.9
    s = max(ease(1-(math.dist((x, y), e[:2])-.12)/.32) for e in eye)*ease((z-.6)/.3)
    line = eye_y+.05+.72*ease((z-.25)/.75) if z > -.1 else eye_y-.62
    h = ease((y-line)/.13)*(1-ease((abs(x)-.7)/.05)*ease((eye_y+.35-y)/.1)) if y > 6.4 else 0
    zones += [round(255*max(0, min(1, c))) for c in (b, l, s, h)]
put('skin.zones', 'B', zones)

# clothes: zone 0 takes the outfit's color, 1 is trousers, 2 the shirt under a jacket, 3 trim
def tube(points, r, weights, faces, uv, seg=6, zone=3, flat_=1):
    """A cord or strap along some points. Returns its own vertices."""
def garment(kind, V, J, R, T):
    item = shirt if kind == 0 else jacket; raw = fitted(item, V); nrm = normals(raw, item['faces']); ps = pieces(item); top = set(ps[0]) | {i for p in ps if min(raw[i][1] for i in p) > 4 for i in p}; jeans = set(next(p for p in ps if min(raw[i][1] for i in p) < -5))
    grow = {0: .055, 1: .075, 2: 0}[kind]; sleeves = {i for i in top if sum(k for b, k in item['weights'][i].items() if BONES[b][:3] in ('arm', 'for', 'han', 'cla')) > .3}
    raw = [add(p, mul(n, grow*(ease((8.2-p[1])/1.6)*.75+.25))) if i in top else p for i, (p, n) in enumerate(zip(raw, nrm))]
    pts = posed(raw, item['weights'], J, R, T); weights = list(item['weights']); zone = [0 if i in top else 1 if i in jeans else 2 for i in range(item['n'])]
    faces = [[(a, item['uv'][c][0], 1-item['uv'][c][1]) for a, c in f] for f in item['faces']]
    torso = [f for f in faces if f[0][0] in top]; plain = next((c[1], c[2]) for f in torso for c in f if abs(pts[c[0]][0]) < .5 and pts[c[0]][2] > .8)
    def grid(rows, w_of, z, close=False, spot=plain):
        base = len(pts); n = len(rows[0])
        for r in rows:
            for p in r: pts.append(p); weights.append(w_of(p)); zone.append(z)
        for a in range(len(rows)-1):
            for b in range(n if close else n-1): c = (b+1) % n; faces.append([(base+a*n+b, *spot), (base+a*n+c, *spot), (base+a*n+n+c, *spot), (base+a*n+n+b, *spot)])
    ch, sp, pe = BONES.index('chest'), BONES.index('spine'), BONES.index('pelvis'); trunk = lambda p: {ch: 1} if p[1] > T['chest'][1] else {ch: ease((p[1]-T['spine'][1])/(T['chest'][1]-T['spine'][1])), sp: 1-ease((p[1]-T['spine'][1])/(T['chest'][1]-T['spine'][1]))}
    def depth(x, y):
        best = None
        for f in torso:
            q = [pts[c[0]] for c in f]
            if max(p[2] for p in q) < .3 or not (min(p[0] for p in q) <= x <= max(p[0] for p in q) and min(p[1] for p in q) <= y <= max(p[1] for p in q)): continue
            for a, b, c in ((q[0], q[1], q[2]), (q[0], q[2], q[-1])):
                d = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
                if abs(d) < 1e-9: continue
                u = ((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d; v = ((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d
                if u > -.02 and v > -.02 and u+v < 1.02: z = a[2]*u+b[2]*v+c[2]*(1-u-v); best = z if best is None else max(best, z)
        return best
    neck, hem = T['neck'], min(pts[i][1] for i in top if abs(pts[i][0]) < 1.4)
    if kind < 2: # a hood lying open on the back and shoulders
        rows, m, turns = [], 14, 30
        collar = [pts[i] for i in top if abs(pts[i][0]) < 1.6 and abs(pts[i][1]-neck[1]) < .6]; wide = .84
        for a in range(turns+1):
            f = (a/turns-.5)*2; phi = f*2.35; back = max(0, math.cos(phi/2))**1.4
            cx, cz = math.sin(phi)*wide*(.86+.3*back), neck[2]-math.cos(phi)*(.66+.42*back)+.1; cy = neck[1]+.24-.34*back-.5*ease((abs(f)-.45)/.55)
            fat, tall_ = (.1+.25*back)*(1-.7*ease((abs(f)-.6)/.4)), .17+.78*back; out_ = (math.sin(phi), -math.cos(phi)); row = []
            for b in range(m):
                t = b/m*2*math.pi; r = math.cos(t); u = math.sin(t); dent = .42*max(0, u)**3*back
                row.append((cx+out_[0]*(r*fat+.1*back*(1-u)), cy+(u-dent)*tall_*(.5 if u > 0 else 1.0+.35*back**3), cz+out_[1]*(r*fat*(1-.35*back*max(0, -u))+.13*back*(1-u))))
            rows.append(row)
        grid(rows, lambda p: {ch: .85, 3: .15}, 0, True)
    if kind == 0:
        w, lo, hi = 1.12, hem+.42, hem+1.95; rows = [] # the pocket
        for a in range(9):
            y = lo+(hi-lo)*a/8; half = w*(1-.34*ease((a/8-.25)/.75)); row = []
            for b in range(13): x = half*(b/6-1); z = depth(x, y) or .9; edge = a in (0, 8) or b in (0, 12); row.append((x, y, z+(.0 if edge else .13)))
            rows.append(row)
        grid(rows, trunk, 0)
        for s in (-1, 1): # drawstrings
            line = [(s*(.3+.05*t/9), neck[1]-.35-t*.17) for t in range(10)]; rows = []
            for x, y in line: z = (depth(x, y) or 1)+.05; rows.append([(x+.035*math.cos(a*math.pi/3), y, z+.035*math.sin(a*math.pi/3)) for a in range(6)])
            grid(rows, trunk, 3, True)
    if kind == 1: # the long skirt of the coat
        low = T['shin.L'][1]+1.0; legs = [pts[i] for i in jeans | (top-sleeves) if low-.3 < pts[i][1] < hem+1]; rows, turns = [], 44
        for a in range(10):
            t = a/9; y = hem+.45-(hem+.45-low)*t; row = []
            near = [p for p in legs if abs(p[1]-max(y, T['thigh.L'][1]-1.2)) < .55]
            for b in range(turns): g = b/turns*2*math.pi; dx, dz = math.sin(g), math.cos(g); r = max(p[0]*dx+(p[2]-.1)*dz for p in near); out_ = r-.06+.12*ease(a/2)+.22*t; row.append((dx*out_, y, .1+dz*(out_-.03*t)))
            if a: row = [mul(add(p, q), .5) if False else p for p, q in zip(row, rows[-1])]
            rows.append(row)
        tl, tr = BONES.index('thigh.L'), BONES.index('thigh.R')
        def hang(p): k = .72*ease((hem+.3-p[1])/2.2); side = ease((p[0]+.9)/1.8); return {pe: 1-k, tl: k*side, tr: k*(1-side)}
        rows = [[(p[0]*(1-.0), p[1], p[2]) for p in r] for r in rows]; grid(rows, hang, 0, True)
        flap = [[(x, y, (depth(x, y) if y > hem+.1 else None) or max(p[2] for p in rows[min(9, max(0, round((hem+.45-y)/(hem+.45-low)*9)))])-.02) for x in (-.17, -.1, .1, .17)] for y in [neck[1]-.45-(neck[1]-.45-low-.05)*i/16 for i in range(17)]]
        grid([[(p[0], p[1], p[2]+(.04 if 0 < i < 3 else -.02)) for i, p in enumerate(r)] for r in flap], lambda p: trunk(p) if p[1] > hem+.3 else hang(p), 0)
    return pts, weights, zone, faces
for b, shape in enumerate(SHAPES):
    V = [add(BASE[i], shape.get(i, (0, 0, 0))) for i in range(N)]
    # clothes are cut in grown-up measures, so a child is dressed at that size and then shrunk back
    tall = max(V[i][1] for i in range(13380))-min(V[i][1] for i in range(13380)); shrink = 17.2/tall if b > 5 else 1; V = [mul(p, shrink) for p in V]; J = joints(V); R, T = stand(J)
    foot = [posed(fitted(s, V), s['weights'], J, R, T) for s in shoes]; ground = min(p[1] for f in foot for p in f)
    at = lambda ps: [(p[0]/10/shrink, (p[1]-ground)/10/shrink, p[2]/10/shrink) for p in ps]
    put(f'body{b}.skin', 'h', flat(at(posed([V[v] for v in REF], [W[v] for v in REF], J, R, T))))
    put(f'body{b}.joints', 'f', (c for n in BONES for c in at([T[n]])[0]))
    for i, s in enumerate(shoes):
        put(f'body{b}.shoes{i}', 'h', flat(at(foot[i])))
        if not b: triangles(f'shoes{i}', s['faces'], lambda c, s=s: (s['uv'][c[1]][0], 1-s['uv'][c[1]][1])); put_weights(f'shoes{i}', s['weights'])
    for kind in range(3):
        pts, weights, zone, faces = garment(kind, V, J, R, T); put(f'body{b}.wear{kind}', 'h', flat(at(pts)))
        if not b: triangles(f'wear{kind}', faces, lambda c: c[1:]); put_weights(f'wear{kind}', weights); put(f'wear{kind}.zone', 'B', zone)
    print('body', b, 'eyes at', round(at([joint(V, 'eye.L')])[0][1], 3))
json.dump({'base64': base64.b64encode(bytes(blob)).decode()}, open(os.path.join(OUT, 'humans-data.json'), 'w')); json.dump(META, open(os.path.join(OUT, 'humans.json'), 'w'), separators=(',', ':'))
print(len(REF), 'places,', len(blob)//1024, 'KB; parents', META['parents'])
