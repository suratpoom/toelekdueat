// ภาพสมจริง (เลือกเปิดเอง): หุ่นคนจริงจาก Microsoft Rocketbox (MIT) ดัดเข้าโครงกระดูกของเกม ใส่ชุดทีมเดิม + ท่าเดิน/วิ่งจากคนจริง
import * as T from 'three';
import { makeSkeleton, BN, D } from './body.js';
import { GAIT, KICK } from './moves.js';
export const R3 = { ok: false, g: null,  t: {}, wait: null };
const DIR = new URL('../assets/', import.meta.url), TY = { i2: Int16Array, i1: Int8Array, u2: Uint16Array, u1: Uint8Array };
const again = async f => { for (let k = 0; ; k++) try { return await f(k); } catch (e) { if (k > 2) throw e; await new Promise(r => setTimeout(r, 500 * 3 ** k)); } }; // เน็ตสะดุดไฟล์ขาด ลองใหม่ 3 ครั้ง
export function loadReal(r) { // โหลดครั้งเดียว ราว 1 MB เฉพาะคนที่เปิดใช้
  return R3.wait ??= (async () => {
    const tl = new T.TextureLoader(), url = (n, k) => new URL(n + (k ? '?r=' + k : ''), DIR).href, tx = async (n, srgb, ch) => { const t = await again(k => tl.loadAsync(url(n + '.webp', k))); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.channel = ch; t.keep = true; r?.initTexture(t); R3.t[n] = t; };
    const [b] = await Promise.all([again(k => fetch(url('real.bin', k)).then(x => { if (!x.ok) throw Error('real.bin ' + x.status); return x.arrayBuffer(); })), tx('bd', false, 1), tx('bn', false, 1), tx('h0', true, 0), tx('h0n', false, 0), tx('h1', true, 0), tx('h1n', false, 0), tx('x1', true, 0)]);
    const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, get = ([p, c, t]) => new TY[t](b.slice(o + p, o + p + c * TY[t].BYTES_PER_ELEMENT)); R3.g = {};
    for (const k in h.m) {
      const g = new T.BufferGeometry(), m = h.m[k]; for (const a in m) { const v = get(m[a]), s = m[a][3]; if (a === 'index') g.setIndex(new T.BufferAttribute(v, 1)); else if (a === 'position') g.setAttribute(a, new T.BufferAttribute(Float32Array.from(v, x => x / 16000), 3)); else if (a === 'pt') g.setAttribute(a, new T.BufferAttribute(Float32Array.from(v), 1)); else g.setAttribute(a, new T.BufferAttribute(v, s, a !== 'skinIndex')); }
      g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 2.2); g.keep = true; if (k === 'x1') { g.translate(-D.head[0], -D.head[1], -D.head[2]); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); } R3.g[k] = g;
    }
    R3.ok = true;
  })().catch(e => { R3.wait = null; throw e; });
}
// ---------- ท่าวิ่งจากคนจริง: 4 ความเร็ว × 32 จังหวะ × 29 ค่า ----------
const GN = 32, GP = 29, Q = new Float32Array(GP + 1);
const gk4 = w => { const w2 = w * w, w3 = w2 * w; KC[0] = (-w + 2 * w2 - w3) / 2; KC[1] = (2 - 5 * w2 + 3 * w3) / 2; KC[2] = (w + 4 * w2 - 3 * w3) / 2; KC[3] = (w3 - w2) / 2; }, KC = [0, 0, 0, 0], FC = [[9, 10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20]]; // ถ่วงน้ำหนัก 4 จังหวะข้างเคียงให้เส้นทางโค้งเนียน
export function footAt(ph, v, s, out) { // เฉพาะเท้าข้างเดียว: x y z(ต่อความยาวก้าว) มุม ปลายเท้า เข่า
  const V = GAIT.v; let i = 0; while (i < 2 && v > V[i + 1]) i++; const k = Math.min(1, Math.max(0, (v - V[i]) / (V[i + 1] - V[i]))), x = (ph - Math.floor(ph)) * GN, a = Math.floor(x) % GN; gk4(x - Math.floor(x)); for (let n = 0; n < 6; n++) { const p = FC[s][n]; let t = 0; for (let q = 0; q < 4; q++) { const j = ((a + q - 1 + GN) % GN) * GP + p; t += KC[q] * (GAIT.d[i * GN * GP + j] * (1 - k) + GAIT.d[(i + 1) * GN * GP + j] * k); } out[n] = t; } return out;
}
export function gaitAt(ph, v) {
  const G = GAIT, V = G.v; let i = 0; while (i < 2 && v > V[i + 1]) i++; const k = Math.min(1, Math.max(0, (v - V[i]) / (V[i + 1] - V[i]))), x = (ph - Math.floor(ph)) * GN, a = Math.floor(x) % GN, w = x - Math.floor(x), w2 = w * w, w3 = w2 * w, c = [(-w + 2 * w2 - w3) / 2, (2 - 5 * w2 + 3 * w3) / 2, (w + 4 * w2 - 3 * w3) / 2, (w3 - w2) / 2];
  for (let p = 0; p < GP; p++) { let s = 0; for (let q = 0; q < 4; q++) { const j = ((a + q - 1 + GN) % GN) * GP + p; s += c[q] * (G.d[i * GN * GP + j] * (1 - k) + G.d[(i + 1) * GN * GP + j] * k); } Q[p] = s; } Q[GP] = G.st[i] * (1 - k) + G.st[i + 1] * k; return Q;
}
// ---------- ท่าเตะจากคนจริง (CMU Mocap): 0 ยิงเต็มแรง 1 ยิงเลียด 2 เปิดโด่ง · จาก GameplayFootball: 3 ยืนโหม่ง 4 กระโดดโหม่ง · 26 จังหวะ × 30 ค่า · u = วินาทีนับจากเท้าโดนบอล ----------
const KP = 30;
export function kickAt(c, u, Q) {
  const G = KICK, n = G.n, x = Math.min(n - 1.001, Math.max(0, (u - G.t0) / G.dt)), a = Math.floor(x), w = x - a, w2 = w * w, w3 = w2 * w, k = [(-w + 2 * w2 - w3) / 2, (2 - 5 * w2 + 3 * w3) / 2, (w + 4 * w2 - 3 * w3) / 2, (w3 - w2) / 2], at = q => (c * n + Math.min(n - 1, Math.max(0, a + q - 1))) * KP;
  const i0 = at(0), i1 = at(1), i2 = at(2), i3 = at(3), d = G.d; for (let p = 0; p < KP; p++) Q[p] = d[i0 + p] * k[0] + d[i1 + p] * k[1] + d[i2 + p] * k[2] + d[i3 + p] * k[3]; return Q;
}
// ---------- วัสดุ ----------
const lin = c => new T.Color(c), MU = [[.8118, .5608, .451], [.6941, .451, .3137]], MH = [[.2314, .1569, .1059], [.0627, .0431, .0314]], rel = (hex, mu, lo, hi) => { const a = new T.Color(hex), b = new T.Color().setRGB(...mu, T.SRGBColorSpace); return new T.Vector3(...['r', 'g', 'b'].map(k => Math.min(hi, Math.max(lo, a[k] / b[k])))); };
const RIM = 'float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);float al=max(.04,dot(diffuseColor.rgb,vec3(.33)));float lt=dot(reflectedLight.directDiffuse,vec3(.33))/al;';
const SSS = 'outgoingLight+=SK*(diffuseColor.rgb*vec3(.8,.34,.22)*fr*.32+vec3(.13,.03,.016)*al*smoothstep(0.,.18,lt)*(1.-smoothstep(.18,.62,lt)));';
function bodyMat(map, kit, L, flow) {
  const m = new T.MeshStandardMaterial({ map, normalMap: R3.t.bn, normalScale: new T.Vector2(1.1, 1.1), envMapIntensity: .85, roughness: 1 }), trim = kit.collar || kit.b;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uD: { value: R3.t.bd }, uF: flow, uT: { value: lin(trim) }, uS: { value: [lin(L.shoe), lin(L.shoe2)] } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pt;varying float vPt;uniform vec4 uF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt=pt;float hm=pt>.5&&pt<1.5?smoothstep(1.16,.9,position.y)*step(abs(position.x),.23):(pt>1.5&&pt<2.5?smoothstep(.84,.62,position.y)*1.1:0.);float wv=sin(position.x*21.+position.y*17.+uF.x)*.6+sin(position.y*31.-position.z*19.+uF.x*1.7)*.4;transformed+=objectNormal*(wv*uF.y*hm);transformed.z-=uF.z*hm;transformed.x-=uF.w*hm;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPt;uniform sampler2D uD;uniform vec3 uT,uS[2];')
      .replace('#include <color_fragment>', 'vec3 dt=texture2D(uD,vNormalMapUv).rgb*2.;float tr=texture2D(normalMap,vNormalMapUv).b;float SK=1.-step(.5,vPt),SH=step(3.5,vPt)*step(vPt,4.5),CL=1.-SK-SH;if(SH>.5){float q=smoothstep(.22,.55,dt.g);diffuseColor.rgb=mix(uS[1]*.55,uS[0],q)*(.35+.65*pow(max(dt.g,.0),1.4));}else{diffuseColor.rgb=mix(diffuseColor.rgb,uT,smoothstep(.35,.65,tr)*CL);diffuseColor.rgb*=pow(max(dt,vec3(.0)),vec3(SK>.5?1.7:1.9));}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=SK>.5?.5:SH>.5?.34:.7;')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=normalize(tbn*mapN);')
      .replace('#include <opaque_fragment>', RIM + SSS + 'outgoingLight+=diffuseColor.rgb*fr*.36*CL;\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'rb3'; return m;
}
// หน้า 6 แบบ = [ผสมหน้าอีกคนกี่ส่วน, กรามกว้าง, หัวกว้าง, จมูกโด่ง] · เครา 6 แบบ = [กรอบหน้า, รอบปาก, คาง, ไล่ระดับ]
const SHAPE = [[0, 0, 0, 0], [.3, .07, .01, 0], [.15, -.06, -.03, .002], [.55, .02, .03, -.001], [.4, -.03, .02, -.003], [.1, 0, -.02, .006]], BEARD = [[0, 0, 0, 0], [.42, .42, 0, 0], [.9, .9, 0, 0], [0, .88, .4, 0], [0, 0, .9, 0], [.8, .55, 0, 1]];
function faceMat(k, L) {
  const m = new T.MeshStandardMaterial({ map: R3.t['h' + k], normalMap: R3.t['h' + k + 'n'], normalScale: new T.Vector2(1, 1), envMapIntensity: .8, roughness: 1 }), sh = SHAPE[L.face] || SHAPE[0], hc = lin(L.hairC), sc = lin(L.skin), Y = c => c.r * .21 + c.g * .72 + c.b * .07, mh = Y(new T.Color().setRGB(...MH[k], T.SRGBColorSpace)); if (!L.hair) hc.lerp(sc, .3);
  const mo = new T.Color().setRGB(...MU[k], T.SRGBColorSpace), ot = new T.Color().setRGB(...MU[1 - k], T.SRGBColorSpace);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uK: { value: rel(L.skin, MU[k], .04, 1.6) }, uH: { value: hc }, uB: { value: L.beardC ? lin(L.beardC) : hc.clone().multiplyScalar(.7) }, uW: { value: new T.Vector4(...(BEARD[L.beard | 0] || BEARD[0])) }, uL: { value: mh }, uO: { value: R3.t['h' + (1 - k)] }, uR: { value: new T.Vector3(mo.r / ot.r, mo.g / ot.g, mo.b / ot.b) }, uG: { value: new T.Vector4(...sh) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float h=smoothstep(1.55,1.62,position.y),u=smoothstep(1.66,1.74,position.y);transformed.x*=1.+h*mix(uG.y,uG.z,u);vec2 q=(position.xy-vec2(0.,1.652))/vec2(.016,.024);transformed.z+=uG.w*exp(-dot(q,q))*step(.09,position.z);}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uK,uH,uB,uR;uniform vec4 uW,uG;uniform float uL;uniform sampler2D uO;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}')
      .replace('#include <color_fragment>', `vec2 px=vec2(vMapUv.x,1.-vMapUv.y)*800.;float xm=min(px.x,800.-px.x),nb=step(xm<300.?494.+(xm-75.)*.41:612.,px.y);float hr=texture2D(normalMap,vNormalMapUv).b,ey=step(px.x,296.)*nb;vec2 fp=vec2(abs(px.x-400.),px.y);${k ? 'float lk=nb*max(step(90.,px.x)*step(px.y,600.+(px.x-95.)*.65)*ey,step(336.,px.x));hr=max(hr,lk);ey*=1.-lk;' : ''}
float fw=(1.-smoothstep(80.,125.,fp.x))*smoothstep(150.,190.,fp.y)*(1.-smoothstep(360.,400.,fp.y))*uG.x;diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uO,vMapUv).rgb*uR,fw);
float lm=dot(diffuseColor.rgb,vec3(.21,.72,.07));vec3 hC=uH*clamp(lm/uL,.25,1.9),sC=diffuseColor.rgb*uK;
vec2 lp=(fp-vec2(0.,322.))/vec2(38.,15.),rg=(fp-vec2(0.,335.))/vec2(56.,50.),cn=(fp-vec2(0.,366.))/vec2(40.,26.);float li=1.-smoothstep(.75,1.15,length(lp)),yl=mix(352.,262.,smoothstep(50.,160.,fp.x)),fu=smoothstep(yl-8.,yl+16.,fp.y)*(1.-smoothstep(388.,424.,fp.y))*(1.-smoothstep(168.,186.,fp.x)),go=(1.-smoothstep(.8,1.06,length(rg)))*smoothstep(287.,297.,fp.y),ch=1.-smoothstep(.75,1.1,length(cn));
float bd=max(max(fu*uW.x*mix(1.,smoothstep(262.,372.,fp.y),uW.w),go*uW.y),ch*uW.z)*(1.-li)*(1.-ey);bd*=.62+.38*hs(floor(vMapUv*vec2(900.,420.)));
float SK=(1.-ey)*(1.-hr)*(1.-bd);diffuseColor.rgb=mix(mix(mix(sC,uB*(.7+.6*lm/(lm+.2)),bd),hC,hr),diffuseColor.rgb*.62,ey);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.52,.92,max(hr,bd)),.14,ey);')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);')
      .replace('#include <opaque_fragment>', RIM + SSS + 'outgoingLight=mix(outgoingLight,min(outgoingLight,diffuseColor.rgb*2.4),hr);\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'rf7' + k; return m;
}
function lockMat(L) { // เส้นเดรด: ใช้น้ำหนักสว่างมืดจากภาพ ใส่สีผมที่เลือก
  const m = new T.MeshStandardMaterial({ map: R3.t.x1, alphaTest: .4, side: T.DoubleSide, roughness: .95, envMapIntensity: .3 });
  m.onBeforeCompile = s => { s.uniforms.uH = { value: lin(L.hairC) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uH;').replace('#include <color_fragment>', 'diffuseColor.rgb=uH*clamp(dot(diffuseColor.rgb,vec3(.21,.72,.07))/0.0055,.3,1.9);'); }; m.customProgramCacheKey = () => 'rl1'; return m;
}
const LONG = new Set([2, 4, 5]); // หยิกฟู มัดจุก ถักแถว → คนผมเดรด ที่เหลือ → คนผมสั้น
export function makeReal(kit, L, map) {
  const flow = { value: new T.Vector4() }, bones = makeSkeleton(), sk = new T.Skeleton(bones), k = LONG.has(L.hair) ? 1 : 0, G = R3.g, body = new T.SkinnedMesh(G.body, bodyMat(map, kit, L, flow)), head = new T.SkinnedMesh(G['h' + k], faceMat(k, L)); body.add(bones[0]); body.updateMatrixWorld(true); body.bind(sk); head.bind(sk, body.bindMatrix);
  const g = new T.Group(); g.add(body, head); g.scale.set(...L.sz); const all = [body, head]; let hair = null; if (k) { hair = new T.Mesh(G.x1, lockMat(L)); bones[BN.head].add(hair); all.push(hair); }
  for (const m of all) { m.receiveShadow = m.castShadow = true; m.frustumCulled = false; m.layers.enable(1); }
  let fz = 0, fx = 0; return { g, m: body, head, hair, b: bones, flow, k: L.sz[1], L, near: null, real: true, lod() { }, wind(r, dt, t) { const sn = Math.sin(r.h), cs = Math.cos(r.h), vf = r.vx * sn + r.vz * cs, vl = r.vx * cs - r.vz * sn, v = Math.hypot(r.vx, r.vz), q = 1 - Math.exp(-dt * 7); fz += (vf * .0021 - fz) * q; fx += (vl * .0021 - fx) * q; flow.value.set(t * (5 + v * 1.6), Math.min(.0065, .001 + v * .0009), fz, fx); } };
}
