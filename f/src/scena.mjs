// Wariant F — jedna scena 3D budowy domu sterowana postępem 0–1.
// Każdy element ma swój czas pojawienia się; stan sceny jest czystą funkcją postępu,
// więc przewijanie w dół i w górę daje dokładnie te same klatki (odwracalna oś czasu).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeHouse, wallPoint, subtract, DEG } from './dom.mjs';
import * as TX from './tekstury.mjs';
import { cameraAt } from './kamera.mjs';

import { landscapeMaps, woodland, grove, grassClump, siteSoil } from './krajobraz.mjs';

export const PHASES = [0, 0.10, 0.22, 0.38, 0.52, 0.64, 0.76, 0.88, 1.0];

const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = v => v * v * (3 - 2 * v);
const seg = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
const easeOut = v => 1 - Math.pow(1 - v, 3);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------------------------------------------------------- odsłanianie instancji */
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
class Reveal {
  constructor(geo, mat, items, { cast = true, receive = true, name = '' } = {}) {
    this.items = items.sort((a, b) => a.t0 - b.t0);
    this.t0s = Float32Array.from(this.items.map(i => i.t0));
    this.maxD = Math.max(0.0001, ...this.items.map(i => i.d || 0));
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, this.items.length));
    this.mesh.name = name;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = cast; this.mesh.receiveShadow = receive;
    this.mesh.frustumCulled = false;
    this.items.forEach((it, i) => { if (it.color) this.mesh.setColorAt(i, it.color); });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.count = 0; this.prev = -1;
  }
  upper(p) { let lo = 0, hi = this.t0s.length; while (lo < hi) { const m = (lo + hi) >> 1; if (this.t0s[m] <= p) lo = m + 1; else hi = m; } return lo; }
  update(p) {
    const count = this.items.length ? this.upper(p) : 0;
    const from = this.prev < 0 ? 0 : this.upper(Math.min(this.prev, p) - this.maxD - 1e-6);
    for (let i = from; i < count; i++) {
      const it = this.items[i];
      const e = it.d ? easeOut(clamp01((p - it.t0) / it.d)) : 1;
      _p.copy(it.pos); _q.copy(it.quat); _s.copy(it.scale);
      switch (it.mode) {
        case 'drop': _p.y += (1 - e) * (it.amp ?? 0.6); break;
        case 'growY': _s.y *= Math.max(e, 1e-4); _p.y -= (1 - e) * it.scale.y / 2; break;
        case 'growX': _s.x *= Math.max(e, 1e-4); _p.x -= (1 - e) * it.scale.x / 2; break;
        case 'slide': _p.addScaledVector(it.dir, 1 - e); break;
        case 'scale': _s.multiplyScalar(Math.max(e, 1e-4)); break;
        default: break;
      }
      _m.compose(_p, _q, _s); this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.count = count;
    if (count > from) this.mesh.instanceMatrix.needsUpdate = true;
    this.prev = p;
  }
}
const Q0 = new THREE.Quaternion();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const item = (t0, d, pos, scale, mode = 'drop', extra = {}) => ({ t0, d, pos: Array.isArray(pos) ? V(...pos) : pos, scale: Array.isArray(scale) ? V(...scale) : scale, quat: extra.quat || Q0, mode, ...extra });

/* ---------------------------------------------------------------- niebo */
function makeSky(map) {
  const u = { clouds: { value: map }, sunDir: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){
      vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww;
    }`,
    fragmentShader: `uniform sampler2D clouds; uniform vec3 sunDir; varying vec3 vDir;
    void main() {
      vec3 d=normalize(vDir);
      float az=atan(d.x,d.z);
      float u=fract((az-atan(sunDir.x,sunDir.z))/6.2831853+.66);
      float v=clamp(asin(clamp(d.y,0.,1.))/1.570796,0.004,.998);
      vec3 c=texture2D(clouds,vec2(u,v)).rgb;
      float sun=max(0.,dot(d,sunDir));
      float elevation=smoothstep(.04,.55,d.y);
      float warmth=pow(sun,7.)*(1.-.77*elevation);
      vec3 shade=mix(vec3(.24,.38,.68),vec3(.075,.16,.34),elevation);
      c*=mix(shade,vec3(1.55,1.08,.72),warmth);
      c+=vec3(.012,.024,.044)*(1.-warmth);
      c+=vec3(1.,.57,.20)*(.63*pow(sun,18.)+2.6*pow(sun,180.)+9.*smoothstep(.99968,.99987,sun));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900,32,16),mat);
  // Wypełnij tylko niezasłonięte piksele po obiektach nieprzezroczystych.
  mesh.renderOrder=10; mesh.frustumCulled=false;
  return { mesh,u };
}

