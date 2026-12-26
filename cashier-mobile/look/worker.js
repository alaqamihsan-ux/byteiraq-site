/* التعرف على المواد من شكلها، في الخلفية وداخل الهاتف: صورة 224×224 ← بصمة 320 رقماً (128 للشكل و192 للون) */
const S = 224, MEAN = [.485, .456, .406], STD = [.229, .224, .225], NC = 192;
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
const ready = (async () => {
  const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); };
  const [w, m] = await Promise.all([get(WebAssembly.validate(SIMD) ? 'look.wasm' : 'plain.wasm'), get('model.bin')]);
  const e = (await WebAssembly.instantiate(w, {})).instance.exports, p = e.alloc(m.byteLength); new Uint8Array(e.memory.buffer, p, m.byteLength).set(new Uint8Array(m)); e.init(p); return e;
})();
const unit = (a) => { let s = 0; for (const x of a) s += x * x; s = Math.sqrt(s) || 1; return a.map((x) => x / s); };
function print(e, d) {
  const L = S + 2, x = new Float32Array(e.memory.buffer, e.input(), 3 * L * L), h = new Float32Array(NC);
  for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) {
    const k = (y * S + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2], o = (y + 1) * L + i + 1; x[o] = (r / 255 - MEAN[0]) / STD[0]; x[o + L * L] = (g / 255 - MEAN[1]) / STD[1]; x[o + 2 * L * L] = (b / 255 - MEAN[2]) / STD[2];
    if (!(y & 1) && !(i & 1)) { const s = r + g + b + 30, u = Math.min(.999, Math.max(0, (r - g) / s * 1.2 + .5)), v = Math.min(.999, Math.max(0, (g - b) / s * 1.2 + .5)), t = Math.min(2, Math.floor((.3 * r + .59 * g + .11 * b) / 86)); h[(Math.floor(u * 8) * 8 + Math.floor(v * 8)) * 3 + t]++; }
  }
  const f = unit(new Float32Array(e.memory.buffer, e.run(), 128).slice()), c = unit(h.map(Math.sqrt)), q = new Int8Array(128 + NC); f.forEach((v, i) => q[i] = Math.round(Math.max(-1, Math.min(1, v)) * 127)); c.forEach((v, i) => q[128 + i] = Math.round(v * 127)); return q;
}
if (typeof postMessage === 'function') {
  ready.then((e) => { const d = new Uint8ClampedArray(S * S * 4).fill(120); print(e, d); const t = performance.now(); print(e, d); postMessage({ ready: 1, ms: performance.now() - t }); }, (x) => postMessage({ dead: String(x) }));
  onmessage = async (m) => { try { const t = performance.now(), q = print(await ready, new Uint8ClampedArray(m.data.buf)); postMessage({ id: m.data.id, q, ms: performance.now() - t }); } catch (x) { postMessage({ id: m.data.id, dead: String(x) }); } };
}
