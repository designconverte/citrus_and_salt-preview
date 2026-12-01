/* GERADO por tools/build-engine.py a partir de tools/styleguide/app.js. Nao editar a mao. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const css = (n) => getComputedStyle(root).getPropertyValue(n).trim();
const BASE = (document.currentScript && document.currentScript.src || '').replace(/js\/engine\.js.*$/, '');
const A = new Proxy({}, { get: (_, k) => BASE + 'img/' + String(k) + '.webp' });
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const api = {};
/* ---------- laco unico, so com o que esta na tela ---------- */
const loops = [];
function onFrame(el, fn, fail) {
  const o = { el, fn, fail, on: false, bad: 0 };
  new IntersectionObserver((e) => { o.on = e[0].isIntersecting; }, { rootMargin: '80px' }).observe(el);
  loops.push(o);
}
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now;
  /* cada cena isolada: um erro numa nao para as outras; 30 erros seguidos desligam so aquela cena */
  for (const l of loops) if (l.on && l.bad < 30) { try { l.fn(now / 1000, dt); l.bad = 0; } catch (e) { if (!l.bad++) console.warn('scene', e); if (l.bad === 30 && l.fail) l.fail(); } }
}
requestAnimationFrame(tick);
const prog = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const ptr = { x: innerWidth * 0.62, y: innerHeight * 0.4, t: -99 };
addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now() / 1000; }, { passive: true });
function fit(c, max = 1.75) {
  const d = Math.min(devicePixelRatio || 1, max), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  return { d, w, h };
}

