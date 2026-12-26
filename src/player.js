// ประกอบนักเตะ: ตัวตนรายคน + วัสดุผิว/ผ้า/ผม + โมเดลใกล้-ไกล
import * as T from 'three';
import { buildBody, buildHead, buildHair, makeSkeleton, FACE, BN, D } from './body.js';
import { R3, makeReal } from './real.js';
import { paintBody, paintHead, bodyNormal, headNormal, hasBump, bumpTex, faceKey, hasFace, putFace, SKINS } from './paint.js';
export { KITS, GKK } from './looks.js';
// ตัวตน: หน้า ผิว ผม เครา รอยสัก ของใส่ รองเท้า สัดส่วน (กว้าง สูง หนา)
const CAST = [
  { face: 0, skin: '#c48a60', hair: 1, hairC: '#120d0c', beard: 1, brow: 1.15, tat: [1, 0], wrist: 2, shoe: '#f6f45a', shoe2: '#14161b', sole: '#b9723a', sz: [1, 1, 1], eye: '#3a1f12', slit: 1 },
  { face: 3, skin: '#5d3925', hair: 5, hairC: '#0b0908', beard: 2, brow: 1, tat: [0, 0], wrist: 3, wc: '#ffffff', shoe: '#ff4b2b', shoe2: '#ffd23f', sole: '#f3efe6', sz: [1.045, 1.03, 1.04], eye: '#24130b', sleeve: 1, grip: '#f5f5f2' },
  { face: 4, skin: '#e2b48f', hair: 3, hairC: '#241611', beard: 0, brow: .9, tat: [0, 0], wrist: 1, shoe: '#39e0ff', shoe2: '#1b2cc4', sole: '#b9723a', sz: [.965, .97, .96], eye: '#3a2115', mole: [.033, .062] },
  { face: 5, skin: '#e6b996', hair: 7, hairC: '#5a3a20', beard: 5, brow: 1.2, tat: [0, 4], wrist: 0, shoe: '#ffffff', shoe2: '#ff2f5e', sole: '#c98a52', sz: [1.01, 1.025, 1], eye: '#4f6f7d', grip: '#f5f5f2' },
  { face: 1, skin: '#b27a50', hair: 0, hairC: '#0e0b0a', beard: 2, brow: 1.25, tat: [3, 1], wrist: 0, shoe: '#17191f', shoe2: '#f6c945', sole: '#b9723a', sz: [1.06, .995, 1.05], eye: '#2c170d', knee: 1 },
  { face: 2, skin: '#cf9870', hair: 6, hairC: '#d6ac5e', beardC: '#3a2616', beard: 1, brow: 1.05, tat: [2, 4], wrist: 2, shoe: '#ff4fa0', shoe2: '#ffffff', sole: '#f3efe6', sz: [.975, 1.01, .97], eye: '#3b2214' },
  { face: 3, skin: '#7a4c31', hair: 2, hairC: '#17100c', beard: 3, brow: 1, tat: [0, 1], wrist: 1, wc: '#ffffff', shoe: '#ffffff', shoe2: '#1fbf8f', sole: '#b9723a', sz: [1.02, 1.015, 1.02], eye: '#26140b' },
  { face: 0, skin: '#d5a077', hair: 4, hairC: '#1a110d', beard: 5, brow: 1.1, tat: [4, 0], wrist: 3, shoe: '#22252d', shoe2: '#ff7a2a', sole: '#c98a52', sz: [.99, 1.0, .985], eye: '#33190e', band: '#ffffff' },
  { face: 4, skin: '#b87f57', hair: 7, hairC: '#0f0c0b', beard: 0, brow: 1, tat: [0, 0], wrist: 0, shoe: '#c6ff3d', shoe2: '#1b1d24', sole: '#f3efe6', sz: [.95, .955, .95], eye: '#2c180e', sleeve: 2 },
  { face: 1, skin: '#925d3c', hair: 1, hairC: '#0c0a09', beard: 4, brow: 1.2, tat: [1, 1], wrist: 0, shoe: '#ff5b2e', shoe2: '#111318', sole: '#b9723a', sz: [1.035, 1.0, 1.03], eye: '#26140b' },
  { face: 5, skin: '#c98f66', hair: 0, hairC: '#120e0c', beard: 1, brow: 1.1, tat: [0, 3], wrist: 1, shoe: '#e9ecf2', shoe2: '#2f6bff', sole: '#c98a52', sz: [1.03, 1.05, 1.02], eye: '#3a2012', glove: '#f7f7f4' },
  { face: 2, skin: '#6b432b', hair: 6, hairC: '#0b0908', beard: 2, brow: 1.05, tat: [0, 0], wrist: 0, shoe: '#14161b', shoe2: '#39e0ff', sole: '#f3efe6', sz: [1.03, 1.055, 1.02], eye: '#24130b', glove: '#f7f7f4' }];
