/* ============================================================
   NINPHADORAH — world.js
   Mundos explorables (planetas y dimensiones): terreno infinito
   generado por chunks, aldeas, flora, cielo dinámico, agua, lava,
   partículas y ciclo día/noche.
   ============================================================ */
'use strict';

const CS = 160;               // tamaño de chunk (m)
const VC = 600;             // celda de aldea (m)
const LOD_RES = [32, 16, 8];
const SHAPES = {};            // generadores de altura  (w,x,z) -> h
G.SHAPES = SHAPES;

const fb = (x, y, o) => Noise.fbm2(x, y, o || 5, 2.0, 0.5);

SHAPES.smooth = (w, x, z) => { const T = w.T; return T.A * (fb(x * T.S, z * T.S, 5) * 0.85 + 0.25 * fb(x * T.S * 4 + 9, z * T.S * 4, 3)); };
SHAPES.ridged = (w, x, z) => { const T = w.T, r = Noise.ridged2(x * T.S, z * T.S, 5, 2.1, 0.5); return T.A * (Math.pow(r, 1.7) * 1.5 - 0.55) + T.A * 0.15 * fb(x * T.S * 6, z * T.S * 6, 3); };
SHAPES.spiky = (w, x, z) => {
  const T = w.T, base = T.A * 0.3 * fb(x * T.S * 1.2, z * T.S * 1.2, 4); let best = 0; const C0 = 110;
  const ci = Math.floor(x / C0), cj = Math.floor(z / C0);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = ci + i, b = cj + j, e = hash2(a, b, w.seed);
    if (e > 0.4) continue;
    const px = (a + 0.15 + hash2(a, b, w.seed + 1) * 0.7) * C0, pz = (b + 0.15 + hash2(a, b, w.seed + 2) * 0.7) * C0;
    const R = 5 + hash2(a, b, w.seed + 3) * 11, H = 16 + hash2(a, b, w.seed + 4) * (T.A * 1.6);
    const d = Math.hypot(x - px, z - pz), f = clamp(1 - d / (R * 1.9), 0, 1);
    best = Math.max(best, H * Math.pow(f, 1.35));
  }
  return base + best;
};
SHAPES.islands = (w, x, z) => { // Thalassia: mar abisal con plataformas
  const C0 = 700; let best = -40 + 5 * fb(x * 0.004, z * 0.004, 3); const ci = Math.floor(x / C0), cj = Math.floor(z / C0);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = ci + i, b = cj + j; if (hash2(a, b, w.seed) > 0.62) continue;
    const px = (a + 0.2 + hash2(a, b, w.seed + 1) * 0.6) * C0, pz = (b + 0.2 + hash2(a, b, w.seed + 2) * 0.6) * C0;
    const R = 110 + hash2(a, b, w.seed + 3) * 120, top = 3 + hash2(a, b, w.seed + 4) * 7;
    const d = Math.hypot(x - px, z - pz) + fb(x * 0.02, z * 0.02, 3) * R * 0.25;
    const t = smooth(R * 1.25, R * 0.55, d); if (t <= 0) continue;
    best = Math.max(best, lerp(-40, top + 2.5 * fb(x * 0.03, z * 0.03, 3), t));
  }
  return best;
};
SHAPES.skyislands = (w, x, z) => { // Aetheris: islas flotantes sobre un abismo gaseoso
  const C0 = 520; let best = -420; const ci = Math.floor(x / C0), cj = Math.floor(z / C0);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = ci + i, b = cj + j; if (hash2(a, b, w.seed) > 0.72) continue;
    const px = (a + 0.25 + hash2(a, b, w.seed + 1) * 0.5) * C0, pz = (b + 0.25 + hash2(a, b, w.seed + 2) * 0.5) * C0;
    const R = 100 + hash2(a, b, w.seed + 3) * 120, top = 8 + hash2(a, b, w.seed + 4) * 45;
    const d = Math.hypot(x - px, z - pz) + fb(x * 0.015, z * 0.015, 3) * R * 0.2;
    const t = smooth(R, R * 0.8, d); if (t <= 0) continue;
    best = Math.max(best, lerp(-420, top + 10 * fb(x * 0.012, z * 0.012, 4) * (1 - t * 0.2), t));
  }
  return best;
};
SHAPES.dunes = (w, x, z) => { const T = w.T, ph = (x * 0.82 + z * 0.57) * T.S * 7 + fb(x * T.S * 0.8, z * T.S * 0.8, 3) * 5; const d = Math.abs(Math.sin(ph)); return T.A * (0.3 * fb(x * T.S * 0.6, z * T.S * 0.6, 4) + 0.5 * Math.pow(1 - d, 1.4)) - T.A * 0.2 + 0.25 * Math.sin(ph * 9 + x * 0.02); };
SHAPES.canyon = (w, x, z) => {
  const T = w.T, v = fb(x * T.S * 0.6, z * T.S * 0.6, 4), plate = 3 * fb(x * T.S * 3, z * T.S * 3, 3);
  const mesa = T.A * 0.35 * smooth(0.0, 0.25, fb(x * T.S * 0.35 + 40, z * T.S * 0.35, 3));
  const carve = smooth(0.14, 0.0, Math.abs(v)) * T.A * 2.1 + smooth(0.3, 0.14, Math.abs(v)) * T.A * 0.1;
  const wall = Math.round(mesa / 12) * 12 * 0.25 + mesa * 0.75;
  return T.A * 0.5 + wall + plate - carve;
};
SHAPES.terraces = (w, x, z) => { const T = w.T, n = (fb(x * T.S, z * T.S, 5) * 0.5 + 0.5) * 6, f = n - Math.floor(n), s = smooth(0.4, 0.6, f); return T.A * (((Math.floor(n) + s) / 6) * 2 - 1) * 0.9 + 0.8 * fb(x * 0.08, z * 0.08, 2); };
SHAPES.tidal = (w, x, z) => { const T = w.T, tz = clamp(z / 4500, -1.2, 1.2), hot = smooth(0.15, 1.0, tz), cold = smooth(0.15, 1.0, -tz); return T.A * (0.55 * fb(x * T.S, z * T.S, 5) + 0.9 * hot * (Noise.ridged2(x * T.S, z * T.S, 4, 2, 0.5) - 0.4) + 0.25 * cold * fb(x * T.S * 2, z * T.S * 2, 3)); };
SHAPES.swamp = (w, x, z) => { const T = w.T; return T.A * (0.7 * fb(x * T.S, z * T.S, 4) + 0.15) + 0.5 * fb(x * 0.05, z * 0.05, 3); };
SHAPES.flat = (w, x, z) => { const T = w.T; return T.A * 0.18 * (Noise.ridged2(x * T.S * 8, z * T.S * 8, 2, 2, 0.5) - 0.5) + T.A * 0.3 * fb(x * T.S * 0.5, z * T.S * 0.5, 3); };
SHAPES.rolling = (w, x, z) => { const T = w.T; return T.A * (fb(x * T.S * 0.8, z * T.S * 0.8, 5) * 0.9 + 0.2 * fb(x * T.S * 3, z * T.S * 3, 3)); };
SHAPES.archipelago = (w, x, z) => { const T = w.T, m = fb(x * T.S * 0.5, z * T.S * 0.5, 4); return T.A * (m * 1.45 - 0.2) + 6 * fb(x * T.S * 4, z * T.S * 4, 3); };
SHAPES.craters = (w, x, z) => {
  const T = w.T; let h = T.A * 0.5 * fb(x * T.S, z * T.S, 4); const C0 = 420, ci = Math.floor(x / C0), cj = Math.floor(z / C0);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = ci + i, b = cj + j; if (hash2(a, b, w.seed) > 0.4) continue;
    const px = (a + 0.2 + hash2(a, b, w.seed + 1) * 0.6) * C0, pz = (b + 0.2 + hash2(a, b, w.seed + 2) * 0.6) * C0, R = 28 + hash2(a, b, w.seed + 3) * 60;
    const d = Math.hypot(x - px, z - pz) / R, dep = R * 0.32;
    if (d < 1) h -= dep * (1 - d * d); h += dep * 0.5 * Math.exp(-Math.pow(d - 1.08, 2) / 0.018);
  }
  return h;
};

