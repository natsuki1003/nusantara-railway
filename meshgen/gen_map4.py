# Map v4 — all of Indonesia. Reads stations150.py + st_new*.txt, writes ../src/data_map.js
# usage: python3 gen_map4.py [seed]     (1 grid = 120 px)
import json, math, random, sys, os
from collections import deque, Counter
import numpy as np
from scipy.optimize import linear_sum_assignment
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 11
random.seed(SEED)
from stations150 import S as OLD
from stations_new import load
HERE = os.path.dirname(os.path.abspath(__file__))

# ---------- projections (lon/lat → grid) ----------
def j(lon, lat): return ((lon - 105.2) * 4.1, -lat * 3.7 - 14)
def isl(clon, clat, cx, cy, kx, ky): return lambda lon, lat: (cx + (lon - clon) * kx, cy - (lat - clat) * ky)
def sum_(lon, lat): return ((lon - 105.3) * 2.0, 6.2 - (lat + 5.4) * 2.25)
def sul(lon, lat): return ((lon - 118.8) * 4 + 58, -lat * 2.7 - 6.5)
XF = {'java': j, 'madura': lambda lo, la: (isl(113.4, -7.05, 33.8, 11.0, 5.4, 5.0))(lo, la),
      'bali': isl(115.1, -8.45, 46.4, 17.3, 9.0, 8.0), 'lombok': isl(116.3, -8.6, 58.4, 17.8, 9.4, 8.4),
      'sumbawa': isl(117.95, -8.55, 71, 17.6, 5.4, 5.6), 'flores': isl(121.4, -8.6, 91.2, 17.8, 5.2, 5.2), 'sumatra': sum_, 'sulawesi': sul}
KAL_DX = 2.0
REG = {'バリ': 'bali', 'ロンボク': 'lombok', 'スンバワ': 'sumbawa', 'コモド・フローレス': 'flores', 'スマトラ北部': 'sumatra', 'スマトラ中部': 'sumatra', 'スマトラ南部': 'sumatra',
       'スラウェシ南部': 'sulawesi', 'スラウェシ中・西部': 'sulawesi', 'スラウェシ北部': 'sulawesi', 'スラウェシ南東部': 'sulawesi'}
OLD_LL = {'bengkulu': (102.45, -3.8), 'pagaralam': (103.25, -4.05), 'lahat': (103.6, -3.75), 'palembang': (104.75, -2.95), 'krui': (103.95, -5.15), 'waykambas': (105.7, -4.9), 'lampung': (105.2, -5.35)}
OVER = {'pahawang': (-1.5, 8.7), 'krakatau': (1.0, 9.3), 'komodo': (79.3, 16.2), 'padar': (79.3, 18.6), 'rinca': (81.3, 19.4), 'menjangan': (41.4, 13.2), 'gili': (55.4, 14.4),
        'seribu': (6.0, 6.4), 'karimunjawa': (21.6, 6.9), 'bawean': (30.6, 7.2), 'kiluan': (-1.0, 6.9), 'moyo': (68.4, 15.0), 'satonda': (71.4, 14.0), 'bungin': (65.6, 15.2)}
RENAME_REG = {'pontianak': 'カリマンタン西・中部', 'singkawang': 'カリマンタン西・中部', 'tanjungputing': 'カリマンタン西・中部', 'palangkaraya': 'カリマンタン西・中部'}
MADURA = {'madura', 'pamekasan', 'sumenep'}
ST, INFO = {}, {}
for t in OLD + load():
    s = t['id']; r = t['region']
    if r == 'カリマンタン': r = RENAME_REG.get(s, 'カリマンタン南・東部')
    if r == 'カリマンタン東・北部' or s in ('amuntai', 'kotabaru'): r = 'カリマンタン南・東部'
    t['region'] = r
    if s in OVER: p = OVER[s]
    elif s in OLD_LL: p = sum_(*OLD_LL[s])
    elif t['g']: p = (t['lon'], t['lat'])
    else: p = XF['madura' if s in MADURA else REG.get(r, 'java')](t['lon'], t['lat'])
    if r.startswith('カリマンタン'): p = (p[0] + KAL_DX, p[1])
    assert s not in ST, s
    ST[s] = p; INFO[s] = t
KIND = {k: v['kind'] for k, v in INFO.items()}
def P(k, pts): return [XF[k](*p) for p in pts]

