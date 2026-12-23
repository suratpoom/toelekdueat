// ปั้นนักเตะด้วยสมการ (SDF) แล้วแปลงเป็นผิวเรียบ + กระดูก: ไม่ใช้โมเดลหรือรูปของใคร
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'; // ที่อยู่เต็ม: worker อ่าน importmap ไม่ได้
const { min, max, abs, sqrt, hypot, sin, cos, atan2, PI } = Math;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = sqrt(a * a + b * b + c * c), p = a / rx, q = b / ry, r = c / rz, k1 = sqrt(p * p + q * q + r * r); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const vx = bx - ax, vy = by - ay, vz = bz - az, wx = x - ax, wy = y - ay, wz = z - az, t = cl((wx * vx + wy * vy + wz * vz) / (vx * vx + vy * vy + vz * vz)), p = wx - vx * t, q = wy - vy * t, r = wz - vz * t; return sqrt(p * p + q * q + r * r) - (ra + (rb - ra) * t); };

export const D = { hipY: .97, spine: [0, 1.09, -.006], chest: [0, 1.25, -.012], neck: [0, 1.5, -.018], head: [0, 1.585, 0], sh: [.185, 1.455, -.014], hip: [.095, .93, 0], th: .44, sn: .405, an: .085, ua: .29, fa: .26, ab: 40 * PI / 180 };
export const BN = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, ua: [5, 8], fa: [6, 9], ha: [7, 10], th: [11, 15], sh: [12, 16], ft: [13, 17], to: [14, 18] }; // [ขวา, ซ้าย]

// ---------- ตาข่ายผิว: ช่องละเอียดไม่เท่ากันได้ และข้ามที่ว่าง ----------
const lin = (a, b, h) => { const n = max(1, Math.round((b - a) / h)), o = []; for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o; };
const seg = (...s) => { let o = [s[0]]; for (let i = 1; i < s.length; i += 2) o = o.concat(lin(o[o.length - 1], s[i + 1], s[i]).slice(1)); return o; }; // จุดเริ่ม, ระยะ, ถึง, ระยะ, ถึง...
function nets(f, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, g = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], B = 4, bx = Math.ceil(nx / B), by = Math.ceil(ny / B), bz = Math.ceil(nz / B), far = new Uint8Array(bx * by * bz), oy = nx, oz = nx * ny;
  for (let c = 0; c < bz; c++) for (let b = 0; b < by; b++) for (let a = 0; a < bx; a++) {
    const i0 = a * B, j0 = b * B, k0 = c * B, i1 = min(nx - 1, i0 + B), j1 = min(ny - 1, j0 + B), k1 = min(nz - 1, k0 + B), hx = (X[i1] - X[i0]) / 2, hy = (Y[j1] - Y[j0]) / 2, hz = (Z[k1] - Z[k0]) / 2, d = f(X[i0] + hx, Y[j0] + hy, Z[k0] + hz), sk = abs(d) > hypot(hx, hy, hz) * 1.7 + .003; far[a + b * bx + c * bx * by] = sk ? 1 : 0;
    for (let k = k0; k < min(nz, k0 + B); k++) for (let j = j0; j < min(ny, j0 + B); j++) for (let i = i0; i < min(nx, i0 + B); i++) g[i + j * oy + k * oz] = sk ? d : f(X[i], Y[j], Z[k]);
  }
  const C = [0, 1, oy, 1 + oy, oz, oz + 1, oz + oy, oz + 1 + oy], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], H = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (far[(i >> 2) + (j >> 2) * bx + (k >> 2) * bx * by]) continue; const o = i + j * oy + k * oz; let m = 0; for (let c = 0; c < 8; c++) if (g[o + C[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, c] of E) { const va = g[o + C[a]], vc = g[o + C[c]]; if ((va < 0) === (vc < 0)) continue; const t = va / (va - vc); sx += (a & 1) + ((c & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((c >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((c >> 2) - (a >> 2)) * t; n++; }
    const hx = X[i + 1] - X[i], hy = Y[j + 1] - Y[j], hz = Z[k + 1] - Z[k]; id[o] = P.length / 3; P.push(X[i] + sx / n * hx, Y[j] + sy / n * hy, Z[k] + sz / n * hz); H.push(min(hx, hy, hz));
    if (i && j && k) {
      const s = m & 1, quad = (a, c, d, e) => { if (a < 0 || c < 0 || d < 0 || e < 0) return; s ? I.push(a, c, d, a, d, e) : I.push(a, d, c, a, e, d); };
      if (s !== (m >> 1 & 1)) quad(id[o], id[o - oy], id[o - oy - oz], id[o - oz]);
      if (s !== (m >> 2 & 1)) quad(id[o], id[o - oz], id[o - oz - 1], id[o - 1]);
      if (s !== (m >> 4 & 1)) quad(id[o], id[o - 1], id[o - 1 - oy], id[o - oy]);
    }
  }
  const n = P.length / 3, P0 = Float32Array.from(P), N = new Float32Array(P.length), ao = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], gx, gy, gz; const h = H[v], e = h * .4;
    for (let it = 0; it < 3; it++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (it < 2) { const d = cl(f(x, y, z), -h, h) * .8; x -= gx * d; y -= gy * d; z -= gz * d; } }
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; N[v * 3] = gx; N[v * 3 + 1] = gy; N[v * 3 + 2] = gz;
    let a = 1; for (const d of [.008, .02, .045]) a *= .62 + .38 * cl(f(x + gx * d, y + gy * d, z + gz * d) / d); ao[v] = a;
  }
  for (let it = 0; it < 4; it++) { // สามเหลี่ยมที่พับกลับด้าน → คลายจุดกลับ
    let bad = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { bad++; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) P[q + k] += (P0[q + k] - P[q + k]) * .7; } } if (!bad) break;
  }
  return { p: P, n: N, i: I, ao };
}

