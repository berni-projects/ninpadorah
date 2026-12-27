/* ============================================================
   NINPHADORAH — space.js
   El espacio: estrellas, Vía Láctea, nebulosas, sol, 23 planetas
   procedurales (shaders), anillos, planeta gemelo, agujero negro.
   ============================================================ */
'use strict';

const GLSL_NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*snoise(p); p=p*2.1+vec3(5.3,1.7,8.2); a*=.5; } return s; }
`;
G.GLSL_NOISE = GLSL_NOISE;

const S = G.space = {};

S.init = function () {
  S.scene = new THREE.Scene();
  S.cam = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 20, 9e6);
  S.time = 0;
  S.sunDirU = { value: SUN_DIR.clone() };
  S.skyRoot = new THREE.Group(); S.scene.add(S.skyRoot);
  S.buildSky(); S.buildSun(); S.buildDust(); S.buildPlanets();
  S.planetList = PLANETS;
  G.onResizeFns = G.onResizeFns || [];
};

// ---------- cielo: estrellas, vía láctea, nebulosas ----------
S.buildSky = function () {
  // Domo con Vía Láctea + nebulosas
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: GLSL_NOISE + `
    varying vec3 vDir; uniform float uTime;
    void main(){
      vec3 d=normalize(vDir);
      vec3 mwN=normalize(vec3(.35,.82,.44));
      float b=dot(d,mwN);
      float band=exp(-b*b*26.);
      float core=exp(-pow(dot(d,normalize(vec3(.7,.1,-.55)))*.5+.5-1.,2.)*40.);
      float dust=smoothstep(-.1,.55,fbm(d*7.+3.));
      float cloud=fbm(d*3.2)*.5+.5;
      vec3 col=vec3(.004,.005,.012);
      col+=vec3(.55,.52,.62)*band*(.12+.5*cloud)*(1.-.75*dust*band);
      col+=vec3(1.,.82,.6)*band*core*.35;
      // nebulosas
      float n1=smoothstep(.25,.8,fbm(d*2.3+vec3(11.,3.,7.))*.5+.5);
      float m1=smoothstep(.1,.9,dot(d,normalize(vec3(-.6,.2,.5)))*.5+.5);
      col+=mix(vec3(.55,.08,.35),vec3(.1,.2,.6),fbm3(d*4.)*.5+.5)*n1*m1*.45;
      float n2=smoothstep(.3,.85,fbm(d*2.8+vec3(-4.,9.,2.))*.5+.5);
      float m2=smoothstep(.2,1.,dot(d,normalize(vec3(.3,-.5,-.7)))*.5+.5);
      col+=mix(vec3(.05,.45,.5),vec3(.9,.4,.1),fbm3(d*3.+5.)*.5+.5)*n2*m2*.4;
      float n3=smoothstep(.35,.9,fbm(d*1.9+vec3(2.,-7.,5.))*.5+.5);
      col+=vec3(.25,.12,.5)*n3*smoothstep(.3,1.,-d.y*.5+.5)*.35;
      // galaxias lejanas
      float g=pow(max(dot(d,normalize(vec3(-.3,.55,-.78))),0.),900.);
      col+=vec3(.9,.8,1.)*g*2.;
      gl_FragColor=vec4(col,1.);
    }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5e6, 48, 32), mat);
  dome.renderOrder = -100; dome.frustumCulled = false; S.skyRoot.add(dome); S.skyMat = mat;
  // estrellas
  const N = 22000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), ph = new Float32Array(N);
  const r = mulberry32(99);
  for (let i = 0; i < N; i++) {
    let x, y, z, l; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; l = x * x + y * y + z * z; } while (l > 1 || l < 0.01);
    l = Math.sqrt(l); const R = 4.5e6; pos[i * 3] = x / l * R; pos[i * 3 + 1] = y / l * R; pos[i * 3 + 2] = z / l * R;
    const t = r(); const c = t < 0.15 ? [0.65, 0.78, 1.0] : t < 0.7 ? [1.0, 0.97, 0.92] : t < 0.9 ? [1.0, 0.82, 0.55] : [1.0, 0.55, 0.4];
    const br = Math.pow(r(), 3.2) * 1.6 + 0.12; col[i * 3] = c[0] * br; col[i * 3 + 1] = c[1] * br; col[i * 3 + 2] = c[2] * br;
    size[i] = 0.7 + Math.pow(r(), 6) * 3.2; ph[i] = r() * TAU;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  const sm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(window.devicePixelRatio, 1.5) } },
    vertexShader: 'attribute float size; attribute float ph; attribute vec3 color; varying vec3 vC; uniform float uTime,uPx; void main(){ vC=color*(.8+.35*sin(uTime*(1.+ph*.4)+ph*7.)); vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uPx; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); float a=smoothstep(.5,0.,d); gl_FragColor=vec4(vC*a*a*1.6,1.); }'
  });
  const pts = new THREE.Points(g, sm); pts.renderOrder = -90; pts.frustumCulled = false; S.skyRoot.add(pts); S.starMat = sm;
};

