# reads st_new*.txt (one station per line) → list of dicts
import os, re
D = os.path.dirname(os.path.abspath(__file__))
def load():
    out = []; reg = None
    for f in ['st_new1.txt', 'st_new2.txt', 'st_new3.txt']:
        for l in open(os.path.join(D, f), encoding='utf8'):
            l = l.rstrip('\n')
            if not l or l[0] == '#': continue
            if l[0] == '@': reg = l[1:]; continue
            p = l.split('|')
            if ',' in p[4]: lon, lat = map(float, p[4].split(','))
            else: lon, lat = float(p[4]), float(p[5])
            kind = {'n': 'net', 's': 'small', 'p': 'spur'}[p[6][0]]
            lo = p[10].split('/')
            assert len(lo) == 3, l[:80]
            props = []
            for q in p[11].split(';'):
                m = re.match(r'\s*([ftckai])(\d+) (.+?) / (.+)$', q)
                assert m, (p[0], q)
                props.append((m[1], int(m[2]), m[3].strip(), m[4].strip()))
            out.append(dict(id=p[0], ja=p[1], idn=p[2], ic=p[3], lon=lon, lat=lat, g='g' in p[6], kind=kind, region=reg, feat=p[7], feat_id=p[8], goods=p[9], local=(lo[0], lo[1], int(lo[2])), props=props))
    return out
if __name__ == '__main__':
    s = load(); print(len(s), sum(len(x['props']) for x in s), sorted({g for x in s for g in x['goods'].split(',')}))
