# Map v5 — like the original game: every track, ship lane and air route runs straight up/down or left/right.
# All squares lie on one fine lattice (unit U). Land: a square net, thinned out. Sea and air: routes found around the land,
# with a square at every corner. usage: python3 gen_map5.py [seed]  → writes ../src/data_map.js
import json, math, random, sys, os, heapq
from collections import deque, Counter
import numpy as np
from scipy.optimize import linear_sum_assignment
sys.argv = [sys.argv[0]] + sys.argv[1:]
from map_src import *
SEED = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 11
random.seed(SEED)
U = 0.42
STEP = {'kalimantan': 4, 'papua': 4, 'sumatra': 3, 'sulawesi': 3, 'halmahera': 3, 'seram': 3, 'timor': 3, 'sumba': 3, 'flores': 2, 'sumbawa': 2, 'lombok': 2, 'bali': 2, 'java': 2, 'bangka': 2, 'belitung': 2, 'madura': 2}
TH = {'java': .40, 'papua': .40, 'kalimantan': .42, 'sumatra': .42, 'sulawesi': .42, 'sumbawa': .40, 'flores': .42}; TH_DEF = .46
AIRPORTS = ['medan', 'padang', 'tangerang', 'bali', 'balikpapan', 'makassar', 'manado', 'kupang', 'ambon', 'jayapura']
AIR = [('medan', 'tangerang'), ('padang', 'bali'), ('tangerang', 'makassar'), ('bali', 'kupang'), ('makassar', 'ambon'), ('balikpapan', 'manado'), ('manado', 'jayapura'), ('kupang', 'ambon')]
AIR_GAP = 19
AIR_SIDE = {'tangerang': (0, -1), 'medan': (1, 0), 'jayapura': (0, -1), 'padang': (-1, 0), 'manado': (0, -1)}   # which shore the airport stands on

# ---------- geometry ----------
d = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
def inside(pt, poly):
    x, y = pt; c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % len(poly)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def dist_seg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
def edge_dist(pt, poly): return min(dist_seg(pt, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))
BOX = {k: (min(p[0] for p in v), min(p[1] for p in v), max(p[0] for p in v), max(p[1] for p in v)) for k, v in ISLANDS.items()}
def home(p):
    for k, poly in ISLANDS.items():
        if inside(p, poly): return k
    return min(ISLANDS, key=lambda k: edge_dist(p, ISLANDS[k]))
G = lambda c: (c[0] * U, c[1] * U)
Q = lambda p: (round(p[0] / U), round(p[1] / U))
# land / coast map on the fine lattice
airn = {}
X0, X1, Y0, Y1 = -72, 350, -62, 84
LAND, COAST = {}, set()
for k, poly in ISLANDS.items():
    b = BOX[k]
    for x in range(math.floor(b[0] / U) - 2, math.ceil(b[2] / U) + 3):
        for y in range(math.floor(b[1] / U) - 2, math.ceil(b[3] / U) + 3):
            p = G((x, y))
            if inside(p, poly): LAND[(x, y)] = k
            elif edge_dist(p, poly) < .38: COAST.add((x, y))
COAST -= set(LAND)

nodes, adj, at, line = [], {}, {}, {}      # at: lattice point → square, line: lattice point → links drawn over it
cell = lambda n: nodes[n]['c']
def add(c, island, station=None, mode='land'):
    assert c not in at, (c, station, nodes[at[c]]); nodes.append({'c': c, 'island': island, 'station': station, 'mode': mode}); n = len(nodes) - 1; adj[n] = set(); at[c] = n; return n
def between(a, b):
    (x, y), (u, v) = cell(a), cell(b); assert x == u or y == v, (cell(a), cell(b))
    if x == u: return [(x, t) for t in range(min(y, v) + 1, max(y, v))]
    return [(t, y) for t in range(min(x, u) + 1, max(x, u))]
def link(a, b):
    if b in adj[a]: return
    adj[a].add(b); adj[b].add(a)
    for c in between(a, b): line.setdefault(c, set()).add((min(a, b), max(a, b)))
