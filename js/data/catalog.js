/*
 * Course catalog. Every course here shows up in the Catalog page.
 * A course becomes "Live" (enrollable) when a matching entry exists in window.COURSE_CONTENT
 * (see courses/ap-chemistry.js for the format). To add a course, create a new content file and
 * include it in index.html.
 */
(function () {
  const ap = [
    ["ap-african-american-studies", "AP African American Studies", "History & Social Science"],
    ["ap-art-history", "AP Art History", "Arts"],
    ["ap-biology", "AP Biology", "Biology"],
    ["ap-calculus-ab", "AP Calculus AB", "Mathematics"],
    ["ap-calculus-bc", "AP Calculus BC", "Mathematics"],
    ["ap-chemistry", "AP Chemistry", "Chemistry"],
    ["ap-chinese", "AP Chinese Language & Culture", "World Languages"],
    ["ap-comparative-gov", "AP Comparative Government & Politics", "History & Social Science"],
    ["ap-csa", "AP Computer Science A", "Computer Science"],
    ["ap-csp", "AP Computer Science Principles", "Computer Science"],
    ["ap-english-language", "AP English Language & Composition", "English"],
    ["ap-english-literature", "AP English Literature & Composition", "English"],
    ["ap-environmental-science", "AP Environmental Science", "Biology"],
    ["ap-european-history", "AP European History", "History & Social Science"],
    ["ap-french", "AP French Language & Culture", "World Languages"],
    ["ap-german", "AP German Language & Culture", "World Languages"],
    ["ap-human-geography", "AP Human Geography", "History & Social Science"],
    ["ap-italian", "AP Italian Language & Culture", "World Languages"],
    ["ap-japanese", "AP Japanese Language & Culture", "World Languages"],
    ["ap-latin", "AP Latin", "World Languages"],
    ["ap-macroeconomics", "AP Macroeconomics", "Economics"],
    ["ap-microeconomics", "AP Microeconomics", "Economics"],
    ["ap-music-theory", "AP Music Theory", "Arts"],
    ["ap-physics-1", "AP Physics 1: Algebra-Based", "Physics"],
    ["ap-physics-2", "AP Physics 2: Algebra-Based", "Physics"],
    ["ap-physics-c-mech", "AP Physics C: Mechanics", "Physics"],
    ["ap-physics-c-em", "AP Physics C: Electricity & Magnetism", "Physics"],
    ["ap-precalculus", "AP Precalculus", "Mathematics"],
    ["ap-psychology", "AP Psychology", "Psychology"],
    ["ap-research", "AP Research", "Capstone"],
    ["ap-seminar", "AP Seminar", "Capstone"],
    ["ap-spanish-language", "AP Spanish Language & Culture", "World Languages"],
    ["ap-spanish-literature", "AP Spanish Literature & Culture", "World Languages"],
    ["ap-statistics", "AP Statistics", "Mathematics"],
    ["ap-us-gov", "AP U.S. Government & Politics", "History & Social Science"],
    ["ap-us-history", "AP U.S. History", "History & Social Science"],
    ["ap-world-history", "AP World History: Modern", "History & Social Science"],
    ["ap-2d-art", "AP 2-D Art & Design", "Arts"],
    ["ap-3d-art", "AP 3-D Art & Design", "Arts"],
    ["ap-drawing", "AP Drawing", "Arts"],
  ];

  // Curated: the core courses of each major (outlines live in outlines-college.js)
  const college = {
    "Mathematics": ["Calculus I", "Calculus II", "Calculus III (Multivariable)", "Linear Algebra", "Differential Equations", "Discrete Mathematics", "Probability Theory", "Real Analysis"],
    "Statistics": ["Introduction to Statistics", "Mathematical Statistics"],
    "Chemistry": ["General Chemistry I", "General Chemistry II", "Organic Chemistry I", "Organic Chemistry II", "Biochemistry", "Physical Chemistry", "Analytical Chemistry"],
    "Biology": ["Introductory Biology I", "Introductory Biology II", "Cell & Molecular Biology", "Genetics", "Microbiology", "Human Anatomy & Physiology", "Ecology & Evolution", "Neuroscience"],
    "Physics": ["University Physics I (Mechanics)", "University Physics II (E&M)", "Modern Physics", "Quantum Mechanics"],
    "Computer Science": ["Introduction to Programming", "Data Structures", "Algorithms", "Computer Organization & Architecture", "Operating Systems", "Database Systems", "Computer Networks", "Artificial Intelligence", "Machine Learning", "Software Engineering"],
    "Cybersecurity": ["Introduction to Cybersecurity", "Network Security", "Cryptography", "Ethical Hacking & Penetration Testing", "Digital Forensics", "Security Operations & Incident Response"],
    "Engineering": ["Engineering Statics", "Engineering Dynamics", "Circuit Analysis", "Digital Logic Design", "Engineering Thermodynamics", "Fluid Mechanics", "Mechanics of Materials", "Control Systems"],
    "Psychology": ["Introduction to Psychology", "Research Methods in Psychology", "Cognitive Psychology", "Developmental Psychology", "Social Psychology", "Abnormal Psychology", "Biological Psychology"],
    "Economics": ["Principles of Microeconomics", "Principles of Macroeconomics", "Econometrics"],
    "Business": ["Financial Accounting", "Corporate Finance"],
    "Health Sciences": ["Nutrition", "Pharmacology", "Epidemiology"],
    "Philosophy": ["Ethics", "Symbolic Logic"],
    "English": ["English Composition I"],
  };

  const list = ap.map(([id, title, subject]) => ({ id, title, subject, level: "AP" }));
  for (const [subject, titles] of Object.entries(college)) {
    for (const title of titles) {
      const id = "col-" + title.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      list.push({ id, title, subject, level: "College" });
    }
  }

  // Line icons (24×24, stroke = currentColor) per subject
  const I = {
    flask: '<path d="M9 3h6M10 3v6.2L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.2V3"/><path d="M7.2 15h9.6"/>',
    dna: '<path d="M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 6-10 6-10 12s10 3 10 6"/><path d="M8.5 6.5h7M8.5 17.5h7M10 12h4"/>',
    atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    sigma: '<path d="M18 5H7l6 7-6 7h11"/>',
    integral: '<path d="M15 3.5c-2.5-1-4 .5-4.3 3L9.3 17.5c-.3 2.5-1.8 4-4.3 3"/><path d="M14 9h6M17 6v6"/>',
    chart: '<path d="M3 20h18"/><path d="M6 16v-4M10 16V8M14 16v-6M18 16V5"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.6-2.4-2.9-5.5-3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    brain: '<path d="M12 5a3 3 0 0 0-5.6-1.5A3 3 0 0 0 4 8a3 3 0 0 0 .5 5.5A3.5 3.5 0 0 0 9 19a3 3 0 0 0 3-1.5V5zM12 5a3 3 0 0 1 5.6-1.5A3 3 0 0 1 20 8a3 3 0 0 1-.5 5.5A3.5 3.5 0 0 1 15 19a3 3 0 0 1-3-1.5"/>',
    landmark: '<path d="M3 21h18M4 10h16M12 3 3 8h18z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
    book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20"/><path d="M8 7h8M8 11h6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 21 9.8C21 6 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    scroll: '<path d="M8 21h11a2 2 0 0 0 2-2v-1H10v1a2 2 0 0 1-4 0V5a2 2 0 0 0-2-2h13a2 2 0 0 1 2 2v13"/><path d="M10 8h6M10 12h6"/>',
    heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/><path d="M7 12h2.5l1.5-3 2 6 1.5-3H17"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    leaf: '<path d="M5 21c0-9 5-15 16-16-1 11-7 16-16 16z"/><path d="M5 21 14 12"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  };
  window.ICON = (name, size = 24, sw = 1.6) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || I.star}</svg>`;

  // Gradient + icon per subject
  window.SUBJECT_STYLE = {
    "Chemistry":               { g: "linear-gradient(135deg,#7c3aed,#0891b2)", icon: "flask" },
    "Biology":                 { g: "linear-gradient(135deg,#059669,#0d9488)", icon: "dna" },
    "Environmental Science":   { g: "linear-gradient(135deg,#16a34a,#0e7490)", icon: "leaf" },
    "Physics":                 { g: "linear-gradient(135deg,#2563eb,#7c3aed)", icon: "atom" },
    "Mathematics":             { g: "linear-gradient(135deg,#db2777,#7c3aed)", icon: "integral" },
    "Statistics":              { g: "linear-gradient(135deg,#c026d3,#2563eb)", icon: "chart" },
    "Computer Science":        { g: "linear-gradient(135deg,#0f766e,#2563eb)", icon: "code" },
    "Cybersecurity":           { g: "linear-gradient(135deg,#16a34a,#0f172a)", icon: "shield" },
    "Engineering":             { g: "linear-gradient(135deg,#ea580c,#be123c)", icon: "gear" },
    "Economics":               { g: "linear-gradient(135deg,#ca8a04,#16a34a)", icon: "coins" },
    "Business":                { g: "linear-gradient(135deg,#0369a1,#0f766e)", icon: "briefcase" },
    "Psychology":              { g: "linear-gradient(135deg,#9333ea,#db2777)", icon: "brain" },
    "History & Social Science":{ g: "linear-gradient(135deg,#b45309,#9f1239)", icon: "landmark" },
    "English":                 { g: "linear-gradient(135deg,#4f46e5,#be185d)", icon: "book" },
    "World Languages":         { g: "linear-gradient(135deg,#0891b2,#4f46e5)", icon: "globe" },
    "Arts":                    { g: "linear-gradient(135deg,#e11d48,#f59e0b)", icon: "palette" },
    "Music":                   { g: "linear-gradient(135deg,#f59e0b,#db2777)", icon: "music" },
    "Philosophy":              { g: "linear-gradient(135deg,#475569,#7c3aed)", icon: "scroll" },
    "Health Sciences":         { g: "linear-gradient(135deg,#dc2626,#0d9488)", icon: "heart" },
    "Capstone":                { g: "linear-gradient(135deg,#334155,#0891b2)", icon: "star" },
  };

  // Subjects grouped into browsable categories (order = display order)
  window.CATEGORIES = [
    { name: "Natural Sciences", blurb: "Atoms to ecosystems", subjects: ["Chemistry", "Physics", "Biology", "Environmental Science"] },
    { name: "Mathematics & Data", blurb: "Calculus, proofs and statistics", subjects: ["Mathematics", "Statistics"] },
    { name: "Computing & Engineering", blurb: "Build machines, software and secure systems", subjects: ["Computer Science", "Cybersecurity", "Engineering"] },
    { name: "Social Sciences & Business", blurb: "People, markets and power", subjects: ["Economics", "Business", "Psychology", "History & Social Science"] },
    { name: "Humanities & Languages", blurb: "Read, write, argue, speak", subjects: ["English", "World Languages", "Philosophy", "Capstone"] },
    { name: "Arts & Music", blurb: "Make and analyze", subjects: ["Arts", "Music"] },
    { name: "Health Sciences", blurb: "The body and medicine", subjects: ["Health Sciences"] },
  ];

  // Extra search terms people actually type
  const ALIASES = {
    "ap-chemistry": "chem apchem", "ap-physics-1": "phys physics1 ap phys", "ap-physics-2": "phys physics2",
    "ap-physics-c-mech": "physics c mech calc-based", "ap-physics-c-em": "physics c e&m electricity magnetism",
    "ap-calculus-ab": "calc calc ab", "ap-calculus-bc": "calc calc bc", "ap-biology": "bio apbio",
    "ap-us-history": "apush ush american history", "ap-world-history": "apwh world", "ap-european-history": "apeuro euro",
    "ap-us-gov": "gov apgov civics", "ap-csa": "java comp sci csa", "ap-csp": "comp sci csp",
    "ap-english-language": "lang ap lang", "ap-english-literature": "lit ap lit", "ap-human-geography": "aphug hug geo",
    "ap-statistics": "stats apstat", "ap-psychology": "psych", "ap-environmental-science": "apes enviro",
    "ap-macroeconomics": "macro econ", "ap-microeconomics": "micro econ",
    "col-organic-chemistry-i": "orgo ochem", "col-organic-chemistry-ii": "orgo ochem", "col-general-chemistry-i": "gen chem chem 1",
    "col-general-chemistry-ii": "gen chem chem 2", "col-calculus-iii-multivariable": "calc 3 multivariable vector calc",
    "col-differential-equations": "diffeq ode", "col-linear-algebra": "linalg matrices",
    "col-university-physics-i-mechanics": "physics 1 mechanics phys 1", "col-university-physics-ii-eandm": "physics 2 electricity magnetism e&m",
    "col-data-structures": "dsa", "col-algorithms": "dsa algo", "col-introduction-to-programming": "cs1 python coding",
    "col-human-anatomy-and-physiology": "a&p anatomy physiology", "col-calculus-i": "calc 1 calc i", "col-calculus-ii": "calc 2 calc ii",
    "col-introductory-biology-i": "bio 1 intro bio", "col-cell-and-molecular-biology": "cell bio molecular", "col-introduction-to-cybersecurity": "cyber security infosec",
    "col-network-security": "cyber netsec firewall", "col-cryptography": "crypto encryption cyber", "col-ethical-hacking-and-penetration-testing": "pentest hacking cyber",
    "col-digital-forensics": "forensics cyber dfir", "col-security-operations-and-incident-response": "soc blue team incident cyber",
    "col-machine-learning": "ml ai", "col-artificial-intelligence": "ai", "col-introduction-to-psychology": "psych 101 intro psych",
    "col-abnormal-psychology": "psych disorders", "col-engineering-statics": "statics", "col-engineering-dynamics": "dynamics",
  };

  // College courses that share fully-built content with an AP course
  window.CONTENT_ALIAS = {
    "col-general-chemistry-i": "ap-chemistry",
    "col-general-chemistry-ii": "ap-chemistry",
    "col-university-physics-i-mechanics": "ap-physics-1",
    "col-calculus-i": "ap-calculus-ab",
    "col-introductory-biology-i": "ap-biology",
  };

  for (const c of list) {
    if (c.id === "ap-music-theory") c.subject = "Music";
    if (c.id === "ap-environmental-science") c.subject = "Environmental Science";
    c.category = (window.CATEGORIES.find((k) => k.subjects.includes(c.subject)) || window.CATEGORIES[4]).name;
    c.aliases = ALIASES[c.id] || "";
  }

  window.CATALOG = list;
  window.COURSE_CONTENT = window.COURSE_CONTENT || {};
})();
