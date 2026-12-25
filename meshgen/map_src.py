# Source of the map: where every station and island lies, and which places the ships join (1 grid = 120 px)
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