ISLANDS = {
 'sumatra': P('sumatra', [(95.1, 5.65), (95.9, 5.6), (97.2, 5.4), (97.95, 5.0), (98.4, 4.35), (99.0, 3.85), (100.0, 3.2), (100.6, 2.6), (101.0, 2.1), (101.7, 1.9), (102.4, 1.4), (103.2, .65), (103.75, .1), (103.8, -.9), (104.45, -1.1), (104.55, -1.8), (104.95, -2.2),
     (106.0, -2.8), (106.05, -4.2), (106.05, -5.3), (105.8, -5.9), (105.3, -5.75), (104.7, -5.95), (104.2, -5.65), (103.6, -5.1), (102.9, -4.55), (102.1, -3.9), (101.4, -3.2), (100.9, -2.5), (100.5, -1.7), (100.05, -.95), (99.6, -.1), (98.95, .3), (98.75, 1.2), (98.4, 1.75), (97.9, 2.1), (97.4, 2.9), (96.8, 3.5), (96.1, 3.85), (95.4, 4.6), (95.0, 5.3)]),
 'bangka': [(3.0, 0.4), (4.6, -0.8), (6.2, -0.4), (7.0, 1.2), (6.6, 2.6), (4.6, 2.2), (2.9, 1.4)],
 'belitung': [(7.8, 1.7), (9.2, 1.1), (10.9, 1.7), (11.0, 3.6), (9.0, 4.1), (7.6, 3.2)],
 'kalimantan': [(x + KAL_DX, y) for x, y in [(12.4, 0), (12.6, -2.5), (12.6, -5.2), (14.2, -6.6), (16, -5.2), (18.5, -4.2), (21.5, -4.6), (24.5, -5.8), (27.5, -7.6), (30, -9.6), (32.5, -12.4), (35.5, -13.4), (38.6, -12.6), (39.8, -10.2), (40.6, -8), (43.8, -6.4), (44.2, -5.0), (42.2, -3.6), (42.2, -1), (41, .8), (40.2, 2.4), (39.2, 4.4), (36.8, 6.2), (33.4, 6.4), (30, 5.4), (26, 5.9), (23, 5.6), (19.6, 4.2), (16.4, 2.8), (13.4, 2)]],
 'java': P('java', [(105.82, -6.0), (106.05, -5.92), (106.4, -6.0), (106.75, -6.08), (107.05, -5.98), (107.35, -5.95), (107.75, -6.15), (108.2, -6.2), (108.35, -6.25), (108.6, -6.7), (109.0, -6.8), (109.6, -6.85), (110.1, -6.9), (110.45, -6.92),
            (110.62, -6.45), (110.95, -6.4), (111.2, -6.62), (111.7, -6.62), (112.1, -6.78), (112.55, -6.85), (112.8, -7.18), (112.85, -7.5), (113.3, -7.65), (113.85, -7.6), (114.1, -7.65), (114.47, -7.78), (114.47, -8.35),
            (114.6, -8.75), (114.2, -8.68), (113.6, -8.45), (113.0, -8.4), (112.4, -8.36), (111.6, -8.32), (111.0, -8.27), (110.4, -8.12), (109.8, -7.88), (109.0, -7.76), (108.5, -7.82), (108.0, -7.72), (107.4, -7.58),
            (106.8, -7.42), (106.4, -7.07), (105.9, -6.88), (105.25, -6.88), (105.22, -6.6), (105.5, -6.4), (105.78, -6.1)]),
 'madura': P('madura', [(112.68, -6.88), (113.4, -6.84), (114.2, -6.86), (114.15, -7.2), (113.3, -7.3), (112.7, -7.22)]),
 'bali': P('bali', [(114.42, -8.05), (114.8, -8.06), (115.1, -8.0), (115.5, -8.15), (115.74, -8.38), (115.55, -8.58), (115.33, -8.74), (115.22, -8.9), (115.02, -8.87), (115.06, -8.7), (114.8, -8.5), (114.4, -8.36)]),
 'lombok': P('lombok', [(116.0, -8.26), (116.35, -8.16), (116.74, -8.3), (116.74, -8.88), (116.3, -8.98), (115.84, -8.86), (116.0, -8.58)]),
 'sumbawa': P('sumbawa', [(116.78, -8.43), (117.2, -8.3), (117.45, -8.36), (117.7, -8.15), (118.2, -8.02), (118.6, -8.2), (118.8, -8.18), (119.2, -8.28), (119.16, -8.8), (118.5, -8.92), (117.8, -9.0), (117.1, -8.98), (116.8, -8.92)]),
 'flores': P('flores', [(119.78, -8.28), (120.4, -8.22), (121.0, -8.3), (121.7, -8.28), (122.3, -8.33), (122.8, -8.08), (123.1, -8.2), (123.0, -8.52), (122.5, -8.74), (121.8, -9.0), (120.9, -8.98), (120.2, -8.92), (119.78, -8.76)]),
 'sulawesi': P('sulawesi', [(119.3, -5.62), (119.25, -4.9), (119.4, -3.95), (119.2, -3.55), (118.75, -3.65), (118.65, -2.7), (119.0, -2.2), (119.2, -1.3), (119.5, -.6), (119.55, .15), (119.8, .9), (120.4, 1.4)]) +
    [(69, -10.4), (72, -10.1), (75.5, -10.0), (78.4, -10.6), (80.4, -12.2), (83.6, -13), (85.2, -11.8), (85, -9.2), (82.8, -7.7), (78.6, -7.4), (75, -7.0), (71, -7.1), (67, -7.4), (64.6, -6.3)] +
    P('sulawesi', [(120.25, -.5), (120.8, -1.25), (121.2, -.78), (122, -.72), (123.2, -.45), (123.6, -1.0), (122.9, -1.4), (122.3, -1.85), (121.95, -2.1), (122.35, -3.0), (122.85, -3.6), (122.8, -4.3), (121.95, -4.95), (121.4, -4.6), (121.2, -3.6), (120.95, -2.95), (120.55, -3.35), (120.5, -4), (120.6, -5), (120.6, -5.72), (120.0, -5.72)]),
 'halmahera': [(91.2, -14), (93, -14.2), (94.6, -12.6), (93.8, -11.2), (95.2, -10.4), (97.4, -11), (97.8, -9.8), (95.8, -9.2), (97.6, -7.4), (97, -6.4), (94.8, -7.2), (93.8, -5.0), (92.2, -5.0), (92.4, -7.6), (91.4, -9), (90.0, -10.2), (90.2, -12)],
 'seram': [(96.4, .4), (98.4, -.8), (101.4, -1.0), (104.2, -.4), (106.2, 1.6), (105.2, 3.2), (102.4, 3.4), (99.4, 3.8), (97.2, 3.4), (96.0, 2.2)],
 'sumba': [(79.0, 22.6), (80.6, 21.0), (83.4, 21.2), (86, 21.0), (88.6, 20.9), (91.0, 22.4), (91.4, 24.4), (89.4, 25.7), (86.6, 25.9), (83.6, 24.9), (81, 25.1), (79.0, 24.3)],
 'timor': [(98.4, 24.8), (99.4, 23.2), (101.6, 22.4), (103.2, 20.8), (106, 20.2), (108.6, 19.2), (111.4, 18.8), (112.6, 20.6), (111.4, 23.2), (108.4, 24.0), (105.4, 24.8), (102.4, 25.6), (99.8, 26.0)],
 'papua': [(111, -4.4), (113.5, -5.4), (116.5, -5.6), (119.6, -5.4), (120.4, -3.6), (119.2, -1.6), (118.0, 0.0), (119.6, 0.6), (121.4, 0.4), (123.2, -1.4), (125.4, -1.8), (127.4, -3.2), (130.2, -3.6), (133.4, -4.6), (137, -4.2), (141.8, -4.2), (141.8, 14.6), (139, 14.8), (136.4, 13.4), (134.2, 12.8), (132.4, 11.0), (133.4, 9.2), (130.8, 8.6), (128.8, 6.8), (126.4, 6.2), (123.4, 4.4), (120.4, 4.2), (117.6, 4.4), (114.4, 4.0), (112.6, 2.2), (113.4, 1.0), (116, 0.9), (116.4, 0.3), (114.6, 0.5), (113, -0.4), (112.2, -1.6), (110.8, -2.8)],
}
H = 0.82
H_ISL = {'kalimantan': 1.72, 'sumatra': 1.2, 'papua': 1.85, 'sulawesi': 1.24, 'halmahera': 1.2, 'seram': 1.3, 'timor': 1.25, 'sumba': 1.25, 'flores': 1.05, 'sumbawa': 1.12, 'lombok': 1.05, 'bali': .95, 'java': .84}
JUNC = {'java': .37, 'papua': .42, 'kalimantan': .42, 'sumatra': .42, 'sulawesi': .44}
JUNC_DEF = .46
# how big the drawn outline of each small island is (rx, ry)
SIZE = {'nias': (.75, .5), 'buru': (.95, .7), 'biak': (.7, .42), 'yapen': (.95, .34), 'alor': (.95, .42), 'lembata': (.8, .5), 'adonara': (.6, .45), 'rote': (.8, .4), 'sabu': (.55, .4), 'batam': (.5, .42), 'bintan': (.6, .5), 'natuna': (.6, .6), 'lingga': (.6, .4),
        'mentawai': (.5, .95), 'enggano': (.5, .34), 'baubau': (.5, .9), 'muna': (.45, .7), 'selayar': (.32, .85), 'morotai': (.55, .8), 'sula': (.95, .34), 'tanimbar': (.6, .85), 'aru': (.7, .9), 'kei': (.4, .7), 'bacan': (.7, .55), 'kotabaru': (.55, .9),
        'tarakan': (.42, .5), 'nunukan': (.5, .4), 'banggai': (.7, .5), 'talaud': (.4, .6), 'sangihe': (.4, .6), 'ambon': (.65, .42), 'saparua': (.5, .4), 'rajaampat': (.75, .6), 'misool': (.8, .5), 'komodo': (.45, .6), 'rinca': (.5, .5), 'kangean': (.7, .36), 'banyak': (.4, .3), 'nusapenida': (.5, .42), 'togean': (.7, .34), 'wakatobi': (.45, .6)}