/* ================================================================== scena */
export async function createScene(canvas, { tier = 'high' } = {}) {
  const H = makeHouse();
  const hi = tier === 'high', lo = tier === 'low';
  const maps = await landscapeMaps(tier);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lo, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !lo;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 1600);
  const fogColor = new THREE.Color('#6f6c80');
  scene.fog = new THREE.Fog(fogColor, 48, 180);

  const sky = makeSky(maps.sky); scene.add(sky.mesh);

  // światło
  const sun = new THREE.DirectionalLight('#ffd0a0', 3.8);
  sun.castShadow = !lo;
  const sm = hi ? 1536 : 768;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 160 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035;
  sun.target.position.set(0, 2, 0);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#7d8fbf', '#3a2f25', 0.9); scene.add(hemi);
  const SUN_AZ = -158 * DEG;
  const fill = new THREE.DirectionalLight('#ffe3bd', 2.3);
  fill.position.set(14, 8, 12); scene.add(fill);

  // tekstury i materiały
  const tx = {
    block: TX.blockTexture(), concrete: TX.concreteTexture(), plaster: TX.plasterTexture(), eps: TX.epsTexture(),
    wood: TX.woodTexture(), doorWood: TX.woodTexture({ dark: true }), timber: TX.timberTexture(), brick: TX.brickTexture(),
    paving: TX.pavingTexture(), plan: TX.planTexture(H),
  };
  const M = {
    block: new THREE.MeshStandardMaterial({ map: tx.block, roughness: 0.92 }),
    concrete: new THREE.MeshStandardMaterial({ map: tx.concrete, roughness: 0.95, color:'#b6b0a7' }),
    timber: new THREE.MeshStandardMaterial({ map: tx.timber, roughness: 0.82 }),
    membrane: new THREE.MeshStandardMaterial({ color: '#7f8d99', roughness: 0.75 }),
    roof: new THREE.MeshStandardMaterial({ color: '#434c59', metalness: 0.08, roughness: 0.66, bumpMap: tx.concrete, bumpScale: .007 }),
    seam: new THREE.MeshStandardMaterial({ color: '#4b5059', metalness: 0.45, roughness: 0.38 }),
    frame: new THREE.MeshStandardMaterial({ color: '#2a2e35', metalness: 0.25, roughness: 0.45 }),
    glass: new THREE.MeshStandardMaterial({ color: '#c7d7db', metalness: .92, roughness: .065, transparent: true, opacity: .47, depthWrite: false, envMapIntensity: 1.75 }),
    skylight: new THREE.MeshStandardMaterial({ color: '#758897', metalness: .88, roughness: .14, envMapIntensity: 1.4 }),
    doorLeaf: new THREE.MeshStandardMaterial({ map: tx.doorWood, roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.9, roughness: 0.25 }),
    plinth: new THREE.MeshStandardMaterial({ color: '#34373c', roughness: 0.85 }),
    interior: new THREE.MeshStandardMaterial({ color: '#e4c9a6', emissive: '#ffc382', emissiveIntensity: 0, roughness: 1 }),
    floor: new THREE.MeshStandardMaterial({ color: '#9c7048', roughness: 0.7 }),
    paving: new THREE.MeshStandardMaterial({ map: tx.paving, roughness: 0.9 }),
    stake: new THREE.MeshStandardMaterial({ color: '#b48a57', roughness: 0.9 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#2a2d31', emissive: '#ffbe72', emissiveIntensity: 0, roughness: 0.5 }),
  };
  tx.timber.repeat.set(1, 1);

  // ----------------------------------------------------------- teren, las, otoczenie
  const groundGeo = new THREE.CircleGeometry(132, 140).rotateX(-Math.PI/2);
  const pos = groundGeo.attributes.position, uvs=groundGeo.attributes.uv;
  for(let i=0;i<pos.count;i++) uvs.setXY(i,pos.getX(i)/4.2,pos.getZ(i)/4.2);
  const ground = new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({
    map: maps.lawn, normalMap: maps.lawnNormal, normalScale: new THREE.Vector2(.35,.35),
    roughness: 1, color: '#b7b488'
  }));
  ground.receiveShadow=true; ground.name='teren'; scene.add(ground);
  const treeline=woodland(scene,maps); grove(scene,lo);
  const site=new THREE.Group(); scene.add(site);
  const dirt=siteSoil(maps); site.add(dirt);

  // papierowy projekt w pierwszym planie (lekko podwinięte rogi)
  const paperGeo = new THREE.PlaneGeometry(1.19, 0.842, 16, 12);
  { const p = paperGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const cx = Math.max(0, Math.abs(x) - 0.42), cy = Math.max(0, Math.abs(y) - 0.3); p.setZ(i, (cx * cx + cy * cy) * 0.9 + Math.abs(x) * 0.012); } paperGeo.computeVertexNormals(); }
  const paperMat = new THREE.MeshStandardMaterial({ map: tx.plan, roughness: 0.85, transparent: true, side: THREE.DoubleSide });
  const paper = new THREE.Mesh(paperGeo, paperMat);
  paper.rotation.set(-Math.PI / 2, 0, 0.12); paper.position.set(-10.35, 0.065, 8.75); paper.scale.setScalar(1.38); paper.receiveShadow = true; paper.castShadow = true;
  scene.add(paper);
  const paperBase = paper.position.clone();
  // Rolka na krótkiej krawędzi arkusza, z widoczną grubością i pustym środkiem.
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(.055,.058,.842,36,1,true),
    new THREE.MeshStandardMaterial({color:'#e4ddca',side:THREE.DoubleSide,roughness:.92,transparent:true}));
  roll.position.set(-.56,0,.056); paper.add(roll);
  for(const end of [-1,1]) {
    const ring=new THREE.Mesh(new THREE.RingGeometry(.034,.058,36),roll.material);
    ring.rotation.x=Math.PI/2;ring.position.set(-.56,end*.421,.056);paper.add(ring);
  }

  // paliki z sznurkiem wyznaczające narożniki
  const stakes = new THREE.Group(); site.add(stakes);
  {
    const c = [[-7, -5.2], [7, -5.2], [7, 5.2], [-7, 5.2]];
    const sg = new THREE.BoxGeometry(0.07, 0.9, 0.07).translate(0, 0.45, 0);
    for (const [x, z] of c) { const m = new THREE.Mesh(sg, M.stake); m.position.set(x, 0, z); m.castShadow = true; stakes.add(m); }
    const lineMat = new THREE.LineBasicMaterial({ color: '#f4efe2', transparent: true, opacity: 0.85 });
    const pts = [[-6, 0.4, -5.2], [6, 0.4, -5.2], [7, 0.4, -4.25], [7, 0.4, 4.25], [6, 0.4, 5.2], [-6, 0.4, 5.2], [-7, 0.4, 4.25], [-7, 0.4, -4.25]].map(a => V(...a));
    const lg = new THREE.BufferGeometry().setFromPoints([V(-7.6, .4, -4.25), V(7.6, .4, -4.25), V(-7.6, .4, 4.25), V(7.6, .4, 4.25), V(-6, .4, -5.8), V(-6, .4, 5.8), V(6, .4, -5.8), V(6, .4, 5.8)]);
    stakes.add(new THREE.LineSegments(lg, lineMat)); void pts;
  }
  // paleta pustaków i pryzma piasku
  const pallet = new THREE.Group(); site.add(pallet);
  const palletStack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.0).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ map: tx.block, color: '#c8b7a1', roughness: 0.9 }));
  palletStack.position.set(0, 0.14, 0); palletStack.castShadow = palletStack.receiveShadow = true;
  const palletBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 1.05).translate(0, 0.07, 0), M.timber); palletBase.castShadow = true;
  pallet.add(palletBase, palletStack); pallet.position.set(9.2, 0, 3.2); pallet.rotation.y = 0.25;
  const pallet2 = pallet.clone(); pallet2.position.set(9.6, 0, 1.4); pallet2.rotation.y = -0.1; site.add(pallet2);
  const sand = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.0, 18).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#c3a57a', roughness: 1 }));
  sand.position.set(-9.2, 0, -3.2); sand.scale.set(1, 1, 0.8); sand.castShadow = sand.receiveShadow = true; site.add(sand);

  // ----------------------------------------------------------- świetlny obrys (ta sama geometria)
  const edges = [];
  {
    const { X, Z, yE, yR } = H, g = 0.03;
    const fp = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]];
    const per = fp.length;
    fp.forEach((a, i) => { const b = fp[(i + 1) % per]; edges.push({ a: [a[0], g, a[1]], b: [b[0], g, b[1]], t0: 0.088 + i * 0.012, d: 0.016 }); });
    fp.forEach((a, i) => edges.push({ a: [a[0], g, a[1]], b: [a[0], yE, a[1]], t0: 0.128 + i * 0.006, d: 0.03 }));
    fp.forEach((a, i) => { const b = fp[(i + 1) % per]; edges.push({ a: [a[0], yE, a[1]], b: [b[0], yE, b[1]], t0: 0.158 + i * 0.004, d: 0.02 }); });
    for (const sx of [-X, X]) for (const sz of [-Z, Z]) edges.push({ a: [sx, yE, sz], b: [sx, yR, 0], t0: 0.172, d: 0.022 });
    edges.push({ a: [-X, yR, 0], b: [X, yR, 0], t0: 0.19, d: 0.02 });
    let j = 0;
    for (const w of [...H.walls, ...H.gables]) for (const o of w.openings) {
      const out = w.t / 2 + 0.005;
      const P = (u, y) => wallPoint(w, u, H.y0 + y, out);
      const c = [P(o.u0, o.y0), P(o.u1, o.y0), P(o.u1, o.y1), P(o.u0, o.y1)];
      c.forEach((a, i) => edges.push({ a, b: c[(i + 1) % 4], t0: 0.165 + (j % 9) * 0.004, d: 0.014 })); j++;
    }
    const ch = H.chimney, s2 = ch.s / 2;
    const cc = [[ch.x - s2, ch.z - s2], [ch.x + s2, ch.z - s2], [ch.x + s2, ch.z + s2], [ch.x - s2, ch.z + s2]];
    cc.forEach(([x, z], i) => { edges.push({ a: [x, H.roofY(z) + 0.25, z], b: [x, ch.top, z], t0: 0.198, d: 0.016 }); const [x2, z2] = cc[(i + 1) % 4]; edges.push({ a: [x, ch.top, z], b: [x2, ch.top, z2], t0: 0.21, d: 0.01 }); });
  }
  const edgeCore = new THREE.CylinderGeometry(0.017, 0.017, 1, 6, 1, true).translate(0, 0.5, 0);
  const edgeHalo = new THREE.CylinderGeometry(0.075, 0.075, 1, 8, 1, true).translate(0, 0.5, 0);
  const outlineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ceefff'), transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#56bbff'), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  const outline = new THREE.InstancedMesh(edgeCore, outlineMat, edges.length);
  const halo = new THREE.InstancedMesh(edgeHalo, haloMat, edges.length);
  outline.frustumCulled = halo.frustumCulled = false; outline.renderOrder = halo.renderOrder = 5;
  scene.add(outline, halo);
  const up = V(0, 1, 0);
  edges.forEach(e => { e.A = V(...e.a); const B = V(...e.b); e.len = B.distanceTo(e.A); e.q = new THREE.Quaternion().setFromUnitVectors(up, B.sub(e.A).normalize()); });
  function updateEdges(p) {
    edges.forEach((e, i) => {
      const k = smooth(clamp01((p - e.t0) / e.d));
      _m.compose(e.A, e.q, V(1, Math.max(k * e.len, 1e-4), 1)); outline.setMatrixAt(i, _m); halo.setMatrixAt(i, _m);
    });
    outline.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
    const op = p < 0.25 ? 1 : p < 0.34 ? lerp(1, 0.38, seg(p, 0.25, 0.34)) : lerp(0.38, 0, seg(p, 0.4, 0.47));
    outlineMat.opacity = op; haloMat.opacity = 0.16 * op;
    outline.visible = halo.visible = op > 0.003 && p > 0.085;
  }

  // ----------------------------------------------------------- fundament
  const reveals = [];
  const box = new THREE.BoxGeometry(1, 1, 1);
  reveals.push(new Reveal(box, M.concrete, [item(0.222, 0.04, [0, H.y0 / 2 - 0.02, 0], [2 * H.X + 0.02, H.y0 + 0.04, 2 * H.Z + 0.02], 'growY')], { name: 'fundament' }));

  // ----------------------------------------------------------- mury z pustaków warstwami
  const blockItems = [], concreteItems = [], gableItems = [];
  const perimeterPos = (w, u) => ({ F: u + H.X, E: 12 + (H.Z - u), B: 20.5 + (H.X - u), W: 32.5 + (u + H.Z) }[w.name] ?? 0) / 41;
  const brickCol = (r) => new THREE.Color().setHSL(.068 + r()*.018, .10+r()*.08, .68+r()*.14, THREE.SRGBColorSpace);
  const r2 = TX.rng(101);
  const MAS0 = 0.262, MASD = 0.098;
  function layCourse(w, k, yRel, tFor, list, lintelList) {
    const cuts = [], lintels = [];
    for (const o of w.openings) {
      if (o.y0 <= yRel + 1e-6 && yRel < o.y1 - 1e-6) cuts.push([o.u0, o.u1]);
      if (Math.abs(o.y1 - yRel) < 1e-6) { cuts.push([o.u0 - 0.25, o.u1 + 0.25]); lintels.push([o.u0 - 0.25, o.u1 + 0.25]); }
    }
    const solid = subtract([[w.u0, w.u1]], cuts);
    const off = (k % 2) * H.BL / 2 + (w.axis === 'z' ? 0.11 : 0);
    const y = H.y0 + yRel + H.HB / 2;
    for (const [a, b] of solid) {
      let g = w.u0 - H.BL + off; while (g + H.BL <= a) g += H.BL;
      for (; g < b - 1e-6; g += H.BL) {
        let s0 = Math.max(a, g), s1 = Math.min(b, g + H.BL);
        if (s1 - s0 < 0.06) continue;
        if (b - s1 < 0.06 && b - s1 > 1e-6) s1 = b;
        const len = s1 - s0 - 0.012, c = (s0 + s1) / 2;
        const pos = V(...wallPoint(w, c, y, 0));
        const scale = w.axis === 'x' ? V(len, H.HB - 0.012, w.t) : V(w.t, H.HB - 0.012, len);
        list.push(item(tFor(c), 0.007, pos, scale, 'drop', { color: brickCol(r2), amp: 0.35 }));
      }
    }
    for (const [a, b] of lintels) {
      const c = (a + b) / 2, len = b - a;
      const pos = V(...wallPoint(w, c, y, 0));
      lintelList.push(item(tFor(c), 0.01, pos, w.axis === 'x' ? V(len, H.HB - 0.01, w.t) : V(w.t, H.HB - 0.01, len), 'drop', { amp: 0.4 }));
    }
  }
  for (let k = 0; k < H.courses; k++) for (const w of H.walls) layCourse(w, k, k * H.HB, c => MAS0 + ((k + perimeterPos(w, c)) / H.courses) * MASD, blockItems, concreteItems);
  // wieniec
  for (const w of H.walls) {
    const ext = w.axis === 'x' ? 2 * H.X : 2 * (H.Z - H.T);
    const pos = V(...wallPoint(w, 0, H.yW + 0.125, 0));
    concreteItems.push(item(0.36 + perimeterPos(w, 0) * 0.016, 0.01, pos, w.axis === 'x' ? V(ext, 0.25, w.t) : V(w.t, 0.25, ext), 'growY'));
  }
  // szczyty — warstwy przycięte płaszczyznami połaci
  const GC = Math.ceil((H.yR - H.yE) / H.HB);
  for (let k = 0; k < GC; k++) for (const w of H.gables) {
    const yRel = (H.yE - H.y0) + k * H.HB;
    const kept = [];
    layCourse(w, k + 1, yRel, c => 0.384 + ((k + (c + H.Z) / (2 * H.Z) * 0.6) / GC) * 0.046, kept, concreteItems);
    for (const it of kept) {
      const half = it.scale.z / 2, u = it.pos.z;
      const nearest = Math.min(Math.abs(u - half), Math.abs(u + half), u - half < 0 && u + half > 0 ? 0 : 99);
      if (H.roofY(nearest) > it.pos.y - H.HB / 2 + 0.02) gableItems.push(it);
    }
  }
  const blocks = new Reveal(box, M.block, blockItems, { name: 'mury' });
  const gableMat = M.block.clone();
  const nF = V(0, -1, -H.k).normalize(), nB = V(0, -1, H.k).normalize();
  gableMat.clippingPlanes = [new THREE.Plane().setFromNormalAndCoplanarPoint(nF, V(0, H.yR, 0)), new THREE.Plane().setFromNormalAndCoplanarPoint(nB, V(0, H.yR, 0))];
  gableMat.clipShadows = true;
  const gablesR = new Reveal(box, gableMat, gableItems, { name: 'szczyty' });
  const concreteR = new Reveal(box, M.concrete, concreteItems, { name: 'nadproza-wieniec' });
  reveals.push(blocks, gablesR, concreteR);

  // ----------------------------------------------------------- więźba dachowa (drewno tylko w dachu)
  const L = (H.Z + 0.5) / Math.cos(H.pitch);           // długość krokwi od kalenicy do końca okapu
  const sp = (s, along, off, x) => V(x, H.yR - along * Math.sin(H.pitch) + off * Math.cos(H.pitch), s * (along * Math.cos(H.pitch) + off * Math.sin(H.pitch)));
  const slopeQ = s => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), s * H.pitch);
  const timberItems = [];
  for (const s of [1, -1]) timberItems.push(item(0.402, 0.012, V(0, H.yE + 0.07, s * (H.Z - 0.15)), V(2 * H.X, 0.14, 0.14), 'drop'));
  const raftX = []; for (let x = -H.X - 0.35; x <= H.X + 0.36; x += 0.88) raftX.push(x);
  raftX.forEach((x, i) => {
    const t = 0.412 + (i / raftX.length) * 0.055;
    for (const s of [1, -1]) timberItems.push(item(t + (s < 0 ? 0.004 : 0), 0.012, sp(s, L / 2, 0.09, x), V(0.08, 0.18, L), 'drop', { quat: slopeQ(s), amp: 0.9 }));
    const yt = H.yE + 2.25, hw = H.Z - 2.25 / H.k;
    timberItems.push(item(0.452 + (i / raftX.length) * 0.04, 0.01, V(x + 0.07, yt, 0), V(0.05, 0.16, 2 * hw + 0.3), 'drop', { amp: 0.5 }));
  });
  timberItems.push(item(0.44, 0.012, V(0, H.yR + 0.12, 0), V(2 * H.X + 0.9, 0.22, 0.05), 'drop'));
  reveals.push(new Reveal(box, M.timber, timberItems, { name: 'wiezba' }));

  // komin murowany — rośnie wraz z więźbą
  const chimMat = new THREE.MeshStandardMaterial({ map: tx.brick, roughness: 0.9 });
  const chimClip = new THREE.Plane(V(0, -1, 0), 0); chimMat.clippingPlanes = [chimClip]; chimMat.clipShadows = true;
  tx.brick.repeat.set(1, 3);
  const ch = H.chimney, chH = ch.top - H.yW;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(ch.s, chH, ch.s), chimMat);
  chimney.position.set(ch.x, H.yW + chH / 2, ch.z); chimney.castShadow = chimney.receiveShadow = true; scene.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(ch.s + 0.12, 0.08, ch.s + 0.12), M.plinth);
  chimCap.position.set(ch.x, ch.top + 0.04, ch.z); chimCap.castShadow = true; scene.add(chimCap);

  // ----------------------------------------------------------- pokrycie dachu
  const membraneItems = [], panelItems = [], roofEdgeItems = [];
  const RW = 2 * H.X + 0.9;
  for (const s of [1, -1]) {
    const c = sp(s, L / 2, 0.209, 0);
    membraneItems.push(item(0.522 + (s < 0 ? 0.006 : 0), 0.03, c, V(RW, 0.019, L + .03), 'growX', { quat: slopeQ(s) }));
  }
  // Dachówki płaskie na mijankę. Nachylenie lica i zakład dają rzeczywisty cień każdej warstwy.
  const courses=Math.ceil(L/.34), course=L/courses, tileWidth=.47;
  for(const side of [1,-1]) for(let row=0; row<courses; row++) {
    const along=(row+.5)*course;
    for(let start=-RW/2-(row%2)*tileWidth*.5; start<RW/2; start+=tileWidth) {
      const left=Math.max(start,-RW/2),right=Math.min(start+tileWidth,RW/2);
      if(right-left<.02) continue;
      const t=.548+(1-row/courses)*.048+(left/RW+.5)*.021+(side<0?.003:0);
      panelItems.push(item(t,.008,sp(side,along,.237,(left+right)/2),
        V(right-left-.006,.040,course+.013),'drop',{
          amp:.13,quat:slopeQ(side).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-side*.037)),
          color:new THREE.Color().setScalar(.74+r2()*.23)
        }));
    }
  }
  // gąsior, wiatrownice, rynny
  roofEdgeItems.push(item(0.624, 0.01, V(0, H.yR + 0.245 / Math.cos(H.pitch) + 0.04, 0), V(RW + 0.04, 0.09, 0.36), 'drop'));
  for (const sx of [-1, 1]) for (const s of [1, -1]) roofEdgeItems.push(item(0.626, 0.012, sp(s, L / 2 + 0.03, 0.16, sx * (RW / 2 + 0.02)), V(0.04, 0.3, L + 0.08), 'drop', { quat: slopeQ(s) }));
  reveals.push(new Reveal(box, M.membrane, membraneItems, { name: 'membrana', cast: false }));
  reveals.push(new Reveal(box, M.roof, panelItems, { name: 'dachowki' }));
  reveals.push(new Reveal(box, M.roof, roofEdgeItems, { name: 'obrobki' }));
  const gutterGeo = new THREE.CylinderGeometry(0.075, 0.075, 1, 10, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
  const gutterItems = [];
  for (const s of [1, -1]) {
    const e = sp(s, L + 0.05, 0.12, 0);
    gutterItems.push(item(0.63, 0.012, V(0, e.y - 0.05, e.z + s * 0.06), V(RW, 1, 1), 'growX', { quat: new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI) }));
  }
  reveals.push(new Reveal(gutterGeo, M.seam, gutterItems, { name: 'rynny' }));
  const pipeItems = [];
  for (const [x, s] of [[-H.X - 0.25, 1], [H.X + 0.25, 1], [-H.X - 0.25, -1], [H.X + 0.25, -1]]) {
    const e = sp(s, L + 0.05, 0.12, 0);
    pipeItems.push(item(0.636, 0.012, V(x, e.y / 2, s * (H.Z + 0.22)), V(0.1, e.y, 0.1), 'growY'));
  }
  reveals.push(new Reveal(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), M.seam, pipeItems, { name: 'rury' }));

  // ----------------------------------------------------------- wnętrze (tynk, strop, podłoga) — widoczne przez szyby
  const IX = H.X - H.T - 0.01, IZ = H.Z - H.T - 0.01, ih = H.yW - H.y0;
  const liningItems = [];
  for (const w of H.walls) {
    const inner = -(w.t / 2 + 0.012);
    const span = subtract([[w.u0, w.u1]], w.openings.map(o => [o.u0, o.u1]));
    const yRange = [0, ih];
    const add = (u0, u1, y0, y1) => { const c = (u0 + u1) / 2, l = u1 - u0, hgt = y1 - y0; const pos = V(...wallPoint(w, c, H.y0 + (y0 + y1) / 2, inner)); liningItems.push(item(0.655, 0.008, pos, w.axis === 'x' ? V(l, hgt, 0.02) : V(0.02, hgt, l), 'growY')); };
    for (const [a, b] of span) add(a, b, ...yRange);
    for (const o of w.openings) { if (o.y0 > 0) add(o.u0, o.u1, 0, o.y0); if (o.y1 < ih) add(o.u0, o.u1, o.y1, ih); }
  }
  for (const [cx, cz, sx, sz] of [[-1.2, -1.2, 0.12, 5.5], [2.2, -2.6, 0.12, 2.8], [-3.45, -0.6, 4.5, 0.12]]) liningItems.push(item(0.655, 0.008, V(cx, H.y0 + ih / 2, cz), V(sx, ih, sz), 'growY'));
  liningItems.push(item(0.656, 0.006, V(0, H.yW - 0.02, 0), V(2 * IX, 0.04, 2 * IZ), 'drop', { amp: 0.01 }));
  reveals.push(new Reveal(box, M.interior, liningItems, { name: 'wnetrze', cast: false }));
  reveals.push(new Reveal(box, M.floor, [item(0.655, 0.006, V(0, H.y0 + 0.01, 0), V(2 * IX, 0.02, 2 * IZ), 'growY')], { name: 'podloga', cast: false }));
  const sofa = new Reveal(box, new THREE.MeshStandardMaterial({ color: '#4a4f57', roughness: 0.9 }), [
    item(0.66, 0.01, V(2.6, H.y0 + 0.22, 1.6), V(2.3, 0.44, 0.9), 'growY'), item(0.66, 0.01, V(2.6, H.y0 + 0.45, 1.15), V(2.3, 0.45, 0.2), 'growY'),
    item(0.662, 0.01, V(2.7, H.y0 + 0.2, 2.9), V(1.2, 0.4, 0.6), 'growY'),
  ], { name: 'meble', cast: false });
  reveals.push(sofa);
  // Tło wnętrza w osi szczytowej zasłania krokwie po zamontowaniu stolarki.
  const atticHalfWidth = 1.38;
  const atticFloor = H.yE + .08;
  const atticCeiling = H.roofY(atticHalfWidth) - .10;
  const atticHeight = atticCeiling - atticFloor;
  const atticCenter = (atticFloor + atticCeiling) / 2;
  reveals.push(new Reveal(box, M.interior, [
    item(.675,.01,V(H.X-1.4,atticCenter,0),V(.09,atticHeight,2*atticHalfWidth),'growY'),
    item(.675,.01,V(H.X-.78,atticFloor,0),V(1.56,.055,2*atticHalfWidth),'growY'),
    item(.675,.01,V(H.X-.86,atticCenter,-1.34),V(1.23,atticHeight,.08),'growY'),
    item(.675,.01,V(H.X-.86,atticCenter,1.34),V(1.23,atticHeight,.08),'growY'),
  ],{name:'wnetrze-szczytu',cast:false}));
  const upholstery=new THREE.MeshStandardMaterial({color:'#a88c72',roughness:.95});
  reveals.push(new Reveal(box,upholstery,[
    item(.687,.014,V(4.18,.75,-.7),V(1.7,.45,.87),'growY'),
    item(.687,.014,V(4.18,1.02,-1.05),V(1.7,.48,.18),'growY'),
    item(.687,.014,V(4.25,.78,-1.10),V(1.72,.5,.18),'growY'),
    item(.687,.014,V(3.43,.88,-.73),V(.24,.54,.87),'growY'),
    item(.687,.014,V(4.9,.88,-.73),V(.24,.54,.87),'growY'),
  ],{name:'siedzisko-przy-szczycie',cast:false}));
  const curtainMaterial=new THREE.MeshStandardMaterial({color:'#bcaa8f',roughness:.97});
  const curtains=[];
  for(const z of [-1.77,1.77]) for(let fold=0;fold<5;fold++)
    curtains.push(item(.693,.014,V(H.X-.46+(fold%2)*.034,1.73,z+fold*.066),
      V(.073,2.51,.075),'growY'));
  reveals.push(new Reveal(box,curtainMaterial,curtains,{name:'zaslony',cast:false}));


  // ----------------------------------------------------------- stolarka okienna i drzwiowa
  const frameItems = [], glassItems = [], sillItems = [];
  const FW = 0.075, FD = 0.09;
  const allOpen = [...H.walls.flatMap(w => w.openings.map(o => [w, o])), ...H.gables.flatMap(w => w.openings.map(o => [w, o]))];
  const order = allOpen.map(([w, o]) => [w, o, o.kind === 'big' && w.name === 'F' ? 0 : o.kind === 'door' ? 2 : w.name === 'F' ? 1 : 3]).sort((a, b) => a[2] - b[2]);
  order.forEach(([w, o], j) => {
    const t = 0.645 + j * 0.0045, d = 0.014;
    const out = w.t / 2 - FD / 2 - 0.01;
    const nrm = w.axis === 'x' ? V(0, 0, w.n) : V(w.n, 0, 0);
    const dir = nrm.clone().multiplyScalar(1.1);
    const bar = (u0, u1, y0, y1) => {
      const c = (u0 + u1) / 2, pos = V(...wallPoint(w, c, H.y0 + (y0 + y1) / 2, out));
      frameItems.push(item(t, d, pos, w.axis === 'x' ? V(u1 - u0, y1 - y0, FD) : V(FD, y1 - y0, u1 - u0), 'slide', { dir }));
    };
    bar(o.u0, o.u1, o.y1 - FW, o.y1);
    if (o.kind !== 'door') bar(o.u0, o.u1, o.y0, o.y0 + FW);
    bar(o.u0, o.u0 + FW, o.y0, o.y1); bar(o.u1 - FW, o.u1, o.y0, o.y1);
    const m = o.mullions || 0;
    for (let i = 1; i <= m; i++) { const u = o.u0 + (o.u1 - o.u0) * i / (m + 1); bar(u - FW / 2, u + FW / 2, o.y0, o.y1); }
    if (o.kind !== 'door') {
      const c = (o.u0 + o.u1) / 2, pos = V(...wallPoint(w, c, H.y0 + (o.y0 + o.y1) / 2, out));
      glassItems.push(item(t + 0.016, 0.01, pos, w.axis === 'x' ? V(o.u1 - o.u0 - 0.06, o.y1 - o.y0 - 0.06, 0.012) : V(0.012, o.y1 - o.y0 - 0.06, o.u1 - o.u0 - 0.06), 'slide', { dir: dir.clone().multiplyScalar(0.4) }));
      if (o.y0 > 0) { // parapet zewnętrzny (pojawia się z elewacją)
        const sp2 = V(...wallPoint(w, c, H.y0 + o.y0 - 0.02, w.t / 2 + H.ins / 2 + 0.03));
        sillItems.push(item(0.836 + j * 0.001, 0.01, sp2, w.axis === 'x' ? V(o.u1 - o.u0 + 0.08, 0.03, H.ins + 0.1) : V(H.ins + 0.1, 0.03, o.u1 - o.u0 + 0.08), 'drop', { amp: 0.2 }));
      }
    }
  });
  reveals.push(new Reveal(box, M.frame, frameItems, { name: 'ramy' }));
  reveals.push(new Reveal(box, M.glass, glassItems, { name: 'szyby', cast: false }));
  reveals.push(new Reveal(box, M.plinth, sillItems, { name: 'parapety' }));
  // drzwi wejściowe
  {
    const w = H.walls[0], o = H.door, out = w.t / 2 - 0.06;
    const c = (o.u0 + o.u1) / 2, pos = V(...wallPoint(w, c, H.y0 + (o.y1 - FW) / 2, out));
    reveals.push(new Reveal(box, M.doorLeaf, [item(0.676, 0.014, pos, V(o.u1 - o.u0 - 2 * FW, o.y1 - FW, 0.07), 'slide', { dir: V(0, 0, 1.2) })], { name: 'drzwi' }));
    reveals.push(new Reveal(box, M.steel, [item(0.69, 0.01, V(o.u1 - FW - 0.16, H.y0 + 1.05, w.c + w.t / 2 - 0.0), V(0.035, 1.3, 0.05), 'slide', { dir: V(0, 0, 0.5) })], { name: 'pochwyt' }));
  }
  // okna dachowe na przedniej połaci
  {
    const fr = [], gl = [];
    H.roofWindows.forEach((rw, i) => {
      const t = 0.682 + i * 0.006, dir = V(0, Math.cos(H.pitch), Math.sin(H.pitch)).multiplyScalar(0.8);
      fr.push(item(t, 0.012, sp(1, rw.along + rw.l / 2, 0.33, rw.x), V(rw.w, 0.09, rw.l), 'slide', { quat: slopeQ(1), dir }));
      gl.push(item(t + 0.008, 0.01, sp(1, rw.along + rw.l / 2, 0.385, rw.x), V(rw.w - 0.12, 0.02, rw.l - 0.12), 'slide', { quat: slopeQ(1), dir }));
    });
    reveals.push(new Reveal(box, M.frame, fr, { name: 'okna-dachowe' }));
    reveals.push(new Reveal(box, M.skylight, gl, { name: 'okna-dachowe-szyby', cast: false }));
  }
  // światło wewnątrz
  const lights = [[2.6, 2.1, 1.2, 1], [4.85, 2.4, .45, 1.4], [5.0,5.15,.18,.88]].map(([x, y, z, k]) => {
    const l = new THREE.PointLight('#ffb468', 0, 14, 2); l.position.set(x, y, z); l.userData.k = k; scene.add(l); return l;
  });
  const lampL = new THREE.PointLight('#ffb067', 0, 6, 2);
  lampL.position.set(-1.78, H.y0 + 2.26, H.Z + H.ins + .58);
  scene.add(lampL);

  // ----------------------------------------------------------- elewacja: ocieplenie, tynk, drewno, cokół
  const EPS = 0.004, FB = H.y0; // elewacja od poziomu posadzki, cokół poniżej
  // dolna krawędź z wcięciami na otwory sięgające posadzki (drzwi, przeszklenia)
  function bottomEdge(s, ua, ub, openings) {
    s.moveTo(ua, FB);
    for (const o of openings.filter(o => o.y0 <= 0).sort((a, b) => a.u0 - b.u0)) {
      s.lineTo(o.u0, FB); s.lineTo(o.u0, H.y0 + o.y1); s.lineTo(o.u1, H.y0 + o.y1); s.lineTo(o.u1, FB);
    }
    s.lineTo(ub, FB);
  }
  function holesFor(s, openings) {
    for (const o of openings.filter(o => o.y0 > 0)) { const h = new THREE.Path(); h.moveTo(o.u0, H.y0 + o.y0); h.lineTo(o.u1, H.y0 + o.y0); h.lineTo(o.u1, H.y0 + o.y1); h.lineTo(o.u0, H.y0 + o.y1); h.closePath(); s.holes.push(h); }
    return s;
  }
  const facadeGeos = [];
  const sideWalls = { E: H.gables[0], W: H.gables[1] };
  for (const w of H.walls) {
    const e = H.ins, s = new THREE.Shape();
    if (w.axis === 'x') { const ub = H.X + e - EPS; bottomEdge(s, -ub, ub, w.openings); s.lineTo(ub, H.yE); s.lineTo(-ub, H.yE); s.closePath(); holesFor(s, w.openings); }
    else { // ściana boczna parteru i szczyt jako jeden kształt
      const ub = H.Z + e - EPS, eave = H.yE - e * H.k + 0.12;
      bottomEdge(s, -ub, ub, w.openings); s.lineTo(ub, eave); s.lineTo(0, H.yR + 0.12); s.lineTo(-ub, eave); s.closePath();
      holesFor(s, [...w.openings, ...sideWalls[w.name].openings]);
    }
    const sh = s;
    const g = new THREE.ExtrudeGeometry(sh, { depth: H.ins, bevelEnabled: false, curveSegments: 1 });
    const m4 = new THREE.Matrix4();
    if (w.axis === 'x') { if (w.n > 0) m4.makeTranslation(0, 0, H.Z); else m4.makeTranslation(0, 0, -H.Z - H.ins); }
    else { m4.makeRotationY(-Math.PI / 2); m4.premultiply(new THREE.Matrix4().makeTranslation(w.n > 0 ? H.X + H.ins : -H.X, 0, 0)); }
    g.applyMatrix4(m4); facadeGeos.push(g);
  }
  const facadeGeo = mergeGeometries(facadeGeos);
  const epsClip = new THREE.Plane(V(0, -1, 0), 0), plClip = new THREE.Plane(V(0, -1, 0), 0), woodClip = new THREE.Plane(V(0, -1, 0), 0);
  const epsMat = new THREE.MeshStandardMaterial({ map: tx.eps, roughness: 1, clippingPlanes: [epsClip], clipShadows: true, polygonOffset: true, polygonOffsetFactor: 1 });
  const plMat = new THREE.MeshStandardMaterial({ map: tx.plaster, bumpMap: tx.plaster, bumpScale: .017, color: '#f1eadb', roughness: 0.95, clippingPlanes: [plClip], clipShadows: true });
  plMat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vHouse;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvHouse=position;');
    shader.fragmentShader='varying vec3 vHouse;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float eave=${H.yE}+(${H.Z}-abs(vHouse.z))*${H.k};
      float shade=exp(-max(0.,eave-vHouse.y)*3.3);
      float foot=exp(-max(0.,vHouse.y-${H.y0})*4.);
      diffuseColor.rgb *= 1.-.24*shade-.11*foot;`);
  };
  const eps = new THREE.Mesh(facadeGeo, epsMat); eps.castShadow = eps.receiveShadow = true; scene.add(eps);
  const plaster = new THREE.Mesh(facadeGeo, plMat); plaster.scale.setScalar(1.0); plaster.castShadow = plaster.receiveShadow = true; scene.add(plaster);
  // tynk minimalnie odsunięty, aby nie migotał na styropianie
  plaster.scale.set(1.0008, 1, 1.0012);
  // drewniany akcent wejścia
  const woodGeo = (() => {
    const s = new THREE.Shape(), u0 = -2.55, u1 = 0.05; bottomEdge(s, u0, u1, [H.door]); s.lineTo(u1, H.yE); s.lineTo(u0, H.yE); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).translate(0, 0, H.Z + H.ins);
  })();
  tx.wood.repeat.set(1, 0.35);
  const woodMat = new THREE.MeshStandardMaterial({ map: tx.wood, bumpMap: tx.wood, bumpScale: .022, roughness: .64, clippingPlanes: [woodClip], clipShadows: true });
  const wood = new THREE.Mesh(woodGeo, woodMat); wood.castShadow = wood.receiveShadow = true; scene.add(wood);
  // cokół
  const plinthItems = [];
  for (const [cx, cz, sx, sz] of [[0, H.Z + H.ins / 2, 2 * (H.X + H.ins), H.ins], [0, -H.Z - H.ins / 2, 2 * (H.X + H.ins), H.ins], [H.X + H.ins / 2, 0, H.ins, 2 * H.Z], [-H.X - H.ins / 2, 0, H.ins, 2 * H.Z]])
    plinthItems.push(item(0.764, 0.012, V(cx, H.y0 / 2, cz), V(sx, H.y0, sz), 'growY'));
  reveals.push(new Reveal(box, M.plinth, plinthItems, { name: 'cokol' }));
  // podbitka okapu (spód okapu)
  const soffitItems = [];
  for (const s of [1, -1]) { const a = sp(s, L - 0.3, -0.02, 0); soffitItems.push(item(0.842, 0.01, V(0, a.y - 0.08, s * (H.Z + H.ins + 0.2)), V(RW, 0.03, 0.62), 'drop', { amp: 0.15 })); }
  reveals.push(new Reveal(box, M.plinth, soffitItems, { name: 'podbitka', cast: false }));
  const fasciaItems = [];
  for (const side of [-1, 1]) {
    const eave = sp(side, L-.015, .118, 0);
    fasciaItems.push(item(.629,.012,eave,V(RW,.265,.09),'growX'));
  }
  reveals.push(new Reveal(box,M.frame,fasciaItems,{name:'deski-czolowe'}));

  // ----------------------------------------------------------- ogród: ścieżka, krzewy, lampy
  const dx=(H.door.u0+H.door.u1)/2;
  const pathItems=[];
  const landingZ=H.Z+.86;
  pathItems.push(item(.818,.015,V(dx,.20,landingZ),V(4.44,.40,1.65),'growY'));
  for(let i=0;i<2;i++) pathItems.push(item(.825+i*.004,.013,V(dx,.14-i*.065,landingZ+1.04+i*.40),V(3.60-i*.24,.28-i*.13,.42),'growY'));
  for(let i=0;i<13;i++) pathItems.push(item(.836+i*.0017,.012,V(dx,.036,landingZ+2.01+i*.78),V(1.64,.072,.73),'growY'));
  reveals.push(new Reveal(box,M.paving,pathItems,{name:'dojscie'}));
  const porchWidth=4.35, porchZ=H.Z+.91, porchY=H.y0+2.69;
  reveals.push(new Reveal(box,M.frame,[item(.798,.025,V(dx,porchY,porchZ),V(porchWidth,.18,1.88),'growX')],{name:'daszek'}));
  reveals.push(new Reveal(box,M.doorLeaf,[item(.809,.014,V(dx,porchY-.105,porchZ),V(porchWidth-.08,.032,1.80),'growX')],{name:'podsufitka'}));
  const pendants=[],cords=[];
  for(const x of [1.50,2.24,2.98]) {
    cords.push(item(.704,.01,V(x,2.72,2.7),V(.016,.68,.016),'growY'));
    pendants.push(item(.71,.012,V(x,2.36,2.7),V(.32,.23,.32),'scale'));
  }
  for(const x of [dx-1.42,dx+1.42]) pendants.push(item(.844,.012,V(x,porchY-.135,porchZ+.26),V(.09,.025,.09),'scale'));
  reveals.push(new Reveal(box,M.frame,cords,{name:'zawiesia'}));
  reveals.push(new Reveal(new THREE.SphereGeometry(.5,12,8),M.lamp,pendants,{name:'oprawy',cast:false}));
  const grassItems=[], rs=TX.rng(303);
  // Nieregularne rabaty po obu stronach schodów oraz krótkie źdźbła przy dojściu.
  for(let i=0;i<(lo?105:240);i++){
    const side=rs()<.5?-1:1, z=H.Z+.3+rs()*10, x=dx+side*(1.15+rs()*3.4);
    if(z<7 && Math.abs(x-dx)<2.32) continue;
    const size=z<8.5?.6+rs()*.67:.14+rs()*.26;
    grassItems.push(item(.841+rs()*.025,.012,V(x,.012,z),V(size,size,size),'scale',{quat:new THREE.Quaternion().setFromAxisAngle(V(0,1,0),rs()*6.28)}));
  }
  for(let i=0;i<(lo?44:90);i++){
    const z=(rs()-.5)*8.5, x=(rs()<.5?-1:1)*(H.X+.4+rs()*1.14), sz=.62+rs()*.88;
    grassItems.push(item(.849+rs()*.018,.014,V(x,.01,z),V(sz,sz,sz),'scale'));
  }
  const grassMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  reveals.push(new Reveal(grassClump(440,lo?18:32),grassMat,grassItems,{name:'rabaty',cast:false}));
  const bollards = [];
  { for (const z of [7.0, 10.5, 14]) bollards.push(item(0.862 + z * 0.0005, 0.01, V(dx - 1.10, 0.25, z), V(0.07, 0.50, 0.07), 'growY')); }
  const bollardMat = M.lamp.clone(); bollardMat.color.set('#1d1f22'); bollardMat.emissive.set('#ff9a48');
  reveals.push(new Reveal(box, bollardMat, bollards, { name: 'slupki' }));
  const wallLamp = new Reveal(box, M.lamp, [item(0.86, 0.01, V(-2.1, H.y0 + 2.2, H.Z + H.ins + 0.06), V(0.14, 0.32, 0.1), 'growY')], { name: 'kinkiet' });
  reveals.push(wallLamp);

  for (const r of reveals) scene.add(r.mesh);

  // ----------------------------------------------------------- środowisko (odbicia nieba w szybach i blasze)
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  function buildEnv() {
    // Mapa odbić z tego samego nieba i linii lasu. Nakład pracy tylko przy inicjalizacji.
    const environment = new THREE.Scene();
    const envSky=makeSky(maps.sky); envSky.u.sunDir.value.copy(sky.u.sunDir.value);
    environment.add(envSky.mesh, treeline.clone(), ground.clone());
    envRT=pmrem.fromScene(environment,0,.1,1200,{size:lo?64:128,position:V(0,3,0)});
    scene.environment=envRT.texture;
    envSky.mesh.geometry.dispose();envSky.mesh.material.dispose();pmrem.dispose();
  }

  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  let aspect = 16 / 9, lastP = -1;
  function apply(p) {
    p = clamp01(p);
    // światło dnia: złota godzina → zmierzch
    const dusk = smooth(p) * 0.85 + seg(p, 0.86, 1) * 0.15;
    const elev = lerp(18, 12, dusk) * DEG;
    const sd = V(Math.sin(SUN_AZ) * Math.cos(elev), Math.sin(elev), Math.cos(SUN_AZ) * Math.cos(elev));
    sun.position.copy(sd).multiplyScalar(80).add(sun.target.position);
    sun.color.set(mix('#fff1cd','#ffcf98',dusk));sun.intensity=lerp(3.1,2.65,dusk);
    hemi.intensity=lerp(1.20,1.05,dusk);hemi.color.set('#ccdded');hemi.groundColor.set('#ac9377');
    sky.u.sunDir.value.copy(sd);
    renderer.toneMappingExposure=lerp(1.05,1.04,dusk);
    scene.environmentIntensity=.62;

    // faza 1: papier, paliki
    const pf = seg(p, 0.035, 0.11);
    roll.material.opacity = paperMat.opacity = 1 - pf; paper.visible = pf < 0.999;
    paper.position.copy(paperBase).add(V(0.25 * pf, 0.2 * pf, -0.3 * pf)); paper.rotation.z = 0.12 + 0.2 * pf;
    const st = 1 - seg(p, 0.29, 0.33); stakes.visible = st > 0.001; stakes.scale.set(1, Math.max(st, 1e-3), 1);
    // faza 2: obrys
    updateEdges(p);
    // plac budowy
    dirt.material.opacity = 1 - seg(p, 0.80, 0.87); dirt.visible = dirt.material.opacity > 0.002;
    const pal = seg(p, 0.2, 0.23) * (1 - seg(p, 0.74, 0.77));
    const used = seg(p, 0.26, 0.43);
    for (const [g, k] of [[pallet, 1], [pallet2, 0.7]]) { g.visible = pal > 0.002; g.scale.setScalar(Math.max(pal, 1e-3)); g.children[1].scale.y = Math.max(0.05, 1 - used * k); }
    sand.visible = pal > 0.002; sand.scale.set(pal, pal * (1 - used * 0.5), pal * 0.8);
    // elementy instancyjne
    for (const r of reveals) r.update(p);
    // komin
    const chp = seg(p, 0.43, 0.505); chimClip.constant = H.yW + chp * (ch.top - H.yW + 0.01);
    chimney.visible = chp > 0.001; chimCap.visible = p > 0.5; chimCap.position.y = ch.top + 0.04 + (1 - seg(p, 0.5, 0.515)) * 0.6;
    // elewacja
    const fy0 = H.y0, fy1 = H.yR + 0.3;
    epsClip.constant = fy0 + seg(p, 0.765, 0.812) * (fy1 - fy0); eps.visible = p > 0.765;
    plClip.constant = fy0 + seg(p, 0.79, 0.836) * (fy1 - fy0); plaster.visible = p > 0.79;
    woodClip.constant = fy0 + seg(p, 0.826, 0.852) * (H.yE - fy0 + 0.01); wood.visible = p > 0.826;
    // światło w domu i lampy
    const li = seg(p, 0.7, 0.755) + 0.5 * seg(p, 0.88, 0.97);
    for (const l of lights) l.intensity = li * 12 * l.userData.k;
    M.interior.emissiveIntensity = li * .10;
    const la = seg(p, 0.875, 0.93);
    lampL.intensity = la * 8; M.lamp.emissiveIntensity = li * 1.45; bollardMat.emissiveIntensity = la * 0.55;
    // kamera
    const cam = cameraAt(p, aspect);
    camera.position.copy(cam.pos); camera.lookAt(cam.target); camera.fov = cam.fov; camera.updateProjectionMatrix();
    sky.mesh.position.copy(camera.position);
    scene.fog.color.set('#a39b89');
    lastP = p;
  }

  function resize(w, h, dpr) {
    aspect = w / Math.max(1, h);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    if (lastP >= 0) apply(lastP);
  }
  function render(p) { if (p !== undefined && p !== lastP) apply(p); renderer.render(scene, camera); }

  apply(.75); buildEnv(); apply(0);
  return {
    render, resize, renderer, camera, scene,
    // rzut punktu świata na ekran (0–1) — do testów paralaksy
    project(x, y, z, p) { if (p !== undefined) apply(p); camera.updateMatrixWorld(); const v = V(x, y, z).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z }; },
    get progress() { return lastP; },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    dispose() { renderer.dispose(); envRT?.dispose(); },
  };
}
