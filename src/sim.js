// ตัวจำลองเกม: ไม่มีภาพ ไม่มีเสียง รันเหมือนกันทุกเครื่อง (host คุมผล, เครื่องเพื่อนเดาล่วงหน้าด้วยโค้ดชุดเดียวกัน)
// แกน x = ความยาวสนาม, z = ความกว้าง, y = สูง · ทีม 0 บุก +x, ทีม 1 บุก -x · heading h: หน้าไปทาง (sin h, cos h)
export const DT = 1 / 60, BR = 0.11, GW = 1.5, GH = 2.0, GD = 1.05, GRAV = 9.81;
export const A = { NONE: 0, SHOT: 1, PASS: 2, LOB: 3, HEAD: 4, TACKLE: 5, SLIDE: 6, STEP: 7, CUT: 8, DRAG: 9, ROUL: 10, STUMBLE: 11, FALL: 12, DIVE: 13, CATCH: 14, THROW: 15, CELEB: 16, SAD: 17, ULT: 18, FREEZE: 19, SIDE: 20, THRU: 21, CHEST: 22, PANNA: 23, FLICK: 24, VOLLEY: 25, BIKE: 26, HEEL: 27 }; // THRU = คำสั่งส่งทะลุช่อง (ท่าเตะใช้ PASS)
export const BT = { SHOOT: 1, PASS: 2, LOB: 4, SKILL: 8, SPRINT: 16, ULT: 32, AUTO: 64, THRU: 128, CALL: 256, FLICK: 512, PANNA: 1024 }; // AUTO = เปิดสลับตัวอัตโนมัติ
export const DUR = [0, .52, .36, .46, .55, .42, .95, .46, .38, .44, .58, .8, 1.3, 1.12, .66, .5, 9, 9, .95, 1.8, .72, 0, .5, .6, .92, .58, 1.5, .36];
export const GKLOW = .86; // พุ่งบล็อกลูกเลียด (ไถลเข่าเหยียดขา) ลุกไวกว่าพุ่งเต็มตัว
export const TC = [0, .15, .09, .13, .14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .2, 0, 0, .62, 0, 0, 0, 0, 0, 0, .13, .26, .07]; // เวลาที่เท้าโดนบอล
export const COURTS = { 1: { L: 24, W: 14 }, 2: { L: 28, W: 16 }, 3: { L: 32, W: 18 }, 5: { L: 40, W: 20 } };
const FORM = {
  1: [[-.15, 0]], 2: [[-.4, -.12], [.18, .25]], 3: [[-.5, 0], [.05, -.55], [.12, .55]],
  4: [[-.52, 0], [-.02, -.62], [-.02, .62], [.42, 0]], 5: [[-.62, 0], [-.2, -.62], [-.2, .62], [.22, -.28], [.46, .22]]
};
// ความเร็วเกม 5 ระดับ m.sp 0 ช้าสุด … 2 กลาง … 4 เร็วสุด (คูณเวลาทั้งเกม ทุกคนและบอลช้าลงเท่ากัน) · JOG/RUN/HUNT = ความเร็วเหยาะ วิ่งเร็ว ไล่แย่ง
export const PACE = S => [.68, .79, .92, 1.06, 1.2][S.m.sp] ?? .92;
const JOG = 4.7, RUN = 6.5, HUNT = 6.9;
const PF = 'x z vx vz h team gk role hum ph act at ad ap af ax az st cd tcd bst btT btX btZ btD ix iz isp ult tr ot xk'.split(' ');
const BF = 'x y z vx vy vz own last lteam recv ft kt kseq cv fx nt lt tf tseq hold holdT sp spT gx gy gz ownT vo wp hot xk xv xf'.split(' ');
const MF = 'tick phase pt time s0 s1 kt seed scorer gseq ot tt ox oz tk whi slow gold be0 be1 useq up uk gs gsq pseq bseq wseq sseq stseq skseq sp ps cb0 cb1 ct0 ct1 lk0 lk1 l20 l21 ls0 ls1 rn0 rn1 sev sek sep sen xm xc0 xc1 xf0 xf1 xg'.split(' ');
const HF = 'pl team ult en pb chg buf bufT bufP mx mz bt ack on hd pc pk sw sk ck cj ct cp bx'.split(' ');
export const MAXH = 10;

const hyp = Math.hypot, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const angd = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const UL = S => S.cfg.ul !== 0; // โหมดปิดท่าไม้ตาย
function rnd(S) { const m = S.m; m.seed = (m.seed * 1103 + 12345) % 8388593; return m.seed / 8388593; }

// ความถี่ก้าว (รอบเต็ม/วินาที) ตามความเร็ว: เดิน ~1.9 ก้าว/วิ, วิ่ง ~3, สปรินต์ ~4
export function gaitFreq(v, ball) {
  const f = v < 1.5 ? lerp(.75, .95, v / 1.5) : v < 3 ? lerp(.95, 1.32, (v - 1.5) / 1.5) : v < 5 ? lerp(1.32, 1.58, (v - 3) / 2) : lerp(1.58, 1.98, min(1, (v - 5) / 2.5));
  return ball ? f * 1.14 : f;
}

export function newState(cfg) {
  const c = COURTS[cfg.size], S = { cfg, hl: c.L / 2, hw: c.W / 2, m: {}, b: {}, p: [], h: [] };
  for (const k of MF) S.m[k] = 0; for (const k of BF) S.b[k] = 0;
  S.m.seed = cfg.seed || 4242; S.m.time = cfg.dur; S.m.sp = cfg.sp ?? 2; S.m.xm = cfg.xm ? 1 : 0; S.m.scorer = -1; S.m.tk = -1; S.b.own = S.b.last = S.b.recv = -1;
  const nf = cfg.size === 5 ? (cfg.gk ? 4 : 5) : cfg.size; S.nf = nf;
  for (let t = 0; t < 2; t++) {
    if (cfg.gk) S.p.push(mkP(t, 1, 0));
    for (let r = 0; r < nf; r++) S.p.push(mkP(t, 0, r));
  }
  for (let i = 0; i < MAXH; i++) { const h = {}; for (const k of HF) h[k] = 0; h.pl = -1; S.h.push(h); }
  cfg.slots.forEach((s, i) => { if (!s) return; const h = S.h[i]; h.on = 1; h.team = s.team; h.ult = s.ult; h.en = .15; });
  assign(S); S.home = S.h.map(h => h.pl); kickoff(S, 0, 4); return S;
}
function mkP(team, gk, role) { const p = {}; for (const k of PF) p[k] = 0; p.team = team; p.gk = gk; p.role = role; p.hum = -1; p.st = 1; p.af = 1; p.h = team ? -Math.PI / 2 : Math.PI / 2; return p; }
function assign(S) {
  for (const p of S.p) p.hum = -1;
  for (let i = 0; i < MAXH; i++) {
    const h = S.h[i]; if (!h.on) continue; h.pl = -1;
    for (let j = S.p.length - 1; j >= 0; j--) { const p = S.p[j]; if (p.team === h.team && !p.gk && p.hum < 0) { p.hum = i; h.pl = j; break; } }
  }
}
export function setHumanOn(S, slot, on) { // เพื่อนหลุด → บอทเล่นแทน, กลับมา → คืนตัว
  const h = S.h[slot]; h.on = on ? 1 : 0; if (!on) { if (h.pl >= 0) S.p[h.pl].hum = -1; h.pl = -1; } else if (locked(S, h.team)) { const L = S.h.filter(q => q.on && q.team === h.team); for (const q of L) { if (q.pl >= 0) S.p[q.pl].hum = -1; q.pl = S.home[S.h.indexOf(q)]; } for (const q of L) if (q.pl >= 0) S.p[q.pl].hum = S.h.indexOf(q); } else if (h.pl < 0) { let j = S.home[slot]; if (!(j >= 0 && S.p[j].hum < 0)) j = S.p.findIndex(q => q.team === h.team && !q.gk && q.hum < 0); if (j >= 0) { h.pl = j; S.p[j].hum = slot; } } // กลับมาแล้วได้ตัวที่มีชื่อตัวเองบนเสื้อ
}
export const N = [PF.length, BF.length, MF.length, HF.length];
export function pack(S) {
  const a = new Float32Array(N[2] + N[1] + N[3] * MAXH + N[0] * S.p.length); let o = 0;
  for (const k of MF) a[o++] = S.m[k]; for (const k of BF) a[o++] = S.b[k];
  for (const h of S.h) for (const k of HF) a[o++] = h[k];
  for (const p of S.p) for (const k of PF) a[o++] = p[k]; return a;
}
export function unpack(S, a) {
  let o = 0; for (const k of MF) S.m[k] = a[o++]; for (const k of BF) S.b[k] = a[o++];
  for (const h of S.h) for (const k of HF) h[k] = a[o++];
  for (const p of S.p) for (const k of PF) p[k] = a[o++];
}
// ส่งข้ามเน็ตให้เล็กพอลงแพ็กเก็ตเดียว: ตัดช่องที่ไม่มีคน ส่งเฉพาะค่าที่ไม่ใช่ 0 เลขจำนวนเต็มเล็ก (-128..127) ใช้ไบต์เดียว ที่เหลือ 4 ไบต์ (หัว 8 ไบต์: ชนิด, ว่าง, ลำดับ, ช่องที่มีคน, จำนวนค่า → แผนที่บิต 2 บิตต่อค่า → ค่า)
const small = x => x === (x | 0) && x > -129 && x < 128 && !Object.is(x, -0);
export function packNet(S) {
  const a = pack(S), h0 = N[2] + N[1], K = N[3]; let mask = 0, n = h0, c = 0; const f = new Float32Array(a.length); f.set(a.subarray(0, h0)); for (let i = 0; i < MAXH; i++) if (S.h[i].on) { mask |= 1 << i; f.set(a.subarray(h0 + i * K, h0 + (i + 1) * K), n); n += K; } f.set(a.subarray(h0 + K * MAXH), n); n += a.length - h0 - K * MAXH;
  for (let i = 0; i < n; i++) if (f[i] !== 0) c += small(f[i]) ? 1 : 4; const L = n + 3 >> 2, b = new ArrayBuffer(8 + L + c), v = new DataView(b); v.setUint16(4, mask); v.setUint16(6, n); let q = 8 + L;
  for (let i = 0; i < n; i++) { const x = f[i]; if (x === 0) continue; const o = 8 + (i >> 2), z = (i & 3) * 2; if (small(x)) { v.setUint8(o, v.getUint8(o) | 1 << z); v.setInt8(q++, x); } else { v.setUint8(o, v.getUint8(o) | 2 << z); v.setFloat32(q, x); q += 4; } } return b;
}
export function unpackNet(b) {
  const v = new DataView(b), mask = v.getUint16(4), n = v.getUint16(6), h0 = N[2] + N[1], K = N[3]; let on = 0, q = 8 + (n + 3 >> 2); for (let i = 0; i < MAXH; i++) on += mask >> i & 1; const a = new Float32Array(n + K * (MAXH - on)); let r = 0;
  const get = to => { const t = v.getUint8(8 + (r >> 2)) >> (r & 3) * 2 & 3; r++; if (t === 1) a[to] = v.getInt8(q++); else if (t === 2) { a[to] = v.getFloat32(q); q += 4; } };
  for (let i = 0; i < h0; i++) get(i); for (let i = 0; i < MAXH; i++) if (mask >> i & 1) for (let k = 0; k < K; k++) get(h0 + i * K + k); else a[h0 + i * K] = -1; for (let i = h0 + K * MAXH; i < a.length; i++) get(i); return a;
}


// โกล 3 ระดับ: 0 มือใหม่ 1 เก่ง 2 เทพ (cfg.gk = ระดับ + 1, 0 = ไม่มีโกล)
const GL = S => clamp((S.cfg.gk | 0) - 1, 0, 2), GKUP = [1, 1.2, 1.45];
const adir = t => t ? -1 : 1;
// ---------- สไตล์: ท่าไม่ซ้ำต่อกัน (ข้ามคนในทีมได้) = เกจขึ้นเร็ว ท่าเดิมซ้ำ = ได้นิดเดียว ----------
export const ST = { STEP: 1, CUT: 2, DRAG: 3, ROUL: 4, PANNA: 5, FLICK: 6, HEEL: 7, TOUCH: 8, WALL: 9, VOLLEY: 10, BIKE: 11, STEAL: 12, READ: 13, NUT: 14, CURL: 15, XWALL: 16, BANANA: 17, XSHOT: 18, KNUT: 19 };
const SV = [0, .08, .08, .08, .09, .15, .14, .05, .06, .08, .08, .13, .05, .14, .15, .1, .1, .06, .06, .06], CHAIN = 5, stOf = a => a === A.PANNA ? 5 : a === A.FLICK ? 6 : a - A.STEP + 1; // stOf: STEP CUT DRAG ROUL เรียงเลขต่อกัน
function style(S, i, k) {
  const { m, p: P } = S, p = P[i], t = p.team, n = m['cb' + t] = m['ct' + t] > 0 ? min(9, m['cb' + t] + 1) : 1; m['ct' + t] = CHAIN;
  const v = SV[k] * (1 + .25 * min(4, n - 1)) * (m['lk' + t] === k ? .3 : m['l2' + t] === k ? .7 : 1); if (m['lk' + t] !== k) { m['l2' + t] = m['lk' + t]; m['lk' + t] = k; }
  if (p.hum >= 0) S.h[p.hum].en = min(1, S.h[p.hum].en + v); else addBe(S, t, v); m.sev++; m.sek = k; m.sep = i; m.sen = UL(S) ? v : 0; if (m.xm && !m['xf' + t] && (k === ST.PANNA || k === ST.FLICK || k >= ST.NUT && k <= ST.XWALL) && ++m['xc' + t] >= XN) m['xf' + t] = 1;
}
// ---------- โหมดท่าพิเศษ (m.xm) ----------
// ปล่อยปุ่มส่ง/ยิงในช่วงสีทองของหลอด = ท่าพิเศษ · xk: 1 ส่งลอดขา 2 ส่งชิ่งกำแพง 3 ส่งโค้ง 4 ยิงกล้วย 5 ยิงชิ่งกำแพง 6 ยิงลอดขาโกล · xv = คนที่โดนลอด (+1, ติดลบ = ลอดผ่านแล้ว) · ครบ XN ท่าโดยไม่เสียบอล = ลูกยิงถัดไปติดไฟ (xf) เข้าได้ 2 ประตู
export const XW = [.34, .52], XN = 3; const inXW = (S, t) => S.m.xm && t >= XW[0] && t <= XW[1] ? 1 : 0, calm = b => { b.xk = b.xv = b.xf = b.cv = 0; };
const unchain = (S, t) => { S.m['cb' + t] = S.m['ct' + t] = S.m['xc' + t] = 0; };
function kickoff(S, team, wait) {
  unchain(S, 0); unchain(S, 1);
  const { m, b, p: P } = S; m.phase = 0; m.pt = -wait; m.kt = team; m.slow = 0;
  for (const p of P) {
    const d = adir(p.team); let u, w;
    if (p.gk) { u = -.94; w = 0; } else { const f = FORM[S.nf][p.role]; u = min(-.1, f[0] * .55 - .3); w = f[1] * .8; }
    p.x = d * u * S.hl; p.z = w * S.hw; p.vx = p.vz = 0; p.h = d > 0 ? Math.PI / 2 : -Math.PI / 2; p.act = 0; p.at = 0; p.cd = p.tcd = p.bst = 0; p.btT = 0; p.st = max(p.st, .8); p.tr = 0;
  }
  let k = -1; const hk = []; for (let i = 0; i < P.length; i++) if (P[i].team === team && !P[i].gk) { if (P[i].hum >= 0) hk.push(i); if (k < 0) k = i; } if (hk.length) k = hk[(hk.length - 1 + m.gseq) % hk.length]; // หลายคนในทีม ผลัดกันเขี่ย
  const o = P[k], d = adir(team); o.x = -d * .42; o.z = 0;
  b.x = 0; b.z = 0; b.y = BR; b.vx = b.vy = b.vz = 0; b.own = k; b.last = k; b.lteam = team; b.recv = -1; b.fx = 0; b.hold = 0; b.sp = 0; b.cv = 0; b.nt = 0; b.lt = 1; b.ownT = 0; b.vo = b.wp = b.hot = 0; calm(b);
}

// ---------- เริ่มท่าทาง ----------
function act(p, a, h, pw) { p.act = a; p.at = 0; p.ax = p.x; p.az = p.z; if (h !== undefined) p.ad = h; p.ap = pw || 0; p.ot = 0; }
const busy = p => p.act === A.STUMBLE || p.act === A.FALL || p.act === A.FREEZE || p.act === A.SLIDE || p.act === A.DIVE || p.act === A.BIKE;
const isSkill = p => p.act >= A.STEP && p.act <= A.ROUL || p.act === A.PANNA || p.act === A.FLICK;
const slick = p => isSkill(p) && p.at < (p.act === A.FLICK ? .75 : p.act === A.PANNA ? .45 : .3) && p.cd + p.at < 1.7;

