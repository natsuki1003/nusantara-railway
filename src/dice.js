// ===== Solid dice: one rounded block per die, computed for every pixel, so it has no seams =====
// Thrown from the player's side, it lands, hops, and rolls over its edges until it lies flat. Falls back to a drawn die without WebGL.
const DICE3 = (() => {
  let cv = null, gl = null, pr = null, U = {}, bad = false;
  const VS = 'attribute vec2 a;uniform vec4 q;varying vec2 v;void main(){v=q.xy+a*q.zw;gl_Position=vec4(v,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform vec2 half_;uniform vec3 eye,rt,up,c;uniform mat3 R;uniform float shad,px,glow;
const vec3 L=vec3(-.46,.84,-.27);
float sd(vec3 p){vec3 d=abs(p)-.74;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-.26;}
float pip(vec2 u,float n){vec2 a=abs(u);float d=9.;if(n>3.5)d=length(a-.47);else if(n>1.5)d=length(u-.47*sign(u.x+u.y+1e-4));if(n>5.5)d=min(d,length(vec2(a.x-.47,u.y)));if(mod(n,2.)>.5)d=min(d,length(u));return d;}
void main(){vec3 tgt=rt*v.x*half_.x+up*v.y*half_.y,rd=normalize(tgt-eye);
 if(shad>.5){float t=-eye.y/rd.y;vec3 f=eye+rd*t;float k=1.,s=.02;vec3 l=normalize(L);for(int i=0;i<18;i++){vec3 p=f+l*s-c;float d=sd(p*R);k=min(k,.5+3.2*d/s);s+=clamp(d,.06,.6);}
  float ao=exp(-max(sd((f-c)*R),0.)*3.4)*.5;float a=max(1.-clamp(k,0.,1.),0.)*.4;a=max(a,ao);gl_FragColor=vec4(vec3(.02,.1,.12)*a,a);return;}
 vec3 o=(eye-c)*R,d=rd*R;float b=dot(o,d),t=max(-b-1.75,0.),m=9.,tm=0.,h=0.;bool hit=false;for(int i=0;i<44;i++){h=sd(o+d*t);if(h<.0012){hit=true;break;}if(h<m){m=h;tm=t;}t+=h;if(t>-b+1.75)break;}
 float A=1.;if(!hit){A=1.-smoothstep(0.,px*1.3,m);if(glow>0.){float g=glow*exp(-m*5.);if(A<=0.){gl_FragColor=vec4(vec3(1.,.86,.42)*g*.85,g*.55);return;}}if(A<=0.)discard;}
 vec3 p=o+d*(hit?t:tm),e=vec3(.002,0.,0.);vec3 n=normalize(vec3(sd(p+e.xyy)-sd(p-e.xyy),sd(p+e.yxy)-sd(p-e.yxy),sd(p+e.yyx)-sd(p-e.yyx)));
 vec3 q=abs(p);float f;vec2 u;vec3 ax,ay;if(q.y>q.x&&q.y>q.z){f=p.y>0.?1.:6.;u=p.xz;ax=vec3(1,0,0);ay=vec3(0,0,1);}else if(q.x>q.z){f=p.x>0.?2.:5.;u=p.zy;ax=vec3(0,0,1);ay=vec3(0,1,0);}else{f=p.z>0.?3.:4.;u=p.xy;ax=vec3(1,0,0);ay=vec3(0,1,0);}
 float r=f<1.5?.33:.175,dp=pip(u,f),in_=1.-smoothstep(r-px,r+px,dp),rim=1.-smoothstep(0.,.05,abs(dp-r-.015));
 vec2 g=vec2(pip(u+vec2(.004,0.),f)-pip(u-vec2(.004,0.),f),pip(u+vec2(0.,.004),f)-pip(u-vec2(0.,.004),f))/.008;vec3 gd=ax*g.x+ay*g.y;
 vec3 nn=normalize(n-gd*in_*min(dp/r,1.)*.95);
 vec3 w=R*nn,wg=R*n,l=normalize(L),V=-rd;float df=max(dot(w,l),0.),sky=.5+.5*w.y;
 vec3 base=mix(vec3(1.,.985,.945),f<1.5?vec3(.86,.13,.1):vec3(.09,.15,.17),in_);
 vec3 lit=vec3(1.,.96,.88)*df*.6+mix(vec3(.6,.55,.48),vec3(.66,.71,.76),sky)*.72+vec3(.2,.19,.17)*max(dot(w,vec3(-.35,.2,.9)),0.);
 float y=(R*p).y+c.y;lit*=mix(.72,1.,smoothstep(0.,1.1,y));vec3 col=base*lit;
 vec3 H=normalize(l+V);float sp=pow(max(dot(w,H),0.),in_>.5?38.:70.);float cr=dot(normalize(R*gd+1e-5),normalize(vec3(.6,-.6,.6)))*min(dp/r,1.);col*=mix(1.,.62+.75*smoothstep(-.7,.8,cr),in_);col+=vec3(1.,.95,.88)*(sp*.5*(1.-in_)+in_*smoothstep(.42,.8,cr)*(f<1.5?.34:.3));
 float fr=pow(1.-max(dot(wg,V),0.),3.);col+=vec3(.75,.9,1.)*fr*.16*(1.-in_);col+=rim*max(dot(wg,l),0.)*.06*(1.-in_);col*=1.-.12*rim*(1.-in_);
 gl_FragColor=vec4(min(col,1.)*A,A);}`;
  function init() {
    if (bad) return false; if (gl && !gl.isContextLost()) return true;
    try {
      cv = document.createElement('canvas'); cv.className = 'dgl'; gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false }); if (!gl) throw 0;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (const k of ['q', 'half_', 'eye', 'rt', 'up', 'c', 'R', 'shad', 'px', 'glow']) U[k] = gl.getUniformLocation(pr, k); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true;
    } catch (e) { if (e && e.message) console.warn('dice', e.message); bad = true; return false; }
  }
  // small matrix helpers (rows)
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const rot = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
  const Q = Math.PI / 2, UP = { 1: rot([1, 0, 0], 0), 6: rot([1, 0, 0], Q * 2), 2: rot([0, 0, 1], Q), 5: rot([0, 0, 1], -Q), 3: rot([1, 0, 0], -Q), 4: rot([1, 0, 0], Q) };
  const sup = (M) => (Math.abs(M[1][0]) + Math.abs(M[1][1]) + Math.abs(M[1][2])) * 0.74 + 0.26;
  const AIR = 0.36, HOP = 0.24, RL = [0.12, 0.15, 0.24], LEN = AIR + HOP + RL.reduce((a, b) => a + b);
  function pose(D, t) { // where the block is, t seconds after the throw
    let s = 0, ang = 0, y = -1, tw = 0, T = t; const R1 = 2 * RL.length, H1 = 2.7, F1 = 8.5;
    if (T < AIR) { const k = T / AIR; s = -(R1 + H1 + F1 * (1 - k)); ang = -Q * (RL.length + 2 + 5 * (1 - k)); y = 1 + 7 * (1 - k) * (0.35 + k) * 0.9; tw = (1 - k) * D.tw; }
    else if ((T -= AIR) < HOP) { const k = T / HOP; s = -(R1 + H1 * (1 - k)); ang = -Q * (RL.length + 2 * (1 - k)); y = 1.02 + 4 * k * (1 - k) * 1.35; }
    else { T -= HOP; let i = 0; while (i < RL.length && T >= RL[i]) T -= RL[i++]; if (i >= RL.length) { const w = Math.exp(-T * 16) * Math.sin(T * 60) * 0.05; ang = Math.max(0, w) * -1; s = 0; } else { const last = i === RL.length - 1, k = T / RL[i], a = Q * (last ? 0.5 * Math.pow(k * 2, k < 0.5 ? 0.8 : 1) * (k < 0.5 ? 1 : 0) + (k < 0.5 ? 0 : 0.5 + 0.5 * Math.pow((k - 0.5) * 2, 1.7)) : k); s = -2 * (RL.length - i) + (1 - Math.cos(a) + Math.sin(a)); ang = -Q * (RL.length - i) + a; } }
    let M = mul(rot([0, 1, 0], D.yaw), UP[D.n]); const d = [-Math.sin(D.yaw), 0, -Math.cos(D.yaw)], w = [d[2], 0, -d[0]]; M = mul(rot(w, ang), M); if (tw) M = mul(rot([d[0] * 0.8, 0.6, d[2] * 0.8], tw), M);
    const h = sup(M); return { M, p: [D.x + d[0] * s, Math.max(y, h), D.z + d[2] * s] };
  }
  const EL = 1.0, DIST = 30, eye = [0, Math.sin(EL) * DIST, Math.cos(EL) * DIST], upv = [0, Math.cos(EL), -Math.sin(EL)];
  function layout(vals) { // up to three in a row
    const rows = []; for (let i = 0; i < vals.length;) { const left = vals.length - i, k = left === 4 ? 2 : Math.min(3, left); rows.push(vals.slice(i, i + k)); i += k; }
    const D = []; rows.forEach((r, j) => r.forEach((n, i) => D.push({ n, x: (i - (r.length - 1) / 2) * 3.15 + (Math.random() - 0.5) * 0.3, z: (j - (rows.length - 1) / 2) * 3.4 + (Math.random() - 0.5) * 0.4, yaw: (Math.random() < 0.5 ? -1 : 1) * (0.16 + Math.random() * 0.3), tw: (Math.random() - 0.5) * 5, at: D.length * 0.06 })));
    return { D, wide: Math.max(...rows.map((r) => r.length)), rows: rows.length };
  }
  function draw(W, H, u, D, t, glow) {
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const hx = W / 2 / u, hy = H / 2 / u;
    gl.uniform2f(U.half_, hx, hy); gl.uniform3fv(U.eye, eye); gl.uniform3f(U.rt, 1, 0, 0); gl.uniform3fv(U.up, upv); gl.uniform1f(U.px, 1 / u / (cv.width / W) * 1.2);
    const P = D.map((d) => ({ d, ...pose(d, Math.max(0, t - d.at)) })).filter((o) => t >= o.d.at).sort((a, b) => a.p[2] - b.p[2]);
    const quad = (x, y, z, r) => { const vx = x, vy = y * upv[1] + z * upv[2], dp = DIST - (y * Math.sin(EL) + z * Math.cos(EL)), k = DIST / dp; gl.uniform4f(U.q, vx * k / hx, vy * k / hy, r * k / hx, r * k / hy); };
    for (const pass of [1, 0]) for (const o of P) { gl.uniform1f(U.shad, pass); gl.uniform1f(U.glow, glow); gl.uniform3fv(U.c, o.p); const M = o.M; gl.uniformMatrix3fv(U.R, false, [M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]); if (pass) quad(o.p[0] + o.p[1] * 0.4, 0, o.p[2] + o.p[1] * 0.22, 3.1); else quad(o.p[0], o.p[1], o.p[2], glow ? 2.6 : 1.85); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  // roll in the element `el`; returns the time until the dice lie still (ms), or 0 when it cannot draw
  function roll(el, vals) {
    if (!init()) return 0; const W = el.clientWidth || innerWidth, H = el.clientHeight || innerHeight, k = Math.min(2, devicePixelRatio || 1); cv.width = W * k; cv.height = H * k; cv.style.width = W + 'px'; cv.style.height = H + 'px'; el.prepend(cv);
    const { D, wide, rows } = layout(vals), u = Math.min(46, W / (wide * 3.15 + 1.2), H * 0.5 / (rows * 3.4)), end = LEN + (vals.length - 1) * 0.06, t0 = performance.now();
    SND.play('shake', { v: 0.6 }); D.forEach((d) => { let at = AIR + d.at, v = 1; SND.play('knock', { at, v, gap: 25 }); at += HOP; SND.play('knock', { at, v: 0.75, r: 1.08, gap: 25 }); RL.forEach((x, i) => { at += x; SND.play('knock', { at, v: Math.max(0.18, 0.55 - i * 0.12), r: 1.16 + i * 0.05, gap: 25 }); }); });
    const f = () => { if (!cv.isConnected || el.hidden) return; const t = (performance.now() - t0) / 1000, g = t > end ? Math.min(1, (t - end) * 7) * (0.75 + 0.25 * Math.sin((t - end) * 12)) : 0; draw(W, H, u, D, t, g); if (t < end + 1.6) requestAnimationFrame(f); }; f(); return end * 1000;
  }
  function still(vals, W, H, k = 2, t = 9) { if (!init()) return null; cv.width = W * k; cv.height = H * k; const { D, wide, rows } = layout(vals); D.forEach((d) => { d.at = 0; }); draw(W, H, Math.min(W / (wide * 3.15 + 0.2), H / (rows * 3.6)), D, t, 0); return cv.toDataURL(); }
  return { roll, still };
})();