def unlink(a, b):
    adj[a].discard(b); adj[b].discard(a)
    for c in between(a, b):
        s = line.get(c)
        if s: s.discard((min(a, b), max(a, b)))
        if s is not None and not s: del line[c]
deg = lambda n: len(adj[n])
def comps_of(ns):
    seen, out = set(), []
    for s in ns:
        if s in seen: continue
        q = deque([s]); seen.add(s); c = [s]
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v not in seen: seen.add(v); c.append(v); q.append(v)
        out.append(c)
    return out
def near_without(a, b):
    q = deque([a]); seen = {a}
    while q:
        u = q.popleft()
        for v in adj[u]:
            if (u == a and v == b) or v in seen: continue
            if v == b: return True
            seen.add(v); q.append(v)
    return False
def kill(n):
    for v in list(adj[n]): unlink(n, v)
    if at.get(cell(n)) == n: del at[cell(n)]
def trim(ns):
    ch = True
    while ch:
        ch = False
        for n in ns:
            if adj[n] and deg(n) <= 1 and not nodes[n]['station'] and not nodes[n].get('keep'): kill(n); ch = True
def thin(ns, target):
    ns = list(ns); S = set(ns); E = [(a, b) for a in ns for b in adj[a] if a < b and b in S]
    random.shuffle(E); E.sort(key=lambda e: (nodes[e[0]]['station'] is not None) + (nodes[e[1]]['station'] is not None) + random.random() * .9)
    J = sum(1 for n in ns if deg(n) >= 3)
    for a, b in E:
        if J <= target * len(ns): break
        if b in adj[a] and deg(a) > 2 and deg(b) > 2 and near_without(a, b): J -= (deg(a) == 3) + (deg(b) == 3); unlink(a, b)

# ---------- route finder on the lattice ----------
DIRS = [(1, 0), (0, 1), (-1, 0), (0, -1)]
def route(srcs, dsts, kind, homes=(), ban=(), gap=2):
    """cheapest path of right angles. srcs/dsts: {square: extra cost}. kind: land / sea / air. returns the list of lattice points"""
    goal = {cell(n): c for n, c in dsts.items()}; ban = set(ban)
    gx = [c[0] for c in goal]; gy = [c[1] for c in goal]; bx = (min(gx), min(gy), max(gx), max(gy))
    hz = lambda x, y: max(bx[0] - x, 0, x - bx[2]) + max(bx[1] - y, 0, y - bx[3])
    pq, best, par = [], {}, {}
    for n, c in srcs.items(): s = (cell(n), -1); best[s] = c; heapq.heappush(pq, (c + hz(*cell(n)), c, s))
    start = {cell(n) for n in srcs}
    while pq:
        f, c, s = heapq.heappop(pq)
        if c > best.get(s, 1e9): continue
        (x, y), o = s
        if o == -9:
            out = []; s = par[s]
            while s: out.append(s[0]); s = par.get(s)
            return out[::-1]
        if (x, y) in goal and o != -1:
            t = ((x, y), -9); w = c + goal[(x, y)]
            if w < best.get(t, 1e9): best[t] = w; par[t] = s; heapq.heappush(pq, (w, w, t))
            continue
        for i, (dx, dy) in enumerate(DIRS):
            if o != -1 and (i + 2) % 4 == o: continue
            p = (x + dx, y + dy)
            if not (X0 <= p[0] <= X1 and Y0 <= p[1] <= Y1) or p in ban: continue
            turn = o != -1 and i != o; w = c + 1 + ((9 if kind == 'air' else 2.2) if turn else 0)
            here_land = (x, y) in LAND
            if kind == 'air' and turn: w += max((14 * (6 - max(abs(x - cell(q)[0]), abs(y - cell(q)[1]))) for q in airn.values()), default=0) if any(max(abs(x - cell(q)[0]), abs(y - cell(q)[1])) < 6 for q in airn.values()) else 0
            if p in goal: pass
            elif kind == 'air':
                if p in at or p in LAND: continue
                if p in COAST: w += 3
                near = min((abs(a) + abs(b) for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0, 1, 2) if (p[0] + a, p[1] + b) in LAND or (p[0] + a, p[1] + b) in at), default=9)
                w += {0: 6, 1: 5, 2: 2.5, 3: 1}.get(near, 0)
                if p in line: w += 1.5
                if turn and ((x, y) in line or any((x + a, y + b) in at for a in (-1, 0, 1) for b in (-1, 0, 1)) and (x, y) not in start): continue
            else:
                k = LAND.get(p)
                if k and k not in homes: continue
                if p in at:
                    m = at[p]
                    if nodes[m]['station'] or nodes[m]['mode'] != kind or deg(m) >= 4 or (nodes[m]['mode'] == 'air'): continue
                    w += .4
                elif p in line:
                    e = next(iter(line[p])); vert = cell(e[0])[0] == cell(e[1])[0]
                    if vert == (dx == 0): continue                                   # along another line
                    if nodes[e[0]]['mode'] != kind and nodes[e[1]]['mode'] != kind: continue
                    if len(line[p]) > 1 or any((p[0] + a, p[1] + b) in at for a, b in DIRS): continue
                    w += .8
                else:
                    if any((p[0] + a, p[1] + b) in at and (p[0] + a, p[1] + b) not in goal and (p[0] + a, p[1] + b) not in start for a, b in DIRS): w += 2.5
                    if any((p[0] + a, p[1] + b) in line for a, b in DIRS): w += 1.6
                if kind == 'sea': w += 3.2 if k else 1 if p in COAST else 0
                if turn and (x, y) not in at and ((x, y) in line or here_land and kind == 'sea' or any((x + a, y + b) in at for a, b in DIRS)): continue
            t = (p, i)
            if w < best.get(t, 1e9): best[t] = w; par[t] = s; heapq.heappush(pq, (w + hz(*p), w, t))
    return None
