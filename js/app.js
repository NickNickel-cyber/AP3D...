/*
 * AP3D... — single-page app.
 * Accounts and progress are stored in this browser's localStorage (prototype only, no server).
 * Routes: #/  #/login  #/signup  #/catalog  #/dashboard  #/course/:id  #/lesson/:courseId/:lessonId
 * Course content: units → chapters → lessons; every lesson mounts a live Lucid3D scene.
 */
(function () {
  const app = document.getElementById("app");
  const navLinks = document.getElementById("nav-links");
  const USERS_KEY = "ap3d_users";
  const SESSION_KEY = "ap3d_session";
  const NEXT_KEY = "ap3d_next";
  // Carry accounts over from the site's previous name
  if (!localStorage.getItem(USERS_KEY) && localStorage.getItem("lucid_users")) {
    localStorage.setItem(USERS_KEY, localStorage.getItem("lucid_users"));
    if (localStorage.getItem("lucid_session")) localStorage.setItem(SESSION_KEY, localStorage.getItem("lucid_session"));
  }
  const BRAND = `<span class="brand">AP3D<span class="dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span>`;

  // ---------- Helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = (msg) => {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2400);
  };
  const go = (hash) => { location.hash = hash; };
  const courseById = (id) => window.CATALOG.find((c) => c.id === id);
  const content = (id) => window.COURSE_CONTENT[id] || window.COURSE_CONTENT[(window.CONTENT_ALIAS || {})[id]];
  const style = (subject) => window.SUBJECT_STYLE[subject] || { g: "linear-gradient(135deg,#334155,#475569)", icon: "star" };
  const icon = (subject, size = 24, sw) => window.ICON(style(subject).icon, size, sw);
  const chip = (subject, size = 18) => `<span class="ico-chip" style="background:${style(subject).g}">${icon(subject, size)}</span>`;
  const pad2 = (n) => String(n).padStart(2, "0");

  // Flatten units → chapters → lessons, keeping where each lesson lives
  const lessonCache = {};
  const allLessons = (id) => {
    const data = content(id);
    if (!data) return [];
    return (lessonCache[id] ||= data.units.flatMap((u, ui) => u.chapters.flatMap((ch, ci) =>
      ch.lessons.map((l, li) => ({ ...l, unitIndex: ui, unitTitle: u.title, chapterIndex: ci, chapterTitle: ch.title, lessonIndex: li })))));
  };
  // Course outlines (College Board CEDs and university syllabi) for courses whose 3D lessons are still in production
  const outlineCache = {};
  const outline = (id) => {
    if (id in outlineCache) return outlineCache[id];
    const src = (window.OUTLINE_SRC || {})[id];
    if (!src) return (outlineCache[id] = null);
    const units = src.units.map((raw) => {
      const links = [...raw.matchAll(/@([a-z0-9-]+)\/(\d+)/g)].map((m) => ({ course: m[1], unit: +m[2] })).filter((l) => content(l.course)?.units[l.unit]);
      const [title, rest = ""] = raw.replace(/\s*@[a-z0-9-]+\/\d+/g, "").split(">>").map((x) => x.trim());
      const chapters = rest.split("|").map((c) => {
        const i = c.indexOf(":");
        const list = (i < 0 ? c : c.slice(i + 1)).split(";").map((t) => t.trim()).filter(Boolean);
        return { title: i < 0 ? "Topics" : c.slice(0, i).trim(), topics: list };
      }).filter((c) => c.topics.length);
      return { title, chapters, links };
    });
    return (outlineCache[id] = { units, related: (src.related || []).filter((r) => content(r)) });
  };
  const topicCount = (o) => o.units.reduce((n, u) => n + u.chapters.reduce((m, ch) => m + ch.topics.length, 0), 0);
  // Official College Board topic list for a unit of a fully interactive course
  const cedTopics = (id, ui) => {
    const cid = window.COURSE_CONTENT[id] ? id : (window.CONTENT_ALIAS || {})[id];
    const u = window.COURSE_CONTENT[cid]?.units[ui];
    const list = u?.ced || (window.CED_TOPICS?.[cid]?.[ui] || "").split("; ").filter(Boolean);
    return list || [];
  };
  const countChapters = (data) => data.units.reduce((n, u) => n + u.chapters.length, 0);
  const ring = (pct, size = 64) => `<div class="ring" style="--p:${pct};--s:${size}px"><span>${pct}%</span></div>`;
  const arrow = `<span class="arrow">→</span>`;
  const ago = (ts) => {
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    return Math.floor(s / 86400) + "d ago";
  };

  // Mount a live 3D scene into a container
  const mount3D = (el, def, opts = {}) => {
    if (!el) return null;
    if (!window.Lucid3D) { el.innerHTML = `<div class="v3d-error">The 3D engine didn't load.</div>`; return null; }
    if (opts.noLabels) el.classList.add("nolabels");
    try {
      const v = new window.Lucid3D.Viewer(el, def, opts);
      if (opts.zoom && v.camera) { const t = v.controls.target; v.camera.position.sub(t).multiplyScalar(opts.zoom).add(t); }
      return v;
    }
    catch (e) { console.error(e); el.innerHTML = `<div class="v3d-error">3D isn't available in this browser (WebGL is required).</div>`; return null; }
  };

  // ---------- Storage / auth ----------
  const loadUsers = () => JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
  const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));
  const currentUser = () => {
    const email = localStorage.getItem(SESSION_KEY);
    return email ? loadUsers()[email] || null : null;
  };
  const updateUser = (fn) => {
    const users = loadUsers();
    const email = localStorage.getItem(SESSION_KEY);
    if (!users[email]) return;
    fn(users[email]);
    saveUsers(users);
  };

  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(salt + ":" + password);
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", data);
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Fallback when opened from disk in browsers without crypto.subtle (not cryptographically strong)
    let h = 0; for (const b of data) h = (h * 31 + b) >>> 0; return "f" + h.toString(16);
  }

  async function signup(name, email, password) {
    email = email.trim().toLowerCase();
    const users = loadUsers();
    if (users[email]) throw new Error("An account with that email already exists.");
    if (password.length < 6) throw new Error("Password must be at least 6 characters.");
    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    users[email] = { name: name.trim(), email, salt, hash: await hashPassword(password, salt), enrolled: [], progress: {}, last: {}, joined: Date.now() };
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, email);
  }

  async function login(email, password) {
    email = email.trim().toLowerCase();
    const u = loadUsers()[email];
    if (!u || (await hashPassword(password, u.salt)) !== u.hash) throw new Error("Incorrect email or password.");
    localStorage.setItem(SESSION_KEY, email);
  }

  const logout = () => { localStorage.removeItem(SESSION_KEY); go("#/"); toast("Logged out"); };

  const progressOf = (user, courseId) => {
    const lessons = allLessons(courseId);
    const done = lessons.filter((l) => user?.progress?.[courseId]?.[l.id]).length;
    return { done, total: lessons.length, pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0 };
  };

  function nextLessonId(user, courseId) {
    const lessons = allLessons(courseId);
    const done = user?.progress?.[courseId] || {};
    const last = user?.last?.[courseId];
    if (last && !done[last] && lessons.some((l) => l.id === last)) return last;
    return (lessons.find((l) => !done[l.id]) || lessons[0])?.id;
  }

  // ---------- Search (shared by the command palette and the catalog) ----------
  const norm = (s) => String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
  const withNumerals = (s) => s + " " + s.replace(/\biii\b/g, "3").replace(/\bii\b/g, "2").replace(/\bi\b/g, "1").replace(/\biv\b/g, "4");
  // Fuzzy fallback for typos: letters in order, starting a word, within a tight span
  const fuzzy = (tok, t) => {
    if (tok.length < 4) return false;
    for (const w of t.split(" ")) {
      if (w[0] !== tok[0]) continue;
      let i = 0, end = -1;
      for (let j = 0; j < w.length && i < tok.length; j++) if (w[j] === tok[i]) { i++; end = j; }
      if (i === tok.length && end + 1 <= tok.length + 3) return true;
    }
    return false;
  };
  const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  let searchIndex = null;
  const buildIndex = () => {
    const courses = window.CATALOG.map((c) => ({
      kind: "course", c, title: c.title, href: `#/course/${c.id}`, live: !!content(c.id),
      t: withNumerals(norm(c.title)), sub: norm(c.subject), hay: withNumerals(norm(`${c.title} ${c.subject} ${c.category} ${c.level} ${c.aliases}`)),
      deep: (() => { const o = outline(c.id); return o ? norm(o.units.map((u) => `${u.title} ${u.chapters.map((ch) => ch.title + " " + ch.topics.join(" ")).join(" ")}`).join(" ")) : ""; })(),
    }));
    const lessons = Object.keys(window.COURSE_CONTENT).flatMap((cid) => {
      const c = courseById(cid);
      return allLessons(cid).map((l) => ({
        kind: "lesson", c, l, title: l.title, href: `#/lesson/${cid}/${l.id}`,
        t: norm(l.title), sub: "", hay: norm(`${l.title} ${l.chapterTitle} ${l.unitTitle} ${c.title} ${c.aliases}`),
      }));
    });
    searchIndex = { courses, lessons };
  };
  const queryTokens = (q) => {
    const all = norm(q).split(" ").filter(Boolean).map((t) => ({ i: "1", ii: "2", iii: "3", iv: "4" }[t] || t));
    const toks = all.filter((t) => t !== "and");
    return toks.length ? toks : all;
  };
  const score = (item, tokens, qn) => {
    let s = 0;
    for (const tok of tokens) {
      const re = new RegExp("\\b" + reEsc(tok) + (tok.length === 1 ? "\\b" : ""));
      if (re.test(item.t)) s += 6;
      else if (re.test(item.hay)) s += 3;
      else if (item.deep && re.test(item.deep)) s += 1;
      else if (tok.length > 2 && item.hay.includes(tok)) s += 1.5;
      else if (fuzzy(tok, item.t)) s += 2;
      else return 0;
      if (item.sub && new RegExp("\\b" + reEsc(tok)).test(item.sub)) s += 2;
    }
    if (item.t === qn) s += 12;
    else if ((item.t + " ").startsWith(qn + " ")) s += 5;
    if (item.live) s += 1.2;
    if (item.kind === "course" && item.c.level === "AP") s += 0.5;
    return s;
  };
  const search = (q, kind) => {
    if (!searchIndex) buildIndex();
    const tokens = queryTokens(q);
    if (!tokens.length) return [];
    const qn = tokens.join(" ");
    const ranked = searchIndex[kind]
      .map((it) => ({ it, s: score(it, tokens, qn) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.it.title.localeCompare(b.it.title));
    const top = ranked[0]?.s || 0;
    return ranked.filter((x) => x.s >= top * 0.25).map((x) => x.it);
  };
  // Wrap matched word-starts in <mark>, escaping everything else
  const highlight = (text, q) => {
    const toks = queryTokens(q).filter((t) => t.length > 1 && !/^\d$/.test(t));
    if (!toks.length) return esc(text);
    const re = new RegExp("\\b(" + toks.sort((a, b) => b.length - a.length).map(reEsc).join("|") + ")", "gi");
    let out = "", last = 0, m;
    while ((m = re.exec(text))) { out += esc(text.slice(last, m.index)) + "<mark>" + esc(m[0]) + "</mark>"; last = m.index + m[0].length; }
    return out + esc(text.slice(last));
  };

  // ---------- Command palette ----------
  const pal = document.getElementById("palette");
  let palItems = [], palSel = 0;
  function openPalette(initial = "") {
    pal.hidden = false;
    pal.innerHTML = `<div class="box" role="dialog" aria-label="Search">
      <div class="in">${window.ICON("search", 20, 1.8)}<input id="pal-q" placeholder="Search courses and lessons: try “apush”, “calc 3”, “buffers”…" autocomplete="off" spellcheck="false" value="${esc(initial)}"/><kbd>Esc</kbd></div>
      <div class="res" id="pal-res"></div>
      <div class="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span style="margin-left:auto">${window.CATALOG.length} courses</span></div>
    </div>`;
    const inp = document.getElementById("pal-q");
    inp.addEventListener("input", renderPalette);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); paintSel(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palSel = Math.max(0, palSel - 1); paintSel(); }
      else if (e.key === "Enter") { e.preventDefault(); const it = palItems[palSel]; if (it) { closePalette(); go(it.href); } }
    });
    pal.onclick = (e) => {
      if (e.target === pal) return closePalette();
      const row = e.target.closest(".it");
      if (row) { closePalette(); go(palItems[+row.dataset.i].href); }
    };
    pal.onmousemove = (e) => { const row = e.target.closest(".it"); if (row && +row.dataset.i !== palSel) { palSel = +row.dataset.i; paintSel(); } };
    renderPalette();
    requestAnimationFrame(() => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); });
  }
  function closePalette() { pal.hidden = true; pal.innerHTML = ""; }
  function paintSel() {
    pal.querySelectorAll(".it").forEach((r) => r.classList.toggle("sel", +r.dataset.i === palSel));
    pal.querySelector(".it.sel")?.scrollIntoView({ block: "nearest" });
  }
  function renderPalette() {
    const q = document.getElementById("pal-q").value;
    const res = document.getElementById("pal-res");
    let courses, lessons;
    if (!q.trim()) {
      courses = window.CATALOG.filter((c) => content(c.id)).map((c) => ({ kind: "course", c, title: c.title, href: `#/course/${c.id}`, live: true }));
      lessons = [];
    } else {
      courses = search(q, "courses").slice(0, 8);
      lessons = search(q, "lessons").slice(0, 6);
    }
    palItems = [...courses, ...lessons]; palSel = 0;
    const row = (it, i) => it.kind === "course"
      ? `<div class="it" data-i="${i}">${chip(it.c.subject, 16)}<div class="tx"><div class="tt">${highlight(it.title, q)}</div><div class="sub">${esc(it.c.subject)} · ${esc(it.c.category)}</div></div><span class="lv ${it.live ? "live" : ""}">${it.live ? "LIVE · 3D" : it.c.level}</span></div>`
      : `<div class="it" data-i="${i}">${chip(it.c.subject, 16)}<div class="tx"><div class="tt">${highlight(it.title, q)}</div><div class="sub">${esc(it.c.title)} · Unit ${it.l.unitIndex + 1} · ${esc(it.l.chapterTitle)}</div></div><span class="lv">3D</span></div>`;
    res.innerHTML = !palItems.length
      ? `<div class="none">No courses or lessons match “${esc(q)}”.</div>`
      : (courses.length ? `<div class="grp">${q.trim() ? "Courses" : "Live courses"}</div>${courses.map((it, i) => row(it, i)).join("")}` : "")
        + (lessons.length ? `<div class="grp">Lessons</div>${lessons.map((it, i) => row(it, i + courses.length)).join("")}` : "");
    paintSel();
  }
  document.getElementById("nav-search").addEventListener("click", () => openPalette());
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.hidden ? openPalette() : closePalette(); }
    else if (e.key === "/" && !typing && pal.hidden) { e.preventDefault(); openPalette(); }
    else if (e.key === "Escape" && !pal.hidden) closePalette();
  });

  // ---------- Nav ----------
  function renderNav(route) {
    const user = currentUser();
    const a = (href, label, key) => `<a class="link ${route === key ? "active" : ""}" href="${href}">${label}</a>`;
    navLinks.innerHTML = user
      ? `${a("#/catalog", "Courses", "catalog")}${a("#/dashboard", "My Learning", "dashboard")}
         <a class="link" href="#" id="logout">Log out</a><span class="avatar" title="${esc(user.name)}">${esc(user.name[0] || "?").toUpperCase()}</span>`
      : `${a("#/catalog", "Courses", "catalog")}${a("#/login", "Log in", "login")}<a class="btn primary small" href="#/signup" style="margin-left:6px">Get started</a>`;
    document.getElementById("logout")?.addEventListener("click", (e) => { e.preventDefault(); logout(); });
  }

  // ---------- Landing ----------
  function viewLanding() {
    const user = currentUser();
    const totalLessons = Object.keys(window.COURSE_CONTENT).reduce((n, id) => n + allLessons(id).length, 0);
    const sims = Object.keys(window.Lucid3D?.registry || {}).length;
    const marquee = window.CATALOG.slice(0, 40);
    const liveCount = window.CATALOG.filter((c) => content(c.id)).length;
    const units = window.CATALOG.reduce((n, c) => n + (content(c.id)?.units.length || outline(c.id)?.units.length || 0), 0);
    const showcase = [["ap-chemistry", "Chemistry", "collision", {}], ["ap-biology", "Biology", "cell", { kind: "animal" }], ["ap-calculus-ab", "Calculus", "revolution", { mode: "disk" }], ["ap-physics-1", "Physics", null, null]];
    return `<section class="page">
      <div class="hero">
        <div>
          <span class="pill"><span class="dot">✦</span>${BRAND} · live 3D for every AP &amp; core college course</span>
          <h1 class="display">Don't memorize.<br/><span class="grad-text line2 shimmer">See it in 3D.</span></h1>
          <p class="lead">Every lesson is a real-time 3D experiment you can spin, pause and change. Atoms, cells, curves and carts move the way they do in real life, so the idea sticks.</p>
          <div class="now-playing"><span class="np-dot"></span><span class="muted">Now in the lab:</span> <span id="rot" class="rot"></span></div>
          <div class="cta">
            <a class="btn primary" href="#/${user ? "dashboard" : "signup"}">${user ? "Go to my learning" : "Start learning free"} ${arrow}</a>
            <a class="btn" href="#/course/ap-chemistry">Try AP Chemistry</a>
          </div>
        </div>
        <div class="hero-3d">
          <div class="stage" id="hero-stage"></div>
          <div class="float-card glass fc1"><span class="ic" style="background:rgba(94,234,212,.15);color:var(--cyan)">ψ</span><div><b>Live: chlorine's electron cloud</b><div class="muted">Sampled from the real wavefunction</div></div></div>
          <div class="float-card glass fc2"><span class="ic" style="background:rgba(167,139,250,.15);color:var(--violet)">↻</span><div><b>Drag to rotate</b><div class="muted">Every model is fully 3D</div></div></div>
        </div>
      </div>

      <div class="metrics">
        <div class="metric"><div class="n" data-count="${window.CATALOG.length}">${window.CATALOG.length}</div><div class="l">AP &amp; college courses</div></div>
        <div class="metric"><div class="n" data-count="${totalLessons}">${totalLessons}</div><div class="l">interactive 3D lessons</div></div>
        <div class="metric"><div class="n" data-count="${units}">${units}</div><div class="l">units mapped to the syllabus</div></div>
        <div class="metric"><div class="n" data-count="${sims}">${sims}</div><div class="l">live simulation engines</div></div>
      </div>

      <div class="section-head"><div><span class="eyebrow">How it works</span><h2 style="margin-top:10px">Built for students who think in pictures.</h2></div></div>
      <div class="bento">
        <div class="tile glass span-4">
          <span class="eyebrow">01 · Real simulations</span>
          <h3>Watch it happen, not a cartoon of it</h3>
          <p>Molecules collide with real energies and only react when they clear the barrier. This one is running right now.</p>
          <div class="mini-stage"><div class="stage" id="demo-stage"></div><a class="btn small open" href="#/course/ap-chemistry">Open the lab ${arrow}</a></div>
        </div>
        <div class="tile glass span-2">
          <span class="eyebrow">02 · You run the experiment</span>
          <h3>Sliders, switches, live graphs</h3>
          <p>Change the temperature, mass or angle and see the result instantly, with real numbers.</p>
          <div class="mock-q"><div>Temperature · 450 K</div><div class="ok">Reaction rate ↑ 4.1×</div><div>Fraction above Ea · 12%</div></div>
        </div>
        <div class="tile glass span-2">
          <span class="eyebrow">03 · Progress</span>
          <h3>Units → chapters → lessons</h3>
          <div class="ring-demo">${ring(72, 76)}<p>Every completed lesson is saved to your account.</p></div>
        </div>
        <div class="tile glass span-3">
          <span class="eyebrow">04 · Overviews &amp; checks</span>
          <h3>A short explanation and a quick quiz</h3>
          <p>Plain-language overview, key points to remember, then two questions to prove you've got it.</p>
        </div>
        <div class="tile glass span-3">
          <span class="eyebrow">05 · AP to university</span>
          <h3>Search every class instantly</h3>
          <p>Press <kbd style="font-family:var(--mono);font-size:.75rem;padding:2px 6px;border:1px solid var(--line-2);border-radius:6px">Ctrl K</kbd> anywhere and type “apush”, “orgo” or “calc 3”.</p>
          <div class="subject-cloud">${window.CATEGORIES.map((k) => `<span>${esc(k.name)}</span>`).join("")}</div>
        </div>
      </div>

      <div class="section-head"><div><span class="eyebrow">Live courses</span><h2 style="margin-top:10px">Four full courses, built lesson by lesson.</h2></div></div>
      <div class="showcase glass">
        <div class="sc-tabs" id="sc-tabs">${showcase.map(([id, label], i) => { const c = courseById(id); return `<button data-i="${i}" class="${i ? "" : "on"}"><span class="g" style="background:${style(c.subject).g}">${icon(c.subject, 16, 1.8)}</span><span><b>${label}</b><small>${esc(c.title)} · ${allLessons(id).length} lessons</small></span></button>`; }).join("")}</div>
        <div class="sc-stage"><div class="stage" id="sc-stage"></div><a class="btn small open" id="sc-open" href="#/course/ap-chemistry">Open course ${arrow}</a></div>
      </div>

      <div class="marquee"><div class="marquee-track">${[...marquee, ...marquee].map((c) => `<a href="#/course/${c.id}">${esc(c.title)}</a>`).join("")}</div></div>

      <div class="cta-band glass">
        <span class="eyebrow">${liveCount} courses live now</span>
        <h2 style="margin-top:14px">Make the hard classes <span class="grad-text">make sense.</span></h2>
        <p>Create a free account and start with AP Chemistry, AP Biology, AP Calculus AB or AP Physics 1 today.</p>
        <a class="btn primary" href="#/${user ? "catalog" : "signup"}">${user ? "Browse courses" : "Create free account"} ${arrow}</a>
      </div>
      <div class="footer"><span>© ${BRAND}</span><span>Learn by seeing.</span></div>
    </section>`;
  }
  let rotTimer = null;
  function bindLanding() {
    mount3D(document.getElementById("hero-stage"), { scene: "atom", params: { mode: "orbitals", element: "Cl" } }, { bare: true, autoRotate: true, noLabels: true, zoom: 0.62 });
    mount3D(document.getElementById("demo-stage"), { scene: "collision", params: {} }, { bare: true, autoRotate: true });

    // Showcase: one stage, four live courses
    const showcase = [["ap-chemistry", "collision", {}], ["ap-biology", "cell", { kind: "animal" }], ["ap-calculus-ab", "revolution", { mode: "disk" }], ["ap-physics-1"]];
    let scView = null;
    const showScene = (i) => {
      const [id] = showcase[i];
      let [, scene, params] = showcase[i];
      if (!scene) { const l = allLessons(id).find((x) => window.Lucid3D?.has(x.scene)); scene = l?.scene; params = l?.params || {}; }
      scView?.dispose?.();
      scView = mount3D(document.getElementById("sc-stage"), { scene, params }, { bare: true, autoRotate: true });
      document.getElementById("sc-open").href = `#/course/${id}`;
      document.querySelectorAll("#sc-tabs button").forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
    };
    document.querySelectorAll("#sc-tabs button").forEach((b) => b.addEventListener("click", () => showScene(+b.dataset.i)));
    showScene(0);

    // "Now in the lab": type out real lesson titles
    const titles = Object.keys(window.COURSE_CONTENT).flatMap((id) => allLessons(id).map((l) => `${l.title} · ${courseById(id).title}`)).sort(() => Math.random() - 0.5);
    const el = document.getElementById("rot");
    let k = 0, ch = 0, del = false;
    clearTimeout(rotTimer);
    const tick = () => {
      if (!document.body.contains(el)) return;
      const t = titles[k % titles.length];
      ch += del ? -2 : 1;
      el.textContent = t.slice(0, Math.max(0, ch));
      let wait = del ? 18 : 34;
      if (!del && ch >= t.length) { del = true; wait = 2200; }
      else if (del && ch <= 0) { del = false; k++; wait = 300; }
      rotTimer = setTimeout(tick, wait);
    };
    tick();
  }

  // ---------- Auth ----------
  function viewAuth(mode) {
    const isSignup = mode === "signup";
    return `<section class="page auth-wrap glass">
      <div class="auth-side">
        <div><span class="eyebrow">${BRAND}</span><h2 style="margin-top:14px">${isSignup ? "Start seeing<br/>the big picture." : "Welcome<br/>back."}</h2></div>
        <div class="mini-stage"><div class="stage" id="auth-stage"></div></div>
        <p class="muted" style="margin:0;font-weight:300">Methane's four bonds push as far apart as they can: 109.5°. Drag it around. That's one lesson, in one picture.</p>
      </div>
      <form class="auth" id="auth-form">
        <h1>${isSignup ? "Create your account" : "Log in"}</h1>
        <p class="muted" style="margin:0">${isSignup ? "Free, and it takes about ten seconds." : "Continue where you left off."}</p>
        ${isSignup ? `<div class="field"><label>Name</label><input name="name" required autocomplete="name" placeholder="Your name" /></div>` : ""}
        <div class="field"><label>Email</label><input name="email" type="email" required autocomplete="email" placeholder="you@school.edu" /></div>
        <div class="field"><label>Password</label><input name="password" type="password" required minlength="${isSignup ? 6 : 1}" autocomplete="${isSignup ? "new-password" : "current-password"}" placeholder="${isSignup ? "At least 6 characters" : "••••••••"}" /></div>
        <button class="btn primary" type="submit">${isSignup ? "Create account" : "Log in"} ${arrow}</button>
        <div class="form-error" id="auth-error"></div>
        <div class="switch">${isSignup ? `Already have an account? <a href="#/login">Log in</a>` : `New here? <a href="#/signup">Create an account</a>`}</div>
        <div class="note">Accounts are saved in this browser on this device.</div>
      </form>
    </section>`;
  }

  function bindAuth(mode) {
    mount3D(document.getElementById("auth-stage"), { scene: "molecule", params: { shape: "tetrahedral" } }, { bare: true, autoRotate: true });
    const form = document.getElementById("auth-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      try {
        if (mode === "signup") await signup(f.get("name"), f.get("email"), f.get("password"));
        else await login(f.get("email"), f.get("password"));
        const next = sessionStorage.getItem(NEXT_KEY) || "#/dashboard";
        sessionStorage.removeItem(NEXT_KEY);
        toast(mode === "signup" ? "Account created" : "Welcome back");
        go(next);
      } catch (err) {
        document.getElementById("auth-error").textContent = err.message;
      }
    });
  }

  // ---------- Catalog ----------
  const catState = { q: "", level: "All", category: "All", subject: "All" };
  function viewCatalog() {
    const counts = Object.fromEntries(window.CATEGORIES.map((k) => [k.name, window.CATALOG.filter((c) => c.category === k.name).length]));
    return `<section class="page">
      <div class="catalog-head">
        <span class="eyebrow">Catalog · ${window.CATALOG.length} courses</span>
        <h1>Find your class. <span class="grad-text">See it in 3D.</span></h1>
      </div>
      <div class="cat-search">${window.ICON("search", 22, 1.8)}<input id="q" placeholder="Search any course: “AP Chem”, “orgo”, “linear algebra”, “apush”…" value="${esc(catState.q)}" autocomplete="off" spellcheck="false" /><span class="count" id="count"></span></div>
      <div class="cat-bar">
        <div class="cat-tabs" id="cat-tabs">
          <button data-cat="All" class="${catState.category === "All" ? "on" : ""}">All<span class="c">${window.CATALOG.length}</span></button>
          ${window.CATEGORIES.map((k) => `<button data-cat="${esc(k.name)}" class="${catState.category === k.name ? "on" : ""}">${esc(k.name)}<span class="c">${counts[k.name]}</span></button>`).join("")}
        </div>
        <div class="chips">${["All", "AP", "College"].map((l) => `<button class="chip ${catState.level === l ? "on" : ""}" data-level="${l}">${l}</button>`).join("")}</div>
      </div>
      <div id="results"></div>
    </section>`;
  }

  function courseCard(c, q = "") {
    const st = style(c.subject);
    const data = content(c.id);
    const n = data ? allLessons(c.id).length : 0;
    const o = data ? null : outline(c.id);
    return `<a class="card glass" href="#/course/${c.id}">
      <div class="thumb" style="background:${st.g}"><span class="rings"></span><span class="icon">${window.ICON(st.icon, 46, 1.3)}</span><span class="badge ${data ? "live" : "syl"}">${data ? "Live · 3D" : o ? "Full outline" : "Coming soon"}</span></div>
      <div class="body">
        <h3>${highlight(c.title, q)}</h3>
        <div class="meta">${c.level}<span class="sep"></span>${esc(c.subject)}</div>
        <div class="foot">${data ? `<span>${data.units.length} units · ${n} lessons</span><span style="color:var(--ink)">Open →</span>` : o ? `<span>${o.units.length} units · ${topicCount(o)} topics</span><span>Explore →</span>` : `<span>In development</span><span>Preview →</span>`}</div>
      </div>
    </a>`;
  }

  function bindCatalog() {
    const res = document.getElementById("results");
    const passes = (c) => (catState.level === "All" || c.level === catState.level) && (catState.category === "All" || c.category === catState.category);
    const render = () => {
      const q = catState.q.trim();
      let html = "", total = 0;
      if (q) {
        const list = search(q, "courses").map((x) => x.c).filter(passes);
        total = list.length;
        const lessons = search(q, "lessons").slice(0, 6);
        html = list.length
          ? `<div class="cat-section" style="margin-top:28px"><div class="cat-section-head"><div><h2>Best matches</h2><p>${list.length} course${list.length === 1 ? "" : "s"} for “${esc(q)}”</p></div></div><div class="grid">${list.map((c) => courseCard(c, q)).join("")}</div></div>`
          : `<div class="empty glass" style="margin-top:28px">No courses match “${esc(q)}”. Try a subject (“chemistry”) or a nickname (“apush”, “orgo”, “calc 2”).</div>`;
        if (lessons.length) html += `<div class="cat-section"><div class="cat-section-head"><div><h2>Matching lessons</h2><p>Jump straight into a 3D lesson</p></div></div><div class="timeline"><div class="unit glass">${lessons.map((it) => `<a class="lesson-row" href="${it.href}">${chip(it.c.subject, 14)}<span class="grow">${highlight(it.title, q)}<span class="ch-meta" style="display:block">${esc(it.c.title)} · Unit ${it.l.unitIndex + 1} · ${esc(it.l.chapterTitle)}</span></span><span class="go">→</span></a>`).join("")}</div></div></div>`;
      } else {
        const live = window.CATALOG.filter((c) => content(c.id) && passes(c));
        if (live.length && catState.category === "All") html += `<div class="cat-section" style="margin-top:28px"><div class="cat-section-head"><div><h2>Live now <span class="badge live" style="vertical-align:middle;margin-left:6px">3D</span></h2><p>Full courses with interactive 3D lessons. Every other course has its complete outline, with 3D-ready units linked.</p></div></div><div class="live-row">${live.map((c) => courseCard(c)).join("")}</div></div>`;
        for (const k of window.CATEGORIES) {
          if (catState.category !== "All" && catState.category !== k.name) continue;
          const subs = k.subjects.filter((s) => window.CATALOG.some((c) => c.subject === s && passes(c)));
          const activeSub = subs.includes(catState.subject) ? catState.subject : "All";
          const list = window.CATALOG.filter((c) => c.category === k.name && passes(c) && (activeSub === "All" || c.subject === activeSub))
            .sort((a, b) => (!!content(b.id) - !!content(a.id)) || (a.level === b.level ? 0 : a.level === "AP" ? -1 : 1) || a.title.localeCompare(b.title));
          if (!list.length) continue;
          total += list.length;
          html += `<div class="cat-section">
            <div class="cat-section-head"><div><h2>${esc(k.name)}</h2><p>${esc(k.blurb)} · ${list.length} course${list.length === 1 ? "" : "s"}</p></div>
              ${subs.length > 1 ? `<div class="cat-subjects">${subs.map((s) => `<button data-sub="${esc(s)}" class="${activeSub === s ? "on" : ""}"><span class="g" style="background:${style(s).g}">${icon(s, 13, 1.8)}</span>${esc(s)}</button>`).join("")}</div>` : ""}
            </div>
            <div class="grid">${list.map((c) => courseCard(c)).join("")}</div>
          </div>`;
        }
        if (!html) html = `<div class="empty glass" style="margin-top:28px">No courses in this filter.</div>`;
      }
      document.getElementById("count").textContent = q ? `${total} found` : "";
      res.innerHTML = html;
      fx(res);
      res.querySelectorAll("[data-sub]").forEach((b) => b.addEventListener("click", () => { catState.subject = catState.subject === b.dataset.sub ? "All" : b.dataset.sub; render(); }));
    };
    const qi = document.getElementById("q");
    qi.addEventListener("input", (e) => { catState.q = e.target.value; render(); });
    qi.addEventListener("keydown", (e) => { if (e.key === "Escape") { qi.value = ""; catState.q = ""; render(); } });
    document.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
      catState.category = b.dataset.cat; catState.subject = "All";
      document.querySelectorAll("[data-cat]").forEach((x) => x.classList.toggle("on", x === b));
      render();
    }));
    document.querySelectorAll("[data-level]").forEach((b) => b.addEventListener("click", () => {
      catState.level = b.dataset.level;
      document.querySelectorAll("[data-level]").forEach((x) => x.classList.toggle("on", x === b));
      render();
    }));
    render();
    if (matchMedia("(min-width: 641px)").matches) qi.focus({ preventScroll: true });
  }

  // ---------- Dashboard ----------
  let dashFocus = null;
  function viewDashboard(user) {
    const enrolled = user.enrolled.map(courseById).filter(Boolean);
    const events = Object.entries(user.progress).flatMap(([cid, p]) => Object.entries(p).map(([lid, ts]) => ({ cid, lid, ts }))).sort((a, b) => b.ts - a.ts);
    const completed = enrolled.filter((c) => { const p = progressOf(user, c.id); return p.total && p.done === p.total; }).length;
    const days = new Set(events.map((e) => new Date(e.ts).toDateString())).size;
    const hour = new Date().getHours();
    const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

    const focusId = user.lastCourse && user.enrolled.includes(user.lastCourse) && content(user.lastCourse) ? user.lastCourse : enrolled.find((c) => content(c.id))?.id;
    let focus = "";
    dashFocus = null;
    if (focusId) {
      const c = courseById(focusId), st = style(c.subject), lid = nextLessonId(user, focusId);
      const l = allLessons(focusId).find((x) => x.id === lid);
      const p = progressOf(user, focusId);
      dashFocus = { scene: l.scene, params: l.params };
      focus = `<div class="continue-card glass" style="--cg:${st.g}">
        <div class="top">
          <span class="eyebrow">${p.done ? "Continue learning" : "Start here"} · ${esc(c.title)}</span>
          <h3>${esc(l.title)}</h3>
          <p class="muted" style="margin:0 0 18px;font-weight:300">Unit ${l.unitIndex + 1} · ${esc(l.unitTitle)} · ${esc(l.chapterTitle)}</p>
          <a class="btn primary" href="#/lesson/${focusId}/${lid}">${p.done ? "Resume" : "Begin"} lesson ${arrow}</a>
        </div>
        <div class="mini-stage"><div class="stage" id="dash-stage"></div></div>
      </div>`;
    }

    const activity = events.slice(0, 7).map((e) => {
      const l = allLessons(e.cid).find((x) => x.id === e.lid);
      return l ? `<div><span class="dot"></span><span>${esc(l.title)}</span><time>${ago(e.ts)}</time></div>` : "";
    }).join("");

    return `<section class="page">
      <div class="welcome">
        <div><span class="eyebrow">My learning</span><h1>${greet}, <span class="grad-text">${esc(user.name.split(" ")[0])}</span>.</h1></div>
        <a class="btn" href="#/catalog">Browse courses ${arrow}</a>
      </div>
      <div class="stats">
        <div class="stat glass"><div class="ico">▤</div><div class="n">${enrolled.length}</div><div class="l">Courses enrolled</div></div>
        <div class="stat glass"><div class="ico">✓</div><div class="n">${events.length}</div><div class="l">Lessons completed</div></div>
        <div class="stat glass"><div class="ico">★</div><div class="n">${completed}</div><div class="l">Courses finished</div></div>
        <div class="stat glass"><div class="ico">◷</div><div class="n">${days}</div><div class="l">Active days</div></div>
      </div>

      ${enrolled.length ? `
      <div class="section-head"><h2>Pick up where you left off</h2></div>
      <div class="dash-grid">
        ${focus || "<div></div>"}
        <div style="display:grid;gap:16px">
          <div class="side-panel glass"><h3>Recent activity</h3><div class="activity">${activity || `<p class="muted" style="margin:0;font-weight:300">Finish a lesson's quick check and it'll show up here.</p>`}</div></div>
        </div>
      </div>
      <div class="section-head"><h2>My courses</h2></div>
      <div class="enrolled">${enrolled.map((c) => {
        const p = progressOf(user, c.id), st = style(c.subject), nextId = nextLessonId(user, c.id);
        return `<div class="enrolled-item glass">
          <div class="mini" style="background:${st.g}">${icon(c.subject, 26, 1.5)}</div>
          <div><h3>${esc(c.title)}</h3><div class="muted" style="font-size:.85rem;margin-bottom:10px">${p.done} of ${p.total} lessons</div><div class="bar"><span style="width:${p.pct}%"></span></div></div>
          <div style="display:flex;gap:16px;align-items:center">${ring(p.pct, 52)}<a class="btn small" href="${nextId ? `#/lesson/${c.id}/${nextId}` : `#/course/${c.id}`}">${p.done === 0 ? "Start" : p.done === p.total ? "Review" : "Continue"}</a></div>
        </div>`; }).join("")}</div>`
      : `<div class="empty glass" style="margin-top:40px">
          <h2 style="font-weight:300;font-size:1.8rem;color:var(--ink)">Your shelf is empty.</h2>
          <p>Enroll in a course to start tracking progress.</p>
          <a class="btn primary" href="#/course/ap-chemistry">Start with AP Chemistry ${arrow}</a>
        </div>`}
    </section>`;
  }
  const bindDashboard = () => { if (dashFocus) mount3D(document.getElementById("dash-stage"), dashFocus, { bare: true, autoRotate: true, zoom: 1.35 }); };

  // ---------- Course ----------
  function viewCourse(id, user) {
    const c = courseById(id);
    if (!c) return viewNotFound();
    const data = content(id);
    const st = style(c.subject);
    const enrolled = user?.enrolled.includes(id);
    const p = progressOf(user, id);
    const done = user?.progress?.[id] || {};
    const alias = (window.CONTENT_ALIAS || {})[id];
    const o = data ? null : outline(id);
    let action;
    if (!data) action = `<button class="btn" id="notify">Notify me when 3D lands</button>`;
    else if (!user) action = `<button class="btn primary" id="enroll">Sign up to enroll ${arrow}</button>`;
    else if (!enrolled) action = `<button class="btn primary" id="enroll">Enroll for free ${arrow}</button>`;
    else action = `<a class="btn primary" href="#/lesson/${id}/${nextLessonId(user, id)}">${p.done ? "Continue" : "Start course"} ${arrow}</a>`;

    return `<section class="page">
      <div class="course-hero glass">
        <div class="glow" style="background:${st.g}"></div>
        <div>
          <div style="display:flex;gap:12px;align-items:center">${chip(c.subject, 18)}<span class="eyebrow">${c.level} · ${esc(c.subject)} · ${esc(c.category)}</span></div>
          <h1>${esc(c.title)}</h1>
          <p style="margin:0;max-width:640px">${data ? esc(data.description) : o ? `The complete ${c.level === "AP" ? "College Board" : "university"} syllabus, unit by unit and topic by topic. Interactive 3D lessons for this course are in production${o.units.some((u) => u.links.length) ? "; units marked <b>3D ready</b> already link to live lessons that teach the same ideas" : ""}.` : "Lessons for this course are still being built. It's listed so you can see what's coming."}</p>
          ${alias ? `<p class="muted" style="margin:10px 0 0;font-size:.88rem">Shares its 3D lessons with ${esc(courseById(alias).title)}, which covers the same core material.</p>` : ""}
          ${data ? `<div class="course-meta">
            <div><b>${data.units.length}</b>units</div><div><b>${countChapters(data)}</b>chapters</div><div><b>${p.total}</b>3D lessons</div>
            ${enrolled ? `<div><b>${p.pct}%</b>complete</div>` : `<div><b>~${Math.round(p.total * 15 / 60)}h</b>total</div>`}
          </div>` : o ? `<div class="course-meta">
            <div><b>${o.units.length}</b>units</div><div><b>${o.units.reduce((n, u) => n + u.chapters.length, 0)}</b>chapters</div><div><b>${topicCount(o)}</b>topics</div><div><b>${o.units.filter((u) => u.links.length).length}</b>units 3D ready</div>
          </div>` : ""}
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;align-items:flex-end">${enrolled && data ? ring(p.pct, 88) : ""}${action}</div>
      </div>
      ${data ? `<div class="section-head"><div><span class="eyebrow">Curriculum</span><h2 style="margin-top:10px">Course outline</h2></div></div>
      <div class="timeline">${data.units.map((u, i) => {
        const ls = u.chapters.flatMap((ch) => ch.lessons);
        const uDone = ls.filter((l) => done[l.id]).length;
        return `<div class="unit glass ${uDone === ls.length ? "complete" : ""}" data-n="${i + 1}">
          <div class="unit-head"><div><div class="num">Unit ${pad2(i + 1)}</div><h3>${esc(u.title)}</h3></div>
            <span class="muted" style="font-size:.82rem;font-family:var(--mono)">${uDone}/${ls.length}</span></div>
          ${(() => { const t = c.level === "AP" ? cedTopics(id, i) : []; return t.length ? `<details class="ced"><summary><span>College Board topics</span><span class="n">${t.length}</span></summary><ul class="topics">${t.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>` : ""; })()}
          ${u.chapters.map((ch, ci) => `<div class="chapter"><h4>Chapter ${i + 1}.${ci + 1} · ${esc(ch.title)}</h4>
            ${ch.lessons.map((l, li) => `<a class="lesson-row" href="#/lesson/${id}/${l.id}"><span class="check ${done[l.id] ? "done" : ""}">${done[l.id] ? "✓" : ""}</span><span class="grow">${esc(l.title)}</span><span class="tag">3D · ${i + 1}.${ci + 1}.${li + 1}</span><span class="go">→</span></a>`).join("")}
          </div>`).join("")}
        </div>`; }).join("")}</div>` : ""}
      ${o ? viewOutline(id, c, o) : ""}
    </section>`;
  }

  function viewOutline(id, c, o) {
    const firstLesson = (cid, ui) => content(cid).units[ui].chapters[0].lessons[0].id;
    const related = o.related.map(courseById).filter(Boolean);
    return `${related.length ? `<div class="section-head"><div><span class="eyebrow">Study it in 3D today</span><h2 style="margin-top:10px">Live courses that cover this material</h2></div></div>
      <div class="live-row">${related.map((r) => courseCard(r)).join("")}</div>` : ""}
      <div class="section-head"><div><span class="eyebrow">${c.level === "AP" ? "College Board · Course and Exam Description" : "Typical university syllabus"}</span><h2 style="margin-top:10px">Course outline</h2></div>
        <span class="badge syl">3D lessons in production</span></div>
      <div class="timeline">${o.units.map((u, i) => `<div class="unit glass outline-unit ${u.links.length ? "ready" : ""}" data-n="${i + 1}">
          <div class="unit-head"><div><div class="num">Unit ${pad2(i + 1)}</div><h3>${esc(u.title)}</h3></div>
            ${u.links.length ? `<span class="badge live">3D ready</span>` : `<span class="muted" style="font-size:.78rem;font-family:var(--mono)">${u.chapters.reduce((n, ch) => n + ch.topics.length, 0)} topics</span>`}</div>
          ${u.chapters.map((ch, ci) => `<div class="chapter"><h4>Chapter ${i + 1}.${ci + 1} · ${esc(ch.title)}</h4><ul class="topics">${ch.topics.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("")}
          ${u.links.length ? `<div class="unit-3d">${u.links.map((l) => { const lc = courseById(l.course), lu = content(l.course).units[l.unit]; return `<a class="lesson-row" href="#/lesson/${l.course}/${firstLesson(l.course, l.unit)}">${chip(lc.subject, 14)}<span class="grow">See it in 3D: <b>${esc(lu.title)}</b><span class="ch-meta" style="display:block">${esc(lc.title)} · Unit ${l.unit + 1} · ${lu.chapters.reduce((n, ch) => n + ch.lessons.length, 0)} interactive lessons</span></span><span class="go">→</span></a>`; }).join("")}</div>` : ""}
        </div>`).join("")}</div>`;
  }

  function bindCourse(id) {
    document.getElementById("enroll")?.addEventListener("click", () => {
      if (!currentUser()) { sessionStorage.setItem(NEXT_KEY, `#/course/${id}`); go("#/signup"); return; }
      updateUser((u) => { if (!u.enrolled.includes(id)) u.enrolled.push(id); u.lastCourse = id; });
      toast("Enrolled. Let's go.");
      route();
    });
    document.getElementById("notify")?.addEventListener("click", () => toast("Noted. You'll see it go live on your dashboard."));
  }

  // ---------- Lesson ----------
  function viewLesson(courseId, lessonId, user) {
    const c = courseById(courseId);
    const lessons = allLessons(courseId);
    const idx = lessons.findIndex((l) => l.id === lessonId);
    if (!c || idx < 0) return viewNotFound();
    const l = lessons[idx];
    const done = user.progress?.[courseId] || {};
    const prev = lessons[idx - 1], next = lessons[idx + 1];
    const data = content(courseId);

    const sidebar = data.units.map((u, i) => {
      const ls = u.chapters.flatMap((ch) => ch.lessons);
      const uDone = ls.filter((x) => done[x.id]).length;
      return `<details ${i === l.unitIndex ? "open" : ""}><summary><span><span class="un">${pad2(i + 1)}</span>${esc(u.title)}</span><span class="ct">${uDone}/${ls.length}</span></summary>
        ${u.chapters.map((ch) => `<h5>${esc(ch.title)}</h5>${ch.lessons.map((x) => `<a class="l ${x.id === lessonId ? "current" : ""}" href="#/lesson/${courseId}/${x.id}"><span class="check ${done[x.id] ? "done" : ""}">${done[x.id] ? "✓" : ""}</span>${esc(x.title)}</a>`).join("")}`).join("")}
      </details>`;
    }).join("");

    return `<div class="lesson-progress"><span style="width:${((idx + 1) / lessons.length) * 100}%"></span></div>
    <section class="page lesson-layout">
      <aside class="sidebar glass">
        <a class="back" href="#/course/${courseId}">← ${esc(c.title)}</a>
        ${sidebar}
      </aside>
      <div class="lesson-main">
        <div class="lesson-title">
          <div class="crumb"><span class="eyebrow">Unit ${l.unitIndex + 1} · ${esc(l.unitTitle)} &nbsp;/&nbsp; ${esc(l.chapterTitle)}</span><span class="eyebrow" style="margin-left:auto">${idx + 1} / ${lessons.length}</span></div>
          <h1>${esc(l.title)}</h1>
        </div>
        <div class="big-idea-bar glass"><div><span class="tag">Picture it</span><p>${esc(l.bigIdea)}</p></div></div>
        <div class="stage-wrap glass">
          <div class="stage" id="stage"></div>
          <div class="controls"><div class="ph">Experiment controls</div><div class="hint">Drag the model to rotate · scroll to zoom</div><div class="panel-inner" id="panel"></div></div>
        </div>
        <div class="tryit glass"><h2>Try this <small id="try-count">0 / ${l.tryIt.length}</small></h2>
          <ol>${l.tryIt.map((t, i) => `<li data-i="${i}"><span class="n">${i + 1}</span><span>${esc(t)}</span></li>`).join("")}</ol>
        </div>
        <div class="two-col">
          <div class="prose glass"><h2>Overview</h2>${l.overview.map((p) => `<p>${p}</p>`).join("")}</div>
          <div class="prose glass"><h2>Key points</h2><ul class="keypoints">${l.keyPoints.map((k) => `<li>${esc(k)}</li>`).join("")}</ul></div>
        </div>
        <div class="quiz glass">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h2>Quick check</h2>
            <span class="quiz-status"><span class="eyebrow" id="quiz-label">${done[l.id] ? "✓ Completed" : `Answer ${l.quiz.length > 1 ? "all " + l.quiz.length : "it"} to complete`}</span>${l.quiz.map((_, i) => `<span class="pip" data-p="${i}"></span>`).join("")}</span></div>
          ${l.quiz.map((q, qi) => `<div class="qblock" data-q="${qi}">
            ${l.quiz.length > 1 ? `<div class="qnum">Question ${qi + 1} of ${l.quiz.length}</div>` : ""}
            <p class="q">${esc(q.q)}</p>
            <div class="options">${q.options.map((o, i) => `<button class="option" data-i="${i}"><span class="k">${String.fromCharCode(65 + i)}</span>${esc(o)}</button>`).join("")}</div>
            <div class="feedback"></div>
          </div>`).join("")}
        </div>
        <div class="lesson-nav">
          ${prev ? `<a class="glass" href="#/lesson/${courseId}/${prev.id}"><div class="dir">← Previous</div><div class="t">${esc(prev.title)}</div></a>` : "<span></span>"}
          ${next ? `<a class="glass next" href="#/lesson/${courseId}/${next.id}"><div class="dir">Next →</div><div class="t">${esc(next.title)}</div></a>` : `<a class="glass next" href="#/course/${courseId}"><div class="dir">Finished →</div><div class="t">Back to course outline</div></a>`}
        </div>
      </div>
    </section>`;
  }

  function bindLesson(courseId, lessonId) {
    const l = allLessons(courseId).find((x) => x.id === lessonId);
    updateUser((u) => { u.last[courseId] = lessonId; u.lastCourse = courseId; if (!u.enrolled.includes(courseId)) u.enrolled.push(courseId); });

    mount3D(document.getElementById("stage"), { scene: l.scene, params: l.params || {} }, { panel: document.getElementById("panel") });
    const sb = document.querySelector(".sidebar"), cur = sb?.querySelector(".l.current");
    if (sb && cur) sb.scrollTop = cur.offsetTop - sb.clientHeight / 2;

    // Try-this checklist
    const tryCount = document.getElementById("try-count");
    document.querySelectorAll(".tryit li").forEach((li) => li.addEventListener("click", () => {
      li.classList.toggle("done");
      li.querySelector(".n").textContent = li.classList.contains("done") ? "✓" : +li.dataset.i + 1;
      tryCount.textContent = `${document.querySelectorAll(".tryit li.done").length} / ${l.tryIt.length}`;
    }));

    // Quiz: every question must be answered correctly to complete the lesson
    const solved = new Set();
    document.querySelectorAll(".qblock").forEach((block) => {
      const qi = +block.dataset.q, q = l.quiz[qi], fb = block.querySelector(".feedback");
      block.querySelectorAll(".option").forEach((btn) => btn.addEventListener("click", () => {
        const i = +btn.dataset.i;
        block.querySelectorAll(".option").forEach((b) => b.classList.remove("right", "wrong"));
        if (i === q.answer) {
          btn.classList.add("right");
          block.querySelectorAll(".option").forEach((b) => (b.disabled = true));
          fb.className = "feedback show good";
          fb.innerHTML = `<b>Correct.</b> ${esc(q.why)}`;
          solved.add(qi);
          document.querySelector(`.pip[data-p="${qi}"]`).classList.add("ok");
          if (solved.size === l.quiz.length) {
            const wasDone = currentUser().progress?.[courseId]?.[lessonId];
            updateUser((u) => { (u.progress[courseId] ||= {})[lessonId] = Date.now(); });
            document.getElementById("quiz-label").textContent = "✓ Completed";
            if (!wasDone) {
              toast("Lesson complete ✓");
              document.querySelectorAll(`.sidebar a[href$="/${lessonId}"] .check`).forEach((c) => { c.classList.add("done"); c.textContent = "✓"; });
            }
          }
        } else {
          void btn.offsetWidth; btn.classList.add("wrong");
          fb.className = "feedback show bad";
          fb.innerHTML = `<b>Not quite.</b> Run the simulation again and watch closely, then try another answer.`;
        }
      }));
    });
  }

  const viewNotFound = () => `<section class="page empty glass" style="margin-top:60px">Page not found. <a href="#/catalog" style="color:var(--cyan)">Browse courses</a></section>`;

  // ---------- Router ----------
  function route() {
    const [page, a, b] = (location.hash.replace(/^#\/?/, "") || "").split("/");
    const user = currentUser();
    const needsAuth = (next) => { sessionStorage.setItem(NEXT_KEY, next); go("#/login"); toast("Log in to continue"); };

    window.Lucid3D?.disposeAll();
    if (!pal.hidden) closePalette();
    if (document.fullscreenElement) document.exitFullscreen?.();
    renderNav(page || "home");
    app.classList.toggle("wide", page === "lesson");
    window.scrollTo({ top: 0, behavior: "instant" });

    switch (page) {
      case "":
      case undefined: app.innerHTML = viewLanding(); bindLanding(); break;
      case "login":
      case "signup":
        if (user) return go("#/dashboard");
        app.innerHTML = viewAuth(page); bindAuth(page); break;
      case "catalog": app.innerHTML = viewCatalog(); bindCatalog(); break;
      case "dashboard":
        if (!user) return needsAuth("#/dashboard");
        app.innerHTML = viewDashboard(user); bindDashboard(); break;
      case "course": app.innerHTML = viewCourse(a, user); bindCourse(a); break;
      case "lesson":
        if (!user) return needsAuth(location.hash);
        if (!content(a) || !allLessons(a).some((l) => l.id === b)) { app.innerHTML = viewNotFound(); break; }
        app.innerHTML = viewLesson(a, b, user); bindLesson(a, b); break;
      default: app.innerHTML = viewNotFound();
    }
    fx(app);
  }

  // ---------- Effects: scroll reveal, counters, tilt + spotlight, nav, background particles ----------
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealIO = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      revealIO.unobserve(e.target);
      e.target.querySelectorAll?.("[data-count]").forEach(countUp);
    }
  }, { rootMargin: "0px 0px -40px 0px", threshold: 0 }) : null;
  function countUp(el) {
    const to = +el.dataset.count;
    if (reduceMotion || !to) return;
    const t0 = performance.now(), dur = 1400;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const revealVisible = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) { el.classList.add("in"); el.querySelectorAll("[data-count]").forEach(countUp); }
  });
  addEventListener("scroll", () => requestAnimationFrame(revealVisible), { passive: true });
  function fx(root) {
    const els = root.querySelectorAll(".card, .tile, .unit, .metrics, .cat-section-head, .section-head, .stat, .enrolled-item, .showcase, .cta-band, .continue-card, .side-panel");
    let i = 0;
    els.forEach((el) => {
      if (el.classList.contains("reveal")) return;
      el.classList.add("reveal");
      el.style.setProperty("--d", `${Math.min(i++ % 8, 7) * 55}ms`);
      if (revealIO && !reduceMotion) revealIO.observe(el); else el.classList.add("in");
    });
    setTimeout(revealVisible, 900);
  }
  // Tilt + spotlight on cards and tiles (delegated)
  let tiltEl = null;
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest?.(".card, .tile, .showcase .sc-tabs button");
    if (tiltEl && tiltEl !== el) { tiltEl.style.removeProperty("--rx"); tiltEl.style.removeProperty("--ry"); tiltEl = null; }
    if (!el || e.pointerType === "touch") return;
    tiltEl = el;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`); el.style.setProperty("--my", `${y * 100}%`);
    if (!reduceMotion && el.classList.contains("card")) { el.style.setProperty("--rx", `${(0.5 - y) * 7}deg`); el.style.setProperty("--ry", `${(x - 0.5) * 9}deg`); }
  }, { passive: true });
  // Nav condenses on scroll; cursor glow follows the pointer
  const nav = document.querySelector(".nav"), glow = document.querySelector(".cursor-glow");
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 12), { passive: true });
  if (glow && !reduceMotion) addEventListener("pointermove", (e) => { glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }, { passive: true });
  // Drifting particle constellation behind everything
  (function particles() {
    const cv = document.getElementById("particles");
    if (!cv || reduceMotion) return;
    const ctx = cv.getContext("2d");
    let w, h, dpr, pts = [], mx = -1e4, my = -1e4;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (w * h) / 16000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18, r: Math.random() * 1.3 + 0.4, hue: [190, 260, 170][Math.floor(Math.random() * 3)] }));
    };
    resize(); addEventListener("resize", resize);
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    const frame = () => {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 14000) { p.vx += dx / d2 * 0.6; p.vy += dy / d2 * 0.6; }
        p.vx *= 0.995; p.vy *= 0.995;
        p.x += p.vx + 0.02; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10; if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 > 13000) continue;
        ctx.strokeStyle = `rgba(150,170,255,${0.08 * (1 - d2 / 13000)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const p of pts) { ctx.fillStyle = `hsla(${p.hue},90%,75%,.55)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    };
    frame();
  })();

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("hashchange", route);
  route();
})();