void SKINS;
export const castIdx = (team, gk, role) => gk ? 10 + team : team * 5 + role % 5, castAt = c => ({ seed: c + 1, ...CAST[c] }), castOf = (team, gk, role) => castAt(castIdx(team, gk, role));

// ---------- วัสดุ ----------
const N3 = 'float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
const GLOW = 'float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);float al=max(.04,dot(diffuseColor.rgb,vec3(.33)));float lt=dot(reflectedLight.directDiffuse,vec3(.33))/al;';
function bodyMat(map, nm, flow, col) {
  const m = new T.MeshStandardMaterial({ map, normalMap: nm, normalScale: new T.Vector2(1.15, 1.15), vertexColors: true, envMapIntensity: .85, roughness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.uF = flow; s.uniforms.uK = { value: col }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pt;varying float vPt;varying vec3 vR;uniform vec4 uF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt=pt;vR=position;float hm=pt>.5&&pt<1.5?smoothstep(1.16,.86,position.y)*step(abs(position.x),.23):(pt>1.5&&pt<2.5?smoothstep(.84,.62,position.y)*1.1:0.);float wv=sin(position.x*21.+position.y*17.+uF.x)*.6+sin(position.y*31.-position.z*19.+uF.x*1.7)*.4;transformed+=objectNormal*(wv*uF.y*hm);transformed.z-=uF.z*hm;transformed.x-=uF.w*hm;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPt;varying vec3 vR;uniform vec3 uK[2];').replace('#include <color_fragment>', '#include <color_fragment>\nfloat q_=length(vec2(vR.x*.96,vR.z+.02-(vR.y-1.5)*.28)),rd_=atan(vR.x,vR.z+.02),bk_=smoothstep(-.05,-.02,vR.z),e_=max(q_-mix(.096,.0885,bk_),mix(-.021,-.034,bk_)-(vR.y-1.533+(vR.z+.02)*.34)),ew_=fwidth(e_);if(vPt>.5&&vPt<1.5&&e_<0.){{float in_=smoothstep(-.0032-ew_*.6,-.0026+ew_*.6,e_)*min(1.,.0034/(ew_+.0001));diffuseColor.rgb=mix(uK[0]*(.82+.18*sin(rd_*130.)),uK[1],in_)*vColor;}}').replace('#include <roughnessmap_fragment>', 'float cl_=step(.5,vPt)*step(vPt,3.4),sk_=1.-step(.5,vPt);float roughnessFactor=vPt<.5?.47:vPt<1.5?.58:vPt<2.5?.6:vPt<3.5?.88:vPt<4.5?.3:.5;').replace('#include <opaque_fragment>', GLOW + 'outgoingLight+=diffuseColor.rgb*fr*.42*cl_;outgoingLight+=sk_*(diffuseColor.rgb*vec3(.85,.34,.22)*fr*.4+vec3(.16,.035,.018)*al*smoothstep(0.,.18,lt)*(1.-smoothstep(.18,.62,lt)));\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'body8'; return m;
}
function headMat(map, nm) {
  const m = new T.MeshStandardMaterial({ map, normalMap: nm, normalScale: new T.Vector2(1, 1), vertexColors: true, envMapIntensity: .85, roughness: 1 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float ey_=step(.8,vMapUv.x)*step(vMapUv.y,.296)*step(.09,vMapUv.y);float roughnessFactor=mix(.46,.07,ey_);').replace('#include <normal_fragment_maps>', 'if(ey_<.5){\n#include <normal_fragment_maps>\n}').replace('#include <opaque_fragment>', GLOW + 'outgoingLight+=(1.-ey_)*(diffuseColor.rgb*vec3(.85,.34,.22)*fr*.4+vec3(.16,.035,.018)*al*smoothstep(0.,.18,lt)*(1.-smoothstep(.18,.62,lt)));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'head2'; return m;
}
function hairMat(L, comb) {
  const m = new T.MeshStandardMaterial({ color: L.hairC, vertexColors: true, roughness: .6, envMapIntensity: .5, alphaTest: .5, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    s.uniforms.uC = { value: new T.Vector3(...comb) }; s.uniforms.uB = { value: new T.Color(L.band || '#ffffff') };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sh,ed;attribute vec3 b0;varying float vS,vE;varying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sh;vB=b0;vE=ed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS,vE;varying vec3 vB;uniform vec3 uC,uB;' + N3).replace('#include <alphatest_fragment>', 'vec3 c_=vB*uC;float w_=length(fwidth(c_));float st_=.5+(n3(c_*.3+3.)-.5)*.5+(n3(c_)-.5)*.8*(1.-smoothstep(.45,1.3,w_))+(n3(c_*2.1+7.)-.5)*.5*(1.-smoothstep(.45,1.3,w_*2.1)),bg_=n3(vB*38.);st_=clamp((st_-.5)*1.5+.5,0.,1.);if(vS<-.5){diffuseColor=vec4(uB*(.9+.1*sin(vB.y*3000.)),1.);}else{float a_=smoothstep(-.06,.06,st_-max(vS*.82+.06,1.05-vE*2.6)+step(vS,.01)*step(.42,vE));diffuseColor.a=a_;diffuseColor.rgb=diffuseColor.rgb*mix(.5,1.55,st_)*mix(.8,1.15,bg_)*mix(.55,1.12,max(vS,.0))+.004;}\n#include <alphatest_fragment>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vS<-.5?.85:mix(.5,.72,st_);').replace('#include <normal_fragment_maps>', 'if(vS>-.5){vec3 dx_=dFdx(vViewPosition),dy_=dFdy(vViewPosition);float hx_=dFdx(st_),hy_=dFdy(st_);vec3 r1_=cross(dy_,normal),r2_=cross(normal,dx_);float dt_=dot(dx_,r1_);vec3 g_=sign(dt_)*(hx_*r1_+hy_*r2_)*.0007;normal=normalize(abs(dt_)*normal-clamp(g_,-.9*abs(dt_),.9*abs(dt_)));}').replace('#include <opaque_fragment>', GLOW + 'outgoingLight+=diffuseColor.rgb*fr*.35;\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'hair4'; return m;
}

// ---------- คลังโมเดล: ใกล้ = ละเอียด, ไกล = เบา ----------
const heads = new Map(), headKey = (L, res) => [L.seed, L.k || '', res].join(':'), headTex = (L, res) => { const k = headKey(L, res); let t = heads.get(k); if (t) heads.delete(k); else t = Object.assign(paintHead(L, FACE[L.face], res), { keep: true }); heads.set(k, t); if (heads.size > 28) { const o = heads.keys().next().value; heads.get(o).dispose(); heads.delete(o); } return t; }; export { headTex }; // หน้าคนวาดนานสุด วาดครั้งเดียวใช้ได้ทุกแมตช์
// ชุดที่ลงสีแล้วของแต่ละคน เก็บไว้ใช้ซ้ำ (เตะอีกรอบ/เตรียมไว้ตั้งแต่หน้าตั้งค่า) เก่าสุดทิ้งก่อน
const suits = new Map(); export function bodyTex(kit, L, res, lim) { const k = [kit.id, L.seed, L.k || '', L.num, L.name, L.cap ? 1 : 0, res].join('|'); let t = suits.get(k); if (t) suits.delete(k); else t = Object.assign(paintBody(kit, L, res), { keep: true }); suits.set(k, t); if (suits.size > lim) { const o = suits.keys().next().value; suits.get(o).dispose(); suits.delete(o); } return t; }
const BP = { nb: 0, nh: 0, b: 1, h: 2, hb: 3, r: 4 };
export class Cast {
  constructor(o) { this.o = { near: 1, far: 1.75, hn: 1, hf: 2.1, layers: 9, body: 1024, head: 1024, ...o }; this.c = new Map(); this.q = []; this.fly = new Map(); this.wk = []; this.w = [];
    if (o?.worker !== false) try { // worker ใช้ไม่ได้ (เครื่องเก่า/ถูกบล็อก) → ปั้นในเธรดหลักตอนพักเกมเหมือนเดิม
      const ws = window.__gw || [new Worker(new URL('./geo.worker.js', import.meta.url), { type: 'module' })]; window.__gw = null; for (const w of ws) { if (w.bad) continue; w.n = 0; const bad = w.onerror = () => { const i = this.w.indexOf(w); if (i < 0) return; this.w.splice(i, 1); w.terminate(); for (const [k, j] of this.fly) if (j.w === w) { this.fly.delete(k); this.q.unshift(j); } this.wake(); };
        const tm = w.ok ? 0 : setTimeout(bad, 12000); w.onmessage = ({ data: d }) => { clearTimeout(tm); if (d.ok) return; w.n--; this.fly.delete(d.key); if (d.face) putFace(d.key, d.px); else if (d.px) bumpTex(d.key, d.px, d.n); else if (!this.c.has(d.key)) { const g = new T.BufferGeometry(); for (const n in d.at) g.setAttribute(n, new T.BufferAttribute(...d.at[n])); g.setIndex(new T.BufferAttribute(d.ix, 1)); if (d.key[0] !== 'r') g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 2.2); this.c.set(d.key, g); this.dirty = (this.dirty || 0) + 1; } this.pump(); this.wake(); }; this.w.push(w); }
    } catch { this.w = []; } }
  slim() { while (this.w.length > 1 && !this.w[this.w.length - 1].n) this.w.pop().terminate(); } // ปั้นชุดใหญ่เสร็จแล้ว เหลือไว้ตัวเดียวพอ คืนหน่วยความจำให้มือถือ
  wake() { const l = this.wk; this.wk = []; for (const f of l) f(); }
  job(kind, id, near) { // ระดับ: true ใกล้ · false ไกล · 'low' ตัวเล็กบนจอ · 'sh' เงากับเงาสะท้อนเท่านั้น
    const o = this.o, v = near === 'low' ? 2 : near === 'sh' ? 3 : near ? 0 : 1; return { key: kind + id + 'nfls'[v], kind, id, a: (kind === 'b' ? [o.near, o.far, 2.7, 4.2] : kind === 'h' ? [o.hn, o.hf, 3.2, 5] : [1, 1.7, 2.1, 3])[v], b: [o.layers, 2, 1, 1][v] };
  }
  mk(j) { if (this.has(j)) return; if (j.kind === 'hb') { headTex(j.L, this.o.head); return; } if (j.kind === 'nb') bodyNormal(!!j.id, j.a); else if (j.kind === 'nh') headNormal(j.a); else this.c.set(j.key, j.kind === 'b' ? buildBody(j.a, !!j.id) : j.kind === 'h' ? buildHead(FACE[j.id], j.a) : buildHair(j.id, j.a, j.b)); }
  has(j) { return this.c.has(j.key) || hasBump(j.key) || j.kind === 'hb' && (hasFace(j.key) || heads.has(headKey(j.L, this.o.head))); }
  face(L) { const n = this.o.head / 2; return { key: faceKey(L, n), kind: 'hb', id: 0, a: n, L }; }
  geo(kind, id, near) { // ยังไม่มีแบบที่ขอ → ใช้แบบไกลไปก่อนแล้วเข้าคิวปั้น
    const j = this.job(kind, id, near), g = this.c.get(j.key); if (g) return g; if (near === false || near === 'sh' || near === 'low' && !this.w.length) { this.mk(j); return this.c.get(j.key); }
    if (!this.fly.has(j.key) && !this.q.some(q => q.key === j.key)) this.q.push(j); return this.geo(kind, id, false);
  }
  pump(idle = true) { if (this.w.length) { while (this.q.length) { const w = this.w.reduce((a, b) => b.n < a.n ? b : a); if (w.n > 1) break; const j = this.q.shift(); if (this.has(j) || this.fly.has(j.key)) continue; j.w = w; w.n++; this.fly.set(j.key, j); w.postMessage({ key: j.key, kind: j.kind, id: j.id, a: j.a, b: j.b, L: j.L }); } return false; } if (!idle) return false; const j = this.q.shift(); if (!j) return false; this.mk(j); this.dirty = (this.dirty || 0) + 1; return true; }
  parts(list, lv = [false, 'low', 'sh']) { // ชิ้นส่วนทั้งหมดที่คนกลุ่มนี้ต้องใช้ เรียงจากชิ้นที่ปั้นนานสุด
    const o = this.o, m = new Map(), add = j => m.set(j.key, j), bn = o.nm || o.body, hn = min(512, o.head); for (const L of list) { const gk = L.gk ? 1 : 0; add({ key: `nb${gk}:${bn}`, kind: 'nb', id: gk, a: bn }); for (const n of lv) { add(this.job('b', gk, n)); add(this.job('h', L.face, n)); add(this.job('r', L.hair, n)); } add(this.face(L)); } add({ key: 'nh:' + hn, kind: 'nh', id: 0, a: hn });
    return [...m.values()].filter(j => !this.has(j)).sort((a, b) => BP[a.kind] - BP[b.kind]);
  }
  ask(js) { for (const j of js) if (!this.has(j) && !this.fly.has(j.key) && !this.q.some(q => q.key === j.key)) this.q.push(j); this.pump(false); }
  async need(js, rest) { this.ask(js); while (!js.every(j => this.has(j))) { if (this.w.length) await new Promise(r => this.wk.push(r)); else { this.mk(js.find(j => !this.has(j))); await rest(); } } } // รอจนครบ: มี worker = รอเฉย ๆ, ไม่มี = ปั้นเองทีละชิ้นแล้วพักให้จอขยับ
  *warm(list) { // เตรียมของหนักไว้ทีละชิ้นระหว่างอยู่หน้าเมนู พอกดเริ่มจะได้เข้าสนามทันที (คืน 1 = กำลังรอ worker)
    this.ask(this.parts(list)); for (const L of list) yield* this.head(L); for (const j of this.parts(list)) while (!this.has(j)) { if (this.w.length) yield 1; else { this.mk(j); yield 0; } }
  }
  *head(L) { // หน้าคน: worker คิดสีผิว เธรดหลักวาดตา คิ้ว ปาก ทับ
    const j = this.face(L); this.ask([j]); while (this.w.length && !this.has(j)) yield 1; headTex(L, this.o.head); yield 0;
  }
  owns(g) { if (g.keep) return true; for (const v of this.c.values()) if (v === g) return true; return false; }
  make(kit, L) {
    if (this.real && R3.ok) return makeReal(kit, L, bodyTex(kit, L, this.o.body, this.o.keep || 24)); const o = this.o, flow = { value: new T.Vector4(0, 0, 0, 0) }, bones = makeSkeleton(), sk = new T.Skeleton(bones), body = new T.SkinnedMesh(this.geo('b', kit.gk ? 1 : 0), bodyMat(bodyTex(kit, L, o.body, o.keep || 24), bodyNormal(!!kit.gk, o.nm || o.body), flow, [new T.Color(kit.collar), new T.Color(kit.b)])), head = new T.SkinnedMesh(this.geo('h', L.face), headMat(headTex(L, o.head), headNormal(min(512, o.head)))), hair = new T.Mesh(this.geo('r', L.hair), hairMat(L, HC(L.hair)));
    body.add(bones[0]); body.updateMatrixWorld(true); body.bind(sk); head.bind(sk, body.bindMatrix); bones[BN.head].add(hair); const g = new T.Group(); g.add(body, head); g.scale.set(...L.sz); for (const m of [body, head, hair]) { m.receiveShadow = true; m.frustumCulled = false; }
    const lm = m => new T.MeshLambertMaterial({ map: m.map, color: m.color, vertexColors: true }), lb = new T.SkinnedMesh(this.geo('b', kit.gk ? 1 : 0, 'sh'), lm(body.material)), lh = new T.SkinnedMesh(this.geo('h', L.face, 'sh'), lm(head.material)), lr = new T.Mesh(this.geo('r', L.hair, 'sh'), lm(hair.material)); lb.bind(sk, body.bindMatrix); lh.bind(sk, body.bindMatrix); bones[BN.head].add(lr); g.add(lb, lh); for (const m of [lb, lh, lr]) { m.frustumCulled = false; m.castShadow = true; m.layers.set(1); } // หุ่นเบา: เงาและเงาสะท้อนเท่านั้น
    const p = { g, m: body, head, hair, b: bones, flow, k: L.sz[1], L, near: null }; p.lod = near => { if (p.near === near && p.dv === this.dirty) return; p.near = near; p.dv = this.dirty; const l = near === 'low' || !near && this.lite ? 'low' : near; body.geometry = this.geo('b', kit.gk ? 1 : 0, l); head.geometry = this.geo('h', L.face, l); hair.geometry = this.geo('r', L.hair, l); }; p.lod(false);
    let fz = 0, fx = 0; p.wind = (r, dt, t) => { const sn = Math.sin(r.h), cs = Math.cos(r.h), vf = r.vx * sn + r.vz * cs, vl = r.vx * cs - r.vz * sn, v = Math.hypot(r.vx, r.vz), k = 1 - Math.exp(-dt * 7); fz += (vf * .0021 - fz) * k; fx += (vl * .0021 - fx) * k; flow.value.set(t * (5 + v * 1.6), min(.0075, .0012 + v * .001), fz, fx); };
    return p;
  }
}
const min = Math.min;
import { HAIR } from './body.js'; const HC = i => HAIR[i].comb; void D;
