# Generates a Momotetsu-style mesh map: squares on a net inside each island,
# stations placed on the net, dead-end spurs for famous spots, ferries between islands.
# Output: mesh.json  (nodes with x,y,type,station ; links with mode)
import json, math, random, sys
from collections import deque

SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 7
H = 0.82            # spacing between squares (grid units; 1 grid = 120 px)
TARGET_JUNC = 0.36  # share of squares that are junctions (3+ ways)
random.seed(SEED)

# --- stations from stations150.py, projected to grid units ---
from stations150 import S as STLIST
# islands east of Java are enlarged (like busy areas in the original) and spaced out.
# (center lon, center lat, scale, new center x)
XF = {'bali': (115.1, -8.45, 1.9, 39.7), 'lombok': (116.3, -8.6, 1.9, 48.4), 'sumbawa': (117.95, -8.55, 1.2, 58.0),
      'komodo': (119.52, -8.6, 1.5, 64.8), 'flores': (121.2, -8.6, 1.2, 72.3), 'madura': (113.4, -7.05, 1.4, None)}
REG_OFF = {'バリ': 'bali', 'ロンボク': 'lombok', 'スンバワ': 'sumbawa', 'コモド・フローレス': 'flores'}
def base(lon, lat): return ((lon - 105.2) * 3.6, -lat * 3.2 - 11)
def proj(lon, lat, isl=None, madura=False):
    if madura: isl = 'madura'
    x, y = base(lon, lat)
    if isl in XF:
        clon, clat, k, nx = XF[isl]; cx, cy = base(clon, clat)
        if isl == 'madura': cy -= 0.8; y -= 0.8
        if nx is None: nx = cx
        return (nx + (x - cx) * k, cy + (y - cy) * k - (0.8 if isl == 'madura' else 0) + (0.8 if isl == 'madura' else 0))
    return (x, y)
MADURA_IDS = {'madura', 'pamekasan', 'sumenep'}
ST, KIND, INFO = {}, {}, {}
for t in STLIST:
    if t['g']: p = (t['lon'], t['lat'])
    else:
        isl = REG_OFF.get(t['region'])
        if t['id'] in ('komodo', 'padar'): isl = 'komodo'
        if t['id'] in ('menjangan', 'nusapenida'): isl = 'bali'
        if t['id'] == 'gili': isl = 'lombok'
        if t['id'] == 'moyo': isl = 'sumbawa'
        p = proj(t['lon'], t['lat'], isl, t['id'] in MADURA_IDS)
    ST[t['id']] = p; KIND[t['id']] = t['kind']; INFO[t['id']] = t