def lay(path, kind, step, tag='sea'):
    """put squares on a found path: corners, crossings, old squares, and evenly between them"""
    must = [0]
    for i in range(1, len(path) - 1):
        a, b, c = path[i - 1], path[i], path[i + 1]
        if b in at or (b in line and kind != 'air') or (a[0] - b[0], a[1] - b[1]) != (b[0] - c[0], b[1] - c[1]): must.append(i)
    must.append(len(path) - 1); idx = []
    for i, k in zip(must, must[1:]):
        idx.append(i); L = k - i; n = max(0, round(L / step) - 1)
        if n and L / (n + 1) < 2: n = L // 2 - 1
        for t in range(1, n + 1):
            q = i + round(L * t / (n + 1))
            if kind != 'land' and path[q] in LAND: continue
            if kind == 'air' and any((path[q][0] + a, path[q][1] + b) in at or (path[q][0] + a, path[q][1] + b) in line for a in (-1, 0, 1) for b in (-1, 0, 1)):
                q = next((r for r in (q - 1, q + 1, q - 2, q + 2, q + 3, q - 3) if i + 2 < r < k - 2 and path[r] not in LAND and not any((path[r][0] + a, path[r][1] + b) in at or (path[r][0] + a, path[r][1] + b) in line for a in (-1, 0, 1) for b in (-1, 0, 1))), None)
                if q is None: continue
            idx.append(q)
    if kind == 'air': idx = [q for q in idx if q in must or all(max(abs(path[q][0] - cell(m)[0]), abs(path[q][1] - cell(m)[1])) >= 5 for m in airn.values())]
    idx.append(must[-1]); idx = sorted(set(idx)); seq = []
    for q in idx:
        c = path[q]
        if c in at: n = at[c]
        else:
            old = [] if kind == 'air' else list(line.get(c, ()))
            for a, b in old: unlink(a, b)
            n = add(c, tag, None, kind); nodes[n]['keep'] = True
            for a, b in old: link(a, n); link(n, b)
        if not seq or seq[-1] != n: seq.append(n)
    for a, b in zip(seq, seq[1:]): link(a, b)
    return seq

