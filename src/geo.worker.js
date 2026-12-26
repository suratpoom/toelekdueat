// ปั้นโมเดลและคิดความนูนของผ้ากับผิวนอกเธรดหลัก ภาพจะได้ไม่สะดุด
import { buildBody, buildHead, buildHair, FACE } from './body.js';
import { bodyBump, headBump, facePx } from './bump.js';
onmessage = ({ data: { key, kind, id, a, b, L } }) => {
  if (kind === 'hb') { const px = facePx(L, a); postMessage({ key, px, face: 1 }, [px.buffer]); return; }
  if (kind === 'nb' || kind === 'nh') { const px = kind === 'nb' ? bodyBump(!!id, a) : headBump(a); postMessage({ key, px, n: a }, [px.buffer]); return; }
  const g = kind === 'b' ? buildBody(a, !!id) : kind === 'h' ? buildHead(FACE[id], a) : buildHair(id, a, b), at = {}, mv = new Set();
  for (const [n, t] of Object.entries(g.attributes)) { at[n] = [t.array, t.itemSize, t.normalized]; mv.add(t.array.buffer); } mv.add(g.index.array.buffer);
  postMessage({ key, at, ix: g.index.array }, [...mv]);
};
postMessage({ ok: 1 });