// โหม่งให้โดนหัว: เริ่มท่าช้าลงจนหัวโดนบอลตอนบอลใกล้หัวที่สุด (ไม่เกิน .24 วิ และบอลยังสูงระดับหัว) แทนที่จะโหม่งลมตอนบอลยังห่าง
function headAt(S, p) { const b = S.b, rx = b.x - p.x - sin(p.h) * .2, rz = b.z - p.z - cos(p.h) * .2, vx = b.vx - p.vx * .8, vz = b.vz - p.vz * .8, v2 = vx * vx + vz * vz; let T = clamp(v2 > .5 ? -(rx * vx + rz * vz) / v2 : 0, .12, .24); while (T > .12 && b.y + b.vy * T - 4.9 * T * T < 1.12) T -= .02; p.at = TC[A.HEAD] - T; }
function startKick(S, i, type, pw, ix, iz, to, xs) {
  const p = S.p[i], hold = p.gk && S.b.own === i && S.b.hold; if (busy(p) || p.act === A.ULT) return;
  p.ix = ix; p.iz = iz; p.xk = 0; if (xs && S.m.xm && !p.gk && !S.b.sp && S.b.y < .5 && (S.b.own === i || S.b.own < 0) && (type === A.PASS || type === A.SHOT)) { const x = xPlan(S, i, type, ix, iz, to); if (x) {
    const sd = (S.b.z - p.z) * sin(p.h) - (S.b.x - p.x) * cos(p.h); p.af = abs(sd) < .06 || sd > 0 ? 1 : -1; const back = type === A.PASS && S.b.own === i && abs(angd(x[1], p.h)) > 2.2; act(p, back ? A.HEEL : type, back ? p.h : x[1], pw); p.xk = x[0]; p.btD = x[2]; p.btX = ix; p.btZ = iz; if (!back) p.at = type === A.SHOT ? -.16 : -.08; return; } } // ง้างนานกว่าปกติ คู่แข่งมีจังหวะแย่ง
  let th = null, wa = null; if (type === A.THRU) { type = A.PASS; if (!p.gk) th = thruAim(S, i, ix, iz, pw); }
  else if (type === A.PASS && p.hum >= 0 && !p.gk && to === undefined && S.h[p.hum].ct > 0 && S.h[p.hum].ck === 6) { const c = S.h[p.hum].cj, q = S.p[c]; if (q && q.vx * adir(p.team) > 2.5 && pickMate(S, i, ix, iz, pw) === c) { const t = thruAim(S, i, ix, iz, pw); if (t && t.j === c && t.ok) th = t; } } // ชิ่งคืน: จ่ายเข้าช่องหน้าคนที่วิ่งขึ้น
  const sh = -((S.b.x - p.x) * cos(p.h) - (S.b.z - p.z) * sin(p.h)); // บอลอยู่ซ้ายหรือขวา
  p.af = abs(sh) < .06 ? 1 : (sh < 0 ? 1 : -1);
  let h = p.h;
  if (type === A.SHOT) { const t = aimShot(S, p, pw, ix, iz, false); h = Math.atan2(t.x - p.x, t.z - p.z); }
  else if (th) { p.btD = 100 + th.j; h = Math.atan2(th.x - p.x, th.z - p.z); } // 100+ = ทะลุช่อง
  else if (type === A.PASS && !p.gk && !S.b.sp && (to === undefined || to >= 200) && (wa = wallAim(S, i, ix, iz, pw, to >= 200 ? to - 200 : -1))) { p.btD = 200 + wa.j; h = Math.atan2(wa.wx - p.x, wa.wz - p.z); } // 200+ = ชิ่งกำแพง
  else { const la = to >= 0 || type !== A.LOB || hold || S.nf < 2 ? null : lobAim(S, i, ix, iz, pw), j = to >= 0 ? to : la ? la.j : pickMate(S, i, ix, iz, pw); p.btD = j; if (la) h = Math.atan2(la.x - p.x, la.z - p.z); else if (j >= 0) h = Math.atan2(S.p[j].x - p.x, S.p[j].z - p.z); else if (hyp(ix, iz) > .2) h = Math.atan2(ix, iz); }
  if (hold && type === A.LOB && to === undefined && S.nf > 0) { const g = gkLong(S, i, ix, iz, pw); if (g) { const far = hyp(g.x - p.x, g.z - p.z) > 13; act(p, far ? A.LOB : A.THROW, Math.atan2(g.x - p.x, g.z - p.z), pw); p.btX = A.LOB; p.btD = 300 + g.j; if (far) p.at = -.16; S.b.gx = g.x; S.b.gy = g.y; S.b.gz = g.z; return; } }
  if (hold && type !== A.SHOT) { const q = S.p[p.btD]; if (q && laneBlock(S, p.x, p.z, q.x, q.z, p.team, 1.3) > .3 && hyp(q.x - p.x, q.z - p.z) > 4) type = A.LOB; act(p, A.THROW, h, max(pw, .45)); p.btX = type; return; } // มีคนขวาง = ขว้างข้ามหัว
  const off = abs(angd(h, p.h)), b = S.b, up = b.y + b.vy * .12 - .07 > 1.12 && !hold;
  if (type === A.SHOT && !p.gk && !hold && !b.sp && (b.own < 0 || b.own === i) && b.y > .5) { // ลูกกลางอากาศ: หันหลังให้ประตูใกล้ๆ = จักรยานอากาศ, ต่ำกว่าอก = วอลเลย์, สูงกว่านั้น = โหม่ง
    const k = b.y > 1 && off > 1.9 && hyp(adir(p.team) * S.hl - p.x, p.z) < 13 ? A.BIKE : up ? 0 : A.VOLLEY;
    if (k) { act(p, k, k === A.BIKE ? h + Math.PI : h, pw); b.own = -1; b.last = i; b.lteam = p.team; b.recv = -1; b.vo = i + 1; S.m.slow = max(S.m.slow, k === A.BIKE ? .62 : p.hum >= 0 ? .3 : .12); return; }
  }
  if (type === A.PASS && !p.gk && !b.sp && b.y < .5 && b.own === i && off > 2.2) { act(p, A.HEEL, p.h, pw); return; } // ส่งไปข้างหลัง = ตอกส้น ไม่ต้องหันตัว
  act(p, up ? A.HEAD : type, h, pw); if (p.act === A.HEAD) p.btX = type; if (hold) p.at = -.16; // ถือบอลอยู่: ปล่อยบอลลงเท้าก่อนแล้วค่อยเตะ
}
// คนเดียวที่ยืนหันหน้ามาขวางทางตรงจากบอลไป (x, z) = ลอดขาได้ · มากกว่าหนึ่งคน = ไม่ได้
function nutV(S, p, x, z, gk) {
  const b = S.b, dx = x - b.x, dz = z - b.z, D = hyp(dx, dz) || 1, ux = dx / D, uz = dz / D, back = Math.atan2(-ux, -uz); let v = -1, va = 9, n = 0;
  for (let j = 0; j < S.p.length; j++) { const q = S.p[j]; if (q.team === p.team || !!q.gk !== !!gk) continue; const a = (q.x - b.x) * ux + (q.z - b.z) * uz, l = abs((q.x - b.x) * uz - (q.z - b.z) * ux); if (a < .3 || a > D - .4 || l > .52) continue; n++; if (a < va) { va = a; v = j; } }
  return n === 1 && va < (gk ? 3.8 : 4.4) && !busy(S.p[v]) && abs(angd(S.p[v].h, back)) < 1.25 ? v : -1;
}
// หาทิศออกเท้าของลูกโค้งให้ไปถึง (x, y, z) พอดี: จำลองลูกแล้วแก้ทิศซ้ำ ๆ · cv > 0 = โป่งไปทาง (cos, -sin) ของทิศตรง
function bend(S, x, y, z, v0, cv) {
  const b = S.b, dx = x - b.x, dz = z - b.z, D = hyp(dx, dz) || 1, a0 = Math.atan2(dx, dz), ux = dx / D, uz = dz / D, air = y > BR + .05; let a = a0 + clamp(cv * D * 4, -.9, .9), vy = air ? (y - b.y) * v0 / D + .5 * GRAV * D / v0 : 0, T = 0, mid = 0;
  for (let n = 0; n < 7; n++) {
    let X = 0, Z = 0, Y = b.y, vx = sin(a) * v0, vz = cos(a) * v0, w = vy, c = cv, l = 0; mid = 0; for (T = 0; T < 1.8; T += DT) {
      const sp = hyp(vx, w, vz), dr = .0095 * sp * DT; vx -= vx * dr; vz -= vz * dr; w -= w * dr; const k = c * sp * DT * 8, o = vx; vx -= vz * k; vz += o * k; c *= 1 - .8 * DT; if (Y > BR + .002 || w > 0) w -= GRAV * DT; X += vx * DT; Z += vz * DT; Y += w * DT; if (Y <= BR) { Y = BR; w = 0; const v = hyp(vx, vz), q = max(0, v - 1.45 * DT) / (v || 1); vx *= q; vz *= q; }
      l = X * uz - Z * ux; if (abs(l) > abs(mid)) mid = l; if (X * ux + Z * uz >= D) break; }
    a -= clamp(l / D, -.5, .5); if (air) vy += clamp((y - Y) / (T || 1), -4, 4);
  }
  return { vx: sin(a) * v0, vy, vz: cos(a) * v0, T, mx: b.x + dx * .5 + uz * mid, mz: b.z + dz * .5 - ux * mid };
}
// เลือกข้างที่โค้งอ้อมคนได้โล่งกว่า · pr = ข้างที่อยากได้ก่อน
function bendBest(S, team, x, y, z, v0, sag, pr = 0) {
  const b = S.b, D = hyp(x - b.x, z - b.z) || 1, cv = clamp(sag / (D * D), .005, .032); let best = null, bs = 1e9;
  for (const s of [1, -1]) { const o = bend(S, x, y, z, v0, s * cv), c = laneBlock(S, b.x, b.z, o.mx, o.mz, team, .8) + laneBlock(S, o.mx, o.mz, x, z, team, .8) + (abs(o.mz) > S.hw - .25 ? 2 : 0) - (pr === s ? .5 : 0); if (c < bs) { bs = c; best = o; best.cv = s * cv; best.bl = c; } }
  return best;
}
// เลือกท่าพิเศษจากสถานการณ์ → [ชนิด, ทิศที่หัน, btD]
function xPlan(S, i, type, ix, iz, to) {
  const { b, p: P } = S, p = P[i], d = adir(p.team), mg = hyp(ix, iz);
  if (type === A.PASS) {
    let wa = to === undefined || to >= 200 ? wallAim(S, i, ix, iz, .9, to >= 200 ? to - 200 : -1) : null; if (wa) return [2, Math.atan2(wa.wx - p.x, wa.wz - p.z), 200 + wa.j];
    const j = to >= 0 && to < 100 ? to : S.nf === 1 ? -1 : pickMate(S, i, ix, iz, .55), h = mg > .2 ? Math.atan2(ix, iz) : p.h;
    if (j < 0 || P[j].gk) return nutV(S, p, b.x + sin(h) * 4.8, b.z + cos(h) * 4.8) >= 0 ? [1, h, i] : null; // ตัวเดียว: ลอดขาแล้ววิ่งไปเก็บเอง
    const q = P[j], x = q.x + q.vx * .35, z = q.z + q.vz * .35, D = hyp(x - b.x, z - b.z), a = Math.atan2(x - p.x, z - p.z); if (D < 2.4) return null;
    if (nutV(S, p, x, z) >= 0) return [1, a, j];
    const c = bendBest(S, p.team, x, BR, z, 15, 1.15), k = j === to ? .3 : .55; if ((c.bl > .9 || p.hum < 0 && rnd(S) < .4) && (wa = wallAim(S, i, 0, 0, .9, j)) && laneBlock(S, b.x, b.z, wa.wx, wa.wz, p.team, .9) + laneBlock(S, wa.wx, wa.wz, wa.x, wa.z, p.team, 1.1) < k) return [2, Math.atan2(wa.wx - p.x, wa.wz - p.z), 200 + j];
    return [3, Math.atan2(c.vx, c.vz), j];
  }
  const gx = d * S.hl, D = hyp(gx - b.x, b.z), tg = Math.atan2(gx - p.x, -p.z); if (D > 18 || D < 1.6) return null; if (p.hum < 0 && !S.cfg.out && abs(b.z) > S.hw * .3 && rnd(S) < .35) { ix = d * .3; iz = Math.sign(b.z); }
  if (!S.cfg.out && hyp(ix, iz) > .4) { const a = abs(angd(Math.atan2(ix, iz), tg)), s = Math.sign(iz), W = S.hw - BR, w = W - s * b.z; if (a > .95 && a < 2.4 && abs(iz) / hyp(ix, iz) > .55 && w < 7.5 && abs(gx - b.x) > 1.8) { const Q = w + W + s * .35, x = b.x + (gx - b.x) * w / Q; return [5, Math.atan2(x - p.x, s * W - p.z), s]; } }
  if (abs(iz) < .34) { const v = nutV(S, p, gx, 0, true); if (v >= 0) return [6, Math.atan2(P[v].x - p.x, P[v].z - p.z), 0]; }
  return [4, tg, 0];
}
// เท้าโดนบอล → ปล่อยท่าพิเศษ · คืน false = ใช้ลูกธรรมดาแทน
function xKick(S, i, k) {
  const { b, p: P, m } = S, p = P[i], d = adir(p.team), ix = p.btX, iz = p.btZ, Hs = p.hum >= 0 ? S.h[p.hum] : null, gx = d * S.hl, g = () => (rnd(S) + rnd(S) + rnd(S)) / 1.5 - 1, er = Hs ? [.8, 1, 1.1][S.cfg.diff] : [1.5, 1.1, .9][S.cfg.diff];
  if (k <= 3) {
    let j = p.btD >= 200 ? p.btD - 200 : p.btD; if (!(j >= 0) || !P[j]) return false; const q = P[j];
    if (k === 2) { let wa = Hs ? wallAim(S, i, ix, iz, .9) : null; wa ||= j !== i ? wallAim(S, i, 0, 0, .9, j) : null; if (!wa) return false; j = wa.j; launch(S, i, wa.vx, 0, wa.vz, A.THRU); b.gx = wa.x; b.gz = wa.z; b.wp = 1; }
    else {
      let x = q.x + q.vx * .4, z = q.z + q.vz * .4, v = -1; if (j === i) { const h = p.act === A.HEEL ? p.h + Math.PI : p.ad; x = b.x + sin(h) * 4.8; z = b.z + cos(h) * 4.8; }
      if (k === 1) { v = nutV(S, p, x, z); if (v < 0) { if (j === i) return false; k = 3; } }
      if (k === 1) { const o = P[v], D = hyp(o.x - b.x, o.z - b.z) || 1, t = D / 14, ax = o.x + o.vx * t - b.x, az = o.z + o.vz * t - b.z, L = hyp(ax, az) || 1, v0 = j === i ? 8.5 : 14; launch(S, i, ax / L * v0, 0, az / L * v0, A.PASS); b.xv = v + 1; b.gx = clamp(j === i ? b.x + ax / L * (D + 2.4) : x, -S.hl + .8, S.hl - .8); b.gz = clamp(j === i ? b.z + az / L * (D + 2.4) : z, -S.hw + .7, S.hw - .7); }
      else { const D = hyp(x - b.x, z - b.z), v0 = clamp(Math.sqrt(144 + 2.9 * D) * (1 + D * .007), 12, 18), T = D / v0 * 1.08; x = clamp(q.x + q.vx * T * .85, -S.hl + .7, S.hl - .7); z = clamp(q.z + q.vz * T * .85, -S.hw + .7, S.hw - .7); const o = bendBest(S, p.team, x, BR, z, v0, 1.15); launch(S, i, o.vx, 0, o.vz, A.PASS, o.cv); b.gx = x; b.gz = z; }
    }
    b.recv = j; b.xk = k; b.hot = 1; if (Hs) { Hs.en = min(1, Hs.en + .006); if (j !== i && !P[j].gk && P[j].hum < 0) { control(S, p.hum, j); if (Hs.pl === j) oneTwo(S, Hs, i, j, ix); } } return true;
  }
  if (k === 5) { const s = p.btD || 1, W = S.hw - BR, w = W - s * b.z, of = g() * .5 * er, Q = w + W, x = b.x + (gx - b.x) * w / Q, L = hyp(x - b.x, w) || 1, v0 = 19, t = L / v0; launch(S, i, (x - b.x) / L * v0, (.75 - b.y) / t + .5 * GRAV * t, s * w / L * v0, A.SHOT); b.gx = gx; b.gy = clamp(.85 + g() * .9, .2, 2.3); b.gz = of; b.wp = 1; }
  else if (k === 6) { const v = nutV(S, p, gx, 0, true); if (v < 0) return xKick(S, i, 4); const o = P[v], D = hyp(o.x - b.x, o.z - b.z) || 1, t = D / 18, ax = o.x + o.vx * t - b.x, az = o.z + o.vz * t - b.z, L = hyp(ax, az) || 1; launch(S, i, ax / L * 18, 0, az / L * 18, A.SHOT); b.xv = rnd(S) < [.88, .7, .5][GL(S)] ? v + 1 : 0; b.gx = gx; b.gy = BR; b.gz = clamp(b.z + az / ax * (gx - b.x), -1.15, 1.15); } // โกลเก่งหุบขาทันบ้าง
  else { const t = aimShot(S, p, min(p.ap, .8), abs(iz) < 1.1 * abs(ix) + .5 ? ix : 0, iz, true); if (t.clear) return false; const v0 = 20 + 3 * p.ap, s = Math.sign(t.z) || 1, o = bendBest(S, p.team, gx, clamp(t.y, .25, 2.4), t.z, v0, .95, s * d); launch(S, i, o.vx, o.vy, o.vz, A.SHOT, o.cv); b.gx = gx; b.gy = t.y; b.gz = t.z; }
  b.xk = k; b.hot = 1; style(S, i, k === 4 ? ST.BANANA : k === 5 ? ST.XSHOT : ST.KNUT); return true;
}
// ลูกพิเศษกลางทาง: ลอดขาคนขวางแล้วเลี้ยวไปหาเป้า · โดนกำแพงแล้วพุ่งเข้าเป้า
function xFly(S) {
  const { b, p: P, m } = S; if (b.xv <= 0) return; const q = P[b.xv - 1], v = hyp(b.vx, b.vz) || 1, a = ((q.x - b.x) * b.vx + (q.z - b.z) * b.vz) / v, l = abs((q.x - b.x) * b.vz - (q.z - b.z) * b.vx) / v; if (a > .08) return;
  if (l > .62) { b.xv = 0; return; } b.xv = -b.xv; if (q.act !== A.FALL && q.act !== A.FREEZE) { act(q, A.STUMBLE, q.h, rnd(S)); q.vx *= .3; q.vz *= .3; } m.skseq++; m.slow = max(m.slow, b.xk === 6 ? .3 : .2);
  if (b.xk === 6) { const o = ballistic(b, b.gx, BR, b.gz, 18); b.vx = o.vx; b.vz = o.vz; return; } style(S, b.last, ST.NUT); if (b.recv < 0) return; if (b.recv !== b.last) xTo(S, 14); else { b.vx *= 5.2 / v; b.vz *= 5.2 / v; } // ลอดให้ตัวเอง: บอลช้าลงพอให้วิ่งอ้อมไปเก็บทัน
 
}
function xTo(S, v0) { const b = S.b, q = S.p[b.recv]; let T = hyp(q.x - b.x, q.z - b.z) / v0, x = 0, z = 0, D = 1; for (let n = 0; n < 3; n++) { x = clamp(q.x + q.vx * T * .85, -S.hl + .6, S.hl - .6); z = clamp(q.z + q.vz * T * .85, -S.hw + .6, S.hw - .6); D = hyp(x - b.x, z - b.z) || 1; T = D / v0 * 1.05; } b.vx = (x - b.x) / D * v0; b.vz = (z - b.z) / D * v0; b.gx = x; b.gz = z; }
function xBounce(S) {
  const b = S.b, q = S.p[b.recv]; if (b.xk === 5) { const K = S.p.find(q => q.gk && q.team !== b.lteam); let z1 = -Math.sign(b.z) * 1.05; if (K) { const f = clamp((K.x - b.x) / (b.gx - b.x || 1), 0, 1), e = z => abs(b.z + (z - b.z) * f - K.z); if (e(-z1) > e(z1) !== rnd(S) < [.3, .45, .6][GL(S)]) z1 = -z1; } // โกลอ่านทางออกบ้าง ยิ่งเก่งยิ่งบ่อย
    b.gz = clamp(z1 + b.gz, -1.8, 1.8); const o = ballistic(b, b.gx, b.gy, b.gz, 20.5); b.vx = o.vx; b.vy = o.vy; b.vz = o.vz; b.wp = 0; b.ft = 0; b.kseq++; S.m.slow = max(S.m.slow, .16); return; }
  if (b.recv === b.last) { const D = hyp(b.gx - b.x, b.gz - b.z) || 1; b.vx = (b.gx - b.x) / D * 8; b.vz = (b.gz - b.z) / D * 8; } else if (q) xTo(S, 16.5);
}
// คนรับลูกพิเศษ: ไปรอที่จุดนัดก่อน บอลใกล้แล้วค่อยเข้าหาบอล
const xMeet = (S, i) => { const b = S.b; return b.recv === i && b.own < 0 && (b.xk === 3 || b.xk === 1 && b.xv > 0 || b.xk === 2 && b.wp === 1) && hyp(b.x - b.gx, b.z - b.gz) > 2.2 ? [b.gx, b.gz, 0] : null; };
// ชิ่งกำแพง (โหมดไม่มีออก): ดันจอยเข้ากำแพงข้างแล้วกดเลียด · มีเพื่อนอยู่ตรงทางเด้ง = ส่งถึงเพื่อน ไม่มี = เด้งกลับมาให้เราวิ่งไปเก็บเอง
export function wallAim(S, i, ix, iz, pw = .3, force = -1) {
  if (S.cfg.out) return null; const { b, p: P } = S, p = P[i], W = S.hw - BR, E = .78, mag = hyp(ix, iz), v0 = lerp(11.5, 17, pw); let best = null, bs = 1e9;
  const plan = (j, x, z, s) => { const a = W - s * b.z, c = W - s * z; if (a < .25 || c < .5) return null; const Q = a + c / E, dx = clamp(x, -S.hl + 1, S.hl - 1) - b.x, T = max(hyp(Q, dx) / v0, j === i ? hyp(b.x + dx - p.x, z - p.z) / 5.6 + .3 : 0), k = 1 + 1.35 * T * T / hyp(Q, dx); return { j, x: b.x + dx, z, wx: b.x + dx * a / Q, wz: s * W, vx: dx / T * k, vz: s * Q / T * k, T }; };
  const clear = o => 1.5 - min(1.5, laneBlock(S, b.x, b.z, o.wx, o.wz, p.team, .8) + laneBlock(S, o.wx, o.wz, o.x, o.z, p.team, .9));
  if (force >= 0) { const q = P[force]; for (const s of [-1, 1]) { const o = plan(force, q.x + q.vx * .6, clamp(q.z + q.vz * .4, -W + .6, W - .6), s); if (!o || o.T > 1.3) continue; const c = 1.5 - clear(o) + o.T * .4; if (c < bs) { bs = c; best = o; } } return bs < .85 ? best : null; }
  if (mag < .5 || abs(iz) / mag < .54) return null; const s = Math.sign(iz), a = W - s * b.z; if (a > 8.5) return null; const h = Math.atan2(ix, iz);
  for (let j = 0; j < P.length; j++) { const q = P[j]; if (j === i || q.team !== p.team || q.act === A.FALL) continue; const d = hyp(q.x - p.x, q.z - p.z); if (d > .9 && abs(angd(Math.atan2(q.x - p.x, q.z - p.z), h)) < .34) return null; // ชี้หาเพื่อนตรง ๆ = ส่งธรรมดา
    if (q.gk) continue; const o = plan(j, q.x + q.vx * .6, clamp(q.z + q.vz * .4, -W + .6, W - .6), s); if (!o || o.T > 1.3) continue; const an = abs(angd(Math.atan2(o.wx - b.x, o.wz - b.z), h)); if (an < .55 && an < bs) { bs = an; best = o; } }
  return best || plan(i, b.x + clamp(ix / abs(iz) * a * (1 + 1 / E), -6.5, 6.5), p.z - s * min(.6, a * .2), s);
}
function pressure(S, p) { let n = 9; for (const q of S.p) if (q.team !== p.team) n = min(n, hyp(q.x - p.x, q.z - p.z)); return n; }
function aimShot(S, p, pw, ix, iz, real) {
  const d = adir(p.team), gx = d * S.hl, D = hyp(gx - p.x, p.z), mag = hyp(ix, iz);
  if (p.gk) { const L = 9 + pw * 13, kx = mag > .2 ? ix / mag : d, kz = mag > .2 ? iz / mag : 0; return { x: clamp(p.x + kx * L, -S.hl + 1, S.hl - 1), z: clamp(p.z + kz * L, -S.hw + 1, S.hw - 1), y: .3, clear: 1 }; }
  if (mag > .3 && (ix * d < -.55 * mag || D > 27)) return { x: p.x + ix / mag * 14, z: p.z + iz / mag * 14, y: .3 + pw * 2.2, clear: 1 };
  let tz = clamp(iz * 1.95, -1.24, 1.24), ty = lerp(.2, 1.62, Math.pow(pw, 1.4));
  if (mag < .2) tz = p.z > 0 ? -.95 : .95;
  if (p.hum >= 0 && abs(iz) < .34) { // ไม่ได้ดันจอยเลือกมุมชัด ๆ → หามุมที่ห่างโกลให้
    let gk = null; for (const q of S.p) if (q.gk && q.team !== p.team) gk = q; const c = gk ? p.z + (gk.z - p.z) * clamp(D / max(.6, abs(gk.x - p.x)), 1, 4) : 0, sd = abs(iz) > .14 ? Math.sign(iz) : c > .06 ? -1 : c < -.06 ? 1 : p.z > 0 ? -1 : 1, lb = s => laneBlock(S, p.x, p.z, gx, s * 1.08, p.team, .62); tz = (abs(iz) <= .14 && lb(sd) > lb(-sd) + .3 ? -sd : sd) * lerp(1.02, 1.16, min(1, abs(iz) * 3)); // มีคนยืนขวางมุมนั้น = ไปอีกมุม
  } else if (p.hum >= 0) tz = Math.sign(iz) * min(1.29, 1.1 + (abs(iz) - .34) * .7); // ดันจอยเลือกมุมเอง = ชิดเสากว่า เสี่ยงกว่า
  if (real) {
    // ยิ่งไกล ยิ่งแรงเกิน วิ่งเต็มฝีเท้า มีคนประกบ หรือบิดตัวยิง = ยิ่งพลาดเป้า · เพิ่งล็อกหลบผ่าน = มีจังหวะยิงสบาย
    const nd = pressure(S, p), sp = hyp(p.vx, p.vz), tw = abs(angd(Math.atan2(gx - p.x, tz - p.z), p.h)), g = () => (rnd(S) + rnd(S) + rnd(S)) / 1.5 - 1;
    let e = .05 + D * .045 + max(0, pw - .7) * D * .09 + max(0, sp - 3.6) * D * .006 + (nd < 1.1 ? .3 : nd < 1.8 ? .13 : 0) + (tw > .9 ? .2 : 0); if (p.cd > .8 && nd > 1) e *= .72; if (p.act === A.HEAD) e *= .8; else if (p.act === A.VOLLEY) e *= VS[2]; else if (p.act === A.BIKE) e *= VS[3]; e *= p.hum < 0 ? [1.5, 1.08, .85][S.cfg.diff] : [.75, .95, 1.05][S.cfg.diff];
    tz += g() * e * 1.25; ty += g() * e * .85 + max(0, pw - .9) * 4.2 * min(1.2, D / 9); ty = max(.13, ty);
  }
  return { x: gx, z: tz, y: ty };
}
export const shotPw = t => clamp(.34 + max(0, t - .03) / .62 * .66, .34, 1); // แตะ = เบา (ราว 20 ม./วิ) ค้าง .65 วิ = เต็มแรง
export const passPw = t => clamp(.15 + (t - .12) / .5 * .85, .15, 1); // กดค้างกี่วิ → แรงส่ง 0-1
export function laneBlock(S, x0, z0, x1, z1, team, r) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1; let c = 0;
  for (const q of S.p) { if (q.team === team || q.gk) continue; const t = clamp(((q.x - x0) * dx + (q.z - z0) * dz) / L2, 0, 1); if (t < .06) continue; const e = hyp(x0 + dx * t - q.x, z0 + dz * t - q.z); if (e < r) c += 1 - e / r; }
  return c;
}
// เลือกคนรับ: มีเพื่อนอยู่ในสนามต้องได้คนรับเสมอ จอยแค่บอกว่าอยากได้คนไหน (ชี้ตรงตัว = คนนั้น, ชี้ไปทางไม่มีใคร = คนที่โล่งและใกล้ทิศนั้นที่สุด)
export function pickMate(S, i, ix, iz, pw = .3) {
  const p = S.p[i], want = lerp(4, 16, pw), gk = p.gk && S.b.own === i, mag = hyp(ix, iz), st = mag > .2, h = st ? Math.atan2(ix, iz) : p.h; let best = -1, bs = 1e9;
  for (let j = 0; j < S.p.length; j++) {
    const q = S.p[j]; if (j === i || q.team !== p.team || q.act === A.FALL) continue;
    const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < .9) continue;
    const an = abs(angd(Math.atan2(dx, dz), h)), aim = st && an < .45, cal = p.hum >= 0 && S.h[p.hum].ct > 0 && S.h[p.hum].cj === j ? S.h[p.hum].ck === 6 ? 1.2 : .35 : asks(S, q) > 2 ? .35 : 0;
    const s = (st ? an * (gk ? 1.7 : 1.15) : an * .15) - (aim ? .5 : 0) + abs(d - want) * (pw > .4 && !gk ? .08 : .035) + min(1.6, laneBlock(S, p.x, p.z, q.x, q.z, p.team, gk ? 1.4 : 1)) * (st ? aim ? .4 : .8 : 1.4) + max(0, 2.2 - pressure(S, q)) * (st ? .15 : .4) + (q.gk ? 1.6 : 0) - (q.hum >= 0 ? .15 : 0) - cal;
    if (s < bs) { bs = s; best = j; }
  }
  return best;
}
// ความเร็วบอลตอนถึงปลายทาง: เหลือที่ก่อนถึงเส้นน้อย = ต้องช้า ไม่งั้นไหลออก · thruB = บอลใช้เวลากี่วิ
const thTop = (S, x, z, dx, dz, dd) => clamp(min((S.hl - x * Math.sign(dx)) * dd / (abs(dx) + .01), (S.hw - z * Math.sign(dz)) * dd / (abs(dz) + .01)) * 1.5, 2.2, 8), thruB = (v, dd) => dd / ((Math.sqrt(v * v + 2.9 * dd) + v) * .5);
const thruT = (q, x, z) => 0.3 + max(0, hyp(q.x + q.vx * .2 - x, q.z + q.vz * .2 - z) - .4) / (RUN * 1.06); // เพื่อนใช้เวลากี่วิถึงจุดนั้น
// ส่งทะลุช่อง: หาที่ว่างข้างหน้าเพื่อนที่เพื่อนวิ่งถึงก่อนคู่แข่ง (จอย = อยากให้ไปทางไหน, แรง = แทงลึกแค่ไหน)
export function thruAim(S, i, ix, iz, pw = .4) {
  const p = S.p[i], d = adir(p.team), mag = hyp(ix, iz), st = mag > .2, h = st ? Math.atan2(ix, iz) : d * Math.PI / 2, L0 = lerp(5, 11, pw) * clamp(S.hl / 16, .85, 1.12); let best = null, bs = 1e9;
  for (let j = 0; j < S.p.length; j++) {
    const q = S.p[j]; if (j === i || q.team !== p.team || q.gk || busy(q)) continue; const cal = p.hum >= 0 && S.h[p.hum].ct > 0 && S.h[p.hum].cj === j && (S.h[p.hum].ck === 2 || S.h[p.hum].ck === 6) || asks(S, q) === 5 ? .6 : 0;
    for (let k = -3; k <= 3; k++) for (let n = 0; n < 3; n++) {
      const L = L0 * (n ? n > 1 ? .5 : .74 : 1), a = k * .42, x = clamp(q.x + d * cos(a) * L, -S.hl + 3, S.hl - 3), z = clamp(q.z + sin(a) * L, -S.hw + 2, S.hw - 2), dx = x - p.x, dz = z - p.z, D = hyp(dx, dz), run = hyp(x - q.x, z - q.z); if (D < 4 || run < 2.8) continue;
      let to = 9; for (const o of S.p) if (o.team !== p.team && o.act !== A.FALL) { if (o.gk && abs(x) < S.hl - 5) continue; to = min(to, max(0, hyp(o.x + o.vx * .3 - x, o.z + o.vz * .3 - z) - .5) / 5.9 + .15); }
      const tm = thruT(q, x, z), an = abs(angd(Math.atan2(dx, dz), h)), s = an * (st ? .6 : .25) - clamp(to - tm, -.9, .6) * 2.6 + min(1.5, laneBlock(S, p.x, p.z, x, z, p.team, 1.1)) * 1.2 - clamp((x - p.x) * d, -4, 8) * .1 + max(0, D - 18) * .15 + n * .12 + abs(k) * .04 - cal + max(0, thruB(thTop(S, x, z, dx, dz, D), D) - tm + .1) * 2.2; // บอลต้องถึงก่อนเพื่อน เพื่อนจะได้วิ่งตาม ไม่ใช่ยืนรอ
      if (s < bs) { bs = s; best = { j, x, z, ok: to - tm > -.05 }; }
    }
  }
  return best;
}
// ส่งโด่ง: เลือกเพื่อน แล้วหาจุดตกข้าง ๆ เพื่อนที่เพื่อนวิ่งถึงก่อนคนประกบ · หน้าประตู = ตกระดับหัวให้โหม่ง ที่อื่น = ระดับอกให้พักบอล
function lobT(D, pw, y, y0) { const ap = max(clamp(D * .2, 1.7, 4) * lerp(1.12, .7, pw), y + .5, y0 + .35), vy = Math.sqrt(2 * GRAV * (ap - y0)); return [vy, (vy + Math.sqrt(max(0, vy * vy - 2 * GRAV * (y - y0)))) / GRAV]; }
function lobSpot(S, i, j, pw) {
  const p = S.p[i], q = S.p[j], d = adir(p.team), gk = q.gk; let best = null, bs = 1e9;
  for (let n = 0; n < (gk ? 1 : 9); n++) for (const L of n ? [1.6, 3.2] : [0]) {
    const a = (n - 1) * Math.PI / 4, x = clamp(q.x + q.vx * .45 + d * cos(a) * L, -S.hl + 1.6, S.hl - 1.6), z = clamp(q.z + q.vz * .45 + sin(a) * L, -S.hw + 1, S.hw - 1), D = hyp(x - p.x, z - p.z), gd = hyp(d * S.hl - x, z), y = gd < 8.5 && !gk ? 1.75 : 1.3, T = lobT(D, pw, y, BR)[1], md = hyp(x - q.x - q.vx * .2, z - q.z - q.vz * .2), tm = .15 + max(0, md - .35) / (RUN * .95); let gap = 3;
    for (const o of S.p) if (o.team !== p.team && o.act !== A.FALL) { const e = hyp(o.x + o.vx * .3 - x, o.z + o.vz * .3 - z); gap = min(gap, o.gk ? gd < 5 ? e - 1.6 : 3 : e - md * .6); }
    const s = max(0, tm - T) * 4 + max(0, 4 - D) * .8 - clamp(gap, -1, 2.6) * .55 - clamp((x - q.x) * d, -3, 3) * .05 - (gd < 8 && gd > 3 ? .3 : 0) + (gd < 2.8 ? 1 : 0) + L * .03; if (s < bs) { bs = s; best = { j, x, z, y, ok: gap > .5 }; }
  }
  return best;
}
// โกลถือบอลแล้วเปิดโด่ง: แรง = ไกลแค่ไหน (แตะ ~9 ม. ค้างสุด = ถึงหน้าประตูคู่แข่ง) จอย = ทิศ ไม่ดัน = เลือกคนที่อยู่ระยะนั้นและโล่งสุด · ไม่มีใครแถวนั้น = ลงที่ว่างตรงที่เล็ง คนใกล้สุดวิ่งไปเก็บ
export function gkLong(S, i, ix, iz, pw = .4) {
  const { p: P } = S, p = P[i], d = adir(p.team), L = lerp(9, 2 * S.hl - 8, clamp((pw - .15) / .85, 0, 1)), mg = hyp(ix, iz), st = mg > .2; let best = null, bs = 1e9;
  for (let j = 0; j < P.length; j++) { const q = P[j]; if (j === i || q.team !== p.team || q.gk || q.act === A.FALL) continue;
    const dx = q.x - p.x, dz = q.z - p.z, D = hyp(dx, dz) || 1, ux = st ? ix / mg : dx / D, uz = st ? iz / mg : dz / D; let l = L; for (let n = 0; n < 9; n++, l *= .91) { // ไกลเท่าที่สั่ง แล้วค่อย ๆ หดจนเพื่อนวิ่งไปถึงก่อนบอลตก
      for (const a of [0, -.13, .13, -.27, .27]) { const c = cos(a), s = sin(a), x = clamp(p.x + (ux * c - uz * s) * l, -S.hl + 3, S.hl - 3), z = clamp(p.z + (uz * c + ux * s) * l, -S.hw + 1.8, S.hw - 1.8); if (x * d > S.hl - 6.5) continue; const e = hyp(x - p.x, z - p.z), T = longT(e, 1.3, BR)[1], md = hyp(q.x - x, q.z - z), vt = (q.vx * (x - q.x) + q.vz * (z - q.z)) / (md + .01), tm = .1 + max(0, 5.8 - vt) ** 2 / 150 + max(0, md - .6) / (q.st < .3 ? 5.6 : 6); if (e < 5 || tm > T) continue;
        let gap = 3; for (const o of P) if (o.team !== p.team && o.act !== A.FALL) gap = min(gap, hyp(o.x + o.vx * .3 - x, o.z + o.vz * .3 - z) - (o.gk ? 1 : 0)); const sc = abs(e - L) * .16 + abs(a) * 1.4 + md * .05 - clamp(gap, 0, 3) * .3 - (q.hum >= 0 ? .1 : 0); if (sc < bs) { bs = sc; best = { j, x, z, y: 1.3, ok: gap > .8 }; } } } }
  if (best) return best; const j = pickMate(S, i, ix, iz, pw); return j < 0 ? null : lobSpot(S, i, j, .4);
}
function longT(D, y, y0) { const ap = max(clamp(1.7 + D * .115, 2.3, 5.2), y + .5, y0 + .35), vy = Math.sqrt(2 * GRAV * (ap - y0)); return [vy, (vy + Math.sqrt(max(0, vy * vy - 2 * GRAV * (y - y0)))) / GRAV]; }
export function lobAim(S, i, ix, iz, pw = .4) {
  const p = S.p[i], d = adir(p.team), want = lerp(6, 17, pw), st = hyp(ix, iz) > .2, h = st ? Math.atan2(ix, iz) : p.h, H = p.hum >= 0 ? S.h[p.hum] : null; let best = -1, bs = 1e9;
  for (let j = 0; j < S.p.length; j++) { const q = S.p[j]; if (j === i || q.team !== p.team || q.act === A.FALL) continue; const dx = q.x - p.x, dz = q.z - p.z, D = hyp(dx, dz); if (D < .9) continue; const an = abs(angd(Math.atan2(dx, dz), h)), aim = st && an < .4, gd = hyp(d * S.hl - q.x, q.z), s = an * (st ? 1.1 : .2) - (aim ? .5 : 0) + abs(D - want) * .045 + max(0, 5 - D) * .2 + (q.gk ? 1.8 : 0) - (gd < 8 ? .3 : 0) - min(3, pressure(S, q)) * .08 - (H && H.ct > 0 && H.cj === j || asks(S, q) > 2 ? .4 : 0); if (s < bs) { bs = s; best = j; } }
  return best < 0 ? null : lobSpot(S, i, best, pw);
}
function launch(S, i, vx, vy, vz, type, cv, fx) {
  const b = S.b; b.vx = vx; b.vy = vy; b.vz = vz; b.own = -1; b.hold = 0; b.sp = 0; b.last = i; b.lteam = S.p[i].team; b.ft = 0; b.kt = type; b.kseq++; S.p[i].btT = 0; S.m.gs = 0; b.cv = cv || 0; b.fx = fx || 0; b.vo = b.wp = b.hot = 0; b.xk = b.xv = b.xf = 0; const x = 'xf' + S.p[i].team; if (type === A.SHOT && S.m[x] && !S.p[i].gk) { b.xf = 1; S.m[x] = S.m['xc' + S.p[i].team] = 0; } if (b.y < BR) b.y = BR;
}
function ballistic(b, x, y, z, sp) { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz) || .01, T = d / (sp * .95); return { vx: dx / d * sp, vz: dz / d * sp, vy: (y - b.y) / T + .5 * GRAV * T }; }
function doKick(S, i) {
  const { b, p: P, m } = S, p = P[i]; const thr = p.act === A.THROW; const vol = p.act === A.VOLLEY ? VS[0] : p.act === A.BIKE ? VS[1] : 0, one = p.ot, nd = pressure(S, p); let type = p.act === A.HEAD || thr ? p.btX : vol ? A.SHOT : p.act === A.HEEL ? A.PASS : p.act; if (thr && type !== A.LOB) type = A.THROW;
  b.vo = 0; if (b.own !== i && !(b.own < 0 && hyp(b.x - p.x, b.z - p.z) < 1.3 && b.y < (p.act === A.HEAD ? 2.35 : 2.2))) return;
  if (b.hold && !p.gk) return; if (p.xk) { const k = p.xk; p.xk = 0; if (xKick(S, i, k)) return; if (p.btD >= 200 && p.act === A.SHOT) p.btD = 0; }
  const ix = p.ix, iz = p.iz, d = adir(p.team); b.recv = -1;
  const Hs = p.hum >= 0 ? S.h[p.hum] : null;
  if (p.btD >= 300 && p.gk && type === A.LOB) { const j = p.btD - 300, x = b.gx, y = b.gy, z = b.gz, dx = x - b.x, dz = z - b.z, D = hyp(dx, dz) || 1, [vy, T] = longT(D, y, b.y), k = (1 + .0048 * D) / T; launch(S, i, dx * k, vy * (1 + .0022 * D), dz * k, A.LOB); b.gx = x; b.gy = y; b.gz = z; b.recv = j; if (Hs) { Hs.en = min(1, Hs.en + .006); if (P[j].hum < 0) control(S, p.hum, j); } return; }
  if (type === A.SHOT) {
    const t = aimShot(S, p, p.ap, ix, iz, true), sp = (14.5 + 13 * p.ap) * (p.act === A.HEAD ? .8 : vol || 1);
    if (t.clear) { const q = ballistic(b, t.x, .2, t.z, 10 + p.ap * 9); launch(S, i, q.vx, min(q.vy, 6), q.vz, type); }
    else { const q = ballistic(b, t.x, t.y, t.z, sp); const cv = clamp(-iz * d * .022 * (1 - p.ap * .5), -.022, .022); launch(S, i, q.vx, q.vy, q.vz, type, 0); b.gx = t.x; b.gy = t.y; b.gz = t.z; void cv; }
    if (Hs) Hs.en = min(1, Hs.en + .02); else addBe(S, p.team, .03); if (vol) { b.hot = 1; style(S, i, p.act === A.BIKE ? ST.BIKE : ST.VOLLEY); }
  } else {
    let j = p.btD, th = null; const wa = j >= 200 ? wallAim(S, i, ix, iz, p.ap, p.hum >= 0 ? -1 : j - 200) : null; if (j >= 200) j = wa ? wa.j : j - 200 === i ? pickMate(S, i, ix, iz, p.ap) : j - 200; else if (j >= 100) { j -= 100; th = thruAim(S, i, ix, iz, p.ap); if (th) j = th.j; } if (type === A.LOB && S.nf === 1 && !(j >= 0 && P[j].gk === 0)) j = -1;
    if (wa) { launch(S, i, wa.vx, 0, wa.vz, A.THRU); b.gx = wa.x; b.gz = wa.z; b.recv = j; b.wp = 1; if (Hs && j !== i && P[j].hum < 0) control(S, p.hum, j); }
    else if (th) { // บอลนำหน้าไปถึงที่ว่างก่อนนิดหนึ่งแล้วไหลช้าลง เพื่อนวิ่งตามไปเก็บ
      const q = P[j], dx = th.x - b.x, dz = th.z - b.z, dd = hyp(dx, dz) || 1, T = max(.4, thruT(q, th.x, th.z) - 0.05); let va = 2; for (const top = thTop(S, th.x, th.z, dx, dz, dd); va < top; va += .5) { const v0 = Math.sqrt(va * va + 2.9 * dd); if (dd / ((v0 + va) * .5) <= T) break; } const v0 = min(20, Math.sqrt(va * va + 2.9 * dd) * (1 + dd * .007));
      if (laneBlock(S, b.x, b.z, th.x, th.z, p.team, .95) > .4 && dd > 6) { const ap = clamp(dd * .17, 1.6, 2.6), vy = Math.sqrt(2 * GRAV * ap), t = 2 * vy / GRAV, k = max(.72, 1 - 1.6 / dd); launch(S, i, dx * k / t, vy, dz * k / t, A.THRU); } // มีคนขวาง = ชิพข้ามไปตก
      else launch(S, i, dx / dd * v0, 0, dz / dd * v0, A.THRU);
      b.gx = th.x; b.gz = th.z; b.recv = j; if (Hs) { Hs.en = min(1, Hs.en + .01); if (P[j].hum < 0) control(S, p.hum, j); }
    } else if (j >= 0) {
      const q = P[j]; let d0 = hyp(q.x - b.x, q.z - b.z);
      if (type === A.PASS || type === A.THROW) {
        // แรงตามที่กดค้าง: va = ความเร็วตอนถึงเท้าเพื่อน แล้วคิดกลับเป็นความเร็วออกเท้า พร้อมเผื่อคนรับกำลังวิ่ง
        const va = lerp(9.4, 14.5, p.ap) * clamp(.7 + d0 * .04, .76, 1) + (thr ? .6 : 0), aid = Hs && !thr; let T = d0 / (va + 1), v0 = va, dx = 0, dz = 0, dd = 1, ox = 0, oz = 0;
        const calc = () => { for (let k = 0; k < 4; k++) { dx = clamp(q.x + q.vx * T * .85 + ox, -S.hl + .6, S.hl - .6) - b.x; dz = clamp(q.z + q.vz * T * .85 + oz, -S.hw + .5, S.hw - .5) - b.z; dd = hyp(dx, dz) || 1; v0 = min(22, Math.sqrt(va * va + 2.9 * dd) * (1 + dd * .007)); T = dd / ((v0 + va) * .5); } }; calc();
        let bl = aid ? laneBlock(S, b.x, b.z, b.x + dx, b.z + dz, p.team, 1.1) : 0;
        if (bl > .12 && d0 > 2.5) { const nx = -dz / dd, nz = dx / dd, u = min(1, d0 / 7); let bo = 0, bb = bl; for (const o of [-1, 1, -2, 2]) { ox = nx * o * u; oz = nz * o * u; calc(); const c = laneBlock(S, b.x, b.z, b.x + dx, b.z + dz, p.team, 1.1) + abs(o) * .06; if (c < bb - .05) { bb = c; bo = o; } } ox = nx * bo * u; oz = nz * bo * u; calc(); bl = bb; }
        if (p.act === A.HEAD) { const u = ballistic(b, b.x + dx, .25, b.z + dz, clamp(6 + dd * .5, 7, 13)); launch(S, i, u.vx, min(u.vy, 3.6), u.vz, type); } // โหม่งส่งลงเท้า
        else if (bl > .3 && d0 > 3) { const ap = clamp(d0 * .2, 1.6, 2.4), vy = Math.sqrt(2 * GRAV * ap), t = 2 * vy / GRAV; launch(S, i, dx / t * 1.03, vy, dz / t * 1.03, type); }
        else launch(S, i, dx / dd * v0, 0, dz / dd * v0, type);
      } else if (!thr) {
        const g = lobSpot(S, i, j, p.ap), dx = g.x - b.x, dz = g.z - b.z, D = hyp(dx, dz) || 1, [vy, T] = lobT(D, p.ap, g.y, b.y), k = (1 + .0048 * D) / T; launch(S, i, dx * k, vy, dz * k, type); b.gx = g.x; b.gy = g.y; b.gz = g.z;
      } else {
        const ap = clamp(d0 * .2, 1.7, 4.2) * lerp(1.12, .72, p.ap), vy = Math.sqrt(2 * GRAV * ap), T = 2 * vy / GRAV, tx = q.x + q.vx * T * .7, tz = q.z + q.vz * T * .7, dx = clamp(tx, -S.hl + 1, S.hl - 1) - b.x, dz = clamp(tz, -S.hw + 1, S.hw - 1) - b.z;
        launch(S, i, dx / T * 1.04, vy, dz / T * 1.04, type); b.kt = A.THROW;
      }
      b.recv = j; if (Hs) { Hs.en = min(1, Hs.en + .006); if (!P[j].gk && P[j].hum < 0) { control(S, p.hum, j); if (!p.gk && Hs.pl === j) oneTwo(S, Hs, i, j, ix); } }
    } else {
      const gx = d * S.hl, D = hyp(gx - p.x, p.z);
      if (type === A.LOB && D < 15 && ix * d > -.3) { const vy = clamp(3.4 + D * .28, 4, 6.6), T = (vy + Math.sqrt(max(.1, vy * vy - 2 * GRAV * 1.2))) / GRAV; launch(S, i, (gx - b.x) / T * 1.05, vy, (clamp(iz * 1.6, -1.1, 1.1) - b.z) / T * 1.05, type); }
      else { const mg = hyp(ix, iz), hx = mg > .2 ? ix / mg : sin(p.h), hz = mg > .2 ? iz / mg : cos(p.h); const f = lerp(.65, 1.5, p.ap); if (type === A.LOB) launch(S, i, hx * 7 * f, 4.6 * lerp(.9, 1.15, p.ap), hz * 7 * f, type); else launch(S, i, hx * 9.2 * f, 0, hz * 9.2 * f, type); }
    }
    if (one === 2 && !b.wp) { b.vx *= 1.22; b.vz *= 1.22; b.hot = 1; } if (one && nd < 3.4) style(S, i, ST.TOUCH); else if (p.act === A.HEEL && nd < 3) style(S, i, ST.HEEL);
  }
}
// ทำชิ่ง: ส่งให้เพื่อนแล้วคนส่งวิ่งทะลุขึ้นหน้าเอง (ck 6) แตะส่งซ้ำ = บอลคืนให้คนที่วิ่ง · ดันจอยถอยหลังตอนส่ง หรือเป็นคนหลังสุดในแดนตัวเอง = ไม่วิ่ง
function oneTwo(S, h, i, j, ix) { const p = S.p[i], d = adir(p.team); if (ix * d < -.3 || S.hl - p.x * d < 4.5) return; if (S.nf > 2 && p.x * d < 0 && !S.p.some((q, k) => k !== i && k !== j && q.team === p.team && !q.gk && q.x * d < p.x * d + 1)) return; h.ck = 6; h.cj = i; h.ct = 1.9; p.btT = 0; }
function addBe(S, t, v) { v *= S.nf === 1 ? .3 : .5; if (t) S.m.be1 = min(1, S.m.be1 + v); else S.m.be0 = min(1, S.m.be0 + v); }
// คุมตัว (cfg.pc): 0 = อัตโนมัติ ฝั่งที่มีคนตั้งแต่ 2 คนล็อกคนละตัว ฝั่งที่มีคนเดียวสลับได้ · 1 = ล็อกตัว · 2 = สลับได้
export function locked(S, t) { const k = S.cfg.pc | 0; if (k) return k === 1; let n = 0; for (const h of S.h) if (h.on && h.team === t) n++; return n > 1; }
function control(S, slot, j) { const h = S.h[slot]; if (h.pl >= 0 && !S.p[h.pl].gk && locked(S, h.team)) return; if (h.pl >= 0) S.p[h.pl].hum = -1; h.pl = j; S.p[j].hum = slot; }
const humansOn = (S, t) => { let n = 0, s = -1; for (let i = 0; i < MAXH; i++) if (S.h[i].on && S.h[i].team === t) { n++; s = i; } return n === 1 ? s : n ? -2 : -1; };