// ---------- แขนขา (ฝั่งซ้าย x+ = ด้านนอก) ----------
const legF = (x, y, z) => {
  let d = cap(x, y, z, 0, .02, 0, 0, -.43, .002, .084, .047);
  d = smin(d, ell(x, y, z, .014, -.19, .034, .066, .18, .056), .03); d = smin(d, ell(x, y, z, .004, -.21, -.034, .06, .17, .052), .03); d = smin(d, ell(x, y, z, -.034, -.14, -.004, .05, .14, .058), .03);
  d = smin(d, ell(x, y, z, -.028, -.368, .028, .027, .05, .027), .022); d = smin(d, ell(x, y, z, .031, -.345, .024, .024, .062, .026), .024); // กล้ามหน้าขาเหนือเข่า
  d = smin(d, ell(x, y, z, 0, -.436, .034, .0235, .028, .02), .016); d = smin(d, ell(x, y, z, 0, -.492, .032, .017, .02, .014), .016); // สะบ้า
  d = smin(d, cap(x, y, z, 0, -.44, 0, .002, -.845, -.006, .047, .031), .03);
  d = smin(d, ell(x, y, z, -.021, -.57, -.034, .038, .1, .041), .03); d = smin(d, ell(x, y, z, .023, -.553, -.031, .034, .09, .038), .03); // น่อง
  d = smin(d, cap(x, y, z, .002, -.52, .024, .002, -.76, .012, .023, .02), .02); d = smin(d, ell(x, y, z, .003, -.64, .036, .031, .1, .014), .012); // สนับแข้งใต้ถุงเท้า
  d = smin(d, ell(ax1(x), y, z, .029, -.842, -.004, .011, .014, .013), .012);
  const sock = ss(-.503, -.511, y); d -= sock * .0048; d -= .0032 * Math.exp(-(((y + .518) / .009) ** 2));
  return d - sock * .0016 * sin(y * 150 + x * 20) * ss(-.72, -.84, y) + .03 * ss(-.36, -.24, y);
};
const ax1 = x => abs(x - .001);
const armF = gk => (x, y, z) => {
  let d = ell(x, y, z, .004, -.035, 0, .046, .08, .05);
  d = smin(d, cap(x, y, z, 0, -.03, 0, 0, -.29, -.002, .044, .034), .03); d = smin(d, ell(x, y, z, -.004, -.165, .021, .032, .078, .03), .02); d = smin(d, ell(x, y, z, .006, -.145, -.021, .034, .09, .029), .022);
  d = smin(d, cap(x, y, z, 0, -.29, 0, 0, -.545, .002, .034, .0225), .022); d = smin(d, ell(x, y, z, .009, -.345, .012, .032, .078, .034), .024); d = smin(d, ell(x, y, z, -.01, -.36, .004, .026, .08, .03), .02); d = smin(d, ell(x, y, z, .002, -.292, -.028, .014, .02, .014), .014);
  d = smin(d, ell(x, y, z, 0, -.552, 0, .017, .02, .0275), .014);
  if (gk) { d -= .0068 * ss(-.56, -.54, y) + .0025 * (1 - abs(sin(y * 62 + x * 30 + z * 22))) * ss(-.55, -.5, y); }
  const G = gk ? 1.42 : 1; let h = ell(x, y, z, -.001, -.598, .002, .0145 * (gk ? 1.35 : 1), .046, .0375 * (gk ? 1.1 : 1)); // ฝ่ามือ
  for (let k = 0; k < 4; k++) { const s = gk ? .0218 : .0185, fz = .029 - k * s, l = [.07, .08, .074, .058][k] * (gk ? 1.06 : 1), y0 = -.628, cu = gk ? .5 : 1, a = cap(x, y, z, 0, y0, fz, -.009 * cu, y0 - l * .46, fz * 1.06, .0094 * G, .0088 * G), b = cap(x, y, z, -.009 * cu, y0 - l * .46, fz * 1.06, -.035 * cu, y0 - l * .72, fz * 1.02, .0086 * G, .0078 * G), c = cap(x, y, z, -.035 * cu, y0 - l * .72, fz * 1.02, -.056 * cu, y0 - l * (gk ? .95 : .7), fz, .0077 * G, .0068 * G); h = smin(h, min(a, b, c), .005); h = smin(h, ell(x, y, z, .009, y0 + .004, fz, .008, .0085, .0075), .006); }
  h = smin(h, ell(x, y, z, -.006, -.585, .026, .015, .026, .015), .012); h = smin(h, min(cap(x, y, z, -.006, -.582, .034, -.018, -.614, .058, .0118 * G, .0102 * G), cap(x, y, z, -.018, -.614, .058, -.027, -.645, .064, .0102 * G, .008 * G)), .01);
  if (gk) h = smin(h, max(cap(x, y, z, 0, -.55, .001, 0, -.6, .001, .034, .036), abs(y + .556) - .026), .008);
  d = smin(d, h, gk ? .004 : .014); return d + .012 * ss(-.25, -.15, y);
};