# sea nets: (route points, half width). Points are stations or grid coordinates.
SEA = [
 (['lampung', 'pahawang', 'krakatau', 'anyer'], 1.2), (['seribu', 'jakarta'], 1.3), (['seribu', (3.4, 6.6), 'merak'], .7), (['jepara', 'karimunjawa', 'semarang'], 1.2), (['karimunjawa', (18.5, 7.4), 'cirebon'], .7), (['bawean', 'gresik'], 1.2), (['bawean', 'tuban'], .7),
 (['sabang', 'aceh'], 1.3), (['meulaboh', (-17.6, -12.6), 'banyak', 'nias', 'sibolga'], 1.0), (['nias', (-14.6, -5.2), 'mentawai', 'padang'], 1.0), (['mentawai', (-11.5, 1.6), (-9.6, 4.0), 'enggano', 'bengkulu'], .9),
 (['pekanbaru', (-5.4, -9.4), 'batam', 'bintan', 'lingga', (-2.0, -3.8), 'jambi'], 1.1), (['bintan', (0.4, -10.4), 'anambas', 'natuna'], 1.0), (['lingga', (1.2, -3.4), 'sungailiat'], .9), (['natuna', (10, -11.5), (13, -8), 'sambas'], .8),
 (['palembang', (2.0, .4), 'muntok'], 1.0), (['toboali', 'lengkuas', 'belitung'], 1.1), (['manggar', (12.2, 1.8), 'pontianak'], 1.0),
 (['banyuwangi', 'menjangan', 'gilimanuk'], 1.2), (['banyuwangi', (40.0, 17.2), 'jembrana'], .9), (['sanur', 'nusapenida', 'karangasem', (53.4, 17.4), 'mataram'], 1.2), (['nusapenida', (53.0, 19.6), 'sekotong'], 1.0), (['mataram', 'gili', 'senaru'], 1.2), (['sembalun', (63.6, 17.0), 'taliwang'], 1.1), (['sembalun', (63.6, 15.4), 'bungin', 'moyo', 'satonda', 'tambora'], 1.0), (['moyo', 'sumbawa'], .8),
 (['sape', 'komodo', 'padar', 'rinca', 'labuanbajo'], 1.2), (['komodo', 'labuanbajo'], 1.0), (['riung', (90.4, 14.4), (95, 14.6), 'maumere'], .7),
 (['larantuka', 'adonara', 'lembata', 'lamalera', 'adonara'], 1.1), (['lembata', 'alor', 'lamalera'], 1.0), (['alor', (109.6, 18.0), 'atambua'], .9), (['lamalera', (103.4, 20.0), 'kefa'], .8), (['kupang', 'rote'], 1.2), (['rote', 'sabu', (91.6, 26.6), 'rindi'], .9),
 (['rinca', (81.6, 21), 'tambolaka'], .9), (['waingapu', (89.4, 20.0), 'ende'], .8),
 (['sumenep', (39.6, 11.2), 'kangean', (42.6, 12.8), 'singaraja'], .9),
 (['banjarmasin', (38.6, 7.8), 'kotabaru', 'martapura'], 1.1), (['kotabaru', (44.4, 2.4), 'balikpapan'], .9), (['berau', 'derawan', 'kakaban', 'sangkulirang'], 1.2), (['derawan', 'tarakan', 'nunukan', 'malinau'], 1.0),
 (['bulukumba', 'selayar'], 1.2), (['selayar', (68.4, 9.6), 'baubau'], .8), (['kendari', 'muna', 'baubau', 'wakatobi', 'kendari'], 1.1), (['kolaka', (69.4, 7.6), 'muna'], .8), (['ampana', 'togean', 'gorontalo'], 1.2), (['togean', (66.6, -5.7), 'palu'], .9), (['luwuk', 'banggai'], 1.1), (['banggai', (74.8, -.4), 'morowali'], .8), (['banggai', (80.6, -1.8), 'sula', (87, -3.2), 'bacan'], .9),
 (['manado', 'bunaken', 'likupang'], 1.2), (['likupang', 'sangihe', 'talaud'], 1.0), (['bitung', (86.4, -10.4), 'ternate'], 1.0), (['ternate', 'tidore', 'jailolo'], 1.2), (['tidore', 'bacan'], 1.0), (['tobelo', 'morotai'], 1.1), (['talaud', (90.6, -16.4), 'morotai'], .8), (['bacan', (93.6, -2.6), 'sawai'], .8), (['weda', (99.4, -5.6), 'misool'], .8), (['misool', (110, .6), 'fakfak'], .8),
 (['ambon', 'saparua', 'masohi'], 1.2), (['ambon', 'masohi'], .8), (['ambon', 'buru', 'sula'], .9), (['buru', (94.4, 1.6), 'sawai'], .8), (['saparua', 'banda', (105.6, 8.4), 'kei', 'aru'], 1.0), (['banda', (103.6, 5.6), 'bula'], .8), (['kei', (111, 11.4), 'tanimbar', (113, 11.6), 'aru'], .9), (['tanimbar', (112.6, 15.4), 'alor'], .7), (['kei', (111, 5.6), 'fakfak'], .8), (['aru', (118, 9.6), (124, 8.6), 'timika'], .8),
 (['sorong', 'rajaampat', 'wayag'], 1.2), (['sorong', 'misool', 'bula'], 1.0), (['wayag', (102, -8.4), 'weda'], .8), (['manokwari', (121.6, -5.8), 'biak', 'yapen', 'nabire'], 1.1), (['biak', (128, -5.6), 'sarmi'], .8),
 (['majene', (56.4, .6), (54, -1), (49, -1.4), 'balikpapan'], .8),
]
FERRIES = [('lampung', 'merak', 3), ('jakarta', 'belitung', 5), ('jakarta', 'pontianak', 7), ('semarang', 'tanjungputing', 5), ('surabaya', 'banjarmasin', 5), ('banyuwangi', 'gilimanuk', 2), ('toboali', 'jakarta', 4), ('samarinda', 'mamuju', 7), ('tolitoli', 'tarakan', 7), ('makassar', 'kangean', 7), ('makassar', 'labuanbajo', 8), ('selayar', 'maumere', 7), ('wakatobi', 'buru', 7), ('kendari', 'banggai', 4), ('kupang', 'waingapu', 6), ('medan', 'batam', 5), ('jayapura', 'biak', 7), ('merauke', 'aru', 7), ('batam', 'pontianak', 7)]
BRIDGES = [('surabaya', 'madura')]
SPUR_FROM = {}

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
def home(p):
    for k, poly in ISLANDS.items():
        if inside(p, poly): return k
    return min(ISLANDS, key=lambda k: edge_dist(p, ISLANDS[k]))