def P(pts, isl=None, madura=False): return [proj(lo, la, isl, madura) for lo, la in pts]
ISLANDS = {
 'sumatra': [(-6.8, 1.6), (-4.6, -0.4), (-1.6, -0.6), (1.2, -0.4), (2.4, 1.2), (2.6, 3.6), (2.4, 5.6), (1.4, 6.8), (0.0, 7.0), (-1.4, 6.6), (-3.6, 6.2), (-5.6, 4.6), (-7.0, 3.2)],
 'bangka': [(3.0, 0.4), (4.6, -0.6), (6.0, -0.2), (6.4, 1.4), (5.6, 2.4), (3.6, 1.9), (2.9, 1.2)],
 'belitung': [(7.4, 1.8), (9.0, 1.3), (10.6, 2.0), (10.6, 3.5), (8.8, 3.9), (7.4, 3.1)],
 'kalimantan': [(12.4, -2.0), (16.0, -1.8), (18.0, 0.8), (22, 2.6), (26, 2.8), (30, 2.4), (34, 2.6), (38.6, 2.4), (38.8, 4.4), (36.6, 5.8), (33.4, 6.0), (30, 5.0), (26, 5.4), (23.0, 5.2), (19.6, 3.8), (16.4, 2.4), (13.0, 1.6), (12.2, 0.0)],
 'java': P([(105.82, -6.0), (106.05, -5.92), (106.4, -6.0), (106.75, -6.08), (107.05, -5.98), (107.35, -5.95), (107.75, -6.15), (108.2, -6.2), (108.35, -6.25), (108.6, -6.7), (109.0, -6.8), (109.6, -6.85), (110.1, -6.9), (110.45, -6.92),
            (110.62, -6.45), (110.95, -6.4), (111.2, -6.65), (111.7, -6.75), (112.1, -6.82), (112.55, -6.85), (112.8, -7.18), (112.85, -7.5), (113.3, -7.65), (113.85, -7.65), (114.1, -7.7), (114.47, -7.78), (114.47, -8.35),
            (114.6, -8.75), (114.2, -8.68), (113.6, -8.45), (113.0, -8.4), (112.4, -8.36), (111.6, -8.32), (111.0, -8.27), (110.4, -8.12), (109.8, -7.88), (109.0, -7.76), (108.5, -7.82), (108.0, -7.72), (107.4, -7.58),
            (106.8, -7.42), (106.4, -7.07), (105.9, -6.88), (105.25, -6.88), (105.22, -6.6), (105.5, -6.4), (105.78, -6.1)]),
 'madura': P([(112.68, -6.9), (113.4, -6.86), (114.15, -6.88), (114.1, -7.18), (113.3, -7.28), (112.7, -7.2)], madura=True),
 'bali': P([(114.42, -8.08), (114.8, -8.13), (115.1, -8.05), (115.5, -8.18), (115.72, -8.4), (115.5, -8.56), (115.27, -8.76), (115.18, -8.88), (115.05, -8.85), (115.1, -8.7), (114.8, -8.5), (114.42, -8.38)], 'bali'),
 'lombok': P([(116.0, -8.3), (116.35, -8.18), (116.72, -8.33), (116.72, -8.88), (116.3, -8.95), (115.88, -8.82), (116.05, -8.55)], 'lombok'),
 'sumbawa': P([(116.8, -8.43), (117.3, -8.33), (117.8, -8.2), (118.2, -8.08), (118.8, -8.23), (119.18, -8.33), (119.12, -8.77), (118.5, -8.87), (117.8, -8.97), (117.1, -8.92), (116.82, -8.87)], 'sumbawa'),
 'flores': P([(119.8, -8.33), (120.4, -8.28), (121.0, -8.36), (121.7, -8.33), (122.3, -8.38), (122.62, -8.33), (122.52, -8.72), (121.8, -8.97), (120.9, -8.92), (120.2, -8.87), (119.8, -8.72)], 'flores'),
}
SMALL = [k for k, v in KIND.items() if v == 'small']
SPURS = [k for k, v in KIND.items() if v == 'spur']
FERRIES = [('palembang', 'muntok'), ('lampung', 'merak'), ('jakarta', 'pontianak'), ('semarang', 'tanjungputing'), ('surabaya', 'banjarmasin'), ('banyuwangi', 'gilimanuk')]
FERRIES_ALL = FERRIES
BRIDGES = [('surabaya', 'madura')]
SPUR_FROM = {}
SEA_ZONES = {
 'sunda': (-1.0, 6.6, 3.6, 8.8), 'seribu': (4.0, 6.6, 7.8, 8.4), 'bangka': (2.2, -0.8, 12.4, 3.8),
 'karimun': (16.6, 5.0, 21.8, 10.4), 'bawean': (25.0, 5.6, 28.8, 10.8),
}
def bbox(poly): xs = [p[0] for p in poly]; ys = [p[1] for p in poly]; return min(xs), min(ys), max(xs), max(ys)
for a_, b_, nm in [('java', 'bali', 'java_bali'), ('bali', 'lombok', 'bali_lombok'), ('lombok', 'sumbawa', 'lombok_sumbawa'), ('sumbawa', 'flores', 'sumbawa_flores')]:
    A, Bb = bbox(ISLANDS[a_]), bbox(ISLANDS[b_])
    x0 = A[2] - (2.0 if a_ != 'java' else 1.2); x1 = Bb[0] + 2.0
    SEA_ZONES[nm] = (x0, min(A[1] if a_ != 'java' else Bb[1], Bb[1]) - 0.7, x1, max(A[3] if a_ != 'java' else Bb[3], Bb[3]) + 0.5)
for k in ['menjangan', 'lombok_sumbawa_old', 'moyo']: SEA_ZONES.pop(k, None)
mx, my = ST['moyo']; SEA_ZONES['moyo'] = (mx - 2.2, my - 1.4, mx + 2.2, my + 1.0)
SEA_TARGET_JUNC = 0.3
def tiny(c, r=0.32): return [(c[0] + r * math.cos(a * math.pi / 4), c[1] + r * math.sin(a * math.pi / 4)) for a in range(8)]
def home_island(p):
    for k, poly in ISLANDS.items():
        if inside(p, poly): return k
    return min(ISLANDS, key=lambda k: edge_dist(p, ISLANDS[k]))
