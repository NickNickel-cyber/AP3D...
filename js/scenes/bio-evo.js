/*
 * Biology 3D scenes, part 3: evolution and ecology.
 * - selection: peppered moths on bark; birds take the moths they can see; survivors breed (dominant dark allele)
 * - drift: Wright–Fisher sampling of a diploid population (bottleneck, gene flow, selection)
 * - phylo: a birth–death process grows a 3D tree of life; mass extinctions prune it
 * - population: logistic growth, Lotka–Volterra predator–prey and competition, integrated with RK4
 * - trophic: the 10% rule for energy transfer; biomagnification of a persistent toxin
 */
(function () {
  const L = window.Lucid3D;

  // ===================================================================== NATURAL SELECTION (peppered moths)
  L.register("selection", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 3, 12), V(0, 2.5, 0));
    let sooty = P.bark === "sooty", N = 60, strength = 0.8, gen = 0, phase = "land", pt = 0;
    const trunk = api.cyl(2.6, 9, 0xd6d3d1, { pos: V(0, 3, -2.2), rough: 0.9, seg: 48 });
    // lichen / soot blotches on the bark
    const blot = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0xffffff, { rough: 1 }), 160);
    for (let i = 0; i < 160; i++) { const a = api.rand(-1.4, 1.4), y = api.rand(-1.3, 7.3); blot.ball(i, V(Math.sin(a) * 2.58, y, -2.2 + Math.cos(a) * 2.58), api.rand(0.1, 0.32)); }
    const ground = api.cyl(7, 0.2, 0x3f6212, { pos: V(0, -1.6, 0), rough: 1 });
    const paint = () => { trunk.material.color.setHex(sooty ? 0x292524 : 0xd6d3d1); for (let i = 0; i < 160; i++) blot.color(i, sooty ? (i % 3 ? 0x1c1917 : 0x44403c) : i % 2 ? 0xa3b18a : 0xe7e5e4); blot.commit(); };
    paint();
    const wingGeo = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0.42, 0.12, 0), V(0.3, -0.22, 0)]); wingGeo.setIndex([0, 1, 2]); wingGeo.computeVertexNormals();
    const DARK = 0x1c1917, LIGHT = 0xe7e5e4;
    let moths = [];
    const mkMoth = (geno) => {
      const g = api.group(); const dark = geno.includes("D");
      const m = api.mat(dark ? DARK : LIGHT, { rough: 0.8, side: "double" });
      const w1 = new THREE.Mesh(wingGeo, m), w2 = new THREE.Mesh(wingGeo, m); w2.scale.x = -1; g.add(w1, w2);
      api.cyl(0.04, 0.3, dark ? 0x0c0a09 : 0x78716c, { parent: g, pos: V(0, -0.05, 0.01) });
      const a = api.rand(-1.2, 1.2), y = api.rand(-0.8, 7);
      const spot = V(Math.sin(a) * 2.63, y, -2.2 + Math.cos(a) * 2.63);
      g.position.set(api.rand(-6, 6), api.rand(8, 10), api.rand(2, 4));
      g.lookAt(spot.clone().add(V(Math.sin(a), 0, Math.cos(a))));
      return { g, w1, w2, geno, dark, spot, a, alive: true, eaten: 0 };
    };
    const birds = [];
    const mkBird = () => { const g = api.group(); const body = api.sphere(0.25, 0x57534e, { parent: g }); body.scale.set(1, 0.8, 1.6); api.mesh(new THREE.ConeGeometry(0.06, 0.2, 6), 0xf59e0b, { parent: g, pos: V(0, 0, 0.45) }).rotation.x = Math.PI / 2; const wl = api.box(0.7, 0.04, 0.3, 0x44403c, { parent: g, pos: V(-0.4, 0.05, 0) }), wr = api.box(0.7, 0.04, 0.3, 0x44403c, { parent: g, pos: V(0.4, 0.05, 0) }); g.position.set(api.rand(-7, 7), 9, 6); return { g, wl, wr, target: null, t: 0 }; };
    for (let i = 0; i < 3; i++) birds.push(mkBird());
    // start in Hardy-Weinberg proportions with p(D) = 0.1
    const seed = (p) => { moths.forEach((m) => api.root.remove(m.g)); moths = []; for (let i = 0; i < N; i++) moths.push(mkMoth((Math.random() < p ? "D" : "d") + (Math.random() < p ? "D" : "d"))); };
    seed(sooty ? 0.08 : 0.5);
    api.readout("gen", "Generation", { big: true }); api.readout("p", "Dark allele frequency (D)"); api.readout("ph", "Dark moths"); api.readout("st", "Now");
    const plot = api.plot({ title: "Frequency of the dark allele", series: [{ label: "p(D)", color: "#a8a29e" }], min: 0, max: 1, span: 60, xFill: true });
    api.choice("Bark", [{ value: "light", label: "Clean (lichen)" }, { value: "sooty", label: "Sooty (industrial)" }], sooty ? "sooty" : "light", (v) => { sooty = v === "sooty"; paint(); });
    api.slider({ label: "Bird eyesight (selection strength)", min: 0, max: 1, step: 0.05, value: strength }, (v) => (strength = v));
    api.button("Restart population", () => { gen = 0; plot.clear(); seed(sooty ? 0.08 : 0.5); phase = "land"; pt = 0; });
    const freq = () => { let d = 0; moths.forEach((m) => { if (m.alive) d += (m.geno.match(/D/g) || []).length; }); const n = moths.filter((m) => m.alive).length; return n ? d / (2 * n) : 0; };
    plot.push([freq()]);
    return {
      update(dt, t) {
        pt += dt;
        const vis = (m) => (m.dark !== sooty ? 1 : 0.15) * strength + 0.02; // contrast against the bark
        moths.forEach((m) => {
          if (!m.alive) { m.g.position.y -= dt * 4; m.g.scale.multiplyScalar(0.95); return; }
          const flap = phase === "land" ? Math.sin(t * 25 + m.a * 10) * 0.8 : 0.05 * Math.sin(t * 2 + m.a);
          m.w1.rotation.y = flap; m.w2.rotation.y = -flap;
          if (phase === "land") m.g.position.lerp(m.spot, 0.05);
        });
        if (phase === "land" && pt > 2) { phase = "hunt"; pt = 0; }
        if (phase === "hunt") {
          birds.forEach((b) => {
            b.wl.rotation.z = Math.sin(t * 14) * 0.6; b.wr.rotation.z = -Math.sin(t * 14) * 0.6;
            if (!b.target) {
              // pick a moth weighted by how visible it is
              const live = moths.filter((m) => m.alive && !m.claimed); const tot = live.reduce((s, m) => s + vis(m), 0); let r = Math.random() * tot;
              b.target = live.find((m) => (r -= vis(m)) <= 0) || null; if (b.target) b.target.claimed = true;
            }
            if (b.target) { b.g.position.lerp(b.target.g.position.clone().add(V(0, 0.2, 0.4)), 0.07); b.g.lookAt(b.target.g.position); if (b.g.position.distanceTo(b.target.g.position) < 0.6) { b.target.alive = false; b.target = null; } }
          });
          if (moths.filter((m) => !m.alive).length >= N * 0.5 || pt > 6) { phase = "breed"; pt = 0; birds.forEach((b) => { if (b.target) b.target.claimed = false; b.target = null; }); }
        } else birds.forEach((b) => { b.g.position.lerp(V(b.g.position.x, 10, 7), 0.03); b.wl.rotation.z = Math.sin(t * 14) * 0.6; b.wr.rotation.z = -Math.sin(t * 14) * 0.6; });
        if (phase === "breed" && pt > 1.2) {
          // survivors mate at random; each parent passes on one allele (Mendel), population returns to N
          const live = moths.filter((m) => m.alive);
          const kids = [];
          for (let i = 0; i < N && live.length; i++) { const a = live[Math.floor(Math.random() * live.length)], b = live[Math.floor(Math.random() * live.length)]; kids.push(a.geno[Math.random() < 0.5 ? 0 : 1] + b.geno[Math.random() < 0.5 ? 0 : 1]); }
          moths.forEach((m) => api.root.remove(m.g)); moths = kids.map(mkMoth);
          gen++; phase = "land"; pt = 0; plot.push([freq()]);
          if (gen >= 60) { gen = 0; plot.clear(); plot.push([freq()]); }
        }
        const live = moths.filter((m) => m.alive);
        api.set("gen", gen); api.set("p", freq().toFixed(2)); api.set("ph", `${live.filter((m) => m.dark).length} of ${live.length}`);
        api.set("st", phase === "land" ? "Moths settle on the bark" : phase === "hunt" ? "Birds hunt the moths they can see" : "Survivors reproduce");
      },
    };
  });

  // ===================================================================== POPULATION GENETICS (Hardy–Weinberg · drift)
  L.register("drift", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 6, 12), V(0, 0.5, 0));
    const hw = P.mode === "hw";
    let N = hw ? 200 : 40, p0 = 0.5, m = 0, s = 0, gen = 0, auto = true, tt = 0;
    const MAXN = 200;
    const jar = api.cyl(3.6, 4.2, 0x93c5fd, { opacity: 0.08, open: true, side: "double", depthWrite: false, pos: V(0, 1.6, 0) });
    api.cyl(3.6, 0.1, 0x334155, { pos: V(0, -0.5, 0) });
    const al = api.instanced(new THREE.SphereGeometry(1, 12, 8), api.mat(0xffffff, { rough: 0.3 }), MAXN * 2);
    const link = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 6), api.mat(0xcbd5e1), MAXN);
    const REPS = 4; let pops = [];
    const COL = ["#5eead4", "#f472b6", "#fbbf24", "#a78bfa"];
    const mk = (p) => Array.from({ length: N }, () => [Math.random() < p ? 1 : 0, Math.random() < p ? 1 : 0]);
    const reset = () => { gen = 0; pops = Array.from({ length: REPS }, () => mk(p0)); plot.clear(); push(); };
    const freq = (pop) => pop.reduce((a, g) => a + g[0] + g[1], 0) / (2 * pop.length);
    api.readout("gen", "Generation", { big: true }); api.readout("p", "p (A) · q (a)"); api.readout("geno", "AA : Aa : aa observed"); api.readout("exp", "Hardy–Weinberg expects");
    const plot = api.plot({ title: "Allele frequency p in 4 separate populations", series: COL.map((c, i) => ({ label: i ? `pop ${i + 1}` : "shown in 3D", color: c })), min: 0, max: 1, span: 100, xFill: true });
    const push = () => plot.push(pops.map(freq));
    api.slider({ label: "Population size (N)", min: 4, max: MAXN, step: 1, value: N }, (v) => (N = v));
    if (!hw) { api.slider({ label: "Gene flow (migrants from p = 0.5)", min: 0, max: 0.2, step: 0.01, value: m }, (v) => (m = v)); }
    api.slider({ label: "Selection against aa", min: 0, max: 0.6, step: 0.05, value: s }, (v) => (s = v));
    if (!hw) api.button("Bottleneck (N = 5 for one generation)", () => { pops = pops.map((pop) => { const k = []; for (let i = 0; i < 5; i++) k.push(pop[Math.floor(Math.random() * pop.length)]); return k; }); });
    api.button("Reset", () => reset());
    const next = (pop) => {
      // Wright–Fisher: each child draws one allele from each of two random parents (weighted by fitness)
      const w = pop.map((g) => (g[0] + g[1] === 0 ? 1 - s : 1)); const tw = w.reduce((a, b) => a + b, 0);
      const pick = () => { let r = Math.random() * tw; for (let i = 0; i < pop.length; i++) if ((r -= w[i]) <= 0) return pop[i]; return pop[pop.length - 1]; };
      const kids = [];
      for (let i = 0; i < N; i++) {
        if (Math.random() < m) { kids.push([Math.random() < 0.5 ? 1 : 0, Math.random() < 0.5 ? 1 : 0]); continue; }
        const a = pick(), b = pick(); kids.push([a[Math.random() < 0.5 ? 0 : 1], b[Math.random() < 0.5 ? 0 : 1]]);
      }
      return kids;
    };
    const slots = Array.from({ length: MAXN }, (_, i) => { const r = 3.1 * Math.sqrt((i + 0.5) / MAXN), a = i * 2.39996; return V(Math.cos(a) * r, 0, Math.sin(a) * r); });
    reset();
    let shake = 0;
    return {
      update(dt, t) {
        tt += dt;
        if (tt > (hw ? 0.9 : 0.6)) { tt = 0; pops = pops.map(next); gen++; shake = 1; push(); if (gen >= 100) reset(); }
        shake = Math.max(0, shake - dt * 3);
        const pop = pops[0];
        for (let i = 0; i < MAXN; i++) {
          if (i >= pop.length) { al.hide(i * 2); al.hide(i * 2 + 1); link.hide(i); continue; }
          const base = slots[i].clone(); base.y = 0.1 + Math.abs(Math.sin(i * 1.3 + t * 9)) * shake * 1.5 + Math.floor(i / 40) * 0.0;
          const a = base.clone().add(V(-0.09, 0, 0)), b = base.clone().add(V(0.09, 0, 0));
          al.ball(i * 2, a, 0.1); al.color(i * 2, pop[i][0] ? 0x5eead4 : 0xf472b6);
          al.ball(i * 2 + 1, b, 0.1); al.color(i * 2 + 1, pop[i][1] ? 0x5eead4 : 0xf472b6);
          link.rodAt(i, a, b, 0.03);
        }
        al.commit(); link.commit();
        const p = freq(pop), q = 1 - p, n = pop.length;
        const AA = pop.filter((g) => g[0] + g[1] === 2).length, Aa = pop.filter((g) => g[0] + g[1] === 1).length, aa = n - AA - Aa;
        api.set("gen", gen); api.set("p", `${p.toFixed(2)} · ${q.toFixed(2)}`);
        api.set("geno", `${AA} : ${Aa} : ${aa}`);
        api.set("exp", `${Math.round(p * p * n)} : ${Math.round(2 * p * q * n)} : ${Math.round(q * q * n)}  (p², 2pq, q²)`);
        api.caption(p === 0 || p === 1 ? `<b>Fixation.</b> One allele has been lost by chance in the population shown.` : hw ? "Large population, random mating, no selection, migration or mutation: frequencies barely move." : "");
      },
    };
  });

  // ===================================================================== PHYLOGENY (birth–death tree in 3D)
  L.register("phylo", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 4, 15), V(0, 3.5, 0));
    api.controls.autoRotate = true; api.controls.autoRotateSpeed = 0.4;
    let lam = 0.55, mu = 0.12, T = 0, maxT = 9, g = api.group(), lineages = [], segs = [], extinctT = -1, nSpec = 0, nExt = 0;
    const SC = 0.9; // height per time unit
    const reset = () => {
      api.root.remove(g); g = api.group(); T = 0; nSpec = 0; nExt = 0; extinctT = -1;
      lineages = [{ x: 0, z: 0, t0: 0, trait: 0.5, alive: true, from: V(0, 0, 0), tip: null }];
      segs = [];
      lineages[0].tip = api.sphere(0.12, 0x5eead4, { parent: g, glow: 0.6 });
      lineages[0].rod = api.rod(V(), V(0, 0.01, 0), 0.04, 0x5eead4, { parent: g });
    };
    const hue = (tr) => new THREE.Color().setHSL(0.45 + tr * 0.5, 0.75, 0.6).getHex();
    api.readout("n", "Living species", { big: true }); api.readout("sp", "Speciation events"); api.readout("ex", "Extinctions"); api.readout("t", "Time");
    const plot = api.plot({ title: "Number of species (diversity)", series: [{ label: "species", color: "#5eead4" }], min: 0, max: 60, span: 400 });
    api.slider({ label: "Speciation rate", min: 0.1, max: 1, step: 0.05, value: lam }, (v) => (lam = v));
    api.slider({ label: "Background extinction rate", min: 0, max: 0.6, step: 0.02, value: mu }, (v) => (mu = v));
    api.button("Mass extinction (75%)", () => { lineages.filter((l) => l.alive).forEach((l) => { if (Math.random() < 0.75) kill(l); }); extinctT = T; api.caption("<b>Mass extinction.</b> Most lineages end at once. Survivors then diversify into the empty niches (adaptive radiation)."); }, { primary: true });
    api.button("Grow a new tree", () => { reset(); plot.clear(); });
    const kill = (l) => { l.alive = false; nExt++; l.tip.material.color.setHex(0x64748b); l.tip.material.emissive.setHex(0); l.rod.material.color.setHex(0x64748b); };
    reset();
    return {
      update(dt) {
        if (T >= maxT) return;
        const h = dt * 0.6; T += h;
        const alive = lineages.filter((l) => l.alive);
        alive.forEach((l) => {
          l.trait = api.clamp(l.trait + api.gauss() * Math.sqrt(h) * 0.15, 0, 1); // traits drift (Brownian motion)
          const top = V(l.x, T * SC, l.z);
          l.rod.set(l.from, top); l.tip.position.copy(top);
          l.rod.material.color.setHex(hue(l.trait)); l.tip.material.color.setHex(hue(l.trait));
          if (alive.length < 70 && Math.random() < lam * h) {
            // speciation: lineage splits into two daughter species that move apart
            l.alive = false; l.tip.visible = false; nSpec++;
            const ang = Math.random() * Math.PI * 2, d = 2.2 / (1 + T * 0.35);
            [-1, 1].forEach((sg) => {
              const nl = { x: l.x + Math.cos(ang) * d * sg, z: l.z + Math.sin(ang) * d * sg, t0: T, trait: l.trait, alive: true, from: top.clone() };
              api.rod(top, V(nl.x, T * SC, nl.z), 0.035, hue(l.trait), { parent: g });
              nl.from = V(nl.x, T * SC, nl.z);
              nl.tip = api.sphere(0.12, hue(l.trait), { parent: g, glow: 0.5 }); nl.rod = api.rod(nl.from, nl.from.clone().add(V(0, 0.01, 0)), 0.04, hue(l.trait), { parent: g });
              lineages.push(nl);
            });
          } else if (Math.random() < mu * h) kill(l);
        });
        const n = lineages.filter((l) => l.alive).length;
        if (n === 0) api.caption("<b>Every lineage went extinct.</b> Lower the extinction rate and grow a new tree.");
        api.set("n", n); api.set("sp", nSpec); api.set("ex", nExt); api.set("t", (T * 10).toFixed(0) + " million years");
        plot.push([n]);
      },
    };
  });

  // ===================================================================== POPULATION ECOLOGY (logistic · predator–prey · competition)
  L.register("population", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "logistic";
    api.view(V(0, 9, 12), V(0, 0, 0));
    const island = api.cyl(6.5, 0.6, 0x65a30d, { pos: V(0, -0.3, 0), rough: 0.9, seg: 64 });
    api.cyl(6.9, 0.5, 0xfde68a, { pos: V(0, -0.5, 0), rough: 1, seg: 64 });
    api.cyl(30, 0.2, 0x0c4a6e, { pos: V(0, -0.75, 0), opacity: 0.7, seg: 64 });
    for (let i = 0; i < 14; i++) { const a = api.rand(0, 6.28), r = api.rand(1, 5.8); const tr = api.group(); tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); api.cyl(0.08, 0.6, 0x78350f, { parent: tr, pos: V(0, 0.3, 0) }); api.mesh(new THREE.ConeGeometry(0.4, 1, 8), 0x166534, { parent: tr, pos: V(0, 1, 0) }); }
    const MAXA = 260;
    // animal meshes: body + head via two instanced spheres per species
    const sp = (color) => ({ body: api.instanced(new THREE.SphereGeometry(1, 12, 8), api.mat(color, { rough: 0.6 }), MAXA), head: api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(color, { rough: 0.6 }), MAXA), ears: api.instanced(new THREE.SphereGeometry(1, 6, 4), api.mat(color, { rough: 0.6 }), MAXA * 2), a: [] });
    const S = [sp(mode === "competition" ? 0xe5e7eb : 0xd6d3d1), sp(mode === "competition" ? 0xfbbf24 : 0xc2410c)];
    let r = 0.6, K = 180, logistic = true, x = mode === "predprey" ? [80, 12] : mode === "competition" ? [10, 10] : [4, 0];
    let a = 0.012, b = 0.1, c = 0.5, d = 0.004; // Lotka–Volterra
    let r2 = 0.5, K2 = 150, a12 = 0.7, a21 = 0.9;
    let tSim = 0;
    const f = (y) => {
      if (mode === "predprey") { const [H, Pp] = y; return [r * H * (1 - H / 600) - a * H * Pp, d * H * Pp - c * Pp]; }
      if (mode === "competition") { const [N1, N2] = y; return [r * N1 * (1 - (N1 + a12 * N2) / K), r2 * N2 * (1 - (N2 + a21 * N1) / K2)]; }
      const [N] = y; return [logistic ? r * N * (1 - N / K) : r * N, 0];
    };
    const rk4 = (y, h) => { const k1 = f(y), k2 = f(y.map((v, i) => v + h / 2 * k1[i])), k3 = f(y.map((v, i) => v + h / 2 * k2[i])), k4 = f(y.map((v, i) => v + h * k3[i])); return y.map((v, i) => Math.max(0, v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))); };
    const names = mode === "predprey" ? ["Hares", "Lynx"] : mode === "competition" ? ["Species 1", "Species 2"] : ["Rabbits", ""];
    api.readout("n0", names[0], { big: true, color: "#e7e5e4" }); if (names[1]) api.readout("n1", names[1], { color: "#fb923c" }); api.readout("dn", "Growth rate dN/dt"); api.readout("yr", "Time");
    const plot = api.plot({ title: mode === "predprey" ? "Predator–prey cycles" : mode === "competition" ? "Competition" : "Population size", series: [{ label: names[0], color: "#e7e5e4" }, ...(names[1] ? [{ label: names[1], color: "#fb923c" }] : []), ...(mode === "logistic" ? [{ label: "K", color: "#5eead4" }] : [])], min: 0, max: mode === "predprey" ? 260 : 260, span: 400 });
    if (mode === "logistic") {
      api.toggle("Limited resources (logistic)", true, (v) => (logistic = v));
      api.slider({ label: "Growth rate r", min: 0.1, max: 1.5, step: 0.05, value: r, unit: "/yr" }, (v) => (r = v));
      api.slider({ label: "Carrying capacity K", min: 40, max: 250, step: 5, value: K }, (v) => (K = v));
    } else if (mode === "predprey") {
      api.slider({ label: "Hare birth rate", min: 0.2, max: 1.2, step: 0.05, value: r }, (v) => (r = v));
      api.slider({ label: "Lynx hunting success", min: 0.004, max: 0.03, step: 0.001, value: a, dp: 3 }, (v) => (a = v));
      api.slider({ label: "Lynx death rate", min: 0.2, max: 1, step: 0.05, value: c }, (v) => (c = v));
    } else {
      api.slider({ label: "Effect of species 2 on 1 (α₁₂)", min: 0, max: 1.6, step: 0.05, value: a12 }, (v) => (a12 = v));
      api.slider({ label: "Effect of species 1 on 2 (α₂₁)", min: 0, max: 1.6, step: 0.05, value: a21 }, (v) => (a21 = v));
    }
    api.button("Restart", () => { x = mode === "predprey" ? [80, 12] : mode === "competition" ? [10, 10] : [4, 0]; tSim = 0; plot.clear(); });
    api.button("Disaster: lose half", () => { x = x.map((v) => v / 2); });
    const tmp = V();
    return {
      update(dt, t) {
        const h = dt * (mode === "predprey" ? 2.2 : 1.6);
        for (let k = 0; k < 4; k++) x = rk4(x, h / 4);
        tSim += h;
        if (tSim > 200) { tSim = 0; plot.clear(); }
        // sync animals to the solution: births appear, deaths vanish
        [0, 1].forEach((si) => {
          const s = S[si], want = Math.min(MAXA, Math.round(x[si] * (mode === "predprey" && si === 0 ? 0.6 : 1)));
          while (s.a.length < want) { const par = s.a[Math.floor(Math.random() * s.a.length)]; const ang = api.rand(0, 6.28), rr = 5.6 * Math.sqrt(Math.random()); s.a.push({ p: par ? par.p.clone().add(V(api.gauss() * 0.3, 0, api.gauss() * 0.3)) : V(Math.cos(ang) * rr, 0, Math.sin(ang) * rr), hd: api.rand(0, 6.28), hop: api.rand(0, 6.28), born: 0 }); }
          while (s.a.length > want) s.a.splice(Math.floor(Math.random() * s.a.length), 1);
          const big = si === 1 && mode === "predprey";
          s.a.forEach((q, i) => {
            q.hd += api.gauss() * dt * 2; q.hop += dt * (big ? 5 : 8); q.born = Math.min(1, q.born + dt * 2);
            q.p.x += Math.cos(q.hd) * dt * (big ? 0.9 : 0.6); q.p.z += Math.sin(q.hd) * dt * (big ? 0.9 : 0.6);
            if (q.p.length() > 5.9) { q.hd += Math.PI; q.p.setLength(5.8); }
            const sc = (big ? 0.26 : 0.17) * q.born;
            const y = Math.abs(Math.sin(q.hop)) * (big ? 0.15 : 0.25) + sc;
            tmp.set(q.p.x, y, q.p.z); s.body.ball(i, tmp, sc);
            tmp.set(q.p.x + Math.cos(q.hd) * sc * 1.1, y + sc * 0.6, q.p.z + Math.sin(q.hd) * sc * 1.1); s.head.ball(i, tmp, sc * 0.6);
            s.ears.ball(i * 2, tmp.clone().add(V(-Math.sin(q.hd) * sc * 0.3, sc * 0.7, Math.cos(q.hd) * sc * 0.3)), sc * (big ? 0.25 : 0.32));
            s.ears.ball(i * 2 + 1, tmp.clone().add(V(Math.sin(q.hd) * sc * 0.3, sc * 0.7, -Math.cos(q.hd) * sc * 0.3)), sc * (big ? 0.25 : 0.32));
          });
          for (let i = s.a.length; i < MAXA; i++) { s.body.hide(i); s.head.hide(i); s.ears.hide(i * 2); s.ears.hide(i * 2 + 1); }
          s.body.commit(); s.head.commit(); s.ears.commit();
        });
        const dn = f(x);
        api.set("n0", Math.round(x[0])); if (names[1]) api.set("n1", Math.round(x[1]));
        api.set("dn", `${dn[0] >= 0 ? "+" : ""}${dn[0].toFixed(1)} /yr` + (mode === "logistic" && logistic ? (x[0] > K * 0.45 && x[0] < K * 0.55 ? " (fastest: N = K/2)" : x[0] > K * 0.97 ? " (≈ 0 at K)" : "") : ""));
        api.set("yr", tSim.toFixed(0) + " years");
        plot.push(mode === "logistic" ? [x[0], 0, logistic ? K : 0].filter((_, i) => i !== 1) : [x[0], x[1]]);
        if (mode === "competition") api.caption(x[0] < 1 || x[1] < 1 ? "<b>Competitive exclusion.</b> One species drove the other out." : Math.abs(dn[0]) + Math.abs(dn[1]) < 0.2 ? "<b>Coexistence.</b> Each species limits itself more than it limits the other." : "");
      },
    };
  });

  // ===================================================================== TROPHIC LEVELS (energy · biomagnification)
  L.register("trophic", (api, P) => {
    const { V, THREE } = api;
    const toxin = P.mode === "toxin";
    api.view(V(0, 5, 14), V(0, 2.6, 0));
    api.controls.autoRotate = true; api.controls.autoRotateSpeed = 0.4;
    let eff = 0.1, sun = 100;
    const LV = ["Producers (plants, algae)", "Primary consumers", "Secondary consumers", "Tertiary consumers"];
    const COL = [0x4ade80, 0xfbbf24, 0xfb923c, 0xf87171];
    const tiers = LV.map((n, i) => { const m = api.box(1, 1.1, 1, COL[i], { pos: V(0, 0.55 + i * 1.25, 0), opacity: 0.85, rough: 0.35 }); api.edges(1, 1.1, 1, 0xffffff, { parent: m, opacity: 0.4 }); return { m, lab: api.label(n, V(), { cls: "xs" }) }; });
    const sunM = api.sphere(0.8, 0xfde047, { pos: V(-6, 6, -2), glow: 1.2 });
    api.label("Sun", sunM, { cls: "xs", offset: V(0, 1.1, 0) });
    const packets = [];
    const MAXP = 300;
    const pm = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0xffffff, { glow: 0.9 }), MAXP);
    api.readout("e0", "Producers"); api.readout("e1", "Primary consumers"); api.readout("e2", "Secondary"); api.readout("e3", "Tertiary", { big: true });
    if (!toxin) api.slider({ label: "Transfer efficiency", min: 0.05, max: 0.2, step: 0.01, value: eff, fmt: (v) => Math.round(v * 100) + "%" }, (v) => (eff = v));
    api.slider({ label: toxin ? "Toxin (DDT) in water" : "Sunlight captured", min: 10, max: 100, step: 5, value: sun, unit: toxin ? "ppt" : "%" }, (v) => (sun = v));
    let spawn = 0;
    return {
      update(dt, t) {
        // energy (kcal/m²/yr) or toxin concentration (ppm) at each level
        const base = toxin ? sun * 0.00004 : 10000 * (sun / 100);
        const vals = LV.map((_, i) => (toxin ? base * Math.pow(10, i + 1) * 0.5 : base * Math.pow(eff, i)));
        const ref = toxin ? vals[3] : vals[0];
        tiers.forEach((tr, i) => {
          const w = toxin ? 4 - i * 0.7 : Math.max(0.35, 6 * Math.sqrt(vals[i] / Math.max(1, vals[0])));
          tr.m.scale.x += (w - tr.m.scale.x) * 0.1; tr.m.scale.z += (w * 0.7 - tr.m.scale.z) * 0.1;
          if (toxin) { const c = new THREE.Color(COL[i]).lerp(new THREE.Color(0x7f1d1d), Math.min(1, Math.log10(vals[i] / base) / 4)); tr.m.material.color.copy(c); }
          tr.lab.target = V(tr.m.scale.x / 2 + 1.2, 0.55 + i * 1.25, 0);
          const v = vals[i];
          api.set("e" + i, toxin ? `${v < 0.01 ? v.toExponential(1) : v.toFixed(2)} ppm` : `${v >= 10 ? Math.round(v).toLocaleString() : v.toFixed(1)} kcal/m²/yr`);
        });
        // packets: rise from one level to the next; most energy leaves as heat (red, outward)
        spawn -= dt;
        if (spawn < 0 && packets.length < MAXP - 4) {
          spawn = 0.05;
          if (!toxin) packets.push({ p: sunM.position.clone(), v: V(6, -5.2, 2).normalize().multiplyScalar(5), heat: false, life: 1.1, c: 0xfde047 });
          const lvl = Math.floor(Math.random() * 3);
          const up = toxin || Math.random() < eff * 2;
          const p0 = V(api.rand(-0.4, 0.4) * tiers[lvl].m.scale.x, 1.1 + lvl * 1.25, api.rand(-0.3, 0.3));
          packets.push(up ? { p: p0, v: V(0, 2, 0), heat: false, life: 0.62, c: toxin ? 0x7f1d1d : 0x5eead4 } : { p: p0, v: V(api.gauss(), 0.4, api.gauss()).normalize().multiplyScalar(2.5), heat: true, life: 1.2, c: 0xf87171 });
        }
        for (let i = packets.length - 1; i >= 0; i--) { const q = packets[i]; q.p.addScaledVector(q.v, dt); q.life -= dt; if (q.life <= 0) packets.splice(i, 1); }
        packets.forEach((q, i) => { pm.ball(i, q.p, q.heat ? 0.06 : 0.08); pm.color(i, q.c); });
        for (let i = packets.length; i < MAXP; i++) pm.hide(i);
        pm.commit();
        api.caption(toxin ? "The toxin isn't broken down or excreted, so each level eats many meals' worth: concentration multiplies ~10× per level." : `Only ~${Math.round(eff * 100)}% of the energy at one level becomes the next level's biomass. The rest is lost as heat (red) through respiration.`);
      },
    };
  });
})();