// ---------- ใบหน้า ----------
export const FACE = [ // แต่ละแบบคือคนละคน
  { fw: 1, jw: 1, jy: 0, ch: 0, cw: 1, ck: 1, nw: 1.08, nz: 0, nb: .9, nt: 1, lf: 1.06, lw: 1, bo: .95, eo: .95, et: .1, nk: 1 },      // คมเข้ม
  { fw: 1.05, jw: 1.14, jy: -.003, ch: .002, cw: 1.3, ck: .95, nw: 1.1, nz: .001, nb: 1, nt: 1.05, lf: .9, lw: 1.06, bo: 1.15, eo: .86, et: .05, nk: 1.07 },  // กรามเหลี่ยม
  { fw: .93, jw: .94, jy: .002, ch: .003, cw: .86, ck: 1.12, nw: .92, nz: .002, nb: 1.1, nt: .92, lf: .95, lw: .95, bo: 1, eo: 1, et: .08, nk: .95 },     // หน้าเรียว
  { fw: 1.02, jw: 1.05, jy: 0, ch: .001, cw: 1.12, ck: 1.08, nw: 1.34, nz: -.001, nb: .72, nt: 1.2, lf: 1.42, lw: 1.1, bo: 1.05, eo: 1.02, et: .06, nk: 1.06 }, // จมูกกว้าง ปากอิ่ม
  { fw: 1.05, jw: .96, jy: .001, ch: -.003, cw: .95, ck: 1, nw: 1.04, nz: -.002, nb: .78, nt: .95, lf: 1.12, lw: .94, bo: .8, eo: 1.08, et: .12, nk: .94 },   // หน้าเด็ก
  { fw: .97, jw: 1.06, jy: -.002, ch: .004, cw: 1.12, ck: 1.05, nw: .94, nz: .004, nb: 1.28, nt: .9, lf: .84, lw: 1.02, bo: 1.22, eo: .92, et: .02, nk: 1.03 } // จมูกโด่ง คิ้วเข้ม
];
export const EYE = [.0318, .0975, .0655, .0126];
const skull = (x, y, z, g = 0) => smin(ell(x, y, z, 0, .125, -.013, .0755 + g, .0865 + g, .0965 + g), ell(x, y, z, 0, .142, .02, .0595 + g, .055 + g, .064 + g), .03);
export const headF = v => (x, y, z) => {
  const ax = abs(x), [ex, ey, ez] = EYE; let d = skull(x, y, z);
  d = smin(d, ell(ax, y, z, .02, .066, .0235, .0475 * v.fw, .058, .0535), .03);
  d = smin(d, cap(ax, y, z, .0495 * v.jw, .037 + v.jy, -.006, .015 * v.cw, .003 - v.ch, .057, .0185, .0155), .028);
  d = smin(d, ell(x, y, z, 0, .003 - v.ch, .0655, .0195 * v.cw, .0145, .0145), .016);
  d = smin(d, ell(ax, y, z, .0455 * v.fw, .0785, .0425, .0195, .0135, .0195 * v.ck), .026); d = smin(d, cap(ax, y, z, .057, .081, .032, .0725, .087, -.008, .0065, .0065), .014);
  d = smin(d, cap(ax, y, z, .008, .1145, .0795, .041, .118, .06, .0085 * v.bo, .0078 * v.bo), .015); d = smax(d, -ell(ax, y, z, .0965, .128, .03, .022, .03, .036), .02);
  d = smax(d, -ell(ax, y, z, ex, ey - .001, .0915, .0172, .0108, .0165), .011);
  // เปลือกตา: เปิดเป็นรูปเมล็ดอัลมอนด์
  const qx = ax - ex, qy = y - ey - v.et * qx, r = hypot(qx, y - ey, z - ez), k = max(0, 1 - (qx / .0152) ** 2), op = min(.0054 * v.eo * k - .0002 - qy, qy + .0046 * v.eo * k - .0002);
  d = smin(d, max(r - .0145, op), .0055); if (z > ez) d = smax(d, min(op, .02), .0011);
  // จมูก
  d = smin(d, cap(x, y, z, 0, .104, .0795, 0, .067, .0995 + v.nz, .0062 * v.nb, .0085), .013); d = smin(d, ell(x, y, z, 0, .0612, .1022 + v.nz, .0088 * v.nt, .0078, .0092), .009);
  d = smin(d, ell(ax, y, z, .0112 * v.nw, .0578, .0893, .0066 * sqrt(v.nw), .0066, .0098), .008); d = smax(d, -ell(ax, y, z, .0066 * v.nw, .0508, .098, .0036 * v.nw, .0032, .006), .003);
  // ปาก
  d = smin(d, ell(x, y, z, 0, .0345, .0625, .032, .027, .0225), .022); d = smin(d, ell(ax, y, z, .0085, .0373 + .0006 * v.lf, .0818, .0155 * v.lw, .0047 * v.lf, .0078), .0065); d = smin(d, ell(x, y, z, 0, .0278, .0805, .0185 * v.lw, .0058 * v.lf, .0088), .008);
  d = smax(d, -cap(ax, y, z, 0, .0331, .0896, .0255 * v.lw, .0345, .0768, .0013, .0011), .0042); d = smax(d, -ell(x, y, z, 0, .0185, .0885, .017, .0042, .0052), .009); d = smax(d, -cap(x, y, z, 0, .051, .0945, 0, .044, .0935, .0022, .0022), .005);
  // หู
  const eyr = y - .087, ezr = z + .012 + eyr * .22; const eo = ax - (ezr < 0 ? ezr * -.28 : 0); let e = ell(eo, eyr, ezr, .0785, 0, -.001, .0072, .0305, .0178 - .003 * ss(0, -.03, eyr)); e = smax(e, -ell(eo, eyr, ezr, .0868, .0045, .002, .0058, .0185, .0108), .0045); e = smin(e, ell(eo, eyr, ezr, .0795, .003, -.0035, .0036, .012, .0045), .003); e = smin(e, ell(eo, eyr, ezr, .0795, -.003, .0125, .0035, .006, .0035), .003); d = smin(d, e, .005);
  // คอ
  d = smin(d, cap(x, y, z, 0, -.13, -.034, 0, .04, -.018, .058 * v.nk, .0545 * v.nk), .02); d = smin(d, cap(ax, y, z, .012, -.085, .026, .052, .045, -.022, .0135, .013), .016); d = smin(d, ell(x, y, z, 0, -.034, .0215, .008, .012, .008), .014);
  return smin(d, ell(ax, y, z, .055, -.125, -.045, .06, .042, .036), .03);
};
// แนวไรผม: มุมรอบหัว (องศา) → ความสูง
const HL = [[0, .173], [28, .1735], [42, .168], [54, .152], [64, .13], [72, .106], [79, .083], [87, .083], [92, .114], [101, .125], [113, .119], [126, .086], [142, .046], [180, .034]];
export const hairY = a => { for (let i = 1; i < HL.length; i++) if (a <= HL[i][0]) { const [p, q] = [HL[i - 1], HL[i]]; return p[1] + (q[1] - p[1]) * ss(p[0], q[0], a); } return HL[13][1]; };
export const angOf = (x, z) => abs(atan2(x, z + .02)) * 180 / PI;