def inside(pt, poly):
    x, y = pt; c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % len(poly)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def dist_seg(p, a, b):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)
def edge_dist(pt, poly): return min(dist_seg(pt, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))
d = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])

nodes = []   # dict: x,y,island,station
adj = {}
def add_node(x, y, island, station=None):
    nodes.append({'x': x, 'y': y, 'island': island, 'station': station}); adj[len(nodes) - 1] = set(); return len(nodes) - 1
def link(a, b): adj[a].add(b); adj[b].add(a)
def unlink(a, b): adj[a].discard(b); adj[b].discard(a)

station_node = {}
H_ISL = {'kalimantan': 1.25, 'sumatra': 1.1}
H_SEA = 1.1
for isl, poly in ISLANDS.items():
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    Hh = H_ISL.get(isl, H)
    lat = {}
    j = 0
    y = min(ys)
    while y <= max(ys):
        i = 0
        x = min(xs)
        while x <= max(xs):
            jx, jy = x + random.uniform(-0.08, 0.08), y + random.uniform(-0.08, 0.08)
            if inside((jx, jy), poly) and edge_dist((jx, jy), poly) > 0.2:
                if not any(d((jx, jy), ST[s]) < 0.65 for s in SPURS) and not any(d((jx, jy), ST[s]) < 0.9 for s in SMALL):
                    lat[(i, j)] = add_node(jx, jy, isl)
            x += Hh; i += 1
        y += Hh; j += 1
    # square grid neighbours (right and down)
    for (i, j), n in lat.items():
        for k in [(i + 1, j), (i, j + 1)]:
            if k in lat: link(n, lat[k])
    # stations on the net: take over the nearest free lattice square of their island
    for s, p in sorted(ST.items(), key=lambda kv: kv[0]):
        if s in SPURS or s in SMALL or home_island(p) != isl: continue
        cand = [n for n in lat.values() if nodes[n]['station'] is None]
        if not cand: print('NO ROOM on', isl, 'for', s, 'lattice', len(lat)); continue
        best = min(cand, key=lambda n: d((nodes[n]['x'], nodes[n]['y']), p))
        if d((nodes[best]['x'], nodes[best]['y']), p) < 0.3: nodes[best].update({'x': p[0], 'y': p[1]})
        nodes[best]['station'] = s; station_node[s] = best

# drop tiny pieces cut off by the coast (keep the biggest connected part per island)
def components(ns):
    seen, comps = set(), []
    for s in ns:
        if s in seen: continue
        q = deque([s]); seen.add(s); comp = [s]
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v not in seen: seen.add(v); comp.append(v); q.append(v)
        comps.append(comp)
    return comps
alive = set(adj)
for isl in ISLANDS:
    ns = [n for n in alive if nodes[n]['island'] == isl]
    comps = sorted(components(ns), key=len, reverse=True)
    for c in comps[1:]:
        if any(nodes[n]['station'] for n in c): continue
        for n in c:
            for v in list(adj[n]): unlink(n, v)
            alive.discard(n)

# --- prune the triangle net into a Momotetsu-like net ---
def connected_without(a, b):
    q = deque([a]); seen = {a}
    while q:
        u = q.popleft()
        if u == b: return True
        for v in adj[u]:
            if (u, v) in ((a, b), (b, a)): continue
            if v not in seen: seen.add(v); q.append(v)
    return False
def deg(n): return len(adj[n])
land = [n for n in alive]
def junc_share(): return sum(1 for n in land if deg(n) >= 3) / len(land)
edges = [(a, b) for a in land for b in adj[a] if a < b]
random.shuffle(edges)
# pass 1: no square with 5+ ways (stations may keep up to 5)
for a, b in edges:
    lim = lambda n: 5 if nodes[n]['station'] else 4
    if b in adj[a] and (deg(a) > lim(a) or deg(b) > lim(b)) and deg(a) > 2 and deg(b) > 2 and connected_without(a, b): unlink(a, b)
# pass 2: thin out until the target share of junctions; prefer keeping stations as junctions
random.shuffle(edges)
edges.sort(key=lambda e: (nodes[e[0]]['station'] is not None) + (nodes[e[1]]['station'] is not None))
for a, b in edges:
    if junc_share() <= TARGET_JUNC: break
    if b in adj[a] and deg(a) > 2 and deg(b) > 2 and connected_without(a, b): unlink(a, b)

