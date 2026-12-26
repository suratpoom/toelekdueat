// บอลบนจอเพื่อน: เดาไม่ได้ว่าคนจริงอีกเครื่องจะหักทางไหน ถ้าวาดบอลจากการเดาล้วนๆ บอลจะไถลกลับทุกครั้งที่ข้อมูลจริงมาถึง
// ตอนคนจริงอีกเครื่องเลี้ยงอยู่ จึงวาดบอลเทียบกับเท้าเขาจากข้อมูลจริง (ช้ากว่าราว 0.1 วิ) นอกนั้นใช้ตำแหน่งที่เดา ส่วนต่างตอนข้อมูลจริงมาถึงหรือตอนสลับวิธี ค่อยๆ คลายให้หมดใน T วินาที
const M = 64, min = Math.min, max = Math.max, hyp = Math.hypot;
export class NetBall {
  constructor(lag = 4, T = .35) { this.L = lag; this.T = T; this.E = Array.from({ length: M }, () => ({ t: -1, own: -1, x: 0, y: 0, z: 0, p: new Float32Array(24) })); this.reset(); }
  reset() { for (const e of this.E) e.t = -1; this.auth = -1; this.lo = this.a = this.c = 0; this.o = -1; this.e = [0, 0, 0]; this.k = 0; this.d0 = null; }
  ent(t) { const e = this.E[t % M]; return e.t === t ? e : null; }
  rel(px, s = 0) { // ตำแหน่งบอลเทียบเท้าคนครอง ณ เวลา c (s = เศษจังหวะของเฟรมภาพ)
    const o = this.o, j = o * 2, t = max(this.lo, min(this.auth, this.c + s)); let i = Math.floor(t), a = null, b = null; for (let k = i; k >= this.lo && !a; k--) a = this.ent(k); for (let k = i + 1; k <= this.auth && !b; k++) b = this.ent(k); a ??= b; b ??= a; const q = px(o); if (!a) return null; const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0, L = (u, v) => u + (v - u) * k;
    return [q[0] + L(a.x - a.p[j], b.x - b.p[j]), L(a.y, b.y), q[1] + L(a.z - a.p[j + 1], b.z - b.p[j + 1])];
  }
  pos(px, pb, s) { return this.o >= 0 && this.rel(px, s) || pb; }
  off() { const f = max(0, 1 - this.k / this.T); return this.e.map(v => v * f); }
  add(p, q) { const c = this.off(), d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], L = hyp(...d); if (L < 1e-4) return; this.e = c.map((v, i) => v + d[i]); if (L > 2.6 || hyp(...this.e) > 3.5) this.e = [0, 0, 0]; this.k = 0; } // ห่างเกินไป (เพิ่งสลับแอปกลับมา) = ไปที่จริงเลย
  before(px, pb) { this.d0 = this.auth >= 0 ? this.pos(px, pb) : null; } // ก่อนรับแพ็กเก็ต
  base(S) { const t = S.m.tick; if (this.auth < 0 || t < this.auth || t > this.auth + 40) { const d = this.d0; this.reset(); this.d0 = d; this.lo = t; this.c = t - this.L; } this.auth = t; this.a = 0; this.lo = max(this.lo, t - 40); const e = this.E[t % M]; e.t = t; e.own = S.b.own; e.x = S.b.x; e.y = S.b.y; e.z = S.b.z; S.p.forEach((k, i) => { e.p[i * 2] = k.x; e.p[i * 2 + 1] = k.z; }); }
  after(S, me, px, pb) { if (!this.d0) return; if (S.m.phase === 0) { this.e = [0, 0, 0]; this.o = -1; } else this.sw(S, me, px, pb, this.d0); this.d0 = null; }
  sw(S, me, px, pb, from) { // เลือกวิธีวาด แล้วเก็บส่วนต่างไว้คลาย
    const o = S.b.own, far = o >= 0 && S.p[o].hum >= 0 && S.p[o].hum !== me && S.m.phase === 1; let n = far ? this.o === o ? o : -2 : -1; if (n === -2) { let e = null; for (let k = Math.floor(min(this.c, this.auth)); k >= this.lo && !e; k--) e = this.ent(k); n = e && e.own === o ? o : -1; }
    if (n === this.o && !from) return; const d = from || this.pos(px, pb); this.o = n; this.add(d, this.pos(px, pb));
  }
  tick(S, me, px, pb) { if (this.auth < 0) return; this.a++; const d = this.auth + this.a - this.L - this.c - 1; this.c += 1 + (Math.abs(d) > 15 ? d : max(-.35, min(.35, d * .1))); this.sw(S, me, px, pb); }
  draw(dt, px, pb, s = 0) { this.k += dt; const p = this.pos(px, pb, s), e = this.off(); return [p[0] + e[0], p[1] + e[1], p[2] + e[2]]; }
}
