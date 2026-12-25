import { newState, step, packNet, unpackNet, unpack, setHumanOn, DT, BT, A, angd, MAXH, passPw, shotPw } from './sim.js';
import { View, TEAM, ULTS, setTeams, nickOf, numOf } from './view.js';
import { KITS, VENUES, BALLS, kitsOf, pickKit, ballThumb, PARTS, cleanLook, cleanTeam, cleanTxt } from './looks.js';
import { castAt, castIdx } from './player.js';
import { kitThumb } from './paint.js';
import { courtThumb } from './arena.js';
import { Net, canNet, preNet } from './net.js';
import { sfx, unlock, mute } from './audio.js';
export const VER = '0.8.0', DATE = '2026-12-25';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], LS = 'toelek';
const save = JSON.parse((() => { try { return localStorage.getItem(LS); } catch { return null; } })() || '{}');
if (!save.v && save.opt?.gk === 1) save.opt.gk = 2; // รุ่นเก่ามีแค่ มี/ไม่มีโกล
const opt = { size: 3, out: 0, gk: 2, diff: 1, dur: 180, sp: 1, ul: 1, rp: 1, kit: [0, 1], court: 0, ball: 0, ...save.opt }, meInfo = { name: save.name || '', ult: save.ult || 1, look: cleanLook(save.look) };
const CAMS = ['ปกติ', 'ใกล้', 'มุมสูง', 'หลังนักเตะ']; let mt = !!save.mt, au = save.au !== 0, gh = 0, cam = CAMS[save.cam] ? save.cam : 0; const store = () => { try { localStorage.setItem(LS, JSON.stringify({ v: 2, mt, rn, au: +au, cam, opt, name: meInfo.name, ult: meInfo.ult, look: meInfo.look })); } catch { /* โหมดส่วนตัว */ } };
const ui = { menu: true, replay: false };
let V, S, names = [], me = 0, mode = 'menu', net = null, lobby = null, acc = 0, last = 0, seq = 0, hist = [], sndT = 0, running = true, cfg = null, endAt = 0;
const queues = new Map(); // slot → {q:[{s,mx,mz,b}], ack}

// ---------- ปุ่มและจอย ----------
const inp = { x: 0, y: 0, b: 0, spr: 0 }, keys = new Set();
const KB = { SHOOT: ['Digit1', 'Numpad1', 'KeyJ'], PASS: ['Digit2', 'Numpad2', 'KeyK'], LOB: ['Digit3', 'Numpad3', 'KeyL'], SKILL: ['Digit4', 'Numpad4', 'KeyI', 'Space'], ULT: ['Digit5', 'Numpad5', 'KeyU'], THRU: ['Digit6', 'Numpad6', 'KeyE', 'KeyO'], SPRINT: ['ShiftLeft', 'ShiftRight'] }; // เลขเรียงตามปุ่มบนจอ
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], GAMEK = new Set(['KeyZ', ...MOVE, ...Object.values(KB).flat()]), kbd = v => document.body.classList.toggle('kb', v);
let skN = 0; // กดข้ามไฮไลต์: ปล่อยทุกปุ่มก่อนนิดหนึ่งแล้วกดให้
function read() {
  let x = inp.x, y = inp.y, b = inp.b | (inp.spr ? BT.SPRINT : 0); const k = c => keys.has(c); if (k('KeyA') || k('ArrowLeft')) x -= 1; if (k('KeyD') || k('ArrowRight')) x += 1; if (k('KeyW') || k('ArrowUp')) y += 1; if (k('KeyS') || k('ArrowDown')) y -= 1; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (k('KeyZ')) { x *= .42; y *= .42; }
  for (const n in KB) if (KB[n].some(k)) b |= BT[n]; if (au) b |= BT.AUTO; if (skN > 0) { skN--; b = skN > 1 ? b & BT.AUTO : b | BT.SHOOT; }
  const sd = V.sd, u = V.cm === 3 ? y : x, v = V.cm === 3 ? x : -y; return { mx: Math.round(u * sd * 100) / 100, mz: Math.round(v * sd * 100) / 100, b }; // มุมหลังนักเตะ: ดันขึ้น = วิ่งเข้าหาประตู
}
const lit = () => { for (const b of $$('.act')) b.classList.toggle('kd', KB[b.dataset.b].some(c => keys.has(c))); for (const e of $$('#keys i')) e.classList.toggle('kd', e.dataset.k.split(' ').some(c => keys.has(c))); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM' && !e.repeat) { unlock(); setMute(!mt); return; } if (e.code === 'Escape' && !$('#help').hidden) { $('#hGo').click(); return; } if (mode === 'menu') return; if (e.code === 'KeyC' && !e.repeat && $('#end').hidden) { setCam(cam + 1); return; }
  if (e.code === 'Escape' && !e.repeat && $('#end').hidden) { $(pause ? '#pGo' : '#quit').click(); return; } if (!GAMEK.has(e.code) || pause || !$('#end').hidden) return; e.preventDefault(); unlock(); keys.add(e.code); kbd(true); lit();
});
addEventListener('keyup', e => { keys.delete(e.code); lit(); }); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') kbd(false); }, true); kbd(matchMedia('(hover:hover) and (pointer:fine)').matches);
addEventListener('blur', () => { keys.clear(); lit(); inp.b = 0; if (jid !== null) ju({ pointerId: jid }); });
const joy = $('#joy'), jb = $('#jb'), jk = $('#jk'); let jid = null, jx = 0, jy = 0, JR = 88, rn = !!save.rn; document.body.classList.toggle('jh', !rn);
// จอย 2 ชั้นนิ้วเดียว: ดันเบา = เดิน · สุดวงใน = วิ่ง · ถึงวงนอก = วิ่งเร็ว (เข้าที่ .8 หลุดที่ .68 จะได้ไม่กะพริบ)
joy.addEventListener('pointerdown', e => { if (jid !== null) return; jid = e.pointerId; try { joy.setPointerCapture(jid); } catch { /* ไม่รองรับก็ยังลากได้ */ } JR = jb.offsetWidth / 2 || 88; jx = e.clientX; jy = e.clientY; jb.style.left = jx + 'px'; jb.style.top = jy + 'px'; jb.classList.add('on'); jm(e); });
const jm = e => {
  if (e.pointerId !== jid) return; const dx = e.clientX - jx, dy = e.clientY - jy, d = Math.hypot(dx, dy), w = JR * .62, k = Math.min(1, JR * .8 / (d || 1)), m = Math.max(0, (Math.min(d, w) / w - .12) / .88), was = inp.spr;
  jk.style.transform = `translate(${dx * k}px,${dy * k}px)`; inp.x = d ? dx / d * m : 0; inp.y = d ? -dy / d * m : 0; inp.spr = d > JR * (was ? .68 : .8) ? 1 : 0;
  if (inp.spr !== was) { jb.classList.toggle('spr', !!inp.spr); if (inp.spr) { navigator.vibrate?.(12); if (!rn) { rn = true; store(); setTimeout(() => document.body.classList.remove('jh'), 900); } } }
  const f = JR * 1.15; if (d > f) { jx += dx * (1 - f / d); jy += dy * (1 - f / d); jb.style.left = jx + 'px'; jb.style.top = jy + 'px'; }
};
joy.addEventListener('pointermove', jm); const ju = e => { if (e.pointerId !== jid) return; jid = null; inp.x = inp.y = inp.spr = 0; jb.classList.remove('on', 'spr'); jk.style.transform = jb.style.left = jb.style.top = ''; }; joy.addEventListener('pointerup', ju); joy.addEventListener('pointercancel', ju);
for (const b of $$('.act')) { const bit = BT[b.dataset.b]; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* บางเครื่องไม่รองรับ */ } inp.b |= bit; b.classList.add('dn'); }); const up = () => { inp.b &= ~bit; b.classList.remove('dn'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); }
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());

