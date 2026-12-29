// ของให้เลือก: ชุดแข่ง สนาม ลูกบอล (เป็นเรื่องภาพล้วน ไม่มีผลกับความเร็วหรือความได้เปรียบ)
// g = กลุ่มสี ใช้กันไม่ให้สองทีมใส่สีชนกัน · c/ci = สีป้ายคะแนนกับสีตัวเลข · m = สีลูกศรเหนือหัว
export const KITS = [
  { id: 'r', n: 'ไฟแดง', g: 'red', c: '#e8432a', ci: '#ffffff', a: '#e2321f', a2: '#8c0d18', hot: '#ffb02e', shorts: '#a3111b', shorts2: '#6d0a14', b: '#ffc24a', side: '#4a0810', yoke: '#b3121d', collar: '#4a0810', ink: '#fff7ea', inkD: '#ffdf9a', line: '#4a0810', crest: '#7d0c18', sock: '#d92a1c', sockB: '#ffc24a', pat: 0 },
  { id: 'w', n: 'ฟ้าขาว', g: 'white', c: '#eaf1f7', ci: '#2450d8', m: '#3d6bff', a: '#f4f7fb', a2: '#c9dcf7', hot: '#2f6bff', shorts: '#1b3fb4', shorts2: '#10246e', b: '#2f6bff', side: '#14296f', yoke: '#e3ecfa', collar: '#14296f', ink: '#1a3aa8', ink2: '#ffffff', inkD: '#0f2064', line: '#ffffff', crest: '#f7f9ff', sock: '#f4f7fb', sockB: '#2f6bff', pat: 1 },
  { id: 'k', n: 'มังกรทอง', g: 'dark', c: '#1b1a20', ci: '#f1cf7a', m: '#e0b04a', a: '#1b1a20', a2: '#060507', hot: '#e0b04a', shorts: '#141318', shorts2: '#050506', b: '#e0b04a', side: '#2c2310', yoke: '#242229', collar: '#2c2310', ink: '#f6d98c', inkD: '#c4902f', line: '#08070a', crest: '#1b1a20', sock: '#16151a', sockB: '#e0b04a', pat: 3 },
  { id: 'o', n: 'เสือส้ม', g: 'orange', c: '#ff8a1c', ci: '#241007', a: '#ff8e1f', a2: '#ea5f0a', hot: '#2a1206', shorts: '#211a1a', shorts2: '#0e0b0c', b: '#fff1dc', side: '#241510', yoke: '#ff9f3d', collar: '#241510', ink: '#fffaf2', inkD: '#ffe9cb', line: '#2a1206', crest: '#241510', sock: '#ff8a1c', sockB: '#241510', pat: 4 },
  { id: 'g', n: 'มรกต', g: 'green', c: '#0f9d62', ci: '#ffffff', a: '#12a869', a2: '#065138', hot: '#c9ffe2', shorts: '#f3fbf6', shorts2: '#cfe9dc', b: '#f4fff9', side: '#053826', sideS: '#0f9d62', yoke: '#0c8554', collar: '#053826', ink: '#ffffff', inkD: '#d6ffe8', ink2: '#0a6b44', line: '#04301f', crest: '#06422c', sock: '#0f9d62', sockB: '#f4fff9', pat: 5 },
  { id: 'p', n: 'สายฟ้าม่วง', g: 'purple', c: '#6f2fe0', ci: '#ffffff', a: '#7331e6', a2: '#2c0e70', hot: '#ff6ad5', shorts: '#2d1070', shorts2: '#15063a', b: '#ff6ad5', side: '#1c0849', yoke: '#5a22bf', collar: '#1c0849', ink: '#ffffff', inkD: '#ffd3f4', line: '#1c0849', crest: '#1c0849', sock: '#6a2bd9', sockB: '#ff6ad5', pat: 6 },
  { id: 'y', n: 'ดาวเรือง', g: 'yellow', c: '#ffd326', ci: '#0b4d2f', a: '#ffd726', a2: '#ffb30a', hot: '#0a8f4e', shorts: '#0d7443', shorts2: '#054226', b: '#0d8a4d', side: '#0b6b3c', yoke: '#ffe35a', collar: '#0b6b3c', ink: '#0b5c35', inkD: '#06391f', ink2: '#ffe35a', line: '#fff6c8', crest: '#0b6b3c', sock: '#ffd726', sockB: '#0b6b3c', pat: 7 },
  { id: 's', n: 'ซากุระ', g: 'pink', c: '#ff7fb2', ci: '#14213d', a: '#ff8dbb', a2: '#ff5c9b', hot: '#ffffff', shorts: '#ffffff', shorts2: '#ffdbe8', b: '#14213d', side: '#14213d', yoke: '#ffa2c8', collar: '#14213d', ink: '#14213d', inkD: '#0a1226', ink2: '#14213d', line: '#ffeef5', crest: '#14213d', sock: '#ff7fb2', sockB: '#14213d', pat: 8 },
  { id: 'n', n: 'คลื่นดึก', g: 'dark', c: '#14265c', ci: '#5fe9ff', m: '#2fe0ff', a: '#162a63', a2: '#081029', hot: '#2fe0ff', shorts: '#0e1b42', shorts2: '#050a1c', b: '#2fe0ff', side: '#0a1533', yoke: '#1d3679', collar: '#0a1533', ink: '#f3fdff', inkD: '#9ff2ff', line: '#050a1c', crest: '#0a1533', sock: '#14265c', sockB: '#2fe0ff', pat: 9 }];
