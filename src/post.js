// ภาพหลังวาดฉาก: แสงฟุ้ง + ฉากหลังเบลอตามระยะ + เกรดสีแบบกล้องถ่ายทอดสด
// lv 2 = ครบ, 1 = ไม่เบลอฉากหลัง, 0 = เกรดสีอย่างเดียว · เครื่องที่วาดแบบนี้ไม่ได้จะกลับไปวาดตรงเอง (off)
import * as T from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
// bg: รอบแรก = นับเฉพาะพิกเซลที่อยู่หลังจุดโฟกัส, รอบสอง = ถ่วงตามที่นับไว้ → ขอบตัวนักเตะไม่ฟุ้งเป็นรัศมีบนฉากหลัง
const BLUR = 'varying vec2 u;uniform sampler2D t;uniform highp sampler2D z;uniform vec2 d;uniform float th,bg,n,f,fo;void main(){vec3 s=vec3(0.);float w=0.,al=0.;for(int i=-4;i<=4;i++){vec2 p=u+d*float(i);float k=exp(-float(i*i)*.11);vec4 q=texture2D(t,p);vec3 c=clamp(q.rgb,0.,9.);if(c.r!=c.r||c.g!=c.g||c.b!=c.b)c=vec3(0.);float g=1.;if(bg>1.5)g=q.a+.004;else if(bg>.5){float e=texture2D(z,p).r;g=mix(.01,1.,smoothstep(fo+2.,fo+5.,n*f/(f-e*(f-n))));}al+=g*k;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*1.9,l);}s+=c*k*g;w+=k*g;}gl_FragColor=vec4(s/w,al/5.8);}';
const FIN = `varying vec2 u;uniform sampler2D t,h,b;uniform highp sampler2D z;uniform float n,f,fo,tm,asp,dof,bl;
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);vec3 v=A*(c*1.7);return clamp(B*((v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081)),0.,1.);}
void main(){vec3 c=max(texture2D(t,u).rgb,0.);
if(dof>0.){float d=texture2D(z,u).r,D=n*f/(f-d*(f-n)),k=dof*(clamp((D-fo-4.4)/13.,0.,1.)+clamp((fo-5.8-D)/4.,0.,.6));c=mix(c,texture2D(h,u).rgb,smoothstep(0.,.6,k));}
if(bl>0.)c+=texture2D(b,u).rgb*bl;c=aces(c);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.88);c=mix(c,c*c*(3.-2.*c),.28);c*=mix(vec3(.955,.99,1.045),vec3(1.035,1.,.955),smoothstep(.12,.72,l));
vec2 q=(u-.5)*vec2(asp>1.?1.:.8,1.);c*=1.-.55*pow(dot(q,q)*1.75,1.25);
vec3 s=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));s+=(fract(sin(dot(gl_FragCoord.xy+fract(tm)*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.014;gl_FragColor=vec4(s,1.);}`;
export class Post {
  constructor(r, samples = 4) {
    this.r = r; this.off = false; this.fn = 0; this.ok = 0; const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, V = () => ({ value: null }), N = v => ({ value: v });
    if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float')) { this.off = true; return; }
    this.a = new T.WebGLRenderTarget(4, 4, { ...o, samples }); this.a.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); const rt = () => new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }); this.h = rt(); this.h2 = rt(); this.b = rt(); this.b2 = rt();
    const m = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }); this.mb = m(BLUR, { t: V(), d: N(new T.Vector2()), th: N(0), z: V(), bg: N(0), n: N(.3), f: N(140), fo: N(14) }); this.mf = m(FIN, { t: V(), h: V(), b: V(), z: V(), n: N(.3), f: N(140), fo: N(14), tm: N(0), asp: N(1), dof: N(1), bl: N(.3) });
    this.s = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.mb); this.q.frustumCulled = false; this.s.add(this.q); this.c = new T.Camera();
  }
  size(w, h) { if (this.off) return; this.a.setSize(w, h); const g = (t, k) => t.setSize(Math.max(8, w / k | 0), Math.max(8, h / k | 0)); g(this.h, 2.5); g(this.h2, 2.5); g(this.b, 6); g(this.b2, 6); this.mf.uniforms.asp.value = w / h; }
  compile() { if (this.off) return; const r = this.r; for (const [m, to] of [[this.mb, this.h], [this.mf, null]]) { this.q.material = m; r.setRenderTarget(to); r.compile(this.s, this.c); } }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  blur(from, to, x, y, th = 0, bg = 0) { const u = this.mb.uniforms; u.bg.value = bg; u.t.value = from.texture; u.d.value.set(x / to.width, y / to.height); u.th.value = th; this.pass(this.mb, to); }
  draw(sc, c, lv, fo, t, dof) {
    const r = this.r; if (this.off) { r.render(sc, c); return; } r.setRenderTarget(this.a); r.render(sc, c); const sh = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
    if (lv > 1) { const u = this.mb.uniforms; u.z.value = this.a.depthTexture; u.n.value = c.near; u.f.value = c.far; u.fo.value = fo; this.blur(this.a, this.h2, 1, 0, 0, 1); this.blur(this.h2, this.h, 0, 1, 0, 2); }
    if (lv > 0) { this.blur(this.a, this.b2, 1, 0, 1.45); this.blur(this.b2, this.b, 0, 1.3); this.blur(this.b, this.b2, 2.6, 0); this.blur(this.b2, this.b, 0, 2.6); }
    const u = this.mf.uniforms; u.t.value = this.a.texture; u.h.value = this.h.texture; u.b.value = this.b.texture; u.z.value = this.a.depthTexture; u.n.value = c.near; u.f.value = c.far; u.fo.value = fo; u.tm.value = t; u.dof.value = lv > 1 ? dof : 0; u.bl.value = lv > 0 ? .32 : 0; this.pass(this.mf, null); r.shadowMap.needsUpdate = sh;
    if (this.ok < 3 && ++this.fn % 12 === 0) this.check(sc, c); // เครื่องที่วาดลงเท็กซ์เจอร์แล้วได้จอดำ → เลิกใช้
  }
  check(sc, c) { const g = this.r.getContext(); if (g.isContextLost()) return; const p = new Uint8Array(4), W = g.drawingBufferWidth, H = g.drawingBufferHeight; let v = 0; for (const [x, y] of [[.5, .5], [.3, .4], [.7, .35], [.5, .2], [.2, .25]]) { g.readPixels(W * x | 0, H * y | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); v = Math.max(v, p[0], p[1], p[2]); } if (v > 9) this.ok++; else { this.bad = (this.bad || 0) + 1; if (this.bad > 1) { this.off = true; this.r.render(sc, c); } } }
}