// ---------- sol ----------
S.buildSun = function () {
  const tex = radialTex(256, [[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,240,210,0.95)'], [0.2, 'rgba(255,200,120,0.45)'], [0.5, 'rgba(255,150,70,0.12)'], [1, 'rgba(255,120,40,0)']]);
  const mat = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(5.5, 4.6, 3.6), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true });
  S.sun = new THREE.Sprite(mat); S.sun.scale.setScalar(2.6e5); S.sun.position.copy(SUN_DIR).multiplyScalar(3.6e6); S.sun.renderOrder = -80;
  S.skyRoot.add(S.sun);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(20, 18, 14), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true }));
  core.scale.setScalar(5e4); core.position.copy(S.sun.position); core.renderOrder = -79; S.skyRoot.add(core);
  // estrellas y rayos tipo lente
  const fl = radialTex(128, [[0, 'rgba(255,255,255,0.9)'], [0.3, 'rgba(255,220,160,0.2)'], [1, 'rgba(255,200,100,0)']]);
  S.flares = [];
  [0.35, 0.6, -0.4, 1.1].forEach((k, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fl, color: new THREE.Color(1.2, 0.8 + i * 0.1, 0.6 + i * 0.15), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.0 }));
    s.renderOrder = -70; s.userData.k = k; s.userData.base = 3e4 * (0.6 + i * 0.4); S.scene.add(s); S.flares.push(s);
  });
};

// ---------- polvo espacial para sensación de velocidad ----------
S.buildDust = function () {
  const N = 900; const pos = new Float32Array(N * 6);
  S.dustBase = []; for (let i = 0; i < N; i++) S.dustBase.push(new THREE.Vector3((Math.random() - .5) * 2600, (Math.random() - .5) * 2600, (Math.random() - .5) * 2600));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.dust = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(0.7, 0.8, 1.0), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  S.dust.frustumCulled = false; S.dust.renderOrder = 5; S.scene.add(S.dust);
};
S.updateDust = function (camPos, vel, dt) {
  const a = S.dust.geometry.attributes.position.array, L = 2600, hl = L / 2;
  const sp = vel.length(); const streak = clamp(sp * 0.012, 0.15, 90);
  for (let i = 0; i < S.dustBase.length; i++) {
    const b = S.dustBase[i];
    let x = b.x - camPos.x, y = b.y - camPos.y, z = b.z - camPos.z;
    x = ((x % L) + L + hl) % L - hl; y = ((y % L) + L + hl) % L - hl; z = ((z % L) + L + hl) % L - hl;
    const k = i * 6; a[k] = camPos.x + x; a[k + 1] = camPos.y + y; a[k + 2] = camPos.z + z;
    const vl = sp > 1 ? streak / sp : 0.02;
    a[k + 3] = a[k] - vel.x * vl; a[k + 4] = a[k + 1] - vel.y * vl; a[k + 5] = a[k + 2] - vel.z * vl;
  }
  S.dust.geometry.attributes.position.needsUpdate = true;
  S.dust.material.opacity = clamp(sp / 80, 0.04, 0.6);
};

