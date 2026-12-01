/* Citrus & Salt: hero V2. Polvo realista (imagem) + oito bracos novos, com pele, ventosas e movimento de tentaculo. */
(() => {
'use strict';
window.CSHeroV2 = function (ctx) {
  const CS = window.CS; if (!CS) return;
  const { $, root, RM, COARSE, clamp, lerp, smooth, A, load, onFrame, ptr, fit, houseSubs, setHouse, house } = CS;
  const cv = $('#sea'), hero = $('#hero'), card = $('#tbl');
  const gl = cv && cv.getContext('webgl2', { alpha: false, antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  const TW = 1262, TH = 1542, M = 46, MAXQ = 8 * 80;

  /* ---------- GL ---------- */
  function program(vs, fs) {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function texture(img, repeat) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, repeat ? 0 : 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const w = repeat ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    return t;
  }
  const HEAD = `#version 300 es
precision highp float;
uniform float u_t,u_amb,u_rad,u_from,u_to;uniform vec2 u_org,u_res;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.31));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(0.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec3 camo(vec3 c){vec3 h=rgb2hsv(c);h.x=fract(1.425-h.x);h.y=min(1.,h.y*1.04);return hsv2rgb(h);}
float wash(vec2 s){float d=distance(s,u_org)+(vn(s*.02)-.5)*140.;return mix(u_from,u_to,smoothstep(0.,70.,u_rad-d-60.));}
float caus(vec2 p){vec2 q=p*.0105;float c=0.;for(int i=0;i<3;i++){float fi=float(i);q+=vec2(sin(q.y*1.7+u_t*.55+fi*1.3),cos(q.x*1.5-u_t*.47+fi*2.1))*.6;c+=1./(abs(sin(q.x+q.y+u_t*.25))*7.+.75);}return clamp(c/3.-.18,0.,1.2);}
`;
  const PX = 'gl_Position=vec4(s/u_res*vec2(2,-2)+vec2(-1,1),0,1);';
  let PB, PO, PA, PS, PQ;
  try {
    PB = program(`#version 300 es
layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}`, HEAD + `in vec2 v;out vec4 o;uniform sampler2D u_tex;uniform vec2 u_lp,u_c;uniform float u_bs;
void main(){vec2 s=vec2(v.x,1.-v.y)*u_res;float b=texture(u_tex,s/u_bs/vec2(330.,660.)).r;float k=wash(s);
 vec3 ba=mix(vec3(.026,.215,.265),vec3(.46,.105,.335),k);vec3 hi=mix(vec3(.19,.60,.69),vec3(.93,.40,.68),k);
 float li=exp(-pow(distance(s,u_lp)/(u_res.y*.5),2.));float vg=smoothstep(1.2,.15,distance(s,u_c)/u_res.y);float ca=caus(s);
 vec3 c=ba*(.30+b*1.2)*(.42+.7*vg);c+=hi*li*(.07+b*.42)*.5;c+=hi*ca*(.035+b*.2)*(.35+.65*vg);
 o=vec4(c*u_amb,1.);}`);
    PO = program(`#version 300 es
layout(location=0)in vec2 a;uniform vec2 u_res,u_o,u_off,u_ptr;uniform float u_s,u_t,u_breath,u_near,u_rot,u_flow;out vec2 v_p,v_s;
void main(){vec2 p=a;float guard=smoothstep(40.,130.,distance(a,vec2(448.,512.)));
 vec2 cm=vec2(545.,285.);float wm=(1.-smoothstep(110.,380.,distance(a,cm)))*guard;p+=normalize(a-cm+1e-3)*wm*u_breath*15.;
 float wa=smoothstep(170.,600.,distance(a,vec2(560.,330.)))*guard;
 p+=wa*vec2(sin(u_t*.62+a.y*.0065)+.5*sin(u_t*.37+a.x*.011),cos(u_t*.51+a.x*.006)+.5*sin(u_t*.43+a.y*.009))*u_flow;
 p+=wa*normalize(u_ptr-a+1e-3)*u_near*5.;
 vec2 c0=vec2(631.,771.),dc=p-c0;float cr=cos(u_rot),sr=sin(u_rot);p=c0+vec2(cr*dc.x-sr*dc.y,sr*dc.x+cr*dc.y);
 vec2 s=u_o+p*u_s+u_off;v_p=a;v_s=s;${PX}}`, HEAD + `in vec2 v_p,v_s;out vec4 o;uniform sampler2D u_tex;uniform vec4 u_sw[7];uniform vec2 u_lp,u_look;uniform float u_shadow,u_pr,u_pa,u_blink;
void main(){vec2 p=v_p;
 for(int i=0;i<7;i++){vec2 c=u_sw[i].xy;vec2 d=p-c;float w=1.-smoothstep(0.,u_sw[i].z,length(d));w=w*w*(3.-2.*w);float an=-u_sw[i].w*w;float cs=cos(an),sn=sin(an);p=c+vec2(cs*d.x-sn*d.y,sn*d.x+cs*d.y);}
 vec2 e=(p-vec2(448.,512.))/vec2(40.,33.);float de=length(e);if(de<1.){p-=u_look*(1.-smoothstep(.25,1.,de))*6.;}
 vec2 uv=p/vec2(${TW}.,${TH}.);
 if(u_shadow>.5){float a=textureLod(u_tex,uv,4.6).a;o=vec4(0,0,0,a*.5);return;}
 vec4 t=texture(u_tex,uv);if(t.a<.004){o=vec4(0);return;}vec3 c=t.rgb/t.a;
 if(de<1.3&&u_blink>.01){float lid=-1.3+2.7*u_blink;float m=smoothstep(.1,-.1,e.y-lid)*(1.-smoothstep(1.05,1.3,de));
  vec4 lt=texture(u_tex,(p+vec2(-12.,-66.))/vec2(${TW}.,${TH}.));vec3 l=lt.rgb/max(lt.a,.01);l=mix(l*.92,vec3(.28,.03,.2),smoothstep(.22,0.,abs(e.y-lid))*.8);c=mix(c,l,m);}
 float n=vn(v_p*.007+vec2(u_t*.11,-u_t*.08));c*=1.+(n-.5)*.2;
 float ring=exp(-pow((distance(v_p,vec2(600.,640.))-u_pr)/90.,2.))*u_pa;c+=c*ring*.55+vec3(.25,.5,.6)*ring*.12;
 float k=wash(v_s);c=mix(c,camo(c),k);
 float li=exp(-pow(distance(v_s,u_lp)/(u_res.y*.42),2.));c=c*(.84+.3*caus(v_s))+c*li*.22;c=mix(c,c*c*(3.-2.*c),.25);
 o=vec4(c*u_amb,1.)*t.a;}`);
    PA = program(`#version 300 es
layout(location=0)in vec2 a;layout(location=1)in vec4 b;layout(location=2)in vec2 c;uniform vec2 u_res,u_off;out vec4 v_d;out vec2 v_tan,v_s;
void main(){vec2 s=a+u_off;v_d=b;v_tan=c;v_s=s;${PX}}`, HEAD + `in vec4 v_d;in vec2 v_tan,v_s;out vec4 o;uniform float u_side,u_seed,u_shadow,u_tex;uniform sampler2D u_skin;
void main(){float x=v_d.x,sl=v_d.y,q=v_d.z;float ax=abs(x);float aa=1.-smoothstep(1.-fwidth(x)*1.6,1.,ax);
 if(u_shadow>.5){o=vec4(0,0,0,aa*.36*(1.-ax*ax*.6));return;}
 float nz=sqrt(max(0.,1.-x*x));vec2 T=normalize(v_tan),Nn=vec2(-T.y,T.x);
 float wr=asin(clamp(x,-1.,1.));vec2 g=vec2(q,wr)*7.2+u_seed;vec2 id=floor(g),f=fract(g);float F1=9.,F2=9.;vec2 best=vec2(0.),bid=vec2(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 oo=vec2(float(i),float(j));vec2 r=oo+.15+h2(id+oo)*.7-f;float d=dot(r,r);if(d<F1){F2=F1;F1=d;best=r;bid=id+oo;}else if(d<F2){F2=d;}}
 F1=sqrt(F1);F2=sqrt(F2);float edge=smoothstep(.02,.22,F2-F1);float hs=h1(bid+3.7);
 vec3 alb=mix(vec3(.70,.03,.40),vec3(.99,.12,.50),.62+.38*hs);
 float pt=smoothstep(.6,.78,vn(vec2(q*.42,wr*.8)+u_seed*3.));alb=mix(alb,mix(vec3(.34,.26,.84),vec3(.42,.74,.95),hs),pt*.32);
 float un=smoothstep(.0,.95,x*u_side);alb=mix(alb,mix(vec3(.52,.24,.80),vec3(.22,.48,.90),.3+hs*.4),un*.85);
 alb*=mix(.74,1.,edge);
 vec2 bump=-best*1.15*edge;
 if(u_tex>.5){vec2 tuv=vec2(q*.064+u_seed*.37,wr*.043+u_seed*.19);vec3 tx=texture(u_skin,tuv).rgb;float l0=dot(tx,vec3(.3,.5,.2));
  float lx=dot(texture(u_skin,tuv+vec2(.0018,0.)).rgb,vec3(.3,.5,.2)),ly=dot(texture(u_skin,tuv+vec2(0.,.0018)).rgb,vec3(.3,.5,.2));
  alb=mix(tx,tx*vec3(.55,.62,1.25)+vec3(.02,.06,.16),un*.7);bump=vec2(l0-lx,l0-ly)*2.8;edge=.85;hs=.5;}
 vec3 N0=normalize(vec3(Nn*x*1.02,nz+.12));vec3 N=normalize(vec3(T*bump.x+Nn*(x*1.02+bump.y*nz),nz+.2));
 vec3 L=normalize(vec3(-.42,-.62,.66)),H=normalize(L+vec3(0,0,1));float df=clamp((dot(N,L)+.38)/1.38,0.,1.);float d0=clamp((dot(N0,L)+.3)/1.3,0.,1.);
 float sp=pow(max(dot(N,H),0.),46.)*.7*edge;float rim=pow(1.-nz,2.4);
 alb+=vec3(.26,.22,.10)*d0*d0*d0*(.4+.6*hs)*(1.-un);
 float sh2=pow(max(dot(N0,H),0.),9.)*.3;
 vec3 c=alb*(.1+1.18*pow(df,1.35))*(.5+.5*nz)+vec3(.10,.02,.32)*(1.-d0)*.42+vec3(1.,.88,.95)*(sp+sh2)+vec3(.10,.42,.55)*max(dot(N0,normalize(vec3(.55,.6,.3))),0.)*.2+vec3(.22,.2,.8)*rim*.22;
 c*=mix(.4,1.,smoothstep(0.,.26,sl));c*=.86+.3*caus(v_s);
 float k=wash(v_s);c=mix(c,camo(c),k);
 o=vec4(c*u_amb,1.)*aa;}`);
    PS = program(`#version 300 es
layout(location=0)in vec2 a;layout(location=1)in vec3 b;uniform vec2 u_res;out vec3 v_b;out vec2 v_s;
void main(){vec2 s=a;v_b=b;v_s=s;${PX}}`, HEAD + `in vec3 v_b;in vec2 v_s;out vec4 o;uniform sampler2D u_tex;
void main(){vec4 t=texture(u_tex,v_b.xy);if(t.a<.004){o=vec4(0);return;}float rr=length(v_b.xy-.5)*2.;vec3 c=t.rgb/t.a;c=mix(c*c*1.25,c,.35)*mix(.5,1.08,smoothstep(1.,.62,rr))*v_b.z*(.92+.22*caus(v_s));float k=wash(v_s);c=mix(c,camo(c),k);o=vec4(c*u_amb,1.)*t.a;}`);
    PQ = program(`#version 300 es
layout(location=0)in vec2 a;uniform vec2 u_res,u_c;uniform float u_r,u_rot;out vec2 v,v_s;
void main(){v=a*2.-1.;float cs=cos(u_rot),sn=sin(u_rot);vec2 s=u_c+vec2(cs*v.x-sn*v.y,sn*v.x+cs*v.y)*u_r;v_s=s;${PX}}`, HEAD + `in vec2 v,v_s;out vec4 o;uniform sampler2D u_tex;uniform float u_mode,u_al;
void main(){float d=length(v);
 if(u_mode>1.5){float a=(1.-smoothstep(.5,1.,d))*u_al;o=vec4(0,0,0,a);return;}
 if(u_mode>.5){float a=(1.-smoothstep(.9,1.,d));float rg=smoothstep(.55,.95,d);float hl=smoothstep(.34,.0,distance(v,vec2(-.38,-.42)));
  float k=wash(v_s);vec3 c=mix(vec3(.55,.9,.95),vec3(1.,.75,.9),k);o=vec4(c,1.)*a*(rg*.34+hl*.7+.05)*u_al*u_amb;return;}
 vec4 t=texture(u_tex,v*.5+.5);o=vec4(t.rgb*u_amb*(.93+.14*caus(v_s)),t.a)*u_al;}`);
  } catch (e) { console.warn('hero v2 gl', e); return; }

  /* buffers */
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad);
  { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  const NX = 44, NY = 54, meshN = NX * NY * 6;
  const meshV = gl.createVertexArray(); gl.bindVertexArray(meshV);
  { const p = new Float32Array((NX + 1) * (NY + 1) * 2), ix = new Uint16Array(meshN);
    for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) { p[k * 2] = i / NX * TW; p[k * 2 + 1] = j / NY * TH; }
    for (let j = 0, q = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; ix[q++] = a; ix[q++] = c; ix[q++] = b; ix[q++] = b; ix[q++] = c; ix[q++] = d; }
    const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); }
  const AF = 8, armData = new Float32Array(8 * M * 2 * AF), armV = gl.createVertexArray(), armB = gl.createBuffer();
  gl.bindVertexArray(armV); gl.bindBuffer(gl.ARRAY_BUFFER, armB); gl.bufferData(gl.ARRAY_BUFFER, armData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, AF * 4, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, AF * 4, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, AF * 4, 24);
  const SF = 5, sukData = new Float32Array(MAXQ * 6 * SF), sukV = gl.createVertexArray(), sukB = gl.createBuffer();
  gl.bindVertexArray(sukV); gl.bindBuffer(gl.ARRAY_BUFFER, sukB); gl.bufferData(gl.ARRAY_BUFFER, sukData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, SF * 4, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, SF * 4, 8);
  gl.bindVertexArray(null);

  /* ---------- estado ---------- */
  const DEG = Math.PI / 180;
  /* desktop: leque abaixo do polvo (angulo a partir do eixo x, sentido horario; raio em fracao da altura do polvo). celular: anel */
  const ANG = [148, 32, 106, 74, 172, 8, 127, 53], RAD = [0.64, 0.64, 0.88, 0.88, 0.545, 0.545, 0.78, 0.78], /* celular: polvo grande no meio e os pratos em duas colunas, uma de cada lado (lado, altura em fracao da cena, recuo em px) */
  MOB = [[-1, 0.12, 0], [1, 0.12, 0], [-1, -0.12, 0], [1, -0.12, 0], [-1, 0.36, 14], [1, 0.36, 14], [-1, -0.36, 14], [1, -0.36, 14]];
  const arms = ANG.map((_, i) => ({ i, g: 0, v: 0, on: false, wait: 0, ph: i * 1.7 + 0.4, lift: 0, tilt: 0, of: 0, ofv: 0, X: new Float32Array(M), Y: new Float32Array(M), HW: new Float32Array(M), sg: 1, split: M, pl: [0, 0, 0], live: false, s0: 0, s1: 0, k0: 0, k1: 0, k2: 0 }));
  /* pontas enroladas da imagem (px da textura, com a margem): centro, raio, amplitude, velocidade, fase */
  const SW = [[906, 143, 78, 0.5, 0.9, 0], [1125, 360, 60, 0.6, 1.2, 1.7], [844, 345, 66, 0.3, 0.8, 3.1], [1058, 755, 76, 0.5, 1.0, 4.4], [412, 962, 82, 0.55, 0.7, 2.2], [250, 1372, 66, 0.6, 1.1, 5.3], [934, 1411, 66, 0.6, 0.95, 0.8]];
  const swU = new Float32Array(28);
  const st = { from: 0, to: 0, rad: 9000, org: [0, 0], lx: 0, ly: 0, amb: RM ? 1 : 0, born: -1, pr: 0, pa: 0, look: [0, 0], near: 0, startle: 0, jug: 0, prev: 0, bx: 0, by: 0, rot: 0, hop: 0, hv: 0, jt: -99, nextJet: 3.5, bt: -99, nextBlink: 2.2, nextOffer: 5 };
  const jb = [];
  const bub = []; let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) bub.push({ x: rnd(), y: rnd(), r: 2 + Math.pow(rnd(), 2.2) * 9, s: 0.35 + rnd() * 0.9, ph: rnd() * 6.28 });
  let G = null, T = {}, ready = false;

  let trKeep = 0;
  function geo() {
    const { d, w, h } = fit(cv, w0() < 761 ? 2 : 1.5); gl.viewport(0, 0, cv.width, cv.height);
    const mob = w < 761, slot = []; let cx, cy, pd, oh, mode = 'fan';
    const jit = (i, k) => 1 + (((i * 37) % 7) / 6 - 0.5) * k;
    if (mob) { mode = 'cols'; const top = 50, bot = h - 46, use = bot - top; cx = w * 0.5; cy = top + use / 2; pd = clamp(Math.min(w * 0.13, use * 0.232), 34, 60);
      oh = Math.max(90, Math.min(use, (w - 2 * (pd + 12) - 56) / 0.728));
      MOB.forEach((m) => slot.push([cx + m[0] * (w / 2 - pd / 2 - 6 - m[2]), cy + m[1] * use])); }
    else {
      /* a coluna de texto (cartao da reserva ou o da lista de Burlington) define onde o polvo cabe */
      const r = cv.getBoundingClientRect(); let right = 0; [card, $('#soon')].forEach((el) => { if (el) { const q = el.getBoundingClientRect(); if (q.width > 0) right = Math.max(right, q.right - r.left); } });
      if (right > 0) trKeep = right; const tr = Math.max(w * 0.3, (trKeep || w * 0.36) + 28), reg = w - 10 - tr, top = 84, bot = Math.min(h, Math.max(420, innerHeight - Math.max(0, r.top + scrollY))) - 26;
      cx = tr + reg / 2 - 6;
      if (reg < 420) { mode = 'tall'; pd = clamp(reg * 0.27, 48, 72); oh = Math.min(reg * 1.22, (bot - top) * 0.42); cy = top + oh * 0.5;
        for (let i = 0; i < 8; i++) { const row = i >> 1, sd = i % 2 ? 1 : -1; slot.push([cx + sd * reg * (0.36 - row * 0.085), cy + oh * 0.5 + pd * 0.62 + row * pd * 1.12 + (i % 2) * pd * 0.3]); } }
      else { pd = clamp(reg * 0.15, 62, 132); oh = Math.min((bot - top) * 0.68, reg * 0.82); cy = top + oh * 0.47; const x0 = tr + pd / 2 + 2, x1 = w - pd / 2 - 8, y1 = bot - pd / 2;
        ANG.forEach((a, i) => slot.push([clamp(cx + Math.cos(a * DEG) * oh * RAD[i] * jit(i, 0.05), x0, x1), Math.min(cy + Math.sin(a * DEG) * oh * RAD[i] * jit(i, 0.05), y1)])); }
    }
    const s = oh / TH;
    G = { d, w, h, mob, mode, cx, cy, rx: oh * 0.6, ry: oh * 0.6, pd, oh, s, slot, ox: cx - 631 * s, oy: cy - 771 * s };
  }
  function w0() { return cv.clientWidth; }

  /* ---------- um braco: caminho, onda, desenrolar ---------- */
  const FX = new Float32Array(100), FY = new Float32Array(100), FL = new Float32Array(100);
  function solve(a, t, dt) {
    const pd = G.pd, f = clamp(a.g), over = a.g - f, sl = G.slot[a.i], sdx = sl[0] - G.cx, sdy = sl[1] - G.cy, sdl = Math.hypot(sdx, sdy) || 1, ca = sdx / sdl, sa = sdy / sdl;
    let Tx = sl[0], Ty = sl[1];
    if (!RM) { Tx += Math.sin(t * 0.6 + a.ph) * pd * 0.04 + ca * a.of * pd * 0.5; Ty += Math.cos(t * 0.75 + a.ph * 1.3) * pd * 0.055 + sa * a.of * pd * 0.5 - a.of * pd * 0.12; }
    const r = cv.getBoundingClientRect(), live = !COARSE && performance.now() / 1000 - ptr.t < 2.5, px = ptr.x - r.left, py = ptr.y - r.top;
    const near = live ? Math.max(0, 1 - Math.hypot(px - Tx, py - Ty) / (pd * 2.1)) : 0; a.lift = lerp(a.lift, near, 1 - Math.pow(0.02, dt));
    if (a.lift > 0.002) { const dx = px - Tx, dy = py - Ty, L = Math.hypot(dx, dy) || 1; Tx += dx / L * a.lift * pd * 0.16; Ty += dy / L * a.lift * pd * 0.16; }
    Tx += ca * over * pd * 0.9; Ty += sa * over * pd * 0.9;
    const Bx = G.cx + st.bx + ca * G.oh * 0.09, By = G.cy + st.by + sa * G.oh * 0.09 + G.oh * 0.03, jq = t - st.jt;
    const dx = Tx - Bx, dy = Ty - By, L0 = Math.hypot(dx, dy) || 1, angB = Math.atan2(-dy, -dx);
    let sg = 1; { const ex = Math.cos(angB + 1.5708), ey = Math.sin(angB + 1.5708); if (G.mode === 'fan' && (a.i === 2 || a.i === 3) ? ex * Math.sign(ca) > 0 : G.mode === 'tall' ? ex * Math.sign(ca) < 0 : ey + ex * Math.sign(ca) * 0.6 < 0) sg = -1; }
    a.sg = sg;
    const bs = G.mode === 'fan' && (a.i === 2 || a.i === 3) ? 0.22 : G.mode === 'tall' ? 0.45 : 1, bx = Math.cos(angB + sg * 1.5708) * bs, by = Math.sin(angB + sg * 1.5708) * bs;
    const sw = RM ? 0 : Math.sin(t * 0.55 + a.ph) * 0.035 + Math.sin(t * 0.83 + a.ph * 2.1) * 0.02;
    const K = [[Bx, By], [Bx + dx * 0.3 + bx * L0 * (0.1 + sw), By + dy * 0.3 + by * L0 * (0.1 + sw)], [Bx + dx * 0.62 + bx * L0 * (0.17 + sw * 0.6), By + dy * 0.62 + by * L0 * (0.17 + sw * 0.6)]];
    const step = (40 + (RM ? 0 : Math.sin(t * 0.8 + a.ph) * 3.5)) * DEG, RHO = [0.6, 0.585, 0.57, 0.53, 0.43];
    for (let j = 0; j < 5; j++) { const ph = angB + sg * (1.22 + step * j); K.push([Tx + Math.cos(ph) * pd * RHO[j], Ty + Math.sin(ph) * pd * RHO[j]]); }
    /* Catmull-Rom fino, depois reamostra por comprimento de arco */
    let n = 0; const SEG = K.length - 1, PER = 12;
    for (let s = 0; s < SEG; s++) for (let j = 0; j < PER; j++) {
      const q = j / PER, p0 = K[Math.max(0, s - 1)], p1 = K[s], p2 = K[s + 1], p3 = K[Math.min(SEG, s + 2)];
      const cr = (m) => 0.5 * (2 * p1[m] + (p2[m] - p0[m]) * q + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * q * q + (3 * p1[m] - p0[m] - 3 * p2[m] + p3[m]) * q * q * q);
      FX[n] = cr(0); FY[n] = cr(1); n++;
    }
    FX[n] = K[SEG][0]; FY[n] = K[SEG][1]; n++;
    FL[0] = 0; for (let i = 1; i < n; i++) FL[i] = FL[i - 1] + Math.hypot(FX[i] - FX[i - 1], FY[i] - FY[i - 1]);
    const L = FL[n - 1], ds = L / (M - 1), X = a.X, Y = a.Y, HW = a.HW, wB = Math.max(pd * 0.27, 8);
    for (let i = 0, j = 1; i < M; i++) { const want = i * ds; while (j < n - 1 && FL[j] < want) j++; const u = clamp((want - FL[j - 1]) / Math.max(1e-4, FL[j] - FL[j - 1])); X[i] = lerp(FX[j - 1], FX[j], u); Y[i] = lerp(FY[j - 1], FY[j], u); const s = i / (M - 1); HW[i] = wB * (Math.pow(1 - s, 0.62) * 0.84 + 0.16); }
    /* indices do apoio (W0) e do ponto em que a ponta passa por cima da borda do prato (W3) */
    const idx = (p) => { let b = 0, bd = 1e9; for (let i = 0; i < M; i++) { const d = (X[i] - p[0]) ** 2 + (Y[i] - p[1]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
    const iW = Math.max(4, idx(K[3])), iS = idx(K[6]), sT = iW / (M - 1);
    /* onda que viaja do corpo para a ponta; do apoio em diante o conjunto anda junto (prato firme) */
    let wx = 0, wy = 0;
    if (!RM) for (let i = 1; i < M; i++) {
      if (i <= iW) { const s = i / (M - 1), tx = X[Math.min(M - 1, i + 1)] - X[i - 1], ty = Y[Math.min(M - 1, i + 1)] - Y[i - 1], l = Math.hypot(tx, ty) || 1;
        const rip = jq < 1.6 ? Math.exp(-Math.pow((s - jq * 0.95) / 0.17, 2)) * (a.i % 2 ? 1 : -1) : 0;
        const am = pd * 0.1 * Math.pow(s / sT, 1.5) * (Math.sin(1.45 * t - 4.2 * s + a.ph) + 0.45 * Math.sin(0.7 * t - 2.1 * s + a.ph * 1.7)) + a.v * pd * 0.05 * s + rip * pd * 0.16;
        wx = -ty / l * am; wy = tx / l * am; }
      FX[i] = wx; FY[i] = wy;
    }
    if (!RM) for (let i = 1; i < M; i++) { X[i] += FX[i]; Y[i] += FY[i]; }
    const Px = Tx + wx, Py = Ty + wy;
    /* desenrolar: o que ainda nao saiu fica em espiral na frente da dobra (a dobra anda do corpo para a ponta) */
    let cxr = X[0], cyr = Y[0];
    if (f < 0.999) {
      const iF = f * (M - 1), i0 = Math.min(M - 2, Math.floor(iF)), u = iF - i0, fx = lerp(X[i0], X[i0 + 1], u), fy = lerp(Y[i0], Y[i0 + 1], u);
      let an = Math.atan2(Y[i0 + 1] - Y[i0], X[i0 + 1] - X[i0]); const Lr = (M - 1 - iF) * ds, hwF = lerp(HW[i0], HW[i0 + 1], u);
      const r0 = clamp(Lr / 7.9, hwF * 1.25 + 3, pd * 0.42); cxr = fx - Math.sin(an) * sg * r0; cyr = fy + Math.cos(an) * sg * r0;
      let x = fx, y = fy, prev = 0;
      for (let j = i0 + 1; j < M; j++) { const al = (j - iF) * ds, dl = al - prev; prev = al; const rr = Math.max(r0 * (1 - 0.72 * al / (Lr + 1e-3)), HW[j] * 0.9 + 1.5); an += sg * dl / rr; x += Math.cos(an) * dl; y += Math.sin(an) * dl; X[j] = x; Y[j] = y; }
    }
    const e = smooth(sT - 0.22, sT + 0.02, f);
    a.pl[0] = lerp(cxr, Px, e); a.pl[1] = lerp(cyr, Py, e); a.pl[2] = smooth(0.28, 0.6, f) * (1 + over * 0.5);
    a.split = f > 0.985 ? iS : M; a.tilt = lerp(a.tilt, (RM ? 0 : Math.sin(t * 0.9 + a.ph) * 0.09) + a.v * 0.1 + a.of * 0.5, 0.2);
  }
  /* escreve a fita e as ventosas de um braco nos buffers */
  let nSuk = 0;
  function write(a, slot) {
    const X = a.X, Y = a.Y, HW = a.HW; let o = slot * M * 2 * AF, q = 0, nextQ = 0.6;
    a.s0 = nSuk; a.k0 = nSuk * 6; let cut = -1;
    for (let i = 0; i < M; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(M - 1, i + 1); let tx = X[i1] - X[i0], ty = Y[i1] - Y[i0]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = -ty, ny = tx, hw = HW[i], s = i / (M - 1);
      if (i) q += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) / ((hw + HW[i - 1]) * 0.5);
      for (let k = 0; k < 2; k++) { const v = k ? 1 : -1; armData[o++] = X[i] + nx * hw * v; armData[o++] = Y[i] + ny * hw * v; armData[o++] = v; armData[o++] = s; armData[o++] = q; armData[o++] = hw; armData[o++] = tx; armData[o++] = ty; }
      if (i === a.split && cut < 0) cut = nSuk;
      if (q >= nextQ && i > 1 && i < M - 1) {
        nextQ = q + 1.05; const r = hw * 0.5; if (r < 1.7 || nSuk >= MAXQ) continue;
        const cxs = X[i] + nx * a.sg * hw * 0.7, cys = Y[i] + ny * a.sg * hw * 0.7, li = lerp(0.5, 1, smooth(0, 0.24, s));
        let p = nSuk * 6 * SF; const put = (u, v) => { sukData[p++] = cxs + (tx * (u * 2 - 1) + nx * (v * 2 - 1)) * r; sukData[p++] = cys + (ty * (u * 2 - 1) + ny * (v * 2 - 1)) * r; sukData[p++] = u; sukData[p++] = v; sukData[p++] = li; };
        put(0, 0); put(1, 0); put(0, 1); put(1, 0); put(1, 1); put(0, 1); nSuk++;
      }
    }
    a.k1 = (cut < 0 ? nSuk : cut) * 6; a.k2 = nSuk * 6;
  }

  /* ---------- desenho ---------- */
  const use = (P) => { gl.useProgram(P.p); const u = P.u; gl.uniform2f(u.u_res, G.w, G.h); gl.uniform1f(u.u_t, T.t); gl.uniform1f(u.u_amb, st.amb); gl.uniform1f(u.u_rad, st.rad); gl.uniform1f(u.u_from, st.from); gl.uniform1f(u.u_to, st.to); gl.uniform2f(u.u_org, st.org[0], st.org[1]); return u; };
  const sprite = (u, x, y, r, rot, al) => { gl.uniform2f(u.u_c, x, y); gl.uniform1f(u.u_r, r); gl.uniform1f(u.u_rot, rot); gl.uniform1f(u.u_al, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function frame(t, dt) {
    if (!ready) return;
    if (!G || cv.clientWidth !== G.w || cv.clientHeight !== G.h) geo(); if (!G.w) return;
    if (st.born < 0) { st.born = t; st.lx = G.cx; st.ly = G.cy; st.org = [G.cx, G.cy]; }
    const tt = RM ? 0 : t; T.t = tt;
    st.amb = RM ? 1 : lerp(st.amb, 1, 1 - Math.pow(0.03, dt));
    const burl = house() === 'burlington', n = ctx.n(), count = burl ? 0 : Math.min(n, 8);
    if (count !== st.prev) { arms.forEach((a, i) => { if (i < count && i >= st.prev) a.wait = (i - st.prev) * 0.11; }); if (count > st.prev) { st.pr = 0; st.pa = 1; } st.prev = count; }
    const r = cv.getBoundingClientRect(), idle = RM || performance.now() / 1000 - ptr.t > 2.5 || COARSE;
    const tx = idle ? G.cx + Math.cos(tt * 0.5) * G.rx * 0.8 : ptr.x - r.left, ty = idle ? G.cy + Math.sin(tt * 0.73) * G.ry * 0.7 : ptr.y - r.top, fl = 1 - Math.pow(0.02, dt);
    if (RM) { st.lx = G.cx - G.oh * 0.2; st.ly = G.cy - G.oh * 0.22; } else { st.lx = lerp(st.lx, tx, fl); st.ly = lerp(st.ly, ty, fl); }
    if (st.rad < 8000) st.rad += dt * (520 + st.rad * 1.1);
    st.pr += dt * 900; st.pa *= Math.pow(0.12, dt); st.startle *= Math.pow(0.2, dt);
    if (!RM) {
      const mm = G.mob ? 1.45 : 1, oh = G.oh;
      /* impulso de nado a cada 6-10 s: o corpo contrai e sobe, solta bolhas, a pele pulsa e uma onda desce pelos bracos */
      if (tt > st.nextJet) { st.jt = tt; st.nextJet = tt + 6 + rnd() * 4; st.hv -= oh * 0.42 * mm; st.pr = 0; st.pa = Math.max(st.pa, 0.7);
        for (let i = 0; i < 8; i++) jb.push({ x: G.ox + st.bx + (380 + rnd() * 120) * G.s, y: G.oy + st.by + (560 + rnd() * 80) * G.s, vx: -20 - rnd() * 40, vy: -30 - rnd() * 60, r: 2 + rnd() * 5, t: 0, life: 1.4 + rnd() * 1.2 }); }
      st.hv += -st.hop * 40 * dt; st.hv *= Math.pow(0.02, dt); st.hop += st.hv * dt;
      st.bx = Math.sin(tt * 0.5 + 2) * oh * 0.011 * mm; st.by = (Math.sin(tt * 0.9) * 0.016 + Math.sin(tt * 0.37 + 1) * 0.009) * oh * mm + st.hop;
      st.rot = Math.sin(tt * 0.42) * 0.042 + Math.sin(tt * 0.9 + 1) * 0.015 - st.hv / oh * 0.12;
      if (tt > st.nextBlink) { st.bt = tt; st.nextBlink = tt + (rnd() < 0.22 ? 0.42 : 3 + rnd() * 4.5); }
      /* de vez em quando um braco oferece o prato */
      if (tt > st.nextOffer) { st.nextOffer = tt + 3.5 + rnd() * 3; if (count > 0) arms[Math.min(count - 1, (rnd() * count) | 0)].ofv += 3.4; }
      arms.forEach((a) => { a.ofv += -a.of * 34 * dt; a.ofv *= Math.pow(0.008, dt); a.of += a.ofv * dt; });
    }
    const jet = RM ? 0 : Math.exp(-Math.max(0, tt - st.jt) * 2.4) * (tt - st.jt < 3 ? 1 : 0), bq = (tt - st.bt) / 0.26, blink = RM || bq < 0 || bq > 1 ? 0 : Math.pow(Math.sin(bq * Math.PI), 0.7);
    const ex = G.ox + st.bx + 448 * G.s, ey = G.oy + st.by + 512 * G.s, lx = tx - ex, ly = ty - ey, ll = Math.hypot(lx, ly) || 1, lg = Math.min(1, ll / 260);
    if (!RM) { st.look[0] = lerp(st.look[0], lx / ll * lg, 1 - Math.pow(0.01, dt)); st.look[1] = lerp(st.look[1], ly / ll * lg, 1 - Math.pow(0.01, dt)); }
    st.near = lerp(st.near, idle ? 0 : clamp(1.3 - Math.hypot(tx - G.cx, ty - G.cy) / (G.oh * 0.9)), fl);
    /* bracos */
    nSuk = 0; let any = false;
    arms.forEach((a, i) => {
      const on = i < count; a.on = on;
      if (RM) { a.g = on ? 1 : 0; a.v = 0; a.wait = 0; } else if (a.wait > 0) a.wait -= dt; else { a.v += ((on ? 1 : 0) - a.g) * 34 * dt; a.v *= Math.pow(0.0012, dt); a.g += a.v * dt; }
      a.live = a.g > 0.006 || on; if (!a.live) { a.g = Math.max(0, a.g); return; }
      solve(a, tt, dt); write(a, i); any = true;
    });
    if (any) { gl.bindBuffer(gl.ARRAY_BUFFER, armB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, armData); gl.bindBuffer(gl.ARRAY_BUFFER, sukB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sukData, 0, Math.max(1, nSuk) * 6 * SF); }
    gl.disable(gl.BLEND);
    /* 1. parede */
    let u = use(PB); gl.bindVertexArray(quad); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.brick); gl.uniform1i(u.u_tex, 0);
    gl.uniform2f(u.u_lp, st.lx, st.ly); gl.uniform2f(u.u_c, G.cx, G.cy); gl.uniform1f(u.u_bs, G.mob ? 0.72 : 1.03); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sh = G.oh * 0.03;
    const octo = (shadow) => {
      u = use(PO); gl.bindVertexArray(meshV); gl.bindTexture(gl.TEXTURE_2D, tex.octo); gl.uniform1i(u.u_tex, 0);
      gl.uniform2f(u.u_o, G.ox + st.bx, G.oy + st.by); gl.uniform1f(u.u_s, G.s); gl.uniform1f(u.u_rot, st.rot); gl.uniform1f(u.u_flow, 13); gl.uniform1f(u.u_blink, blink); gl.uniform2f(u.u_off, shadow ? sh * 0.7 : 0, shadow ? sh : 0); gl.uniform1f(u.u_shadow, shadow ? 1 : 0);
      gl.uniform2f(u.u_ptr, (st.lx - G.ox) / G.s, (st.ly - G.oy) / G.s); gl.uniform1f(u.u_near, RM ? 0 : st.near);
      { const br = Math.sin(tt * (1.15 + st.startle * 2.2)); gl.uniform1f(u.u_breath, RM ? 0 : (br > 0 ? br : br * 0.6) * (1 + st.startle) - jet * 1.5); }
      for (let i = 0; i < 7; i++) { const s = SW[i]; swU[i * 4] = s[0]; swU[i * 4 + 1] = s[1]; swU[i * 4 + 2] = s[2]; swU[i * 4 + 3] = RM ? 0 : s[3] * 1.5 * (Math.sin(tt * s[4] + s[5]) * 0.75 + Math.sin(tt * s[4] * 0.43 + s[5] * 2.3) * 0.35) + st.startle * 0.7 + st.near * 0.18 + jet * 0.55; }
      gl.uniform4fv(u.u_sw, swU); gl.uniform2f(u.u_lp, st.lx, st.ly); gl.uniform2f(u.u_look, st.look[0], st.look[1]); gl.uniform1f(u.u_pr, st.pr); gl.uniform1f(u.u_pa, RM ? 0 : st.pa);
      gl.drawElements(gl.TRIANGLES, meshN, gl.UNSIGNED_SHORT, 0);
    };
    const skinOn = tex.skin ? 1 : 0;
    const tube = (a, i, top) => { const first = i * M * 2, sp = Math.min(a.split, M - 1); gl.uniform1f(u.u_side, a.sg); gl.uniform1f(u.u_seed, i * 7.31 + 1.7);
      if (!top) gl.drawArrays(gl.TRIANGLE_STRIP, first, (sp + 1) * 2); else if (a.split < M) gl.drawArrays(gl.TRIANGLE_STRIP, first + sp * 2, (M - sp) * 2); };
    const armsShadow = () => { u = use(PA); gl.bindVertexArray(armV); gl.uniform1f(u.u_shadow, 1); gl.uniform2f(u.u_off, sh * 0.6, sh * 0.9); arms.forEach((a, i) => { if (a.live) tube(a, i, false); }); };
    /* cada braco: fita e depois as ventosas dele, para um braco da frente cobrir as ventosas do de tras */
    const armsPass = (top) => { arms.forEach((a, i) => { if (!a.live || (top && a.split >= M)) return;
      u = use(PA); gl.bindVertexArray(armV); gl.uniform1f(u.u_shadow, 0); gl.uniform2f(u.u_off, 0, 0); gl.uniform1f(u.u_tex, skinOn); gl.uniform1i(u.u_skin, 1); tube(a, i, top);
      const k0 = top ? a.k1 : a.k0, k1 = top ? a.k2 : a.k1; if (k1 > k0) { u = use(PS); gl.bindVertexArray(sukV); gl.bindTexture(gl.TEXTURE_2D, tex.suck); gl.uniform1i(u.u_tex, 0); gl.drawArrays(gl.TRIANGLES, k0, k1 - k0); } }); };
    /* 2. sombras, 3. bracos por tras do corpo, 4. o polvo */
    octo(true); if (any) { armsShadow(); armsPass(false); }
    octo(false);
    /* 5. pratos */
    u = use(PQ); gl.bindVertexArray(quad); gl.uniform1i(u.u_tex, 0);
    const plate = (im, x, y, d, rot, s) => { if (!im || s < 0.03) return; gl.uniform1f(u.u_mode, 2); sprite(u, x + d * 0.03, y + d * 0.09, d * 0.6 * s, 0, 0.5); gl.uniform1f(u.u_mode, 0); gl.bindTexture(gl.TEXTURE_2D, im); sprite(u, x, y, d * 0.5 * s, rot, 1); };
    arms.forEach((a, i) => { if (!a.live) return; const [x, y, s] = a.pl, d = G.pd; if (n >= 10 && !burl) plate(tex.plate[(i + 3) % 8], x + (i % 2 ? 1 : -1) * d * 0.06, y - d * 0.26, d * 0.9, -a.tilt, clamp(s)); plate(tex.plate[i], x, y, d, a.tilt, s); });
    /* 6. pontas por cima da borda do prato */
    if (any) { armsPass(true); u = use(PQ); gl.bindVertexArray(quad); gl.uniform1i(u.u_tex, 0); }
    /* nove: um prato a mais do que bracos, passando de ponta em ponta */
    if (n === 9 && !burl && arms.every((a) => a.g > 0.9)) { st.jug += dt * 1.1; const ORD = [3, 7, 6, 2, 0, 4, 5, 1], q0 = st.jug % 8, i = q0 | 0, q = q0 - i, a = arms[ORD[i]].pl, b = arms[ORD[(i + 1) % 8]].pl, d = G.pd;
      plate(tex.plate[(i + 5) % 8], lerp(a[0], b[0], q), lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * d * 0.55, d * 0.78, q * 6.28, 1); }
    /* 7. bolhas */
    if (!RM) { gl.uniform1f(u.u_mode, 1); bub.forEach((b) => { const yy = 1 - ((tt * 0.035 * b.s + b.y) % 1), x = b.x * G.w + Math.sin(tt * 0.9 * b.s + b.ph) * 14, al = smooth(0, 0.12, yy) * smooth(1, 0.85, yy); sprite(u, x, yy * (G.h + 40) - 20, b.r * (G.mob ? 0.7 : 1), 0, 0.75 * al); });
      for (let i = jb.length - 1; i >= 0; i--) { const b = jb[i]; b.t += dt; if (b.t > b.life) { jb.splice(i, 1); continue; } b.vy -= 70 * dt; b.vx *= Math.pow(0.3, dt); b.x += (b.vx + Math.sin(tt * 5 + i) * 12) * dt; b.y += b.vy * dt; sprite(u, b.x, b.y, b.r * (G.mob ? 0.75 : 1) * (1 + b.t * 0.3), 0, 0.9 * smooth(0, 0.12, b.t) * smooth(b.life, b.life * 0.6, b.t)); } }
    gl.bindVertexArray(null);
  }

  /* ---------- casa (camuflagem) e toque ---------- */
  houseSubs.push((h, at) => { st.from = st.to; st.to = h === 'burlington' ? 1 : 0; st.org = at && at.length === 2 && G ? at : G ? [G.cx, G.cy] : [0, 0]; st.rad = RM ? 9000 : 0.1; st.startle = 1; st.pr = 0; st.pa = 1; });
  CS.camo = () => setHouse(house() === 'boston' ? 'burlington' : 'boston');
  CS.v2 = st;
  if (!COARSE) cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(); setHouse(house() === 'boston' ? 'burlington' : 'boston', [e.clientX - r.left, e.clientY - r.top]); });
  else cv.addEventListener('pointerdown', () => { st.startle = 1; st.pr = 0; st.pa = 1; }, { passive: true });

  const tex = { plate: [] }, AV = (k) => A[k] + (root.dataset.v ? '?v=' + root.dataset.v : '');
  Promise.all([load(AV(cv.clientWidth < 761 ? 'octo2-640' : 'octo2')), load(AV('brick')), load(AV('sucker2'))]).then(([o, b, s]) => {
    tex.octo = texture(o); tex.brick = texture(b, true); tex.suck = texture(s);
    /* pele dos bracos (unidade 1); ?skin=0 volta para a pele gerada, para comparar */
    if (!/[?&]skin=0/.test(location.search)) load(AV('skin2')).then((im) => { gl.activeTexture(gl.TEXTURE1); tex.skin = texture(im, true); gl.activeTexture(gl.TEXTURE0); }).catch(() => {});
    for (let i = 0; i < 8; i++) load(AV('plate-' + (i + 1))).then((im) => { tex.plate[i] = texture(im); }).catch(() => {});
    if (house() === 'burlington') { st.from = st.to = 1; }
    root.classList.add('gl'); ready = true;
  }).catch((e) => console.warn('hero v2', e));
  addEventListener('resize', () => { G = null; });
  /* se o desenho falhar de vez, volta a imagem parada do polvo */
  onFrame(hero, (t, dt) => { if (!G) geo(); frame(t, dt); }, () => { root.classList.remove('gl'); cv.style.visibility = 'hidden'; });
};
})();
