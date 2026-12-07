// Otoczenie jest zakotwiczone w świecie. Wyłącznie chmury znajdują się w nieskończoności.
import * as THREE from 'three';
import { rng } from './tekstury.mjs';

export async function landscapeMaps(tier) {
  const loader = new THREE.TextureLoader();
  const low = tier === 'low';
  async function load(name, data = false, repeat = false) {
    const url = new URL('../landscape/' + name + '.webp', import.meta.url);
    const texture = await loader.loadAsync(url.href);
    if (!data) texture.colorSpace = THREE.SRGBColorSpace;
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = low ? 1 : 4;
    return texture;
  }
  const [woods, sky, lawn, soil, lawnNormal, soilNormal] = await Promise.all([
    load(tier === 'high' ? 'las' : 'las-maly'), load('niebo'),
    load('trawa', false, true), load('grunt', false, true),
    low ? null : load('trawa-normal', true, true), low ? null : load('grunt-normal', true, true)
  ]);
  return { woods, sky, lawn, soil, lawnNormal, soilNormal };
}

export function woodland(scene, maps) {
  const g = new THREE.CylinderGeometry(64, 64, 21, 128, 1, true);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getX(i), pos.getZ(i));
    const radius = 1 + .11 * Math.sin(3*a) + .08 * Math.cos(5*a);
    pos.setXYZ(i, pos.getX(i)*radius, pos.getY(i) + 9.7, pos.getZ(i)*radius);
  }
  maps.woods.wrapS=THREE.RepeatWrapping;
  maps.woods.repeat.x=3;
  const trees = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    map: maps.woods, side: THREE.BackSide, alphaTest: .39, toneMapped: false,
    color: '#b3b4a0', fog: false
  }));
  trees.rotation.y = 1.53;
  scene.add(trees);
  return trees;
}

// Pojedyncze liście i rozwidlenia bliskich drzew mają objętość z każdego kierunku kamery.
function leafyCrown(random, count) {
  const vertices = [], colors = [], indices = [];
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const az = random() * Math.PI * 2, h = random()*2-1;
    const radial = Math.sqrt(1-h*h) * Math.cbrt(random());
    const x = Math.cos(az)*radial, z = Math.sin(az)*radial;
    const width = .035 + random()*.057, length = width * (1.3+random());
    const angle = random()*Math.PI, dx = Math.cos(angle)*width, dz = Math.sin(angle)*width;
    const y = h*.78, tip = (random()-.5)*length;
    const start = vertices.length/3;
    vertices.push(x-dx,y,z-dz, x-dz,y+tip,z+dx, x+dx,y+length,z+dz, x+dz,y+tip*.4,z-dx);
    c.setHSL(.19 + random()*.055, .32+random()*.17, .18 + .16*(h+1)/2 + random()*.13, THREE.SRGBColorSpace);
    for(let n=0;n<4;n++) colors.push(c.r,c.g,c.b);
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

export function grove(scene, low) {
  const random = rng(942), branches = [], clusters = [];
  const vec = (x,y,z) => new THREE.Vector3(x,y,z);
  const up = vec(0,1,0);
  function branch(a,b,r) {
    const v = b.clone().sub(a);
    branches.push(new THREE.Matrix4().compose(a.clone().lerp(b,.5),
      new THREE.Quaternion().setFromUnitVectors(up,v.clone().normalize()), vec(r,v.length(),r)));
  }
  function crown(p,s) {
    clusters.push(new THREE.Matrix4().compose(p,
      new THREE.Quaternion().setFromAxisAngle(up,random()*6.28), vec(s,s*(.75+random()*.4),s)));
  }
  for(const [x,z,height] of [[-26,-3,11],[-19,-19,10],[5,-29,13],[25,-18,12],[25,8,10],[-33,12,11],[16,-36,12],[-8,-37,10],[37,-3,13]]) {
    const base=vec(x,0,z), lean=(random()-.5)*.8;
    const axis=t=>vec(x+lean*t*t,height*t,z+.55*t*t);
    branch(base,axis(.63),height*.016); branch(axis(.60),axis(1),height*.009);
    for(let i=0;i<16;i++) {
      const t=.28+i*.038, a=i*2.399+random()*.8;
      const len=(1.03-t)*height*(.35+random()*.18)+.6;
      const start=axis(t), bend=start.clone().add(vec(Math.sin(a)*len*.6,len*.06,Math.cos(a)*len*.6));
      const end=bend.clone().add(vec(Math.sin(a)*len*.43,len*.64,Math.cos(a)*len*.43));
      branch(start,bend,.055*(1-t)+.014);branch(bend,end,.034);
      crown(end,len*.41+.43);
      for(const side of [-1,1]) {
        const tip=bend.clone().add(vec(Math.sin(a+side*.65)*len*.52,len*.5,Math.cos(a+side*.65)*len*.52));
        branch(bend,tip,.023);crown(tip,len*.29+.25);
      }
    }
  }
  function batch(geometry,material,list,name,shadow) {
    const m=new THREE.InstancedMesh(geometry,material,list.length);
    list.forEach((v,i)=>m.setMatrixAt(i,v)); m.name=name; m.castShadow=shadow; scene.add(m);
  }
  batch(new THREE.CylinderGeometry(.62,1,1,5),new THREE.MeshStandardMaterial({color:'#69584a',roughness:1}),branches,'pnie-i-galezie',false);
  batch(leafyCrown(random,low?48:95),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),clusters,'liscie',false);
}