// ---------- planetas ----------
const planetVS = `
varying vec3 vObj; varying vec3 vWN; varying vec3 vWP;
void main(){ vObj=normalize(position); vWN=normalize(mat3(modelMatrix)*normal); vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`;
const planetFS = GLSL_NOISE + `
varying vec3 vObj; varying vec3 vWN; varying vec3 vWP;
uniform vec3 uA,uB,uC,uSun,uAtmos; uniform float uTime,uSeed,uSea,uGas,uIce,uLava,uMetal,uTidal,uMirror,uLit,uDark,uAtm;
void main(){
  vec3 n=normalize(vObj); float lat=n.y; vec3 sd=normalize(uSun);
  vec3 sp=n*2.2+vec3(uSeed*7.1,uSeed*3.3,uSeed*1.9);
  float h=fbm(sp);
  vec3 col; float spec=0.; vec3 emis=vec3(0.); float oceanMask=0.;
  if(uGas>.5){
    float turb=fbm(vec3(n.x*5.,lat*16.,n.z*5.)+uSeed*3.+uTime*.004);
    float band=sin(lat*13.+turb*2.6+uSeed*6.);
    col=mix(uA,uB,smoothstep(-.7,.7,band)); col=mix(col,uC,smoothstep(.35,1.,turb)*.65);
    float storm=smoothstep(.22,.0,length(vec2(n.x*1.6-.3,lat+.28)))*step(0.,n.z); col=mix(col,uC*1.1,storm*.7);
  } else if(uSea>.5){
    float coast=.1;
    float land=smoothstep(coast-.02,coast+.03,h);
    oceanMask=1.-land;
    vec3 ocean=mix(uA*.55,uA,smoothstep(-.5,coast,h)); ocean=mix(ocean,uA*1.9+uB*.25,smoothstep(coast-.14,coast,h)*.6);
    vec3 landc=mix(uB,uC,smoothstep(coast,.65,h)); landc*=.8+.4*fbm3(sp*5.);
    col=mix(ocean,landc,land);
  } else {
    float d1=fbm3(sp*3.2);
    col=mix(uA,uB,smoothstep(-.35,.5,h)); col=mix(col,uC,smoothstep(.35,.8,h)); col*=.82+.36*d1;
    if(uLava>.5){ float rg=1.-abs(snoise(sp*2.6+3.)); float cr=pow(smoothstep(.82,1.,rg),2.)*(.5+.5*smoothstep(-.1,.4,h)); emis+=uC*cr*3.2; col=mix(col,uA*.4,.2); }
    if(uMetal>.5){ float gx=abs(fract(atan(n.z,n.x)*14.)-.5), gy=abs(fract(lat*22.)-.5); float ln=smoothstep(.46,.5,max(gx,gy)); col=mix(col,vec3(.07,.06,.07),.5); emis+=uC*ln*.65*smoothstep(-.1,.4,h); }
    if(uMirror>.5){ col=mix(uA,uC,.55+.4*smoothstep(-.2,.6,h)); spec=1.; oceanMask=.6; }
  }
  if(uIce>.5){ float cap=smoothstep(.62,.8,abs(lat)+h*.12); col=mix(col,vec3(.95,.97,1.),cap); }
  float sunDot=dot(normalize(vWN),sd);
  if(uTidal>.5){ float t=smoothstep(-.12,.3,sunDot); vec3 hot=mix(uC*.9,vec3(1.,.55,.2),.4)*(.8+.4*h); vec3 cold=mix(uA,vec3(.7,.85,1.),.6)*(.9+.3*h); col=mix(cold,hot,t); }
  if(uDark>.5){ col*=.5; }
  vec3 N=normalize(vWN); vec3 V=normalize(cameraPosition-vWP);
  float diff=smoothstep(-.08,.28,sunDot);
  float amb=.07+uLit*.5;
  vec3 lit=col*(diff*1.45+amb);
  lit+=(col*.5+uAtmos*.5)*(1.-diff)*.05*(.5+.5*h);
  if(uLit>.5||uDark>.5){ float bio=smoothstep(.15,.75,fbm3(sp*3.5+9.))*(.5+.5*snoise(sp*9.+uTime*.1)); emis+=uC*bio*(uLit>.5?1.4:.35); }
  float fres=pow(1.-max(dot(N,V),0.),3.2);
  float atmLit=.12+.88*smoothstep(-.35,.45,sunDot);
  lit+=uAtmos*fres*atmLit*uAtm*1.7;
  if(oceanMask>0.01||spec>.5){ vec3 Rr=reflect(-sd,N); float sp2=pow(max(dot(Rr,V),0.),spec>.5?120.:55.); lit+=vec3(1.,.95,.85)*sp2*oceanMask*diff*(spec>.5?3.5:1.8); }
  lit+=emis*(1.-diff*.4);
  gl_FragColor=vec4(lit,1.);
}`;
const cloudFS = GLSL_NOISE + `
varying vec3 vObj; varying vec3 vWN; varying vec3 vWP; uniform vec3 uSun,uTint; uniform float uTime,uSeed,uAmt;
void main(){
  vec3 n=normalize(vObj); vec3 p=n*3.+vec3(uSeed*5.,uSeed*2.,uSeed*9.);
  float w=fbm3(p*1.7+uTime*.003)*.8; float c=fbm(p+w+vec3(uTime*.004,0.,0.));
  float a=smoothstep(.12-uAmt*.45,.55-uAmt*.4,c);
  float sd=dot(normalize(vWN),normalize(uSun)); float diff=smoothstep(-.12,.3,sd);
  vec3 V=normalize(cameraPosition-vWP);
  gl_FragColor=vec4(uTint*(diff*1.25+.06),a*.93*(.6+.4*diff+.0));
}`;
const atmFS = `
varying vec3 vWN; varying vec3 vWP; uniform vec3 uColor,uSun; uniform float uK;
void main(){ vec3 N=normalize(vWN); vec3 V=normalize(cameraPosition-vWP); float rim=1.-abs(dot(N,V)); float i=pow(rim,uK); float sd=dot(N,normalize(uSun)); float lit=.1+.9*smoothstep(-.5,.5,sd); gl_FragColor=vec4(uColor*i*lit*2.4,i*lit); }`;

