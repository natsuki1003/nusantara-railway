# Looks at the finished map in a browser and finds pictures that cover a sign, a square, the rails or each other.
# Writes src/data_tidy.js (how far each one moves). Run it again after stations, roads or scenery change, then run build.py.
# Needs: playwright with Chrome. Usage (from the main folder): python3 build.py && python3 tools/tidy_map.py && python3 build.py
import json, os
from playwright.sync_api import sync_playwright
html = open('next/index.html').read().replace("window.__nusaTap =", "window.__ev=(s)=>eval(s);window.__d={world,Art,E};window.__nusaTap =")
tmp = '/tmp/_tidy.html'; open(tmp, 'w').write(html)
PRE = r"""async()=>{
 const ev=__ev, w=__d.world(), Art=__d.Art, E=__d.E; const SC=0.5;
 const dkey=ev("(k)=>(k.startsWith('fg_') ? folkGroup(k.slice(3)) : k.startsWith('an_') ? [Art._.ANIMAL[k.slice(3)](), -56, -78, 112, 92] : k.startsWith('g_') ? [Art.goodsNew.has(k.slice(2)) ? Art._.G(0, 0, 0.8, Art.goods[k.slice(2)]()) : Art.goods[k.slice(2)](), -40, -58, 80, 72] : Art.decor[k])");
 const cache={}; const P2=1; // px per unit
 async function mask(key,mk){ if(cache[key])return cache[key]; const [m,x,y,ww,h]=mk(); const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${ww} ${h}" width="${ww}" height="${h}">${(ev("typeof Art.DEFS==='string'?Art.DEFS:''"))}${m}</svg>`;
   const im=new Image(); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); try{await im.decode()}catch(e){return cache[key]=null}
   const c=document.createElement('canvas'); c.width=Math.ceil(ww);c.height=Math.ceil(h); const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,ww,h); const d=g.getImageData(0,0,c.width,c.height).data; const pts=[]; for(let j=0;j<c.height;j+=2)for(let i=0;i<c.width;i+=2)if(d[(j*c.width+i)*4+3]>150)pts.push([x+i,y+j]); return cache[key]=pts; }
 const items=[];
 for(const c of w.B.cities){const p=w.P[c],s=w.spot[c]; items.push({n:'st_'+c,x:p[0]+s[0],y:p[1]+s[1],s:s[2]||.86,m:await mask('st_'+c,()=>[Art.station(c),-60,-100,122,124]),t:'st'}); }
 for(const d of w.decor){ if(d.z<0)continue; items.push({n:d.k,x:d.x,y:d.y,s:d.s,m:await mask(d.k,()=>dkey(d.k)),t:'d'}); }
 const bad=items.filter(i=>!i.m).length;
"""
POST = r"""
 const G=2, K=(x,y)=>Math.round(x/G)*100000+Math.round(y/G), occ=new Map();
 const add=(pts,tag)=>{const s=new Set();for(const [x,y] of pts)s.add(K(x,y));for(const k of s){const o=occ.get(k);if(o)o.push(tag);else occ.set(k,[tag]);}return s};
 const del=(s,tag)=>{for(const k of s){const o=occ.get(k);if(!o)continue;const i=o.indexOf(tag);if(i>=0)o.splice(i,1);}};
 const box=(x0,y0,x1,y1)=>{const r=[];for(let x=x0;x<=x1;x+=G)for(let y=y0;y<=y1;y+=G)r.push([x,y]);return r};
 const fat=(it,x=it.x,y=it.y)=>{const r=pts(it,x,y);return SOFT.test(it.n)?r:r.concat(r.map(q=>[q[0]-6,q[1]]),r.map(q=>[q[0]+6,q[1]]),r.map(q=>[q[0],q[1]-6]),r.map(q=>[q[0],q[1]+4]))};
 const pts=(it,x=it.x,y=it.y,s=it.s)=>it.m.map(q=>[x+q[0]*s,y+q[1]*s]);
 const SOFT=/^(tree|tree2|tree3|pine|palm|rock)$/, BIG=/^(mt|volcano)$/;
 for(const id in w.P){const n=w.B.nodes[id],[x,y]=w.P[id]; if(n.type==='city'){add(box(x-25,y-16,x+25,y+16),'sign:'+id);const wd=8+6.5*ev("cityName('"+id+"')").length;add(box(x-wd,y+22,x+wd,y+40),'label:'+id);}else if(!n.air)add(box(x-19,y-15,x+19,y+13),'sq:'+id);}
 for(const s of w.seg){if(s.air||s.sea)continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],l=Math.hypot(dx,dy),n=Math.ceil(l/2),r=[];for(let i=0;i<=n;i++)for(const o of [-6,-4,-2,0,2,4,6])r.push([s.a[0]+dx*i/n-dy/l*o,s.a[1]+dy*i/n+dx/l*o]);add(r,'rail');}
 // 1. pictures of stations against signs and squares of others
 const sts=items.filter(i=>i.t==='st'), ds=items.filter(i=>i.t==='d'); const S2={}, D2={};
 sts.forEach(i=>{i.set=add(pts(i),'#'+i.n)});
 const fgs=ds.filter(d=>d.n.startsWith('fg_')); fgs.forEach(d=>{d.set0=add(pts(d),'#'+d.n+'|0')});
 const inL=(x,y)=>w.isl.some(L=>x>L.box[0]&&x<L.box[2]&&y>L.box[1]&&y<L.box[3]&&ev('inside')(x,y,L.pts));
 const costS=(it,set)=>{let c=0;const me='#'+it.n,id=it.n.slice(3);for(const k of set){const o=occ.get(k);if(!o)continue;for(const t of o){if(t===me)continue;c+=t[0]==='#'?6:t==='rail'?2.2:t.startsWith('sq')?5:t==='sign:'+id?1.6:t.startsWith('sign')?6:t==='label:'+id?0.8:t.startsWith('label')?3:0;}}return c};
 const logS=[]; for(let pass=0;pass<2;pass++)for(const it of sts){const c0=costS(it,it.set);if(c0<24)continue;const id=it.n.slice(3),p=w.P[id];let best=[c0,it.x,it.y,it.s];
  for(const s of [.86,.8,.74,.68])for(let dx=-84;dx<=84;dx+=6)for(let dy=-64;dy<=58;dy+=6){const x=p[0]+dx,y=p[1]+dy;const base=(0.86-s)*220+Math.hypot(dx,dy*1.1)*0.22;if(base>=best[0])continue;
   const foot=[[-40,2],[40,2],[0,16],[0,-6]].filter(([a,b])=>!inL(x+a*s,y+b*s)).length; const f0=[[-40,2],[40,2],[0,16],[0,-6]].filter(([a,b])=>!inL(it.x+a*it.s,it.y+b*it.s)).length; if(foot>f0)continue;
   const ss=new Set();for(const q of pts(it,x,y,s))ss.add(K(q[0],q[1]));const c=costS(it,ss)+base;if(c<best[0]-8)best=[c,x,y,s];}
  if(best[1]!==it.x||best[2]!==it.y||best[3]!==it.s){logS.push([it.n,Math.round(c0),Math.round(best[0])]);del(it.set,'#'+it.n);it.x=best[1];it.y=best[2];it.s=best[3];it.set=add(pts(it),'#'+it.n);S2[id]=[Math.round(it.x-p[0]),Math.round(it.y-p[1]),it.s];}}
 fgs.forEach(d=>del(d.set0,'#'+d.n+'|0'));
 // 2. scenery
 const pri=(n)=>n.startsWith('fg_')?0:n.startsWith('vg_')?1:n.startsWith('an_')?2:n.startsWith('g_')?3:BIG.test(n)?4:5;
 ds.forEach((d,i)=>{d.i=i;d.k0=d.n+'@'+Math.round(d.x)+','+Math.round(d.y)}); const ord=ds.slice().sort((a,b)=>pri(a.n)-pri(b.n)||a.i-b.i);
 const cost=(d,set,y)=>{let c=0;const soft=SOFT.test(d.n);for(const k of set){const o=occ.get(k);if(!o)continue;for(const t of o){ if(t[0]==='#'){const [n,yy]=t.slice(1).split('|');c+=soft?(n.startsWith('st_')||pri(n)<4?2:SOFT.test(n)?0.35:1.6):BIG.test(d.n)&&SOFT.test(n)?1:4;} else c+=t==='rail'?3:t.startsWith('label')?1.6:5; }}return c};
 let mv=0,rm=0,kept=0;const logD=[];
 for(const d of ord){ const lim=SOFT.test(d.n)?16:BIG.test(d.n)?16:10; let set=new Set();for(const q of fat(d))set.add(K(q[0],q[1])); const c0=cost(d,set,d.y); let out=null;
  if(c0>lim){ const wet0=w.water.wet(d.x,d.y-4,20); let best=null; const R=SOFT.test(d.n)?44:BIG.test(d.n)?70:80; const hs=d.m.reduce((a,q)=>[Math.min(a[0],q[0]),Math.max(a[1],q[0]),Math.max(a[2],q[1])],[0,0,0]).map(v=>v*d.s);
   for(let r=6;r<=R&&!best;r+=6)for(let a=0;a<12;a++){const x=Math.round(d.x+Math.cos(a*.5236)*r),y=Math.round(d.y+Math.sin(a*.5236)*r);if(![[hs[0]*.9,0],[hs[1]*.9,0],[0,hs[2]+3],[0,-20]].every(([i,j])=>inL(x+i,y+j)))continue;if(w.water.wet(x,y-4,Math.min(40,(hs[1]-hs[0])/2)))continue;
     const s2=new Set();for(const q of fat(d,x,y))s2.add(K(q[0],q[1]));if(cost(d,s2,y)<=lim*.5){best=[x,y,s2];break;}}
   if(best){D2[d.k0]=[best[0]-Math.round(d.x),best[1]-Math.round(d.y)];d.x=best[0];d.y=best[1];set=best[2];mv++;}
   else if(d.n.startsWith('fg_')){kept++;logD.push([d.n,c0]);}
   else {D2[d.k0]=0;rm++;out=1;} }
  if(!out){set=new Set();for(const q of pts(d))set.add(K(q[0],q[1]));}
  if(!out)for(const k of set){const o=occ.get(k);const t='#'+d.n+'|'+Math.round(d.y);if(o)o.push(t);else occ.set(k,[t]);} }
 return {S2,D2,logS,logD,mv,rm,kept,nd:ds.length};
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome')); q = b.new_page(viewport={'width': 390, 'height': 844})
    q.route('**/*googleapis*/**', lambda r: r.abort()); q.goto('file://' + tmp); q.wait_for_timeout(1200)
    q.evaluate('()=>{window.__rawMap=1}'); q.click('#startBtn'); q.wait_for_timeout(1500); r = q.evaluate(PRE + POST); b.close()
print('stations moved', len(r['S2']), '/ scenery', r['nd'], 'moved', r['mv'], 'removed', r['rm'])
r = {'s': r['S2'], 'd': r['D2']}
d=';'.join(k.split('@')[1]+','+(','.join(map(str,v)) if v else '') for k,v in r['d'].items())
s=';'.join(k+','+','.join(map(str,v)) for k,v in r['s'].items())
open('src/data_tidy.js','w').write('// made by tools/tidy_map.py: pictures of stations and scenery that had covered a sign, a square, the rails or each other, and how far they move\nconst TIDY = { s: '+json.dumps(s)+', d: '+json.dumps(d)+' };\n')