export const GKK = [
  { id: 'gy', gk: 1, g: 'yellow', a: '#d8f03a', a2: '#4f8a1c', hot: '#ffffff', shorts: '#20242b', shorts2: '#121419', b: '#d8f03a', side: '#1b1f26', yoke: '#1f242c', collar: '#1b1f26', ink: '#14181d', ink2: '#d8f03a', line: '#e9ff62', crest: '#1b1f26', sock: '#20242b', sockB: '#d8f03a', pat: 2 },
  { id: 'go', gk: 1, g: 'orange', a: '#ff8a1f', a2: '#a3330a', hot: '#ffe08a', shorts: '#1c1a22', shorts2: '#100f14', b: '#ffb45e', side: '#1c1a22', yoke: '#2a2028', collar: '#1c1a22', ink: '#17131a', ink2: '#ffb45e', line: '#ffc98a', crest: '#1c1a22', sock: '#ff8a1f', sockB: '#1c1a22', pat: 2 },
  { id: 'gc', gk: 1, g: 'teal', a: '#25d6c6', a2: '#0b6f7d', hot: '#ffffff', shorts: '#14242c', shorts2: '#0a1419', b: '#7af5ea', side: '#10222a', yoke: '#143038', collar: '#10222a', ink: '#08191e', ink2: '#7af5ea', line: '#b9fff7', crest: '#10222a', sock: '#25d6c6', sockB: '#10222a', pat: 2 },
  { id: 'gs', gk: 1, g: 'grey', a: '#b4bcc9', a2: '#596476', hot: '#ffffff', shorts: '#2a303a', shorts2: '#171b22', b: '#e6ebf2', side: '#222832', yoke: '#2d343f', collar: '#222832', ink: '#12161c', ink2: '#e6ebf2', line: '#f3f6fa', crest: '#222832', sock: '#b4bcc9', sockB: '#222832', pat: 2 }];
const at = (L, i) => L[Number.isInteger(i) && i >= 0 && i < L.length ? i : 0]; // ค่าที่เพื่อนส่งมาอาจเพี้ยน
export const clash = (a, b) => at(KITS, a).g === at(KITS, b).g;
export function kitsOf(cfg) { // ชุดผู้เล่น 2 ทีม + ชุดโกลที่สีไม่ชนใคร
  const q = cfg.kit || [0, 1], a = at(KITS, q[0]); let b = at(KITS, q[1]); if (a.g === b.g) b = KITS.find(k => k.g !== a.g); const gk = GKK.filter(k => k.g !== a.g && k.g !== b.g); return { f: [a, b], g: gk.slice(0, 2) };
}
// เปลี่ยนชุดทีม t เป็น i ถ้าสีชนอีกทีม อีกทีมจะสลับไปใส่ชุดเดิมของเราแทน
export function pickKit(kit, t, i) { const o = [...kit], n = [...kit]; if (!KITS[i]) return o; n[t] = i; if (clash(i, n[1 - t])) n[1 - t] = !clash(i, o[t]) ? o[t] : KITS.findIndex(k => k.g !== KITS[i].g); return n; }