// ---------- เสื้อผ้า ----------
const AX = sin(D.ab), AY = -cos(D.ab);
const rid = v => { const r = 1 - abs(sin(v)); return r * r; };
const fold = (x, y, z) => { const w = sin(x * 17 + z * 13 + y * 9) * 1.1; return .6 * rid(y * 25 + x * 17 + w) + .4 * rid(y * 19 - x * 24 + z * 14 - w * .7 + 1.7); };
export const neckQ = (x, y, z) => hypot(x * .96, z + .02 - (y - 1.5) * .28); // ระยะจากแกนคอ
const hipF = (x, y, z) => { const ax = abs(x); let d = ell(x, y, z, 0, .97, -.008, .15, .13, .11); d = smin(d, cap(ax, y, z, .078, .92, 0, .104, .55, .01, .09, .1), .035); return smin(d, ell(ax, y, z, .06, .905, -.05, .084, .095, .08), .04); };
let SOL = false; // แบบเบา: ปิดปลายผ้าทึบ ขอบจะเรียบไม่ฉีก
const jerF = (x, y, z) => {
  const ax = abs(x); let d = ell(x, y, z, 0, 1.335, -.006, .176, .2, .115); d = smin(d, ell(ax, y, z, .068, 1.372, .05, .084, .062, .058), .04); d = smin(d, ell(ax, y, z, .085, 1.36, -.055, .08, .12, .052), .04); // อก สะบัก
  d = smin(d, ell(x, y, z, 0, 1.1, -.002, .15, .26, .107), .07); d = smin(d, cap(ax, y, z, .05, 1.0, -.004, .062, .85, -.006, .106, .12), .06);
  d = smin(d, cap(ax, y, z, .055, 1.49, -.026, .174, 1.462, -.015, .047, .057), .05); d = smin(d, cap(x, y, z, 0, 1.44, -.024, 0, 1.55, -.02, .088, .066), .045); // บ่า
  const dx = ax - D.sh[0], dy = y - D.sh[1], t = dx * AX + dy * AY; let s = cap(ax, y, z, D.sh[0], D.sh[1], D.sh[2], D.sh[0] + AX * .24, D.sh[1] + AY * .24, D.sh[2], .0605, .069);
  s -= .0045 * fold(x * 1.5, y * 1.2, z) * ss(.03, .1, t); s = smax(s, t - .2, .006); if (t > .14 && !SOL) s = smax(s, -max(cap(ax, y, z, D.sh[0], D.sh[1], D.sh[2], D.sh[0] + AX * .3, D.sh[1] + AY * .3, D.sh[2], .049, .057), .162 - t), .004); d = smin(d, s, .03);
  const w = ss(1.28, 1.0, y) * .0048 + .0012 + .004 * ss(.09, .16, ax) * ss(1.2, 1.32, y); d -= fold(x, y, z) * w * (1 - .6 * ss(.01, .1, t) * ss(.17, .2, ax));
  if (y < 1.03) d = smin(d, max(hipF(x, y, z) - .0125, y - .985), .03);
  const hem = .862 + .006 * sin(x * 16 + z * 9); d = smax(d, hem - y, .006); if (y < .93 && !SOL) d = smax(d, -max(hipF(x, y, z) - .003, y - .895), .004);
  if (y < 1.4) return d; const q = neckQ(x, y, z); const rim = y - 1.533 + (z + .02) * .34; d -= .003 * ss(.0885, .0862, q) * ss(-.036, -.03, rim); if (!SOL) d = smax(d, -max(q - .0695, -.05 - rim), .006); return smax(d, rim, .008); // คอเสื้อ
};
const shoF = (x, y, z) => {
  const ax = abs(x); let d = hipF(x, y, z);
  d -= .0055 * fold(x * 1.1, y * .9 + ax * .6, z) * ss(.97, .8, y); const hem = .612 + .012 * (ax - .1) / .1 + .004 * sin(x * 24 + z * 20); d = smax(d, hem - y, .006);
  if (y < .69 && !SOL) d = smax(d, -max(cap(ax, y, z, .078, .92, 0, .104, .5, .01, .071, .08), y - .658), .004); return smax(d, y - 1.05, .01);
};
const shoeF = (x, y, z) => {
  const c = cl(z, -.034, .13), t = (c + .034) / .164, wv = ss(.1, .75, t), sole = smax(hypot(x - .003 - .007 * t, z - c) - (.0315 + .0125 * wv - .006 * ss(.8, 1, t)), abs(y + .0735 - .006 * ss(.75, 1.15, (z + .034) / .164)) - .0105, .006);
  let u = cap(x, y, z, .002, -.038, -.024, .008, -.05, .112, .0365, .0285); u = smin(u, ell(x, y, z, .009, -.053, .118, .0405, .0235, .05), .025); u = smin(u, ell(x, y, z, .003, -.03, .045, .031, .03, .06), .02); // หลังเท้า
  u = smin(u, cap(x, y, z, 0, .004, -.016, .001, -.026, .012, .038, .041), .025); u = smin(u, ell(x, y, z, 0, -.03, -.05, .024, .034, .016), .015); // ส้น
  u = smin(u, max(cap(x, y, z, .003, .012, .026, .005, -.022, .066, .017, .016), y - .032), .006); // ลิ้น
  for (let k = 0; k < 4; k++) { const q = k / 3, zz = .038 + q * .048, yy = .0045 - q * .0235; u = smin(u, cap(abs(x - .004), y, z, 0, yy + .0125, zz + .002, .019, yy, zz - .003, .0026, .0024), .002); } // เชือก
  u = max(u, -y - .068); u = smax(u, y - .014 - z * -.12 - .02 * ss(.0, .04, z), .007); return min(sole, u);
};

