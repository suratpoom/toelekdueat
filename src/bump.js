// แผนที่ความนูน (ตะเข็บ รอยยับผ้า รูขุมขน) คิดเป็นตัวเลขล้วน ๆ จึงให้ worker คิดแทนได้ ไม่กวนเธรดที่วาดภาพ
import { R, HAIR, hairY } from './body.js';
const { min, max, abs, hypot, sin, cos, atan2, exp, PI } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lp = (a, b, t) => a + (b - a) * t;
function rng(s) { return () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }
const HT = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) HT[i] = r(); }
export const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => HT[(a & 255) + ((b & 255) << 8)]; return lp(lp(h(xi, yi), h(xi + 1, yi), u), lp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
export const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 7, y * 2.1 + 3) * .3 + vn(x * 4.3 + 1, y * 4.3 + 9) * .15;
function normalPx(H, n, px) { // H: ความสูง (เมตร), px: ขนาดจุดภาพ (เมตร)
  const d = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) { const u = (y ? y - 1 : y) * n, w = (y < n - 1 ? y + 1 : y) * n, m = y * n; for (let x = 0; x < n; x++) { const l = x ? x - 1 : x, r = x < n - 1 ? x + 1 : x, a = (H[m + l] - H[m + r]) / (2 * px), b = (H[w + x] - H[u + x]) / (2 * px), k = 1 / hypot(a, b, 1), i = (m + x) * 4; d[i] = (a * k * .5 + .5) * 255; d[i + 1] = (b * k * .5 + .5) * 255; d[i + 2] = (k * .5 + .5) * 255; d[i + 3] = 255; } } return d;
}
const ridge = v => { const q = 1 - abs(v * 2 - 1); return q * q * (3 - 2 * q); };
export function bodyBump(gk, res = 1024) {
  const n = res, H = new Float32Array(n * n), s = 1024 / n, each = (r, f) => { for (let y = r[1] / s | 0; y < (r[1] + r[3]) / s; y++) for (let x = r[0] / s | 0; x < (r[0] + r[2]) / s; x++) H[y * n + x] = f((x * s - r[0]) / r[2], (y * s - r[1]) / r[3]); }, gs = (x, w) => exp(-((x / w) ** 2));
  const drape = (a, y, sd) => { const m = a < 0 ? -1 : 1, w = fbm(a * 14 + sd, y * 9 + sd) * 3, p = a * .82 + m * y * .57, q = -m * a * .57 + y * .82; return ridge(fbm(p * 30 + sd + w * .35, q * 9 + 4)) * .6 + ridge(vn(a * 9 + sd + w * .5, y * 34 + w)) * .4; };
  for (const [r, b] of [[R.JF, 0], [R.JB, 1]]) each(r, (u, v) => { const a = (u - .5) * .48, y = 1.58 - v * .74, k = .0011 + .0042 * ss(1.24, 1.0, y) + .0028 * ss(.1, .2, abs(a)) * ss(1.44, 1.3, y); let h = drape(a, y, b * 9 + 3) * k; h -= .0012 * gs(abs(a) - .226, .0022) + .0009 * gs(y - .88, .0016); const cy = (b ? 1.525 : 1.497) + .012; h += .0007 * ss(cy - .001, cy + .001, y) + (y > cy ? .0004 * sin(a * 2600) : 0); h -= .0008 * gs(y - (1.468 + .06 * ss(.16, .07, abs(a))), .0014) * ss(.06, .08, abs(a)); return h; });
  each(R.SL, (u, v) => { const t = v * .26 - .03, a = u * .21; let h = ridge(fbm(a * 22 + t * 26 + 5, t * 24 - a * 9)) * .0032 * (.5 + u); h -= .001 * gs(t - .185, .0016) + .0016 * gs(t - .016, .0022); return h + .0005 * ss(.169, .171, t); });
  for (const [r, b] of [[R.SF, 0], [R.SB, 1]]) each(r, (u, v) => { const a = (u - .5) * .463, y = 1.06 - v * .47, f = drape(a * 1.1, y * .8, b * 5 + 21), rad = ridge(fbm((atan2(abs(a) - .01, .93 - y) * 4.2) + b * 3, hypot(a, y - .93) * 12)); return f * .0034 + rad * .0042 * gs(hypot(a, y - .85), .13) - .0016 * gs(a, .002) * ss(.7, .74, y) - .001 * gs(y - .632, .0016); });
  each(R.LEG, (u, v) => { const y = -.2 - v * .68; if (y > -.506) return fbm(u * 60, v * 90) * .0005 + .0009 * gs(u - .1, .02) * gs(y + .44, .03); return .00055 * sin(u * 256 / 5 * TAU) + .0006 * gs(y + .53, .006) + fbm(u * 8, y * 60) * .0022 * ss(-.7, -.84, y); });
  for (const r of [R.AR, R.AL]) each(r, (u, v) => { const y = -.1 - v * .65; if (gk) return y > -.53 ? ridge(fbm(u * 6 + y * 18, y * 34)) * .0036 : .0012 * ridge(vn(u * 9, y * 90)) + .001 * gs(y + .572, .003); const vein = (c, w) => gs(u - c - .06 * sin(y * 30 + c * 9) - .03 * sin(y * 77), w); return fbm(u * 40, v * 150) * .0004 + (vein(.34, .03) + vein(.62, .026) * .8) * .0009 * ss(-.31, -.36, y) * ss(-.62, -.58, y) + .0008 * gs(y + .632, .003) * ss(.45, .3, u); });
  each(R.SHOE, (u, v) => { const z = .2 - v * .29; let h = 0; h += .0012 * ss(.365, .375, u); h -= .0009 * gs(z - .105, .0014) * ss(.37, .4, u); if (u > .82 && z > .034 && z < .094) h += .0022 * max(0, cos((z - .038) / .0115 * TAU)); h += .0005 * ss(.0, .003, .012 - abs((u - .36) * .1 - (.03 - z))); return h + vn(u * 90, v * 200) * .0002; });
  return normalPx(H, n, .00122 * s);
}
export function headBump(res = 512) {
  const n = res, H = new Float32Array(n * n), K = 1024 / n, gs = (x, w) => exp(-((x / w) ** 2));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * K, Y = y * K; if (Y >= 720) { H[y * n + x] = vn(X * .22, Y * .22) * .00016; continue; } const a = (X / 1024 - .5) * 206, q = abs(a), yy = .23 - Y / 720 * .375; let h = (vn(X * .26, Y * .26) + vn(X * .13 + 9, Y * .13) * .8) * .00013 * (q < 60 ? 1 : .6);
    h -= .0011 * gs(q - lp(12.5, 20, cl((.059 - yy) / .032)), 1.5) * ss(.022, .032, yy) * ss(.062, .054, yy); const lip = hypot(q / 15, (yy - .0325) / .0095); if (lip < 1) h += .00022 * sin(a * 5.2) * (1 - lip); h -= .0006 * gs(yy - (.1062 + .002 * (1 - ((q - 22) / 11) ** 2)), .0011) * gs(q - 22, 9); for (const l of [.137, .147, .157]) h -= .00012 * gs(yy - l - .0012 * sin(a * .2 + l * 90), .0011) * ss(30, 14, q); h -= .0004 * gs(q - 4 - (yy - .118) * 90, .8) * gs(yy - .121, .006); h += .0005 * gs(yy - (.1118 + .0092 * sin(cl((q - 6) / 34 * 1.12) * PI * .62)), .003) * ss(5, 9, q) * ss(44, 36, q) * (.5 + vn(X * .5, Y * .5)); H[y * n + x] = h; }
  return normalPx(H, n, .00036 * K);
}