function gain(S, i, steal) {
  const { b, p: P, m } = S, p = P[i], prev = b.lteam, wall = b.wp && prev === p.team, xk = prev === p.team ? b.xk : 0; b.vo = b.wp = b.hot = 0; calm(b); if (prev !== p.team) unchain(S, prev); else if (m['ct' + p.team] > 0) m['ct' + p.team] = max(m['ct' + p.team], 3.4); // ส่งต่อกันในทีม คอมโบไม่ขาด
  b.own = i; b.last = i; b.lteam = p.team; b.recv = -1; b.fx = 0; b.cv = 0; b.nt = 0; b.lt = .2; b.kt = 0; b.ownT = 0; b.sp = 0; b.hold = 0;
  p.btT = .28 + rnd(S) * .2; for (const q of P) if (q !== p && q.team === p.team && !q.gk) q.btT = min(q.btT, prev === p.team ? .25 : .05);
  if (steal) { m.stseq++; if (steal !== 2) style(S, i, ST.STEAL); } if (xk === 2 || xk === 3) { if (!p.gk) style(S, i, xk === 2 ? ST.XWALL : ST.CURL); } else if (wall && !p.gk) style(S, i, ST.WALL);
  if (!p.gk && p.hum < 0) { const s = humansOn(S, p.team); if (s >= 0) control(S, s, i); }
  if (prev !== p.team) { const s = humansOn(S, 1 - p.team); if (s >= 0 && S.h[s].bt & BT.AUTO) { switchTo(S, s, true); S.h[s].sw = .5; } }
}
function switchTo(S, slot, nearest) {
  const h = S.h[slot], b = S.b; let best = -1, bd = 1e9;
  for (let j = 0; j < S.p.length; j++) { const q = S.p[j]; if (q.team !== h.team || q.gk || busy(q)) continue; if (j === h.pl ? !nearest : q.hum >= 0) continue; const d = hyp(q.x - b.x, q.z - b.z) - (j === h.pl ? 1.5 : 0); if (d < bd) { bd = d; best = j; } }
  if (best >= 0 && best !== h.pl) control(S, slot, best);
}