// ---------- ProtoMesh: geometría fusionada reutilizable ----------
function protoFromParts(parts) {
  const solid = [], glow = [];
  parts.forEach(p => (p.glow > 0 ? glow : solid).push(p));
  let maxY = 0.01;
  const conv = (list) => {
    if (!list.length) return null;
    let vc = 0, ic = 0; list.forEach(p => { vc += p.geo.attributes.position.count; ic += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; });
    const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), idx = new Uint32Array(ic);
    let vo = 0, io = 0; const v = new THREE.Vector3(), nn = new THREE.Vector3(), nm = new THREE.Matrix3();
    list.forEach(p => {
      const g = p.geo, pa = g.attributes.position, na = g.attributes.normal; nm.getNormalMatrix(p.m);
      const gl = p.glow;
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(p.m); pos.set([v.x, v.y, v.z], (vo + i) * 3); if (v.y > maxY) maxY = v.y;
        nn.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor.set([nn.x, nn.y, nn.z], (vo + i) * 3);
        const k = gl > 0 ? 1.0 + gl * 1.3 : 1; col.set([p.color.r * k, p.color.g * k, p.color.b * k], (vo + i) * 3);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) idx[io + i] = vo + i;
      vo += pa.count; io += g.index ? g.index.count : pa.count;
    });
    return { pos, nor, col, idx, vc, ic };
  };
  const out = { solid: conv(solid), glow: conv(glow) };
  out.height = maxY; return out;
}
G.protoFromParts = protoFromParts;

