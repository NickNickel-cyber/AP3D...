/*
 * Lucid3D — small engine on top of Three.js (r147, global THREE).
 * A "scene" is registered with Lucid3D.register(name, (api, params) => ({ update(dt, t) {} }))
 * and mounted with new Lucid3D.Viewer(stageEl, { scene, params }, { panel: controlsEl }).
 * The api gives scenes 3D helpers (spheres, rods, arrows, trails), HTML labels, a HUD with live
 * readouts, a live plot, and interactive controls (sliders, toggles, choices, buttons).
 */
(function () {
  const registry = {};
  const active = new Set();
  const register = (name, fn) => { registry[name] = fn; };

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  // Box–Muller normal sample
  const gauss = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(2 * Math.PI * Math.random());

  // Atom / particle palette (CPK-inspired, tuned for a dark stage)
  const C = {
    H: 0xf1f5f9, O: 0xff4d6d, N: 0x4f7cff, C: 0x5b6475, Cl: 0x34d399, Na: 0xa78bfa, S: 0xfacc15, F: 0x86efac, B: 0xfda4af, P: 0xfb923c,
    Ag: 0xcbd5e1, Zn: 0x9ca3af, Cu: 0xe07b39, K: 0xc084fc,
    e: 0x5eead4, p: 0xf472b6, n: 0x94a3b8,
    violet: 0xa78bfa, cyan: 0x5eead4, pink: 0xf472b6, amber: 0xfbbf24, blue: 0x60a5fa, green: 0x4ade80, red: 0xf87171, white: 0xf5f5f7, slate: 0x334155,
  };

  // A small procedural "photo studio" (softboxes in a dark room) prefiltered with PMREM.
  // Built once per renderer; cached texture image is reused by later viewers.
  function envMap(renderer) {
    const THREE = window.THREE;
    const pm = new THREE.PMREMGenerator(renderer);
    const room = new THREE.Scene();
    const box = new THREE.BoxGeometry(1, 1, 1);
    const shell = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x0b0d18, side: THREE.BackSide }));
    shell.scale.set(30, 16, 30); room.add(shell);
    const soft = (color, i, pos, scale) => {
      const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) }));
      m.position.set(...pos); m.scale.set(...scale); room.add(m);
    };
    soft(0xffffff, 6, [0, 7.6, 0], [10, 0.1, 6]);      // overhead softbox
    soft(0xc4b5fd, 3.5, [-14.5, 2, 2], [0.1, 6, 10]);  // violet side panel
    soft(0x5eead4, 3, [14.5, 1, -3], [0.1, 5, 8]);      // cyan side panel
    soft(0xffffff, 2, [3, 2, -14.5], [8, 4, 0.1]);      // back strip
    soft(0xf472b6, 1.2, [0, -7.6, 0], [12, 0.1, 12]);   // faint warm floor bounce
    const tex = pm.fromScene(room, 0.035).texture;
    pm.dispose(); box.dispose();
    room.traverse((o) => o.material?.dispose());
    return tex;
  }

  class Viewer {
    constructor(stage, def, opts = {}) {
      this.stage = stage; this.def = def; this.opts = opts;
      const THREE = window.THREE;
      stage.classList.add("v3d");
      stage.innerHTML = "";
      if (!THREE || !THREE.OrbitControls) {
        stage.innerHTML = `<div class="v3d-error">The 3D engine couldn't load. It needs an internet connection the first time.</div>`;
        return;
      }
      if (!registry[def.scene]) { stage.innerHTML = `<div class="v3d-error">Unknown scene: ${def.scene}</div>`; return; }

      this.canvas = el("canvas"); stage.appendChild(this.canvas);
      this.labelLayer = el("div", "v3d-labels"); stage.appendChild(this.labelLayer);
      this.hudEl = el("div", "v3d-hud"); stage.appendChild(this.hudEl);
      this.plotEl = el("div", "v3d-plots"); stage.appendChild(this.plotEl);
      this.captionEl = el("div", "v3d-caption"); stage.appendChild(this.captionEl);
      this.hintEl = el("div", "v3d-hint", "Drag to rotate · Scroll to zoom"); stage.appendChild(this.hintEl);
      if (!opts.bare) this.buildTools();
      this.panel = opts.panel || null;
      if (this.panel) this.panel.innerHTML = "";

      const r = (this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: "high-performance" }));
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.outputEncoding = THREE.sRGBEncoding;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.15;
      r.setClearColor(0x000000, 0);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 800);
      this.camera.position.set(0, 4, 14);
      this.controls = new THREE.OrbitControls(this.camera, this.canvas);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.rotateSpeed = 0.7;
      this.controls.minDistance = 1.5;
      this.controls.maxDistance = 120;
      this.controls.autoRotate = !!opts.autoRotate;
      this.controls.autoRotateSpeed = 0.6;
      if (opts.bare) { this.controls.enableZoom = false; this.controls.enablePan = false; stage.classList.add("bare"); }
      this.controls.addEventListener("start", () => this.hintEl.classList.add("gone"));

      const s = this.scene;
      // Studio environment map: gives every standard material soft, realistic reflections
      s.environment = envMap(r);
      s.add(new THREE.HemisphereLight(0xcfe0ff, 0x1b1230, 0.6));
      const key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(6, 10, 8); s.add(key);
      const rim = new THREE.DirectionalLight(0x9d7bff, 0.9); rim.position.set(-8, 4, -6); s.add(rim);
      const fill = new THREE.PointLight(0x5eead4, 0.6, 60); fill.position.set(-4, -3, 6); s.add(fill);

      this.root = new THREE.Group(); s.add(this.root);
      this.labels = []; this.readouts = {}; this.plots = []; this.disposers = [];
      this.playing = true; this.speed = 1; this.t = 0; this.frame = 0; this.visible = true;
      this.geo = {
        sphere: new THREE.SphereGeometry(1, 40, 24),
        sphereLo: new THREE.SphereGeometry(1, 16, 10),
        rod: new THREE.CylinderGeometry(1, 1, 1, 20, 1),
        cone: new THREE.ConeGeometry(1, 1, 24),
      };

      const api = this.makeApi();
      try {
        this.inst = registry[def.scene](api, def.params || {}) || {};
      } catch (e) {
        console.error(e);
        stage.insertAdjacentHTML("beforeend", `<div class="v3d-error">Scene error: ${e.message}</div>`);
        this.inst = {};
      }
      this.home = { pos: this.camera.position.clone(), target: this.controls.target.clone() };

      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(stage); this.resize();
      this.io = new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; }); this.io.observe(stage);
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
      active.add(this);
    }

    buildTools() {
      const bar = el("div", "v3d-tools");
      bar.innerHTML = `
        <button data-a="play" title="Pause / play">❚❚</button>
        <button data-a="speed" title="Playback speed">1×</button>
        <button data-a="restart" title="Restart experiment">↺</button>
        <button data-a="view" title="Reset camera">⌖</button>
        <button data-a="full" title="Fullscreen">⤢</button>`;
      bar.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const a = b.dataset.a;
        if (a === "play") { this.playing = !this.playing; b.textContent = this.playing ? "❚❚" : "▶"; }
        if (a === "speed") { const s = [1, 0.5, 0.25, 2]; this.speed = s[(s.indexOf(this.speed) + 1) % s.length]; b.textContent = this.speed + "×"; }
        if (a === "restart") this.restart();
        if (a === "view") { this.camera.position.copy(this.home.pos); this.controls.target.copy(this.home.target); }
        if (a === "full") { const f = this.stage.closest(".stage-wrap") || this.stage; document.fullscreenElement ? document.exitFullscreen() : f.requestFullscreen?.(); }
      });
      this.stage.appendChild(bar);
    }

    restart() {
      const { stage, def, opts } = this;
      this.dispose();
      const v = new Viewer(stage, def, opts);
      opts.onRestart?.(v);
    }

    makeApi() {
      const THREE = window.THREE;
      const self = this;
      const root = this.root;
      const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
      const UP = V(0, 1, 0);

      const mat = (color, o = {}) => new THREE.MeshStandardMaterial({
        color, roughness: o.rough ?? 0.32, metalness: o.metal ?? 0.05,
        transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity ?? 1,
        emissive: o.glow ? color : 0x000000, emissiveIntensity: o.glow || 0,
        side: o.side === "double" ? THREE.DoubleSide : o.side === "back" ? THREE.BackSide : THREE.FrontSide,
        depthWrite: o.depthWrite ?? !(o.opacity != null && o.opacity < 0.6),
        flatShading: !!o.flat,
      });
      const glass = (color = 0xbfdbfe, opacity = 0.12) => mat(color, { opacity, rough: 0.05, metal: 0.1, side: "double", depthWrite: false });
      const put = (m, o) => { if (o.pos) m.position.copy(o.pos); (o.parent || root).add(m); return m; };

      const sphere = (r, color, o = {}) => { const m = new THREE.Mesh(o.lo ? self.geo.sphereLo : self.geo.sphere, o.material || mat(color, o)); m.scale.setScalar(r); return put(m, o); };
      const box = (w, h, d, color, o = {}) => put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.material || mat(color, o)), o);
      const cyl = (r, h, color, o = {}) => put(new THREE.Mesh(new THREE.CylinderGeometry(r, o.r2 ?? r, h, o.seg || 40, 1, !!o.open), o.material || mat(color, o)), o);
      const rod = (a, b, r, color, o = {}) => {
        const m = new THREE.Mesh(self.geo.rod, o.material || mat(color, o));
        m.userData.r = r;
        m.set = (p, q) => {
          const d = q.clone().sub(p); const L = d.length();
          m.visible = L > 1e-4 && o.visible !== false;
          m.position.copy(p).addScaledVector(d, 0.5);
          m.scale.set(m.userData.r, L, m.userData.r);
          if (L > 1e-6) m.quaternion.setFromUnitVectors(UP, d.normalize());
          return m;
        };
        m.set(a, b);
        return put(m, o);
      };
      const arrow = (color, o = {}) => {
        const g = new THREE.Group(); const m = mat(color, { glow: o.glow ?? 0.35 });
        const shaft = new THREE.Mesh(self.geo.rod, m); const head = new THREE.Mesh(self.geo.cone, m);
        g.add(shaft, head); const r = o.r || 0.045;
        g.set = (origin, vec, scale = 1) => {
          const L = vec.length() * scale;
          g.visible = L > 0.02;
          if (!g.visible) return g;
          const hl = Math.min(L * 0.4, r * 6);
          g.position.copy(origin);
          g.quaternion.setFromUnitVectors(UP, vec.clone().normalize());
          shaft.scale.set(r, L - hl, r); shaft.position.set(0, (L - hl) / 2, 0);
          head.scale.set(r * 2.6, hl, r * 2.6); head.position.set(0, L - hl / 2, 0);
          return g;
        };
        g.visible = false;
        return put(g, o);
      };
      const line = (points, color, o = {}) => {
        const geom = new THREE.BufferGeometry().setFromPoints(points);
        const m = o.dashed
          ? new THREE.LineDashedMaterial({ color, dashSize: o.dash || 0.15, gapSize: o.gap || 0.1, transparent: true, opacity: o.opacity ?? 0.9 })
          : new THREE.LineBasicMaterial({ color, transparent: true, opacity: o.opacity ?? 0.9 });
        const l = new THREE.Line(geom, m);
        l.setPoints = (pts) => { l.geometry.setFromPoints(pts); if (o.dashed) l.computeLineDistances(); };
        if (o.dashed) l.computeLineDistances();
        return put(l, o);
      };
      const trail = (max, color, o = {}) => {
        const pos = new Float32Array(max * 3);
        const geom = new THREE.BufferGeometry(); geom.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geom.setDrawRange(0, 0);
        const l = new THREE.Line(geom, new THREE.LineBasicMaterial({ color, transparent: true, opacity: o.opacity ?? 0.85 }));
        l.frustumCulled = false;
        let n = 0;
        l.push = (v) => {
          if (n < max) { pos.set([v.x, v.y, v.z], n * 3); n++; }
          else { pos.copyWithin(0, 3); pos.set([v.x, v.y, v.z], (max - 1) * 3); }
          geom.attributes.position.needsUpdate = true; geom.setDrawRange(0, n);
        };
        l.clear = () => { n = 0; geom.setDrawRange(0, 0); };
        return put(l, o);
      };
      const edges = (w, h, d, color = 0xffffff, o = {}) => {
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: o.opacity ?? 0.35 }));
        return put(e, o);
      };
      const floor = (size = 20, o = {}) => {
        const g = new THREE.GridHelper(size, o.div || size, 0x4b5563, 0x1f2937);
        g.material.transparent = true; g.material.opacity = o.opacity ?? 0.35; g.position.y = o.y ?? 0;
        root.add(g); return g;
      };
      // HTML label tracking a Vector3 or Object3D
      const label = (text, target, o = {}) => {
        const e = el("div", "v3d-label " + (o.cls || ""), text);
        self.labelLayer.appendChild(e);
        const L = { el: e, target, offset: o.offset || V(0, 0, 0), shown: true,
          set(t) { if (t !== L._t) { e.innerHTML = t; L._t = t; } return L; },
          show(v) { L.shown = v; e.style.display = v ? "" : "none"; return L; },
          remove() { e.remove(); self.labels = self.labels.filter((x) => x !== L); } };
        L._t = text;
        self.labels.push(L);
        return L;
      };
      const caption = (html) => { if (self._cap !== html) { self.captionEl.innerHTML = html || ""; self.captionEl.classList.toggle("on", !!html); self._cap = html; } };

      // ---- HUD readouts ----
      const readout = (key, lbl, o = {}) => {
        const row = el("div", "v3d-read" + (o.big ? " big" : ""), `<span class="k">${lbl}</span><span class="v">—</span>`);
        if (o.color) row.style.setProperty("--c", o.color);
        self.hudEl.appendChild(row);
        self.readouts[key] = { v: row.querySelector(".v"), last: null };
      };
      const set = (key, val) => { const r = self.readouts[key]; if (r && r.last !== val) { r.v.innerHTML = val; r.last = val; } };

      // ---- Controls ----
      const panel = () => self.panel || self.hudEl;
      const ctl = (html, cls = "ctl") => { const d = el("div", cls, html); panel().appendChild(d); return d; };
      const slider = (o, cb) => {
        const fmt = o.fmt || ((v) => (+v).toFixed(o.dp ?? (o.step < 1 ? (o.step < 0.1 ? 2 : 1) : 0)) + (o.unit ? " " + o.unit : ""));
        const d = ctl(`<label><span>${o.label}</span><b>${fmt(o.value)}</b></label><input type="range" min="${o.min}" max="${o.max}" step="${o.step ?? 1}" value="${o.value}">`);
        const inp = d.querySelector("input"), out = d.querySelector("b");
        const paint = () => { const p = ((inp.value - o.min) / (o.max - o.min)) * 100; inp.style.setProperty("--p", p + "%"); };
        paint();
        inp.addEventListener("input", () => { out.textContent = fmt(+inp.value); paint(); cb && cb(+inp.value); });
        return { get value() { return +inp.value; }, set(v) { inp.value = v; out.textContent = fmt(+v); paint(); } };
      };
      const choice = (lbl, options, value, cb) => {
        const d = ctl(`<label><span>${lbl}</span></label><div class="seg">${options.map((op) => `<button data-v="${op.value}" class="${op.value === value ? "on" : ""}">${op.label}</button>`).join("")}</div>`);
        d.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
          d.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
          const op = options.find((x) => String(x.value) === b.dataset.v); cb && cb(op.value);
        }));
        return { set(v) { d.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.v === String(v))); } };
      };
      const toggle = (lbl, value, cb) => {
        const d = ctl(`<button class="tgl ${value ? "on" : ""}"><span class="sw"></span>${lbl}</button>`, "ctl ctl-t");
        const b = d.querySelector("button");
        b.addEventListener("click", () => { value = !value; b.classList.toggle("on", value); cb && cb(value); });
        return { get value() { return value; }, set(v) { value = v; b.classList.toggle("on", v); } };
      };
      const button = (lbl, cb, o = {}) => {
        let wrap = panel().querySelector(":scope > .ctl-btns");
        if (!wrap || o.newRow) { wrap = el("div", "ctl ctl-btns"); panel().appendChild(wrap); }
        const b = el("button", "act" + (o.primary ? " primary" : ""), lbl);
        b.addEventListener("click", () => cb(b)); wrap.appendChild(b); return b;
      };

      // ---- Live plot (canvas, bottom-right of stage) ----
      const plot = (o) => {
        const box = el("div", "v3d-plot", `<div class="pt">${o.title || ""}</div><canvas width="520" height="240"></canvas><div class="pl">${o.series.map((s) => `<span style="--c:${s.color}">${s.label}</span>`).join("")}</div>`);
        self.plotEl.appendChild(box);
        const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
        const P = { data: o.series.map(() => []), dirty: true,
          push(vals) { vals.forEach((v, i) => { P.data[i].push(v); if (P.data[i].length > (o.span || 300)) P.data[i].shift(); }); P.dirty = true; },
          clear() { P.data = o.series.map(() => []); P.dirty = true; },
          draw() {
            if (!P.dirty) return; P.dirty = false;
            const W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
            let lo = o.min, hi = o.max;
            if (lo == null || hi == null) { const all = P.data.flat(); lo = lo ?? Math.min(0, ...all); hi = hi ?? Math.max(1, ...all) * 1.1; }
            ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1;
            for (let i = 1; i < 4; i++) { const y = (H * i) / 4; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
            if (o.refLine != null) { const y = H - ((o.refLine - lo) / (hi - lo)) * H; ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]); }
            const span = o.span || 300;
            P.data.forEach((d, i) => {
              ctx.strokeStyle = o.series[i].color; ctx.lineWidth = 3; ctx.beginPath();
              d.forEach((v, j) => { const x = o.xFill ? (j / Math.max(1, d.length - 1)) * W : (j / span) * W; const y = H - ((v - lo) / (hi - lo)) * (H - 8) - 4; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
              ctx.stroke();
            });
          } };
        self.plots.push(P);
        return P;
      };

      // Smooth tube through points (curves, strands, graphs). t.setPoints(pts) rebuilds it.
      const tube = (points, r, color, o = {}) => {
        const material = o.material || mat(color, o);
        const m = new THREE.Mesh(new THREE.BufferGeometry(), material);
        m.setPoints = (pts) => {
          m.geometry.dispose();
          if (!pts || pts.length < 2) { m.geometry = new THREE.BufferGeometry(); return m; }
          const curve = new THREE.CatmullRomCurve3(pts, !!o.closed, "centripetal");
          m.geometry = new THREE.TubeGeometry(curve, Math.min(o.seg || pts.length * 2, 600), r, o.radial || 10, !!o.closed);
          return m;
        };
        m.setPoints(points);
        return put(m, o);
      };
      const mesh = (geometry, color, o = {}) => put(new THREE.Mesh(geometry, o.material || mat(color, o)), o);
      const instanced = (geometry, material, count, o = {}) => {
        const m = new THREE.InstancedMesh(geometry, material, count);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), D = new THREE.Vector3(), Pm = new THREE.Vector3(), col = new THREE.Color();
        // place instance i as a ball at p (radius r) — r = 0 hides it
        m.ball = (i, p, r) => { M.makeScale(r, r, r).setPosition(p); m.setMatrixAt(i, M); };
        // place instance i as a rod from a to b (geometry must be a unit cylinder along y)
        m.rodAt = (i, a, b, r) => {
          D.subVectors(b, a); const L = D.length();
          if (L < 1e-5 || r <= 0) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); return; }
          Q.setFromUnitVectors(UP, D.multiplyScalar(1 / L)); S.set(r, L, r);
          M.compose(Pm.addVectors(a, b).multiplyScalar(0.5), Q, S); m.setMatrixAt(i, M);
        };
        m.hide = (i) => { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); };
        m.color = (i, c) => m.setColorAt(i, col.set(c));
        m.commit = () => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
        for (let i = 0; i < count; i++) { m.hide(i); if (o.color != null) m.color(i, o.color); }
        return put(m, o);
      };

      const view = (pos, target = V()) => { self.camera.position.copy(pos); self.controls.target.copy(target); self.controls.update(); };
      // Returns (t) => { i, p, local } for looping scripted sequences
      const cycle = (durs) => { const total = durs.reduce((a, b) => a + b, 0); return (t) => { let x = t % total, i = 0; while (x > durs[i]) { x -= durs[i]; i++; } return { i, p: x / durs[i], total }; }; };

      return {
        THREE, V, C, scene: self.scene, camera: self.camera, controls: self.controls, root,
        mat, glass, sphere, box, cyl, rod, arrow, line, trail, edges, floor, label, caption, tube, mesh, instanced,
        readout, set, slider, choice, toggle, button, plot, view, cycle,
        group: (parent = root) => { const g = new THREE.Group(); parent.add(g); return g; },
        onDispose: (fn) => self.disposers.push(fn),
        clamp, lerp, ease, rand, gauss,
        stage: self.stage,
      };
    }

    resize() {
      const w = this.stage.clientWidth, h = this.stage.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
      this.w = w; this.h = h;
    }

    loop(now) {
      this.raf = requestAnimationFrame(this.loop);
      if (!this.visible || document.hidden) { this.last = now; return; }
      const dt = Math.min((now - (this.last || now)) / 1000, 1 / 20);
      this.last = now;
      if (this.playing && this.inst.update) {
        const sdt = dt * this.speed; this.t += sdt;
        try { this.inst.update(sdt, this.t); } catch (e) { console.error(e); this.playing = false; }
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.updateLabels();
      if (++this.frame % 4 === 0) this.plots.forEach((p) => p.draw());
    }

    updateLabels() {
      const THREE = window.THREE; const v = this._v || (this._v = new THREE.Vector3());
      for (const L of this.labels) {
        if (!L.shown) continue;
        if (L.target.isObject3D) { L.target.getWorldPosition(v); if (!L.target.visible) { L.el.style.opacity = 0; continue; } } else v.copy(L.target);
        v.add(L.offset).project(this.camera);
        const hidden = v.z > 1;
        L.el.style.opacity = hidden ? 0 : "";
        L.el.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * this.w}px, ${((1 - v.y) / 2) * this.h}px)`;
      }
    }

    dispose() {
      if (!this.renderer) return;
      cancelAnimationFrame(this.raf);
      this.ro?.disconnect(); this.io?.disconnect();
      this.disposers.forEach((f) => { try { f(); } catch (e) {} });
      try { this.inst?.dispose?.(); } catch (e) {}
      this.scene.traverse((o) => {
        if (o.geometry && !Object.values(this.geo).includes(o.geometry)) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      Object.values(this.geo).forEach((g) => g.dispose());
      this.scene.environment?.dispose();
      this.controls.dispose();
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      this.renderer = null;
      this.stage.innerHTML = "";
      if (this.panel) this.panel.innerHTML = "";
      active.delete(this);
    }
  }

  window.Lucid3D = {
    register, Viewer, registry,
    disposeAll() { [...active].forEach((v) => v.dispose()); },
    has: (name) => !!registry[name],
  };
})();
