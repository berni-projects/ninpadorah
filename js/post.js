/* ============================================================
   NINPHADORAH — post.js
   Renderer HDR + postprocesado cinematográfico
   (bloom, aberración cromática, gradación ACES, viñeta, grano,
    glitch, warp de hiper-viaje, sueño, daño)
   ============================================================ */
'use strict';

class LayerPass extends THREE.Pass {
  constructor() { super(); this.needsSwap = false; this.scene = null; this.camera = null; this.clearAll = false; this.clearDepthFirst = true; }
  render(renderer, writeBuffer, readBuffer) {
    if (!this.scene || !this.camera) return;
    renderer.setRenderTarget(readBuffer);
    const old = renderer.autoClear; renderer.autoClear = false;
    if (this.clearAll) renderer.clear(true, true, true); else if (this.clearDepthFirst) renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = old;
  }
}

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 }, aberr: { value: 0.0012 }, grain: { value: 0.035 }, vig: { value: 0.42 },
    glitch: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, warp: { value: 0 }, dream: { value: 0 },
    exposure: { value: 1.0 }, damage: { value: 0 }, sat: { value: 1.08 }, tint: { value: new THREE.Vector3(1, 1, 1) },
    scan: { value: 0 }, aspect: { value: 1 }, contrast: { value: 1.06 }, blur: { value: 0 },
    retro: { value: 0 }, kind: { value: 0 }, res: { value: new THREE.Vector2(1920, 1080) }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `
  uniform sampler2D tDiffuse; uniform float time,aberr,grain,vig,glitch,warp,dream,exposure,damage,sat,scan,aspect,contrast,blur,retro,kind; uniform vec2 res;
  uniform vec4 flash; uniform vec3 tint; varying vec2 vUv;
  float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  float h21(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
  vec3 tap(vec2 uv,vec2 ab){ return vec3(texture2D(tDiffuse,uv+ab).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-ab).b); }
  void main(){
    vec2 uv=vUv; vec2 c=uv-.5;
    if(dream>0.){ uv+= dream*0.012*vec2(sin(uv.y*18.+time*1.7),cos(uv.x*15.+time*1.3)); }
    if(glitch>0.){
      vec2 blk=floor(uv*vec2(10.,32.)); float t=floor(time*14.);
      float r=h21(blk+t);
      if(r<glitch*.30) uv.x+=(h21(blk+t+7.)-.5)*.22*glitch;
      if(h11(t*1.7)<glitch*.25 && abs(uv.y-h11(t))<.03) uv.x+=.06*glitch;
    }
    float ab=(aberr+length(c)*aberr*2.)*(1.-retro*.7*(1.-kind))+glitch*.012+damage*.004;   // ópticas de los 60: sin aberración
    vec2 abv=normalize(c+1e-5)*ab;
    vec3 col;
    if(warp>0.){
      col=vec3(0.); float tot=0.;
      for(int i=0;i<12;i++){ float f=float(i)/11.; float w=1.-f*.6; vec2 u=uv-c*f*warp*.55; col+=tap(u,abv*(1.+warp*3.))*w; tot+=w; }
      col/=tot; col*=1.+warp*1.2;
    } else if(blur>0.){
      col=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.785; col+=tap(uv+vec2(cos(a),sin(a))*blur*.004,abv); } col/=8.;
    } else col=tap(uv,abv);
    col*=exposure*tint;
    col=aces(col);
    float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,sat);
    col=(col-.5)*contrast+.5;
    if(retro>0.&&kind>.5){
      // años 80: sombras índigo-magenta, luces de atardecer, halo de neón, líneas de barrido y máscara de fósforo
      float lr=dot(col,vec3(.299,.587,.114));
      vec3 shT=vec3(.74,.80,1.24), hiT=vec3(1.12,1.0,.84);
      col*=mix(vec3(1.),mix(shT,hiT,smoothstep(.10,.80,lr)),retro*.9);
      col=mix(vec3(lr),col,1.+retro*.05);
      col+=vec3(.020,.004,.034)*retro*(1.-smoothstep(0.,.45,lr));
      float ed=smoothstep(.30,.78,abs(c.x)*1.6);
      col+=mix(vec3(.30,.04,.26),vec3(.02,.20,.30),step(0.,c.x))*ed*ed*retro*.16;
      col*=1.-retro*.045*(.5+.5*sin(gl_FragCoord.y*3.14159));
      float ph=mod(floor(gl_FragCoord.x),3.);
      col*=1.+retro*.018*vec3(ph<1.?1.:-.5,ph<2.&&ph>=1.?1.:-.5,ph>=2.?1.:-.5);
    } else if(retro>0.){
      // película Technicolor años 60: sombras turquesa, luces crema-naranja, colores de «transferencia de tinte»
      float lr=dot(col,vec3(.299,.587,.114));
      vec3 shT=vec3(.84,1.05,1.06), hiT=vec3(1.12,1.03,.82);
      col*=mix(vec3(1.),mix(shT,hiT,smoothstep(.08,.75,lr)),retro*.9);
      col=mix(vec3(lr),col,1.+retro*.17);                         // saturación vibrante
      col.r+=max(col.r-max(col.g,col.b),0.)*retro*.10;            // rojos y naranjas «atómicos»
      col.g+=max(min(col.g,col.b)-col.r,0.)*retro*.10;            // turquesas
      col=col*(1.-.07*retro)+vec3(.013,.012,.008)*retro;          // negros velados de copia en celuloide
      col*=mix(vec3(1.),vec3(1.03,1.0,.94),retro);                // tono de papel / luz de proyector
    }
    float vg=smoothstep(.95,.25,length(c*vec2(aspect*.8,1.)));
    col*=mix(1.,vg,vig+retro*.14*(1.-kind));
    if(scan>0.){ col*=1.-scan*.18*(.5+.5*sin(vUv.y*900.+time*8.)); col.g+=scan*.02*h21(vUv*vec2(1.,900.)+time); }
    col+=vec3(damage*.5*smoothstep(.2,.9,length(c)),0.,0.)*damage;
    col=pow(max(col,0.),vec3(1./2.2));
    col=mix(col,flash.rgb,flash.a);
    float g=h21(vUv*vec2(1920.,1080.)+fract(time)*100.)-.5;
    col+=g*grain*(1.+retro*.8*(1.-kind)); col+=(h21(vUv*931.+7.)-.5)/255.;
    gl_FragColor=vec4(col,1.);
  }`
};