// ---------- สนาม ----------
// play/out/key/mid = สีพื้น · refl = ความเงา · sky = กลางแจ้ง · rows = ชั้นอัฒจันทร์
export const VENUES = [
  { id: 'wood', n: 'ไม้ในร่ม', base: 'wood', out: ['#5c1522', .93], key: ['#d6402a', .86], mid: ['#d6402a', .86], line: '#fbf6ee', ink: 'rgba(251,246,238,.95)', wear: 130, refl: 1, rough: .42, tint: '#d8d0c8',
    bg: '#1a080d', fog: ['#2a0f17', 34, 80], sub: '#1c090e', step: '#3a141d', wall: '#2c0f17', steel: '#4a2a30', rows: 8, led: ['#12060a', '#e8432a', '#f3ece4'], crowd: ['#8c1c2b', '#3a3f4a', '#d8a24a', '#f0f0f0'],
    key2: ['#fff1dd', 2.15], rim: ['#bcd3ff', 1.25], rim2: ['#ffb79a', .7], hemi: ['#ffeeda', '#a2653a', .62], env: ['#241016', '#8a5a34', [17, 16, 14.6], [2.4, .7, .45]] },
  { id: 'blue', n: 'อารีน่าฟ้า', base: 'pvc', play: '#1f66d8', out: ['#0a1d4d', 1], key: ['#12a5dc', .92], mid: ['#12a5dc', .92], line: '#ffffff', ink: 'rgba(255,255,255,.95)', wear: 40, refl: .8, rough: .36, tint: '#d4d8de',
    bg: '#060c1c', fog: ['#0c1a38', 36, 84], sub: '#081127', step: '#152448', wall: '#0c1836', steel: '#33476e', rows: 8, led: ['#050b1d', '#19b5ee', '#eaf6ff'], crowd: ['#1f66d8', '#dfe6ee', '#19b5ee', '#3a3f4a'],
    key2: ['#f3f8ff', 2.2], rim: ['#a9ccff', 1.3], rim2: ['#8fe3ff', .65], hemi: ['#e4f0ff', '#2f64b8', .62], env: ['#0d1a36', '#1f5cc0', [15.5, 16.4, 17.4], [.35, 1.3, 2.4]] },
  { id: 'turf', n: 'หญ้าเทียม', base: 'turf', play: '#3c9434', out: ['#1f5a26', .82], key: ['#ffffff', 0], mid: ['#ffffff', 0], line: '#f7fcf3', ink: 'rgba(247,252,243,.62)', wear: 0, refl: 0, rough: .95, tint: '#e2e6dc', soft: 1,
    bg: '#0a1630', fog: ['#13233f', 44, 110], sub: '#152417', step: '#39424c', sky: 'field', steel: '#7c8794', fence: '#cfd8df', rows: 4, led: ['#08130d', '#f5c02c', '#f4fbef', '#10210f'], crowd: ['#2f8f3a', '#f0f0f0', '#d8a24a', '#3a3f4a', '#2450d8'],
    key2: ['#f6f9ff', 2.3], rim: ['#9cc0ff', 1.4], rim2: ['#ffe2b0', .6], hemi: ['#cfe0ff', '#3f7a35', .66], env: ['#101c33', '#2d6b2a', [16, 16.6, 17], [.5, .8, 1.3]] },
  { id: 'street', n: 'ใต้ทางด่วน', base: 'conc', play: '#17897f', out: ['#17897f', 0], key: ['#f0842a', .9], mid: ['#f2c33a', .92], line: '#f8f4ea', ink: 'rgba(20,28,30,.9)', wear: 90, refl: .3, rough: .7, tint: '#dcd8d2',
    bg: '#120d16', fog: ['#2a1f2c', 40, 104], sub: '#3a3736', step: '#54504f', sky: 'city', deck: 1, steel: '#6a625c', fence: '#b9bec4', rows: 3, led: ['#141014', '#f0842a', '#fbf3e4'], crowd: ['#f0842a', '#17897f', '#f0f0f0', '#3a3f4a', '#b8301f'],
    key2: ['#ffe9c9', 2.15], rim: ['#9fb6ff', 1.2], rim2: ['#ff9d5c', .95], hemi: ['#ffe3bd', '#5b5a56', .6], env: ['#2a2024', '#4d6a66', [17, 14.6, 10.6], [2.6, 1.1, .35]] },
  { id: 'neon', n: 'นีออน', base: 'neon', play: '#0c0d1c', out: ['#050510', .9], key: ['#ff2fa0', .2], mid: ['#22e3ff', .16], line: '#22e3ff', line2: '#ff3fb0', ink: 'rgba(255,255,255,.92)', wear: 0, refl: 1.4, rough: .28, tint: '#dcdce6', glow: 1.25,
    bg: '#05040d', fog: ['#0d0820', 34, 82], sub: '#07060f', step: '#1a1433', wall: '#0c0820', steel: '#3c2d6b', rows: 7, led: ['#07050f', '#ff2fa0', '#8ff3ff'], crowd: ['#5b2fd0', '#22b8d6', '#d62f8c', '#26233d'],
    key2: ['#eef0ff', 2.05], rim: ['#48dcff', 2.1], rim2: ['#ff4fb4', 1.9], hemi: ['#d9d4ff', '#2b2358', .56], env: ['#0e0a22', '#120f28', [14.6, 14.8, 16.8], [2.6, .4, 1.9]] },
  { id: 'roof', n: 'ดาดฟ้ายามเย็น', base: 'acry', play: '#7f6bb4', out: ['#3b3569', 1], key: ['#f4a35a', .95], mid: ['#f4a35a', .95], line: '#fffaf2', ink: 'rgba(255,250,242,.95)', wear: 60, refl: .22, rough: .62, tint: '#ded6d2',
    bg: '#3d2b5e', fog: ['#8a5068', 46, 130], sub: '#4a4353', step: '#5b4a68', sky: 'dusk', steel: '#7b6d80', fence: '#e4d9dc', rows: 3, led: ['#1d1430', '#ff7d4d', '#fff1e2'], crowd: ['#ff7d4d', '#f0f0f0', '#5b4a9c', '#d8a24a', '#3a3f4a'],
    key2: ['#ffd9ae', 2.35], rim: ['#ff9a72', 1.7], rim2: ['#a79cff', .9], hemi: ['#ffd6c4', '#6a5a94', .74], env: ['#6b4468', '#6e5f9c', [15.6, 12.6, 9.6], [2.8, 1.2, .7]] },
  // 3 ด่านนี้ของรอบสนามปั้นใน places.js · pad = คอร์ตเป็นแผ่นวางบนพื้น gnd · scr = จอ [เยื้องข้าง, ห่างป้าย, สูง, ขนาด, อยู่หลังประตู] · ads = ข้อความป้าย · far = รัศมีฟ้า
  { id: 'fair', n: 'งานวัด', base: 'fair', place: 'fair', gnd: 'dirt', pad: 2.6, play: '#24368c', out: ['#6d173b', 1], key: ['#d9780c', .95], mid: ['#bb2560', .94], line: '#fffaf0', ink: 'rgba(255,250,240,.95)', wear: 50, refl: 0, rough: .62, tint: '#d8d4d6',
    bg: '#05021a', fog: ['#2a1636', 44, 120], sub: '#4a382c', sky: 'fair', still: 1, steel: '#b99561', fence: '#d9cfc4', rows: 0, scr: [7.4, 8.4, 6.6, .92], ads: ['งานวัดประจำปี', 'ปาโป่งแลกตุ๊กตา', 'ฟุตซอลโต๊ะเล็ก', 'ชิงช้าสวรรค์', 'รำวงคืนนี้'], led: ['#3a0d22', '#f2b21c', '#fff4dc', '#5a1020'], crowd: ['#f2b21c', '#f0f0f0', '#159a5a', '#e8458c', '#2456c8', '#3a3f4a'],
    key2: ['#ffeccd', 2.1], rim: ['#b9a2ff', 1.35], rim2: ['#ffa45c', 1.15], hemi: ['#ffe0c4', '#6a4a3c', .62], env: ['#2c1838', '#6a4636', [16.8, 14.4, 11], [2.6, 1.1, .8]] },
  { id: 'stadium', n: 'สนามบอล', base: 'pitch', place: 'bowl', gnd: 'grass', pad: .4, far: 74, out: ['#0f2f70', .96], key: ['#123f93', .93], mid: ['#123f93', .93], line: '#ffffff', ink: 'rgba(255,255,255,.95)', wear: 60, refl: 0, rough: .6, tint: '#c2beb6',
    bg: '#000a2e', fog: ['#1b3a6b', 60, 190], sub: '#2c6a2a', sky: 'bowl', steel: '#8d9bb0', rows: 0, scr: [0, 16.6, 8.9, 1.5, 1], led: ['#08142e', '#f5c02c', '#f3f8ff', '#0a1a3a'], crowd: ['#f0f0f0', '#2450d8', '#d8a24a', '#c8352b', '#3a3f4a', '#f5c02c'],
    key2: ['#f8fbff', 2.4], rim: ['#b4d2ff', 1.5], rim2: ['#ffe9c4', .7], hemi: ['#dbe9ff', '#4c7a3c', .7], env: ['#142a52', '#4a7a34', [17, 17.4, 18], [.7, .9, 1.4]] },
  { id: 'aobt', n: 'สนาม อบต.', base: 'conc', place: 'aobt', gnd: 'lawn', day: 1, old: 1, play: '#1f7a49', out: ['#9c3d25', .88], key: ['#1d569e', .9], mid: ['#1d569e', .9], line: '#fbfaf2', ink: 'rgba(251,250,242,.92)', wear: 90, refl: 0, rough: .82, tint: '#b4b0a6', soft: 1,
    bg: '#4d9ed4', fog: ['#c4dfee', 60, 190], sub: '#8b9a55', sky: 'day', steel: '#7f8f9c', fence: '#e6ebee', rows: 0, scr: [8.2, 7, 4.3, .62], ledK: .92, still: 1, ads: ['กีฬาต้านยาเสพติด', 'ฟุตซอลหมู่บ้าน', 'ออกกำลังกายทุกวัน', 'รวมพลังชุมชน', 'น้ำใจนักกีฬา'], led: ['#f4f1e6', '#1c5fb0', '#b3261e', '#ffffff'], crowd: ['#f2c12e', '#f0f0f0', '#2f8f5b', '#e07a9a', '#2d6cb4', '#e8812c', '#8a5aa8'],
    key2: ['#fff2d8', 2.6], rim: ['#d3e6ff', 1.3], rim2: ['#fff0d2', .7], hemi: ['#e2f1ff', '#8d9272', .98], env: ['#9cc6e4', '#7f8d68', [15.4, 15, 14], [1.3, 1.5, 1.7]] }];