// ---------- แผนผังภาพผิว ----------
export const R = { JF: [0, 0, 384, 640], JB: [384, 0, 384, 640], SL: [768, 0, 256, 288], LEG: [768, 288, 256, 352], SF: [0, 640, 320, 384], SB: [320, 640, 320, 384], AR: [640, 640, 112, 384], AL: [752, 640, 112, 384], SHOE: [864, 640, 160, 384] };
export const HR = { F: [0, 0, 1024, 720], B: [0, 720, 816, 304], E: [820, 724, 200, 200], M: [820, 930, 200, 90] };
export const JW = .5, SW = .56; // ความกว้างผ้าครึ่งรอบ (เมตร)
export const PT = { SKIN: 0, JER: 1, SHO: 2, SOCK: 3, SHOE: 4, GLOVE: 5 };
class Geo {
  pos = []; nor = []; uv = []; col = []; si = []; sw = []; pt = []; idx = [];
  add(m, o) { // o: map, chart(x,y,z,n)->ผัง, uv(ผัง,x,y,z)->[rect,u,v], w, sh, pt
    if (o.snap) { const w = new Uint8Array(m.p.length / 3), c = []; for (let t = 0; t < m.i.length; t += 3) { const [a, b, d] = [m.i[t] * 3, m.i[t + 1] * 3, m.i[t + 2] * 3], q = k => (m.p[a + k] + m.p[b + k] + m.p[d + k]) / 3, h = o.chart(q(0), q(1), q(2), 0) === 2 ? 2 : 1; for (const e of [a, b, d]) w[e / 3] |= h; } void c; for (let v = 0; v < w.length; v++) if (w[v] === 3) o.snap(m.p, v * 3); }
    const seen = new Map(), P = m.p, N = m.n, f = o.mir ? -1 : 1, S = o.size || 1024;
    const vert = (v, c) => {
      const key = v * 8 + c; if (seen.has(key)) return seen.get(key);
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], w = o.w(x * f, y, z), [r, u, vv] = o.uv(c, x * f, y, z), i = this.pos.length / 3; this.pos.push(...o.map([x * f, y, z], false)); this.nor.push(...o.map([N[v * 3] * f, N[v * 3 + 1], N[v * 3 + 2]], true));
      this.uv.push((r[0] + 2 + cl(u) * (r[2] - 4)) / S, 1 - (r[1] + 2 + cl(vv) * (r[3] - 4)) / S); const a = m.ao[v] * (o.sh ? o.sh(x, y, z) : 1); this.col.push(a, a, a); this.pt.push(typeof o.pt === 'function' ? o.pt(x, y, z) : o.pt || 0);
      w.sort((a, b) => b[1] - a[1]); let t = 0; for (let k = 0; k < 4; k++) t += w[k] ? w[k][1] : 0; for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / t : 0); } seen.set(key, i); return i;
    };
    for (let t = 0; t < m.i.length; t += 3) { const [a, b, c] = [m.i[t], m.i[t + 1], m.i[t + 2]], q = k => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3, ch = o.chart ? o.chart(q(0) * f, q(1), q(2), N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]) : 0, A = vert(a, ch), B = vert(b, ch), C = vert(c, ch); o.mir ? this.idx.push(A, C, B) : this.idx.push(A, B, C); }
  }
  done() { const g = new T.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); F('position', this.pos, 3); F('normal', this.nor, 3); F('uv', this.uv, 2); F('color', this.col, 3); F('pt', this.pt, 1); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.si, 4)); F('skinWeight', this.sw, 4); g.setIndex(this.idx); g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 2.2); return g; }
}
const wrapS = (x, z, rx, rz) => atan2(x / rx, z / rz) / PI; // -.5…+.5 = ครึ่งหน้า
export function buildBody(q = 1, gk = false) {
  SOL = q > 1.2;
  const G = new Geo(), id = p => p, torso = y => { const w = [], p = (b, v) => v > .002 && w.push([b, v]), a = ss(.98, 1.13, y), b = ss(1.13, 1.32, y), c = ss(1.49, 1.57, y); p(0, 1 - a); p(1, a * (1 - b)); p(2, b * (1 - c)); p(3, c); return w; };
  const u = (a, b, h) => lin(a, b, h * q), jer = nets(jerF, u(-.38, .38, .0112), seg(.83, .0118 * q, 1.46, .0075 * q, 1.58), u(-.18, .17, .0112)), sho = nets(shoF, u(-.25, .25, .0118), u(.572, 1.065, .0122), u(-.17, .16, .0118)), leg = nets(legF, u(-.1, .1, .0098), u(-.88, -.2, .0125), u(-.1, .09, .0098));
  const arm = nets(armF(gk), u(-.085, .06, .0066), seg(-.76, .0062 * q, -.535, .013 * q, .06), u(-.066, .09, .0066)), shoe = nets(shoeF, u(-.06, .066, .0062), u(-.098, .05, .0052), u(-.085, .19, .0074));
  const tp = (x, y) => { const ax = abs(x), dx = ax - D.sh[0], dy = y - D.sh[1]; return [dx * AX + dy * AY, dx * -AY + dy * AX, ax]; };
  G.add(jer, { map: id, pt: PT.JER, snap: (P, i) => { const [t, p] = tp(P[i], P[i + 1]), sx = P[i] < 0 ? -1 : 1; if (p > -.07) { const d = .012 - t; P[i] += AX * d * sx; P[i + 1] += AY * d; } }, chart: (x, y, z, n) => { const [t, p] = tp(x, y); return t > .012 && p > -.088 ? 2 : n >= 0 ? 0 : 1; }, uv: (c, x, y, z) => { if (c === 2) { const [t, p] = tp(x, y); return [R.SL, abs(atan2(z - D.sh[2], p)) / PI, (t + .03) / .26]; } return c ? [R.JB, .5 - wrapS(x, -z - .006, .172, .112) * .95, (1.58 - y) / .74] : [R.JF, .5 + wrapS(x, z + .006, .172, .112) * .95, (1.58 - y) / .74]; }, sh: (x, y) => .86 + .14 * ss(.86, .92, y), w: (x, y) => {
    const s = x < 0 ? 0 : 1, [t, p, ax] = tp(x, y), a = ss(-.055, .075, t) * ss(.1, .17, ax) * ss(-.13, -.055, p), w = torso(y).map(q => [q[0], q[1] * (1 - a)]); if (a > .002) w.push([BN.ua[s], a]); const h = ss(1.0, .85, y) * .36; if (h > .002) { for (const q of w) q[1] *= 1 - h; const l = ss(-.07, .07, x); w.push([11, h * (1 - l)], [15, h * l]); } return w; } });
  G.add(sho, { map: id, pt: PT.SHO, chart: (x, y, z, n) => n >= 0 ? 0 : 1, uv: (c, x, y, z) => c ? [R.SB, .5 - wrapS(x, -z, .165, .11) * .95, (1.06 - y) / .47] : [R.SF, .5 + wrapS(x, z, .165, .11) * .95, (1.06 - y) / .47], sh: (x, y) => .88 + .12 * ss(.62, .68, y), w: (x, y) => { const t = ss(.95, .78, y) * .96, l = ss(-.03, .03, x); return [[0, 1 - t], [11, t * (1 - l)], [15, t * l]]; } });
  for (const s of [0, 1]) {
    const sx = s ? 1 : -1, mir = !s, hx = D.hip[0] * sx, ca = cos(D.ab), sa = sin(D.ab) * sx;
    G.add(leg, { mir, pt: (x, y) => y < -.506 ? PT.SOCK : 0, map: ([x, y, z], n) => n ? [x, y, z] : [x + hx, y + D.hip[1], z], uv: (c, x, y, z) => [R.LEG, abs(atan2(x, z)) / PI, (-.2 - y) / .68], sh: (x, y) => .42 + .58 * ss(-.3, -.37, y), w: (x, y) => { const k = ss(-.385, -.495, y), a = ss(-.81, -.865, y); return [[BN.th[s], 1 - k], [BN.sh[s], k * (1 - a)], [BN.ft[s], k * a]]; } });
    G.add(arm, { mir, pt: gk ? (x, y) => y < -.53 ? PT.GLOVE : PT.JER : 0, map: ([x, y, z], n) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return n ? [X, Y, z] : [X + D.sh[0] * sx, Y + D.sh[1], z + D.sh[2]]; }, uv: (c, x, y, z) => [s ? R.AL : R.AR, abs(atan2(z, x * sx)) / PI, (-.1 - y) / .65], sh: (x, y) => .45 + .55 * ss(-.17, -.24, y), w: (x, y) => { const k = ss(-.235, -.345, y), a = ss(-.52, -.575, y); return [[BN.ua[s], 1 - k], [BN.fa[s], k * (1 - a)], [BN.ha[s], k * a]]; } });
    G.add(shoe, { mir, pt: PT.SHOE, map: ([x, y, z], n) => n ? [x, y, z] : [x + hx, y + D.an, z], uv: (c, x, y, z) => [R.SHOE, abs(atan2(x * sx - .004, -(y + .045))) / PI, (.2 - z) / .29], sh: (x, y, z) => 1 - .35 * ss(.0, .03, y) * ss(.03, .0, hypot(x, z + .01)), w: (x, y, z) => { const t = ss(.07, .115, z); return [[BN.ft[s], 1 - t], [BN.to[s], t]]; } });
  }
  return G.done();
}
export function buildHead(v, q = 1) {
  const G = new Geo(), f = headF(v), F = .0027 * q, C = .0078 * q, hd = nets(f, seg(-.105, C, -.052, F, .052, C, .105), seg(-.15, C, -.016, F, .02, F * .72, .046, F, .125, C, .225), seg(-.125, C, .042, F, .125)), S = PI / 180;
  const w = (x, y) => { const h = ss(-.06, .02, y), c = ss(-.07, -.13, y); return [[2, c], [3, (1 - c) * (1 - h)], [4, h]]; }, map = ([x, y, z], n) => n ? [x, y, z] : [x, y + D.head[1], z];
  G.add(hd, { map, w, sh: (x, y) => .6 + .4 * ss(-.085, -.045, y), chart: (x, y, z) => abs(atan2(x, z + .02)) < 98 * S ? 0 : x < 0 ? 1 : 2, uv: (c, x, y, z) => headUV(c, x, y, z) });
  const [ex, ey, ez, er] = EYE, sp = new T.SphereGeometry(er, q > 1.4 ? 12 : 22, q > 1.4 ? 8 : 16), sm = { p: sp.attributes.position.array, n: sp.attributes.normal.array, i: [...sp.index.array], ao: new Float32Array(sp.attributes.position.count).fill(1) };
  for (const s of [-1, 1]) G.add(sm, { map: ([x, y, z], n) => n ? [x, y, z] : [x + ex * s, y + ey + D.head[1], z + ez], w: () => [[4, 1]], uv: (c, x, y, z) => z > 0 ? [HR.E, .5 + x / er * .49, .5 - y / er * .49] : [HR.E, .02, .5] });
  return G.done();
}
export const headUV = (c, x, y, z) => { const a = atan2(x, z + .02) / PI * 180; if (!c) return [HR.F, .5 + a / 206, (.23 - y) / .375]; const b = c === 1 ? (a > 0 ? a - 360 : a) : (a < 0 ? a + 360 : a); return [HR.B, .5 + (c === 1 ? b + 180 : b - 180) / 180, (.23 - y) / .375]; };