nodes, adj = [], {}
def pos(n): return (nodes[n]['x'], nodes[n]['y'])
def add(x, y, island, station=None, mode='land'):
    nodes.append({'x': x, 'y': y, 'island': island, 'station': station, 'mode': mode}); adj[len(nodes) - 1] = set(); return len(nodes) - 1
def link(a, b): adj[a].add(b); adj[b].add(a)
def unlink(a, b): adj[a].discard(b); adj[b].discard(a)
def deg(n): return len(adj[n])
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
def near_without(a, b, cap=60):    # is b still reachable from a when the link a-b is cut?  (local search first)
    q = deque([a]); seen = {a}
    while q:
        u = q.popleft()
        for v in adj[u]:
            if (u == a and v == b) or v in seen: continue
            if v == b: return True
            seen.add(v); q.append(v)
    return False
def thin(ns, target, lim_station=5, lim=4):
    ns = list(ns); S = set(ns)
    E = [(a, b) for a in ns for b in adj[a] if a < b and b in S]
    random.shuffle(E)
    for a, b in E:
        L = lambda n: lim_station if nodes[n]['station'] else lim
        if (deg(a) > L(a) or deg(b) > L(b)) and deg(a) > 2 and deg(b) > 2 and near_without(a, b): unlink(a, b)
    random.shuffle(E); E.sort(key=lambda e: (nodes[e[0]]['station'] is not None) + (nodes[e[1]]['station'] is not None))
    J = sum(1 for n in ns if deg(n) >= 3)
    for a, b in E:
        if J <= target * len(ns): break
        if b in adj[a] and deg(a) > 2 and deg(b) > 2 and near_without(a, b):
            J -= (deg(a) == 3) + (deg(b) == 3); unlink(a, b)