// Acumulador de instancias -> geometría final
class ChunkBuf {
  constructor() { this.solid = []; this.glow = []; }
  add(proto, x, y, z, yaw, sc, tint, sway) {
    const rec = { proto, x, y, z, c: Math.cos(yaw), s: Math.sin(yaw), sc, t: tint, sway };
    if (proto.solid) this.solid.push({ r: rec, m: proto.solid });
    if (proto.glow) this.glow.push({ r: rec, m: proto.glow });
  }
  static build(list, withSway) {
    if (!list.length) return null;
    let vc = 0, ic = 0; list.forEach(e => { vc += e.m.vc; ic += e.m.ic; });
    const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), sw = withSway ? new Float32Array(vc) : null, idx = vc > 65000 ? new Uint32Array(ic) : new Uint16Array(ic);
    let vo = 0, io = 0;
    for (const e of list) {
      const { r, m } = e, c = r.c, s = r.s, sc = r.sc, ph = r.proto.height || 1, t = r.t;
      for (let i = 0; i < m.vc; i++) {
        const px = m.pos[i * 3] * sc, py = m.pos[i * 3 + 1] * sc, pz = m.pos[i * 3 + 2] * sc, o = (vo + i) * 3;
        pos[o] = r.x + px * c + pz * s; pos[o + 1] = r.y + py; pos[o + 2] = r.z - px * s + pz * c;
        const nx = m.nor[i * 3], ny = m.nor[i * 3 + 1], nz = m.nor[i * 3 + 2];
        nor[o] = nx * c + nz * s; nor[o + 1] = ny; nor[o + 2] = -nx * s + nz * c;
        col[o] = m.col[i * 3] * t[0]; col[o + 1] = m.col[i * 3 + 1] * t[1]; col[o + 2] = m.col[i * 3 + 2] * t[2];
        if (sw) sw[vo + i] = r.sway ? clamp(m.pos[i * 3 + 1] / ph, 0, 1) : 0;
      }
      for (let i = 0; i < m.ic; i++) idx[io + i] = m.idx[i] + vo;
      vo += m.vc; io += m.ic;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (sw) g.setAttribute('sway', new THREE.BufferAttribute(sw, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
  }
}

// ---------- shaders cielo / agua / lava ----------
const SKY_FS = GLSL_NOISE + `
varying vec3 vDir; uniform vec3 uZen,uHor,uSunDir,uSunCol,uMoonDir; uniform float uNight,uTime,uAurora,uCloud,uDay,uSunSize,uWind,uStarBoost,uCloudCol;
void main(){
  vec3 d=normalize(vDir); float y=d.y;
  float h=clamp(y*1.25+.06,0.,1.);
  vec3 col=mix(uHor,uZen,pow(h,.5));
  if(y<0.) col=mix(uHor,uHor*.35,clamp(-y*2.5,0.,1.));
  float sd=max(dot(d,uSunDir),0.);
  float sunVis=smoothstep(-.12,.05,uSunDir.y);
  col+=uSunCol*(pow(sd,5.)*.14+pow(sd,48.)*.45+smoothstep(.99935-uSunSize,.9998-uSunSize,sd)*40.)*sunVis;
  float low=1.-smoothstep(0.,.4,uSunDir.y);
  col+=vec3(1.,.42,.14)*low*pow(sd,2.5)*exp(-abs(y)*4.5)*.8*sunVis;
  if(uNight>.01||uStarBoost>.01){
    float nn=max(uNight,uStarBoost);
    vec3 sp=d*260.; vec3 id=floor(sp); vec3 f=fract(sp)-.5; float r=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453);
    float star=smoothstep(.07,0.,length(f))*step(.955,r);
    col+=vec3(.9,.95,1.)*star*nn*(.6+.5*sin(uTime*2.5+r*60.))*2.;
    vec3 sp2=d*90.; vec3 id2=floor(sp2); vec3 f2=fract(sp2)-.5; float r2=fract(sin(dot(id2,vec3(41.3,17.7,93.1)))*17.31);
    col+=vec3(1.,.85,.7)*smoothstep(.1,0.,length(f2))*step(.975,r2)*nn*1.6;
    float mw=exp(-pow(dot(d,normalize(vec3(.3,.8,.5))),2.)*14.); col+=vec3(.14,.13,.2)*mw*nn*(.45+.55*snoise(d*6.))*(uStarBoost>.5?3.:1.);
    if(uStarBoost>.5){ float n1=smoothstep(.2,.8,fbm(d*2.4+3.)*.5+.5); col+=mix(vec3(.5,.1,.35),vec3(.1,.25,.6),fbm3(d*3.)*.5+.5)*n1*.5; }
    float md=dot(d,uMoonDir); col+=vec3(.7,.75,.9)*smoothstep(.9985,.9992,md)*nn*2.;
  }
  if(uAurora>.01&&y>.02){
    float tt=uTime*.07; vec3 q=vec3(d.x*2.6,d.z*2.6,tt);
    float band=snoise(vec3(q.x,q.y*.5,tt))+.5*snoise(vec3(q.x*2.,q.y*1.2,tt*1.7)); float curtain=pow(smoothstep(.0,.9,band),2.2);
    float fy=smoothstep(.02,.22,y)*smoothstep(.85,.3,y); float rays=.6+.4*snoise(vec3(d.x*30.,d.z*30.,tt*3.));
    vec3 ac=mix(vec3(.1,1.,.5),vec3(.7,.2,1.),smoothstep(.1,.7,y+snoise(vec3(q.xy,2.))*.3));
    col+=ac*curtain*fy*rays*uAurora*1.3;
  }
  if(uCloud>.01&&y>-.02){
    vec2 uv=d.xz/(y+.14)*.32+vec2(uTime*.002*(1.+uWind*3.),uTime*.0007);
    float c=fbm3(vec3(uv,uTime*.004)); float cl=smoothstep(.42-uCloud*.38,.85,c*.5+.5)*smoothstep(-.02,.2,y);
    float lit=.35+.65*clamp(dot(vec3(0.,1.,0.),uSunDir)*.8+.25+(c*.3),0.,1.)*uDay;
    vec3 cc=mix(uHor*.5+vec3(.04),vec3(1.,.97,.93),uDay*.8)*mix(.7,1.25,lit)+vec3(1.,.5,.25)*low*.4*uDay;
    col=mix(col,cc*uCloudCol,cl*.82);
  }
  gl_FragColor=vec4(col,1.);
}`;
const WATER_FS = GLSL_NOISE + `
varying vec3 vWP; uniform vec3 uCol,uCol2,uZen,uHor,uSunDir,uSunCol,uFogCol; uniform float uTime,uAlpha,uFogD,uDay,uFoam,uMirror,uGas,uLevel;
void main(){
  vec3 V=normalize(cameraPosition-vWP); vec2 p=vWP.xz;
  float sc=uGas>.5?.004:.06;
  float n1=snoise(vec3(p*sc,uTime*.35)), n2=snoise(vec3(p*sc*2.7+7.,uTime*.55)), n3=snoise(vec3(p*sc*7.1,uTime*.8));
  vec3 N=normalize(vec3((n1*.5+n2*.35+n3*.15)*(uGas>.5?.08:.35),1.,(snoise(vec3(p*sc+31.,uTime*.4))*.5+n2*.3+n3*.2)*(uGas>.5?.08:.35)));
  if(uMirror>.5) N=normalize(vec3(n1*.015,1.,n2*.015));
  float fr=pow(1.-max(dot(N,V),0.),4.); fr=mix(.04,1.,fr);
  vec3 R=reflect(-V,N); float h=clamp(R.y*1.25+.06,0.,1.);
  vec3 refl=mix(uHor,uZen,pow(h,.5));
  float sd=max(dot(R,uSunDir),0.); refl+=uSunCol*(pow(sd,300.)*30.+pow(sd,24.)*.5)*smoothstep(-.1,.1,uSunDir.y);
  float dist=length(cameraPosition-vWP);
  vec3 body=mix(uCol2,uCol,smoothstep(0.,160.,dist*.35))*(.25+.75*uDay);
  vec3 col=mix(body,refl,fr);
  if(uMirror>.5) col=mix(body*.15,refl,.94);
  if(uFoam>.5){ float f=smoothstep(.55,.9,n2*.5+n3*.6+.2)*.4; col+=vec3(f)*uDay; }
  if(uGas>.5){ float c=snoise(vec3(p*.0015,uTime*.01))*.5+.5; col=mix(uCol,uCol2,c)*(.35+.9*uDay); fr=.0; }
  float fogF=1.-exp(-pow(uFogD*dist,2.));
  col=mix(col,uFogCol,clamp(fogF,0.,1.));
  gl_FragColor=vec4(col,mix(uAlpha,1.,fogF*.8));
}`;
const LAVA_FS = GLSL_NOISE + `
varying vec3 vWP; uniform vec3 uCol,uCol2,uFogCol; uniform float uTime,uFogD;
void main(){
  vec2 p=vWP.xz*.035; float n=fbm(vec3(p*1.4,uTime*.04)); float cr=1.-abs(snoise(vec3(p*2.2+n*1.4,uTime*.06)));
  float glow=pow(smoothstep(.55,1.,cr),1.5); vec3 crust=vec3(.05,.015,.01);
  vec3 col=mix(crust,uCol,smoothstep(.2,.7,cr+n*.25)); col+=uCol2*glow*2.4;
  float dist=length(cameraPosition-vWP); float fogF=1.-exp(-pow(uFogD*dist,2.)); col=mix(col,uFogCol,clamp(fogF,0.,1.)*.8);
  gl_FragColor=vec4(col*1.1,1.);
}`;

function gritTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = x / w * TAU, b = y / h * TAU, r = 6 / TAU; let v = 0, amp = 1, f = 1, m = 0;
      for (let o = 0; o < 4; o++) { v += amp * Noise.n3(Math.cos(a) * r * f + Math.sin(b) * r * f * 0.5, Math.sin(a) * r * f, Math.cos(b) * r * f + 31); m += amp; amp *= 0.55; f *= 2.1; }
      v = v / m * 0.5 + 0.5; const c = 205 + v * 50, i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = c; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}
// ============================================================
class World {
  constructor(def, kind) {
    this.def = def; this.kind = kind; this.cfg = def.cfg || {}; this.T = this.cfg.terrain || { shape: 'smooth', A: 30, S: 0.003, water: -1e4 };
    this.seed = hashStr(def.id) & 0xffffff; Noise.seed(this.seed);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.15, 6000);
    this.chunks = new Map(); this.villageCache = new Map(); this.buildQueue = [];
    this.wreck = { b: new Set(), p: new Set(), holes: [], hp: new Map(), cut: [] };   // estructuras destruidas por bombas · plantas recolectadas
    this.floraReg = new Map();   // bloque -> plantas colocadas (para recolectarlas con el carrito)
    this.time = this.cfg.fixedTime != null ? this.cfg.fixedTime : (kind === 'planet' ? 9 + (this.seed % 5) : 12); this.dayCount = 0;
    this.dayLen = (this.cfg.day || 15) * 60;
    this.grav = this.cfg.grav || 1;
    this.waterBase = this.T.water != null ? this.T.water : -1e4; this.tideAmp = this.cfg.tide ? 20 : 0;
    this.maxWater = this.waterBase + this.tideAmp; this.waterLevel = this.waterBase;
    this.lavaLevel = this.T.lava != null ? this.T.lava : -1e4;
    this.gc = (this.cfg.ground || ['#555', '#777', '#999', '#333']).map(C);
    this.viewR = G.settings.view || 5;
    this.rowTemp = new THREE.Color();
    this.life = null; this.fx = null; this.colliders = [];
    this.stats = { chunks: 0 };
    this.protos = [];
    this.buildMaterials(); this.buildSky(); this.buildFlora(); this.buildWater(); this.buildLights(); this.buildParticles();
    this.landedShip = null;
    this.scene.add(this.group = new THREE.Group());
  }
  // ---- materiales ----
  buildMaterials() {
    const grit = gritTexture(); grit.repeat.set(1, 1);
    try { grit.anisotropy = Math.min(8, G.post.renderer.capabilities.getMaxAnisotropy()); } catch (e) { }   // suelo nítido a ras de horizonte
    this.terrMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: this.cfg.mirror ? 0.55 : 0.93, metalness: 0.0, map: grit, bumpMap: grit, bumpScale: 0.7 });
    this.uTime = { value: 0 }; this.uWind = { value: this.cfg.wind ? 0.9 : 0.25 };
    this.floraMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.0, side: THREE.DoubleSide });
    const uT = this.uTime, uW = this.uWind;
    this.floraMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uT; sh.uniforms.uWind = uW;
      sh.vertexShader = 'attribute float sway; uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0 = modelMatrix*vec4(position,1.0); float ph = wp0.x*0.05+wp0.z*0.043;
        float sw = sway*sway*(sin(uTime*1.6+ph)*0.5+sin(uTime*2.7+ph*1.7)*0.25+0.35)*uWind;
        transformed.x += sw*0.55; transformed.z += sw*0.3;`);
    };
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    this.glowMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uT; sh.uniforms.uWind = uW;
      sh.vertexShader = 'attribute float sway; uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0 = modelMatrix*vec4(position,1.0); float ph = wp0.x*0.05+wp0.z*0.043;
        float sw = sway*sway*(sin(uTime*1.6+ph)*0.5+sin(uTime*2.7+ph*1.7)*0.25+0.35)*uWind;
        transformed.x += sw*0.55; transformed.z += sw*0.3;`);
    };
    this.glowMat.color.setScalar(1.0);
  }
  // ---- cielo ----
  buildSky() {
    const cfg = this.cfg;
    this.skyU = {
      uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: C(cfg.sun || '#fff') }, uMoonDir: { value: new THREE.Vector3(0, -1, 0.3).normalize() },
      uNight: { value: 0 }, uTime: { value: 0 }, uAurora: { value: cfg.aurora ? 1 : 0 }, uCloud: { value: this.def.view ? this.def.view.cloud * 0.9 : 0.4 }, uDay: { value: 1 }, uSunSize: { value: 0.0 }, uWind: { value: cfg.wind ? 1 : 0 }, uStarBoost: { value: cfg.starsky ? 1 : 0 }, uCloudCol: { value: 1 }
    };
    if (cfg.cloud != null) this.skyU.uCloud.value = cfg.cloud;
    const mat = new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
    this.skyRoot = new THREE.Group(); this.scene.add(this.skyRoot);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 24), mat); dome.renderOrder = -100; dome.frustumCulled = false; this.skyRoot.add(dome);
    // objetos de cielo: planeta gemelo, lunas, agujero negro, anillo
    this.skyObjs = [];
    if (cfg.twin) { const m = S.makePlanetMesh({ id: 'gemB', view: { a: '#a8682a', b: '#d89a4a', c: '#ffe0a0', cloud: 0.4, atmos: '#ffc080', sea: false } }, 1900, 0.2); m.position.set(1500, 1900, -2200); this.skyRoot.add(m); this.skyObjs.push(m); this.twin = m; }
    if (cfg.moons) for (let i = 0; i < cfg.moons; i++) { const m = S.makePlanetMesh({ id: 'moon' + i, view: { a: '#9a9a9a', b: '#c8c8c8', c: '#ffffff', cloud: 0, atmos: '#aaaaaa', dark: true } }, 90 + i * 40, i); m.position.set(Math.cos(i * 2.1 + 1) * 2600, 900 + i * 380, Math.sin(i * 2.1 + 1) * 2600); this.skyRoot.add(m); this.skyObjs.push(m); (this.moons = this.moons || []).push(m); }
    if (cfg.blackhole && S.makeBlackHole) { const bh = S.makeBlackHole(520, 0.9); bh.group.position.set(-1900, 650, -2400); bh.group.rotation.set(0.35, 0, 0.2); this.skyRoot.add(bh.group); this.bhSky = bh; }
    if (cfg.rings) { const g = new THREE.Group(); const tex = canvasTex(1024, 4, (c, w, h) => { const r = mulberry32(5); for (let x = 0; x < w; x++) { const t = x / w; let a = 0.2 + 0.55 * Math.abs(Math.sin(t * 40 + r() * 0.3)); if (t > 0.45 && t < 0.52) a *= 0.05; const v = 170 + r() * 60; c.fillStyle = `rgba(${v},${v * 0.9},${v * 0.75},${a})`; c.fillRect(x, 0, 1, h); } }); tex.wrapS = THREE.ClampToEdgeWrapping;
      const geo = new THREE.RingGeometry(1800, 3600, 120, 1), pos = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - 1800) / 1800, 0.5);
      const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, depthWrite: false, color: new THREE.Color(1.7, 1.5, 1.3), fog: false })); ring.rotation.x = Math.PI / 2 - 0.6; ring.rotation.z = 0.35; ring.position.set(0, 100, 0); g.add(ring); ring.renderOrder = -50; this.skyRoot.add(g); this.skyRing = ring; }
  }
  // ---- flora: prototipos ----
  buildFlora() {
    const rng = mulberry32(this.seed ^ 0x51f1);
    this.floraDefs = (this.cfg.flora || []).map((f, k) => {
      const variants = []; for (let v = 0; v < 4; v++) variants.push(protoFromParts(Props.flora(f.t, f.c, rng, f.s || 1, f.glow || 0)));
      return { f, variants, aquatic: ['lilypad', 'kelp', 'flowerFloat'].includes(f.t), tall: ['bigTree', 'giantMushroom', 'truffula'].includes(f.t) };
    });
  }
  // ---- agua / lava ----
  buildWater() {
    const cfg = this.cfg, w = cfg.water, T = this.T;
    this.waterMesh = null; this.lavaMesh = null;
    if (this.waterBase > -9000) {
      const col = w || { c: '#0b5f86', c2: '#19b0b8' };
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: {
        uCol: { value: C(col.c) }, uCol2: { value: C(col.c2) }, uZen: this.skyU.uZen, uHor: this.skyU.uHor, uSunDir: this.skyU.uSunDir, uSunCol: this.skyU.uSunCol, uFogCol: { value: new THREE.Color() },
        uTime: { value: 0 }, uAlpha: { value: col.gas ? 0.97 : cfg.mirror ? 0.93 : 0.86 }, uFogD: { value: 0.001 }, uDay: { value: 1 }, uFoam: { value: col.foam ? 1 : 0 }, uMirror: { value: 0 }, uGas: { value: col.gas ? 1 : 0 }, uLevel: { value: 0 } },
        vertexShader: 'varying vec3 vWP; void main(){ vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }', fragmentShader: WATER_FS });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.frustumCulled = false; this.scene.add(m); this.waterMesh = m;
    }
    if (this.lavaLevel > -9000 || cfg.lava) {
      const l = cfg.lava || { c: '#ff4a10', c2: '#ffd060' };
      const mat = new THREE.ShaderMaterial({ fog: false, uniforms: { uCol: { value: C(l.c) }, uCol2: { value: C(l.c2) }, uFogCol: { value: new THREE.Color() }, uTime: { value: 0 }, uFogD: { value: 0.001 } },
        vertexShader: 'varying vec3 vWP; void main(){ vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }', fragmentShader: LAVA_FS });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1), mat); m.rotation.x = -Math.PI / 2; m.frustumCulled = false; this.scene.add(m); this.lavaMesh = m;
      this.lavaLight = new THREE.PointLight(0xff5a1a, 2.5, 90, 2); this.scene.add(this.lavaLight);
    }
  }
  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xaaccff, 0x443322, 0.6); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); const sc = this.sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 500;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.lamp = new THREE.SpotLight(0xffffff, 0, 90, 0.5, 0.45, 1.2); this.lamp.castShadow = false; this.scene.add(this.lamp); this.scene.add(this.lamp.target);
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.scene.fog = new THREE.FogExp2(0x888888, this.cfg.fog ? this.cfg.fog[1] : 0.001);
    this.fogBase = this.cfg.fog ? this.cfg.fog[1] : 0.001;
  }
  buildParticles() {
    const pk = PARTICLES[this.def.id] || PARTICLES[this.def.cfg && this.def.cfg.particles] || null; this.pcfg = pk; this.parts = null;
    if (!pk) return;
    const N = pk.n || 700, pos = new Float32Array(N * 3), sz = new Float32Array(N); this.pBase = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { this.pBase[i * 3] = Math.random(); this.pBase[i * 3 + 1] = Math.random(); this.pBase[i * 3 + 2] = Math.random(); sz[i] = 0.5 + Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: pk.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, uniforms: { uCol: { value: new THREE.Color(pk.c[0], pk.c[1], pk.c[2]) }, uSize: { value: pk.size || 3 }, uPx: { value: Math.min(window.devicePixelRatio, 1.5) }, uAlpha: { value: pk.a || 0.6 } },
      vertexShader: 'attribute float size; uniform float uSize,uPx; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uSize*uPx*(60./-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uCol; uniform float uAlpha; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.1,d); gl_FragColor=vec4(uCol,a*uAlpha); }' });
    this.parts = new THREE.Points(g, m); this.parts.frustumCulled = false; this.scene.add(this.parts);
  }
  updateParticles(dt, cp) {
    const pk = this.pcfg; if (!pk || !this.parts) return;
    const a = this.parts.geometry.attributes.position.array, B = this.pBase, N = a.length / 3, R = pk.r || 40, t = this.uTime.value;
    const wind = pk.wind || 0, fall = pk.fall || 0, w = this.cfg.wind ? this.cfg.wind / 20 : 0;
    for (let i = 0; i < N; i++) {
      B[i * 3 + 1] += fall * dt / (2 * R) + (Math.sin(t * 0.5 + i) * 0.005) * (pk.float || 0) * dt;
      B[i * 3] += (wind + w) * dt / (2 * R); B[i * 3 + 2] += (pk.wz || 0) * dt / (2 * R);
      for (let k = 0; k < 3; k++) { if (B[i * 3 + k] > 1) B[i * 3 + k] -= 1; if (B[i * 3 + k] < 0) B[i * 3 + k] += 1; }
      a[i * 3] = cp.x + (B[i * 3] - 0.5) * 2 * R; a[i * 3 + 1] = cp.y + (B[i * 3 + 1] - 0.5) * 2 * R * (pk.vscale || 0.6); a[i * 3 + 2] = cp.z + (B[i * 3 + 2] - 0.5) * 2 * R;
    }
    this.parts.geometry.attributes.position.needsUpdate = true;
  }

  // ============ TERRENO ============
  rawHeight(x, z) { const f = SHAPES[this.T.shape] || SHAPES.smooth; return f(this, x, z); }
  heightAt(x, z) {
    let h = this.rawHeight(x, z);
    const ci = Math.floor(x / VC), cj = Math.floor(z / VC);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = this.villageAt(ci + i, cj + j); if (!v) continue;
      const d = Math.hypot(x - v.cx, z - v.cz); if (d > 160) continue;
      h = lerp(h, v.h, smooth(160, 92, d));
    }
    return h;
  }
  curWater() { return this.waterLevel; }
  groundY(x, z) { return Math.max(this.heightAt(x, z), this.waterLevel, this.lavaLevel > -9000 ? this.lavaLevel : -1e5); }
  isFirm(x, z, r) {
    r = r || 7; const h = this.heightAt(x, z); if (h < this.maxWater + 0.8 || h < this.lavaLevel + 1.2) return false;
    if (this.cfg.abyss != null && h < -80) return false;
    for (let a = 0; a < 6; a++) { const hh = this.heightAt(x + Math.cos(a * 1.047) * r, z + Math.sin(a * 1.047) * r); if (Math.abs(hh - h) > 3.4 || hh < this.maxWater + 0.3) return false; }
    return true;
  }
  slopeAt(x, z) { const e = 2.5, hx = this.heightAt(x + e, z) - this.heightAt(x - e, z), hz = this.heightAt(x, z + e) - this.heightAt(x, z - e); return Math.hypot(hx, hz) / (2 * e); }
  findSpawn(cx, cz) {
    cx = cx || 0; cz = cz || 0;
    for (let rad = 0; rad < 6000; rad += 60) for (let k = 0; k < Math.max(1, rad / 18); k++) {
      const a = k / Math.max(1, rad / 18) * TAU, x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad;
      if (this.isFirm(x, z, 9)) { const v = this.villageNear(x, z, 140); if (!v || rad > 800) return { x, z, y: this.heightAt(x, z) }; }
    }
    return { x: cx, z: cz, y: this.heightAt(cx, cz) };
  }

  // ---- aldeas ----
  villageAt(ci, cj) {
    const key = ci * 4001 + cj * 7919 + (ci < 0 ? 1e7 : 0) + (cj < 0 ? 3e7 : 0) + '|' + ci + ',' + cj;
    const c = this.villageCache.get(key); if (c !== undefined) return c;
    let v = null;
    const pv = this.cfg.villageP != null ? Math.min(0.97, this.cfg.villageP * 1.4) : 0.88;
    if (!this.cfg.noVillage && hash2(ci, cj, this.seed + 11) < pv) {
      const rng = mulberry32((hash2(ci, cj, this.seed + 12) * 4294967296) >>> 0);
      for (let t = 0; t < 4 && !v; t++) {
        const cx = (ci + 0.18 + 0.64 * rng()) * VC, cz = (cj + 0.18 + 0.64 * rng()) * VC, h0 = this.rawHeight(cx, cz);
        if (h0 < this.maxWater + 1.5 || h0 < this.lavaLevel + 2) continue;
        if (this.cfg.abyss != null && h0 < -60) continue;
        let ok = true, mn = h0, mx = h0;
        for (let a = 0; a < 10 && ok; a++) { const hh = this.rawHeight(cx + Math.cos(a * 0.628) * 85, cz + Math.sin(a * 0.628) * 85); if (hh < this.maxWater + 0.8 || hh < this.lavaLevel + 1.5 || (this.cfg.abyss != null && hh < -60)) ok = false; mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
        if (!ok || mx - mn > (this.T.A || 30) * 0.7 + 8) continue;
        v = this.makeVillage(ci, cj, cx, cz, h0, rng);
      }
    }
    this.villageCache.set(key, v); return v;
  }
  makeVillage(ci, cj, cx, cz, h0, rng) {
    const A = this.cfg.arch || { k: 'hut', c: ['#888', '#666'], glow: '#fff' };
    const nb = 14 + Math.floor(rng() * 9), blds = [], place = [];
    for (let i = 0; i < nb; i++) {
      for (let tr = 0; tr < 18; tr++) {
        const ring = i < nb * 0.35 ? 0 : i < nb * 0.7 ? 1 : 2;
        const a = (i / nb) * TAU * 3 + (rng() - 0.5) * 0.9, d = [30 + rng() * 18, 52 + rng() * 22, 76 + rng() * 26][ring], bx = cx + Math.cos(a) * d, bz = cz + Math.sin(a) * d;
        const sc = 0.85 + rng() * 0.4; const radius0 = 7 * sc;
        if (place.some(p => Math.hypot(p.x - bx, p.z - bz) < p.r + radius0 + 3)) continue;
        const proto = Props.building(A.k, A.c, rng, A.glow, sc), yaw = Math.atan2(cx - bx, cz - bz);
        const pr = protoFromParts(proto.parts);
        const door = { x: bx + Math.sin(yaw) * proto.doorZ * 1.12, z: bz + Math.cos(yaw) * proto.doorZ * 1.12 };
        blds.push({ x: bx, z: bz, yaw, proto: pr, radius: proto.radius, height: proto.height, door, sc });
        place.push({ x: bx, z: bz, r: proto.radius * 0.9 }); break;
      }
    }
    const plazaParts = Props.plaza(this.cfg, rng, A.c, A.glow);
    const spec = this.def.species || null;
    const v = { id: ci + '_' + cj, ci, cj, cx, cz, h: h0, blds, plaza: protoFromParts(plazaParts), seed: (hash2(ci, cj, this.seed + 99) * 1e9) | 0, npcDefs: null };
    // aldea: colliders
    v.colliders = blds.map(b => ({ x: b.x, z: b.z, r: b.radius * 0.78 })); v.colliders.push({ x: cx, z: cz, r: 2.6 });
    return v;
  }
  villageNear(x, z, r) {
    const ci = Math.floor(x / VC), cj = Math.floor(z / VC); let best = null, bd = r;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = this.villageAt(ci + i, cj + j); if (!v) continue; const d = Math.hypot(x - v.cx, z - v.cz); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  collide(x, z, r) {
    const v = this.villageNear(x, z, 135);
    if (v) for (const c of v.colliders) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { x = c.x + dx / d * m; z = c.z + dz / d * m; } }
    // casco de la nave aterrizada
    if (this.landedShip) {
      const s = this.landedShip, dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
      let lx = dx * c - dz * sn, lz = dx * sn + dz * c;   // a coordenadas locales de la nave (yaw invertido)
      for (const b of Ship.extBoxes) {
        const nx = clamp(lx, b.x0, b.x1), nz = clamp(lz, b.z0, b.z1), ddx = lx - nx, ddz = lz - nz, d2 = ddx * ddx + ddz * ddz;
        if (d2 < r * r && d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; lx += ddx * p; lz += ddz * p; }
        else if (d2 <= 1e-8 && lx > b.x0 && lx < b.x1 && lz > b.z0 && lz < b.z1) { const m = Math.min(lx - b.x0, b.x1 - lx, lz - b.z0, b.z1 - lz); if (m === lx - b.x0) lx = b.x0 - r; else if (m === b.x1 - lx) lx = b.x1 + r; else if (m === lz - b.z0) lz = b.z0 - r; else lz = b.z1 + r; }
      }
      x = s.x + lx * c + lz * sn; z = s.z - lx * sn + lz * c;
    }
    return { x, z };
  }

  // ---- color del terreno ----
  groundColor(x, z, h, slope, out) {
    const T = this.T, A = Math.max(T.A, 10), g = this.gc; const t = smooth(-0.55 * A, 0.95 * A, h);
    let c = out.copy(g[0]);
    if (t < 0.5) c.lerp(g[1], smooth(0, 0.5, t)); else { c.copy(g[1]).lerp(g[2], smooth(0.5, 1.0, t)); }
    const v = fb(x * 0.045, z * 0.045, 2) * 0.5 + 0.5, v2 = fb(x * 0.4 + 7, z * 0.4, 1);
    c.lerp(g[1], v * 0.35); const bright = 0.88 + v * 0.18 + v2 * 0.07; c.multiplyScalar(bright);
    const cl = smooth(0.38, 0.8, slope); if (cl > 0) c.lerp(g[3], cl * 0.85);
    const wl = this.waterBase;
    if (wl > -9000) { const k = h - Math.max(wl, 0); if (k < 1.6) { c.lerp(this.rowTemp.setRGB(0.55 * (g[1].r + 0.35), 0.5 * (g[1].g + 0.35), 0.42 * (g[1].b + 0.3)), smooth(1.6, 0.2, k) * 0.7); } if (h < wl) c.multiplyScalar(0.55 + 0.45 * smooth(wl - 30, wl, h)); }
    const hk = this.hooks && this.hooks.color; if (hk) hk(this, x, z, h, slope, c);
    // sendas / plaza de aldea
    const vn = this.villageNear(x, z, 120);
    if (vn) { const d = Math.hypot(x - vn.cx, z - vn.cz), pa = smooth(64, 14, d) * 0.7; if (pa > 0) { this.rowTemp.copy(g[2]).lerp(g[1], 0.5).multiplyScalar(0.85 + 0.15 * v2); c.lerp(this.rowTemp, pa); } }
    return c;
  }

  // ============ CHUNKS ============
  chunkKey(cx, cz) { return cx + ',' + cz; }
  lodFor(d) { return d <= 2 ? 0 : d <= 4 ? 1 : 2; }
  requestChunks(px, pz, alt) {
    const R = clamp(this.viewR + Math.floor((alt || 0) / 260), this.viewR, this.viewR + 5);
    const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS); const need = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d = Math.max(Math.abs(i), Math.abs(j)); if (i * i + j * j > R * R + R) continue;
      const cx = pcx + i, cz = pcz + j, key = this.chunkKey(cx, cz), lod = this.lodFor(d), ch = this.chunks.get(key);
      if (!ch) need.push({ cx, cz, lod, d: Math.hypot(i, j), key });
      else if (ch.lod > lod || (ch.lod < lod && d > 3 && ch.lod < 2 && lod > ch.lod + 0)) { if (ch.lod !== lod && Math.abs(ch.lod - lod) >= 1) need.push({ cx, cz, lod, d: Math.hypot(i, j), key, rebuild: true }); }
    }
    need.sort((a, b) => a.d - b.d); this.buildQueue = need;
    // descartar lejanos
    for (const [key, ch] of this.chunks) { const d = Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz)); if (d > R + 2) { this.removeChunk(key, ch); } }
  }
  removeChunk(key, ch) { this.group.remove(ch.group); ch.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.chunks.delete(key); }
  processQueue(budgetMs) {
    const t0 = performance.now(); let n = 0;
    while (this.buildQueue.length && (performance.now() - t0 < budgetMs || n === 0)) {
      const q = this.buildQueue.shift(); const old = this.chunks.get(q.key); if (old) { if (old.lod === q.lod) continue; this.removeChunk(q.key, old); }
      this.chunks.set(q.key, this.buildChunk(q.cx, q.cz, q.lod)); n++;
    }
  }
  buildChunk(cx, cz, lod) {
    const res = LOD_RES[lod], step = CS / res, ox = cx * CS, oz = cz * CS, n = res + 1, hn = res + 3;
    const H = new Float32Array(hn * hn);
    for (let j = 0; j < hn; j++) for (let i = 0; i < hn; i++) H[j * hn + i] = this.heightAt(ox + (i - 1) * step, oz + (j - 1) * step);
    const nv = n * n, ne = 4 * n, tv = nv + ne;
    const pos = new Float32Array(tv * 3), nor = new Float32Array(tv * 3), col = new Float32Array(tv * 3), uv = new Float32Array(tv * 2);
    const c = new THREE.Color();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, h = H[(j + 1) * hn + (i + 1)], wx = ox + i * step, wz = oz + j * step;
      const dx = (H[(j + 1) * hn + i] - H[(j + 1) * hn + i + 2]) / (2 * step), dz = (H[j * hn + i + 1] - H[(j + 2) * hn + i + 1]) / (2 * step);
      const il = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      pos[k * 3] = i * step; pos[k * 3 + 1] = h; pos[k * 3 + 2] = j * step;
      nor[k * 3] = dx * il; nor[k * 3 + 1] = il; nor[k * 3 + 2] = dz * il;
      this.groundColor(wx, wz, h, 1 - il, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      uv[k * 2] = wx / 14; uv[k * 2 + 1] = wz / 14;
    }
    const idx = new Uint32Array(res * res * 6 + (4 * res) * 12); let ii = 0;
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) { const a = j * n + i, b = a + 1, cc = a + n, d = cc + 1; idx[ii++] = a; idx[ii++] = cc; idx[ii++] = b; idx[ii++] = b; idx[ii++] = cc; idx[ii++] = d; }
    // faldones
    const sk = 14; let sv = nv;
    const edge = (list) => {
      const base = sv;
      for (const v of list) { pos[sv * 3] = pos[v * 3]; pos[sv * 3 + 1] = pos[v * 3 + 1] - sk; pos[sv * 3 + 2] = pos[v * 3 + 2]; nor[sv * 3] = nor[v * 3]; nor[sv * 3 + 1] = nor[v * 3 + 1]; nor[sv * 3 + 2] = nor[v * 3 + 2]; col[sv * 3] = col[v * 3]; col[sv * 3 + 1] = col[v * 3 + 1]; col[sv * 3 + 2] = col[v * 3 + 2]; uv[sv * 2] = uv[v * 2]; uv[sv * 2 + 1] = uv[v * 2 + 1]; sv++; }
      for (let q = 0; q < list.length - 1; q++) { const v0 = list[q], v1 = list[q + 1], s0 = base + q, s1 = base + q + 1; idx[ii++] = v0; idx[ii++] = v1; idx[ii++] = s1; idx[ii++] = v0; idx[ii++] = s1; idx[ii++] = s0; idx[ii++] = v0; idx[ii++] = s1; idx[ii++] = v1; idx[ii++] = v0; idx[ii++] = s0; idx[ii++] = s1; }
    };
    const top = [], bot = [], lef = [], rig = []; for (let i = 0; i < n; i++) { top.push(i); bot.push(res * n + i); lef.push(i * n); rig.push(i * n + res); }
    edge(top); edge(bot); edge(lef); edge(rig);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx.subarray(0, ii), 1)); geo.computeBoundingSphere();
    const grp = new THREE.Group(); grp.position.set(ox, 0, oz);
    const terr = new THREE.Mesh(geo, this.terrMat); terr.receiveShadow = true; terr.castShadow = lod < 2; grp.add(terr);
    if (lod <= 1) this.populateChunk(grp, cx, cz, lod, ox, oz);
    this.group.add(grp);
    if (this.life) this.life.onChunk && this.life.onChunk(cx, cz);
    return { cx, cz, lod, group: grp };
  }
  populateChunk(grp, cx, cz, lod, ox, oz) {
    const buf = new ChunkBuf(), rng = mulberry32((hash2(cx, cz, this.seed + 5) * 4294967296) >>> 0);
    // aldeas
    const vlist = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = this.villageAt(Math.floor((ox + CS / 2) / VC) + i, Math.floor((oz + CS / 2) / VC) + j); if (v && !vlist.includes(v)) vlist.push(v); }
    const near = [];
    const wr = this.wreck;
    for (const v of vlist) {
      if (v.cx >= ox && v.cx < ox + CS && v.cz >= oz && v.cz < oz + CS) { if (wr.p.has(v.id)) buf.add(this.wreckProto({ x: v.cx, z: v.cz, radius: 5 }), v.cx - ox, v.h, v.cz - oz, 0, 1, [1, 1, 1], false); else buf.add(v.plaza, v.cx - ox, v.h, v.cz - oz, 0, 1, [1, 1, 1], false); }
      v.blds.forEach((b, k) => { if (b.x >= ox && b.x < ox + CS && b.z >= oz && b.z < oz + CS) { if (wr.b.has(v.id + ':' + k)) buf.add(this.wreckProto(b), b.x - ox, this.buildingY(b, v), b.z - oz, b.yaw, b.sc, [1, 1, 1], false); else buf.add(b.proto, b.x - ox, this.buildingY(b, v), b.z - oz, b.yaw, b.sc, [1, 1, 1], false); } });
      near.push(v);
    }
    // flora
    const baseCount = lod === 0 ? 46 : 14, reg = [];
    this.floraDefs.forEach((fd, k) => {
      const f = fd.f; let count = Math.floor(baseCount * (f.d || 1) * (this.cfg.floraMul || 1) + rng());
      for (let q = 0; q < count; q++) {
        const lx = rng() * CS, lz = rng() * CS, x = ox + lx, z = oz + lz;
        let skip = false;
        for (const v of near) { const dv = Math.hypot(x - v.cx, z - v.cz); if (dv < (fd.tall ? 40 : 34)) { skip = true; break; } for (const b of v.blds) if (Math.hypot(x - b.x, z - b.z) < b.radius + 3) { skip = true; break; } if (skip) break; }
        if (skip) { rng(); rng(); rng(); continue; }
        const h = this.heightAt(x, z);
        const wl = this.waterBase;
        if (!fd.aquatic) { if (h < this.maxWater + 0.5 || h < this.lavaLevel + 1) { rng(); rng(); continue; } }
        else if (h > wl + 0.8 || h < wl - 3) { rng(); rng(); continue; }
        if (this.cfg.abyss != null && h < -60) { rng(); rng(); continue; }
        const sl = this.slopeAt(x, z); if (sl > (fd.f.t === 'boulder' ? 1.4 : 0.55)) { rng(); rng(); continue; }
        const pr = fd.variants[(rng() * fd.variants.length) | 0], sc = 0.75 + rng() * 0.55, tint = [0.9 + rng() * 0.2, 0.9 + rng() * 0.2, 0.9 + rng() * 0.2];
        const yawF = rng() * TAU;
        if (wr.holes.length && wr.holes.some(o => Math.hypot(x - o.x, z - o.z) < o.r)) continue;   // arrasado por una explosión
        if (wr.cut.length && wr.cut.some(o => Math.hypot(x - o.x, z - o.z) < o.r)) continue;   // recolectada con el carrito
        buf.add(pr, lx, fd.aquatic ? wl : h - 0.08, lz, yawF, sc, tint, true);
        if (lod === 0) reg.push({ x, z, y: fd.aquatic ? wl : h, k, sc });
      }
    });
    this.floraReg.set(cx + ',' + cz, reg);
    const gs = ChunkBuf.build(buf.solid, true), gg = ChunkBuf.build(buf.glow, true);
    if (gs) { const m = new THREE.Mesh(gs, this.floraMat); m.castShadow = lod === 0; m.receiveShadow = true; grp.add(m); }
    if (gg) { const m = new THREE.Mesh(gg, this.glowMat); m.castShadow = false; grp.add(m); }
  }
  buildingY(b, v) { return this.cfg.arch && this.cfg.arch.k === 'coral' ? Math.max(v.h, 0.3) : v.h; }

  // ============ DESTRUCCIÓN (bombas y láseres) ============
  // escombros: base quemada, bloques y vigas caídas, muñones de pared y brasas
  wreckProto(b) {
    if (b.wreck) return b.wreck;
    const rng = mulberry32((Math.abs(Math.floor(b.x * 131 + b.z * 71)) + 7) >>> 0), parts = [], R = b.radius || 6;
    const ch = [C('#1c1816'), C('#2b231d'), C('#3a2e24'), C('#4a4038'), C('#262a30')];
    parts.push(pt(geoCyl(R * 0.95, R, 0.22, 14), C('#171412'), [0, 0.1, 0]));
    for (let i = 0; i < 16; i++) { const a = rng() * TAU, d = rng() * R * 0.8, w = 0.5 + rng() * 1.8, h = 0.3 + rng() * 1.1, dd = 0.5 + rng() * 1.8; parts.push(pt(geoBox(w, h, dd), ch[(rng() * ch.length) | 0], [Math.cos(a) * d, h * 0.4 + 0.1, Math.sin(a) * d], null, [(rng() - 0.5) * 0.9, rng() * TAU, (rng() - 0.5) * 0.9])); }
    for (let i = 0; i < 6; i++) { const a = rng() * TAU, d = rng() * R * 0.6, L = 2 + rng() * 3.5; parts.push(pt(geoBox(0.22, L, 0.28), C('#3b2a1c'), [Math.cos(a) * d, L * 0.35, Math.sin(a) * d], null, [(rng() - 0.5) * 1.2, rng() * TAU, 0.5 + rng() * 0.8])); }
    for (let i = 0; i < 3; i++) { const a = rng() * TAU, d = R * (0.5 + rng() * 0.3); parts.push(pt(geoBox(2.6 + rng() * 2, 1 + rng() * 1.6, 0.5), ch[1], [Math.cos(a) * d, 0.6, Math.sin(a) * d], null, [0, a, (rng() - 0.5) * 0.2])); }
    for (let i = 0; i < 7; i++) { const a = rng() * TAU, d = rng() * R * 0.7; parts.push(pt(geoBox(0.35, 0.2, 0.35), C('#ff6a20'), [Math.cos(a) * d, 0.3, Math.sin(a) * d], null, [rng(), rng() * TAU, 0], 1.0)); }
    return (b.wreck = protoFromParts(parts));
  }
  // reconstruye solo la vegetación y los edificios de un bloque (el terreno se conserva)
  refreshChunk(cx, cz) {
    const ch = this.chunks.get(this.chunkKey(cx, cz)); if (!ch) return; const grp = ch.group;
    for (const o of grp.children.slice(1)) { grp.remove(o); if (o.isMesh && o.geometry) o.geometry.dispose(); }
    this.populateChunk(grp, cx, cz, ch.lod, cx * CS, cz * CS);
  }
  // derriba los edificios cuyo centro queda dentro del radio de la explosión; arrasa la flora; devuelve lo derribado
  demolish(x, z, R) {
    const wr = this.wreck, out = { houses: [], plaza: [], villages: new Set() };
    const ci = Math.floor(x / VC), cj = Math.floor(z / VC);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = this.villageAt(ci + i, cj + j); if (!v) continue;
      v.blds.forEach((b, k) => { const key = v.id + ':' + k; if (wr.b.has(key)) return; if (Math.hypot(b.x - x, b.z - z) < R + b.radius * 0.4) { wr.b.add(key); if (v.colliders[k]) v.colliders[k].r = 0.9; out.houses.push({ v, b, k }); out.villages.add(v); } });
      if (!wr.p.has(v.id) && Math.hypot(v.cx - x, v.cz - z) < R + 4) { wr.p.add(v.id); const c = v.colliders[v.colliders.length - 1]; if (c) c.r = 0.8; out.plaza.push(v); out.villages.add(v); }
    }
    if (R > 3) wr.holes.push({ x, z, r: R * 0.85 });
    const pad = R + 12; for (let cz = Math.floor((z - pad) / CS); cz <= Math.floor((z + pad) / CS); cz++) for (let cx = Math.floor((x - pad) / CS); cx <= Math.floor((x + pad) / CS); cx++) this.refreshChunk(cx, cz);
    return out;
  }
  // ---- recolección (carrito): planta más cercana al jugador, dentro del alcance y delante de él ----
  nearestFlora(px, pz, yaw, reach) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw); let best = null, bs = 1e9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = Math.floor(px / CS) + i, cz = Math.floor(pz / CS) + j, list = this.floraReg.get(cx + ',' + cz), ch = this.chunks.get(this.chunkKey(cx, cz)); if (!list || !ch || ch.lod !== 0) continue;
      for (const o of list) {
        const fd = this.floraDefs[o.k], r = (fd.tall ? 4.6 : fd.f.t === 'boulder' || fd.f.t === 'scrapPile' ? 3.6 : 3.0) * Math.min(1.4, 0.8 + o.sc * 0.3), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d > r) continue;
        const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1; if (dot < 0.25 && d > 1.6) continue;
        const s = d - dot * 1.2; if (s < bs) { bs = s; best = o; }
      }
    }
    return best;
  }
  cutFlora(o) { this.wreck.cut.push({ x: o.x, z: o.z, r: 0.9 }); this.refreshChunk(Math.floor(o.x / CS), Math.floor(o.z / CS)); }
  // un impacto de láser: los edificios aguantan 14 disparos
  hitBuilding(p, dmg) {
    const ci = Math.floor(p.x / VC), cj = Math.floor(p.z / VC), wr = this.wreck;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = this.villageAt(ci + i, cj + j); if (!v) continue;
      for (let k = 0; k < v.blds.length; k++) {
        const b = v.blds[k], key = v.id + ':' + k; if (wr.b.has(key)) continue;
        if (Math.hypot(b.x - p.x, b.z - p.z) < b.radius * 0.75 && p.y < v.h + (b.height || 6) + 2) { const hp = (wr.hp.get(key) != null ? wr.hp.get(key) : 14) - (dmg || 1); wr.hp.set(key, hp); if (hp <= 0) return this.demolish(b.x, b.z, 1); return { hit: true }; }
      }
    }
    return null;
  }

  // ============ ACTUALIZACIÓN ============
  update(dt, focus, alt) {
    // tiempo
    const fixed = this.cfg.fixedTime != null;
    if (!fixed) { this.time += dt * 24 / this.dayLen; if (this.time >= 24) { this.time -= 24; this.dayCount++; } }
    else if (this.cfg.longnightSlow) this.time = this.cfg.fixedTime;
    this.uTime.value += dt;
    // marea
    if (this.cfg.tide) this.waterLevel = this.waterBase - 6 + (this.tideAmp) * Math.sin((this.gameHours() / 6) * Math.PI);
    else this.waterLevel = this.waterBase;
    if (this.cfg.mirror) this.waterLevel = this.mirrorWater != null ? this.mirrorWater : -1e4;
    this.updateSky(dt);
    // chunks
    this._acc = (this._acc || 0) + dt; const fx = focus.x, fz = focus.z;
    const pcx = Math.floor(fx / CS), pcz = Math.floor(fz / CS);
    if (this._lastC !== pcx + ',' + pcz + ',' + Math.floor((alt || 0) / 260) || this._acc > 1.2) { this._lastC = pcx + ',' + pcz + ',' + Math.floor((alt || 0) / 260); this._acc = 0; this.requestChunks(fx, fz, alt); }
    this.processQueue(this.firstFrames > 0 ? 40 : 6); if (this.firstFrames > 0) this.firstFrames--;
    // agua / lava siguen la cámara
    const cp = this.cam.position;
    if (this.waterMesh) { this.waterMesh.position.set(cp.x, this.waterLevel, cp.z); const u = this.waterMesh.material.uniforms; u.uTime.value = this.uTime.value; u.uFogCol.value.copy(this.scene.fog.color); u.uFogD.value = this.scene.fog.density; u.uDay.value = this.skyU.uDay.value; this.waterMesh.visible = this.waterLevel > -9000; }
    if (this.lavaMesh) { this.lavaMesh.position.set(cp.x, this.lavaLevel > -9000 ? this.lavaLevel : this.cfg.lavaLevel || 0, cp.z); const u = this.lavaMesh.material.uniforms; u.uTime.value = this.uTime.value; u.uFogCol.value.copy(this.scene.fog.color); u.uFogD.value = this.scene.fog.density; if (this.lavaLight) this.lavaLight.position.set(cp.x, this.lavaMesh.position.y + 6, cp.z); }
    this.updateParticles(dt, cp);
    if (this.fxm && this.fxm.update) this.fxm.update(dt);
    if (this.life) this.life.update(dt);
    this.skyRoot.position.copy(cp);
    if (this.bhSky) this.bhSky.mats.forEach(m => m.uniforms.uTime.value = this.uTime.value);
    if (this.twin) { this.twin.userData.mat.uniforms.uTime.value = this.uTime.value; this.twin.rotation.y += dt * 0.004; }
    if (this.moons) this.moons.forEach((m, i) => { m.rotation.y += dt * 0.01; });
  }
  gameHours() { return this.time + this.dayCount * 24; }
  updateSky(dt) {
    const cfg = this.cfg, hr = this.time, a = (hr - 6) / 24 * TAU;
    const sd = this.sunDir.set(Math.cos(a) * 0.9, Math.sin(a), 0.38).normalize();
    const elev = sd.y, day = smooth(-0.14, 0.22, elev), dark = cfg.dark != null ? cfg.dark : 0;
    const U = this.skyU, zen = C(cfg.sky[0]), hor = C(cfg.sky[1]);
    const nz = zen.clone().multiplyScalar(0.035).add(new THREE.Color(0.0008, 0.0012, 0.005)), nh = hor.clone().multiplyScalar(0.05).add(new THREE.Color(0.001, 0.0015, 0.006));
    const dd = cfg.dark ? Math.max(0, 1 - dark) * day + 0.0 : day;
    U.uZen.value.copy(nz).lerp(zen, cfg.dark ? 1 : day); U.uHor.value.copy(nh).lerp(hor, cfg.dark ? 1 : day);
    U.uSunDir.value.copy(sd); U.uNight.value = cfg.dark ? 1 : 1 - smooth(-0.25, 0.05, elev); U.uDay.value = cfg.dark ? 0.2 : day; U.uTime.value = this.uTime.value;
    U.uMoonDir.value.set(-sd.x, -sd.y, 0.3).normalize(); U.uSunSize.value = 0.0002;
    if (cfg.dark) U.uSunDir.value.set(0, -1, 0);
    U.uCloudCol.value = cfg.dark ? 0.15 : 1;
    // luces
    const sunI = cfg.dark ? 0.0 : clamp(day * 1.15, 0, 1.25) * (cfg.sunI || 1);
    this.sun.intensity = sunI; this.sun.color.copy(C(cfg.sun || '#fff')).lerp(new THREE.Color(1.0, 0.55, 0.25), (1 - smooth(0.0, 0.5, elev)) * 0.8);
    const moon = cfg.dark ? 0 : (1 - day) * 0.22; if (sunI < 0.05) { this.sun.intensity = moon; this.sun.color.setRGB(0.45, 0.55, 1.0); }
    this.hemi.color.copy(U.uZen.value).lerp(new THREE.Color(1, 1, 1), 0.35); this.hemi.groundColor.copy(this.gc[1]).multiplyScalar(0.5);
    this.hemi.intensity = (cfg.dark ? 0.1 + (cfg.selfAmb || 0) : 0.05 + day * 0.42) * (cfg.ambMul || 1);
    this.scene.fog.color.copy(U.uHor.value).lerp(new THREE.Color(1, 1, 1), 0.04);
    const fogK = (this.fogMul || 1) * (1 + (1 - day) * (cfg.dark ? 0 : 0.35));
    this.scene.fog.density = this.fogBase * fogK;
    this.sunAlt = elev;
    // sol de las sombras sigue al foco
    if (this.focus) { const f = this.focus, d = this.sunDir; const snap = 1.5; const fx = Math.round(f.x / snap) * snap, fz = Math.round(f.z / snap) * snap; this.sun.position.set(fx + d.x * 200, f.y + d.y * 200 + 10, fz + d.z * 200); this.sun.target.position.set(fx, f.y, fz); this.sun.target.updateMatrixWorld(); }
    if (S && S.sunDirU) S.sunDirU.value.copy(sd.y > -0.1 || cfg.dark ? sd : new THREE.Vector3(sd.x, -0.1, sd.z).normalize());
    // exposición día/noche (post)
    this.exposure = cfg.exposure || (cfg.dark ? 1.15 : lerp(1.2, 0.95, day));
  }
  setFocus(p) { this.focus = p; }
  addLandedShip(pos, yaw) {
    if (this.landedShip) this.removeLandedShip();
    Ship.ext.position.copy(pos); Ship.ext.rotation.set(0, yaw, 0); this.scene.add(Ship.ext); Ship.ext.visible = true;
    this.landedShip = { x: pos.x, z: pos.z, yaw, y: pos.y };
  }
  removeLandedShip() { if (Ship.ext.parent) Ship.ext.parent.remove(Ship.ext); this.landedShip = null; }
  dispose() { this.removeLandedShip(); for (const [k, ch] of this.chunks) this.removeChunk(k, ch); this.scene.traverse(o => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); }); }
}
G.World = World;
G.CS = CS; G.VC = VC;