// หลบ: หลุดหรือไม่หลุดอยู่ที่จังหวะ ไม่ใช่ดวง · วิ่งเข้าใส่ + ระยะ .7-1.5 ม. + คู่แข่งกำลังพุ่งมาหรือเสียน้ำหนัก = หลุด · ใช้ท่าเดิมติดกัน = โดนอ่าน
function skill(S, i, ix, iz, sp = 0) {
  const { m, b, p: P, cfg } = S, p = P[i]; if (p.cd > 0 || busy(p) || p.act) return;
  const mg = hyp(ix, iz), v = hyp(p.vx, p.vz); let a = A.STEP, h = p.h, f = -1, fd = 2.4;
  if (mg > .3) { h = Math.atan2(ix, iz); const d = abs(angd(h, p.h)); a = d < .7 ? (v > 4 ? A.ROUL : A.STEP) : d < 2.3 ? A.CUT : A.DRAG; }
  else a = rnd(S) < .5 ? A.STEP : A.ROUL;
  P.forEach((q, j) => { if (q.team === p.team || q.act === A.FALL) return; const D = hyp(q.x - p.x, q.z - p.z); if (D < fd && abs(angd(Math.atan2(q.x - p.x, q.z - p.z), p.h)) < 1.15) { fd = D; f = j; } }); // คนที่ขวางหน้า
  if (sp && f >= 0) h = Math.atan2(P[f].x - p.x, P[f].z - p.z); if (sp === A.FLICK || sp === A.PANNA && f >= 0) a = sp;
  const T = p.team, rn = m['rn' + T] = m['ls' + T] === a ? min(3, m['rn' + T] + 1) : 0; m['ls' + T] = a;
  const rel = angd(h, p.h); if (a === A.CUT) p.af = rel > 0 ? -1 : 1; // ล็อกไปทางไหน ใช้เท้าฝั่งตรงข้ามปาดบอล
  const weak = p.st < .15 || p.tr, X = sin(h), Z = cos(h); act(p, a, h, 1); p.cd = weak ? 1.9 : 1.2; p.st = max(0, p.st - (a > A.ROUL ? .17 : .13));
  const sc = q => { const dx = p.x - q.x, dz = p.z - q.z, D = hyp(dx, dz) || .1, tk = q.act === A.TACKLE && q.at < .3 ? 1 : 0, vc = (dx * (q.vx - p.vx) + dz * (q.vz - p.vz)) / D, wf = -(q.vx * X + q.vz * Z); return tk + clamp(max(vc, wf * 1.6) / 7, 0, .6) + (D > .7 && D < 1.55 ? .35 : .1) - rn * .25 - (q.hum >= 0 ? .1 : [0, .1, .2][cfg.diff]) - (weak ? 1 : 0); };
  const need = a === A.PANNA ? .6 : a === A.FLICK ? .42 : .5; let win = 0;
  for (let j = 0; j < P.length; j++) {
    const q = P[j]; if (q.team === p.team || busy(q) || q.gk && a < A.PANNA) continue; const D = hyp(q.x - p.x, q.z - p.z); if (D > (j === f && a >= A.PANNA ? 2.4 : 1.75)) continue; const k = sc(q);
    if (k >= need && (q.hum < 0 || q.act === A.TACKLE)) { act(q, A.STUMBLE, q.h, rnd(S)); m.skseq++; win = 1; } else if (k >= need && j === f && a >= A.PANNA) win = 1;
    else if (j === f && q.hum < 0 && !q.gk && D < 1.35 && (rn >= [9, 2, 1][cfg.diff]) && k < .3) { gain(S, j, 2); style(S, j, ST.READ); act(p, A.STUMBLE, p.h, .2); return; } // บอทอ่านท่าซ้ำออก
  }
  if (win) style(S, i, stOf(a));
  else if (f >= 0 && a >= A.PANNA) { p.ap = 0; b.own = -1; b.last = i; b.lteam = p.team; b.recv = -1; b.ft = .12; b.kt = 0; b.vx = X * (a === A.PANNA ? 5 : 3.4); b.vz = Z * (a === A.PANNA ? 5 : 3.4); b.vy = a === A.FLICK ? 3.4 : 0; } // ลอดไม่ผ่าน / งัดไม่พ้น = บอลหลุด
}
function ultimate(S, i, k) { // 1 ลูกไฟ 2 พายุ 3 เงา 4 น้ำแข็ง
  const { m, b, p: P } = S, p = P[i]; if (busy(p) || p.act === A.ULT) return false;
  if (k !== 4 && (b.own !== i || b.hold)) return false;
  m.useq++; m.up = i; m.uk = k; b.sp = 0;
  if (k <= 2) { act(p, A.ULT, Math.atan2(adir(p.team) * S.hl - p.x, -p.z), k); m.slow = 1.15; }
  else if (k === 3) {
    m.slow = .4; const h = hyp(p.ix, p.iz) > .3 ? Math.atan2(p.ix, p.iz) : p.h; p.h = h;
    p.x = clamp(p.x + sin(h) * 4.6, -S.hl + .8, S.hl - .8); p.z = clamp(p.z + cos(h) * 4.6, -S.hw + .6, S.hw - .6); p.vx = sin(h) * 7; p.vz = cos(h) * 7; b.x = p.x + sin(h) * .6; b.z = p.z + cos(h) * .6; p.bst = 3; b.nt = 0;
    for (const q of P) if (q.team !== p.team && !busy(q) && hyp(q.x - p.ax, q.z - p.az) < 5.2) act(q, A.STUMBLE, q.h, rnd(S));
  } else { m.slow = .5; for (const q of P) if (q.team !== p.team && hyp(q.x - p.x, q.z - p.z) < 7.5) { if (b.own === P.indexOf(q)) { b.own = -1; b.hold = 0; b.ft = .3; b.vx *= .2; b.vz *= .2; b.last = P.indexOf(q); } act(q, A.FREEZE, q.h); q.vx = q.vz = 0; } }
  return true;
}
function ultKick(S, i) {
  const { b, m } = S, p = S.p[i]; if (b.own !== i) return; const d = adir(p.team), gx = d * S.hl; b.recv = -1;
  let gk = null; for (const q of S.p) if (q.gk && q.team !== p.team) gk = q;
  let tz = hyp(p.ix, p.iz) > .3 ? clamp(p.iz * 1.9, -1.15, 1.15) : gk && gk.z > 0 ? -1.05 : 1.05;
  if (p.ap === 1) { const q = ballistic(b, gx, 1.05, tz, 31); launch(S, i, q.vx, q.vy, q.vz, A.ULT, 0, 1); }
  else { const q = ballistic(b, gx, 1.3, tz, 19); launch(S, i, q.vx, q.vy, q.vz, A.ULT, 0, 2); }
  b.gx = gx + d * .5; b.gy = 1.2; b.gz = tz; m.slow = 0;
  m.gs = gk && !busy(gk) && rnd(S) < [.08, .28, .46][GL(S)] ? 1 : 0; // โกลอ่านทางไม้ตายออก
}

// ---------- คนเล่น ----------
function human(S, slot, inp, dt) {
  const rt = dt / PACE(S), h = S.h[slot], { b, p: P, m } = S; h.mx = inp.mx; h.mz = inp.mz; h.bt = inp.b;
  const edge = inp.b & ~h.pb, rel = h.pb & ~inp.b; h.pb = inp.b; if (h.pl < 0) return;
  if (P[h.pl].gk && b.own !== h.pl && P[h.pl].act !== A.THROW) switchTo(S, slot, true); // โกลปล่อยบอลแล้ว กลับไปคุมตัวในสนาม
  let i = h.pl, p = P[i]; p.ix = inp.mx; p.iz = inp.mz; p.isp = inp.b & BT.SPRINT ? 1 : 0;
  h.en = UL(S) ? min(1, h.en + dt * .0012) : 0; if (h.bufT > 0) h.bufT -= dt; else h.buf = 0;
  if (m.phase !== 1) { h.chg = h.pc = 0; if (m.phase !== 2) h.sk = 0; else if (m.pt > .8 && edge & ~(BT.SPRINT | BT.AUTO)) h.sk = 1; return; }
  const retake = () => { if (h.pl !== i) { i = h.pl; p = P[i]; p.ix = inp.mx; p.iz = inp.mz; p.isp = inp.b & BT.SPRINT ? 1 : 0; } }, ourPass = b.own < 0 && b.recv >= 0 && P[b.recv].team === p.team, ours = m.ps === p.team, free = q => !busy(q) && (!q.act || q.act === A.CHEST && q.at > .16);
  if (h.ct > 0) { const q = P[h.cj], t = b.own >= 0 ? P[b.own].team : b.lteam; h.ct = t !== h.team || b.own === h.cj || b.own < 0 && b.recv === h.cj || (h.ck > 2 && h.ck < 6 ? h.cj !== i : q.hum >= 0) ? 0 : max(0, h.ct - rt); }
  autoSwitch(S, slot, inp, dt); retake();
  const grab = inp.b & (BT.PASS | BT.SKILL); if (!grab || b.own === i || ourPass && ours) h.hd = 0; else { const t0 = h.hd; h.hd = min(9, t0 + rt); if (edge & grab && hyp(b.x - p.x, b.z - p.z) > 1.9) h.hd = max(h.hd, .14); if (t0 < .14 && h.hd >= .14 && inp.b & BT.AUTO) { switchTo(S, slot, true); retake(); } if (h.hd >= .14) hunt(S, i, dt); }
  if (ourPass && b.recv === i && !p.act && !(h.hd >= .14) && b.ft < (b.kt === A.THRU ? 4 : 2.5)) { // บอลกำลังมาหาเรา: วิ่งเข้าหาบอลให้เอง จอยที่ดันค้างอยู่ไม่พาหนีบอล
    const q = xMeet(S, i) || (b.kt === A.THRU ? runOn(S, p, RUN) : intercept(S, p, 5.8, h.chg > 0 || h.pc > 0 || h.buf || b.gy > 1.6 && b.kt === A.LOB ? 1.85 : 1.4)), ax = q[0] - p.x, az = q[1] - p.z, d = hyp(ax, az), k = d < .12 ? 0 : min(1, d / 1.1 + .15) / d, st = d < .5 ? 0 : .15 * min(1, hyp(inp.mx, inp.mz)); p.ix = ax * k * (1 - st) + inp.mx * st; p.iz = az * k * (1 - st) + inp.mz * st; p.isp = d > 1.2 ? 1 : 0;
  }
  const mine = b.own === i, opp = !mine && !ours; // เสียบอลแล้ว = ปุ่มเป็นเกมรับทันที แม้บอลยังกลิ้งไม่มีเจ้าของ (ตัดสินที่ S.m.ps ที่เดียว ปุ่มบนจอใช้ค่าเดียวกัน)
  if (edge & BT.ULT && h.en >= 1 && !p.gk && ultimate(S, i, h.ult)) { h.en = 0; return; }
  if (p.gk && mine) { b.holdT += dt; if (b.holdT > (h.pc > 0 || h.chg > 0 ? 8 : 5) && !p.act && !busy(p)) { h.pc = h.chg = 0; const j = hyp(p.ix, p.iz) > .2 ? -1 : gkPick(S, i)[0]; startKick(S, i, A.PASS, .5, p.ix, p.iz, j); return; } }
  if (mine && p.act === A.FLICK && p.at > .48 && (h.buf === A.SHOT || h.chg > .03)) { // งัดขึ้นแล้วยิงเลยโดยไม่ให้ตกพื้น
    const d = adir(p.team), aw = abs(angd(Math.atan2(d * S.hl - p.x, -p.z), p.h)) > 1.9; if (aw ? b.y < 2.15 : b.y < 1.35) { const pw = h.buf ? h.bufP : shotPw(h.chg); h.buf = 0; h.chg = h.chg > 0 ? -9 : 0; startKick(S, i, A.SHOT, pw, p.ix, p.iz); return; }
  }
  if (mine && h.buf && free(p)) { startKick(S, i, h.buf, h.bufP, p.ix, p.iz, undefined, h.bx); h.buf = h.bx = 0; return; }
  if (opp) {
    h.chg = min(0, h.chg); h.pc = 0; if (!(inp.b & BT.SHOOT)) h.chg = 0; if (b.own >= 0 && P[b.own].gk && b.hold) { if (edge & BT.LOB) { switchTo(S, slot); h.sw = 2.5; } return; }
    const o = P[b.own]; if (o && o.team !== p.team && edge & (BT.PASS | BT.SKILL) && !busy(p) && !p.act && isSkill(o) && o.at < .5 && hyp(o.x - p.x, o.z - p.z) < 2.4 && hyp(inp.mx, inp.mz) > .45 && abs(angd(Math.atan2(inp.mx, inp.mz), o.ad)) < .85) { const k = b.own; gain(S, i, 2); style(S, i, ST.READ); act(P[k], A.STUMBLE, P[k].h, rnd(S)); m.skseq++; m.slow = max(m.slow, .16); return; } // อ่านทางออก: ดันจอยทางเดียวกับที่เขาหลบ แล้วกดแย่ง
    if (edge & BT.SHOOT && p.tcd <= 0 && !busy(p) && !p.act) { const a = hyp(b.x - p.x, b.z - p.z) < 5 ? Math.atan2(b.x + b.vx * .2 - p.x, b.z + b.vz * .2 - p.z) : p.h; act(p, A.SLIDE, a); p.tcd = 1.3; }
    else if (edge & (BT.PASS | BT.SKILL) && p.tcd <= 0 && !busy(p) && !p.act && hyp(b.x - p.x, b.z - p.z) < 1.9) { act(p, A.TACKLE, Math.atan2(b.x - p.x, b.z - p.z)); p.tcd = .55; }
    else if (edge & BT.LOB) { switchTo(S, slot); h.sw = 2.5; }
    return;
  }
  if (inp.b & BT.SHOOT) h.chg += rt;
  if (rel & BT.SHOOT && h.chg > 0) { const pw = shotPw(h.chg); h.bx = inXW(S, h.chg); h.chg = 0; if (mine && free(p)) startKick(S, i, A.SHOT, pw, p.ix, p.iz, undefined, h.bx); else { h.buf = A.SHOT; h.bufP = pw; h.bufT = mine ? 1.3 : b.recv === i && b.y > 1 ? 1.6 : .6; } }
  if (!(inp.b & BT.SHOOT)) h.chg = 0;
  // ส่งเลียด/โด่ง: กดค้างแล้วปล่อย แตะ = เบาให้คนใกล้ ค้าง = แรงให้คนไกล (กดรอไว้ตอนบอลกำลังมาก็ได้)
  const kd = edge & BT.PASS ? A.PASS : edge & BT.LOB ? A.LOB : edge & BT.THRU && S.nf > 1 && !p.gk ? A.THRU : 0;
  if (kd) {
    const lob = kd === A.LOB; if (mine || b.recv === i && b.own < 0) { h.pk = kd; h.pc = .001; }
    else if (b.own < 0) { h.buf = kd; h.bx = 0; h.bufP = .3; h.bufT = .4; } else if (lob && !locked(S, p.team)) { switchTo(S, slot); h.sw = 2.5; } else if (P[b.own].team === p.team) ask(S, h, i, lob ? 4 : kd === A.THRU ? 5 : 3);
  }
  if (h.pc > 0) { if (inp.b & (h.pk === A.LOB ? BT.LOB : h.pk === A.THRU ? BT.THRU : BT.PASS)) h.pc = min(1.5, h.pc + rt); else { const pw = passPw(h.pc); h.bx = h.pk === A.PASS ? inXW(S, h.pc) : 0; h.pc = 0; if (mine && free(p)) startKick(S, i, h.pk, pw, p.ix, p.iz, undefined, h.bx); else { h.buf = h.pk; h.bufP = pw; h.bufT = mine ? 1.3 : b.recv === i && b.y > 1 ? 1.6 : .7; } } }
  if (mine && h.pc > 0 && h.pk === A.PASS && !p.gk && !b.sp && !p.act && hyp(inp.mx, inp.mz) > .4 && abs(angd(Math.atan2(inp.mx, inp.mz), p.h)) > 1.75) { const v = min(1, hyp(p.vx, p.vz) / JOG); p.ix = sin(p.h) * v; p.iz = cos(p.h) * v; } // กำลังจะตอกส้น: ตัวไม่หันตามจอย
  if (mine && !b.sp && !p.gk) { const k = edge & BT.FLICK ? A.FLICK : edge & BT.PANNA ? A.PANNA : 0; if (k || edge & BT.SKILL) skill(S, i, p.ix, p.iz, k); }
  if (mine && S.nf > 1) { if (inp.b & BT.CALL) { h.cp += rt; if (h.cp >= CALLT) order(S, h, i, 2, 2.2); } else { if (h.cp > 0 && h.cp < CALLT) order(S, h, i, 1, 3); h.cp = 0; } } else { h.cp = 0; if (!mine && edge & BT.CALL && (b.own >= 0 ? P[b.own].team === p.team : b.recv >= 0 && b.recv !== i)) ask(S, h, i, 3); }
}
// ขอบอล (3 = เลียด 4 = โด่ง 5 = ทะลุช่อง): บอทที่มีบอลส่งให้เลย · ถ้าเพื่อนคนจริงมีบอล เขาเห็นป้ายเหนือหัวเรา และส่งมาหาเราง่ายขึ้น
function ask(S, h, i, k) { const b = S.b; h.ck = k; h.cj = i; h.ct = 2.2; if (b.own >= 0 && S.p[b.own].hum < 0) S.p[b.own].btT = 0; }
const asker = (S, t) => S.h.find(h => h.on && h.ct > 0 && h.ck > 2 && h.ck < 6 && h.team === t && h.pl >= 0 && h.pl === h.cj), asks = (S, q) => q.hum >= 0 && S.h[q.hum].ct > 0 && S.h[q.hum].ck < 6 ? S.h[q.hum].ck : 0;
// ปุ่มสั่งเพื่อน: แตะ = คนที่ชี้ (ไม่ชี้ = คนใกล้) วิ่งเข้ามารับบอล · กดค้าง = คนที่มีทางข้างหน้าโล่งสุดวิ่งขึ้น
export const CALLT = .22;
function order(S, h, i, k, t) {
  if (h.ck === k && h.ct > 0 && k === 2) { h.ct = t; return; }
  const p = S.p[i], d = adir(p.team), st = hyp(h.mx, h.mz) > .2, a = Math.atan2(h.mx, h.mz); let bs = 1e9, best = -1;
  for (let j = 0; j < S.p.length; j++) {
    const q = S.p[j]; if (j === i || q.team !== p.team || q.gk || q.hum >= 0 || busy(q)) continue; const dx = q.x - p.x, dz = q.z - p.z, D = hyp(dx, dz), an = st ? abs(angd(Math.atan2(dx, dz), a)) : 0;
    let s = an * (k === 1 ? .8 : .35); if (k === 1) s += abs(D - 6) * .12 - (st ? 0 : min(2, pressure(S, q)) * .1); else { const room = S.hl - q.x * d; s += (room < 6 ? 2 : 0) - clamp(dx * d, -6, 6) * .05; for (const o of S.p) if (o.team !== p.team && !o.gk && (o.x - q.x) * d > 0 && abs(o.z - q.z) < 3) s += .35; }
    if (s < bs) { bs = s; best = j; }
  }
  if (best < 0) return; h.ck = k; h.cj = best; h.ct = t; S.p[best].btT = 0;
}

