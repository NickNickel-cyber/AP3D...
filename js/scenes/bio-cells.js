/*
 * Biology 3D scenes, part 1: cells, membranes, enzymes, energy, signaling.
 * Motion comes from the underlying model wherever possible: Brownian random walks for diffusion,
 * van 't Hoff water potential for osmosis, enzyme binding + turnover with Arrhenius and denaturation,
 * proton gradients that drive a spinning ATP synthase, an ODE for blood-glucose feedback.
 */
(function () {
  const L = window.Lucid3D;
  const f0 = (v) => Math.round(v).toLocaleString();

  // ---------- shared kit ----------
  const Kit = (window.BioKit = {});
  // A patch of phospholipid bilayer: heads (spheres) + two tails per lipid, lipids jiggle laterally.
  Kit.bilayer = (api, o = {}) => {
    const { THREE, V } = api;
    const W = o.w || 12, D = o.d || 6, sp = o.sp || 0.42, y0 = o.y || 0, t = o.thick || 0.6;
    const nx = Math.floor(W / sp), nz = Math.floor(D / sp), n = nx * nz * 2;
    const heads = api.instanced(new THREE.SphereGeometry(1, 14, 10), api.mat(0xffffff, { rough: 0.35 }), n, { color: o.head || 0xfda4af });
    const tails = api.instanced(new THREE.CylinderGeometry(1, 1, 1, 6), api.mat(0xffffff, { rough: 0.6 }), n * 2, { color: o.tail || 0xfde68a });
    const L0 = [];
    for (let s = 0; s < 2; s++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      L0.push({ x: -W / 2 + (i + 0.5) * sp, z: -D / 2 + (k + 0.5) * sp, s, ph: Math.random() * 6.28, hole: false });
    }
    const holes = [];
    const a = V(), b = V(), c = V();
    const draw = (time) => {
      L0.forEach((l, i) => {
        if (l.hole) { heads.hide(i); tails.hide(i * 2); tails.hide(i * 2 + 1); return; }
        const jx = 0.05 * Math.sin(time * 1.7 + l.ph), jz = 0.05 * Math.cos(time * 1.3 + l.ph * 1.7);
        const sgn = l.s ? -1 : 1;
        a.set(l.x + jx, y0 + sgn * t, l.z + jz);
        heads.ball(i, a, 0.15);
        b.set(a.x - 0.05, y0 + sgn * 0.06, a.z); c.set(a.x + 0.05, y0 + sgn * 0.08, a.z + 0.03);
        a.y -= sgn * 0.12;
        tails.rodAt(i * 2, a.clone().setX(a.x - 0.05), b, 0.03);
        tails.rodAt(i * 2 + 1, a.clone().setX(a.x + 0.05), c, 0.03);
      });
      heads.commit(); tails.commit();
    };
    // Punch a hole for a protein at (x, z) with radius r
    const hole = (x, z, r) => { L0.forEach((l) => { if ((l.x - x) ** 2 + (l.z - z) ** 2 < r * r) l.hole = true; }); holes.push({ x, z, r }); };
    return { draw, hole, W, D, y: y0, t };
  };
  // A transmembrane protein: a ring of alpha-helix cylinders around a pore
  Kit.channel = (api, x, z, color, o = {}) => {
    const { V } = api;
    const g = api.group(); g.position.set(x, o.y || 0, z);
    const n = o.n || 6, R = o.r || 0.42, h = o.h || 1.7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = api.cyl(0.17, h, color, { parent: g, pos: V(Math.cos(a) * R, 0, Math.sin(a) * R), rough: 0.4 });
      c.rotation.z = 0.12 * Math.cos(a); c.rotation.x = 0.12 * Math.sin(a);
    }
    return g;
  };
  // Glucose-like hexagon ring
  Kit.hexRing = (api, color, o = {}) => {
    const g = api.group(o.parent);
    api.cyl(o.r || 0.26, 0.1, color, { parent: g, seg: 6, rough: 0.3 });
    api.sphere(0.07, api.C.O, { parent: g, pos: api.V(o.r || 0.26, 0.06, 0) });
    return g;
  };

  // ===================================================================== CELL (animal · plant · bacteria)
  L.register("cell", (api, P) => {
    const { V, THREE, C } = api;
    let kind = P.kind || "animal";
    api.view(V(2.5, 4.5, 12.5));
    api.controls.autoRotate = true; api.controls.autoRotateSpeed = 0.35;
    let g = api.group();
    let parts = {}, movers = [], labels = [], vesicles = [], flag = null, stream = [];
    const add = (name, mesh) => { (parts[name] ||= []).push(mesh); return mesh; };
    const INFO = {
      Nucleus: "Holds the DNA. Its double membrane is studded with nuclear pores that let mRNA out and proteins in.",
      Nucleolus: "Dense region inside the nucleus where ribosomal RNA is made and ribosome subunits are assembled.",
      "Rough ER": "Membrane folds covered in ribosomes. Proteins made here are threaded inside to be folded and shipped.",
      "Smooth ER": "Tubes without ribosomes. Makes lipids, detoxifies drugs and stores calcium ions.",
      Golgi: "Stacked sacs that modify, sort and package proteins into vesicles, like a post office.",
      Mitochondria: "Make ATP by cellular respiration. Double membrane, folded cristae, their own DNA: evidence of endosymbiosis.",
      Lysosomes: "Bags of digestive enzymes that break down worn-out parts and engulfed food.",
      Ribosomes: "Make proteins by translating mRNA. Found free in the cytoplasm and on the rough ER. Present in all cells.",
      Vesicles: "Membrane bubbles that carry proteins from ER → Golgi → cell membrane, then release them (exocytosis).",
      Membrane: "Phospholipid bilayer that controls what enters and leaves the cell.",
      Cytoskeleton: "Protein fibers (microtubules) that hold the cell's shape and act as tracks for motor proteins.",
      Chloroplasts: "Do photosynthesis. Stacks of thylakoids (grana) capture light. Also descended from free-living bacteria.",
      Vacuole: "Large central vacuole stores water. Its pressure against the wall (turgor) keeps plants upright.",
      "Cell wall": "Rigid layer outside the membrane. Cellulose in plants, peptidoglycan in bacteria.",
      Nucleoid: "Prokaryotes have no nucleus: their single circular chromosome floats in this region.",
      Plasmids: "Small extra DNA rings. Often carry genes like antibiotic resistance and can be shared between bacteria.",
      Flagellum: "A real rotary motor: protons flowing through its base spin the helical filament like a propeller.",
    };
    const tex = (color, o = {}) => api.mat(color, { opacity: o.opacity ?? 0.85, rough: o.rough ?? 0.35, side: o.side, glow: o.glow, depthWrite: o.depthWrite });

    function build() {
      api.root.remove(g); g = api.group(); parts = {}; movers = []; vesicles = []; stream = []; flag = null;
      labels.forEach((l) => l.remove()); labels = [];
      const lab = (t, obj) => labels.push(api.label(t, obj, { cls: "xs" }));
      if (kind === "bacteria") return buildBacteria(lab);
      const plant = kind === "plant";
      // membrane (cut away a wedge so you can see inside)
      if (plant) {
        const wall = add("Cell wall", api.mesh(new THREE.BoxGeometry(9, 6, 6), 0x4ade80, { parent: g, opacity: 0.12, side: "double", depthWrite: false }));
        api.edges(9, 6, 6, 0x86efac, { parent: g, opacity: 0.6 });
        add("Membrane", api.mesh(new THREE.BoxGeometry(8.6, 5.6, 5.6), 0xfda4af, { parent: g, opacity: 0.07, side: "double", depthWrite: false }));
        const vac = add("Vacuole", api.sphere(1, 0x93c5fd, { parent: g, opacity: 0.22, pos: V(0.8, 0, 0), depthWrite: false }));
        vac.scale.set(3, 2.1, 2.1);
        lab("Cell wall", V(4.5, 3, 0)); lab("Central vacuole", vac);
      } else {
        const mem = add("Membrane", api.mesh(new THREE.SphereGeometry(4.2, 64, 40, 0.4, Math.PI * 1.55), 0xfda4af, { parent: g, opacity: 0.16, side: "double", depthWrite: false, rough: 0.2 }));
        add("Membrane", api.mesh(new THREE.TorusGeometry(4.2, 0.05, 8, 80), 0xfda4af, { parent: g, opacity: 0.5 })).rotation.y = 0.4;
        lab("Plasma membrane", V(0, 4.3, 0));
      }
      // nucleus
      const nc = plant ? V(-2.8, 0.4, 0.6) : V(-0.6, 0.2, 0);
      const nuc = add("Nucleus", api.mesh(new THREE.SphereGeometry(1.35, 48, 32, 0, Math.PI * 1.6), 0xa78bfa, { parent: g, pos: nc, opacity: 0.45, side: "double", rough: 0.3 }));
      add("Nucleolus", api.sphere(0.5, 0x7c3aed, { parent: g, pos: nc.clone().add(V(0.25, 0.1, -0.2)), rough: 0.5 }));
      const pores = api.instanced(new THREE.TorusGeometry(1, 0.35, 6, 12), api.mat(0xffffff), 50, { parent: g, color: 0xddd6fe });
      for (let i = 0; i < 50; i++) {
        const u = Math.random() * 2 - 1, th = Math.random() * 6.28, d = V(Math.sqrt(1 - u * u) * Math.cos(th), u, Math.sqrt(1 - u * u) * Math.sin(th));
        const M = new THREE.Matrix4().compose(nc.clone().addScaledVector(d, 1.36), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d), V(0.08, 0.08, 0.08));
        pores.setMatrixAt(i, M);
      }
      pores.commit(); add("Nucleus", pores);
      // chromatin inside
      for (let k = 0; k < 3; k++) {
        const pts = []; let p = nc.clone();
        for (let i = 0; i < 26; i++) { p = p.clone().add(V(api.gauss() * 0.25, api.gauss() * 0.25, api.gauss() * 0.25)); if (p.distanceTo(nc) > 1.1) p.lerp(nc, 0.4); pts.push(p); }
        add("Nucleus", api.tube(pts, 0.04, 0xc4b5fd, { parent: g, seg: 120, radial: 6 }));
      }
      lab("Nucleus", nuc); lab("Nucleolus", parts.Nucleolus[0]);
      // rough ER: curved sheets hugging the nucleus, dotted with ribosomes
      const rib = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0xffffff, { rough: 0.5 }), 900, { parent: g, color: 0x5eead4 });
      let ri = 0;
      for (let k = 0; k < 6; k++) {
        const R = 1.8 + k * 0.22, arc = 2.2 - k * 0.15;
        const sheet = add("Rough ER", api.mesh(new THREE.TorusGeometry(R, 0.09, 8, 60, arc), 0x60a5fa, { parent: g, pos: nc, rough: 0.4 }));
        sheet.rotation.set(0.4 + k * 0.08, 0.3, -0.6 + k * 0.05); sheet.scale.z = 3.5;
        sheet.updateMatrixWorld();
        for (let i = 0; i < 70 && ri < 500; i++) {
          const a = Math.random() * arc, zz = (Math.random() - 0.5) * 0.2;
          const lp = V(Math.cos(a) * (R + 0.12), Math.sin(a) * (R + 0.12), zz);
          rib.ball(ri++, lp.applyMatrix4(sheet.matrix).sub(g.position), 0.04);
        }
      }
      if (ri === 0) ri = 1;
      lab("Rough ER", parts["Rough ER"][2]);
      // free ribosomes
      for (; ri < 900; ri++) {
        const p = V(api.rand(-1, 1), api.rand(-1, 1), api.rand(-1, 1)).normalize().multiplyScalar(api.rand(1.6, plant ? 2.6 : 3.8));
        if (plant) p.set(api.rand(-4, 4), api.rand(-2.6, 2.6), api.rand(-2.6, 2.6));
        if (plant && p.clone().sub(V(0.8, 0, 0)).multiply(V(1 / 3, 1 / 2.1, 1 / 2.1)).length() < 1) { rib.hide(ri); continue; }
        rib.ball(ri, p, 0.035);
      }
      rib.commit(); add("Ribosomes", rib);
      // smooth ER: tubular network
      for (let k = 0; k < 4; k++) {
        const pts = []; let p = nc.clone().add(V(1.2, -1.2 + k * 0.4, 1.4));
        for (let i = 0; i < 8; i++) { pts.push(p.clone()); p = p.add(V(api.rand(-0.1, 0.5), api.rand(-0.5, 0.3), api.rand(-0.4, 0.4))); }
        add("Smooth ER", api.tube(pts, 0.08, 0x38bdf8, { parent: g, radial: 8 }));
      }
      lab("Smooth ER", parts["Smooth ER"][1]);
      // Golgi: stack of curved, flattened cisternae
      const gp = plant ? V(-1.2, -1.6, 1.4) : V(2.1, 0.9, 0.6);
      const golgi = api.group(g); golgi.position.copy(gp); golgi.rotation.set(0.2, -0.6, 0.9);
      for (let i = 0; i < 5; i++) {
        const s = add("Golgi", api.mesh(new THREE.TorusGeometry(1.0 - i * 0.06, 0.07, 8, 40, 1.7), 0xfbbf24, { parent: golgi, pos: V(0, i * 0.17, 0), rough: 0.35 }));
        s.rotation.x = Math.PI / 2; s.scale.z = 1; s.scale.y = 1;
      }
      lab("Golgi apparatus", golgi);
      // mitochondria (capsules with cristae)
      const mitoN = plant ? 4 : 7;
      for (let i = 0; i < mitoN; i++) {
        const m = api.group(g);
        const shell = add("Mitochondria", api.mesh(new THREE.CapsuleGeometry(0.28, 0.75, 8, 16), 0xf87171, { parent: m, opacity: 0.75, rough: 0.3 }));
        shell.rotation.z = Math.PI / 2;
        const cr = []; for (let j = 0; j <= 16; j++) cr.push(V(-0.45 + j * 0.056, 0.17 * (j % 2 ? 1 : -1), 0));
        add("Mitochondria", api.tube(cr, 0.025, 0xfecaca, { parent: m, seg: 64, radial: 5 }));
        const home = plant ? V(api.rand(-3.6, -1), api.rand(-2.2, 2.2), api.rand(-2.2, 2.2)) : V(api.rand(-1, 1), api.rand(-1, 1), api.rand(-1, 1)).normalize().multiplyScalar(api.rand(2.3, 3.4));
        m.position.copy(home); m.rotation.set(api.rand(0, 3), api.rand(0, 3), 0);
        movers.push({ o: m, home, ph: api.rand(0, 6) });
        if (i === 0) lab("Mitochondrion", m);
      }
      // lysosomes
      for (let i = 0; i < (plant ? 0 : 5); i++) add("Lysosomes", api.sphere(0.2, 0xe879f9, { parent: g, pos: V(api.rand(-1, 1), api.rand(-1, 1), api.rand(-1, 1)).normalize().multiplyScalar(api.rand(2.2, 3.5)), rough: 0.25 }));
      if (!plant) lab("Lysosome", parts.Lysosomes[0]);
      // centrosome + microtubules
      if (!plant) {
        const cs = nc.clone().add(V(1.4, -1.1, 0.6));
        const c1 = add("Cytoskeleton", api.cyl(0.07, 0.35, 0xe2e8f0, { parent: g, pos: cs, seg: 9 }));
        const c2 = add("Cytoskeleton", api.cyl(0.07, 0.35, 0xe2e8f0, { parent: g, pos: cs.clone().add(V(0.12, 0, 0)), seg: 9 })); c2.rotation.z = Math.PI / 2;
        for (let i = 0; i < 18; i++) {
          const d = V(api.gauss(), api.gauss(), api.gauss()).normalize();
          add("Cytoskeleton", api.line([cs, cs.clone().addScaledVector(d, 4.4).clampLength(0, 4.1)], 0xe2e8f0, { parent: g, opacity: 0.25 }));
        }
        lab("Centrosome", c1);
      }
      // chloroplasts with grana, streaming around the vacuole (cytoplasmic streaming)
      if (plant) {
        for (let i = 0; i < 9; i++) {
          const c = api.group(g);
          const body = add("Chloroplasts", api.sphere(1, 0x22c55e, { parent: c, opacity: 0.8, rough: 0.35 })); body.scale.set(0.55, 0.28, 0.32);
          for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) add("Chloroplasts", api.cyl(0.07, 0.025, 0x14532d, { parent: c, pos: V(-0.3 + k * 0.2, -0.06 + j * 0.04, 0.02) }));
          stream.push({ o: c, a: (i / 9) * Math.PI * 2, r: i % 2 ? 2.6 : 2.4, y: api.rand(-0.3, 0.3) });
          if (i === 0) lab("Chloroplast", c);
        }
      }
      // vesicle traffic: ER → Golgi → membrane
      g.userData.route = [nc.clone().add(V(1.6, 0.6, 0.3)), gp.clone(), gp.clone().add(V(0.9, 0.6, 0.4)), plant ? V(4.3, api.rand(-2, 2), 1.5) : gp.clone().add(V(0.9, 0.6, 0.4)).normalize().multiplyScalar(4.1)];
    }

    function buildBacteria(lab) {
      const body = api.group(g); body.rotation.z = Math.PI / 2;
      add("Cell wall", api.mesh(new THREE.CapsuleGeometry(1.55, 4.6, 16, 40), 0x4ade80, { parent: body, opacity: 0.12, side: "double", depthWrite: false }));
      add("Membrane", api.mesh(new THREE.CapsuleGeometry(1.4, 4.6, 16, 40), 0xfda4af, { parent: body, opacity: 0.12, side: "double", depthWrite: false }));
      lab("Cell wall + capsule", V(0, 1.6, 0));
      // nucleoid: a tangled loop of DNA
      const pts = []; for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; pts.push(V(Math.cos(a) * 1.5 + 0.25 * Math.sin(a * 7), Math.sin(a * 3) * 0.5, Math.sin(a) * 0.6 + 0.2 * Math.cos(a * 5))); }
      add("Nucleoid", api.tube(pts, 0.035, 0xc4b5fd, { parent: g, closed: true, seg: 300, radial: 6 }));
      lab("Nucleoid (circular DNA)", V(0, 0.5, 0));
      for (let i = 0; i < 3; i++) { const p = add("Plasmids", api.mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 30), 0xf472b6, { parent: g, pos: V(api.rand(-2.5, 2.5), api.rand(-0.8, 0.8), api.rand(-0.8, 0.8)) })); p.rotation.set(api.rand(0, 3), api.rand(0, 3), 0); movers.push({ o: p, home: p.position.clone(), ph: i }); if (!i) lab("Plasmid", p); }
      const rib = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0xffffff), 400, { parent: g, color: 0x5eead4 });
      for (let i = 0; i < 400; i++) { const x = api.rand(-3.4, 3.4), r = api.rand(0, 1.25), a = api.rand(0, 6.28); rib.ball(i, V(x, Math.cos(a) * r, Math.sin(a) * r), 0.045); }
      rib.commit(); add("Ribosomes", rib); lab("Ribosomes (70S)", V(2.5, -0.9, 0.5));
      // flagellum: helical filament spun by a rotary motor
      flag = api.group(g); flag.position.set(-3.95, 0, 0);
      const fp = []; for (let i = 0; i < 120; i++) { const x = -i * 0.06; fp.push(V(x, 0.3 * Math.sin(i * 0.35) * Math.min(1, i / 10), 0.3 * Math.cos(i * 0.35) * Math.min(1, i / 10))); }
      add("Flagellum", api.tube(fp, 0.05, 0xfbbf24, { parent: flag, seg: 240, radial: 6 }));
      add("Flagellum", api.cyl(0.2, 0.2, 0x94a3b8, { parent: g, pos: V(-3.9, 0, 0), metal: 0.5 })).rotation.z = Math.PI / 2;
      lab("Flagellum (rotary motor)", V(-6, 0.4, 0));
      for (let i = 0; i < 14; i++) { const d = V(api.rand(-1, 1) * 0.4, api.gauss(), api.gauss()).normalize(); const p = V(api.rand(-2.5, 2.5), 0, 0).addScaledVector(V(0, d.y, d.z).normalize(), 1.5); api.rod(p, p.clone().add(V(0, d.y, d.z).normalize().multiplyScalar(0.6)), 0.015, 0xe2e8f0, { parent: g }); }
    }

    // highlight
    let focus = "All";
    const dim = () => {
      Object.entries(parts).forEach(([name, ms]) => ms.forEach((m) => {
        const mats = m.material ? [m.material] : [];
        m.traverse?.((o) => o.material && mats.push(o.material));
        mats.forEach((mt) => {
          if (mt.userData.o0 == null) { mt.userData.o0 = mt.opacity; mt.userData.t0 = mt.transparent; }
          const on = focus === "All" || focus === name;
          mt.transparent = !on || mt.userData.t0; mt.opacity = on ? mt.userData.o0 : Math.min(0.06, mt.userData.o0);
          mt.emissive?.setHex(focus === name ? 0x334155 : 0x000000);
        });
      }));
      api.set("org", focus === "All" ? "Whole cell" : focus);
      api.caption(focus === "All" ? "" : `<b>${focus}.</b> ${INFO[focus] || ""}`);
    };
    api.readout("type", "Cell", { big: true }); api.readout("org", "Showing");
    const lists = {
      animal: ["All", "Nucleus", "Rough ER", "Golgi", "Mitochondria", "Lysosomes", "Vesicles", "Ribosomes", "Cytoskeleton"],
      plant: ["All", "Nucleus", "Chloroplasts", "Vacuole", "Cell wall", "Mitochondria", "Golgi", "Rough ER", "Vesicles"],
      bacteria: ["All", "Nucleoid", "Plasmids", "Ribosomes", "Flagellum", "Cell wall", "Membrane"],
    };
    let orgCtl;
    const setup = () => {
      build(); focus = "All"; dim();
      api.set("type", kind === "animal" ? "Animal cell (eukaryote)" : kind === "plant" ? "Plant cell (eukaryote)" : "Bacterium (prokaryote)");
    };
    api.choice("Cell type", [{ value: "animal", label: "Animal" }, { value: "plant", label: "Plant" }, { value: "bacteria", label: "Bacterium" }], kind, (v) => { kind = v; setup(); buildOrgCtl(); });
    const host = document.createElement("div"); (api.stage.closest(".stage-wrap")?.querySelector("#panel") || document.createElement("div")).appendChild(host);
    function buildOrgCtl() {
      host.innerHTML = "";
      const d = document.createElement("div"); d.className = "ctl";
      d.innerHTML = `<label><span>Highlight a part</span></label><div class="seg wrap">${lists[kind].map((n) => `<button data-v="${n}" class="${n === focus ? "on" : ""}">${n}</button>`).join("")}</div>`;
      d.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { focus = b.dataset.v; d.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); dim(); }));
      host.appendChild(d); orgCtl = d;
    }
    let showLabels = true;
    api.toggle("Labels", true, (v) => { showLabels = v; labels.forEach((l) => l.show(v)); });
    setup(); buildOrgCtl();
    if (P.focus) { focus = P.focus; dim(); orgCtl.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.v === focus)); }

    let spawn = 0;
    return {
      update(dt, t) {
        movers.forEach((m) => { m.o.position.copy(m.home).add(V(Math.sin(t * 0.5 + m.ph) * 0.15, Math.cos(t * 0.4 + m.ph) * 0.12, Math.sin(t * 0.3 + m.ph * 2) * 0.12)); m.o.rotation.y += dt * 0.2; });
        stream.forEach((s) => { s.a += dt * 0.25; s.o.position.set(0.8 + Math.cos(s.a) * s.r * 1.3, s.y + Math.sin(s.a * 2) * 0.2, Math.sin(s.a) * s.r * 0.95); s.o.rotation.y = -s.a; });
        if (flag) flag.rotation.x += dt * 9;
        const route = g.userData.route;
        if (route && (spawn -= dt) < 0) {
          spawn = 0.7;
          const v = api.sphere(0.13, 0xfde047, { parent: g, glow: 0.4 }); (parts.Vesicles ||= []).push(v);
          vesicles.push({ m: v, s: 0, p: [...route] });
          if (focus !== "All" && focus !== "Vesicles") { v.material.transparent = true; v.material.opacity = 0.06; }
        }
        vesicles = vesicles.filter((v) => {
          v.s += dt * 0.45;
          const i = Math.min(Math.floor(v.s), v.p.length - 2), f = api.ease(Math.min(1, v.s - i));
          v.m.position.lerpVectors(v.p[i], v.p[i + 1], f);
          if (v.s >= v.p.length - 1) { v.m.scale.multiplyScalar(0.9); if (v.m.scale.x < 0.02) { g.remove(v.m); v.m.material.dispose(); parts.Vesicles = parts.Vesicles.filter((x) => x !== v.m); return false; } }
          return true;
        });
      },
    };
  });

  // ===================================================================== SURFACE AREA : VOLUME
  L.register("sav", (api, P) => {
    const { V, THREE } = api;
    api.view(V(5, 6, 13), V(0, 0.5, 0));
    const D = 0.12; // diffusion coefficient (scene units²/s)
    let n = 1, t0 = 0, group = api.group();
    api.readout("n", "Pieces", { big: true }); api.readout("sa", "Total surface area"); api.readout("vol", "Total volume"); api.readout("r", "SA : V ratio", { color: "#5eead4" }); api.readout("time", "Time for nutrients to reach the center");
    const plot = api.plot({ title: "Fraction of the cell reached by diffusion", series: [{ label: "reached", color: "#5eead4" }], min: 0, max: 1, span: 240 });
    let cores = [];
    const S = 4; // big cube side
    const build = () => {
      api.root.remove(group); group = api.group(); cores = []; t0 = 0; plot.clear();
      const s = S / n, gap = n > 1 ? 0.25 : 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
        const p = V((i - (n - 1) / 2) * (s + gap), (j - (n - 1) / 2) * (s + gap) + 0.5, (k - (n - 1) / 2) * (s + gap));
        api.box(s, s, s, 0x5eead4, { parent: group, pos: p, opacity: 0.18, depthWrite: false });
        api.edges(s, s, s, 0x5eead4, { parent: group, pos: p, opacity: 0.6 });
        cores.push(api.box(s, s, s, 0x7c3aed, { parent: group, pos: p, rough: 0.6 }));
      }
      const sa = 6 * s * s * n ** 3, vol = S ** 3;
      api.set("n", `${n ** 3} cube${n > 1 ? "s" : ""} of side ${s.toFixed(2)}`);
      api.set("sa", sa.toFixed(1) + " units²"); api.set("vol", vol.toFixed(1) + " units³"); api.set("r", (sa / vol).toFixed(2) + " : 1");
      api.set("time", `≈ ${((s / 2) ** 2 / (2 * D)).toFixed(1)} s`);
    };
    api.choice("Split the cell", [{ value: 1, label: "1" }, { value: 2, label: "8" }, { value: 3, label: "27" }, { value: 4, label: "64" }], 1, (v) => { n = v; build(); });
    api.button("Restart diffusion", () => { t0 = 0; plot.clear(); });
    api.caption("Purple = not yet reached by nutrients diffusing in from the surface.");
    build();
    return {
      update(dt) {
        t0 += dt;
        const s = S / n, depth = Math.sqrt(2 * D * t0); // diffusion front ~ √(2Dt)
        const inner = Math.max(0, s - 2 * depth);
        cores.forEach((c) => { c.visible = inner > 0.01; c.scale.setScalar(Math.max(0.001, inner / s)); });
        plot.push([1 - (inner / s) ** 3]);
        if (t0 > 30) { t0 = 0; plot.clear(); }
      },
    };
  });

  // ===================================================================== MEMBRANE (diffusion · osmosis · active transport)
  L.register("membrane", (api, P) => {
    if (P.mode === "osmosis") return osmosis(api, P);
    if (P.mode === "active") return pump(api, P);
    const { V, THREE } = api;
    api.view(V(0, 2.5, 13));
    const bl = Kit.bilayer(api, { w: 12, d: 6 });
    const ch = { x: -2.5, z: 0 }, car = { x: 2.5, z: 0 };
    bl.hole(ch.x, ch.z, 0.75); bl.hole(car.x, car.z, 0.75);
    const chan = Kit.channel(api, ch.x, ch.z, 0x60a5fa);
    const carrier = api.group(); carrier.position.set(car.x, 0, car.z);
    const cA = api.sphere(1, 0xfbbf24, { parent: carrier, pos: V(-0.32, 0, 0), rough: 0.4 }); cA.scale.set(0.38, 0.85, 0.5);
    const cB = api.sphere(1, 0xfbbf24, { parent: carrier, pos: V(0.32, 0, 0), rough: 0.4 }); cB.scale.set(0.38, 0.85, 0.5);
    api.label("Channel protein", V(ch.x, -1.4, 0), { cls: "xs" }); api.label("Carrier protein", V(car.x, -1.4, 0), { cls: "xs" });
    api.label("Outside the cell", V(-5.5, 3.2, 0), { cls: "xs" }); api.label("Cytoplasm", V(-5.5, -3.2, 0), { cls: "xs" });
    const SPEC = [
      { key: "o2", name: "O₂ (small, nonpolar)", color: 0xff4d6d, css: "#ff4d6d", D: 1.6, r: 0.13 },
      { key: "na", name: "Na⁺ ion", color: 0xa78bfa, css: "#a78bfa", D: 1.2, r: 0.12 },
      { key: "glu", name: "Glucose (large, polar)", color: 0x4ade80, css: "#4ade80", D: 0.7, r: 0.17 },
    ];
    const MAX = 90;
    const parts = [];
    const meshes = SPEC.map((s) => api.instanced(new THREE.SphereGeometry(1, 12, 8), api.mat(s.color, { rough: 0.3, glow: 0.15 }), MAX));
    const add = (si, n) => { for (let i = 0; i < n && parts.filter((p) => p.s === si).length < MAX; i++) parts.push({ s: si, p: V(api.rand(-5.8, 5.8), api.rand(1, 3.6), api.rand(-2.8, 2.8)), busy: 0 }); };
    let open = true;
    const plot = api.plot({ title: "% that has crossed into the cell", series: SPEC.map((s) => ({ label: s.key === "o2" ? "O₂" : s.key === "na" ? "Na⁺" : "glucose", color: s.css })), min: 0, max: 60, span: 300, refLine: 50 });
    SPEC.forEach((s) => api.readout(s.key, s.name, { color: s.css }));
    api.toggle("Channel open", true, (v) => { open = v; chan.children.forEach((c) => (c.material.color.setHex(v ? 0x60a5fa : 0x475569))); });
    api.button("Add O₂", () => add(0, 30)); api.button("Add Na⁺", () => add(1, 30)); api.button("Add glucose", () => add(2, 30));
    api.button("Reset", () => { parts.length = 0; add(0, 40); add(1, 40); add(2, 40); plot.clear(); }, { newRow: true });
    add(0, 40); add(1, 40); add(2, 40);
    let flip = 0, flipping = null, frame = 0;
    return {
      update(dt, t) {
        bl.draw(t);
        if (flipping) { flip += dt / 0.8; carrier.rotation.x = Math.PI * api.ease(Math.min(1, flip)); flipping.p.p.set(car.x, -flipping.dir * Math.cos(Math.PI * Math.min(1, flip)) * 0.9, 0); if (flip >= 1) { flipping.p.p.y = flipping.dir * 1.0; flipping.p.busy = 0; flipping = null; flip = 0; carrier.rotation.x = 0; } }
        const counts = SPEC.map(() => [0, 0]);
        parts.forEach((q) => {
          const s = SPEC[q.s];
          if (q.busy) { counts[q.s][q.p.y < 0 ? 1 : 0]++; return; }
          const step = Math.sqrt(2 * s.D * dt);
          const np = q.p.clone().add(V(api.gauss() * step, api.gauss() * step, api.gauss() * step));
          np.x = api.clamp(np.x, -5.9, 5.9); np.z = api.clamp(np.z, -2.9, 2.9); np.y = api.clamp(np.y, -3.8, 3.8);
          const inMem = Math.abs(np.y) < 0.75, wasAbove = q.p.y > 0;
          if (inMem || (np.y > 0) !== wasAbove) {
            let ok = false;
            if (s.key === "o2") ok = true; // dissolves straight through the hydrophobic core
            else if (s.key === "na") ok = open && (np.x - ch.x) ** 2 + (np.z - ch.z) ** 2 < 0.12;
            else if (s.key === "glu" && !flipping && (np.x - car.x) ** 2 + (np.z - car.z) ** 2 < 0.8) { flipping = { p: q, dir: wasAbove ? -1 : 1 }; q.busy = 1; flip = 0; }
            if (!ok && !q.busy) np.y = wasAbove ? Math.max(np.y, 0.76) : Math.min(np.y, -0.76);
          }
          if (!q.busy) q.p.copy(np);
          counts[q.s][q.p.y < 0 ? 1 : 0]++;
        });
        SPEC.forEach((s, si) => {
          let k = 0; parts.forEach((q) => { if (q.s === si) meshes[si].ball(k++, q.p, s.r); }); for (; k < MAX; k++) meshes[si].hide(k); meshes[si].commit();
          const [up, dn] = counts[si]; api.set(s.key, `${dn} in · ${up} out`);
        });
        if (++frame % 6 === 0) plot.push(counts.map(([u, d]) => (u + d ? (100 * d) / (u + d) : 0)));
      },
    };
  });

  function osmosis(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 3.5, 13));
    let plant = P.cell === "plant", Cout = P.cout ?? 300; const Cin0 = 300, R = 0.00831, Tk = 295;
    let V0 = 1, vol = 1, burst = 0;
    api.box(12, 7, 6, 0x60a5fa, { opacity: 0.06, depthWrite: false }); api.edges(12, 7, 6, 0x93c5fd, { opacity: 0.35 });
    const wall = api.sphere(2.35, 0x4ade80, { opacity: 0.14, depthWrite: false, side: "double" });
    const wallEdge = api.mesh(new THREE.SphereGeometry(2.35, 24, 16), 0x4ade80, { opacity: 0.25 }); wallEdge.material.wireframe = true;
    const cell = api.sphere(2, 0xfda4af, { opacity: 0.3, depthWrite: false, side: "double", rough: 0.15 });
    const nucleus = api.sphere(0.5, 0xa78bfa, { pos: V(0.4, 0.2, 0) });
    const NI = 60, NO = 140;
    const inside = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xfbbf24, { rough: 0.4 }), NI);
    const outside = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xfbbf24, { rough: 0.4 }), NO);
    const water = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0x60a5fa, { glow: 0.4 }), 80);
    const ip = Array.from({ length: NI }, () => V(api.gauss(), api.gauss(), api.gauss()).normalize().multiplyScalar(Math.random() ** 0.33));
    const op = Array.from({ length: NO }, () => V(api.rand(-5.8, 5.8), api.rand(-3.3, 3.3), api.rand(-2.8, 2.8)));
    const wp = Array.from({ length: 80 }, () => ({ r: api.rand(1.2, 4), d: V(api.gauss(), api.gauss(), api.gauss()).normalize() }));
    const frag = [];
    api.readout("ton", "Outside solution is", { big: true }); api.readout("psi", "Ψs outside / inside"); api.readout("vol", "Cell volume"); api.readout("flow", "Net water flow"); if (true) api.readout("tp", "Turgor pressure");
    const plot = api.plot({ title: "Cell volume (% of start)", series: [{ label: "volume", color: "#5eead4" }], min: 40, max: 180, span: 300, refLine: 100 });
    api.slider({ label: "Outside solute (mOsm)", min: 0, max: 700, step: 10, value: Cout }, (v) => (Cout = v));
    api.choice("Cell", [{ value: "animal", label: "Animal (red blood cell)" }, { value: "plant", label: "Plant" }], plant ? "plant" : "animal", (v) => { plant = v === "plant"; reset(); });
    api.button("Reset cell", () => reset());
    function reset() { vol = 1; burst = 0; cell.visible = true; nucleus.visible = true; frag.forEach((f) => api.root.remove(f.m)); frag.length = 0; plot.clear(); }
    let frame = 0;
    const Kp = 6; // wall stiffness (MPa per unit relative volume)
    return {
      update(dt, t) {
        wall.visible = wallEdge.visible = plant;
        const Cin = (Cin0 / vol) / 1000, Co = Cout / 1000; // osmol/L
        const psIn = -Cin * R * Tk, psOut = -Co * R * Tk; // MPa (i already folded into osmolarity)
        const r = Math.cbrt(vol) * 2;
        const wallR = 2.3, Vwall = (wallR / 2) ** 3;
        const tp = plant ? Math.max(0, Kp * (vol - Vwall * 0.98)) : 0;
        const psiIn = psIn + tp;
        const flux = (psiIn - psOut) * -0.3; // water moves to the more negative Ψ
        if (!burst) {
          vol = api.clamp(vol + flux * dt, 0.35, plant ? Vwall * 1.06 : 2.2);
          if (!plant && vol > 1.75) { burst = 1; cell.visible = false; nucleus.visible = false; for (let i = 0; i < 26; i++) { const d = V(api.gauss(), api.gauss(), api.gauss()).normalize(); frag.push({ m: api.sphere(api.rand(0.1, 0.25), 0xfda4af, { opacity: 0.5, pos: d.clone().multiplyScalar(r) }), v: d.multiplyScalar(api.rand(1, 3)) }); } api.caption("<b>Lysis.</b> Too much water rushed in and the membrane burst. Plant cells avoid this thanks to their cell wall."); }
        }
        frag.forEach((f) => { f.m.position.addScaledVector(f.v, dt); f.v.multiplyScalar(0.97); });
        const rr = Math.cbrt(vol) * 2;
        cell.scale.setScalar(rr); if (!plant) cell.scale.y = rr * (vol < 0.8 ? 0.8 + 0.25 * vol : 1);
        const crenate = !plant && vol < 0.8; if (cell.material.flatShading !== crenate) { cell.material.flatShading = crenate; cell.material.needsUpdate = true; }
        ip.forEach((p, i) => inside.ball(i, burst ? p.clone().multiplyScalar(6) : p.clone().multiplyScalar(rr * 0.85), burst ? 0 : 0.09));
        const nOut = Math.round((Cout / 700) * NO);
        op.forEach((p, i) => { p.add(V(api.gauss(), api.gauss(), api.gauss()).multiplyScalar(0.02)); if (p.length() < 2.6) p.setLength(2.7); outside.ball(i, p, i < nOut ? 0.09 : 0); });
        const flowing = Math.abs(flux) > 0.003 && !burst;
        wp.forEach((w, i) => { if (flowing) { w.r += (flux > 0 ? -1 : 1) * dt * 1.6; if (w.r < 0.6) w.r = 4; if (w.r > 4) w.r = 0.6; } water.ball(i, w.d.clone().multiplyScalar(w.r), flowing ? 0.05 : 0); });
        inside.commit(); outside.commit(); water.commit();
        const tonic = Math.abs(Cout - Cin0) < 15 ? "Isotonic" : Cout < Cin0 ? "Hypotonic" : "Hypertonic";
        api.set("ton", tonic + (tonic === "Hypotonic" ? " → water flows in" : tonic === "Hypertonic" ? " → water flows out" : " → no net flow"));
        api.set("psi", `${psOut.toFixed(2)} / ${psiIn.toFixed(2)} MPa`);
        api.set("vol", burst ? "burst" : Math.round(vol * 100) + "%");
        api.set("flow", burst ? "—" : Math.abs(flux) < 0.003 ? "≈ 0 (equilibrium)" : flux > 0 ? "into the cell" : "out of the cell");
        api.set("tp", plant ? tp.toFixed(2) + " MPa" + (tp > 0.05 ? " (turgid)" : vol < 0.9 ? " (plasmolyzed)" : "") : "none (no wall)");
        if (!burst) api.caption(plant && vol < 0.9 ? "<b>Plasmolysis.</b> The membrane pulls away from the rigid cell wall as water leaves." : plant && tp > 0.05 ? "<b>Turgid.</b> The wall pushes back, so water stops flowing in. This pressure holds plants upright." : !plant && vol < 0.8 ? "<b>Crenation.</b> The red blood cell shrivels as water leaves." : "");
        if (++frame % 6 === 0) plot.push([burst ? 175 : vol * 100]);
      },
    };
  }

  function pump(api) {
    const { V, THREE } = api;
    api.view(V(0, 2, 12));
    const bl = Kit.bilayer(api, { w: 12, d: 5 }); bl.hole(0, 0, 1.0);
    const pumpG = api.group();
    const halfA = api.sphere(1, 0x60a5fa, { parent: pumpG, pos: V(-0.45, 0, 0), rough: 0.35 }); halfA.scale.set(0.55, 1.2, 0.8);
    const halfB = api.sphere(1, 0x3b82f6, { parent: pumpG, pos: V(0.45, 0, 0), rough: 0.35 }); halfB.scale.set(0.55, 1.2, 0.8);
    api.label("Na⁺/K⁺ pump (ATPase)", V(0, -1.9, 0), { cls: "xs" });
    api.label("Outside", V(-5.4, 3, 0), { cls: "xs" }); api.label("Cytoplasm", V(-5.4, -3, 0), { cls: "xs" });
    const ions = [];
    const NaM = api.mat(0xa78bfa, { glow: 0.2 }), KM = api.mat(0xfbbf24, { glow: 0.2 });
    const mk = (type, top) => { const m = api.sphere(type === "Na" ? 0.15 : 0.19, 0, { material: type === "Na" ? NaM : KM }); const q = { type, m, p: V(api.rand(-5.5, 5.5), top ? api.rand(1, 3.5) : api.rand(-3.5, -1), api.rand(-2.3, 2.3)), held: false }; m.position.copy(q.p); ions.push(q); return q; };
    for (let i = 0; i < 24; i++) mk("Na", i < 12); for (let i = 0; i < 18; i++) mk("K", i < 9);
    let atp = 0, phase = 0, pt = 0, held = [];
    const atpBall = api.sphere(0.22, 0xf472b6, { glow: 0.5 }); atpBall.visible = false;
    api.readout("na", "Na⁺ outside : inside", { color: "#a78bfa" }); api.readout("k", "K⁺ inside : outside", { color: "#fbbf24" }); api.readout("atp", "ATP used"); api.readout("st", "Pump step", { big: true });
    const plot = api.plot({ title: "Ion counts", series: [{ label: "Na⁺ out", color: "#a78bfa" }, { label: "K⁺ in", color: "#fbbf24" }], min: 0, max: 30, span: 300 });
    let leak = true;
    api.toggle("K⁺ leak channels", true, (v) => (leak = v));
    const STEPS = ["1 · Opens inward, binds 3 Na⁺", "2 · ATP → ADP + P (phosphorylated)", "3 · Flips outward, releases 3 Na⁺", "4 · Binds 2 K⁺ from outside", "5 · Phosphate leaves, flips inward", "6 · Releases 2 K⁺ inside"];
    const site = (k, out) => V(-0.2 + (k % 3) * 0.2, out ? 0.5 : -0.5, 0.25);
    let frame = 0;
    return {
      update(dt, t) {
        bl.draw(t);
        pt += dt;
        const open = phase <= 1 || phase === 5 ? -1 : 1; // -1 inward, +1 outward
        halfA.rotation.z = api.lerp(halfA.rotation.z, open * 0.25, 0.08); halfB.rotation.z = api.lerp(halfB.rotation.z, -open * 0.25, 0.08);
        api.set("st", STEPS[phase]);
        if (phase === 0) {
          const want = held.filter((q) => q.type === "Na").length;
          if (want < 3) { const c = ions.find((q) => q.type === "Na" && !q.held && q.p.y < 0); if (c) { c.held = true; held.push(c); } else pt = 0; }
          if (held.length === 3 && pt > 1.2) { phase = 1; pt = 0; atpBall.visible = true; atpBall.position.set(1.5, -2.5, 0); }
        } else if (phase === 1) { atpBall.position.lerp(V(0.5, -1, 0), 0.08); if (pt > 1) { atpBall.visible = false; atp++; phase = 2; pt = 0; } }
        else if (phase === 2) { if (pt > 0.9) { held.forEach((q) => { q.held = false; q.p.set(api.rand(-1.5, 1.5), 1.3, api.rand(-1, 1)); }); held = []; phase = 3; pt = 0; } }
        else if (phase === 3) { if (held.length < 2) { const c = ions.find((q) => q.type === "K" && !q.held && q.p.y > 0); if (c) { c.held = true; held.push(c); } } if (held.length === 2 && pt > 1.2) { phase = 4; pt = 0; } }
        else if (phase === 4) { if (pt > 0.9) { phase = 5; pt = 0; } }
        else if (phase === 5) { if (pt > 0.8) { held.forEach((q) => { q.held = false; q.p.set(api.rand(-1.5, 1.5), -1.3, api.rand(-1, 1)); }); held = []; phase = 0; pt = 0; } }
        let naO = 0, naI = 0, kO = 0, kI = 0;
        ions.forEach((q, i) => {
          if (q.held) { const k = held.indexOf(q); q.m.position.lerp(site(k, phase >= 2 && phase <= 4 ? true : false).add(V(0, 0, 0)), 0.12); q.p.copy(q.m.position); }
          else {
            const s = Math.sqrt(2 * 1.2 * dt);
            const top = q.p.y > 0;
            q.p.add(V(api.gauss() * s, api.gauss() * s, api.gauss() * s));
            q.p.x = api.clamp(q.p.x, -5.8, 5.8); q.p.z = api.clamp(q.p.z, -2.3, 2.3);
            const leakNow = leak && q.type === "K" && !top && Math.random() < dt * 0.015;
            if (leakNow) q.p.y = 1;
            else q.p.y = top ? api.clamp(q.p.y, 0.8, 3.6) : api.clamp(q.p.y, -3.6, -0.8);
            q.m.position.copy(q.p);
          }
          const up = q.m.position.y > 0;
          if (q.type === "Na") up ? naO++ : naI++; else up ? kO++ : kI++;
        });
        api.set("na", `${naO} : ${naI}`); api.set("k", `${kI} : ${kO}`); api.set("atp", atp + " ATP");
        if (++frame % 8 === 0) plot.push([naO, kI]);
      },
    };
  }

  // ===================================================================== ENZYME
  L.register("enzyme", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 4, 13));
    let T = 37, pH = 7, S = 30, inhib = P.inhib ? "comp" : "none";
    const optPH = 7, Tm = 45;
    api.box(12, 7, 7, 0x60a5fa, { opacity: 0.035, depthWrite: false }); api.edges(12, 7, 7, 0x93c5fd, { opacity: 0.25 });
    // enzymes: a lumpy protein with a pocket (the active site)
    const ENZ = [V(-3, 0.6, -1), V(2.8, -0.8, 1), V(0, 1.6, 1.6), V(-0.5, -1.8, -1.5)].map((p, i) => {
      const g = api.group(); g.position.copy(p);
      const geo = new THREE.IcosahedronGeometry(0.85, 4); const pos = geo.attributes.position; const base = pos.array.slice();
      for (let k = 0; k < pos.count; k++) { const v = V(base[k * 3], base[k * 3 + 1], base[k * 3 + 2]); const dent = Math.max(0, v.clone().normalize().dot(V(0, 1, 0)) - 0.7) * 1.6; v.multiplyScalar(1 - dent * 0.55 + 0.06 * Math.sin(v.x * 9) * Math.cos(v.z * 7)); pos.setXYZ(k, v.x, v.y, v.z); }
      geo.computeVertexNormals();
      const body = api.mesh(geo, 0x818cf8, { parent: g, rough: 0.45 });
      const site = api.sphere(0.16, 0x5eead4, { parent: g, pos: V(0, 0.55, 0), glow: 0.8, opacity: 0.8 });
      g.rotation.set(api.rand(-0.5, 0.5), api.rand(0, 6), api.rand(-0.5, 0.5));
      return { g, body, site, base: geo.attributes.position.array.slice(), geo, bound: null, tb: 0, ph: i * 1.7, inh: null };
    });
    api.label("Enzyme (sucrase)", ENZ[0].g, { cls: "xs", offset: V(0, -1.1, 0) });
    api.label("Active site", ENZ[0].site, { cls: "xs", offset: V(0, 0.45, 0) });
    // substrates (sucrose = glucose+fructose ring pair) and products
    const MAXS = 60;
    const subs = [];
    const mkSub = (p) => { const g = api.group(); Kit.hexRing(api, 0x4ade80, { parent: g }).position.x = -0.22; const f = api.cyl(0.22, 0.1, 0xfbbf24, { parent: g, seg: 5, pos: V(0.24, 0, 0) }); g.position.copy(p); g.rotation.set(api.rand(0, 6), api.rand(0, 6), 0); return { g, p: g.position, state: "free", parts: g.children }; };
    const rpos = () => V(api.rand(-5.6, 5.6), api.rand(-3.2, 3.2), api.rand(-3.2, 3.2));
    for (let i = 0; i < S; i++) subs.push(mkSub(rpos()));
    const prods = [];
    const inhs = [];
    const mkInh = () => { const m = api.sphere(0.2, 0xf87171, { glow: 0.3 }); m.position.copy(rpos()); return { m, p: m.position, on: null, t: 0 }; };
    let made = 0, window_ = [];
    api.readout("rate", "Reaction rate", { big: true, color: "#5eead4" }); api.readout("act", "Enzyme activity"); api.readout("busy", "Active sites occupied"); api.readout("made", "Products made");
    const plot = api.plot({ title: "Reaction rate (products / s)", series: [{ label: "rate", color: "#5eead4" }], min: 0, max: 8, span: 300 });
    api.slider({ label: "Temperature", min: 0, max: 70, step: 1, value: T, unit: "°C" }, (v) => (T = v));
    api.slider({ label: "pH", min: 1, max: 13, step: 0.5, value: pH }, (v) => (pH = v));
    api.slider({ label: "Substrate molecules", min: 5, max: MAXS, step: 1, value: S }, (v) => (S = v));
    api.choice("Inhibitor", [{ value: "none", label: "None" }, { value: "comp", label: "Competitive" }, { value: "non", label: "Noncompetitive" }], inhib, (v) => { inhib = v; });
    const activity = () => {
      const den = 1 / (1 + Math.exp((T - Tm) / 2.5)); // fraction folded (denatures above ~45 °C)
      const ph = Math.exp(-((pH - optPH) ** 2) / 4.5);
      return { den, ph, arr: Math.exp(-5000 * (1 / (T + 273) - 1 / 310)) };
    };
    return {
      update(dt, t) {
        const a = activity();
        // keep substrate count in line with the slider
        const free = subs.filter((s) => s.state === "free");
        if (subs.length < S) subs.push(mkSub(rpos()));
        if (subs.length > S && free.length) { const s = free[0]; api.root.remove(s.g); subs.splice(subs.indexOf(s), 1); }
        const nInh = inhib === "none" ? 0 : 8;
        while (inhs.length < nInh) inhs.push(mkInh());
        while (inhs.length > nInh) { const q = inhs.pop(); if (q.on) q.on.inh = null; api.root.remove(q.m); }
        inhs.forEach((q) => q.m.material.color.setHex(inhib === "comp" ? 0xf87171 : 0xfb923c));
        const Dm = 0.5 * (T + 273) / 310; // diffusion speeds up with temperature
        const step = Math.sqrt(2 * Dm * dt);
        const move = (p) => { p.add(V(api.gauss() * step, api.gauss() * step, api.gauss() * step)); p.x = api.clamp(p.x, -5.8, 5.8); p.y = api.clamp(p.y, -3.3, 3.3); p.z = api.clamp(p.z, -3.3, 3.3); };
        ENZ.forEach((e) => {
          // denaturation: the fold (and the pocket) melts away
          const wob = (1 - a.den) * 0.35 + (1 - a.ph) * 0.12;
          const pos = e.geo.attributes.position;
          for (let k = 0; k < pos.count; k++) { const bx = e.base[k * 3], by = e.base[k * 3 + 1], bz = e.base[k * 3 + 2]; const w = 1 + wob * Math.sin(bx * 5 + t * 2 + e.ph) * Math.cos(bz * 4 + by * 3); pos.setXYZ(k, bx * w, by * w * (1 + (1 - a.den) * 0.3), bz * w); }
          pos.needsUpdate = true; e.geo.computeVertexNormals();
          e.body.material.color.setHex(a.den < 0.5 ? 0x64748b : 0x818cf8);
          e.site.visible = a.den > 0.3;
          e.g.rotation.y += dt * 0.15;
          e.g.updateMatrixWorld();
          const sp = e.site.getWorldPosition(V());
          if (e.bound) {
            e.tb -= dt; e.bound.g.position.lerp(sp, 0.25);
            if (e.tb <= 0) {
              const s = e.bound; e.bound = null; api.root.remove(s.g); subs.splice(subs.indexOf(s), 1);
              const g1 = Kit.hexRing(api, 0x4ade80); g1.position.copy(sp); const g2 = api.cyl(0.22, 0.1, 0xfbbf24, { seg: 5, pos: sp.clone() });
              const d = V(api.gauss(), api.gauss(), api.gauss()).normalize();
              prods.push({ m: g1, v: d.clone().multiplyScalar(1.5), life: 4 }, { m: g2, v: d.clone().multiplyScalar(-1.5), life: 4 });
              made++; window_.push(t);
            }
          } else if (a.den > 0.3 && !e.inh) {
            const c = subs.find((s) => s.state === "free" && s.p.distanceTo(sp) < 0.55);
            if (c) { c.state = "bound"; e.bound = c; e.tb = 0.5 / (a.arr * a.ph * a.den + 1e-3); }
          }
          // inhibitors
          if (!e.inh) { const q = inhs.find((q) => !q.on && q.p.distanceTo(inhib === "comp" ? sp : e.g.position.clone().add(V(0, -0.9, 0))) < 0.6); if (q && (inhib === "non" || !e.bound)) { q.on = e; e.inh = q; q.t = api.rand(2, 4); } }
        });
        inhs.forEach((q) => {
          if (q.on) { const e = q.on; const target = inhib === "comp" ? e.site.getWorldPosition(V()) : e.g.localToWorld(V(0, -0.85, 0)); q.p.lerp(target, 0.2); q.t -= dt; if (inhib === "non") { e.body.scale.setScalar(1 + 0.03 * Math.sin(t * 8)); e.site.visible = false; } if (q.t <= 0) { e.inh = null; q.on = null; q.p.add(V(0, 0.8, 0)); e.body.scale.setScalar(1); } }
          else move(q.p);
        });
        subs.forEach((s) => { if (s.state === "free") { move(s.p); s.g.rotation.x += dt; } });
        for (let i = prods.length - 1; i >= 0; i--) { const pr = prods[i]; pr.m.position.addScaledVector(pr.v, dt); pr.v.multiplyScalar(0.96); pr.life -= dt; if (pr.life < 1) pr.m.scale.setScalar(Math.max(0.01, pr.life)); if (pr.life <= 0) { api.root.remove(pr.m); prods.splice(i, 1); } }
        window_ = window_.filter((x) => t - x < 3);
        const rate = window_.length / Math.min(3, Math.max(t, 0.5));
        api.set("rate", rate.toFixed(1) + " / s");
        api.set("act", a.den < 0.5 ? "Denatured (shape lost)" : Math.round(a.den * a.ph * Math.min(1, a.arr) * 100) + "% of maximum" + (a.ph < 0.5 ? " · wrong pH" : ""));
        api.set("busy", `${ENZ.filter((e) => e.bound).length} / ${ENZ.length}` + (ENZ.some((e) => e.inh) ? ` · ${ENZ.filter((e) => e.inh).length} blocked` : ""));
        api.set("made", made);
        if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) plot.push([rate]);
      },
    };
  });

  // ===================================================================== ELECTRON TRANSPORT + ATP SYNTHASE (photosynthesis · respiration)
  L.register("etc", (api, P) => {
    const { V, THREE } = api;
    const photo = P.mode === "photo";
    api.view(V(0, 2.2, 14.5));
    const bl = Kit.bilayer(api, { w: 15, d: 5, head: photo ? 0x86efac : 0xfda4af });
    const top = photo ? "Thylakoid space (lumen)" : "Intermembrane space";
    const bot = photo ? "Stroma" : "Mitochondrial matrix";
    api.label(top + " · H⁺ builds up here", V(-4.5, 3.3, 0), { cls: "xs" }); api.label(bot, V(-6, -3.3, 0), { cls: "xs" });
    const CX = photo
      ? [{ n: "Photosystem II", x: -5.6, c: 0x22c55e, pump: 0 }, { n: "Cytochrome b₆f", x: -2.2, c: 0xf97316, pump: 2, at: 2 }, { n: "Photosystem I", x: 1.2, c: 0x16a34a, pump: 0 }, { n: "NADP⁺ reductase", x: 3.4, c: 0x0ea5e9, pump: 0 }]
      : [{ n: "Complex I", x: -5.6, c: 0x60a5fa, pump: 4, at: 0.3 }, { n: "Complex II", x: -3.6, c: 0x93c5fd, pump: 0 }, { n: "Complex III", x: -1.4, c: 0xf97316, pump: 4, at: 2 }, { n: "Complex IV", x: 1.6, c: 0xef4444, pump: 2, at: 4 }];
    CX.forEach((c) => { bl.hole(c.x, 0, 0.9); const m = api.group(); m.position.set(c.x, 0, 0); for (let i = 0; i < 5; i++) { const s = api.sphere(api.rand(0.4, 0.6), c.c, { parent: m, pos: V(api.rand(-0.35, 0.35), api.rand(-0.7, 0.8), api.rand(-0.3, 0.3)), rough: 0.4 }); } c.m = m; api.label(c.n, V(c.x, photo && c.n.startsWith("Photo") ? 1.9 : -1.9, 0.6), { cls: "xs" }); });
    // ATP synthase: Fo rotor in membrane + central stalk + F1 head below
    const SX = 5.8; bl.hole(SX, 0, 0.9);
    const rotor = api.group(); rotor.position.set(SX, 0, 0);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; api.cyl(0.12, 1.2, 0xc4b5fd, { parent: rotor, pos: V(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55) }); }
    api.cyl(0.12, 2.4, 0xe9d5ff, { parent: rotor, pos: V(0, -1.1, 0) });
    const head = api.group(); head.position.set(SX, -2.6, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; api.sphere(0.42, i % 2 ? 0xa78bfa : 0x7c3aed, { parent: head, pos: V(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5), rough: 0.35 }); }
    api.rod(V(SX + 0.9, 0.4, 0), V(SX + 0.9, -2.4, 0), 0.07, 0x94a3b8);
    api.label("ATP synthase", V(SX, 1.3, 0), { cls: "xs" });
    let Htop = photo ? 10 : 10, Hbot = 10, atp = 0, nadh = 0, o2 = 0, eFlow = 0, light = 70, block = false, uncouple = false, rot = 0, fluxH = 0;
    const HMAX = 160;
    const hMesh = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xf87171, { glow: 0.35 }), HMAX);
    const hp = Array.from({ length: HMAX }, () => V(api.rand(-7, 7), api.rand(0.9, 3.4), api.rand(-2.3, 2.3)));
    const eMesh = api.instanced(new THREE.SphereGeometry(1, 10, 8), api.mat(0xfde047, { glow: 1 }), 40);
    const path = photo
      ? [V(-5.6, 0.2, 0), V(-3.9, -0.1, 0.5), V(-2.2, 0.2, 0), V(-0.5, 1.2, 0.4), V(1.2, 0.2, 0), V(2.3, -1.3, 0.3), V(3.4, -1.1, 0)]
      : [V(-5.6, -0.6, 0), V(-3.4, -0.1, 0.6), V(-1.4, 0.2, 0), V(0.1, 1.2, 0.4), V(1.6, 0.2, 0), V(1.8, -1.4, 0)];
    let electrons = [];
    const photons = [];
    const outs = [];
    const spawnOut = (p, color, r = 0.16, v = V(0, -1, 0)) => { const m = api.sphere(r, color, { pos: p.clone(), glow: 0.4 }); outs.push({ m, v: v.clone().add(V(api.gauss() * 0.3, 0, api.gauss() * 0.3)), life: 2.5 }); };
    api.readout("grad", "H⁺ gradient (top : bottom)", { big: true, color: "#f87171" }); api.readout("atp", "ATP made", { color: "#a78bfa" }); api.readout("e", "Electron flow"); api.readout("x", photo ? "O₂ released · NADPH made" : "O₂ used · NADH oxidized");
    const plot = api.plot({ title: "Proton gradient & ATP", series: [{ label: "H⁺ in " + (photo ? "lumen" : "IMS"), color: "#f87171" }, { label: "ATP rate ×10", color: "#a78bfa" }], min: 0, max: 160, span: 300 });
    if (photo) api.slider({ label: "Light intensity", min: 0, max: 100, step: 5, value: light, unit: "%" }, (v) => (light = v));
    else api.toggle("Cyanide (blocks Complex IV)", false, (v) => (block = v));
    api.toggle("Uncoupler (H⁺ leak, e.g. DNP)", false, (v) => (uncouple = v));
    let eT = 0, frame = 0, atpT = 0, atpRate = 0, aw = [];
    return {
      update(dt, t) {
        bl.draw(t);
        // electron supply
        const supply = photo ? light / 100 * 2.2 : 2.2;
        const backPressure = Math.max(0, (Htop - 120) / 40); // gradient too steep → transport slows (respiratory control)
        const canFlow = !(block) && (uncouple ? 1 : 1 - Math.min(0.9, backPressure));
        eT += dt * supply * canFlow;
        if (eT > 1 && electrons.length < 40) {
          eT -= 1; electrons.push({ s: 0 });
          if (photo) { photons.push({ p: V(-5.6 + api.gauss() * 0.3, 6, 0.4), target: V(-5.6, 0.6, 0), life: 0.7 }); spawnOut(V(-5.6, 1.1, 0.6), 0xff4d6d, 0.12, V(0, 1.2, 0)); o2 += 0.25; Htop += 1; }
          else { nadh++; spawnOut(V(-5.6, -1.6, 0.6), 0x93c5fd, 0.18, V(-0.6, -1, 0)); }
        }
        electrons = electrons.filter((e) => {
          const prev = e.s; e.s += dt * 1.6 * canFlow;
          // pumps fire as the electron passes each complex
          CX.forEach((c) => { if (c.pump && prev < c.at && e.s >= c.at) Htop += c.pump / (photo ? 1 : 2); });
          if (photo && prev < 4 && e.s >= 4) photons.push({ p: V(1.2 + api.gauss() * 0.3, 6, 0.4), target: V(1.2, 0.6, 0), life: 0.7 });
          if (e.s >= path.length - 1) { if (photo) { spawnOut(V(3.4, -1.6, 0), 0x0ea5e9, 0.15, V(0, -1, 0)); nadh += 0.5; } else { o2 += 0.25; spawnOut(V(1.8, -1.6, 0), 0x60a5fa, 0.12, V(0, -1, 0)); } return false; }
          return true;
        });
        electrons.forEach((e, i) => { const k = Math.min(Math.floor(e.s), path.length - 2); eMesh.ball(i, path[k].clone().lerp(path[k + 1], e.s - k), 0.11); });
        for (let i = electrons.length; i < 40; i++) eMesh.hide(i); eMesh.commit();
        photons.forEach((ph) => { ph.life -= dt; if (!ph.m) ph.m = api.rod(ph.p, ph.p.clone().add(V(0, 0.8, 0)), 0.03, 0xfde047, { glow: 1 }); ph.p.lerp(ph.target, 0.18); ph.m.set(ph.p, ph.p.clone().add(V(0.1, 0.9, 0))); });
        for (let i = photons.length - 1; i >= 0; i--) if (photons[i].life <= 0) { api.root.remove(photons[i].m); photons.splice(i, 1); }
        // ATP synthase: H⁺ flow down the gradient spins the rotor; ~3.3 H⁺ per ATP
        const drive = Math.max(0, Htop - Hbot - 8);
        fluxH = drive * 0.25;
        Htop -= fluxH * dt; if (uncouple) Htop -= Math.max(0, Htop - Hbot) * 0.5 * dt;
        Htop = api.clamp(Htop, Hbot, HMAX);
        rot += fluxH * dt * 0.9; rotor.rotation.y = rot;
        atpT += fluxH * dt / 3.3;
        while (atpT >= 1) { atpT -= 1; atp++; aw.push(t); spawnOut(V(SX, -3.1, 0), 0xa78bfa, 0.18, V(api.gauss(), -1, api.gauss())); }
        aw = aw.filter((x) => t - x < 3); atpRate = aw.length / 3;
        // H⁺ particles: as many as the gradient
        const nTop = Math.round(Htop);
        hp.forEach((p, i) => { p.add(V(api.gauss() * 0.04, api.gauss() * 0.04, api.gauss() * 0.04)); p.x = api.clamp(p.x, -7, 7); p.y = api.clamp(p.y, 0.9, 3.4); p.z = api.clamp(p.z, -2.3, 2.3); hMesh.ball(i, p, i < nTop ? 0.09 : 0); });
        hMesh.commit();
        for (let i = outs.length - 1; i >= 0; i--) { const o = outs[i]; o.m.position.addScaledVector(o.v, dt); o.life -= dt; if (o.life < 0.6) o.m.scale.setScalar(Math.max(0.01, o.life / 0.6)); if (o.life <= 0) { api.root.remove(o.m); outs.splice(i, 1); } }
        api.set("grad", `${Math.round(Htop)} : ${Hbot}`);
        api.set("atp", `${atp} (${atpRate.toFixed(1)}/s)`);
        api.set("e", canFlow < 0.05 ? (block ? "stopped (no final acceptor)" : "stopped") : (canFlow * supply).toFixed(1) + " e⁻/s" + (uncouple ? " · energy lost as heat" : ""));
        api.set("x", photo ? `${o2.toFixed(1)} O₂ · ${Math.floor(nadh)} NADPH` : `${o2.toFixed(1)} O₂ · ${nadh} NADH`);
        if (++frame % 6 === 0) plot.push([Htop, atpRate * 10]);
      },
    };
  });

  // ===================================================================== METABOLIC CYCLES (Krebs · Calvin)
  L.register("cycle", (api, P) => {
    const { V, THREE } = api;
    const calvin = P.mode === "calvin";
    api.view(V(0, 7.5, 11));
    const R = 3.6;
    const ST = calvin
      ? [{ n: "3 RuBP", c: 15, note: "" }, { n: "6 × 3-PGA", c: 18, in: "+3 CO₂", by: "Rubisco fixes carbon" }, { n: "6 × 1,3-BPG", c: 18, use: "6 ATP" }, { n: "6 × G3P", c: 18, use: "6 NADPH" }, { n: "5 × G3P", c: 15, out: "1 G3P → sugar" }, { n: "3 RuBP", c: 15, use: "3 ATP", last: true }]
      : [{ n: "Oxaloacetate", c: 4 }, { n: "Citrate", c: 6, in: "+ Acetyl-CoA (2C)" }, { n: "Isocitrate", c: 6 }, { n: "α-Ketoglutarate", c: 5, co2: 1, nadh: 1 }, { n: "Succinyl-CoA", c: 4, co2: 1, nadh: 1 }, { n: "Succinate", c: 4, atp: 1 }, { n: "Fumarate", c: 4, fadh: 1 }, { n: "Malate", c: 4 }, { n: "Oxaloacetate", c: 4, nadh: 1, last: true }];
    const n = ST.length - 1;
    const pos = (i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return V(Math.cos(a) * R, 0, Math.sin(a) * R); };
    const ring = api.mesh(new THREE.TorusGeometry(R, 0.05, 8, 120), 0x94a3b8, { opacity: 0.5 }); ring.rotation.x = Math.PI / 2;
    ST.slice(0, n).forEach((s, i) => { api.sphere(0.2, calvin ? 0x4ade80 : 0x60a5fa, { pos: pos(i), glow: 0.3 }); api.label(s.n, pos(i).add(V(0, 0.6, 0)).multiplyScalar(1.12), { cls: "xs" }); });
    api.label(calvin ? "Calvin cycle (stroma)" : "Krebs cycle (matrix)", V(0, 0.4, 0), { cls: "am" });
    // carbon token: one sphere per carbon atom
    const tok = api.group();
    const carb = Array.from({ length: 18 }, (_, i) => api.sphere(0.17, 0x5b6475, { parent: tok, rough: 0.3 }));
    const counts = { co2: 0, nadh: 0, fadh: 0, atp: 0, g3p: 0, atpUse: 0, nadphUse: 0, turns: 0 };
    const fly = [];
    const emit = (p, color, txt, dir = 1) => { const m = api.sphere(0.2, color, { pos: p.clone(), glow: 0.5 }); const l = api.label(txt, m, { cls: "xs", offset: V(0, 0.35, 0) }); fly.push({ m, l, v: p.clone().setY(0).normalize().multiplyScalar(1.6 * dir).add(V(0, 1.2, 0)), life: 2.2 }); };
    if (calvin) { api.readout("g3p", "G3P exported (sugar)", { big: true, color: "#4ade80" }); api.readout("co2", "CO₂ fixed"); api.readout("atp", "ATP used"); api.readout("nadph", "NADPH used"); }
    else { api.readout("turn", "Turns", { big: true }); api.readout("co2", "CO₂ released", { color: "#94a3b8" }); api.readout("nadh", "NADH made", { color: "#60a5fa" }); api.readout("fadh", "FADH₂ made", { color: "#f472b6" }); api.readout("atp", "ATP (GTP) made", { color: "#a78bfa" }); }
    api.readout("c", "Carbons in the molecule");
    let speed = 1, s = 0, photoresp = false;
    api.slider({ label: "Cycle speed", min: 0.2, max: 2, step: 0.1, value: 1, unit: "×" }, (v) => (speed = v));
    if (calvin) api.toggle("Hot, dry day (photorespiration)", false, (v) => (photoresp = v));
    let last = -1;
    return {
      update(dt, t) {
        s += dt * speed * 0.55;
        const i = Math.floor(s) % n, f = s - Math.floor(s);
        if (i !== last) {
          last = i; const st = ST[i + 1] || ST[0];
          const p = pos(i + 1);
          if (!calvin) {
            if (st.co2) { counts.co2++; emit(p, 0x94a3b8, "CO₂"); }
            if (st.nadh) { counts.nadh++; emit(p, 0x60a5fa, "NADH"); }
            if (st.fadh) { counts.fadh++; emit(p, 0xf472b6, "FADH₂"); }
            if (st.atp) { counts.atp++; emit(p, 0xa78bfa, "ATP"); }
            if (st.in) emit(p.clone().multiplyScalar(1.7), 0xfbbf24, "Acetyl-CoA", -1);
            if (st.last) counts.turns++;
          } else {
            if (st.in) { if (photoresp && Math.random() < 0.35) { emit(p, 0xf87171, "O₂ fixed (wasted)"); } else { counts.co2 += 3; emit(p.clone().multiplyScalar(1.7), 0x94a3b8, "3 CO₂", -1); } }
            if (st.use === "6 ATP") { counts.atpUse += 6; emit(p, 0xa78bfa, "6 ATP → ADP"); }
            if (st.use === "6 NADPH") { counts.nadphUse += 6; emit(p, 0x0ea5e9, "6 NADPH → NADP⁺"); }
            if (st.use === "3 ATP") { counts.atpUse += 3; emit(p, 0xa78bfa, "3 ATP → ADP"); }
            if (st.out) { counts.g3p++; emit(p, 0x4ade80, "G3P → glucose"); }
          }
        }
        const a = pos(i), b = pos(i + 1);
        const mid = a.clone().lerp(b, api.ease(f)); mid.setLength(R);
        tok.position.copy(mid).setY(0.25 + Math.sin(t * 3) * 0.05);
        const cNow = Math.round(api.lerp(ST[i].c, ST[i + 1]?.c ?? ST[0].c, f > 0.5 ? 1 : 0));
        carb.forEach((m, k) => { m.visible = k < cNow; const ph = k * 2.39996; const rr = 0.23 * Math.sqrt(k + 0.5); m.position.set(Math.cos(ph) * rr * 0.9, Math.sin(k * 1.3) * 0.12, Math.sin(ph) * rr * 0.9); });
        api.set("c", `${cNow} C · ${ST[i + 1]?.n || ST[0].n}`);
        if (calvin) { api.set("g3p", counts.g3p); api.set("co2", counts.co2); api.set("atp", counts.atpUse); api.set("nadph", counts.nadphUse); }
        else { api.set("turn", `${counts.turns} (2 per glucose)`); api.set("co2", counts.co2); api.set("nadh", counts.nadh); api.set("fadh", counts.fadh); api.set("atp", counts.atp); }
        for (let k = fly.length - 1; k >= 0; k--) { const o = fly[k]; o.m.position.addScaledVector(o.v, dt); o.life -= dt; if (o.life < 0.5) o.m.scale.setScalar(Math.max(0.01, o.life * 2)); if (o.life <= 0) { o.l.remove(); api.root.remove(o.m); fly.splice(k, 1); } }
      },
    };
  });

  // ===================================================================== CELL SIGNALING (cascade · feedback)
  L.register("signal", (api, P) => {
    if (P.mode === "feedback") return glucose(api, P);
    const { V, THREE } = api;
    api.view(V(0, 3, 13.5));
    const bl = Kit.bilayer(api, { w: 13, d: 6, y: 1.2, head: 0xfda4af });
    let conc = P.ligand ?? 30, blocker = false, pde = true;
    const RX = [-4.5, -1.5, 1.5, 4.5].map((x, i) => {
      bl.hole(x, i % 2 ? 1 : -1, 0.7);
      const g = Kit.channel(api, x, i % 2 ? 1 : -1, 0x60a5fa, { n: 7, r: 0.38, h: 1.8, y: 1.2 });
      const pocket = api.sphere(0.2, 0x0ea5e9, { parent: g, pos: V(0, 1.1, 0), opacity: 0.5 });
      return { g, x, z: i % 2 ? 1 : -1, bound: null, t: 0, active: 0, blocked: null, pocket };
    });
    api.label("Receptor (GPCR)", RX[0].g, { cls: "xs", offset: V(0, 1.9, 0) });
    api.label("Outside: signal molecules", V(-5.5, 4.3, 0), { cls: "xs" }); api.label("Inside the cell", V(-5.5, -3.6, 0), { cls: "xs" });
    const ligs = [];
    const mkLig = (block) => { const m = api.sphere(0.18, block ? 0xf87171 : 0xfde047, { glow: block ? 0.2 : 0.6 }); m.position.set(api.rand(-6, 6), api.rand(2.6, 4.6), api.rand(-2.8, 2.8)); return { m, p: m.position, on: null, block }; };
    const nucleus = api.sphere(1.4, 0xa78bfa, { pos: V(0, -5.6, 0), opacity: 0.35, depthWrite: false });
    api.label("Response: gene expression / glycogen breakdown", V(0, -4, 1.3), { cls: "xs" });
    const MAXC = 260;
    const camp = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0x5eead4, { glow: 0.4 }), MAXC);
    const cp = []; // cAMP particles
    const kin = Array.from({ length: 14 }, (_, i) => { const m = api.sphere(0.24, 0x475569, { pos: V(api.rand(-5, 5), api.rand(-2.8, -0.8), api.rand(-2, 2)), rough: 0.4 }); return { m, on: 0, home: m.position.clone() }; });
    const prod = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0x4ade80, { glow: 0.3 }), 400);
    const pp = [];
    api.readout("rec", "Receptors activated", { big: true }); api.readout("camp", "cAMP (second messenger)", { color: "#5eead4" }); api.readout("kin", "Kinases switched on", { color: "#fbbf24" }); api.readout("prod", "Response molecules", { color: "#4ade80" }); api.readout("amp", "Amplification");
    const plot = api.plot({ title: "Signal strength through the cascade", series: [{ label: "receptors ×50", color: "#fde047" }, { label: "cAMP", color: "#5eead4" }, { label: "products/2", color: "#4ade80" }], min: 0, max: 260, span: 300 });
    api.slider({ label: "Signal (ligand) molecules", min: 0, max: 60, step: 1, value: conc }, (v) => (conc = v));
    api.toggle("Antagonist drug blocks receptors", false, (v) => (blocker = v));
    api.toggle("Phosphodiesterase (turns signal off)", true, (v) => (pde = v));
    let frame = 0;
    return {
      update(dt, t) {
        bl.draw(t);
        const nL = ligs.filter((l) => !l.block).length, nB = ligs.filter((l) => l.block).length;
        if (nL < conc) ligs.push(mkLig(false));
        if (nL > conc) { const l = ligs.find((l) => !l.block && !l.on); if (l) { api.root.remove(l.m); ligs.splice(ligs.indexOf(l), 1); } }
        if (blocker && nB < 12) ligs.push(mkLig(true));
        if (!blocker && nB) { const l = ligs.find((l) => l.block); if (l.on) l.on.blocked = null; api.root.remove(l.m); ligs.splice(ligs.indexOf(l), 1); }
        ligs.forEach((l) => {
          if (l.on) { const r = l.on; l.p.lerp(V(r.x, 2.3, r.z), 0.2); return; }
          const s = Math.sqrt(2 * 1.0 * dt); l.p.add(V(api.gauss() * s, api.gauss() * s, api.gauss() * s));
          l.p.x = api.clamp(l.p.x, -6.2, 6.2); l.p.y = api.clamp(l.p.y, 2.3, 4.8); l.p.z = api.clamp(l.p.z, -2.9, 2.9);
          const r = RX.find((r) => !r.bound && !r.blocked && (l.p.x - r.x) ** 2 + (l.p.z - r.z) ** 2 < 0.35 && l.p.y < 2.7);
          if (r) { l.on = r; if (l.block) r.blocked = l; else { r.bound = l; r.t = api.rand(1.5, 3); } }
        });
        RX.forEach((r) => {
          if (r.bound) { r.t -= dt; if (r.t <= 0) { r.bound.on = null; r.bound.p.y = 3.4; r.bound = null; } }
          r.active = r.bound ? 1 : 0;
          r.g.children.forEach((c) => c.material.color.setHex(r.blocked ? 0x7f1d1d : r.active ? 0xfde047 : 0x60a5fa));
          // each active receptor (via G protein → adenylyl cyclase) makes many cAMP
          if (r.active && cp.length < MAXC) for (let k = 0; k < 2; k++) cp.push(V(r.x + api.gauss() * 0.3, 0.2, r.z + api.gauss() * 0.3));
        });
        for (let i = cp.length - 1; i >= 0; i--) { const p = cp[i]; const s = Math.sqrt(2 * 1.4 * dt); p.add(V(api.gauss() * s, api.gauss() * s, api.gauss() * s)); p.x = api.clamp(p.x, -6.2, 6.2); p.y = api.clamp(p.y, -3.4, 0.1); p.z = api.clamp(p.z, -2.9, 2.9); if (pde && Math.random() < dt * 0.6) cp.splice(i, 1); }
        cp.forEach((p, i) => camp.ball(i, p, 0.08)); for (let i = cp.length; i < MAXC; i++) camp.hide(i); camp.commit();
        // kinases switch on in proportion to cAMP, then each makes products (phosphorylase → glucose-1-phosphate)
        const target = Math.round(Math.min(kin.length, cp.length / 12));
        kin.forEach((k, i) => { k.on = i < target ? Math.min(1, k.on + dt * 2) : Math.max(0, k.on - dt); k.m.material.color.setHex(k.on > 0.5 ? 0xfbbf24 : 0x475569); k.m.material.emissive.setHex(k.on > 0.5 ? 0xfbbf24 : 0); k.m.material.emissiveIntensity = 0.4; k.m.position.copy(k.home).add(V(Math.sin(t + i) * 0.1, Math.cos(t * 1.3 + i) * 0.1, 0)); if (k.on > 0.5 && pp.length < 400 && Math.random() < dt * 6) pp.push({ p: k.m.position.clone(), v: V(api.gauss(), -1.2, api.gauss()) }); });
        for (let i = pp.length - 1; i >= 0; i--) { const q = pp[i]; q.p.addScaledVector(q.v, dt * 0.6); if (q.p.y < -5.2 || (pde && Math.random() < dt * 0.15)) pp.splice(i, 1); }
        pp.forEach((q, i) => prod.ball(i, q.p, 0.07)); for (let i = pp.length; i < 400; i++) prod.hide(i); prod.commit();
        nucleus.material.emissive.setHex(0xa78bfa); nucleus.material.emissiveIntensity = Math.min(1, pp.length / 200);
        const act = RX.filter((r) => r.active).length, kOn = kin.filter((k) => k.on > 0.5).length;
        api.set("rec", `${act} / ${RX.length}` + (RX.some((r) => r.blocked) ? ` · ${RX.filter((r) => r.blocked).length} blocked` : ""));
        api.set("camp", cp.length); api.set("kin", kOn); api.set("prod", pp.length);
        api.set("amp", act ? `1 receptor → ~${Math.round(pp.length / act)} products` : "—");
        if (++frame % 6 === 0) plot.push([act * 50, cp.length, pp.length / 2]);
      },
    };
  });

  function glucose(api, P) {
    const { V, THREE } = api;
    api.view(V(0, 3, 13));
    // blood vessel with glucose; pancreas releases insulin (lowers) and glucagon (raises)
    const vessel = api.cyl(1.6, 14, 0xef4444, { opacity: 0.16, open: true, side: "double", depthWrite: false }); vessel.rotation.z = Math.PI / 2;
    api.label("Blood vessel", V(-6, 1.9, 0), { cls: "xs" });
    const panc = api.group(); panc.position.set(-3, -3.2, 0);
    for (let i = 0; i < 9; i++) api.sphere(0.32, i % 3 ? 0x60a5fa : 0xfbbf24, { parent: panc, pos: V(api.gauss() * 0.45, api.gauss() * 0.3, api.gauss() * 0.4), rough: 0.4 });
    api.label("Pancreas (islet cells)", panc, { cls: "xs", offset: V(0, -0.9, 0) });
    const cells = [2, 4.5].map((x) => { const m = api.sphere(1.1, 0xfda4af, { pos: V(x, -3.2, 0), opacity: 0.6 }); return m; });
    api.label("Body cells take up glucose", cells[0], { cls: "xs", offset: V(1.2, -1.4, 0) });
    const liver = api.sphere(1.1, 0x9a3412, { pos: V(3.5, 3.4, 0), rough: 0.5 }); liver.scale.set(1.5, 0.8, 1);
    api.label("Liver (releases glucose)", liver, { cls: "xs", offset: V(0, 1.1, 0) });
    let G = 90, I = 5, Gn = 1, meal = 0, ex = 0, t1 = !!P.diabetes, tm = 0;
    const NG = 220; const gm = api.instanced(new THREE.SphereGeometry(1, 8, 6), api.mat(0xffffff, { glow: 0.2 }), NG, { color: 0xffffff });
    const gp = Array.from({ length: NG }, () => ({ p: V(api.rand(-7, 7), api.gauss() * 0.6, api.gauss() * 0.6), v: api.rand(1, 2) }));
    const hormones = [];
    api.readout("g", "Blood glucose", { big: true }); api.readout("st", "Status"); api.readout("i", "Insulin", { color: "#60a5fa" }); api.readout("gn", "Glucagon", { color: "#fbbf24" }); api.readout("clock", "Time");
    const plot = api.plot({ title: "Blood glucose (mg/dL) · setpoint 90", series: [{ label: "glucose", color: "#f5f5f7" }, { label: "insulin ×5", color: "#60a5fa" }], min: 40, max: 300, span: 400, refLine: 90 });
    api.button("Eat a meal", () => (meal += 1), { primary: true }); api.button("Exercise", () => (ex = 1)); api.button("Skip meals (fast)", () => (G -= 25));
    api.toggle("Type 1 diabetes (no insulin)", t1, (v) => (t1 = v));
    return {
      update(dt) {
        // ODE in simulated minutes: 1 real second ≈ 4 minutes
        const h = dt * 4;
        for (let k = 0; k < 4; k++) {
          const s = h / 4;
          const Ra = 8 * meal; meal *= Math.exp(-s / 35);
          const uptake = (0.012 + 0.006 * ex + (t1 ? 0 : 0.0008) * I) * G;
          const egp = Gn * 1.224 * (0.9 + 0.6 / (1 + I)) / 1.1; // insulin also tells the liver to hold glucose back
          G += (Ra + egp - uptake) * s;
          I += ((t1 ? 0 : 0.2 * Math.max(0, G - 90) + 0.4) - 0.2 * I) * s * 0.25;
          Gn += ((Math.max(0, 90 - G) * 0.08 + 1) - Gn) * s * 0.08;
          ex *= Math.exp(-s / 40);
          G = api.clamp(G, 30, 450);
        }
        tm += h;
        // particles: number tracks glucose concentration
        const nShow = Math.round(api.clamp(G / 300, 0, 1) * NG);
        gp.forEach((q, i) => { q.p.x += q.v * dt; if (q.p.x > 7) q.p.x = -7; gm.ball(i, q.p, i < nShow ? 0.09 : 0); });
        gm.commit();
        if (!t1 && Math.random() < dt * I * 0.15) { const m = api.sphere(0.12, 0x60a5fa, { glow: 0.6, pos: panc.position.clone() }); hormones.push({ m, v: V(api.rand(-0.5, 2), 2.5, api.gauss() * 0.3), life: 2.5 }); }
        if (Math.random() < dt * (Gn - 0.9) * 3) { const m = api.sphere(0.12, 0xfbbf24, { glow: 0.6, pos: panc.position.clone() }); hormones.push({ m, v: V(api.rand(0, 2), 2.5, api.gauss() * 0.3), life: 2.5 }); }
        for (let i = hormones.length - 1; i >= 0; i--) { const o = hormones[i]; o.m.position.addScaledVector(o.v, dt); o.life -= dt; if (o.life <= 0) { api.root.remove(o.m); hormones.splice(i, 1); } }
        cells.forEach((c) => c.scale.setScalar(1 + 0.08 * Math.min(1, I / 40)));
        api.set("g", Math.round(G) + " mg/dL");
        api.set("st", G > 180 ? "High (hyperglycemia)" : G < 70 ? "Low (hypoglycemia)" : "Normal range");
        api.set("i", I.toFixed(0) + " µU/mL"); api.set("gn", Gn.toFixed(2) + "× baseline");
        api.set("clock", `${Math.floor(tm / 60)} h ${Math.floor(tm % 60)} min`);
        plot.push([G, I * 5]);
      },
    };
  }
})();