def trim(ns, hard=False):
    ch = True
    while ch:
        ch = False
        for n in ns:
            if adj[n] and deg(n) <= 1 and not nodes[n]['station'] and (hard or not nodes[n].get('keep')):
                for v in list(adj[n]): unlink(n, v)
                ch = True

SMALL = [k for k in ST if KIND[k] == 'small']; SPURS = [k for k in ST if KIND[k] == 'spur']; NET = [k for k in ST if KIND[k] == 'net']
def blob(s):
    rx, ry = SIZE.get(s, (.36, .33)); c = ST[s]; r = random.Random(s); out = []
    n = 12 if max(rx, ry) > .45 else 9
    for i in range(n):
        a = i / n * 2 * math.pi; k = r.uniform(.86, 1.12)
        out.append((c[0] + (rx + .06) * k * math.cos(a), c[1] + (ry + .06) * k * math.sin(a)))
    return out
BLOBS = {s: blob(s) for s in SMALL}
station_node = {}
moved = []
# ---------- land nets ----------
land = {}
for name, poly in ISLANDS.items():
    h = H_ISL.get(name, H); xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    lat = {}; jj = 0; y = min(ys) + h * .3
    while y <= max(ys):
        i = 0; x = min(xs) + h * .3
        while x <= max(xs):
            q = (x + random.uniform(-.1, .1) * h, y + random.uniform(-.1, .1) * h)
            if inside(q, poly) and edge_dist(q, poly) > .2 and not any(d(q, ST[s]) < .7 for s in SPURS) and not any(d(q, ST[s]) < .9 for s in SMALL): lat[(i, jj)] = add(q[0], q[1], name)
            x += h; i += 1
        y += h; jj += 1
    for (i, k), n in lat.items():
        for z in [(i + 1, k), (i, k + 1)]:
            if z in lat: link(n, lat[z])
    cs = sorted(comps_of(list(lat.values())), key=len, reverse=True)
    keep = set(cs[0]); left = []
    for c in cs[1:]:
        # join a cut-off piece to the main net when it is close and not tiny, otherwise drop it
        a, b = min(((a, b) for a in c for b in keep), key=lambda e: d(pos(e[0]), pos(e[1])))
        if len(c) >= 3 and d(pos(a), pos(b)) < 2.4 * h: link(a, b); keep |= set(c)
        else:
            for n in c:
                for v in list(adj[n]): unlink(n, v)
    ns = sorted(keep)
    mine = [s for s in NET if home(ST[s]) == name]
    if mine:
        C = np.array([[d(pos(n), ST[s]) ** 1.6 for n in ns] for s in mine])
        assert len(mine) <= len(ns), (name, len(mine), len(ns))
        for r, c in zip(*linear_sum_assignment(C)):
            s, n = mine[r], ns[c]; dd = d(pos(n), ST[s]); moved.append((dd, s))
            if dd < .34: nodes[n]['x'], nodes[n]['y'] = ST[s]
            nodes[n]['station'] = s; station_node[s] = n
    thin(ns, JUNC.get(name, JUNC_DEF)); trim(ns)
    land[name] = [n for n in ns if adj[n]]
# spurs (famous dead ends)
def orient(p, q, r): return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
def cross(p, q, r, s_):
    if max(p[0], q[0]) < min(r[0], s_[0]) or max(r[0], s_[0]) < min(p[0], q[0]) or max(p[1], q[1]) < min(r[1], s_[1]) or max(r[1], s_[1]) < min(p[1], q[1]): return False
    return orient(p, q, r) * orient(p, q, s_) < 0 and orient(r, s_, p) * orient(r, s_, q) < 0
def clear(a, b, near=.42):    # may a straight link a-b be drawn without crossing a road or running over a square?
    p, q = pos(a), pos(b); R = d(p, q) + 3
    for n in range(len(nodes)):
        if n in (a, b) or not adj[n]: continue
        c = pos(n)
        if abs(c[0] - p[0]) > R or abs(c[1] - p[1]) > R: continue
        if dist_seg(c, p, q) < near: return False
        for m in adj[n]:
            if m > n and m not in (a, b) and cross(p, q, c, pos(m)): return False
    return True