// กดปุ่มแย่งค้าง: วิ่งดักหน้าเร็วกว่าปกตินิด รอจังหวะคู่แข่งหลบเสร็จแล้วค่อยแหย่บอลเอง (ดันจอยช่วยเลือกมุมได้นิดหน่อย)
function hunt(S, i, dt) {
  const { b, p: P, m } = S, p = P[i], o = b.own >= 0 ? P[b.own] : null; if (o && (o.team === p.team || o.gk && b.hold)) return;
  let x, z; const db = hyp(b.x - p.x, b.z - p.z);
  if (o) { let t = 0; const gx = -adir(p.team) * S.hl; for (let k = 0; k < 3; k++) { x = b.x + o.vx * t; z = b.z + o.vz * t; t = min(.8, hyp(x - p.x, z - p.z) / 7); } const dx = gx - x, dz = -z, L = hyp(dx, dz) || 1, n = min(.5, max(0, db - .6) * .3); x += dx / L * n; z += dz / L * n; } else [x, z] = intercept(S, p, 6.2);
  const ax = x - p.x, az = z - p.z, d = hyp(ax, az) || 1, st = min(1, hyp(p.ix, p.iz)) * .15; let ix = ax / d * (1 - st) + p.ix * st, iz = az / d * (1 - st) + p.iz * st; const k = hyp(ix, iz) || 1, sp = d < .12 ? 0 : 1; p.ix = ix / k * sp; p.iz = iz / k * sp; p.isp = db > .8 ? 2 : 0;
  if (o && m.phase === 1 && !b.sp && db < 1.35 && p.tcd <= 0 && !p.act && !slick(o) && rnd(S) < dt * (o.cd > 0 ? 30 : 14)) { act(p, A.TACKLE, Math.atan2(b.x + o.vx * .08 - p.x, b.z + o.vz * .08 - p.z)); p.tcd = .55; }
}
// ตอนรับ: คุมตัวที่ถึงบอลก่อนเสมอ เปลี่ยนเมื่อใกล้กว่ากันชัด ๆ จะได้ไม่สลับไปมา
function autoSwitch(S, slot, inp, dt) {
  const h = S.h[slot], { b, p: P } = S, p = P[h.pl]; h.sw = max(0, h.sw - dt); if (!(inp.b & BT.AUTO) || h.sw > 0 || p.act || S.nf < 2 || locked(S, h.team)) return;
  const o = b.own >= 0 ? P[b.own] : b.recv >= 0 ? P[b.recv] : null; if (o && (o.team === p.team || o.gk)) return;
  const [x, z] = b.own >= 0 ? [b.x + o.vx * .3, b.z + o.vz * .3] : ballAt(b, .5), cost = q => hyp(q.x - x, q.z - z) + ((q.x - x) * adir(q.team) > .3 ? 1.2 : 0) + q.tr * .6;
  const c0 = cost(p); if (c0 < 2) return; let best = -1, bc = c0 - (h.hd > .14 ? 2 : 1.5);
  for (let j = 0; j < P.length; j++) { const q = P[j]; if (q.team !== p.team || q.gk || j === h.pl || busy(q)) continue; const c = cost(q); if (q.hum >= 0) { if (c < c0) return; continue; } if (c < bc) { bc = c; best = j; } } // เพื่อนที่เป็นคนประกบอยู่แล้ว ไม่ต้องแย่งกันไป
  if (best >= 0) { control(S, slot, best); h.sw = .8; }
}

// ---------- บอท ----------
function ballAt(b, t) { const r = ballAt0(b, t), w = b.wl; if (w && abs(r[1]) > w) r[1] = Math.sign(r[1]) * (w - (abs(r[1]) - w) * .78); return r; } // เด้งกำแพงข้าง
function ballAt0(b, t) {
  let x = b.x, z = b.z, v = hyp(b.vx, b.vz); if (v < .1) return [x, z, b.y]; const ux = b.vx / v, uz = b.vz / v;
  if (b.y > BR + .05 || b.vy > .5) { const tl = (b.vy + Math.sqrt(max(0, b.vy * b.vy + 2 * GRAV * (b.y - BR)))) / GRAV, u = min(t, tl), g = 1 - .0046 * hyp(b.vx, b.vy, b.vz) * u; x += b.vx * u * g; z += b.vz * u * g; if (t <= tl) return [x, z, b.y + b.vy * t - .5 * GRAV * t * t]; t -= tl; v *= .9; }
  const tt = min(t, v / 1.5), d = v * tt - .75 * tt * tt; return [x + ux * d, z + uz * d, BR];
}
function intercept(S, p, sp, top = 1.25) { for (let t = 0; t < 2.6; t += .1) { const [x, z, y] = ballAt(S.b, t); if (y < top && hyp(x - p.x, z - p.z) - .45 <= sp * t) return [x, z, t]; } const [x, z] = ballAt(S.b, 1.2); return [x, z, 2.7 + hyp(x - p.x, z - p.z) * .1]; }
function runOn(S, p, sp) { // วิ่งตามลูกทะลุช่อง: ไม่ย้อนกลับมาหาบอล ไปเก็บที่ปลายทางในที่ว่าง
  const b = S.b, v = hyp(b.vx, b.vz), near = intercept(S, p, sp); if (v < 1) return near; const ux = b.vx / v, uz = b.vz / v; let far = [b.gx, b.gz, 3], ot = 9;
  for (let t = 0; t < 3; t += .1) { const [x, z, y] = ballAt(b, t); if (y < 1.25 && (b.gx - x) * ux + (b.gz - z) * uz < 2 && hyp(x - p.x, z - p.z) - .45 <= sp * t) { far = [x, z, t]; break; } }
  for (const o of S.p) if (o.team !== p.team && !busy(o) && !(o.gk && abs(b.gx) < S.hl - 6)) ot = min(ot, intercept(S, o, 5.3)[2]); return ot < far[2] && near[2] < far[2] ? near : far; // คู่แข่งจะตัดก่อน = เข้าหาบอลเลย
}
const SPD = [.85, .96, 1.02];
function go(p, x, z, spr, stop) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), k = d < (stop || .25) ? 0 : min(1, d / 1.4 + .15); p.ix = d ? dx / d * k : 0; p.iz = d ? dz / d * k : 0; p.isp = spr && d > 1.5 ? 1 : 0; }
// ตามจุดที่ขยับอยู่แบบลื่น: ความเร็วเท่าที่จำเป็น ไม่วิ่งๆ หยุดๆ (tx,tz = ความเร็วของจุดนั้น)
function glide(p, x, z, tx, tz, g) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); let vx = tx + dx * g, vz = tz + dz * g; const v = hyp(vx, vz); p.isp = v > (p.isp ? 4.2 : 5) && d > (p.isp ? .6 : 1.2) ? 1 : 0; const k = min(1, v / (p.isp ? RUN : JOG)) / (v || 1); p.ix = v > .25 ? vx * k : 0; p.iz = v > .25 ? vz * k : 0; if (p.isp) { const q = hyp(p.ix, p.iz); if (q < .65) { p.ix *= .65 / q; p.iz *= .65 / q; } } }
// เลือกที่ยืนรับบอล: ส่งถึงได้ ไม่มีคนประกบ ห่างเพื่อนคนอื่น · คนหลังสุดคอยรองรับ คนที่เหลือวิ่งขึ้นหน้าบอลและฉีกออกกว้าง · ยืนนิ่งอยู่แล้วโดนประกบ = ย้าย
function space(S, i) {
  const { b, p: P } = S, p = P[i], d = adir(p.team), ci = b.own >= 0 ? b.own : b.recv, c = ci >= 0 ? P[ci] : b, th = b.own < 0 && b.kt === A.THRU, cx = th ? b.gx : c.x + (c.vx || 0) * .5, cz = th ? b.gz : c.z, bx = cx * d, K = clamp(S.hl / 16, .85, 1.15);
  let mates = 0, back = 0, fwd = 0; for (let j = 0; j < P.length; j++) { const q = P[j]; if (j === i || j === ci || q.team !== p.team || q.gk) continue; mates++; if (q.x * d < p.x * d || q.x === p.x && j < i) back++; else fwd++; }
  const sup = mates > 0 && !back, fw = sup ? [-5, -3, -1] : [-1.5, 1.5, 4, 6.5, 9], idle = hyp(p.vx, p.vz) < 1.3; let bs = -1e9, X = p.x, Z = p.z, mk = 9; for (const q of P) if (q.team !== p.team && !q.gk) mk = min(mk, hyp(q.x - p.x, q.z - p.z)); // mk = คนประกบห่างเท่าไร
  for (const f of fw) for (let w = -3; w <= 3; w++) {
    const x = clamp((bx + f * K) * d, -S.hl + 2.5, S.hl - 2.2), z = w * .28 * S.hw, db = hyp(x - cx, z - cz), mv = hyp(x - p.x, z - p.z); let nd = 4, s = rnd(S) * .12;
    for (let j = 0; j < P.length; j++) { const q = P[j]; if (j === i) continue; if (q.team !== p.team) { if (!q.gk) nd = min(nd, hyp(q.x + q.vx * .4 - x, q.z + q.vz * .4 - z)); } else if (!q.gk && j !== ci) { const own = q.hum >= 0, e = hyp((own ? q.x : q.btX) - x, (own ? q.z : q.btZ) - z); if (e < 7 * K) s -= (7 * K - e) * .22; } }
    s += nd * .42 - min(1.6, laneBlock(S, cx, cz, x, z, p.team, 1.25)) * (db > 7 ? .9 : 1.5) - max(0, 4.6 - db) * .6 - max(0, db - 11 * K) * .16 + min(abs(z - cz), 8) * .05 - mv * .045;
    if (!sup) { s += clamp((x * d) - bx, -2, 6) * .13; if (S.hl - x * d < 8 && abs(z) < 5) s += !fwd && bx > S.hl * .15 && db > 4.5 && S.hl - x * d > 2.6 ? .6 : .2; }
    if (hyp(x - p.btX, z - p.btZ) < 1.7) s += .3; if ((idle || mk < 1.8) && mv < 3) s -= (3 - mv) * (mk < 1.8 ? .34 : .2);
    if (s > bs) { bs = s; X = x; Z = z; }
  }
  p.btX = X; p.btZ = Z;
}
// วิ่งหาช่อง: ตอนเพื่อนครองบอล คนหน้าหนึ่งคนพุ่งเฉียงไปที่ว่างหลังแนวรับหรือหลังตัวประกบ ทีละคน คนอื่นยืนรอรับ
function gapRun(S, i) {
  const { b, p: P } = S, p = P[i], d = adir(p.team), c = b.own >= 0 ? P[b.own] : null; if (!c || b.hold || b.sp || b.ownT < .2 || p.st < .3 || S.hl - p.x * d < 5 || (p.x - c.x) * d < -6) return false;
  let ahead = 0; for (let j = 0; j < P.length; j++) { const q = P[j]; if (j === i || j === b.own || q.team !== p.team || q.gk) continue; if (q.btT > 10 && q.hum < 0) return false; if (q.x * d < p.x * d) ahead = 1; } if (!ahead && P.length > 6) return false; // มีคนวิ่งอยู่แล้ว หรือเราเป็นคนหลังสุด = ไม่วิ่ง
  let bs = 1.22, X = 0, Z = 0; for (let n = -3; n <= 3; n++) for (const L of [4.5, 7]) { const x = p.x + d * L * cos(n * .3), z = p.z + L * sin(n * .3) * 1.15; if (abs(z) > S.hw - 1 || S.hl - x * d < 2.4) continue; const T = L / 6.2, db = hyp(x - c.x, z - c.z); if (db > 13 || db < 4) continue;
    let nd = 4, in2 = 4; for (const q of P) { if (q.gk) { if (q.team !== p.team) nd = min(nd, hyp(q.x - x, q.z - z) * .8); continue; } if (q === p) continue; const e = hyp(q.x + q.vx * T * .5 - x, q.z + q.vz * T * .5 - z); if (q.team !== p.team) { nd = min(nd, e); in2 = min(in2, hyp(q.x - (p.x + x) / 2, q.z - (p.z + z) / 2)); } else if (q !== c && e < 4) nd = min(nd, e * .7); }
    const v = nd * .62 + min(in2, 1.6) * .3 - min(1.4, laneBlock(S, c.x, c.z, x, z, p.team, 1)) * .75 + (S.hl - x * d < 9 && abs(z) < 5 ? .25 : 0) - abs(n) * .03; if (v > bs) { bs = v; X = x; Z = z; } }
  if (!X) return false; p.btX = X; p.btZ = Z; p.btT = 11.35; return true; // เกิน 10 = กำลังพุ่งหาช่อง (นับลงถึง 10 แล้วเลือกใหม่)
}
function called(S, i, k, c) { // ทำตามปุ่มสั่งเพื่อน (6 = ทำชิ่ง: วิ่งขึ้นสั้นกว่า เลือกช่องที่ส่งคืนได้)
  const w2 = k === 6; if (w2) k = 2;
  const { p: P } = S, p = P[i], d = adir(p.team), cx = c.x + c.vx * .4, cz = c.z + c.vz * .4;
  if (p.btT <= 0) { p.btT = .22; let bs = -1e9; const near = (x, z) => { let n = 4; for (const q of P) if (q.team !== p.team && !q.gk) n = min(n, hyp(q.x + q.vx * .3 - x, q.z + q.vz * .3 - z)); return n; }, a0 = Math.atan2(p.x - cx, p.z - cz);
    for (let n = -4; n <= 4; n++) { let x, z, s; if (k === 1) { const a = a0 + n * .4; x = cx + sin(a) * 4.2; z = cz + cos(a) * 4.2; s = -abs(n) * .12; if (abs(x) > S.hl - 1.2 || abs(z) > S.hw - .8) s -= 3; } else { x = d * min(S.hl - 3, max(p.x * d, cx * d) + (w2 ? 4.5 : 7)); z = n * .2 * S.hw; s = -abs(z - p.z) * .07 - (abs(z - cz) < 2.5 ? .4 : 0); }
      s += near(x, z) * .4 - min(1.6, laneBlock(S, cx, cz, x, z, p.team, 1.2)) * (k === 1 ? 2.4 : w2 ? 2.2 : .9) + (hyp(x - p.btX, z - p.btZ) < 1.6 ? .3 : 0); if (s > bs) { bs = s; p.btX = x; p.btZ = z; } } }
  go(p, p.btX, p.btZ, k === 2 || hyp(p.btX - p.x, p.btZ - p.z) > 1.4, .3);
}
function bot(S, i, dt) {
  const { b, p: P, m, cfg } = S, p = P[i], d = adir(p.team), D = cfg.diff; p.btT -= dt; if (b.own === i) { if (p.btT > 5) p.btT = 0; return botBall(S, i, dt); }
  const team = b.own >= 0 ? P[b.own].team : b.recv >= 0 ? P[b.recv].team : -1; if (p.btT > 5 && (p.btT <= 10 || team !== p.team)) p.btT = 0;
  if (b.own < 0 && m.phase === 1) {
    if (b.recv === i || S.ch[p.team] === i && !(b.recv >= 0 && P[b.recv].team === p.team && b.ft < 1.6) && !(b.lteam !== p.team && b.ft < (b.kt === A.THROW ? [.9, .7, .5][D] : b.recv >= 0 && P[b.recv].hum >= 0 ? (b.kt === A.THRU ? [1.3, 1.05, .65] : [1.2, 1, .6])[D] : 0))) { const q = xMeet(S, i) || (b.recv === i && b.kt === A.THRU ? runOn(S, p, RUN * SPD[D]) : intercept(S, p, 5.6 * SPD[D], b.recv === i && b.kt === A.LOB ? b.gy > 1.6 ? 1.85 : 1.4 : 1.25)); go(p, q[0], q[1], true, .1); return; }
  }
  const od = team === p.team ? S.h.find(h => h.on && h.ct > 0 && h.cj === i && h.team === p.team && (b.own >= 0 || h.ck === 6)) : null; if (od) { called(S, i, od.ck, P[b.own >= 0 ? b.own : b.recv]); return; }
  if (S.rl && S.rl.j === i && (!b.hold || (S.rl.x - p.x) * d > -.5)) { // โกลกำลังง้าง: ไปรอข้างหน้าได้ แต่ไม่วิ่งย้อนกลับมา
    go(p, S.rl.x, S.rl.z, true, .3); p.btT = 0; return; } // เพื่อนกำลังง้างส่งโด่งให้: วิ่งไปหาจุดตกก่อนเลย
  if (S.rn && S.rn.j === i) { const x = S.rn.x - p.x, z = S.rn.z - p.z, L = hyp(x, z) || 1; p.ix = x / L * .4; p.iz = z / L * .4; p.isp = 0; p.btT = max(p.btT, .2); return; } // เพื่อนกำลังกดทะลุช่องให้: ตั้งท่ารอ บอลออกเท้าแล้วค่อยพุ่งตาม
  if (S.rl && b.hold && team === p.team && p.x * d > -S.hl * .55 && S.rl.j !== i) { p.ix *= .5; p.iz *= .5; p.isp = 0; if (p.ix * d < 0) p.ix = 0; return; } // โกลจะเปิดยาว: ไม่ต้องถอยมารับใกล้
  if (team === p.team) { // หาที่ว่างรับบอล
    if (p.btT <= 0) { const r = rnd(S); if (!(r < [.5, .7, .85][p.team && S.ht[0] || !S.ht[p.team] ? D : 2] && gapRun(S, i))) { p.btT = .28 + r * .2; space(S, i); } }
    const e = hyp(p.btX - p.x, p.btZ - p.z), run = p.btT > 10; if (run && e < .6) p.btT = 0; let mk = 9; for (const q of P) if (q.team !== p.team && !q.gk) mk = min(mk, hyp(q.x - p.x, q.z - p.z)); go(p, p.btX, p.btZ, (run || e > 4.5 || e > 2 && (mk < 1.8 || b.own < 0)) && (p.st > .3 || p.isp && p.st > .05), .35); if (!run && !p.isp) { const k = clamp(.5 + e * .1 + max(0, 2.6 - mk) * .3, .5, 1); p.ix *= k; p.iz *= k; } return; // เดินหาจังหวะ แล้วค่อยพุ่ง
  }
  // เกมรับ
  const gx = -d * S.hl;
  if (S.pr[p.team] === i) {
    const dx = gx - b.x, dz = -b.z, L = hyp(dx, dz) || 1, db = hyp(b.x - p.x, b.z - p.z), near = b.hold ? 6 : D === 0 && b.ownT < 5 ? 1.25 : .85; // โกลถือบอล = ถอยออกมา
    const co = b.own >= 0 ? P[b.own] : b; if (db > 3.2 || b.hold) go(p, b.x + dx / L * near + co.vx * .22, b.z + dz / L * near + co.vz * .22, db > 3, .12); else glide(p, b.x + dx / L * near, b.z + dz / L * near, co.vx, co.vz, 3.4);
    if (m.phase === 1 && !b.hold && !b.sp && db < 1.25 && p.tcd <= 0 && !p.act && !slick(P[b.own] || p) && rnd(S) < dt * [1.4, 4.5, 7.5][D] * (S.nf === 1 ? .55 : 1)) { act(p, A.TACKLE, Math.atan2(b.x - p.x, b.z - p.z)); p.tcd = [1.5, .95, .65][D]; }
    return;
  }
  if (S.nf > 1 && D > 0 && S.cv[p.team] === i && !b.hold) { // ตัวซ้อน ยืนขวางทางยิง
    const cx = gx - b.x, cz = -b.z, cl = hyp(cx, cz) || 1, k = clamp(cl * .42, 1.6, 4.2); go(p, b.x + cx / cl * k + b.vx * .3, b.z + cz / cl * k + b.vz * .25, true, .15);
    if (m.phase === 1 && !b.hold && !b.sp && hyp(b.x - p.x, b.z - p.z) < 1.2 && p.tcd <= 0 && !p.act && rnd(S) < dt * [0, 3, 5][D]) { act(p, A.TACKLE, Math.atan2(b.x - p.x, b.z - p.z)); p.tcd = .95; }
    return;
  }
  // ประกบ: ยืนฝั่งประตูเรา เอียงเข้าทางส่งบอล ยิ่งใกล้ประตูยิ่งชิด อยู่ไกลบอลหรือไกลประตูถอยได้นิด
  // จุดคุมพื้นที่: หลังบอลเสมอ อุดกลางไว้ก่อน (มาร์กจุด) · คู่แข่งที่คุมอยู่ยิ่งไกลประตูหรืออยู่หลังบอล ยิ่งทิ้งมาคุมพื้นที่
  const o = P[S.mk[i]], BD = (b.x - gx) * d, hd = b.own >= 0 && b.hold, dp = max(2.4, BD - (hd ? 4 : .9)); if (!o) { glide(p, gx + d * clamp(BD * .52, 3.4, dp), b.z * .45 + (p.role & 1 ? 1.5 : -1.5) * (abs(b.z) < 2.5 ? 1 : .4), (b.own >= 0 ? P[b.own].vx : 0) * .4, 0, 1.5); return; }
  const ox = o.x + o.vx * .2, oz = o.z + o.vz * .2, dx = gx - ox, dz = -oz, L = hyp(dx, dz) || 1, kk = S.ht?.[p.team] ? 3 : D, bx = b.x - ox, bz = b.z - oz, B = hyp(bx, bz) || 1, k = hd ? 3.4 : lerp(MKN[kk], MKF[kk], clamp((L - 8) / 10, 0, 1)), w = hd ? 0 : min(MKB[kk], B * .3);
  const OD = (ox - gx) * d, zn = hd ? .2 : clamp((OD - BD - 2.5) / 6, 0, 1) * .6 * clamp((L - 7) / 5, 0, 1), zx = gx + d * clamp(BD * .62, 3.4, dp), zz = oz * .62 + b.z * .18; let x = lerp(ox + dx / L * k + bx / B * w, zx, zn), z = lerp(oz + dz / L * k + bz / B * w, zz, zn); if ((x - gx) * d > dp) x = gx + d * dp;
  const f = 1 - zn * .6; glide(p, x, z, o.vx * f, o.vz * f, lerp(3.8, 2.2, zn));
}
const MKN = [2.4,2.2,1.7,1.2], MKF = [4.4,4,3.1,2.2], MKB = [0,0,0.2,0.7]; // ระยะประกบของบอทคู่แข่ง ง่าย กลาง โหด และเพื่อนร่วมทีมคนเล่น: ใกล้ประตู / ไกลประตู / ขยับเข้าทางบอล
function botBall(S, i, dt) {
  const { b, p: P, m, cfg } = S, p = P[i], d = adir(p.team), D = cfg.diff, gx = d * S.hl, gd = hyp(gx - p.x, p.z);
  if (p.act) return;
  if (b.sp) { p.ix = p.iz = 0; if (b.spT > .8) { const j = bestPass(S, i, true); const q = j >= 0 ? P[j] : null; startKick(S, i, q && laneBlock(S, p.x, p.z, q.x, q.z, p.team, .9) > .5 ? A.LOB : A.PASS, .5, q ? q.x - p.x : -p.x, q ? q.z - p.z : -p.z, j); } return; }
  let nd = 9, nq = null; for (const q of P) { if (q.team === p.team || q.act === A.FALL) continue; const dx = q.x - p.x, dz = q.z - p.z, e = hyp(dx, dz), f = (dx * sin(p.btD) + dz * cos(p.btD)) / (e || 1); if (e < nd && (f > -.2 || e < .9)) { nd = e; nq = q; } }
  if (p.btT <= 0) {
    p.btT = [.3, .2, .13][D] + rnd(S) * .1;
    const be = p.team ? m.be1 : m.be0;
    if (be >= 1 && UL(S) && gd < 13 && gd > 4 && D > 0 && rnd(S) < .5) { if (ultimate(S, i, p.ult || 1)) { if (p.team) m.be1 = 0; else m.be0 = 0; return; } }
    const lane = laneBlock(S, p.x, p.z, gx, 0, p.team, .7), R = [9.5, 12, 14][D] * (S.nf === 1 ? .8 : S.nf > 3 ? 1.3 : 1) * (m['xf' + p.team] ? 1.25 : 1);
    if (gd < R && lane < .8 && rnd(S) < .16 + .8 * Math.pow(1 - gd / R, .8)) {
      let gk = null; for (const q of P) if (q.gk && q.team !== p.team) gk = q;
      const zt = (gk && gk.z > .12) || (!gk && rnd(S) < .5) ? -1 : 1, acc = [.42, .7, .88][D]; startKick(S, i, A.SHOT, clamp(.35 + gd * .035 + rnd(S) * .25, .3, .9), d * .8, zt * .62 * (rnd(S) < acc ? 1 : rnd(S) - .3), undefined, S.m.xm && rnd(S) < [.12, .25, .4][D]); return;
    }
    const ak = asker(S, p.team); if (ak) { const j = ak.pl, q = P[j], x = q.x - p.x, z = q.z - p.z; if (ak.ck === 5) { const th = thruAim(S, i, x + d * 6, z, .45); if (th && th.j === j && th.ok) { startKick(S, i, A.THRU, .45, x + d * 6, z); return; } } startKick(S, i, ak.ck === 4 && hyp(x, z) > 4 || laneBlock(S, p.x, p.z, q.x, q.z, p.team, .7) > .6 ? A.LOB : A.PASS, .45, x, z, j); return; }
    if (S.nf > 1 && gd < 15 && abs(p.z) > 2.2 && rnd(S) < [.1, .45, .7][D]) { let bj = -1, bg = .5; P.forEach((q, j) => { if (j === i || q.team !== p.team || q.gk || hyp(gx - q.x, q.z) > 8 || hyp(q.x - p.x, q.z - p.z) < 4.5) return; const g = pressure(S, q); if (g > bg) { bg = g; bj = j; } }); if (bj >= 0) { startKick(S, i, A.LOB, .5, P[bj].x - p.x, P[bj].z - p.z, bj); return; } } // เปิดเข้ากลางให้เพื่อนโหม่ง
    if (nd < 1.75 && p.cd <= 0 && p.st > .3 && rnd(S) < [.06, .16, .3][D]) { const s = nq && ((nq.x - p.x) * cos(p.h) - (nq.z - p.z) * sin(p.h)) > 0 ? -1 : 1, h = p.h + s * 1.25 * (rnd(S) < .8 ? 1 : 0), r = rnd(S); skill(S, i, sin(h), cos(h), D && nd > .8 ? r < .16 ? A.FLICK : r < .32 ? A.PANNA : 0 : 0); return; }
    if (S.m.xm && b.ownT > .3 && rnd(S) < (nd < 2.6 ? [.12, .24, .36][D] : [.03, .06, .09][D])) { const j = S.nf > 1 ? xMate(S, i) : -1; if (j >= 0 || S.nf === 1 && nd > 1 && nd < 3) { startKick(S, i, A.PASS, .6, j < 0 ? d : 0, 0, j < 0 ? undefined : j, 1); if (p.act) return; } } // โหมดท่าพิเศษ: บอทก็เล่นท่าด้วย
    if (S.nf > 1 && b.ownT > [.45, .28, .2][D] && rnd(S) < (nd < 2.4 ? [.45, .65, .75][D] : .16)) { if (D && rnd(S) < .4) { const th = thruAim(S, i, d, 0, .4); if (th && th.ok && (th.x - p.x) * d > 2.5) { startKick(S, i, A.THRU, .4, d, 0); return; } } const j = bestPass(S, i); if (j >= 0 && !cfg.out && laneBlock(S, p.x, p.z, P[j].x, P[j].z, p.team, .7) > .45 && rnd(S) < .5 && wallAim(S, i, 0, 0, .45, j)) { startKick(S, i, A.PASS, .45, 0, 0, 200 + j); return; } if (j >= 0) { startKick(S, i, laneBlock(S, p.x, p.z, P[j].x, P[j].z, p.team, .7) > .55 ? A.LOB : A.PASS, .5, P[j].x - p.x, P[j].z - p.z, j); return; } }
    let bh = p.h, bs = -1e9; const gh = Math.atan2(gx - p.x, -p.z * .8);
    for (let k = -4; k <= 4; k++) {
      const h = gh + k * .42, x = p.x + sin(h) * 2.6, z = p.z + cos(h) * 2.6; let s = -abs(k) * .16 - abs(angd(h, p.h)) * .12; if (abs(z) > S.hw - .7 || abs(x) > S.hl - .4) s -= 3;
      for (const q of P) if (q.team !== p.team) { const e = hyp(q.x - x, q.z - z); if (e < 2.6) s -= (2.6 - e) * .62; } if (s > bs) { bs = s; bh = h; }
    }
    p.btD = bh;
  }
  p.ix = sin(p.btD); p.iz = cos(p.btD); p.isp = nd > 3 && p.st > .3 ? 1 : 0;
}
function xMate(S, i) { const p = S.p[i], d = adir(p.team); let best = -1, bs = .1; for (let j = 0; j < S.p.length; j++) { const q = S.p[j]; if (j === i || q.team !== p.team || q.gk || busy(q)) continue; const e = hyp(q.x - p.x, q.z - p.z); if (e < 3 || e > 13) continue; const s = (q.x - p.x) * d * .1 + min(3, pressure(S, q)) * .25 - abs(e - 7) * .05; if (s > bs) { bs = s; best = j; } } return best; } // เพื่อนที่น่าส่งท่าพิเศษให้ (มีคนขวางก็ได้)
function bestPass(S, i, any) {
  const p = S.p[i], d = adir(p.team); let best = -1, bs = any ? -1e9 : -.45;
  for (let j = 0; j < S.p.length; j++) { const q = S.p[j]; if (j === i || q.team !== p.team || q.act === A.FALL || (q.gk && S.nf > 1)) continue; const e = hyp(q.x - p.x, q.z - p.z); if (e < 2 || e > 18) continue; const s = (q.x - p.x) * d * (S.nf > 3 ? .1 : .06) - laneBlock(S, p.x, p.z, q.x, q.z, p.team, 1.1) * .9 + min(3, pressure(S, q)) * .16 - abs(e - 7) * .03 + (q.hum >= 0 ? .25 : 0); if (s > bs) { bs = s; best = j; } }
  return best;
}
// เลือกท่ารับตามจุดที่ลูกจะผ่าน: ตรงตัว = รับสองมือ, ข้างตัว = ก้าวยัน/แหย่ขา, ไกลตัว = พุ่ง · btX = เวลาถึงมือ, btZ = จุดที่ลูกผ่าน
function save(S, p, t, z, y, v) {
  const e = z - p.z, r = abs(e), s = Math.sign(e) || 1; t = max(t, .02); p.vx = 0;
  if (r < .4) { act(p, A.CATCH, e, y); p.vz *= .4; }
  else if (r < (t > .15 && sin(S.b.kseq * 5.1 + 1) > -.1 ? .72 : .98)) { act(p, A.SIDE, e, y); p.vz = s * clamp((r - .66) / t, 0, 2.6); }
  else { act(p, A.DIVE, e, clamp(y, .14, 2.05)); p.vz = s * clamp((r - .82) / t, .4, v); }
  p.btX = t; p.btZ = z;
}
function gkPick(S, i) { // [คนรับ, คะแนนเสี่ยง, ต้องโด่งไหม]
  const p = S.p[i]; let best = [-1, 9, 0]; for (let j = 0; j < S.p.length; j++) {
    const q = S.p[j]; if (j === i || q.team !== p.team || q.gk || busy(q)) continue; const e = hyp(q.x - p.x, q.z - p.z); if (e < 2) continue;
    const bl = laneBlock(S, p.x, p.z, q.x, q.z, p.team, 1.7), op = max(0, 2.8 - pressure(S, q)) * .42, lob = bl > .3 && e > 5, s = (lob ? .3 : bl) + op + max(0, e - 9) * .05 - (q.hum >= 0 ? .12 : 0); if (s < best[1]) best = [j, s, lob];
  } return best;
}
const VS = [.86, 1, 2.2, 1.4]; // วอลเลย์/จักรยานอากาศ: ความเร็วลูก 2 ตัว, ความคลาดเป้า 2 ตัว
function keeper(S, i, dt) {
  const { b, p: P, m, cfg } = S, p = P[i], d = adir(p.team), gx = -d * S.hl, D = GL(S); void cfg; p.btT -= dt; p.isp = 0;
  if (b.own === i) {
    p.ix = p.iz = 0; b.holdT += dt; if (p.act) return;
    if (b.holdT > [.95, .5, .3][D] && p.btT <= 0 || b.holdT > 3) {
      p.btT = .15; let [j, sc, lob] = gkPick(S, i); const ak = asker(S, p.team); if (ak) { j = ak.pl; sc = 0; lob = ak.ck === 4 || laneBlock(S, p.x, p.z, P[j].x, P[j].z, p.team, 1.3) > .3; }
      if (j < 0) { if (b.holdT > 2.6) startKick(S, i, A.SHOT, .8, d, 0); } else if (sc < .3 + b.holdT * .12 || b.holdT > 3) { const q = P[j]; startKick(S, i, lob ? A.LOB : A.PASS, .55, q.x - p.x, q.z - p.z, j); }
    } return;
  }
  if (p.act) return;
  const free = b.own < 0, vx = b.vx * -d; // เข้าหาประตู = บวก
  if (m.gs && b.fx && free && m.phase === 1 && b.lteam !== p.team && vx > 3) { // รับไม้ตาย: อ่านทางแล้วพุ่งสุดตัว
    const t = max(.02, (abs(b.x - gx) - abs(p.x - gx)) / vx), z = b.fx === 2 ? lerp(b.z, b.gz, clamp(t * 5, 0, 1)) : b.z + b.vz * t, y = b.fx === 2 ? b.gy : max(.2, b.y + b.vy * t - .25 * GRAV * t * t);
    if (t < .36) { save(S, p, t, z, y, 9); return; }
    p.ix = 0; p.iz = clamp((z - p.z) * 3, -1, 1); return;
  }
  const hs = b.last >= 0 && P[b.last].hum >= 0, kf = hs ? [1.4, 1.18, 1.05][D] : [.88, .97, 1][D];
  if (free && m.phase === 1 && vx > 5.5 && b.lteam !== p.team) {
    const t = (abs(b.x - gx) - abs(p.x - gx)) / vx;
    const near = b.ft + t < .27 && abs(sin(b.kseq * 3.7 + .6)) < [.36, .62, .8][D]; // ยิงระยะเผาขน: อ่านออกก็ตั้งบล็อกทัน
    if (t > -.02 && t < 1.05 && b.ft > (near ? .015 : [.1, .07, .05][D] + (hs ? [.045, .025, .01][D] : 0) + abs(sin(b.kseq * 12.9 + 1.7)) * [.27, .27, .2][D] * clamp((vx - 11) / 10, .3, 1.1))) {
      const z0 = b.z + b.vz * t, z = b.xk === 4 ? lerp(z0, b.gz, [.1, .35, .6][D]) : z0, y = max(BR, b.y + b.vy * t - .5 * GRAV * t * t), e = z - p.z;
      if (abs(z) < GW + .75 && y < 2.7) { if (t < .37) { const er = ((rnd(S) + rnd(S) + rnd(S)) / 1.5 - 1) * [1.25, .95, .76][D] * kf * clamp(vx / 22, .5, 1.25) * clamp(abs(e) / .8, .22, 1.1) * (near ? .4 : clamp(1.5 - (b.ft + t) * 1.15, .5, 1.2)) * (b.xf ? 1.35 : 1); save(S, p, t, z + er, y, [3.3, 4.5, 5.3][D]); } // กะทิศพลาดได้ ยิ่งมือใหม่ยิ่งพลาดบ่อย
        else { p.ix = 0; p.iz = clamp(e * 2.2, -1, 1); } return; }
    }
  }
  // อ่านจังหวะง้างเท้า: ขยับไปทางมุมที่เล็งก่อนบอลออก
  const o = b.own >= 0 ? P[b.own] : b.vo > 0 ? P[b.vo - 1] : null; if (o && o.team !== p.team && (o.act === A.SHOT || b.vo > 0) && abs(gx - o.x) < 13 && abs(sin(b.kseq * 7.3 + 2)) < [.35, .7, .9][D] * (o.hum >= 0 ? .6 : 1)) { const z = aimShot(S, o, o.ap, o.ix, o.iz, false).z * .75; p.ix = 0; p.iz = clamp((z - p.z) * 3, -1, 1); return; }
  const bd = hyp(b.x - gx, b.z);
  if (free && bd < 5.4 && hyp(b.vx, b.vz) < 9 && b.y < 1.6 && b.ft > .25) { let mn = 1e9; for (const q of P) if (q !== p) mn = min(mn, hyp(q.x - b.x, q.z - b.z)); if (hyp(b.x - p.x, b.z - p.z) < mn + .5) { go(p, b.x, b.z, true, .05); return; } }
  const out = clamp(3.1 - bd * .1, .75, 2.5), dx = b.x - gx, dz = b.z, L = hyp(dx, dz) || 1; go(p, gx + dx / L * out, clamp(dz / L * out * 1.08, -1.35, 1.35), false, .06); p.ix *= 1.1;
}