export const venueOf = cfg => at(VENUES, cfg.court);

// ---------- ลูกบอล ----------
const { sin, cos, PI, abs, hypot, atan2, max, min } = Math, F = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-F, F]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
const IC = V.map(v => { const l = hypot(...v); return v.map(q => q / l); }), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const TAN = IC.map(n => { let t = crs(n, abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0]); const l = hypot(...t); t = t.map(q => q / l); return [t, crs(n, t)]; }); // แกนสัมผัสของแต่ละจุดยอด ไว้วาดดาว
const RING = IC.map((n, i) => [n, i]).filter(([n]) => n[1] > .01 || abs(n[1]) < .01 && n[0] > 0).map(([, i]) => i), hs = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return s - Math.floor(s); };
const HT = new Float32Array(32768); for (let i = 0, r = 7; i < 32768; i++) HT[i] = (r = (r * 16807 + 11) % 2147483647) / 2147483647; // ตารางสุ่ม 32³ เร็วกว่าคิด sin ทุกจุดหลายเท่า
const sm = t => t * t * (3 - 2 * t), n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), a = i & 31, a1 = i + 1 & 31, b = (j & 31) << 5, b1 = (j + 1 & 31) << 5, c = (k & 31) << 10, c1 = (k + 1 & 31) << 10, p = HT[a | b | c], q = HT[a | b1 | c], r = HT[a | b | c1], s = HT[a | b1 | c1], e = p + (HT[a1 | b | c] - p) * u, f = q + (HT[a1 | b1 | c] - q) * u, g = r + (HT[a1 | b | c1] - r) * u, h = s + (HT[a1 | b1 | c1] - s) * u, m = e + (f - e) * v, n = g + (h - g) * v; return m + (n - m) * w; };
const nz = (d, k, o = 0) => n3(d[0] * k + 9 + o, d[1] * k + 9, d[2] * k + 9) * .65 + n3(d[0] * k * 2.2 + 31, d[1] * k * 2.2 + 17 + o, d[2] * k * 2.2 + 5) * .35, mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], st = (a, b, x) => sm(min(1, max(0, (x - a) / (b - a))));
const near = d => { let a = -1, b = -1, i = 0; for (let k = 0; k < 12; k++) { const q = dot(d, IC[k]); if (q > a) { b = a; a = q; i = k; } else if (q > b) b = q; } return [a, b, i]; };
const panel = (d, P, W, S) => { const [a, b, i] = near(d); return a > .938 ? P(i) : a - b < .012 || a > .932 ? S : W(a, i); }; // หนังห้าเหลี่ยม+หกเหลี่ยม+ตะเข็บ
export const BALLS = [
  { n: 'คลาสสิก', f: d => panel(d, i => i % 2 ? [232, 67, 42] : [28, 16, 20], () => [251, 250, 246], [176, 176, 176]), rough: .38 },
  { n: 'เพลิง', f: d => { const v = nz(d, 2.6), w = nz([d[0] + v * .9, d[1] * .6 + v, d[2]], 3.4, 4), k = st(.3, .72, w); return panel(d, () => [34, 8, 10], () => k < .5 ? mx([176, 14, 22], [255, 104, 20], k * 2) : mx([255, 104, 20], [255, 222, 84], k * 2 - 1), [70, 8, 12]); }, rough: .34 },
  { n: 'ดาวน้ำเงิน', f: d => { const [a, b, i] = near(d), [t, u] = TAN[i], x = dot(d, t), y = dot(d, u), r = hypot(x, y), q = abs(((atan2(y, x) / (PI * 2) * 5) % 1 + 1.5) % 1 - .5) * 2, R = .36 * (.42 + .58 * Math.pow(q, 1.25)); return r < R && a > .5 ? (r > R - .022 ? [196, 208, 232] : i % 3 ? [22, 56, 190] : [10, 20, 74]) : a - b < .008 ? [196, 204, 218] : [248, 250, 253]; }, rough: .3 },
  { n: 'หวาย', f: d => { let top = -9, c = null; for (const i of RING) { const s = dot(d, IC[i]); if (abs(s) > .19) continue; const [t, u] = TAN[i], ph = atan2(dot(d, u), dot(d, t)), h = cos(ph * 5 + i * 1.3); if (h > top) { top = h; const q = (s / .19 + 1) * 2.5, e = abs(q % 1 - .5) * 2, sh = 1 - .5 * Math.pow(e, 4), g = .9 + .16 * hs(Math.floor(q) + i * 7, Math.floor(ph * 9), 3); c = [214 * sh * g, 158 * sh * g, 84 * sh * g]; } } return c || [46, 24, 12]; }, rough: .6 },
  { n: 'นีออน', f: d => { const [a, b] = near(d); return a > .938 ? [16, 20, 28] : a > .925 ? [34, 227, 255] : a - b < .022 ? [16, 20, 28] : [208, 255, 44]; }, rough: .32, glow: .5 },
  { n: 'ทองแชมป์', f: d => panel(d, i => i % 2 ? [255, 214, 110] : [150, 92, 22], () => [240, 178, 62], [104, 62, 14]), rough: .24, metal: .82 },
  { n: 'แตงโม', f: d => { const p = atan2(d[2], d[0]), w = (nz(d, 5) - .5) * 1.5, s = cos(p * 9 + w * 2.4), e = 1 - st(.93, .99, abs(d[1])), v = nz(d, 9, 3); return s > .18 && e > .3 ? mx([14, 66, 30], [28, 96, 40], v) : mx([96, 178, 66], [150, 212, 92], v); }, rough: .3 },
  { n: 'กาแล็กซี', f: d => { const v = nz(d, 2.1), w = nz(d, 3.8, 7), k = st(.36, .74, v); let c = mx([12, 12, 44], [106, 34, 168], k); c = mx(c, [255, 92, 176], st(.62, .86, v * .6 + w * .5)); const q = 34, s = hs(Math.floor(d[0] * q), Math.floor(d[1] * q), Math.floor(d[2] * q)); if (s > .985) return [255, 255, 255]; const [a, b] = near(d); return a - b < .009 ? mx(c, [140, 226, 255], .75) : c; }, rough: .28, glow: .22 }];