# trim stray dead ends on the net (keep stations)
changed = True
while changed:
    changed = False
    for n in list(alive):
        if adj[n] and len(adj[n]) <= 1 and not nodes[n]['station']:
            for v in list(adj[n]): unlink(n, v)
            alive.discard(n); changed = True

# --- Okinawa-style sea nets ---
land_alive = [n for n in alive if adj[n]]
def on_land(p): return any(inside(p, poly) or edge_dist(p, poly) < 0.3 for poly in ISLANDS.values())
sea_nodes = []
for z, (x0, y0, x1, y1) in SEA_ZONES.items():
    lat = {}
    j, y = 0, y0
    while y <= y1:
        i, x = 0, x0
        while x <= x1:
            p = (x + random.uniform(-0.06, 0.06), y + random.uniform(-0.06, 0.06))
            if not on_land(p): lat[(i, j)] = add_node(p[0], p[1], 'sea:' + z); nodes[lat[(i, j)]]['mode'] = 'sea'
            x += H_SEA; i += 1
        y += H_SEA; j += 1
    for (i, j), n in lat.items():
        for k in [(i + 1, j), (i, j + 1)]:
            if k in lat: link(n, lat[k])
    # small-island stations sit on the sea net
    for st_ in SMALL:
        p = ST[st_]
        if x0 <= p[0] <= x1 and y0 <= p[1] <= y1:
            free = [n for n in lat.values() if nodes[n]['station'] is None]
            b = min(free, key=lambda n: d((nodes[n]['x'], nodes[n]['y']), p))
            nodes[b].update({'x': p[0], 'y': p[1], 'station': st_}); station_node[st_] = b
    # piers: join each island this zone touches with 3 links to the nearest shore squares
    for isl in ISLANDS:
        landn = [m for m in land_alive if nodes[m]['island'] == isl]
        pairs = sorted(((d((nodes[a]['x'], nodes[a]['y']), (nodes[b]['x'], nodes[b]['y'])), a, b) for a in lat.values() for b in landn))
        usedA, usedB, k = [], [], 0
        for dist, a, b in pairs:
            if dist > 2.0 * H_SEA or k >= 3: break
            if a in usedA or b in usedB: continue
            if any(d((nodes[a]['x'], nodes[a]['y']), (nodes[u]['x'], nodes[u]['y'])) < 1.5 * H for u in usedA): continue
            link(a, b); nodes[a]['pier'] = True; usedA.append(a); usedB.append(b); k += 1
    sea_nodes += list(lat.values())
# drop sea pieces that touch nothing
for c in components(sea_nodes):
    if not any(nodes[v].get('mode') != 'sea' for n in c for v in adj[n]) and not any(nodes[n]['station'] for n in c):
        for n in c:
            for v in list(adj[n]): unlink(n, v)
alive |= set(n for n in sea_nodes if adj[n])
# thin the sea nets (keep everything connected)
sea_set = set(n for n in sea_nodes if adj[n])
def sea_junc(): return sum(1 for n in sea_set if deg(n) >= 3) / max(1, len(sea_set))
se = [(a, b) for a in sea_set for b in adj[a] if a < b or b not in sea_set]
random.shuffle(se)
for a, b in se:
    if sea_junc() <= SEA_TARGET_JUNC: break
    if b in adj[a] and deg(a) > 2 and deg(b) > 2 and connected_without(a, b): unlink(a, b)
changed = True
while changed:
    changed = False
    for n in list(sea_set):
        if adj[n] and len(adj[n]) <= 1 and not nodes[n]['station']:
            for v in list(adj[n]): unlink(n, v)
            changed = True

# --- spurs to famous dead ends ---
def chain(a, b, mode, maxn=6, minn=1):
    pa, pb = (nodes[a]['x'], nodes[a]['y']), (nodes[b]['x'], nodes[b]['y'])
    n = max(minn, min(maxn, round(d(pa, pb) / H) - 1))
    prev = a
    for k in range(1, n + 1):
        t = k / (n + 1)
        m = add_node(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, 'sea' if mode == 'sea' else nodes[a]['island'])
        nodes[m]['mode'] = mode
        link(prev, m); prev = m
    link(prev, b)
modes = {}
for s in SPURS:
    p = ST[s]
    sn = add_node(p[0], p[1], 'spur', s); station_node[s] = sn
    pool = [n for n in alive if nodes[n]['island'] != 'sea']
    if s in SPUR_FROM: pool = [station_node[SPUR_FROM[s]]]
    else: pool = [n for n in pool if nodes[n]['island'] == home_island(p)]
    near = min(pool, key=lambda n: d((nodes[n]['x'], nodes[n]['y']), p))
    chain(near, sn, 'land', maxn=2)