// ---------- เริ่มแมตช์ ----------
function begin(c, slot, nm) {
  cfg = c; me = slot; S = newState(c); names = nm.map((n, i) => n ? { ...n, pl: S.h[i].pl } : null); V.match(S, names, slot); paintUI(); seq = 0; hist = []; queues.clear(); acc = 0; endAt = 0; hud = {}; msgT = 0; $('#msg').className = ''; $('#end').hidden = true;
}
const look = (o = lobby?.opt || opt) => ({ kit: [...(o.kit || [0, 1])], court: o.court, ball: o.ball, ...cleanTeam(o) }), who = s => ({ name: s.name, team: s.team, ult: s.ult, look: s.look || {} }), meNow = (n = 'ฉัน') => ({ name: meInfo.name || n, team: 0, ult: meInfo.ult, look: meInfo.look }), paintUI = () => { const r = document.documentElement.style; TEAM.forEach((t, i) => { r.setProperty('--t' + i, t.c); r.setProperty(`--t${i}i`, t.ci); $('#n' + i).textContent = $('#tn' + i).textContent = t.n; }); };
let warmed = false; function attract() { mode = 'menu'; ui.menu = true; begin({ size: warmed ? 3 : 1, gk: 0, out: false, dur: 1e5, diff: 2, gold: false, seed: 1 + Math.random() * 8e6 | 0, slots: [], ...look() }, 0, []); V.cut = true; }
const mkCfg = slots => ({ size: opt.size, gk: +opt.gk, out: !!opt.out, dur: opt.dur, diff: opt.diff, ul: +opt.ul, rp: +opt.rp, sp: +opt.sp, gold: true, seed: 1 + Math.random() * 8e6 | 0, slots, ...look() });
function play(m) { mode = m; ui.menu = false; ui.look = null; show(null); document.body.classList.add('play'); fs(); }
function fs() { if (matchMedia('(pointer:coarse)').matches && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }
function solo() { const n = [meNow()]; begin(mkCfg(n.map(x => ({ team: x.team, ult: x.ult }))), 0, n); play('solo'); }
function leave() { if (net) { net.close(); net = null; } lobby = null; document.body.classList.remove('play'); attract(); show('home'); const u = new URL(location.href); u.searchParams.delete('room'); u.searchParams.delete('openExternalBrowser'); history.replaceState(null, '', u); }

// ---------- ห้องออนไลน์ ----------
const CID = (() => { const n = Math.random().toString(36).slice(2, 12); try { return sessionStorage.cid ??= n; } catch { return n; } })(); // จำเครื่องเดิมได้แม้รีเฟรชหรือเน็ตหลุด
const code4 = () => String(1000 + Math.random() * 9000 | 0);
const pub = () => ({ slots: lobby.slots.map(s => s && who(s)), opt, code: lobby.code });
function cast() { lobby.slots.forEach((s, i) => { if (s && s.c) net.send(s.c, { t: 'lobby', ...pub(), you: i }); }); drawLobby(); }
async function hostRoom(want) {
  if (!canNet()) return toast('ลิงก์นี้เล่นได้เฉพาะกับบอท ห้องออนไลน์ต้องเปิดจากเว็บจริงของเกม'); busy('กำลังเปิดห้อง');
  for (let k = 0; k < 4; k++) { const code = want || code4(); net = new Net({ open: () => {}, msg: hostMsg, bin: hostBin, close: hostClose, lost: () => { if (lobby?.host && mode === 'menu' && lobby.slots.filter(Boolean).length < 2) { net.close(); net = null; lobby = null; joinRoom(code); } } }); try { await net.host(code); lobby = { host: true, code, you: 0, slots: [meNow('เจ้าของห้อง')] }; busy(); show('lobby'); drawLobby(); return; } catch (e) { net.close(); net = null; if (e.type !== 'unavailable-id') { busy(); return toast(e.message); } if (want) return joinRoom(want); } } busy(); toast('เปิดห้องไม่ได้ ลองใหม่');
}
const cap = () => opt.size === 5 && opt.gk ? 4 : opt.size, cnt = t => lobby.slots.filter(s => s && s.team === t).length;
function hostMsg(c, d) {
  if (!lobby) return; if (d.t === 'hi') {
    const nm = String(d.name || 'เพื่อน').slice(0, 12), ult = Math.min(4, Math.max(1, d.ult | 0)); const old = lobby.slots.findIndex(s => s && s.cid && s.cid === d.cid); if (mode === 'host') { let i = old; if (i < 0) i = lobby.slots.findIndex(s => s && s.gone); if (i < 0) return net.send(c, { t: 'full' }); lobby.slots[i].c = c; lobby.slots[i].gone = false; c.slot = i; queues.delete(i); setHumanOn(S, i, true); net.send(c, { t: 'start', cfg, names: names.map(n => n && who(n)), you: i }); banner(lobby.slots[i].name + ' กลับมาแล้ว', ''); return; }
    if (old >= 0) { lobby.slots[old].c = c; c.slot = old; cast(); return; }
    const team = cnt(1) <= cnt(0) ? 1 : 0; if (cnt(team) >= cap()) return net.send(c, { t: 'full' }); let i = lobby.slots.findIndex(s => !s); if (i < 0) i = lobby.slots.length; if (i >= MAXH) return net.send(c, { t: 'full' }); let n2 = nm; for (let k = 2; lobby.slots.some(s => s && s.name === n2); k++) n2 = nm.slice(0, 10) + ' ' + k; lobby.slots[i] = { name: n2, team, ult, look: cleanLook(d.look), c, cid: String(d.cid || '').slice(0, 16) }; c.slot = i; sfx.ui(); cast();
  } else if (d.t === 'set' && lobby.slots[c.slot]) { const s = lobby.slots[c.slot]; if (d.team !== undefined && cnt(d.team & 1) < cap()) s.team = d.team & 1; if (d.ult) s.ult = Math.min(4, Math.max(1, d.ult | 0)); if (d.look) s.look = cleanLook(d.look); if (d.name !== undefined) s.name = cleanTxt(d.name, 12).trim() || s.name; if (d.tn !== undefined) { opt.tn = [...(opt.tn || ['', ''])]; opt.tn[s.team] = cleanTxt(d.tn, 14); store(); } if (KITS[d.kit]) { opt.kit = pickKit(opt.kit, s.team, d.kit); store(); if (ui.look) preview(); } cast(); }
}
function hostClose(c) { if (!lobby || c.slot === undefined) return; const s = lobby.slots[c.slot]; if (!s || s.c !== c) return; if (mode === 'host') { s.gone = true; s.c = null; setHumanOn(S, c.slot, false); banner(s.name + ' หลุด', 'บอทเล่นแทนให้ก่อน'); } else { lobby.slots[c.slot] = null; cast(); } }
function hostBin(c, k, buf) { if (k !== 1 || c.slot === undefined) return; const v = new DataView(buf), n = v.getUint8(1), s0 = v.getUint32(4); let q = queues.get(c.slot); if (!q) queues.set(c.slot, q = { q: [], ack: s0 - n, cur: { mx: 0, mz: 0, b: 0 } }); for (let i = 0; i < n; i++) { const s = s0 - n + 1 + i, o = 8 + i * 3; if (s <= q.ack || q.q.some(e => e.s === s)) continue; q.q.push({ s, mx: v.getInt8(o) / 100, mz: v.getInt8(o + 1) / 100, b: v.getUint8(o + 2) }); } q.q.sort((a, b) => a.s - b.s); }
function startHost() { lobby.slots = lobby.slots.filter(Boolean); const n = lobby.slots.map((s, i) => { if (s.c) s.c.slot = i; return who(s); }), c = mkCfg(n.map(s => ({ team: s.team, ult: s.ult }))); lobby.slots.forEach((s, i) => { if (s.c) net.send(s.c, { t: 'start', cfg: c, names: n, you: i }); }); begin(c, 0, n); play('host'); }
async function joinRoom(code, first) { // first = เข้าจากลิงก์: ถ้ายังไม่มีใครอยู่ คนแรกเป็นเจ้าของห้องเลย
  if (!/^\d{4}$/.test(code)) return toast('ใส่รหัสห้อง 4 ตัว'); if (!canNet()) return toast('ลิงก์นี้เล่นได้เฉพาะกับบอท ห้องออนไลน์ต้องเปิดจากเว็บจริงของเกม'); busy(mode === 'guest' ? 'เน็ตหลุด กำลังต่อใหม่' : 'กำลังเข้าห้อง ' + code); net = new Net({ msg: guestMsg, bin: guestBin, close: () => { if (!net) return; net.close(); net = null; if (mode === 'guest' && $('#end').hidden) joinRoom(code); else { toast('เจ้าของห้องออกไปแล้ว'); leave(); } } });
  try { const c = await net.join(code); net.h = c; if (mode !== 'guest') lobby = { host: false, code, you: -1, slots: [] }; net.send(c, { t: 'hi', name: meInfo.name || 'เพื่อน', ult: meInfo.ult, look: meInfo.look, cid: CID }); } catch (e) { net?.close(); net = null; if (first && e.type === 'peer-unavailable') return hostRoom(code); busy(); const was = mode === 'guest'; if (was) leave(); toast(was ? 'ต่อกลับไม่ได้ เจ้าของห้องอาจออกไปแล้ว' : e.message); }
}
function guestMsg(c, d) {
  busy(); if (d.t === 'full') { toast('ห้องเต็มแล้ว'); leave(); } else if (d.t === 'lobby') { lobby.slots = d.slots; lobby.you = d.you; const o = JSON.stringify(look()); lobby.opt = d.opt; if (mode !== 'menu') { document.body.classList.remove('play'); attract(); } if (ui.look) { if (JSON.stringify(look()) !== o) preview(); } else show('lobby'); drawLobby(); }
  else if (d.t === 'start') { begin(d.cfg, d.you, d.names); play('guest'); }
}
function guestBin(c, k, buf) {
  if (k !== 2 || mode !== 'guest' || !S) return; const a = unpackNet(buf), n = S.p.length, old = new Float32Array(n * 3 + 3), tk = new DataView(buf).getUint16(2); if (guestBin.t !== undefined && ((tk - guestBin.t) & 65535) > 32768) return; guestBin.t = tk;
  S.p.forEach((p, i) => old.set([p.x, p.z, p.h], i * 3)); old.set([S.b.x, S.b.y, S.b.z], n * 3); const ph = S.m.phase; unpack(S, a); const ack = S.h[me].ack; while (hist.length && hist[0].s <= ack) hist.shift(); if (hist.length > 45) hist.splice(0, hist.length - 45);
  for (const h of hist) { const i = []; i[me] = h; V.snap(S); step(S, i); } if (!hist.length) V.snap(S); if (ph !== S.m.phase && (S.m.phase === 0 || ph === 0)) return;
  const eo = V.eo; S.p.forEach((p, i) => { const o = i * 3, dx = old[o] - p.x, dz = old[o + 1] - p.z; if (Math.hypot(dx, dz) < 2.2) { eo[o] += dx; eo[o + 1] += dz; } else eo[o] = eo[o + 1] = 0; void angd; }); const o = n * 3, dx = old[o] - S.b.x, dy = old[o + 1] - S.b.y, dz = old[o + 2] - S.b.z; if (Math.hypot(dx, dy, dz) < 2.6) { eo[o] += dx; eo[o + 1] += dy; eo[o + 2] += dz; } else eo[o] = eo[o + 1] = eo[o + 2] = 0;
}

// ---------- เดินเกมทีละ 1/60 วิ ----------
function tick() {
  const i = []; seq++;
  if (mode === 'solo') i[0] = read();
  else if (mode === 'host') { i[0] = read(); lobby.slots.forEach((s, k) => { if (!k || !s || s.gone) return; const q = queues.get(k); if (!q) { i[k] = { mx: 0, mz: 0, b: 0 }; return; } if (q.q.length > 7) q.q.splice(0, q.q.length - 3).forEach(e => { q.cur = e; q.ack = e.s; }); const e = q.q.shift(); if (e) { q.cur = e; q.ack = e.s; } S.h[k].ack = q.ack; i[k] = q.cur; }); }
  else if (mode === 'guest') { const r = read(); r.s = seq; hist.push(r); if (hist.length > 90) hist.shift(); i[me] = r; if (seq % 2 === 0) { const l = hist.slice(-8), b = new ArrayBuffer(8 + l.length * 3), v = new DataView(b); v.setUint8(0, 1); v.setUint8(1, l.length); v.setUint32(4, seq); l.forEach((e, j) => { v.setInt8(8 + j * 3, Math.round(e.mx * 100)); v.setInt8(9 + j * 3, Math.round(e.mz * 100)); v.setUint8(10 + j * 3, e.b); }); if (net?.h) net.fast(net.h, b); } }
  V.snap(S); step(S, i); V.record(S);
  if (mode === 'host' && ++sndT % 2 === 0) { const b = packNet(S), v = new DataView(b); v.setUint8(0, 2); v.setUint16(2, sndT & 65535); for (const c of net.cs) net.fast(c, b); }
}
function advance(dt) { acc += Math.min(dt, .12); let n = 0; while (acc >= DT && n++ < 8) { acc -= DT; tick(); } if (acc > DT) acc = 0; }
let lastF = 0; function frame(t) { requestAnimationFrame(frame); lastF = performance.now(); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!running || !S) return; if (ui.look) { V.render(S, 1, dt, me, ui); V.cast.pump(true); return; } if (pause && mode === 'solo') { V.render(S, 1, 1e-4, me, ui); return; } advance(dt); V.render(S, acc / DT, dt, me, ui); hudUpdate(dt); V.cast.pump(mode === 'menu' || S.m.phase !== 1); }
// คนเปิดห้องสลับไปแอปอื่นแป๊บเดียว เกมเพื่อนต้องไม่ค้าง
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)']))); let wl = 0; w.onmessage = () => { const n = performance.now(); if (mode === 'host' && n - lastF > 140) { advance((n - wl) / 1000); last = n; } wl = n; }; } catch { /* ไม่มี worker ก็เล่นได้ */ }
setInterval(() => net?.ping(), 1000);