// ---------- สีผิวหน้าทีละจุด ----------
export const BEARD = [ // ความหนาแน่นเครา ณ มุม a (องศา) สูง y
  () => 0,
  (a, y) => full(a, y) * .5, (a, y) => full(a, y), (a, y) => full(a, y) * (1 - ss(17, 24, a)), (a, y) => full(a, y) * ss(.036, .04, y) * (1 - ss(17, 21, a)), (a, y) => full(a, y) * (.35 + .65 * (1 - ss(18, 30, a)))
];
const full = (a, y) => { const hi = a < 13 ? .0505 : lp(.046, .094, ss(12, 78, a) * .55 + cl((a - 12) / 66) * .45), lo = lp(-.03, .032, cl(a / 80) ** 1.6), lip = a < 17 ? 1 - ss(1.25, .92, hypot(a / 15.5, (y - .0325) / .0125)) : 1, chin = 1 - .75 * exp(-(((a - 11) / 4) ** 2) - ((y - .02) / .006) ** 2); return ss(hi + .002, hi - .006, y) * ss(lo - .008, lo + .006, y) * (1 - ss(80, 88, a)) * lip * chin; };
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export function facePx(L, n) {
  const D8 = new Uint8ClampedArray(n * n * 4), S = rgb(L.skin), Hc = rgb(L.hairC), Bc = L.beardC ? rgb(L.beardC) : Hc.map(q => q * .8), dark = 1 - ss(70, 150, S[0] * .3 + S[1] * .59 + S[2] * .11), B = BEARD[L.beard | 0], sd = L.seed * 31, st = HAIR[L.hair], fadeH = st.side ? st.side : .2, sideK = L.fade ?? 1;
  const at = (a, y, o) => { // สีผิว ณ มุม a (ติดเครื่องหมาย) สูง y
    const q = abs(a), x = a * .0014, e = (ca, cy, ra, ry) => exp(-(((q - ca) / ra) ** 2) - ((y - cy) / ry) ** 2); let [r, gg, b] = S; const N = fbm(a * .16 + sd, y * 190) - .5, M = vn(a * 1.3 + sd, y * 1500) - .5, k = 1 + N * .11 + M * .05; r *= k; gg *= k; b *= k; void x;
    const red = (e(33, .066, 15, .02) * .5 + e(0, .062, 7, .011) * .55 + e(88, .09, 12, .03) * .55 + e(0, .004, 14, .014) * .25) * (1 - dark * .55); r += 14 * red; gg -= 17 * red; b -= 15 * red;
    const yl = ss(.115, .15, y) * .5; r += 3 * yl; gg += 3 * yl; b -= 5 * yl; const eye = e(21, .0975, 9.5, .0105) * .3 + e(24, .0835, 7, .0045) * .16; r *= 1 - eye * .55; gg *= 1 - eye * .8; b *= 1 - eye * .72;
    const jaw = ss(-.004, -.04, y); r *= 1 - .13 * jaw; gg *= 1 - .16 * jaw; b *= 1 - .16 * jaw; const smile = exp(-(((q - lp(12.5, 19, cl((.058 - y) / .03))) / 1.5) ** 2)) * ss(.024, .032, y) * ss(.06, .054, y) * .16; r *= 1 - smile * .7; gg *= 1 - smile; b *= 1 - smile;
    let d = B(q, y) * (.52 + .5 * vn(a * 2.4, y * 1700)) * .82; const sv = L.beard ? 0 : full(q, y) * .1 * (1 - dark); r = lp(r, 92, sv); gg = lp(gg, 88, sv); b = lp(b, 92, sv); r = lp(r, Bc[0], d); gg = lp(gg, Bc[1], d); b = lp(b, Bc[2], d);
    const hy = hairY(q), hf = q < 45 ? ss(hy - .001, hy + .007, y + (vn(a * 1.6, 3) - .5) * .004) * .92 : ss(hy - .001, lp(hy + .004, max(hy + .012, fadeH + .004), sideK), y + (vn(a * 1.3, 5) - .5) * .003) * .94; const hd = cl(hf ** .8 * (.72 + .5 * vn(a * 2.6 + 9, y * 1900))); r = lp(r, Hc[0] * .82, hd); gg = lp(gg, Hc[1] * .82, hd); b = lp(b, Hc[2] * .82, hd);
    D8[o] = r; D8[o + 1] = gg; D8[o + 2] = b; D8[o + 3] = 255;
  };
  const K = n / 1024; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / K, Y = y / K, o = (y * n + x) * 4; if (Y < 720) at((X / 1024 - .5) * 206, .23 - Y / 720 * .375, o); else { const u = X / 816; at(180 - abs(u - .5) * 180, .23 - (Y - 720) / 304 * .375, o); } }
  return D8;
}
