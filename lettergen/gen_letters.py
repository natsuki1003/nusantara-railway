"""Draws the lettering of the big moments as vector art -> src/letters.js
Base outlines: Noto Serif/Sans CJK JP Black and Archivo Black (all SIL Open Font License), then re-inked:
 brush = slanted, thickened, uneven ink edge and dry streaks (fortune slips);  pop = fat rounded cut-outs (big moments)."""
import json, sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
SER = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc'; SAN = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'; LAT = '/usr/share/fonts/truetype/google-fonts/ofl/archivoblack/ArchivoBlack-Regular.ttf'
R = 300
rs = np.random.RandomState(7)
def noise(h, w, cell):
    n = rs.rand(h // cell + 3, w // cell + 3).astype(np.float32); return cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC) - .5
def raster(ch, font, pad=70):
    f = ImageFont.truetype(font, R, index=0); l, t, r, b = f.getbbox(ch); adv = f.getlength(ch)
    im = Image.new('L', (int(adv) + pad * 2, int(R * 1.3) + pad * 2)); ImageDraw.Draw(im).text((pad, pad), ch, font=f, fill=255); return np.array(im).astype(np.float32) / 255, adv, pad
def brush(ch, latin):
    a, adv, pad = raster(ch, LAT if latin else SER); h, w = a.shape
    if not latin: a = np.maximum(a, cv2.dilate(a, np.ones((13, 3), np.uint8)))  # the thin level strokes of the printed face become brush strokes
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); cx = w / 2
    wob = 8 if not latin else 6
    mx = xx + noise(h, w, 90) * wob * 2; my = yy + (xx - cx) * (0.10 if not latin else 0.05) + noise(h, w, 80) * wob * 2.4 + ((xx - cx) / w) ** 2 * 10
    a = cv2.remap(a, mx, my, cv2.INTER_LINEAR)
    s = cv2.GaussianBlur(a, (0, 0), 6); s = s + noise(h, w, 13) * .16 + noise(h, w, 34) * .3  # uneven ink edge
    # dry streaks, mostly at the right/lower ends of the strokes
    st = cv2.resize(rs.rand(h // 5 + 2, w // 90 + 3).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); sl = cv2.remap(st, xx, yy + (xx - cx) * .12, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    area = cv2.resize(rs.rand(4, 4).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); dry = (sl > .84) & (area > .56); s[dry] -= .5
    m = (cv2.GaussianBlur(s, (0, 0), 1.6) > .46).astype(np.uint8); return m, adv, pad
def pop(ch, latin):
    a, adv, pad = raster(ch, LAT if latin else SAN); kan = ord(ch) > 0x3400; s = cv2.GaussianBlur(a, (0, 0), 3.2 if kan else 7); m = (s > (.55 if kan else .40)).astype(np.uint8); return m, adv, pad
def trace(m, eps, amin):
    cs, hi = cv2.findContours(m * 255, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); d = ''
    for c in cs:
        if abs(cv2.contourArea(c)) < amin: continue
        p = cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(float)
        if len(p) < 3: continue
        yield p
def path(polys, ox, oy, k):  # outlines as small steps (1/2 unit); src/letterart.js rounds them through the middles
    o = []
    for p in polys:
        q = [(round((x - ox) * k * 2), round((y - oy) * k * 2)) for x, y in p]; t = [*q[0]]
        for a, b in zip(q, q[1:]): t += [b[0] - a[0], b[1] - a[1]]
        o.append(' '.join(map(str, t)).replace(' -', '-'))
    return ';'.join(o)
def dense(p, step):  # extra points on long sides so that they stay straight
    o = []; n = len(p)
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]; L = np.hypot(*(b - a)); o.append(a)
        if L > step * 2: o.append(a + (b - a) * step / L); o.append(b - (b - a) * step / L)
    return np.array(o)
def word(t, kind):
    out = []; x = 0
    for ch in t:
        latin = ord(ch) < 256
        if ch == ' ': x += 34; continue
        px = None; m, adv, pad = (brush if kind == 'b' else pop)(ch, latin); 
        if ch in '！？': adv *= .62 if kind == 'p' else .8; px = pad + R * .19
        polys = [dense(p, 9 if kind == 'p' else 5) for p in trace(m, 2.3 if kind == 'b' else 1.5, 40 if kind == 'b' else 120)]
        ox, oy = px or pad, pad + R * (.54 if latin else .78)  # origin: left edge, optical middle line
        k = 100 / R; out.append([round(x + adv * k / 2, 1), path([p for p in polys], ox + adv / 2, oy, k), round(adv * k, 1)]); x += adv * k * (.97 if kind == 'p' else 1)
    return [round(x, 1), out]
W = {
 'o0': ('b', '大吉', ['MUJUR']), 'o1': ('b', '凶', ['SIAL']), 'o2': ('b', '大凶', ['SIAL', 'BESAR']), 'o3': ('b', '超大凶', ['SIAL', 'LUAR', 'BIASA']),
 'bought': ('p', '買った！', ['DIBELI!']), 'sold': ('p', '売った！', ['DIJUAL!']), 'built': ('p', '増築！', ['DIBANGUN!']), 'mono': ('p', '独占！', ['MONOPOLI!']),
 'arrive': ('p', 'とうちゃく！', ['SAMPAI!']), 'champ': ('p', '優勝！', ['JUARA!']), 'change': ('p', '変身！', ['BERUBAH!']), 'q1': ('p', '変わる？', ['BERUBAH?']), 'q2': ('p', '変わらない？', ['TETAP SAMA?']),
 'safe': ('p', 'セーフ！', ['AMAN!']), 'fest': ('p', 'お祭り！', ['FESTIVAL!']),
}
o = {}
for k, (kind, ja, idl) in W.items(): o[k] = {'ja': [word(ja, kind)], 'id': [word(t, kind) for t in idl]}
s = '// made by lettergen/gen_letters.py: outlines of the drawn lettering (from Noto CJK JP Black and Archivo Black, SIL OFL)\nconst LETTERS = ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ';\n'
open('src/letters.js', 'w').write(s); print(len(s))
