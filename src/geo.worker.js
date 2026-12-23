// ปั้นโมเดลละเอียดนอกเธรดหลัก ภาพจะได้ไม่สะดุด
import { buildBody, buildHead, buildHair, FACE } from './body.js';
onmessage = ({ data: { key, kind, id, a, b } }) => {
  const g = kind === 'b' ? buildBody(a, !!id) : kind === 'h' ? buildHead(FACE[id], a) : buildHair(id, a, b), at = {}, mv = new Set();
  for (const [n, t] of Object.entries(g.attributes)) { at[n] = [t.array, t.itemSize, t.normalized]; mv.add(t.array.buffer); } mv.add(g.index.array.buffer);
  postMessage({ key, at, ix: g.index.array }, [...mv]);
};
postMessage({ ok: 1 });
