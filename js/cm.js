/* ============================================================
   NINPHADORAH — cm.js
   Batch: fusiona miles de piezas en unas pocas mallas (UV triplanares,
   color por vértice). Lo usan la nave del Consejo, su interior y las bases.
   ============================================================ */
'use strict';

G.cm = (function () {
  const CM = {};
  const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const cc = {};
  CM.col = function (c) { if (c && c.isColor) return c; return cc[c] || (cc[c] = C(c)); };
  CM.mat = function (x, y, z, sx, sy, sz, ry, rx, rz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e);
    return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
  };
  const GC = {};
  CM.geo = function (key, fn) { return GC[key] || (GC[key] = fn()); };
  const gBox = () => CM.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const hash01 = i => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };

  class Batch {
    constructor() { this.it = {}; this.n = 0; }
    add(b, geo, m, color, k, j) { (this.it[b] || (this.it[b] = [])).push({ g: geo, m, c: CM.col(color), k: k == null ? 1 : k, j: j == null ? 0.05 : j, r: this.n++ }); return this; }
    box(b, x, y, z, w, h, d, color, o) { o = o || {}; return this.add(b, gBox(), CM.mat(x, y, z, w, h, d, o.ry, o.rx, o.rz), color, o.k, o.j); }
    cyl(b, x, y, z, rt, rb, h, seg, color, o) {
      o = o || {};
      return this.add(b, CM.geo('cyl' + rt + '_' + rb + '_' + seg, () => new THREE.CylinderGeometry(rt, rb, 1, seg, 1)), CM.mat(x, y, z, o.sx, h, o.sz, o.ry, o.rx, o.rz), color, o.k, o.j);
    }
    cone(b, x, y, z, r, h, seg, color, o) { return this.cyl(b, x, y, z, 0.001, r, h, seg, color, o); }
    sph(b, x, y, z, r, color, o) {
      o = o || {}; const w = o.w || 10, h = o.h || 7;
      return this.add(b, CM.geo('sph' + w + '_' + h, () => new THREE.SphereGeometry(1, w, h)), CM.mat(x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), o.ry, o.rx, o.rz), color, o.k, o.j);
    }
    dome(b, x, y, z, r, color, o) {
      o = o || {}; const w = o.w || 24, h = o.h || 10;
      return this.add(b, CM.geo('dome' + w + '_' + h, () => new THREE.SphereGeometry(1, w, h, 0, TAU, 0, Math.PI / 2)), CM.mat(x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), o.ry, o.rx, o.rz), color, o.k, o.j);
    }
    tor(b, x, y, z, R, t, color, o) {
      o = o || {};
      return this.add(b, CM.geo('tor' + R + '_' + t + '_' + (o.a || 8) + '_' + (o.s || 32), () => new THREE.TorusGeometry(R, t, o.a || 8, o.s || 32)), CM.mat(x, y, z, 1, 1, 1, o.ry, o.rx, o.rz), color, o.k, o.j);
    }
    build(mats, uvs) {
      const grp = new THREE.Group(); const P = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const b in this.it) {
        const list = this.it[b]; let vc = 0, ic = 0;
        for (const e of list) { vc += e.g.attributes.position.count; ic += e.g.index ? e.g.index.count : e.g.attributes.position.count; }
        const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), uv = new Float32Array(vc * 2), idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
        const us = 1 / ((uvs && uvs[b]) || 4); let vo = 0, io = 0;
        for (const e of list) {
          const g = e.g, pa = g.attributes.position, na = g.attributes.normal; nm.getNormalMatrix(e.m);
          const k = e.k * (1 + (hash01(e.r) - 0.5) * 2 * e.j);
          for (let i = 0; i < pa.count; i++) {
            P.fromBufferAttribute(pa, i).applyMatrix4(e.m); N.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
            const o = (vo + i) * 3; pos[o] = P.x; pos[o + 1] = P.y; pos[o + 2] = P.z; nor[o] = N.x; nor[o + 1] = N.y; nor[o + 2] = N.z;
            col[o] = e.c.r * k; col[o + 1] = e.c.g * k; col[o + 2] = e.c.b * k;
            const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z); let u, v;
            if (ay >= ax && ay >= az) { u = P.x; v = P.z; } else if (ax >= az) { u = P.z; v = P.y; } else { u = P.x; v = P.y; }
            uv[(vo + i) * 2] = u * us; uv[(vo + i) * 2 + 1] = v * us;
          }
          if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) idx[io + i] = vo + i;
          vo += pa.count; io += g.index ? g.index.count : pa.count;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
        const mesh = new THREE.Mesh(geo, mats[b] || mats.hull); mesh.userData.bucket = b; grp.add(mesh);
      }
      return grp;
    }
  }
  CM.Batch = Batch;
  CM.hash01 = hash01;
  return CM;
})();