# ---------- land nets ----------
SMALL = [k for k in ST if KIND[k] == 'small']; SPURS = [k for k in ST if KIND[k] == 'spur']; LANDST = [k for k in ST if KIND[k] != 'small']
station_node, land, moved = {}, {}, []
for name, poly in ISLANDS.items():
    st = STEP.get(name, 2); mine = [s for s in LANDST if home(ST[s]) == name]; bestk = None
    for ox in range(st):            # the offset of the net that fits the real places best
        for oy in range(st):
            pts = [c for c, k in LAND.items() if k == name and (c[0] - ox) % st == 0 and (c[1] - oy) % st == 0 and edge_dist(G(c), poly) > .17]
            if len(pts) < len(mine): continue
            sc = sum(min(d(G(c), ST[s]) for c in pts) for s in mine) - .012 * len(pts)
            if bestk is None or sc < bestk[0]: bestk = (sc, pts)
    lat = {}
    for c in bestk[1]: lat[c] = add(c, name)
    for c, n in lat.items():
        for z in ((c[0] + st, c[1]), (c[0], c[1] + st)):
            if z in lat and all(LAND.get(p) == name or p in COAST for p in between(n, lat[z])): link(n, lat[z])
    cs = sorted(comps_of(list(lat.values())), key=len, reverse=True); keep = set(cs[0])
    for c in cs[1:]:
        big = len(c) >= 3 or name in ('sulawesi', 'halmahera')
        p = route({n: 0 for n in c}, {n: 0 for n in keep}, 'land', (name,)) if big else None
        if p and len(p) < 5 * st: lay(p, 'land', st, name); keep |= set(c)
        else:
            for n in c: kill(n)
    comp = next(c for c in comps_of(list(keep)) if next(iter(keep)) in c); ns = sorted(n for n in comp)
    if mine:
        C = np.array([[d(G(cell(n)), ST[s]) ** 1.6 + (0 if deg(n) > 1 else .3) for n in ns] for s in mine]); assert len(mine) <= len(ns), (name, len(mine), len(ns))
        for r, c in zip(*linear_sum_assignment(C)):
            s, n = mine[r], ns[c]; moved.append((round(d(G(cell(n)), ST[s]), 2), s)); nodes[n]['station'] = s; station_node[s] = n
    thin(ns, TH.get(name, TH_DEF)); trim(ns)
    land[name] = [n for n in ns if adj[n]]
for s in SPURS:                    # famous dead ends keep one track
    n = station_node[s]
    for v in sorted(adj[n], key=lambda v: (nodes[v]['station'] is not None, deg(v) <= 2)):
        if deg(n) > 1 and deg(v) > 2 and near_without(n, v): unlink(n, v)
# ---------- small islands ----------
def blob(s):
    rx, ry = SIZE.get(s, (.36, .33)); c = G(cell(station_node[s])); r = random.Random(s); out = []; n = 12 if max(rx, ry) > .45 else 9
    for i in range(n):
        a = i / n * 2 * math.pi; k = r.uniform(.86, 1.12); out.append((c[0] + (rx + .06) * k * math.cos(a), c[1] + (ry + .06) * k * math.sin(a)))
    return out
for s in SMALL:
    q = Q(ST[s]); c = min(((d((x, y), q), (x, y)) for x in range(q[0] - 7, q[0] + 8) for y in range(q[1] - 7, q[1] + 8)
        if (x, y) not in LAND and not any((x + a, y + b) in LAND or (x + a, y + b) in at for a in range(-1, 2) for b in range(-1, 2)) and all(max(abs(cell(station_node[o])[0] - x), abs(cell(station_node[o])[1] - y)) >= 3 for o in SMALL if o in station_node)))[1]
    n = add(c, 'small', s, 'sea'); nodes[n]['keep'] = True; station_node[s] = n; moved.append((round(d(G(c), ST[s]), 2), s))
BLOBS = {s: blob(s) for s in SMALL}
for s, b in BLOBS.items():
    c = cell(station_node[s])
    for x in range(c[0] - 4, c[0] + 5):
        for y in range(c[1] - 4, c[1] + 5):
            if (x, y) != c and inside(G((x, y)), b): COAST.add((x, y))