// ---------- เคลื่อนที่ ----------
// หันหน้าไปทางไหนตอนไม่มีบอล: มองบอลไว้เสมอ แต่ยิ่งวิ่งเร็วยิ่งต้องหันตามทางวิ่ง · ฝั่งรับถอยหลังหรือก้าวข้างได้เร็วกว่า ไม่หันหลังให้บอลถ้าไม่จำเป็น
const FD = [[0, 9], [2.6, 3.2], [3.7, 1.9], [4.8, 1.15], [6.6, .6]], FA = [[0, 9], [1.2, 3.2], [3, 1.1], [4.8, .6], [6.6, .25]];
function facing(S, p, s) {
  const { b, p: P, m } = S, B = Math.atan2(b.x - p.x, b.z - p.z); if (p.gk || s < .4) return B; const T = m.phase === 1 && (b.own >= 0 ? P[b.own].team !== p.team : m.ps !== p.team) ? FD : FA; let i = 0; while (i < 3 && s > T[i + 1][0]) i++; const mx = lerp(T[i][1], T[i + 1][1], clamp((s - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1)); if (mx > 3.14) return B;
  const v = Math.atan2(p.vx, p.vz); let e = angd(B, v); const c = angd(p.h, v); if (abs(e) > 2.3 && e * c < 0 && abs(c) > .3) e = Math.sign(c) * abs(e); return v + clamp(e, -mx, mx); // บอลอยู่หลังตรงๆ = หันฝั่งเดิมต่อ ไม่สะบัดกลับ
}
function move(S, p, i, dt) {
  const { b, m, cfg } = S, own = b.own === i; let mx = p.ix, mz = p.iz, mg = hyp(mx, mz); if (mg > 1) { mx /= mg; mz /= mg; mg = 1; }
  p.cd = max(0, p.cd - dt); p.tcd = max(0, p.tcd - dt); p.bst = max(0, p.bst - dt);
  if (p.st <= .01 && !p.gk) p.tr = 1; else if (p.st > .3) p.tr = 0; const hunt = p.isp === 2; let spr = p.isp && !p.tr && mg > .6; p.st = clamp(p.st + (spr ? hunt ? -.14 : -.22 : hyp(p.vx, p.vz) < 2 ? .15 : .085) * dt, 0, 1);
  const on = b.recv === i && b.own < 0 && (b.kt === A.THRU || b.kt === A.LOB); if (on && mg > .6) spr = 1; // วิ่งตามลูกทะลุช่อง = ใส่เต็มฝีเท้า
  let top = (p.gk ? 4.2 : spr ? (hunt ? HUNT : RUN) * lerp(.9, 1, min(1, p.st / .25)) * (on ? b.kt === A.THRU ? 1.12 : 1.04 : 1) : hunt ? 5.2 : p.tr ? 4.2 : JOG) * (own ? .93 : 1) * (p.hum < 0 && !p.gk && !S.ht?.[p.team] ? SPD[cfg.diff] : 1) * (p.bst > 0 ? 1.28 : 1) * (S.nf === 1 ? .95 : 1);
  if (m.phase === 0 || (own && (b.sp || b.hold))) { mx = mz = 0; if (own && (b.sp || p.hum >= 0) && mg > .2) p.h += clamp(angd(Math.atan2(p.ix, p.iz), p.h), -6 * dt, 6 * dt); }
  let acc = spr ? 13 : 17, turn = 10, face = p.h; const s0 = hyp(p.vx, p.vz);
  if (p.act) {
    const a = p.act, t0 = p.at; p.at += dt * (p.gk && t0 > .6 && (a === A.DIVE || a === A.FALL) ? GKUP[GL(S)] : 1); const t = p.at;
    if (TC[a] && t0 < TC[a] && t >= TC[a]) { if (a === A.ULT) ultKick(S, i); else doKick(S, i); }
    if (a <= A.LOB && a || a === A.HEAD || a === A.THROW || a === A.HEEL || a === A.VOLLEY) { const k = t < TC[a] ? .55 : .7; mx *= k; mz *= k; face = p.ad; turn = 15; acc = 11; }
    else if (a === A.ULT) { mx *= .1; mz *= .1; face = p.ad; turn = 14; }
    else if (a === A.CHEST) { mx *= .5; mz *= .5; face = p.ad; turn = 9; }
    else if (a === A.TACKLE) { if (t < .2) { mx = sin(p.ad); mz = cos(p.ad); top = 5.9; acc = 34; } else { mx *= .35; mz *= .35; } face = p.ad; turn = 14; }
    else if (a === A.SLIDE) { const v = 8 * max(0, 1 - t / .72); p.vx = sin(p.ad) * v; p.vz = cos(p.ad) * v; mx = mz = 0; acc = 0; face = p.ad; turn = 20; }
    else if (a === A.STEP) { const k = t < .24 ? .6 : 1.18; mx = sin(p.ad) * k; mz = cos(p.ad) * k; top = 5.3; acc = t < .24 ? 10 : 38; face = p.ad; }
    else if (a === A.CUT) { mx = sin(p.ad); mz = cos(p.ad); top = 5.8; acc = 48; face = p.ad; turn = t < .14 ? 3 : 13; }
    else if (a === A.DRAG) { const k = t < .16 ? 0 : 1; mx = sin(p.ad) * k; mz = cos(p.ad) * k; top = 4.9; acc = 32; face = p.ad; turn = 12; }
    else if (a === A.ROUL) { mx = sin(p.ad); mz = cos(p.ad); top = 4.7; acc = 23; face = p.ad; }
    else if (a === A.PANNA || a === A.FLICK) { const u = t / DUR[a], o = p.ap ? (a === A.PANNA ? .82 : .5) * cos(Math.PI * u) * p.af : 0, k = t < .1 ? .5 : p.ap ? 1 : .4; mx = sin(p.ad + o) * k; mz = cos(p.ad + o) * k; top = a === A.PANNA ? 6.2 : 5; acc = 34; face = p.ad; turn = 14; } // อ้อมข้างคู่แข่งไปเก็บบอล
    else if (a === A.BIKE) { mx = mz = 0; acc = t < .55 ? 3 : 14; face = p.ad; turn = 16; }
    else if (a === A.STUMBLE) { mx = mz = 0; acc = 5; face = p.h; }
    else if (a === A.FALL || a === A.FREEZE) { mx = mz = 0; acc = a === A.FALL ? 6 : 40; }
    else if (a === A.DIVE || a === A.SIDE) { mx = mz = 0; acc = t < p.btX ? 0 : t < p.btX + .25 ? 9 : 16; }
    else if (a === A.CATCH) { mx = mz = 0; }
    else if (a === A.CELEB) { const r = (i + Math.floor(m.gseq)) % 3; if (r === 1) { const v = max(0, 5.4 * (1 - max(0, t - .7) / 1.2)); const g = adir(p.team); mx = 0; mz = 0; acc = 0; const hh = Math.atan2(g * .5, p.az > 0 ? 1 : -1); p.vx = sin(hh) * v; p.vz = cos(hh) * v; if (abs(p.z) > S.hw - .6) p.vz = 0; face = hh; } else { const an = p.ad + t * .35; mx = sin(an) * (t < 2.6 ? .8 : 0); mz = cos(an) * (t < 2.6 ? .8 : 0); if (r === 2 && t > .8) mx = mz = 0; } }
    else if (a === A.SAD) { mx = mz = 0; }
    if (t >= (a === A.DIVE && p.ap < .5 ? GKLOW : DUR[a])) { p.act = 0; p.at = 0; if (a === A.ROUL) p.h = p.ad; if (a === A.BIKE && m.phase === 2 && p.team !== m.kt) act(p, A.CELEB, Math.atan2(adir(p.team) * .4, p.z > 0 ? 1 : -1), rnd(S)); }
  }
  p.wx = mx * top; p.wz = mz * top; p.wa = acc;
  if (acc > 0) { const tx = mx * top - p.vx, tz = mz * top - p.vz, L = hyp(tx, tz), k = L > acc * dt ? acc * dt / L : 1; p.vx += tx * k; p.vz += tz * k; }
  p.x += p.vx * dt; p.z += p.vz * dt; const s = hyp(p.vx, p.vz);
  if (!p.act) {
    if (own && mg > .15) face = Math.atan2(p.ix, p.iz); else if (!own) face = facing(S, p, s); else if (s > .6) face = Math.atan2(p.vx, p.vz);
    turn = s > 5 ? 7 : own ? 11 : 9;
  }
  if (p.act !== A.STUMBLE && p.act !== A.FALL && p.act !== A.FREEZE && p.act !== A.DIVE) p.h += clamp(angd(face, p.h), -turn * dt, turn * dt);
  if (s > .35) p.ph = (p.ph + gaitFreq(s, own) * dt) % 1;
  const lx = S.hl + (cfg.out ? 1.1 : -.3), lz = S.hw + (cfg.out ? .9 : -.3); p.x = clamp(p.x, -lx, lx); p.z = clamp(p.z, -lz, lz); void s0;
}
function bodies(S) {
  const P = S.p, b = S.b, bp = S.bp = P.map(p => [p.x, p.z]); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const p = P[i], q = P[j]; if (p.act === A.SLIDE || q.act === A.SLIDE || p.act === A.FALL || q.act === A.FALL) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), R = slick(p) || slick(q) ? p.act >= A.PANNA || q.act >= A.PANNA ? .26 : .4 : .6; if (d >= R || d < 1e-4) continue;
    const k = (R - d) / d * .5, wp = b.own === i ? .3 : 1, wq = b.own === j ? .3 : 1, w = wp + wq; p.x -= dx * k * 2 * wp / w; p.z -= dz * k * 2 * wp / w; q.x += dx * k * 2 * wq / w; q.z += dz * k * 2 * wq / w;
  }
  if (b.own >= 0 && b.sp) { const o = P[b.own]; for (const q of P) if (q.team !== o.team && !q.gk) { const dx = q.x - o.x, dz = q.z - o.z, d = hyp(dx, dz) || .01; if (d < 2.6) { q.x += dx / d * min(.09, 2.6 - d); q.z += dz / d * min(.09, 2.6 - d); } } }
  P.forEach((p, i) => { bp[i][0] = p.x - bp[i][0]; bp[i][1] = p.z - bp[i][1]; }); // ระยะที่โดนเบียดจังหวะนี้ (ภาพใช้ค่อยๆ เลื่อน ไม่ให้ตัวกระตุก)
}

