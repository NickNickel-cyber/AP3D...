/*
 * Calculus 3D scenes. Graphs are built as 3D objects (glowing tubes on a glass board, extruded areas,
 * solid bars) so they can be orbited; the physical scenes (ladders, tanks, gears, solids of revolution,
 * cooling coffee) are computed from the same equations students write on paper.
 */
(function () {
  const L = window.Lucid3D;
  const fx = (v, d = 3) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d).replace(/\.?0+$/, (m) => (m.includes(".") ? "" : m)) || "0";
  const nd = (f, x, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);
  const nd2 = (f, x, h = 1e-3) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
  const simpson = (f, a, b, n = 600) => { if (a === b) return 0; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };

  // ---------- 3D graph board ----------
  function board(api, o) {
    const { V, THREE } = api;
    const B = { g: api.group(), labels: [], curves: [], o: { ...o } };
    B.g.position.copy(o.at || V());
    const build = () => {
      const { xmin, xmax, ymin, ymax, w, h } = B.o;
      B.sx = w / (xmax - xmin); B.sy = h / (ymax - ymin);
      if (B.frame) B.g.remove(B.frame);
      B.labels.forEach((l) => l.remove()); B.labels = [];
      const fr = (B.frame = api.group(B.g));
      api.box(w + 0.5, h + 0.5, 0.14, 0x0b1020, { parent: fr, pos: V(0, 0, -0.16), opacity: B.o.slab ?? 0.82, rough: 0.5, metal: 0.2 });
      api.edges(w + 0.5, h + 0.5, 0.14, 0x5eead4, { parent: fr, pos: V(0, 0, -0.16), opacity: 0.25 });
      const step = (span) => { const raw = span / 8, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
      const xs = B.o.xstep || step(xmax - xmin), ys = B.o.ystep || step(ymax - ymin);
      const grid = [];
      for (let x = Math.ceil(xmin / xs) * xs; x <= xmax + 1e-9; x += xs) grid.push(B.P(x, ymin, -0.08), B.P(x, ymax, -0.08));
      for (let y = Math.ceil(ymin / ys) * ys; y <= ymax + 1e-9; y += ys) grid.push(B.P(xmin, y, -0.08), B.P(xmax, y, -0.08));
      const gl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grid), new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.6 })); fr.add(gl);
      if (ymin <= 0 && ymax >= 0) { api.rod(B.P(xmin, 0), B.P(xmax, 0), 0.025, 0x94a3b8, { parent: fr }); api.mesh(new THREE.ConeGeometry(0.08, 0.25, 12), 0x94a3b8, { parent: fr, pos: B.P(xmax, 0).add(V(0.12, 0, 0)) }).rotation.z = -Math.PI / 2; }
      if (xmin <= 0 && xmax >= 0) { api.rod(B.P(0, ymin), B.P(0, ymax), 0.025, 0x94a3b8, { parent: fr }); api.mesh(new THREE.ConeGeometry(0.08, 0.25, 12), 0x94a3b8, { parent: fr, pos: B.P(0, ymax).add(V(0, 0.12, 0)) }); }
      const ax = ymin <= 0 && ymax >= 0 ? 0 : ymin, ay = xmin <= 0 && xmax >= 0 ? 0 : xmin;
      const fmtT = (v, s) => { const d = Math.max(0, -Math.floor(Math.log10(s) + 1e-9)); return (+v.toFixed(d)).toString(); };
      for (let x = Math.ceil(xmin / xs) * xs; x <= xmax + 1e-9; x += xs) if (Math.abs(x) > 1e-9) B.labels.push(api.label(fmtT(x, xs), B.P(x, ax).add(V(0, -0.28, 0.05)).applyMatrix4(B.g.matrixWorld), { cls: "tick" }));
      for (let y = Math.ceil(ymin / ys) * ys; y <= ymax + 1e-9; y += ys) if (Math.abs(y) > 1e-9) B.labels.push(api.label(fmtT(y, ys), B.P(ay, y).add(V(-0.3, 0, 0.05)).applyMatrix4(B.g.matrixWorld), { cls: "tick" }));
      if (o.title) B.labels.push(api.label(o.title, V(0, h / 2 + 0.55, 0).add(B.g.position), { cls: "am" }));
    };
    B.P = (x, y, z = 0) => V((x - (B.o.xmin + B.o.xmax) / 2) * B.sx, (y - (B.o.ymin + B.o.ymax) / 2) * B.sy, z);
    B.W = (x, y, z = 0) => B.P(x, y, z).add(B.g.position); // world position
    B.setRange = (r) => { Object.assign(B.o, r); B.g.updateMatrixWorld(); build(); };
    // Glowing curve, split at discontinuities and clipped to the board
    B.curve = (f, a, b, color, opt = {}) => {
      const grp = api.group(B.g); const n = opt.n || 320; let seg = [];
      const { ymin, ymax } = B.o; const pad = (ymax - ymin) * 0.02;
      const flush = () => { if (seg.length > 1) api.tube(seg, opt.r || 0.055, color, { parent: grp, glow: opt.glow ?? 0.55, seg: seg.length * 2, radial: 8, opacity: opt.opacity }); seg = []; };
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n, y = f(x);
        if (!isFinite(y) || y < ymin - pad || y > ymax + pad || (prev != null && Math.abs(y - prev) > (ymax - ymin) * 0.4)) { flush(); prev = isFinite(y) ? y : null; continue; }
        seg.push(B.P(x, y, opt.z || 0)); prev = y;
      }
      flush();
      return grp;
    };
    B.clear = (grp) => { if (!grp) return; grp.parent?.remove(grp); grp.traverse((o) => { o.geometry?.dispose(); if (o.material && !o.isInstancedMesh) o.material.dispose?.(); }); };
    B.dot = (color, r = 0.12, opt = {}) => api.sphere(r, color, { parent: B.g, glow: opt.glow ?? 0.7 });
    B.ring = (color) => { const m = api.mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 24), color, { parent: B.g, glow: 0.4 }); return m; };
    // a line through point (x0,y0) with slope m, clipped to the board
    B.lineRod = (color, r = 0.03) => { const rd = api.rod(V(), V(1, 0, 0), r, color, { parent: B.g, glow: 0.5 }); rd.through = (x0, y0, m, half) => { const { xmin, xmax, ymin, ymax } = B.o; const span = half ?? (xmax - xmin); let x1 = x0 - span, x2 = x0 + span; const clipX = (x) => { const y = y0 + m * (x - x0); if (y > ymax) return x0 + (ymax - y0) / m; if (y < ymin) return x0 + (ymin - y0) / m; return x; }; x1 = Math.max(xmin, x1); x2 = Math.min(xmax, x2); if (m !== 0) { x1 = clipX(x1); x2 = clipX(x2); } rd.set(B.P(x1, y0 + m * (x1 - x0), 0.06), B.P(x2, y0 + m * (x2 - x0), 0.06)); }; return rd; };
    // extruded region between two functions (3D slab)
    B.area = (top, bot, a, b, color, opt = {}) => {
      const pts = []; const n = opt.n || 80; if (b - a < 1e-6) return null;
      const { ymin, ymax } = B.o; const cl = (y) => Math.max(ymin, Math.min(ymax, y));
      for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; const p = B.P(x, cl(top(x))); pts.push(new THREE.Vector2(p.x, p.y)); }
      for (let i = n; i >= 0; i--) { const x = a + ((b - a) * i) / n; const p = B.P(x, cl(bot(x))); pts.push(new THREE.Vector2(p.x, p.y)); }
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: opt.depth || 0.35, bevelEnabled: false });
      return api.mesh(geo, color, { parent: B.g, opacity: opt.opacity ?? 0.55, rough: 0.25, glow: 0.15, pos: V(0, 0, -(opt.depth || 0.35) / 2) });
    };
    B.g.updateMatrixWorld(); build();
    return B;
  }
  L.board = board;

  // ---------- function library ----------
  const FN = {
    hole: { f: (x) => (Math.abs(x - 1) < 1e-12 ? NaN : (x * x - 1) / (x - 1)), s: "f(x) = (x² − 1)/(x − 1)", d: [-3, 4], r: [-2, 5], a: 1 },
    jump: { f: (x) => (x < 1 ? 0.5 * x + 1.5 : x - 2), s: "f(x) = ½x + 1.5 (x < 1);  x − 2 (x ≥ 1)", d: [-3, 4], r: [-3, 4], a: 1 },
    asym: { f: (x) => (2 * x + 1) / (x - 1), s: "f(x) = (2x + 1)/(x − 1)", d: [-6, 8], r: [-6, 10], a: 1 },
    osc: { f: (x) => Math.sin(1 / x), s: "f(x) = sin(1/x)", d: [-1, 1], r: [-1.6, 1.6], a: 0 },
    sq: { f: (x) => x * x, s: "f(x) = x²", d: [-2, 3], r: [-1, 7] },
    cubic: { f: (x) => (x * x * x) / 3 - x, s: "f(x) = x³/3 − x", d: [-3, 3], r: [-3, 3] },
    sin: { f: Math.sin, s: "f(x) = sin x", d: [-Math.PI * 1.5, Math.PI * 1.5], r: [-1.6, 1.6] },
    abs: { f: Math.abs, s: "f(x) = |x|", d: [-3, 3], r: [-1.5, 3] },
    exp: { f: Math.exp, s: "f(x) = eˣ", d: [-3, 2], r: [-0.5, 6] },
    poly: { f: (x) => x * x * x - 6 * x * x + 9 * x + 1, s: "f(x) = x³ − 6x² + 9x + 1", d: [-0.5, 4.6], r: [-2, 8] },
  };

  L.register("graph", (api, P) => {
    const mode = P.mode || "secant";
    api.controls.autoRotate = false;
    const M = MODES[mode] || MODES.secant;
    return M(api, P);
  });

  const camFor = (api, B, tilt = 1) => { const { V } = api; api.view(V(B.g.position.x + 2.2 * tilt, B.g.position.y + 1.6, 12.5), B.g.position.clone()); };

  const MODES = {
    // ---------------------------------------------------------------- limits
    limit(api, P) {
      const { V } = api;
      let key = P.fn || "hole";
      let B, cg, lb, rb, ld, rd, hole, filled, h = 1, auto = true;
      api.readout("fn", "Function", { big: true }); api.readout("l", "x → a⁻ (from the left)", { color: "#5eead4" }); api.readout("r", "x → a⁺ (from the right)", { color: "#f472b6" }); api.readout("lim", "Limit");
      const setup = () => {
        const F = FN[key];
        if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); }
        B = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: F.r[0], ymax: F.r[1], w: 11, h: 6.6 });
        camFor(api, B);
        cg = B.curve(F.f, F.d[0], F.d[1], 0x5eead4, { n: key === "osc" ? 1600 : 400 });
        lb = B.dot(0x5eead4); rb = B.dot(0xf472b6);
        ld = api.line([V(), V()], 0x5eead4, { parent: B.g, dashed: true }); rd = api.line([V(), V()], 0xf472b6, { parent: B.g, dashed: true });
        hole = null; filled = null;
        if (key === "hole") { hole = B.ring(0x5eead4); hole.position.copy(B.P(1, 2, 0)); filled = B.dot(0xfbbf24, 0.1); filled.position.copy(B.P(1, 3)); api.caption("The graph has a hole at x = 1, and f(1) is defined separately as 3 (yellow). The limit only cares about nearby values."); }
        else if (key === "jump") { hole = B.ring(0x5eead4); hole.position.copy(B.P(1, 2)); filled = B.dot(0xf472b6, 0.1); filled.position.copy(B.P(1, -1)); api.caption("A jump: the two sides head to different heights."); }
        else if (key === "asym") { api.rod(B.P(1, F.r[0], 0.02), B.P(1, F.r[1], 0.02), 0.015, 0xfbbf24, { parent: B.g, opacity: 0.6 }); api.rod(B.P(F.d[0], 2, 0.02), B.P(F.d[1], 2, 0.02), 0.015, 0xa78bfa, { parent: B.g, opacity: 0.6 }); api.caption("Vertical asymptote x = 1 (amber), horizontal asymptote y = 2 (violet)."); }
        else api.caption("Near 0 the graph oscillates infinitely fast between −1 and 1: no single value to approach.");
        api.set("fn", F.s);
      };
      api.choice("Function", [{ value: "hole", label: "Hole" }, { value: "jump", label: "Jump" }, { value: "asym", label: "Asymptote" }, { value: "osc", label: "Oscillating" }], key, (v) => { key = v; setup(); });
      const hs = api.slider({ label: "Distance from a (h)", min: 0.001, max: 2, step: 0.001, value: 1, dp: 3 }, (v) => { h = v; auto = false; at.set(false); });
      const at = api.toggle("Animate h → 0", true, (v) => (auto = v));
      setup();
      let tt = 0;
      return {
        update(dt) {
          const F = FN[key], a = F.a;
          if (auto) { tt += dt; h = 2 * Math.pow(0.5, (tt * 1.2) % 10); hs.set(h); }
          const xl = a - h, xr = a + h, yl = F.f(xl), yr = F.f(xr);
          const clampY = (y) => Math.max(F.r[0], Math.min(F.r[1], y));
          lb.position.copy(B.P(xl, clampY(yl), 0.08)); rb.position.copy(B.P(xr, clampY(yr), 0.08));
          ld.setPoints([B.P(xl, clampY(yl), 0.05), B.P(F.d[0] < 0 && F.d[1] > 0 ? 0 : F.d[0], clampY(yl), 0.05)]);
          rd.setPoints([B.P(xr, clampY(yr), 0.05), B.P(F.d[0] < 0 && F.d[1] > 0 ? 0 : F.d[0], clampY(yr), 0.05)]);
          api.set("l", `x = ${fx(xl, 4)}  →  f = ${isFinite(yl) ? fx(yl, 4) : "∞"}`);
          api.set("r", `x = ${fx(xr, 4)}  →  f = ${isFinite(yr) ? fx(yr, 4) : "∞"}`);
          api.set("lim", key === "hole" ? "lim f(x) = 2 (but f(1) = 3)" : key === "jump" ? "left → 2, right → −1: limit does not exist" : key === "asym" ? `x → 1⁻: −∞,  x → 1⁺: +∞,  x → ∞: f(${1e3}) = ${fx(F.f(1000), 4)} → 2` : "does not exist (oscillates)");
        },
      };
    },
    squeeze(api) {
      const { V } = api;
      let w = 1.5, B, groups = [], dirty = true, pt;
      api.readout("fn", "Squeeze", { big: true }); api.readout("v", "At x = w/3"); api.readout("lim", "Limit as x → 0");
      api.set("fn", "−x² ≤ x² sin(1/x) ≤ x²");
      api.slider({ label: "Zoom window (± w)", min: 0.02, max: 2, step: 0.01, value: w }, (v) => { w = v; dirty = true; });
      const f = (x) => x * x * Math.sin(1 / x);
      return {
        update() {
          if (dirty) {
            dirty = false; const yr = w * w * 1.3;
            if (!B) { B = board(api, { xmin: -w, xmax: w, ymin: -yr, ymax: yr, w: 11, h: 6.6 }); camFor(api, B); pt = B.dot(0xfbbf24); }
            else B.setRange({ xmin: -w, xmax: w, ymin: -yr, ymax: yr, xstep: 0, ystep: 0 });
            groups.forEach((gq) => B.clear(gq));
            groups = [B.curve((x) => x * x, -w, w, 0xa78bfa, { r: 0.04 }), B.curve((x) => -x * x, -w, w, 0xa78bfa, { r: 0.04 }), B.curve(f, -w, w, 0x5eead4, { n: 1400 })];
          }
          const x = w / 3; pt.position.copy(B.P(x, f(x), 0.08));
          api.set("v", `−${fx(x * x, 5)} ≤ ${fx(f(x), 5)} ≤ ${fx(x * x, 5)}`); api.set("lim", "both bounds → 0, so the middle → 0");
          api.caption("Trapped between −x² and x², the wiggly function has nowhere to go but 0.");
        },
      };
    },
    continuity(api) {
      const { V } = api;
      const f = (x) => (x < -1 ? x + 3 : x === -1 ? 4 : x < 2 ? x * x + 1 : x < 3 ? x - 1 : 1 / (x - 3));
      const B = board(api, { xmin: -4, xmax: 5, ymin: -1, ymax: 7, w: 11, h: 6.6 }); camFor(api, B);
      B.curve((x) => (x < -1 ? x + 3 : NaN), -4, -1, 0x5eead4); B.curve((x) => (x > -1 && x < 2 ? x * x + 1 : NaN), -1, 2, 0x5eead4); B.curve((x) => (x >= 2 && x < 3 ? x - 1 : NaN), 2, 2.999, 0x5eead4); B.curve((x) => (x > 3 ? 1 / (x - 3) : NaN), 3.001, 5, 0x5eead4);
      B.ring(0x5eead4).position.copy(B.P(-1, 2)); B.dot(0xfbbf24, 0.1).position.copy(B.P(-1, 4)); B.ring(0x5eead4).position.copy(B.P(2, 5)); B.dot(0x5eead4, 0.1).position.copy(B.P(2, 1));
      api.rod(B.P(3, -1, 0.02), B.P(3, 7, 0.02), 0.015, 0xfbbf24, { parent: B.g, opacity: 0.6 });
      const probe = B.dot(0xf472b6, 0.14); const vline = api.line([V(), V()], 0xf472b6, { parent: B.g, dashed: true });
      let a = 0.5;
      api.readout("a", "Checking x = a", { big: true }); api.readout("c1", "1. f(a) is defined"); api.readout("c2", "2. lim f(x) exists"); api.readout("c3", "3. lim f(x) = f(a)"); api.readout("v", "Verdict");
      api.slider({ label: "a", min: -3.5, max: 4.5, step: 0.5, value: a }, (v) => (a = v));
      api.button("Removable (x = −1)", () => (a = -1)); api.button("Jump (x = 2)", () => (a = 2)); api.button("Infinite (x = 3)", () => (a = 3));
      return {
        update() {
          const fa = f(a), l = f(a - 1e-7), r = f(a + 1e-7);
          const def = isFinite(fa), ex = isFinite(l) && isFinite(r) && Math.abs(l - r) < 1e-3, eq = def && ex && Math.abs(l - fa) < 1e-3;
          probe.position.copy(B.P(a, isFinite(fa) ? Math.min(7, fa) : 7, 0.1)); vline.setPoints([B.P(a, -1, 0.05), B.P(a, 7, 0.05)]);
          api.set("a", `a = ${a}`); api.set("c1", def ? `✓ f(a) = ${fx(fa)}` : "✗ undefined");
          api.set("c2", ex ? `✓ both sides → ${fx(l)}` : `✗ left → ${isFinite(l) ? fx(l) : "∞"}, right → ${isFinite(r) ? fx(r) : "∞"}`);
          api.set("c3", eq ? "✓" : "✗");
          api.set("v", eq ? "Continuous at a" : !ex && isFinite(l) && isFinite(r) ? "Jump discontinuity" : !isFinite(l) || !isFinite(r) ? "Infinite discontinuity" : "Removable discontinuity");
        },
      };
    },
    ivt(api) {
      const { V, THREE } = api;
      const f = (x) => x * x * x - 3 * x + 1; const a = -2, b = 2;
      const B = board(api, { xmin: -2.5, xmax: 2.5, ymin: -3, ymax: 5, w: 11, h: 6.6 }); camFor(api, B);
      B.curve(f, a, b, 0x5eead4); B.dot(0xa78bfa, 0.12).position.copy(B.P(a, f(a))); B.dot(0xa78bfa, 0.12).position.copy(B.P(b, f(b)));
      const plane = api.box(1, 0.02, 1.6, 0xfbbf24, { parent: B.g, opacity: 0.25, glow: 0.4 });
      const marks = [0, 1, 2].map(() => B.dot(0xfbbf24, 0.14));
      let N = 1.5;
      api.readout("ends", "f(a), f(b)", { big: true }); api.readout("n", "Target value N"); api.readout("c", "Values of c with f(c) = N");
      api.slider({ label: "N", min: -3, max: 5, step: 0.05, value: N }, (v) => (N = v));
      api.set("ends", `f(−2) = ${f(a)},  f(2) = ${f(b)}`);
      return {
        update() {
          plane.scale.x = (b - a) * B.sx + 1; plane.position.copy(B.P(0, N, 0));
          const cs = [];
          for (let i = 0; i < 400; i++) { let x1 = a + ((b - a) * i) / 400, x2 = a + ((b - a) * (i + 1)) / 400; if ((f(x1) - N) * (f(x2) - N) <= 0) { for (let k = 0; k < 40; k++) { const m = (x1 + x2) / 2; (f(x1) - N) * (f(m) - N) <= 0 ? (x2 = m) : (x1 = m); } if (!cs.some((c) => Math.abs(c - x1) < 1e-3)) cs.push(x1); } }
          marks.forEach((m, i) => { m.visible = i < cs.length; if (cs[i] != null) m.position.copy(B.P(cs[i], N, 0.1)); });
          api.set("n", N.toFixed(2) + (N >= f(a) && N <= f(b) ? " (between f(a) and f(b): IVT guarantees a c)" : " (outside: no guarantee)"));
          api.set("c", cs.length ? cs.map((c) => fx(c, 3)).join(",  ") : "none");
        },
      };
    },
    // ---------------------------------------------------------------- derivatives
    secant(api, P) {
      const { V } = api;
      let key = P.fn || "sq", a = 1, h = 1.5, auto = true, B, cg, pA, pB, sec, tan;
      api.readout("fn", "Function", { big: true }); api.readout("avg", "Average rate (secant slope)", { color: "#fbbf24" }); api.readout("ins", "Instantaneous rate f′(a)", { color: "#f472b6" }); api.readout("gap", "Difference");
      const setup = () => {
        const F = FN[key]; if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); }
        B = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: F.r[0], ymax: F.r[1], w: 11, h: 6.6 }); camFor(api, B);
        cg = B.curve(F.f, F.d[0], F.d[1], 0x5eead4); pA = B.dot(0xf472b6); pB = B.dot(0xfbbf24); sec = B.lineRod(0xfbbf24); tan = B.lineRod(0xf472b6, 0.018); tan.material.opacity = 0.6; tan.material.transparent = true;
        api.set("fn", F.s);
      };
      api.choice("Function", [{ value: "sq", label: "x²" }, { value: "cubic", label: "x³/3 − x" }, { value: "sin", label: "sin x" }, { value: "exp", label: "eˣ" }], key, (v) => { key = v; setup(); });
      api.slider({ label: "Point a", min: -1.5, max: 1.5, step: 0.05, value: a }, (v) => (a = v));
      const hs = api.slider({ label: "h", min: -2, max: 2, step: 0.001, value: h, dp: 3 }, (v) => { h = v; auto = false; tg.set(false); });
      const tg = api.toggle("Shrink h → 0", true, (v) => (auto = v));
      setup();
      let tt = 0;
      return {
        update(dt) {
          const F = FN[key];
          if (auto) { tt += dt; h = 2 * Math.pow(0.55, (tt * 1.1) % 9) + 1e-4; hs.set(h); }
          const fa = F.f(a), fb = F.f(a + h), m = (fb - fa) / h, d = nd(F.f, a);
          pA.position.copy(B.P(a, fa, 0.08)); pB.position.copy(B.P(a + h, fb, 0.08));
          sec.through(a, fa, m); tan.through(a, fa, d);
          api.set("avg", `[f(a+h) − f(a)] / h = ${fx(m, 4)}`); api.set("ins", fx(d, 4)); api.set("gap", fx(Math.abs(m - d), 5));
          api.caption(Math.abs(h) < 0.01 ? "As h → 0 the secant line becomes the tangent line: that limit is the derivative." : "");
        },
      };
    },
    derivgraph(api, P) {
      const { V } = api;
      let key = P.fn || "cubic", n = 3, auto = true, x = -2, dir = 1;
      let Bf, Bd, tan, pf, pd, trace = [], traceT, stems, fpg;
      const FS = { ...FN, power: { f: (x) => Math.pow(x, n), s: "f(x) = xⁿ", d: [-2, 2], r: [-4, 4] } };
      api.readout("fn", "Function", { big: true }); api.readout("x", "x"); api.readout("d", "Slope f′(x)", { color: "#f472b6" }); api.readout("st", "f is");
      const setup = () => {
        const F = FS[key]; [Bf, Bd].forEach((B) => { if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); } });
        const dr = key === "abs" ? [-2, 2] : key === "exp" ? [-1, 7] : key === "sin" ? [-1.6, 1.6] : key === "power" ? [-12, 12] : [-3, 8];
        Bf = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: F.r[0], ymax: F.r[1], w: 10, h: 3.6, at: V(0, 2.2, 0), title: F.s });
        Bd = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: dr[0], ymax: dr[1], w: 10, h: 3.6, at: V(0, -2.2, 0.6), title: "f′(x)" });
        api.view(V(2.5, 1.5, 15.5), V(0, 0, 0));
        Bf.curve(F.f, F.d[0], F.d[1], 0x5eead4);
        fpg = Bd.curve((t) => nd(F.f, t), F.d[0], F.d[1], 0xf472b6, { opacity: 0.25, glow: 0.1 });
        traceT = api.tube([V(), V(0.01, 0, 0)], 0.06, 0xf472b6, { parent: Bd.g, glow: 0.6, seg: 300 });
        tan = Bf.lineRod(0xfbbf24); pf = Bf.dot(0xfbbf24); pd = Bd.dot(0xf472b6);
        stems = api.rod(V(), V(0, 1, 0), 0.012, 0xffffff, { opacity: 0.4 });
        trace = []; x = F.d[0]; dir = 1;
        api.set("fn", F.s.replace("ⁿ", n === 1 ? "" : "⁰¹²³⁴⁵"[n]));
      };
      api.choice("Function", [{ value: "cubic", label: "x³/3 − x" }, { value: "sin", label: "sin x" }, { value: "abs", label: "|x|" }, { value: "exp", label: "eˣ" }, { value: "power", label: "xⁿ" }], key, (v) => { key = v; setup(); });
      api.slider({ label: "n (for xⁿ)", min: 1, max: 4, step: 1, value: n }, (v) => { n = v; if (key === "power") setup(); });
      const xs = api.slider({ label: "x", min: -3, max: 3, step: 0.01, value: x }, (v) => { x = v; auto = false; ag.set(false); });
      const ag = api.toggle("Slide automatically", true, (v) => (auto = v));
      setup();
      return {
        update(dt) {
          const F = FS[key];
          if (auto) { x += dir * dt * (F.d[1] - F.d[0]) / 8; if (x > F.d[1] - 0.02) { dir = -1; trace = []; } if (x < F.d[0] + 0.02) { dir = 1; trace = []; } xs.set(x); }
          x = Math.max(F.d[0], Math.min(F.d[1], x));
          const y = F.f(x), d = nd(F.f, x);
          pf.position.copy(Bf.P(x, y, 0.08)); tan.through(x, y, d, (F.d[1] - F.d[0]) * 0.18);
          const dc = Math.max(Bd.o.ymin, Math.min(Bd.o.ymax, d));
          pd.position.copy(Bd.P(x, dc, 0.08));
          trace.push(Bd.P(x, dc, 0.02)); if (trace.length > 400) trace.shift();
          if (trace.length > 2) traceT.setPoints(trace);
          stems.set(Bf.W(x, y, 0.05), Bd.W(x, dc, 0.05));
          const corner = key === "abs" && Math.abs(x) < 0.03;
          api.set("x", fx(x, 2)); api.set("d", corner ? "undefined (corner)" : fx(d, 3));
          api.set("st", corner ? "not differentiable here" : Math.abs(d) < 0.03 ? "flat (f′ = 0)" : d > 0 ? "increasing (f′ > 0)" : "decreasing (f′ < 0)");
          api.caption(key === "abs" ? "At the corner the slope jumps from −1 to 1, so f′(0) doesn't exist: continuous but not differentiable." : "The height of the pink graph is the slope of the tangent line above it.");
        },
      };
    },
    implicit(api, P) {
      const { V } = api;
      let shape = "circle", r = 3, th = 0.6;
      const B = board(api, { xmin: -5, xmax: 5, ymin: -3.6, ymax: 3.6, w: 11, h: 7.9 }); camFor(api, B);
      let cg; const tan = B.lineRod(0xfbbf24), pt = B.dot(0xfbbf24);
      const xy = (t) => (shape === "circle" ? [r * Math.cos(t), r * Math.sin(t)] : [3 * Math.cos(t), 2 * Math.sin(t)]);
      const draw = () => { if (cg) B.clear(cg); const pts = []; for (let i = 0; i <= 200; i++) { const [x, y] = xy((i / 200) * Math.PI * 2); pts.push(B.P(x, y)); } cg = api.group(B.g); api.tube(pts, 0.055, 0x5eead4, { parent: cg, glow: 0.55, closed: true, seg: 300 }); };
      api.readout("eq", "Curve", { big: true }); api.readout("p", "Point (x, y)"); api.readout("d", "dy/dx", { color: "#fbbf24" });
      api.choice("Curve", [{ value: "circle", label: "Circle" }, { value: "ellipse", label: "Ellipse" }], shape, (v) => { shape = v; draw(); });
      api.slider({ label: "Radius r (circle)", min: 1, max: 3.4, step: 0.1, value: r }, (v) => { r = v; draw(); });
      draw();
      return {
        update(dt) {
          th += dt * 0.5;
          const [x, y] = xy(th);
          const m = shape === "circle" ? -x / y : -(4 * x) / (9 * y);
          pt.position.copy(B.P(x, y, 0.08));
          if (Math.abs(y) > 1e-3) tan.through(x, y, Math.max(-1e4, Math.min(1e4, m)), 2.2);
          api.set("eq", shape === "circle" ? `x² + y² = ${fx(r * r, 2)}` : "x²/9 + y²/4 = 1");
          api.set("p", `(${fx(x, 2)}, ${fx(y, 2)})`);
          api.set("d", shape === "circle" ? `−x/y = ${Math.abs(m) > 50 ? "vertical" : fx(m, 3)}` : `−4x/(9y) = ${Math.abs(m) > 50 ? "vertical" : fx(m, 3)}`);
          api.caption("Differentiate both sides with respect to x, treating y as a function of x: 2x + 2y·dy/dx = 0.");
        },
      };
    },
    inverse(api, P) {
      const { V, THREE } = api;
      let key = P.fn || "exp", a = 0.5, flip = 0, auto = true;
      const PAIRS = { exp: { f: Math.exp, g: Math.log, s: "eˣ and ln x", d: [-4, 1.4] }, cube: { f: (x) => x * x * x, g: Math.cbrt, s: "x³ and ∛x", d: [-1.6, 1.6] }, sin: { f: Math.sin, g: Math.asin, s: "sin x and arcsin x", d: [-Math.PI / 2, Math.PI / 2] } };
      const B = board(api, { xmin: -4, xmax: 4, ymin: -4, ymax: 4, w: 8, h: 8 }); api.view(V(4, 1, 12), V(0, 0, 0));
      api.rod(B.P(-4, -4, 0.01), B.P(4, 4, 0.01), 0.02, 0xa78bfa, { parent: B.g, opacity: 0.7 });
      const mirror = api.box(Math.hypot(8, 8), 0.02, 2.4, 0xa78bfa, { parent: B.g, opacity: 0.12 }); mirror.rotation.z = Math.PI / 4; mirror.rotation.x = Math.PI / 2;
      let cf, cg, fold;
      const pf = B.dot(0x5eead4), pg = B.dot(0xf472b6), tf = B.lineRod(0x5eead4, 0.022), tg = B.lineRod(0xf472b6, 0.022);
      const build = () => { [cf, cg, fold].forEach((x) => x && B.clear(x)); const F = PAIRS[key]; cf = B.curve(F.f, F.d[0], F.d[1], 0x5eead4); cg = B.curve(F.g, -4, 4, 0xf472b6, { opacity: 0.35, glow: 0.2 }); fold = B.curve(F.f, F.d[0], F.d[1], 0xf472b6); };
      api.readout("p", "Functions", { big: true }); api.readout("pf", "On f: point, slope", { color: "#5eead4" }); api.readout("pg", "On f⁻¹: point, slope", { color: "#f472b6" });
      api.choice("Pair", [{ value: "exp", label: "eˣ / ln x" }, { value: "cube", label: "x³ / ∛x" }, { value: "sin", label: "sin / arcsin" }], key, (v) => { key = v; build(); });
      api.slider({ label: "a", min: -1.2, max: 1.2, step: 0.05, value: a }, (v) => (a = v));
      api.toggle("Fold across y = x", true, (v) => (auto = v));
      build();
      const axis = new THREE.Vector3(1, 1, 0).normalize();
      let tt = 0;
      return {
        update(dt) {
          const F = PAIRS[key];
          tt += dt; flip = auto ? api.ease((Math.sin(tt * 0.6) + 1) / 2) : 1;
          fold.quaternion.setFromAxisAngle(axis, Math.PI * flip);
          const fa = F.f(a), m = nd(F.f, a);
          pf.position.copy(B.P(a, fa, 0.08)); pg.position.copy(B.P(fa, a, 0.08));
          tf.through(a, fa, m, 1.3); tg.through(fa, a, 1 / m, 1.3);
          api.set("p", F.s); api.set("pf", `(${fx(a, 2)}, ${fx(fa, 3)}),  f′(a) = ${fx(m, 3)}`); api.set("pg", `(${fx(fa, 3)}, ${fx(a, 2)}),  slope = 1/${fx(m, 3)} = ${fx(1 / m, 3)}`);
          api.caption("Reflecting across y = x swaps x and y, so every slope flips to its reciprocal: (f⁻¹)′(f(a)) = 1 / f′(a).");
        },
      };
    },
    linearization(api) {
      const { V } = api;
      let a = 4, w = 4, B, cg, dirty = true;
      const f = Math.sqrt;
      const tan = () => B.lineRod(0xfbbf24);
      let tl, pt;
      api.readout("L", "Tangent line L(x)", { big: true }); api.readout("est", "Estimate L(a + 0.1)"); api.readout("act", "Actual f(a + 0.1)"); api.readout("err", "Error");
      api.slider({ label: "a", min: 1, max: 9, step: 0.5, value: a }, (v) => { a = v; dirty = true; });
      api.slider({ label: "Zoom (window ± w)", min: 0.02, max: 4, step: 0.01, value: w }, (v) => { w = v; dirty = true; });
      return {
        update() {
          if (dirty) {
            dirty = false; const ya = f(a), hh = Math.max(w * 0.55, 0.02);
            const r = { xmin: Math.max(0, a - w), xmax: a + w, ymin: ya - hh, ymax: ya + hh, xstep: 0, ystep: 0 };
            if (!B) { B = board(api, { ...r, w: 11, h: 6.6 }); camFor(api, B); tl = tan(); pt = B.dot(0xf472b6); } else B.setRange(r);
            if (cg) B.clear(cg); cg = B.curve(f, r.xmin, r.xmax, 0x5eead4);
            tl.through(a, ya, nd(f, a)); pt.position.copy(B.P(a, ya, 0.08));
          }
          const m = nd(f, a), ya = f(a), est = ya + m * 0.1, act = f(a + 0.1);
          api.set("L", `L(x) = ${fx(ya, 3)} + ${fx(m, 4)}(x − ${a})`); api.set("est", fx(est, 5)); api.set("act", fx(act, 5)); api.set("err", fx(Math.abs(est - act), 6));
          api.caption(w < 0.2 ? "Zoomed in this far, the curve and its tangent line are almost the same: that's local linearity." : "Zoom in on the point and watch the curve straighten out.");
        },
      };
    },
    lhopital(api) {
      const { V } = api;
      const PAIRS = { sin: { f: Math.sin, g: (x) => x, s: "sin x / x", ans: "f′/g′ = cos 0 / 1 = 1" }, exp: { f: (x) => Math.exp(x) - 1, g: (x) => x, s: "(eˣ − 1) / x", ans: "f′/g′ = e⁰ / 1 = 1" }, cos: { f: (x) => 1 - Math.cos(x), g: (x) => x * x, s: "(1 − cos x) / x²", ans: "still 0/0 → apply again: sin x / 2x → cos x / 2 = ½" } };
      let key = "sin", h = 1, auto = true, cf, cg;
      const B = board(api, { xmin: -3, xmax: 3, ymin: -2.5, ymax: 3, w: 11, h: 6.6 }); camFor(api, B);
      const tf = B.lineRod(0x5eead4, 0.018), tg = B.lineRod(0xf472b6, 0.018), pf = B.dot(0x5eead4), pg = B.dot(0xf472b6);
      const build = () => { [cf, cg].forEach((c) => c && B.clear(c)); const F = PAIRS[key]; cf = B.curve(F.f, -3, 3, 0x5eead4); cg = B.curve(F.g, -3, 3, 0xf472b6); tf.through(0, 0, nd(F.f, 0)); tg.through(0, 0, nd(F.g, 0)); };
      api.readout("q", "Limit as x → 0", { big: true }); api.readout("v", "f(x) and g(x)"); api.readout("r", "f(x) / g(x)", { color: "#fbbf24" }); api.readout("ans", "L'Hôpital");
      api.choice("Limit", [{ value: "sin", label: "sin x / x" }, { value: "exp", label: "(eˣ−1)/x" }, { value: "cos", label: "(1−cos x)/x²" }], key, (v) => { key = v; build(); });
      api.toggle("Animate x → 0", true, (v) => (auto = v));
      build();
      let tt = 0;
      return {
        update(dt) {
          const F = PAIRS[key]; if (auto) { tt += dt; h = 2.5 * Math.pow(0.55, (tt * 1.1) % 9); }
          pf.position.copy(B.P(h, F.f(h), 0.08)); pg.position.copy(B.P(h, F.g(h), 0.08));
          api.set("q", F.s + " → 0/0"); api.set("v", `${fx(F.f(h), 5)},  ${fx(F.g(h), 5)}   (x = ${fx(h, 4)})`); api.set("r", fx(F.f(h) / F.g(h), 5)); api.set("ans", F.ans);
          api.caption("Both functions hit 0 at x = 0. Near there, each looks like its tangent line, so their ratio → the ratio of slopes.");
        },
      };
    },
    // ---------------------------------------------------------------- analytical applications
    mvt(api) {
      const { V } = api; const F = FN.poly; let a = 0, b = 4;
      const B = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: F.r[0], ymax: F.r[1], w: 11, h: 6.6 }); camFor(api, B);
      B.curve(F.f, F.d[0], F.d[1], 0x5eead4);
      const sec = B.lineRod(0xfbbf24), pa = B.dot(0xfbbf24), pb = B.dot(0xfbbf24), tans = [0, 1].map(() => B.lineRod(0xf472b6, 0.025)), pcs = [0, 1].map(() => B.dot(0xf472b6));
      api.readout("s", "Average rate on [a, b]", { big: true, color: "#fbbf24" }); api.readout("c", "c where f′(c) = average", { color: "#f472b6" });
      api.slider({ label: "a", min: -0.4, max: 4.4, step: 0.05, value: a }, (v) => (a = Math.min(v, b - 0.2)));
      api.slider({ label: "b", min: -0.2, max: 4.5, step: 0.05, value: b }, (v) => (b = Math.max(v, a + 0.2)));
      return {
        update() {
          const fa = F.f(a), fb = F.f(b), m = (fb - fa) / (b - a);
          pa.position.copy(B.P(a, fa, 0.08)); pb.position.copy(B.P(b, fb, 0.08)); sec.through(a, fa, m);
          const cs = []; const g = (x) => nd(F.f, x) - m;
          for (let i = 0; i < 300; i++) { let x1 = a + ((b - a) * i) / 300, x2 = a + ((b - a) * (i + 1)) / 300; if (g(x1) * g(x2) <= 0) { for (let k = 0; k < 40; k++) { const mm = (x1 + x2) / 2; g(x1) * g(mm) <= 0 ? (x2 = mm) : (x1 = mm); } if (!cs.some((c) => Math.abs(c - x1) < 1e-3) && x1 > a + 1e-3 && x1 < b - 1e-3) cs.push(x1); } }
          tans.forEach((t, i) => { t.visible = i < cs.length; pcs[i].visible = i < cs.length; if (cs[i] != null) { t.through(cs[i], F.f(cs[i]), m, 1.4); pcs[i].position.copy(B.P(cs[i], F.f(cs[i]), 0.08)); } });
          api.set("s", `[f(b) − f(a)]/(b − a) = ${fx(m, 3)}`); api.set("c", cs.length ? cs.map((c) => fx(c, 3)).join(",  ") : "—");
          api.caption("Somewhere between a and b, the tangent line is parallel to the secant line. If your average speed was 60 mph, at some instant you were going exactly 60.");
        },
      };
    },
    extrema(api, P) {
      const { V } = api; const F = FN.poly; let a = -0.5, b = 4.5;
      const B = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: F.r[0], ymax: F.r[1], w: 11, h: 6.6 }); camFor(api, B);
      let parts = [];
      const draw = () => { parts.forEach((p) => B.clear(p)); parts = [B.curve((x) => (nd(F.f, x) >= 0 ? F.f(x) : NaN), a, b, 0x4ade80, { n: 600 }), B.curve((x) => (nd(F.f, x) < 0 ? F.f(x) : NaN), a, b, 0xf87171, { n: 600 }), B.curve(F.f, F.d[0], F.d[1], 0x64748b, { r: 0.025, glow: 0, opacity: 0.4 })]; };
      const mx = B.dot(0xfbbf24, 0.17), mn = B.dot(0x60a5fa, 0.17); api.label("abs max", mx, { cls: "xs", offset: V(0, 0.4, 0) }); api.label("abs min", mn, { cls: "xs", offset: V(0, -0.4, 0) });
      const crit = [1, 3].map((c) => { const d = B.dot(0xffffff, 0.1); d.position.copy(B.P(c, F.f(c), 0.06)); return d; });
      api.readout("tbl", "Candidates (Closed Interval Method)", { big: true }); api.readout("max", "Absolute max", { color: "#fbbf24" }); api.readout("min", "Absolute min", { color: "#60a5fa" }); api.readout("t1", "First derivative test");
      api.slider({ label: "a", min: -0.5, max: 4, step: 0.1, value: a }, (v) => { a = Math.min(v, b - 0.3); draw(); });
      api.slider({ label: "b", min: 0, max: 4.6, step: 0.1, value: b }, (v) => { b = Math.max(v, a + 0.3); draw(); });
      draw();
      return {
        update() {
          const cand = [a, b, ...[1, 3].filter((c) => c > a && c < b)];
          const vals = cand.map((x) => ({ x, y: F.f(x) }));
          const hi = vals.reduce((p, q) => (q.y > p.y ? q : p)), lo = vals.reduce((p, q) => (q.y < p.y ? q : p));
          mx.position.copy(B.P(hi.x, hi.y, 0.1)); mn.position.copy(B.P(lo.x, lo.y, 0.1));
          api.set("tbl", vals.map((v) => `f(${fx(v.x, 2)}) = ${fx(v.y, 2)}`).join(" · "));
          api.set("max", `${fx(hi.y, 2)} at x = ${fx(hi.x, 2)}`); api.set("min", `${fx(lo.y, 2)} at x = ${fx(lo.x, 2)}`);
          api.set("t1", "x = 1: f′ goes + → − (local max) · x = 3: f′ goes − → + (local min)");
          api.caption("Green: f′ > 0, increasing. Red: f′ < 0, decreasing. White dots: critical points where f′ = 0.");
        },
      };
    },
    concavity(api) {
      const { V } = api; const f = (x) => x * x * x - 3 * x; let x = -2, dir = 1;
      const B = board(api, { xmin: -2.5, xmax: 2.5, ymin: -4, ymax: 4, w: 11, h: 6.6 }); camFor(api, B);
      B.curve((t) => (t >= 0 ? f(t) : NaN), 0, 2.5, 0x5eead4, { n: 300 }); B.curve((t) => (t <= 0 ? f(t) : NaN), -2.5, 0, 0xf472b6, { n: 300 });
      const ip = B.dot(0xfbbf24, 0.15); ip.position.copy(B.P(0, 0, 0.08)); api.label("inflection point", ip, { cls: "xs", offset: V(0.9, -0.3, 0) });
      [-1, 1].forEach((c) => { const d = B.dot(0xffffff, 0.1); d.position.copy(B.P(c, f(c), 0.06)); });
      const tan = B.lineRod(0xfbbf24), pt = B.dot(0xfbbf24);
      api.readout("f2", "f″(x) = 6x", { big: true }); api.readout("sh", "Shape"); api.readout("tl", "Tangent line is"); api.readout("t2", "Second derivative test");
      return {
        update(dt) {
          x += dir * dt * 0.7; if (x > 2.3) dir = -1; if (x < -2.3) dir = 1;
          const y = f(x), m = nd(f, x), c = nd2(f, x);
          pt.position.copy(B.P(x, y, 0.1)); tan.through(x, y, m, 1.2);
          api.set("f2", fx(c, 2)); api.set("sh", c > 0.05 ? "Concave up ∪ (cyan): slopes increasing" : c < -0.05 ? "Concave down ∩ (pink): slopes decreasing" : "Inflection: concavity changes");
          api.set("tl", c > 0 ? "below the curve (underestimates)" : "above the curve (overestimates)");
          api.set("t2", "f′(1) = 0, f″(1) = 6 > 0 → local min · f′(−1) = 0, f″(−1) = −6 < 0 → local max");
        },
      };
    },
    // ---------------------------------------------------------------- integrals
    riemann(api, P) {
      const { V, THREE } = api;
      const FUNCS = { quad: { f: (x) => 0.4 * x * x + 0.5, a: 0, b: 4, r: [-0.5, 7.5], s: "f(x) = 0.4x² + 0.5 on [0, 4]" }, sin: { f: Math.sin, a: 0, b: 2 * Math.PI, r: [-1.4, 1.4], s: "f(x) = sin x on [0, 2π]" }, sqrt: { f: Math.sqrt, a: 0, b: 4, r: [-0.4, 2.6], s: "f(x) = √x on [0, 4]" } };
      let key = P.fn || "quad", n = 6, method = P.method || "left";
      let B, bars, cg;
      const setup = () => { const F = FUNCS[key]; if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); } B = board(api, { xmin: F.a - 0.3, xmax: F.b + 0.3, ymin: F.r[0], ymax: F.r[1], w: 11, h: 6.6 }); api.view(V(4.5, 3.5, 11.5), V(0, 0, 0)); cg = B.curve(F.f, F.a - 0.3, F.b + 0.3, 0x5eead4); bars = null; rebuild(); };
      const rebuild = () => {
        const F = FUNCS[key]; if (bars) B.clear(bars); bars = api.group(B.g);
        const dx = (F.b - F.a) / n; const shapesP = [], shapesN = [];
        for (let i = 0; i < n; i++) {
          const x0 = F.a + i * dx, x1 = x0 + dx;
          const h0 = method === "left" ? F.f(x0) : method === "right" ? F.f(x1) : method === "mid" ? F.f(x0 + dx / 2) : F.f(x0);
          const h1 = method === "trap" ? F.f(x1) : h0;
          const p0 = B.P(x0, 0), p1 = B.P(x1, 0), q0 = B.P(x0, h0), q1 = B.P(x1, h1);
          const s = new THREE.Shape([new THREE.Vector2(p0.x + 0.01, p0.y), new THREE.Vector2(p1.x - 0.01, p1.y), new THREE.Vector2(q1.x - 0.01, q1.y), new THREE.Vector2(q0.x + 0.01, q0.y)]);
          (h0 + h1 >= 0 ? shapesP : shapesN).push(s);
        }
        const mk = (shapes, color) => { if (!shapes.length) return; api.mesh(new THREE.ExtrudeGeometry(shapes, { depth: 0.9, bevelEnabled: false }), color, { parent: bars, opacity: 0.7, rough: 0.25, pos: V(0, 0, -0.45) }); };
        mk(shapesP, 0x5eead4); mk(shapesN, 0xf472b6);
      };
      const sum = () => { const F = FUNCS[key]; const dx = (F.b - F.a) / n; let s = 0; for (let i = 0; i < n; i++) { const x0 = F.a + i * dx; s += method === "left" ? F.f(x0) : method === "right" ? F.f(x0 + dx) : method === "mid" ? F.f(x0 + dx / 2) : (F.f(x0) + F.f(x0 + dx)) / 2; } return s * dx; };
      api.readout("fn", "Function", { big: true }); api.readout("s", "Riemann sum", { color: "#5eead4" }); api.readout("ex", "Exact ∫ (the limit)"); api.readout("err", "Error");
      api.choice("Function", [{ value: "quad", label: "0.4x² + 0.5" }, { value: "sqrt", label: "√x" }, { value: "sin", label: "sin x" }], key, (v) => { key = v; setup(); });
      api.choice("Method", [{ value: "left", label: "Left" }, { value: "right", label: "Right" }, { value: "mid", label: "Midpoint" }, { value: "trap", label: "Trapezoid" }], method, (v) => { method = v; rebuild(); });
      api.slider({ label: "Number of rectangles n", min: 1, max: 80, step: 1, value: n }, (v) => { n = v; rebuild(); });
      setup();
      return {
        update() {
          const F = FUNCS[key], s = sum(), ex = simpson(F.f, F.a, F.b);
          api.set("fn", F.s); api.set("s", fx(s, 5)); api.set("ex", fx(ex, 5)); api.set("err", `${fx(Math.abs(s - ex), 5)} (${s > ex + 1e-9 ? "overestimate" : s < ex - 1e-9 ? "underestimate" : "exact"})`);
          api.caption(key === "sin" ? "Area below the x-axis (pink) counts as negative: the definite integral is a signed area." : "More, thinner slabs → the sum approaches the exact area under the curve.");
        },
      };
    },
    ftc(api, P) {
      const { V } = api;
      const FUNCS = { cos: { f: (t) => Math.cos(t) + 0.5, A: (x) => Math.sin(x) + 0.5 * x, s: "f(t) = cos t + 0.5", r: [-1, 2], R: [-0.5, 4] }, lin: { f: (t) => t - 2, A: (x) => x * x / 2 - 2 * x, s: "f(t) = t − 2", r: [-2.5, 4.5], R: [-2.5, 4.5] } };
      let key = P.fn || "cos", x = 0, auto = true;
      let Bf, BA, area, pA, tanA, pf, trace = [], tr, cf;
      const setup = () => {
        [Bf, BA].forEach((B) => { if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); } });
        const F = FUNCS[key];
        Bf = board(api, { xmin: 0, xmax: 6.5, ymin: F.r[0], ymax: F.r[1], w: 10, h: 3.6, at: V(0, 2.2, 0), title: F.s });
        BA = board(api, { xmin: 0, xmax: 6.5, ymin: F.R[0], ymax: F.R[1], w: 10, h: 3.6, at: V(0, -2.2, 0.6), title: "A(x) = ∫₀ˣ f(t) dt" });
        api.view(V(2.5, 1.5, 15.5), V(0, 0, 0));
        cf = Bf.curve(F.f, 0, 6.5, 0x5eead4); BA.curve(F.A, 0, 6.5, 0xfbbf24, { opacity: 0.2, glow: 0.05 });
        tr = api.tube([V(), V(0.01, 0, 0)], 0.06, 0xfbbf24, { parent: BA.g, glow: 0.6, seg: 300 });
        pA = BA.dot(0xfbbf24); tanA = BA.lineRod(0xf472b6); pf = Bf.dot(0xf472b6); trace = []; area = null;
      };
      api.readout("x", "x", { big: true }); api.readout("A", "A(x) = signed area", { color: "#fbbf24" }); api.readout("dA", "Slope of A at x", { color: "#f472b6" }); api.readout("f", "f(x)", { color: "#f472b6" });
      api.choice("f(t)", [{ value: "cos", label: "cos t + 0.5" }, { value: "lin", label: "t − 2" }], key, (v) => { key = v; setup(); });
      const xs = api.slider({ label: "x", min: 0, max: 6.5, step: 0.01, value: 0 }, (v) => { x = v; auto = false; ag.set(false); trace = []; });
      const ag = api.toggle("Sweep automatically", true, (v) => (auto = v));
      setup();
      let frame = 0;
      return {
        update(dt) {
          const F = FUNCS[key];
          if (auto) { x += dt * 0.8; if (x > 6.5) { x = 0; trace = []; } xs.set(x); }
          // positive and negative parts drawn separately so color shows the sign
          if (area) { Bf.clear(area); }
          area = api.group(Bf.g);
          const pos = Bf.area((t) => Math.max(0, F.f(t)), () => 0, 0, x, 0x5eead4, { n: 60 }); if (pos) area.add(pos);
          const neg = Bf.area(() => 0, (t) => Math.min(0, F.f(t)), 0, x, 0xf472b6, { n: 60 }); if (neg) area.add(neg);
          const A = F.A(x);
          pf.position.copy(Bf.P(x, F.f(x), 0.08)); pA.position.copy(BA.P(x, A, 0.08)); tanA.through(x, A, F.f(x), 0.9);
          trace.push(BA.P(x, A, 0.02)); if (trace.length > 2) tr.setPoints(trace);
          api.set("x", fx(x, 2)); api.set("A", fx(A, 3)); api.set("dA", fx(nd(F.A, x), 3)); api.set("f", fx(F.f(x), 3));
          api.caption("Fundamental Theorem: A′(x) = f(x). The rate the area grows equals the height of f at the edge.");
        },
      };
    },
    antideriv(api) {
      const { V } = api;
      const FAM = { sq: { F: (x) => x * x, s: "F(x) = x² + C", d: "f(x) = 2x" }, sin: { F: Math.sin, s: "F(x) = sin x + C", d: "f(x) = cos x" }, cub: { F: (x) => x * x * x / 3 - x, s: "F(x) = x³/3 − x + C", d: "f(x) = x² − 1" } };
      let key = "sq", x = 1, auto = true;
      const B = board(api, { xmin: -3, xmax: 3, ymin: -4, ymax: 6, w: 10, h: 6.6 });
      api.view(V(9, 5, 9), V(0, 0, -1.2));
      const Cs = [-3, -2, -1, 0, 1, 2, 3];
      const COLS = [0xf472b6, 0xa78bfa, 0x60a5fa, 0x5eead4, 0x4ade80, 0xfbbf24, 0xfb923c];
      let curves = [];
      const tans = Cs.map((c, i) => B.lineRod(COLS[i], 0.02)), dots = Cs.map((c, i) => B.dot(COLS[i], 0.1));
      const build = () => { curves.forEach((c) => B.clear(c)); const F = FAM[key]; curves = Cs.map((c, i) => B.curve((t) => F.F(t) + c, -3, 3, COLS[i], { z: -i * 0.4, r: 0.045 })); };
      api.readout("fam", "Family of antiderivatives", { big: true }); api.readout("d", "All have derivative"); api.readout("m", "Slope at x, every curve", { color: "#fbbf24" });
      api.choice("f(x)", [{ value: "sq", label: "2x" }, { value: "sin", label: "cos x" }, { value: "cub", label: "x² − 1" }], key, (v) => { key = v; build(); });
      api.toggle("Slide x", true, (v) => (auto = v));
      build();
      let tt = 0;
      return {
        update(dt) {
          const F = FAM[key]; if (auto) { tt += dt; x = 2.2 * Math.sin(tt * 0.5); }
          const m = nd(F.F, x);
          Cs.forEach((c, i) => { const y = F.F(x) + c; dots[i].position.copy(B.P(x, y, -i * 0.4 + 0.05)); tans[i].through(x, y, m, 0.8); tans[i].position.z = -i * 0.4 + 0.06; });
          api.set("fam", F.s + "  (C = −3 … 3, stacked in depth)"); api.set("d", F.d); api.set("m", fx(m, 3) + " (all parallel)");
          api.caption("Adding a constant shifts the curve up or down without changing any slope. An initial condition picks one curve.");
        },
      };
    },
    avg(api) {
      const { V, THREE } = api;
      const f = (x) => 0.6 * Math.sin(x * 1.4) + 0.15 * x * x + 0.6; const a = 0, b = 4;
      const B = board(api, { xmin: -0.3, xmax: 4.3, ymin: -0.5, ymax: 4, w: 11, h: 6.6 }); camFor(api, B);
      B.curve(f, a, b, 0x5eead4);
      const n = 80, dx = (b - a) / n;
      const bars = api.instanced(new THREE.BoxGeometry(1, 1, 1), api.mat(0x38bdf8, { opacity: 0.7, rough: 0.15 }), n, { parent: B.g });
      const avg = simpson(f, a, b) / (b - a);
      const lineR = B.lineRod(0xfbbf24); lineR.through(a, avg, 0, (b - a) / 2 + 0.01); lineR.position.x += B.P(a + (b - a) / 2, 0).x - B.P(a, 0).x;
      lineR.set(B.P(a, avg, 0.5), B.P(b, avg, 0.5));
      const cs = []; for (let i = 0; i < 400; i++) { const x1 = a + (b - a) * i / 400, x2 = x1 + (b - a) / 400; if ((f(x1) - avg) * (f(x2) - avg) <= 0) cs.push((x1 + x2) / 2); }
      cs.forEach((c) => { const d = B.dot(0xf472b6, 0.12); d.position.copy(B.P(c, avg, 0.55)); });
      let lvl = 0, auto = true;
      api.readout("avg", "Average value", { big: true, color: "#fbbf24" }); api.readout("int", "∫ f(x) dx on [0, 4]"); api.readout("c", "f(c) = average at c =");
      const ls = api.slider({ label: "Let the water level out", min: 0, max: 1, step: 0.01, value: 0 }, (v) => { lvl = v; auto = false; tg.set(false); });
      const tg = api.toggle("Animate", true, (v) => (auto = v));
      let tt = 0;
      return {
        update(dt) {
          if (auto) { tt += dt; lvl = api.ease(Math.min(1, Math.max(0, (Math.sin(tt * 0.7) + 0.6) / 1.2))); ls.set(lvl); }
          for (let i = 0; i < n; i++) {
            const xm = a + (i + 0.5) * dx, h = api.lerp(f(xm), avg, lvl);
            const M = new THREE.Matrix4().compose(B.P(xm, h / 2, 0), new THREE.Quaternion(), V(dx * B.sx * 0.99, Math.max(0.001, h * B.sy), 1));
            bars.setMatrixAt(i, M);
          }
          bars.commit();
          api.set("avg", `(1/(b − a)) ∫ f dx = ${fx(avg, 4)}`); api.set("int", fx(simpson(f, a, b), 4)); api.set("c", cs.map((c) => fx(c, 2)).join(", "));
          api.caption("Let the 'water' under the curve settle flat: its level is the average value. Same volume, same area.");
        },
      };
    },
    between(api) {
      const { V } = api;
      const PAIRS = { lin: { f: (x) => x + 2, g: (x) => x * x, a: -1, b: 2, s: "y = x + 2 and y = x²", d: [-2, 3], r: [-1, 6] }, root: { f: Math.sqrt, g: (x) => x * x, a: 0, b: 1, s: "y = √x and y = x²", d: [-0.3, 1.5], r: [-0.3, 1.6] } };
      let key = "lin", B, x, slab, dir = 1;
      const setup = () => {
        const F = PAIRS[key]; if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); }
        B = board(api, { xmin: F.d[0], xmax: F.d[1], ymin: F.r[0], ymax: F.r[1], w: 11, h: 6.6 }); camFor(api, B);
        B.curve(F.f, F.d[0], F.d[1], 0x5eead4); B.curve(F.g, F.d[0], F.d[1], 0xf472b6);
        B.area(F.f, F.g, F.a, F.b, 0xa78bfa, { opacity: 0.35, depth: 0.5 });
        slab = api.box(1, 1, 0.8, 0xfbbf24, { parent: B.g, opacity: 0.85, glow: 0.3 }); x = F.a;
      };
      api.readout("p", "Region between", { big: true }); api.readout("slice", "Slice height top − bottom", { color: "#fbbf24" }); api.readout("A", "Area = ∫ (top − bottom) dx");
      api.choice("Curves", [{ value: "lin", label: "x + 2 and x²" }, { value: "root", label: "√x and x²" }], key, (v) => { key = v; setup(); });
      setup();
      return {
        update(dt) {
          const F = PAIRS[key]; x += dir * dt * (F.b - F.a) / 4; if (x > F.b) dir = -1; if (x < F.a) dir = 1;
          const top = F.f(x), bot = F.g(x), w = (F.b - F.a) / 40;
          slab.scale.set(w * B.sx, Math.max(0.001, (top - bot) * B.sy), 1); slab.position.copy(B.P(x, (top + bot) / 2, 0));
          api.set("p", F.s); api.set("slice", fx(top - bot, 3)); api.set("A", `∫ from ${F.a} to ${F.b} = ${fx(simpson((t) => F.f(t) - F.g(t), F.a, F.b), 4)}`);
        },
      };
    },
  };

  // ===================================================================== CHAIN RULE GEARS
  L.register("gears", (api, P) => {
    const { V, THREE } = api;
    api.view(V(2, 4, 12), V(0, 0, 0));
    const gearGeo = (teeth, mod = 0.18) => {
      const R = (teeth * mod) / 2, ro = R + mod, ri = R - mod * 1.2, s = new THREE.Shape();
      for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2, d = (Math.PI * 2) / teeth; const pts = [[ri, a], [ri, a + d * 0.15], [ro, a + d * 0.3], [ro, a + d * 0.55], [ri, a + d * 0.7], [ri, a + d]]; pts.forEach(([r, t], k) => (i === 0 && k === 0 ? s.moveTo(r * Math.cos(t), r * Math.sin(t)) : s.lineTo(r * Math.cos(t), r * Math.sin(t)))); }
      const hole = new THREE.Path(); hole.absarc(0, 0, 0.15, 0, Math.PI * 2, true); s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -0.175); return { g, R };
    };
    let tA = 12, tB = 24, tB2 = 10, tC = 30, w = 1;
    let gA, gB, gB2, gC, ang = 0;
    const mats = [api.mat(0x5eead4, { metal: 0.6, rough: 0.3 }), api.mat(0xa78bfa, { metal: 0.6, rough: 0.3 }), api.mat(0xa78bfa, { metal: 0.6, rough: 0.3 }), api.mat(0xf472b6, { metal: 0.6, rough: 0.3 })];
    const grp = api.group();
    const lab = [api.label("x", V(), { cls: "am" }), api.label("u", V(), { cls: "am" }), api.label("y", V(), { cls: "am" })];
    const build = () => {
      while (grp.children.length) grp.remove(grp.children[0]);
      const A = gearGeo(tA), Bq = gearGeo(tB), B2 = gearGeo(tB2), Cq = gearGeo(tC);
      gA = new THREE.Mesh(A.g, mats[0]); gB = new THREE.Mesh(Bq.g, mats[1]); gB2 = new THREE.Mesh(B2.g, mats[2]); gC = new THREE.Mesh(Cq.g, mats[3]);
      const xA = -(A.R + Bq.R), xC = B2.R + Cq.R;
      gA.position.set(xA, 0, 0); gB.position.set(0, 0, 0); gB2.position.set(0, 0, 0.5); gC.position.set(xC, 0, 0.5);
      grp.add(gA, gB, gB2, gC); grp.position.x = -(xA + xC) / 2;
      [[xA, 0], [0, 0.25], [xC, 0.5]].forEach(([x, z]) => grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 12).rotateX(Math.PI / 2), api.mat(0x94a3b8, { metal: 0.8, rough: 0.2 })).translateX(x).translateZ(z)));
      lab[0].target = V(xA + grp.position.x, A.R + 0.7, 0); lab[1].target = V(grp.position.x, Bq.R + 0.7, 0); lab[2].target = V(xC + grp.position.x, Cq.R + 0.7, 0.5);
    };
    api.readout("ch", "Chain rule", { big: true }); api.readout("r1", "du/dx (gear x drives u)", { color: "#a78bfa" }); api.readout("r2", "dy/du (gear u drives y)", { color: "#f472b6" }); api.readout("dydx", "dy/dx = dy/du · du/dx", { color: "#fbbf24" }); api.readout("turns", "Turns");
    api.slider({ label: "Teeth on x gear", min: 8, max: 24, step: 1, value: tA }, (v) => { tA = v; build(); });
    api.slider({ label: "Teeth on u gear", min: 12, max: 32, step: 1, value: tB }, (v) => { tB = v; build(); });
    api.slider({ label: "Teeth on y gear", min: 10, max: 36, step: 1, value: tC }, (v) => { tC = v; build(); });
    api.slider({ label: "Turn x at (rad/s)", min: -3, max: 3, step: 0.1, value: w }, (v) => (w = v));
    build();
    return {
      update(dt) {
        ang += w * dt;
        const k1 = -tA / tB, k2 = -tB2 / tC; // meshing gears turn the opposite way
        gA.rotation.z = ang; gB.rotation.z = ang * k1 + Math.PI / tB; gB2.rotation.z = gB.rotation.z; gC.rotation.z = ang * k1 * k2 + Math.PI / tC;
        api.set("ch", "y = f(u),  u = g(x)");
        api.set("r1", `${fx(k1, 3)}  (−${tA}/${tB})`); api.set("r2", `${fx(k2, 3)}  (−${tB2}/${tC})`); api.set("dydx", fx(k1 * k2, 4));
        api.set("turns", `x: ${fx(ang / (2 * Math.PI), 2)} · u: ${fx((ang * k1) / (2 * Math.PI), 2)} · y: ${fx((ang * k1 * k2) / (2 * Math.PI), 2)}`);
        api.caption("Rates multiply through the chain: if u turns 0.5× as fast as x and y turns 0.33× as fast as u, then y turns 0.5 × 0.33 as fast as x.");
      },
    };
  });

  // ===================================================================== PRODUCT RULE (growing rectangle)
  L.register("product", (api) => {
    const { V } = api;
    api.view(V(3, 7, 9), V(2.5, 0, -1.5));
    const f = (t) => 1 + 0.6 * t, g = (t) => 1 + 0.25 * t * t, fp = () => 0.6, gp = (t) => 0.5 * t;
    let t = 1, dt0 = 0.5, auto = true;
    const base = api.box(1, 0.3, 1, 0x60a5fa, { opacity: 0.85, rough: 0.3 });
    const s1 = api.box(1, 0.3, 1, 0x5eead4, { glow: 0.3 }), s2 = api.box(1, 0.3, 1, 0xf472b6, { glow: 0.3 }), s3 = api.box(1, 0.3, 1, 0xfbbf24, { glow: 0.4 });
    api.floor(16, { y: -0.16, opacity: 0.2 });
    const lf = api.label("f(t)", V(), { cls: "am" }), lg = api.label("g(t)", V(), { cls: "am" });
    api.readout("A", "Area f·g", { big: true }); api.readout("a", "f′g · Δt (cyan strip)", { color: "#5eead4" }); api.readout("b", "f·g′ · Δt (pink strip)", { color: "#f472b6" }); api.readout("c", "f′g′ · Δt² (corner)", { color: "#fbbf24" }); api.readout("r", "d(fg)/dt = f′g + fg′");
    api.slider({ label: "Δt", min: 0.02, max: 1, step: 0.01, value: dt0 }, (v) => (dt0 = v));
    const ts = api.slider({ label: "t", min: 0, max: 4, step: 0.01, value: t }, (v) => { t = v; auto = false; tg.set(false); });
    const tg = api.toggle("Grow automatically", true, (v) => (auto = v));
    return {
      update(dt) {
        if (auto) { t += dt * 0.4; if (t > 4) t = 0; ts.set(t); }
        const F = f(t), G = g(t), dF = fp(t) * dt0, dG = gp(t) * dt0;
        base.scale.set(F, 1, G); base.position.set(F / 2, 0, -G / 2);
        s1.scale.set(dF, 1, G); s1.position.set(F + dF / 2, 0, -G / 2);
        s2.scale.set(F, 1, Math.max(0.001, dG)); s2.position.set(F / 2, 0, -G - dG / 2);
        s3.scale.set(dF, 1, Math.max(0.001, dG)); s3.position.set(F + dF / 2, 0, -G - dG / 2);
        lf.target = V(F / 2, 0.3, 0.4); lg.target = V(-0.4, 0.3, -G / 2);
        api.set("A", `${fx(F, 2)} × ${fx(G, 2)} = ${fx(F * G, 3)}`);
        api.set("a", fx(fp(t) * G * dt0, 3)); api.set("b", fx(F * gp(t) * dt0, 3)); api.set("c", fx(fp(t) * gp(t) * dt0 * dt0, 4) + " → vanishes as Δt → 0");
        api.set("r", `${fx(fp(t) * G, 3)} + ${fx(F * gp(t), 3)} = ${fx(fp(t) * G + F * gp(t), 3)}`);
      },
    };
  });

  // ===================================================================== MOTION ALONG A LINE (x, v, a · tank draining)
  L.register("motion", (api, P) => {
    if (P.mode === "tank") return tank(api, P);
    const { V } = api;
    const integral = P.mode === "integral";
    api.view(V(0, 4, 12), V(0, 0.5, 0));
    const X = (t) => t * t * t - 6 * t * t + 9 * t, Vv = (t) => 3 * t * t - 12 * t + 9, A = (t) => 6 * t - 12;
    const sc = 1.1;
    api.box(14, 0.15, 0.6, 0x1f2937, { pos: V(0, -0.1, 0), metal: 0.4 });
    for (let x = -2; x <= 5; x++) { api.box(0.03, 0.02, 0.6, 0x94a3b8, { pos: V(x * sc * 1.5 - 1.5, 0, 0) }); api.label(String(x), V(x * sc * 1.5 - 1.5, -0.4, 0.5), { cls: "xs" }); }
    const W = (x) => x * sc * 1.5 - 1.5;
    const car = api.group(); api.box(0.8, 0.4, 0.5, 0x5eead4, { parent: car, pos: V(0, 0.3, 0), rough: 0.3, metal: 0.2 }); api.box(0.45, 0.25, 0.45, 0x0f766e, { parent: car, pos: V(-0.05, 0.6, 0) });
    [-0.25, 0.25].forEach((x) => [-0.27, 0.27].forEach((z) => { const w = api.cyl(0.11, 0.06, 0x111827, { parent: car, pos: V(x, 0.11, z) }); w.rotation.x = Math.PI / 2; }));
    const va = api.arrow(0x5eead4, { r: 0.05 }), aa = api.arrow(0xf472b6, { r: 0.05 });
    const tr = api.trail(400, 0xfbbf24);
    let t = 0, dist = 0, last = 0;
    api.readout("t", "t (s)", { big: true }); api.readout("x", "Position x(t) = t³ − 6t² + 9t"); api.readout("v", "Velocity v = x′(t)", { color: "#5eead4" }); api.readout("a", "Acceleration a = v′(t)", { color: "#f472b6" }); api.readout("s", integral ? "Displacement vs distance" : "Speed is");
    const plot = api.plot({ title: integral ? "v(t): area = displacement" : "x (amber), v (cyan), a (pink)", series: [{ label: "x", color: "#fbbf24" }, { label: "v", color: "#5eead4" }, { label: "a", color: "#f472b6" }], min: -12, max: 14, span: 300, refLine: 0 });
    return {
      update(dt) {
        const prev = t; t += dt * 0.8; if (t > 4.4) { t = 0; dist = 0; plot.clear(); tr.clear(); }
        const x = X(t), v = Vv(t), a = A(t);
        dist += Math.abs(X(t) - X(prev) );
        car.position.set(W(x), 0, 0); car.rotation.y = v < 0 ? Math.PI : 0;
        va.set(V(W(x), 1.2, 0), V(v * 0.25, 0, 0)); aa.set(V(W(x), 1.6, 0), V(a * 0.15, 0, 0));
        tr.push(V(W(x), 0.05 + t * 0.12, -0.5));
        api.set("t", fx(t, 2)); api.set("x", fx(x, 3)); api.set("v", fx(v, 3) + (Math.abs(v) < 0.15 ? " (turning around)" : v > 0 ? " → right" : " ← left")); api.set("a", fx(a, 3));
        api.set("s", integral ? `∫v dt = ${fx(x, 2)} m · ∫|v| dt = ${fx(dist, 2)} m` : v * a > 0 ? "speeding up (v and a same sign)" : "slowing down (v and a opposite signs)");
        plot.push([x, v, a]);
      },
    };
  });

  function tank(api) {
    const { V, THREE } = api;
    api.view(V(4, 4, 11), V(0, 1.2, 0));
    const Rt = 1.6, H0 = 4, k = 0.6; // Torricelli: dh/dt = −k√h
    api.cyl(Rt, H0, 0x93c5fd, { pos: V(0, H0 / 2, 0), opacity: 0.14, open: true, side: "double", depthWrite: false });
    api.cyl(Rt + 0.05, 0.1, 0x475569, { pos: V(0, 0, 0) });
    const water = api.cyl(Rt - 0.03, 1, 0x0ea5e9, { opacity: 0.7, rough: 0.05 });
    const spout = api.cyl(0.1, 0.5, 0x94a3b8, { pos: V(Rt + 0.2, 0.25, 0) }); spout.rotation.z = Math.PI / 2;
    const drops = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0x38bdf8, { glow: 0.2 }), 80);
    const dp = []; let h = H0 * 0.95, t = 0;
    api.readout("h", "Water height h", { big: true }); api.readout("dh", "dh/dt = −k√h"); api.readout("dV", "dV/dt = πr² · dh/dt"); api.readout("t", "Time");
    const plot = api.plot({ title: "h(t)", series: [{ label: "h", color: "#38bdf8" }], min: 0, max: 4, span: 400 });
    api.button("Refill", () => { h = H0 * 0.95; t = 0; plot.clear(); });
    return {
      update(dt) {
        const dh = -k * Math.sqrt(Math.max(0, h)); h = Math.max(0, h + dh * dt); t += dt;
        water.scale.y = Math.max(0.001, h); water.position.y = h / 2;
        const speed = Math.sqrt(2 * 9.8 * h) * 0.25;
        if (h > 0.02 && dp.length < 80) dp.push({ p: V(Rt + 0.45, 0.25, 0), v: V(speed, 0, 0) });
        for (let i = dp.length - 1; i >= 0; i--) { const d = dp[i]; d.v.y -= 9.8 * dt * 0.4; d.p.addScaledVector(d.v, dt); if (d.p.y < -1.5) dp.splice(i, 1); }
        dp.forEach((d, i) => drops.ball(i, d.p, 0.06)); for (let i = dp.length; i < 80; i++) drops.hide(i); drops.commit();
        api.set("h", fx(h, 3) + " m"); api.set("dh", fx(dh, 3) + " m/s"); api.set("dV", fx(Math.PI * Rt * Rt * dh, 3) + " m³/s"); api.set("t", fx(t, 1) + " s");
        api.caption("The emptier the tank, the slower it drains: the rate of change depends on the amount left.");
        plot.push([h]);
      },
    };
  }

  // ===================================================================== RELATED RATES (ladder · cone · balloon)
  L.register("related", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "ladder";
    api.readout("q", "Known rate", { big: true }); api.readout("now", "Right now"); api.readout("eq", "Relationship"); api.readout("ans", "Unknown rate", { color: "#fbbf24" });
    if (mode === "ladder") {
      api.view(V(7, 3, 9), V(1.5, 2, 0));
      const Lh = 5; let rate = 0.5, x = 1;
      api.box(0.3, 6, 4, 0x64748b, { pos: V(-0.15, 3, 0), rough: 0.8 }); api.box(9, 0.1, 4, 0x334155, { pos: V(4.2, -0.05, 0), rough: 0.9 });
      const lad = api.group();
      const r1 = api.rod(V(), V(), 0.06, 0xfbbf24, { parent: lad, metal: 0.3 }), r2 = api.rod(V(), V(), 0.06, 0xfbbf24, { parent: lad, metal: 0.3 });
      const rungs = Array.from({ length: 9 }, () => api.rod(V(), V(), 0.035, 0xfde68a, { parent: lad }));
      const ax = api.arrow(0x5eead4, { r: 0.05 }), ay = api.arrow(0xf472b6, { r: 0.05 });
      api.slider({ label: "Bottom slides out at dx/dt", min: 0.1, max: 1.5, step: 0.05, value: rate, unit: "m/s" }, (v) => (rate = v));
      return {
        update(dt) {
          x += rate * dt; if (x > 4.9) x = 1;
          const y = Math.sqrt(Lh * Lh - x * x), dy = (-x / y) * rate;
          const bot = V(x, 0, 0), top = V(0.02, y, 0);
          r1.set(bot.clone().add(V(0, 0, 0.3)), top.clone().add(V(0, 0, 0.3))); r2.set(bot.clone().add(V(0, 0, -0.3)), top.clone().add(V(0, 0, -0.3)));
          rungs.forEach((r, i) => { const p = bot.clone().lerp(top, (i + 1) / 10); r.set(p.clone().add(V(0, 0, 0.3)), p.clone().add(V(0, 0, -0.3))); });
          ax.set(V(x, 0.15, 0.6), V(rate, 0, 0), 1.2); ay.set(V(0.25, y, 0.6), V(0, dy, 0), 1.2);
          api.set("q", `dx/dt = ${fx(rate, 2)} m/s`); api.set("now", `x = ${fx(x, 2)} m, y = ${fx(y, 2)} m (ladder = 5 m)`); api.set("eq", "x² + y² = 25 → 2x·dx/dt + 2y·dy/dt = 0");
          api.set("ans", `dy/dt = −(x/y)·dx/dt = ${fx(dy, 3)} m/s`);
          api.caption(y < 1.5 ? "The top falls faster and faster as it nears the ground, even though the bottom moves at a steady speed." : "");
        },
      };
    }
    if (mode === "cone") {
      api.view(V(5, 4, 10), V(0, 2, 0));
      const Hc = 4, Rc = 2; let rate = 1.5, Vw = 0.05;
      const shell = api.mesh(new THREE.ConeGeometry(Rc, Hc, 48, 1, true), 0x93c5fd, { opacity: 0.15, side: "double", depthWrite: false, pos: V(0, Hc / 2, 0) }); shell.rotation.x = Math.PI;
      const water = api.mesh(new THREE.ConeGeometry(1, 1, 48), 0x0ea5e9, { opacity: 0.75, rough: 0.05 }); water.rotation.x = Math.PI;
      const stream = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0x38bdf8, { glow: 0.2 }), 40); const sp = [];
      api.slider({ label: "Water in at dV/dt", min: 0.3, max: 4, step: 0.1, value: rate, unit: "m³/min" }, (v) => (rate = v));
      api.button("Empty", () => (Vw = 0.05));
      return {
        update(dt) {
          const Vmax = (Math.PI * Rc * Rc * Hc) / 3;
          Vw += rate * dt * 0.5; if (Vw > Vmax) Vw = 0.05;
          const h = Math.cbrt((12 * Vw) / Math.PI), r = h / 2; // r = h/2 (similar triangles)
          water.scale.set(r, h, r); water.position.y = h / 2;
          const dh = (4 * rate) / (Math.PI * h * h);
          if (sp.length < 40) sp.push(V(api.gauss() * 0.05, 6, api.gauss() * 0.05));
          for (let i = sp.length - 1; i >= 0; i--) { sp[i].y -= dt * 6; if (sp[i].y < h) sp.splice(i, 1); }
          sp.forEach((p, i) => stream.ball(i, p, 0.07)); for (let i = sp.length; i < 40; i++) stream.hide(i); stream.commit();
          api.set("q", `dV/dt = ${fx(rate, 1)} m³/min`); api.set("now", `h = ${fx(h, 2)} m, r = ${fx(r, 2)} m, V = ${fx(Vw, 2)} m³`);
          api.set("eq", "V = ⅓πr²h, r = h/2 → V = πh³/12 → dV/dt = (π h²/4) dh/dt");
          api.set("ans", `dh/dt = 4(dV/dt)/(πh²) = ${fx(dh, 3)} m/min`);
          api.caption("Same inflow, but the level rises more slowly as the cone widens.");
        },
      };
    }
    // balloon
    api.view(V(0, 2, 10), V(0, 1.5, 0));
    let rate = 3, Vb = 4;
    const ball = api.sphere(1, 0xf472b6, { rough: 0.15, metal: 0.05, pos: V(0, 2, 0) });
    const knot = api.mesh(new THREE.ConeGeometry(0.12, 0.25, 12), 0xdb2777, {});
    const str = api.line([V(), V()], 0xe2e8f0);
    api.slider({ label: "Air in at dV/dt", min: 0.5, max: 8, step: 0.5, value: rate, unit: "cm³/s" }, (v) => (rate = v));
    api.button("Deflate", () => (Vb = 4));
    return {
      update(dt, t) {
        Vb += rate * dt; if (Vb > 110) Vb = 4;
        const r = Math.cbrt((3 * Vb) / (4 * Math.PI)), dr = rate / (4 * Math.PI * r * r);
        ball.scale.set(r * 0.5, r * 0.55, r * 0.5); ball.position.y = 1 + r * 0.55; knot.position.y = 1 - 0.05; knot.rotation.x = Math.PI;
        str.setPoints([V(0, 0.9, 0), V(0.2 * Math.sin(t), -1.5, 0)]);
        api.set("q", `dV/dt = ${fx(rate, 1)} cm³/s`); api.set("now", `r = ${fx(r, 2)} cm, V = ${fx(Vb, 1)} cm³`);
        api.set("eq", "V = (4/3)πr³ → dV/dt = 4πr² · dr/dt"); api.set("ans", `dr/dt = ${fx(dr, 4)} cm/s`);
        api.caption("Constant airflow, but the radius grows more slowly as the surface area gets bigger.");
      },
    };
  });

  // ===================================================================== OPTIMIZATION (open box · soda can)
  L.register("optimize", (api, P) => {
    const { V, THREE } = api;
    const can = P.mode === "can";
    api.view(V(-2, 6, 12), V(1.5, 0.5, 0));
    const Bd = board(api, { xmin: 0, xmax: can ? 8 : 6, ymin: 0, ymax: can ? 700 : 140, w: 5, h: 4, at: V(5.2, 1.6, -1), title: can ? "Surface area A(r)" : "Volume V(x)" });
    const fV = can ? (r) => 2 * Math.PI * r * r + (2 * 355) / r : (x) => x * (12 - 2 * x) * (12 - 2 * x);
    Bd.curve(fV, can ? 1 : 0, can ? 8 : 6, 0x5eead4);
    const bead = Bd.dot(0xfbbf24, 0.12);
    const best = can ? Math.cbrt(355 / (2 * Math.PI)) : 2; const bd = Bd.dot(0xf472b6, 0.1); bd.position.copy(Bd.P(best, fV(best), 0.05));
    let x = can ? 2.5 : 1, auto = true;
    api.readout("x", can ? "Radius r" : "Cut-out size x", { big: true }); api.readout("dims", "Dimensions"); api.readout("val", can ? "Surface area (material)" : "Volume", { color: "#fbbf24" }); api.readout("d", can ? "dA/dr" : "dV/dx"); api.readout("opt", "Optimum (where derivative = 0)");
    const xs = api.slider({ label: can ? "r (cm)" : "x (inches)", min: can ? 1.2 : 0.1, max: can ? 7 : 5.9, step: 0.01, value: x }, (v) => { x = v; auto = false; tg.set(false); });
    const tg = api.toggle("Sweep automatically", true, (v) => (auto = v));
    const sc = 0.32;
    let parts;
    if (can) {
      const shell = api.cyl(1, 1, 0xcbd5e1, { metal: 0.85, rough: 0.25, seg: 48 });
      const topc = api.cyl(1, 0.04, 0x94a3b8, { metal: 0.9, rough: 0.2, seg: 48 });
      const label = api.cyl(1.01, 1, 0xdc2626, { metal: 0.3, rough: 0.4, seg: 48, open: true });
      parts = { shell, topc, label };
    } else {
      const M = api.mat(0xd6a76c, { rough: 0.8 });
      const bx = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M); api.root.add(m); return m; };
      parts = { base: bx(), walls: [0, 1, 2, 3].map(bx), sheet: api.box(12 * 0.32, 0.03, 12 * 0.32, 0xd6a76c, { opacity: 0.35, pos: V(-4.6, -0.6, 0) }), cut: [0, 1, 2, 3].map(() => api.box(1, 0.05, 1, 0xf87171, { opacity: 0.8 })) };
      api.label("12 × 12 sheet: cut x × x from each corner, fold up", V(-4.6, -1, 1.6), { cls: "xs" });
    }
    let tt = 0;
    return {
      update(dt) {
        if (auto) { tt += dt; const lo = can ? 1.5 : 0.3, hi = can ? 6.5 : 5.5; x = lo + (hi - lo) * (0.5 - 0.5 * Math.cos(tt * 0.5)); xs.set(x); }
        const val = fV(x), d = nd(fV, x);
        bead.position.copy(Bd.P(x, Math.min(Bd.o.ymax, val), 0.08));
        if (can) {
          const h = 355 / (Math.PI * x * x);
          const r = x * sc, hh = h * sc;
          parts.shell.scale.set(r, hh, r); parts.shell.position.set(0, hh / 2, 0); parts.label.scale.set(r, hh * 0.6, r); parts.label.position.set(0, hh / 2, 0); parts.topc.scale.set(r * 0.95, 1, r * 0.95); parts.topc.position.set(0, hh + 0.02, 0);
          api.set("x", fx(x, 2) + " cm"); api.set("dims", `height h = 355/(πr²) = ${fx(h, 2)} cm`); api.set("val", fx(val, 1) + " cm²"); api.set("d", fx(d, 2));
          api.set("opt", `r = ∛(355/2π) = ${fx(best, 2)} cm, h = 2r. Real cans: r ≈ 3.3, h ≈ 12.2`);
        } else {
          const S = 12 * sc, c = x * sc, inner = S - 2 * c, t = 0.05;
          parts.base.scale.set(inner, t, inner); parts.base.position.set(0, 0, 0);
          parts.walls.forEach((m, i) => { const ax = i < 2; const sg = i % 2 ? 1 : -1; m.scale.set(ax ? t : inner, c, ax ? inner : t); m.position.set(ax ? (sg * inner) / 2 : 0, c / 2, ax ? 0 : (sg * inner) / 2); });
          parts.cut.forEach((m, i) => { const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1; m.scale.set(c, 1, c); m.position.set(-4.6 + (sx * (S - c)) / 2, -0.57, (sz * (S - c)) / 2); });
          api.set("x", fx(x, 2) + " in"); api.set("dims", `${fx(12 - 2 * x, 2)} × ${fx(12 - 2 * x, 2)} × ${fx(x, 2)} in (from a 12 × 12 sheet)`); api.set("val", fx(val, 1) + " in³"); api.set("d", fx(d, 2)); api.set("opt", "V′(x) = (12 − 2x)(12 − 6x) = 0 → x = 2 in, V = 128 in³");
        }
        api.caption(Math.abs(x - best) < 0.08 ? "<b>Optimum.</b> The derivative is 0 here: the graph is flat at the top (or bottom)." : "");
      },
    };
  });

  // ===================================================================== SLOPE FIELDS + Euler
  L.register("slopefield", (api, P) => {
    const { V, THREE } = api;
    const EQ = {
      xy: { f: (x, y) => x + y, s: "dy/dx = x + y", r: [-3, 3, -3, 3] },
      ky: { f: (x, y) => 0.6 * y, s: "dy/dx = 0.6y  (exponential growth)", r: [-1, 5, -4, 6], sol: "y = Ce^{0.6x}" },
      logistic: { f: (x, y) => 0.9 * y * (1 - y / 4), s: "dy/dx = 0.9y(1 − y/4)  (logistic)", r: [-1, 6, -1, 6], eq: "equilibria y = 0, y = 4" },
      circ: { f: (x, y) => (Math.abs(y) < 1e-3 ? 1e3 : -x / y), s: "dy/dx = −x/y", r: [-3, 3, -3, 3], sol: "x² + y² = C" },
      cool: { f: (x, y) => -0.5 * (y - 1), s: "dy/dt = −0.5(y − 1)  (Newton cooling, room = 1)", r: [-0.5, 7, -1, 5] },
    };
    let key = P.eq || "xy", x0 = 0, y0 = 1, euler = false, h = 0.5;
    let B, field, sol, eul, dot, seeds = [];
    const setup = () => {
      const E = EQ[key]; if (B) { B.labels.forEach((l) => l.remove()); api.root.remove(B.g); }
      B = board(api, { xmin: E.r[0], xmax: E.r[1], ymin: E.r[2], ymax: E.r[3], w: 10, h: 7 }); camFor(api, B);
      const nx = 17, ny = 13, n = nx * ny;
      field = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 6), api.mat(0xffffff, { glow: 0.2 }), n, { parent: B.g });
      let k = 0; const len = Math.min(B.o.w / nx, 7 / ny) * 0.36;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = E.r[0] + ((i + 0.5) / nx) * (E.r[1] - E.r[0]), y = E.r[2] + ((j + 0.5) / ny) * (E.r[3] - E.r[2]);
        const m = E.f(x, y); const d = V(B.sx, m * B.sy, 0).normalize().multiplyScalar(len); const c = B.P(x, y, 0.02);
        field.rodAt(k, c.clone().sub(d), c.clone().add(d), 0.022); field.color(k++, m > 0.05 ? 0x5eead4 : m < -0.05 ? 0xf472b6 : 0xfbbf24);
      }
      field.commit();
      sol = api.tube([V(), V(0.01, 0, 0)], 0.06, 0xfbbf24, { parent: B.g, glow: 0.7, seg: 400 });
      eul = api.group(B.g); dot = B.dot(0xfbbf24, 0.14);
      seeds.forEach((s) => api.root.remove(s.m)); seeds = [];
      redraw();
    };
    const rk = (x, y, s) => { const f = EQ[key].f; const k1 = f(x, y), k2 = f(x + s / 2, y + (s / 2) * k1), k3 = f(x + s / 2, y + (s / 2) * k2), k4 = f(x + s, y + s * k3); return y + (s / 6) * (k1 + 2 * k2 + 2 * k3 + k4); };
    const redraw = () => {
      const E = EQ[key], [xa, xb, ya, yb] = E.r;
      const pts = []; const push = (x, y) => { if (y >= ya && y <= yb) pts.push(B.P(x, y, 0.05)); };
      if (key === "circ") { const R = Math.hypot(x0, y0); for (let i = 0; i <= 200; i++) { const a = (i / 200) * Math.PI * 2; const x = R * Math.cos(a), y = R * Math.sin(a); if (Math.sign(y) === Math.sign(y0) || Math.abs(y) < 1e-6) pts.push(B.P(x, y, 0.05)); } }
      else {
        const back = []; let x = x0, y = y0; for (let i = 0; i < 400 && x > xa; i++) { y = rk(x, y, -0.02); x -= 0.02; if (!isFinite(y) || y < ya - 1 || y > yb + 1) break; back.push([x, y]); }
        back.reverse().forEach(([x, y]) => push(x, y)); push(x0, y0);
        x = x0; y = y0; for (let i = 0; i < 400 && x < xb; i++) { y = rk(x, y, 0.02); x += 0.02; if (!isFinite(y) || y < ya - 1 || y > yb + 1) break; push(x, y); }
      }
      sol.setPoints(pts.length > 1 ? pts : []);
      dot.position.copy(B.P(x0, y0, 0.1));
      while (eul.children.length) eul.remove(eul.children[0]);
      if (euler) { let x = x0, y = y0; for (let i = 0; i < Math.ceil((xb - x0) / h) && x < xb; i++) { const ny = y + h * E.f(x, y); if (ny < ya || ny > yb) break; api.rod(B.P(x, y, 0.08), B.P(x + h, ny, 0.08), 0.03, 0xa78bfa, { parent: eul, glow: 0.5 }); api.sphere(0.07, 0xa78bfa, { parent: eul, pos: B.P(x + h, ny, 0.08) }); x += h; y = ny; } }
    };
    api.readout("eq", "Differential equation", { big: true }); api.readout("ic", "Initial condition"); api.readout("y1", "Solution value"); api.readout("note", "Notes");
    api.choice("Equation", [{ value: "xy", label: "x + y" }, { value: "ky", label: "ky" }, { value: "logistic", label: "Logistic" }, { value: "circ", label: "−x/y" }], key, (v) => { key = v; setup(); });
    api.slider({ label: "x₀", min: -2.5, max: 2.5, step: 0.1, value: x0 }, (v) => { x0 = v; redraw(); });
    api.slider({ label: "y₀", min: -2.5, max: 5, step: 0.1, value: y0 }, (v) => { y0 = v; redraw(); });
    api.toggle("Euler's method", false, (v) => { euler = v; redraw(); });
    api.slider({ label: "Euler step h", min: 0.1, max: 1, step: 0.05, value: h }, (v) => { h = v; redraw(); });
    api.button("Release particles", () => { const E = EQ[key]; for (let i = 0; i < 30; i++) seeds.push({ x: api.rand(E.r[0], E.r[1]), y: api.rand(E.r[2], E.r[3]), m: api.sphere(0.07, 0xffffff, { parent: B.g, glow: 1 }), life: 6 }); });
    setup();
    return {
      update(dt) {
        const E = EQ[key];
        api.set("eq", E.s); api.set("ic", `y(${x0}) = ${y0}`);
        const xe = Math.min(E.r[1], x0 + 1); let y = y0, xx = x0; while (xx < xe - 1e-9) { y = rk(xx, y, 0.01); xx += 0.01; }
        api.set("y1", key === "circ" ? `x² + y² = ${fx(x0 * x0 + y0 * y0, 2)}` : `y(${fx(xe, 1)}) ≈ ${fx(y, 4)}` + (euler ? `  (Euler with h = ${h} is off by its step error)` : ""));
        api.set("note", E.eq || E.sol || "Each short segment shows the slope dy/dx at that point.");
        for (let i = seeds.length - 1; i >= 0; i--) { const s = seeds[i]; const m = Math.max(-20, Math.min(20, E.f(s.x, s.y))); const sp = 0.8 / Math.sqrt(1 + m * m); s.x += sp * dt; s.y += m * sp * dt; s.life -= dt; if (s.life <= 0 || s.x > E.r[1] || s.y < E.r[2] || s.y > E.r[3]) { B.g.remove(s.m); seeds.splice(i, 1); continue; } s.m.position.copy(B.P(s.x, s.y, 0.12)); }
      },
    };
  });

  // ===================================================================== NEWTON'S LAW OF COOLING
  L.register("cooling", (api, P) => {
    const { V, THREE } = api;
    api.view(V(3, 3.5, 8), V(0, 1, 0));
    let T0 = 90, Ta = 22, k = 0.08, T = T0, t = 0, lid = false;
    api.cyl(3, 0.15, 0x78350f, { pos: V(0, -0.08, 0), rough: 0.7 });
    const mug = api.cyl(0.9, 2, 0xf5f5f4, { pos: V(0, 1, 0), open: true, side: "double", rough: 0.3 });
    api.cyl(0.92, 0.08, 0xf5f5f4, { pos: V(0, 0.04, 0) });
    const handle = api.mesh(new THREE.TorusGeometry(0.45, 0.09, 12, 32, Math.PI * 1.2), 0xf5f5f4, { pos: V(0.95, 1.05, 0) }); handle.rotation.z = -Math.PI * 0.6;
    const coffee = api.cyl(0.86, 0.05, 0x7c2d12, { pos: V(0, 1.75, 0), rough: 0.1 });
    const lidM = api.cyl(0.95, 0.08, 0x111827, { pos: V(0, 2.04, 0), rough: 0.3 });
    const therm = api.cyl(0.05, 2.2, 0xffffff, { pos: V(-0.4, 2.2, 0.2), opacity: 0.4 }); therm.rotation.z = 0.25;
    const merc = api.cyl(0.035, 1, 0xef4444, { pos: V(-0.4, 1.4, 0.2), glow: 0.5 }); merc.rotation.z = 0.25;
    const steam = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0xffffff, { opacity: 0.25 }), 120); const sp = [];
    api.readout("T", "Coffee temperature", { big: true }); api.readout("r", "dT/dt = −k(T − Tₐ)"); api.readout("an", "Exact solution"); api.readout("t", "Time");
    const plot = api.plot({ title: "T(t) approaches room temperature", series: [{ label: "T", color: "#fb923c" }], min: 0, max: 100, span: 500, refLine: Ta });
    api.slider({ label: "Start temperature", min: 40, max: 100, step: 1, value: T0, unit: "°C" }, (v) => { T0 = v; T = v; t = 0; plot.clear(); });
    api.slider({ label: "Room temperature Tₐ", min: 0, max: 35, step: 1, value: Ta, unit: "°C" }, (v) => (Ta = v));
    api.toggle("Lid on (smaller k)", false, (v) => (lid = v));
    api.button("Pour a fresh cup", () => { T = T0; t = 0; plot.clear(); });
    return {
      update(dt) {
        const kk = lid ? k * 0.4 : k, h = dt * 2; // 1 s ≈ 2 min
        T += -kk * (T - Ta) * h; t += h;
        lidM.visible = lid;
        const hot = api.clamp((T - 20) / 70, 0, 1);
        coffee.material.color.setRGB(0.35 + 0.25 * hot, 0.15, 0.06 + 0.05 * (1 - hot)); coffee.material.emissive.setHex(0x7c2d12); coffee.material.emissiveIntensity = hot * 0.35;
        merc.scale.y = 0.2 + T / 60; merc.position.y = 1.1 + merc.scale.y / 2 * 0.97;
        if (!lid && Math.random() < (T - Ta) / 40 && sp.length < 120) sp.push({ p: V(api.gauss() * 0.3, 1.8, api.gauss() * 0.3), life: 2.5 });
        for (let i = sp.length - 1; i >= 0; i--) { const s = sp[i]; s.p.y += dt * 0.8; s.p.x += Math.sin(s.p.y * 3 + i) * dt * 0.2; s.life -= dt; if (s.life <= 0) sp.splice(i, 1); }
        sp.forEach((s, i) => steam.ball(i, s.p, 0.08 + (2.5 - s.life) * 0.06)); for (let i = sp.length; i < 120; i++) steam.hide(i); steam.commit();
        api.set("T", fx(T, 1) + " °C"); api.set("r", fx(-kk * (T - Ta), 2) + " °C/min"); api.set("an", `T = ${Ta} + ${fx(T0 - Ta, 0)}·e^(−${fx(kk, 3)}t)`); api.set("t", fx(t, 0) + " min");
        plot.push([T]);
      },
    };
  });

  // ===================================================================== SOLIDS: revolution (disk · washer) and known cross sections
  L.register("revolution", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "disk";
    api.view(V(8, 5.5, 15), V(5.2, 0, 0));
    const f = Math.sqrt, g = (x) => x / 2, a = 0, b = 4;
    const B = board(api, { xmin: -0.5, xmax: 4.6, ymin: -2.4, ymax: 2.6, w: 8, h: 7.84, slab: 0.25 });
    B.g.position.set(2.05 - B.P(0, 0).x, -B.P(0, 0).y, 0); B.g.updateMatrixWorld(); B.setRange({});
    const sc = B.sy;
    const top = f, bot = mode === "washer" ? g : () => 0;
    B.curve(top, 0, 4.6, 0x5eead4); if (mode === "washer") B.curve(g, 0, 4.6, 0xf472b6);
    const region = B.area(top, bot, a, b, 0xa78bfa, { opacity: 0.5, depth: 0.04 });
    let n = 12, sweep = 0, auto = true, shape = "square";
    const solid = api.group(); let sm = null, slices = api.group();
    const W = (x) => B.W(x, 0, 0).x;
    const lathe = (phi) => {
      if (sm) { solid.remove(sm); sm.geometry.dispose(); }
      const pts = [];
      const N = 60;
      for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; pts.push(new THREE.Vector2(top(x) * sc, W(x))); }
      if (mode === "washer") for (let i = N; i >= 0; i--) { const x = a + ((b - a) * i) / N; pts.push(new THREE.Vector2(Math.max(0.001, bot(x) * sc), W(x))); }
      else pts.push(new THREE.Vector2(0.001, W(b)));
      const geo = new THREE.LatheGeometry(pts, 64, 0, Math.max(0.01, phi));
      sm = api.mesh(geo, 0x5eead4, { parent: solid, opacity: 0.45, side: "double", rough: 0.15, depthWrite: false });
      sm.rotation.z = -Math.PI / 2; sm.position.set(0, B.W(0, 0).y, 0);
    };
    const buildSlices = () => {
      while (slices.children.length) slices.remove(slices.children[0]);
      const dx = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const xm = a + (i + 0.5) * dx, R = top(xm) * sc, r = bot(xm) * sc, x0 = W(a + i * dx), w = dx * sc * 0.94;
        if (mode === "cross") {
          const s = top(xm) * sc, y0 = B.W(0, 0).y, xw = x0 + (dx * sc) / 2; let m;
          if (shape === "square") { m = api.box(w, s, s, 0xfbbf24, { parent: slices, opacity: 0.8, rough: 0.3 }); m.position.set(xw, y0 + s / 2, s / 2 + 0.02); }
          else if (shape === "semi") { m = api.mesh(new THREE.CylinderGeometry(s / 2, s / 2, w, 24, 1, false, -Math.PI / 2, Math.PI), 0xfbbf24, { parent: slices, opacity: 0.8 }); m.rotation.z = Math.PI / 2; m.position.set(xw, y0 + s / 2, 0.02); }
          else {
            const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(s, 0), new THREE.Vector2(s / 2, (s * Math.sqrt(3)) / 2)]);
            m = api.mesh(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }), 0xfbbf24, { parent: slices, opacity: 0.8 });
            m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
            m.position.set(xw - w / 2, y0, 0.02);
          }
        } else {
          const m = mode === "washer"
            ? api.mesh(new THREE.CylinderGeometry(R, R, w, 40, 1, true), 0xfbbf24, { parent: slices, opacity: 0.85, side: "double" })
            : api.cyl(R, w, 0xfbbf24, { parent: slices, opacity: 0.85, seg: 40 });
          m.rotation.z = Math.PI / 2; m.position.set(x0 + dx * sc / 2, B.W(0, 0).y, 0);
          if (mode === "washer") { const ring = api.mesh(new THREE.RingGeometry(r, R, 40), 0xfbbf24, { parent: slices, opacity: 0.85, side: "double" }); ring.rotation.y = Math.PI / 2; ring.position.set(x0 + dx * sc / 2 + w / 2, B.W(0, 0).y, 0); const ring2 = ring.clone(); ring2.position.x -= w; slices.add(ring2); }
        }
      }
    };
    const exact = mode === "disk" ? Math.PI * simpson((x) => top(x) ** 2, a, b) : mode === "washer" ? Math.PI * simpson((x) => top(x) ** 2 - bot(x) ** 2, a, b) : null;
    const crossA = { square: (s) => s * s, semi: (s) => (Math.PI * s * s) / 8, tri: (s) => (Math.sqrt(3) / 4) * s * s };
    const sum = () => { const dx = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) { const xm = a + (i + 0.5) * dx; s += mode === "cross" ? crossA[shape](top(xm)) * dx : Math.PI * (top(xm) ** 2 - bot(xm) ** 2) * dx; } return s; };
    api.readout("set", mode === "cross" ? "Base: under y = √x, 0 ≤ x ≤ 4" : mode === "disk" ? "Revolve y = √x about the x-axis" : "Revolve region between √x and x/2", { big: true });
    api.readout("el", "One slice"); api.readout("sum", "Sum of n slices", { color: "#fbbf24" }); api.readout("ex", "Exact volume (integral)", { color: "#5eead4" });
    if (mode === "cross") api.choice("Cross sections", [{ value: "square", label: "Squares" }, { value: "semi", label: "Semicircles" }, { value: "tri", label: "Equilateral triangles" }], shape, (v) => { shape = v; buildSlices(); });
    api.slider({ label: "Number of slices n", min: 2, max: 60, step: 1, value: n }, (v) => { n = v; buildSlices(); });
    if (mode !== "cross") { api.toggle("Animate the revolution", true, (v) => { auto = v; if (!v) lathe(Math.PI * 2); }); }
    buildSlices();
    let tt = 0;
    return {
      update(dt) {
        if (mode !== "cross") { if (auto) { tt += dt; sweep = Math.min(Math.PI * 2, ((tt * 0.9) % 9) * 1.2); lathe(sweep); } slices.visible = !auto || sweep >= Math.PI * 2 - 1e-3; }
        const ex = mode === "cross" ? simpson((x) => crossA[shape](top(x)), a, b) : exact;
        api.set("el", mode === "cross" ? (shape === "square" ? "A(x) = (√x)² = x" : shape === "semi" ? "A(x) = (π/8)(√x)² = πx/8" : "A(x) = (√3/4)x") + " · dx" : mode === "disk" ? "disk: π[f(x)]² dx" : "washer: π(R² − r²) dx");
        api.set("sum", fx(sum(), 4)); api.set("ex", `${mode === "cross" ? "∫A(x)dx" : "π∫…dx"} = ${fx(ex, 4)}`);
      },
    };
  });
})();