# ---------- ship lanes ----------
def port(s):           # the station itself, or a square on the shore close to it
    n = station_node[s]
    if nodes[n]['mode'] == 'sea': return ({n: 0} if deg(n) < 4 else {m: 4 for m in adj[n] if deg(m) < 4 and not nodes[m]['station']}), ('small',)
    isl_ = nodes[n]['island']; out = {n: 0}
    for m in land[isl_]:
        q = abs(cell(m)[0] - cell(n)[0]) + abs(cell(m)[1] - cell(n)[1])
        if 0 < q <= 9 and deg(m) < 4 and adj[m] and KIND.get(nodes[m]['station'] or '') != 'spur': out[m] = 1.2 * q + (0 if nodes[m]['station'] else 1)
    if deg(n) >= 4 or KIND[s] == 'spur': out.pop(n, None)
    return out, (isl_,)
SEASTEP = 5; fails = []
def ship(pts, loop=False):
    """a lane through the given stations / points; loop = lay a second lane beside the first, so that there is a choice of ways"""
    A, ha = port(pts[0]); B, hb = port(pts[-1]); homes = set(ha + hb) - {'small'}
    if len(pts) > 2:       # free points on the open sea: go there first
        q = Q(pts[1]); p1 = None
        for r in range(0, 6):
            c = [(x, y) for x in range(q[0] - r, q[0] + r + 1) for y in range(q[1] - r, q[1] + r + 1) if (x, y) not in LAND and (x, y) not in COAST and ((x, y) not in line) and not any((x + a, y + b) in at for a in (-1, 0, 1) for b in (-1, 0, 1))]
            if c: p1 = min(c, key=lambda c: d(c, q)); break
        m = add(p1, 'sea', None, 'sea'); nodes[m]['keep'] = True
        p = route(A, {m: 0}, 'sea', homes)
        if p: lay(p, 'sea', SEASTEP); p2 = route({m: 0}, port(pts[-1])[0], 'sea', homes)
        if p and p2: lay(p2, 'sea', SEASTEP); return
        nodes[m]['keep'] = False; trim(range(len(nodes)))
        if adj[m] or at.get(p1) == m: kill(m)
        for n in range(len(nodes)):
            if nodes[n]['mode'] == 'sea' and not nodes[n]['station'] and deg(n) <= 1: nodes[n]['keep'] = False
        trim(range(len(nodes))); pts = [pts[0], pts[-1]]; A, ha = port(pts[0]); B, hb = port(pts[-1])
    p = route(A, B, 'sea', homes)
    if not p: fails.append(pts); return
    seq = lay(p, 'sea', SEASTEP)
    if loop:
        ban = set(p[1:-1]) | {(x + a, y + b) for x, y in p[2:-2] for a, b in DIRS}
        A, _ = port(pts[0]); B, _ = port(pts[-1]); ban -= {cell(n) for n in list(A) + list(B)}
        q = route(A, B, 'sea', homes, ban)
        if q and len(q) < 2.6 * len(p) + 10: lay(q, 'sea', SEASTEP)
segs = []
for way, r in SEA:
    i0 = 0
    for i in range(1, len(way)):
        if isinstance(way[i], str): segs.append((way[i0:i + 1], r >= 1)); i0 = i