def put(x, y, avoid=()):    # a sea square here, or the one that is already here
    c = [(d(pos(n), (x, y)), n) for n in range(len(nodes)) if n not in avoid and adj[n] and nodes[n]['mode'] == 'sea' and abs(nodes[n]['x'] - x) < .8]
    if c:
        q, n = min(c)
        if q < .72 and deg(n) < 5: return n
    m = add(x, y, 'sea', None, 'sea'); nodes[m]['keep'] = True; return m
def chain(a, b, mode, n, island=None):
    pa, pb = pos(a), pos(b); prev = a; bend = 0
    if mode == 'sea' and n >= 4: bend = random.choice([-1, 1]) * .08 * d(pa, pb)
    for k in range(1, n + 1):
        t = k / (n + 1); off = bend * math.sin(math.pi * t); L = d(pa, pb) or 1
        x, y = pa[0] + (pb[0] - pa[0]) * t - (pb[1] - pa[1]) / L * off, pa[1] + (pb[1] - pa[1]) * t + (pb[0] - pa[0]) / L * off
        if mode == 'sea': m = put(x, y, (a, b))
        else: m = add(x, y, island or nodes[a]['island'], None, mode); nodes[m]['keep'] = True
        if m != prev: link(prev, m); prev = m
    if prev != b: link(prev, b)
for s in SPURS:
    p = ST[s]; isl_ = home(p); sn = add(p[0], p[1], isl_, s); station_node[s] = sn
    near = min(land[isl_], key=lambda n: d(pos(n), p) + (.4 if nodes[n]['station'] else 0) + .3 * max(0, deg(n) - 3))
    chain(near, sn, 'land', 0 if d(pos(near), p) < 1.25 else 1 if d(pos(near), p) < 2.2 else 2); land[isl_].append(sn)
# ---------- sea nets (one global lattice, cut out along the routes) ----------
HS = 1.5
def pt(q): return ST[q] if isinstance(q, str) else q
def on_land(p):
    return any(inside(p, poly) or edge_dist(p, poly) < .34 for poly in ISLANDS.values()) or any(inside(p, b) for b in BLOBS.values())
sea = {}
for route, r in SEA:
    if r < 1: continue
    r = max(r, 1.12)
    q = [pt(a) for a in route]
    for a, b in zip(q, q[1:]):
        x0, x1 = min(a[0], b[0]) - r, max(a[0], b[0]) + r; y0, y1 = min(a[1], b[1]) - r, max(a[1], b[1]) + r
        for i in range(math.floor(x0 / HS), math.ceil(x1 / HS) + 1):
            for k in range(math.floor(y0 / HS), math.ceil(y1 / HS) + 1):
                if (i, k) in sea: continue
                c = (i * HS, k * HS)
                if dist_seg(c, a, b) <= r and not on_land(c): sea[(i, k)] = add(c[0] + random.uniform(-.1, .1), c[1] + random.uniform(-.1, .1), 'sea', None, 'sea')
for (i, k), n in sea.items():
    for z in [(i + 1, k), (i, k + 1)]:
        if z in sea:
            m = sea[z]; mid = ((pos(n)[0] + pos(m)[0]) / 2, (pos(n)[1] + pos(m)[1]) / 2)
            if not any(inside(mid, p) for p in ISLANDS.values()): link(n, m)
seaN = list(sea.values())
# small islands take the place of the nearest sea square, or join the 2-4 squares around them
for s in SMALL:
    p = ST[s]; near = sorted([n for n in seaN if not nodes[n]['station']], key=lambda n: d(pos(n), p))
    sn = add(p[0], p[1], 'small', s, 'sea'); station_node[s] = sn
    got = [n for n in near[:8] if d(pos(n), p) < 2.1]
    # drop squares that would sit on top of the island name
    for n in [n for n in got if d(pos(n), p) < .55]:
        for v in list(adj[n]): 
            unlink(n, v); link(sn, v)
        got.remove(n); seaN.remove(n)
    dirs = []
    for n in got:
        a = math.atan2(pos(n)[1] - p[1], pos(n)[0] - p[0])
        if any(abs((a - b + math.pi) % (2 * math.pi) - math.pi) < .9 for b in dirs): continue
        if len(dirs) >= 4: break
        if not clear(sn, n): continue
        link(sn, n); dirs.append(a)
    seaN.append(sn)
# piers: link each patch of sea net to the coasts it touches
for name, ns in land.items():
    cand = [n for n in ns if edge_dist(pos(n), ISLANDS[name]) < 1.5 * H_ISL.get(name, H) and KIND.get(nodes[n]['station'] or '', '') != 'spur']
    pairs = sorted((d(pos(a), pos(b)) - (.35 if nodes[b]['station'] else 0), a, b) for a in seaN if nodes[a]['island'] == 'sea' for b in cand if d(pos(a), pos(b)) < 2.4)
    ua, ub = [], []
    for q, a, b in pairs:
        if a in ua or b in ub or not adj[b]: continue
        if any(d(pos(a), pos(u)) < 2.6 for u in ua): continue
        if not clear(a, b): continue
        link(a, b); nodes[a]['pier'] = True; ua.append(a); ub.append(b)
# sea pieces that lead nowhere
for c in comps_of([n for n in seaN]):
    if len(c) < 40 and not any(nodes[n]['station'] for n in c) :
        for n in c:
            for v in list(adj[n]): unlink(n, v)