// ---------- ผม: ก้อนทรง + ชั้นเส้นผมบางๆ ซ้อนกัน ----------
const n3 = (x, y, z, f) => sin(x * f) * sin(y * f + 1) * sin(z * f + 2);
export const topH = (x, y, z, side, front = 0) => { const a = angOf(x, z), h = hairY(a); return h + front * (1 - ss(30, 60, a)) + (max(side, h) - h) * ss(40, 66, a); };
export const HAIR = [ // f: รูปทรง, comb: ทิศเส้น, len: ความยาวเส้นฟู, n: ชั้น, side: ข้างไถสูงแค่ไหน
  { n: 'สกินเฮด', comb: [820, 820, 820], len: .0042, side: 0, f: (x, y, z) => max(skull(x, y, z, .0016), topH(x, y, z, 0) - y) },
  { n: 'เปิดข้างปัดหลัง', comb: [900, 900, 60], len: .007, side: .152, f: (x, y, z) => { let d = smin(skull(x, y, z, .006), ell(x, y, z, .004, .194 + z * .12 - z * z * 2.2, 0, .055, .031, .083), .026); d -= .0026 * sin(x * 210 + sin(z * 40) * .8) * ss(.16, .2, y); return smax(d, topH(x, y, z, .152) - y, .004); } },
  { n: 'หยิกฟู', comb: [560, 560, 560], len: .011, side: .142, f: (x, y, z) => smax(skull(x, y, z, .019 + .007 * ss(.17, .21, y)) + .0065 * n3(x, y, z, 135) + .003 * n3(z, x, y, 290), topH(x, y, z, .142, -.004) - y, .006) },
  { n: 'ทูบล็อกหน้าม้าแสก', comb: [190, 70, 900], len: .006, side: .134, f: (x, y, z) => { const a = angOf(x, z), k = abs(x - .012), lo = a < 62 ? .164 - .03 * ss(.004, .045, k) * (1 - ss(48, 62, a)) : max(.134, hairY(a)); let d = skull(x, y, z, .015 + .004 * ss(.02, .07, z)); d -= .0022 * sin(k * 190 + y * 60); d += .008 * Math.exp(-((k / .004) ** 2)) * ss(.0, .06, z); return smax(d, lo - y + .004 * sin(k * 260), .005); } },
  { n: 'มัดจุกคาดผม', comb: [900, 700, 70], len: .003, side: .118, band: 1, f: (x, y, z) => { let d = smax(skull(x, y, z, .0055) - .0015 * sin(x * 260), topH(x, y, z, .118) - y, .004); d = smin(d, smin(ell(x, y, z, 0, .197, -.092, .03, .027, .03), cap(x, y, z, 0, .186, -.06, 0, .194, -.078, .014, .014), .008) + .002 * sin(x * 230 + y * 190), .006); return d; } },
  { n: 'ถักแถว', comb: [700, 700, 700], len: .0022, side: 0, f: (x, y, z) => { const a = atan2(x, y - .1) * 13, r = abs(cos(a)); let d = skull(x, y, z, .0062 * Math.pow(r, .55) - .0008) - .001 * sin(z * 420) * r; d = smax(d, topH(x, y, z, 0) - y, .003); for (const s of [-1, 0, 1]) d = min(d, cap(x, y, z, s * .022, .05, -.096, s * .026, -.012, -.085, .0065, .0045) + .0009 * sin(y * 420)); return d; } },
  { n: 'ฮอว์กฟอก', comb: [800, 110, 760], len: .01, side: .166, f: (x, y, z) => { let d = smin(skull(x, y, z, .003), ell(x, y, z, 0, .192, -.004, .033, .042, .094), .012); d -= .004 * sin(z * 150 + x * 70) * ss(.18, .22, y); return smax(d, topH(x, y, z, .166) - y, .004); } },
  { n: 'แสกข้างเรียบ', comb: [70, 760, 900], len: .004, side: .136, f: (x, y, z) => { let d = smin(skull(x, y, z, .0075), ell(x, y, z, -.012, .188 + x * -.12, .008, .062, .03, .088), .02); d += .006 * Math.exp(-(((x - .036) / .003) ** 2)) * ss(-.05, .02, z); d -= .0016 * sin(z * 240 + x * 50); return smax(d, topH(x, y, z, .136) - y, .004); } }
];
export function buildHair(st, q = 1, layers = 9) {
  const s = HAIR[st], h = .0062 * q, m = nets(s.f, lin(-.12, .12, h), lin(-.03, .26, h), lin(-.145, .125, h)), n = m.p.length / 3, pos = [], nor = [], col = [], sh = [], b0 = [], ed = [], idx = [], eg = []; for (let v = 0; v < n; v++) { const x = m.p[v * 3], y = m.p[v * 3 + 1], z = m.p[v * 3 + 2]; eg.push(st === 3 ? 1 : cl((y - topH(x, y, z, s.side)) / .009)); }
  for (let l = 0; l < layers; l++) { const k = l / max(1, layers - 1), o = pos.length / 3; for (let v = 0; v < n; v++) { const a = v * 3, e = s.len * k * (.25 + .75 * eg[v]); pos.push(m.p[a] + m.n[a] * e, m.p[a + 1] + m.n[a + 1] * e, m.p[a + 2] + m.n[a + 2] * e); nor.push(m.n[a], m.n[a + 1], m.n[a + 2]); col.push(m.ao[v], m.ao[v], m.ao[v]); sh.push(k); ed.push(eg[v]); b0.push(m.p[a], m.p[a + 1], m.p[a + 2]); } for (const i of m.i) idx.push(i + o); }
  if (s.band) { const bd = nets((x, y, z) => { const p = y - .152 - z * .2; return smax(abs(skull(x, y, z, .0075)) - .0028, abs(p) - .0085, .003); }, lin(-.1, .1, min(h, .0075) * .75), lin(.1, .2, min(h, .0075) * .35), lin(-.13, .11, min(h, .0075) * .75)), o = pos.length / 3; pos.push(...bd.p); nor.push(...bd.n); b0.push(...bd.p); for (const a of bd.ao) { col.push(a, a, a); sh.push(-1); ed.push(1); } for (const i of bd.i) idx.push(i + o); }
  const g = new T.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('color', col, 3); F('sh', sh, 1); F('ed', ed, 1); F('b0', b0, 3); g.setIndex(idx); return g;
}
export function makeSkeleton() {
  const b = []; for (let i = 0; i < 19; i++) b.push(new T.Bone()); const P = (i, x, y, z, par) => { b[i].position.set(x, y, z); if (par !== undefined) b[par].add(b[i]); };
  P(0, 0, D.hipY, 0); P(1, 0, D.spine[1] - D.hipY, D.spine[2], 0); P(2, 0, D.chest[1] - D.spine[1], D.chest[2] - D.spine[2], 1); P(3, 0, D.neck[1] - D.chest[1], D.neck[2] - D.chest[2], 2); P(4, 0, D.head[1] - D.neck[1], D.head[2] - D.neck[2], 3);
  for (const s of [0, 1]) { const sx = s ? 1 : -1; P(BN.ua[s], D.sh[0] * sx, D.sh[1] - D.chest[1], D.sh[2] - D.chest[2], 2); b[BN.ua[s]].rotation.z = D.ab * sx; P(BN.fa[s], 0, -D.ua, 0, BN.ua[s]); P(BN.ha[s], 0, -D.fa, 0, BN.fa[s]); P(BN.th[s], D.hip[0] * sx, D.hip[1] - D.hipY, 0, 0); P(BN.sh[s], 0, -D.th, 0, BN.th[s]); P(BN.ft[s], 0, -D.sn, 0, BN.sh[s]); P(BN.to[s], 0, -.06, .1, BN.ft[s]); }
  return b;
}