/* ---------- casa ---------- */
const houseSubs = [];
let house = 'boston';
function setHouse(h, at) {
  if (h === house) return;
  house = h; root.dataset.house = h;
  $$('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === h)));
  houseSubs.forEach((f) => f(h, at));
}
$$('[data-set]').forEach((b) => b.addEventListener('click', () => setHouse(b.dataset.set)));
/* ---------- WebGL ---------- */
function program(gl, vs, fs) {
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
function texture(gl, img, o = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, o.repeat ? 0 : 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const w = o.repeat ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
  return t;
}
function mesh(gl, nx, ny, W, H) {
  const n = (nx + 1) * (ny + 1), base = new Float32Array(n * 2), uv = new Float32Array(n * 2), idx = new Uint16Array(nx * ny * 6);
  for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k++) { base[k * 2] = i / nx * W; base[k * 2 + 1] = j / ny * H; uv[k * 2] = i / nx; uv[k * 2 + 1] = j / ny; }
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, base, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ub = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  return { n, base, pos: new Float32Array(base), vao, pb, count: idx.length };
}
const GLSL = `#version 300 es
precision highp float;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
uniform vec2 u_org;uniform float u_rad,u_from,u_to;
float skin(vec2 w){float c=9.;vec2 g=w/c,id=floor(g),f=fract(g)-.5;float h=h1(id);f+=(vec2(h,h1(id+7.))-.5)*.35;
 float d=distance(w,u_org);float pr=clamp((u_rad-d)/150.-h*.7,0.,1.);return mix(u_from,u_to,1.-smoothstep(pr*1.1-.06,pr*1.1+.02,length(f)));}
float wash(vec2 w){float d=distance(w,u_org)+(vn(w*.02)-.5)*140.;return mix(u_from,u_to,smoothstep(0.,60.,u_rad-d-60.));}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(0.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec3 camo(vec3 c){vec3 h=rgb2hsv(c);h.x=fract(1.425-h.x);h.y=min(1.,h.y*1.06);return hsv2rgb(h);}
`;

/* ---------- capa: o polvo acorda ---------- */
async function sea() {
  const cv = $('#sea'), hero = $('#hero');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  const [oi, bi] = await Promise.all([load(innerWidth < 761 ? A['octo-640'] : A.octo), load(A.brick)]);
  const VW = 815, VH = 1100;
  const VS = `#version 300 es
  layout(location=0)in vec2 a;layout(location=1)in vec2 b;uniform vec2 u_res,u_o,u_e,u_ec,u_off;uniform float u_s,u_z;out vec2 v_uv,v_w,v_s;
  void main(){vec2 s=u_o+a*u_s;s=u_ec+(s-u_e)*u_z+u_off;v_s=s;v_uv=b;v_w=b*vec2(${VW}.,${VH}.);gl_Position=vec4(s/u_res*vec2(2,-2)+vec2(-1,1),0,1);}`;
  const FS = GLSL + `in vec2 v_uv,v_w,v_s;out vec4 o;uniform sampler2D u_t;uniform vec2 u_lp,u_look;uniform float u_amb,u_shadow,u_blink;uniform vec3 u_lc;
  void main(){vec2 q=v_w;
   if(u_shadow>.5){float a=textureLod(u_t,v_uv,4.5).a;o=vec4(0,0,0,a*.55);return;}
   vec2 e=q-vec2(327.6,394.);float cs=.82,sn=.57;vec2 r=vec2(cs*e.x-sn*e.y,sn*e.x+cs*e.y)/vec2(27.,20.);float d=length(r);
   vec2 uv=v_uv;
   if(d<1.1){float w=1.-smoothstep(.35,1.02,d);uv-=u_look*w*vec2(6.5,5.5)/vec2(${VW}.,${VH}.);}
   vec4 t=texture(u_t,uv);vec3 c=t.rgb/max(t.a,.001);
   if(d<1.12&&u_blink>.01){float lid=-1.15+2.35*u_blink;float m=smoothstep(.06,-.06,r.y-lid)*(1.-smoothstep(.98,1.12,d));
    vec3 l=texture(u_t,(q+vec2(-12.,-38.))/vec2(${VW}.,${VH}.)).rgb;l=mix(l*.86,vec3(.08,.03,.1),smoothstep(.16,.0,abs(r.y-lid))*.85);c=mix(c,l,m);}
   float k=skin(v_w);c=mix(c,camo(c),k);
   float li=exp(-pow(distance(v_s,u_lp)/330.,2.));c=c*(u_amb*.92)+c*u_lc*li*.75*u_amb;c=mix(c,c*c*(3.-2.*c),.35);
   o=vec4(c,1.)*t.a;}`;
  const BG = `#version 300 es
  layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}`;
  const BF = GLSL + `in vec2 v;out vec4 o;uniform sampler2D u_t;uniform vec2 u_res,u_lp,u_o,u_e,u_ec;uniform float u_s,u_z,u_amb;uniform vec3 u_lc;
  void main(){vec2 s=vec2(v.x,1.-v.y)*u_res;float zz=1.+(u_z-1.)*.55;vec2 w=((s-u_ec)/zz+u_e-u_o)/u_s;
   float b=texture(u_t,w/vec2(330.,660.)).r;float k=wash(w);
   vec3 ba=mix(vec3(.030,.235,.285),vec3(.46,.105,.335),k);vec3 hi=mix(vec3(.19,.60,.69),vec3(.93,.40,.68),k);
   float li=exp(-pow(distance(s,u_lp)/420.,2.));float vg=smoothstep(1.25,.25,distance(v,vec2(.66,.55)));
   vec3 c=ba*(.35+b*1.25)*(.5+.6*vg);c+=hi*li*(.10+b*.5)*.62;c+=hi*pow(b,3.)*.09*vg;
   float edge=u_rad>0.?exp(-pow((distance(w,u_org)-u_rad+60.)/34.,2.)):0.;c+=hi*edge*.32*abs(u_to-u_from)*step(u_rad,2600.);
   o=vec4(c*u_amb,1.);}`;
  const PV = `#version 300 es
  layout(location=0)in vec2 a;uniform vec2 u_res,u_c;uniform float u_r;out vec2 v,v_w;uniform vec2 u_wc;void main(){v=a*2.-1.;vec2 s=u_c+v*u_r;v_w=u_wc+v*u_r;gl_Position=vec4(s/u_res*vec2(2,-2)+vec2(-1,1),0,1);}`;
  const PF = GLSL + `in vec2 v,v_w;out vec4 o;uniform sampler2D u_t;uniform vec3 u_col;uniform float u_amb,u_seed,u_mode;
  void main(){float d=length(v);if(u_mode>.5){float a=1.-smoothstep(.86,1.,d);o=vec4(vec3(.008,.047,.063)*a,a);return;}
   float a=1.-smoothstep(.9,.97,d+(vn(v*7.+u_seed*9.)-.5)*.07);float b=texture(u_t,v_w/vec2(330.,660.)).r;
   vec3 c=u_col;float k=wash(v_w);c=mix(c,camo(c),k);c*=(.5+b*.85);c+=.4*smoothstep(.45,.0,distance(v,vec2(-.3,-.35)))*vec3(.6,.6,.7);c*=1.-.35*smoothstep(.3,1.,distance(v,vec2(-.4,-.4))*.7);
   o=vec4(c*u_amb,1.)*a*.94;}`;
  let P, B, Q;
  try { P = program(gl, VS, FS); B = program(gl, BG, BF); Q = program(gl, PV, PF); } catch (e) { console.warn('styleguide gl', e); return; }
  const to = texture(gl, oi), tb = texture(gl, bi, { repeat: true });
  const M = mesh(gl, 66, 88, VW, VH), quad = mesh(gl, 1, 1, 1, 1);
  root.classList.add('gl');

  /* bracos: linha central, do corpo para a ponta */
  const arms = [
    { p: [[350, 418], [285, 428], [222, 482], [172, 560], [140, 632]], R: 62, amp: 15, k: 0.8, w: 1.1, ph: 0 },
    { p: [[480, 520], [535, 620], [520, 750], [430, 845], [300, 880], [190, 838], [138, 745], [165, 672], [235, 636], [310, 650], [350, 708], [335, 772], [298, 745]], R: 58, amp: 17, k: 1.5, w: 0.9, ph: 1.4 },
    { p: [[540, 520], [575, 450], [640, 410], [712, 412], [764, 460], [776, 520], [745, 560], [712, 540]], R: 46, amp: 11, k: 1.1, w: 1.2, ph: 2.6 },
    { p: [[205, 955], [152, 966], [120, 1008], [110, 1060], [140, 1098]], R: 44, amp: 13, k: 0.9, w: 1.35, ph: 3.5 },
    { p: [[600, 590], [680, 640], [730, 720], [770, 800]], R: 80, amp: 8, k: 0.8, w: 0.8, ph: 4.4 },
    { p: [[520, 760], [500, 860], [470, 940], [440, 1040], [480, 1100]], R: 60, amp: 8, k: 0.9, w: 0.95, ph: 5.2 },
  ];
  const W = [];
  for (let v = 0; v < M.n; v++) {
    const x = M.base[v * 2], y = M.base[v * 2 + 1], list = [];
    const eyeGuard = smooth(34, 96, Math.hypot(x - 327, y - 394));
    arms.forEach((a, ai) => {
      let best = 1e9, bt = 0, nx = 0, ny = 0, acc = 0, tot = 0;
      for (let i = 1; i < a.p.length; i++) tot += Math.hypot(a.p[i][0] - a.p[i - 1][0], a.p[i][1] - a.p[i - 1][1]);
      for (let i = 1; i < a.p.length; i++) {
        const [x0, y0] = a.p[i - 1], [x1, y1] = a.p[i], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
        const s = clamp(((x - x0) * dx + (y - y0) * dy) / (L * L)), d = Math.hypot(x - x0 - dx * s, y - y0 - dy * s);
        if (d < best) { best = d; bt = (acc + s * L) / tot; nx = -dy / L; ny = dx / L; }
        acc += L;
      }
      const w = (1 - smooth(a.R * 0.3, a.R * 1.25, best)) * Math.pow(bt, 1.15) * eyeGuard;
      if (w > 0.004) list.push(ai, w, bt, nx, ny);
    });
    const mw = (1 - smooth(60, 250, Math.hypot((x - 420) * 0.95, (y - 190) * 0.8))) * eyeGuard * smooth(0, 60, VW - x);
    const sw = (1 - smooth(20, 88, Math.hypot(x - 297, y - 744)));
    W.push({ list, mw, sw });
  }
  const pull = arms.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  let G = {};
  function layout() {
    const { d, w, h } = fit(cv, 1.6); gl.viewport(0, 0, cv.width, cv.height);
    const mob = w < 761 || w / h < 1.05;
    let s, ox, oy;
    if (mob) { s = Math.max(w * 1.5, h * 1.25) / VW; ox = w * 0.56 - 322.4 * s; oy = h * 0.4 - 386.4 * s; }
    else { const oh = Math.max(h * 1.2, w * 0.66); s = oh / VH; ox = w - VW * s * 0.95; oy = -(oh - h) * 0.32; }
    G = { d, w, h, s, ox, oy, ex: ox + 322.4 * s, ey: oy + 386.4 * s, mob };
  }
  layout(); addEventListener('resize', layout); new ResizeObserver(layout).observe(cv);
  const bub = []; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const cols = [[0.11, 0.36, 0.55], [0.17, 0.53, 0.62], [0.52, 0.27, 0.52], [0.80, 0.38, 0.58], [0.72, 0.72, 0.76], [0.12, 0.28, 0.44]];
  for (let i = 0; i < 40; i++) bub.push({ x: -420 + rnd() * 760, y: rnd() * 1200, r: 5 + Math.pow(rnd(), 2.6) * 34, c: cols[(rnd() * cols.length) | 0], s: rnd(), dx: 0, dy: 0 });
  const st = { from: 0, to: 0, rad: 5000, org: [420, 400], lx: G.w * 0.6, ly: G.h * 0.4, amb: RM ? 1 : 0, born: -1, blink: 0, nextBlink: 3, look: [0, 0], startle: 0 };
  function flip(h, at) {
    st.from = st.to; st.to = h === 'burlington' ? 1 : 0;
    st.org = at ? at : [420, 400]; st.rad = RM ? 5000 : 0.1; st.startle = 1;
    const l = [1.0, 0.75, 0.9]; st.lc = l;
  }
  houseSubs.push((h, at) => flip(h, at));
  const toWorld = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left - G.ox) / G.s, (y - r.top - G.oy) / G.s]; };
  if (!COARSE) cv.addEventListener('click', (e) => setHouse(house === 'boston' ? 'burlington' : 'boston', toWorld(e.clientX, e.clientY)));
  api.camo = (at) => setHouse(house === 'boston' ? 'burlington' : 'boston', at || [327, 394]); api.state = st; api.geo = () => G;

  onFrame(hero, (t, dt) => {
    if (st.born < 0) st.born = t;
    const p = 0, age = t - st.born;
    /* neon acende: duas piscadas e firma */
    if (!RM) { const on = age < 0.25 ? 0.12 : age < 0.36 ? 0.8 : age < 0.5 ? 0.2 : age < 0.62 ? 0.9 : age < 0.8 ? 0.45 : 1; st.amb = lerp(st.amb, on, 1 - Math.pow(0.0005, dt)); }
    const z0 = smooth(0.04, 0.98, p), z = Math.exp(z0 * z0 * 4.9);
    const c0 = smooth(0.02, 0.62, p), ecx = lerp(G.ex, G.w * 0.5, c0), ecy = lerp(G.ey, G.h * 0.5, c0);
    const idle = t - ptr.t > 2.5, r = cv.getBoundingClientRect();
    const tx = idle ? G.ex + Math.cos(t * 0.5) * G.w * 0.2 : ptr.x - r.left, ty = idle ? G.ey + Math.sin(t * 0.73) * G.h * 0.28 : ptr.y - r.top;
    const f = 1 - Math.pow(0.02, dt); st.lx = lerp(st.lx, tx, f); st.ly = lerp(st.ly, ty, f);
    if (st.rad < 4000) st.rad += dt * (520 + st.rad * 1.1);
    st.startle *= Math.pow(0.12, dt);
    /* olho */
    const dx = tx - ecx, dy = ty - ecy, L = Math.hypot(dx, dy) || 1, g = Math.min(1, L / 240) * (1 - smooth(0.05, 0.3, p));
    st.look[0] = lerp(st.look[0], dx / L * g, f); st.look[1] = lerp(st.look[1], dy / L * g, f);
    st.nextBlink -= dt; if (st.nextBlink < 0) { st.bt = t; st.nextBlink = 2.8 + Math.random() * 4; }
    const b = (t - (st.bt || -9)) / 0.26; st.blink = p > 0.12 || RM ? 0 : (b >= 0 && b <= 1 ? Math.sin(b * Math.PI) : 0);
    /* corpo */
    const wp = [(st.lx - G.ox) / G.s, (st.ly - G.oy) / G.s], calm = RM ? 0 : 1 - smooth(0.1, 0.45, p) * 0.75, am = 1 + st.startle * 2.1;
    arms.forEach((a, i) => {
      const tip = a.p[a.p.length - 1], ddx = wp[0] - tip[0], ddy = wp[1] - tip[1], dd = Math.hypot(ddx, ddy) || 1;
      const reach = idle || RM ? 0 : Math.max(0, 1 - dd / 420) * 26, q = pull[i];
      q.vx += ((ddx / dd) * reach - q.x) * 38 * dt; q.vy += ((ddy / dd) * reach - q.y) * 38 * dt; q.vx *= Math.pow(0.02, dt); q.vy *= Math.pow(0.02, dt); q.x += q.vx * dt; q.y += q.vy * dt;
    });
    const br = Math.sin(t * 1.15) * calm, sa = (Math.sin(t * 0.8 + 1) * 0.3 + st.startle * 0.8) * calm, P_ = M.pos, B_ = M.base;
    for (let v = 0; v < M.n; v++) {
      const o = W[v]; let x = B_[v * 2], y = B_[v * 2 + 1];
      const X = x, Y = y;
      if (o.mw) { x += (X - 420) * 0.028 * br * o.mw + Math.sin(t * 0.7) * 3 * o.mw; y += (Y - 190) * 0.036 * br * o.mw; }
      if (o.sw) { const ca = Math.cos(sa * o.sw), sn = Math.sin(sa * o.sw), rx = X - 297, ry = Y - 744; x += rx * ca - ry * sn - rx; y += rx * sn + ry * ca - ry; }
      for (let i = 0; i < o.list.length; i += 5) {
        const a = arms[o.list[i]], w = o.list[i + 1], bt = o.list[i + 2], q = pull[o.list[i]];
        const s = Math.sin(6.283 * a.k * bt - t * a.w * 1.5 + a.ph) * a.amp * w * calm * am;
        x += o.list[i + 3] * s + q.x * w; y += o.list[i + 4] * s + q.y * w;
      }
      P_[v * 2] = x; P_[v * 2 + 1] = y;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, M.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P_);
    gl.clearColor(0.008, 0.047, 0.063, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const lcol = house === 'boston' ? [1.0, 0.62, 0.85] : [0.6, 0.95, 1.0];
    const common = (S) => {
      gl.useProgram(S.p); const u = S.u;
      gl.uniform2f(u.u_res, G.w, G.h); gl.uniform2f(u.u_org, st.org[0], st.org[1]); gl.uniform1f(u.u_rad, st.rad); gl.uniform1f(u.u_from, st.from); gl.uniform1f(u.u_to, st.to);
      gl.uniform1f(u.u_amb, st.amb); gl.uniform2f(u.u_lp, st.lx, st.ly); gl.uniform3f(u.u_lc, ...lcol); gl.uniform1f(u.u_s, G.s); gl.uniform1f(u.u_z, z);
      gl.uniform2f(u.u_o, G.ox, G.oy); gl.uniform2f(u.u_e, G.ex, G.ey); gl.uniform2f(u.u_ec, ecx, ecy);
    };
    common(B); gl.bindVertexArray(quad.vao); gl.bindTexture(gl.TEXTURE_2D, tb); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    if (z < 6) {
      common(Q); gl.uniform1f(Q.u.u_mode, 0);
      for (const o of bub) {
        const yy = ((o.y - t * (10 + o.s * 16)) % 1250 + 1250) % 1250 - 60, sx0 = G.ox + (o.x + Math.sin(t * 0.5 + o.s * 9) * 9) * G.s, sy0 = G.oy + yy * G.s;
        const ddx = sx0 - st.lx, ddy = sy0 - st.ly, dd = Math.hypot(ddx, ddy) || 1, pu = Math.max(0, 1 - dd / 170) * 46;
        o.dx = lerp(o.dx, ddx / dd * pu, f); o.dy = lerp(o.dy, ddy / dd * pu, f);
        const sx = ecx + (sx0 + o.dx - G.ex) * z, sy = ecy + (sy0 + o.dy - G.ey) * z;
        gl.uniform2f(Q.u.u_c, sx, sy); gl.uniform2f(Q.u.u_wc, o.x, yy); gl.uniform1f(Q.u.u_r, o.r * G.s * z); gl.uniform1f(Q.u.u_seed, o.s); gl.uniform3f(Q.u.u_col, ...o.c);
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      }
    }
    common(P); gl.bindVertexArray(M.vao); gl.bindTexture(gl.TEXTURE_2D, to); gl.uniform2f(P.u.u_look, st.look[0], st.look[1]); gl.uniform1f(P.u.u_blink, st.blink);
    gl.uniform1f(P.u.u_shadow, 1); gl.uniform2f(P.u.u_off, (G.ex - st.lx) * 0.02 + 10, 24); if (z < 4) gl.drawElements(gl.TRIANGLES, M.count, gl.UNSIGNED_SHORT, 0);
    gl.uniform1f(P.u.u_shadow, 0); gl.uniform2f(P.u.u_off, 0, 0); gl.drawElements(gl.TRIANGLES, M.count, gl.UNSIGNED_SHORT, 0);
    if (z0 > 0.3) { /* a pupila engole a tela */
      common(Q); gl.bindVertexArray(quad.vao); gl.uniform1f(Q.u.u_mode, 1); const pr = 7.6 * G.s * z * smooth(0.3, 0.72, z0) * lerp(1, 1.25, smooth(0.7, 1, z0));
      gl.uniform2f(Q.u.u_c, ecx, ecy); gl.uniform1f(Q.u.u_r, pr); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
  });
}

const AMP = (() => {
  const K = [[113, 170, 1.2], [101, 176, 2.6], [92, 182.6, 3.6], [104, 186.6, 4], [125, 186, 4.4], [146, 183.2, 5.2], [157.5, 175.5, 7], [151, 165.5, 9.4], [137, 154, 10.6], [122, 142, 11], [108, 127, 10.6], [97, 112, 10.3], [87, 95, 10], [79, 77, 9.8], [73, 60, 9.6], [71, 45, 9.7], [76, 31, 9.7], [91, 26, 9.6], [106, 33, 9.8], [110, 48, 10], [105, 63, 9.6], [97, 77, 9.1], [86, 92, 8.8], [73, 106, 9.6], [64, 121, 11], [62, 138, 11.6], [69, 154, 11.5], [85, 162.5, 11], [103, 158, 10.2], [118, 148, 9.2], [133, 137, 8.2], [147, 122, 7.4], [157, 107, 6.6], [162, 92, 6.2], [160, 78, 6.2], [153, 68, 6.2], [142, 64.5, 6.4], [131, 68, 6.5], [126.5, 79, 6.5], [130, 89, 6], [138, 91.5, 5], [143.5, 87, 3.6], [143, 80, 2]];
  const S = 12, pts = [];
  for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < S; j++) {
    const t = j / S, p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)];
    const c = (n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t);
    pts.push({ x: c(0), y: c(1), w: c(2) });
  }
  const N = pts.length;
  const ramps = {
    boston: ['#0b1c3f', '#2b3f97', '#2f62b6', '#1c86c9', '#14a5dc', '#37bde6', '#1f97d2', '#2c6cbd', '#3a4da6', '#0d1c47'],
    burlington: ['#3a0a2c', '#84206b', '#b63a86', '#dc57a0', '#f07fbb', '#ffa6d3', '#e768ae', '#b63f8c', '#8a2a74', '#350a2c'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ramp = (k, v) => { const a = ramps.boston, b = ramps.burlington, p = v * (a.length - 1), i = Math.min(a.length - 2, p | 0), f = p - i; return 'rgb(' + [0, 1, 2].map((n) => Math.round(lerp(lerp(hex(a[i])[n], hex(a[i + 1])[n], f), lerp(hex(b[i])[n], hex(b[i + 1])[n], f), k))).join() + ')'; };
  const BANDS = 18;
  let tile = null; load(A.skin).then((im) => { const q = document.createElement('canvas'); q.width = im.width * 2; q.height = im.height * 2; const x = q.getContext('2d'); x.translate(im.width, im.height); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { x.save(); x.scale(a, b); x.drawImage(im, 0, 0); x.restore(); }); tile = q; });
  const bufs = new WeakMap();
  function draw(main, box, grow, k, time, sway = 1) {
    /* pinta num buffer, encosta a pele do mural e devolve */
    let B = bufs.get(main); if (!B) { B = [document.createElement('canvas'), document.createElement('canvas')]; bufs.set(main, B); }
    const T = main.getTransform().a, bx = box.x - box.w * 0.3, by = box.y - box.h * 0.08, bw = box.w * 1.6, bh = box.h * 1.16;
    B.forEach((q) => { if (q.width !== Math.ceil(bw * T) || q.height !== Math.ceil(bh * T)) { q.width = Math.ceil(bw * T); q.height = Math.ceil(bh * T); } });
    const c = B[0].getContext('2d'), m = B[1].getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, B[0].width, B[0].height); c.setTransform(T, 0, 0, T, -bx * T, -by * T);
    const skin = () => {
      if (!tile) return; m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'copy'; m.drawImage(B[0], 0, 0);
      c.save(); c.globalCompositeOperation = 'overlay'; const f = box.h / 620; c.translate(bx, by); c.scale(f, f); c.fillStyle = c.createPattern(tile, 'repeat'); c.fillRect(0, 0, bw / f, bh / f); c.restore();
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(B[1], 0, 0); c.restore();
    };
    const sc = Math.min(box.w / 124, box.h / 178), ox = box.x + box.w / 2 - 109 * sc, oy = box.y + box.h / 2 - 103 * sc;
    const end = Math.floor(clamp(grow) * (N - 1)); if (end < 3) return;
    const X = new Float32Array(N), Y = new Float32Array(N), HW = new Float32Array(N), NX = new Float32Array(N), NY = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const s = i / N, p = pts[i], tip = smooth(0.62, 1, s), tail = smooth(0.14, 0, s);
      X[i] = ox + (p.x + Math.sin(time * 1.3 + s * 16) * (0.7 + 2.2 * tip + 1.2 * tail) * sway) * sc;
      Y[i] = oy + (p.y + Math.cos(time * 1.1 + s * 13) * (0.6 + 1.8 * tip) * sway) * sc;
      HW[i] = p.w * sc * Math.min(1, (end - i) / 34 + 0.04) * (1 + 0.025 * Math.sin(time * 3 - s * 40));
    }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2), dx = X[b] - X[a], dy = Y[b] - Y[a], L = Math.hypot(dx, dy) || 1; NX[i] = -dy / L; NY[i] = dx / L; }
    const colors = []; for (let b = 0; b < BANDS; b++) colors.push(ramp(k, (b + 0.5) / BANDS));
    const ribbon = (i0, i1, u0, u1, fill) => {
      c.beginPath();
      for (let i = i0; i <= i1; i++) { const x = X[i] + NX[i] * HW[i] * u0, y = Y[i] + NY[i] * HW[i] * u0; if (i === i0) c.moveTo(x, y); else c.lineTo(x, y); }
      for (let i = i1; i >= i0; i--) c.lineTo(X[i] + NX[i] * HW[i] * u1, Y[i] + NY[i] * HW[i] * u1);
      c.closePath(); c.fillStyle = fill; c.fill();
    };
    const seg = (i0, i1, join) => {
      i1 = Math.min(i1, end); if (i1 - i0 < 2) return;
      if (!join) ribbon(i0, i1, -1.09, 1.09, k > 0.5 ? '#1c0516' : '#040a1a');
      for (let b = 0; b < BANDS; b++) { const u0 = -1 + 2 * b / BANDS; ribbon(i0, i1, u0, Math.min(1, u0 + 2 / BANDS + 0.04), colors[b]); }
      if (join) return;
      c.lineCap = 'round';
      for (let q = i0 + 3; q < i1 - 12; q += 7) {
        const h = Math.abs(Math.sin(q * 91.7)), u = -0.15 + h * 0.5, len = 5 + (h * 37 % 9);
        c.strokeStyle = `rgba(255,255,255,${0.1 + 0.2 * (h * 7 % 1)})`; c.lineWidth = Math.max(0.6, HW[q] * (0.03 + 0.06 * (h * 13 % 1)));
        c.beginPath(); for (let i = q; i < Math.min(i1, q + len); i++) { const x = X[i] + NX[i] * HW[i] * u, y = Y[i] + NY[i] * HW[i] * u; if (i === q) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
      }
    };
    const sucker = (i, u, r) => {
      const x = X[i] + NX[i] * HW[i] * u, y = Y[i] + NY[i] * HW[i] * u, a = Math.atan2(NY[i], NX[i]);
      const el = (rr, f) => { c.beginPath(); c.ellipse(x, y, rr * (Math.abs(u) > 0.7 ? 0.82 : 1), rr, a, 0, 6.2832); c.fillStyle = f; c.fill(); };
      el(r * 1.16, k > 0.5 ? '#2a0620' : '#07132e'); el(r, '#f4f1f2'); el(r * 0.86, k > 0.5 ? '#f3a9d0' : '#86d3ea'); el(r * 0.62, k > 0.5 ? '#2b6f9b' : '#2c3f8f'); el(r * 0.4, k > 0.5 ? '#0f3550' : '#c2427f'); el(r * 0.18, k > 0.5 ? '#8fd3e6' : '#3a0f33');
      c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.36, r * 0.16, r * 0.1, -0.6, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
    };
    const iA = 14 * S + 4, iB = 23 * S + 4;
    const suckers = (from, to, edge) => { let i = from, n = 0; while (i < Math.min(to, end - 5)) { const taper = clamp((N - i) / 130, 0.4, 1); const u = edge ? -0.92 : -0.36; if (HW[i] > 2) sucker(i, u, HW[i] * (edge ? 0.3 : 0.36) * (0.9 + 0.1 * Math.sin(n * 2.1 + time * 2))); i += Math.max(5, Math.round((edge ? 8.4 : 10) * taper)); n++; } };
    seg(iA - 6, iB); seg(0, iA); if (end > iA) seg(iA - 12, iA + 8, true); if (end > iB - 4) { seg(iB - 4, N - 1); seg(iB - 10, iB + 8, true); skin(); suckers(iB + 4, N - 12, true); suckers(iB + 8, N - 20, false); } else skin();
    main.drawImage(B[0], bx, by, B[0].width / T, B[0].height / T);
  }
  return { draw };
})();
/* ---------- botoes: sal e limao ---------- */
{
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rim(b) {
    b.querySelector('svg.rim')?.remove(); const w = b.offsetWidth + 8, h = b.offsetHeight + 8; if (w < 20) return; const r = parseFloat(getComputedStyle(b).borderRadius) + 3, i = 3;
    const path = `M${w * 0.5} ${i}H${w - r}Q${w - i} ${i} ${w - i} ${r}V${h * 0.62}M${w * 0.5} ${i}H${r}Q${i} ${i} ${i} ${r}V${h * 0.62}`;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'rim'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
    for (let k = 0; k < 3; k++) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', path); p.setAttribute('transform', `translate(${(rnd() - 0.5) * 2} ${(k - 1) * 1.6})`); p.style.strokeDashoffset = rnd() * 20; s.append(p); }
    b.append(s);
  }
  const all = api.rims = () => $$('.btn').forEach(rim); document.fonts.ready.then(all); addEventListener('resize', () => { clearTimeout(all.t); all.t = setTimeout(all, 200); });
  function squeeze(x, y) {
    if (RM) return;
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i'); s.className = 'drop'; s.style.left = x - 4 + 'px'; s.style.top = y - 4 + 'px'; document.body.append(s);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = 50 + Math.random() * 100, dx = Math.cos(a) * v, dy = Math.sin(a) * v, k = 0.4 + Math.random() * 1.1;
      s.animate([{ transform: `translate(0,0) rotate(135deg) scale(${k})` }, { transform: `translate(${dx}px,${dy}px) rotate(200deg) scale(${k})`, offset: 0.4, easing: 'ease-in' }, { transform: `translate(${dx * 1.35}px,${dy + 190}px) rotate(315deg) scale(${k * 0.4})`, opacity: 0.2 }], { duration: 700 + Math.random() * 320, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => s.remove();
    }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('.btn'); if (b) { const r = b.getBoundingClientRect(); squeeze(e.clientX || r.left + r.width / 2, e.clientY || r.top + 8); } });
}
let hk = 0;
if ($('#ampEnd')) {
  const cv = $('#ampEnd'), c = cv.getContext('2d'); let g = 0;
  const LET = (() => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 387.16 87.81'); s.style.cssText = 'position:absolute;width:387px;visibility:hidden'; s.innerHTML = $('#logo').innerHTML; document.body.append(s);
    const all = $$('path', s), amp = all.filter((e) => e.getAttribute('style')), bs = amp.map((e) => e.getBBox()), x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y)), x1 = Math.max(...bs.map((b) => b.x + b.width)), y1 = Math.max(...bs.map((b) => b.y + b.height));
    const p = all.filter((e) => !e.getAttribute('style')).map((e) => new Path2D(e.getAttribute('d')));
    $$('polygon', s).forEach((e) => { const n = e.getAttribute('points').trim().split(/[\s,]+/).map(Number), q = new Path2D(); for (let i = 0; i < n.length; i += 2) { if (i) q.lineTo(n[i], n[i + 1]); else q.moveTo(n[i], n[i + 1]); } q.closePath(); p.push(q); });
    $$('rect', s).forEach((e) => { const q = new Path2D(), g = (k) => +e.getAttribute(k) || 0; q.rect(g('x'), g('y'), g('width'), g('height')); p.push(q); });
    s.remove(); return { p, box: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } };
  })();
  onFrame(cv, (t, dt) => {
    const { d, w, h } = fit(cv, 1.6); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); const r = cv.getBoundingClientRect();
    if (r.top < innerHeight * 0.85) g = Math.min(1, g + dt * 0.55); const k = house === 'boston' ? 0 : 1; hk = lerp(hk, k, 1 - Math.pow(0.02, dt));
    /* letras do vetor oficial; so o & e vivo */
    const z = Math.min(w / 387.16, h * 0.8 / 87.81), x = (w - 387.16 * z) / 2, y = (h - 87.81 * z) / 2;
    c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = '#F6F4F2'; LET.p.forEach((q) => c.fill(q)); c.restore();
    const b = LET.box; AMP.draw(c, { x: x + (b.x - b.width * 0.06) * z, y: y + (b.y - b.height * 0.03) * z, w: b.width * 1.12 * z, h: b.height * 1.06 * z }, RM ? 1 : g, hk, RM ? 0 : t, 0.6);
  });
  cv.addEventListener('click', () => { g = 0; setHouse(house === 'boston' ? 'burlington' : 'boston'); });
}
window.CS = Object.assign(api, { $, $$, root, RM, COARSE, clamp, lerp, smooth, css, A, load, onFrame, prog, ptr, fit, houseSubs, setHouse, house: () => house, sea, AMP });
})();