// ---------- บอล ----------
const ROLL = .42; // แตะแล้วบอลเร็วกว่าคนกี่ส่วน (0 = บอลลอยค้างหน้าเท้าเหมือนติดไม้)
// อีก T วินาทีคนเลี้ยงจะอยู่ตรงไหน (สูตรเดียวกับ move) ใช้เล็งว่าต้องแตะบอลไปรอตรงไหน
const ahead = (p, T) => { const ex = p.wx - p.vx, ez = p.wz - p.vz, L = hyp(ex, ez), a = p.wa || 0, t1 = a > 0 ? min(T, L / a) : 0, k = L > 1e-4 ? (a * t1 * t1 * .5 + (a > 0 ? L * (T - t1) : 0)) / L : 0; return [p.x + p.vx * T + ex * k, p.z + p.vz * T + ez * k]; };
function dribble(S, dt) {
  const { b, m } = S, i = b.own, p = S.p[i], s = hyp(p.vx, p.vz), fx = sin(p.h), fz = cos(p.h), rx = -cos(p.h), rz = sin(p.h); // r = ขวามือของนักเตะ
  b.lt += dt; b.nt -= dt; b.ownT += dt; b.ft += dt;
  if (b.hold) { const dv = p.act === A.DIVE && p.ap >= .5, u = dv ? clamp((p.at - .64) / .36, 0, 1) : 1, su = u * u * (3 - 2 * u), la = dv ? (Math.sign(p.ad) || 1) * lerp(1.02, .6, clamp((p.at - .26) / .24, 0, 1)) * (1 - su) : 0, ff = dv ? lerp(.2, .36, su) : p.act === A.LOB || p.act === A.SHOT ? .5 : .36, k = 1 - Math.exp(-(dv ? 26 : p.act === A.LOB || p.act === A.SHOT ? 40 : 16) * dt), kk = p.act === A.LOB || p.act === A.SHOT ? clamp((p.at + .1) / .23, 0, 1) : 0, y = p.act === A.THROW ? .62 : kk ? lerp(1.02, .36, kk * kk) : dv ? lerp(max(.2, .3 + p.ap * .36 * (1 - clamp(p.at / .5, 0, 1))), 1.02, su) : 1.02; b.x += (p.x + fx * ff - b.x) * k; b.z += (p.z + fz * ff + la - b.z) * k; b.y += (y - b.y) * k; b.vx = p.vx; b.vz = p.vz; b.vy = 0; return; }
  const chase = (tx, tz, r) => { const k = 1 - Math.exp(-r * dt), ox = b.x, oz = b.z; b.x += (tx - b.x) * k + p.vx * dt * (1 - k); b.z += (tz - b.z) * k + p.vz * dt * (1 - k); b.vx = (b.x - ox) / dt; b.vz = (b.z - oz) / dt; };
  if (b.y > BR + .01) { b.vy -= GRAV * dt; b.y = max(BR, b.y + b.vy * dt); } else { b.y = BR; b.vy = 0; }
  if (b.sp) { p.x += (b.x - fx * .42 - p.x) * min(1, 9 * dt); p.z += (b.z - fz * .42 - p.z) * min(1, 9 * dt); b.vx = b.vz = 0; b.spT += dt; return; }
  const a = p.act, t = p.at;
  // ดูดบอลแบบความเร็วต่อเนื่อง (สปริงหน่วงพอดี) บอลไม่ดีดกลับหาเท้าทันที
  const spring = (tx, tz, w) => { b.vx += (w * w * (tx - b.x) + 2 * w * (p.vx - b.vx)) * dt; b.vz += (w * w * (tz - b.z) + 2 * w * (p.vz - b.vz)) * dt; b.x += b.vx * dt; b.z += b.vz * dt; }, qx = b.x - p.x, qz = b.z - p.z, dist = hyp(qx, qz);
  if (b.tf === 0) { // เพิ่งได้บอลที่ยังกลิ้งมาไม่ถึงเท้า: ปล่อยให้กลิ้งมาถึงก่อน แล้วค่อยแตะแรก
    if (b.nt > 0 && dist > .46 && (b.vx - p.vx) * qx + (b.vz - p.vz) * qz < 0) { b.x += b.vx * dt; b.z += b.vz * dt; return; }
    b.tf = (p.af || 1) * ROLL; b.vx = p.vx + (b.vx - p.vx) * .14; b.vz = p.vz + (b.vz - p.vz) * .14; b.nt = 0; b.lt = 0; b.tseq++;
  }
  if (a === A.SHOT || a === A.PASS || a === A.LOB || a === A.ULT) { const u = a === A.PASS ? .8 : 1.6, ux = qx / (dist || 1) + fx * u, uz = qz / (dist || 1) + fz * u, U = hyp(ux, uz) || 1, l = clamp(dist, .4, .56); spring(p.x + ux / U * l + rx * p.af * .06, p.z + uz / U * l + rz * p.af * .06, 20); b.nt = 0; return; }
  if (a === A.CHEST) { const l = lerp(.3, .46, clamp(t / .4, 0, 1)); chase(p.x + fx * l, p.z + fz * l, t < .1 ? 26 : 14); b.nt = 0; return; }
  if (isSkill(p)) {
    let tx, tz, r = 15; const ax = sin(p.ad), az = cos(p.ad);
    if (a === A.PANNA || a === A.FLICK) { const u = clamp(t / (DUR[a] - .06), 0, 1), l = lerp(.45, a === A.PANNA ? 3.15 : 3.3, a === A.PANNA ? 1 - (1 - u) ** 1.6 : u); tx = p.ax + ax * l; tz = p.az + az * l; r = 26; if (a === A.FLICK) { b.y = BR + 8.4 * u * (1 - u); b.vy = 0; } }
    else if (a === A.STEP) { const l = t < .26 ? .5 : .72; tx = p.x + ax * l; tz = p.z + az * l; }
    else if (a === A.CUT) { const l = .34 + t * .7; tx = p.x + ax * l + fx * .16; tz = p.z + az * l + fz * .16; r = 20; }
    else if (a === A.DRAG) { const k = clamp(t / .3, 0, 1), o = lerp(-.46, .46, k); tx = p.x + ax * o + rx * p.af * .16; tz = p.z + az * o + rz * p.af * .16; r = 18; }
    else { const an = p.ad + (t / DUR[a]) * Math.PI * 2 * .15 + Math.sin(t / DUR[a] * Math.PI) * .7; tx = p.x + sin(an) * .42; tz = p.z + cos(an) * .42; r = 18; }
    chase(tx, tz, r); b.nt = 0; return;
  }
  const mg = min(1, hyp(p.ix, p.iz)), still = mg < .15;
  if (still || m.phase !== 1) { const l = .32 + s * .045; if (b.nt > 0 && m.phase === 1 && s > 1) { const u = clamp((l - (qx * fx + qz * fz)) * 4, -1.6, 1.6), c = b.vx - p.vx, e = b.vz - p.vz; b.vx = p.vx + fx * u + c * .1; b.vz = p.vz + fz * u + e * .1; b.lt = 0; b.tf = (p.af || 1) * ROLL; b.tseq++; } spring(p.x + fx * l + rx * p.af * .1, p.z + fz * l + rz * p.af * .1, 10.5); b.nt = 0; return; }
  const dh = Math.atan2(p.ix, p.iz), dx = sin(dh), dz = cos(dh), bv = hyp(b.vx, b.vz), turn = max(bv > .6 ? abs(angd(dh, Math.atan2(b.vx, b.vz))) : 0, s > 1.5 ? abs(angd(dh, Math.atan2(p.vx, p.vz))) : 0), lead = .42 + s * .02;
  // บอลที่กลิ้งอยู่จะไปผิดที่ไหม (เปลี่ยนทาง เร่ง หรือชะลอ) ถ้าผิดและเท้าถึง ให้แตะใหม่
  let miss = 0; if (b.nt > dt && b.lt > .09) { const T = b.lt + b.nt, R = min(.6, abs(b.tf)), e0 = 1 + R * (1 - 2 * (b.lt + dt * .5) / T), e1 = 1 + R * (1 - 2 * (T - dt * .5) / T), w = b.nt * (e0 + e1) * .5 / e0, [ax, az] = ahead(p, b.nt - dt); miss = hyp(b.x + b.vx * w - ax - dx * lead, b.z + b.vz * w - az - dz * lead); }
  if (b.nt <= 0 && dist < 1 || miss > (b.lt > .2 ? .42 : .7) && dist < .88) {
    const short = turn > .28 || hyp(p.wx - p.vx, p.wz - p.vz) > 1.8, f = gaitFreq(max(s, 1.2), true), right = p.ph > .55 || p.ph < .08; let left = right ? (1.5 - p.ph) % 1 : ((1 - p.ph) % 1) || 1; if (left < .22) left += .5; const T = clamp(left / f * (s > 4.9 ? 1.35 : 1), .14, short ? .27 : .5), rl = short ? .12 : ROLL, sd = (right ? -1 : 1) * (turn > 2.2 ? .2 : .085), [ax, az] = ahead(p, T - dt), tx = ax + dx * lead - dz * sd, tz = az + dz * lead + dx * sd;
    b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; const v = hyp(b.vx, b.vz), mx = 10; if (v > mx) { b.vx *= mx / v; b.vz *= mx / v; } { const e = 1 + rl * (1 - dt / T); b.vx *= e; b.vz *= e; }
    b.nt = T; b.lt = 0; b.tf = right ? rl : -rl; b.tseq++;
  }
  b.x += b.vx * dt; b.z += b.vz * dt;
  // แตะแล้วบอลพุ่งนำออกไปก่อน ค่อย ๆ ช้าลงจนเท้าวิ่งมาทันพอดีจังหวะแตะถัดไป (เฉลี่ยทั้งช่วงเท่าความเร็วที่คำนวณไว้)
  { const T = b.lt + b.nt; if (b.nt > 0 && T > .05) { const R = min(.6, abs(b.tf)), e = t => 1 + R * (1 - 2 * clamp(t / T, 0, 1)), k = e(b.lt + dt * 1.5) / e(b.lt + dt * .5); b.vx *= k; b.vz *= k; } }
  if (dist > .82) { const k = min(1, (dist - .82) / .16) * min(1, 13 * dt), r = ((b.vx - p.vx) * qx + (b.vz - p.vz) * qz) / dist; if (r > -1.2) { b.vx -= qx / dist * (r + 1.2) * k; b.vz -= qz / dist * (r + 1.2) * k; } } // หลุดไกลตอนหักเลี้ยวแรง: บอลหมุนกลับช้า ๆ ไม่กระตุก
}
function flight(S, dt) {
  const { b, m, cfg } = S, live = m.phase === 1; b.ft += dt; b.lt += dt;
  if (b.vo > 0) { const p = S.p[b.vo - 1], a = p?.act, bk = a === A.BIKE; if (!bk && a !== A.VOLLEY || p.at >= TC[a]) b.vo = 0; else { const k = 1 - Math.exp(-dt * 20), f = bk ? .06 : .46, y = bk ? 1.72 : clamp(b.y, .5, 1.05); b.x += (p.x + sin(p.ad) * f - b.x) * k; b.z += (p.z + cos(p.ad) * f - b.z) * k; b.y += (y - b.y) * k; b.vx *= 1 - k; b.vz *= 1 - k; b.vy = 0; return; } } // บอลเข้าจุดปะทะของวอลเลย์/จักรยานอากาศ
  const sp = hyp(b.vx, b.vy, b.vz), ox = b.x;
  if (b.fx === 2 && b.ft < 1.6) { // ลูกพายุ: ส่ายแล้วพุ่งเข้าเป้า
    const dx = b.gx - b.x, dz = b.gz - b.z, d = hyp(dx, dz) || .01, k = clamp(d / 6, 0, 1), sw = cos(b.ft * 8.5) * 12 * k; b.vx = dx / d * 18 - dz / d * sw * .35; b.vz = dz / d * 18 + dx / d * sw; b.vy = (b.gy - b.y) * 2.4 + sin(b.ft * 15) * 2.4 * k;
  } else {
    const dr = b.fx === 1 ? 0 : .0095 * sp * dt; b.vx -= b.vx * dr; b.vy -= b.vy * dr; b.vz -= b.vz * dr;
    if (b.cv) { const c = b.cv * sp * dt * 8; const vx = b.vx; b.vx -= b.vz * c; b.vz += vx * c; b.cv *= 1 - .8 * dt; }
    if (b.y > BR + .002 || b.vy > 0) b.vy -= GRAV * (b.fx === 1 ? .5 : 1) * dt;
  }
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.xv > 0) xFly(S);
  if (b.y <= BR) { b.y = BR; if (b.vy < -1.1) { b.vy *= -.54; b.vx *= .94; b.vz *= .94; m.bseq++; } else { b.vy = 0; const v = hyp(b.vx, b.vz), q = v > 0 ? max(0, v - 1.45 * dt) / v : 0; b.vx *= q; b.vz *= q; } }
  // เสาและคาน
  for (const sx of [-1, 1]) {
    const gx = sx * S.hl; if (abs(b.x - gx) > .6) continue;
    for (const sz of [-1, 1]) if (b.y < GH + .1) post(S, gx, sz * GW, true); if (abs(b.z) < GW + .1) post(S, gx, 0, false);
  }
  const ax = abs(b.x), az = abs(b.z), sx = Math.sign(b.x), inMouth = az < GW && b.y < GH;
  if (ax > S.hl) {
    if (inMouth && (abs(ox) <= S.hl + .14)) { if (live && ax > S.hl + BR * .8) goal(S, b.x > 0 ? 0 : 1); }
    if (m.phase === 2 && b.fx !== 9 && az < GW + .05 && b.y < GH + .05) { // อยู่ในตาข่าย
      if (ax > S.hl + GD - BR) { b.x = sx * (S.hl + GD - BR); b.vx = -sx * min(.5, abs(b.vx) * .03); b.vz *= .3; b.vy *= .4; b.fx = 0; } if (ax > S.hl + BR && !b.fx) { b.vx *= 1 - 2.5 * dt; b.vz *= 1 - 2.5 * dt; } if (az > GW - BR) { b.z = Math.sign(b.z) * (GW - BR); b.vz *= -.15; } if (b.y > GH - BR) { b.y = GH - BR; b.vy = min(0, b.vy); } return;
    }
  }
  if (!cfg.out) {
    if (az > S.hw - BR) { b.z = Math.sign(b.z) * (S.hw - BR); b.vz *= -.78; m.wseq++; b.fx = 0; if (b.xk === 3 || b.xk === 4) b.cv = 0; if (b.wp === 1) { b.wp = 2; if (b.xk) xBounce(S); } }
    if (ax > S.hl - BR && !(az < GW - .02 && b.y < GH - .02)) { b.x = sx * (S.hl - BR); b.vx *= -.76; m.wseq++; b.fx = 0; }
  } else {
    if (live) {
      if (az > S.hw + BR) setPiece(S, 1, 1 - b.lteam, clamp(b.x, -S.hl + .3, S.hl - .3), Math.sign(b.z) * S.hw);
      else if (ax > S.hl + BR && !inMouth) { const def = b.x > 0 ? 1 : 0; if (b.lteam === def) setPiece(S, 2, 1 - def, sx * (S.hl - .15), Math.sign(b.z || 1) * (S.hw - .15)); else setPiece(S, 3, def, sx * (S.hl - 2.2), 0); }
    }
    if (az > S.hw + 1.75) { b.z = Math.sign(b.z) * (S.hw + 1.75); b.vz *= -.45; if (b.y < 1) m.wseq++; } if (ax > S.hl + 2.05) { b.x = sx * (S.hl + 2.05); b.vx *= -.4; if (b.y < 1) m.wseq++; }
  }
}
function post(S, x, z, vert) {
  const b = S.b, r = BR + .045, dx = b.x - x, dy = vert ? 0 : b.y - GH, dz = vert ? b.z - z : 0, d = hyp(dx, dy, dz); if (d >= r || d < 1e-5) return;
  const nx = dx / d, ny = dy / d, nz = dz / d, vn = b.vx * nx + b.vy * ny + b.vz * nz; b.x = x + nx * r; if (vert) b.z = z + nz * r; else b.y = GH + ny * r;
  if (vn < 0) { b.vx -= 1.72 * vn * nx; b.vy -= 1.72 * vn * ny; b.vz -= 1.72 * vn * nz; if (vn < -2) S.m.pseq++; if (b.fx === 2) b.fx = 0; }
}
function goal(S, team) {
  const { m, b, p: P } = S; const wo = b.xf && b.lteam === team ? 2 : 1; m.xg = wo; if (team) m.s1 += wo; else m.s0 += wo; m.phase = 2; m.pt = 0; m.gseq++; m.slow = .5; m.kt = 1 - team;
  let sc = b.last; if (sc < 0 || P[sc].team !== team) { let bd = 1e9; P.forEach((p, i) => { const d = hyp(p.x - b.x, p.z - b.z); if (p.team === team && !p.gk && d < bd) { bd = d; sc = i; } }); }
  m.scorer = sc; b.own = -1; b.recv = -1;
  P.forEach((p, i) => { if (p.act === A.FALL || p.act === A.DIVE || p.act === A.BIKE) return; if (p.team === team) act(p, A.CELEB, Math.atan2(adir(team) * .4, p.z > 0 ? 1 : -1), rnd(S)); else act(p, A.SAD, p.h, rnd(S)); });
  for (const h of S.h) if (h.on) h.en = min(1, h.en + (h.team === team ? .03 : .08)); addBe(S, 1 - team, .28);
}
function setPiece(S, type, team, x, z) {
  S.m.ps = team; calm(S.b);
  const { m, p: P } = S; m.phase = 3; m.pt = 0; m.ot = type; m.tt = team; m.ox = x; m.oz = z; m.whi++; let bd = 1e9; m.tk = -1;
  P.forEach((p, i) => { if (p.team !== team) return; if (type === 3 ? S.cfg.gk && !p.gk : p.gk) return; const d = hyp(p.x - x, p.z - z) - (p.hum >= 0 ? 1.5 : 0); if (d < bd) { bd = d; m.tk = i; } });
  if (!P[m.tk].gk && P[m.tk].hum < 0) { const s = humansOn(S, team); if (s >= 0) control(S, s, m.tk); }
}
function contest(S, dt) {
  const { b, p: P, m, cfg } = S;
  if (b.vo > 0) return; if (b.own < 0) {
    let best = -1, bd = 1e9; const sp = hyp(b.vx, b.vy, b.vz), aid = b.recv >= 0 && (b.kt === A.PASS || b.kt === A.LOB || b.kt === A.THROW || b.kt === A.THRU) && P[b.recv].hum >= 0, rd = aid ? hyp(b.x - P[b.recv].x, b.z - P[b.recv].z) : 9; // ลูกที่คนเล่นส่งให้กัน · rd = บอลห่างคนรับเท่าไร
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (b.xv && i === abs(b.xv) - 1) continue; if (i === b.last && b.ft < (b.recv >= 0 && b.recv !== i ? 1.6 : .3)) continue; // คนส่งไม่วิ่งไปรับลูกตัวเอง
      if (p.act === A.SLIDE && p.at > .05 && p.at < .55 && i !== b.last && b.y < .7 && !b.fx && hyp(b.x - p.x, b.z - p.z) < .95) { b.last = i; b.lteam = p.team; b.recv = -1; b.kt = 0; b.ft = .1; b.vx = sin(p.ad) * 4.5 + b.vx * .1; b.vz = cos(p.ad) * 4.5 + b.vz * .1; b.vy = .7; m.stseq++; calm(b); return; } // สไลด์โดนบอลที่ไม่มีเจ้าของ
      if (busy(p) && p.act !== A.DIVE) continue;
      if (p.gk && abs(p.x) > S.hl - 6) { if (saveTry(S, i, sp)) return; if (b.lteam !== p.team && sp > 8) continue; }
      if (p.act === A.DIVE || p.act === A.SIDE || p.act >= A.SHOT && p.act <= A.HEAD || p.act === A.VOLLEY) continue;
      const cut = aid && p.team !== b.lteam; if (cut && b.ft < [.34, .26, .18][cfg.diff]) continue;
      const dx = b.x - p.x - sin(p.h) * .18, dz = b.z - p.z - cos(p.h) * .18, d = hyp(dx, dz);
      if (b.fx === 1) { if (d < .55 && b.y < 1.9 && p.team !== b.lteam) { act(p, A.FALL, p.h); p.vx = b.vx * .22; p.vz = b.vz * .22; m.skseq++; } continue; } if (b.fx === 2) continue;
      const y1 = b.y + b.vy * .12 - .07, d1 = hyp(b.x + b.vx * .12 - p.x - p.vx * .1, b.z + b.vz * .12 - p.z - p.vz * .1), up = !p.gk && y1 > 1.12 && y1 < 2.2 && d1 < .85, gd = hyp(adir(p.team) * S.hl - p.x, p.z); // up = อีกนิดเดียวบอลจะถึงหัว
      if (p.hum >= 0) { // กดรอไว้หรือกดค้างอยู่ตอนบอลมาถึง = โหม่ง/วอลเลย์/ส่งจังหวะเดียวให้ตรงจังหวะเอง
        const h = S.h[p.hum], k = h.buf || (h.chg > .03 && b.y > .5 && b.ft > .12 ? A.SHOT : b.y > .95 && h.pc > 0 ? h.pk : 0);
        if (k && (up || y1 <= 1.12 && d < 1)) { const mate = b.recv === i && b.lteam === p.team, q = h.buf ? h.bufT : 0, pw = h.buf ? h.bufP : h.chg > 0 ? shotPw(h.chg) : passPw(h.pc); b.recv = -1; startKick(S, i, up && k === A.THRU ? A.PASS : k, pw, h.mx, h.mz, undefined, h.buf ? h.bx : 0); if (p.act === A.HEAD) headAt(S, p); else if (p.act < A.VOLLEY) p.at = .05; if (mate && k !== A.SHOT) p.ot = q > .46 ? 2 : 1; if (h.chg > 0) h.chg = -99; h.pc = h.buf = 0; return; } // จังหวะเดียว: ปล่อยปุ่มพอดีตอนบอลมาถึง = แรงขึ้น
      } else if (up && !p.act && b.y > 1.2) {
        const D = cfg.diff, mt = S.ht?.[p.team] ? 2 : D; if (p.team === b.lteam && gd < 9 && rnd(S) < [.07, .13, .2][mt]) { b.recv = -1; startKick(S, i, A.SHOT, .4, adir(p.team), rnd(S) - .5); if (p.act === A.HEAD) headAt(S, p); return; }
        if (p.team !== b.lteam && d1 < .6 && S.hl * 2 - gd < 13 && rnd(S) < [.03, .06, .1][mt] * (b.recv >= 0 && hyp(P[b.recv].x - b.x, P[b.recv].z - b.z) < 1.1 ? S.ht?.[b.lteam] ? .2 : .5 : 1)) { b.recv = -1; startKick(S, i, A.PASS, .6, adir(p.team), rnd(S) - .5); if (p.act === A.HEAD) headAt(S, p); else p.at = .02; return; } // โหม่งสกัด
      } else if (!up && !p.gk && !p.act && p.team === b.lteam && b.y > .6 && b.ft > .3 && d < .9 && gd < 9 && rnd(S) < [.02, .06, .11][cfg.diff]) { startKick(S, i, A.SHOT, .4, adir(p.team), rnd(S) - .5); return; } // บอทวอลเลย์
      const lb = b.kt === A.LOB && b.recv >= 0 && S.ht?.[b.lteam], reach = i === b.recv ? lb ? 1.15 : b.kt === A.THROW || aid ? .95 : .78 : cut ? rd < 1.7 ? .3 : p.hum >= 0 ? .55 : [.34, .42, .5][cfg.diff] : sp > 15 ? b.kt === A.SHOT && p.hum < 0 && b.last >= 0 && P[b.last].hum >= 0 ? [.25, .34, .4][cfg.diff] : .4 : .62; if (d < reach && b.y < (i === b.recv ? lb ? 1.72 : 1.55 : 1.3) && d < bd) { bd = d; best = i; }
    }
    if (best >= 0) { const p = P[best]; if (sp < 15 || (best === b.recv && sp < 21)) { const y = b.y, a = Math.atan2(-b.vx, -b.vz), e = angd(a, p.h), sd = (b.x - p.x) * -cos(p.h) + (b.z - p.z) * sin(p.h); gain(S, best, false); if (y <= .8) { b.tf = 0; b.nt = .2; } if (y > .8 && !p.gk) { act(p, A.CHEST, p.h + (abs(e) > 1.9 ? 0 : clamp(e, -.9, .9)), y > 1.38 ? 2 : y > 1.02 ? 1 : 0); p.af = sd < 0 ? -1 : 1; b.vy = .7; m.bseq++; } } else { const k = .3; b.vx = -b.vx * k + p.vx; b.vz = -b.vz * k + (rnd(S) - .5) * 5; b.vy = 1.5 + rnd(S) * 2; b.last = best; b.lteam = p.team; b.ft = 0; b.kt = 0; b.recv = -1; m.bseq++; calm(b); } }
    return;
  }
  if (b.hold || b.sp || b.y > 1.1) return; const o = P[b.own], fresh = b.ownT < .5; // เพิ่งได้บอล มีจังหวะตั้งตัว
  for (let j = 0; j < P.length; j++) {
    const q = P[j]; if (q.team === o.team) continue; const d = hyp(b.x - q.x, b.z - q.z), od = hyp(o.x - q.x, o.z - q.z);
    if (q.act === A.TACKLE && q.at > .05 && q.at < .27 && d < .88 && !q.ap) {
      q.ap = 1; if (slick(o) || o.act === A.ULT) { act(q, A.STUMBLE, q.h, rnd(S)); m.skseq++; if (isSkill(o)) style(S, b.own, stOf(o.act)); continue; }
      if (rnd(S) < (q.hum >= 0 ? o.hum >= 0 ? .72 : [.92, .84, .76][cfg.diff] : [.4, .62, .76][cfg.diff] * (S.nf === 1 ? .8 : 1)) * (fresh ? .3 : 1)) { gain(S, j, true); q.act = 0; o.tcd = .4; o.vx *= .4; o.vz *= .4; return; }
    } else if (q.act === A.SLIDE && q.at < .55 && d < .95 && !slick(o) && o.act !== A.ULT) {
      b.own = -1; b.last = j; b.lteam = q.team; b.ft = .1; b.vx = sin(q.ad) * 5.5 + (rnd(S) - .5) * 2; b.vz = cos(q.ad) * 5.5 + (rnd(S) - .5) * 2; b.vy = .8; b.recv = -1; b.kt = 0; m.stseq++; if (od < .95) act(o, A.STUMBLE, o.h, rnd(S)); unchain(S, o.team); calm(b); style(S, j, ST.STEAL); return;
    } else if (!q.act && !fresh && !slick(o) && d < .42 && b.lt > .08 && hyp(o.x - b.x, o.z - b.z) > d + .08) { if (rnd(S) < dt * (q.hum >= 0 ? 7 : q.gk ? 9 : [1, 2.4, 4][cfg.diff])) { gain(S, j, true); return; } }
    if (q.gk && !q.act && d < .75 && abs(b.x) > S.hl - 5 && !slick(o) && rnd(S) < dt * 5) { gain(S, j, true); b.hold = 1; b.holdT = 0; return; }
  }
}
function saveTry(S, i, sp) {
  const { b, m, cfg } = S, p = S.p[i], D = GL(S); if (b.ft < .06) return false; const dx = b.x - p.x; if (abs(dx) > .1 + sp / 60) return false;
  const dz = b.z - p.z, s = Math.sign(p.ad) || 1, q = dz * s, a = p.act, mine = a === A.DIVE || a === A.SIDE || a === A.CATCH, R = [.2, .26, .32][D], on = abs(b.z - p.btZ) < [.3, .33, .36][D]; let hit = abs(dz) < R && b.y < 1.65; // โดนตัว
  if (a === A.DIVE) { const k = clamp(p.at / [.27, .2, .16][D], 0, 1), L = .5 + 1.0 * k - .2; hit = p.at < .75 && q > -.22 && q < L + .24 && (on && abs(b.y - lerp(1.1, p.ap, k)) < .4 || q < .6 && abs(b.y - .6) < .35); }
  else if (a === A.SIDE) { const k = clamp(p.at / [.24, .18, .14][D], 0, 1); hit ||= on && q < .46 + .6 * k && b.y < 1.95; }
  else if (a === A.CATCH) hit ||= on && abs(dz) < .48 && b.y < 2.15;
  if (b.fx && m.gs && abs(dz) < 1.7) { // เซฟไม้ตาย!
    m.gs = 0; m.gsq++; m.sseq++; m.slow = .5; const v = b.vx; addBe(S, p.team, .4); if (!mine) { act(p, A.CATCH, dz, b.y); p.btX = .02; p.btZ = b.z; } gain(S, i, false); b.hold = 1; b.holdT = -.45; p.btT = 0; p.vx = clamp(v * .11, -2.6, 2.6); return true;
  }
  if (b.fx === 2 || !hit) return false;
  if (b.lteam === p.team && sp < 9 && (b.kt === A.PASS || b.kt === A.THRU)) { gain(S, i, false); return true; }
  if (b.fx === 1) { act(p, A.FALL, p.h); p.vx = b.vx * .16; p.vz = b.vz * .16; m.skseq++; return true; }
  m.sseq++; b.fx = 0; addBe(S, p.team, .1); if (!mine) { act(p, A.CATCH, dz, b.y); p.btX = .02; p.btZ = b.z; }
  // รับติดมือหรือปัด: ลูกตรงตัวรับอยู่เกือบหมด ลูกสุดเอื้อมกับลูกเลียดข้างตัวได้แค่ปัด
  const [mx, ch] = a === A.CATCH ? [[19, 23, 27][D], [.74, .88, .97][D]] : a === A.SIDE ? b.y < .45 ? [10, .9] : [[14, 17, 20][D], [.5, .66, .82][D]] : a === A.DIVE ? [[14, 17, 20][D], [.4, .58, .76][D]] : [11, .6];
  if (sp < mx && rnd(S) < ch || sp < 9) { gain(S, i, false); b.hold = 1; b.holdT = a === A.DIVE ? -.2 : 0; p.btT = 0; if (a === A.DIVE && sp > 13) m.slow = max(m.slow, .2); return true; }
  const o = Math.sign(b.z - p.z * .5) || s, d = adir(p.team), T = (S.hl - abs(b.x)) / (abs(b.vx) * .5 + .1), r = rnd(S);
  if (cfg.out && a === A.DIVE && T > .04 && T < .3 && r < .55 && (abs(b.z) > .85 || b.y > 1.45)) { // ปัดพ้นเสา/พ้นคาน = เตะมุม
    b.vx *= .5; if (b.y > 1.45 && abs(b.z) < 1.2) { b.vy = (GH + .38 - b.y) / T + .5 * GRAV * T; b.vz *= .3; } else { b.vz = Math.sign(b.z) * max(3.5, (GW + .36 - abs(b.z)) / T); b.vy = .5 + rnd(S) * 1.5; }
  } else { b.vx = d * sp * (.12 + r * .18); b.vz = o * (2.6 + sp * .1 + rnd(S) * 2.4); b.vy = (b.y < .45 ? .4 : 1.2) + rnd(S) * 2.2; }
  b.last = i; b.lteam = p.team; b.ft = 0; b.kt = 0; b.recv = -1; calm(b);
  return true;
}