def seglen(w): p = [ST[q] if isinstance(q, str) else q for q in w]; return sum(d(a, b) for a, b in zip(p, p[1:]))
for w, lp in sorted(segs, key=lambda e: seglen(e[0])):
    while len(w) > 3: w = [w[0], w[len(w) // 2], w[-1]]
    ship(w, lp)
for a, b, n in sorted(FERRIES, key=lambda e: seglen(e[:2])): ship([a, b])
again, fails = [w for w in fails], []
for w in again: ship([w[0], w[-1]])
for a, b in BRIDGES:
    p = route({station_node[a]: 0}, {station_node[b]: 0}, 'land', ('java', 'madura')); lay(p, 'land', 2, 'java')
def prune():
    for n in range(len(nodes)):
        if nodes[n]['mode'] == 'sea' and not nodes[n]['station']: nodes[n]['keep'] = False
    trim(range(len(nodes)))
prune()
# small islands with a single lane get a second one to the nearest sea square or island
for s in SMALL:
    n = station_node[s]
    if deg(n) >= 2: continue
    c = [m for m in range(len(nodes)) if adj[m] and m != n and nodes[m]['mode'] == 'sea' and m not in adj[n] and deg(m) < 4 and 3 < d(cell(m), cell(n)) < 14]
    if c:
        p = route({n: 0}, {m: 0 for m in c}, 'sea', (), {q for v in adj[n] for q in between(n, v)} | {cell(v) for v in adj[n]})
        if p and len(p) < 20: lay(p, 'sea', SEASTEP)
prune()
used = [n for n in range(len(nodes)) if adj[n]]
cs = sorted(comps_of(used), key=len, reverse=True)
while len(cs) > 1:
    c = cs[1]; hs = {nodes[n]['island'] for n in c} | {nodes[n]['island'] for n in cs[0]}
    p = route({n: 0 for n in c if deg(n) < 4}, {n: 0 for n in cs[0] if deg(n) < 4}, 'sea', hs); print('joined', [nodes[n]['station'] for n in c if nodes[n]['station']][:5], len(p)); lay(p, 'sea', SEASTEP)
    used = [n for n in range(len(nodes)) if adj[n]]; cs = sorted(comps_of(used), key=len, reverse=True)
# ---------- air routes: over the sea only, few squares, long jumps ----------
for s in AIRPORTS:         # the airport is a square of its own at the water's edge, joined to the tracks near its town
    isl_ = nodes[station_node[s]]['island']; best = None; small = isl_ == 'small'
    if small and deg(station_node[s]) >= 4:
        for v in sorted(adj[station_node[s]], key=lambda v: len(between(station_node[s], v))):
            if near_without(station_node[s], v): unlink(station_node[s], v); trim(range(len(nodes))); break
    for n in ([station_node[s]] if small else [n for n in land[isl_] if adj[n]]):
        if deg(n) >= 4 or KIND.get(nodes[n]['station'] or '') == 'spur': continue
        for dx, dy in ([AIR_SIDE[s]] if s in AIR_SIDE else DIRS):
            c = cell(n)
            for k in range(1, 9):
                c = (c[0] + dx, c[1] + dy)
                if c in at or c in line: break
                if k < 2 or c in LAND or c in COAST and small or any((c[0] + u, c[1] + v) in at or not small and (c[0] + u, c[1] + v) in line for u in (-1, 0, 1) for v in (-1, 0, 1) if (u, v) != (-dx, -dy)): continue
                op = sum(all((c[0] + a * t, c[1] + b * t) not in LAND and (c[0] + a * t, c[1] + b * t) not in COAST and (c[0] + a * t, c[1] + b * t) not in at and (c[0] + a * t, c[1] + b * t) not in line for t in range(1, 7)) for a, b in DIRS if (a, b) != (-dx, -dy))
                sc = -1.6 * op + d(G(c), ST[s]) + .25 * k + (.8 if nodes[n]['station'] and not small else 0)
                if best is None or sc < best[0]: best = (sc, n, c)
    if not best: print('NO AIRPORT', s); continue
    m = add(best[2], isl_ if not small else 'sea', None, 'land' if not small else 'sea'); nodes[m]['keep'] = True; nodes[m]['type'] = 'airport'; nodes[m]['id'] = 'ap_' + s; link(best[1], m); airn[s] = m; print('airport', s, round(best[0], 1), nodes[best[1]]['station'])
for a, b in sorted(AIR, key=lambda e: d(ST[e[0]], ST[e[1]])):
    p = route({airn[a]: 0}, {airn[b]: 0}, 'air')
    if not p: print('NO AIR', a, b); continue
    q = lay(p, 'air', AIR_GAP, 'air'); print('air', a, b, len(q) - 1, 'squares,', len(p), 'long')
used = [n for n in range(len(nodes)) if adj[n]]
# ---------- square types ----------
plain = [n for n in used if not nodes[n]['station']]; random.shuffle(plain)
pos = lambda n: G(cell(n))
for n in plain:
    if nodes[n].get('type') == 'airport': continue
    r = random.random(); nodes[n]['type'] = ('plus' if r < .6 else 'card') if nodes[n]['mode'] == 'air' else 'plus' if r < .5 else 'minus' if r < .72 else 'card' if r < .9 else 'event'
def far_pick(c, cnt, gap):
    out = []; random.shuffle(c)
    for n in c:
        if len(out) >= cnt: break
        if all(d(pos(n), pos(o)) > gap for o in out): out.append(n)
    return out
import re
src4 = open(os.path.join(HERE, 'gen_map4.py'), encoding='utf8').read(); SHOPS = eval(re.search(r"for name, cnt, gap in (\[.*?\]):\n    for n in far_pick", src4, re.S).group(1))
for name, cnt, gap in SHOPS:
    for n in far_pick([n for n in plain if nodes[n]['island'] == name and deg(n) >= 3 and nodes[n]['type'] != 'airport'], cnt, gap): nodes[n]['type'] = 'shop'
# ---------- metrics ----------
E = sorted({(min(a, b), max(a, b)) for a in used for b in adj[a]}); J = [n for n in used if deg(n) >= 3]; cs = comps_of(used)
per = Counter(nodes[n]['island'] for n in used); pj = Counter(nodes[n]['island'] for n in J)
print('squares', len(used), 'air', sum(nodes[n]['mode'] == 'air' for n in used), 'stations', len(station_node), 'links', len(E), 'loops', len(E) - len(used) + len(cs), 'junction', round(len(J) / len(used), 3), 'dead ends', [nodes[n]['station'] or cell(n) for n in used if deg(n) == 1], 'parts', len(cs), 'max', max(deg(n) for n in used))
print({k: (per[k], round(pj[k] / per[k], 2)) for k in per}); print('fails', fails)
print('moved most', sorted(moved, reverse=True)[:14], 'mean', round(sum(m[0] for m in moved) / len(moved), 2)); print('missing', [s for s in ST if s not in station_node or not adj[station_node[s]]])
bad = [(a, b) for a, b in E if cell(a)[0] != cell(b)[0] and cell(a)[1] != cell(b)[1]]; print('slanted', len(bad))
# ---------- write ----------
nid, q = {}, 0
for n in used: nid[n] = nodes[n]['station'] or nodes[n].get('id') or ('a%d' if nodes[n]['mode'] == 'air' else 'q%d') % q; q += not nodes[n]['station']
R1 = lambda v: round(v * 120, 1)
def mode(a, b): m = {nodes[a]['mode'], nodes[b]['mode']}; return 'a' if 'air' in m else 's' if 'sea' in m else 'l'
data = {'stations': [dict(id=s, ja=t['ja'], idn=t['idn'], ic=t['ic'], airport=s in AIRPORTS, region=t['region'], feat=t['feat']) for s, t in INFO.items()],
        'nodes': [[nid[n], R1(pos(n)[0]), R1(pos(n)[1]), 'city' if nodes[n]['station'] else nodes[n]['type']] for n in used],
        'links': [[nid[a], nid[b], mode(a, b)] for a, b in E],
        'islands': dict({k: [[R1(x), R1(y)] for x, y in v] for k, v in ISLANDS.items()}, **{'tiny_' + s: [[R1(x), R1(y)] for x, y in b] for s, b in BLOBS.items()})}
if '--dry' not in sys.argv:
    open(os.path.join(HERE, '../src/data_map.js'), 'w', encoding='utf8').write('// ===== Nusantara map (generated by meshgen/gen_map5.py — do not edit by hand) =====\n{\nconst NUSA_MAP = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = NUSA_MAP; else globalThis.NUSA_MAP = NUSA_MAP;\n}\n")
json.dump(data, open(os.environ.get('MAPOUT', '/tmp/map5.json'), 'w'), ensure_ascii=False)