// Łukowate źdźbła i kłosy. Ta sama kępa w różnych skalach zasila rabaty i trawnik.
export function grassClump(seed, count) {
  const rand=rng(seed), verts=[], cols=[];
  const base=new THREE.Color('#334125'), tip=new THREE.Color('#b6a66f');
  for(let i=0;i<count;i++) {
    const a=rand()*Math.PI*2, r=Math.sqrt(rand())*.27, h=.19+rand()*.45;
    const x=Math.cos(a)*r,z=Math.sin(a)*r, bend=.07+r*.85,w=.007+rand()*.012;
    const dx=Math.cos(a),dz=Math.sin(a), sx=dz*w,sz=-dx*w;
    const mid=[x+dx*bend*.36,h*.67,z+dz*bend*.36], end=[x+dx*bend,h,z+dz*bend];
    verts.push(x-sx,0,z-sz,x+sx,0,z+sz,...mid,x+sx,0,z+sz,mid[0]+sx,mid[1],mid[2]+sz,...mid,...mid,mid[0]+sx,mid[1],mid[2]+sz,...end);
    for(const t of [0,0,.62,0,.62,.62,.62,.62,1]) {const c=base.clone().lerp(tip,t*(.45+rand()*.55));cols.push(c.r,c.g,c.b);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;
}

export function siteSoil(maps) {
  const positions=[], colors=[], uv=[], indices=[];
  const rings=8, n=112;
  for(let ring=0;ring<=rings;ring++) for(let j=0;j<=n;j++) {
    const a=j/n*Math.PI*2, r=ring/rings*(1+.04*Math.sin(5*a)+.035*Math.cos(9*a));
    const x=Math.cos(a)*r*19,z=Math.sin(a)*r*17;
    positions.push(x,.022,z);uv.push(x/3.5,z/3.5);
    colors.push(1,1,1,Math.min(1,(rings-ring)/1.3));
    if(ring && j) {const i=ring*(n+1)+j; indices.push(i,i-1,i-n-2,i,i-n-2,i-n-1);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));g.setIndex(indices);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:maps.soil, normalMap:maps.soilNormal,
    normalScale:new THREE.Vector2(.47,.47),vertexColors:true,transparent:true,depthWrite:false,roughness:.96,side:THREE.DoubleSide}));
  m.receiveShadow=true;m.renderOrder=1;return m;
}
