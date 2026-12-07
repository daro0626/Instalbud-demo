// Wariant F — jedna scena 3D budowy domu sterowana postępem 0–1.
// Każdy element ma swój czas pojawienia się; stan sceny jest czystą funkcją postępu,
// więc przewijanie w dół i w górę daje dokładnie te same klatki (odwracalna oś czasu).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeHouse, wallPoint, subtract, DEG } from './dom.mjs';
import * as TX from './tekstury.mjs';
import { cameraAt } from './kamera.mjs';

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
function makeSky() {
  const u = {
    top: { value: new THREE.Color('#0b1632') }, mid: { value: new THREE.Color('#33466e') },
    warm: { value: new THREE.Color('#f2a35c') }, cool: { value: new THREE.Color('#7b7c93') },
    ground: { value: new THREE.Color('#2a2a33') }, sunColor: { value: new THREE.Color('#ffcf8a') },
    sunDir: { value: new THREE.Vector3(0, 0.2, 1) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 top, mid, warm, cool, ground, sunColor; uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 sd3 = normalize(sunDir);
        vec2 dh = normalize(d.xz + 1e-5), sh = normalize(sd3.xz + 1e-5);
        float toward = pow(dot(dh, sh) * 0.5 + 0.5, 2.2);
        vec3 horizon = mix(cool, warm, toward);
        float band = smoothstep(0.0, 0.32, h);
        vec3 col = mix(horizon, mix(warm, mid, 0.65), smoothstep(0.0, 0.12, h) * (1.0 - toward * 0.5));
        col = mix(col, mid, band);
        col = mix(col, top, smoothstep(0.22, 0.85, h));
        col = mix(col, ground, smoothstep(0.0, -0.06, h));
        float s = max(dot(d, sd3), 0.0);
        col += sunColor * (pow(s, 10.0) * 0.32 + pow(s, 80.0) * 0.7 + smoothstep(0.9994, 0.9997, s) * 5.0);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  mesh.renderOrder = -10; mesh.frustumCulled = false;
  return { mesh, u };
}

/* ---------------------------------------------------------------- drzewa */
const hash3 = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
function part(geo, color, displace) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo);
  const pos = geo.attributes.position, c = new THREE.Color(), cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = V(pos.getX(i), pos.getY(i), pos.getZ(i));
    if (displace) displace(v);
    pos.setXYZ(i, v.x, v.y, v.z);
    c.set(typeof color === 'function' ? color(v) : color); c.toArray(cols, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}
function spruceGeo(L = 11, R = 11) {
  const parts = [part(new THREE.CylinderGeometry(0.1, 0.22, 2.0, 6).translate(0, 1.0, 0), '#3b2a20')];
  for (let i = 0; i < L; i++) {
    const f = i / L, r = 2.3 * Math.pow(1 - f, 1.05) + 0.18, h = (2.2 - f * 0.9) * 11 / L, y = 1.1 + i * 0.98 * 11 / L;
    const g = new THREE.ConeGeometry(r, h, R, 2, true).translate(0, y + h / 2, 0);
    parts.push(part(g, v => {
      const t = clamp01((v.y - y) / h);
      return new THREE.Color('#273c2c').lerp(new THREE.Color('#0e1912'), 0.25 + t * 0.7);
    }, v => {
      const j = hash3(Math.round(v.x * 50), i * 3 + Math.round(v.y * 9), Math.round(v.z * 50));
      if (v.y < y + 0.05) { const k = 1 + (j - 0.5) * 0.6; v.x *= k; v.z *= k; v.y -= j * 0.55; }
      else { const k = 1 + (j - 0.5) * 0.25; v.x *= k; v.z *= k; }
    }));
  }
  return mergeGeometries(parts);
}
function blob(r, detail, y, sx, sy, seed, col) {
  return part(new THREE.IcosahedronGeometry(r, detail).scale(sx, sy, sx).translate(0, y, 0), col, v => {
    const j = hash3(Math.round(v.x * 20) + seed, Math.round(v.y * 20), Math.round(v.z * 20));
    v.multiplyScalar(1 + (j - 0.5) * 0.22);
  });
}
function pineGeo(D = 1) {
  const trunkCol = v => new THREE.Color('#5a3b28').lerp(new THREE.Color('#9a5a34'), clamp01((v.y - 3) / 6));
  const parts = [part(new THREE.CylinderGeometry(0.13, 0.24, 9.5, 7).translate(0, 4.75, 0), trunkCol)];
  const crown = [[0, 10.0, 0, 1.5], [1.7, 9.2, 0.7, 1.1], [-1.6, 9.5, -0.6, 1.15], [0.4, 10.9, -0.5, 1.0], [-0.6, 8.6, 1.5, 0.9], [1.0, 10.3, -1.6, 0.95], [-1.9, 8.4, 0.9, 0.75], [2.2, 8.7, -0.8, 0.8]];
  crown.forEach(([x, y, z, r], i) => parts.push(blob(r, D, 0, 1.25, 0.42, i * 7, v => new THREE.Color('#2a3a24').lerp(new THREE.Color('#111b12'), clamp01(-v.y / r + 0.45))).translate(x, y, z)));
  return mergeGeometries(parts);
}
function birchGeo(D = 2) {
  const parts = [part(new THREE.CylinderGeometry(0.07, 0.13, 7.5, 7).translate(0, 3.75, 0), v => (hash3(0, Math.round(v.y * 4), 0) > 0.75 ? '#3a3632' : '#d9d3c4'))];
  const crown = [[0, 7.2, 0, 1.9], [0.9, 6.2, 0.4, 1.4], [-0.8, 6.5, -0.4, 1.5], [0.1, 8.3, 0.2, 1.2]];
  crown.forEach(([x, y, z, r], i) => parts.push(blob(r, D, 0, 1, 0.9, i * 11, v => new THREE.Color('#4f6233').lerp(new THREE.Color('#1f2c16'), clamp01(-v.y / r + 0.5))).translate(x, y, z)));
  return mergeGeometries(parts);
}
function bushGeo() {
  return mergeGeometries([blob(0.6, 2, 0.45, 1, 0.75, 1, '#3d5a2c'), blob(0.45, 1, 0.4, 1, 0.8, 5, '#33502a').translate(0.45, 0, 0.15), blob(0.42, 1, 0.35, 1, 0.8, 9, '#2e4826').translate(-0.4, 0, -0.2)]);
}

/* ---------------------------------------------------------------- teren */
function terrainHeight(noise) {
  return (x, z) => {
    const r = Math.hypot(x, z);
    const near = noise.fbm(x / 22 + 10, z / 22, 3) * 0.6 * smooth(clamp01((r - 22) / 40));
    const hills = smooth(clamp01((r - 95) / 160)) * (noise.fbm(x / 110, z / 110, 4) * 55 + 6);
    return near + hills;
  };
}

/* ================================================================== scena */
export function createScene(canvas, { tier = 'high' } = {}) {
  const H = makeHouse();
  const hi = tier === 'high', lo = tier === 'low';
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
  scene.fog = new THREE.Fog(fogColor, 28, 280);

  const sky = makeSky(); scene.add(sky.mesh);

  // światło
  const sun = new THREE.DirectionalLight('#ffd0a0', 3.8);
  sun.castShadow = !lo;
  const sm = hi ? 2048 : 1024;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 160 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035;
  sun.target.position.set(0, 2, 0);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#7d8fbf', '#3a2f25', 0.9); scene.add(hemi);
  const SUN_AZ = -64 * DEG;

  // tekstury i materiały
  const tx = {
    block: TX.blockTexture(), concrete: TX.concreteTexture(), plaster: TX.plasterTexture(), eps: TX.epsTexture(),
    wood: TX.woodTexture(), doorWood: TX.woodTexture({ dark: true }), timber: TX.timberTexture(), brick: TX.brickTexture(),
    grass: TX.grassTexture(), dirt: TX.dirtTexture(), paving: TX.pavingTexture(), plan: TX.planTexture(H),
  };
  const M = {
    block: new THREE.MeshStandardMaterial({ map: tx.block, roughness: 0.92 }),
    concrete: new THREE.MeshStandardMaterial({ map: tx.concrete, roughness: 0.95 }),
    timber: new THREE.MeshStandardMaterial({ map: tx.timber, roughness: 0.82 }),
    membrane: new THREE.MeshStandardMaterial({ color: '#7f8d99', roughness: 0.75 }),
    roof: new THREE.MeshStandardMaterial({ color: '#4d535c', metalness: 0.3, roughness: 0.5 }),
    seam: new THREE.MeshStandardMaterial({ color: '#4b5059', metalness: 0.45, roughness: 0.38 }),
    frame: new THREE.MeshStandardMaterial({ color: '#2a2e35', metalness: 0.25, roughness: 0.45 }),
    glass: new THREE.MeshStandardMaterial({ color: '#1c2738', metalness: 0.92, roughness: 0.04, transparent: true, opacity: 0.5, envMapIntensity: 1.4 }),
    doorLeaf: new THREE.MeshStandardMaterial({ map: tx.doorWood, roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.9, roughness: 0.25 }),
    plinth: new THREE.MeshStandardMaterial({ color: '#34373c', roughness: 0.85 }),
    interior: new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 1 }),
    floor: new THREE.MeshStandardMaterial({ color: '#9c7048', roughness: 0.7 }),
    paving: new THREE.MeshStandardMaterial({ map: tx.paving, roughness: 0.9 }),
    stake: new THREE.MeshStandardMaterial({ color: '#b48a57', roughness: 0.9 }),
    foliage: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }),
    garden: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#2a2d31', emissive: '#ffbe72', emissiveIntensity: 0, roughness: 0.5 }),
  };
  tx.timber.repeat.set(1, 1);

  // ----------------------------------------------------------- teren, las, otoczenie
  const noise = TX.makeNoise(17);
  const hAt = terrainHeight(noise);
  {
    const segs = lo ? 110 : 200;
    const g = new THREE.PlaneGeometry(1400, 1400, segs, segs).rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, hAt(x, z));
      const n1 = noise.fbm(x / 18 + 3, z / 18, 3), n2 = noise.fbm(x / 60, z / 60 + 7, 2);
      c.setRGB(1.0 + n1 * 0.35 + n2 * 0.2, 0.84 + n1 * 0.25, 0.52 + n2 * 0.2); c.toArray(cols, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.grass, roughness: 1, vertexColors: true }));
    ground.receiveShadow = true; ground.name = 'teren';
    tx.grass.repeat.set(220, 220);
    scene.add(ground);
  }
  const rnd = TX.rng(77);
  const trees = { spruce: [[], []], pine: [[], []], birch: [[], []] };
  const placeTree = (type, x, z, s, near) => trees[type][near ? 0 : 1].push({ x, z, y: hAt(x, z) - 0.15, s, r: rnd() * Math.PI * 2 });
  const nTrees = hi ? 520 : lo ? 200 : 330;
  for (let i = 0, guard = 0; i < nTrees && guard < 40000; guard++) {
    const a = rnd() * Math.PI * 2, r = 30 + Math.pow(rnd(), 0.85) * 170;
    const az = Math.atan2(Math.sin(a), Math.cos(a)) / DEG; // 0 = przód (+z)
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (az > -110 && az < 80 && r < 52) continue;          // korytarz kamery
    if (Math.abs(az) < 35 && r < 85) continue;              // przedpole frontu
    const t = rnd(), type = t < 0.66 ? 'spruce' : t < 0.95 ? 'pine' : 'birch';
    placeTree(type, x, z, 0.8 + rnd() * 0.7, r < 50); i++;
  }
  // drzewa pierwszego planu — wyraźna paralaksa przy obrocie kamery
  placeTree('spruce', -27, -1.5, 1.0, true);
  placeTree('pine', -24, 11.5, 0.95, true);
  placeTree('spruce', 26, 7.5, 0.95, true);
  placeTree('birch', 23.5, 14.5, 0.85, true);
  placeTree('spruce', 19, -15, 1.05, true);
  placeTree('pine', -17, -19, 1.1, true);
  placeTree('spruce', 5, -27, 1.15, true);
  placeTree('spruce', -6, -30, 1.0, true);
  const treeGeo = [{ spruce: spruceGeo(), pine: pineGeo(1), birch: birchGeo(2) }, { spruce: spruceGeo(7, 7), pine: pineGeo(0), birch: birchGeo(1) }];
  for (const type of Object.keys(trees)) trees[type].forEach((list, near) => {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(treeGeo[near][type], M.foliage, list.length);
    list.forEach((t, i) => { _m.compose(V(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), t.r), V(t.s, t.s * (0.9 + (i % 5) * 0.05), t.s)); m.setMatrixAt(i, _m); m.setColorAt(i, new THREE.Color().setHSL(0, 0, 0.82 + ((i * 37) % 23) / 70)); });
    m.castShadow = near === 0 && !lo; m.receiveShadow = near === 0;
    m.name = `drzewa-${type}`; scene.add(m);
  });
  { // podszyt na skraju lasu
    const g = bushGeo(), list = [];
    for (let i = 0; i < (lo ? 60 : 160); i++) {
      const a = rnd() * Math.PI * 2, r = 30 + rnd() * 60, az = Math.atan2(Math.sin(a), Math.cos(a)) / DEG;
      if (az > -95 && az < 70 && r < 42) continue;
      list.push([Math.sin(a) * r, Math.cos(a) * r, 1 + rnd() * 1.6]);
    }
    const m = new THREE.InstancedMesh(g, M.foliage, list.length);
    list.forEach(([x, z, s], i) => { _m.compose(V(x, hAt(x, z) - 0.1, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i), V(s, s * 0.8, s)); m.setMatrixAt(i, _m); });
    scene.add(m);
  }

  // ----------------------------------------------------------- plac budowy
  const site = new THREE.Group(); scene.add(site);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(34, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx.dirt, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  dirt.position.set(0, 0.015, 0.8); dirt.receiveShadow = true; dirt.renderOrder = 1; site.add(dirt);

  // papierowy projekt w pierwszym planie (lekko podwinięte rogi)
  const paperGeo = new THREE.PlaneGeometry(1.19, 0.842, 16, 12);
  { const p = paperGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const cx = Math.max(0, Math.abs(x) - 0.42), cy = Math.max(0, Math.abs(y) - 0.3); p.setZ(i, (cx * cx + cy * cy) * 0.9 + Math.abs(x) * 0.012); } paperGeo.computeVertexNormals(); }
  const paperMat = new THREE.MeshStandardMaterial({ map: tx.plan, roughness: 0.85, transparent: true, side: THREE.DoubleSide });
  const paper = new THREE.Mesh(paperGeo, paperMat);
  paper.rotation.set(-Math.PI / 2, 0, 0.12); paper.position.set(-10.35, 0.03, 8.75); paper.receiveShadow = true; paper.castShadow = true;
  scene.add(paper);
  const paperBase = paper.position.clone();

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
  const palletStack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.0).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ map: tx.block, color: '#c56a3c', roughness: 0.9 }));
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
  const edgeCore = new THREE.CylinderGeometry(0.022, 0.022, 1, 6, 1, true).translate(0, 0.5, 0);
  const edgeHalo = new THREE.CylinderGeometry(0.075, 0.075, 1, 8, 1, true).translate(0, 0.5, 0);
  const outlineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.8, 0.45).multiplyScalar(1.6), transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb85c'), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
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
  const brickCol = (r) => new THREE.Color().setHSL(0.045 + r() * 0.012, 0.55 + r() * 0.1, 0.42 + r() * 0.07);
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
  const membraneItems = [], panelItems = [], seamItems = [], roofEdgeItems = [];
  const RW = 2 * H.X + 0.9;
  for (const s of [1, -1]) {
    const c = sp(s, L / 2, 0.2, 0);
    membraneItems.push(item(0.522 + (s < 0 ? 0.006 : 0), 0.03, c, V(RW, 0.01, L), 'growX', { quat: slopeQ(s) }));
  }
  const PW = 0.53, NP = Math.ceil(RW / PW);
  for (let i = 0; i < NP; i++) {
    const x0 = -RW / 2 + i * PW, x1 = Math.min(RW / 2, x0 + PW), w = x1 - x0, xc = (x0 + x1) / 2;
    for (const s of [1, -1]) {
      const t = 0.553 + (i / NP) * 0.066 + (s < 0 ? 0.003 : 0);
      const dir = V(0, -Math.sin(H.pitch), s * Math.cos(H.pitch)).multiplyScalar(1.6);
      panelItems.push(item(t, 0.012, sp(s, L / 2 + 0.02, 0.225, xc), V(w - 0.004, 0.025, L + 0.06), 'slide', { quat: slopeQ(s), dir }));
      seamItems.push(item(t, 0.012, sp(s, L / 2 + 0.02, 0.25, x0 + 0.01), V(0.022, 0.05, L + 0.06), 'slide', { quat: slopeQ(s), dir }));
    }
  }
  // gąsior, wiatrownice, rynny
  roofEdgeItems.push(item(0.624, 0.01, V(0, H.yR + 0.245 / Math.cos(H.pitch) + 0.04, 0), V(RW + 0.04, 0.09, 0.36), 'drop'));
  for (const sx of [-1, 1]) for (const s of [1, -1]) roofEdgeItems.push(item(0.626, 0.012, sp(s, L / 2 + 0.03, 0.16, sx * (RW / 2 + 0.02)), V(0.04, 0.3, L + 0.08), 'drop', { quat: slopeQ(s) }));
  reveals.push(new Reveal(box, M.membrane, membraneItems, { name: 'membrana', cast: false }));
  reveals.push(new Reveal(box, M.roof, panelItems, { name: 'blacha' }));
  reveals.push(new Reveal(box, M.seam, seamItems, { name: 'rabki', cast: false }));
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
      fr.push(item(t, 0.012, sp(1, rw.along + rw.l / 2, 0.29, rw.x), V(rw.w, 0.09, rw.l), 'slide', { quat: slopeQ(1), dir }));
      gl.push(item(t + 0.008, 0.01, sp(1, rw.along + rw.l / 2, 0.345, rw.x), V(rw.w - 0.12, 0.02, rw.l - 0.12), 'slide', { quat: slopeQ(1), dir }));
    });
    reveals.push(new Reveal(box, M.frame, fr, { name: 'okna-dachowe' }));
    reveals.push(new Reveal(box, M.glass, gl, { name: 'okna-dachowe-szyby', cast: false }));
  }
  // światło wewnątrz
  const lights = [[2.6, 2.1, 1.2, 1], [-1.0, 2.1, 2.4, 0.7], [-4.1, 2.1, 2.2, 0.6], [-3.0, 2.1, -2.2, 0.5], [3.4, 2.1, -2.2, 0.5]].map(([x, y, z, k]) => {
    const l = new THREE.PointLight('#ffb468', 0, 14, 2); l.position.set(x, y, z); l.userData.k = k; scene.add(l); return l;
  });
  const lampL = new THREE.PointLight('#ffbd75', 0, 7, 2); lampL.position.set(-2.1, H.y0 + 2.1, H.Z + H.ins + 0.35); scene.add(lampL);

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
  const plMat = new THREE.MeshStandardMaterial({ map: tx.plaster, color: '#f3efe8', roughness: 0.95, clippingPlanes: [plClip], clipShadows: true });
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
  const woodMat = new THREE.MeshStandardMaterial({ map: tx.wood, roughness: 0.7, clippingPlanes: [woodClip], clipShadows: true });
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

  // ----------------------------------------------------------- ogród: ścieżka, krzewy, lampy
  const pathItems = [];
  { const dx = (H.door.u0 + H.door.u1) / 2; let i = 0;
    for (let z = H.Z + H.ins + 0.35; z < 15; z += 0.62, i++) for (const ox of [-0.31, 0.31]) pathItems.push(item(0.83 + i * 0.0018, 0.01, V(dx + ox + (i % 2) * 0.0, 0.03, z), V(0.58, 0.06, 0.58), 'growY'));
  }
  reveals.push(new Reveal(box, M.paving, pathItems, { name: 'sciezka', cast: false }));
  const shrubItems = []; const rs = TX.rng(303);
  const shrubCol = () => new THREE.Color().setHSL(0.25 + rs() * 0.05, 0.3 + rs() * 0.2, 0.45 + rs() * 0.25);
  for (let x = -5.8; x <= 5.8; x += 0.95) { if (x > -2.9 && x < 0.6) continue; shrubItems.push(item(0.846 + (x + 6) * 0.0018, 0.012, V(x, 0, H.Z + 0.95 + rs() * 0.2), V(0.8 + rs() * 0.3, 0.7 + rs() * 0.4, 0.8 + rs() * 0.3), 'scale', { color: shrubCol() })); }
  for (let z = -3.8; z <= 3.8; z += 1.1) for (const sx of [-1, 1]) shrubItems.push(item(0.852 + (z + 4) * 0.002, 0.012, V(sx * (H.X + 0.95), 0, z), V(0.9, 0.8 + rs() * 0.4, 0.9), 'scale', { color: shrubCol() }));
  for (const [x, z, s] of [[-7.6, 6.8, 1.5], [8.2, 7.2, 1.3], [-8.2, -5.5, 2.0], [8.5, -6.0, 1.7]]) shrubItems.push(item(0.858, 0.016, V(x, 0, z), V(s, s * 1.2, s), 'scale', { color: shrubCol() }));
  reveals.push(new Reveal(bushGeo(), M.garden, shrubItems, { name: 'krzewy' }));
  const bollards = [];
  { const dx = (H.door.u0 + H.door.u1) / 2; for (const z of [7.0, 10.5, 14]) bollards.push(item(0.862 + z * 0.0005, 0.01, V(dx - 0.85, 0.35, z), V(0.12, 0.7, 0.12), 'growY')); }
  const bollardMat = M.lamp.clone(); bollardMat.color.set('#1d1f22'); bollardMat.emissive.set('#ff9a48');
  reveals.push(new Reveal(box, bollardMat, bollards, { name: 'slupki' }));
  const wallLamp = new Reveal(box, M.lamp, [item(0.86, 0.01, V(-2.1, H.y0 + 2.2, H.Z + H.ins + 0.06), V(0.14, 0.32, 0.1), 'growY')], { name: 'kinkiet' });
  reveals.push(wallLamp);

  for (const r of reveals) scene.add(r.mesh);

  // ----------------------------------------------------------- środowisko (odbicia nieba w szybach i blasze)
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  function buildEnv() {
    const envScene = new THREE.Scene(); const s2 = makeSky();
    for (const k of Object.keys(sky.u)) s2.u[k].value = sky.u[k].value;
    envScene.add(s2.mesh);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b3a28' })); g.position.y = -2; envScene.add(g);
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.1, 2000); scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;
  }

  // ----------------------------------------------------------- oś czasu: stan sceny = f(p)
  const skyA = { top: '#0a1634', mid: '#2c4475', warm: '#f6b25c', cool: '#b88e6c' };
  const skyB = { top: '#060c22', mid: '#1c2a52', warm: '#ec8a3a', cool: '#8a6462' };
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  let aspect = 16 / 9, lastP = -1;
  function apply(p) {
    p = clamp01(p);
    // światło dnia: złota godzina → zmierzch
    const dusk = smooth(p) * 0.85 + seg(p, 0.86, 1) * 0.15;
    const elev = lerp(16, 5.5, dusk) * DEG;
    const sd = V(Math.sin(SUN_AZ) * Math.cos(elev), Math.sin(elev), Math.cos(SUN_AZ) * Math.cos(elev));
    sun.position.copy(sd).multiplyScalar(80).add(sun.target.position);
    sun.color.set(mix('#ffd3a0', '#ff9850', dusk)); sun.intensity = lerp(4.3, 3.0, dusk);
    hemi.intensity = lerp(1.25, 0.9, dusk); hemi.color.set(mix('#9aa9cf', '#5b6a98', dusk));
    for (const k of ['top', 'mid', 'warm', 'cool']) sky.u[k].value.set(mix(skyA[k], skyB[k], dusk));
    sky.u.sunDir.value.copy(sd);
    renderer.toneMappingExposure = lerp(1.08, 1.02, dusk);
    scene.environmentIntensity = lerp(0.75, 0.5, dusk);

    // faza 1: papier, paliki
    const pf = seg(p, 0.035, 0.11);
    paperMat.opacity = 1 - pf; paper.visible = pf < 0.999;
    paper.position.copy(paperBase).add(V(0.25 * pf, 0.2 * pf, -0.3 * pf)); paper.rotation.z = 0.12 + 0.2 * pf;
    const st = 1 - seg(p, 0.29, 0.33); stakes.visible = st > 0.001; stakes.scale.set(1, Math.max(st, 1e-3), 1);
    // faza 2: obrys
    updateEdges(p);
    // plac budowy
    dirt.material.opacity = seg(p, 0.19, 0.25) * (1 - seg(p, 0.80, 0.87)); dirt.visible = dirt.material.opacity > 0.002;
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
    for (const l of lights) l.intensity = li * 9 * l.userData.k;
    const la = seg(p, 0.875, 0.93);
    lampL.intensity = la * 3.5; M.lamp.emissiveIntensity = la * 2.2; bollardMat.emissiveIntensity = la * 0.55;
    // kamera
    const cam = cameraAt(p, aspect);
    camera.position.copy(cam.pos); camera.lookAt(cam.target); camera.fov = cam.fov; camera.updateProjectionMatrix();
    sky.mesh.position.copy(camera.position);
    // mgła w kolorze horyzontu w kierunku patrzenia — bez szwu między terenem a niebem
    const vd = cam.target.clone().sub(cam.pos); vd.y = 0; vd.normalize();
    const toward = Math.pow((vd.x * Math.sin(SUN_AZ) + vd.z * Math.cos(SUN_AZ)) * 0.5 + 0.5, 2.2);
    scene.fog.color.copy(sky.u.cool.value).lerp(sky.u.warm.value, 0.25 + toward * 0.45).lerp(sky.u.mid.value, 0.35).multiplyScalar(0.78);
    lastP = p;
  }

  function resize(w, h, dpr) {
    aspect = w / Math.max(1, h);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    if (lastP >= 0) apply(lastP);
  }
  function render(p) { if (p !== undefined && p !== lastP) apply(p); renderer.render(scene, camera); }

  apply(0.5); buildEnv(); apply(0);
  return {
    render, resize, renderer, camera, scene,
    // rzut punktu świata na ekran (0–1) — do testów paralaksy
    project(x, y, z, p) { if (p !== undefined) apply(p); camera.updateMatrixWorld(); const v = V(x, y, z).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z }; },
    get progress() { return lastP; },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    dispose() { renderer.dispose(); pmrem.dispose(); envRT?.dispose(); },
  };
}
