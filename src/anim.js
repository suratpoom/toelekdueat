// ท่าทาง: เดิน/วิ่ง/เตะ/โหม่งจากคนจริง (moves.js) + เท้าปักจุดจริงบนพื้นทุกท่า ถอยหลัง/ก้าวข้าง/หันสะโพกได้ แล้วแก้ข้อต่อด้วย IK
import * as T from 'three';
import { D, BN } from './body.js';
import { gaitAt, footAt, kickAt } from './real.js';
import { A, DUR, TC, GKLOW, gaitFreq, angd } from './sim.js';
const { sin, cos, PI, min, max, abs, sign, exp } = Math, TAU = PI * 2, hypot = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, L = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// ช่องของท่า
export const F = { px: 0, py: 1, pz: 2, pyaw: 3, ppit: 4, prol: 5, syaw: 6, spit: 7, srol: 8, hyaw: 9, hpit: 10, spin: 11, ff: 12 }, FT = [13, 21], AR = [29, 33], HR = 37, NP = 38; // เท้า: x y z pitch yaw roll toe kneeOut · แขน: flex abd twist elbow
const KV = [0, 1.5, 3, 5, 7.2], tab = (a, v) => { let i = 0; while (i < 3 && v > KV[i + 1]) i++; return L(a[i], a[i + 1], cl((v - KV[i]) / (KV[i + 1] - KV[i]))); };
const DUTY = [.62, .53, .34, .28, .25], PY = [.962, .95, .926, .905, .902], WID = [.115, .1, .095, .09, .085], S0 = .05; // DUTY = สัดส่วนเวลาที่เท้าอยู่บนพื้น
const mod = x => x - Math.floor(x);
const kf = (t, a) => { if (t <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (t < a[i][0]) return L(a[i - 1][1], a[i][1], ss(a[i - 1][0], a[i][0], t)); return a[a.length - 1][1]; };
const env = (t, i, o, d) => ss(0, i, t) * (1 - ss(d - o, d, t));
const toeY = h => .115 * sin(h) + .085 * cos(h), toeF = h => .115 - .115 * cos(h) + .085 * sin(h), heelF = h => .05 - .05 * cos(h) + .085 * sin(h); // เขย่งปลายเท้า: ข้อเท้าสูงเท่าไร เลื่อนหน้าเท่าไร · ลงส้น: ข้อเท้าอยู่หลังจุดแบนเท่าไร

const KA = new Float32Array(30), KB = new Float32Array(30), fq = new Float32Array(6), nm = { x: 0, z: 0, y: 0, pi: 0, toe: 0, kn: 0 }; // ท่าเตะ: ตอนนี้ / ตอนโดนบอล · เท้าตามท่าคนจริง
const SOFT = new Set([A.DIVE, A.SIDE, A.CATCH, A.BIKE, A.HEAD, A.FALL, A.ROUL, A.CELEB]), KICK = new Set([A.SHOT, A.ULT, A.PASS, A.LOB, A.HEEL, A.VOLLEY, A.TACKLE, A.CHEST]);
const LIFT = new Set([A.SHOT, A.ULT, A.PASS, A.LOB, A.TACKLE, A.STEP, A.CUT, A.PANNA]);
const _xz = [0, 0], piv = (q, y) => { q.x += (sin(q.y) - sin(y)) * .115; q.z += (cos(q.y) - cos(y)) * .115; q.y = y; }; // หมุนเท้าที่เหยียบอยู่บนปลายเท้า ปลายเท้าอยู่กับที่
export class Rig {
  constructor(bones) { this.b = bones; this.o = new Float32Array(NP); this.off = new Float32Array(NP); this.prev = new Float32Array(NP); this.fp = new Float32Array(NP); this.fv = new Float32Array(NP); this.ow = [0, 0]; this.offT = 1; this.la = -1; this.ax = 0; this.az = 0; this.hy = 0; this.hp = 0; this.w = 0; this.gw = 0; this.ht = 0; this.df = 0; this.dp = 0; this.dv = 0; this.po = 0; this.rs = false; this.bk = false; this.init = false; this.br = Math.random() * 9; this.fs = [0, 1].map(() => ({ x: 0, z: 0, y: 0, on: true, k: 0, d: 1, tl: 9, ex: 0, ez: 0, m: 0, far: false, wt: false, ap: 0, t: -1, fx: 0, fz: 0, fy: 0, e: 0, py: .085, pp: 0, oy: 0, op: 0, st: true })); this.fc = 0; this.slow = true; this.fr = false; }
  // r: {x,z,h,vx,vz}, p: สถานะจาก sim, ball: {x,y,z}, own, m: match, i: ลำดับ
  update(r, p, ball, own, S, i, dt, time) {
    if (p.act === A.FREEZE && this.init) return; const o = this.o, sh = sin(r.h), ch = cos(r.h), v = hypot(r.vx, r.vz);
    const toL = p.act ? (x, z) => [x * ch - z * sh, x * sh + z * ch] : null; // โลก → ตัวละคร (x+ = ซ้ายมือ) ใช้เฉพาะตอนมีท่า
    // ความเร่ง → เอนตัว
    if (dt > 0) { const k = 1 - exp(-dt * 9); this.ax += (cl((r.vx - (this.pvx ?? r.vx)) / dt, -18, 18) - this.ax) * k; this.az += (cl((r.vz - (this.pvz ?? r.vz)) / dt, -18, 18) - this.az) * k; this.pvx = r.vx; this.pvz = r.vz; }
    const al = this.ax * ch - this.az * sh, af = this.ax * sh + this.az * ch, vl = v > .05 ? r.vx / v * ch - r.vz / v * sh : 0, vf = v > .05 ? r.vx / v * sh + r.vz / v * ch : 1, bl = (ball.x - r.x) * ch - (ball.z - r.z) * sh, bf = (ball.x - r.x) * sh + (ball.z - r.z) * ch, bd = hypot(bl, bf), drib = own && !S.b.hold ? 1 : 0, ready = !own && !p.gk && v < 3.4 && bd < 6 ? 1 : 0, gk = p.gk && !own ? 1 : 0;
    { const B = S.b, q = B.own >= 0 ? S.p[B.own] : null, on = gk && !p.act && (q ? q.team !== p.team && bd < 11 && (q.act === A.SHOT || q.act === A.ULT || bd < 7) : bd < 15 && hypot(B.vx, B.vz) > 9); this.set = cl((this.set || 0) + (on ? 7 : -3) * dt); const wd = !own && !p.gk && S.m.phase === 1 && q && q.team !== p.team && !B.hold ? ss(11, 4.5, bd) : 0; this.df += (wd - this.df) * (1 - exp(-dt * 6)); } const st = gk * this.set * this.set * (3 - 2 * this.set), df = this.df * ss(5.4, 3.6, v); // โกลตั้งท่ารอยิง · df = ท่าตั้งรับ
    // ทิศวิ่งเทียบกับหน้าตัว: ไปหน้า ถอยหลัง หรือก้าวข้าง (มีช่วงเหลื่อม จะได้ไม่สลับไปมา)
    const th = v > .05 ? Math.atan2(vl, vf) : 0, at = abs(th), was = this.slow; if (v > .3) this.bk = at > (this.bk ? 1.35 : 1.8) + .7 * ss(3.2, 4.8, v); const bk = this.bk, side = at > (was ? 1 : 1.2) && at < (was ? 2.14 : 1.94);
    this.slow = v < (was ? .62 : .42) || side && v < (was ? 3.4 : 3); const slow = this.slow; this.gw += ((slow ? 0 : ss(.3, .9, v)) - this.gw) * (1 - exp(-dt * 12)); { const t = slow ? 0 : cl(bk ? angd(th, PI) : th, -1.2, 1.2); this.ht += (t - this.ht) * (1 - exp(-dt * 10)); }
    const w = ss(.15, 1.1, v), ph = mod(p.ph + (this.po = this.po > 0 ? max(0, this.po - dt * (drib ? .8 : .35)) : min(0, this.po + dt * (drib ? .8 : .35)))), C = this.fc, mid = 1 - 2 * abs(this.fc), sway = this.fc * .6, gw = this.gw, ht = this.ht;
    // ลำตัว (ยืน/ก้าวข้าง)
    const crouch = drib * .03 + max(ready * .05, df * .075) + gk * .08 + st * .07; o[0] = 0; o[1] = tab(PY, v) - crouch + .012 * mid * w + (1 - w) * .004 * sin(time * 2.2 + this.br); o[2] = -.03 * (1 - w) * (ready + gk);
    const lt = cl(al * .034, -.36, .36), lf = cl(af * .021, -.26, .24); o[0] += lt * .42; o[2] += lf * .34 * w; o[1] -= abs(lt) * .1;
    o[3] = .1 * C * w * vf; o[4] = .03 + lf * .4 + crouch * 1.5; o[5] = -lt * .55 - .045 * sway * w - .05 * vl * w; o[6] = -.2 * C * w * vf; o[7] = .04 + crouch * 1.6 + lf * .3 + drib * .05; o[8] = -lt * .35 + .05 * sway * w; o[11] = 0; o[12] = 0; o[HR] = 0;
    for (let s = 0; s < 2; s++) { const a = AR[s], c = s ? C : -C; o[a] = .3 * c * w * max(.3, abs(vf)) + crouch * 1.2 + gk * .16 + st * .14 + df * .1; o[a + 1] = .1 + drib * .3 + abs(lt) * 1.1 + max(ready * (1 - w) * .2, df * .42) + gk * .3 + st * .12 + .12 * abs(vl) * w; o[a + 2] = .2 + .13 * w * max(0, c); o[a + 3] = .3 + .35 * w * (drib ? .8 : 1) + .15 * c * w + max(ready * .3 * (1 - w), df * .5) + gk * .75 + st * .1; }
    if (gw > .001) this.gait(o, v, bk ? mod(2 * S0 + tab(DUTY, v) - ph) : ph, gw, bk, ht, lt, lf, crouch, drib, df, gk);
    // หัวมองบอล
    const ty = cl(Math.atan2(bl, bf), -1.15, 1.15), tp = drib ? .42 * (.55 + .45 * sin(time * 1.3 + this.br)) : cl(.17 - bd * .016 - (ball.y - 1.2) * .25 * (bd < 6 ? 1 : 0), -.5, .4), hk = 1 - exp(-dt * 8); this.hy += (ty - this.hy) * hk; this.hp += (tp - this.hp) * hk; o[9] = this.hy; o[10] = this.hp;
    if (w < 1 && !drib && !p.act) { // ยืนให้มีชีวิต: ถ่ายน้ำหนัก หายใจ เท้าเอวตอนบอลตาย
      const k = 1 - w, q = time * .7 + this.br; o[0] += .022 * sin(q) * k * (1 - ready); o[5] += .03 * sin(q) * k; o[8] -= .04 * sin(q) * k; o[7] += .012 * sin(time * 1.9 + this.br) * k; if (S.m.phase !== 1 && !p.gk && i % 3 === 1) for (let s = 0; s < 2; s++) { const a = AR[s]; o[a] = L(o[a], -.42, k); o[a + 1] = L(o[a + 1], .72, k); o[a + 2] = L(o[a + 2], .75, k); o[a + 3] = L(o[a + 3], 1.55, k); }
    }
    // เท้า
    const wid = tab(WID, v) + drib * .01 + (1 - w) * (ready * .06 + gk * .1 + st * .07) + df * .05 + (slow ? abs(vl) * w * .04 : 0); if (p.act !== this.la && this.init) for (let s = 0; s < 2; s++) if (this.ow[s] > .04 && this.ow[s] <= .85) { const f = FT[s], P = this.prev; if (P[f + 1] > .11) this.air(s, r, sh, ch, P); else this.plant(s, r, sh, ch, P[f], P[f + 2], r.h + P[f + 4], P); } this.ow[0] = this.ow[1] = 0;
    const spin = p.act === A.ROUL ? -(p.af > 0 ? -1 : 1) * TAU * ss(0, 1, p.at / DUR[A.ROUL]) : 0; let R = r, hs = sh, hc = ch; // หมุนตัว: เท้าที่เหยียบอยู่ต้องหมุนอยู่กับที่ ไม่กวาดไปตามตัว
    if (spin) { const c = cos(spin), n = sin(spin), h0 = this.ht; hs = sin(r.h + spin); hc = cos(r.h + spin); R = { x: r.x, z: r.z, h: r.h + spin, vx: r.vx, vz: r.vz }; this.ht = 0; this.feet(o, R, p, v, vl * c - vf * n, vl * n + vf * c, wid, w, ph, dt, hs, hc, own, slow, null, bl * c - bf * n, bl * n + bf * c); this.ht = h0; }
    else this.feet(o, r, p, v, vl, vf, wid, w, ph, dt, sh, ch, own, slow, drib ? S.b : null, bl, bf);
    if (own && S.b.hold) for (let s = 0; s < 2; s++) { const a = AR[s]; o[a] = .92; o[a + 1] = .04; o[a + 2] = .5; o[a + 3] = .95; }
    if (p.act !== this.la) this.start(p, r, o, toL);
    if (p.act) this.action(o, r, p, S, i, toL, bl, bf, ball, v, time);
    this.ew = cl((this.ew || 0) + (this.eye ? 3 : -3) * dt, 0, 1); if (this.ew > 0 && !p.act) { if (this.eye) this.el = this.eye; const X = this.el.x - r.x, Z = this.el.z - r.z, l = X * ch - Z * sh, f = X * sh + Z * ch, k = this.ew * this.ew * (3 - 2 * this.ew); o[9] = L(o[9], cl(Math.atan2(l, f), -1.15, 1.15), k); o[10] = L(o[10], -Math.atan2(this.el.y - 1.66, hypot(l, f)) - .03, k); } // สบตากล้องตอนเปิดตัว
    // ลำตัวกับแขนไล่ตามท่าแบบมีน้ำหนัก (สปริงหน่วงพอดี) · ท่าเซฟ/โหม่ง/ล้มต้องตรงจังหวะ ใช้วิธีเฉลี่ยรอยต่อแทน
    if (p.act !== this.la) { if (this.init) for (let k = 0; k < NP; k++) this.off[k] = this.prev[k] - o[k]; this.off[11] = angd(this.prev[11], o[11]); this.offT = 0; this.so = SOFT.has(p.act) || SOFT.has(this.la); this.la = p.act; }
    if (this.offT < 1) { this.offT = min(1, this.offT + dt / .16); const k = (1 - this.offT) ** 2 * (1 + 2 * this.offT); for (let s = 0; s < 2; s++) if (this.so || p.act && this.ow[s] > 0) for (let q = FT[s]; q < FT[s] + 8; q++) o[q] += this.off[q] * k; if (this.so) for (let q = 0; q < NP; q++) if (q < 13 || q > 28) o[q] += this.off[q] * k; }
    { const f = this.fp, u = this.fv, hard = !this.init || !(dt > 0) || SOFT.has(p.act), W = this.so ? 70 : p.act ? 62 : 34, e = exp(-W * dt); for (let q = 0; q < NP; q++) { if (q > 10 && q < 29) continue; if (hard) { u[q] = this.init && dt > 0 ? (o[q] - f[q]) / dt : 0; f[q] = o[q]; continue; } const d = f[q] - o[q], t = (u[q] + W * d) * dt; u[q] = (u[q] - W * t) * e; o[q] = f[q] = o[q] + (d + t) * e; } }
    this.reach(o, p, dt); this.clear(o, r, sh, ch, p, dt);
    this.prev.set(o); this.init = true; this.solve(o); this.hands(o, r, p, ball, own && S.b.hold && !((p.act === A.LOB || p.act === A.SHOT) && p.at > -.07), dt); this.fc = cl((o[FT[0] + 2] - o[FT[1] + 2]) / .62, -1, 1);
    for (let s = 0; s < 2; s++) if (this.ow[s] > .85) { const f = FT[s]; if (KICK.has(p.act) && !this.kl || o[f + 1] > .2) this.air(s, R, hs, hc, o); else { this.plant(s, R, hs, hc, o[f], o[f + 2], R.h + o[f + 4], o); if (KICK.has(p.act)) this.fs[s].tl = -.03; } } // ท่าที่คุมเท้าเอง: จบแล้วเดินต่อจากเท้าที่อยู่จริง
  }
  // ลำตัวกับแขนจากคนจริง · ถอยหลัง = เล่นย้อนจังหวะ (ลงปลายเท้าก่อน ส้นยกทีหลัง) · สะโพกหันตามทางวิ่ง อกหันกลับมาหาหน้าตัว
  gait(o, v, ph, m, bk, ht, lt, lf, crouch, drib, df, gk) {
    const q = gaitAt(ph, bk ? v * .8 : v), X = (k, x) => { o[k] = L(o[k], x, m); }, b = bk ? .6 : 1, ab = drib * .14 + abs(lt) * 1.1 + df * .3 + (bk ? .12 : 0), low = crouch * (bk || df > .1 ? 1 : .6);
    X(0, q[0] + lt * .42); X(1, q[1] - low - abs(lt) * .1); X(2, q[2] + lf * .34); X(3, q[3] * b + ht); X(4, q[4] * b + lf * .4 + low); X(5, q[5] - lt * .55); X(6, q[6] * b - ht * .74); X(7, q[7] * (bk ? .8 : 1) + lf * .3 + low * .8); X(8, q[8] * b - lt * .35);
    for (let s = 0; s < 2; s++) { const a = AR[s], d = 21 + 4 * s; X(a, q[d] * (bk ? .55 : 1) + (bk ? .12 : 0) + df * .1); X(a + 1, q[d + 1] + ab); X(a + 2, q[d + 2]); X(a + 3, bk ? .75 + (q[d + 3] - 1) * .3 : L(q[d + 3], 1.1, gk * .4)); }
  }
  // ท่าเตะจากคนจริง: สะโพก ลำตัว แขน และวงเหวี่ยงขามาจากคนจริง · ดึงเท้าให้โดนบอลตรงจุดเดิมของเกม · เท้าหลักปักพื้น · side = แปข้างเท้า (ใช้แต่ลำตัวกับแขน)
  kick(o, c, u, w, K, dl, df, vl, vf, bx, by, bz, side) {
    const q = kickAt(c, u, KA), sk = K ? 1 : -1, so = -sk, g = so, fk = FT[K], fs = FT[1 - K], ak = AR[K], as = AR[1 - K], X = (i, x, m = w) => { o[i] += (x - o[i]) * m; }, m = side ? w * .6 : w;
    X(3, g * q[1], m); X(4, q[2], m); X(5, g * q[3], m); X(6, g * q[4], m); X(7, q[5], m); X(8, g * q[6], m); X(10, q[29]); for (let i = 0; i < 4; i++) { X(ak + i, q[21 + i], side ? w * .75 : w); X(as + i, q[25 + i], side ? w * .75 : w); } if (side) return;
    const ld = ss(.13, .3, u), fw = this.kl ? 0 : w;
    if (u <= 0 || !this.kc) { const T = max(0, -u); this.kc = [bx, by, bz, dl + vl * T, df + vf * T]; } const k = this.kc, k0 = kickAt(c, 0, KB), e = ss(-.15, 0, u) * (1 - ss(.12, .36, u)), hx = so * .2, hz = .1, b = u < 0 ? ss(-.13, 0, u) : 1 - ss(0, .16, u);
    X(0, hx * e); X(1, q[0], w * ss(-.18, 0, u)); X(2, hz * e); const G = (i, a, z) => X(i, a + (z - a) * ld, fw); G(fk, hx * e + .7 * g * q[7] + (k[0] - hx - .7 * g * k0[7]) * b, sk * .1); G(fk + 1, max(.085, q[8] + (k[1] + .035 - k0[8]) * b), .085); G(fk + 2, hz * e + q[9] + (k[2] - .2 - hz - k0[9]) * b, .26 + min(.16, max(0, vf) * .045)); G(fk + 3, q[10], .08); G(fk + 4, g * q[11], sk * .12); G(fk + 5, 0, 0); G(fk + 6, 0, 0); G(fk + 7, g * q[13], sk * .12);
    this.ow[K] = max(this.ow[K], fw); if (u > .3) this.kl = this.rs = true; void fs; // เท้าหลักปักพื้นอยู่แล้วใน feet()
  }
  // ท่าโหม่ง (ดัดแปลงจาก GameplayFootball): บอลระดับหน้า = ยืนโหม่ง บอลสูง = กระโดด · y = ความสูงบอลตอนโดนหัว ตัวยืดหรือย่อให้หน้าผากไปหาบอล
  header(o, t, n, d, v, y, t0) {
    const w = ss(t0, t0 + .07, t) * (1 - ss(d - .17, d, t)), j = ss(1.58, 1.84, y), q = kickAt(3, n, KA), z = kickAt(4, n, KB), m = i => L(q[i], z[i], j), X = (i, x, k = w) => { o[i] += (x - o[i]) * k; }, run = ss(.5, 2, v), lw = w * L(1 - run, 1 - run * ss(.29, .38, t), j), dy = cl(y - L(1.62, 1.8, j), -.13, .22) * ss(-.14, 0, n) * (1 - ss(.04, .28, n)), low = cl(1.5 - y, 0, .35) * ss(-.14, 0, n) * (1 - ss(.05, .3, n));
    X(1, m(0) + dy, L(w, lw, j)); for (let i = 0; i < 3; i++) { X(3 + i, m(1 + i)); X(6 + i, m(4 + i)); } o[7] += low * .9 * w; X(9, 0); X(10, m(29) + low * .5);
    for (let s = 0; s < 2; s++) { const f = FT[s], c = 7 + 7 * s, a = AR[s]; this.ow[s] = max(this.ow[s], lw); X(f, m(c), lw); X(f + 1, m(c + 1) + max(0, dy) * j, lw); for (let i = 2; i < 5; i++) X(f + i, m(c + i), lw); X(f + 5, 0, lw); X(f + 6, 0, lw); X(f + 7, m(c + 6), lw); for (let i = 0; i < 4; i++) X(a + i, m(21 + 4 * s + i)); }
  }
  start(p, r, o, toL) { // จำเท้าที่เหยียบอยู่ตอนเริ่มท่า + ระยะที่ลูกจะผ่านข้างตัว
    this.kc = this.yb = this.tf = null; this.kl = false; this.pf = [0, 1].map(s => { const f = FT[s], sh = sin(r.h), ch = cos(r.h); return [r.x + o[f] * ch + o[f + 2] * sh, r.z - o[f] * sh + o[f + 2] * ch]; }); const a = p.act;
    if (a === A.DIVE || a === A.SIDE || a === A.CATCH) this.lc = max(0, abs(p.ad) - abs(p.vz) * max(0, p.btX - p.at)); void toL;
  }
  plant(s, r, sh, ch, lx, lz, y, o) { const q = this.fs[s]; q.x = r.x + lx * ch + lz * sh; q.z = r.z - lx * sh + lz * ch; q.y = y; q.on = true; q.t = -1; q.k = 0; q.tl = o ? .1 : 9; q.py = o ? o[FT[s] + 1] : .085; q.pp = o ? o[FT[s] + 3] : 0; q.oy = q.op = 0; q.st = o ? null : true; }
  air(s, r, sh, ch, o) { const q = this.fs[s], f = FT[s]; q.x = r.x + o[f] * ch + o[f + 2] * sh; q.z = r.z - o[f] * sh + o[f + 2] * ch; q.y = r.h + o[f + 4]; q.on = false; q.k = 0; q.d = 0; q.fx = q.x; q.fz = q.z; q.fy = q.y; q.t = 0; q.k2 = .5; q.py = o[f + 1]; q.pp = o[f + 3]; q.st = null; }
  // จุดที่เท้าควรอยู่ตามท่าคนจริง (โลก) · f = จังหวะของเท้าข้างนั้น 0 = เพิ่งแตะพื้น
  nom(s, f, v, st, du, vl, vf, r, sh, ch) {
    const own = this.bk ? S0 + du - f : f + S0, q = footAt(own - (s ? .5 : 0), this.bk ? v * .8 : v, s, fq), lat = q[0] + (s ? 1 : -1) * this.wx, al = (this.bk ? -q[2] : q[2]) * st, c = cos(this.ht), n = sin(this.ht), X = lat * c + al * vl, Z = -lat * n + al * vf, k = this.bk ? .55 : 1;
    nm.x = r.x + X * ch + Z * sh; nm.z = r.z - X * sh + Z * ch; nm.y = .085 + (q[1] - .085) * k; nm.pi = q[3] * (this.bk ? .7 : 1); nm.toe = q[4]; nm.kn = q[5]; return nm;
  }
  // เท้าปักพื้นจริงทุกท่า: วิ่ง/ถอย = จังหวะจากคนจริง, ยืน/ก้าวข้าง/หมุนตัว = ก้าวทีละข้างเมื่อจำเป็น · เท้าที่เหยียบแล้วไม่ขยับจนกว่าจะยก
  feet(o, r, p, v, vl, vf, wid, w, ph, dt, sh, ch, own, slow, B, bl, bf) {
    const Q = this.fs; if (!this.fr || hypot(Q[0].x - r.x, Q[0].z - r.z) > 1.7) { for (let s = 0; s < 2; s++) this.plant(s, r, sh, ch, (s ? 1 : -1) * wid, s ? -.05 : .06, r.h + (s ? .28 : -.28)); this.fr = true; }
    const kick = KICK.has(p.act), O = p.af > 0 ? 1 : 0, wx = max(0, wid - tab(WID, v)) * .6; this.wx = wx;
    const land = (q, y, pi) => { q.on = true; q.wt = true; q.far = false; q.t = -1; q.tl = 0; q.y = y; if (pi > 0) { const e = heelF(pi); q.x += sin(y) * e; q.z += cos(y) * e; } else { const e = toeF(-pi); q.x -= sin(y) * e; q.z -= cos(y) * e; } };
    const apart = (s, X, Z) => { const z = Q[1 - s], hy = r.h + this.ht, c = cos(hy), n = sin(hy), dx = X - z.x, dz = Z - z.z, la = (dx * c - dz * n) * (s ? 1 : -1), al = dx * n + dz * c, m = min(.13, max(0, .165 - la) * ss(.42, .16, abs(al))), q = Q[s]; q.ap = q.k < .02 && !(q.t > .1) ? 0 : q.ap + cl(m - q.ap, -1.6 * dt, 1.6 * dt); const e = q.ap * (s ? 1 : -1); _xz[0] = X + e * c; _xz[1] = Z - e * n; }; // เท้าไม่เกี่ยวกัน
    if (!slow) {
      const f0 = gaitFreq(v, own), st = v / f0, du = tab(DUTY, v);
      if (this.rs || Q[0].m !== 1 && Q[1].m !== 1) { // เพิ่งจบท่าหรือเพิ่งออกวิ่ง: ตั้งจังหวะก้าวให้ตรงกับเท้าที่เหยียบอยู่จริง แล้วค่อยๆ คืนจังหวะของเกม
        this.rs = false; let bs = 9, bp = 0; for (let k = -4; k <= 4; k++) { const c = k / 16; let e = abs(c) * .15; for (let s = 0; s < 2; s++) { const q = Q[s], g = mod(p.ph + c + (s ? .5 : 0) - S0), n = this.nom(s, g, v, st, du, vl, vf, r, sh, ch); e += hypot(q.x - n.x, q.z - n.z) + (q.on ? g < du ? 0 : .3 : (g < du ? .3 : 0) + abs(q.py - n.y)); } if (e < bs) { bs = e; bp = c; } }
        this.po = bp; ph = mod(p.ph + bp);
      }
      for (let s = 0; s < 2; s++) {
        const q = Q[s], f = FT[s], sx = s ? 1 : -1, g = mod(ph + (s ? .5 : 0) - S0), sup = kick && s === O && !this.kl, sup2 = sup && p.act !== A.TACKLE; let y, pi, toe = 0, fw = 0, kn;
        if (q.b2 !== this.bk) { q.b2 = this.bk; if (q.m === 1) { q.lm = -1; if (q.on) q.wt = true; else { q.k = min(q.k, .4); q.d = 0; q.fx = q.x; q.fz = q.z; } } } if (q.m !== 1) { q.m = 1; q.wt = g > .8; q.k = q.t >= 0 ? q.t * .6 : 0; q.d = 0; q.fx = q.x; q.fz = q.z; }
        if (q.on) { q.ks = -1; q.tl += dt; if (g < du) q.wt = false; const n = this.nom(s, q.wt ? 0 : min(g, du), v, st, du, vl, vf, r, sh, ch), e = hypot(q.x - n.x, q.z - n.z), hd = hypot(q.x - r.x, q.z - r.z); if (sup ? hd > .62 && p.at > TC[p.act] : (g >= du && !q.wt && q.tl > .05 || (e > .36 || q.far) && q.tl > .05)) { q.on = false; q.k = 0; q.d = 0; q.fx = q.x + sin(q.y) * toeF(max(0, -q.pp)); q.fz = q.z + cos(q.y) * toeF(max(0, -q.pp)); } }
        if (!q.on) {
          if (sup2 && !(q.ks >= 0)) { q.fx = q.x; q.fz = q.z; q.k = min(q.k, .6); q.ks = q.k; q.d = 0; } if (!sup2 && q.ks >= 0 || q.b > .1 && !(B && !p.act)) { q.fx = q.x; q.fz = q.z; q.k = min(q.k, .65); q.d = 0; } if (!sup2) q.ks = -1; q.b = 0; if (!q.d) { const rem = g >= du ? 1 - g : 1 - g + (g > .12 ? 0 : 0); q.d = max(min(rem, 1 - du + .1), .17 * f0); const n = this.nom(s, du + (1 - du) * q.k, v, st, du, vl, vf, r, sh, ch); q.ex = (q.fx - n.x) / (1 - ss(0, .92, q.k) + 1e-3); q.ez = (q.fz - n.z) / (1 - ss(0, .92, q.k) + 1e-3); }
          q.k = min(1, q.k + dt * f0 / q.d * (sup2 && p.at < TC[p.act] ? 1.5 : 1)); const n = this.nom(s, du + (1 - du) * q.k, v, st, du, vl, vf, r, sh, ch), e = 1 - ss(0, .92, q.k); let X = n.x + q.ex * e, Z = n.z + q.ez * e; y = n.y; pi = n.pi; toe = n.toe; kn = n.kn;
          if (sup2) { const e2 = ss(q.ks, 1, q.k), lx = cl(bl, -.3, .3) + sx * .2, lz = cl(bf - .08, -.1, .42); X = L(X, r.x + lx * ch + lz * sh, e2); Z = L(Z, r.z - lx * sh + lz * ch, e2); }
          else if (B && q.k > .5 && !p.act && B.sp === 0) { const e2 = ss(.55, .97, q.k) * ss(1.2, .8, hypot(bl, bf)) * .85, lx = bl, lz = cl(bf - .19, -.15, .72); X = L(X, r.x + lx * ch + lz * sh, e2); Z = L(Z, r.z - lx * sh + lz * ch, e2); q.b = e2; pi = L(pi, -.1, e2 * (1 - ss(.93, 1, q.k))); } // เท้าไปแตะบอลปลายจังหวะเหวี่ยง แล้วลงพื้นตรงนั้น
          apart(s, X, Z); q.x = _xz[0]; q.z = _xz[1]; q.y += angd(r.h + this.ht + sx * .1, q.y) * (1 - exp(-dt * 16)); if (q.k >= 1 || q.k > .86 && y - (pi > 0 ? .085 * cos(pi) + .05 * sin(pi) : toeY(-pi)) < .008) { land(q, q.y, pi); }
        }
        if (q.on) { const n = this.nom(s, q.wt ? 0 : min(g, du), v, st, du, vl, vf, r, sh, ch); pi = n.pi; kn = n.kn; const t = angd(r.h + this.ht, q.y); if (abs(t) > .85) piv(q, q.y + (abs(t) - .85) * sign(t)); if (pi > 0) { fw = -heelF(pi); y = .085 * cos(pi) + .05 * sin(pi); } else { fw = toeF(-pi); y = toeY(-pi); toe = -pi; } }
        this.put(o, f, q, r, sh, ch, y, pi, toe, fw, kn, dt, p);
      } return;
    }
    const go = v > .22, ux = go ? r.vx / v : 0, uz = go ? r.vz / v : 0, a = (.08 + .13 * v) * (1 - .25 * abs(vl)), Ts = L(.3, .19, ss(.5, 3, v)), k = min(1, v / 1.5) * max(0, vf), thr = go ? a : .11, R = [];
    for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1, lx = sx * wid, lz = (s ? -.05 : .06) * (1 - w), q = Q[s]; if (q.m !== 0) { q.m = 0; if (!q.on) { q.t = 0; q.fx = q.x; q.fz = q.z; q.fy = q.y; q.k2 = k; } else q.t = -1; } R[s] = [r.x + lx * ch + lz * sh, r.z - lx * sh + lz * ch, r.h + sx * L(.28, .12, w)]; const ex = R[s][0] - q.x, ez = R[s][1] - q.z, al = ex * ux + ez * uz; q.e = go ? max(al / thr, hypot(ex - al * ux, ez - al * uz) / .17) : hypot(ex, ez) / thr; q.e = max(q.e, abs(angd(R[s][2], q.y)) / .5); }
    for (let s = 0; s < 2; s++) { const q = Q[s], z = Q[1 - s], sup = kick && s === O && !this.kl && p.at > TC[p.act] * .5; if (q.t < 0 && q.tl > .04 && !(sup && hypot(q.x - r.x, q.z - r.z) < .62) && (q.e > 1 && (z.t < 0 || z.t > .72) && q.e >= (z.t < 0 ? z.e : 0) || q.e > 2.6)) { q.t = 0; q.on = false; q.fx = q.x + sin(q.y) * toeF(max(0, -q.pp)); q.fz = q.z + cos(q.y) * toeF(max(0, -q.pp)); q.fy = q.y; q.k2 = k; } }
    for (let s = 0; s < 2; s++) {
      const q = Q[s], f = FT[s], sx = s ? 1 : -1; let y = .085, pi = 0, toe = 0, fw = 0;
      if (q.t >= 0) {
        q.t += dt / Ts; const t = min(1, q.t), rem = (1 - t) * Ts, X = R[s][0] + (r.vx * rem) + ux * a * .9, Z = R[s][1] + (r.vz * rem) + uz * a * .9, e = t * t * (3 - 2 * t); q.on = false; apart(s, L(q.fx, X, e), L(q.fz, Z, e)); q.x = _xz[0]; q.z = _xz[1]; q.y = q.fy + angd(R[s][2], q.fy) * e; const c = q.k2 ?? k; pi = t < .3 ? -.55 * c : t < .75 ? L(-.55, .05, ss(.3, .75, t)) * c : L(.05, .2, ss(.75, 1, t)) * c; y = .085 + (.045 + .03 * min(v, 2.6)) * Math.pow(sin(PI * t), .9) + max(0, -pi) * .06 * (1 - t); if (t >= 1) { land(q, q.y, pi); }
      } else { q.tl += dt; const t = angd(r.h, q.y), e = abs(t) - .95; if (e > 0) piv(q, q.y + e * sign(t)); q.pv = cl((q.pv || 0) + (e > 0 ? 9 : -5) * dt); pi = .2 * (q.k2 ?? 0) * (1 - ss(0, .1, q.tl)) * (1 - q.pv) - .16 * q.pv; if (pi > 0) { fw = -heelF(pi); y = .085 * cos(pi) + .05 * sin(pi); } else { fw = toeF(-pi); y = toeY(-pi); toe = -pi; } }
      this.put(o, f, q, r, sh, ch, y, pi, toe, fw, sx * L(.22, .1, w), dt, p);
    }
  }
  // วางเท้าลงช่องท่า: ความสูงกับมุมเท้าต่อเนื่องเสมอแม้เปลี่ยนโหมด
  put(o, f, q, r, sh, ch, y, pi, toe, fw, kn, dt, p) {
    const nw = q.on !== q.st || q.m !== q.lm, e = exp(-dt * 26); if (nw) { q.op = q.pp - pi; q.st = q.on; q.lm = q.m; } pi += q.op *= e; if (q.on) { if (pi > 0) { fw = -heelF(pi); y = .085 * cos(pi) + .05 * sin(pi); toe = 0; } else { fw = toeF(-pi); y = toeY(-pi); toe = -pi; } } if (nw) q.oy = q.py - y; y += q.oy *= e; q.py = y; q.pp = pi; void p; // เท้าที่เหยียบอยู่หมุนรอบส้นหรือปลายเท้าตามมุมจริง ไม่เลื่อน
    const X = q.x + sin(q.y) * fw - r.x, Z = q.z + cos(q.y) * fw - r.z; o[f] = X * ch - Z * sh; o[f + 2] = X * sh + Z * ch; o[f + 1] = max(.07, y); o[f + 3] = pi; o[f + 4] = cl(angd(q.y, r.h), -1.4, 1.4); o[f + 5] = 0; o[f + 6] = max(0, toe); o[f + 7] = kn;
  }
  // ขายาวไม่พอ: ยกส้นก่อน แล้วค่อยย่อสะโพก (ย่อล่วงหน้าตอนเท้าอีกข้างกำลังจะลงไกลตัว)
  reach(o, p, dt) {
    if (o[12] > .01) { this.dp = this.dv = 0; return; } const cy = cos(o[3]), sy = sin(o[3]); let ex = 0;
    for (let s = 0; s < 2; s++) { const q = this.fs[s], f = FT[s], sx = s ? 1 : -1; if (this.ow[s] > .15) continue; const hx = o[0] + sx * .095 * cy, hz = o[2] - sx * .095 * sy, hy = o[1] - .04, fy = o[f + 4], ux = sin(fy), uz = cos(fy); let dx = hx - o[f], dz = hz - o[f + 2], y = o[f + 1];
      if (q.on) { let h = max(0, -o[f + 3]); const bh = dx * ux + dz * uz, bx = o[f], bz = o[f + 2], y0 = y, h0 = h, f0 = toeF(h);
        if (bh > .05 && h < 1.1) for (let n = 0; n < 12 && dx * dx + dz * dz + (hy - y) ** 2 > .68; n++) { h = min(1.1, h + .07); const e = toeF(h) - f0; y = y0 + toeY(h) - toeY(h0); o[f] = bx + ux * e; o[f + 2] = bz + uz * e; dx = hx - o[f]; dz = hz - o[f + 2]; if (h >= 1.1) break; } if (h > h0) { o[f + 1] = y; o[f + 3] = -h; o[f + 6] = max(o[f + 6], h); q.py = y; q.pp = -h; } q.far = bh > 0 && dx * dx + dz * dz + (hy - y) ** 2 > .7 || hypot(dx, dz) > .66; }
      const m = q.on ? 1 : ss(.35, 1, this.slow ? q.t : q.k); if (m > 0) ex = max(ex, (o[1] - min(y, q.on ? 9 : .11) - Math.sqrt(max(.2, .68 - dx * dx - dz * dz)) - .04) * m); }
    ex = min(ex, .26); { const W = 30, d = this.dp - ex, t = (this.dv + W * d) * dt, e = exp(-W * dt); this.dv = (this.dv - W * t) * e; this.dp = ex + (d + t) * e; } o[1] -= max(0, this.dp, ex - .09);
  }
  // เท้าที่ท่าทางคุมอยู่ (เตะ แย่ง สับขา) ถ้ากำลังเคลื่อนเร็วต้องลอยพ้นพื้น ไม่ลากพื้นรองเท้าไป
  clear(o, r, sh, ch, p, dt) {
    const on = LIFT.has(p.act) && o[12] < .01; for (let s = 0; s < 2; s++) {
      const f = FT[s], q = this.fs[s], X = r.x + o[f] * ch + o[f + 2] * sh, Z = r.z - o[f] * sh + o[f + 2] * ch, sp = dt > 0 && this.init ? hypot(X - q.wx, Z - q.wz) / dt : 0, h = o[f + 3]; q.wx = X; q.wz = Z;
      const lo = h > 0 ? .085 * cos(h) + .05 * sin(h) : (.115 + .05 * (1 - cl(o[f + 6] / max(.01, -h)))) * sin(-h) + .085 * cos(h), need = on && this.ow[s] > .01 ? cl(lo + .032 * ss(.5, 1.8, sp) - o[f + 1], 0, .09) * ss(.4, 1.2, sp) : 0;
      q.up = max(0, (q.up || 0) + (need - (q.up || 0)) * (1 - exp(-dt * (need > (q.up || 0) ? 90 : 22)))); if (q.up > .0005 && this.ow[s] > .01) o[f + 1] += q.up; else if (this.ow[s] <= .01) q.up = 0;
    }
  }
  getUp(o, g, k2, hold, mix, foot, arm) { const lo = g > 0 ? 1 : 0, hi = 1 - lo, x = g; mix(1, .5, k2); mix(0, x * .08, k2); mix(5, -x * .3, k2); mix(4, .42, k2); mix(7, .3, k2); mix(3, -x * .25, k2); foot(FT[lo], x, x * .16, .13, -.36, -1.15, k2, x * .1); mix(FT[lo] + 6, .85, k2); mix(FT[lo] + 7, x * .35, k2); foot(FT[hi], -x, -x * .2, .085, .26, 0, k2, -x * .3); mix(FT[hi] + 7, -x * .2, k2); if (!hold) { arm(AR[lo], .75, .4, .15, k2, 0); arm(AR[hi], .85, .15, .6, k2); } mix(10, .05, k2); }
  action(o, r, p, S, i, toL, bl, bf, ball, v, time) {
    const a = p.act, t = p.at, d = DUR[a], K = p.af > 0 ? 0 : 1, O = 1 - K, sk = K ? 1 : -1, so = -sk, fk = FT[K], fs = FT[O], ak = AR[K], as = AR[O], [dl, df] = toL(p.x - p.ax, p.z - p.az);
    const mix = (q, val, w) => { o[q] += (val - o[q]) * w; }, foot = (f, sgn, x, y, z, pi, w, yaw) => { const k = f === FT[1] ? 1 : 0; this.ow[k] = max(this.ow[k], w); mix(f, x, w); mix(f + 1, y, w); mix(f + 2, z, w); mix(f + 3, pi, w); if (yaw !== undefined) mix(f + 4, yaw, w); mix(f + 6, 0, w); }, arm = (q, f, ab, e, w, tw = .2) => { mix(q, f, w); mix(q + 1, ab, w); mix(q + 2, tw, w); mix(q + 3, e, w); };
    const body = (f) => { const yy = o[1], q = this.tq.setFromEuler(this.te.set(o[4], o[3], o[5], 'YXZ')); for (let s = 0; s < 2; s++) { this.tv.set((s ? 1 : -1) * (.1 + f.sp), -f.l[s], f.z[s]).applyQuaternion(q); const g = FT[s]; o[g] = o[0] + this.tv.x; o[g + 1] = max(.07, yy + this.tv.y); o[g + 2] = o[2] + this.tv.z; o[g + 7] = 0; o[g + 6] = 0; } o[12] = f.ff; this.ow[0] = this.ow[1] = max(f.w ?? 1, this.ow[0]); };
    const bx = cl(bl, -.35, .35), bz = cl(bf, .1, .75), by = max(ball.y, .11);
    if (a === A.SHOT || a === A.ULT) {
      const c = TC[a], u = t - c + .15; if (a === A.ULT && u < 0) { const w = ss(0, .2, t); mix(1, .78, w); mix(4, .35, w); for (let s = 0; s < 2; s++) arm(AR[s], -.7 - .1 * sin(time * 40), .75, .5, w); mix(10, -.1, w); foot(fk, sk, sk * .2, .085, -.34, 0, w); foot(fs, so, so * .16, .085, .24, 0, w); return; }
      const w = ss(0, .05, u) * (1 - ss(.36, .52, u)), big = 0, [q0, q1] = toL(r.vx, r.vz), n = t - c; void big; this.kick(o, a === A.ULT || p.ap > .5 ? 0 : 1, n < 0 ? n * 1.15 : n, w, K, dl, df, q0, q1, bx, by, bz);
    } else if (a === A.PASS || a === A.LOB) {
      const lob = a === A.LOB, c = TC[a], w = ss(0, .04, t) * (1 - ss(d - .14, d, t)), hi = lob ? .62 : .3, n = t - c; if (lob) { const [q0, q1] = toL(r.vx, r.vz); this.kick(o, 2, n < 0 ? n * 1.25 : n, w, K, dl, df, q0, q1, bx, by, bz); return; }
      foot(fk, sk, kf(t, [[0, sk * .14], [c, bx], [c + .1, bx * .6]]), kf(t, [[0, .16], [c * .5, lob ? .38 : .24], [c, lob ? .1 : .125], [c + .1, hi], [d, .1]]), kf(t, [[0, -.12], [c * .5, lob ? -.42 : -.3], [c, bz - .15], [c + .1, .58], [d, .2]]), kf(t, [[0, -.4], [c, lob ? -.35 : .06], [c + .1, lob ? -.1 : .15]]), w, sk * (lob ? .25 : 1.2)); mix(fk + 7, sk * (lob ? .1 : .55), w);
      mix(1, .9, w); mix(3, sk * kf(t, [[0, .15], [c, -.05], [c + .12, -.3]]), w); mix(7, lob ? -.12 : .16, w); mix(10, .4, w); arm(as, kf(t, [[0, -.2], [c + .1, .6]]), lob ? 1.1 : .75, .5, w); arm(ak, kf(t, [[0, .4], [c + .1, -.6]]), .5, .8, w); this.kick(o, 2, n < 0 ? n * 1.6 : n, w, K, dl, df, 0, 0, bx, by, bz, true);
    } else if (a === A.HEAD) { const n = t - TC[a]; const q = this.yb ??= [0, t], y = ball.y + (S.b.vy || 0) * max(0, -n) - 4.9 * n * n; if (n <= 0 || !q[0]) q[0] = y; this.header(o, t, n, d, v, q[0], min(0, q[1]));
    } else if (a === A.CHEST) { // พักบอล ap: 0 หน้าขา 1 อก 2 ไหล่ · แอ่นรับแล้วยุบตัวซับแรง
      const w = env(t, .05, .2, d), g = kf(t, [[0, 0], [.07, 1], [.2, .35], [.5, 0]]); mix(1, .9 - .05 * (1 - g), w); arm(AR[0], .15, 1.05 + .25 * g, .75, w); arm(AR[1], .15, 1.05 + .25 * g, .75, w); mix(10, kf(t, [[0, -.1], [.08, .25], [.25, .55]]), w);
      if (p.ap === 0) { foot(fk, sk, sk * .13, kf(t, [[0, .2], [.08, .62], [.25, .4], [.45, .1]]), kf(t, [[0, .1], [.08, .16], [.3, .12]]), -.5, w, sk * .15); mix(7, .12, w); } else { mix(7, kf(t, [[0, -.15], [.07, -.38], [.18, .08], [.4, .2]]), w); mix(4, kf(t, [[0, -.04], [.07, -.14], [.25, .08]]), w); if (p.ap === 2) { mix(8, sk * .3 * g, w); mix(6, -sk * .35, w); mix(9, sk * .3, w); arm(ak, .3, 1.35, .5, w); } }
    } else if (a === A.TACKLE) {
      const w = env(t, .11, .17, d), fw = this.kl ? 0 : ss(0, .1, t), ld = ss(.14, .235, t), zf = cl(bf - .08, .42, .74); let X = cl(bl, -.36, .36), Z = zf - .06 * ld; if (t > .1) { const c = cos(r.h), n = sin(r.h); this.tf ??= [r.x + X * c + Z * n + r.vx * .075, r.z - X * n + Z * c + r.vz * .075]; const [x1, z1] = toL(this.tf[0] - r.x, this.tf[1] - r.z), e = ss(.1, .215, t); X = L(X, x1, e); Z = L(Z, z1, e); }
      if (fw > 0) foot(fk, sk, X, kf(t, [[0, .1], [.07, .165], [.15, .15], [.235, .085]]), Z, .24 * (1 - ld), fw, sk * L(.7, .45, ld)); const lo = ss(0, .11, t) * (1 - ss(.19, .35, t)); mix(1, .775, lo); mix(2, .13 * ss(.42, .7, zf) + .03, lo); mix(4, .3, w); mix(7, .32, w); mix(10, .12, w); mix(3, so * .2, w); mix(6, sk * .16, w); arm(as, .7, .9, .6, w); arm(ak, -.6, .85, .5, w); if (t > .24) this.kl = this.rs = true;
    } else if (a === A.SLIDE) {
      const w = ss(0, .12, t) * (1 - ss(d - .3, d, t)); mix(1, .2, w); mix(4, -.75, w); mix(3, sk * .35, w); mix(5, sk * -.28, w); mix(7, .35, w); foot(fk, sk, sk * .05, .13, .82, .35, w, 0); foot(fs, so, so * .3, .11, .2, -.7, w, so * 1.1); mix(fs + 7, so * 1.1, w); arm(as, -.5, .85, .25, w); arm(ak, .3, 1.35, .4, w); mix(10, 0, w);
    } else if (a === A.STEP) { // สับขาหลอก: เท้าวนข้ามบอลแล้วระเบิดไปอีกทาง
      const w = env(t, .04, .1, .27); if (w > 0) { const k = cl(t / .22) * PI; foot(fk, sk, bx - sk * .1 + sk * .3 * (1 - cos(k)) * .5, .15 + .18 * sin(k), bz - .16 + .24 * sin(k), -.25, w, sk * .3); } const f = sin(cl(t / .4) * PI); o[0] += sk * .1 * f * cos(cl(t / .4) * PI * 1.2); mix(5, -sk * .24 * cos(cl(t / .4) * PI), f); mix(1, .84, f); arm(as, .3, 1.1, .6, f); arm(ak, -.2, 1.0, .7, f);
    } else if (a === A.CUT) { // ล็อกบอล: ใช้ข้างเท้าปาดออกข้าง ลำตัวเอนตาม
      const w = env(t, .04, .12, .3), f = env(t, .06, .16, d); foot(fk, sk, cl(bl + sk * .1, -.5, .5), .12, cl(bf - .05, -.1, .55), .05, w, sk * .9); mix(1, .8, f); mix(5, sk * .2, f); mix(8, sk * .16, f); arm(as, .1, 1.3, .5, f); arm(ak, .2, .95, .8, f);
    } else if (a === A.DRAG) { // ลากส้นด้วยฝ่าเท้า
      const w = env(t, .04, .1, .34), f = env(t, .06, .14, d); foot(fk, sk, cl(bl, -.35, .35), .295, cl(bf - .07, -.35, .5), -.08, w, 0); mix(1, .83, f); mix(4, .16, f); mix(10, .5, f); arm(as, .2, 1.15, .6, f); arm(ak, -.3, .95, .7, f);
    } else if (a === A.ROUL) { // หมุนตัว 360
      const e = ss(0, 1, t / d), q = e < .5 ? 0 : 1, w = env(t, .05, .1, d); o[11] = -sk * TAU * e; const [cx, cz] = [bl, bf], c = cos(-o[11]), s = sin(-o[11]), X = cx * c + cz * s, Z = -cx * s + cz * c, f = q ? fs : fk; foot(f, sk, cl(X, -.35, .35), .3, cl(Z - .05, -.3, .42), -.1, w * sin(PI * mod(e * 2)), 0); mix(1, .86, w); arm(as, .3, 1.2, .55, w); arm(ak, .3, 1.2, .55, w);
    } else if (a === A.PANNA) { // ลอดขา: จิ้มบอลผ่านหว่างขา แล้วแอ่นตัวอ้อมไปอีกข้าง
      const w = env(t, .03, .12, .26), f = env(t, .06, .16, d), u = sin(PI * cl(t / d)); foot(fk, sk, cl(bl, -.3, .3), kf(t, [[0, .16], [.1, .11], [.2, .22]]), kf(t, [[0, -.12], [.06, .2], [.14, .66], [.24, .3]]), .1, w, sk * .5); mix(5, so * .34 * u, f); mix(8, so * .26 * u, f); mix(1, .85, f); mix(6, so * .4 * u, f); arm(as, .35, 1.2, .55, f); arm(ak, -.5, .95, .6, f);
    } else if (a === A.FLICK) { // งัดข้ามหัว: สอดเท้าใต้บอล งัดขึ้น เงยตามบอล
      const w = env(t, .03, .16, .4), f = env(t, .06, .2, d); foot(fk, sk, cl(bl, -.25, .25), kf(t, [[0, .12], [.07, .095], [.17, .62], [.3, .4]]), kf(t, [[0, .02], [.07, .36], [.17, .66], [.32, .3]]), kf(t, [[0, -.3], [.07, -.34], [.16, .62], [.3, .1]]), w, sk * .08); mix(4, kf(t, [[0, .12], [.14, -.12], [.4, .1]]), f); mix(7, kf(t, [[0, .1], [.16, -.2], [.45, .08]]), f); for (const q of [0, 1]) arm(AR[q], kf(t, [[0, .1], [.16, .5 + q * .2], [.6, .1]]), 1.15, .5, f); mix(10, kf(t, [[0, .45], [.18, -.5], [.55, -.75], [d, .1]]), f);
    } else if (a === A.HEEL) { // ตอกส้น
      const w = env(t, .02, .14, d); foot(fk, sk, cl(bl, -.28, .28), kf(t, [[0, .2], [.035, .24], [.07, .13], [.17, .46], [.3, .2]]), kf(t, [[0, .3], [.035, cl(bf + .22, .3, .75)], [.07, cl(bf, .1, .5)], [.16, -.5], [.3, -.15]]), kf(t, [[0, 0], [.07, .1], [.17, -1.25], [.32, -.3]]), w, sk * .1); mix(1, .9, w); mix(4, .14, w); mix(7, .2, w); mix(6, sk * kf(t, [[0, 0], [.16, .45]]), w); mix(9, sk * -.7, w); arm(as, .75, .7, .7, w); arm(ak, -.7, .6, .6, w);
    } else if (a === A.VOLLEY) { // วอลเลย์: เอนตัวออก เหวี่ยงขาขนานพื้น ฟาดผ่านบอล
      const c = TC[a], w = ss(0, .05, t) * (1 - ss(d - .16, d, t)), y = cl(by, .35, 1.1), hi = ss(.45, .95, y); foot(fk, sk, kf(t, [[0, sk * .28], [.06, sk * .52], [c, bx + sk * .04], [c + .09, -sk * .3], [.42, -sk * .05]]), kf(t, [[0, .3], [.06, L(.4, .72, hi)], [c, y], [c + .09, y + .16], [.3, .5], [.46, .1]]), kf(t, [[0, -.2], [.06, -.34], [c, cl(bf - .08, .3, .7)], [c + .09, .74], [.3, .5], [.46, .25]]), kf(t, [[0, -.6], [.06, -1.2], [c, -.7], [.3, -.4], [.46, 0]]), w, sk * .3);
      mix(1, kf(t, [[0, .86], [c, .93], [c + .1, .95], [.42, .84]]), w);
      const ln = kf(t, [[0, .1], [.07, .42], [c + .06, .5], [.42, .1]]) * L(.55, 1, hi); mix(5, so * ln, w); mix(8, so * ln * .5, w); mix(3, sk * kf(t, [[0, .3], [.07, .6], [c, -.1], [.28, -.75], [.45, -.2]]), w); mix(6, sk * kf(t, [[0, -.2], [.07, -.7], [c, .15], [.28, .7]]), w); mix(4, -.04, w); mix(7, .12, w); mix(HR, so * ln * .5, w); mix(10, .25, w);
      arm(as, kf(t, [[0, .2], [.07, -.4], [.2, .9]]), kf(t, [[0, .8], [.1, 1.55], [.35, .7]]), .3, w); arm(ak, kf(t, [[0, 0], [.07, .5], [.22, -.9]]), 1.1, .45, w);
    } else if (a === A.BIKE) { // จักรยานอากาศ: ถีบขาแรกขึ้น ตัวหงายกลางอากาศ อีกขาฟาดข้ามหัว แล้วลงหลัง
      const c = TC[a], w = 1 - ss(1.02, 1.2, t), w2 = ss(1.04, 1.22, t) * (1 - ss(d - .24, d, t)), W = w * ss(0, .06, t), fl = ss(.03, .16, t);
      mix(1, kf(t, [[0, .84], [.07, .74], [c - .04, 1.1], [c + .06, 1.14], [.44, .72], [.56, .2], [.62, .16], [.68, .185], [.76, .165]]), W); mix(2, kf(t, [[0, 0], [c, -.12], [.56, -.1]]), W); mix(4, kf(t, [[0, .1], [.07, .05], [.16, -.75], [c, -1.32], [.42, -1.62], [.56, -1.45]]), W); mix(3, 0, W); mix(5, 0, W); mix(6, 0, W); mix(7, kf(t, [[0, .1], [.2, .3], [c, .42], [.5, .3], [.7, .18]]), W); mix(8, 0, W);
      { const sv = [...o.subarray(13, 29)], l = [0, 0], z = [0, 0]; l[K] = kf(t, [[0, .8], [.1, .74], [.18, .52], [c, -.06], [.34, .06], [.46, .5], [.6, .72]]); z[K] = kf(t, [[0, 0], [.1, -.22], [.18, .4], [c, .8], [.34, .74], [.46, .5], [.6, .16]]); l[O] = kf(t, [[0, .8], [.08, .5], [.15, .22], [c, .66], [.4, .74], [.6, .74]]); z[O] = kf(t, [[0, 0], [.08, .4], [.15, .72], [c, .34], [.4, .02], [.6, .26]]); body({ sp: .03, l, z, ff: 1, w: W * fl }); for (let q = 0; q < 16; q++) o[13 + q] = L(sv[q], o[13 + q], W * fl); o[12] = W * fl; }
      for (let s = 0; s < 2; s++) arm(AR[s], kf(t, [[0, -.5], [.1, 1.5], [c, .6], [.44, -.5], [.6, .5]]), kf(t, [[0, .4], [.12, .9], [c, 1.35], [.6, 1.2]]), .35, W); mix(10, kf(t, [[0, -.4], [.2, -.55], [c, -.2], [.5, .5], [.7, .1]]), W); mix(9, 0, W); if (w2 > 0) this.getUp(o, sk, w2, false, mix, foot, arm);
    } else if (a === A.STUMBLE) {
      const w = env(t, .08, .28, d); if (p.ap > .5) { mix(1, .17, w); mix(4, -.45, w); mix(7, .3, w); for (let s = 0; s < 2; s++) { const x = s ? 1 : -1; foot(FT[s], x, x * .22, .1 + .12 * (1 - ss(0, .3, t)), .62, .5, w, x * .3); arm(AR[s], -.95, .6, .15, w); } mix(10, -.15, w); }
      else { mix(1, .74, w); mix(4, .5 + .2 * sin(t * 11), w); mix(5, .3 * sin(t * 13), w); for (let s = 0; s < 2; s++) arm(AR[s], 1.3 * sin(t * 13 + s * 2.4), 1.25, .4, w); foot(fk, sk, sk * .38, .1, .3, 0, w, sk * .5); foot(fs, so, so * .08, .16, -.42, -.7, w); }
    } else if (a === A.FALL) {
      const w = 1 - ss(d - .52, d - .28, t), u = ss(0, .3, t), w2 = ss(d - .5, d - .3, t) * (1 - ss(d - .22, d, t)); mix(1, kf(t, [[0, .92], [.16, 1.05], [.42, .16], [.5, .2], [.58, .15]]), w); mix(4, -1.42 * u, w); mix(3, 0, w); mix(5, 0, w); mix(7, .22, w); if (w > .02) { const sv = [...o.subarray(13, 29)]; body({ sp: .06, l: [.78, .74], z: [.12, .26], ff: 1, w: w * u }); for (let q = 0; q < 16; q++) o[13 + q] = L(sv[q], o[13 + q], w * u); o[12] = w * u; } for (let s = 0; s < 2; s++) arm(AR[s], kf(t, [[0, .4], [.2, 1.9], [.6, .5]]), 1.15, .4, w); mix(10, kf(t, [[0, 0], [.3, -1.2]]), w); mix(9, 0, w); if (w2 > 0) this.getUp(o, i & 1 ? 1 : -1, w2, false, mix, foot, arm);
    } else if (a === A.DIVE && p.ap >= .5) { // พุ่งรับลูกกลาง/สูง: ถีบขาใกล้ ตัวโค้งเข้าหาลูก ขาบนงอนำ → ลงสะโพก-สีข้าง ตัวงอเก็บเข่า → ยันพื้นลุก · ลุกต่อเนื่องจากแรงลื่น ไม่มีช่วงนอนนิ่ง
      const g = sign(-sin(r.h) * p.ad) || 1, lo = g > 0 ? 1 : 0, hi = 1 - lo, tc = max(p.btX, .09), n = cl(t / tc), y = p.ap, hd = S.b.hold && S.b.own === i ? 1 : 0, hp = kf(y, [[.5, .4], [.9, .56], [1.4, .78], [2, 1]]), th = kf(y, [[.5, 1.3], [.9, 1.16], [1.4, .98], [2, .78]]), T0 = t - tc, fall = Math.sqrt(max(0, hp - .2) / 4.9), td = tc + fall, e = 1 - (1 - n) ** 1.7, land = ss(td - .12, td + .05, t), g0 = min(td + .06, .72), G = d - g0, u1 = ss(g0, g0 + G * .42, t), u2 = ss(g0 + G * .26, g0 + G * .72, t), out = ss(g0 + G * .62, d, t), W = ss(0, .3, n), base = this.bs ??= new Float32Array(NP); base.set(o);
      const py = T0 < 0 ? kf(n, [[0, .8], [.35, .68], [1, hp]]) : max(.2, hp - 4.9 * T0 * T0) - .025 * sin(cl((t - td) / .14) * PI), ro = -g * L(th * e, 1.36, land), px = g * cl((this.lc ?? .8) - .5 * sin(th) - .5, 0, .3) * e; mix(1, py, W); mix(0, px, 1); mix(2, 0, W); mix(3, g * .2 * e * (1 - land), W); mix(4, L(.08 * e, .16, land), W); mix(5, ro, W); mix(6, -g * .14 * land, W); mix(7, L(.04, .4, land), W); mix(8, g * L(-.3 * e, .1, land), W);
      { const sv = [...o.subarray(13, 29)], wl = [0, 0], l = [0, 0], z = [0, 0]; wl[lo] = ss(.6, 1, n); wl[hi] = ss(.1, .6, n); l[lo] = L(.8, .5, land); z[lo] = L(-.16, .4, land); l[hi] = L(.5, .6, land); z[hi] = L(.38, .3, land); body({ sp: .03, l, z, ff: 1, w: W }); for (let s = 0; s < 2; s++) { const f = FT[s], q = this.pf?.[s], [fx, fz] = q ? toL(q[0] - r.x, q[1] - r.z) : [sv[s * 8], sv[s * 8 + 2]], st = s === lo ? g * .3 * ss(0, .35, n) : 0, pl = [fx + st, .085 + (s === lo ? .05 * sin(PI * cl(n / .35)) : 0) + .07 * ss(.5, 1, n), fz, -.75 * ss(.35, 1, n), (s ? 1 : -1) * .35, 0, .6 * ss(.35, 1, n), (s ? 1 : -1) * .3]; for (let q2 = 0; q2 < 8; q2++) o[f + q2] = L(sv[s * 8 + q2], L(pl[q2], o[f + q2], wl[s]), W); } o[12] = W * ss(.55, .95, n); }
      const af = T0 < 0 ? 0 : ss(.04, .22, T0); arm(AR[lo], L(2.45, 1.55, af), L(.22, .3, af), L(.18, 1.05, af), W * e); arm(AR[hi], L(2.5, .95, af), L(.14, .05, af), L(.22, .85, af), W * e); // ปัดแล้วศอกล่างรับพื้น มือบนวางหน้าอก
      { const hx = px + g * .62 * sin(th * e), hy = py + .62 * cos(th * e); mix(9, cl(Math.atan2(bl - hx, max(.12, bf)), -1, 1), W); mix(10, cl(Math.atan2(hy - ball.y, max(.3, hypot(bl - hx, bf))), -.6, .7), W); mix(HR, ro * L(.8, .5, land), W); }
      if (u1 > 0) { // ยันตัวขึ้นนั่งสะโพก มือล่างดันพื้น เท้าบนวาง
        mix(1, .34, u1); mix(0, px * .8, u1); mix(5, -g * .72, u1); mix(4, .3, u1); mix(7, .36, u1); mix(8, g * .34, u1); mix(3, -g * .12, u1); mix(6, -g * .1, u1); mix(12, 0, u1); foot(FT[lo], g, -g * .3, .115, -.12, -1.0, u1, g * .3); mix(FT[lo] + 6, .5, u1); mix(FT[lo] + 7, g * .75, u1); foot(FT[hi], -g, -g * .36, .085, .3, 0, u1, -g * .3); mix(FT[hi] + 7, -g * .15, u1); if (!hd) { arm(AR[lo], .25, .95, .12, u1); arm(AR[hi], .85, .12, .8, u1); } mix(HR, -g * .12, u1); mix(9, base[9], u1); mix(10, base[10], u1);
      }
      if (u2 > 0) { this.getUp(o, g, u2, hd, mix, foot, arm); mix(HR, 0, u2); mix(6, 0, u2); mix(8, 0, u2); mix(9, base[9], u2); mix(12, 0, u2); }
      if (out > 0) for (let q = 0; q < NP; q++) o[q] = L(o[q], base[q], out);
    } else if (a === A.SIDE || a === A.DIVE) { // ข้างตัว: ลูกเลียด = แหย่ขาบล็อก (ไกลสุดเอื้อม = ไถลเข่าเหยียดขาแบบโกลโต๊ะเล็ก ไม่ล้มตัวนอน), ลูกกลาง/สูง = ก้าวยันแล้วเอนไปรับ
      const g = sign(-sin(r.h) * p.ad) || 1, lo = g > 0 ? 1 : 0, hi = 1 - lo, tc = max(p.btX, .08), n = cl(t / tc), y = p.ap, hd = S.b.hold && S.b.own === i ? 1 : 0, dE = a === A.DIVE ? GKLOW : d, w = 1 - ss(max(tc + .14, dE - .32), dE, t), e = 1 - (1 - n) ** 1.6, lc = cl(this.lc ?? .7, .4, 1.15), far = ss(.72, 1.05, lc), low = a === A.DIVE ? 1 : ss(.62, .38, y), W = w * ss(0, .25, n), after = ss(0, .3, t - tc);
      const hp = L(kf(y, [[.4, .56], [1.1, .82], [1.8, .95]]), L(.5, .41, far), low); mix(1, L(.84, hp, e), W); mix(0, g * L(.17, .1 + .2 * far, low) * e, W); mix(5, -g * L(.3, .2, low) * e * (1 - after * .5), W); mix(8, -g * L(.26, .3, low) * e * (1 - after * .5), W); mix(4, L(.05, .2, low), W); mix(7, L(.1, .42, low), W); mix(3, g * .12 * e, W); mix(6, g * .15 * e, W);
      const q = this.pf?.[hi], [fx, fz] = q ? toL(q[0] - r.x, q[1] - r.z) : [-g * .2, 0]; foot(FT[hi], -g, L(fx, -g * L(.26, .2, low), low * e), L(.085, .1, low), L(fz, -.12, low * e), L(0, -.75, low) * e, W, -g * .35); mix(FT[hi] + 6, .55 * low * e, W); mix(FT[hi] + 7, -g * L(.25, .9, low), W);
      const nx = g * L(lc * .62 + .08, lc + .04, low), st0 = this.pf?.[lo], [sx0, sz0] = st0 ? toL(st0[0] - r.x, st0[1] - r.z) : [g * .2, 0]; foot(FT[lo], g, L(sx0, nx, e), .085 + sin(PI * n) * L(.1, .04, low) + low * max(0, y - .12) * .7, L(sz0, L(.04, .14, low), e), L(0, .25, low) * e, W, g * L(.45, 1.15, low)); mix(FT[lo] + 7, g * L(.5, .9, low), W);
      arm(AR[lo], L(1.1, .55, low), L(.6, .5, low), .35, W); arm(AR[hi], L(1.05, .35, low), L(.2, .95, low), L(.5, .5, low), W); void hd;
      { const py = o[1] + .68; mix(9, cl(Math.atan2(bl - o[0], max(.15, bf)), -1, 1), W); mix(10, cl(Math.atan2(py - ball.y, max(.35, hypot(bl, bf))), -.5, .8), W); mix(HR, o[5] * .5, W); }
    } else if (a === A.CATCH) { // ตรงตัว: ลูกเลียด = คุกเข่าช้อน, กลาง = รับเข้าอก, สูง = ชูสองมือ (กระโดดถ้าจำเป็น)
      const tc = max(p.btX, .08), n = cl(t / tc), y = cl(p.ap, .11, 2.2), low = ss(.72, .42, y), w = 1 - ss(max(tc + .16, d - .26), d, t), W = w * ss(0, .3, n), e = 1 - (1 - n) ** 1.6, T0 = t - tc, ab = ss(0, .1, T0) * (1 - ss(.14, .36, T0)), [el] = toL(0, p.btZ - r.z), x = cl(el, -.4, .4), up = ss(1.62, 1.95, y), j = up * sin(PI * cl(t / (tc + .2))) * cl(y - 1.62, .06, .4);
      mix(1, L(L(.86, .95, ss(1.2, 1.6, y)) - .05 * ab, .5, low * e), W); mix(0, x * .45 * e, W); mix(2, -.05 * ab - .02, W); mix(4, L(.06, .24, low) + .06 * ab, W); mix(5, 0, W); mix(3, 0, W); mix(6, 0, W); mix(8, 0, W); mix(7, L(L(.14, -.06, ss(1.2, 1.7, y)), .52, low) + .2 * ab * (1 - low), W);
      if (low > .02) { const kn = x > 0 ? 0 : 1, sg = kn ? 1 : -1, k = W * low * e; foot(FT[kn], sg, sg * .13, .11, -.36, -1.05, k, sg * .2); mix(FT[kn] + 6, .8, k); mix(FT[kn] + 7, sg * .5, k); foot(FT[1 - kn], -sg, -sg * .15, .085, .2, 0, k, -sg * .3); mix(FT[1 - kn] + 7, -sg * .35, k); }
      { const k = W * (1 - low) * ss(.1, .8, n); for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1, f = FT[s]; mix(f, sx * .19 + x * .4, k); mix(f + 1, .085 + .05 * sin(PI * n) * (sx * x > 0 ? 1 : .3), k); mix(f + 2, s ? -.03 : .08, k); mix(f + 3, 0, k); mix(f + 6, 0, k); mix(f + 7, sx * .3, k); } }
      if (j > 0) { o[1] += j * w; for (let s = 0; s < 2; s++) { const f = FT[s]; o[f + 1] += j * w * (s ? .9 : 1.1); mix(f + 3, -.7, w * cl(j * 6)); o[f + 2] -= .1 * w * cl(j * 5) * (s ? 1 : .3); } }
      for (let s = 0; s < 2; s++) arm(AR[s], L(kf(y, [[.7, .75], [1.2, 1.15], [1.9, 2.4]]), .7, low), .12, L(.7, .25, low), W, .4);
      mix(9, cl(Math.atan2(bl, max(.2, bf)), -.8, .8), W); mix(10, cl(Math.atan2(o[1] + .7 - ball.y, max(.4, hypot(bl, bf))), -.5, .75), W);
    } else if (a === A.THROW) { const w = env(t, .06, .14, d); mix(1, .7, w); mix(4, .3, w); mix(7, .3, w); foot(FT[1], 1, .1, .085, .46, 0, w); foot(FT[0], -1, -.1, .15, -.4, -.8, w); mix(FT[0] + 6, .8, w); arm(AR[0], kf(t, [[0, -.6], [.12, -1.1], [.22, .75], [.4, 1.3]]), .12, .12, w); arm(AR[1], .3, .8, .5, w);
    } else if (a === A.CELEB) {
      const k = (i + Math.floor(S.m.gseq)) % 3;
      if (k === 0) { const w = ss(0, .3, t), y = sin(t * 3.1); for (let s = 0; s < 2; s++) arm(AR[s], .05, 1.5 + (s ? 1 : -1) * .3 * y, .08, w); mix(5, .22 * y, w); mix(7, -.05, w); mix(10, -.25, w); }
      else if (k === 1) { const w = ss(.6, .85, t); for (let s = 0; s < 2; s++) { const x = s ? 1 : -1; foot(FT[s], x, x * .17, .1, -.4, -1.5, w, 0); mix(FT[s] + 7, x * .3, w); arm(AR[s], 2.35 + .12 * sin(t * 9), .62, .2, ss(.3, .8, t), -.4); } mix(1, .46, w); mix(2, -.05, w); mix(4, -.28, w); mix(7, -.22, w); mix(10, -.5, w); }
      else { const u = cl((t - .8) / .55), w = ss(.7, .85, t); if (u < 1) { o[1] += .52 * sin(PI * u); o[11] = PI * 2 * ss(0, 1, u); } for (let s = 0; s < 2; s++) { const x = s ? 1 : -1; foot(FT[s], x, x * L(.1, .3, u), .085 + (u < 1 ? .5 * sin(PI * u) : 0), 0, u < 1 ? -.7 * sin(PI * u) : 0, w, x * .35); const e = ss(.6, .88, u); arm(AR[s], L(2.6, -.45, e), .3 + .25 * e + .5 * sin(PI * e), .12, w); } mix(1, u < 1 ? o[1] : .9, w); mix(7, -.16, w); mix(10, -.2, w); }
    } else if (a === A.SAD) { const w = ss(.2, .8, t); mix(7, .3, w); mix(10, .65, w); mix(9, 0, w); for (let s = 0; s < 2; s++) p.ap > .5 ? arm(AR[s], 2.35, .75, 2.35, w, .9) : arm(AR[s], -.42, .72, 1.55, w, .75); }
  }
  tq = new T.Quaternion(); te = new T.Euler(); tv = new T.Vector3();
  // มือไปหาลูกจริง: ก่อนถึงมือ = เล็งจุดที่ลูกจะผ่าน, ถึงมือ = หนีบลูกตรงจุดที่โดน แล้วดึงเข้าอก · hb = ลูกในมือ (โลก), hw = น้ำหนักลูกติดมือ, aw = น้ำหนักแขน
  hands(o, r, p, ball, hold, dt) {
    const b = this.b, N = () => new T.Vector3(), ya = r.h + o[11], s = sin(ya), c = cos(ya), loc = (x, y, z) => N().set((x - r.x) * c - (z - r.z) * s, y, (x - r.x) * s + (z - r.z) * c), hb = this.hb ??= N(), a = p.act, sv = a === A.DIVE || a === A.SIDE || a === A.CATCH, dv = a === A.DIVE && p.ap >= .5, tc = max(p.btX, .02), n = p.at / tc;
    if (hold && !(this.hw > 0)) { this.h0 = loc(ball.x, ball.y, ball.z); if (sv) this.h0.z = max(this.h0.z, dv ? .1 : .3); this.ht = 0; if (!this.rt) this.aw = max(this.aw || 0, .35); }
    if (hold) { this.hw = 1; this.ht += dt; } else this.hw = cl((this.hw || 0) - 13 * dt);
    let want = 0, rate = 9; if (this.hw > 0) { want = hold && a !== A.THROW ? 1 : 0; rate = hold ? 16 : 14; } else if (sv && p.at < tc + .07) { want = ss(.05, .7, n); rate = 60; } this.aw = (this.aw || 0) + (want - (this.aw || 0)) * (1 - Math.exp(-dt * rate)); if (this.aw < .01 && !(this.hw > 0)) { this.rt = null; return; }
    const Q1 = b[0].quaternion.clone().multiply(b[1].quaternion), Qc = Q1.clone().multiply(b[2].quaternion), ch = N().set(...D.spine).setY(D.spine[1] - D.hipY).applyQuaternion(b[0].quaternion).add(b[0].position).add(N().set(0, D.chest[1] - D.spine[1], D.chest[2] - D.spine[2]).applyQuaternion(Q1)), mid = N().set(0, D.sh[1] - D.chest[1], D.sh[2] - D.chest[2]).applyQuaternion(Qc).add(ch), R = D.ua + D.fa;
    const near = v => { const u = v.clone().sub(mid), l = u.length(); return l > R + .1 ? u.multiplyScalar((R + .1) / l).add(mid) : v.clone(); }; let B;
    if (this.hw > 0) { const e = ss(.03, dv ? .4 : .3, this.ht), cr = N().set(0, dv ? 0 : -.05, dv ? .27 : .33).applyQuaternion(Qc).add(ch); B = this.h0.clone().lerp(near(this.h0), ss(0, .07, this.ht)).lerp(cr, e); if (a === A.THROW && hold) { const q = Qc.clone().multiply(b[BN.ua[0]].quaternion), h = N().set(-D.sh[0], D.sh[1] - D.chest[1], D.sh[2] - D.chest[2]).applyQuaternion(Qc).add(ch).add(N().set(0, -D.ua, 0).applyQuaternion(q)).add(N().set(0, -D.fa - .1, .07).applyQuaternion(q.multiply(b[BN.fa[0]].quaternion))); B.lerp(h, ss(0, .1, p.at)); } B.y = max(B.y, .115); hb.set(r.x + B.x * c + B.z * s, B.y, r.z - B.x * s + B.z * c); this.rt = B; }
    else { if (sv && p.at < tc + .02) { const t = loc(r.x, p.ap, p.btZ); t.z = dv ? .2 : .36; const q = loc(ball.x, ball.y, ball.z), k = q.z > -.05 && abs(ball.z - p.btZ) < .37 ? ss(1.8, .5, q.distanceTo(t)) : 0; this.rt = t.lerp(q, k); } if (!this.rt) return; B = near(this.rt); }
    const one = (a === A.SIDE || a === A.DIVE) && p.ap < .5 && !(this.hw > 0) ? (sign(-sin(r.h) * p.ad) > 0 ? 1 : 0) : -1, w0 = this.aw, dir = B.clone().sub(mid); dir.normalize(); const X = N().set(1, 0, 0).applyQuaternion(Qc); X.addScaledVector(dir, -X.dot(dir)); if (X.lengthSq() < .01) X.set(0, 0, 1).applyQuaternion(Qc); X.normalize(); const Up = N().set(0, 1, 0).applyQuaternion(Qc);
    for (const i of [0, 1]) {
      const sx = i ? 1 : -1, w = one < 0 || one === i ? w0 : 0; if (w <= 0) continue; const S = N().set(D.sh[0] * sx, D.sh[1] - D.chest[1], D.sh[2] - D.chest[2]).applyQuaternion(Qc).add(ch), G = B.clone().addScaledVector(X, sx * .138).addScaledVector(dir, -.062).addScaledVector(Up, -.028), u = G.sub(S), l = u.length(), d = cl(l, .16, R - .006); u.multiplyScalar(1 / (l || 1));
      const pl = N().set(sx * .45, -1, -.25).applyQuaternion(Qc); pl.addScaledVector(u, -pl.dot(u)).normalize(); const ca = cl((D.ua * D.ua + d * d - D.fa * D.fa) / (2 * D.ua * d), -1, 1), td = u.clone().multiplyScalar(ca).addScaledVector(pl, Math.sqrt(1 - ca * ca)), sd = S.clone().addScaledVector(u, d).sub(S.clone().addScaledVector(td, D.ua)).normalize();
      const Qu = basis(new T.Quaternion(), td, sd), Qf = basis(new T.Quaternion(), sd, td.clone().negate()); b[BN.ua[i]].quaternion.slerp(Qc.clone().invert().multiply(Qu), w); b[BN.fa[i]].quaternion.slerp(Qu.clone().invert().multiply(Qf), w); b[BN.ha[i]].quaternion.slerp(new T.Quaternion().setFromAxisAngle(ZA, -sx * .04), w);
    }
  }
  solve(o) {
    const b = this.b, e = _e, Qp = _q[0].setFromEuler(e.set(o[4], o[3], o[5], 'YXZ')); b[0].position.set(o[0], o[1], o[2]); b[0].quaternion.copy(Qp);
    b[1].quaternion.setFromEuler(e.set(o[7] * .45, o[6] * .4, o[8] * .45, 'YXZ')); b[2].quaternion.setFromEuler(e.set(o[7] * .55, o[6] * .6, o[8] * .55, 'YXZ')); const Qc = _q[1].copy(Qp).multiply(b[1].quaternion).multiply(b[2].quaternion);
    const Qh = _q[2].setFromEuler(e.set(o[10], o[9], o[HR], 'YXZ')), rel = _q[3].copy(Qc).invert().multiply(Qh); b[3].quaternion.identity().slerp(rel, .42); b[4].quaternion.copy(b[3].quaternion).invert().multiply(rel);
    for (let s = 0; s < 2; s++) {
      const sx = s ? 1 : -1, a = AR[s]; b[BN.ua[s]].quaternion.setFromAxisAngle(ZA, sx * o[a + 1] * cl(cos(o[a]) * 2.2, -1, 1)).multiply(_q[4].setFromAxisAngle(XA, -o[a])).multiply(_q[4].setFromAxisAngle(YA, -sx * o[a + 2])); b[BN.fa[s]].quaternion.setFromAxisAngle(XA, -max(.04, o[a + 3])); b[BN.ha[s]].quaternion.setFromAxisAngle(XA, -.12);
      const f = FT[s], H = _v[0].set(D.hip[0] * sx, D.hip[1] - D.hipY, 0).applyQuaternion(Qp).add(b[0].position), G = _v[1].set(o[f], o[f + 1], o[f + 2]), u = _v[2].copy(G).sub(H), dist = u.length(), dd = dist > .815 ? .815 + .02 * (1 - exp((.815 - dist) / .02)) : max(dist, .22); u.multiplyScalar(1 / (dist || 1));
      const pole = _v[3].set(sin(o[f + 7]), 0, cos(o[f + 7])).applyQuaternion(Qp), vv = _v[4].copy(pole).addScaledVector(u, -pole.dot(u)).normalize(), ca = cl((D.th * D.th + dd * dd - D.sn * D.sn) / (2 * D.th * dd), -1, 1), sa = Math.sqrt(1 - ca * ca), td = _v[5].copy(u).multiplyScalar(ca).addScaledVector(vv, sa);
      const knee = _v[6].copy(H).addScaledVector(td, D.th), sd = _v[7].copy(H).addScaledVector(u, dd).sub(knee).normalize(), Qt = basis(_q[5], td, vv), Qs = basis(_q[6], sd, vv);
      b[BN.th[s]].quaternion.copy(Qp).invert().multiply(Qt); b[BN.sh[s]].quaternion.copy(Qt).invert().multiply(Qs);
      const Qf = _q[7].setFromEuler(e.set(-o[f + 3], o[f + 4], o[f + 5], 'YXZ')); if (o[12] > .001) Qf.slerp(_q[8].copy(Qs).multiply(_q[4].setFromAxisAngle(XA, .75)), o[12]);
      b[BN.ft[s]].quaternion.copy(Qs).invert().multiply(Qf); b[BN.to[s]].quaternion.setFromAxisAngle(XA, -cl(o[f + 6], 0, 1));
    }
  }
}
const _e = new T.Euler(), _q = Array.from({ length: 9 }, () => new T.Quaternion()), _v = Array.from({ length: 11 }, () => new T.Vector3()), XA = new T.Vector3(1, 0, 0), YA = new T.Vector3(0, 1, 0), ZA = new T.Vector3(0, 0, 1), _m = new T.Matrix4();
function basis(q, dir, front) { const y = _v[8].copy(dir).negate(), z = _v[9].copy(front).addScaledVector(y, -front.dot(y)).normalize(), x = _v[10].crossVectors(y, z); return q.setFromRotationMatrix(_m.makeBasis(x, y, z)); }