// Sanea píxeles NaN/Inf (HDR half-float): el bloom los expandía como un bloque negro sobre toda la imagen
const CleanShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `
  uniform sampler2D tDiffuse; varying vec2 vUv;
  float fix(float v){ return (v<64.)?max(v,0.):((v>=64.)?64.:0.); }
  void main(){ vec4 c=texture2D(tDiffuse,vUv); gl_FragColor=vec4(fix(c.r),fix(c.g),fix(c.b),1.); }`
};

const P = G.post = {};
P.init = function (container) {
  const r = P.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  r.setSize(window.innerWidth, window.innerHeight);
  r.outputEncoding = THREE.LinearEncoding;
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(0x000000, 1);
  r.autoClear = false;
  container.appendChild(r.domElement);
  r.domElement.id = 'gl';
  const w = window.innerWidth * r.getPixelRatio(), h = window.innerHeight * r.getPixelRatio();
  let rt;
  try { rt = new THREE.WebGLMultisampleRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.samples = 4; }
  catch (e) { rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); }
  const comp = P.composer = new THREE.EffectComposer(r, rt);
  P.base = new LayerPass(); P.base.clearAll = true;
  P.ship = new LayerPass();
  P.fp = new LayerPass();
  P.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.65, 0.88);
  P.final = new THREE.ShaderPass(FinalShader);
  P.clean = new THREE.ShaderPass(CleanShader);
  P.u = P.final.uniforms;
  comp.addPass(P.base); comp.addPass(P.ship); comp.addPass(P.fp); comp.addPass(P.clean); comp.addPass(P.bloom); comp.addPass(P.final);
  comp.setPixelRatio ? comp.setPixelRatio(r.getPixelRatio()) : 0;
  comp.setSize(window.innerWidth, window.innerHeight);
  P.u.aspect.value = window.innerWidth / window.innerHeight;
  P.u.res.value.set(w, h);
  P.setRetro(G.settings && G.settings.retro != null ? G.settings.retro : 0.8);
  window.addEventListener('resize', P.resize);
};
P.resize = function () {
  const w = window.innerWidth, h = window.innerHeight;
  P.renderer.setSize(w, h); P.composer.setSize(w, h); P.u.aspect.value = w / h;
  P.u.res.value.set(w * P.renderer.getPixelRatio(), h * P.renderer.getPixelRatio());
  if (G.onResize) G.onResize(w, h);
};
// Intensidad del estilo retrofuturista (0 = apagado · 1 = máximo)
P.setRetro = function (v) { P.retro = Math.max(0, Math.min(1, +v || 0)); P.u.retro.value = P.retro; };
// Resolución dinámica: sube la nitidez si sobra rendimiento y la baja si la imagen se entrecorta.
// Se desactiva al grabar el tráiler (hash con "trailer") para no alterar su calidad fija.
P.dynRes = { on: !/trailer|norender|dbg/.test(location.hash), t: 0, n: 0, slow: 0, cool: 0, min: 0.75, max: 1.5, ratio: 0 };
P.updateRes = function (dt) {
  const D = P.dynRes; if (!D.on || document.hidden || dt > 0.25) return;
  if (!D.ratio) D.ratio = P.renderer.getPixelRatio(), D.max = Math.min(2, Math.max(1.5, (window.devicePixelRatio || 1) * 1.35));
  D.t += dt; D.n++; if (dt > 0.026) D.slow++;
  if (D.cool > 0) D.cool -= dt;
  if (D.n < 90) return;
  const avg = D.t / D.n, slowFrac = D.slow / D.n; D.t = 0; D.n = 0; D.slow = 0;
  if (D.cool > 0) return;
  let r = D.ratio;
  if (slowFrac > 0.35 && r > D.min) r = Math.max(D.min, r - 0.25);
  else if (avg < 0.0145 && slowFrac < 0.03 && r < D.max) r = Math.min(D.max, r + 0.125);
  if (Math.abs(r - D.ratio) < 0.01) return;
  D.ratio = r; D.cool = 4;
  P.renderer.setPixelRatio(r); P.composer.setPixelRatio && P.composer.setPixelRatio(r); P.resize();
};
// Calidad gráfica: 0 mínima · 1 baja · 2 media · 3 alta · 4 ultra (bajarla mejora la fluidez)
P.QUALITY = [
  { name: 'MÍNIMA', cap: 0.6, floor: 0.5, msaa: 0, shadows: false, bloom: false, view: 3 },
  { name: 'BAJA', cap: 0.85, floor: 0.6, msaa: 0, shadows: false, bloom: false, view: 3 },
  { name: 'MEDIA', cap: 1.0, floor: 0.7, msaa: 2, shadows: true, bloom: true, view: 4 },
  { name: 'ALTA', cap: 1.5, floor: 0.75, msaa: 4, shadows: true, bloom: true, view: 5 },
  { name: 'ULTRA', cap: 2.0, floor: 1.0, msaa: 4, shadows: true, bloom: true, view: 8 }
];
P.setQuality = function (q, bloomWanted) {
  const Q = P.QUALITY[Math.max(0, Math.min(4, q | 0))], D = P.dynRes, dpr = window.devicePixelRatio || 1;
  P.q = Q; D.min = Math.min(Q.floor, Q.cap); D.max = Q.cap; D.ratio = Math.min(Q.cap, Math.max(D.min, Math.min(dpr, Q.cap)));
  P.renderer.setPixelRatio(D.ratio); P.composer.setPixelRatio && P.composer.setPixelRatio(D.ratio); D.cool = 4; D.t = D.n = D.slow = 0;
  if (P.renderer.shadowMap.enabled !== Q.shadows) {
    P.renderer.shadowMap.enabled = Q.shadows;
    [P.base, P.ship, P.fp].forEach(p => p.scene && p.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }));
  }
  [P.composer.renderTarget1, P.composer.renderTarget2].forEach(t => { if (t && t.samples !== Q.msaa) { t.samples = Q.msaa; t.dispose(); } });
  P.bloom.enabled = Q.bloom && bloomWanted !== false;
  P.resize();
  return Q;
};
P.setScenes = function (opt) {
  if ('base' in opt) { P.base.scene = opt.base; P.base.camera = opt.baseCam; }
  if ('ship' in opt) { P.ship.scene = opt.ship; P.ship.camera = opt.shipCam; }
  if ('fp' in opt) { P.fp.scene = opt.fp; P.fp.camera = opt.fpCam; }
};
P.render = function (dt) {
  P.u.time.value += dt; P.updateRes(dt);
  // el estilo retro realza un poco el resplandor (bloom) sin alterar los valores de cada mundo
  const bs = P.bloom.strength, rt = P.retro || 0; if (rt > 0) P.bloom.strength = bs * (1 + 0.28 * rt);
  P.composer.render(dt);
  P.bloom.strength = bs;
};
// flash de pantalla (transiciones)
P.flashColor = function (r, g, b, a) { P.u.flash.value.set(r, g, b, a); };