S.makePlanetMesh = function (p, R, seedOffs) {
  const v = p.view, g = new THREE.Group();
  const flag = x => x ? 1 : 0;
  const mat = new THREE.ShaderMaterial({
    vertexShader: planetVS, fragmentShader: planetFS,
    uniforms: {
      uA: { value: C(v.a) }, uB: { value: C(v.b) }, uC: { value: C(v.c) }, uSun: S.sunDirU, uAtmos: { value: C(v.atmos) },
      uTime: { value: 0 }, uSeed: { value: ((hashStr(p.id) % 1000) / 1000 + (seedOffs || 0)) }, uSea: { value: flag(v.sea) }, uGas: { value: flag(v.gas) },
      uIce: { value: flag(v.ice) }, uLava: { value: flag(v.lava) }, uMetal: { value: flag(v.metal) }, uTidal: { value: flag(v.tidal) },
      uMirror: { value: flag(v.mirror) }, uLit: { value: flag(v.lit) }, uDark: { value: flag(v.dark) }, uAtm: { value: v.dark ? 0.25 : 1 }
    }
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), mat); g.add(body);
  let cloud = null;
  if (v.cloud > 0.02) {
    const cm = new THREE.ShaderMaterial({ vertexShader: planetVS, fragmentShader: cloudFS, transparent: true, depthWrite: false,
      uniforms: { uSun: S.sunDirU, uTint: { value: C(v.gas ? v.b : '#ffffff').multiplyScalar(v.gas ? 0.35 : 1) }, uTime: { value: 0 }, uSeed: { value: mat.uniforms.uSeed.value + 0.31 }, uAmt: { value: v.cloud } } });
    if (!v.gas) { cloud = new THREE.Mesh(new THREE.SphereGeometry(R * 1.008, 64, 48), cm); g.add(cloud); }
  }
  const am = new THREE.ShaderMaterial({ vertexShader: planetVS.replace('vObj=normalize(position);', 'vObj=normalize(position);'), fragmentShader: atmFS, transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: C(v.atmos) }, uSun: S.sunDirU, uK: { value: v.dark ? 5 : 3.2 } } });
  if (!v.dark || v.bh) g.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.075, 64, 48), am));
  g.userData = { body, cloud, mat };
  return g;
};