seaN = [n for n in seaN if adj[n]]
thin(seaN, .30); trim(seaN); seaN = [n for n in seaN if adj[n]]
SEASTEP = 1.9
def dock(m, st):    # tie the end of a lane to its station, or to the shore square next to it that can be reached without crossing a road
    c = []
    for n in range(len(nodes)):
        if n == m or not adj[n] or n in adj[m]: continue
        q = d(pos(n), pos(m))
        if n != st and (q > 3.4 or d(pos(n), pos(st)) > 4.2 or deg(n) >= 5 or KIND.get(nodes[n]['station'] or '') == 'spur'): continue
        if n != st and nodes[n]['mode'] == 'sea' and nodes[st]['mode'] != 'sea': continue
        c.append((q + (0 if n == st else .8) + .5 * d(pos(n), pos(st)), n))
    for q, n in sorted(c)[:14]:
        if clear(m, n, .3): link(m, n); return True
    print('no dock', nodes[st]['station'], [round(v, 1) for v in pos(m)]); link(m, st); return False
def lane(route, n=None):    # a single shipping lane through the given points
    ptsL = [pt(q) for q in route]; L = [0]; A, B = station_node[route[0]], station_node[route[-1]]
    for a, b in zip(ptsL, ptsL[1:]): L.append(L[-1] + d(a, b))
    n = n or max(1, round(L[-1] / SEASTEP) - 1); bend = random.choice([-1, 1]) * .07 * L[-1] if len(route) == 2 and n >= 4 else 0; seq = []
    for k in range(1, n + 1):
        t = L[-1] * k / (n + 1); i = max(i for i in range(len(L) - 1) if L[i] <= t); f = (t - L[i]) / (L[i + 1] - L[i]); a, b = ptsL[i], ptsL[i + 1]; w = d(a, b); off = bend * math.sin(math.pi * k / (n + 1))
        x, y = a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / w * off, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / w * off
        if any(inside((x, y), q) or edge_dist((x, y), q) < .25 for q in ISLANDS.values()): continue
        m = put(x, y, (A, B))
        if not seq or seq[-1] != m: seq.append(m)
    if not seq: link(A, B); return
    for a, b in zip(seq, seq[1:]): link(a, b)
    for m, st in ((seq[0], A), (seq[-1], B)):
        if not any(v == st or nodes[v]['mode'] != 'sea' for v in adj[m]): dock(m, st)
for route, r in SEA:
    if r >= 1: continue
    i0 = 0
    for i in range(1, len(route)):
        if isinstance(route[i], str): lane(route[i0:i + 1]); i0 = i
for a, b, n in FERRIES: lane([a, b], n)
for a, b in BRIDGES: chain(station_node[a], station_node[b], 'land', 1)
# stations with only one road (except spurs) get a second one when a square is near
for s, n in station_node.items():
    if KIND[s] == 'spur' or deg(n) >= 2: continue
    c = [m for m in range(len(nodes)) if m != n and adj[m] and m not in adj[n] and d(pos(m), pos(n)) < 2.3 and deg(m) < 4 and (nodes[m]['mode'] == nodes[n]['mode'])]
    c = [m for m in sorted(c, key=lambda m: d(pos(m), pos(n))) if clear(n, m)]
    if c: link(n, c[0])
# where two shipping lanes cross, make a junction square; drop other crossings when the net stays whole
def crossings():
    L = [(a, b) for a in range(len(nodes)) for b in adj[a] if a < b]; L.sort(key=lambda e: min(pos(e[0])[0], pos(e[1])[0])); out = []
    for i, (a, b) in enumerate(L):
        xm = max(pos(a)[0], pos(b)[0])
        for c, e in L[i + 1:]:
            if min(pos(c)[0], pos(e)[0]) > xm: break
            if len({a, b, c, e}) == 4 and cross(pos(a), pos(b), pos(c), pos(e)): out.append((a, b, c, e))
    return out
isea = lambda a, b: 'sea' in (nodes[a]['mode'], nodes[b]['mode'])
for _ in range(120):
    X = [x for x in crossings() if x not in globals().setdefault('stuck', set())]
    if not X: break
    a, b, c, e = X[0]; p, q, r, t = pos(a), pos(b), pos(c), pos(e)
    k = orient(r, t, p) / (orient(r, t, p) - orient(r, t, q)); z = (p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)
    if isea(a, b) and isea(c, e) and min(d(z, v) for v in (p, q, r, t)) > .5:
        m = add(z[0], z[1], 'sea', None, 'sea'); nodes[m]['keep'] = True; unlink(a, b); unlink(c, e)
        for v in (a, b, c, e): link(m, v)
        continue
    done = False
    for u, v in sorted([(a, b), (c, e)], key=lambda w: (not isea(*w), -d(pos(w[0]), pos(w[1])))):
        if near_without(u, v): unlink(u, v); done = True; break
    if not done: stuck.add((a, b, c, e))
