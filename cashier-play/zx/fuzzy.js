/* ===== مقارنة الخطوط غير الواضحة بأرقام المواد المسجلة (1.2.7) =====
   حين لا تُقرأ الخطوط لصغرها: نرسم شكل خطوط كل رقم مسجل ونقارنه بما تراه الكاميرا. لا يُقبل إلا تطابق عالٍ يتقدم بوضوح على غيره */
const Fuzzy = (() => {
  const C128 = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(/.{6}/g), STOP = '2331112';
  const Lc = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const inv = (s) => s.replace(/./g, (c) => c === '0' ? '1' : '0'), rev = (s) => [...s].reverse().join(''), runs = (w) => { let s = '', b = 1; for (const c of w) { s += String(b).repeat(+c); b ^= 1; } return s; };
  const ean = (c) => { let s = '101'; if (c.length === 8) { for (let i = 0; i < 4; i++) s += Lc[+c[i]]; s += '01010'; for (let i = 4; i < 8; i++) s += inv(Lc[+c[i]]); return s + '101'; } const p = PAR[+c[0]]; for (let i = 0; i < 6; i++) { const l = Lc[+c[i + 1]]; s += p[i] === 'L' ? l : rev(inv(l)); } s += '01010'; for (let i = 7; i < 13; i++) s += inv(Lc[+c[i]]); return s + '101'; };
  const c128 = (v) => { let k = v[0]; for (let i = 1; i < v.length; i++) k += v[i] * i; return v.concat(k % 103).map((x) => runs(C128[x])).join('') + runs(STOP); };
  const okEan = (c) => { let s = 0; const n = c.length - 1; for (let i = 0; i < n; i++) s += +c[n - 1 - i] * (i % 2 ? 1 : 3); return (10 - s % 10) % 10 === +c[n]; };
  /* الأشكال الممكنة لخطوط الرقم نفسه */
  function shapes(c) {
    const o = [], num = /^\d+$/.test(c); if (c.length < 5 || c.length > 20 || !/^[\x20-\x7e]+$/.test(c)) return o;
    if (num && c.length === 12 && okEan(c)) o.push(ean('0' + c)); if (num && (c.length === 13 || c.length === 8) && okEan(c)) { o.push(ean(c)); return o; }
    const two = (s) => s.match(/../g).map(Number), B = [...c].map((x) => x.charCodeAt(0) - 32);
    if (num && c.length % 2 === 0) o.push(c128([105, ...two(c)])); if (num && c.length % 2) { o.push(c128([105, ...two(c.slice(0, -1)), 100, B[B.length - 1]])); o.push(c128([104, B[0], 99, ...two(c.slice(1))])); }
    o.push(c128([104, ...B])); return o;
  }
  const norm = (a) => { let s = 0, q = 0; for (const v of a) s += v; s /= a.length; for (let i = 0; i < a.length; i++) { a[i] -= s; q += a[i] * a[i]; } q = Math.sqrt(q) || 1; for (let i = 0; i < a.length; i++) a[i] /= q; return a; };
  /* شكل الخطوط كما تظهر عبر عدسة غير حادة: K نقاط لكل وحدة */
  const K = 4, cache = new Map();
  function blurred(bits, sg) {
    const n = bits.length, a = new Float32Array(n * K), r = Math.ceil(sg * 3 * K), g = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sg * sg * K * K)); g.push(v); t += v; }
    for (let i = 0; i < a.length; i++) { let s = 0; for (let j = -r; j <= r; j++) { const k = i + j; if (k >= 0 && k < a.length && bits[k / K | 0] === '1') s += g[j + r]; } a[i] = -s / t; } return norm(a);
  }
  const SG = [.3, .45, .6, .8, 1.05], MID = 2, TOP = 8, BOW = [-.035, 0, .035];
  function tmpl(c) { let t = cache.get(c); if (!t) { t = shapes(c).map((b) => ({ n: b.length, b, t: { [MID]: blurred(b, SG[MID]) } })); cache.set(c, t); } return t; }
  const all = (t) => { for (let i = 0; i < SG.length; i++) t.t[i] ||= blurred(t.b, SG[i]); };
  /* مكان الباركود: منطقة تتبدل فيها الإضاءة أفقياً كثيراً ولا تتبدل عمودياً */
  function find(g, W, H) {
    const S = 8, w = W / S | 0, h = H / S | 0, m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let gx = 0, gy = 0; for (let j = 0; j < S; j += 2) for (let i = 0; i < S; i++) { const p = (y * S + j) * W + x * S + i, X = x * S + i, Y = y * S + j; if (X < W - 1) gx += Math.abs(g[p + 1] - g[p]); if (Y < H - 2) gy += Math.abs(g[p + 2 * W] - g[p]) / 2; } if (gx > 32 * 7 && gx > gy * 2.2) m[y * w + x] = 1; }
    /* سد الفجوات الأفقية */
    for (let y = 0; y < h; y++) { let l = -9; for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x - l > 1 && x - l <= 3) for (let k = l + 1; k < x; k++) m[y * w + k] = 1; l = x; } }
    const seen = new Uint8Array(w * h), out = [];
    for (let i = 0; i < m.length; i++) { if (!m[i] || seen[i]) continue; const st = [i]; seen[i] = 1; let n = 0, a = w, b = 0, c = h, d = 0; while (st.length) { const p = st.pop(), x = p % w, y = p / w | 0; n++; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (X >= 0 && Y >= 0 && X < w && Y < h) { const q = Y * w + X; if (m[q] && !seen[q]) { seen[q] = 1; st.push(q); } } } if (n > 12 && b - a > 6 && d - c >= 1 && b - a > (d - c) * .5) out.push({ n, x: a * S, y: c * S, w: (b - a + 1) * S, h: (d - c + 1) * S }); }
    return out.sort((a, b) => b.n - a.n).slice(0, 4);
  }
  /* خط قراءة مائل بميل الباركود، متوسط عدة أسطر */
  function line(g, W, H, x0, x1, yc, slope, half) {
    const n = x1 - x0, a = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = -half; j <= half; j++) { const y = Math.round(yc + j), x = x0 + i + slope * j; const X = Math.floor(x), f = x - X; if (y < 0 || y >= H || X < 0 || X >= W - 1) continue; s += g[y * W + X] * (1 - f) + g[y * W + X + 1] * f; c++; } a[i] = c ? s / c : 0; } return a;
  }
  /* الميل: أكثر اتجاه تبقى فيه الخطوط حادة بعد الجمع */
  function slopeOf(g, W, H, r) { let best = 0, bv = -1; const half = Math.max(2, Math.min(14, r.h * .3 | 0)); for (let s = -.36; s <= .361; s += .04) { const a = line(g, W, H, r.x, r.x + r.w, r.y + r.h / 2, s, half); let v = 0; for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1]; v += d * d; } if (v > bv) { bv = v; best = s; } } return best; }
  /* حدود الخطوط: أول انتقال إلى الأسود من هامش أبيض وآخره */
  /* عرض الهامش الأبيض غير معروف مسبقاً، فنجرب أكثر من احتمال ونعتمد الأقرب */
  function ends(a) {
    const s = [...a].sort((x, y) => x - y), lo = s[s.length * .1 | 0], hi = s[s.length * .92 | 0], th = (lo + hi) / 2, out = []; if (hi - lo < 25) return out;
    const cross = (i, j) => i + (a[i] - th) / ((a[i] - a[j]) || 1) * (j - i), n = a.length, side = (gap, d) => { let last = -1, run = 0; for (let i = n >> 1; i >= 0 && i < n; i += d) { if (a[i] < th) { last = i; run = 0; } else if (++run > gap) return last < 0 ? -1 : cross(last, last + d); } return -1; };
    for (const f of [.022, .032, .045, .06]) { const g = Math.max(4, n * f), l = side(g, -1), r = side(g, 1); if (l < 0 || r < 0 || r - l < 50 || out.some((e) => Math.abs(e[0] - l) + Math.abs(e[1] - r) < 2)) continue; out.push([l, r]); } return out;
  }
  function sample(a, l, r, n, bow) { const o = new Float32Array(n); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = l + (u + bow * u * (1 - u)) * (r - l) - .5, X = Math.floor(x), f = x - X; o[i] = X < 0 ? a[0] : X >= a.length - 1 ? a[a.length - 1] : a[X] * (1 - f) + a[X + 1] * f; } return norm(flatLight(o)); }
  /* إزالة تدرج الإضاءة */
  function flatLight(o) { const n = o.length; let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sx += i; sy += o[i]; sxy += i * o[i]; sxx += i * i; } const b = (n * sxy - sx * sy) / (n * sxx - sx * sx); for (let i = 0; i < n; i++) o[i] -= b * i; return o; }
  const dot = (a, b, back) => { let s = 0; const n = a.length; if (back) for (let i = 0; i < n; i++) s += a[i] * b[n - 1 - i]; else for (let i = 0; i < n; i++) s += a[i] * b[i]; return s; };
  function rank(a, e, codes) {
    const len = e[1] - e[0], by = new Map(), list = [];
    codes.forEach((c) => tmpl(c).forEach((t) => { const pm = len / t.n; if (pm < .85 || pm > 8) return; if (!by.has(t.n)) by.set(t.n, BOW.map((w) => sample(a, e[0], e[1], t.n * K, w))); const q = { c, t, back: false, bow: 0, s: -1 };
      by.get(t.n).forEach((p, i) => { const f = dot(p, t.t[MID]), r = dot(p, t.t[MID], 1); if (f > q.s) { q.s = f; q.back = false; q.bow = BOW[i]; } if (r > q.s) { q.s = r; q.back = true; q.bow = BOW[i]; } }); list.push(q); }));
    list.sort((x, y) => y.s - x.s); const top = list.slice(0, TOP);
    top.forEach((o) => { all(o.t); const pm = len / o.t.n, N = o.t.n * K; let ti = MID; const tryAt = (q) => { const p = sample(a, q[0], q[1], N, q[2]); let m = -1; for (let i = 0; i < SG.length; i++) { const v = dot(p, o.t.t[i], o.back); if (v > m) { m = v; ti = i; } } return m; };
      let P = [e[0], e[1], o.bow], st = [pm * .8, pm * .8, .015], best = tryAt(P), bt = ti; for (let k = 0; k < 9; k++) { let up = false; for (let d = 0; d < 3; d++) for (const g of [-1, 1]) { const q = P.slice(); q[d] += g * st[d]; const v = tryAt(q); if (v > best) { best = v; P = q; bt = ti; up = true; } } if (!up) st = st.map((x) => x * .5); } o.s = best; o.pm = (P[1] - P[0]) / o.t.n;
      /* أكبر اختلاف في موضع واحد: رقم واحد مختلف يظهر هنا وإن كان التشابه الكلي عالياً */
      const p = sample(a, P[0], P[1], N, P[2]), t = o.t.t[bt]; let w = 0, sum = 0; const L = 11 * K, d2 = new Float32Array(N); for (let i = 0; i < N; i++) { const v = p[i] - t[o.back ? N - 1 - i : i] * best; d2[i] = v * v * N; } for (let i = 0; i < N; i++) { sum += d2[i]; if (i >= L) sum -= d2[i - L]; if (i >= L - 1) w = Math.max(w, sum / L); } o.w = Math.sqrt(w); });
    top.sort((x, y) => y.s - x.s); return top;
  }
  function match(im, codes, opt) {
    const { data: d, width: W, height: H } = im, g = new Float32Array(W * H); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; const o = opt || {}, dbg = [];
    const regs = find(g, W, H); for (const r of regs) {
      const sl = slopeOf(g, W, H, r), pad = Math.max(12, r.w * .12) | 0, x0 = Math.max(0, r.x - pad), x1 = Math.min(W, r.x + r.w + pad), votes = [];
      for (const f of [.3, .5, .7]) { const a = line(g, W, H, x0, x1, r.y + r.h * f, sl, Math.max(1, Math.min(6, r.h * .1 | 0))), t = ends(a).flatMap((e) => rank(a, e, codes)).sort((x, y) => y.s - x.s); if (!t.length) continue; const other = t.find((x) => x.c !== t[0].c); votes.push({ c: t[0].c, s: t[0].s, w: t[0].w, gap: t[0].s - (other ? other.s : 0), pm: t[0].pm }); }
      if (o.dbg) dbg.push({ r, sl, votes }); if (votes.length < 2) continue;
      const c = votes[0].c, same = votes.filter((v) => v.c === c); if (same.length !== votes.length) continue; const w = same.reduce((q, v) => q + v.w, 0) / same.length, s = same.reduce((q, v) => q + v.s, 0) / same.length, gap = Math.min(...same.map((v) => v.gap));
      if (s >= (o.min || .93) && gap >= (o.gap || .05) && w <= (o.w || .5)) return { c, s, w, gap, b: { x: r.x, y: r.y, width: r.w, height: r.h }, dbg, regs };
    }
    return o.dbg ? { dbg, regs } : null;
  }
  return { match, shapes, find };
})();
let CODES = [];
onmessage = ({ data: d }) => { if (d.codes) { CODES = d.codes; return; } let r = null; try { const m = CODES.length && Fuzzy.match({ data: new Uint8ClampedArray(d.buf), width: d.w, height: d.h }, CODES, { min: .93, w: .4, gap: .05, dbg: 1 }); r = { c: m && m.c || '', b: m && m.b, regs: m && m.regs || [] }; } catch (e) {} postMessage({ id: d.id, r }); };
