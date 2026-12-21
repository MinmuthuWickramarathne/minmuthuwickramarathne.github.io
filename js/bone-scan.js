/*
 * bone-scan.js - interactive synthetic whole-body bone scan (home page)
 * Author: Minmuthu Wickramarathne
 *
 * Generates a realistic-looking Tc-99m whole-body bone scan entirely in the
 * browser. No patient data is involved: the "patient" is a simple anatomical
 * model written below.
 *
 * How it works:
 *   1. Anatomy: about 150 shapes (vertebrae, ribs, pelvis, long bones, joints,
 *      kidneys, bladder, soft tissue), each with an uptake value for the
 *      anterior and the posterior view. Joints and the spine take up more
 *      tracer, the bladder most of all, as in a real scan.
 *   2. Rasterising: each shape is drawn into a 160 x 440 matrix (a typical
 *      whole-body matrix size), then blurred slightly to mimic the gamma
 *      camera's limited resolution.
 *   3. Acquisition: counts build up over a few seconds as Poisson noise, the
 *      same statistics a real gamma camera follows. The image starts grainy
 *      and sharpens as counts accumulate.
 *   4. Viewer: windowing (contrast), two colour maps, a linked crosshair
 *      between the anterior and posterior views, a readout of the anatomical
 *      region and pixel counts, and a toggle for "model output" boxes around
 *      the three simulated lesions.
 *
 * The posterior view is mirrored (patient's right on the viewer's right),
 * as on a clinical display.
 */
{
  const root = document.getElementById('scanViewer');
  if (root) {
    const W = 160, H = 440, CX = 80;
    const C = 160;      // counts per pixel for an uptake value of 1 at the end of acquisition
    const DUR = 2800;   // acquisition time in ms
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Random numbers ---------- */
    // Seeded generator (mulberry32), so the "patient" is the same on every visit.
    let seed = 20261221;
    const rand = () => {
      seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    // Poisson sample: Knuth's method for small means, normal approximation for large ones.
    const poisson = l => {
      if (l <= 0) return 0;
      if (l > 30) {
        const g = Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(6.2832 * rand());
        return Math.max(0, Math.round(l + Math.sqrt(l) * g));
      }
      const L = Math.exp(-l);
      let k = 0, p = 1;
      do { k++; p *= rand(); } while (p > L);
      return k - 1;
    };

    /* ---------- 1. Anatomy ---------- */
    // Coordinates are in matrix pixels. x is the distance from the midline;
    // s = 1 for the patient's right, -1 for the left, 0 for midline shapes.
    // v = [anterior uptake, posterior uptake].
    const shapes = [];
    const SIDES = [[1, 'Right'], [-1, 'Left']];
    const poly = (name, s, pts, r, v, extra) => shapes.push(Object.assign({ k: 'poly', name, s, pts, r, v }, extra));
    const dot = (name, s, x, y, r, v, extra) => poly(name, s, [[x, y]], r, v, extra);
    const ell = (name, s, x, y, rx, ry, v, extra) => shapes.push(Object.assign({ k: 'ell', name, s, x, y, rx, ry, v }, extra));
    // Cubic Bezier curve turned into a polyline
    const bez = (p, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, u = 1 - t;
      return [0, 1].map(j => u * u * u * p[0][j] + 3 * u * u * t * p[1][j] + 3 * u * t * t * p[2][j] + t * t * t * p[3][j]);
    });
    const T = { tissue: true };

    // Soft tissue: a faint body outline (taken as the maximum, not added up)
    ell('Soft tissue', 0, 0, 36, 22, 27, [.06, .06], T);
    poly('Soft tissue', 0, [[0, 60], [0, 86]], 9, [.06, .06], T);
    ell('Soft tissue', 0, 0, 132, 42, 52, [.06, .06], T);
    ell('Soft tissue', 0, 0, 200, 36, 42, [.06, .06], T);
    for (const [s] of SIDES) {
      poly('Soft tissue', s, [[44, 92], [51, 168], [56, 216], [56, 252]], 7, [.05, .05], T);
      poly('Soft tissue', s, [[17, 222], [15, 312], [14, 410], [16, 430]], 11, [.06, .06], T);
    }

    // Skull: calvarium as a ring, facial bones and mandible
    ell('Skull', 0, 0, 34, 19, 23, [.45, .55], { ring: 2.6 });
    ell('Skull', 0, 0, 34, 17, 21, [.12, .14]);
    ell('Facial bones', 0, 0, 50, 11, 7, [.3, .12]);
    poly('Mandible', 0, bez([[13, 50], [12, 62], [-12, 62], [-13, 50]]), 1.8, [.4, .25]);

    // Spine: 5 cervical, 12 thoracic, 5 lumbar vertebrae
    for (let i = 0; i < 5; i++) dot('C' + (i + 3) + ' vertebra', 0, 0, 66 + i * 5, 2.8, [.45, .6]);
    for (let i = 0; i < 12; i++) dot('T' + (i + 1) + ' vertebra', 0, 0, 90 + i * 7, 3.3 + i * .06, [.62, .85]);
    for (let i = 0; i < 5; i++) dot('L' + (i + 1) + ' vertebra', 0, 0, 176 + i * 9, 4.4, [.66, .9]);
    ell('Sacrum', 0, 0, 213, 8, 13, [.42, .7]);
    // Sternum (seen mainly from the front)
    dot('Manubrium', 0, 0, 92, 3.4, [.5, .15]);
    poly('Sternum', 0, [[0, 97], [0, 138]], 2.4, [.4, .12]);

    for (const [s, side] of SIDES) {
      // Ribs: 12 per side, curving out from the spine and down the chest wall
      const half = [20, 26, 31, 34, 36, 37, 37, 36, 34, 31, 26, 20];
      half.forEach((w, i) => {
        const y = 91 + i * 7.2, end = i < 10 ? [w * .72, y + 16 + i * .5] : [w * .95, y + 9];
        poly(side + ' rib ' + (i + 1), s, bez([[4, y], [w * .7, y - 6], [w + 2, y + 3], end]), .95, [.3, .4]);
      });
      // Shoulder girdle and arm
      poly(side + ' clavicle', s, bez([[5, 86], [16, 82], [30, 89], [41, 85]]), 1.4, [.42, .28]);
      ell(side + ' scapula', s, 30, 112, 9, 15, [.12, .3]);
      poly(side + ' scapula', s, [[38, 98], [24, 124]], 1.2, [.15, .35]);
      dot(side + ' acromion', s, 42, 89, 2.6, [.45, .45]);
      dot(side + ' shoulder', s, 44, 93, 4.6, [.5, .5]);
      poly(side + ' humerus', s, [[45, 97], [51, 163]], 2.2, [.26, .26]);
      dot(side + ' elbow', s, 52, 168, 3.8, [.42, .42]);
      poly(side + ' radius', s, [[50, 171], [54, 213]], 1.3, [.22, .22]);
      poly(side + ' ulna', s, [[54, 171], [58, 211]], 1.2, [.22, .22]);
      dot(side + ' wrist', s, 56, 216, 3.4, [.45, .45]);
      for (let f = 0; f < 4; f++) {
        poly(side + ' hand', s, [[53 + f * 1.4, 220], [52 + f * 2, 238], [51 + f * 2.4, 254]], .75, [.2, .2]);
      }
      poly(side + ' thumb', s, [[51, 220], [47, 232], [46, 240]], .8, [.2, .2]);
      // Pelvis
      ell(side + ' iliac bone', s, 21, 202, 16, 12, [.1, .14]);
      ell(side + ' iliac crest', s, 21, 202, 16, 12, [.3, .36], { ring: 1.3, top: true });
      poly(side + ' sacroiliac joint', s, [[8, 196], [10, 214]], 2, [.5, .85]);
      poly(side + ' pubic bone', s, [[16, 226], [3, 236]], 1.8, [.35, .3]);
      poly(side + ' ischium', s, [[15, 228], [12, 240]], 2.2, [.35, .4]);
      // Hip and leg
      dot(side + ' hip', s, 17, 222, 5, [.5, .5]);
      poly(side + ' femoral neck', s, [[18, 222], [25, 227]], 2.6, [.35, .35]);
      dot(side + ' greater trochanter', s, 27, 228, 3.6, [.45, .45]);
      poly(side + ' femur', s, [[25, 231], [15, 306]], 2.9, [.27, .27]);
      dot(side + ' knee', s, 14, 313, 5.6, [.55, .55]);
      dot(side + ' patella', s, 14, 309, 3, [.25, .08]);
      dot(side + ' tibial plateau', s, 14, 321, 4.4, [.4, .4]);
      poly(side + ' tibia', s, [[14, 324], [13, 407]], 2.6, [.27, .25]);
      poly(side + ' fibula', s, [[19, 325], [18, 405]], 1.1, [.15, .15]);
      dot(side + ' ankle', s, 14, 412, 4, [.5, .5]);
      ell(side + ' foot', s, 15, 423, 5.5, 8, [.42, .35]);
      // Kidneys (tracer is cleared through them, clearer from behind)
      ell(side + ' kidney', s, 15, 180, 6, 11, [.14, .3]);
    }
    ell('Bladder', 0, 0, 228, 11, 8, [1.5, 1.05]);

    // Simulated lesions (the "findings" the model is shown to detect)
    const LESIONS = [
      { name: 'Focal uptake · T9 vertebra', s: 0, x: 0, y: 146, r: 3.4, v: [.9, 1.3], score: .94 },
      { name: 'Focal uptake · right rib 8', s: 1, x: 35, y: 144, r: 2.4, v: [.75, 1], score: .88 },
      { name: 'Focal uptake · left iliac bone', s: -1, x: 23, y: 197, r: 3.2, v: [.8, .7], score: .81 }
    ];
    LESIONS.forEach(l => dot(l.name, l.s, l.x, l.y, l.r, l.v, { lesion: l }));

    /* ---------- 2. Rasterising ---------- */
    const distSeg = (px, py, ax, ay, bx, by) => {
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      return Math.hypot(px - ax - t * dx, py - ay - t * dy);
    };
    const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;

    const build = view => {
      const vi = view === 'ant' ? 0 : 1;
      // Anterior view: the patient's right appears on the viewer's left.
      const X = (s, x) => CX + (view === 'ant' ? -1 : 1) * (s || 1) * x;
      const bone = new Float32Array(W * H), tissue = new Float32Array(W * H);
      const regions = [];
      for (const sh of shapes) {
        const val = sh.v[vi];
        const out = sh.tissue ? tissue : bone;
        if (sh.k === 'poly') {
          const pts = sh.pts.map(([x, y]) => [X(sh.s, x), y]);
          if (!sh.tissue) regions.push({ name: sh.name, pts, r: sh.r, lesion: sh.lesion });
          const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = sh.r + 2;
          for (let y = Math.max(0, Math.floor(Math.min(...ys) - pad)); y < Math.min(H, Math.ceil(Math.max(...ys) + pad)); y++) {
            for (let x = Math.max(0, Math.floor(Math.min(...xs) - pad)); x < Math.min(W, Math.ceil(Math.max(...xs) + pad)); x++) {
              let d = Infinity;
              if (pts.length === 1) d = Math.hypot(x + .5 - pts[0][0], y + .5 - pts[0][1]);
              else for (let i = 1; i < pts.length; i++) d = Math.min(d, distSeg(x + .5, y + .5, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
              const a = clamp01((sh.r + .8 - d) / 1.6);
              if (a > 0) { const i = y * W + x; out[i] = sh.tissue ? Math.max(out[i], val * a) : out[i] + val * a; }
            }
          }
        } else {
          const cx = X(sh.s, sh.x), m = Math.min(sh.rx, sh.ry);
          if (!sh.tissue) regions.push({ name: sh.name, ell: [cx, sh.y, sh.rx, sh.ry] });
          for (let y = Math.max(0, Math.floor(sh.y - sh.ry - 3)); y < Math.min(H, Math.ceil(sh.y + sh.ry + 3)); y++) {
            for (let x = Math.max(0, Math.floor(cx - sh.rx - 3)); x < Math.min(W, Math.ceil(cx + sh.rx + 3)); x++) {
              const q = Math.hypot((x + .5 - cx) / sh.rx, (y + .5 - sh.y) / sh.ry);
              // The iliac crest is only the upper rim of the iliac bone
              if (sh.top && y + .5 > sh.y + 2) continue;
              const a = sh.ring ? clamp01((sh.ring + .8 - Math.abs(q - 1) * m) / 1.6) : clamp01((1 - q) * m / 1.4 + .5);
              if (a > 0) { const i = y * W + x; out[i] = sh.tissue ? Math.max(out[i], val * a) : out[i] + val * a; }
            }
          }
        }
      }
      // Combine, add a little room background, then blur twice with a 3x3 box
      // filter (approximately Gaussian), like the camera's point-spread function.
      let d = new Float32Array(W * H);
      for (let i = 0; i < d.length; i++) d[i] = bone[i] + tissue[i] + .004;
      for (let pass = 0; pass < 2; pass++) {
        const t = new Float32Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          let s = 0, n = 0;
          for (let k = -1; k <= 1; k++) { const xx = x + k; if (xx >= 0 && xx < W) { s += d[y * W + xx]; n++; } }
          t[y * W + x] = s / n;
        }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          let s = 0, n = 0;
          for (let k = -1; k <= 1; k++) { const yy = y + k; if (yy >= 0 && yy < H) { s += t[yy * W + x]; n++; } }
          d[y * W + x] = s / n;
        }
      }
      return { lambda: d.map(v => v * C), counts: new Float32Array(W * H), regions };
    };

    /* ---------- Colour maps ---------- */
    const lut = name => {
      const t = new Uint8ClampedArray(256 * 3);
      for (let i = 0; i < 256; i++) {
        const v = i / 255;
        // "gray": inverted, dark uptake on white, the classic bone scan look
        // "hot": black -> red -> yellow -> white ("hot iron")
        const rgb = name === 'gray'
          ? [255 - i, 255 - i, 255 - i]
          : [clamp01(v * 2.6) * 255, clamp01(v * 2.6 - 1) * 255, clamp01(v * 2.6 - 2) * 255];
        t.set(rgb, i * 3);
      }
      return t;
    };
    const LUTS = { gray: lut('gray'), hot: lut('hot') };

    /* ---------- 3 + 4. Viewer ---------- */
    const views = [...root.querySelectorAll('.sv-view')].map(el => {
      const canvas = el.querySelector('canvas');
      return Object.assign(build(el.dataset.view), {
        el, name: el.dataset.view, ctx: canvas.getContext('2d'), img: new ImageData(W, H), svg: el.querySelector('svg')
      });
    });
    const readout = root.querySelector('.sv-read');
    const winInput = root.querySelector('.sv-win input');
    const cmapBtn = root.querySelector('[data-cmap]');
    const modelBtn = root.querySelector('[data-model]');
    let progress = 0, cmap = 'gray', showModel = true, total = 0;

    const draw = () => {
      const win = winInput.value / 100, scale = 255 / (Math.max(progress, .02) * C * win), L = LUTS[cmap];
      for (const v of views) {
        const px = v.img.data;
        for (let i = 0; i < W * H; i++) {
          const k = Math.min(255, v.counts[i] * scale | 0) * 3, j = i * 4;
          px[j] = L[k]; px[j + 1] = L[k + 1]; px[j + 2] = L[k + 2]; px[j + 3] = 255;
        }
        v.ctx.putImageData(v.img, 0, 0);
      }
    };
    const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : Math.round(n / 1e3) + ' k';
    const idle = () => progress < 1 ? 'Acquiring… ' + fmt(total) + ' counts' : fmt(total) + ' cts · hover to inspect';

    // Acquisition: each frame adds Poisson counts in proportion to the time that passed.
    let t0 = 0;
    const acquire = now => {
      if (!t0) t0 = now;
      const p = reduce ? 1 : Math.min(1, (now - t0) / DUR), dp = p - progress;
      if (dp > 0) for (const v of views) {
        for (let i = 0; i < W * H; i++) { const c = poisson(v.lambda[i] * dp); v.counts[i] += c; total += c; }
      }
      progress = p;
      draw();
      readout.textContent = idle();
      if (p < 1) requestAnimationFrame(acquire);
      else { root.classList.add('done'); renderModel(); }
    };

    // Model output: boxes and confidence scores around the simulated lesions
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    const renderModel = () => {
      for (const v of views) {
        v.svg.querySelectorAll('.sv-box').forEach(b => b.remove());
        if (!showModel || progress < 1) continue;
        v.regions.filter(r => r.lesion).forEach((r, n) => {
          const [x, y] = r.pts[0], h = r.r + 5;
          const g = el('g', { class: 'sv-box', style: '--n:' + n }, v.svg);
          el('rect', { x: x - h, y: y - h, width: h * 2, height: h * 2, rx: 1.5 }, g);
          // Score sits centred above its box, so neighbouring labels never overlap
          const t = el('text', { x, y: y - h - 3, 'text-anchor': 'middle' }, g);
          t.textContent = r.lesion.score.toFixed(2);
        });
      }
    };

    // Which anatomical region is under (x, y)? The nearest bone shape within reach.
    const regionAt = (v, x, y) => {
      let best = null, bestD = 2;
      for (const r of v.regions) {
        let d;
        if (r.ell) { const [cx, cy, rx, ry] = r.ell; d = (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry); }
        else {
          d = Infinity;
          if (r.pts.length === 1) d = Math.hypot(x - r.pts[0][0], y - r.pts[0][1]);
          else for (let i = 1; i < r.pts.length; i++) d = Math.min(d, distSeg(x, y, r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1]));
          d -= r.r;
        }
        // Lesions win over the bone they sit on
        if (r.lesion && d < 1.5) d -= 3;
        if (d < bestD) { bestD = d; best = r; }
      }
      return best;
    };

    // Crosshair in the hovered view, plus a linked marker at the mirrored
    // position in the other view (same anatomy seen from the other side).
    const cross = views.map(v => {
      const g = el('g', { class: 'sv-cross' }, v.svg);
      return { g, h: el('line', { x1: 0, x2: W }, g), v: el('line', { y1: 0, y2: H }, g), c: el('circle', { r: 4 }, g) };
    });
    const showCross = (i, x, y, linked) => {
      const c = cross[i];
      c.g.classList.add('on');
      c.g.classList.toggle('linked', linked);
      c.h.setAttribute('y1', y); c.h.setAttribute('y2', y);
      c.v.setAttribute('x1', x); c.v.setAttribute('x2', x);
      c.c.setAttribute('cx', x); c.c.setAttribute('cy', y);
    };
    views.forEach((v, i) => {
      const move = e => {
        const b = v.el.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        showCross(i, x, y, false);
        showCross(1 - i, 2 * CX - x, y, true);
        // Average counts over a 3x3 neighbourhood, like a small region of interest
        let s = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = (x | 0) + dx, yy = (y | 0) + dy;
          if (xx >= 0 && xx < W && yy >= 0 && yy < H) { s += v.counts[yy * W + xx]; n++; }
        }
        const r = regionAt(v, x, y);
        const label = r ? r.name + (r.lesion && showModel && progress === 1 ? ' · model ' + r.lesion.score.toFixed(2) : '') : (s / n > C * .03 ? 'Soft tissue' : 'Background');
        readout.textContent = (v.name === 'ant' ? 'ANT' : 'POST') + ' · ' + label + ' · ' + Math.round(s / n) + ' cts';
        root.classList.toggle('hit', !!(r && r.lesion));
      };
      v.el.addEventListener('pointermove', move);
      v.el.addEventListener('pointerdown', move);
      v.el.addEventListener('pointerleave', () => {
        cross.forEach(c => c.g.classList.remove('on'));
        root.classList.remove('hit');
        readout.textContent = idle();
      });
    });

    winInput.addEventListener('input', draw);
    cmapBtn.addEventListener('click', () => {
      cmap = cmap === 'gray' ? 'hot' : 'gray';
      cmapBtn.setAttribute('aria-pressed', cmap === 'hot');
      root.dataset.cmap = cmap;
      draw();
    });
    modelBtn.addEventListener('click', () => {
      showModel = !showModel;
      modelBtn.setAttribute('aria-pressed', showModel);
      renderModel();
    });

    // Start the acquisition once the viewer is on screen.
    new IntersectionObserver((entries, io) => {
      if (entries[0].isIntersecting) { io.disconnect(); requestAnimationFrame(acquire); }
    }).observe(root);
  }
}