trim(range(len(nodes)))
# squares that sit on top of each other: push them apart, or merge two plain sea squares
for _ in range(3):
    U = [n for n in range(len(nodes)) if adj[n]]
    for i, a in enumerate(U):
        for b in U[i + 1:]:
            if not adj[a] or not adj[b]: continue
            q = d(pos(a), pos(b))
            if q >= .5: continue
            if nodes[a]['station'] and nodes[b]['station']: continue
            u, v = (a, b) if nodes[b]['station'] is None else (b, a)      # v is plain: merge v into u
            if (nodes[v]['mode'] == 'sea') and (nodes[u]['mode'] == 'sea' or nodes[u]['station']):
                for w in list(adj[v]):
                    unlink(v, w)
                    if w != u: link(u, w)
            else:
                k = (.55 - q) / 2 + .02; ax = (nodes[v]['x'] - nodes[u]['x']) / (q or 1); ay = (nodes[v]['y'] - nodes[u]['y']) / (q or 1); nodes[v]['x'] += ax * 2 * k; nodes[v]['y'] += ay * 2 * k
trim(range(len(nodes)))
trim(range(len(nodes)), True)
used = [n for n in range(len(nodes)) if adj[n]]
cs = sorted(comps_of(used), key=len, reverse=True)
while len(cs) > 1:
    c = cs[1]; a, b = min(((a, b) for a in c for b in cs[0] if deg(b) < 4 and deg(a) < 4), key=lambda e: d(pos(e[0]), pos(e[1])))
    chain(a, b, 'sea', max(0, round(d(pos(a), pos(b)) / HS) - 1), 'sea') if d(pos(a), pos(b)) > 2 * HS else link(a, b); print('joined', [nodes[n]['station'] for n in c if nodes[n]['station']][:5], round(d(pos(a), pos(b)), 1))
    used = [n for n in range(len(nodes)) if adj[n]]; cs = sorted(comps_of(used), key=len, reverse=True)
for c in cs[1:]: print('SPLIT', len(c), [nodes[n]['station'] for n in c if nodes[n]['station']][:12], [round(v, 1) for v in pos(c[0])])
# ---------- square types ----------
plain = [n for n in used if not nodes[n]['station']]; random.shuffle(plain)
for n in plain:
    r = random.random(); nodes[n]['type'] = 'plus' if r < .5 else 'minus' if r < .72 else 'card' if r < .9 else 'event'
def far_pick(cands, cnt, gap):
    out = []
    random.shuffle(cands)
    for n in cands:
        if len(out) >= cnt: break
        if all(d(pos(n), pos(o)) > gap for o in out): out.append(n)
    return out
for name, cnt, gap in [('java', 9, 3.4), ('kalimantan', 5, 5), ('sumatra', 6, 4), ('sulawesi', 5, 4), ('papua', 5, 5), ('bali', 2, 4), ('lombok', 1, 3), ('sumbawa', 1, 3), ('flores', 2, 5), ('bangka', 1, 3), ('timor', 1, 3), ('sumba', 1, 3), ('halmahera', 1, 3), ('seram', 1, 3), ('sea', 7, 14)]:
    for n in far_pick([n for n in plain if nodes[n]['island'] == name and deg(n) >= 3], cnt, gap): nodes[n]['type'] = 'shop'
# ---------- metrics ----------
E = sorted({(min(a, b), max(a, b)) for a in used for b in adj[a]})
J = [n for n in used if deg(n) >= 3]
per = Counter(nodes[n]['island'] for n in used); pj = Counter(nodes[n]['island'] for n in J)
print('squares', len(used), 'stations', len(station_node), 'links', len(E), 'loops', len(E) - len(used) + len(cs), 'junction', round(len(J) / len(used), 3), 'dead ends', sum(1 for n in used if deg(n) == 1), 'parts', len(cs))
print({k: (per[k], round(pj[k] / per[k], 2)) for k in per})
print('moved most', sorted(moved, reverse=True)[:12]); print('missing', [s for s in ST if s not in station_node or not adj[station_node[s]]])
# ---------- write ----------
nid = {}; q = 0
for n in used: nid[n] = nodes[n]['station'] or 'q%d' % q; q += not nodes[n]['station']
R1 = lambda v: round(v * 120, 1)
AIRP = {'tangerang', 'palembang', 'pontianak', 'kulonprogo', 'bali', 'surabaya', 'banjarmasin', 'labuanbajo', 'maumere', 'makassar', 'medan', 'batam', 'balikpapan', 'manado', 'ternate', 'ambon', 'sorong', 'jayapura', 'kupang', 'aceh', 'padang'}
data = {'stations': [dict(id=s, ja=t['ja'], idn=t['idn'], ic=t['ic'], airport=s in AIRP, region=t['region'], feat=t['feat']) for s, t in INFO.items()],
        'nodes': [[nid[n], R1(nodes[n]['x']), R1(nodes[n]['y']), 'city' if nodes[n]['station'] else nodes[n]['type']] for n in used],
        'links': [[nid[a], nid[b], 's' if 'sea' in (nodes[a]['mode'], nodes[b]['mode']) else 'l'] for a, b in E],
        'islands': dict({k: [[R1(x), R1(y)] for x, y in v] for k, v in ISLANDS.items()}, **{'tiny_' + s: [[R1(x), R1(y)] for x, y in b] for s, b in BLOBS.items()})}
if '--dry' not in sys.argv:
    open(os.path.join(HERE, '../src/data_map.js'), 'w', encoding='utf8').write('// ===== Nusantara map (generated by meshgen/gen_map4.py — do not edit by hand) =====\n{\nconst NUSA_MAP = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ";\nif (typeof module !== 'undefined') module.exports = NUSA_MAP; else globalThis.NUSA_MAP = NUSA_MAP;\n}\n")
json.dump(data, open(os.environ.get('MAPOUT', '/tmp/map4.json'), 'w'), ensure_ascii=False)