// partículas ambientales por mundo (color, tamaño, caída…)
const PARTICLES = {
  borealis: { n: 900, c: [1, 1, 1], size: 2.5, a: 0.8, fall: -3, wind: 1.5, r: 36, vscale: 0.9 },
  chronos9: { n: 600, c: [0.9, 0.75, 0.5], size: 2.2, a: 0.35, wind: 5, fall: 0, r: 40, vscale: 0.4 },
  ignis: { n: 700, c: [1, 0.45, 0.12], size: 2.2, a: 0.8, fall: 4, wind: 2, add: 1, r: 36, vscale: 0.9, float: 1 },
  sylvaria: { n: 400, c: [0.6, 1, 0.8], size: 2.4, a: 0.7, fall: 0.3, add: 1, r: 36, vscale: 0.6, float: 1 },
  vespera: { n: 380, c: [0.7, 1, 0.5], size: 2.8, a: 0.9, add: 1, r: 30, vscale: 0.35, float: 1 },
  lumina: { n: 600, c: [0.5, 0.9, 1], size: 2.8, a: 0.95, add: 1, r: 36, vscale: 0.6, float: 1 },
  aetheris: { n: 500, c: [1, 0.95, 0.85], size: 3, a: 0.5, wind: 3, r: 40, vscale: 0.6 },
  mycelia: { n: 700, c: [1, 0.5, 1], size: 2.6, a: 0.8, add: 1, fall: 0.5, r: 36, vscale: 0.7, float: 1 },
  aurelia: { n: 500, c: [1, 0.95, 0.7], size: 1.8, a: 0.6, wind: 14, r: 40, vscale: 0.3 },
  umbra7: { n: 400, c: [1, 0.8, 0.6], size: 1.8, a: 0.4, wind: 6, r: 40, vscale: 0.4 },
  nebula3: { n: 300, c: [0.5, 0.6, 1], size: 2.2, a: 0.6, add: 1, r: 36, vscale: 0.5, fall: 0.2 },
  pyros: { n: 300, c: [0.9, 0.8, 0.7], size: 1.6, a: 0.3, wind: 3, r: 40 },
  harmonia: { n: 300, c: [1, 0.8, 1], size: 2.4, a: 0.6, add: 1, fall: -0.6, r: 36, float: 1 },
  chronos0: { n: 350, c: [0.8, 0.85, 0.9], size: 2.6, a: 0.3, wind: 1, r: 40 },
  crystallis: { n: 350, c: [1, 1, 1], size: 1.6, a: 0.5, add: 1, r: 40, vscale: 0.5 },
  omega: { n: 300, c: [1, 0.7, 0.3], size: 1.8, a: 0.5, add: 1, wind: 3, r: 36 },
  ferrum: { n: 300, c: [0.4, 0.9, 1], size: 1.6, a: 0.5, add: 1, fall: 1, r: 36 },
  thalassia: { n: 300, c: [0.8, 1, 1], size: 1.8, a: 0.5, add: 1, fall: -0.4, r: 36, float: 1 },
  aethelgard: { n: 300, c: [0.7, 0.9, 1], size: 2.2, a: 0.6, add: 1, fall: -0.3, r: 36, float: 1 },
  cielo: { n: 450, c: [1, 0.98, 0.85], size: 2.4, a: 0.7, add: 1, fall: -0.5, r: 38, float: 1 },
  infierno: { n: 900, c: [1, 0.4, 0.1], size: 2.4, a: 0.85, add: 1, fall: -3.5, wind: 2, r: 36, vscale: 1.0 },
  entidades: { n: 400, c: [1, 0.6, 0.9], size: 3, a: 0.8, fall: 0.8, r: 36 },
  g88: { n: 500, c: [0.3, 1, 0.6], size: 2, a: 0.7, add: 1, fall: 2, r: 36 }
};
G.PARTICLES = PARTICLES;