export const ballOf = cfg => at(BALLS, cfg.ball);
const cache = new Map();
export function ballCanvas(b) { // แผ่นลายกาง 512x256 วาดครั้งเดียวต่อแบบ
  if (cache.has(b)) return cache.get(b); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), im = g.createImageData(512, 256), D = im.data; for (let y = 0, i = 0; y < 256; y++) { const t = (y + .5) / 256 * PI, s = sin(t), k = cos(t); for (let x = 0; x < 512; x++, i += 4) { const p = (x + .5) / 512 * PI * 2, q = b.f([-s * cos(p), k, s * sin(p)]); D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = 255; } } g.putImageData(im, 0, 0); cache.set(b, c); return c;
}
export function ballThumb(b, n = 112) { // ลูกกลมลงแสงสำหรับปุ่มเลือก
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), D = im.data, R = n / 2 - 1; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5 - n / 2) / R, v = (n / 2 - y - .5) / R, r = hypot(u, v); if (r > 1.02) continue; const z = Math.sqrt(max(0, 1 - r * r)), q = b.f([u * .94 + z * .34, v * .92 - z * .39 * .94, z * .86 - u * .34 + v * .37]), l = .34 + .74 * max(0, -u * .42 + v * .62 + z * .66), h = Math.pow(max(0, -u * .36 + v * .5 + z * .79), b.metal ? 16 : 42) * (b.metal ? 120 : 90), i = (y * n + x) * 4; for (let k = 0; k < 3; k++) D[i + k] = min(255, q[k] * l + h); D[i + 3] = 255 * min(1, max(0, (1 - r) * R + .5)); } g.putImageData(im, 0, 0); return c;
}