// บอลหลุดไม่มีเจ้าของ: ทีมละคนที่ถึงก่อนวิ่งไปเก็บ คนเล่นกำลังไปเก็บอยู่แล้ว = บอทไม่แย่ง
function chasers(S) {
  const { b, p: P } = S; S.ch = [-1, -1]; const m = S.m; if (b.own >= 0) { m.ps = P[b.own].team; return; } const bt = [9, 9], hm = [9, 9], tt = [9, 9];
  P.forEach((p, i) => { if (p.gk) { const q = ballAt(b, .6); if (abs(q[0] - p.x) < 3 && abs(q[1]) < 4.5) tt[p.team] = min(tt[p.team], hyp(q[0] - p.x, q[1] - p.z) / 5); return; } if (busy(p)) return; const it = intercept(S, p, 5.6)[2]; tt[p.team] = min(tt[p.team], it); const h = p.hum >= 0 ? S.h[p.hum] : null; if (h) { if (hyp(p.x - b.x, p.z - b.z) < 1.8 || hyp(h.mx, h.mz) > .2 || h.hd > 0) hm[p.team] = min(hm[p.team], it); return; } const t = it; if (t < bt[p.team]) { bt[p.team] = t; S.ch[p.team] = i; } });
  for (let t = 0; t < 2; t++) if (hm[t] < bt[t] + .3) S.ch[t] = -1;
  // m.ps = ทีมที่กำลังจะได้บอล: ลูกส่ง/ลูกยิงยังเป็นของทีมที่เตะ เว้นแต่อีกทีมถึงก่อนชัด ๆ · โดนแย่งหรือแฉลบ = เป็นของทีมที่แตะล่าสุดถ้าถึงพอ ๆ กัน
  if (m.phase === 1) { const c = m.ps, o = 1 - c, r = b.recv >= 0 ? P[b.recv].team : b.kt === A.SHOT && b.ft < .8 ? b.lteam : -1; if (tt[o] + (r === c ? (b.y > 1 || b.vy > 1) && b.ft < 1.6 ? 1.2 : .6 : r === o ? 0 : b.lteam === o ? 0 : .5) < tt[c]) m.ps = o; }
}
// ตอนรับ: คนเดียวเข้าหาบอล (คนเล่นถ้าอยู่ใกล้ ไม่งั้นบอทตัวใกล้สุด) ที่เหลือจับคู่ประกบคู่แข่งคนละตัว ระยะวิ่งรวมสั้นสุด
// ตัวเข้าบอลโดนเลี้ยงผ่านแถวหน้าประตู = หนึ่งคนทิ้งตัวที่ประกบมาบังทางยิง (S.cv)
function defend(S) {
  const { b, p: P } = S; S.pr = [-1, -1]; S.cv = [-1, -1]; S.mk = P.map(() => -1);
  for (let t = 0; t < 2; t++) {
    let c = b.own >= 0 ? b.own : b.recv; if (c >= 0 && P[c].team === t) continue; const g = -adir(t) * S.hl, gb = hyp(g - b.x, b.z), hold = b.own >= 0 && b.hold;
    if (c < 0) { let bd = 1e9; P.forEach((q, i) => { if (q.team === t || q.gk) return; const e = hyp(q.x - b.x, q.z - b.z); if (e < bd) { bd = e; c = i; } }); }
    const opp = [], bots = [], free = []; let press = -1, pd = 1e9;
    P.forEach((q, i) => {
      if (q.gk) return; if (q.team !== t) { if (i !== c) opp.push(i); return; } if (q.hum < 0) { if (!busy(q)) bots.push(i); return; }
      const e = hyp(q.x - b.x, q.z - b.z), hd = S.h[q.hum].hd >= .14; if (!hold && !busy(q) && (e < 4.5 || hd && e < 9) && !(b.own >= 0 && b.ownT > 3 && !hd)) { if (e < pd) { pd = e; press = i; } } else free.push(i);
    });
    for (const i of free) { let bd = 3.5, k = -1; opp.forEach((o, n) => { const e = hyp(P[o].x - P[i].x, P[o].z - P[i].z); if (e < bd) { bd = e; k = n; } }); if (k >= 0) opp.splice(k, 1); }
    const take = f => { let bd = 1e9, k = -1; bots.forEach((i, n) => { const v = f(P[i]); if (v < bd) { bd = v; k = n; } }); return k < 0 ? -1 : bots.splice(k, 1)[0]; };
    if (press < 0) { if (S.ch[t] >= 0) { const k = bots.indexOf(S.ch[t]); if (k >= 0) bots.splice(k, 1); press = S.pr[t] = S.ch[t]; } else press = S.pr[t] = take(q => hyp(q.x - b.x, q.z - b.z) + ((q.x - b.x) * adir(t) > 0 ? 2 : 0)); }
    const q = P[press]; if (b.own >= 0 && !hold && !b.sp && gb < 10 && (S.ht[t] || S.cfg.diff > 0) && (!q || busy(q) || hyp(q.x - b.x, q.z - b.z) > 3 || hyp(g - q.x, q.z) > gb + 0.8)) S.cv[t] = take(o => hyp(o.x - lerp(b.x, g, .3), o.z - b.z * .7));
    const cost = bots.map(i => opp.map(o => { const u = P[o], L = hyp(g - u.x, u.z) || 1; return hyp(u.x + (g - u.x) / L * 1.5 - P[i].x, u.z - u.z / L * 1.5 - P[i].z); })), risk = opp.map(o => max(0, 18 - hyp(g - P[o].x, P[o].z)) * .8), used = opp.map(() => 0), cur = [], n = min(bots.length, opp.length); let bs = 1e9, pick = [];
    const go2 = (k, v, left) => { if (v >= bs) return; if (k === bots.length) { opp.forEach((_, j) => { if (!used[j]) v += risk[j]; }); if (v < bs) { bs = v; pick = cur.slice(); } return; } for (let j = 0; j < opp.length; j++) if (!used[j]) { used[j] = 1; cur[k] = j; go2(k + 1, v + cost[k][j], left - 1); used[j] = 0; } if (bots.length - k > left) { cur[k] = -1; go2(k + 1, v, left); } };
    go2(0, 0, n); bots.forEach((i, k) => { S.mk[i] = pick[k] >= 0 ? opp[pick[k]] : -1; });
  }
}
export function step(S, inputs) {
  const { m, b, p: P, cfg } = S; const pace = PACE(S); let dt = DT * pace; m.tick = (m.tick + 1) % 1e6; if (m.slow > 0) { m.slow = max(0, m.slow - DT); dt *= .34; }
  m.pt += dt / pace; b.wl = cfg.out ? 0 : S.hw - BR; if (m.phase === 1) for (const t of '01') if (m['ct' + t] > 0 && (m['ct' + t] -= dt) <= 0) m['cb' + t] = m['ct' + t] = 0;
  if (m.phase === 1 && b.own >= 0 && b.hold && P[b.own].gk && P[b.own].hum < 0 && !locked(S, P[b.own].team)) { let s = -1, bd = 1e9; for (let k = 0; k < MAXH; k++) { const h = S.h[k]; if (!h.on || h.pl < 0 || h.team !== P[b.own].team) continue; const e = hyp(P[h.pl].x - P[b.own].x, P[h.pl].z - P[b.own].z); if (e < bd) { bd = e; s = k; } } if (s >= 0) { control(S, s, b.own); const h = S.h[s]; h.chg = h.pc = h.buf = h.hd = 0; for (const q of P) if (q.team === h.team && !q.gk) q.btT = 0; } }
  for (let i = 0; i < MAXH; i++) if (S.h[i].on) human(S, i, inputs[i] || { mx: S.h[i].mx, mz: S.h[i].mz, b: S.h[i].bt }, dt);
  S.ht = [0, 1].map(t => S.h.some(h => h.on && h.team === t)); chasers(S); defend(S);
  S.rl = null; for (const h of S.h) if (h.on && h.pc > 0 && h.pk === A.LOB && b.own === h.pl && b.own >= 0 && (b.hold || S.nf > 1)) S.rl = (b.hold ? gkLong : lobAim)(S, h.pl, h.mx, h.mz, passPw(h.pc));
  if (b.own >= 0 && b.hold && P[b.own].btD >= 300 && (P[b.own].act === A.LOB || P[b.own].act === A.THROW)) S.rl = { j: P[b.own].btD - 300, x: b.gx, z: b.gz }; // โกลปล่อยปุ่มแล้ว กำลังเหวี่ยงขา: คนรับออกวิ่งเลย
  S.rn = null; for (const h of S.h) if (h.on && h.pc > 0 && h.pk === A.THRU && b.own === h.pl && b.own >= 0) S.rn = thruAim(S, h.pl, h.mx, h.mz, passPw(h.pc));
  if (m.phase === 0) { if (m.pt >= 0) { m.phase = 1; m.whi++; } }
  else if (m.phase === 1) { m.time -= dt / pace; m.be0 = min(1, m.be0 + dt * .002); m.be1 = min(1, m.be1 + dt * .002); if (m.time <= 0 && !(b.own < 0 && b.kt === A.SHOT && b.ft < 1)) { if (m.s0 === m.s1 && cfg.gold) { m.gold = 1; m.time = 0; } else { m.phase = 4; m.pt = 0; m.whi++; const w = m.s0 > m.s1 ? 0 : m.s1 > m.s0 ? 1 : -1; P.forEach(p => act(p, p.team === w ? A.CELEB : A.SAD, p.h, rnd(S))); } } }
  else if (m.phase === 2 && (m.pt > (cfg.rp === 0 ? 2.2 : 6.2) || S.h.some(h => h.on) && S.h.every(h => !h.on || h.sk))) { if (m.gold || (m.time <= 0 && m.s0 !== m.s1)) { m.phase = 4; m.pt = 0; } else kickoff(S, m.kt, 1.2); }
  else if (m.phase === 3) {
    const t = P[m.tk], d = adir(t.team), hold = m.ot === 3 && t.gk, sx = hold ? -d * (S.hl - 1.6) : m.ox - (m.ot === 2 ? Math.sign(m.ox) * -.3 : 0), sz = hold ? 0 : m.oz + Math.sign(m.oz) * .38;
    if (m.pt > .55) { b.x = m.ox; b.z = m.oz; b.y = BR; b.vx = b.vy = b.vz = 0; b.fx = 0; }
    go(t, sx, sz, true, .1); if (m.pt > 1.5) { t.x += (sx - t.x) * .12; t.z += (sz - t.z) * .12; }
    if (m.pt > .8 && hyp(t.x - sx, t.z - sz) < .4) { m.phase = 1; b.own = m.tk; b.last = m.tk; b.lteam = t.team; b.recv = -1; b.ft = 1; b.kt = 0; b.ownT = 0; if (hold) { b.hold = 1; b.holdT = .3; } else { b.sp = 1; b.spT = 0; t.h = m.ot === 2 ? Math.atan2(-Math.sign(m.ox) * .5, -Math.sign(m.oz)) : m.ot === 3 ? d * Math.PI / 2 : Math.atan2(d * .5, -Math.sign(m.oz)); } }
  }
  if (b.own >= 0 && b.sp && b.spT > 4.5 && P[b.own].hum >= 0 && !P[b.own].act) startKick(S, b.own, A.PASS, .5, 0, 0);
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (m.phase === 0) { p.ix = p.iz = 0; } else if (m.phase === 2 || m.phase === 4) { if (!p.act) p.ix = p.iz = 0; }
    else if ((p.hum < 0 || p.gk && b.own !== i) && !(m.phase === 3 && i === m.tk)) { if (p.gk) keeper(S, i, dt); else bot(S, i, dt); }
    move(S, p, i, dt);
  }
  bodies(S);
  if (b.own >= 0) {
    dribble(S, dt);
    if (m.phase === 1 && !b.sp && b.own >= 0) {
      const o = P[b.own]; if (!b.hold && hyp(b.x - o.x, b.z - o.z) > 2) { b.own = -1; b.ft = 0; b.kt = 0; }
      if (cfg.out && !b.hold) { if (abs(b.z) > S.hw + BR) { const x = b.x, z = b.z; b.own = -1; setPiece(S, 1, 1 - o.team, clamp(x, -S.hl + .3, S.hl - .3), Math.sign(z) * S.hw); } else if (abs(b.x) > S.hl + BR) { const def = b.x > 0 ? 1 : 0; if (abs(b.z) < GW && def !== o.team) goal(S, o.team); else { b.own = -1; if (o.team === def) setPiece(S, 2, 1 - def, Math.sign(b.x) * (S.hl - .15), Math.sign(b.z || 1) * (S.hw - .15)); else setPiece(S, 3, def, Math.sign(b.x) * (S.hl - 2.2), 0); } } }
      else if (!cfg.out) { if (abs(b.x) > S.hl && abs(b.z) < GW) { const def = b.x > 0 ? 1 : 0; if (def !== o.team) goal(S, o.team); } b.z = clamp(b.z, -S.hw + BR, S.hw - BR); if (abs(b.z) > GW - .1) b.x = clamp(b.x, -S.hl + BR, S.hl - BR); }
    }
  } else flight(S, dt);
  if (m.phase === 1) contest(S, dt);
}
