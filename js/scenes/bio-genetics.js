/*
 * Biology 3D scenes, part 2: macromolecules, DNA, gene expression, cell division, inheritance.
 * - polymer: dehydration synthesis releases one H₂O per bond; hydrolysis consumes one
 * - folding: coarse-grained protein (hydrophobic/polar beads) under Langevin dynamics
 * - dna: B-DNA geometry (10.5 bp/turn, 0.34 nm rise) with GC-dependent melting
 * - expression: the real genetic code (GFP and β-globin sequences)
 * - cross: offspring drawn by random gamete fusion; chi-square against Mendel's ratios
 */
(function () {
  const L = window.Lucid3D;
  const BASE = { A: 0x4ade80, T: 0xf87171, U: 0xfb923c, G: 0xfbbf24, C: 0x60a5fa };
  const PAIR = { A: "T", T: "A", G: "C", C: "G" };
  const RNA = { A: "U", T: "A", G: "C", C: "G" }; // template base → mRNA base

  // ---------- genetic code ----------
  const CODE = {};
  "UUU F UUC F UUA L UUG L CUU L CUC L CUA L CUG L AUU I AUC I AUA I AUG M GUU V GUC V GUA V GUG V UCU S UCC S UCA S UCG S CCU P CCC P CCA P CCG P ACU T ACC T ACA T ACG T GCU A GCC A GCA A GCG A UAU Y UAC Y UAA * UAG * CAU H CAC H CAA Q CAG Q AAU N AAC N AAA K AAG K GAU D GAC D GAA E GAG E UGU C UGC C UGA * UGG W CGU R CGC R CGA R CGG R AGU S AGC S AGA R AGG R GGU G GGC G GGA G GGG G"
    .split(" ").reduce((a, x, i, arr) => { if (i % 2 === 0) CODE[x] = arr[i + 1]; return a; }, 0);
  const AA3 = { A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu", G: "Gly", H: "His", I: "Ile", L: "Leu", K: "Lys", M: "Met", F: "Phe", P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val", "*": "Stop" };
  const aaColor = (a) => ("AVLIMFWPG".includes(a) ? 0xfbbf24 : "STNQYC".includes(a) ? 0x5eead4 : "KRH".includes(a) ? 0x60a5fa : "DE".includes(a) ? 0xf472b6 : 0xe5e7eb);
  const translate = (mrna) => { let p = ""; for (let i = 0; i + 3 <= mrna.length; i += 3) { const a = CODE[mrna.slice(i, i + 3)]; p += a; if (a === "*") break; } return p; };

  // ===================================================================== POLYMER (dehydration synthesis · hydrolysis)
  L.register("polymer", (api, P) => {
    const { V, THREE } = api;
    let kind = P.kind || "carb", mode = P.mode || "build", rate = 1;
    api.view(V(0, 2.5, 13), V(0, -0.3, 0));
    const KIND = {
      carb: { mono: "glucose", poly: "starch (amylose)", bond: "glycosidic", ring: 6, col: [0x4ade80] },
      protein: { mono: "amino acid", poly: "polypeptide", bond: "peptide", ring: 0, col: [0x60a5fa, 0xf472b6, 0xfbbf24, 0x5eead4, 0xa78bfa] },
      nucleic: { mono: "nucleotide", poly: "DNA strand", bond: "phosphodiester", ring: 5, col: [0x4ade80, 0xf87171, 0xfbbf24, 0x60a5fa] },
    };
    let g = api.group();
    let monos = [], chain = [], bonds = [], waters = [], moving = null, water = 0, timer = 0;
    const MAXC = 13;
    const slot = (k) => { const x = -5.4 + k * 0.9; return kind === "carb" ? V(x, 1.4 + 0.45 * Math.sin(k * 1.05), 0.45 * Math.cos(k * 1.05)) : kind === "protein" ? V(x, 1.4 + (k % 2 ? 0.28 : -0.28), 0) : V(x, 1.4 + 0.3 * Math.sin(k * 0.6), 0.3 * Math.cos(k * 0.6)); };
    const mkMono = (i) => {
      const k = KIND[kind]; const m = api.group(g); const c = k.col[i % k.col.length];
      if (kind === "carb") { api.cyl(0.36, 0.14, c, { parent: m, seg: 6, rough: 0.3 }); api.sphere(0.09, api.C.O, { parent: m, pos: V(0.36, 0.08, 0) }); }
      else if (kind === "protein") { api.sphere(0.24, 0x94a3b8, { parent: m, rough: 0.3 }); api.sphere(0.17, c, { parent: m, pos: V(0, 0.32, 0.12) }); api.sphere(0.1, api.C.N, { parent: m, pos: V(-0.26, -0.05, 0) }); api.sphere(0.1, api.C.O, { parent: m, pos: V(0.26, -0.05, 0) }); }
      else { api.cyl(0.24, 0.12, 0xe2e8f0, { parent: m, seg: 5 }); api.sphere(0.13, api.C.P, { parent: m, pos: V(-0.3, 0, 0) }); api.box(0.16, 0.42, 0.08, c, { parent: m, pos: V(0.05, -0.38, 0) }); }
      return m;
    };
    const mkWater = (p) => { const w = api.group(g); api.sphere(0.16, api.C.O, { parent: w }); api.sphere(0.1, 0xffffff, { parent: w, pos: V(0.15, 0.12, 0) }); api.sphere(0.1, 0xffffff, { parent: w, pos: V(-0.15, 0.12, 0) }); w.position.copy(p); return w; };
    const free = () => V(api.rand(-5.5, 5.5), api.rand(-3.2, -1.2), api.rand(-1.6, 1.6));
    const reset = () => {
      api.root.remove(g); g = api.group(); monos = []; chain = []; bonds = []; waters = []; moving = null; water = 0;
      if (mode === "build") { for (let i = 0; i < MAXC; i++) { const m = mkMono(i); m.position.copy(free()); monos.push({ m, v: V() }); } }
      else {
        for (let i = 0; i < MAXC; i++) { const m = mkMono(i); m.position.copy(slot(i)); chain.push(m); if (i) bonds.push(api.rod(slot(i - 1), slot(i), 0.06, 0xe2e8f0, { parent: g })); }
        for (let i = 0; i < MAXC; i++) { const w = mkWater(free()); waters.push({ w, v: V(), free: true }); }
      }
    };
    api.readout("k", "Building", { big: true }); api.readout("len", "Chain length"); api.readout("bonds", "Bonds"); api.readout("w", "Water");
    api.choice("Molecule", [{ value: "carb", label: "Carbohydrate" }, { value: "protein", label: "Protein" }, { value: "nucleic", label: "Nucleic acid" }], kind, (v) => { kind = v; reset(); });
    api.choice("Reaction", [{ value: "build", label: "Dehydration synthesis" }, { value: "break", label: "Hydrolysis" }], mode, (v) => { mode = v; reset(); });
    api.slider({ label: "Enzyme speed", min: 0.3, max: 3, step: 0.1, value: 1, unit: "×" }, (v) => (rate = v));
    reset();
    return {
      update(dt, t) {
        const k = KIND[kind];
        api.set("k", `${k.mono}s → ${k.poly}`);
        timer -= dt * rate;
        // Brownian motion for everything not in the chain
        monos.forEach((q) => { if (q === moving) return; q.m.position.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(0.02)); q.m.position.clamp(V(-5.8, -3.4, -1.8), V(5.8, -0.9, 1.8)); q.m.rotation.y += dt * 0.4; });
        waters.forEach((q) => { if (!q.free) return; q.w.position.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(0.02)).add(q.v.clone().multiplyScalar(dt)); q.v.multiplyScalar(0.97); q.w.position.clamp(V(-5.8, -3.4, -1.8), V(5.8, 3.8, 1.8)); });
        if (mode === "build") {
          if (!moving && timer <= 0 && monos.length && chain.length < MAXC) {
            const target = slot(chain.length);
            monos.sort((a, b) => a.m.position.distanceTo(target) - b.m.position.distanceTo(target));
            moving = monos[0]; moving.s = 0; moving.from = moving.m.position.clone();
          }
          if (moving) {
            moving.s += dt * rate * 1.1;
            const target = slot(chain.length);
            moving.m.position.lerpVectors(moving.from, target, api.ease(Math.min(1, moving.s)));
            if (moving.s >= 1) {
              chain.push(moving.m); monos.splice(monos.indexOf(moving), 1);
              if (chain.length > 1) {
                bonds.push(api.rod(slot(chain.length - 2), target, 0.06, 0xe2e8f0, { parent: g }));
                const w = mkWater(slot(chain.length - 2).lerp(target, 0.5)); waters.push({ w, v: V(api.gauss(), 2.2, api.gauss()), free: true }); water++;
                api.caption(`A ${k.bond} bond forms: an –OH from one ${k.mono} and an –H from the other leave as H₂O.`);
              }
              moving = null; timer = 1.2;
            }
          }
          if (chain.length === MAXC && timer < -3) reset();
        } else {
          if (!moving && timer <= 0 && chain.length > 1) {
            const w = waters.filter((q) => q.free).sort((a, b) => a.w.position.distanceTo(slot(chain.length - 1)) - b.w.position.distanceTo(slot(chain.length - 1)))[0];
            if (w) { w.free = false; moving = { w, s: 0, from: w.w.position.clone() }; }
          }
          if (moving) {
            moving.s += dt * rate * 1.1;
            const site = slot(chain.length - 2).lerp(slot(chain.length - 1), 0.5);
            moving.w.w.position.lerpVectors(moving.from, site, api.ease(Math.min(1, moving.s)));
            if (moving.s >= 1) {
              g.remove(moving.w.w); waters.splice(waters.indexOf(moving.w), 1); water++;
              const m = chain.pop(); const b = bonds.pop(); g.remove(b);
              monos.push({ m, v: V() }); m.position.add(V(0, -2.2, api.rand(-1, 1)));
              api.caption(`Water is added across the ${k.bond} bond, splitting off one ${k.mono}.`);
              moving = null; timer = 1.2;
            }
          }
          if (chain.length <= 1 && timer < -3) reset();
        }
        api.set("len", `${chain.length} ${k.mono}${chain.length === 1 ? "" : "s"}`);
        api.set("bonds", `${Math.max(0, chain.length - 1)} ${k.bond}`);
        api.set("w", mode === "build" ? `${water} H₂O released` : `${water} H₂O used`);
      },
    };
  });

  // ===================================================================== PROTEIN FOLDING (HP model, Langevin dynamics)
  L.register("folding", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 2, 11));
    api.controls.autoRotate = true; api.controls.autoRotateSpeed = 0.5;
    const SEQ = "HPHPPHHPHPPHPHHPPHPHHPHPPHHPHH".split("");
    const N = SEQ.length, b0 = 0.5, sig = 0.5;
    let T = P.T ?? 0.35, hyd = true;
    const x = new Float64Array(N * 3), v = new Float64Array(N * 3), f = new Float64Array(N * 3);
    const unfold = () => { for (let i = 0; i < N; i++) { x[i * 3] = (i - N / 2) * b0 * 0.95; x[i * 3 + 1] = 0.25 * Math.sin(i * 0.8); x[i * 3 + 2] = 0.25 * Math.cos(i * 0.8); } v.fill(0); };
    unfold();
    const beads = SEQ.map((s) => api.sphere(0.24, s === "H" ? 0xfbbf24 : 0x5eead4, { rough: 0.3 }));
    const bb = api.tube([V(), V(1, 0, 0)], 0.07, 0xe2e8f0, { seg: 160, radial: 8 });
    const water = api.sphere(5.2, 0x60a5fa, { opacity: 0.04, depthWrite: false, side: "back" });
    api.label("Hydrophobic (nonpolar) R group", beads[0], { cls: "xs", offset: V(0, 0.45, 0) });
    api.label("Polar R group", beads[1], { cls: "xs", offset: V(0, -0.45, 0) });
    api.readout("state", "Shape", { big: true }); api.readout("rg", "Size (radius of gyration)"); api.readout("hh", "Hydrophobic contacts in the core"); api.readout("T", "Temperature");
    const plot = api.plot({ title: "Size of the protein (Rg)", series: [{ label: "Rg", color: "#fbbf24" }], min: 0, max: 4, span: 300 });
    api.slider({ label: "Temperature", min: 0.1, max: 2, step: 0.05, value: T, fmt: (v) => Math.round(20 + v * 40) + " °C" }, (val) => (T = val));
    api.toggle("Water present (hydrophobic effect)", true, (val) => (hyd = val));
    api.button("Unfold and refold", () => unfold());
    const forces = () => {
      f.fill(0);
      for (let i = 0; i < N - 1; i++) { // bonds (stiff springs)
        const a = i * 3, b = a + 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], r = Math.hypot(dx, dy, dz) || 1e-6, k = 200 * (r - b0) / r;
        f[a] += k * dx; f[a + 1] += k * dy; f[a + 2] += k * dz; f[b] -= k * dx; f[b + 1] -= k * dy; f[b + 2] -= k * dz;
      }
      for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) {
        const a = i * 3, b = j * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], r2 = dx * dx + dy * dy + dz * dz;
        if (r2 > 4) continue;
        const both = SEQ[i] === "H" && SEQ[j] === "H" && hyd;
        const eps = both ? 1.0 : 0.25, s2 = (sig * sig) / r2, s6 = s2 * s2 * s2;
        let F = (24 * eps * (2 * s6 * s6 - s6)) / r2; // Lennard-Jones
        if (!both && s6 < 0.5) F = 0; // polar beads: repulsion only
        F = Math.max(-60, Math.min(400, F));
        f[a] -= F * dx; f[a + 1] -= F * dy; f[a + 2] -= F * dz; f[b] += F * dx; f[b + 1] += F * dy; f[b + 2] += F * dz;
      }
    };
    let frame = 0;
    return {
      update(dt) {
        const h = 0.004, gam = 2;
        for (let s = 0; s < 14; s++) {
          forces();
          const kick = Math.sqrt(2 * gam * T * h);
          for (let k = 0; k < N * 3; k++) { v[k] += f[k] * h - gam * v[k] * h + kick * api.gauss(); x[k] += v[k] * h; }
        }
        let cx = 0, cy = 0, cz = 0; for (let i = 0; i < N; i++) { cx += x[i * 3]; cy += x[i * 3 + 1]; cz += x[i * 3 + 2]; } cx /= N; cy /= N; cz /= N;
        let rg = 0, hh = 0; const pts = [];
        for (let i = 0; i < N; i++) {
          const p = V(x[i * 3] - cx, x[i * 3 + 1] - cy, x[i * 3 + 2] - cz); pts.push(p); beads[i].position.copy(p); rg += p.lengthSq();
          if (SEQ[i] === "H") for (let j = i + 2; j < N; j++) if (SEQ[j] === "H" && Math.hypot(x[j * 3] - x[i * 3], x[j * 3 + 1] - x[i * 3 + 1], x[j * 3 + 2] - x[i * 3 + 2]) < 0.75) hh++;
        }
        rg = Math.sqrt(rg / N);
        if (++frame % 2 === 0) bb.setPoints(pts);
        api.set("state", rg < 1.25 ? "Folded: hydrophobic core" : rg < 1.8 ? "Partly folded" : "Unfolded (denatured)");
        api.set("rg", rg.toFixed(2) + " nm"); api.set("hh", hh); api.set("T", Math.round(20 + T * 40) + " °C");
        if (frame % 4 === 0) plot.push([rg]);
      },
    };
  });

  // ===================================================================== DNA (structure · melting · replication)
  L.register("dna", (api, P) => {
    if (P.mode === "replication") return replication(api, P);
    const { V, THREE } = api;
    api.view(V(7, 2, 9), V(0, 0, 0));
    api.controls.autoRotate = true; api.controls.autoRotateSpeed = 0.8;
    let N = P.bp || 24, T = 37, seq = "";
    const rise = 0.34 * 1.6, R = 1.0 * 1.6, twist = (2 * Math.PI) / 10.5, minor = 2.4; // B-DNA proportions (1 nm = 1.6 units)
    const MAX = 40;
    const back = api.instanced(new THREE.SphereGeometry(1, 14, 10), api.mat(0xffffff, { rough: 0.3 }), MAX * 2, { color: 0xfb923c });
    const sug = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xffffff, { rough: 0.4 }), MAX * 2, { color: 0xe2e8f0 });
    const base = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 10), api.mat(0xffffff, { rough: 0.35 }), MAX * 2);
    const hb = api.instanced(new THREE.SphereGeometry(1, 6, 4), api.mat(0xffffff, { glow: 0.8 }), MAX * 3, { color: 0xffffff });
    const tA = api.tube([V(), V(0, 1, 0)], 0.08, 0xfb923c, { seg: 200, radial: 8 });
    const tB = api.tube([V(), V(0, 1, 0)], 0.08, 0xc084fc, { seg: 200, radial: 8 });
    const melt = new Float32Array(MAX);
    const lab = { a5: api.label("5′", V(), { cls: "am" }), a3: api.label("3′", V(), { cls: "am" }), b5: api.label("5′", V(), { cls: "am" }), b3: api.label("3′", V(), { cls: "am" }), maj: api.label("Major groove", V(), { cls: "xs" }), min: api.label("Minor groove", V(), { cls: "xs" }), bb: api.label("Sugar-phosphate backbone", V(), { cls: "xs" }) };
    const newSeq = () => { seq = ""; for (let i = 0; i < MAX; i++) seq += "ATGC"[Math.floor(Math.random() * 4)]; };
    newSeq();
    api.readout("len", "Length", { big: true }); api.readout("turns", "Helical turns"); api.readout("gc", "GC content"); api.readout("hb", "Hydrogen bonds"); api.readout("tm", "Melting temperature (Tm)"); api.readout("m", "Unzipped");
    api.slider({ label: "Base pairs", min: 10, max: MAX, step: 1, value: N }, (v) => (N = v));
    api.slider({ label: "Temperature", min: 20, max: 100, step: 1, value: T, unit: "°C" }, (v) => (T = v));
    api.button("New sequence", () => newSeq()); api.button("GC-rich", () => { seq = seq.replace(/[AT]/g, () => "GC"[Math.floor(Math.random() * 2)]); }); api.button("AT-rich", () => { seq = seq.replace(/[GC]/g, () => "AT"[Math.floor(Math.random() * 2)]); });
    const tmp = V(), tmp2 = V();
    return {
      update(dt, t) {
        const s = seq.slice(0, N);
        const gc = (s.match(/[GC]/g) || []).length;
        const Tm = 64.9 + (41 * (gc - 16.4)) / N; // basic Tm formula for oligos
        const ptsA = [], ptsB = [];
        let hbonds = 0, nm = 0;
        for (let i = 0; i < MAX; i++) {
          if (i >= N) { back.hide(i); back.hide(i + MAX); sug.hide(i); sug.hide(i + MAX); base.hide(i); base.hide(i + MAX); for (let k = 0; k < 3; k++) hb.hide(i * 3 + k); continue; }
          const b = s[i], isGC = b === "G" || b === "C";
          const tmi = Tm + (isGC ? 4 : -4) + (i < 3 || i > N - 4 ? -6 : 0); // ends fray first
          const target = 1 / (1 + Math.exp(-(T - tmi) / 2));
          melt[i] += (target - melt[i]) * Math.min(1, dt * 1.5);
          const m = melt[i]; if (m > 0.5) nm++;
          const th = i * twist * (1 - m * 0.8), y = (i - N / 2) * rise;
          const sepR = R + m * 1.6;
          const a = V(Math.cos(th) * sepR, y, Math.sin(th) * sepR);
          const bb2 = V(Math.cos(th + minor) * sepR, y, Math.sin(th + minor) * sepR);
          ptsA.push(a); ptsB.push(bb2);
          back.ball(i, a, 0.2); back.ball(i + MAX, bb2, 0.2);
          const sa = a.clone().multiplyScalar(0.82), sb = bb2.clone().multiplyScalar(0.82);
          sug.ball(i, sa, 0.14); sug.ball(i + MAX, sb, 0.14);
          const mid = sa.clone().lerp(sb, 0.5);
          const gap = 0.12 + m * 1.2;
          const ea = mid.clone().addScaledVector(tmp.subVectors(sa, sb).normalize(), gap), eb = mid.clone().addScaledVector(tmp2.subVectors(sb, sa).normalize(), gap);
          base.rodAt(i, sa, ea, 0.1); base.rodAt(i + MAX, sb, eb, 0.1);
          base.color(i, BASE[b]); base.color(i + MAX, BASE[PAIR[b]]);
          const n = isGC ? 3 : 2;
          for (let k = 0; k < 3; k++) { if (k < n && m < 0.5) { hb.ball(i * 3 + k, mid.clone().add(V(0, (k - (n - 1) / 2) * 0.09, 0)), 0.035); } else hb.hide(i * 3 + k); }
          if (m < 0.5) hbonds += n;
        }
        [back, sug, base, hb].forEach((x) => x.commit());
        tA.setPoints(ptsA); tB.setPoints(ptsB);
        lab.a5.target = ptsA[ptsA.length - 1].clone().add(V(0, 0.6, 0)); lab.a3.target = ptsA[0].clone().add(V(0, -0.6, 0));
        lab.b3.target = ptsB[ptsB.length - 1].clone().add(V(0, 0.6, 0)); lab.b5.target = ptsB[0].clone().add(V(0, -0.6, 0));
        const k = Math.floor(N * 0.65); lab.maj.target = ptsA[k].clone().lerp(ptsB[k], 0.5).setLength(R * 1.9).setY(ptsA[k].y);
        const k2 = Math.floor(N * 0.3); lab.min.target = ptsA[k2].clone().lerp(ptsB[k2], 0.5).negate().setLength(R * 0.2).add(ptsA[k2].clone().lerp(ptsB[k2], 0.5).multiplyScalar(1.9)).setY(ptsA[k2].y);
        lab.bb.target = ptsA[Math.floor(N * 0.85)].clone().multiplyScalar(1.5);
        api.set("len", `${N} bp · ${(N * 0.34).toFixed(1)} nm`); api.set("turns", (N / 10.5).toFixed(1));
        api.set("gc", Math.round((100 * gc) / N) + "%"); api.set("hb", `${hbonds} (A–T: 2, G–C: 3)`); api.set("tm", Tm.toFixed(0) + " °C"); api.set("m", `${nm} of ${N} base pairs`);
        api.caption(nm > N * 0.8 ? "<b>Denatured.</b> Heat broke the hydrogen bonds; the two strands came apart. This is how PCR separates DNA." : nm > 0 ? "A–T pairs (2 hydrogen bonds) and the ends melt first. G–C pairs hold on longer." : "");
      },
    };
  });

  function replication(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 3.5, 15), V(0, 0, 0));
    const N = 56, s = 0.42, R = 0.55, OK = 8;
    let rate = 3, F = 2, pause = 0;
    let seq = ""; for (let i = 0; i < N; i++) seq += "ATGC"[Math.floor(Math.random() * 4)];
    const nt = api.instanced(new THREE.SphereGeometry(1, 12, 8), api.mat(0xffffff, { rough: 0.3 }), N * 4);
    const bk = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 8), api.mat(0xffffff, { rough: 0.4 }), N * 4);
    const bp = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 8), api.mat(0xffffff, { rough: 0.35 }), N * 3);
    const heli = api.mesh(new THREE.TorusGeometry(0.85, 0.28, 16, 32), 0xf472b6, { rough: 0.3 }); heli.rotation.y = Math.PI / 2;
    const polL = api.sphere(0.55, 0x60a5fa, { opacity: 0.75 }), polG = api.sphere(0.55, 0x60a5fa, { opacity: 0.75 });
    const lig = api.sphere(0.3, 0x4ade80, { glow: 0.6 }); lig.visible = false;
    api.label("Helicase", heli, { cls: "xs", offset: V(0, 1.4, 0) });
    api.label("DNA polymerase III", polL, { cls: "xs", offset: V(0, 0.9, 0) });
    api.label("DNA polymerase III", polG, { cls: "xs", offset: V(0, -0.9, 0) });
    const labLead = api.label("Leading strand (continuous)", V(-6, 1.25, 0), { cls: "xs" });
    const labLag = api.label("Lagging strand (Okazaki fragments)", V(-6, -1.25, 0), { cls: "xs" });
    api.label("Ligase seals the gaps", lig, { cls: "xs", offset: V(0, -0.6, 0) });
    api.readout("bp", "Base pairs copied", { big: true }); api.readout("frag", "Okazaki fragments"); api.readout("pr", "RNA primers"); api.readout("real", "Real speed (E. coli)");
    api.slider({ label: "Speed", min: 1, max: 8, step: 0.5, value: rate, unit: "bp/s" }, (v) => (rate = v));
    const lag = []; // per fragment synthesis progress
    let leadP = 0, ligT = 0;
    const tmp = V();
    return {
      update(dt, t) {
        if (F < N + 4) F += rate * dt; else if ((pause += dt) > 3) { F = 2; pause = 0; lag.length = 0; leadP = 0; }
        const x = (i) => (i - N / 2) * s;
        const tplA = [], tplB = [];
        for (let i = 0; i < N; i++) {
          const sep = api.clamp((F - i) / 4, 0, 1), e = api.ease(sep), th = i * ((2 * Math.PI) / 10.5) + t * 0.0;
          const hA = V(x(i), R * Math.cos(th), R * Math.sin(th)), hB = V(x(i), R * Math.cos(th + 2.4), R * Math.sin(th + 2.4));
          tplA.push(hA.lerp(V(x(i), 1.9, 0), e)); tplB.push(hB.lerp(V(x(i), -1.9, 0), e));
        }
        // leading strand: continuous, right behind the fork (synthesized 5'→3' toward the fork)
        leadP = Math.max(0, Math.min(N, F - 2.5));
        // lagging strand: primers laid as the fork opens, each fragment synthesized away from the fork
        const nf = Math.floor(Math.max(0, F - 3) / OK);
        while (lag.length < Math.min(nf, Math.ceil(N / OK))) lag.push(0);
        lag.forEach((p, k) => { lag[k] = Math.min(OK, p + rate * dt); });
        let ligated = 0;
        const nLead = Math.floor(leadP);
        for (let i = 0; i < N; i++) {
          const a = tplA[i], b = tplB[i];
          nt.ball(i, a, 0.13); nt.color(i, 0x94a3b8); nt.ball(i + N, b, 0.13); nt.color(i + N, 0x94a3b8);
          if (i < N - 1) { bk.rodAt(i, a, tplA[i + 1], 0.05); bk.color(i, 0x94a3b8); bk.rodAt(i + N, b, tplB[i + 1], 0.05); bk.color(i + N, 0x94a3b8); } else { bk.hide(i); bk.hide(i + N); }
          const sep = api.clamp((F - i) / 4, 0, 1);
          if (sep < 0.5) { bp.rodAt(i, a, b, 0.07); bp.color(i, BASE[seq[i]]); } else bp.hide(i);
          // leading new strand
          if (i < nLead) {
            const n = V(x(i), 0.8, 0); nt.ball(i + 2 * N, n, 0.13); nt.color(i + 2 * N, i < 2 ? 0xfbbf24 : 0x5eead4);
            bp.rodAt(i + N, a, n, 0.06); bp.color(i + N, BASE[PAIR[seq[i]]]);
            if (i > 0 && i < nLead) { bk.rodAt(i + 2 * N - 1, V(x(i - 1), 0.8, 0), n, 0.05); bk.color(i + 2 * N - 1, 0x5eead4); }
          } else { nt.hide(i + 2 * N); bp.hide(i + N); if (i > 0) bk.hide(i + 2 * N - 1); }
          // lagging new strand
          const k = Math.floor(i / OK), top = k * OK + OK - 1;
          const made = k < lag.length && top - i < lag[k];
          if (made) {
            const n = V(x(i), -0.8, 0);
            const primer = top - i < 2 && !(k + 1 < lag.length && lag[k + 1] >= OK);
            if (k + 1 < lag.length && lag[k + 1] >= OK) ligated++;
            nt.ball(i + 3 * N, n, 0.13); nt.color(i + 3 * N, primer ? 0xfbbf24 : k % 2 ? 0x5eead4 : 0x2dd4bf);
            bp.rodAt(i + 2 * N, b, n, 0.06); bp.color(i + 2 * N, BASE[seq[i]]);
            const nextMade = i + 1 < N && Math.floor((i + 1) / OK) === k ? top - (i + 1) < lag[k] : (k + 1 < lag.length && lag[k + 1] >= OK);
            if (i + 1 < N && nextMade) { bk.rodAt(i + 3 * N - 1 + 1, n, V(x(i + 1), -0.8, 0), 0.05); bk.color(i + 3 * N, 0x5eead4); } else if (i + 3 * N < N * 4) bk.hide(i + 3 * N);
          } else { nt.hide(i + 3 * N); bp.hide(i + 2 * N); bk.hide(i + 3 * N); }
        }
        [nt, bk, bp].forEach((m) => m.commit());
        heli.position.set(x(Math.min(F, N - 1)) + 0.2, 0, 0); heli.rotation.x += dt * 6;
        polL.position.set(x(Math.max(0, Math.min(nLead, N - 1))), 1.2, 0);
        const act = lag.findIndex((p) => p < OK);
        if (act >= 0) { polG.visible = true; polG.position.set(x(act * OK + OK - 1 - lag[act]), -1.2, 0); } else polG.visible = false;
        const lk = lag.findIndex((p, k) => p >= OK && k > 0 && lag[k] >= OK && k - 1 >= 0);
        ligT += dt; lig.visible = lag.length > 1 && lag[lag.length - 1] >= OK - 0.5; if (lig.visible) lig.position.set(x((lag.length - 1) * OK - 0.5), -1.3, 0);
        const done = Math.min(N, Math.floor(F - 2.5));
        api.set("bp", `${Math.max(0, done)} / ${N}`); api.set("frag", lag.length); api.set("pr", `${lag.length + 1} laid (yellow = RNA primer)`); api.set("real", "≈ 1,000 bp/s per fork");
        api.caption(F >= N + 3 ? "<b>Done.</b> Two DNA molecules, each with one old strand and one new strand: replication is <b>semiconservative</b>." : "");
      },
    };
  }

  // ===================================================================== GENE EXPRESSION (transcription · translation · mutation · operon)
  // GFP (jellyfish green fluorescent protein), first codons of the coding strand
  const GFP = "ATGAGTAAAGGAGAAGAACTTTTCACTGGAGTTGTCCCAATTCTTGTTGAATTAGATGGTGATGTTAATGGGCACAAATTTTCTGTCAGTGGAGAGGGTGAAGGTGATGCTACATACGGAAAGCTTACCCTTAAATTTATTTGCACTACTGGAAAACTACCTGTTCCATGGCCAACACTTGTCACTACTTTCTCTTATGGTGTTCAATGCTTTTCAAGATACCCAGATCATATGAAACGGCATGACTTTTTCAAGAGTGCCATGCCCGAAGGTTATGTACAGGAAAGAACTATATTTTTCAAAGATGACGGGAACTACAAGACACGTGCTGAAGTCAAGTTTGAAGGTGATACCCTTGTTAATAGAATCGAGTTAAAAGGTATTGATTTTAAAGAAGATGGAAACATTCTTGGACACAAATTGGAATACAACTATAACTCACACAATGTATACATCATGGCAGACAAACAAAAGAATGGAATCAAAGTTAACTTCAAAATTAGACACAACATTGAAGATGGAAGCGTTCAACTAGCAGACCATTATCAACAAAATACTCCAATTGGCGATGGCCCTGTCCTTTTACCAGACAACCATTACCTGTCCACACAATCTGCCCTTTCGAAAGATCCCAACGAAAAGAGAGACCACATGGTCCTTCTTGAGTTTGTAACAGCTGCTGGGATTACACATGGCATGGATGAACTATACAAATAA";
  // Human β-globin (HBB) coding start. Codon 7 (GAG, Glu6 in the mature protein) → GTG in sickle-cell disease.
  const HBB = "ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACTAA";

  L.register("expression", (api, P) => {
    if (P.mode === "translation" || P.mode === "mutation") return translation(api, P);
    if (P.mode === "operon") return operon(api, P);
    const { V, THREE } = api;
    api.view(V(0, 3, 15), V(0, 0.8, 0));
    const coding = GFP.slice(0, 66), N = coding.length, s = 0.36;
    const template = coding.split("").map((b) => PAIR[b]).join("");
    let rate = 3, pos = -4, pause = 0;
    const x = (i) => (i - N / 2) * s;
    const nt = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xffffff, { rough: 0.35 }), N * 3);
    const bp = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 8), api.mat(0xffffff, { rough: 0.4 }), N * 2);
    const rnap = api.sphere(1, 0xa78bfa, { opacity: 0.45, depthWrite: false }); rnap.scale.set(1.6, 1.2, 1.1);
    const prom = api.box(8 * s, 0.1, 0.9, 0x22c55e, { pos: V(x(-6), -1.2, 0), opacity: 0.6 });
    api.label("Promoter (TATA box)", V(x(-6), -1.7, 0), { cls: "xs" });
    api.label("RNA polymerase", rnap, { cls: "xs", offset: V(0, 1.5, 0) });
    api.label("Template strand (3′→5′)", V(x(0) - 5.5, -0.8, 0), { cls: "xs" });
    api.label("Coding strand", V(x(0) - 5.5, 0.8, 0), { cls: "xs" });
    const mlab = api.label("mRNA 5′", V(), { cls: "am" });
    api.readout("rna", "mRNA (5′→3′)", { big: true }); api.readout("len", "Nucleotides added"); api.readout("codon", "Codons so far"); api.readout("gene", "Gene");
    api.slider({ label: "Speed", min: 1, max: 10, step: 0.5, value: rate, unit: "nt/s" }, (v) => (rate = v));
    return {
      update(dt, t) {
        if (pos < N + 3) pos += rate * dt; else if ((pause += dt) > 3) { pos = -4; pause = 0; }
        const made = Math.max(0, Math.min(N, Math.floor(pos)));
        const ptsM = [];
        for (let i = 0; i < N; i++) {
          const bub = Math.exp(-(((i - pos) / 5) ** 2)); // transcription bubble ~ 12–14 bp
          const th = i * 0.6;
          const c = V(x(i), 0.45 + bub * 0.9, 0.25 * Math.sin(th)), tp = V(x(i), -0.45 - bub * 0.5, -0.25 * Math.sin(th));
          nt.ball(i, c, 0.12); nt.color(i, 0x94a3b8); nt.ball(i + N, tp, 0.12); nt.color(i + N, 0x94a3b8);
          if (bub < 0.35) { bp.rodAt(i, c, tp, 0.06); bp.color(i, BASE[coding[i]]); } else bp.hide(i);
          if (i < made) {
            const age = made - i;
            let m;
            if (age < 8) m = V(x(i), tp.y + 0.55, 0); // RNA–DNA hybrid inside the polymerase
            else { const k = age - 8; m = V(x(made - 8) - 0.25 * k, 0.9 + k * 0.32, 0.6 * Math.sin(k * 0.5 + t)); }
            nt.ball(i + 2 * N, m, 0.13); nt.color(i + 2 * N, BASE[RNA[template[i]]]);
            ptsM.push(m);
            if (age < 8) { bp.rodAt(i + N, tp, m, 0.05); bp.color(i + N, BASE[template[i]]); } else bp.hide(i + N);
          } else { nt.hide(i + 2 * N); bp.hide(i + N); }
        }
        nt.commit(); bp.commit();
        rnap.position.set(x(Math.max(-3, Math.min(pos, N))), 0, 0);
        mlab.target = ptsM.length ? ptsM[0].clone().add(V(0, 0.4, 0)) : V(0, -99, 0);
        const mrna = template.slice(0, made).split("").map((b) => RNA[b]).join("");
        api.set("rna", mrna.length ? mrna.slice(-15).replace(/(...)/g, "$1 ") : "—");
        api.set("len", made); api.set("codon", Math.floor(made / 3));
        api.set("gene", "GFP (jellyfish green fluorescent protein)");
        api.caption(pos >= N + 2 ? "Transcription done: this mRNA leaves the nucleus (after processing) to be translated." : "RNA polymerase reads the <b>template</b> strand 3′→5′ and builds mRNA 5′→3′, using U instead of T.");
      },
    };
  });

  function translation(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 3.5, 14), V(0, 1, 0));
    const mut = P.mode === "mutation";
    let codingDNA = mut ? HBB : GFP.slice(0, 51) + "TAA";
    let mrna = codingDNA.replace(/T/g, "U");
    const s = 0.36;
    let step = 0, phase = 0, pt = 0, rate = 1, done = false, doneT = 0, chain = [];
    const ntMax = 80;
    const nt = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xffffff, { rough: 0.35 }), ntMax);
    const bk = api.tube([V(), V(1, 0, 0)], 0.05, 0xe2e8f0, { seg: 160, radial: 6 });
    const small = api.sphere(1, 0x93c5fd, { opacity: 0.5, depthWrite: false }); small.scale.set(1.7, 0.6, 1.1);
    const large = api.sphere(1, 0x818cf8, { opacity: 0.45, depthWrite: false }); large.scale.set(1.9, 1.15, 1.3);
    const lab = api.label("Ribosome", large, { cls: "xs", offset: V(0, 1.4, 0) });
    const sites = ["E", "P", "A"].map((n) => api.label(n, V(), { cls: "am" }));
    const mkTRNA = (aa) => { const g = api.group(); api.cyl(0.12, 1.3, 0xe879f9, { parent: g, pos: V(0, 0.65, 0) }); api.cyl(0.1, 0.6, 0xe879f9, { parent: g, pos: V(0.25, 1.1, 0) }).rotation.z = Math.PI / 2; const aaM = api.sphere(0.22, aaColor(aa), { parent: g, pos: V(0, 1.5, 0), rough: 0.3 }); for (let k = 0; k < 3; k++) api.sphere(0.09, 0xffffff, { parent: g, pos: V((k - 1) * 0.2, 0, 0), glow: 0.3 }); return { g, aaM }; };
    let tr = [];
    const pep = api.tube([V(), V(1, 0, 0)], 0.06, 0xf5f5f7, { seg: 120, radial: 6 });
    const beads = [];
    api.readout("cod", "Codon in A site", { big: true }); api.readout("aa", "Amino acid"); api.readout("prot", "Protein so far"); if (mut) api.readout("cmp", "Compared to normal");
    api.slider({ label: "Speed", min: 0.3, max: 3, step: 0.1, value: 1, unit: "×" }, (v) => (rate = v));
    const normal = translate(HBB.replace(/T/g, "U"));
    const reset = () => { step = 0; phase = 0; pt = 0; done = false; doneT = 0; tr.forEach((q) => api.root.remove(q.g)); tr = []; beads.forEach((b) => api.root.remove(b)); beads.length = 0; chain = []; };
    if (mut) {
      const set = (dna, msg) => { codingDNA = dna; mrna = dna.replace(/T/g, "U"); reset(); api.caption(msg); };
      api.button("Normal β-globin", () => set(HBB, "Normal β-globin gene (start shown)."), { primary: true });
      api.button("Silent", () => set(HBB.slice(0, 6) + "CAT" + HBB.slice(9), "<b>Silent:</b> CAC → CAU still codes His. The code is redundant."));
      api.button("Sickle-cell", () => set(HBB.slice(0, 18) + "GTG" + HBB.slice(21), "<b>Missense:</b> GAG → GUG swaps Glu for Val. That single change causes sickle-cell disease."), { newRow: true });
      api.button("Nonsense", () => set(HBB.slice(0, 24) + "TAG" + HBB.slice(27), "<b>Nonsense:</b> AAG → UAG is a stop codon. The protein is cut short."));
      api.button("Frameshift", () => set(HBB.slice(0, 12) + "A" + HBB.slice(12, -1), "<b>Frameshift:</b> one inserted base shifts every codon after it."), { newRow: true });
    }
    const X0 = () => -((mrna.length / 2) * s);
    const ntPos = (i) => V(X0() + i * s, 0, 0);
    const codonX = (k) => X0() + (k * 3 + 1) * s;
    return {
      update(dt, t) {
        const prot = translate(mrna);
        const nCod = prot.length; // includes the stop codon if reached
        // mRNA
        const pts = [];
        for (let i = 0; i < ntMax; i++) {
          if (i >= mrna.length) { nt.hide(i); continue; }
          const p = ntPos(i); p.y += 0.06 * Math.sin(i * 0.7 + t); pts.push(p);
          nt.ball(i, p, 0.14); nt.color(i, BASE[mrna[i]]);
        }
        nt.commit(); bk.setPoints(pts);
        if (done) { doneT += dt; if (doneT > 3) reset(); large.position.y += dt * 0.6; small.position.y -= dt * 0.4; beads.forEach((b, k) => b.position.add(V(0, dt * 0.8, 0))); return; }
        pt += dt * rate;
        // ribosome sits with the A site over codon `step`
        const ax = codonX(step);
        large.position.lerp(V(ax - 3 * s, 1.0, 0), 0.15); small.position.lerp(V(ax - 3 * s, -0.25, 0), 0.15);
        sites.forEach((l, k) => (l.target = V(codonX(step - 2 + k), 2.25, 0.9)));
        const codon = mrna.slice(step * 3, step * 3 + 3);
        const aa = CODE[codon] || "?";
        if (phase === 0) { // tRNA (or release factor) arrives in A site
          if (!tr.find((q) => q.k === step)) { const q = mkTRNA(aa === "*" ? "*" : aa); q.k = step; q.g.position.set(ax + 3, 5, 0); if (aa === "*") { q.g.children.forEach((c) => c.material?.color?.setHex(0xf87171)); } tr.push(q); }
          const q = tr.find((q) => q.k === step); q.g.position.lerp(V(ax, 0.2, 0), 0.12);
          if (pt > 0.9) { phase = 1; pt = 0; }
        } else if (phase === 1) { // peptide bond: chain moves onto the A-site tRNA
          if (aa === "*") { done = true; api.caption("<b>Stop codon.</b> A release factor frees the finished protein, and the ribosome comes apart."); return; }
          if (pt > 0.5) { chain.push(aa); const b = api.sphere(0.22, aaColor(aa), { rough: 0.3 }); beads.push(b); phase = 2; pt = 0; }
        } else if (phase === 2) { // translocation by one codon
          if (pt > 0.7) { step++; phase = 0; pt = 0; const old = tr.filter((q) => q.k < step - 1); old.forEach((q) => { q.leave = true; }); if (step * 3 + 3 > mrna.length) { done = true; api.caption(mut ? "Ribosome reached the end of the part shown (the real protein is 147 amino acids long)." : "End of message."); } }
        }
        tr.forEach((q) => { if (q.leave) { q.g.position.add(V(-dt * 1.5, dt * 2.2, 0)); } else if (q.k < step) q.g.position.lerp(V(codonX(q.k), 0.2, 0), 0.12); });
        tr = tr.filter((q) => { if (q.g.position.y > 6) { api.root.remove(q.g); return false; } return true; });
        // growing polypeptide snakes out of the exit tunnel
        const exit = V(ax - 3 * s, 2.1, 0);
        const pp = [];
        beads.forEach((b, k) => { const j = beads.length - 1 - k; const p = j === 0 ? exit.clone() : exit.clone().add(V(-0.25 * j + 0.35 * Math.sin(j * 0.9 + t * 0.6), 0.32 * j, 0.4 * Math.cos(j * 1.1 + t * 0.5))); b.position.lerp(p, 0.15); pp.push(b.position.clone()); });
        pep.setPoints(pp.length > 1 ? pp : []);
        api.set("cod", `${codon || "—"} → anticodon ${codon ? codon.split("").map((c) => ({ A: "U", U: "A", G: "C", C: "G" }[c])).join("") : ""}`);
        api.set("aa", aa === "*" ? "STOP" : `${AA3[aa] || "?"} (${aa})`);
        api.set("prot", chain.join("") || "—");
        if (mut) { const p = prot.replace("*", ""); api.set("cmp", p === normal.replace("*", "") ? "identical protein" : `${[...p].filter((c, i) => c !== normal[i]).length + Math.abs(p.length - normal.replace("*", "").length)} amino acid(s) differ · length ${p.length}`); }
      },
    };
  }

  function operon(api) {
    const { V, THREE } = api;
    api.view(V(0, 4, 14), V(0, 0.5, 0));
    const seg = [{ n: "Promoter", w: 1.6, c: 0x22c55e }, { n: "Operator", w: 1, c: 0xf472b6 }, { n: "lacZ", w: 3.4, c: 0x60a5fa }, { n: "lacY", w: 2, c: 0x818cf8 }, { n: "lacA", w: 1.6, c: 0xa78bfa }];
    let x0 = -5; const SX = {};
    seg.forEach((g) => { const m = api.cyl(0.32, g.w - 0.05, g.c, { pos: V(x0 + g.w / 2, -1, 0), rough: 0.35 }); m.rotation.z = Math.PI / 2; SX[g.n] = x0 + g.w / 2; api.label(g.n, V(x0 + g.w / 2, -1.7, 0), { cls: "xs" }); x0 += g.w; });
    api.cyl(0.12, 2.5, 0x94a3b8, { pos: V(-6.2, -1, 0) }).rotation.z = Math.PI / 2;
    const rep = api.sphere(1, 0xf87171, { rough: 0.4 }); rep.scale.set(0.75, 0.6, 0.6);
    api.label("lac repressor", rep, { cls: "xs", offset: V(0, 0.9, 0) });
    const pol = api.sphere(1, 0xa78bfa, { opacity: 0.6 }); pol.scale.set(0.9, 0.7, 0.7);
    const cap = api.sphere(0.32, 0xfbbf24, { pos: V(SX.Promoter - 0.4, -0.3, 0.3) });
    api.label("CAP–cAMP", cap, { cls: "xs", offset: V(0, 0.6, 0) });
    let lactose = true, glucose = false, lac = 40, enzymes = 0, polX = -7, transcribing = false;
    const LMAX = 60;
    const lacMesh = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 6), api.mat(0xfde68a), LMAX);
    const lp = Array.from({ length: LMAX }, () => V(api.rand(-6, 6), api.rand(1, 4), api.rand(-2.5, 2.5)));
    const mrnas = [], enz = [];
    api.readout("rep", "Repressor", { big: true }); api.readout("tx", "Transcription"); api.readout("lac", "Lactose left"); api.readout("enz", "β-galactosidase");
    const plot = api.plot({ title: "Operon output", series: [{ label: "lactose", color: "#fde68a" }, { label: "enzyme ×5", color: "#60a5fa" }], min: 0, max: 60, span: 400 });
    api.toggle("Lactose present", lactose, (v) => { lactose = v; if (v) lac = 40; else lac = 0; });
    api.toggle("Glucose present", glucose, (v) => (glucose = v));
    let frame = 0;
    return {
      update(dt, t) {
        const repOff = lactose && lac > 0.5; // allolactose binds and removes the repressor
        rep.position.lerp(repOff ? V(SX.Operator + 1.5, 2.4, 1.2) : V(SX.Operator, -0.35, 0), 0.05);
        cap.visible = !glucose;
        const rate = repOff ? (glucose ? 0.25 : 1) : 0;
        if (!transcribing && rate > 0 && Math.random() < dt * rate * 1.4) { transcribing = true; polX = SX.Promoter; }
        if (transcribing) { polX += dt * 3; if (polX > x0) { transcribing = false; const pts = []; for (let i = 0; i < 20; i++) pts.push(V(SX.lacZ - 2 + i * 0.3, -0.2 + Math.sin(i * 0.6) * 0.2, 0.8)); mrnas.push({ m: api.tube(pts, 0.05, 0xfb923c, { radial: 6 }), life: 6 }); } }
        pol.visible = transcribing; pol.position.set(polX, -0.6, 0);
        for (let i = mrnas.length - 1; i >= 0; i--) { const m = mrnas[i]; m.life -= dt; m.m.position.y += dt * 0.4; if (Math.random() < dt * 1.2 && enzymes < 30) { enzymes++; const e = api.group(); for (let k = 0; k < 4; k++) api.sphere(0.2, 0x60a5fa, { parent: e, pos: V((k % 2) * 0.3, Math.floor(k / 2) * 0.3, 0) }); e.position.copy(m.m.position).add(V(api.rand(-2, 2), 1, 0)); enz.push({ g: e, v: V(api.gauss(), api.gauss(), api.gauss()) }); } if (m.life <= 0) { api.root.remove(m.m); mrnas.splice(i, 1); } }
        // β-galactosidase digests lactose; enzymes are slowly diluted/degraded
        lac = Math.max(0, lac - enzymes * 0.02 * dt * (lac > 0 ? 1 : 0));
        if (enzymes && Math.random() < dt * 0.08 * enzymes / 10) { enzymes--; const e = enz.pop(); api.root.remove(e.g); }
        enz.forEach((e) => { e.g.position.addScaledVector(e.v, dt * 0.3); e.g.position.clamp(V(-6, 0.5, -2.5), V(6, 4.5, 2.5)); e.v.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(0.1)).clampLength(0, 1); e.g.rotation.y += dt; });
        const nl = Math.round(lac);
        lp.forEach((p, i) => { p.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(0.03)); p.clamp(V(-6, 0.6, -2.5), V(6, 4.5, 2.5)); const M = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(t + i, i, 0)), i < nl ? V(0.2, 0.08, 0.2) : V(0, 0, 0)); lacMesh.setMatrixAt(i, M); });
        lacMesh.commit();
        api.set("rep", repOff ? "Off the operator (bound to allolactose)" : "Bound to the operator: genes OFF");
        api.set("tx", rate === 0 ? "off" : rate < 0.5 ? "low (glucose present, little cAMP)" : "high (CAP–cAMP boosts it)");
        api.set("lac", nl); api.set("enz", enzymes);
        if (++frame % 6 === 0) plot.push([lac, enzymes * 5]);
      },
    };
  }

  // ===================================================================== CELL DIVISION (mitosis · meiosis · tissue)
  L.register("division", (api, P) => {
    if (P.mode === "tissue") return tissue(api, P);
    const { V, THREE } = api;
    const meiosis = P.mode === "meiosis";
    api.view(V(0, 3, 13));
    let crossover = true, nondis = false;
    const cellM = api.mat(0xfda4af, { opacity: 0.12, depthWrite: false, side: "double" });
    const nucM = api.mat(0xa78bfa, { opacity: 0.12, depthWrite: false, side: "double" });
    const cells = Array.from({ length: 4 }, () => api.sphere(1, 0, { material: cellM }));
    const nucs = Array.from({ length: 4 }, () => api.sphere(1, 0, { material: nucM }));
    const poles = Array.from({ length: 8 }, () => api.cyl(0.06, 0.25, 0xe2e8f0, { glow: 0.3 }));
    // chromosomes: 2 homologous pairs (long & short), maternal (pink) / paternal (blue); each = 2 sister chromatids × 2 arm segments
    const H = [{ len: 1.5, mat: 1 }, { len: 1.5, mat: 0 }, { len: 0.9, mat: 1 }, { len: 0.9, mat: 0 }];
    const segGeo = new THREE.CapsuleGeometry(0.11, 1, 6, 12);
    const chrom = H.map((h, hi) => ({ ...h, hi, pair: hi >> 1, sis: [0, 1].map(() => ({ g: api.group(), top: null, bot: null })) }));
    chrom.forEach((c) => c.sis.forEach((s) => { s.top = new THREE.Mesh(segGeo, api.mat(c.mat ? 0xf472b6 : 0x60a5fa, { rough: 0.35 })); s.bot = new THREE.Mesh(segGeo, s.top.material.clone()); s.top.scale.y = s.bot.scale.y = c.len / 2 / 1.22; s.top.position.y = c.len / 4; s.bot.position.y = -c.len / 4; s.g.add(s.top, s.bot); api.root.add(s.g); s.cen = api.sphere(0.13, 0xe2e8f0, { parent: s.g }); }));
    const fibers = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 5), api.mat(0xe2e8f0, { opacity: 0.4 }), 16);
    const stage = { };
    const PH = meiosis
      ? ["Interphase (DNA copied)", "Prophase I: homologs pair, crossing over", "Metaphase I: pairs line up", "Anaphase I: homologs separate", "Telophase I & cytokinesis", "Metaphase II", "Anaphase II: sisters separate", "Telophase II: 4 haploid cells"]
      : ["Interphase (DNA copied)", "Prophase: chromosomes condense", "Prometaphase: spindle attaches", "Metaphase: line up in the middle", "Anaphase: sisters pulled apart", "Telophase & cytokinesis"];
    const DUR = meiosis ? [2.5, 3, 2.5, 2.5, 2.5, 2.5, 2.5, 3.5] : [2.5, 2.5, 2.5, 2.5, 2.5, 3.5];
    const cyc = api.cycle(DUR);
    api.readout("ph", "Phase", { big: true }); api.readout("n", "Chromosomes per cell"); api.readout("cells", "Cells");
    if (meiosis) { api.toggle("Crossing over", true, (v) => { crossover = v; }); }
    api.toggle("Nondisjunction (error)", false, (v) => (nondis = v));
    let lastLoop = -1, orient = [1, 1];
    const tmp = V();
    // where each sister chromatid goes in each phase: returns {pos, cell}
    const layout = (c, si, ph, p) => {
      const pairY = c.pair ? -0.9 : 0.9;
      const sis = si ? 1 : -1;
      const side = (c.mat ? 1 : -1) * orient[c.pair]; // which pole this homolog goes to in meiosis I
      const scatter = V(Math.sin(c.hi * 2.1 + si) * 1.1, Math.cos(c.hi * 1.7) * 1.0, Math.sin(c.hi * 3.3) * 0.6);
      if (!meiosis) {
        const err = nondis && c.hi === 0; // both sisters go to the same pole
        if (ph <= 1) return { pos: scatter.clone().add(V(sis * 0.14, 0, 0)), cond: ph === 0 ? 0 : p };
        if (ph === 2) return { pos: scatter.clone().lerp(V(0, c.hi * 0.7 - 1.05, 0), p * 0.5).add(V(sis * 0.14, 0, 0)), cond: 1 };
        if (ph === 3) return { pos: V(sis * 0.14, c.hi * 0.7 - 1.05, 0), cond: 1 };
        const to = (err ? 1 : sis) * 2.6;
        if (ph === 4) return { pos: V(api.lerp(sis * 0.14, to, api.ease(p)), c.hi * 0.7 - 1.05, 0), cond: 1, pole: true };
        return { pos: V(to + (to > 0 ? 0.6 : -0.6) * 0, c.hi * 0.6 - 0.9, 0), cond: 1 - p * 0.8 };
      }
      const err = nondis && c.pair === 0;
      if (ph === 0) return { pos: scatter.clone().add(V(sis * 0.14, 0, 0)), cond: 0 };
      if (ph === 1) return { pos: scatter.clone().lerp(V((c.mat ? 0.18 : -0.18), pairY, 0), api.ease(p)).add(V(0, 0, sis * 0.14)), cond: p, syn: p };
      if (ph === 2) return { pos: V(side * 0.3, pairY, sis * 0.14), cond: 1 };
      const pole1 = (err ? 1 : side) * 2.6;
      if (ph === 3) return { pos: V(api.lerp(side * 0.3, pole1, api.ease(p)), pairY, sis * 0.14), cond: 1, pole: true };
      if (ph === 4) return { pos: V(pole1, pairY * 0.8, sis * 0.14), cond: 1 };
      if (ph === 5) return { pos: V(pole1 + sis * 0.14, pairY * 0.8, 0), cond: 1 };
      const y = sis * 2.0;
      if (ph === 6) return { pos: V(pole1 + c.pair * 0.4 - 0.2, api.lerp(pairY * 0.4, y, api.ease(p)), 0), cond: 1, pole2: true };
      return { pos: V(pole1 + c.pair * 0.4 - 0.2, y, 0), cond: 1 - p * 0.6 };
    };
    return {
      update(dt, t) {
        const { i: ph, p } = cyc(t);
        const loop = Math.floor(t / DUR.reduce((a, b) => a + b, 0));
        if (loop !== lastLoop) {
          lastLoop = loop; orient = [Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5 ? 1 : -1]; // independent assortment
          // crossing over: swap bottom-arm color between non-sister chromatids
          chrom.forEach((c) => c.sis.forEach((s) => s.bot.material.color.setHex(c.mat ? 0xf472b6 : 0x60a5fa)));
        }
        if (meiosis && crossover && ph === 1 && p > 0.6) { [0, 1].forEach((pr) => { const a = chrom[pr * 2], b = chrom[pr * 2 + 1]; a.sis[1].bot.material.color.setHex(0x60a5fa); b.sis[0].bot.material.color.setHex(0xf472b6); }); }
        api.set("ph", PH[ph]);
        // cells and nuclei
        const two = meiosis ? ph >= 4 : ph >= 5;
        const four = meiosis && ph >= 7;
        const split = (meiosis ? ph === 4 : ph === 5) ? api.ease(p) : two ? 1 : 0;
        const split2 = four ? api.ease(p) : 0;
        cells.forEach((c, k) => {
          if (!two) { c.visible = k === 0; c.position.set(0, 0, 0); c.scale.set(3.3 + 0.4 * (ph >= 3 ? 1 : 0), 3, 3); return; }
          const sx = k % 2 ? 1 : -1;
          if (!four) { c.visible = k < 2; c.position.set(sx * 1.7 * split + (k < 2 ? 0 : 0), 0, 0); c.scale.set(3.4 - 1.3 * split, 3 - 0.6 * split, 3 - 0.6 * split); return; }
          const sy = k < 2 ? 1 : -1; c.visible = true; c.position.set(sx * 2.6, sy * 1.5 * split2, 0); c.scale.set(1.9, 2.4 - 1.0 * split2, 1.9);
        });
        nucs.forEach((n, k) => { const show = ph === 0 || (!meiosis && ph === 5 && p > 0.4) || (meiosis && ph === 7 && p > 0.4); n.visible = show && (ph === 0 ? k === 0 : meiosis ? true : k < 2); if (ph === 0) { n.position.set(0, 0, 0); n.scale.setScalar(1.9); } else { n.scale.setScalar(meiosis ? 0.9 : 1.2); n.position.copy(cells[k].position); } });
        // spindle poles
        const pl = meiosis && ph >= 5 ? [V(-2.6, 2.4, 0), V(-2.6, -2.4, 0), V(2.6, 2.4, 0), V(2.6, -2.4, 0)] : ph >= 2 || (!meiosis && ph >= 2) || (meiosis && ph >= 1) ? [V(-3.1, 0, 0), V(3.1, 0, 0)] : [];
        poles.forEach((m, k) => { const q = pl[k >> 1]; m.visible = !!q && ph !== 0; if (q) { m.position.copy(q); m.rotation.set(k % 2 ? Math.PI / 2 : 0, 0, k % 2 ? 0 : Math.PI / 2); } });
        let fi = 0;
        const counts = { };
        chrom.forEach((c) => c.sis.forEach((s, si) => {
          const L = layout(c, si, ph, p);
          s.g.position.lerp(L.pos, 0.2);
          const cond = 0.35 + 0.65 * L.cond;
          s.g.scale.set(1 / cond * 0.9, cond, 1 / cond * 0.9);
          s.g.rotation.z = Math.sin(t * 0.7 + c.hi + si) * (1 - L.cond) * 1.2;
          s.g.rotation.x = (1 - L.cond) * Math.sin(t + c.hi) * 0.8;
          // spindle fibers to the nearest pole
          if (pl.length && fi < 16 && ph >= 2 && (!meiosis || ph !== 4)) {
            let best = pl[0]; pl.forEach((q) => { if (q.distanceTo(s.g.position) < best.distanceTo(s.g.position)) best = q; });
            fibers.rodAt(fi++, best, s.g.position, 0.015);
          }
        }));
        for (; fi < 16; fi++) fibers.hide(fi); fibers.commit();
        const nCells = four ? 4 : two ? 2 : 1;
        api.set("cells", nCells);
        if (!meiosis) api.set("n", ph >= 5 ? (nondis ? "5 and 3 (aneuploid!)" : "4 and 4 (2n = 4)") : "4 (2n), each as 2 sister chromatids");
        else api.set("n", ph <= 3 ? "4 (2n): 2 homologous pairs" : ph < 7 ? (nondis ? "3 and 1 (error)" : "2 (n) per cell, still doubled") : nondis ? "uneven: some gametes n+1, some n−1" : "2 (n) per gamete");
      },
    };
  });

  // Tissue: cells divide on a dish; checkpoints + contact inhibition vs. cancer
  function tissue(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 9, 10));
    const dish = api.cyl(6, 0.15, 0x334155, { pos: V(0, -0.1, 0), opacity: 0.6 }); api.cyl(6.05, 0.6, 0x93c5fd, { pos: V(0, 0.2, 0), opacity: 0.12, open: true, side: "double" });
    const MAXN = 320;
    const mesh = api.instanced(new THREE.SphereGeometry(1, 16, 12), api.mat(0xffffff, { rough: 0.35 }), MAXN);
    let cells = [], gf = 1, p53 = true, mutate = false;
    const add = (p, cancer) => { if (cells.length >= MAXN) return; cells.push({ p, v: V(), clock: api.rand(0, 1), cancer, r: 0.32 }); };
    const reset = () => { cells = []; for (let i = 0; i < 6; i++) add(V(api.rand(-1, 1), 0.32, api.rand(-1, 1)), false); };
    reset();
    api.readout("n", "Cells", { big: true }); api.readout("c", "Cancer cells", { color: "#f87171" }); api.readout("ph", "Cell cycle");
    const plot = api.plot({ title: "Population", series: [{ label: "normal", color: "#5eead4" }, { label: "cancer", color: "#f87171" }], min: 0, max: MAXN, span: 400 });
    api.slider({ label: "Growth factor signal", min: 0, max: 2, step: 0.1, value: gf, unit: "×" }, (v) => (gf = v));
    api.toggle("p53 checkpoint working", true, (v) => (p53 = v));
    api.button("Mutate one cell (oncogene)", () => { const c = cells[Math.floor(Math.random() * cells.length)]; if (c) c.cancer = true; mutate = true; });
    api.button("Reset dish", () => reset());
    let frame = 0;
    return {
      update(dt) {
        const n = cells.length;
        for (let i = 0; i < n; i++) {
          const a = cells[i]; let crowd = 0;
          for (let j = 0; j < n; j++) {
            if (i === j) continue; const b = cells[j];
            const dx = a.p.x - b.p.x, dy = a.p.y - b.p.y, dz = a.p.z - b.p.z, d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < 0.4096) { crowd++; const L = Math.sqrt(d2) || 1e-3, k = ((0.64 - L) * 8) / L; a.v.x += dx * k; a.v.y += dy * k; a.v.z += dz * k; }
          }
          const fr = a.p.length(); if (fr > 5.6) a.v.add(a.p.clone().multiplyScalar(-(fr - 5.6) * 4 / fr));
          // contact inhibition: normal cells stop dividing when surrounded; they also need growth factor
          const canDivide = a.cancer ? true : crowd < 5 && gf > 0.05;
          const speed = a.cancer ? 0.55 : 0.32 * gf;
          if (canDivide) a.clock += dt * speed;
          // G1/S checkpoint (p53): damaged cells that try to divide are stopped (apoptosis) if p53 works
          if (a.clock > 1) {
            a.clock = 0;
            if (a.cancer && p53 && Math.random() < 0.6) { a.dead = true; continue; }
            const d = V(api.gauss(), 0, api.gauss()).normalize().multiplyScalar(0.18);
            add(a.p.clone().add(d), a.cancer && Math.random() < 0.98); a.p.sub(d);
          }
          a.v.y -= dt * 6 * (a.cancer ? 0.3 : 1); // gravity; cancer cells pile up into a mound
        }
        cells = cells.filter((c) => !c.dead);
        cells.forEach((c) => { c.p.addScaledVector(c.v, dt); c.v.multiplyScalar(0.8); if (c.p.y < 0.32) { c.p.y = 0.32; c.v.y = 0; } if (!c.cancer && c.p.y > 0.4) c.p.y -= dt; });
        cells.forEach((c, i) => { mesh.ball(i, c.p, 0.3); mesh.color(i, c.cancer ? 0xf87171 : 0x5eead4); });
        for (let i = cells.length; i < MAXN; i++) mesh.hide(i);
        mesh.commit();
        const nc = cells.filter((c) => c.cancer).length;
        api.set("n", cells.length); api.set("c", nc);
        api.set("ph", nc && !p53 ? "Checkpoints failing: uncontrolled division" : cells.length > 60 && !nc ? "Contact inhibition: dividing only at edges" : gf < 0.05 ? "G₀: no growth signal, cells rest" : "Dividing normally");
        if (++frame % 6 === 0) plot.push([cells.length - nc, nc]);
      },
    };
  }

  // ===================================================================== GENETIC CROSSES
  L.register("cross", (api, P) => {
    const { V, THREE } = api;
    let mode = P.mode || "mono", rf = 0.17;
    api.view(V(0, 7, 12), V(0, 0.5, 0));
    let g = api.group();
    let kids = [], counts = {}, classes = [], timer = 0, binsM = [], tiles = [], labs = [];
    const seedGeo = { round: new THREE.SphereGeometry(1, 20, 14), wrinkled: (() => { const gg = new THREE.IcosahedronGeometry(1, 2); const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.18 * Math.sin(v.x * 7) * Math.cos(v.y * 6 + v.z * 5)); p.setXYZ(i, v.x, v.y, v.z); } gg.computeVertexNormals(); return gg; })() };
    const MODES = {
      mono: { p1: "Aa", p2: "Aa", genes: 1, title: "Aa × Aa (seed color)", classes: [["Yellow", 3], ["Green", 1]], pheno: (g) => (g.includes("A") ? "Yellow" : "Green") },
      test: { p1: "Aa", p2: "aa", genes: 1, title: "Testcross Aa × aa", classes: [["Yellow", 1], ["Green", 1]], pheno: (g) => (g.includes("A") ? "Yellow" : "Green") },
      di: { p1: "AaBb", p2: "AaBb", genes: 2, title: "AaBb × AaBb (color, shape)", classes: [["Yellow round", 9], ["Yellow wrinkled", 3], ["Green round", 3], ["Green wrinkled", 1]], pheno: (g) => `${g.includes("A") ? "Yellow" : "Green"} ${g.includes("B") ? "round" : "wrinkled"}` },
      linked: { p1: "AB/ab", p2: "ab/ab", genes: 2, title: "Linked genes: AB/ab × ab/ab", classes: [["Yellow round", 1], ["Green wrinkled", 1], ["Yellow wrinkled", 0], ["Green round", 0]], pheno: (g) => `${g.includes("A") ? "Yellow" : "Green"} ${g.includes("B") ? "round" : "wrinkled"}` },
    };
    const gametes = (pg, linked) => {
      if (linked) { if (pg === "ab/ab") return () => "ab"; return () => (Math.random() < rf ? (Math.random() < 0.5 ? "Ab" : "aB") : Math.random() < 0.5 ? "AB" : "ab"); }
      const genes = pg.length / 2;
      return () => { let s = ""; for (let k = 0; k < genes; k++) s += pg[k * 2 + (Math.random() < 0.5 ? 0 : 1)]; return s; };
    };
    const chi = () => {
      const m = MODES[mode], total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
      const ex = mode === "linked" ? [(1 - rf) / 2, (1 - rf) / 2, rf / 2, rf / 2] : m.classes.map((c) => c[1] / m.classes.reduce((a, b) => a + b[1], 0));
      let x2 = 0; m.classes.forEach(([n], i) => { const e = ex[i] * total; if (e > 0) x2 += (((counts[n] || 0) - e) ** 2) / e; });
      return { x2, df: m.classes.length - 1, crit: [0, 3.84, 5.99, 7.81][m.classes.length - 1], total };
    };
    const reset = () => {
      api.root.remove(g); g = api.group(); kids = []; counts = {}; timer = 0; binsM = []; tiles = []; labs.forEach((l) => l.remove()); labs = [];
      const lbl = (...a) => { const l = api.label(...a); labs.push(l); return l; };
      const m = MODES[mode];
      classes = m.classes.map((c) => c[0]);
      classes.forEach((c, i) => { const x = (i - (classes.length - 1) / 2) * 2.4; api.cyl(0.85, 0.06, 0x334155, { parent: g, pos: V(x, 0, 2), opacity: 0.8 }); api.cyl(0.85, 4, 0x93c5fd, { parent: g, pos: V(x, 2, 2), opacity: 0.07, open: true, side: "double", depthWrite: false }); binsM.push(lbl(c, V(x, -0.5, 3.1), { cls: "xs" })); });
      // 3D Punnett square
      const linked = mode === "linked";
      const g1 = linked ? ["AB", "ab", "Ab", "aB"] : [...new Set(Array.from({ length: 64 }, gametes(m.p1)))].sort();
      const g2 = linked ? ["ab"] : [...new Set(Array.from({ length: 64 }, gametes(m.p2)))].sort();
      const S = 0.7, ox = -(g2.length * S) / 2, oz = -3.6 - g1.length * S;
      g1.forEach((a, i) => g2.forEach((b, j) => {
        const geno = a + b; const ph = m.pheno(geno);
        const tile = api.box(S * 0.92, 0.12, S * 0.92, colorOf(ph), { parent: g, pos: V(ox + (j + 0.5) * S, 0, oz + (i + 0.5) * S), opacity: 0.55 });
        tiles.push({ key: [a, b].map((x) => x.split("").sort().join("")).join("|"), m: tile, a, b, flash: 0 });
      }));
      g1.forEach((a, i) => lbl(a, V(ox - 0.4, 0, oz + (i + 0.5) * S), { cls: "xs" }));
      g2.forEach((b, j) => lbl(b, V(ox + (j + 0.5) * S, 0, oz - 0.4), { cls: "xs" }));
      lbl(linked ? "Gametes (with recombinants)" : "Punnett square", V(ox + g2.length * S / 2, 0.4, oz - 0.9), { cls: "am" });
      api.set("cross", m.title);
    };
    function colorOf(ph) { return ph.startsWith("Yellow") ? 0xfacc15 : 0x65a30d; }
    api.readout("cross", "Cross", { big: true }); api.readout("n", "Offspring"); api.readout("obs", "Observed"); api.readout("chi", "Chi-square test");
    api.choice("Cross", [{ value: "mono", label: "Aa × Aa" }, { value: "test", label: "Aa × aa" }, { value: "di", label: "AaBb × AaBb" }, { value: "linked", label: "Linked" }], mode, (v) => { mode = v; reset(); });
    if (true) api.slider({ label: "Recombination frequency (linked)", min: 0, max: 0.5, step: 0.01, value: rf, fmt: (v) => Math.round(v * 100) + "% (" + Math.round(v * 100) + " map units)" }, (v) => { rf = v; if (mode === "linked") reset(); });
    let speed = 6;
    api.slider({ label: "Offspring per second", min: 1, max: 30, step: 1, value: speed }, (v) => (speed = v));
    api.button("Clear", () => reset());
    reset();
    return {
      update(dt, t) {
        const m = MODES[mode];
        timer += dt * speed;
        while (timer > 1 && kids.length < 600) {
          timer -= 1;
          const linked = mode === "linked";
          const a = gametes(m.p1, linked)(), b = gametes(m.p2, linked)();
          const geno = a + b, ph = m.pheno(geno);
          counts[ph] = (counts[ph] || 0) + 1;
          const tk = [a, b].map((x) => x.split("").sort().join("")).join("|");
          const tile = tiles.find((q) => q.key === tk || (q.a === a && q.b === b)); if (tile) tile.flash = 1;
          const bi = classes.indexOf(ph), x = (bi - (classes.length - 1) / 2) * 2.4;
          const wr = ph.includes("wrinkled");
          const seed = new THREE.Mesh(wr ? seedGeo.wrinkled : seedGeo.round, api.mat(colorOf(ph), { rough: wr ? 0.7 : 0.25, flat: wr })); seed.scale.setScalar(0.13);
          const start = tile ? tile.m.position.clone().add(V(0, 0.4, 0)) : V(0, 2, -3);
          seed.position.copy(start); g.add(seed);
          const k = (counts[ph] || 1) - 1, lvl = Math.floor(k / 12), ang = (k % 12) * 0.52 + lvl * 0.26;
          kids.push({ m: seed, from: start, to: V(x + Math.cos(ang) * 0.55, 0.15 + lvl * 0.04, 2 + Math.sin(ang) * 0.55), s: 0 });
        }
        kids.forEach((q) => { if (q.s < 1) { q.s = Math.min(1, q.s + dt * 1.6); const p = q.from.clone().lerp(q.to, q.s); p.y += Math.sin(q.s * Math.PI) * 2; q.m.position.copy(p); } });
        tiles.forEach((tl) => { tl.flash = Math.max(0, tl.flash - dt * 3); tl.m.material.emissive.setHex(0xffffff); tl.m.material.emissiveIntensity = tl.flash * 0.5; });
        const c = chi();
        api.set("n", c.total > 1 ? c.total : kids.length);
        api.set("obs", classes.map((n) => counts[n] || 0).join(" : "));
        api.set("chi", c.total < 20 ? "need more offspring…" : `χ² = ${c.x2.toFixed(2)} (df ${c.df}, critical ${c.crit}) → ${c.x2 < c.crit ? "fits the expected ratio" : "does NOT fit"}`);
        if (kids.length >= 600) api.caption("600 offspring. Press Clear to run it again.");
      },
    };
  });
})();