// ---------- แต่งนักบอล ----------
// ค่าที่เก็บเป็นเลขลำดับ: f หน้า h ทรงผม hc สีผม b เครา sk สีผิว s รองเท้า · c = ต้นแบบคนเดิม (0-11) no = เบอร์ n = ชื่อ
export const PARTS = [
  ['f', 'หน้า', ['คมเข้ม', 'กรามเหลี่ยม', 'หน้าเรียว', 'ปากอิ่ม', 'หน้าเด็ก', 'จมูกโด่ง']],
  ['h', 'ทรงผม', ['สกินเฮด', 'ปัดหลัง', 'หยิกฟู', 'แสกกลาง', 'มัดจุก', 'ถักแถว', 'ฮอว์ก', 'แสกข้าง']],
  ['hc', 'สีผม', [['ดำ', '#120d0c'], ['น้ำตาลเข้ม', '#2e1a10'], ['น้ำตาล', '#5a3a20'], ['ทอง', '#d6ac5e'], ['แดง', '#a5301c'], ['เงิน', '#b9bcc2'], ['ฟ้า', '#2f7fd6'], ['ชมพู', '#e0559a'], ['เขียว', '#2fae66']]],
  ['b', 'เครา', ['ไม่มี', 'ตอบาง', 'เต็มหน้า', 'คาง + หนวด', 'เฉพาะคาง', 'ไล่ระดับ']],
  ['sk', 'สีผิว', [['ขาว', '#f0cdb0'], ['ขาวเหลือง', '#e6b996'], ['สองสี', '#d5a077'], ['แทน', '#c48a60'], ['คล้ำ', '#a66f48'], ['น้ำตาล', '#7a4c31'], ['เข้ม', '#5d3925']]],
  ['s', 'รองเท้า', [['เหลืองดำ', '#f6f45a', '#14161b', '#b9723a'], ['แดงทอง', '#ff4b2b', '#ffd23f', '#f3efe6'], ['ฟ้าน้ำเงิน', '#39e0ff', '#1b2cc4', '#b9723a'], ['ขาวชมพู', '#ffffff', '#ff2f5e', '#c98a52'], ['ดำทอง', '#17191f', '#f6c945', '#b9723a'], ['ชมพูขาว', '#ff4fa0', '#ffffff', '#f3efe6'], ['ขาวเขียว', '#ffffff', '#1fbf8f', '#b9723a'], ['เขียวมะนาว', '#c6ff3d', '#1b1d24', '#f3efe6'], ['ขาวน้ำเงิน', '#e9ecf2', '#2f6bff', '#c98a52'], ['ม่วงเงิน', '#7b3ff2', '#d9dde6', '#f3efe6']]]];
