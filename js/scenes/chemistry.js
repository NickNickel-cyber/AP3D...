/*
 * Chemistry 3D scenes. Every motion is driven by the underlying science where possible:
 * - orbitals: points sampled from real hydrogen-like wavefunctions |ψ|²
 * - massSpec: ion paths bend with radius r = mv/qB (∝ √m at fixed kinetic energy)
 * - particles: Lennard-Jones molecular dynamics (gas, liquid, solid; pressure from wall impacts)
 * - reaction: real bond enthalpies (kJ/mol); titration/acids: real equilibrium math; etc.
 */
(function () {
  const L = window.Lucid3D;
  const RAD = { H: 0.25, O: 0.38, N: 0.4, C: 0.4, Cl: 0.5, Na: 0.48, F: 0.34, B: 0.4, S: 0.5, P: 0.5, Xe: 0.56, Ag: 0.42, Zn: 0.4, Cu: 0.4, K: 0.45 };
  const ELEMENTS = ["", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr"];
  const NAMES = ["", "Hydrogen", "Helium", "Lithium", "Beryllium", "Boron", "Carbon", "Nitrogen", "Oxygen", "Fluorine", "Neon", "Sodium", "Magnesium", "Aluminum", "Silicon", "Phosphorus", "Sulfur", "Chlorine", "Argon", "Potassium", "Calcium"];
  const NEUTRONS = [0, 0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20];
  const sup = (n) => String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("");

  // Build a molecule group from {atoms:[[el,x,y,z]], bonds:[[i,j,order]]}
  function molecule(api, spec, o = {}) {
    const { V } = api;
    const g = api.group(o.parent);
    const atoms = spec.atoms.map(([el, x, y, z]) => api.sphere((RAD[el] || 0.4) * (o.scale || 1), api.C[el] ?? 0xffffff, { parent: g, pos: V(x, y, z).multiplyScalar(o.scale || 1) }));
    (spec.bonds || []).forEach(([i, j, ord = 1]) => {
      const a = atoms[i].position, b = atoms[j].position;
      const d = b.clone().sub(a).normalize();
      const perp = Math.abs(d.y) < 0.9 ? new api.THREE.Vector3(0, 1, 0).cross(d).normalize() : new api.THREE.Vector3(1, 0, 0).cross(d).normalize();
      const offs = ord === 1 ? [0] : ord === 2 ? [-0.07, 0.07] : [-0.1, 0, 0.1];
      offs.forEach((k) => api.rod(a.clone().addScaledVector(perp, k), b.clone().addScaledVector(perp, k), ord === 1 ? 0.07 : 0.045, 0xd4d8e8, { parent: g, rough: 0.5 }));
    });
    g.userData.atoms = atoms;
    return g;
  }
  const WATER = { atoms: [["O", 0, 0, 0], ["H", 0.237, -0.184, 0], ["H", -0.237, -0.184, 0]], bonds: [[0, 1], [0, 2]] };

  // ===================================================================== ATOM
  L.register("atom", (api, P) => {
    const { V, THREE } = api;
    if (P.mode === "orbitals") return orbitals(api, P);
    api.view(V(0, 4, 15));
    let g = api.group(), electrons = [], nucleons = [];
    api.readout("el", "Element", { big: true });
    api.readout("pn", "Protons · Neutrons");
    api.readout("e", "Electrons");
    api.readout("cfg", "Configuration");
    api.readout("val", "Valence electrons");
    api.caption("Shell model: electrons drawn in energy levels. Real electrons spread out as clouds (see the orbitals lesson).");
    const config = (Z) => { const sub = [["1s", 2], ["2s", 2], ["2p", 6], ["3s", 2], ["3p", 6], ["4s", 2]]; let z = Z, out = []; for (const [n, c] of sub) { if (z <= 0) break; const k = Math.min(c, z); out.push(n + sup(k)); z -= k; } return out.join(" "); };
    function build(Z) {
      api.root.remove(g); g = api.group(); electrons = []; nucleons = [];
      const A = Z + NEUTRONS[Z], R = 0.2 * Math.cbrt(A) + 0.05;
      const pts = [];
      for (let i = 0; i < A; i++) { const d = V(api.gauss(), api.gauss(), api.gauss()).normalize().multiplyScalar(R * Math.cbrt(Math.random())); pts.push(d); }
      for (let it = 0; it < 30; it++) for (let i = 0; i < A; i++) for (let j = i + 1; j < A; j++) {
        const d = pts[j].clone().sub(pts[i]); const L2 = d.length(); if (L2 < 0.3 && L2 > 1e-6) { d.multiplyScalar((0.3 - L2) / L2 / 2); pts[i].sub(d); pts[j].add(d); }
      }
      pts.forEach((p, i) => { const m = api.sphere(0.16, i < Z ? api.C.p : api.C.n, { parent: g, pos: p, rough: 0.4 }); m.userData.home = p.clone(); nucleons.push(m); });
      const shells = []; let z = Z; for (const c of [2, 8, 8, 2]) { if (z <= 0) break; shells.push(Math.min(c, z)); z -= c; }
      shells.forEach((count, k) => {
        const r = 1.6 + k * 1.35;
        const shell = api.sphere(r, k === shells.length - 1 ? api.C.cyan : 0x93c5fd, { parent: g, opacity: 0.05, depthWrite: false, side: "double" });
        shell.renderOrder = -1;
        for (let i = 0; i < count; i++) {
          const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(api.rand(0, Math.PI), api.rand(0, Math.PI), 0));
          const e = api.sphere(0.12, k === shells.length - 1 ? api.C.amber : api.C.e, { parent: g, glow: 0.9 });
          e.userData = { r, q, ph: (i / count) * Math.PI * 2 + k, w: 2.2 / (k + 1) };
          const tr = api.trail(40, k === shells.length - 1 ? api.C.amber : api.C.e, { parent: g, opacity: 0.35 });
          e.userData.tr = tr; electrons.push(e);
        }
      });
      api.set("el", `${ELEMENTS[Z]} · ${NAMES[Z]}`);
      api.set("pn", `${Z} p⁺ · ${NEUTRONS[Z]} n⁰`);
      api.set("e", `${Z} e⁻ in shells ${shells.join(", ")}`);
      api.set("cfg", config(Z));
      api.set("val", shells[shells.length - 1]);
    }
    let Z = P.Z || 11; build(Z);
    api.slider({ label: "Atomic number (Z)", min: 1, max: 20, step: 1, value: Z, fmt: (v) => `${v} · ${ELEMENTS[v]}` }, (v) => { Z = v; build(Z); });
    const tmp = V();
    return {
      update(dt, t) {
        nucleons.forEach((m, i) => m.position.copy(m.userData.home).addScalar(Math.sin(t * 9 + i) * 0.008));
        electrons.forEach((e) => { const u = e.userData; const a = u.ph + t * u.w; tmp.set(Math.cos(a) * u.r, 0, Math.sin(a) * u.r).applyQuaternion(u.q); e.position.copy(tmp); u.tr.push(tmp); });
      },
    };
  });

  function orbitals(api, P) {
    const { THREE, V } = api;
    api.view(V(0, 5, 22));
    api.controls.autoRotate = true;
    const S = 0.3; // Bohr radii -> scene units
    const sprite = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const rejection = (f, rmax) => { let m = 0; for (let r = 0; r < rmax; r += rmax / 400) m = Math.max(m, f(r)); return () => { for (;;) { const r = Math.random() * rmax; if (Math.random() * m < f(r)) return r; } }; };
    const gamma = (k) => { let p = 1; for (let i = 0; i < k; i++) p *= Math.random(); return -Math.log(p); };
    const dir = () => V(api.gauss(), api.gauss(), api.gauss()).normalize();
    const pdir = () => { const axis = Math.floor(Math.random() * 3); for (;;) { const d = dir(); const c = [d.x, d.y, d.z][axis]; if (Math.random() < c * c) return d; } };
    const r2s = rejection((r) => r * r * (2 - r) ** 2 * Math.exp(-r), 22);
    const r3s = rejection((r) => r * r * (27 - 18 * r + 2 * r * r) ** 2 * Math.exp((-2 * r) / 3), 40);
    const r3p = rejection((r) => r ** 4 * (6 - r) ** 2 * Math.exp((-2 * r) / 3), 42);
    const ORB = {
      "1s": { color: 0x5eead4, n: 3500, s: () => dir().multiplyScalar(gamma(3) / 2) },
      "2s": { color: 0x60a5fa, n: 4500, s: () => dir().multiplyScalar(r2s()) },
      "2p": { color: 0xf472b6, n: 6500, s: () => pdir().multiplyScalar(gamma(5)) },
      "3s": { color: 0xfbbf24, n: 6000, s: () => dir().multiplyScalar(r3s()) },
      "3p": { color: 0xa78bfa, n: 8000, s: () => pdir().multiplyScalar(r3p()) },
    };
    const clouds = {};
    Object.entries(ORB).forEach(([k, o]) => {
      const pos = new Float32Array(o.n * 3);
      for (let i = 0; i < o.n; i++) { const p = o.s().multiplyScalar(S); pos.set([p.x, p.y, p.z], i * 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: o.color, size: 0.09, map: sprite, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
      api.root.add(pts); clouds[k] = { pts, o, pos };
    });
    api.sphere(0.12, 0xffffff, { glow: 1.5 });
    const PRESET = { H: ["1s"], C: ["1s", "2s", "2p"], Ne: ["1s", "2s", "2p"], Na: ["1s", "2s", "2p", "3s"], Cl: ["1s", "2s", "2p", "3s", "3p"] };
    const CFG = { H: "1s¹", C: "1s² 2s² 2p²", Ne: "1s² 2s² 2p⁶", Na: "1s² 2s² 2p⁶ 3s¹", Cl: "1s² 2s² 2p⁶ 3s² 3p⁵" };
    api.readout("el", "Atom", { big: true }); api.readout("cfg", "Configuration"); api.readout("shown", "Orbitals shown");
    const legend = Object.entries(ORB).map(([k, o]) => `<span style="color:#${o.color.toString(16).padStart(6, "0")}">● ${k}</span>`).join(" ");
    api.caption(`Each dot is a place an electron could be found. Dense regions are where it is most likely to be. ${legend}`);
    const show = (el) => { Object.entries(clouds).forEach(([k, c]) => (c.pts.visible = PRESET[el].includes(k))); api.set("el", el); api.set("cfg", CFG[el]); api.set("shown", PRESET[el].join(", ")); };
    const start = P.element || "Cl";
    show(start);
    api.choice("Element", Object.keys(PRESET).map((k) => ({ value: k, label: k })), start, show);
    api.choice("Isolate one orbital", [{ value: "all", label: "All" }, ...Object.keys(ORB).map((k) => ({ value: k, label: k }))], "all", (v) => {
      Object.entries(clouds).forEach(([k, c]) => (c.pts.visible = v === "all" ? true : k === v));
      api.set("shown", v === "all" ? "all" : v);
    });
    return {
      update() {
        // Re-sample a few points each frame: the cloud "shimmers" like repeated position measurements
        Object.values(clouds).forEach((c) => {
          if (!c.pts.visible) return;
          for (let j = 0; j < 40; j++) { const i = Math.floor(Math.random() * c.o.n); const p = c.o.s().multiplyScalar(S); c.pos.set([p.x, p.y, p.z], i * 3); }
          c.pts.geometry.attributes.position.needsUpdate = true;
        });
      },
    };
  }

  // ===================================================================== MASS SPECTROMETER
  L.register("massSpec", (api, P) => {
    const { V } = api;
    api.view(V(-2, 9, 13), V(-1, 0, 3));
    const SETS = {
      Cl: { iso: [[35, 75.8, 0x34d399], [37, 24.2, 0x60a5fa]], real: 35.45 },
      B: { iso: [[10, 19.9, 0xfda4af], [11, 80.1, 0xfbbf24]], real: 10.81 },
      Mg: { iso: [[24, 79.0, 0xa78bfa], [25, 10.0, 0x5eead4], [26, 11.0, 0xf472b6]], real: 24.31 },
    };
    let el = P.element || "Cl", B = 1, ions = [], counts = {}, bars = {};
    // apparatus
    api.box(1.4, 1.2, 1.2, 0x475569, { pos: V(-8, 0, 0), metal: 0.5 });
    api.label("Ion source", V(-8, 1, 0), { cls: "sm" });
    [-6.2, -5.4].forEach((x) => api.box(0.08, 1.4, 1.4, 0x94a3b8, { pos: V(x, 0, 0), metal: 0.6, opacity: 0.7 }));
    api.label("Accelerator", V(-5.8, 1.1, 0), { cls: "sm" });
    const field = api.cyl(6.4, 0.5, 0x8b5cf6, { opacity: 0.1, pos: V(0, 0, 0) });
    field.scale.set(1, 1, 1);
    for (let x = -1; x <= 5; x += 1.5) for (let z = 0.5; z <= 6; z += 1.5) api.arrow(0x8b5cf6, { r: 0.02, glow: 0.2 }).set(V(x, -0.5, z), V(0, 1, 0), 1);
    api.label("Magnetic field (B)", V(3, 0.8, 4), { cls: "sm vi" });
    const det = api.box(0.15, 0.8, 6.5, 0x0f172a, { pos: V(-0.3, 0, 4), metal: 0.6 });
    api.label("Detector", V(-0.3, -0.8, 7.4), { cls: "sm" });
    api.readout("el", "Sample", { big: true }); api.readout("n", "Ions detected"); api.readout("avg", "Average atomic mass"); api.readout("real", "Periodic table value");
    api.caption("Heavier isotopes bend less in the magnetic field (r = mv / qB), so each mass lands at its own spot.");
    const radius = (m) => (2.6 * Math.sqrt(m / SETS[el].iso[0][0])) / B;
    function rebuild() {
      ions.forEach((i) => api.root.remove(i.m)); ions = [];
      Object.values(bars).forEach((b) => { api.root.remove(b.mesh); b.lbl.remove(); });
      bars = {}; counts = {};
      SETS[el].iso.forEach(([m, ab, c]) => {
        const z = 2 * radius(m);
        const mesh = api.box(0.4, 1, 0.12, c, { pos: V(-0.7, 0, z), glow: 0.4 });
        mesh.scale.y = 0.001;
        bars[m] = { mesh, lbl: api.label(`<b>${el}-${m}</b>`, V(-0.9, 0.3, z), { cls: "sm" }), z };
        counts[m] = 0;
      });
      api.set("el", `${el}: ${SETS[el].iso.map(([m, a]) => `${m} (${a}%)`).join(", ")}`);
      api.set("real", SETS[el].real + " u");
    }
    rebuild();
    api.choice("Element", Object.keys(SETS).map((k) => ({ value: k, label: k })), el, (v) => { el = v; rebuild(); });
    api.slider({ label: "Magnetic field strength", min: 0.7, max: 1.4, step: 0.05, value: 1, fmt: (v) => v.toFixed(2) + " T" }, (v) => { B = v; rebuild(); });
    let spawn = 0;
    const pick = () => { const iso = SETS[el].iso; let r = Math.random() * 100; for (const s of iso) { if ((r -= s[1]) <= 0) return s; } return iso[0]; };
    return {
      update(dt) {
        spawn += dt * 22;
        while (spawn > 1) {
          spawn--; const [m, , c] = pick();
          ions.push({ m: api.sphere(0.06 + m * 0.002, c, { glow: 0.8, lo: true, pos: V(-7.3, api.rand(-0.15, 0.15), api.rand(-0.15, 0.15)) }), mass: m, s: 0, r: radius(m) });
        }
        const speed = 7;
        ions = ions.filter((ion) => {
          ion.s += speed * dt;
          const p = ion.m.position;
          if (ion.s < 7.3) { p.x = -7.3 + ion.s; p.z *= 0.98; p.y *= 0.98; return true; }
          const phi = (ion.s - 7.3) / ion.r;
          if (phi < Math.PI) { p.set(ion.r * Math.sin(phi), p.y, ion.r - ion.r * Math.cos(phi)); return true; }
          counts[ion.mass]++; api.root.remove(ion.m); return false;
        });
        const total = Object.values(counts).reduce((a, b) => a + b, 0);
        if (total) {
          const maxC = Math.max(...Object.values(counts));
          Object.entries(bars).forEach(([m, b]) => { const h = (counts[m] / maxC) * 2.4; b.mesh.scale.y = Math.max(h, 0.001); b.mesh.position.y = h / 2 - 0.4; b.lbl.target = V(-0.9, h - 0.2, b.z); b.lbl.set(`<b>${el}-${m}</b> ${((counts[m] / total) * 100).toFixed(1)}%`); });
          const avg = Object.entries(counts).reduce((s, [m, c]) => s + m * c, 0) / total;
          api.set("n", total); api.set("avg", avg.toFixed(2) + " u");
        }
      },
    };
  });

  // ===================================================================== PERIODIC TRENDS
  L.register("periodicTrend", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 9, 12), V(0, 0, 0.5));
    const RADIUS = [0, 31, 28, 128, 96, 84, 76, 71, 66, 57, 58, 166, 141, 121, 111, 107, 105, 102, 106, 203, 176, 170, 160, 153, 139, 139, 132, 126, 124, 132, 122, 122, 120, 119, 120, 120, 116];
    const IE = [0, 1312, 2372, 520, 900, 801, 1086, 1402, 1314, 1681, 2081, 496, 738, 578, 787, 1012, 1000, 1251, 1521, 419, 590, 633, 659, 651, 653, 717, 762, 760, 737, 745, 906, 579, 762, 947, 941, 1140, 1351];
    const EN = [0, 2.2, 0, 0.98, 1.57, 2.04, 2.55, 3.04, 3.44, 3.98, 0, 0.93, 1.31, 1.61, 1.9, 2.19, 2.58, 3.16, 0, 0.82, 1.0, 1.36, 1.54, 1.63, 1.66, 1.55, 1.83, 1.88, 1.91, 1.9, 1.65, 1.81, 2.01, 2.18, 2.55, 2.96, 3.0];
    const place = (Z) => {
      if (Z === 1) return [1, 1]; if (Z === 2) return [1, 18];
      if (Z <= 10) return [2, Z <= 4 ? Z - 2 : Z + 8];
      if (Z <= 18) return [3, Z <= 12 ? Z - 10 : Z];
      return [4, Z - 18];
    };
    const items = [];
    for (let Z = 1; Z <= 36; Z++) {
      const [p, gr] = place(Z); const x = (gr - 9.5) * 0.62, z = (p - 2.5) * 0.85;
      api.box(0.56, 0.06, 0.74, 0x1e2233, { pos: V(x, 0, z) });
      const bar = api.box(0.4, 1, 0.4, 0xffffff, { pos: V(x, 0.5, z), rough: 0.3 });
      const ball = api.sphere(1, 0xffffff, { pos: V(x, 0.3, z) });
      const lbl = api.label(ELEMENTS[Z], V(x, 0.05, z + 0.25), { cls: "xs" });
      items.push({ Z, bar, ball, x, z, lbl, h: 0.001, r: 0.001 });
    }
    const PROPS = {
      radius: { name: "Atomic radius", unit: "pm", data: RADIUS, max: 210, note: "Radius grows down a group (more shells) and shrinks across a period (more protons pulling the same shell)." },
      ie: { name: "First ionization energy", unit: "kJ/mol", data: IE, max: 2400, note: "Energy to remove an electron rises across a period and falls down a group. Noble gases are the peaks." },
      en: { name: "Electronegativity", unit: "Pauling", data: EN, max: 4, note: "Pull on shared electrons. Highest at fluorine (top right), lowest at bottom left. Noble gases have no value." },
    };
    let prop = P.property || "radius";
    const col = new THREE.Color(), c1 = new THREE.Color(0x6d28d9), c2 = new THREE.Color(0x22d3ee), c3 = new THREE.Color(0xfbbf24);
    api.readout("prop", "Showing", { big: true }); api.readout("hi", "Highest"); api.readout("lo", "Lowest");
    const a1 = api.arrow(api.C.cyan, { r: 0.05 }), a2 = api.arrow(api.C.pink, { r: 0.05 });
    const l1 = api.label("", V(), { cls: "sm cy" }), l2 = api.label("", V(), { cls: "sm pk" });
    function apply() {
      const pr = PROPS[prop];
      const vals = items.map((it) => pr.data[it.Z]).filter((v) => v > 0);
      const mx = Math.max(...vals), mn = Math.min(...vals);
      const hiZ = items.find((it) => pr.data[it.Z] === mx).Z, loZ = items.find((it) => pr.data[it.Z] === mn).Z;
      api.set("prop", pr.name); api.set("hi", `${ELEMENTS[hiZ]} · ${mx} ${pr.unit}`); api.set("lo", `${ELEMENTS[loZ]} · ${mn} ${pr.unit}`);
      items.forEach((it) => {
        const v = pr.data[it.Z]; const f = v / pr.max;
        it.th = prop === "radius" ? 0.001 : Math.max(f * 3.2, 0.001); it.tr = prop === "radius" ? (v / 210) * 0.36 : 0.001;
        const k = mx > mn ? (v - mn) / (mx - mn) : 0;
        col.copy(c1).lerp(k < 0.5 ? c2 : c3, k < 0.5 ? k * 2 : (k - 0.5) * 2); if (k >= 0.5) col.copy(c2).lerp(c3, (k - 0.5) * 2);
        it.bar.material.color.copy(col); it.ball.material.color.copy(col);
        it.bar.material.emissive.copy(col); it.bar.material.emissiveIntensity = 0.15;
        if (!v) { it.bar.material.color.set(0x334155); it.ball.material.color.set(0x334155); }
      });
      const across = prop === "radius" ? -1 : 1;
      a1.set(V(across > 0 ? -5.6 : 5.6, 0.1, 2.3), V(across * 11.2, 0, 0)); l1.target = V(0, 0.1, 2.75); l1.set(`${pr.name} ${across > 0 ? "increases →" : "← increases"}`);
      a2.set(V(-6.6, 0.1, prop === "radius" ? -1.6 : 1.6), V(0, 0, prop === "radius" ? 3.2 : -3.2)); l2.target = V(-7.3, 0.1, 0); l2.set(prop === "radius" ? "increases ↓" : "increases ↑");
      api.caption(pr.note);
    }
    apply();
    api.choice("Property", Object.entries(PROPS).map(([k, v]) => ({ value: k, label: v.name })), prop, (v) => { prop = v; apply(); });
    return {
      update(dt) {
        const k = 1 - Math.exp(-dt * 5);
        items.forEach((it) => {
          it.h += ((it.th ?? 0.001) - it.h) * k; it.r += ((it.tr ?? 0.001) - it.r) * k;
          it.bar.scale.y = it.h; it.bar.position.y = it.h / 2 + 0.03; it.bar.visible = it.h > 0.01;
          it.ball.scale.setScalar(it.r); it.ball.position.y = it.r + 0.03; it.ball.visible = it.r > 0.01;
        });
      },
    };
  });

  // ===================================================================== IONIC (transfer · lattice · dissolve)
  L.register("ionic", (api, P) => {
    const mode = P.mode || "transfer";
    if (mode === "lattice") return lattice(api, P);
    if (mode === "dissolve") return dissolve(api, P);
    const { V, THREE } = api;
    api.view(V(0, 2.5, 11));
    const S = 0.008; // pm -> units
    const na = api.group(), cl = api.group();
    const naBody = api.sphere(186 * S, api.C.Na, { parent: na, opacity: 0.22, side: "double", depthWrite: false });
    const clBody = api.sphere(99 * S, api.C.Cl, { parent: cl, opacity: 0.22, side: "double", depthWrite: false });
    api.sphere(0.18, api.C.p, { parent: na, glow: 0.6 }); api.sphere(0.2, api.C.p, { parent: cl, glow: 0.6 });
    const ringNa = 186 * S * 0.95, mk = (parent, i, n, r) => { const e = api.sphere(0.11, api.C.e, { parent, glow: 1 }); e.userData = { i, n, r }; return e; };
    const naE = mk(na, 0, 1, ringNa);
    let clE = Array.from({ length: 7 }, (_, i) => mk(cl, i, 8, 99 * S * 0.95));
    const lNa = api.label("Na", na, { offset: V(0, 1.9, 0), cls: "lg" }), lCl = api.label("Cl", cl, { offset: V(0, 1.9, 0), cls: "lg" });
    api.readout("na", "Sodium"); api.readout("cl", "Chlorine"); api.readout("ph", "Step", { big: true });
    const seq = api.cycle([2.2, 2.4, 2.2, 2.2, 2.6]);
    const tmp = V(), from = V(), to = V();
    const qTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0.2));
    return {
      update(dt, t) {
        const { i, p } = seq(t), e = api.ease(p);
        let naX = -4.4, clX = 4.4, rNa = 186 * S, rCl = 99 * S, transferred = i >= 2;
        if (i === 0) { naX = api.lerp(-4.4, -3, e); clX = api.lerp(4.4, 3, e); }
        if (i >= 1) { naX = -3; clX = 3; }
        if (i >= 2) { const k = i === 2 ? e : 1; rNa = api.lerp(186, 102, k) * S; rCl = api.lerp(99, 181, k) * S; }
        if (i >= 3) { const k = i === 3 ? e : 1; const d = (102 + 181) * S; naX = api.lerp(-3, -d / 2, k); clX = api.lerp(3, d / 2, k); }
        na.position.x = naX; cl.position.x = clX; naBody.scale.setScalar(rNa); clBody.scale.setScalar(rCl);
        // outer electrons orbit
        const orbit = (el, r, n, k) => { const a = t * 1.6 + (k / n) * Math.PI * 2; return tmp.set(Math.cos(a) * r, Math.sin(a) * r * 0.35, Math.sin(a) * r).applyQuaternion(qTilt).clone(); };
        clE.forEach((el, k) => el.position.copy(orbit(el, rCl * 0.95, 8, k)));
        if (i === 0) naE.position.copy(orbit(naE, rNa * 0.95, 1, 0));
        else if (i === 1) {
          from.copy(orbit(naE, 186 * S * 0.95, 1, 0)).add(na.position); to.copy(orbit(naE, 99 * S * 0.95, 8, 7)).add(cl.position);
          const mid = from.clone().lerp(to, 0.5).add(V(0, 2.2, 0)); const q = e;
          const w = from.clone().multiplyScalar((1 - q) ** 2).add(mid.multiplyScalar(2 * (1 - q) * q)).add(to.clone().multiplyScalar(q * q));
          naE.position.copy(w.sub(na.position));
        } else { naE.position.copy(orbit(naE, rCl * 0.95, 8, 7)).add(cl.position).sub(na.position); }
        naE.material.color.set(i >= 1 ? api.C.amber : api.C.e); naE.material.emissive.set(i >= 1 ? api.C.amber : api.C.e);
        lNa.set(transferred ? "Na⁺" : "Na"); lCl.set(transferred ? "Cl⁻" : "Cl");
        naBody.material.opacity = cl.children[0].material.opacity = 0.22;
        api.set("na", transferred ? "11 p⁺ · 10 e⁻ → charge +1 · radius 102 pm" : "11 p⁺ · 11 e⁻ → neutral · radius 186 pm");
        api.set("cl", transferred ? "17 p⁺ · 18 e⁻ → charge −1 · radius 181 pm" : "17 p⁺ · 17 e⁻ → neutral · radius 99 pm");
        const steps = ["Atoms approach", "Na's lone valence electron transfers to Cl", "Na⁺ shrinks (lost its outer shell); Cl⁻ swells (extra electron repulsion)", "Opposite charges attract: an ionic bond", "Na⁺Cl⁻: both ions now have noble-gas electron counts"];
        api.set("ph", `${i + 1}/5`); api.caption(steps[i]);
      },
    };
  });

  function lattice(api, P) {
    const { V } = api;
    api.view(V(7, 6, 9));
    api.controls.autoRotate = true;
    const n = 4, a = 1.3, ions = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const cat = (i + j + k) % 2 === 0;
      const home = V(i - (n - 1) / 2, j - (n - 1) / 2, k - (n - 1) / 2).multiplyScalar(a);
      const m = api.sphere(cat ? 0.42 : 0.74, cat ? api.C.Na : api.C.Cl, { rough: 0.25 });
      m.userData = { home, cat, ph: [Math.random() * 9, Math.random() * 9, Math.random() * 9] };
      ions.push(m);
    }
    const cell = api.edges(a * 2, a * 2, a * 2, 0xffffff, { opacity: 0.5, pos: V(-a, -a, -a).multiplyScalar(0.5).add(V(a * 0.5, a * 0.5, a * 0.5).multiplyScalar(0)) });
    cell.position.set(-a / 2, -a / 2, -a / 2);
    api.readout("f", "Formula unit", { big: true }); api.readout("cn", "Coordination number"); api.readout("le", "Lattice energy (NaCl)");
    api.set("f", "NaCl · 1 Na⁺ : 1 Cl⁻"); api.set("cn", "6 (each ion touches 6 opposite ions)"); api.set("le", "787 kJ/mol");
    api.caption("Rock-salt lattice. Purple = Na⁺ (102 pm), green = Cl⁻ (181 pm). The white box is one unit cell.");
    let T = 0.3, spread = 1, target = 1, show = "all";
    api.slider({ label: "Temperature (vibration)", min: 0, max: 1, step: 0.05, value: T }, (v) => (T = v));
    api.toggle("Exploded view", false, (v) => (target = v ? 1.7 : 1));
    api.choice("Show", [{ value: "all", label: "Both" }, { value: "na", label: "Na⁺ only" }, { value: "cl", label: "Cl⁻ only" }], "all", (v) => (show = v));
    return {
      update(dt, t) {
        spread += (target - spread) * (1 - Math.exp(-dt * 4));
        cell.scale.setScalar(spread);
        ions.forEach((m) => {
          const u = m.userData, amp = 0.06 * T;
          m.position.copy(u.home).multiplyScalar(spread).add(V(Math.sin(t * 17 + u.ph[0]) * amp, Math.sin(t * 19 + u.ph[1]) * amp, Math.sin(t * 23 + u.ph[2]) * amp));
          m.visible = show === "all" || (show === "na") === u.cat;
        });
      },
    };
  }

  function dissolve(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 3, 13));
    const B = { x: 4.4, y: 2.6, z: 2.6 };
    api.box(B.x * 2, B.y * 2, B.z * 2, 0x38bdf8, { opacity: 0.05, side: "double", depthWrite: false });
    api.edges(B.x * 2, B.y * 2, B.z * 2, 0x93c5fd, { opacity: 0.25 });
    const ions = [];
    const sp = 0.82;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) {
      const cat = (i + j + k) % 2 === 0;
      const m = api.sphere(cat ? 0.3 : 0.5, cat ? api.C.Na : api.C.Cl);
      m.position.set((i - 1) * sp, -B.y + 0.55 + j * sp, (k - 1) * sp);
      ions.push({ m, cat, free: false, shell: [], v: V() });
    }
    const waters = [];
    for (let i = 0; i < 64; i++) {
      const g = molecule(api, WATER, { scale: 1.15 });
      g.position.set(api.rand(-B.x, B.x), api.rand(-B.y + 1.6, B.y), api.rand(-B.z, B.z));
      g.quaternion.setFromEuler(new THREE.Euler(api.rand(0, 6), api.rand(0, 6), api.rand(0, 6)));
      waters.push({ g, v: V(), w: V(api.gauss(), api.gauss(), api.gauss()), bound: null });
    }
    api.readout("d", "Ions dissolved", { big: true }); api.readout("r", "Still in crystal");
    api.caption("Water's δ⁻ oxygen faces Na⁺ and its δ⁺ hydrogens face Cl⁻. These ion–dipole attractions pull ions out of the lattice.");
    const UPV = V(0, 1, 0), H1 = V(0.237, -0.184, 0).normalize();
    let timer = 1;
    const shellDirs = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), th = i * 2.4; return V(Math.cos(th) * r, y, Math.sin(th) * r); });
    const bounce = (p, v, pad = 0.3) => { ["x", "y", "z"].forEach((ax) => { const b = B[ax] - pad; if (p[ax] > b) { p[ax] = b; v[ax] = -Math.abs(v[ax]); } if (p[ax] < -b) { p[ax] = -b; v[ax] = Math.abs(v[ax]); } }); };
    return {
      update(dt) {
        timer -= dt;
        const inCrystal = ions.filter((x) => !x.free);
        if (timer < 0 && inCrystal.length) {
          timer = 1.6;
          inCrystal.sort((a, b) => b.m.position.y + Math.abs(b.m.position.x) * 0.6 + Math.abs(b.m.position.z) * 0.6 - (a.m.position.y + Math.abs(a.m.position.x) * 0.6 + Math.abs(a.m.position.z) * 0.6));
          const ion = inCrystal[Math.floor(Math.random() * Math.min(3, inCrystal.length))];
          ion.free = true;
          ion.v.set(ion.m.position.x || api.rand(-1, 1), 1.2, ion.m.position.z || api.rand(-1, 1)).normalize().multiplyScalar(0.9);
          const n = ion.cat ? 5 : 6;
          const free = waters.filter((w) => !w.bound).sort((a, b) => a.g.position.distanceTo(ion.m.position) - b.g.position.distanceTo(ion.m.position)).slice(0, n);
          shellDirs(n).forEach((d, k) => { if (free[k]) { free[k].bound = { ion, d }; ion.shell.push(free[k]); } });
        }
        ions.forEach((ion) => {
          if (!ion.free) return;
          ion.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 1.2)).multiplyScalar(0.995);
          ion.m.position.addScaledVector(ion.v, dt); bounce(ion.m.position, ion.v, 1.2);
        });
        waters.forEach((w) => {
          if (w.bound) {
            const { ion, d } = w.bound; const R = ion.cat ? 0.75 : 1.0;
            const target = ion.m.position.clone().addScaledVector(d, R);
            w.g.position.lerp(target, 1 - Math.exp(-dt * 3));
            const toIon = ion.m.position.clone().sub(w.g.position).normalize();
            const q = new THREE.Quaternion().setFromUnitVectors(ion.cat ? UPV : H1, toIon);
            w.g.quaternion.slerp(q, 1 - Math.exp(-dt * 4));
            return;
          }
          w.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 3)).multiplyScalar(0.98);
          w.g.position.addScaledVector(w.v, dt); bounce(w.g.position, w.v);
          w.g.rotateOnAxis(w.w.clone().normalize(), dt * 1.5);
        });
        const dsv = ions.filter((x) => x.free).length;
        api.set("d", `${dsv} of ${ions.length}`); api.set("r", ions.length - dsv);
      },
    };
  }

  // ===================================================================== MOLECULE SHAPES · POLARITY
  const deg = Math.PI / 180;
  const SHAPES = (V) => {
    const tet = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)].map((v) => v.normalize());
    const ring = (n, y = 0, off = 0) => Array.from({ length: n }, (_, i) => V(Math.cos(off + (i / n) * 2 * Math.PI), y, Math.sin(off + (i / n) * 2 * Math.PI)).normalize());
    const pyr = (theta) => { const ca = Math.sqrt((2 * Math.cos(theta * deg) + 1) / 3), sa = Math.sqrt(1 - ca * ca); return [0, 1, 2].map((i) => V(sa * Math.cos((i * 2 * Math.PI) / 3), -ca, sa * Math.sin((i * 2 * Math.PI) / 3))); };
    const h = 52.25 * deg;
    return {
      linear: { f: "CO₂", c: "C", l: "O", ord: 2, bonds: [V(1, 0, 0), V(-1, 0, 0)], lp: [], eg: "Linear", angle: "180°", dom: 2 },
      trigonal: { f: "BF₃", c: "B", l: "F", bonds: ring(3), lp: [], eg: "Trigonal planar", angle: "120°", dom: 3 },
      tetrahedral: { f: "CH₄", c: "C", l: "H", bonds: tet, lp: [], eg: "Tetrahedral", angle: "109.5°", dom: 4 },
      pyramidal: { f: "NH₃", c: "N", l: "H", bonds: pyr(107), lp: [V(0, 1, 0)], eg: "Tetrahedral", angle: "107°", dom: 4 },
      bent: { f: "H₂O", c: "O", l: "H", bonds: [V(Math.sin(h), -Math.cos(h), 0), V(-Math.sin(h), -Math.cos(h), 0)], lp: [V(0, Math.cos(55 * deg), Math.sin(55 * deg)), V(0, Math.cos(55 * deg), -Math.sin(55 * deg))], eg: "Tetrahedral", angle: "104.5°", dom: 4 },
      tbp: { f: "PCl₅", c: "P", l: "Cl", bonds: [V(0, 1, 0), V(0, -1, 0), ...ring(3)], lp: [], eg: "Trigonal bipyramidal", angle: "90° & 120°", dom: 5 },
      seesaw: { f: "SF₄", c: "S", l: "F", bonds: [V(0, 1, 0), V(0, -1, 0), ...ring(3).slice(1)], lp: [ring(3)[0]], eg: "Trigonal bipyramidal", angle: "<90° & <120°", dom: 5 },
      octahedral: { f: "SF₆", c: "S", l: "F", bonds: [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)], lp: [], eg: "Octahedral", angle: "90°", dom: 6 },
      squareplanar: { f: "XeF₄", c: "Xe", l: "F", bonds: [V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)], lp: [V(0, 1, 0), V(0, -1, 0)], eg: "Octahedral", angle: "90°", dom: 6 },
    };
  };
  const SHAPE_NAMES = { linear: "Linear", trigonal: "Trigonal planar", tetrahedral: "Tetrahedral", pyramidal: "Trigonal pyramidal", bent: "Bent", tbp: "Trig. bipyramidal", seesaw: "See-saw", octahedral: "Octahedral", squareplanar: "Square planar" };

  L.register("molecule", (api, P) => {
    if (P.mode === "polarity") return polarity(api, P);
    const { V, THREE } = api;
    api.view(V(0, 1.5, 9));
    api.controls.autoRotate = true;
    const S = SHAPES(V);
    let g = api.group(), parts = [], grow = 0, cur;
    api.readout("f", "Molecule", { big: true }); api.readout("dom", "Electron domains"); api.readout("lp", "Lone pairs on center"); api.readout("eg", "Electron geometry"); api.readout("mg", "Molecular shape"); api.readout("ang", "Bond angle");
    let arcLbl = api.label("", V(), { cls: "am" });
    function build(key) {
      cur = key; api.root.remove(g); g = api.group(); parts = []; grow = 0;
      const s = S[key], bl = 1.7;
      api.sphere(RAD[s.c] * 1.3, api.C[s.c] ?? 0xcbd5e1, { parent: g });
      s.bonds.forEach((d, i) => {
        const atom = api.sphere(RAD[s.l] * 1.25, api.C[s.l], { parent: g, pos: d.clone().multiplyScalar(bl) });
        const rods = (s.ord === 2 ? [-0.08, 0.08] : [0]).map((o) => { const perp = V(0, 0, 1).cross(d).lengthSq() > 0.01 ? V(0, 0, 1).cross(d).normalize() : V(1, 0, 0); const r = api.rod(V(), d.clone().multiplyScalar(bl), s.ord === 2 ? 0.06 : 0.09, 0xd4d8e8, { parent: g }); r.userData.off = perp.multiplyScalar(o); return r; });
        parts.push({ atom, d, rods, ph: i * 1.3 });
      });
      s.lp.forEach((d) => {
        const lobe = api.sphere(1, api.C.pink, { parent: g, opacity: 0.28, depthWrite: false });
        lobe.scale.set(0.38, 0.7, 0.38); lobe.position.copy(d.clone().multiplyScalar(0.95)); lobe.quaternion.setFromUnitVectors(V(0, 1, 0), d);
        [-0.1, 0.1].forEach((k) => api.sphere(0.06, api.C.pink, { parent: g, glow: 1, pos: d.clone().multiplyScalar(1.15).add(V(0, 0, 1).cross(d).lengthSq() > 0.01 ? V(0, 0, 1).cross(d).normalize().multiplyScalar(k) : V(k, 0, 0)) }));
      });
      // angle arc between first two bonds
      const [a, b] = key === "tbp" || key === "seesaw" ? [s.bonds[0], s.bonds[s.bonds.length - 1]] : [s.bonds[0], s.bonds[1]];
      const pts = []; for (let i = 0; i <= 24; i++) { const q = new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), new THREE.Quaternion().setFromUnitVectors(a, b), i / 24); pts.push(a.clone().applyQuaternion(q).multiplyScalar(0.85)); }
      api.line(pts, api.C.amber, { parent: g });
      arcLbl.target = pts[12].clone().multiplyScalar(1.5); arcLbl.set(s.angle);
      api.set("f", s.f); api.set("dom", s.dom); api.set("lp", s.lp.length); api.set("eg", s.eg); api.set("mg", SHAPE_NAMES[key]); api.set("ang", s.angle);
      api.caption(s.lp.length ? "Pink lobes are lone pairs. They push harder than bonding pairs and squeeze the bond angles, but they're not counted in the shape's name." : "Electron domains spread as far apart as possible around the central atom.");
    }
    build(P.shape || "tetrahedral");
    api.choice("Shape", Object.keys(S).map((k) => ({ value: k, label: SHAPE_NAMES[k] })), cur, build);
    return {
      update(dt, t) {
        grow = Math.min(1, grow + dt * 2.5); g.scale.setScalar(api.ease(grow));
        const bl = 1.7;
        parts.forEach((p) => {
          const L2 = bl + Math.sin(t * 7 + p.ph) * 0.05; // bond stretching vibration
          p.atom.position.copy(p.d).multiplyScalar(L2);
          p.rods.forEach((r) => r.set(r.userData.off.clone(), p.d.clone().multiplyScalar(L2).add(r.userData.off)));
        });
      },
    };
  });

  function polarity(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 3, 13));
    const MOLS = {
      H2O: { spec: { atoms: [["O", 0, 0, 0], ["H", 0.55, -0.43, 0], ["H", -0.55, -0.43, 0]], bonds: [[0, 1], [0, 2]] }, dip: V(0, 1, 0), mag: 1.85, neg: [0], pos: [1, 2] },
      NH3: { spec: { atoms: [["N", 0, 0.15, 0], ["H", 0.6, -0.2, 0], ["H", -0.3, -0.2, 0.52], ["H", -0.3, -0.2, -0.52]], bonds: [[0, 1], [0, 2], [0, 3]] }, dip: V(0, 1, 0), mag: 1.47, neg: [0], pos: [1, 2, 3] },
      HCl: { spec: { atoms: [["H", -0.45, 0, 0], ["Cl", 0.5, 0, 0]], bonds: [[0, 1]] }, dip: V(1, 0, 0), mag: 1.08, neg: [1], pos: [0] },
      CO2: { spec: { atoms: [["C", 0, 0, 0], ["O", 0.75, 0, 0], ["O", -0.75, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] }, dip: V(0, 0, 0), mag: 0, neg: [1, 2], pos: [0] },
      CH4: { spec: { atoms: [["C", 0, 0, 0], ["H", 0.4, 0.4, 0.4], ["H", 0.4, -0.4, -0.4], ["H", -0.4, 0.4, -0.4], ["H", -0.4, -0.4, 0.4]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] }, dip: V(0, 0, 0), mag: 0, neg: [0], pos: [1, 2, 3, 4] },
    };
    const plateL = api.box(0.15, 4.5, 4.5, 0xef4444, { pos: V(-5, 0, 0), opacity: 0.5, glow: 0.2 });
    const plateR = api.box(0.15, 4.5, 4.5, 0x3b82f6, { pos: V(5, 0, 0), opacity: 0.5, glow: 0.2 });
    const lp = api.label("+ plate", V(-5, 2.7, 0), { cls: "pk" }), ln = api.label("− plate", V(5, 2.7, 0), { cls: "bl" });
    const fieldLines = []; for (let y = -1.5; y <= 1.5; y += 1.5) for (let z = -1.5; z <= 1.5; z += 1.5) { const a = api.arrow(0xffffff, { r: 0.015, glow: 0.1 }); a.set(V(-4.7, y, z), V(9.4, 0, 0)); a.children.forEach((c) => { c.material.transparent = true; c.material.opacity = 0.18; }); fieldLines.push(a); }
    let field = false, kind = P.molecule || "H2O", mols = [];
    api.readout("m", "Molecule", { big: true }); api.readout("d", "Dipole moment"); api.readout("al", "Alignment with field");
    function build() {
      mols.forEach((m) => api.root.remove(m.g)); mols = [];
      const M = MOLS[kind];
      for (let i = 0; i < 10; i++) {
        const g = molecule(api, M.spec, { scale: 1 });
        g.userData.atoms.forEach((a, k) => { if (M.mag > 0) { const neg = M.neg.includes(k); a.material.emissive.set(neg ? 0xff2d55 : 0x3b82f6); a.material.emissiveIntensity = 0.35; } });
        g.position.set(api.rand(-3.6, 3.6), api.rand(-1.8, 1.8), api.rand(-1.8, 1.8));
        g.quaternion.setFromEuler(new THREE.Euler(api.rand(0, 6), api.rand(0, 6), api.rand(0, 6)));
        const arrow = M.mag > 0 ? api.arrow(api.C.amber, { r: 0.03, parent: g }) : null;
        if (arrow) arrow.set(M.dip.clone().multiplyScalar(-0.6), M.dip.clone().multiplyScalar(1.4));
        mols.push({ g, w: V(api.gauss(), api.gauss(), api.gauss()), arrow });
      }
      api.set("m", kind + (M.mag > 0 ? " · polar" : " · nonpolar"));
      api.set("d", M.mag > 0 ? `${M.mag} D (arrow points to δ⁻ end)` : "0 D: bond dipoles cancel by symmetry");
    }
    build();
    api.choice("Molecule", Object.keys(MOLS).map((k) => ({ value: k, label: k })), kind, (v) => { kind = v; build(); });
    api.toggle("Electric field on", false, (v) => (field = v));
    api.caption("Red glow = δ⁻ (electron-rich), blue = δ⁺. Turn on the field: polar molecules rotate to line up, nonpolar ones don't care.");
    const E = V(1, 0, 0);
    return {
      update(dt) {
        const M = MOLS[kind]; let align = 0;
        fieldLines.forEach((a) => (a.visible = field));
        plateL.material.emissiveIntensity = plateR.material.emissiveIntensity = field ? 0.6 : 0.05;
        mols.forEach((m) => {
          // dipole (physics convention: from δ- to δ+) in world space; chemistry arrow drawn to δ-
          const p = M.dip.clone().multiplyScalar(-M.mag).applyQuaternion(m.g.quaternion);
          const torque = field ? p.clone().cross(E).multiplyScalar(3) : V();
          m.w.addScaledVector(torque, dt).add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * (field ? 1.2 : 2.5))).multiplyScalar(field ? 0.96 : 0.995);
          const ang = m.w.length() * dt;
          if (ang > 0) m.g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(m.w.clone().normalize(), ang));
          if (M.mag > 0) align += p.clone().normalize().dot(E);
        });
        api.set("al", M.mag > 0 ? `${Math.round(((align / mols.length + 1) / 2) * 100)}%` : "n/a (no net dipole)");
      },
    };
  }

  // ===================================================================== PARTICLES (Lennard-Jones MD)
  L.register("particles", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "gas";
    api.view(V(0, 3.5, 13.5));
    const MAXN = 220, sig = 0.42, R = 0.2;
    const pos = new Float32Array(MAXN * 3), vel = new Float32Array(MAXN * 3), acc = new Float32Array(MAXN * 3);
    const BX = 3.4, BZ = 2.3; let BY = 2.4, top = BY; // box from -BY to top
    let N = mode === "phase" ? 130 : mode === "imf" ? 120 : mode === "entropy" ? 90 : 100;
    let eps = 1, attractive = mode === "phase" || mode === "imf", T = mode === "phase" ? 0.35 : mode === "imf" ? 0.55 : 1.0;
    let g = mode === "phase" ? 0.8 : mode === "imf" ? 0.35 : 0;
    let wall = mode === "entropy", wallH = 1;
    const T2K = 300;
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 18, 12), api.mat(0xffffff, { rough: 0.25 }), MAXN);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    api.root.add(mesh);
    const boxMesh = api.box(BX * 2, 1, BZ * 2, 0x38bdf8, { opacity: 0.04, side: "double", depthWrite: false });
    const boxEdges = api.edges(BX * 2, 1, BZ * 2, 0x93c5fd, { opacity: 0.35 });
    const piston = mode === "gas" ? api.box(BX * 2 + 0.2, 0.18, BZ * 2 + 0.2, 0xa78bfa, { opacity: 0.55, metal: 0.3 }) : null;
    if (piston) api.cyl(0.12, 4, 0xa78bfa, { parent: piston, pos: V(0, 2, 0), metal: 0.5 });
    const partition = wall ? api.box(0.08, BY * 2, BZ * 2, 0xf472b6, { opacity: 0.35, glow: 0.3 }) : null;
    const place = (i) => {
      const xmax = wall && wallH > 0.5 ? -0.3 : BX - R;
      for (let tries = 0; tries < 60; tries++) {
        const x = api.rand(-BX + R, xmax), y = api.rand(-BY + R, top - R), z = api.rand(-BZ + R, BZ - R);
        let ok = true; for (let j = 0; j < i; j++) { const dx = pos[j * 3] - x, dy = pos[j * 3 + 1] - y, dz = pos[j * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < sig * sig * 1.1) { ok = false; break; } }
        if (ok || tries === 59) { pos.set([x, y, z], i * 3); break; }
      }
      const s = Math.sqrt(T); vel.set([api.gauss() * s, api.gauss() * s, api.gauss() * s], i * 3);
    };
    for (let i = 0; i < N; i++) place(i);
    let impulse = 0, impT = 0, Pavg = 0;
    const PREF = (100 * T) / ((BX * 2) * (BY * 2) * (BZ * 2)); // pressure units -> ~"kPa"-like display
    const forces = () => {
      acc.fill(0, 0, N * 3);
      const rc = attractive ? 2.5 * sig : Math.pow(2, 1 / 6) * sig, rc2 = rc * rc, s2 = sig * sig;
      for (let i = 0; i < N; i++) {
        const xi = pos[i * 3], yi = pos[i * 3 + 1], zi = pos[i * 3 + 2];
        for (let j = i + 1; j < N; j++) {
          const dx = xi - pos[j * 3], dy = yi - pos[j * 3 + 1], dz = zi - pos[j * 3 + 2];
          const r2 = dx * dx + dy * dy + dz * dz; if (r2 > rc2) continue;
          const ir2 = s2 / Math.max(r2, 0.04 * s2), s6 = ir2 * ir2 * ir2;
          const f = Math.min((24 * eps * (2 * s6 * s6 - s6)) / Math.max(r2, 1e-4), 4000);
          acc[i * 3] += f * dx; acc[i * 3 + 1] += f * dy; acc[i * 3 + 2] += f * dz;
          acc[j * 3] -= f * dx; acc[j * 3 + 1] -= f * dy; acc[j * 3 + 2] -= f * dz;
        }
        acc[i * 3 + 1] -= g;
      }
    };
    const walls = (pistonV) => {
      for (let i = 0; i < N; i++) {
        const k = i * 3;
        if (pos[k] < -BX + R) { pos[k] = -BX + R; impulse += 2 * Math.abs(vel[k]); vel[k] = Math.abs(vel[k]); }
        if (pos[k] > BX - R) { pos[k] = BX - R; impulse += 2 * Math.abs(vel[k]); vel[k] = -Math.abs(vel[k]); }
        if (pos[k + 1] < -BY + R) { pos[k + 1] = -BY + R; impulse += 2 * Math.abs(vel[k + 1]); vel[k + 1] = Math.abs(vel[k + 1]); }
        if (pos[k + 1] > top - R) { pos[k + 1] = top - R; impulse += 2 * Math.abs(vel[k + 1]); vel[k + 1] = -Math.abs(vel[k + 1]) + Math.min(0, pistonV) * 2; }
        if (pos[k + 2] < -BZ + R) { pos[k + 2] = -BZ + R; impulse += 2 * Math.abs(vel[k + 2]); vel[k + 2] = Math.abs(vel[k + 2]); }
        if (pos[k + 2] > BZ - R) { pos[k + 2] = BZ - R; impulse += 2 * Math.abs(vel[k + 2]); vel[k + 2] = -Math.abs(vel[k + 2]); }
        if (wall && wallH > 0.05 && pos[k + 1] < -BY + wallH * BY * 2) {
          if (Math.abs(pos[k]) < R) { const s = pos[k] < 0 ? -1 : 1; pos[k] = s * R; vel[k] = s * Math.abs(vel[k]); }
        }
      }
    };
    forces();
    // ---- controls & readouts per mode
    const col = new THREE.Color(), cSlow = new THREE.Color(0x3b82f6), cMid = new THREE.Color(0xe2e8f0), cFast = new THREE.Color(0xf97316);
    let targetTop = top;
    if (mode === "gas") {
      api.readout("P", "Pressure", { big: true }); api.readout("V", "Volume"); api.readout("T", "Temperature"); api.readout("n", "Particles (n)"); api.readout("k", "PV ÷ nT (should stay constant)");
      api.slider({ label: "Temperature", min: 100, max: 900, step: 10, value: 300, unit: "K" }, (v) => (T = v / T2K));
      api.slider({ label: "Volume (piston height)", min: 30, max: 100, step: 1, value: 100, unit: "%" }, (v) => (targetTop = -BY + (BY * 2) * (v / 100)));
      api.slider({ label: "Number of particles", min: 20, max: 200, step: 5, value: N }, (v) => { const old = N; N = v; for (let i = old; i < N; i++) place(i); });
      api.caption("Every bounce off a wall pushes on it. Pressure is the total push per area. Colors show speed: blue is slow, orange is fast.");
    }
    const st = mode === "imf" ? { He: 0.18, CH4: 0.55, HCl: 0.95, H2O: 1.6 } : null;
    if (mode === "imf") {
      eps = st.CH4;
      api.readout("sub", "Substance", { big: true }); api.readout("force", "Strongest IMF"); api.readout("state", "What you see");
      const info = { He: ["Helium", "London dispersion (tiny)"], CH4: ["Methane", "London dispersion"], HCl: ["Hydrogen chloride", "Dipole–dipole"], H2O: ["Water", "Hydrogen bonding"] };
      const setSub = (k) => { eps = st[k]; api.set("sub", info[k][0]); api.set("force", info[k][1]); };
      setSub("CH4");
      api.choice("Substance (same temperature)", Object.keys(st).map((k) => ({ value: k, label: k.replace("2", "₂").replace("4", "₄") })), "CH4", setSub);
      api.slider({ label: "Temperature", min: 60, max: 600, step: 10, value: T * T2K, unit: "K" }, (v) => (T = v / T2K));
      api.caption("Same temperature, different attractions. The stronger the intermolecular force, the more the particles stick into a liquid.");
    }
    if (mode === "phase") {
      eps = 1.2;
      api.readout("T", "Temperature", { big: true }); api.readout("state", "State"); api.readout("ke", "Average kinetic energy");
      api.slider({ label: "Temperature", min: 30, max: 900, step: 10, value: T * T2K, unit: "K" }, (v) => (T = v / T2K));
      api.caption("Heat it up: particles vibrate in place (solid), slide past each other (liquid), then fly apart (gas).");
    }
    let opened = false;
    if (mode === "entropy") {
      api.readout("lr", "Left · Right", { big: true }); api.readout("W", "Microstates W (ways to arrange)"); api.readout("S", "Entropy change ΔS = k ln(W/W₀)");
      api.button("Open the partition", (b) => { opened = !opened; b.textContent = opened ? "Close partition" : "Open the partition"; }, { primary: true });
      api.button("Reset (all on left)", () => { opened = false; wallH = 1; for (let i = 0; i < N; i++) place(i); });
      api.caption("Once the wall opens, particles spread out on their own and never all return. There are vastly more spread-out arrangements.");
    }
    const lf = []; lf[0] = 0; for (let i = 1; i <= MAXN; i++) lf[i] = lf[i - 1] + Math.log10(i);
    const m4 = new THREE.Matrix4();
    let neighT = 0, stateTxt = "";
    return {
      update(dt) {
        const sub = mode === "gas" ? 6 : 10, h = Math.min(dt, 1 / 30) * (mode === "gas" ? 2.2 : 2.6) / sub;
        const prevTop = top; top += (targetTop - top) * (1 - Math.exp(-dt * 3)); const pistonV = (top - prevTop) / Math.max(dt, 1e-4);
        if (wall) { wallH += ((opened ? 0 : 1) - wallH) * (1 - Math.exp(-dt * 4)); }
        for (let s = 0; s < sub; s++) {
          for (let i = 0; i < N * 3; i++) { vel[i] += 0.5 * h * acc[i]; pos[i] += h * vel[i]; }
          walls(pistonV);
          forces();
          for (let i = 0; i < N * 3; i++) vel[i] += 0.5 * h * acc[i];
          if (mode !== "entropy") {
            let ke = 0; for (let i = 0; i < N * 3; i++) ke += vel[i] * vel[i];
            const Tc = ke / (3 * N); const lam = Math.sqrt(1 + (h / 0.15) * (T / Math.max(Tc, 1e-4) - 1));
            for (let i = 0; i < N * 3; i++) vel[i] *= Math.min(Math.max(lam, 0.9), 1.1);
          }
        }
        // draw
        const vref = Math.sqrt(3 * T);
        for (let i = 0; i < N; i++) {
          m4.makeTranslation(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); mesh.setMatrixAt(i, m4);
          const sp = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]) / vref;
          if (sp < 1) col.copy(cSlow).lerp(cMid, sp); else col.copy(cMid).lerp(cFast, Math.min(sp - 1, 1));
          mesh.setColorAt(i, col);
        }
        mesh.count = N; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        const H = top + BY; boxMesh.scale.y = mode === "gas" ? BY * 2 : BY * 2; boxMesh.position.y = 0; boxEdges.scale.y = BY * 2; boxEdges.position.y = 0;
        if (piston) piston.position.y = top + 0.09;
        if (partition) { partition.scale.y = Math.max(wallH, 0.001); partition.position.y = -BY + wallH * BY; partition.visible = wallH > 0.02; }
        // readouts
        impT += dt; if (impT > 0.6) {
          const area = 2 * (2 * BX * H + 2 * BZ * H + 2 * BX * 2 * BZ);
          const Pnow = impulse / (impT * area); Pavg = Pavg ? Pavg * 0.5 + Pnow * 0.5 : Pnow; impulse = 0; impT = 0;
        }
        if (mode === "gas") {
          const Vol = 2 * BX * H * 2 * BZ, V0 = 2 * BX * 2 * BY * 2 * BZ;
          api.set("P", (Pavg / PREF).toFixed(0) + " kPa"); api.set("V", ((Vol / V0) * 22.4).toFixed(1) + " L"); api.set("T", (T * T2K).toFixed(0) + " K"); api.set("n", N);
          api.set("k", ((Pavg * Vol) / (N * T)).toFixed(2));
        }
        neighT += dt;
        if ((mode === "imf" || mode === "phase") && neighT > 0.4) {
          neighT = 0; let nb = 0; const c2 = (1.5 * sig) ** 2;
          for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const dx = pos[i * 3] - pos[j * 3], dy = pos[i * 3 + 1] - pos[j * 3 + 1], dz = pos[i * 3 + 2] - pos[j * 3 + 2]; if (dx * dx + dy * dy + dz * dz < c2) nb += 2; }
          const avg = nb / N, kT = T / eps;
          stateTxt = avg > 5 && kT < 0.45 ? "Solid: particles locked in place, vibrating" : avg > 3.2 ? "Liquid: particles touching but sliding around" : avg > 1.2 ? "Liquid + vapor: some particles escaping" : "Gas: particles fly freely and rarely touch";
          api.set("state", stateTxt);
          if (mode === "phase") { api.set("T", (T * T2K).toFixed(0) + " K"); api.set("ke", "∝ T → " + (1.5 * T).toFixed(2) + " (relative)"); }
        }
        if (mode === "entropy") {
          let nl = 0; for (let i = 0; i < N; i++) if (pos[i * 3] < 0) nl++;
          const lw = lf[N] - lf[nl] - lf[N - nl];
          api.set("lr", `${nl} · ${N - nl}`); api.set("W", lw < 0.5 ? "1 (only one way: all on the left)" : `≈ 10^${lw.toFixed(1)}`);
          api.set("S", `${(lw * Math.LN10 * 1.380649e-23).toExponential(2)} J/K  (≈ ${(lw * 2.303).toFixed(0)} k)`);
        }
      },
    };
  });

  // ===================================================================== REACTION (bond rearrangement with real bond enthalpies)
  const MOL = {
    H2: { atoms: [["H", -0.37, 0, 0], ["H", 0.37, 0, 0]], bonds: [[0, 1, 1]] },
    O2: { atoms: [["O", -0.6, 0, 0], ["O", 0.6, 0, 0]], bonds: [[0, 1, 2]] },
    H2O: { atoms: [["O", 0, 0.1, 0], ["H", 0.75, -0.48, 0], ["H", -0.75, -0.48, 0]], bonds: [[0, 1, 1], [0, 2, 1]] },
    N2: { atoms: [["N", -0.55, 0, 0], ["N", 0.55, 0, 0]], bonds: [[0, 1, 3]] },
    NH3: { atoms: [["N", 0, 0.2, 0], ["H", 0.9, -0.2, 0], ["H", -0.45, -0.2, 0.78], ["H", -0.45, -0.2, -0.78]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    Cl2: { atoms: [["Cl", -0.99, 0, 0], ["Cl", 0.99, 0, 0]], bonds: [[0, 1, 1]] },
    HCl: { atoms: [["H", -0.75, 0, 0], ["Cl", 0.55, 0, 0]], bonds: [[0, 1, 1]] },
  };
  const BE = { "H-H": 436, "O=O": 498, "O-H": 463, "N≡N": 945, "N-H": 391, "Cl-Cl": 243, "H-Cl": 432 };
  const bondKey = (a, b, o) => { const s = [a, b].sort((x, y) => (x === "H" ? 1 : y === "H" ? -1 : x.localeCompare(y))); return s[0] + (o === 2 ? "=" : o === 3 ? "≡" : "-") + s[1]; };
  const molE = (name) => MOL[name].bonds.reduce((s, [i, j, o]) => s + (BE[bondKey(MOL[name].atoms[i][0], MOL[name].atoms[j][0], o)] || 0), 0);
  const SUBN = (s) => s.replace(/(\d)/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);

  L.register("reaction", (api, P) => {
    const { V } = api;
    const mode = P.mode || "water";
    api.view(V(0, 3, 15));
    const RX = { water: { r: ["H2", "H2", "O2"], p: ["H2O", "H2O"], eq: "2H₂ + O₂ → 2H₂O" }, hcl: { r: ["H2", "Cl2"], p: ["HCl", "HCl"], eq: "H₂ + Cl₂ → 2HCl" }, ammonia: { r: ["N2", "H2", "H2", "H2"], p: ["NH3", "NH3"], eq: "N₂ + 3H₂ → 2NH₃" } };
    let nN2 = 2, nH2 = 4;
    let atoms = [], rBonds = [], pBonds = [], leftovers = [], parts = {};
    api.readout("eq", "Reaction", { big: true });
    api.readout("cnt", "Atoms: reactants → products");
    if (mode === "hcl" || mode === "water") { api.readout("br", "Bonds broken (energy in)", { color: "#f472b6" }); api.readout("fm", "Bonds formed (energy out)", { color: "#5eead4" }); api.readout("dh", "ΔH = in − out"); }
    if (mode === "ammonia") { api.readout("lim", "Limiting reactant"); api.readout("xs", "Left over (excess)"); }
    const ep = mode !== "ammonia" ? api.plot({ title: "Energy stored in bonds", series: [{ label: "Potential energy", color: "#a78bfa" }], span: 260 }) : null;
    function layout(list, cx) { const n = list.length, cols = Math.ceil(Math.sqrt(n)); return list.map((m, i) => V(cx + ((i % cols) - (cols - 1) / 2) * 2.6, (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * -2.1, api.rand(-0.6, 0.6))); }
    function build() {
      [...atoms.map((a) => a.m), ...rBonds, ...pBonds].forEach((o) => api.root.remove(o)); leftovers.forEach((l) => l.lbl?.remove());
      atoms = []; rBonds = []; pBonds = []; leftovers = [];
      let reactants, products, k = 1;
      if (mode === "ammonia") {
        k = Math.min(nN2, Math.floor(nH2 / 3));
        reactants = [...Array(nN2).fill("N2"), ...Array(nH2).fill("H2")];
        products = Array(2 * k).fill("NH3");
      } else { reactants = RX[mode].r; products = RX[mode].p; }
      const rPos = layout(reactants, -4.5), pPos = layout(products, 4.5);
      const pool = [];
      reactants.forEach((name, mi) => {
        const M = MOL[name], base = atoms.length;
        M.atoms.forEach(([el, x, y, z]) => { const m = api.sphere(RAD[el], api.C[el]); const a = { m, el, start: rPos[mi].clone().add(V(x, y, z)), mi, used: false }; m.position.copy(a.start); atoms.push(a); pool.push(a); });
        M.bonds.forEach(([i, j, o]) => rBonds.push(Object.assign(api.rod(V(), V(1, 0, 0), o > 1 ? 0.11 : 0.08, 0xd4d8e8), { a: atoms[base + i], b: atoms[base + j] })));
      });
      products.forEach((name, pi) => {
        const M = MOL[name], idx = [];
        M.atoms.forEach(([el, x, y, z]) => { const a = pool.find((q) => !q.used && q.el === el); a.used = true; a.end = pPos[pi].clone().add(V(x, y, z)); idx.push(a); });
        M.bonds.forEach(([i, j, o]) => pBonds.push(Object.assign(api.rod(V(), V(1, 0, 0), o > 1 ? 0.11 : 0.08, 0xd4d8e8), { a: idx[i], b: idx[j] })));
      });
      // reactant molecules whose atoms were not all used are excess
      const usedMol = new Set(atoms.filter((a) => a.used).map((a) => a.mi));
      atoms.forEach((a) => { if (!usedMol.has(a.mi)) { a.excess = true; a.end = a.start.clone(); a.m.material.emissive.set(api.C.amber); a.m.material.emissiveIntensity = 0.35; } });
      const count = (els) => Object.entries(els.reduce((o, e) => ((o[e] = (o[e] || 0) + 1), o), {})).map(([e, n]) => `${e} ${n}`).join(", ");
      api.set("cnt", `${count(atoms.map((a) => a.el))} → ${count(atoms.map((a) => a.el))} ✓`);
      if (mode === "ammonia") {
        const xsN = nN2 - k, xsH = nH2 - 3 * k;
        api.set("eq", `${nN2} N₂ + ${nH2} H₂ → ${2 * k} NH₃`);
        api.set("lim", k === nN2 && xsH > 0 ? "N₂ (runs out first)" : xsN > 0 ? "H₂ (runs out first)" : "Neither: exact ratio 1 : 3");
        api.set("xs", [xsN ? `${xsN} N₂` : "", xsH ? `${xsH} H₂` : ""].filter(Boolean).join(" + ") || "nothing");
      } else {
        const br = reactants.reduce((s, n) => s + molE(n), 0), fm = products.reduce((s, n) => s + molE(n), 0);
        parts = { br, fm };
        api.set("eq", RX[mode].eq); api.set("br", `+${br} kJ`); api.set("fm", `−${fm} kJ`); api.set("dh", `${br - fm} kJ  (${br - fm < 0 ? "exothermic" : "endothermic"})`);
      }
    }
    build();
    if (mode === "ammonia") {
      api.slider({ label: "N₂ molecules", min: 1, max: 4, step: 1, value: nN2 }, (v) => { nN2 = v; build(); });
      api.slider({ label: "H₂ molecules", min: 1, max: 10, step: 1, value: nH2 }, (v) => { nH2 = v; build(); });
    }
    const seq = api.cycle([1.4, 1.6, 1.5, 1.8, 1.4]);
    const steps = ["Reactant molecules", "Bonds break: this costs energy (atoms separate)", "Free atoms rearrange", "New bonds form: this releases energy", "Products: same atoms, new partners"];
    let lastI = -1;
    return {
      update(dt, t) {
        const { i, p } = seq(t), e = api.ease(p);
        if (i !== lastI && i === 0) ep && ep.clear();
        lastI = i;
        atoms.forEach((a, k) => {
          const mid = a.start.clone().lerp(a.end, 0.5).add(V(Math.sin(k * 2.1) * 1.4, Math.cos(k * 1.7) * 1.2, Math.sin(k * 3.3) * 1.1));
          let pos;
          if (a.excess) pos = a.start.clone();
          else if (i === 0) pos = a.start.clone();
          else if (i === 1) pos = a.start.clone().lerp(mid, e * 0.6);
          else if (i === 2) pos = a.start.clone().lerp(mid, 0.6).lerp(mid, e);
          else if (i === 3) pos = mid.clone().lerp(a.end, e);
          else pos = a.end.clone();
          pos.y += Math.sin(t * 3 + k) * 0.04;
          a.m.position.copy(pos);
        });
        rBonds.forEach((b) => { b.set(b.a.m.position, b.b.m.position); b.scale.x = b.scale.z = b.userData.r * (b.a.excess ? 1 : i === 0 ? 1 : i === 1 ? 1 - e : 0); b.visible = b.scale.x > 0.005; });
        pBonds.forEach((b) => { b.set(b.a.m.position, b.b.m.position); b.scale.x = b.scale.z = b.userData.r * (i === 3 ? e : i === 4 ? 1 : 0); b.visible = b.scale.x > 0.005; });
        api.caption(steps[i]);
        if (ep) {
          const { br, fm } = parts; const E0 = 0; let E = E0;
          if (i === 1) E = br * e; else if (i === 2) E = br; else if (i === 3) E = br - fm * e; else if (i === 4) E = br - fm;
          ep.push([E]);
        }
      },
    };
  });

  // ===================================================================== IONS IN SOLUTION (precipitate · ksp · acid)
  L.register("ions", (api, P) => {
    const { V } = api;
    const mode = P.mode || "precipitate";
    api.view(V(0, 3.5, 12), V(0, -0.3, 0));
    const R0 = 2.9, Y0 = -2, Y1 = 2;
    api.cyl(3.05, 4.6, 0xbfdbfe, { open: true, opacity: 0.12, side: "double", depthWrite: false, pos: V(0, -0.1, 0) });
    const water = api.cyl(2.95, 4.1, 0x38bdf8, { opacity: 0.1, pos: V(0, -0.35, 0), depthWrite: false });
    const parts = [];
    const add = (kind, pos) => {
      const K = KIND[kind];
      const g = api.group(); g.position.copy(pos || V(api.rand(-2, 2), api.rand(Y0 + 0.4, Y1 - 0.4), api.rand(-2, 2)));
      K.build(g);
      const pt = { kind, g, v: V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(0.4), solid: false };
      parts.push(pt); return pt;
    };
    const KIND = {
      Na: { build: (g) => api.sphere(0.24, api.C.Na, { parent: g }) },
      Cl: { build: (g) => api.sphere(0.36, api.C.Cl, { parent: g }) },
      Ag: { build: (g) => api.sphere(0.3, api.C.Ag, { parent: g, metal: 0.6 }) },
      NO3: { build: (g) => { api.sphere(0.16, api.C.N, { parent: g }); [0, 1, 2].forEach((k) => api.sphere(0.17, api.C.O, { parent: g, pos: V(Math.cos((k * 2 * Math.PI) / 3) * 0.3, 0, Math.sin((k * 2 * Math.PI) / 3) * 0.3) })); } },
      AgCl: { build: (g) => { api.sphere(0.3, 0xf8fafc, { parent: g, pos: V(-0.2, 0, 0) }); api.sphere(0.36, 0xe2e8f0, { parent: g, pos: V(0.3, 0, 0) }); } },
      HA: { build: (g) => { api.sphere(0.4, 0xfb923c, { parent: g }); api.sphere(0.2, api.C.H, { parent: g, pos: V(0.5, 0.1, 0) }); } },
      A: { build: (g) => api.sphere(0.4, 0xfb923c, { parent: g, glow: 0.25 }) },
      H3O: { build: (g) => { api.sphere(0.24, api.C.O, { parent: g, glow: 0.5 }); [0, 1, 2].forEach((k) => api.sphere(0.15, api.C.pink, { parent: g, glow: 0.8, pos: V(Math.cos((k * 2 * Math.PI) / 3) * 0.28, -0.12, Math.sin((k * 2 * Math.PI) / 3) * 0.28) })); } },
    };
    const remove = (pt) => { api.root.remove(pt.g); parts.splice(parts.indexOf(pt), 1); };
    let pile = 0;
    const toSolid = (pt) => { pt.solid = true; pt.v.set(0, 0, 0); pt.settle = V(api.rand(-1.8, 1.8), 0, api.rand(-1.8, 1.8)); };
    const legend = (items) => api.caption(items.map(([c, t]) => `<span style="color:${c}">●</span> ${t}`).join("&nbsp;&nbsp; "));
    // ---- modes
    if (mode === "precipitate") {
      for (let i = 0; i < 10; i++) { add("Na"); add("Cl"); }
      api.readout("eq", "Net ionic equation", { big: true }); api.readout("free", "Ions in solution"); api.readout("s", "AgCl(s) formed");
      api.set("eq", "Ag⁺(aq) + Cl⁻(aq) → AgCl(s)");
      api.button("Pour in AgNO₃ solution", () => { for (let i = 0; i < 6; i++) { add("Ag", V(api.rand(-1, 1), Y1 + 1.5 + i * 0.3, api.rand(-1, 1))); add("NO3", V(api.rand(-1, 1), Y1 + 1.7 + i * 0.3, api.rand(-1, 1))); } }, { primary: true });
      api.button("Reset", () => { [...parts].forEach(remove); for (let i = 0; i < 10; i++) { add("Na"); add("Cl"); } });
      legend([["#a78bfa", "Na⁺ (spectator)"], ["#34d399", "Cl⁻"], ["#cbd5e1", "Ag⁺"], ["#4f7cff", "NO₃⁻ (spectator)"], ["#fff", "AgCl solid"]]);
    }
    if (mode === "ksp") {
      for (let i = 0; i < 16; i++) { const p = add("AgCl"); toSolid(p); p.g.position.copy(p.settle).setY(Y0 + 0.3); }
      for (let i = 0; i < 2; i++) { add("Ag"); add("Cl"); }
      api.readout("ksp", "Ksp of AgCl (25 °C)", { big: true }); api.readout("ag", "Ag⁺ ions dissolved"); api.readout("cl", "Cl⁻ ions dissolved");
      api.set("ksp", "1.8 × 10⁻¹⁰ (very insoluble)");
      api.button("Add NaCl (common ion)", () => { for (let i = 0; i < 6; i++) { add("Cl", V(api.rand(-1, 1), Y1 + 1.4 + i * 0.3, 0)); add("Na", V(api.rand(-1, 1), Y1 + 1.6 + i * 0.3, 0)); } }, { primary: true });
      legend([["#cbd5e1", "Ag⁺"], ["#34d399", "Cl⁻"], ["#a78bfa", "Na⁺"], ["#fff", "AgCl(s)"]]);
    }
    let acidType = P.acid || "weak", conc = 0.1;
    const Ka = 1.8e-5;
    if (mode === "acid") {
      for (let i = 0; i < 24; i++) add("HA");
      api.readout("type", "Acid", { big: true }); api.readout("pct", "Percent ionized"); api.readout("h", "[H₃O⁺]"); api.readout("ph", "pH");
      api.choice("Acid strength", [{ value: "strong", label: "Strong (HCl)" }, { value: "weak", label: "Weak (CH₃COOH)" }], acidType, (v) => (acidType = v));
      api.slider({ label: "Concentration", min: -3, max: 0, step: 0.1, value: -1, fmt: (v) => Math.pow(10, v).toPrecision(2) + " M" }, (v) => (conc = Math.pow(10, v)));
      legend([["#fb923c", "acid molecule HA / conjugate base A⁻"], ["#f472b6", "H₃O⁺ (water molecules hidden)"]]);
    }
    const chart = mode === "ksp" ? api.plot({ title: "Dissolved Ag⁺ ions", series: [{ label: "Ag⁺", color: "#cbd5e1" }], span: 300, min: 0, max: 10 }) : null;
    let tmr = 0;
    return {
      update(dt, t) {
        // Brownian motion inside the beaker
        parts.forEach((pt) => {
          const p = pt.g.position;
          if (pt.solid) { const target = pt.settle.clone().setY(pt.settle.y || Y0 + 0.3); if (p.y > Y0 + 0.3) { pt.v.y -= 6 * dt; p.addScaledVector(pt.v, dt); if (p.y < Y0 + 0.3) p.y = Y0 + 0.3; } p.x += (target.x - p.x) * dt; p.z += (target.z - p.z) * dt; return; }
          if (p.y > Y1) { pt.v.y -= 9 * dt; p.addScaledVector(pt.v, dt); return; }
          pt.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 2.4)).multiplyScalar(0.985);
          p.addScaledVector(pt.v, dt);
          const r = Math.hypot(p.x, p.z); if (r > R0 - 0.4) { p.x *= (R0 - 0.4) / r; p.z *= (R0 - 0.4) / r; pt.v.x *= -0.5; pt.v.z *= -0.5; }
          if (p.y < Y0 + 0.4) { p.y = Y0 + 0.4; pt.v.y = Math.abs(pt.v.y); } if (p.y > Y1 - 0.3 && p.y < Y1) { p.y = Y1 - 0.3; pt.v.y = -Math.abs(pt.v.y); }
          pt.g.rotation.y += dt;
        });
        if (mode === "precipitate" || mode === "ksp") {
          const ag = parts.filter((p) => p.kind === "Ag" && p.g.position.y < Y1), cl = parts.filter((p) => p.kind === "Cl" && p.g.position.y < Y1);
          ag.forEach((a) => { const c = cl.find((c) => !c.dead && c.g.position.distanceTo(a.g.position) < 0.75); if (c && Math.random() < (mode === "ksp" ? 0.5 : 1)) { c.dead = true; const s = add("AgCl", a.g.position.clone()); toSolid(s); remove(a); remove(c); } });
          if (mode === "ksp") {
            tmr += dt; if (tmr > 0.9) { tmr = 0; const solids = parts.filter((p) => p.kind === "AgCl" && p.solid && p.g.position.y < Y0 + 0.35); if (solids.length) { const s = solids[Math.floor(Math.random() * solids.length)]; const at = s.g.position.clone().add(V(0, 0.6, 0)); remove(s); add("Ag", at.clone().add(V(-0.3, 0, 0))); add("Cl", at.clone().add(V(0.3, 0, 0))); } }
            const nAg = parts.filter((p) => p.kind === "Ag").length; api.set("ag", nAg); api.set("cl", parts.filter((p) => p.kind === "Cl").length); chart.push([nAg]);
          } else {
            const fr = (k) => parts.filter((p) => p.kind === k).length;
            api.set("free", `Na⁺ ${fr("Na")} · Cl⁻ ${fr("Cl")} · Ag⁺ ${fr("Ag")} · NO₃⁻ ${fr("NO3")}`); api.set("s", fr("AgCl"));
          }
          water.material.opacity = 0.1 + Math.min(parts.filter((p) => p.kind === "AgCl" && p.g.position.y > Y0 + 0.4).length * 0.03, 0.25);
        }
        if (mode === "acid") {
          const alpha = acidType === "strong" ? 1 : (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * conc)) / (2 * conc);
          const kr = 2.0, kd = acidType === "strong" ? 50 : (kr * alpha) / (1 - alpha);
          parts.filter((p) => p.kind === "HA").forEach((pt) => { if (Math.random() < kd * dt) { const at = pt.g.position.clone(); remove(pt); const a = add("A", at); const h = add("H3O", at.clone().add(V(0.6, 0, 0))); h.v.set(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(1.5); a.partner = h; } });
          if (acidType === "weak") parts.filter((p) => p.kind === "A" && p.partner).forEach((pt) => { if (Math.random() < kr * dt) { const at = pt.g.position.clone(); remove(pt.partner); remove(pt); add("HA", at); } });
          const H = alpha * conc;
          api.set("type", acidType === "strong" ? "HCl · strong" : "CH₃COOH · weak (Ka 1.8×10⁻⁵)");
          api.set("pct", (alpha * 100).toPrecision(3) + "%"); api.set("h", H.toExponential(2) + " M"); api.set("ph", (-Math.log10(H)).toFixed(2));
        }
      },
    };
  });

  // ===================================================================== COLLISION THEORY
  L.register("collision", (api, P) => {
    const { V } = api;
    api.view(V(0, 4, 14));
    const B = { x: 4.6, y: 2.6, z: 2.6 };
    api.box(B.x * 2, B.y * 2, B.z * 2, 0x38bdf8, { opacity: 0.03, side: "double", depthWrite: false });
    api.edges(B.x * 2, B.y * 2, B.z * 2, 0x93c5fd, { opacity: 0.3 });
    let T = 1, nEach = P.n || 22, catalyst = false, Ea0 = 2.4, Ea = Ea0;
    let mols = [], flashes = [], collisions = 0, effective = 0, rateT = 0, cps = 0, eps = 0;
    const mk = (type, pos) => {
      const g = api.group(); g.position.copy(pos);
      if (type === "A") { api.sphere(0.3, api.C.blue, { parent: g }); api.sphere(0.16, api.C.red, { parent: g, pos: V(0.3, 0, 0), glow: 0.5 }); }
      else if (type === "B") api.sphere(0.28, api.C.amber, { parent: g });
      else { api.sphere(0.34, api.C.green, { parent: g, glow: 0.2 }); api.sphere(0.24, 0x16a34a, { parent: g, pos: V(0.42, 0, 0) }); }
      const s = Math.sqrt(T);
      const m = { type, g, v: V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(s), r: type === "C" ? 0.45 : 0.32, spin: V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(1.5) };
      g.quaternion.setFromEuler(new api.THREE.Euler(api.rand(0, 6), api.rand(0, 6), 0));
      mols.push(m); return m;
    };
    function reset() { mols.forEach((m) => api.root.remove(m.g)); mols = []; for (let i = 0; i < nEach; i++) { mk("A", V(api.rand(-4, 4), api.rand(-2, 2), api.rand(-2, 2))); mk("B", V(api.rand(-4, 4), api.rand(-2, 2), api.rand(-2, 2))); } chart.clear(); }
    api.readout("ea", "Activation energy", { big: true }); api.readout("c", "Collisions per second"); api.readout("e", "Successful per second"); api.readout("f", "Fraction successful"); api.readout("left", "A remaining");
    const chart = api.plot({ title: "[A] over time", series: [{ label: "A", color: "#60a5fa" }, { label: "Product", color: "#4ade80" }], span: 400, min: 0, max: 50 });
    api.slider({ label: "Temperature", min: 150, max: 900, step: 10, value: 300, unit: "K" }, (v) => (T = v / 300));
    api.slider({ label: "Starting concentration (molecules of each)", min: 6, max: 40, step: 1, value: nEach }, (v) => { nEach = v; reset(); });
    api.toggle("Add catalyst (lowers Ea)", false, (v) => (catalyst = v));
    api.button("Restart reaction", reset);
    api.caption("A reaction needs a collision with enough energy (≥ Ea) and the right orientation: the red end of A must hit B. Successful hits flash.");
    reset();
    const dirA = V();
    return {
      update(dt) {
        Ea = catalyst ? 1.0 : Ea0;
        const sub = 3, h = dt / sub;
        for (let s = 0; s < sub; s++) {
          mols.forEach((m) => {
            m.g.position.addScaledVector(m.v, h);
            const p = m.g.position;
            ["x", "y", "z"].forEach((ax) => { const b = B[ax] - m.r; if (Math.abs(p[ax]) > b) { p[ax] = Math.sign(p[ax]) * b; const sp = Math.abs(api.gauss()) * Math.sqrt(T) + 0.2; m.v[ax] = -Math.sign(p[ax]) * sp; } });
          });
          for (let i = 0; i < mols.length; i++) for (let j = i + 1; j < mols.length; j++) {
            const a = mols[i], b = mols[j]; if (a.dead || b.dead) continue;
            const d = b.g.position.clone().sub(a.g.position); const dist = d.length(); if (dist > a.r + b.r || dist < 1e-6) continue;
            const n = d.multiplyScalar(1 / dist); const vrel = a.v.clone().sub(b.v).dot(n); if (vrel <= 0) continue;
            const pair = a.type + b.type;
            if (pair === "AB" || pair === "BA") {
              collisions++;
              const A = a.type === "A" ? a : b, Bm = a.type === "A" ? b : a, nAB = a.type === "A" ? n : n.clone().negate();
              const Erel = 0.25 * vrel * vrel; dirA.set(1, 0, 0).applyQuaternion(A.g.quaternion);
              if (Erel > Ea && dirA.dot(nAB) > 0.35) {
                effective++;
                A.dead = Bm.dead = true;
                const c = mk("C", A.g.position.clone().lerp(Bm.g.position, 0.5)); c.v.copy(A.v).add(Bm.v).multiplyScalar(0.5);
                const f = api.sphere(0.3, 0xffffff, { glow: 2, opacity: 0.9, pos: c.g.position.clone() }); flashes.push({ f, t: 0 });
                continue;
              }
            }
            a.v.addScaledVector(n, -vrel); b.v.addScaledVector(n, vrel);
          }
          mols = mols.filter((m) => { if (m.dead) api.root.remove(m.g); return !m.dead; });
        }
        mols.forEach((m) => m.g.rotateOnAxis(m.spin.clone().normalize(), dt * m.spin.length()));
        flashes = flashes.filter((x) => { x.t += dt; x.f.scale.setScalar(0.3 + x.t * 3); x.f.material.opacity = Math.max(0, 0.9 - x.t * 1.8); if (x.t > 0.5) { api.root.remove(x.f); return false; } return true; });
        rateT += dt; if (rateT > 1) { cps = cps * 0.4 + (collisions / rateT) * 0.6; eps = eps * 0.4 + (effective / rateT) * 0.6; collisions = effective = 0; rateT = 0; }
        const nA = mols.filter((m) => m.type === "A").length, nC = mols.filter((m) => m.type === "C").length;
        api.set("ea", catalyst ? "Lower (catalyzed path)" : "High (uncatalyzed)"); api.set("c", cps.toFixed(1)); api.set("e", eps.toFixed(2)); api.set("f", cps ? ((eps / cps) * 100).toFixed(1) + "%" : "—"); api.set("left", `${nA} of ${nEach}`);
        chart.push([nA, nC]);
      },
    };
  });

  // ===================================================================== POTENTIAL ENERGY SURFACE
  L.register("energyLandscape", (api, P) => {
    const { V, THREE } = api;
    api.view(V(-1, 7, 12), V(0, 0.5, 0));
    let Bh = 2.0, Bt = 2.0, T = 0.35;
    const gss = (u) => Math.exp(-u * u);
    const Vx = (x) => -1.0 * gss((x + 3) / 1.1) - 2.2 * gss((x - 3) / 1.1) + Bh * gss(x / 1.0);
    const dV = (x) => (Vx(x + 1e-3) - Vx(x - 1e-3)) / 2e-3;
    const surf = (x, z) => Vx(x) + 0.12 * z * z;
    const geo = new THREE.PlaneGeometry(14, 8, 140, 80); geo.rotateX(-Math.PI / 2);
    const colors = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const surfMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide }));
    const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.05 }));
    api.root.add(surfMesh, wire);
    const cLo = new THREE.Color(0x312e81), cHi = new THREE.Color(0xf472b6), cc = new THREE.Color();
    const rebuild = () => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const y = Math.min(surf(x, z), 3.4); p.setY(i, y); cc.copy(cLo).lerp(cHi, api.clamp((y + 2.2) / 5, 0, 1)); colors.set([cc.r, cc.g, cc.b], i * 3); }
      p.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    };
    rebuild();
    const path = api.line(Array.from({ length: 141 }, (_, i) => { const x = -7 + i * 0.1; return V(x, Vx(x) + 0.03, 0); }), 0xffffff, { opacity: 0.6 });
    const balls = Array.from({ length: 14 }, (_, i) => ({ x: -3 + api.gauss() * 0.3, v: 0, z: api.gauss() * 0.5, vz: 0, m: api.sphere(0.17, api.C.cyan, { glow: 0.8 }) }));
    const lR = api.label("Reactants", V(-3, 0, 1.4)), lP = api.label("Products", V(3, 0, 1.4)), lT = api.label("Transition state", V(0, 0, -1));
    const eaArrow = api.arrow(api.C.amber, { r: 0.04 }), dhArrow = api.arrow(api.C.cyan, { r: 0.04 });
    const lEa = api.label("Ea", V(), { cls: "am" }), lDh = api.label("ΔH", V(), { cls: "cy" });
    api.readout("ea", "Activation energy (Ea)", { big: true }); api.readout("dh", "ΔH"); api.readout("pr", "Molecules that reached products");
    api.slider({ label: "Temperature", min: 100, max: 1000, step: 10, value: T * 860, unit: "K" }, (v) => (T = v / 860));
    api.toggle("Add catalyst", !!P.catalyst, (v) => (Bt = v ? 0.7 : 2.0));
    if (P.catalyst) Bt = 0.7;
    api.button("Reset molecules", () => balls.forEach((b) => { b.x = -3 + api.gauss() * 0.3; b.v = 0; }));
    api.caption("Each ball is one molecule jostled by thermal energy. It must climb over the pass (Ea) to become product. The catalyst lowers the pass.");
    const chart = api.plot({ title: "% converted to products", series: [{ label: "Products", color: "#5eead4" }], span: 400, min: 0, max: 100 });
    const gam = 1.2;
    return {
      update(dt) {
        if (Math.abs(Bh - Bt) > 0.002) { Bh += (Bt - Bh) * (1 - Math.exp(-dt * 3)); rebuild(); path.setPoints(Array.from({ length: 141 }, (_, i) => { const x = -7 + i * 0.1; return V(x, Vx(x) + 0.03, 0); })); }
        const sub = 6, h = dt / sub;
        balls.forEach((b) => {
          for (let s = 0; s < sub; s++) {
            b.v += (-dV(b.x) - gam * b.v) * h + Math.sqrt(2 * gam * T * h) * api.gauss();
            b.x = api.clamp(b.x + b.v * h, -6.5, 6.5);
            b.vz += (-0.24 * b.z - gam * b.vz) * h + Math.sqrt(2 * gam * T * h) * api.gauss() * 0.5; b.z = api.clamp(b.z + b.vz * h, -3.5, 3.5);
          }
          b.m.position.set(b.x, surf(b.x, b.z) + 0.17, b.z);
          const prod = b.x > 0; b.m.material.color.set(prod ? api.C.green : api.C.cyan); b.m.material.emissive.set(prod ? api.C.green : api.C.cyan);
        });
        const xr = -3, xp = 3, Er = Vx(xr), Ep = Vx(xp), Et = Vx(0);
        eaArrow.set(V(-0.6, Er, 0.8), V(0, Et - Er, 0)); lEa.target = V(-1.1, (Er + Et) / 2, 0.8);
        dhArrow.set(V(4.6, Er, 0), V(0, Ep - Er, 0)); lDh.target = V(5.1, (Er + Ep) / 2, 0);
        lR.target = V(-3, Er + 0.6, 1.2); lP.target = V(3, Ep + 0.6, 1.2); lT.target = V(0, Et + 0.5, 0);
        api.set("ea", `${((Et - Er) * 40).toFixed(0)} kJ/mol`); api.set("dh", `${((Ep - Er) * 40).toFixed(0)} kJ/mol (exothermic)`);
        const n = balls.filter((b) => b.x > 0).length; api.set("pr", `${n} of ${balls.length}`); chart.push([(n / balls.length) * 100]);
      },
    };
  });

  // ===================================================================== HESS'S LAW (enthalpy as altitude)
  L.register("hess", (api) => {
    const { V, THREE } = api;
    api.view(V(-8, 8, 12), V(0, 1.2, 0));
    const S = 0.008;
    const A = { p: V(-5, 0, -2), H: 0, name: "C(s) + O₂(g)" }, Bp = { p: V(0, 0, 3), H: -110.5, name: "CO(g) + ½O₂(g)" }, Cp = { p: V(5, 0, -1), H: -393.5, name: "CO₂(g)" };
    const pts = [A, Bp, Cp]; pts.forEach((q) => (q.p.y = 3.4 + q.H * S));
    // terrain: smooth interpolation of the three altitudes + gentle hills
    const geo = new THREE.PlaneGeometry(16, 12, 120, 90); geo.rotateX(-Math.PI / 2);
    const hAt = (x, z) => { let w = 0, s = 0; pts.forEach((q) => { const d2 = (x - q.p.x) ** 2 + (z - q.p.z) ** 2 + 0.6; const k = 1 / (d2 * d2); w += k; s += k * q.p.y; }); return s / w + 0.35 * Math.sin(x * 0.7) * Math.cos(z * 0.6) - 0.2; };
    const pos = geo.attributes.position; const cols = new Float32Array(pos.count * 3); const cc = new THREE.Color(), c0 = new THREE.Color(0x1e1b4b), c1 = new THREE.Color(0x5eead4);
    for (let i = 0; i < pos.count; i++) { const y = hAt(pos.getX(i), pos.getZ(i)); pos.setY(i, y); cc.copy(c0).lerp(c1, api.clamp(y / 4, 0, 1)); cols.set([cc.r, cc.g, cc.b], i * 3); }
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    api.root.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true })));
    pts.forEach((q, i) => { api.cyl(0.04, 1.2, 0xffffff, { pos: q.p.clone().add(V(0, 0.6, 0)) }); api.box(0.5, 0.3, 0.02, [api.C.violet, api.C.amber, api.C.cyan][i], { pos: q.p.clone().add(V(0.26, 1.05, 0)), glow: 0.5 }); api.label(`<b>${"ABC"[i]}</b> ${q.name}<br><span class="muted">H = ${q.H} kJ</span>`, q.p.clone().add(V(0, 1.7, 0)), { cls: "sm" }); });
    const route = (list) => { const curve = []; for (let k = 0; k < list.length - 1; k++) for (let i = 0; i <= 40; i++) { const p = list[k].p.clone().lerp(list[k + 1].p, i / 40); p.y = hAt(p.x, p.z) + 0.12; curve.push(p); } return curve; };
    const r1 = route([A, Bp, Cp]), r2 = route([A, Cp]);
    api.line(r1, api.C.violet, { opacity: 0.9 }); api.line(r2, api.C.amber, { opacity: 0.9 });
    const h1 = api.sphere(0.22, api.C.violet, { glow: 0.8 }), h2 = api.sphere(0.22, api.C.amber, { glow: 0.8 });
    const t1 = api.trail(120, api.C.violet), t2 = api.trail(120, api.C.amber);
    api.readout("p1", "Two-step route (via CO)", { color: "#a78bfa" }); api.readout("p2", "Direct route", { color: "#fbbf24" }); api.readout("eq", "Hess's law", { big: true });
    api.set("eq", "−110.5 + (−283.0) = −393.5 kJ");
    api.caption("Enthalpy works like altitude. Both hikers start at C + O₂ and end at CO₂, so they drop the same total height no matter which path they take.");
    const at = (curve, f) => curve[Math.min(curve.length - 1, Math.floor(f * (curve.length - 1)))];
    const Hof = (p) => ((p.y - 3.4) / S);
    return {
      update(dt, t) {
        const f = api.clamp(((t % 9) - 0.5) / 7, 0, 1);
        if (f === 0) { t1.clear(); t2.clear(); }
        const p1 = at(r1, f), p2 = at(r2, f); h1.position.copy(p1).add(V(0, 0.15, 0)); h2.position.copy(p2).add(V(0, 0.15, 0)); t1.push(h1.position); t2.push(h2.position);
        const H1 = f < 1 ? (f < 0.5 ? api.lerp(0, -110.5, f * 2) : api.lerp(-110.5, -393.5, (f - 0.5) * 2)) : -393.5;
        api.set("p1", `ΔH so far: ${H1.toFixed(1)} kJ`); api.set("p2", `ΔH so far: ${(f * -393.5).toFixed(1)} kJ`);
      },
    };
  });

  // ===================================================================== CALORIMETRY
  L.register("calorimeter", (api, P) => {
    const { V } = api;
    if (P.mode === "compare") return heatCompare(api, P);
    api.view(V(0, 3, 10), V(0, 0.4, 0));
    api.cyl(1.9, 3.4, 0xf8fafc, { r2: 1.6, open: true, rough: 0.9, side: "double" });
    api.cyl(2.1, 0.12, 0xe2e8f0, { pos: V(0, 1.76, 0), rough: 0.9, opacity: 0.85 });
    const water = api.cyl(1.72, 2.6, 0x38bdf8, { r2: 1.62, opacity: 0.22, pos: V(0, -0.3, 0), depthWrite: false });
    const tube = api.cyl(0.11, 4.6, 0xffffff, { opacity: 0.3, pos: V(0.8, 1.2, 0.3) });
    const bulb = api.sphere(0.18, 0xef4444, { pos: V(0.8, -1.1, 0.3), glow: 0.4 });
    const col = api.cyl(0.05, 1, 0xef4444, { pos: V(0.8, 0, 0.3), glow: 0.4 });
    const read = api.label("", V(1.4, 3, 0.3), { cls: "lg" });
    const parts = Array.from({ length: 60 }, () => ({ m: api.sphere(0.07, 0x7dd3fc, { lo: true, pos: V(api.rand(-1.4, 1.4), api.rand(-1.5, 0.8), api.rand(-1.4, 1.4)) }), v: V() }));
    const RX = { exo: { name: "CaCl₂", M: 110.98, dH: -81.3 }, endo: { name: "NH₄NO₃", M: 80.04, dH: 25.7 } };
    let kind = P.kind || "exo", Tc = 22, Tfinal = 22, pellets = [];
    api.readout("rx", "Dissolving", { big: true }); api.readout("T", "Water temperature"); api.readout("q", "q = m·c·ΔT"); api.readout("dh", "ΔH per mole");
    api.choice("Solid to dissolve in 100 g water", [{ value: "exo", label: "CaCl₂ (heat pack)" }, { value: "endo", label: "NH₄NO₃ (cold pack)" }], kind, (v) => { kind = v; Tc = Tfinal = 22; });
    api.button("Add 5.0 g", () => {
      const r = RX[kind]; const mol = 5 / r.M; const q = -mol * r.dH * 1000; Tfinal += q / (100 * 4.184);
      for (let i = 0; i < 8; i++) pellets.push({ m: api.sphere(0.12, 0xffffff, { pos: V(api.rand(-0.6, 0.6), 2.2 + i * 0.15, api.rand(-0.6, 0.6)) }), v: 0, life: 1 });
    }, { primary: true });
    api.button("Reset", () => { Tc = Tfinal = 22; });
    api.caption("The water is the surroundings. If it warms up, the reaction released heat (exothermic). If it cools, the reaction absorbed heat (endothermic).");
    return {
      update(dt, t) {
        Tc += (Tfinal - Tc) * (1 - Math.exp(-dt * 0.8));
        const f = api.clamp((Tc - 0) / 50, 0, 1), h = 0.3 + f * 3.6;
        col.scale.y = h; col.position.y = -1.1 + h / 2;
        read.set(`${Tc.toFixed(1)} °C`);
        const sp = 0.6 + (Tc - 10) * 0.05;
        parts.forEach((p) => { p.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 6 * sp)).multiplyScalar(0.92); p.m.position.addScaledVector(p.v, dt); const q = p.m.position; const r = Math.hypot(q.x, q.z); if (r > 1.4) { q.x *= 1.4 / r; q.z *= 1.4 / r; } q.y = api.clamp(q.y, -1.5, 0.8); });
        pellets = pellets.filter((p) => { if (p.m.position.y > 0.9) { p.v -= 9 * dt; p.m.position.y += p.v * dt; } else { p.life -= dt * 0.5; p.m.scale.setScalar(0.12 * Math.max(p.life, 0)); p.m.position.y -= dt * 0.4; } if (p.life <= 0) { api.root.remove(p.m); return false; } return true; });
        const dT = Tc - 22, q = 100 * 4.184 * dT;
        api.set("rx", RX[kind].name + (RX[kind].dH < 0 ? " · exothermic" : " · endothermic"));
        api.set("T", `${Tc.toFixed(1)} °C (ΔT ${dT >= 0 ? "+" : ""}${dT.toFixed(1)} °C)`);
        api.set("q", `${(q / 1000).toFixed(2)} kJ ${q >= 0 ? "absorbed by water" : "released by water"}`);
        api.set("dh", `${RX[kind].dH > 0 ? "+" : ""}${RX[kind].dH} kJ/mol`);
        water.material.color.setHSL(api.clamp(0.58 - dT * 0.012, 0, 0.7), 0.8, 0.6);
      },
    };
  });

  function heatCompare(api) {
    const { V } = api;
    api.view(V(0, 3.5, 11), V(0, 0.3, 0));
    const mk = (x, name, c, color) => {
      api.box(2.6, 0.3, 2.6, 0x1f2937, { pos: V(x, -1.5, 0), metal: 0.5 });
      const coil = api.cyl(1.0, 0.05, 0xef4444, { pos: V(x, -1.33, 0), glow: 0.2 });
      const body = name === "Water" ? api.cyl(0.9, 1.6, 0x38bdf8, { pos: V(x, -0.5, 0), opacity: 0.45 }) : api.box(1.4, 1.4, 1.4, 0x9ca3af, { pos: V(x, -0.6, 0), metal: 0.8, rough: 0.35 });
      if (name === "Water") api.cyl(1.0, 2.0, 0xffffff, { pos: V(x, -0.3, 0), open: true, opacity: 0.15, side: "double" });
      api.label(`<b>${name}</b><br><span class="muted">c = ${c} J/g·°C</span>`, V(x, 1.4, 0));
      const tl = api.label("", V(x, -2.3, 0), { cls: "lg" });
      return { c, T: 20, body, coil, tl, color };
    };
    const items = [mk(-2.5, "Water", 4.184, "#38bdf8"), mk(2.5, "Iron", 0.449, "#9ca3af")];
    const P0 = 50, m = 100;
    let heating = true;
    api.readout("p", "Each hot plate", { big: true }); api.readout("w", "Water"); api.readout("i", "Iron");
    api.set("p", "50 W into 100 g (time sped up 10×)");
    const chart = api.plot({ title: "Temperature (°C)", series: [{ label: "Water", color: "#38bdf8" }, { label: "Iron", color: "#cbd5e1" }], span: 360, min: 15, max: 120 });
    api.toggle("Heaters on", true, (v) => (heating = v));
    api.button("Reset", () => { items.forEach((it) => (it.T = 20)); chart.clear(); });
    api.caption("Same energy in, very different temperature rise. Iron's specific heat is about 9× smaller, so it heats about 9× faster.");
    return {
      update(dt) {
        items.forEach((it) => {
          if (heating && it.T < 115) it.T += (P0 * dt * 10) / (m * it.c);
          it.tl.set(`${it.T.toFixed(1)} °C`);
          it.coil.material.emissiveIntensity = heating ? 0.8 : 0.1;
          if (it.c < 1) { it.body.material.emissive.set(0xff4500); it.body.material.emissiveIntensity = api.clamp((it.T - 60) / 200, 0, 0.3); }
        });
        api.set("w", `${items[0].T.toFixed(1)} °C · rises ${((P0 * 10) / (m * 4.184)).toFixed(2)} °C/s`); api.set("i", `${items[1].T.toFixed(1)} °C · rises ${((P0 * 10) / (m * 0.449)).toFixed(2)} °C/s`);
        chart.push(items.map((it) => it.T));
      },
    };
  }

  // ===================================================================== EQUILIBRIUM 2NO2 ⇌ N2O4
  L.register("equilibrium", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "basic";
    api.view(V(0, 2.5, 12));
    let Rf = 2.8, Rt = 2.8, TC = 25;
    const bulb = api.sphere(3.0, 0xbfdbfe, { opacity: 0.1, side: "double", depthWrite: false });
    api.cyl(0.6, 1.8, 0xbfdbfe, { pos: V(0, 3.6, 0), opacity: 0.12, open: true, side: "double" });
    const gas = api.sphere(2.95, 0x92400e, { opacity: 0.1, depthWrite: false });
    const NO2 = () => { const g = api.group(); api.sphere(0.22, api.C.N, { parent: g }); const a = 67 * (Math.PI / 180); [-1, 1].forEach((s) => api.sphere(0.2, api.C.O, { parent: g, pos: V(Math.sin(a) * 0.36 * s, Math.cos(a) * 0.36, 0) })); return g; };
    let mol = [];
    const addNO2 = (pos) => { const g = NO2(); g.position.copy(pos || V(api.gauss(), api.gauss(), api.gauss()).normalize().multiplyScalar(api.rand(0, Rf - 0.4))); mol.push({ g, type: 1, v: V(api.gauss(), api.gauss(), api.gauss()), w: V(api.gauss(), api.gauss(), api.gauss()) }); };
    const dimer = (a, b) => {
      const g = api.group(); const A = NO2(), B = NO2(); g.add(A, B); A.position.set(0, -0.32, 0); A.rotation.z = Math.PI; B.position.set(0, 0.32, 0);
      g.position.copy(a.g.position).lerp(b.g.position, 0.5);
      api.root.remove(a.g); api.root.remove(b.g); api.root.add(g);
      mol.push({ g, type: 2, v: a.v.clone().add(b.v).multiplyScalar(0.5), w: V(api.gauss(), api.gauss(), api.gauss()) });
    };
    const split = (d) => { const p = d.g.position.clone(); api.root.remove(d.g); d.dead = true; addNO2(p.clone().add(V(0.3, 0, 0))); addNO2(p.clone().add(V(-0.3, 0, 0))); mol[mol.length - 1].v.add(V(-1, 0, 0)); mol[mol.length - 2].v.add(V(1, 0, 0)); };
    for (let i = 0; i < (mode === "basic" ? 40 : 30); i++) addNO2();
    api.readout("eq", "Reaction", { big: true }); api.readout("n", "NO₂ (brown) · N₂O₄ (colorless)"); api.readout("q", "Q = [N₂O₄] / [NO₂]²"); api.readout("T", "Conditions");
    api.set("eq", "2NO₂(g) ⇌ N₂O₄(g) + heat");
    const chart = api.plot({ title: "Molecules over time", series: [{ label: "NO₂", color: "#f59e0b" }, { label: "N₂O₄", color: "#a78bfa" }], span: 400, min: 0, max: 45 });
    api.slider({ label: "Temperature", min: 0, max: 100, step: 1, value: TC, unit: "°C" }, (v) => (TC = v));
    if (mode !== "basic") {
      api.button("Inject 8 NO₂", () => { for (let i = 0; i < 8; i++) addNO2(V(api.rand(-0.3, 0.3), Rf - 0.5, api.rand(-0.3, 0.3))); });
      api.toggle("Compress the flask (½ volume)", false, (v) => (Rt = v ? 2.2 : 2.8));
    }
    api.caption(mode === "basic" ? "We start with only brown NO₂. Pairs combine into N₂O₄ while N₂O₄ keeps splitting apart. Watch both counts level off: that's dynamic equilibrium." : "Stress the system and watch the color: hotter → more brown NO₂ (the endothermic direction). Compressing → fewer gas molecules (N₂O₄).");
    const kr298 = 0.06, dH = 57200 / 8.314;
    let qAvg = 0;
    return {
      update(dt) {
        Rf += (Rt - Rf) * (1 - Math.exp(-dt * 2)); bulb.scale.setScalar(Rf + 0.2); gas.scale.setScalar(Rf + 0.15);
        const TK = TC + 273.15, speed = Math.sqrt(TK / 298) * 1.4, kr = kr298 * Math.exp(dH * (1 / 298 - 1 / TK));
        mol.forEach((m) => {
          m.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 3)); m.v.setLength(speed * (m.type === 2 ? 0.7 : 1));
          m.g.position.addScaledVector(m.v, dt);
          const r = m.g.position.length(); if (r > Rf - 0.35) { m.g.position.multiplyScalar((Rf - 0.35) / r); m.v.reflect(m.g.position.clone().normalize()); }
          m.g.rotateOnAxis(m.w.clone().normalize(), dt * 2);
        });
        const mons = mol.filter((m) => m.type === 1 && !m.dead);
        for (let i = 0; i < mons.length; i++) for (let j = i + 1; j < mons.length; j++) {
          const a = mons[i], b = mons[j]; if (a.dead || b.dead) continue;
          if (a.g.position.distanceTo(b.g.position) < 0.5 && Math.random() < 0.5) { a.dead = b.dead = true; dimer(a, b); }
        }
        mol.filter((m) => m.type === 2 && !m.dead).forEach((d) => { if (Math.random() < kr * dt) split(d); });
        mol = mol.filter((m) => !m.dead);
        const n1 = mol.filter((m) => m.type === 1).length, n2 = mol.filter((m) => m.type === 2).length;
        gas.material.opacity = 0.03 + (n1 / ((Rf / 2.8) ** 3 * 40)) * 0.32;
        const vol = (Rf / 2.8) ** 3; const Q = n1 ? (n2 / vol) / ((n1 / vol) ** 2) : 0; qAvg = qAvg ? qAvg * 0.98 + Q * 0.02 : Q;
        api.set("n", `${n1} · ${n2}`); api.set("q", `${(Q * 10).toFixed(2)} (running avg ${(qAvg * 10).toFixed(2)})`);
        api.set("T", `${TC} °C · ${Rf < 2.5 ? "compressed" : "full volume"}`);
        chart.push([n1, n2]);
      },
    };
  });

  // ===================================================================== TITRATION · BUFFER
  const indicator = (pH) => { // phenolphthalein: colorless below 8.2, pink by 10
    const k = api_clamp((pH - 8.2) / 1.8, 0, 1); return k; };
  function api_clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  const universal = (pH, THREE) => new THREE.Color().setHSL(api_clamp((pH / 14) * 0.78, 0, 0.78), 0.85, 0.5);

  L.register("titration", (api, P) => {
    if (P.mode === "buffer") return buffer(api, P);
    const { V, THREE } = api;
    api.view(V(0, 2.8, 12), V(0, 1.2, 0));
    // flask (Erlenmeyer) via lathe
    const prof = [[0.01, 0], [1.6, 0], [1.65, 0.1], [0.55, 2.3], [0.5, 3.1], [0.58, 3.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const flask = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), api.glass(0xe0f2fe, 0.16)); flask.position.y = -2.2; api.root.add(flask);
    const liqGeo = (h) => new THREE.LatheGeometry([[0.01, 0], [1.55, 0], [1.58, 0.08], [1.58 - (h / 2.3) * 1.03, h], [0.01, h]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const liquid = new THREE.Mesh(liqGeo(0.8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.35, roughness: 0.1 })); liquid.position.y = -2.18; api.root.add(liquid);
    const bar = api.cyl(0.07, 0.6, 0xffffff, { pos: V(0, -2.1, 0) }); bar.rotation.z = Math.PI / 2;
    // burette
    api.cyl(0.24, 6, 0xffffff, { pos: V(0, 5.2, 0), opacity: 0.2, side: "double", depthWrite: false });
    const bLiq = api.cyl(0.2, 1, 0x93c5fd, { pos: V(0, 5, 0), opacity: 0.5 });
    for (let i = 0; i <= 10; i++) api.box(0.18, 0.015, 0.02, 0xffffff, { pos: V(0.25, 8 - i * 0.55, 0) });
    const cock = api.box(0.5, 0.14, 0.14, 0x475569, { pos: V(0, 2.1, 0) });
    api.cyl(0.04, 0.5, 0xffffff, { r2: 0.015, pos: V(0, 1.75, 0), opacity: 0.5 });
    api.label("0.100 M NaOH", V(0.9, 7.6, 0), { cls: "sm" });
    const flaskLbl = api.label("", V(2.3, -1.2, 0), { cls: "sm" });
    let acid = P.acid || "strong", Vb = 0, open = false, rate = 6, drops = [], splashes = [], dropT = 0, lastPlot = -1;
    const Va = 25, Ca = 0.1, Cb = 0.1, Ka = 1.8e-5;
    const pHof = (vb) => {
      const na = Va * Ca, nb = vb * Cb, Vt = Va + vb;
      if (acid === "strong") { if (Math.abs(na - nb) < 1e-9) return 7; if (nb < na) return -Math.log10((na - nb) / Vt); return 14 + Math.log10((nb - na) / Vt); }
      if (nb === 0) { const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * Ca)) / 2; return -Math.log10(x); }
      if (nb < na) { const ph = -Math.log10(Ka) + Math.log10(nb / (na - nb)); return Math.max(ph, pHof(0)); }
      if (Math.abs(nb - na) < 1e-9) { const Kb = 1e-14 / Ka, A = na / Vt; return 14 + Math.log10(Math.sqrt(Kb * A)); }
      const Kb = 1e-14 / Ka; const ex = (nb - na) / Vt; const hyd = Math.sqrt(Kb * (na / Vt)); return 14 + Math.log10(ex + hyd * 0.0);
    };
    api.readout("a", "Flask", { big: true }); api.readout("v", "NaOH added"); api.readout("ph", "pH"); api.readout("eqp", "Equivalence point");
    const chart = api.plot({ title: "Titration curve: pH vs mL NaOH (0–50 mL)", series: [{ label: "pH", color: "#f472b6" }], span: 500, min: 0, max: 14, refLine: 7 });
    api.choice("Acid in flask (25.0 mL, 0.100 M)", [{ value: "strong", label: "HCl (strong)" }, { value: "weak", label: "CH₃COOH (weak)" }], acid, (v) => { acid = v; reset(); });
    const playBtn = api.button("Open stopcock", (b) => { open = !open; b.textContent = open ? "Close stopcock" : "Open stopcock"; }, { primary: true });
    api.button("+1 mL", () => addVol(1)); api.button("Reset", () => reset());
    api.slider({ label: "Drip rate", min: 1, max: 20, step: 1, value: rate, unit: "drops/s" }, (v) => (rate = v));
    function reset() { Vb = 0; lastPlot = -1; chart.clear(); open = false; playBtn.textContent = "Open stopcock"; }
    function addVol(v) { Vb = Math.min(50, Vb + v); while (lastPlot < Math.floor(Vb * 10)) { lastPlot++; chart.push([pHof(lastPlot / 10)]); } }
    api.caption("Phenolphthalein indicator: colorless in acid, pink once pH passes about 8.2. The pH jumps sharply at the equivalence point.");
    return {
      update(dt, t) {
        if (open && Vb < 50) { dropT += dt * rate; while (dropT > 1) { dropT--; drops.push({ m: api.sphere(0.06, 0x93c5fd, { pos: V(0, 1.45, 0), opacity: 0.8 }), v: 0 }); } }
        const surface = -2.18 + 0.8 + (Vb / 50) * 0.7;
        drops = drops.filter((d) => { d.v -= 9.8 * dt; d.m.position.y += d.v * dt; if (d.m.position.y < surface) { api.root.remove(d.m); addVol(0.05); const s = api.cyl(0.1, 0.01, 0xffffff, { pos: V(0, surface, 0), opacity: 0.6 }); splashes.push({ s, t: 0 }); return false; } return true; });
        splashes = splashes.filter((s) => { s.t += dt; s.s.scale.set(1 + s.t * 8, 1, 1 + s.t * 8); s.s.material.opacity = 0.6 - s.t * 2; if (s.t > 0.3) { api.root.remove(s.s); return false; } return true; });
        const pH = pHof(Vb), k = indicator(pH);
        liquid.geometry.dispose(); liquid.geometry = liqGeo(0.8 + (Vb / 50) * 0.7);
        liquid.material.color.setRGB(api.lerp(0.88, 0.93, k), api.lerp(0.91, 0.28, k), api.lerp(0.94, 0.6, k)); liquid.material.opacity = 0.3 + k * 0.35;
        liquid.rotation.y = t * 2; bar.rotation.y = t * 12;
        const left = 50 - Vb; bLiq.scale.y = Math.max(left / 50 * 5.4, 0.01); bLiq.position.y = 2.3 + bLiq.scale.y / 2;
        cock.rotation.x = open ? Math.PI / 2 : 0;
        api.set("a", acid === "strong" ? "25.0 mL of 0.100 M HCl" : "25.0 mL of 0.100 M CH₃COOH"); api.set("v", Vb.toFixed(2) + " mL"); api.set("ph", pH.toFixed(2));
        api.set("eqp", acid === "strong" ? "25.0 mL · pH 7.00" : "25.0 mL · pH 8.72 (basic: A⁻ hydrolyzes)");
        flaskLbl.set(k > 0.5 ? "pink: past equivalence" : Vb > 12 && Vb < 25 && acid === "weak" ? "buffer region" : "");
        if (Vb >= 50 && open) { open = false; playBtn.textContent = "Open stopcock"; }
      },
    };
  });

  function buffer(api) {
    const { V, THREE } = api;
    api.view(V(0, 3, 12), V(0, 0, 0));
    const mk = (x, name) => {
      api.cyl(1.8, 3, 0xffffff, { pos: V(x, -0.5, 0), open: true, opacity: 0.14, side: "double" });
      const liq = api.cyl(1.72, 2.2, 0x4ade80, { pos: V(x, -0.9, 0), opacity: 0.5 });
      api.cyl(0.08, 3.2, 0x1f2937, { pos: V(x + 0.9, 0.3, 0.4), metal: 0.6 });
      const scr = api.label("", V(x + 0.9, 2.5, 0.4), { cls: "lg meter" });
      api.label(name, V(x, -2.5, 0), { cls: "sm" });
      return { liq, scr, x, drops: [] };
    };
    const W = mk(-2.6, "<b>100 mL pure water</b>"), Bf = mk(2.6, "<b>100 mL buffer</b><br><span class='muted'>0.10 M CH₃COOH + 0.10 M CH₃COO⁻</span>");
    let acidAdded = 0; // mmol of strong acid (negative = base)
    const pHw = () => { const n = acidAdded; const Vt = 100 + Math.abs(n); if (Math.abs(n) < 1e-9) return 7; return n > 0 ? -Math.log10(n / Vt) : 14 + Math.log10(-n / Vt); };
    const pHb = () => { const HA = 10 + acidAdded, A = 10 - acidAdded; if (A <= 0) return -Math.log10((-A) / (100 + Math.abs(acidAdded)) + 1e-7); if (HA <= 0) return 14 + Math.log10(-HA / 100); return 4.74 + Math.log10(A / HA); };
    api.readout("w", "Water pH", { big: true }); api.readout("b", "Buffer pH", { big: true }); api.readout("n", "Total added");
    const drop = (b, color) => { const d = api.sphere(0.12, color, { pos: V(b.x, 2.6, 0), glow: 0.4 }); b.drops.push({ d, v: 0 }); };
    api.button("Add 1.0 mL of 1.0 M HCl", () => { acidAdded += 1; drop(W, 0xf87171); drop(Bf, 0xf87171); }, { primary: true });
    api.button("Add 1.0 mL of 1.0 M NaOH", () => { acidAdded -= 1; drop(W, 0x60a5fa); drop(Bf, 0x60a5fa); });
    api.button("Reset", () => (acidAdded = 0));
    api.caption("The weak acid in the buffer soaks up added OH⁻, and its conjugate base soaks up added H⁺, so the buffer's pH barely moves. Liquid color is universal indicator.");
    return {
      update(dt) {
        [W, Bf].forEach((b) => (b.drops = b.drops.filter((x) => { x.v -= 9.8 * dt; x.d.position.y += x.v * dt; if (x.d.position.y < 0.2) { api.root.remove(x.d); return false; } return true; })));
        const a = pHw(), b = pHb();
        W.liq.material.color.copy(universal(a, THREE)); Bf.liq.material.color.copy(universal(b, THREE));
        W.scr.set(`pH ${a.toFixed(2)}`); Bf.scr.set(`pH ${b.toFixed(2)}`);
        api.set("w", a.toFixed(2)); api.set("b", b.toFixed(2)); api.set("n", acidAdded === 0 ? "nothing yet" : acidAdded > 0 ? `${acidAdded} mmol H⁺` : `${-acidAdded} mmol OH⁻`);
      },
    };
  }

  // ===================================================================== ICE MELTING (ΔG = ΔH − TΔS)
  L.register("iceMelt", (api) => {
    const { V, THREE } = api;
    api.view(V(0, 4, 10), V(0, 0, 0));
    api.cyl(3, 0.2, 0x334155, { pos: V(-1.5, -1.1, 0), metal: 0.4 });
    const ice = api.box(1.8, 1.8, 1.8, 0xdbeafe, { opacity: 0.75, rough: 0.05, metal: 0.1, pos: V(-1.5, -0.1, 0) });
    const puddle = api.cyl(1, 0.06, 0x60a5fa, { opacity: 0.6, pos: V(-1.5, -0.98, 0) });
    // molecular inset
    const inset = api.group(); inset.position.set(3.4, 0.3, 0);
    api.edges(2.6, 2.6, 2.6, 0xffffff, { parent: inset, opacity: 0.2 });
    api.label("Molecular view", V(3.4, 2, 0), { cls: "sm" });
    const ws = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) { const g = molecule(api, WATER, { parent: inset, scale: 1.3 }); const home = V((i - 1) * 0.8, (j - 1) * 0.8, (k - 0.5) * 0.8 + (j % 2) * 0.2); g.position.copy(home); ws.push({ g, home, free: V(api.rand(-1, 1), api.rand(-1, 1), api.rand(-1, 1)), v: V() }); }
    let TC = -10, solid = 1;
    const dH = 6.01, dS = 22.0;
    api.readout("T", "Temperature", { big: true }); api.readout("dh", "ΔH (melting)"); api.readout("tds", "TΔS"); api.readout("dg", "ΔG = ΔH − TΔS"); api.readout("v", "Verdict");
    api.slider({ label: "Temperature", min: -20, max: 20, step: 1, value: TC, unit: "°C" }, (v) => (TC = v));
    api.caption("Melting absorbs energy (ΔH > 0) but increases disorder (ΔS > 0). Above 0 °C, the TΔS term wins and ΔG turns negative.");
    return {
      update(dt, t) {
        const TK = TC + 273.15, dG = dH - (TK * dS) / 1000;
        solid = api.clamp(solid + dG * dt * 0.25, 0, 1);
        ice.scale.setScalar(Math.max(Math.cbrt(solid), 0.001)); ice.position.y = -0.98 + 0.9 * Math.cbrt(solid); ice.visible = solid > 0.01;
        puddle.scale.set(0.4 + (1 - solid) * 1.8, 1, 0.4 + (1 - solid) * 1.8); puddle.visible = solid < 0.99;
        ws.forEach((w, i) => {
          if (solid > 0.5) { w.g.position.lerp(w.home.clone().add(V(Math.sin(t * 13 + i) * 0.02, Math.cos(t * 11 + i) * 0.02, 0)), 0.1); w.g.rotation.set(0, (i % 2) * Math.PI, 0); }
          else { w.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 4)).multiplyScalar(0.95); w.g.position.addScaledVector(w.v, dt); ["x", "y", "z"].forEach((a) => { if (Math.abs(w.g.position[a]) > 1.1) { w.g.position[a] = Math.sign(w.g.position[a]) * 1.1; w.v[a] *= -1; } }); w.g.rotation.x += dt * 2; w.g.rotation.y += dt; }
        });
        api.set("T", `${TC} °C = ${TK.toFixed(0)} K`); api.set("dh", `+${dH} kJ/mol`); api.set("tds", `${((TK * dS) / 1000).toFixed(2)} kJ/mol`);
        api.set("dg", `${dG > 0 ? "+" : ""}${dG.toFixed(2)} kJ/mol`);
        api.set("v", Math.abs(dG) < 0.03 ? "Equilibrium: melting = freezing" : dG < 0 ? "ΔG < 0 → ice melts" : "ΔG > 0 → water freezes");
      },
    };
  });

  // ===================================================================== ELECTROCHEMISTRY
  L.register("electrochem", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "galvanic";
    if (mode === "electrolysis") return electrolysis(api);
    api.view(V(0, 3.5, 13), V(0, 0.5, 0));
    const beaker = (x, color, op) => { api.cyl(1.7, 3.2, 0xffffff, { pos: V(x, -0.6, 0), open: true, opacity: 0.12, side: "double" }); return api.cyl(1.62, 2.4, color, { pos: V(x, -1, 0), opacity: op }); };
    const single = mode === "direct";
    const xL = single ? 0 : -3.2, xR = 3.2;
    const solL = single ? null : beaker(xL, 0xe2e8f0, 0.15);
    const solR = beaker(single ? 0 : xR, 0x2563eb, 0.45);
    const zn = api.box(0.4, 3, 1, 0x9ca3af, { pos: V(single ? -0.4 : xL, -0.3, 0), metal: 0.85, rough: 0.35 });
    const cu = single ? null : api.box(0.4, 3, 1, 0xd97736, { pos: V(xR, -0.3, 0), metal: 0.85, rough: 0.3 });
    let curve = null, electrons = [];
    if (!single) {
      curve = new THREE.CatmullRomCurve3([V(xL, 1.2, 0), V(xL, 3.0, 0), V(-1, 3.4, 0), V(1, 3.4, 0), V(xR, 3.0, 0), V(xR, 1.2, 0)]);
      api.root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.05, 8), api.mat(0xd97706, { metal: 0.7 })));
      api.box(1.2, 0.8, 0.3, 0x111827, { pos: V(0, 3.4, 0) });
      api.label("1.10 V", V(0, 3.45, 0.2), { cls: "meter" });
      const bridge = new THREE.CatmullRomCurve3([V(-1.6, -0.6, 0), V(-1.6, 1.4, 0), V(1.6, 1.4, 0), V(1.6, -0.6, 0)]);
      api.root.add(new THREE.Mesh(new THREE.TubeGeometry(bridge, 60, 0.32, 16), api.mat(0xffffff, { opacity: 0.18, depthWrite: false })));
      api.label("Salt bridge (KNO₃)", V(0, 2.0, 0), { cls: "sm" });
      electrons = Array.from({ length: 22 }, (_, i) => ({ u: i / 22, m: api.sphere(0.07, api.C.e, { glow: 1.5 }) }));
      api.label("<b>Anode (−)</b><br>Zn → Zn²⁺ + 2e⁻<br><span class='muted'>oxidation</span>", V(xL, -2.9, 0), { cls: "sm" });
      api.label("<b>Cathode (+)</b><br>Cu²⁺ + 2e⁻ → Cu<br><span class='muted'>reduction</span>", V(xR, -2.9, 0), { cls: "sm" });
      api.label("e⁻ →", V(-1.6, 3.9, 0), { cls: "cy" });
    } else {
      api.label("Zn strip in CuSO₄(aq)", V(0, 2.2, 0), { cls: "sm" });
    }
    const ionsR = Array.from({ length: 26 }, () => ({ m: api.sphere(0.13, 0x3b82f6, { glow: 0.3 }), v: V(), on: true }));
    const xr = single ? 0 : xR;
    ionsR.forEach((i) => i.m.position.set(xr + api.rand(-1.3, 1.3), api.rand(-2, 0.1), api.rand(-1.2, 1.2)));
    const ionsL = [], deposits = [], bridgeIons = [];
    if (!single) for (let i = 0; i < 8; i++) { const an = i % 2 === 0; bridgeIons.push({ m: api.sphere(0.08, an ? 0xf472b6 : 0xa78bfa, { glow: 0.5 }), u: Math.random(), an }); }
    let closed = true, tZn = 0, nE = 0, cuLeft = ionsR.length;
    api.readout("e", single ? "What happens" : "Cell potential", { big: true }); api.readout("i", "Electrons transferred"); api.readout("cu", "Cu²⁺ left in solution"); api.readout("zn", "Zn²⁺ released");
    api.set("e", single ? "Zn(s) + Cu²⁺ → Zn²⁺ + Cu(s)" : "E° = 0.34 − (−0.76) = +1.10 V");
    if (!single) api.toggle("Circuit closed", true, (v) => (closed = v));
    api.caption(single ? "Without a wire, electrons jump straight from Zn to Cu²⁺ at the metal surface. Copper coats the strip, the blue fades, and the energy is lost as heat." : "Zinc atoms lose electrons and dissolve. The electrons run through the wire and turn Cu²⁺ into copper metal on the cathode. Salt-bridge ions keep both beakers neutral.");
    const pBridge = (u) => { const pts = [V(-1.6, -0.6, 0), V(-1.6, 1.4, 0), V(1.6, 1.4, 0), V(1.6, -0.6, 0)]; return new THREE.CatmullRomCurve3(pts).getPoint(u); };
    const cuTarget = single ? zn : cu;
    return {
      update(dt) {
        const run = single || closed;
        if (curve) electrons.forEach((e) => { if (run) e.u = (e.u + dt * 0.25) % 1; e.m.position.copy(curve.getPoint(e.u)); });
        bridgeIons.forEach((b) => { if (run) b.u = (b.u + (b.an ? -1 : 1) * dt * 0.08 + 1) % 1; b.m.position.copy(pBridge(b.u)); });
        ionsR.forEach((io) => {
          if (!io.on) return;
          io.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt * 2)).multiplyScalar(0.97); io.m.position.addScaledVector(io.v, dt);
          const p = io.m.position; p.x = api.clamp(p.x, xr - 1.4, xr + 1.4); p.y = api.clamp(p.y, -2.1, 0.1); p.z = api.clamp(p.z, -1.3, 1.3);
        });
        if (run) {
          tZn += dt;
          if (tZn > 0.8 && cuLeft > 0) {
            tZn = 0;
            // anode: a Zn atom becomes Zn2+ and drifts away
            const z = api.sphere(0.13, 0xcbd5e1, { glow: 0.2, pos: V(zn.position.x + (single ? -0.25 : 0.25), api.rand(-1.6, 0), api.rand(-0.4, 0.4)) });
            ionsL.push({ m: z, v: V(single ? -0.6 : 0.6, 0, 0) }); zn.scale.x = Math.max(0.35, zn.scale.x - 0.012);
            // cathode: nearest Cu2+ moves onto the electrode
            const near = ionsR.filter((i) => i.on).sort((a, b) => a.m.position.distanceTo(cuTarget.position) - b.m.position.distanceTo(cuTarget.position))[0];
            if (near) { near.on = false; near.target = V(cuTarget.position.x + (single ? 0.25 : -0.25), api.rand(-1.6, 0.4), api.rand(-0.45, 0.45)); deposits.push(near); cuLeft--; nE += 2; }
          }
        }
        ionsL.forEach((z) => { z.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(dt)).multiplyScalar(0.98); z.m.position.addScaledVector(z.v, dt); const p = z.m.position; const cx = single ? 0 : xL; p.x = api.clamp(p.x, cx - 1.4, cx + 1.4); p.y = api.clamp(p.y, -2.1, 0.1); p.z = api.clamp(p.z, -1.3, 1.3); });
        deposits.forEach((d) => { d.m.position.lerp(d.target, 1 - Math.exp(-dt * 3)); if (d.m.position.distanceTo(d.target) < 0.2) { d.m.material.color.set(0xd97736); d.m.material.emissiveIntensity = 0; d.m.material.metalness = 0.8; } });
        solR.material.opacity = 0.08 + 0.37 * (cuLeft / ionsR.length);
        api.set("i", nE); api.set("cu", `${cuLeft} of ${ionsR.length}`); api.set("zn", ionsL.length);
        if (!single && !closed) api.set("i", nE + " (open circuit: no current)");
      },
    };
  });

  function electrolysis(api) {
    const { V } = api;
    api.view(V(0, 3, 12), V(0, 0.6, 0));
    api.cyl(3.2, 3.4, 0xffffff, { pos: V(0, -0.8, 0), open: true, opacity: 0.12, side: "double" });
    api.cyl(3.1, 2.8, 0x7dd3fc, { pos: V(0, -1.1, 0), opacity: 0.25 });
    const tube = (x) => { api.cyl(0.55, 4, 0xffffff, { pos: V(x, 0.3, 0), opacity: 0.16, side: "double" }); const gas = api.cyl(0.5, 1, 0xf8fafc, { pos: V(x, 2, 0), opacity: 0.35 }); api.box(0.15, 1.6, 0.15, 0x475569, { pos: V(x, -1.6, 0), metal: 0.8 }); return gas; };
    const gH = tube(-1.6), gO = tube(1.6);
    api.box(1.8, 0.9, 0.9, 0x111827, { pos: V(0, 3.6, 0) }); api.label("<b>−</b> 6 V battery <b>+</b>", V(0, 3.6, 0.5), { cls: "sm" });
    api.line([V(-1.6, -0.8, 0), V(-1.6, -2.4, 0.8), V(-0.6, 3.2, 0.8)], 0x94a3b8); api.line([V(1.6, -0.8, 0), V(1.6, -2.4, 0.8), V(0.6, 3.2, 0.8)], 0x94a3b8);
    api.label("<b>Cathode (−)</b><br>2H₂O + 2e⁻ → H₂ + 2OH⁻", V(-2.4, -2.8, 0), { cls: "sm" });
    api.label("<b>Anode (+)</b><br>2H₂O → O₂ + 4H⁺ + 4e⁻", V(2.4, -2.8, 0), { cls: "sm" });
    let bubbles = [], vH = 0, vO = 0, tm = 0;
    api.readout("eq", "Overall", { big: true }); api.readout("h", "H₂ collected"); api.readout("o", "O₂ collected"); api.readout("r", "Ratio H₂ : O₂");
    api.set("eq", "2H₂O(l) → 2H₂(g) + O₂(g)");
    api.button("Reset", () => { vH = vO = 0; });
    api.caption("An outside power source forces a non-spontaneous reaction. Water splits into twice as much hydrogen as oxygen, exactly as the equation predicts.");
    return {
      update(dt) {
        tm += dt;
        if (vH < 3.2) {
          if (Math.random() < dt * 14) bubbles.push({ m: api.sphere(api.rand(0.04, 0.08), 0xffffff, { opacity: 0.7, pos: V(-1.6 + api.rand(-0.15, 0.15), -2.2 + api.rand(0, 1.2), api.rand(-0.15, 0.15)) }), h: true });
          if (Math.random() < dt * 7) bubbles.push({ m: api.sphere(api.rand(0.04, 0.08), 0xffffff, { opacity: 0.7, pos: V(1.6 + api.rand(-0.15, 0.15), -2.2 + api.rand(0, 1.2), api.rand(-0.15, 0.15)) }), h: false });
          vH += dt * 0.1; vO += dt * 0.05;
        }
        bubbles = bubbles.filter((b) => { b.m.position.y += dt * 1.4; b.m.position.x += Math.sin(tm * 10 + b.m.position.y * 5) * 0.003; if (b.m.position.y > 2.3 - (b.h ? vH : vO)) { api.root.remove(b.m); return false; } return true; });
        [[gH, vH], [gO, vO]].forEach(([g, v]) => { g.scale.y = Math.max(v, 0.001); g.position.y = 2.3 - v / 2; });
        api.set("h", (vH * 10).toFixed(1) + " mL"); api.set("o", (vO * 10).toFixed(1) + " mL"); api.set("r", vO > 0.01 ? (vH / vO).toFixed(2) + " : 1" : "—");
      },
    };
  }
})();
