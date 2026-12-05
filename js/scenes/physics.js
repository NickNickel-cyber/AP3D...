/*
 * Physics 3D scenes. All motion is numerically simulated from the governing equations
 * (Newton's laws, conservation of momentum/energy/angular momentum, gravity, SHM, fluids).
 * 1 scene unit = 1 meter unless noted.
 */
(function () {
  const L = window.Lucid3D;
  const fmt = (v, d = 2) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d);

  function cart(api, color, o = {}) {
    const { V, THREE } = api;
    const g = api.group(); const w = o.w || 1, h = 0.35;
    api.box(w, h, 0.6, color, { parent: g, pos: V(0, 0.32, 0), rough: 0.25, metal: 0.2 });
    api.box(w * 0.9, 0.05, 0.62, 0xffffff, { parent: g, pos: V(0, 0.5, 0), opacity: 0.25 });
    const wheels = [];
    [[-w * 0.32, 0.27], [w * 0.32, 0.27], [-w * 0.32, -0.27], [w * 0.32, -0.27]].forEach(([x, z]) => { const wh = api.cyl(0.13, 0.08, 0x111827, { parent: g, pos: V(x, 0.13, z), metal: 0.3 }); wh.rotation.x = Math.PI / 2; wheels.push(wh); api.box(0.05, 0.2, 0.02, 0xcbd5e1, { parent: wh, pos: V(0, 0, 0.05) }); });
    return { g, wheels, x: 0, v: 0, w, place() { g.position.x = this.x; wheels.forEach((wh) => (wh.rotation.y = -this.x / 0.13)); } };
  }
  function track(api, len = 18) {
    const { V } = api;
    api.box(len, 0.08, 0.9, 0x1f2937, { pos: V(0, -0.04, 0), metal: 0.4 });
    for (let x = -len / 2; x <= len / 2; x++) { api.box(0.02, 0.01, 0.9, x % 2 === 0 ? 0x94a3b8 : 0x475569, { pos: V(x, 0.005, 0) }); if (x % 2 === 0) api.label(`${x} m`, V(x, -0.25, 0.7), { cls: "xs" }); }
  }

  // ===================================================================== TRACK (kinematics · work · collision · explosion · impulse)
  L.register("track", (api, P) => {
    const { V } = api;
    const mode = P.mode || "kinematics";
    api.view(V(0, 4.5, 13), V(0, 0.4, 0));
    track(api);
    const G = 9.8;
    // ------------------------------------------------ kinematics
    if (mode === "kinematics") {
      const c = cart(api, 0x8b5cf6);
      let v0 = 1, a = 0.8, t = 0, done = 0, dots = [], tick = 0;
      const va = api.arrow(api.C.cyan), aa = api.arrow(api.C.amber);
      api.readout("t", "Time", { big: true }); api.readout("x", "Position x"); api.readout("v", "Velocity v"); api.readout("a", "Acceleration a");
      const chart = api.plot({ title: "x (m) and v (m/s) vs time", series: [{ label: "x", color: "#a78bfa" }, { label: "v", color: "#5eead4" }], span: 600, min: -9, max: 9 });
      const reset = () => { c.x = -8; c.v = v0; t = 0; done = 0; dots.forEach((d) => api.root.remove(d)); dots = []; tick = 0; chart.clear(); };
      api.slider({ label: "Initial velocity v₀", min: -2, max: 6, step: 0.1, value: v0, unit: "m/s" }, (v) => { v0 = v; reset(); });
      api.slider({ label: "Acceleration a", min: -2, max: 2, step: 0.1, value: a, unit: "m/s²" }, (v) => { a = v; reset(); });
      api.button("Restart", reset, { primary: true });
      api.caption("Dots are dropped every 0.5 s. Equal spacing means constant velocity; growing spacing means speeding up. x = x₀ + v₀t + ½at²");
      reset();
      return {
        update(dt) {
          if (done) { done += dt; if (done > 2) reset(); return; }
          t += dt; c.v += a * dt; c.x += c.v * dt; c.place();
          tick += dt; if (tick >= 0.5) { tick -= 0.5; dots.push(api.sphere(0.07, api.C.pink, { glow: 0.8, pos: V(c.x, 0.08, 0.5) })); }
          if (c.x > 8.5 || c.x < -8.6) done = 0.001;
          va.set(V(c.x, 1.0, 0), V(c.v * 0.5, 0, 0)); aa.set(V(c.x, 1.35, 0), V(a * 0.8, 0, 0));
          api.set("t", fmt(t, 2) + " s"); api.set("x", fmt(c.x, 2) + " m"); api.set("v", fmt(c.v, 2) + " m/s"); api.set("a", fmt(a, 1) + " m/s²");
          chart.push([c.x, c.v]);
        },
      };
    }
    // ------------------------------------------------ Newton's second law
    if (mode === "newton2") {
      const c = cart(api, 0x8b5cf6);
      let F = 4, m = 2, mu = 0.05, t = 0, done = 0;
      const fa = api.arrow(api.C.green), fr = api.arrow(api.C.red), va = api.arrow(api.C.cyan);
      api.label("F", c.g, { offset: V(-1.2, 0.9, 0), cls: "gr" });
      api.readout("fn", "Net force = F − friction", { big: true }); api.readout("ap", "Predicted a = F_net / m"); api.readout("am", "Measured a (from the motion)"); api.readout("v", "Velocity");
      const chart = api.plot({ title: "v (m/s) vs time: slope = acceleration", series: [{ label: "v", color: "#5eead4" }], span: 500, min: 0, max: 8 });
      let v0 = 0, t0 = 0;
      const reset = () => { c.x = -8; c.v = 0; t = 0; done = 0; chart.clear(); v0 = 0; t0 = 0; };
      api.slider({ label: "Applied force F", min: 0, max: 12, step: 0.5, value: F, unit: "N" }, (v) => { F = v; reset(); });
      api.slider({ label: "Mass m", min: 0.5, max: 6, step: 0.5, value: m, unit: "kg" }, (v) => { m = v; c.g.scale.set(1, 0.7 + m * 0.15, 1); reset(); });
      api.slider({ label: "Friction μₖ", min: 0, max: 0.2, step: 0.01, value: mu }, (v) => { mu = v; reset(); });
      api.button("Restart", reset, { primary: true });
      api.caption("Newton's 2nd law: a = F_net / m. Double the force and the acceleration doubles; double the mass and it halves. No net force means no acceleration (1st law).");
      reset();
      return {
        update(dt) {
          if (done) { done += dt; if (done > 2) reset(); return; }
          const fs = mu * m * G, fk = c.v > 1e-4 ? fs : Math.min(fs, F);
          const Fnet = Math.max(F - fk, c.v > 1e-4 ? F - fk : 0); const a = Fnet / m;
          c.v = Math.max(0, c.v + a * dt); c.x += c.v * dt; t += dt; c.place();
          if (c.x > 8.5) done = 0.001;
          fa.set(V(c.x - 0.55 - F * 0.1, 0.4, 0), V(F * 0.1, 0, 0)); fr.set(V(c.x + 0.55, 0.25, 0), V(-fk * 0.1, 0, 0)); va.set(V(c.x, 1.1, 0), V(c.v * 0.4, 0, 0));
          const am = t - t0 > 0.5 ? (c.v - v0) / (t - t0) : a; if (t - t0 > 0.5) { v0 = c.v; t0 = t; }
          api.set("fn", `${fmt(Fnet, 2)} N`); api.set("ap", `${fmt(a, 2)} m/s²`); api.set("am", `${fmt(am, 2)} m/s²`); api.set("v", `${fmt(c.v, 2)} m/s`);
          chart.push([c.v]);
        },
      };
    }
    // ------------------------------------------------ work–energy
    if (mode === "work") {
      const c = cart(api, 0x06b6d4);
      let m = 2, F = 6, mu = 0.05, Wapp = 0, Wf = 0, done = 0;
      api.box(6, 0.012, 0.92, 0x22c55e, { pos: V(-4, 0.012, 0), opacity: 0.35 }); api.label("Push zone (6 m)", V(-4, 0.2, 0.9), { cls: "sm gr" });
      const fa = api.arrow(api.C.green), fr = api.arrow(api.C.red);
      api.readout("wa", "Work by your push (F·d)", { color: "#4ade80" }); api.readout("wf", "Work by friction", { color: "#f87171" }); api.readout("wn", "Net work", { big: true }); api.readout("ke", "Kinetic energy ½mv²");
      const reset = () => { c.x = -7; c.v = 0; Wapp = Wf = 0; done = 0; };
      api.slider({ label: "Push force F", min: 0, max: 12, step: 0.5, value: F, unit: "N" }, (v) => { F = v; reset(); });
      api.slider({ label: "Mass m", min: 1, max: 6, step: 0.5, value: m, unit: "kg" }, (v) => { m = v; reset(); });
      api.slider({ label: "Friction coefficient μₖ", min: 0, max: 0.2, step: 0.01, value: mu }, (v) => { mu = v; reset(); });
      api.button("Restart", reset, { primary: true });
      api.caption("Work-energy theorem: the net work done on the cart equals its change in kinetic energy, W_net = ΔKE.");
      reset();
      return {
        update(dt) {
          if (done) { done += dt; if (done > 2) reset(); return; }
          const push = c.x < -1 ? F : 0; const f = c.v > 1e-4 ? mu * m * G : 0;
          const a = (push - f) / m; const x0 = c.x;
          c.v = Math.max(0, c.v + a * dt); c.x += c.v * dt; c.place();
          const dx = c.x - x0; Wapp += push * dx; Wf -= f * dx;
          if (c.x > 8.5 || (c.x > -1 && c.v < 1e-3)) done = 0.001;
          fa.set(V(c.x - 0.5 - push * 0.12, 0.4, 0), V(push * 0.12, 0, 0)); fr.set(V(c.x + 0.5, 0.25, 0), V(-f * 0.12, 0, 0));
          const ke = 0.5 * m * c.v * c.v;
          api.set("wa", `+${fmt(Wapp, 1)} J`); api.set("wf", `${fmt(Wf, 1)} J`); api.set("wn", `${fmt(Wapp + Wf, 1)} J`); api.set("ke", `${fmt(ke, 1)} J  ✓ equals net work`);
        },
      };
    }
    // ------------------------------------------------ collisions, explosion
    if (mode === "collision" || mode === "explosion") {
      const A = cart(api, 0x8b5cf6), B = cart(api, 0xf59e0b);
      let m1 = 1, m2 = 1, v1 = 3, v2 = 0, type = P.type || "elastic", hit = false, t = 0, stuck = false, released = false;
      const pa = api.arrow(0xa78bfa), pb = api.arrow(0xfbbf24);
      const la = api.label("", A.g, { offset: V(0, 1.6, 0), cls: "sm" }), lb = api.label("", B.g, { offset: V(0, 1.6, 0), cls: "sm" });
      const spring = api.cyl(0.08, 1, 0xe5e7eb, { metal: 0.6 }); spring.rotation.z = Math.PI / 2;
      api.readout("p0", "Total momentum before", { big: true }); api.readout("p1", "Total momentum after", { big: true }); api.readout("k0", "Kinetic energy before"); api.readout("k1", "Kinetic energy after");
      let p0 = 0, k0 = 0;
      const reset = () => {
        t = 0; hit = false; stuck = false; released = false;
        if (mode === "explosion") { A.x = -0.5; B.x = 0.5; A.v = B.v = 0; }
        else { A.x = -6; B.x = 1; A.v = v1; B.v = v2; }
        p0 = m1 * A.v + m2 * B.v; k0 = 0.5 * m1 * A.v ** 2 + 0.5 * m2 * B.v ** 2;
        A.g.scale.set(1, 0.8 + m1 * 0.2, 1); B.g.scale.set(1, 0.8 + m2 * 0.2, 1);
      };
      api.slider({ label: "Mass of purple cart m₁", min: 0.5, max: 4, step: 0.5, value: m1, unit: "kg" }, (v) => { m1 = v; reset(); });
      api.slider({ label: "Mass of orange cart m₂", min: 0.5, max: 4, step: 0.5, value: m2, unit: "kg" }, (v) => { m2 = v; reset(); });
      if (mode === "collision") {
        api.slider({ label: "Purple cart velocity v₁", min: 0, max: 5, step: 0.5, value: v1, unit: "m/s" }, (v) => { v1 = v; reset(); });
        api.slider({ label: "Orange cart velocity v₂", min: -3, max: 2, step: 0.5, value: v2, unit: "m/s" }, (v) => { v2 = v; reset(); });
        api.choice("Collision type", [{ value: "elastic", label: "Elastic (bouncy bumper)" }, { value: "inelastic", label: "Perfectly inelastic (Velcro)" }], type, (v) => { type = v; reset(); });
        api.caption("Momentum is always conserved in a collision. Kinetic energy is conserved only in elastic collisions; with Velcro, the carts stick and some KE turns into heat and sound.");
      } else {
        api.button("Release the spring", () => (released = true), { primary: true });
        api.caption("The carts start at rest (total p = 0). The spring pushes them apart with equal and opposite impulses, so the lighter cart moves faster and total momentum stays 0.");
      }
      api.button("Restart", reset);
      reset();
      return {
        update(dt) {
          t += dt;
          if (mode === "explosion" && released && !hit) { const E = 6, J = Math.sqrt((2 * E * m1 * m2) / (m1 + m2)); A.v = -J / m1; B.v = J / m2; hit = true; }
          A.x += A.v * dt; B.x += B.v * dt;
          if (mode === "collision" && !hit && A.x + 0.5 >= B.x - 0.5) {
            hit = true;
            if (type === "elastic") { const a = ((m1 - m2) * A.v + 2 * m2 * B.v) / (m1 + m2), b = ((m2 - m1) * B.v + 2 * m1 * A.v) / (m1 + m2); A.v = a; B.v = b; }
            else { const v = (m1 * A.v + m2 * B.v) / (m1 + m2); A.v = B.v = v; stuck = true; }
          }
          if (stuck) B.x = A.x + 1;
          A.place(); B.place();
          spring.visible = mode === "explosion" || type === "elastic"; spring.scale.y = mode === "explosion" ? (released ? 0.01 : 0.35) : 0.25;
          spring.position.set(mode === "explosion" ? 0 : B.x - 0.6, 0.35, 0);
          pa.set(V(A.x, 1.15, 0), V(m1 * A.v * 0.3, 0, 0)); pb.set(V(B.x, 1.15, 0), V(m2 * B.v * 0.3, 0, 0));
          la.set(`${m1} kg · ${fmt(A.v, 2)} m/s`); lb.set(`${m2} kg · ${fmt(B.v, 2)} m/s`);
          const p1 = m1 * A.v + m2 * B.v, k1 = 0.5 * m1 * A.v ** 2 + 0.5 * m2 * B.v ** 2;
          api.set("p0", `${fmt(p0, 2)} kg·m/s`); api.set("p1", hit ? `${fmt(p1, 2)} kg·m/s ✓` : "—");
          api.set("k0", `${fmt(k0, 2)} J`); api.set("k1", hit ? `${fmt(k1, 2)} J${Math.abs(k1 - k0) > 0.01 ? ` (${fmt(k0 - k1, 2)} J lost to heat)` : " (conserved)"}` : "—");
          if (Math.abs(A.x) > 9.5 || Math.abs(B.x) > 9.5 || t > 9) reset();
        },
      };
    }
    // ------------------------------------------------ impulse (hard vs soft bumper)
    if (mode === "impulse") {
      const c = cart(api, 0x8b5cf6);
      api.box(0.4, 1.6, 1.4, 0x475569, { pos: V(8.7, 0.8, 0), metal: 0.5 });
      let k = 3000, bumper = "hard", m = 1, v0 = 3, inC = false, peak = 0, J = 0, tc = 0;
      const pad = api.box(0.3, 0.6, 0.6, 0x111827, { pos: V(8.35, 0.4, 0) });
      const chart = api.plot({ title: "Force on cart during impact (N)", series: [{ label: "Force", color: "#f472b6" }], span: 220, min: 0, max: 180 });
      api.readout("pk", "Peak force", { big: true }); api.readout("tc", "Contact time"); api.readout("J", "Impulse ∫F dt"); api.readout("dp", "Change in momentum Δp");
      const reset = () => { c.x = -6; c.v = v0; inC = false; peak = J = tc = 0; };
      api.choice("Bumper", [{ value: "hard", label: "Hard (steel)" }, { value: "soft", label: "Soft (foam)" }], bumper, (v) => { bumper = v; k = v === "hard" ? 3000 : 120; pad.material.color.set(v === "hard" ? 0x111827 : 0xf9a8d4); reset(); });
      api.button("Restart", reset, { primary: true });
      api.caption("Same cart, same speed, same change in momentum. The soft bumper stretches the collision over a longer time, so the peak force is much smaller (airbags work the same way).");
      reset();
      return {
        update(dt) {
          const sub = 40, h = dt / sub;
          for (let s = 0; s < sub; s++) {
            const comp = c.x + 0.5 - 8.2; let F = 0;
            if (comp > 0) { F = k * comp; if (!inC) { inC = true; chart.clear(); peak = J = tc = 0; } peak = Math.max(peak, F); J += F * h; tc += h; }
            else if (inC) inC = false;
            c.v += (-F / m) * h; c.x += c.v * h;
            if (inC && s % 4 === 0) chart.push([F]);
          }
          c.place();
          api.set("pk", `${fmt(peak, 0)} N`); api.set("tc", `${fmt(tc * 1000, 0)} ms`); api.set("J", `${fmt(J, 2)} N·s`); api.set("dp", `${fmt(2 * m * v0, 2)} kg·m/s (bounces back)`);
          if (c.x < -8.5) reset();
        },
      };
    }
  });

  // ===================================================================== FREE FALL (air vs vacuum)
  L.register("freeFall", (api, P) => {
    const { V } = api;
    api.view(V(0, 1, 13), V(0, 0, 0));
    api.cyl(1.3, 8.6, 0xbfdbfe, { open: true, opacity: 0.1, side: "double", depthWrite: false });
    api.cyl(1.4, 0.3, 0x334155, { pos: V(0, -4.45, 0), metal: 0.5 }); api.cyl(1.4, 0.3, 0x334155, { pos: V(0, 4.45, 0), metal: 0.5 });
    for (let y = -4; y <= 4; y++) { api.box(0.25, 0.02, 0.02, 0xffffff, { pos: V(1.35, y, 0) }); api.label(`${4 - y} m`, V(1.9, y, 0), { cls: "xs" }); }
    const ball = api.sphere(0.25, 0xcbd5e1, { metal: 0.9, rough: 0.2 });
    const feather = api.group(); const vane = api.sphere(1, 0xf8fafc, { parent: feather, rough: 0.9 }); vane.scale.set(0.12, 0.04, 0.55); api.rod(V(0, 0, -0.6), V(0, 0, 0.6), 0.012, 0xe2e8f0, { parent: feather });
    let air = !P.vacuum, t = 0, yb = 3.6, vb = 0, yf = 3.6, vf = 0, ghosts = [], gt = 0, done = 0;
    const g = 9.8, vtF = 0.6, vtB = 35;
    api.readout("t", "Time", { big: true }); api.readout("b", "Steel ball"); api.readout("f", "Feather"); api.readout("m", "Tube");
    const chart = api.plot({ title: "Speed (m/s) vs time", series: [{ label: "Ball", color: "#cbd5e1" }, { label: "Feather", color: "#f472b6" }], span: 300, min: 0, max: 14 });
    const reset = () => { t = 0; yb = yf = 3.6; vb = vf = 0; ghosts.forEach((x) => api.root.remove(x)); ghosts = []; gt = 0; done = 0; chart.clear(); };
    api.toggle("Pump the air out (vacuum)", !air, (v) => { air = !v; reset(); });
    api.button("Drop again", reset, { primary: true });
    api.caption("In air, drag holds the feather back. Remove the air and nothing opposes gravity, so every object falls with the same acceleration: g = 9.8 m/s².");
    reset();
    return {
      update(dt) {
        if (done) { done += dt; if (done > 2.5) reset(); return; }
        const sub = 10, h = dt / sub;
        for (let s = 0; s < sub; s++) {
          const ab = g - (air ? g * (vb / vtB) ** 2 : 0), af = g - (air ? g * (vf / vtF) ** 2 : 0);
          if (yb > -4.05) { vb += ab * h; yb -= vb * h; } if (yf > -4.25) { vf += af * h; yf -= vf * h; }
        }
        t += dt;
        ball.position.set(-0.55, Math.max(yb, -4.05), 0);
        feather.position.set(0.55 + (air ? Math.sin(t * 3) * 0.25 : 0), Math.max(yf, -4.25), 0); feather.rotation.set(air ? Math.sin(t * 2.3) * 0.5 : 0, t * (air ? 1.5 : 0), air ? Math.cos(t * 2) * 0.3 : 0);
        gt += dt; if (gt > 0.1 && (yb > -4 || yf > -4.2)) { gt = 0; ghosts.push(api.sphere(0.25, 0xcbd5e1, { opacity: 0.12, pos: ball.position.clone(), depthWrite: false })); }
        if (yb <= -4.05 && yf <= -4.25) done = 0.001;
        if (!air && yb <= -4.05 && yf <= -4.25) {}
        api.set("t", fmt(t, 2) + " s"); api.set("b", `${fmt(vb, 2)} m/s`); api.set("f", `${fmt(vf, 2)} m/s${air ? " (near terminal velocity)" : ""}`); api.set("m", air ? "Full of air" : "Vacuum: no air resistance");
        chart.push([vb, vf]);
      },
    };
  });

  // ===================================================================== PROJECTILE
  L.register("projectile", (api, P) => {
    const { V, THREE } = api;
    api.view(V(14, 9, 34), V(14, 4, 0));
    const ground = api.box(80, 0.1, 14, 0x0f172a, { pos: V(30, -0.05, 0) }); api.floor(80, { div: 80, y: 0.01 }).position.x = 30;
    for (let x = 0; x <= 60; x += 10) api.label(`${x} m`, V(x, 0, 2.5), { cls: "xs" });
    const base = api.cyl(0.8, 0.6, 0x334155, { pos: V(0, 0.3, 0), metal: 0.6 });
    const barrel = api.group(); barrel.position.set(0, 0.7, 0); api.cyl(0.25, 2, 0x64748b, { parent: barrel, pos: V(0, 1, 0), metal: 0.8 });
    const ball = api.sphere(0.35, api.C.amber, { glow: 0.3 });
    const vx = api.arrow(api.C.green), vy = api.arrow(api.C.pink), vv = api.arrow(0xffffff);
    let ang = 45, spd = 18, gName = "Earth", gv = 9.8, drag = false, flying = false, t = 0, pos = V(), vel = V(), trails = [], cur = null, mark = null, gt = 0;
    const GR = { Earth: 9.8, Moon: 1.62, Mars: 3.71 };
    api.readout("t", "Flight time", { big: true }); api.readout("xy", "Position (x, y)"); api.readout("vxy", "Velocity (vx, vy)"); api.readout("pred", "Predicted range (no air)"); api.readout("act", "Actual range");
    const fire = () => {
      const a = (ang * Math.PI) / 180; t = 0; flying = true; gt = 0;
      pos.set(Math.cos(a) * 2.2, 0.7 + Math.sin(a) * 2.2, 0); vel.set(Math.cos(a) * spd, Math.sin(a) * spd, 0);
      if (trails.length > 2) { const old = trails.shift(); api.root.remove(old.l); old.d.forEach((d) => api.root.remove(d)); }
      cur = { l: api.trail(2000, api.C.amber), d: [] }; trails.push(cur); trails.forEach((tr, i) => (tr.l.material.opacity = i === trails.length - 1 ? 0.9 : 0.25));
      api.set("act", "…");
    };
    const pred = () => { const a = (ang * Math.PI) / 180; return (spd * spd * Math.sin(2 * a)) / gv; };
    api.slider({ label: "Launch angle", min: 5, max: 85, step: 1, value: ang, unit: "°" }, (v) => (ang = v));
    api.slider({ label: "Launch speed", min: 5, max: 25, step: 0.5, value: spd, unit: "m/s" }, (v) => (spd = v));
    api.choice("Gravity", Object.keys(GR).map((k) => ({ value: k, label: `${k} (${GR[k]})` })), gName, (v) => { gName = v; gv = GR[v]; });
    api.toggle("Air resistance", false, (v) => (drag = v));
    api.button("Fire!", fire, { primary: true });
    api.caption("Horizontal velocity (green) never changes; gravity only changes the vertical velocity (pink). That is why the path is a parabola. Dots mark every 0.25 s.");
    fire();
    return {
      update(dt) {
        barrel.rotation.z = -(Math.PI / 2 - (ang * Math.PI) / 180);
        if (!flying) return;
        const sub = 8, h = dt / sub;
        for (let s = 0; s < sub && flying; s++) {
          const sp = vel.length(), k = drag ? 0.012 : 0;
          vel.x += -k * sp * vel.x * h; vel.y += (-gv - k * sp * vel.y) * h;
          pos.addScaledVector(vel, h); t += h;
          if (pos.y <= 0.35 && vel.y < 0) { pos.y = 0.35; flying = false; mark && api.root.remove(mark); mark = api.cyl(0.6, 0.03, api.C.red, { pos: V(pos.x, 0.02, 0), glow: 0.6 }); api.set("act", `${fmt(pos.x, 1)} m`); }
        }
        ball.position.copy(pos); cur.l.push(pos);
        gt += dt; if (gt >= 0.25 && flying) { gt -= 0.25; cur.d.push(api.sphere(0.12, 0xffffff, { pos: pos.clone(), glow: 0.5 })); }
        vx.set(pos, V(vel.x, 0, 0), 0.25); vy.set(pos, V(0, vel.y, 0), 0.25); vv.set(pos, vel, 0.25);
        api.controls.target.lerp(V(Math.max(pos.x * 0.6, 12), Math.max(4, pos.y * 0.5), 0), 0.02);
        api.set("t", fmt(t, 2) + " s"); api.set("xy", `(${fmt(pos.x, 1)}, ${fmt(pos.y - 0.35, 1)}) m`); api.set("vxy", `(${fmt(vel.x, 1)}, ${fmt(vel.y, 1)}) m/s`);
        api.set("pred", `${fmt(pred(), 1)} m · max height ${fmt((spd * Math.sin((ang * Math.PI) / 180)) ** 2 / (2 * gv), 1)} m`);
      },
    };
  });

  // ===================================================================== INCLINE (friction · rolling race)
  L.register("incline", (api, P) => {
    const { V, THREE } = api;
    if (P.mode === "race") return race(api, P);
    api.view(V(0, 3, 13), V(0, 1.5, 0));
    const ramp = api.group(); ramp.position.set(-4, 0, 0);
    api.box(9, 0.2, 2, 0x334155, { parent: ramp, pos: V(4.5, -0.1, 0), metal: 0.3 });
    const block = api.box(0.9, 0.9, 0.9, 0x8b5cf6, { parent: ramp, rough: 0.5 });
    api.box(14, 0.1, 4, 0x0f172a, { pos: V(0, -0.05, 0) });
    const aG = api.arrow(0xffffff), aN = api.arrow(api.C.blue), aF = api.arrow(api.C.red), aPar = api.arrow(api.C.amber, { r: 0.03 }), aPer = api.arrow(0x94a3b8, { r: 0.03 });
    const lG = api.label("mg", V(), { cls: "sm" }), lN = api.label("N", V(), { cls: "sm bl" }), lF = api.label("f", V(), { cls: "sm pk" }), lP = api.label("mg sinθ", V(), { cls: "sm am" });
    let th = 20, mus = 0.5, muk = 0.35, s = 7.5, v = 0, sliding = false;
    const m = 2, g = 9.8;
    api.readout("st", "State", { big: true }); api.readout("par", "Gravity along slope (mg sin θ)"); api.readout("fr", "Friction"); api.readout("a", "Acceleration"); api.readout("crit", "Slips when tan θ > μₛ");
    const reset = () => { s = 7.5; v = 0; sliding = false; };
    api.slider({ label: "Ramp angle θ", min: 0, max: 50, step: 1, value: th, unit: "°" }, (x) => (th = x));
    api.slider({ label: "Static friction μₛ", min: 0, max: 1, step: 0.05, value: mus }, (x) => { mus = x; if (muk > mus) muk = mus; });
    api.slider({ label: "Kinetic friction μₖ", min: 0, max: 1, step: 0.05, value: muk }, (x) => (muk = Math.min(x, mus)));
    api.button("Put block back at top", reset, { primary: true });
    api.caption("Free-body diagram on a 2 kg block. Gravity splits into a part along the slope (amber) and a part into the slope, which the normal force (blue) balances.");
    return {
      update(dt) {
        const a = (th * Math.PI) / 180; ramp.rotation.z = a;
        const gpar = m * g * Math.sin(a), N = m * g * Math.cos(a);
        let f, acc = 0;
        if (!sliding) { if (gpar > mus * N + 1e-6) sliding = true; f = gpar; }
        if (sliding) { f = muk * N; acc = (gpar - f) / m; v += acc * dt; if (v < 0) { v = 0; sliding = gpar > mus * N; } s -= v * dt; }
        if (s < 0.45) { s = 0.45; v = 0; }
        block.position.set(s, 0.45, 0);
        const c = new THREE.Vector3(); block.getWorldPosition(c);
        const down = V(-Math.cos(a), -Math.sin(a), 0), nrm = V(-Math.sin(a), Math.cos(a), 0), k = 0.09;
        aG.set(c, V(0, -m * g, 0), k); aN.set(c, nrm.clone().multiplyScalar(N), k); aF.set(c.clone().addScaledVector(nrm, -0.42), down.clone().multiplyScalar(-f), k);
        aPar.set(c, down.clone().multiplyScalar(gpar), k); aPer.set(c, nrm.clone().multiplyScalar(-N), k);
        lG.target = c.clone().add(V(0.25, -m * g * k - 0.2, 0)); lN.target = c.clone().addScaledVector(nrm, N * k + 0.25); lF.target = c.clone().addScaledVector(down, -f * k - 0.3).addScaledVector(nrm, -0.4); lP.target = c.clone().addScaledVector(down, gpar * k + 0.35);
        api.set("st", s <= 0.45 ? "At the bottom" : sliding ? "Sliding" : "Static: friction holds it"); api.set("par", `${fmt(gpar, 1)} N`);
        api.set("fr", `${fmt(f, 1)} N ${sliding ? "(kinetic: μₖN)" : `(static, max ${fmt(mus * N, 1)} N)`}`); api.set("a", `${fmt(acc, 2)} m/s²`);
        api.set("crit", `tan ${th}° = ${fmt(Math.tan(a), 2)} vs μₛ = ${mus}`);
      },
    };
  });

  function race(api) {
    const { V, THREE } = api;
    api.view(V(-2, 5, 13), V(0, 1, 0));
    let th = 12, run = true, t = 0;
    const Lr = 10, g = 9.8;
    const ramp = api.group(); ramp.position.set(-5, 0, 0);
    api.box(Lr + 0.5, 0.15, 6, 0x334155, { parent: ramp, pos: V(Lr / 2, -0.075, 0), metal: 0.3 });
    api.box(0.06, 0.02, 6, 0xffffff, { parent: ramp, pos: V(0.4, 0.01, 0), glow: 0.6 });
    api.box(16, 0.1, 8, 0x0f172a, { pos: V(0, -0.05, 0) });
    const lanes = [
      { name: "Solid sphere", b: 0.4, z: -2.1, make: (p) => api.sphere(0.4, 0x60a5fa, { parent: p, pos: V(0, 0.4, 0) }) },
      { name: "Solid disk", b: 0.5, z: -0.7, make: (p) => { const m = api.cyl(0.4, 0.25, 0xa78bfa, { parent: p, pos: V(0, 0.4, 0) }); m.rotation.x = Math.PI / 2; return m; } },
      { name: "Hoop", b: 1.0, z: 0.7, make: (p) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 12, 48), api.mat(0xf472b6)); m.position.y = 0.41; p.add(m); return m; } },
      { name: "Ice block (no rolling)", b: 0, z: 2.1, make: (p) => api.box(0.6, 0.6, 0.6, 0xbae6fd, { parent: p, pos: V(0, 0.3, 0), opacity: 0.8, rough: 0.05 }) },
    ];
    lanes.forEach((l) => { l.g = api.group(ramp); l.g.position.z = l.z; l.mesh = l.make(l.g); l.lbl = api.label(l.name, l.g, { offset: V(0, 1.1, 0), cls: "sm" }); });
    api.readout("w", "Why they differ", { big: true }); lanes.forEach((l, i) => api.readout("l" + i, l.name));
    api.set("w", "a = g sin θ / (1 + I/mr²)");
    const reset = () => { t = 0; lanes.forEach((l) => { l.s = Lr - 0.5; l.v = 0; l.done = null; }); };
    api.slider({ label: "Ramp angle", min: 4, max: 30, step: 1, value: th, unit: "°" }, (v) => { th = v; reset(); });
    api.button("Race again", reset, { primary: true });
    api.caption("All released together. Objects that must also spin up share their energy between moving and rotating. More mass far from the axis means more rotational inertia and a slower descent. The sphere always beats the hoop, whatever its size or mass.");
    reset();
    let order = 0;
    return {
      update(dt) {
        const a = (th * Math.PI) / 180; ramp.rotation.z = a; t += dt;
        lanes.forEach((l, i) => {
          if (!l.done) { const acc = (g * Math.sin(a)) / (1 + l.b); l.v += acc * dt; l.s -= l.v * dt; if (l.s <= 0.4) { l.s = 0.4; l.done = t; } }
          l.g.position.x = l.s;
          if (l.b > 0) { if (l.name === "Solid sphere") l.mesh.rotation.z = l.s / 0.4; else l.mesh.rotation.y = -l.s / 0.4; if (l.name === "Hoop") { l.mesh.rotation.set(0, 0, l.s / 0.36); } }
          const h = (Lr - 0.5) * Math.sin(a), vth = Math.sqrt((2 * g * h) / (1 + l.b));
          api.set("l" + i, l.done ? `${fmt(l.done, 2)} s · ${fmt(vth, 2)} m/s at bottom · ${Math.round((l.b / (1 + l.b)) * 100)}% of KE is rotational` : `${fmt(l.v, 2)} m/s`);
        });
        if (lanes.every((l) => l.done) && t > Math.max(...lanes.map((l) => l.done)) + 2.5) reset();
      },
    };
  }

  // ===================================================================== ORBIT (circular · gravity cannon · Kepler)
  L.register("orbit", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "circular";
    // starfield
    const starPos = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const d = V(api.gauss(), api.gauss(), api.gauss()).normalize().multiplyScalar(api.rand(60, 120)); starPos.set([d.x, d.y, d.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    if (mode !== "circular") api.root.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, transparent: true, opacity: 0.6 })));
    if (mode === "circular") {
      api.view(V(0, 7, 9));
      api.cyl(5, 0.2, 0x1f2937, { pos: V(0, -0.1, 0), metal: 0.3 }); api.cyl(0.12, 0.6, 0x94a3b8, { pos: V(0, 0.3, 0), metal: 0.8 });
      const ball = api.sphere(0.25, api.C.amber, { metal: 0.3 });
      const str = api.rod(V(), V(1, 0, 0), 0.015, 0xffffff);
      const av = api.arrow(api.C.cyan), af = api.arrow(api.C.pink);
      const lv = api.label("v", V(), { cls: "cy" }), lf = api.label("F (toward center)", V(), { cls: "pk sm" });
      let r = 2.5, v = 3, th = 0, cut = false, free = null, ft = 0; const m = 0.5;
      api.readout("F", "Tension = mv²/r", { big: true }); api.readout("a", "Centripetal acceleration v²/r"); api.readout("T", "Time per lap");
      api.slider({ label: "Radius r", min: 1, max: 4.5, step: 0.1, value: r, unit: "m" }, (x) => (r = x));
      api.slider({ label: "Speed v", min: 0.5, max: 6, step: 0.1, value: v, unit: "m/s" }, (x) => (v = x));
      api.button("Cut the string!", () => { cut = true; free = { p: ball.position.clone(), v: V(-Math.sin(th), 0, Math.cos(th)).multiplyScalar(v) }; ft = 0; }, { primary: true });
      api.caption("The string constantly pulls the ball toward the center. Cut it, and the ball flies off in a straight line along its velocity, not outward.");
      return {
        update(dt) {
          if (!cut) {
            th += (v / r) * dt; ball.position.set(r * Math.cos(th), 0.25, r * Math.sin(th)); str.visible = true; str.set(V(0, 0.4, 0), ball.position);
            const vel = V(-Math.sin(th), 0, Math.cos(th)).multiplyScalar(v), inw = ball.position.clone().setY(0).normalize().negate();
            av.set(ball.position, vel, 0.35); af.set(ball.position, inw.multiplyScalar((m * v * v) / r), 0.25);
            lv.target = ball.position.clone().addScaledVector(vel, 0.4).add(V(0, 0.3, 0)); lf.target = ball.position.clone().multiplyScalar(0.5).add(V(0, 0.4, 0));
            lv.show(true); lf.show(true);
          } else {
            ft += dt; str.visible = false; af.visible = false; lf.show(false);
            free.p.addScaledVector(free.v, dt); if (free.p.length() > 5) free.v.y -= 9.8 * dt;
            ball.position.copy(free.p); av.set(ball.position, free.v, 0.35); lv.target = ball.position.clone().add(V(0, 0.5, 0));
            if (ft > 2.5) cut = false;
          }
          api.set("F", `${fmt((m * v * v) / r, 2)} N (m = 0.5 kg)`); api.set("a", `${fmt((v * v) / r, 2)} m/s²`); api.set("T", `${fmt((2 * Math.PI * r) / v, 2)} s`);
        },
      };
    }
    if (mode === "gravity") {
      api.view(V(0, 2, 22), V(0, 1, 0));
      const R = 3, GM = 40;
      const geo = new THREE.SphereGeometry(R, 64, 40); const cols = new Float32Array(geo.attributes.position.count * 3); const pp = geo.attributes.position; const cc = new THREE.Color();
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); const n = Math.sin(x * 1.7) * Math.cos(y * 2.1) + Math.sin(z * 1.3 + y); cc.set(n > 0.45 ? 0x16a34a : 0x1d4ed8); if (Math.abs(y) > R * 0.86) cc.set(0xf1f5f9); cols.set([cc.r, cc.g, cc.b], i * 3); }
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); api.root.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })));
      api.sphere(R * 1.06, 0x60a5fa, { opacity: 0.12, depthWrite: false });
      api.cyl(0.08, 0.6, 0x94a3b8, { pos: V(0, R + 0.3, 0) });
      const ball = api.sphere(0.12, api.C.amber, { glow: 0.8 });
      const r0 = R + 0.6, vc = Math.sqrt(GM / r0);
      let f = 1.0, p = V(), v = V(), trails = [], tr = null, flying = false, t = 0;
      api.readout("out", "Outcome", { big: true }); api.readout("v", "Launch speed"); api.readout("alt", "Altitude"); api.readout("sp", "Current speed");
      const outcome = () => (f < 0.999 ? "Falls back to the ground" : f < 1.01 ? "Circular orbit" : f < Math.SQRT2 - 0.001 ? "Elliptical orbit" : "Escapes the planet");
      const fire = () => { p.set(0, r0, 0); v.set(vc * f, 0, 0); flying = true; t = 0; if (trails.length > 3) api.root.remove(trails.shift()); tr = api.trail(3000, api.C.amber); trails.push(tr); trails.forEach((x, i) => (x.material.opacity = i === trails.length - 1 ? 0.9 : 0.25)); };
      api.slider({ label: "Launch speed (× circular-orbit speed)", min: 0.5, max: 1.6, step: 0.01, value: f, fmt: (x) => x.toFixed(2) + "×" }, (x) => (f = x));
      api.button("Fire the cannon", fire, { primary: true });
      api.caption("Newton's cannonball: fire faster and the ground curves away as fast as the ball falls. That is an orbit. Above √2 × orbital speed, it escapes.");
      fire();
      return {
        update(dt) {
          if (!flying) return;
          const sub = 20, h = dt / sub;
          for (let s = 0; s < sub; s++) { const r = p.length(); v.addScaledVector(p, (-GM / (r * r * r)) * h); p.addScaledVector(v, h); if (r < R + 0.12) { flying = false; break; } if (r > 60) { flying = false; break; } }
          t += dt; ball.position.copy(p); tr.push(p);
          if (t > 40) flying = false;
          api.set("out", outcome()); api.set("v", `${fmt(f, 2)} × v_circ`); api.set("alt", `${fmt((p.length() - R) * 1000, 0)} km (scaled)`); api.set("sp", `${fmt(v.length() / vc, 2)} × v_circ`);
        },
      };
    }
    // kepler
    api.view(V(0, 16, 10));
    const GM = 30; api.sphere(0.6, 0xfbbf24, { glow: 1.6 }); api.label("Sun", V(0, 1, 0), { cls: "am" });
    const planet = api.sphere(0.22, 0x60a5fa);
    let e = 0.5, p = V(), v = V(), wedges = [], cur = [], tw = 0, tr = api.trail(1500, 0x60a5fa, { opacity: 0.5 });
    const a = 5;
    const start = () => { const rp = a * (1 - e); p.set(rp, 0, 0); v.set(0, 0, -Math.sqrt((GM * (1 + e)) / rp)); wedges.forEach((w) => api.root.remove(w)); wedges = []; cur = [p.clone()]; tw = 0; tr.clear(); };
    api.readout("sp", "Speed", { big: true }); api.readout("r", "Distance from Sun"); api.readout("area", "Area swept per second"); api.readout("L", "Angular momentum (r × v)");
    api.slider({ label: "Orbit eccentricity", min: 0, max: 0.75, step: 0.05, value: e }, (x) => { e = x; start(); });
    api.caption("Kepler's 2nd law: equal areas in equal times. The planet speeds up near the Sun and slows far away because angular momentum is conserved (gravity pulls straight toward the Sun, so there's no torque).");
    start();
    const cols = [0x8b5cf6, 0x06b6d4];
    return {
      update(dt) {
        const sub = 20, h = dt / sub;
        for (let s = 0; s < sub; s++) { const r = p.length(); v.addScaledVector(p, (-GM / (r * r * r)) * h); p.addScaledVector(v, h); }
        planet.position.copy(p); tr.push(p); cur.push(p.clone()); tw += dt;
        if (tw > 1.2) {
          const pos = []; for (let i = 0; i < cur.length - 1; i++) pos.push(0, 0, 0, cur[i].x, 0, cur[i].z, cur[i + 1].x, 0, cur[i + 1].z);
          const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          const w = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ color: cols[wedges.length % 2], transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
          api.root.add(w); wedges.push(w); if (wedges.length > 8) api.root.remove(wedges.shift());
          cur = [p.clone()]; tw = 0;
        }
        const Lm = p.clone().cross(v).length();
        api.set("sp", fmt(v.length(), 2) + " units/s"); api.set("r", fmt(p.length(), 2) + " units"); api.set("area", fmt(Lm / 2, 2) + " units²/s (constant)"); api.set("L", fmt(Lm, 2) + " (constant)");
      },
    };
  });

  // ===================================================================== ROLLER COASTER (energy conservation)
  L.register("coaster", (api, P) => {
    const { V, THREE } = api;
    api.view(V(2, 6, 20), V(2, 3, 0));
    let h0 = 8, mu = 0.0, curve, len, s = 0, v = 0, Eth = 0, tube = null, supports = [];
    const m = 500, g = 9.8;
    const build = () => {
      const pts = [V(-12, h0, 0), V(-10, h0 - 0.3, 0), V(-7, 1.0, 0), V(-4, 0.6, 0), V(-1, 4.5, 0), V(2, 0.6, 0), V(4.5, 0.4, 0.3), V(6.2, 1.6, 0.6), V(5.2, 3.6, 0.9), V(3.6, 2.0, 1.2), V(5.6, 0.4, 1.5), V(9, 0.4, 1.5), V(13, 0.4, 1.5)];
      curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"); len = curve.getLength();
      if (tube) api.root.remove(tube); supports.forEach((x) => api.root.remove(x)); supports = [];
      tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 400, 0.12, 10), api.mat(0xa78bfa, { metal: 0.5, rough: 0.3 })); api.root.add(tube);
      for (let i = 0; i <= 30; i++) { const p = curve.getPointAt(i / 30); if (p.y > 0.6) supports.push(api.cyl(0.04, p.y, 0x475569, { pos: V(p.x, p.y / 2, p.z - 0.3) })); }
      s = 0.01; v = 0; Eth = 0;
    };
    api.box(30, 0.1, 8, 0x0f172a, { pos: V(0, -0.05, 0) });
    const car = api.group(); api.box(0.7, 0.4, 0.6, api.C.amber, { parent: car, pos: V(0, 0.3, 0), metal: 0.3 });
    build();
    api.readout("ke", "Kinetic energy", { color: "#5eead4" }); api.readout("pe", "Potential energy mgh", { color: "#a78bfa" }); api.readout("th", "Thermal (friction)", { color: "#f87171" }); api.readout("tot", "Total", { big: true }); api.readout("v", "Speed");
    const chart = api.plot({ title: "Energy (kJ)", series: [{ label: "KE", color: "#5eead4" }, { label: "PE", color: "#a78bfa" }, { label: "Thermal", color: "#f87171" }], span: 500, min: 0, max: 45 });
    api.slider({ label: "Starting height", min: 5, max: 9, step: 0.25, value: h0, unit: "m" }, (x) => { h0 = x; build(); chart.clear(); });
    api.slider({ label: "Friction", min: 0, max: 0.08, step: 0.005, value: mu }, (x) => { mu = x; s = 0.01; v = 0; Eth = 0; chart.clear(); });
    api.button("Restart", () => { s = 0.01; v = 0; Eth = 0; chart.clear(); }, { primary: true });
    api.caption("With no friction, KE + PE stays constant: the cart can never rise above its starting height. Add friction and some energy becomes heat, so each hill is reached with less speed.");
    const tmp = V();
    return {
      update(dt) {
        const sub = 10, h = dt / sub;
        for (let k = 0; k < sub; k++) {
          const u = api.clamp(s / len, 0, 1); const tan = curve.getTangentAt(u); const slope = tan.y;
          const a = -g * slope - (Math.abs(v) > 1e-3 ? Math.sign(v) * mu * g * Math.sqrt(Math.max(0, 1 - slope * slope)) : 0);
          const ds = v * h; v += a * h; s += ds; Eth += m * mu * g * Math.sqrt(Math.max(0, 1 - slope * slope)) * Math.abs(ds);
          if (s <= 0) { s = 0; v = Math.abs(v) * 0; } if (s >= len) { s = len; v = -Math.abs(v) * 0; }
        }
        const u = api.clamp(s / len, 0, 1); const p = curve.getPointAt(u); const tan = curve.getTangentAt(u);
        car.position.copy(p); car.quaternion.setFromUnitVectors(V(1, 0, 0), tan);
        const KE = 0.5 * m * v * v, PE = m * g * p.y;
        api.set("ke", fmt(KE / 1000, 1) + " kJ"); api.set("pe", fmt(PE / 1000, 1) + " kJ"); api.set("th", fmt(Eth / 1000, 1) + " kJ"); api.set("tot", fmt((KE + PE + Eth) / 1000, 1) + " kJ"); api.set("v", fmt(Math.abs(v), 1) + " m/s");
        chart.push([KE / 1000, PE / 1000, Eth / 1000]);
        if (s >= len - 0.01) { s = 0.01; v = 0; Eth = 0; chart.clear(); }
      },
    };
  });

  // ===================================================================== POWER (two lifts)
  L.register("elevator", (api) => {
    const { V } = api;
    api.view(V(0, 5, 16), V(0, 4, 0));
    api.box(14, 0.1, 6, 0x0f172a, { pos: V(0, -0.05, 0) });
    const H = 8;
    const mk = (x, color, name) => {
      api.box(0.3, H + 1.5, 0.3, 0x475569, { pos: V(x - 1.3, (H + 1.5) / 2, 0), metal: 0.5 }); api.box(3, 0.3, 0.3, 0x475569, { pos: V(x, H + 1.5, 0), metal: 0.5 });
      const drum = api.cyl(0.35, 0.8, 0x94a3b8, { pos: V(x, H + 1.1, 0), metal: 0.8 }); drum.rotation.x = Math.PI / 2;
      const crate = api.box(1.2, 1.2, 1.2, color, { pos: V(x, 0.6, 0), rough: 0.6 });
      const cable = api.rod(V(x, H + 1.1, 0), V(x, 1.2, 0), 0.02, 0xe5e7eb);
      api.label(name, V(x, -0.4, 1), { cls: "sm" });
      return { drum, crate, cable, x, y: 0, color };
    };
    const A = mk(-3, 0x8b5cf6, "Motor A"), B = mk(3, 0xf59e0b, "Motor B");
    let mass = 200, tA = 4, tB = 10, t = 0, running = true;
    api.readout("w", "Work done by each (mgh)", { big: true }); api.readout("pa", "Power of A = W / t", { color: "#a78bfa" }); api.readout("pb", "Power of B = W / t", { color: "#fbbf24" });
    api.slider({ label: "Crate mass", min: 50, max: 500, step: 10, value: mass, unit: "kg" }, (x) => (mass = x));
    api.slider({ label: "Motor A lift time", min: 2, max: 12, step: 0.5, value: tA, unit: "s" }, (x) => { tA = x; t = 0; });
    api.slider({ label: "Motor B lift time", min: 2, max: 12, step: 0.5, value: tB, unit: "s" }, (x) => { tB = x; t = 0; });
    api.button("Lift again", () => (t = 0), { primary: true });
    api.caption("Both motors do the same work lifting the same crate 8 m. The faster motor delivers that energy in less time, so it has more power: P = W / t (1 W = 1 J/s).");
    return {
      update(dt) {
        t += dt;
        [[A, tA], [B, tB]].forEach(([o, tt]) => { const f = api.clamp(t / tt, 0, 1); o.y = f * (H - 1.4); o.crate.position.y = 0.6 + o.y; o.cable.set(V(o.x, H + 1.1, 0), V(o.x, 1.2 + o.y, 0)); o.drum.rotation.y = -o.y / 0.35; });
        if (t > Math.max(tA, tB) + 2.5) t = 0;
        const W = mass * 9.8 * H;
        api.set("w", `${fmt(W / 1000, 1)} kJ (same for both)`); api.set("pa", `${fmt(W / tA / 1000, 2)} kW`); api.set("pb", `${fmt(W / tB / 1000, 2)} kW`);
      },
    };
  });

  // ===================================================================== ROTATION (kinematics · torque · pulley · skater)
  L.register("rotation", (api, P) => {
    const { V, THREE } = api;
    const mode = P.mode || "kinematics";
    if (mode === "kinematics") {
      api.view(V(0, 7, 8));
      const disk = api.cyl(3.2, 0.15, 0x1e293b, { metal: 0.4, seg: 64 });
      api.box(3.2, 0.02, 0.06, 0xffffff, { parent: disk, pos: V(1.6, 0.09, 0) });
      const marks = [1, 2, 3].map((r, i) => ({ r, m: api.sphere(0.15, [api.C.cyan, api.C.violet, api.C.pink][i], { parent: disk, pos: V(r, 0.2, 0), glow: 0.5 }), a: api.arrow([api.C.cyan, api.C.violet, api.C.pink][i]) }));
      let w = 1, al = 0, th = 0;
      api.readout("w", "Angular velocity ω", { big: true }); api.readout("al", "Angular acceleration α"); api.readout("th", "Angle turned θ"); marks.forEach((m, i) => api.readout("v" + i, `Speed at r = ${m.r} m (v = ωr)`));
      const chart = api.plot({ title: "ω (rad/s) vs time", series: [{ label: "ω", color: "#a78bfa" }], span: 400, min: -6, max: 6 });
      api.slider({ label: "Angular acceleration α", min: -1, max: 1, step: 0.05, value: al, unit: "rad/s²" }, (x) => (al = x));
      api.button("Set ω = 1 rad/s", () => (w = 1), { primary: true }); api.button("Stop", () => { w = 0; al = 0; });
      api.caption("Every point on the disk turns through the same angle and has the same ω, but points farther out travel a bigger circle, so their linear speed v = ωr is larger.");
      return {
        update(dt) {
          w = api.clamp(w + al * dt, -5, 5); th += w * dt; disk.rotation.y = -th;
          marks.forEach((m, i) => { const p = V(); m.m.getWorldPosition(p); const vel = V(-Math.sin(-th), 0, -Math.cos(-th)).multiplyScalar(-w * m.r); vel.set(Math.sin(th) * w * m.r, 0, Math.cos(th) * w * m.r); m.a.set(p.clone().add(V(0, 0.15, 0)), vel, 0.4); api.set("v" + i, `${fmt(Math.abs(w * m.r), 2)} m/s`); });
          api.set("w", `${fmt(w, 2)} rad/s`); api.set("al", `${fmt(al, 2)} rad/s²`); api.set("th", `${fmt(th, 1)} rad = ${fmt(th / (2 * Math.PI), 2)} rev`);
          chart.push([w]);
        },
      };
    }
    if (mode === "torque") {
      api.view(V(3, 5, 11), V(1.5, 2, 0));
      api.box(0.3, 4.6, 0.3, 0x475569, { pos: V(0, 2.3, 0), metal: 0.5 }); api.box(10, 0.1, 8, 0x0f172a, { pos: V(1, -0.05, 0) });
      const door = api.group(); door.position.set(0, 0, 0);
      api.box(3, 4.2, 0.12, 0x8b5cf6, { parent: door, pos: V(1.5, 2.15, 0), rough: 0.6 });
      api.sphere(0.08, 0xfbbf24, { parent: door, pos: V(2.7, 2.1, 0.15), metal: 0.8 });
      const fArrow = api.arrow(api.C.amber, { r: 0.06 }); const dot = api.sphere(0.09, api.C.amber, { glow: 1 });
      let r = 2.7, phi = 90, F = 20, th = 0, w = 0, pushT = 0;
      const M = 15, Ld = 3, I = (M * Ld * Ld) / 3;
      api.readout("tau", "Torque τ = rF sin φ", { big: true }); api.readout("I", "Rotational inertia (door)"); api.readout("al", "Angular acceleration α = τ / I"); api.readout("w", "Angular velocity");
      api.slider({ label: "Distance from hinge r", min: 0.2, max: 3, step: 0.1, value: r, unit: "m" }, (x) => (r = x));
      api.slider({ label: "Push angle φ", min: 0, max: 90, step: 5, value: phi, unit: "°" }, (x) => (phi = x));
      api.slider({ label: "Force F", min: 5, max: 40, step: 1, value: F, unit: "N" }, (x) => (F = x));
      api.button("Push for 0.5 s", () => (pushT = 0.5), { primary: true }); api.button("Close door", () => { th = 0; w = 0; });
      api.caption("Same push, different results. Torque depends on where and at what angle you push. Pushing near the hinge, or straight toward it, barely turns the door.");
      return {
        update(dt) {
          const ph = (phi * Math.PI) / 180, tau = pushT > 0 ? r * F * Math.sin(ph) : 0;
          w += (tau / I - 0.6 * w) * dt; th = api.clamp(th + w * dt, 0, 1.9); if (th >= 1.9 || th <= 0) w = 0; door.rotation.y = -th;
          pushT = Math.max(0, pushT - dt);
          const p = V(r * Math.cos(th), 2.1, r * Math.sin(th)); dot.position.copy(p);
          const nrm = V(-Math.sin(th), 0, Math.cos(th)).negate().multiplyScalar(-1), along = V(Math.cos(th), 0, Math.sin(th));
          const fdir = nrm.clone().multiplyScalar(Math.sin(ph)).add(along.clone().multiplyScalar(-Math.cos(ph))).normalize();
          fArrow.set(p.clone().addScaledVector(fdir, -F * 0.05), fdir.multiplyScalar(F * 0.05)); fArrow.visible = true;
          api.set("tau", `${fmt(r * F * Math.sin(ph), 1)} N·m`); api.set("I", `${fmt(I, 1)} kg·m² (⅓ML²)`); api.set("al", `${fmt((r * F * Math.sin(ph)) / I, 2)} rad/s² while pushing`); api.set("w", `${fmt(w, 2)} rad/s`);
        },
      };
    }
    if (mode === "pulley") {
      api.view(V(0, 0, 12), V(0, -1.5, 0));
      api.box(4, 0.2, 1, 0x475569, { pos: V(0, 2.6, 0), metal: 0.5 }); api.cyl(0.08, 0.8, 0x94a3b8, { pos: V(0, 2.2, 0) });
      const R = 1;
      const wheel = api.group(); wheel.position.set(0, 1.6, 0);
      const disk = api.cyl(R, 0.3, 0x8b5cf6, { parent: wheel, metal: 0.3, seg: 48 }); disk.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.08, 0.1, 12, 48), api.mat(0xf472b6, { metal: 0.3 })); wheel.add(ring);
      api.box(R * 1.8, 0.08, 0.32, 0xffffff, { parent: wheel });
      const block = api.box(0.7, 0.7, 0.7, api.C.amber, { metal: 0.2 });
      const str = api.rod(V(), V(0, 1, 0), 0.02, 0xffffff);
      let m = 1, type = "disk", y = 0, v = 0; const M = 2;
      api.readout("a", "Acceleration of the block", { big: true }); api.readout("T", "String tension"); api.readout("al", "Wheel's angular acceleration α = a/R"); api.readout("I", "Wheel's rotational inertia");
      api.slider({ label: "Hanging mass m", min: 0.2, max: 5, step: 0.1, value: m, unit: "kg" }, (x) => { m = x; y = 0; v = 0; });
      api.choice("Wheel (2 kg, R = 1 m)", [{ value: "disk", label: "Solid disk (½MR²)" }, { value: "ring", label: "Ring (MR²)" }], type, (x) => { type = x; y = 0; v = 0; });
      api.caption("The falling block has to spin up the wheel as well as itself. A ring has all its mass at the rim, so its I is bigger and everything accelerates more slowly. a = mg / (m + I/R²)");
      return {
        update(dt) {
          const I = type === "disk" ? 0.5 * M * R * R : M * R * R; disk.visible = type === "disk"; ring.visible = type === "ring";
          const a = (m * 9.8) / (m + I / (R * R)); v += a * dt; y += v * dt; if (y > 4.5) { y = 0; v = 0; }
          wheel.rotation.z = y / R;
          block.position.set(R, 1.6 - 1.2 - y, 0); str.set(V(R, 1.6, 0), V(R, 1.6 - 0.85 - y, 0));
          api.set("a", `${fmt(a, 2)} m/s² (free fall would be 9.80)`); api.set("T", `${fmt(m * (9.8 - a), 2)} N`); api.set("al", `${fmt(a / R, 2)} rad/s²`); api.set("I", `${fmt(I, 2)} kg·m²`);
        },
      };
    }
    // skater / spinning chair: conservation of angular momentum
    api.view(V(0, 4, 9), V(0, 1.6, 0));
    api.cyl(0.6, 0.1, 0x334155, { pos: V(0, 0.05, 0) }); api.cyl(0.06, 0.8, 0x94a3b8, { pos: V(0, 0.45, 0), metal: 0.8 });
    const body = api.group(); body.position.y = 0.85;
    api.cyl(0.55, 0.15, 0x1f2937, { parent: body }); api.cyl(0.28, 1.2, 0x8b5cf6, { parent: body, pos: V(0, 0.75, 0) }); api.sphere(0.24, 0xfcd34d, { parent: body, pos: V(0, 1.6, 0) });
    const arms = [-1, 1].map((s) => ({ s, rod: api.rod(V(), V(1, 0, 0), 0.06, 0x8b5cf6, { parent: body }), db: api.sphere(0.16, 0x475569, { parent: body, metal: 0.8 }) }));
    const Ib = 1.2, md = 2, Lmom = (Ib + 2 * md * 0.85 ** 2) * 2.0;
    let rT = 0.85, r = 0.85, th = 0;
    api.readout("w", "Spin rate ω = L / I", { big: true }); api.readout("I", "Rotational inertia I"); api.readout("L", "Angular momentum L = Iω"); api.readout("ke", "Rotational KE ½Iω²");
    api.slider({ label: "Arms (dumbbell distance from axis)", min: 0.15, max: 0.9, step: 0.01, value: rT, unit: "m" }, (x) => (rT = x));
    api.caption("No outside torque acts on the spinning person, so L stays constant. Pull the weights in, I drops, and ω must rise. (KE goes up too: your arm muscles do work pulling them in.)");
    return {
      update(dt) {
        r += (rT - r) * (1 - Math.exp(-dt * 3));
        const I = Ib + 2 * md * r * r, w = Lmom / I; th += w * dt; body.rotation.y = th;
        arms.forEach((a) => { const sh = V(a.s * 0.25, 1.15, 0), hand = V(a.s * Math.max(r, 0.3), 1.15 - (0.9 - r) * 0.3, (0.9 - r) * 0.35); a.rod.set(sh, hand); a.db.position.copy(hand); });
        api.set("w", `${fmt(w, 2)} rad/s (${fmt(w / (2 * Math.PI), 2)} rev/s)`); api.set("I", `${fmt(I, 2)} kg·m²`); api.set("L", `${fmt(Lmom, 2)} kg·m²/s (constant)`); api.set("ke", `${fmt(0.5 * I * w * w, 1)} J`);
      },
    };
  });

  // ===================================================================== BALANCE (rotational equilibrium)
  L.register("balance", (api) => {
    const { V } = api;
    api.view(V(0, 3, 11), V(0, 1.2, 0));
    api.box(10, 0.1, 4, 0x0f172a, { pos: V(0, -0.05, 0) });
    const pivot = api.cyl(0.05, 0.6, 0xfbbf24, { r2: 0.7, seg: 3, pos: V(0, 0.6, 0) }); pivot.rotation.y = Math.PI / 6;
    const beam = api.group(); beam.position.set(0, 1.25, 0);
    api.box(7, 0.14, 0.5, 0x8b5cf6, { parent: beam, metal: 0.2 });
    for (let x = -3; x <= 3; x++) { api.box(0.02, 0.16, 0.52, 0xffffff, { parent: beam, pos: V(x, 0, 0), opacity: 0.6 }); }
    const mk = (color) => { const g = api.group(beam); const b = api.box(0.5, 0.5, 0.5, color, { parent: g, pos: V(0, 0.32, 0), metal: 0.4 }); return { g, b, lbl: api.label("", g, { offset: V(0, 1, 0), cls: "sm" }) }; };
    const A = mk(0x5eead4), B = mk(0xf472b6);
    let m1 = 2, d1 = 2, m2 = 1, d2 = 3, th = 0, w = 0;
    api.readout("t1", "Left torque m₁g·d₁ (counterclockwise)", { color: "#5eead4" }); api.readout("t2", "Right torque m₂g·d₂ (clockwise)", { color: "#f472b6" }); api.readout("net", "Net torque", { big: true });
    api.slider({ label: "Left mass m₁", min: 0.5, max: 5, step: 0.5, value: m1, unit: "kg" }, (v) => (m1 = v));
    api.slider({ label: "Left distance d₁", min: 0.5, max: 3, step: 0.25, value: d1, unit: "m" }, (v) => (d1 = v));
    api.slider({ label: "Right mass m₂", min: 0.5, max: 5, step: 0.5, value: m2, unit: "kg" }, (v) => (m2 = v));
    api.slider({ label: "Right distance d₂", min: 0.5, max: 3, step: 0.25, value: d2, unit: "m" }, (v) => (d2 = v));
    api.caption("The beam is in rotational equilibrium only when the torques balance: m₁·d₁ = m₂·d₂. A light mass far out can balance a heavy mass close in.");
    return {
      update(dt) {
        const g = 9.8, tau = g * (m1 * d1 - m2 * d2), I = 6 + m1 * d1 * d1 + m2 * d2 * d2;
        w += (tau / I - 2.2 * w) * dt; th += w * dt; const lim = 0.32; if (Math.abs(th) > lim) { th = Math.sign(th) * lim; w = 0; }
        beam.rotation.z = th;
        A.g.position.x = -d1; B.g.position.x = d2; A.b.scale.setScalar(0.6 + m1 * 0.15); B.b.scale.setScalar(0.6 + m2 * 0.15); A.g.rotation.z = -th; B.g.rotation.z = -th;
        A.lbl.set(`${m1} kg`); B.lbl.set(`${m2} kg`);
        api.set("t1", `${fmt(m1 * g * d1, 1)} N·m`); api.set("t2", `${fmt(m2 * g * d2, 1)} N·m`); api.set("net", Math.abs(tau) < 0.05 ? "0: balanced ✓" : `${fmt(Math.abs(tau), 1)} N·m → tips ${tau > 0 ? "left" : "right"}`);
      },
    };
  });

  // ===================================================================== OSCILLATOR (spring · pendulum · compare · launcher)
  function helix(api, coils = 12, r = 0.25) {
    const { THREE } = api; const pts = [];
    for (let i = 0; i <= coils * 24; i++) { const u = i / (coils * 24); const a = u * coils * Math.PI * 2; pts.push(new THREE.Vector3(u, Math.cos(a) * r, Math.sin(a) * r)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), coils * 24, 0.035, 8), api.mat(0xcbd5e1, { metal: 0.8, rough: 0.3 }));
    api.root.add(m); return m;
  }
  L.register("oscillator", (api, P) => {
    const { V } = api;
    const mode = P.mode || "spring";
    if (mode === "launcher") return launcher(api);
    const both = mode === "compare";
    api.view(both ? V(0, 2, 15) : V(0, 2, 12), V(0, 0.5, 0));
    let k = 20, m = 1, A = 1.2, x = A, v = 0, Lp = 2, amp = 20, gv = 9.8, th = 0, w = 0, t = 0, lastS = 0, lastP = 0, perS = null, perP = null, prevX = x, prevTh = 0;
    let spring = null, blk = null, bob = null, str = null;
    const off = both ? -3.5 : 0;
    if (mode === "spring" || both) {
      api.box(0.3, 2, 2, 0x475569, { pos: V(off - 3.2, 0.5, 0), metal: 0.5 }); api.box(both ? 6.5 : 9, 0.08, 1.6, 0x1f2937, { pos: V(off + (both ? -0.2 : 1), -0.48, 0) });
      api.box(0.02, 0.01, 1.6, 0x5eead4, { pos: V(off, -0.43, 0), glow: 0.6 }); api.label("x = 0", V(off, -0.7, 0.9), { cls: "xs cy" });
      spring = helix(api); spring.position.set(off - 3.05, 0, 0); blk = api.box(0.9, 0.9, 0.9, 0x8b5cf6, { pos: V(off + x, 0, 0) });
    }
    if (mode === "pendulum" || both) {
      const px = both ? 3.5 : 0;
      api.box(2, 0.15, 0.4, 0x475569, { pos: V(px, 3.6, 0), metal: 0.6 });
      str = api.rod(V(px, 3.5, 0), V(px, 1.5, 0), 0.015, 0xffffff); bob = api.sphere(0.3, api.C.amber, { metal: 0.6 });
      bob.userData.tr = api.trail(160, api.C.amber, { opacity: 0.4 }); bob.userData.px = px;
      th = (amp * Math.PI) / 180;
    }
    const ka = api.arrow(api.C.pink);
    api.readout("T", both ? "Spring period 2π√(m/k)" : mode === "spring" ? "Period T = 2π√(m/k)" : "Small-angle period 2π√(L/g)", { big: true });
    api.readout("Tm", both ? "Pendulum period 2π√(L/g)" : "Measured period");
    if (mode === "spring") { api.readout("x", "Displacement x"); api.readout("F", "Spring force F = −kx"); api.readout("E", "Energy: KE + PE = total"); }
    if (mode === "pendulum") { api.readout("th", "Angle θ"); api.readout("E", "Height vs speed"); }
    const chart = api.plot({ title: both ? "Displacement vs time" : mode === "spring" ? "x (m) vs time" : "θ (°) vs time", series: both ? [{ label: "Spring", color: "#a78bfa" }, { label: "Pendulum", color: "#fbbf24" }] : [{ label: mode === "spring" ? "x" : "θ", color: mode === "spring" ? "#a78bfa" : "#fbbf24" }], span: 500, min: both ? -1.5 : mode === "spring" ? -2.2 : -85, max: both ? 1.5 : mode === "spring" ? 2.2 : 85 });
    const resetS = () => { x = A; v = 0; perS = null; lastS = t; chart.clear(); };
    const resetP = () => { th = (amp * Math.PI) / 180; w = 0; perP = null; lastP = t; chart.clear(); bob && bob.userData.tr.clear(); };
    if (mode === "spring" || both) {
      api.slider({ label: "Spring constant k", min: 5, max: 80, step: 1, value: k, unit: "N/m" }, (q) => { k = q; resetS(); });
      api.slider({ label: both ? "Mass (both)" : "Mass m", min: 0.2, max: 5, step: 0.1, value: m, unit: "kg" }, (q) => { m = q; resetS(); resetP(); });
      if (!both) api.slider({ label: "Amplitude", min: 0.2, max: 2, step: 0.1, value: A, unit: "m" }, (q) => { A = q; resetS(); });
    }
    if (mode === "pendulum" || both) {
      api.slider({ label: "String length L", min: 0.5, max: 3, step: 0.1, value: Lp, unit: "m" }, (q) => { Lp = q; resetP(); });
      if (!both) {
        api.slider({ label: "Release angle", min: 5, max: 80, step: 1, value: amp, unit: "°" }, (q) => { amp = q; resetP(); });
        api.choice("Gravity", [{ value: 9.8, label: "Earth 9.8" }, { value: 1.62, label: "Moon 1.62" }, { value: 24.8, label: "Jupiter 24.8" }], 9.8, (q) => { gv = q; resetP(); });
      }
    }
    api.caption(both ? "Change the mass: the spring's period changes but the pendulum's doesn't. A pendulum's period depends only on its length and gravity." : mode === "spring" ? "The spring pulls back harder the farther you stretch it (F = −kx). That restoring force makes simple harmonic motion." : "Solved with the full equation θ'' = −(g/L) sin θ, so at large angles the measured period gets a bit longer than the small-angle formula predicts.");
    return {
      update(dt) {
        const sub = 20, h = dt / sub;
        for (let s = 0; s < sub; s++) {
          t += h;
          if (spring) { v += (-k / m) * x * h; x += v * h; if (prevX > 0 && x <= 0) { if (lastS) perS = t - lastS; lastS = t; } prevX = x; }
          if (bob) { // RK4 on the full nonlinear pendulum
            const f = (a) => (-gv / Lp) * Math.sin(a);
            const k1t = w, k1w = f(th), k2t = w + (h / 2) * k1w, k2w = f(th + (h / 2) * k1t), k3t = w + (h / 2) * k2w, k3w = f(th + (h / 2) * k2t), k4t = w + h * k3w, k4w = f(th + h * k3t);
            th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t); w += (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
            if (prevTh > 0 && th <= 0) { if (lastP) perP = t - lastP; lastP = t; } prevTh = th;
          }
        }
        if (spring) {
          const wallX = off - 3.05, bx = off + x; spring.scale.x = bx - 0.45 - wallX; blk.position.x = bx;
          ka.set(V(bx, 0.75, 0), V(-k * x * 0.04, 0, 0));
          const T0 = 2 * Math.PI * Math.sqrt(m / k);
          api.set("T", `${fmt(T0, 2)} s`); if (!both) { api.set("Tm", perS ? `${fmt(perS, 2)} s` : "measuring…"); api.set("x", `${fmt(x, 2)} m`); api.set("F", `${fmt(-k * x, 1)} N`); api.set("E", `${fmt(0.5 * m * v * v, 1)} + ${fmt(0.5 * k * x * x, 1)} = ${fmt(0.5 * m * v * v + 0.5 * k * x * x, 1)} J`); }
        }
        if (bob) {
          const px = bob.userData.px, pv = V(px, 3.5, 0), b = V(px + Lp * Math.sin(th), 3.5 - Lp * Math.cos(th), 0);
          bob.position.copy(b); str.set(pv, b); bob.userData.tr.push(b);
          const Ts = 2 * Math.PI * Math.sqrt(Lp / gv);
          if (both) api.set("Tm", `${fmt(Ts, 2)} s (mass doesn't matter)`);
          else { api.set("T", `${fmt(Ts, 2)} s`); api.set("Tm", perP ? `${fmt(perP, 2)} s` : "measuring…"); api.set("th", `${fmt((th * 180) / Math.PI, 1)}°`); api.set("E", `h = ${fmt(Lp * (1 - Math.cos(th)), 2)} m · v = ${fmt(Math.abs(w * Lp), 2)} m/s`); }
        }
        chart.push(both ? [x, (th * 180) / Math.PI / 60] : mode === "spring" ? [x] : [(th * 180) / Math.PI]);
      },
    };
  });

  function launcher(api) {
    const { V } = api;
    api.view(V(4, 4, 13), V(0, 3, 0));
    api.box(8, 0.1, 4, 0x0f172a, { pos: V(0, -0.05, 0) });
    for (let y = 0; y <= 8; y++) { api.box(0.4, 0.02, 0.02, 0xffffff, { pos: V(1.4, y, 0), opacity: 0.6 }); api.label(`${y} m`, V(2, y, 0), { cls: "xs" }); }
    const sp = helix(api, 10, 0.3); sp.rotation.z = Math.PI / 2; sp.position.set(0, 0, 0);
    const plate = api.cyl(0.45, 0.08, 0x94a3b8, { metal: 0.7 }); const ball = api.sphere(0.3, api.C.pink, { metal: 0.3 });
    const peak = api.box(0.8, 0.02, 0.8, api.C.amber, { glow: 0.8, opacity: 0.7 });
    let k = 400, m = 0.5, xc = 0.3, y = 0, v = 0, state = "loaded", hmax = 0; const L0 = 1.2;
    api.readout("pe", "Elastic PE ½kx²", { big: true }); api.readout("hp", "Predicted height h = ½kx² / mg"); api.readout("hm", "Highest point reached");
    const reset = () => { state = "loaded"; y = 0; v = 0; hmax = 0; };
    api.slider({ label: "Compression x", min: 0.1, max: 0.6, step: 0.02, value: xc, unit: "m" }, (q) => { xc = q; reset(); });
    api.slider({ label: "Spring constant k", min: 100, max: 800, step: 20, value: k, unit: "N/m" }, (q) => { k = q; reset(); });
    api.slider({ label: "Ball mass", min: 0.2, max: 2, step: 0.1, value: m, unit: "kg" }, (q) => { m = q; reset(); });
    api.button("Launch!", () => { if (state === "loaded") { state = "push"; y = -xc; v = 0; } }, { primary: true });
    api.button("Reload", reset);
    api.caption("The spring's stored energy ½kx² becomes kinetic energy, then gravitational PE at the top: ½kx² = mgh. Double the compression and the height goes up 4×.");
    return {
      update(dt) {
        const sub = 20, h = dt / sub;
        for (let s = 0; s < sub; s++) {
          if (state === "push") { v += (-k * y / m - 9.8) * h; y += v * h; if (y >= 0) state = "fly"; }
          else if (state === "fly") { v -= 9.8 * h; y += v * h; hmax = Math.max(hmax, y); if (y < 0 && v < 0) { y = 0; v = 0; state = "landed"; } }
        }
        const top = state === "loaded" ? L0 - xc : state === "push" ? L0 + y : L0;
        sp.scale.x = top; plate.position.y = top; ball.position.y = state === "fly" || state === "landed" ? Math.max(L0 + y, L0) + 0.34 : top + 0.34;
        const hp = (0.5 * k * xc * xc) / (m * 9.8); peak.position.y = L0 + hp + 0.34;
        api.set("pe", `${fmt(0.5 * k * xc * xc, 1)} J`); api.set("hp", `${fmt(hp, 2)} m`); api.set("hm", `${fmt(hmax, 2)} m`);
      },
    };
  }

  // ===================================================================== FLUIDS (pressure · buoyancy)
  L.register("fluids", (api, P) => {
    const { V } = api;
    const mode = P.mode || "pressure";
    if (mode === "pressure") {
      api.view(V(5, 3, 15), V(2, 2, 0));
      const H = 6; api.box(4.2, H + 0.4, 2.2, 0xffffff, { pos: V(0, (H + 0.4) / 2, 0), opacity: 0.08, side: "double" });
      api.box(4, H - 0.5, 2, 0x38bdf8, { pos: V(0, (H - 0.5) / 2, 0), opacity: 0.28, depthWrite: false });
      api.box(16, 0.1, 6, 0x0f172a, { pos: V(5, -0.05, 0) });
      const surf = H - 0.5;
      const holes = [4.3, 2.6, 0.9].map((y) => ({ y, depth: surf - y, drops: [] }));
      holes.forEach((h) => { api.sphere(0.08, 0x111827, { pos: V(2.05, h.y, 0) }); api.label(`depth ${fmt(h.depth, 1)} m`, V(1.6, h.y + 0.3, 1.2), { cls: "xs" }); });
      const probe = api.sphere(0.25, 0xfbbf24, { metal: 0.6 }); const rodP = api.rod(V(), V(0, 1, 0), 0.03, 0x94a3b8);
      const arrows = Array.from({ length: 6 }, () => api.arrow(api.C.pink, { r: 0.03 }));
      const dirs = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
      let d = 2;
      api.readout("P", "Pressure at the probe", { big: true }); api.readout("g", "Gauge pressure ρgh"); api.readout("j", "Jet speeds √(2gh)");
      api.slider({ label: "Probe depth h", min: 0.2, max: 5.2, step: 0.1, value: d, unit: "m" }, (q) => (d = q));
      api.caption("Pressure grows with depth (P = P₀ + ρgh) and pushes equally in every direction. Deeper holes squirt faster: v = √(2gh), Torricelli's law.");
      return {
        update(dt) {
          const py = surf - d; probe.position.set(-0.6, py, 0); rodP.set(V(-0.6, H + 0.6, 0), V(-0.6, py + 0.25, 0));
          const pg = 1000 * 9.8 * d; arrows.forEach((a, i) => a.set(V(-0.6, py, 0).addScaledVector(dirs[i], 0.25 + pg * 0.00002 + 0.1), dirs[i].clone().multiplyScalar(-(pg * 0.00002 + 0.1))));
          holes.forEach((h) => {
            const v0 = Math.sqrt(2 * 9.8 * h.depth);
            if (Math.random() < dt * 40) h.drops.push({ m: api.sphere(0.06, 0x7dd3fc, { lo: true, pos: V(2.1, h.y, api.rand(-0.03, 0.03)), opacity: 0.85 }), v: V(v0, 0, 0) });
            h.drops = h.drops.filter((p) => { p.v.y -= 9.8 * dt; p.m.position.addScaledVector(p.v, dt); if (p.m.position.y < 0) { api.root.remove(p.m); return false; } return true; });
          });
          api.set("P", `${fmt(101.3 + pg / 1000, 1)} kPa`); api.set("g", `${fmt(pg / 1000, 1)} kPa`); api.set("j", holes.map((h) => fmt(Math.sqrt(2 * 9.8 * h.depth), 1)).join(" · ") + " m/s");
        },
      };
    }
    // buoyancy
    api.view(V(0, 3, 11), V(0, 0.5, 0));
    const W = 5, D = 3, base = -1.5, H0 = 2.2;
    api.box(W + 0.2, 4.6, D + 0.2, 0xffffff, { pos: V(0, 0.8, 0), opacity: 0.08, side: "double" });
    const water = api.box(W, 1, D, 0x38bdf8, { opacity: 0.3, depthWrite: false });
    const cube = api.box(1, 1, 1, 0xb45309, { rough: 0.7 });
    const aW = api.arrow(0xffffff), aB = api.arrow(api.C.cyan); const lW = api.label("weight", V(), { cls: "sm" }), lB = api.label("buoyant force", V(), { cls: "sm cy" });
    const MATS = { cork: [240, 0xd6b47a], wood: [600, 0xb45309], ice: [917, 0xe0f2fe], plastic: [1050, 0xf472b6], brick: [1900, 0xb91c1c], aluminum: [2700, 0xcbd5e1] };
    const FL = { "fresh water": 1000, seawater: 1025, oil: 900 };
    let mat = "wood", rho = 600, rf = 1000, y = 2.6, vy = 0;
    api.readout("w", "Weight", { big: true }); api.readout("b", "Buoyant force ρ_fluid·V_sub·g", { big: true }); api.readout("sub", "Fraction under the surface"); api.readout("pred", "Predicted: ρ_object / ρ_fluid");
    const drop = () => { y = 2.6; vy = 0; };
    api.choice("Object (1 m³)", Object.keys(MATS).map((k) => ({ value: k, label: k })), mat, (k) => { mat = k; rho = MATS[k][0]; cube.material.color.set(MATS[k][1]); drop(); });
    api.choice("Fluid", Object.keys(FL).map((k) => ({ value: k, label: k })), "fresh water", (k) => { rf = FL[k]; water.material.color.set(k === "oil" ? 0xfacc15 : 0x38bdf8); drop(); });
    api.button("Drop again", drop, { primary: true });
    api.caption("The fluid pushes up with a force equal to the weight of the fluid displaced (Archimedes). An object floats once enough of it is underwater to displace its own weight.");
    return {
      update(dt) {
        const sub = 10, h = dt / sub; let sub_ = 0, level = 0;
        const lv = base + H0, A = W * D;
        for (let s = 0; s < sub; s++) {
          // submerged depth d satisfies d = lv + d/A − (y − 0.5): the displaced water raises the level
          sub_ = api.clamp((lv - (y - 0.5)) / (1 - 1 / A), 0, 1);
          level = lv + sub_ / A;
          const Fb = rf * sub_ * 9.8, Wt = rho * 9.8;
          let a = (Fb - Wt) / rho - (sub_ > 0 ? 2.5 : 0.1) * vy;
          vy += a * h; y += vy * h;
          if (y - 0.5 < base) { y = base + 0.5; vy = 0; }
        }
        water.scale.y = level - base; water.position.y = base + (level - base) / 2;
        cube.position.set(0, y, 0);
        const Wt = rho * 9.8, Fb = rf * sub_ * 9.8;
        aW.set(V(0, y, 0), V(0, -Wt, 0), 0.00012); aB.set(V(0.05, y, 0), V(0, Fb, 0), 0.00012);
        lW.target = V(0.6, y - Wt * 0.00012 - 0.2, 0); lB.target = V(0.9, y + Fb * 0.00012 + 0.2, 0);
        api.set("w", `${fmt(Wt / 1000, 2)} kN`); api.set("b", `${fmt(Fb / 1000, 2)} kN`); api.set("sub", `${Math.round(sub_ * 100)}%`);
        api.set("pred", rho < rf ? `${Math.round((rho / rf) * 100)}% → floats` : "> 100% → sinks (buoyancy < weight)");
      },
    };
  });

  // ===================================================================== PIPE FLOW (continuity · Bernoulli)
  L.register("pipe", (api, P) => {
    const { V, THREE } = api;
    api.view(V(0, 4, 14), V(0, 1, 0));
    const R1 = 1.2; let Rn = 0.6, v1 = 1.2, mesh = null, cols = [];
    const rad = (x) => { const s = 1 / (1 + Math.exp(-(Math.abs(x) - 2.2) * 2.5)); return Rn + (R1 - Rn) * s; };
    const build = () => {
      if (mesh) api.root.remove(mesh);
      const pts = []; for (let x = -7; x <= 7; x += 0.1) pts.push(new THREE.Vector2(rad(x), x));
      const g = new THREE.LatheGeometry(pts, 48); g.rotateZ(-Math.PI / 2);
      mesh = new THREE.Mesh(g, api.glass(0xbfdbfe, 0.14)); api.root.add(mesh);
    };
    build();
    const parts = Array.from({ length: 260 }, () => ({ x: api.rand(-7, 7), f: Math.sqrt(Math.random()) * 0.85, a: api.rand(0, Math.PI * 2), m: null }));
    const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), api.mat(0xffffff, { glow: 0.3 }), parts.length); api.root.add(inst);
    const tubes = [-4.6, 0].map((x) => { api.cyl(0.18, 3.4, 0xffffff, { pos: V(x, 1.2 + 1.7, 0), opacity: 0.15, side: "double" }); return { x, col: api.cyl(0.14, 1, 0x38bdf8, { pos: V(x, 2, 0), opacity: 0.7 }) }; });
    api.label("Wide section", V(-4.6, 4.9, 0), { cls: "sm" }); api.label("Narrow section", V(0, 4.9, 0), { cls: "sm" });
    api.readout("v", "Speed: wide → narrow", { big: true }); api.readout("A", "Area ratio A₁/A₂"); api.readout("dp", "Pressure drop P₁ − P₂ = ½ρ(v₂² − v₁²)");
    api.slider({ label: "Narrow section radius", min: 0.4, max: 1.2, step: 0.05, value: Rn, unit: "m" }, (q) => { Rn = q; build(); });
    api.slider({ label: "Inflow speed v₁", min: 0.4, max: 2.5, step: 0.1, value: v1, unit: "m/s" }, (q) => (v1 = q));
    api.caption(P.mode === "bernoulli" ? "Where the fluid speeds up, its pressure drops (Bernoulli). The standing columns show pressure: the one above the fast, narrow section is lower." : "The same volume of water passes every point each second (A₁v₁ = A₂v₂), so the fluid must speed up where the pipe narrows.");
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    return {
      update(dt) {
        const v2 = v1 * (R1 / Rn) ** 2;
        parts.forEach((p, i) => {
          const r = rad(p.x), v = v1 * (R1 / r) ** 2; p.x += v * dt * 1.2; if (p.x > 7) p.x -= 14;
          m4.makeTranslation(p.x, Math.cos(p.a) * p.f * rad(p.x), Math.sin(p.a) * p.f * rad(p.x)); inst.setMatrixAt(i, m4);
          c.setHSL(0.6 - api.clamp((v - v1) / (v2 - v1 + 1e-6), 0, 1) * 0.55, 0.9, 0.6); inst.setColorAt(i, c);
        });
        inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        const dP = 0.5 * 1000 * (v2 * v2 - v1 * v1); const h1 = 2.2, h2 = Math.max(0.05, h1 - dP / (1000 * 9.8) * 1.0);
        [h1, h2].forEach((h, i) => { const tb = tubes[i]; const top = 1.2 + h; tb.col.scale.y = top - (i ? Rn : R1); tb.col.position.y = (i ? Rn : R1) + tb.col.scale.y / 2; });
        api.set("v", `${fmt(v1, 2)} → ${fmt(v2, 2)} m/s`); api.set("A", fmt((R1 / Rn) ** 2, 2)); api.set("dp", `${fmt(dP / 1000, 2)} kPa`);
      },
    };
  });
})();