for s in SMALL:
    if s not in station_node: p = ST[s]; station_node[s] = add_node(p[0], p[1], 'small', s)
for a, b in FERRIES: chain(station_node[a], station_node[b], 'sea', maxn=5)
for a, b in BRIDGES: chain(station_node[a], station_node[b], 'land', maxn=1)

# --- the whole map must be one network ---
comps = components([n for n in adj if adj[n]])
if len(comps) > 1:
    print('WARNING: map is split into', len(comps), 'parts:', [sorted({nodes[n]['station'] for n in c if nodes[n]['station']}) for c in comps[1:]])

# --- square types (blue/red/yellow/green/shop) ---
used = [n for n in adj if adj[n]]
plain = [n for n in used if not nodes[n]['station']]
random.shuffle(plain)
for k, n in enumerate(plain):
    r = random.random()
    nodes[n]['type'] = 'plus' if r < 0.5 else 'minus' if r < 0.72 else 'card' if r < 0.9 else 'event'
# card shops: about one per region, on a junction square
for isl, cnt in [('java', 9), ('kalimantan', 2), ('sumatra', 1), ('bali', 2), ('lombok', 1), ('sumbawa', 1), ('flores', 1), ('bangka', 1)]:
    js = [n for n in plain if nodes[n]['island'] == isl and deg(n) >= 3]
    for n in random.sample(js, min(cnt, len(js))): nodes[n]['type'] = 'shop'

# --- metrics ---
idx = {n: i for i, n in enumerate(used)}
links = sorted({(min(a, b), max(a, b)) for a in used for b in adj[a]})
deg_ = {n: deg(n) for n in used}
J = [n for n in used if deg_[n] >= 3]
key = lambda n: deg_[n] != 2
lens = []; seen = set()
for s in [n for n in used if key(n)]:
    for nb in adj[s]:
        prev, cur, l = s, nb, 1
        while not key(cur):
            nx = next(x for x in adj[cur] if x != prev); prev, cur, l = cur, nx, l + 1
        idk = (min(s, cur), max(s, cur), l)
        if idk not in seen: seen.add(idk); lens.append(l)
def girth(s):
    dd, par, q, best = {s: 0}, {s: None}, deque([s]), 10 ** 9
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dd: dd[v] = dd[u] + 1; par[v] = u; q.append(v)
            elif par[u] != v: best = min(best, dd[u] + dd[v] + 1)
    return best
gs = sorted(girth(n) for n in J)
gs = [g for g in gs if g < 10 ** 9]
land_used = [n for n in used if nodes[n].get('mode') != 'sea']
metrics = {
 'squares': len(used), 'stations': sum(1 for n in used if nodes[n]['station']), 'links': len(links), 'loops': len(links) - len(used) + 1,
 'junction_share': round(sum(1 for n in land_used if deg_[n] >= 3) / len(land_used), 3),
 'avg_straight': round(sum(lens) / len(lens), 2), 'max_straight': max(lens),
 'shortest_loop': gs[0], 'median_loop': gs[len(gs) // 2],
 'dead_ends': sum(1 for n in used if deg_[n] == 1),
}
out = {
 'grid': 120, 'metrics': metrics, 'islands': dict(ISLANDS, **{'tiny_' + s: tiny(ST[s]) for s in SMALL}),
 'nodes': [{'id': i, 'x': round(nodes[n]['x'], 3), 'y': round(nodes[n]['y'], 3), 'type': 'city' if nodes[n]['station'] else nodes[n].get('type', 'plus'),
            'station': nodes[n]['station'], 'sea': nodes[n].get('mode') == 'sea'} for n, i in idx.items()],
 'links': [[idx[a], idx[b], 'sea' if (nodes[a].get('mode') == 'sea' or nodes[b].get('mode') == 'sea') else 'land'] for a, b in links],
}
out['stations'] = [{'id': k, 'ja': INFO[k]['ja'], 'idn': INFO[k]['idn'], 'ic': INFO[k]['ic'], 'region': INFO[k]['region'], 'feat': INFO[k]['feat'], 'kind': INFO[k]['kind']} for k in INFO]
json.dump(out, open('mesh.json', 'w'), ensure_ascii=False)
print(json.dumps(metrics, ensure_ascii=False))