S.buildPlanets = function () {
  S.planets = [];
  PLANETS.forEach(p => S.addPlanet(p));
};
S.addPlanet = function (p) {
  {
    const grp = new THREE.Group(); grp.position.copy(p.pos);
    const m = S.makePlanetMesh(p, p.R); grp.add(m);
    grp.rotation.z = (hash2(hashStr(p.id), 4, 1) - 0.5) * 0.5; grp.userData.spin = 0.0006 + hash2(hashStr(p.id), 8, 2) * 0.0008;
    S.scene.add(grp); p.obj = grp; p.meshes = m.userData;
    if (p.cfg.rings || p.view.rings) S.addRings(p, grp);
    if (p.cfg.twin || p.view.twin) {
      const twin = S.makePlanetMesh({ id: 'gemB', view: { a: '#a8682a', b: '#d89a4a', c: '#ffe0a0', cloud: 0.4, atmos: '#ffc080', sea: false } }, p.R * 1.2, 0.2);
      twin.position.copy(p.twinOffset); S.scene.add(twin); twin.position.add(p.pos);
      p.twinObj = twin; p.twinR = p.R * 1.2; p.twinPos = twin.position.clone();
    }
    if (p.cfg.blackhole) S.addBlackHole(p);
    S.planets.push(p);
  }
};
// retira un planeta de la escena (explosión cósmica o edición)
S.removePlanet = function (p) {
  const rm = o => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) [].concat(c.material).forEach(m => m.dispose()); }); };
  rm(p.obj); rm(p.twinObj); p.obj = p.twinObj = null; const i = S.planets.indexOf(p); if (i >= 0) S.planets.splice(i, 1);
};
S.addRings = function (p, grp) {
  const inner = p.R * 1.5, outer = p.R * 2.9;
  const tex = canvasTex(1024, 4, (g, w, h) => {
    const r = mulberry32(5);
    for (let x = 0; x < w; x++) {
      const t = x / w; let a = 0.25 + 0.5 * Math.abs(Math.sin(t * 40 + r() * 0.3)) * (0.5 + r() * 0.5);
      if (t > 0.42 && t < 0.5) a *= 0.05; if (t > 0.78 && t < 0.8) a *= 0.1;
      const c = 150 + r() * 70; g.fillStyle = `rgba(${c},${c * 0.88},${c * 0.7},${a})`; g.fillRect(x, 0, 1, h);
    }
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  const geo = new THREE.RingGeometry(inner, outer, 160, 1);
  const pos = geo.attributes.position, uv = geo.attributes.uv; // uv radial
  for (let i = 0; i < pos.count; i++) { const rr = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (rr - inner) / (outer - inner), 0.5); }
  const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, depthWrite: false, color: new THREE.Color(1.7, 1.5, 1.3) }));
  ring.rotation.x = Math.PI / 2 - 0.28; grp.add(ring); p.ring = ring;
};
S.makeBlackHole = function (R, inten) {  inten = inten || 5;
  const g = new THREE.Group(); const k = R / 3200;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })));
  const diskMat = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uK: { value: k }, uI: { value: inten } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: GLSL_NOISE + `varying vec2 vP; uniform float uTime,uK,uI;
      void main(){ float r=length(vP)/uK; float t=smoothstep(3300.,3600.,r)*smoothstep(15000.,7000.,r);
        float a=atan(vP.y,vP.x); float sw=fbm3(vec3(cos(a+uTime*.25/(r*.0003))*r*.0004,sin(a+uTime*.25/(r*.0003))*r*.0004,r*.0009));
        vec3 hot=mix(vec3(1.,.35,.05),vec3(1.,.9,.6),smoothstep(12000.,3600.,r));
        float dopp=.65+.5*sin(a-.6);
        gl_FragColor=vec4(hot*t*(.9+sw*1.4)*dopp*uI,t); }` });
  const disk = new THREE.Mesh(new THREE.RingGeometry(R * 1.02, 15000 * k, 128, 1), diskMat()); disk.rotation.x = Math.PI / 2 - 0.22; g.add(disk);
  const halo = new THREE.Mesh(new THREE.RingGeometry(R * 1.0, R * 1.5, 128, 1), diskMat()); g.add(halo);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(256, [[0, 'rgba(255,200,120,0)'], [0.34, 'rgba(255,170,80,0.0)'], [0.4, 'rgba(255,210,150,0.85)'], [0.46, 'rgba(255,150,60,0.25)'], [1, 'rgba(255,100,20,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, color: new THREE.Color(2.5, 1.8, 1.2) }));
  gl.scale.setScalar(R * 6); g.add(gl);
  return { group: g, mats: [disk.material, halo.material], disk, halo, glow: gl };
};
S.addBlackHole = function (p) {
  const pos = p.pos.clone().add(p.bhOffset), R = 3200, bh = S.makeBlackHole(R);
  bh.group.position.copy(pos); S.scene.add(bh.group); S.bh = { obj: bh.group, pos, R, mats: bh.mats };
};
// ---------- actualización ----------
S.update = function (dt, camPos, vel) {
  S.time += dt;
  S.skyRoot.position.copy(camPos);
  S.skyMat.uniforms.uTime.value = S.time; S.starMat.uniforms.uTime.value = S.time;
  S.updateDust(camPos, vel || new THREE.Vector3(), dt);
  for (const p of S.planets) {
    const d2 = p.pos.distanceToSquared(camPos); p.dist = Math.sqrt(d2);
    p.obj.visible = p.dist < 2.2e6;
    if (!p.obj.visible) continue;
    p.obj.rotation.y += p.obj.userData.spin * dt;
    p.meshes.mat.uniforms.uTime.value = S.time;
    if (p.meshes.cloud) p.meshes.cloud.material.uniforms.uTime.value = S.time;
  }
  if (S.bh) S.bh.mats.forEach(m => m.uniforms.uTime.value = S.time);
  // destellos de lente
  const camDir = new THREE.Vector3(); S.cam.getWorldDirection(camDir);
  const dot = camDir.dot(SUN_DIR);
  S.flares.forEach(f => {
    const k = f.userData.k;
    f.position.copy(camDir).multiplyScalar(1 - k).addScaledVector(SUN_DIR, k).normalize().multiplyScalar(1e5).add(camPos);
    f.material.opacity = clamp((dot - 0.9) * 6, 0, 0.45); f.scale.setScalar(f.userData.base * 0.12);
  });
};
S.nearestPlanet = function (pos) {
  let best = null, bd = 1e12;
  for (const p of PLANETS) { const d = p.pos.distanceTo(pos) - p.R; if (d < bd) { bd = d; best = p; } }
  if (!best) return { p: { name: 'NADA (Ephtor lo destruyó todo)', R: 0, pos: new THREE.Vector3() }, d: 1e9 };
  return { p: best, d: bd };
};