// ---------- หน้าจอระหว่างเล่น ----------
let hud = {}, msgT = 0, pause = false; const set = (k, v, f) => { if (hud[k] !== v) { hud[k] = v; f(v); } };
function banner(a, b, c) { const m = $('#msg'); $('#m1').textContent = a; $('#m2').textContent = b || ''; m.className = 'on ' + (c || ''); msgT = c === 'goal' ? 1.6 : 1.7; }
// หลอดพลังลอยเหนือหัวคนที่กำลังง้าง: ซ้าย = เบา ขวา = แรง · ปล่อยแล้วค้างให้เห็นแป๊บหนึ่งว่าปล่อยที่เท่าไร
let pwT = 0, pwI = -1; const pwE = $('#pw'), pwN = { [A.PASS]: 'ส่งเลียด', [A.LOB]: 'ส่งโด่ง', [A.THRU]: 'ทะลุช่อง' };
function power(h, p, dt) {
  const shot = h.chg > 0, live = p && S.m.phase === 1 && (shot || h.pc > 0); if (live) { pwT = .4; pwI = h.pl; const v = shot ? (shotPw(h.chg) - .34) / .66 : (passPw(h.pc) - .15) / .85, ov = shot && !p.gk && v > .85; set('pwv', v.toFixed(2), x => pwE.style.setProperty('--p', x)); set('pwn', ov ? 'แรงเกิน' : shot ? p.gk ? 'เตะยาว' : 'ยิง' : pwN[h.pk], x => pwE.firstChild.textContent = x); set('pwc', (shot && !p.gk ? 'sh' : '') + (ov ? ' ov' : ''), x => pwE.className = x); } else { if (pwT > 0) pwT -= dt; if (S.m.phase !== 1) pwT = 0; }
  const on = pwT > 0 && pwI >= 0; set('pwo', on, v => pwE.hidden = !v); if (!on) return; set('pwe', !live, v => pwE.classList.toggle('end', v)); const [x, y] = V.scr(pwI, 2.25); pwE.style.transform = `translate(${Math.max(76, Math.min(innerWidth - 76, x)).toFixed(1)}px,${Math.max(112, Math.min(innerHeight - 40, y)).toFixed(1)}px)`;
}
function hudUpdate(dt) {
  if (mode === 'menu') return; const m = S.m, h = S.h[me], p = h.pl >= 0 ? S.p[h.pl] : null, b = S.b; if (msgT > 0 && (msgT -= dt) <= 0) $('#msg').className = '';
  set('s0', m.s0, v => $('#s0').textContent = v); set('s1', m.s1, v => $('#s1').textContent = v); const t = Math.max(0, Math.ceil(m.time)); set('t', m.gold ? 'ทอง' : `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, v => $('#clk').textContent = v); set('hot', !m.gold && t <= 15, v => $('#clk').classList.toggle('hot', v));
  const opp = b.own >= 0 && p && S.p[b.own].team !== p.team, gkb = p && p.gk && b.own === h.pl && m.phase === 1;
  set('opp', gkb ? 2 : opp ? 1 : 0, v => { [['#bS', 'ยิง', 'สไลด์', 'เตะยาว'], ['#bP', 'เลียด', 'แย่ง', 'เลียด'], ['#bL', 'โด่ง', 'สลับตัว', 'โด่ง'], ['#bK', 'ล็อกหลบ', 'แย่ง', '']].forEach(([q, ...t]) => { $(q + ' b').textContent = t[v]; }); $('#bK').hidden = v === 2; $('#bT').hidden = v !== 0 || S.nf < 2; if (v === 2 && gh < 3) { gh++; banner('โกลได้บอล', 'ดันจอยเลือกคนรับ แล้วกดส่ง', 'nm'); } });
  set('pp', h.pc > 0 ? (h.pk === A.LOB ? 'L' : h.pk === A.THRU ? 'T' : 'P') + passPw(h.pc).toFixed(2) : '', v => { $('#bT').style.setProperty('--p', v[0] === 'T' ? v.slice(1) : 0); $('#bP').style.setProperty('--p', v[0] === 'P' ? v.slice(1) : 0); $('#bL').style.setProperty('--p', v[0] === 'L' ? v.slice(1) : 0); }); set('tr', p && p.tr ? 1 : 0, v => document.body.classList.toggle('tired', !!v)); set('ul', S.cfg.ul !== 0, v => { $('#bU').hidden = !v; });
  set('chg', h.chg > 0 ? ((shotPw(h.chg) - .34) / .66).toFixed(2) : 0, v => { $('#bS').style.setProperty('--p', v); $('#bS').classList.toggle('over', v > .85); }); power(h, p, dt);
  const sk = m.phase === 2 && m.pt > .8 && h.on && S.cfg.rp !== 0 ? 1 + S.h.filter(x => x.on && x.sk).length + (h.sk ? 100 : 0) : 0; set('sk', sk, v => { const e = $('#skip'), n = S.h.filter(x => x.on).length; e.hidden = !v; e.classList.toggle('ok', v > 99); e.textContent = v > 99 ? `รอเพื่อน ${v - 101}/${n}` : n > 1 && v > 1 ? `ข้าม ${v - 1}/${n}` : 'ข้าม'; }); set('en', h.en.toFixed(2), v => $('#bU').style.setProperty('--p', v)); set('rdy', h.en >= 1, v => { $('#bU').classList.toggle('rdy', v); if (v) sfx.ready(); }); set('st', p ? p.st.toFixed(2) : 1, v => { $('#st i').style.transform = `scaleX(${v})`; jb.style.setProperty('--e', v); }); set('rep', ui.replay, v => $('#rep').hidden = !v);
  set('ph', m.phase + ':' + m.gseq, () => { if (m.phase === 2) { const q = names.find(n => n && n.pl === m.scorer), nm = V.pp[m.scorer]?.name || ''; const tm = m.kt ? 0 : 1; banner('ประตู!', `${q ? q.name : nm} · ${TEAM[tm].n}`, 'goal'); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([60, 40, 120]); } else if (m.phase === 3) banner(['', 'เตะเข้า', 'เตะมุม', S.cfg.gk ? 'โกลเปิดเกม' : 'เตะจากประตู'][m.ot], 'ได้บอล: ' + TEAM[m.tt].n); else if (m.phase === 4) { endAt = 2.4; banner('หมดเวลา', m.s0 === m.s1 ? 'เสมอ' : TEAM[m.s0 > m.s1 ? 0 : 1].n + ' ชนะ', 'goal'); } });
  set('cine', m.phase === 2 || m.phase === 4, v => $('#hud').classList.toggle('cine', v)); set('gold', m.gold, v => { if (v) banner('ประตูทอง', 'ใครยิงได้ก่อน ชนะเลย', 'goal'); }); set('gsq', m.gsq, v => { if (v) banner('รับอยู่!', 'โกลหยุดท่าไม้ตาย', 'u4'); }); set('us', m.useq, v => { if (v) banner(ULTS[m.uk]?.n || '', V.pp[m.up]?.name || '', 'u' + m.uk); });
  if (m.phase === 0 && m.gseq === 0) { const c = Math.ceil(-m.pt); set('cd', c, v => { if (v > 3) banner(V.pp[h.pl]?.name || names[me]?.name || '', TEAM[h.team].n, 'cnt nm'); else if (v > 0) { banner(String(v), 'ฝั่งเรา: ' + TEAM[h.team].n, 'cnt'); sfx.count(0); } }); } else set('cd', 0, () => { if (m.gseq === 0) { banner('เริ่ม!', '', 'cnt'); sfx.count(1); } });
  if (endAt > 0 && (endAt -= dt) <= 0) { const w = m.s0 === m.s1 ? -1 : m.s0 > m.s1 ? 0 : 1; $('#e1').textContent = w < 0 ? 'เสมอกัน' : w === h.team ? 'ชนะแล้ว!' : 'แพ้ไปนิดเดียว'; $('#e2').textContent = `${TEAM[0].n} ${m.s0} : ${m.s1} ${TEAM[1].n}`; $('#again').hidden = mode === 'guest'; $('#ewait').hidden = mode !== 'guest'; $('#end').hidden = false; $('#msg').className = ''; }
  const c = net?.cs[0], r = mode === 'guest' ? c?.rtt : mode === 'host' && net.cs.length ? Math.max(...net.cs.map(x => x.rtt || 0)) : 0; set('rtt', r ? Math.round(r / 5) * 5 : 0, v => { $('#net').textContent = v ? `${v} ms` : ''; $('#net').classList.toggle('bad', v > 180); });
}

// ---------- เมนู ----------
function show(id) { for (const e of $$('.scr')) e.hidden = e.id !== id; $('#menu').hidden = !id; if (id === 'setup') { drawOpts('#sOpt'); drawBar(); soon(); } else if (id === 'join') drawUlt(); for (const n of $$('.nm')) n.value = meInfo.name; }
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 3800); } const busy = t => { $('#busy').hidden = !t; $('#busyT').textContent = t || ''; };
const ROW = [['size', 'ฝั่งละ', [[1, '1 คน'], [2, '2 คน'], [3, '3 คน'], [5, '5 คน']]], ['out', 'บอลออก', [[0, 'ไม่มีออก'], [1, 'มีออก']]], ['gk', 'โกล', [[0, 'ไม่มี'], [1, 'มือใหม่'], [2, 'เก่ง'], [3, 'เทพ']]], ['diff', 'บอท', [[0, 'ง่าย'], [1, 'กลาง'], [2, 'โหด']]], ['sp', 'ความเร็วเกม', [[0, 'ช้า'], [1, 'ปกติ'], [2, 'เร็ว']]], ['ul', 'ไม้ตาย', [[1, 'มี'], [0, 'ปิด']]], ['rp', 'ภาพช้าหลังยิงเข้า', [[1, 'ดู'], [0, 'ไม่ดู']]], ['dur', 'เวลา', [[120, '2 นาที'], [180, '3 นาที'], [300, '5 นาที']]]];
function drawOpts(q, ro) { const o = ro || opt, e = $(q); e.replaceChildren(...ROW.map(([k, n, v]) => { const d = document.createElement('div'); d.className = 'row'; const l = document.createElement('span'); l.textContent = n; const s = document.createElement('div'); s.className = 'seg'; for (const [x, t] of v) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', +(o[k] ?? 1) === x); b.disabled = !!ro; b.onclick = () => { opt[k] = x; store(); sfx.ui(); drawOpts(q); if (lobby?.host) cast(); else soon(); }; s.append(b); } d.append(l, s); return d; }), autoRow(() => drawOpts(q, ro))); drawUlt(); }
// ของใครของมัน ไม่ใช่กติกาห้อง: ตอนรับให้เกมสลับตัวให้ หรือกดสลับเอง
function autoRow(redraw) { const d = document.createElement('div'), l = document.createElement('span'), s = document.createElement('div'); d.className = 'row'; l.textContent = 'สลับตัว'; s.className = 'seg'; for (const [x, t] of [[true, 'อัตโนมัติ'], [false, 'กดเอง']]) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', au === x); b.onclick = () => { au = x; store(); sfx.ui(); redraw(); }; s.append(b); } d.append(l, s); return d; }
function drawUlt() { const uo = lobby && !lobby.host ? lobby.opt : opt, off = !!uo && +(uo.ul ?? 1) === 0; for (const e of $$('.ults')) { e.hidden = off; const t = e.previousElementSibling; if (t?.tagName === 'H2') t.hidden = off; } for (const e of $$('.ults')) e.replaceChildren(...[1, 2, 3, 4].map(i => { const b = document.createElement('button'), n = document.createElement('b'), d = document.createElement('small'); n.textContent = ULTS[i].n; d.textContent = ULTS[i].d; b.append(n, d); b.style.setProperty('--c', ULTS[i].c); b.setAttribute('aria-pressed', meInfo.ult === i); b.onclick = () => { meInfo.ult = i; store(); sfx.ui(); drawUlt(); if (lobby) { if (lobby.host) { lobby.slots[0].ult = i; cast(); } else net.send(net.h, { t: 'set', ult: i }); } }; return b; })); }
// ---------- เลือกชุด สนาม ลูกบอล ----------
const pics = new Map(), pic = (k, i) => { const key = k + i; if (!pics.has(key)) pics.set(key, (k === 'kit' ? kitThumb(KITS[i], 132, 150) : k === 'court' ? courtThumb(VENUES[i], 248) : ballThumb(BALLS[i], 120)).toDataURL()); return pics.get(key); };
const curLook = () => look(lobby && !lobby.host ? lobby.opt : opt), myTeam = () => lobby?.slots[lobby.you]?.team || 0, idx = (L, i) => L[i] ? i : 0; let tab = 'me';
const img = src => { const e = new Image(); e.src = src; e.alt = ''; return e; }, TABS = [['me', 'ชุดเรา'], ['op', 'ชุดคู่แข่ง'], ['ppl', 'นักบอล'], ['court', 'สนาม'], ['ball', 'ลูกบอล']];
function drawBar() { const c = curLook(), k = kitsOf(c).f, t = myTeam(), it = [['me', 'kit', KITS.indexOf(k[t]), k[t].n], ['op', 'kit', KITS.indexOf(k[1 - t]), k[1 - t].n], ['ppl', 'man', 0, 'นักบอล'], ['court', 'court', idx(VENUES, c.court), VENUES[idx(VENUES, c.court)].n], ['ball', 'ball', idx(BALLS, c.ball), BALLS[idx(BALLS, c.ball)].n]]; for (const e of $$('.lk')) e.replaceChildren(...it.map(([id, p, i, n]) => { const b = document.createElement('button'), s = document.createElement('span'); s.textContent = n; b.append(p === 'man' ? manIcon() : img(pic(p, i)), s); b.setAttribute('aria-label', TABS.find(x => x[0] === id)[1] + ' ' + n); b.onclick = () => { unlock(); sfx.ui(); openLook(id); }; return b; })); }
const manIcon = () => { const e = document.createElement('span'); e.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 46c0-11 7-17 16-17s16 6 16 17z" fill="#fff"/><circle cx="24" cy="18" r="10" fill="#e6b996"/><path d="M13 18c-1-9 5-13 11-13s12 4 11 13c-2-5-5-7-11-7s-9 2-11 7z" fill="#1a0f0c"/></svg>'; return e.firstChild; };
function openLook(id) { tab = id; ui.zoom = null; ui.back = $('#lobby').hidden ? 'setup' : 'lobby'; show('look'); drawLook(); preview(); }
function preview() { if (tab === 'ppl') return previewMan(); const c = { size: 1, gk: 0, out: 1, dur: 1e5, diff: 1, gold: false, seed: 5, slots: [], ...curLook() }, n = lobby ? lobby.slots.find(s => s && s.team === 0) : meNow(); c.slots = n ? [{ team: 0, ult: 1 }] : []; mode = 'menu'; ui.menu = true; begin(c, 0, n ? [{ name: n.name, team: 0, ult: 1, look: n.look }] : []); aim(); }
// ---------- แต่งนักบอล ชื่อทีม ข้อความกลางสนาม ----------
let mi = 0, topK = '', tyT = 0; const isGuest = () => !!lobby && !lobby.host;
function men() { // ใครแต่งได้บ้าง: ตัวเราเสมอ, บอทสองทีมถ้าเป็นเจ้าของห้องหรือเล่นกับบอท
  const o = lobby && !lobby.host ? lobby.opt : opt, nf = o.size === 5 && +o.gk ? 4 : o.size, sl = lobby ? lobby.slots.map((s, i) => s && { t: s.team, i }).filter(Boolean) : [{ t: 0, i: 0 }], my = lobby ? lobby.you : 0, T0 = myTeam(), out = [];
  for (const t of [T0, 1 - T0]) { const hs = sl.filter(s => s.t === t); if (t === T0) out.push({ me: true, t, r: Math.max(0, nf - 1 - Math.max(0, hs.findIndex(s => s.i === my))) }); if (isGuest()) continue; for (let r = nf - 1 - hs.length; r >= 0; r--) out.push({ t, r }); if (+o.gk) out.push({ t, r: 5 }); }
  return out.map(q => { const raw = (q.me ? meInfo.look : opt.sq?.[q.t]?.[q.r]) || {}, look = cleanLook(raw), base = look.c ?? castIdx(q.t, q.r === 5, q.r); return { ...q, look, base, name: q.me ? meInfo.name : cleanTxt(raw.n, 12), ph: q.me ? 'ฉัน' : nickOf(q.t, q.r), no: look.no ?? numOf(q.r) }; });
}
const man = () => { const m = men(); return m[mi] || m[mi = 0]; };
function setMan(d) { // d = ค่าที่เปลี่ยน, null = คืนหน้าตาเดิม
  const q = man(); let o; if (q.me) o = meInfo.look; else { opt.sq ??= [[], []]; opt.sq = [0, 1].map(t => [0, 1, 2, 3, 4, 5].map(r => opt.sq[t]?.[r] || null)); o = opt.sq[q.t][q.r] ??= {}; }
  if (d === null) { for (const k of ['c', ...PARTS.map(p => p[0])]) delete o[k]; } else { const { n, ...v } = d; if (n !== undefined) { if (q.me) { meInfo.name = n.trim(); for (const e of $$('.nm')) e.value = meInfo.name; } else o.n = n; } Object.assign(o, v); if (PARTS.some(p => p[0] in v)) o.c ??= q.base; }
  store(); if (!lobby) return; if (isGuest()) net.send(net.h, { t: 'set', look: meInfo.look, name: meInfo.name }); else { if (q.me) { lobby.slots[0].look = meInfo.look; if (meInfo.name) lobby.slots[0].name = meInfo.name; } cast(); }
}
const manSq = q => { const sq = [[], []]; sq[q.t][q.r === 5 ? 5 : 0] = { ...q.look, c: q.base, no: q.no, n: q.name || q.ph }; return sq; };
function previewMan() { const q = man(); mode = 'menu'; ui.menu = true; begin({ size: 1, gk: q.r === 5 ? 1 : 0, out: 1, dur: 1e5, diff: 1, gold: false, seed: 5, ...curLook(), slots: [{ team: 0, ult: 1 }, { team: 1, ult: 1 }], sq: manSq(q) }, 0, []); S.m.pt = -1e6; ui.pi = S.p.findIndex(p => p.team === q.t && !!p.gk === (q.r === 5)); aim(); }
function redress() { if (tab !== 'ppl' || !ui.look) return; S.cfg.sq = manSq(man()); V.dress(ui.pi); }
const later = f => { clearTimeout(tyT); tyT = setTimeout(f, 450); };
function field(label, val, ph, max, f) { const l = document.createElement('label'), i = document.createElement('input'); l.append(label, i); i.value = val; i.placeholder = ph; i.maxLength = max; i.autocomplete = 'off'; i.oninput = () => f(i.value); return l; }
function drawTop() { // ช่องพิมพ์ด้านบน สร้างใหม่เฉพาะตอนเปลี่ยนหน้า จะได้ไม่หลุดระหว่างพิมพ์
  const e = $('#kTop'), T0 = myTeam(), t = tab === 'op' ? 1 - T0 : T0, k = [tab, T0, isGuest(), tab === 'ppl' ? mi + ':' + men().map(q => q.t + '' + q.r).join() : ''].join('|'); if (tab === 'ppl') { const q = $('#kMen'); if (q && topK === k) { drawMen(); return; } } if (topK === k && e.childNodes.length) return; topK = k; e.replaceChildren(); const o = curLook();
  if (tab === 'me' || tab === 'op' && !isGuest()) e.append(field('ชื่อทีม', o.tn[t], kitsOf(o).f[t].n, 14, v => { if (isGuest()) { later(() => net.send(net.h, { t: 'set', tn: v })); return; } opt.tn = [...(opt.tn || ['', ''])]; opt.tn[t] = v; store(); setTeams(look()); paintUI(); if (lobby) later(cast); }));
  else if (tab === 'court' && !isGuest()) e.append(field('ข้อความกลางสนาม', o.ct, 'เดือด', 14, v => { opt.ct = v; store(); later(() => { if (tab === 'court' && ui.look) preview(); if (lobby) cast(); }); }));
  else if (tab === 'ppl') { const d = document.createElement('div'), q = man(), m = document.createElement('div'); d.id = 'kMen'; m.className = 'mn'; const typed = v => { ui.zoom = 'back'; setMan(v); drawMen(); later(redress); }; const no = field('เบอร์', String(q.no), '', 2, v => { const n = parseInt(v, 10); if (n >= 0 && n < 100) typed({ no: n }); }); no.lastChild.inputMode = 'numeric'; m.append(field('ชื่อ', q.name, q.ph, 12, v => typed({ n: v })), no); e.append(d, m); drawMen(); }
}
function drawMen() { const L = men(), row = t => { const d = document.createElement('div'); d.className = 'mr'; d.append(...L.map((q, i) => [q, i]).filter(([q]) => q.t === t).map(([q, i]) => { const b = document.createElement('button'); b.textContent = q.me ? 'ฉัน' : q.name.trim() || q.ph; if (q.r === 5) b.textContent = 'โกล ' + b.textContent; b.style.setProperty('--c', kitsOf(curLook()).f[t].c); b.setAttribute('aria-pressed', i === mi); b.onclick = () => { sfx.ui(); mi = i; ui.zoom = null; drawLook(); preview(); }; return b; })); return d; }; $('#kMen').replaceChildren(...[myTeam(), 1 - myTeam()].map(row).filter(d => d.childNodes.length)); }
const near = (v, L) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), a = h(v); let b = 0, d = 1e9; L.forEach((e, i) => { const c = h(e[1]), x = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (x < d) { d = x; b = i; } }); return b; };
function drawMan() {
  const q = man(), B = castAt(q.base), now = { f: B.face, h: B.hair, hc: near(B.hairC, PARTS[2][2]), b: B.beard, sk: near(B.skin, PARTS[4][2]), s: near(B.shoe, PARTS[5][2]), ...q.look }, g = $('#kGrid'); g.className = 'man';
  const pick = (d, z) => { sfx.ui(); if (z !== undefined && ui.zoom !== z) { ui.zoom = z; V.lkT = 0; } setMan(d); drawMan(); redress(); };
  const seg = document.createElement('div'); seg.className = 'seg'; seg.append(...SECT.map(([n, , z], i) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', i === si); b.onclick = () => { sfx.ui(); si = i; ui.zoom = z; V.lkT = 0; drawMan(); }; return b; }));
  const ch = (...b) => { const c = document.createElement('div'); c.className = 'ch'; c.append(...b); return c; }, btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; return b; };
  g.replaceChildren(seg, ...SECT[si][1].map(k => { const [, n, L] = PARTS.find(p => p[0] === k); return ch(...L.map((v, i) => { const b = btn(Array.isArray(v) ? '' : v, () => pick({ [k]: i }, SECT[si][2])); if (Array.isArray(v)) { b.className = 'sw'; b.style.setProperty('--c', v[2] ? `linear-gradient(135deg,${v[1]} 52%,${v[2]} 52%)` : v[1]); b.setAttribute('aria-label', n + ' ' + v[0]); b.title = v[0]; } b.setAttribute('aria-pressed', now[k] === i); return b; })); }));
  $('#kSub').replaceChildren(btn('สุ่ม', () => pick(Object.fromEntries(PARTS.map(([k, , L]) => [k, Math.random() * (k === 'hc' ? 6 : L.length) | 0])), null)), btn('คืนเดิม', () => pick(null, null)));
}
const SECT = [['หน้า', ['f'], 'head'], ['ผม', ['h', 'hc'], 'head'], ['เครา', ['b'], 'head'], ['ผิว', ['sk'], 'head'], ['รองเท้า', ['s'], 'foot']]; let si = 0;
function aim() { ui.look = tab === 'ppl' ? 'man' : tab === 'court' || tab === 'ball' ? tab : 'k' + (tab === 'me' ? myTeam() : 1 - myTeam()); const r = $('#look').getBoundingClientRect(), p = innerWidth < innerHeight; ui.free = p ? { x: 0, y: r.height } : { x: r.width, y: 0 }; V.lkT = 0; V.cut = true; }
function drawLook() {
  const c = curLook(), k = kitsOf(c).f, t = tab === 'me' ? myTeam() : 1 - myTeam(), guest = lobby && !lobby.host, lock = guest && tab !== 'me'; $('#kTab').replaceChildren(...TABS.map(([id, n]) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', id === tab); b.onclick = () => { sfx.ui(); const was = tab; tab = id; ui.zoom = null; drawLook(); if (was === 'ppl' || id === 'ppl') preview(); else aim(); }; return b; })); drawTop();
  if (tab !== 'ppl') $('#kSub').replaceChildren(); if (tab === 'ppl') { $('#kNote').textContent = guest ? 'เจ้าของห้องแต่งบอทให้' : ''; $('#kOk').textContent = 'เรียบร้อย'; drawMan(); return; }
  const kind = tab === 'court' ? 'court' : tab === 'ball' ? 'ball' : 'kit', L = kind === 'court' ? VENUES : kind === 'ball' ? BALLS : KITS, cur = kind === 'kit' ? KITS.indexOf(k[t]) : idx(L, c[kind]); $('#kGrid').className = 'pick' + (kind === 'court' ? ' ct' : ''); $('#kNote').textContent = lock ? 'เจ้าของห้องเป็นคนเลือก' : ''; $('#kOk').textContent = 'เรียบร้อย';
  $('#kGrid').replaceChildren(...L.map((o, i) => { const b = document.createElement('button'), s = document.createElement('span'); s.textContent = o.n; b.append(img(pic(kind, i)), s); b.setAttribute('aria-pressed', i === cur); b.disabled = lock; b.onclick = () => { sfx.ui(); if (guest) { net.send(net.h, { t: 'set', kit: i }); return; } if (kind === 'kit') opt.kit = pickKit(opt.kit, t, i); else opt[kind] = i; store(); preview(); lobby ? cast() : drawLook(); }; return b; }));
}
addEventListener('resize', () => { if (ui.look) aim(); });
const link = () => location.origin + location.pathname + '?room=' + lobby.code + '&openExternalBrowser=1'; // ให้ LINE เปิดในเบราว์เซอร์จริง ไม่ใช่หน้าต่างในแอป
function drawLobby() {
  setTeams(lobby.host ? opt : lobby.opt); paintUI(); drawBar(); soon(); if (ui.look) drawLook();
  $('#code').textContent = lobby.code; $('#lStart').hidden = !lobby.host; $('#lWait').hidden = lobby.host; $('#lOpt').classList.toggle('ro', !lobby.host); drawOpts('#lOpt', lobby.host ? null : lobby.opt);
  for (const t of [0, 1]) { const u = $('#t' + t); u.replaceChildren(...lobby.slots.map((s, i) => s && s.team === t ? [s, i] : null).filter(Boolean).map(([s, i]) => { const b = document.createElement('button'); b.textContent = s.name + (i === lobby.you ? ' (ฉัน)' : ''); const can = lobby.host || i === lobby.you; b.disabled = !can; b.onclick = () => { sfx.ui(); if (lobby.host) { if (cnt(1 - t) < cap()) s.team = 1 - t; cast(); } else net.send(net.h, { t: 'set', team: 1 - t }); }; return b; })); const n = lobby.slots.filter(s => s && s.team === t).length, o = lobby.host ? opt : lobby.opt, c = o.size === 5 && o.gk ? 4 : o.size, e = document.createElement('i'); if (c > n) { e.textContent = `+ บอท ${c - n}`; u.append(e); } }
}
for (const n of $$('.nm')) n.oninput = () => { meInfo.name = n.value.trim().slice(0, 12); store(); };
const on = (q, f) => $(q).addEventListener('click', () => { unlock(); sfx.ui(); f(); });
on('#goBot', () => show('setup')); on('#kOk', () => { ui.look = null; V.cut = true; attract(); show(ui.back); if (lobby) drawLobby(); }); on('#goHost', () => hostRoom()); on('#goJoin', () => { preNet(true); joinUI(''); show('join'); $('#rc').focus(); }); on('#sGo', solo); on('#jGo', () => joinRoom($('#rc').value.trim(), !!byLink)); on('#lStart', startHost); on('#share', async () => { const l = link(); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'โต๊ะเล็กเดือด', text: 'มาเตะกัน รหัสห้อง ' + lobby.code, url: l }); else { await navigator.clipboard.writeText(l); toast('คัดลอกลิงก์แล้ว'); } } catch { toast(l); } });
for (const b of $$('.back')) b.addEventListener('click', () => { sfx.ui(); if (net) leave(); else show('home'); }); $('#rc').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom(e.target.value.trim()); });
let byLink = ''; function joinUI(code) { byLink = code; $('#rc').value = code; $('#rc').hidden = !!code; $('#jT').textContent = code ? 'เข้าห้อง ' + code : 'ใส่รหัสห้องของเพื่อน'; }
addEventListener('pagehide', () => net?.close());
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 120 }) : f => setTimeout(f, 70); function warm() { if (mode !== 'menu' || ui.look) { setTimeout(warm, 400); return; } if (V.warm()) idle(warm); else { warmed = true; if (!lobby && net === null) attract(); soon(); } }
// อยู่หน้าตั้งค่าหรือในห้องเฉย ๆ = เตรียมชุดกับสนามที่เลือกไว้ พอกดเริ่มจะได้ลงสนามทันที
let pq = null, pt = 0; function soon() { clearTimeout(pt); pt = setTimeout(() => { if (!warmed || mode !== 'menu' || ui.look || !V) return; const n = roomNames(); pq = V.prep({ ...mkCfg(n), ...(lobby && !lobby.host ? { size: lobby.opt.size, gk: +lobby.opt.gk } : {}) }, n); const go = () => { if (mode === 'menu' && pq && !pq.next().done) idle(go); }; idle(go); }, 350); }
const roomNames = () => lobby ? lobby.slots.filter(Boolean).map(who) : [meNow()];
$('#skip').addEventListener('pointerdown', e => { e.preventDefault(); if (skN <= 0) skN = 5; }); $('#skip').addEventListener('click', e => { if (!e.detail && skN <= 0) skN = 5; }); on('#quit', () => { pause = true; $('#pause').hidden = false; drawLive(); }); on('#pHelp', help); on('#goHelp', help); on('#hGo', () => { $('#help').hidden = true; }); on('#pGo', () => { pause = false; $('#pause').hidden = true; }); on('#pEnd', () => { pause = false; $('#pause').hidden = true; leave(); }); on('#again', () => { if (mode === 'host') startHost(); else solo(); }); on('#eMenu', () => { $('#end').hidden = true; leave(); });
function help() { $('#help').hidden = false; $('#help .hb').scrollTop = 0; }
// ปรับระดับโกลกับบอทได้ระหว่างแมตช์ (เฉพาะเล่นกับบอท)
function drawLive() {
  const e = $('#pOpt'); if (mode !== 'solo') { e.replaceChildren(autoRow(drawLive)); return; }
  e.replaceChildren(autoRow(drawLive), ...ROW.filter(([k]) => k === 'diff' || k === 'sp' || k === 'ul' || k === 'rp' || k === 'gk' && S.cfg.gk).map(([k, n, v]) => { const d = document.createElement('div'), l = document.createElement('span'), s = document.createElement('div'); d.className = 'row'; l.textContent = n; s.className = 'seg'; for (const [x, t] of v) { if (k === 'gk' && !x) continue; const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', +(S.cfg[k] ?? 1) === x); b.onclick = () => { S.cfg[k] = opt[k] = x; store(); sfx.ui(); drawLive(); }; s.append(b); } d.append(l, s); return d; }));
}
let ct; function setCam(n, quiet) { const o = V.cm | 0; cam = V.cm = (n + CAMS.length) % CAMS.length; if (quiet) return; if (o === 3 || cam === 3 || pause) V.cut = true; store(); sfx.ui(); const e = $('#cn'); e.textContent = 'มุมกล้อง: ' + CAMS[cam]; e.className = 'on'; clearTimeout(ct); ct = setTimeout(() => e.className = '', 1500); }
$('#cam').addEventListener('pointerdown', e => { e.preventDefault(); unlock(); setCam(cam + 1); }); $('#cam').addEventListener('click', e => { if (!e.detail) setCam(cam + 1); $('#cam').blur(); }); // pointerdown: กดได้แม้นิ้วซ้ายดันจอยค้างอยู่
function setMute(v) { mt = v; mute(mt); store(); $('#snd').textContent = mt ? 'เปิดเสียง' : 'ปิดเสียง'; const b = $('#mute'); b.setAttribute('aria-pressed', mt); b.setAttribute('aria-label', mt ? 'เปิดเสียง' : 'ปิดเสียง'); b.title = (mt ? 'เปิดเสียง' : 'ปิดเสียง') + ' (M)'; }
for (const q of ['#snd', '#mute']) $(q).addEventListener('click', () => { unlock(); setMute(!mt); sfx.ui(); $(q).blur(); }); setMute(mt); addEventListener('pointerdown', unlock, { once: true });

// ---------- เปิดเครื่อง ----------
(async () => {
  try { const gf = $('#gf'); await Promise.race([new Promise(r => { if (!gf || gf.media === 'all') r(); else { gf.addEventListener('load', r); gf.addEventListener('error', r); } }).then(() => Promise.all(['โต9', 'A1'].map(t => document.fonts.load('700 20px "Chakra Petch"', t)))), new Promise(r => setTimeout(r, 2500))]); } catch { /* ใช้ฟอนต์สำรอง */ }
  await new Promise(r => setTimeout(r, 30)); V = new View($('#c')); setCam(cam, true); attract(); try { await Promise.race([V.compile(), new Promise(r => setTimeout(r, 2500))]); } catch { /* เครื่องไม่รองรับก็คอมไพล์ตอนวาด */ } $('#load').remove(); $('#ver').textContent = `v${VER} · ${DATE}`; const q = new URLSearchParams(location.search), room = q.get('room'); show('home'); if (!canNet()) document.body.classList.add('nonet'); requestAnimationFrame(frame); setTimeout(warm, 250); if (/^\d{4}$/.test(room || '') && canNet()) { joinUI(room); show('join'); preNet(true); if (meInfo.name) joinRoom(room, true); } else setTimeout(preNet, 1500);
  Object.assign(window, { G: { stats: null, get S() { return S; }, V, ui, opt, solo, hostRoom, joinRoom, startHost, get lobby() { return lobby; }, get net() { return net; }, get mode() { return mode; }, get hist() { return hist; }, get me() { return me; }, get warmed() { return warmed; }, tick, A, inp, step } });
})();