const part = k => PARTS.find(p => p[0] === k)[2];
export const cleanTxt = (v, n) => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202f\u2066-\u2069]/g, '')].slice(0, n).join('') : '';
export const cleanLook = o => { const r = {}; if (!o || typeof o !== 'object') return r; const int = (k, n) => { if (Number.isInteger(o[k]) && o[k] >= 0 && o[k] < n) r[k] = o[k]; }; for (const [k, , v] of PARTS) int(k, v.length); int('c', 12); int('no', 100); return r; };
// ชื่อทีม ข้อความกลางสนาม และนักบอล 2 ทีม (ช่อง 0-4 = ผู้เล่น, 5 = โกล)
export const cleanTeam = o => ({ tn: [0, 1].map(t => cleanTxt(o.tn?.[t], 14).trim()), ct: cleanTxt(o.ct, 14).trim(), sq: [0, 1].map(t => [0, 1, 2, 3, 4, 5].map(r => { const q = o.sq?.[t]?.[r]; return q && typeof q === 'object' ? { n: cleanTxt(q.n, 12).trim(), ...cleanLook(q) } : null; })) });
export const teamsOf = cfg => kitsOf(cfg).f.map((k, t) => { const n = cleanTxt(cfg.tn?.[t], 14).trim(); return n ? { ...k, n } : k; }); // ชุด + ชื่อทีมที่ตั้งเอง
export function wear(o) { // เลขที่เลือก → ค่าที่ใช้วาดตัว
  const q = cleanLook(o), r = {}; if (q.f !== undefined) r.face = q.f; if (q.h !== undefined) r.hair = q.h; if (q.b !== undefined) r.beard = q.b; if (q.hc !== undefined) { r.hairC = part('hc')[q.hc][1]; r.beardC = q.hc > 2 ? '#3a2616' : undefined; } if (q.sk !== undefined) r.skin = part('sk')[q.sk][1]; if (q.s !== undefined) [, r.shoe, r.shoe2, r.sole] = part('s')[q.s];
  r.k = Object.entries(q).filter(([k]) => k !== 'no').map(e => e.join('')).join('_'); return r;
}
