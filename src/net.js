// ออนไลน์แบบเครื่องต่อเครื่อง (WebRTC): คนเปิดห้อง = เซิร์ฟเวอร์ · ใช้ตัวกลางฟรีแค่ตอนจับคู่ด้วยรหัสห้อง
const PJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', PRE = 'toelekdueat-v110-', LAG = +(new URLSearchParams(location.search).get('lag') || 0);
export const canNet = () => typeof RTCPeerConnection !== 'undefined' && !(window.claude && window.claude.use);
const later = f => LAG ? setTimeout(f, LAG * (.8 + Math.random() * .4)) : f();
let lib; const load = () => lib ??= window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = PJS; s.onload = ok; s.onerror = () => { lib = null; no(new Error('โหลดตัวเชื่อมต่อไม่ได้ เช็คเน็ตแล้วลองใหม่')); }; document.head.append(s); });
// STUN สองเจ้าช่วยหาทางต่อตรงถึงกัน (TURN ฟรีของ PeerJS ปิดไปแล้ว เช็ค 2026-12-23 จึงไม่ใส่)
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], sdpSemantics: 'unified-plan' };
const mk = id => new window.Peer(id, { debug: 0, config: ICE }); let pre = null;
// ต่อกับตัวกลางรอไว้ก่อนคนกดเข้าห้อง กดปุ๊บเข้าได้เลย
export const preNet = full => { if (!canNet() || pre) return; if (!full) { load().catch(() => {}); return; } pre = load().then(() => new Promise((ok, no) => { const p = mk(undefined), t = setTimeout(no, 12000); p.once('open', () => { clearTimeout(t); ok(p); }); p.once('error', () => { clearTimeout(t); no(); }); })).catch(() => { pre = null; }); };
const fault = (type, m) => Object.assign(new Error(m), { type });
export class Net {
  constructor(on) { this.on = on; this.cs = []; this.peer = null; this.closed = false; }
  async open(id) {
    await load(); let was = null; if (!id && pre) { was = await pre; pre = null; if (was && (was.destroyed || was.disconnected)) was = null; } return new Promise((ok, no) => {
      const p = this.peer = was || mk(id), t = setTimeout(() => no(fault('slow', 'เชื่อมต่อตัวกลางไม่ได้ ลองใหม่อีกครั้ง')), 12000); let up = !!was;
      p.on('open', () => { clearTimeout(t); up = true; ok(p); }); p.on('error', e => { clearTimeout(t); const m = fault(e.type, { 'unavailable-id': 'รหัสห้องนี้มีคนใช้อยู่ ลองใหม่อีกครั้ง', 'peer-unavailable': 'ไม่พบห้องนี้ เช็ครหัสอีกที', network: 'เน็ตหลุดจากตัวกลาง' }[e.type] || e.message); no(m); this.fail?.(m); if (up && e.type === 'unavailable-id') this.on.lost?.(); }); if (was) { clearTimeout(t); ok(p); } p.on('disconnected', () => { if (!this.closed && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { /* ลองใหม่รอบหน้า */ } }, 1500); });
    });
  }
  async host(code) { const p = await this.open(PRE + code); p.on('connection', c => this.wire(c)); }
  async join(code) { const p = await this.open(undefined); return new Promise((ok, no) => { this.fail = no; const c = p.connect(PRE + code, { reliable: true }), t = setTimeout(() => no(fault('ice', 'เน็ตสองเครื่องนี้ต่อตรงกันไม่ได้ ให้คนอื่นเปิดห้องแทน หรือใช้ Wi-Fi เดียวกัน')), 15000); this.wire(c, () => { clearTimeout(t); this.fail = null; ok(c); }); }); }
  wire(c, ready) {
    c.on('open', () => {
      if (!this.cs.includes(c)) this.cs.push(c); const pc = c.peerConnection; c.seen = performance.now(); c.rtt = 0;
      try { const f = c.fast = pc.createDataChannel('f', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); f.binaryType = 'arraybuffer'; f.onmessage = e => later(() => this.bin(c, e.data)); } catch { c.fast = null; }
      pc.addEventListener('iceconnectionstatechange', () => { if (pc.iceConnectionState === 'failed') this.drop(c); }); ready?.(); this.on.open?.(c);
    });
    c.on('data', d => { c.seen = performance.now(); if (d instanceof ArrayBuffer || ArrayBuffer.isView(d)) later(() => this.bin(c, d instanceof ArrayBuffer ? d : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength))); else later(() => this.on.msg?.(c, d)); }); c.on('close', () => this.drop(c));
  }
  bin(c, buf) { c.seen = performance.now(); const v = new DataView(buf), k = v.getUint8(0); if (k === 3) { v.setUint8(0, 4); this.fast(c, buf); } else if (k === 4) { const r = performance.now() - v.getFloat64(4); c.rtt = c.rtt ? (r < c.rtt ? r : c.rtt * .75 + r * .25) : r; } else this.on.bin?.(c, k, buf); }
  ping() { for (const c of this.cs) { const b = new ArrayBuffer(12), v = new DataView(b); v.setUint8(0, 3); v.setFloat64(4, performance.now()); this.fast(c, b); if (performance.now() - c.seen > 9000) this.drop(c); } }
  drop(c) { const i = this.cs.indexOf(c); if (i < 0) return; this.cs.splice(i, 1); try { c.close(); } catch { /* ปิดไปแล้ว */ } this.on.close?.(c); }
  fast(c, buf) { const f = c.fast; try { if (f && f.readyState === 'open') { if (f.bufferedAmount < 24000) f.send(buf); } else if (c.open) c.send(buf); } catch { /* แพ็กเก็ตเดียวหายไม่เป็นไร */ } }
  send(c, o) { try { c.send(o); } catch { /* จะโดน drop เองถ้าหลุดจริง */ } }
  all(o) { for (const c of this.cs) this.send(c, o); }
  close() { this.closed = true; for (const c of [...this.cs]) try { c.close(); } catch { /* ปิดไปแล้ว */ } this.cs = []; try { this.peer?.destroy(); } catch { /* ปิดไปแล้ว */ } }
}
