/*
 * Curated college courses: the core of each major, with standard university syllabi.
 * Same format as outlines-ap.js. "@course-id/unitIndex" links a unit to interactive 3D lessons.
 */
(function () {
  const O = (window.OUTLINE_SRC = window.OUTLINE_SRC || {});
  const C = (title) => "col-" + title.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const add = (title, units, related) => { O[C(title)] = { units, related }; };

  // ---------- Mathematics ----------
  add("Calculus II", [
    "Integration Techniques >> Methods: Integration by parts; Trigonometric integrals; Trigonometric substitution; Partial fractions; Strategy for integration | Beyond: Numerical integration (trapezoid, Simpson's rule); Improper integrals @ap-calculus-ab/5",
    "Applications of Integration >> Geometry: Area between curves; Volumes by disks, washers and shells; Arc length; Surface area of revolution @ap-calculus-ab/7 | Physics: Work; Hydrostatic force; Center of mass; Probability densities",
    "Differential Equations >> Models: Separable equations; Exponential growth and decay; Logistic equation; Slope fields and Euler's method; Predator-prey systems @ap-calculus-ab/6",
    "Parametric & Polar Curves >> Parametric: Curves defined by parametric equations; Tangents and areas; Arc length | Polar: Polar coordinates; Areas and lengths in polar; Conic sections",
    "Sequences & Series >> Convergence: Sequences; Series; Integral test; Comparison tests; Alternating series; Absolute convergence; Ratio and root tests | Power Series: Power series; Representing functions; Taylor and Maclaurin series; Taylor's inequality; Binomial series; Applications of Taylor polynomials",
  ], ["ap-calculus-ab"]);
  add("Calculus III (Multivariable)", [
    "Vectors & 3D Geometry >> Vectors: 3D coordinate systems; Vectors; Dot product; Cross product | Geometry: Lines and planes; Cylinders and quadric surfaces",
    "Vector Functions >> Curves: Vector functions and space curves; Derivatives and integrals; Arc length and curvature; Motion in space: velocity and acceleration",
    "Partial Derivatives >> Basics: Functions of several variables; Limits and continuity; Partial derivatives; Tangent planes and linear approximation | Tools: Chain rule; Directional derivatives and the gradient; Maximum and minimum values; Lagrange multipliers",
    "Multiple Integrals >> Double Integrals: Over rectangles; Over general regions; In polar coordinates; Applications (mass, center of mass) | Triple Integrals: Triple integrals; Cylindrical coordinates; Spherical coordinates; Change of variables and the Jacobian",
    "Vector Calculus >> Fields & Lines: Vector fields; Line integrals; Fundamental theorem for line integrals; Green's theorem | Surfaces: Curl and divergence; Parametric surfaces; Surface integrals; Stokes' theorem; Divergence theorem",
  ], ["ap-calculus-ab"]);
  add("Linear Algebra", [
    "Linear Systems >> Equations: Systems of linear equations; Row reduction and echelon forms; Vector equations; The matrix equation Ax = b; Solution sets | Linearity: Linear independence; Linear transformations; The matrix of a linear transformation",
    "Matrix Algebra >> Operations: Matrix operations; The inverse of a matrix; Characterizations of invertible matrices; Partitioned matrices; LU factorization",
    "Determinants >> Determinants: Cofactor expansion; Properties of determinants; Cramer's rule, volume and linear transformations",
    "Vector Spaces >> Spaces: Vector spaces and subspaces; Null spaces, column spaces and linear transformations; Bases; Coordinate systems; Dimension; Rank; Change of basis",
    "Eigenvalues & Eigenvectors >> Eigen: Eigenvectors and eigenvalues; The characteristic equation; Diagonalization; Eigenvectors and linear transformations; Complex eigenvalues; Discrete dynamical systems",
    "Orthogonality & Least Squares >> Geometry: Inner product, length and orthogonality; Orthogonal sets; Orthogonal projections; Gram-Schmidt process; Least-squares problems | Symmetric Matrices: Diagonalization of symmetric matrices; Quadratic forms; Singular value decomposition",
  ]);
  add("Differential Equations", [
    "First-Order Equations >> Methods: Direction fields; Separable equations; Linear equations and integrating factors; Exact equations; Substitutions | Models: Population dynamics; Mixing problems; Newton's law of cooling; Existence and uniqueness @ap-calculus-ab/6",
    "Second-Order Linear Equations >> Homogeneous: Constant coefficients; Characteristic equation (real, complex, repeated roots); The Wronskian | Nonhomogeneous: Undetermined coefficients; Variation of parameters | Applications: Mechanical vibrations; Resonance; RLC circuits @ap-physics-1/6",
    "Laplace Transforms >> Transforms: Definition of the Laplace transform; Inverse transforms; Solving initial value problems; Step functions; Impulse functions and the delta function; Convolution",
    "Systems of Equations >> Linear Systems: Matrices and eigenvalues; Homogeneous linear systems; Phase portraits; Complex and repeated eigenvalues | Nonlinear: Autonomous systems and stability; Predator-prey and competing species; Linearization near equilibria",
    "Series Solutions & Fourier Series >> Series: Power series solutions; Ordinary and singular points | Fourier: Fourier series; Even and odd functions; Heat equation; Wave equation; Separation of variables",
  ], ["ap-calculus-ab"]);
  add("Discrete Mathematics", [
    "Logic & Proofs >> Logic: Propositional logic; Logical equivalences; Predicates and quantifiers; Rules of inference | Proofs: Direct proof; Proof by contradiction; Proof by contrapositive; Proof strategy",
    "Sets, Functions & Relations >> Structures: Sets and set operations; Functions; Sequences and summations; Cardinality | Relations: Properties of relations; Equivalence relations; Partial orders",
    "Number Theory >> Integers: Divisibility and modular arithmetic; Primes and greatest common divisors; Euclidean algorithm; Solving congruences; Applications to cryptography (RSA)",
    "Induction & Recursion >> Induction: Mathematical induction; Strong induction; Recursive definitions; Structural induction; Recursive algorithms",
    "Counting & Probability >> Counting: The basics of counting; Pigeonhole principle; Permutations and combinations; Binomial coefficients; Inclusion-exclusion | Probability: Discrete probability; Bayes' theorem; Expected value; Recurrence relations",
    "Graphs & Trees >> Graphs: Graph terminology; Representing graphs; Connectivity; Euler and Hamilton paths; Shortest path problems; Planar graphs; Graph coloring | Trees: Trees; Tree traversal; Spanning trees; Minimum spanning trees",
  ]);
  add("Probability Theory", [
    "Foundations >> Axioms: Sample spaces and events; Axioms of probability; Counting methods | Conditioning: Conditional probability; Bayes' formula; Independence",
    "Discrete Random Variables >> Distributions: Random variables; Expected value and variance; Bernoulli and binomial; Poisson; Geometric and negative binomial; Hypergeometric",
    "Continuous Random Variables >> Distributions: Densities; Uniform; Normal; Exponential; Gamma; Distribution of a function of a random variable",
    "Jointly Distributed Random Variables >> Joint: Joint distributions; Independent random variables; Sums of independent random variables; Conditional distributions; Covariance and correlation",
    "Expectation & Limit Theorems >> Expectation: Properties of expectation; Conditional expectation; Moment generating functions | Limits: Markov and Chebyshev inequalities; Weak and strong laws of large numbers; Central limit theorem",
  ]);
  add("Real Analysis", [
    "The Real Numbers >> Foundations: Ordered fields; The completeness axiom; Supremum and infimum; Archimedean property; Countable and uncountable sets",
    "Sequences & Series >> Sequences: Limits of sequences; Monotone convergence theorem; Bolzano-Weierstrass theorem; Cauchy sequences | Series: Convergence tests; Absolute and conditional convergence; Rearrangements",
    "Topology of ℝ >> Sets: Open and closed sets; Compact sets; Heine-Borel theorem; Connected sets",
    "Continuity >> Functions: Limits of functions; Continuous functions; Uniform continuity; Extreme and intermediate value theorems",
    "Differentiation & Integration >> Derivatives: Differentiability; Mean value theorem; Taylor's theorem | Integrals: The Riemann integral; Integrability criteria; Fundamental theorem of calculus @ap-calculus-ab/5",
    "Sequences of Functions >> Convergence: Pointwise and uniform convergence; Uniform convergence and continuity, integration, differentiation; Power series; Weierstrass approximation theorem",
  ]);

  // ---------- Statistics ----------
  add("Introduction to Statistics", [
    "Describing Data >> Data: Types of data; Graphs; Measures of center and spread; Boxplots and outliers | Relationships: Scatterplots; Correlation; Least-squares regression",
    "Producing Data >> Design: Sampling methods; Bias; Observational studies vs. experiments; Randomized experiments",
    "Probability >> Rules: Probability rules; Conditional probability; Random variables | Distributions: Binomial distribution; Normal distribution; Sampling distributions; Central limit theorem",
    "Inference >> Estimation: Confidence intervals for proportions and means | Testing: Hypothesis tests; p-values; Type I and II errors; Power",
    "Comparing Groups >> Methods: Two-sample t-tests; Paired t-tests; Chi-square tests; One-way ANOVA; Inference for regression",
  ]);
  add("Mathematical Statistics", [
    "Estimation >> Point Estimators: Method of moments; Maximum likelihood; Bias, variance and MSE; Sufficiency; Cramér-Rao bound",
    "Interval Estimation >> Intervals: Pivotal quantities; Confidence intervals; Bootstrap intervals",
    "Hypothesis Testing >> Tests: Neyman-Pearson lemma; Likelihood ratio tests; Uniformly most powerful tests; p-values",
    "Linear Models >> Regression: Least squares; Gauss-Markov theorem; Inference for regression coefficients; ANOVA",
    "Bayesian Inference >> Bayes: Prior and posterior distributions; Conjugate priors; Credible intervals; Bayesian vs. frequentist reasoning",
  ]);

  // ---------- Chemistry ----------
  add("Organic Chemistry I", [
    "Structure & Bonding >> Bonding: Lewis structures and formal charge; Hybridization and molecular geometry; Resonance; Molecular orbitals @ap-chemistry/1 | Intermolecular Forces: Polarity; Physical properties of organic compounds @ap-chemistry/2",
    "Acids & Bases >> Organic Acids: Brønsted-Lowry and Lewis acids; pKa and acid strength; Factors affecting acidity (ARIO) @ap-chemistry/7",
    "Alkanes & Conformations >> Alkanes: Nomenclature; Newman projections; Conformations of ethane and butane; Cyclohexane chair conformations; Ring strain",
    "Stereochemistry >> Chirality: Chirality centers; R/S configuration; Enantiomers and diastereomers; Meso compounds; Optical activity; Fischer projections",
    "Reactions & Mechanisms >> Fundamentals: Curved-arrow notation; Energy diagrams; Thermodynamics vs. kinetics @ap-chemistry/4 | Substitution & Elimination: SN2; SN1; Carbocation stability and rearrangements; E2; E1; Choosing SN1/SN2/E1/E2",
    "Alkenes & Alkynes >> Alkenes: Nomenclature and stability; Electrophilic addition (HX, H₂O, X₂); Markovnikov's rule; Hydroboration-oxidation; Hydrogenation; Ozonolysis; Epoxidation | Alkynes: Reactions of alkynes; Acetylide alkylation; Multistep synthesis",
    "Alcohols & Radicals >> Alcohols: Preparation and reactions of alcohols; Oxidation | Radicals: Radical halogenation; Selectivity",
    "Spectroscopy >> Methods: Infrared spectroscopy; Mass spectrometry; ¹H NMR; ¹³C NMR; Structure determination @ap-chemistry/2",
  ], ["ap-chemistry"]);
  add("Organic Chemistry II", [
    "Conjugated Systems & Aromaticity >> Conjugation: Conjugated dienes; Diels-Alder reaction; UV-Vis spectroscopy | Aromaticity: Benzene; Hückel's rule; Aromatic ions and heterocycles",
    "Aromatic Substitution >> EAS: Halogenation, nitration, sulfonation; Friedel-Crafts alkylation and acylation; Activating and deactivating groups; Ortho/para and meta directors | NAS: Nucleophilic aromatic substitution",
    "Aldehydes & Ketones >> Carbonyls: Nucleophilic addition; Hydrates and acetals; Imines and enamines; Wittig reaction; Grignard reagents",
    "Carboxylic Acids & Derivatives >> Acyl Chemistry: Acid chlorides, anhydrides, esters, amides; Nucleophilic acyl substitution; Hydrolysis; Reduction",
    "Enols & Enolates >> Alpha Carbon: Keto-enol tautomerism; Alpha halogenation; Aldol reaction; Claisen condensation; Michael addition; Robinson annulation",
    "Amines & Biomolecules >> Amines: Basicity; Synthesis; Reactions of amines | Biomolecules: Carbohydrates; Amino acids and peptides; Lipids @ap-biology/0",
  ], ["ap-chemistry", "ap-biology"]);
  add("Biochemistry", [
    "Biomolecules >> Building Blocks: Water and pH; Amino acids; Carbohydrates; Lipids; Nucleotides @ap-biology/0",
    "Protein Structure & Function >> Structure: Primary to quaternary structure; Protein folding; Myoglobin and hemoglobin; Allostery @ap-biology/0",
    "Enzymes >> Kinetics: Enzyme catalysis; Michaelis-Menten kinetics; Lineweaver-Burk plots; Inhibition (competitive, uncompetitive, noncompetitive); Regulation @ap-biology/2",
    "Membranes & Signaling >> Membranes: Lipid bilayers; Membrane transport @ap-biology/1 | Signaling: Receptors; Second messengers; Kinase cascades @ap-biology/3",
    "Metabolism >> Catabolism: Glycolysis; Pyruvate dehydrogenase; Citric acid cycle; Oxidative phosphorylation; Fatty acid oxidation @ap-biology/2 | Anabolism & Regulation: Gluconeogenesis; Glycogen metabolism; Pentose phosphate pathway; Fatty acid synthesis; Integration of metabolism",
    "Information Flow >> Nucleic Acids: DNA replication and repair; Transcription; Translation; Regulation of gene expression @ap-biology/5",
  ], ["ap-biology", "ap-chemistry"]);
  add("Physical Chemistry", [
    "Thermodynamics >> Laws: Gases and equations of state; First law; Enthalpy; Second law and entropy; Third law; Gibbs and Helmholtz energies @ap-chemistry/8 | Equilibrium: Chemical potential; Phase diagrams; Chemical equilibrium @ap-chemistry/6",
    "Kinetics >> Rates: Rate laws; Integrated rate laws; Arrhenius equation; Reaction mechanisms; Transition state theory; Catalysis @ap-chemistry/4",
    "Quantum Mechanics >> Foundations: Schrödinger equation; Particle in a box; Harmonic oscillator; Rigid rotor | Atoms & Molecules: Hydrogen atom; Multi-electron atoms; Molecular orbital theory @ap-chemistry/0",
    "Spectroscopy >> Methods: Rotational; Vibrational; Electronic; NMR spectroscopy",
    "Statistical Mechanics >> Ensembles: Boltzmann distribution; Partition functions; Connecting microscopic and macroscopic properties",
  ], ["ap-chemistry"]);
  add("Analytical Chemistry", [
    "Measurement & Statistics >> Data: Errors and uncertainty; Statistics in chemical analysis; Calibration methods; Quality assurance",
    "Equilibrium-Based Methods >> Titrations: Activity and systematic treatment of equilibrium; Acid-base titrations; Complexometric (EDTA) titrations; Redox titrations @ap-chemistry/7",
    "Electrochemistry >> Methods: Electrode potentials; Potentiometry and ion-selective electrodes; Electrogravimetry and coulometry @ap-chemistry/8",
    "Spectroscopy >> Methods: Beer's law; UV-Vis spectrophotometry; Atomic absorption and emission; Fluorescence @ap-chemistry/2",
    "Separations >> Chromatography: Principles of chromatography; Gas chromatography; HPLC; Mass spectrometry; Electrophoresis",
  ], ["ap-chemistry"]);

  // ---------- Biology ----------
  add("Introductory Biology II", [
    "Evolution >> Mechanisms: Darwin and natural selection; Population genetics; Speciation; Phylogenetics @ap-biology/6",
    "Diversity of Life >> Microbes & Plants: Prokaryotes; Protists; Plant diversity; Fungi | Animals: Invertebrates; Vertebrates",
    "Plant Biology >> Form & Function: Plant structure and growth; Transport in plants; Plant nutrition; Plant reproduction; Plant responses to signals",
    "Animal Physiology >> Systems: Nutrition and digestion; Circulation and gas exchange; Immune system; Osmoregulation and excretion; Hormones; Nervous system; Muscles",
    "Ecology >> Systems: Population ecology; Community ecology; Ecosystems and energy flow; Conservation biology @ap-biology/7",
  ], ["ap-biology"]);
  add("Cell & Molecular Biology", [
    "Cell Chemistry & Structure >> Molecules: Macromolecules; Protein structure and function @ap-biology/0 | Cells: Cell organelles; Endomembrane system; Cytoskeleton @ap-biology/1",
    "Membranes & Transport >> Membranes: Lipid bilayers; Membrane proteins; Passive and active transport; Vesicular transport @ap-biology/1",
    "Energy >> Metabolism: Enzymes; Cellular respiration; Photosynthesis; Mitochondria and chloroplasts @ap-biology/2",
    "Genome Function >> DNA: DNA structure; Replication and repair; Chromatin @ap-biology/5 | Expression: Transcription; RNA processing; Translation; Gene regulation; Epigenetics",
    "Cell Signaling & Division >> Signaling: Receptors and pathways @ap-biology/3 | Cycle: Cell cycle control; Mitosis; Apoptosis; Cancer biology",
    "Molecular Techniques >> Methods: PCR; Gel electrophoresis; Cloning; CRISPR-Cas9; Sequencing; Microscopy",
  ], ["ap-biology"]);
  add("Genetics", [
    "Mendelian Genetics >> Inheritance: Monohybrid and dihybrid crosses; Probability and chi-square; Pedigrees; Extensions (dominance, multiple alleles, epistasis) @ap-biology/4",
    "Chromosomes >> Mechanics: Mitosis and meiosis; Chromosomal theory; Sex linkage; Nondisjunction and aneuploidy @ap-biology/3",
    "Linkage & Mapping >> Mapping: Linkage and recombination; Genetic maps; Three-point crosses @ap-biology/4",
    "Molecular Genetics >> Genes: DNA structure and replication; Transcription and translation; Mutation and repair; Gene regulation in prokaryotes and eukaryotes @ap-biology/5",
    "Genomics & Biotechnology >> Tools: Recombinant DNA; Genome sequencing; GWAS; Gene therapy",
    "Population & Quantitative Genetics >> Populations: Hardy-Weinberg; Genetic drift; Selection; Heritability @ap-biology/6",
  ], ["ap-biology"]);
  add("Microbiology", [
    "Microbial Cells >> Structure: Prokaryotic cell structure; Cell walls (Gram-positive and negative); Flagella and motility @ap-biology/1",
    "Growth & Metabolism >> Growth: Bacterial growth curves; Culturing; Control of microbial growth | Metabolism: Fermentation; Respiration; Diverse metabolisms",
    "Microbial Genetics >> Genes: Bacterial genetics; Horizontal gene transfer; Plasmids; Operons @ap-biology/5",
    "Viruses >> Viruses: Viral structure; Replication cycles; Bacteriophages; Retroviruses",
    "Host-Microbe Interactions >> Disease: Pathogenesis; Innate and adaptive immunity; Vaccines; Antibiotics and resistance @ap-biology/6 | Ecology: Microbiome; Microbial ecology",
  ], ["ap-biology"]);
  add("Human Anatomy & Physiology", [
    "Foundations >> Organization: Levels of organization; Homeostasis and feedback @ap-biology/3 | Cells & Tissues: Cell physiology; Tissue types",
    "Support & Movement >> Systems: Integumentary system; Skeletal system; Joints; Muscular system and contraction",
    "Control Systems >> Nervous: Neurons and action potentials; Central nervous system; Peripheral and autonomic nervous system; Special senses | Endocrine: Hormones and glands @ap-biology/3",
    "Transport & Defense >> Systems: Blood; Heart; Blood vessels; Lymphatic and immune systems",
    "Exchange & Processing >> Systems: Respiratory system; Digestive system; Metabolism and nutrition @ap-biology/2; Urinary system; Fluid and electrolyte balance",
    "Reproduction & Development >> Systems: Reproductive systems; Pregnancy and development; Heredity @ap-biology/4",
  ], ["ap-biology"]);
  add("Ecology & Evolution", [
    "Evolutionary Mechanisms >> Evolution: Natural selection; Genetic drift; Gene flow; Hardy-Weinberg equilibrium @ap-biology/6 | Macroevolution: Speciation; Phylogenetics; Extinction",
    "Behavioral Ecology >> Behavior: Foraging; Mating systems; Kin selection and altruism",
    "Population Ecology >> Populations: Exponential and logistic growth; Life tables; Demography @ap-biology/7",
    "Community Ecology >> Interactions: Competition; Predation; Mutualism; Succession; Biodiversity @ap-biology/7",
    "Ecosystems >> Function: Energy flow; Nutrient cycling; Biomes; Global change and conservation",
  ], ["ap-biology", "ap-environmental-science"]);
  add("Neuroscience", [
    "Cellular Neuroscience >> Neurons: Neuron structure; Resting membrane potential; Action potentials; Synaptic transmission; Neurotransmitters @ap-biology/3",
    "Sensory Systems >> Senses: Vision; Audition; Somatosensation; Chemical senses",
    "Motor Systems >> Movement: Spinal motor control; Motor cortex; Basal ganglia; Cerebellum",
    "Brain Development & Plasticity >> Change: Neural development; Synaptic plasticity; Learning and memory (LTP)",
    "Cognitive & Behavioral Neuroscience >> Systems: Emotion; Sleep and rhythms; Language; Neurological and psychiatric disorders",
  ], ["ap-biology", "ap-psychology"]);

  // ---------- Physics ----------
  add("University Physics II (E&M)", [
    "Electrostatics >> Fields: Electric charge and Coulomb's law; Electric fields; Gauss's law | Potential: Electric potential; Capacitance and dielectrics",
    "Circuits >> Current: Current and resistance; DC circuits; Kirchhoff's rules; RC circuits",
    "Magnetism >> Fields: Magnetic fields and forces; Sources of magnetic fields; Ampère's law",
    "Induction >> Faraday: Faraday's and Lenz's laws; Inductance; AC circuits",
    "Electromagnetic Waves & Optics >> Waves: Maxwell's equations; Electromagnetic waves | Optics: Reflection and refraction; Lenses and mirrors; Interference and diffraction",
  ], ["ap-physics-2"]);
  add("Modern Physics", [
    "Relativity >> Special Relativity: Postulates; Time dilation and length contraction; Lorentz transformations; Relativistic momentum and energy",
    "Quantum Origins >> Light & Matter: Blackbody radiation; Photoelectric effect; Compton scattering; de Broglie waves; Bohr model @ap-chemistry/0",
    "Quantum Mechanics >> Wave Mechanics: Schrödinger equation; Particle in a box; Tunneling; Harmonic oscillator; Hydrogen atom",
    "Atoms, Molecules & Solids >> Structure: Multi-electron atoms and spin; Molecular bonding; Band theory; Semiconductors",
    "Nuclear & Particle Physics >> Nuclei: Nuclear structure; Radioactivity; Fission and fusion | Particles: The Standard Model",
  ], ["ap-chemistry"]);
  add("Quantum Mechanics", [
    "Wave Function >> Basics: The Schrödinger equation; Statistical interpretation; Normalization; Momentum; Uncertainty principle",
    "Time-Independent Schrödinger Equation >> Solutions: Stationary states; Infinite square well; Harmonic oscillator (ladder operators); Free particle; Delta-function and finite wells",
    "Formalism >> Math: Hilbert space; Observables and Hermitian operators; Eigenfunctions; Dirac notation; Generalized uncertainty principle",
    "Quantum Mechanics in 3D >> Atoms: Spherical coordinates; Hydrogen atom; Angular momentum; Spin @ap-chemistry/0",
    "Identical Particles & Approximations >> Methods: Fermions and bosons; Perturbation theory; Variational principle; WKB approximation",
  ]);

  // ---------- Computer Science ----------
  add("Introduction to Programming", [
    "Programming Basics >> Foundations: What programs are; Variables, types and expressions; Input and output; Debugging",
    "Control Flow >> Logic: Booleans and conditionals; Loops (while, for); Nested loops",
    "Functions >> Abstraction: Defining functions; Parameters and return values; Scope; Recursion basics",
    "Data Structures >> Collections: Strings; Lists and arrays; Dictionaries and sets; Files",
    "Object-Oriented Programming >> Objects: Classes and objects; Methods and attributes; Inheritance; Encapsulation",
    "Problem Solving >> Algorithms: Searching and sorting; Testing; Program design; Intro to complexity",
  ], ["ap-csa"]);
  add("Data Structures", [
    "Analysis >> Complexity: Big-O, Ω and Θ notation; Analyzing loops and recursion; Amortized analysis",
    "Linear Structures >> Lists: Arrays and dynamic arrays; Linked lists (singly, doubly); Stacks; Queues and deques",
    "Trees >> Trees: Binary trees and traversals; Binary search trees; Balanced trees (AVL, red-black); Heaps and priority queues; Tries",
    "Hashing >> Hash Tables: Hash functions; Collision resolution (chaining, open addressing); Load factor and resizing",
    "Graphs >> Graphs: Representations (adjacency list/matrix); BFS and DFS; Topological sort",
    "Sorting >> Algorithms: Insertion, selection and bubble sort; Merge sort; Quicksort; Heapsort; Lower bounds for comparison sorting",
  ]);
  add("Algorithms", [
    "Foundations >> Analysis: Asymptotic notation; Recurrences and the Master theorem; Correctness proofs and loop invariants",
    "Divide & Conquer >> Methods: Merge sort and quicksort; Karatsuba multiplication; Closest pair; Selection in linear time",
    "Greedy Algorithms >> Greedy: Interval scheduling; Huffman coding; Minimum spanning trees (Kruskal, Prim); Exchange arguments",
    "Dynamic Programming >> DP: Memoization vs. tabulation; Knapsack; Longest common subsequence; Edit distance; Matrix chain multiplication",
    "Graph Algorithms >> Paths & Flows: Dijkstra; Bellman-Ford; Floyd-Warshall; Network flow (Ford-Fulkerson); Bipartite matching",
    "Complexity >> Hardness: P, NP and NP-completeness; Reductions; Approximation algorithms; Randomized algorithms",
  ]);
  add("Computer Organization & Architecture", [
    "Data Representation >> Bits: Binary and hexadecimal; Two's complement; Floating point (IEEE 754); Characters and encoding",
    "Digital Logic >> Circuits: Logic gates; Combinational circuits; Sequential circuits and flip-flops; ALU design",
    "Instruction Set Architecture >> ISA: Instructions and addressing modes; Assembly language (RISC-V/MIPS); Procedures and the stack",
    "Processor Design >> Datapath: Single-cycle datapath; Pipelining; Hazards and forwarding; Branch prediction",
    "Memory Hierarchy >> Memory: Caches (direct-mapped, associative); Virtual memory and TLBs; Performance",
    "Parallelism >> Parallel: Multicore processors; GPUs and SIMD; I/O and buses",
  ]);
  add("Operating Systems", [
    "OS Structure >> Basics: Role of the OS; System calls; Kernel and user mode",
    "Processes & Threads >> Execution: Processes; Threads; CPU scheduling algorithms; Context switching",
    "Synchronization >> Concurrency: Race conditions; Locks and mutexes; Semaphores; Condition variables and monitors; Deadlock",
    "Memory Management >> Memory: Address spaces; Paging; Segmentation; Virtual memory; Page replacement algorithms",
    "Storage & File Systems >> Storage: Disks and SSDs; File system implementation; Journaling; RAID",
    "Security & Virtualization >> Protection: Access control; Isolation; Virtual machines and containers",
  ]);
  add("Database Systems", [
    "Relational Model >> Foundations: Relational model; Keys and constraints; Relational algebra",
    "SQL >> Queries: SELECT, JOIN, GROUP BY; Subqueries; Views; Indexes; Transactions in SQL",
    "Database Design >> Modeling: Entity-relationship modeling; Functional dependencies; Normalization (1NF–BCNF)",
    "Storage & Indexing >> Internals: File organization; B+ trees; Hash indexes",
    "Query Processing >> Optimization: Query execution; Join algorithms; Cost-based optimization",
    "Transactions >> ACID: Concurrency control; Locking and two-phase locking; Recovery and logging | Beyond: NoSQL and distributed databases",
  ]);
  add("Computer Networks", [
    "Network Fundamentals >> Overview: The Internet; Packet switching; Delay, loss and throughput; Protocol layers (OSI and TCP/IP)",
    "Application Layer >> Protocols: HTTP; DNS; Email (SMTP); Peer-to-peer; Sockets",
    "Transport Layer >> Transport: UDP; Reliable data transfer; TCP; Flow control; Congestion control",
    "Network Layer >> Routing: IP addressing and subnetting; IPv6; Routing algorithms (link state, distance vector); OSPF and BGP; NAT",
    "Link Layer >> Links: Error detection; Multiple access protocols; Ethernet; Switches; ARP; Wireless and mobile networks",
    "Network Security >> Security: Cryptography basics; TLS; Firewalls",
  ]);
  add("Artificial Intelligence", [
    "Intelligent Agents >> Agents: Agents and environments; Rationality",
    "Search >> Methods: Uninformed search (BFS, DFS); Informed search (A*); Heuristics; Local search; Adversarial search (minimax, alpha-beta); Constraint satisfaction",
    "Knowledge & Reasoning >> Logic: Propositional and first-order logic; Inference; Planning",
    "Uncertainty >> Probability: Bayesian networks; Hidden Markov models; Decision theory",
    "Learning >> ML: Supervised learning; Neural networks; Reinforcement learning",
    "AI & Society >> Ethics: Fairness; Safety; Natural language processing; Computer vision",
  ]);
  add("Machine Learning", [
    "Foundations >> Math: Linear algebra and probability review; Optimization and gradient descent",
    "Supervised Learning >> Regression: Linear regression; Regularization (ridge, lasso); Bias-variance tradeoff | Classification: Logistic regression; k-nearest neighbors; Decision trees; Support vector machines",
    "Ensembles >> Methods: Bagging; Random forests; Boosting",
    "Unsupervised Learning >> Methods: k-means clustering; Hierarchical clustering; Principal component analysis; Gaussian mixture models",
    "Neural Networks >> Deep Learning: Perceptrons; Backpropagation; Convolutional neural networks; Recurrent networks and transformers",
    "Practice >> Evaluation: Train/validation/test; Cross-validation; Metrics; Overfitting; Fairness and ethics",
  ]);
  add("Software Engineering", [
    "Process >> Lifecycle: Software development lifecycles; Agile and Scrum; Requirements engineering",
    "Design >> Architecture: Modularity; Design patterns; UML; Software architecture",
    "Implementation >> Code: Version control (Git); Code review; Refactoring; Clean code",
    "Testing >> Quality: Unit testing; Integration testing; Test-driven development; Continuous integration",
    "Maintenance >> Operations: Deployment; Documentation; Technical debt; Team projects",
  ]);

  // ---------- Cybersecurity ----------
  add("Introduction to Cybersecurity", [
    "Security Foundations >> Principles: CIA triad (confidentiality, integrity, availability); Threats, vulnerabilities and risk; Security controls; Defense in depth",
    "Threat Landscape >> Attacks: Malware types (viruses, worms, ransomware); Social engineering and phishing; Insider threats; Advanced persistent threats",
    "Identity & Access >> Authentication: Passwords and hashing; Multi-factor authentication; Authorization models (RBAC, least privilege)",
    "Network & System Security >> Defenses: Firewalls; Network segmentation; Secure configuration; Patch management; Endpoint protection",
    "Cryptography Basics >> Crypto: Symmetric and asymmetric encryption; Hashing; Digital signatures; Certificates and PKI",
    "Governance & Ethics >> Policy: Security policies; Compliance (NIST, ISO 27001); Privacy laws; Ethics and responsible disclosure; Careers in cybersecurity",
  ]);
  add("Network Security", [
    "Network Foundations >> Review: TCP/IP model; Common protocols and ports; Packet analysis with Wireshark",
    "Network Attacks >> Attacks: Reconnaissance and scanning; Spoofing and man-in-the-middle; Denial of service; DNS attacks; Wireless attacks",
    "Perimeter Defense >> Controls: Firewalls (stateful, next-gen); Intrusion detection and prevention systems; Proxies; DMZ design",
    "Secure Protocols >> Protocols: TLS/SSL; IPsec and VPNs; SSH; Secure DNS (DNSSEC); Wi-Fi security (WPA3)",
    "Monitoring & Zero Trust >> Operations: Logging and SIEM; Network traffic analysis; Zero-trust architecture; Cloud network security",
  ]);
  add("Cryptography", [
    "Classical Ciphers >> History: Caesar and substitution ciphers; Vigenère; Frequency analysis; One-time pad and perfect secrecy",
    "Symmetric Cryptography >> Ciphers: Block ciphers (AES); Modes of operation; Stream ciphers; Message authentication codes",
    "Hash Functions >> Hashing: Properties of cryptographic hashes; SHA family; Birthday attacks; Password hashing and salting",
    "Number Theory for Crypto >> Math: Modular arithmetic; Euler's theorem; Discrete logarithms; Primality testing",
    "Public-Key Cryptography >> Asymmetric: Diffie-Hellman key exchange; RSA; Elliptic-curve cryptography; Digital signatures",
    "Protocols & the Future >> Applications: TLS handshake; Zero-knowledge proofs; Post-quantum cryptography",
  ]);
  add("Ethical Hacking & Penetration Testing", [
    "Methodology & Ethics >> Rules: Legal and ethical boundaries; Scoping and rules of engagement; Penetration testing phases",
    "Reconnaissance >> Information Gathering: Passive OSINT; Active scanning (Nmap); Enumeration of services",
    "Vulnerability Analysis >> Assessment: Vulnerability scanners; CVEs and CVSS scoring; Prioritizing risk",
    "Exploitation >> Systems: Common exploitation techniques in lab environments; Password attacks and defenses; Privilege escalation concepts | Web: OWASP Top 10; SQL injection; Cross-site scripting; Authentication flaws",
    "Post-Exploitation & Reporting >> Reporting: Documenting findings; Remediation recommendations; Retesting; Communicating risk to stakeholders",
  ]);
  add("Digital Forensics", [
    "Forensic Foundations >> Process: Forensic methodology; Chain of custody; Legal considerations and admissibility",
    "Evidence Acquisition >> Imaging: Disk imaging; Write blockers; Hashing for integrity; Volatile memory capture",
    "File Systems >> Analysis: NTFS, FAT and ext file systems; Deleted file recovery; File carving; Timestamps and timelines",
    "OS & Application Artifacts >> Artifacts: Windows registry; Logs; Browser history; Email forensics",
    "Network & Mobile Forensics >> Sources: Packet capture analysis; Mobile device forensics; Cloud forensics",
    "Incident Investigation >> Reporting: Malware analysis basics; Writing forensic reports; Expert testimony",
  ]);
  add("Security Operations & Incident Response", [
    "Security Operations Center >> SOC: SOC roles and workflows; Threat intelligence; MITRE ATT&CK framework",
    "Detection >> Monitoring: Log management; SIEM rules and alerting; Endpoint detection and response; Threat hunting",
    "Incident Response >> Lifecycle: Preparation; Detection and analysis; Containment, eradication and recovery; Post-incident lessons learned (NIST 800-61)",
    "Resilience >> Continuity: Backups and disaster recovery; Business continuity planning; Tabletop exercises",
  ]);

  // ---------- Engineering ----------
  add("Engineering Statics", [
    "Force Vectors >> Vectors: Scalars and vectors; Vector addition; Cartesian vectors; Position vectors; Dot product",
    "Equilibrium of a Particle >> Particles: Free-body diagrams; Coplanar force systems; 3D force systems @ap-physics-1/1",
    "Force System Resultants >> Moments: Moment of a force (scalar and vector); Principle of moments; Moment of a couple; Equivalent systems @ap-physics-1/4",
    "Equilibrium of a Rigid Body >> Rigid Bodies: Support reactions; 2D and 3D equilibrium; Two- and three-force members @ap-physics-1/4",
    "Structural Analysis >> Structures: Trusses (method of joints, method of sections); Frames and machines",
    "Internal Forces & Friction >> Beams: Internal loadings; Shear and moment diagrams | Friction: Dry friction; Wedges; Belt friction",
    "Center of Gravity & Moments of Inertia >> Geometry: Centroids; Composite bodies; Area moments of inertia; Parallel-axis theorem",
  ], ["ap-physics-1"]);
  add("Engineering Dynamics", [
    "Kinematics of a Particle >> Motion: Rectilinear motion; Curvilinear motion; Normal and tangential components; Relative motion @ap-physics-1/0",
    "Kinetics of a Particle >> Methods: Force and acceleration; Work and energy; Impulse and momentum; Impacts @ap-physics-1/3",
    "Planar Kinematics of Rigid Bodies >> Rotation: Rotation about a fixed axis; General plane motion; Instantaneous center; Relative motion analysis @ap-physics-1/4",
    "Planar Kinetics of Rigid Bodies >> Methods: Force and acceleration; Work and energy; Impulse and momentum @ap-physics-1/5",
    "Vibrations >> Oscillations: Undamped free vibration; Energy methods; Forced and damped vibration @ap-physics-1/6",
  ], ["ap-physics-1"]);
  add("Circuit Analysis", [
    "Basic Concepts >> Elements: Charge, current, voltage, power; Ohm's law; Kirchhoff's laws; Series and parallel resistors",
    "Analysis Methods >> Techniques: Nodal analysis; Mesh analysis; Superposition; Source transformation; Thévenin and Norton equivalents; Maximum power transfer",
    "Operational Amplifiers >> Op-Amps: Ideal op-amp; Inverting and noninverting amplifiers; Summing and difference amplifiers",
    "Energy Storage Elements >> Transients: Capacitors and inductors; First-order RC and RL circuits; Second-order RLC circuits",
    "AC Circuits >> Sinusoidal Steady State: Phasors; Impedance; AC power; Frequency response and filters",
  ]);
  add("Digital Logic Design", [
    "Number Systems >> Representation: Binary, octal, hex; Signed numbers; Codes",
    "Boolean Algebra >> Logic: Boolean algebra; Logic gates; Karnaugh maps; Minimization",
    "Combinational Logic >> Circuits: Adders; Multiplexers; Decoders; Encoders; Comparators",
    "Sequential Logic >> Memory: Latches and flip-flops; Registers; Counters; Finite state machines",
    "Design & Implementation >> Hardware: Hardware description languages (Verilog/VHDL); FPGAs; Timing analysis",
  ]);
  add("Engineering Thermodynamics", [
    "Properties & Energy >> Basics: Systems and properties; Energy transfer by heat and work; Properties of pure substances; Ideal gas model @ap-chemistry/2",
    "First Law >> Energy Balance: Closed systems; Control volumes; Nozzles, turbines, compressors, heat exchangers @ap-chemistry/5",
    "Second Law >> Entropy: Heat engines and refrigerators; Carnot cycle; Entropy; Isentropic efficiency @ap-chemistry/8",
    "Power & Refrigeration Cycles >> Cycles: Rankine cycle; Otto and Diesel cycles; Brayton cycle; Vapor-compression refrigeration",
  ], ["ap-chemistry"]);
  add("Fluid Mechanics", [
    "Fluid Properties & Statics >> Statics: Density, viscosity and surface tension; Pressure; Manometers; Hydrostatic forces; Buoyancy @ap-physics-1/7",
    "Fluid Kinematics >> Flow: Lagrangian and Eulerian descriptions; Streamlines; Reynolds transport theorem",
    "Conservation Laws >> Integral Analysis: Conservation of mass; Bernoulli equation; Momentum equation; Energy equation @ap-physics-1/7",
    "Dimensional Analysis >> Similitude: Buckingham Pi theorem; Dimensionless numbers; Modeling",
    "Internal & External Flow >> Flows: Laminar and turbulent pipe flow; Friction losses; Boundary layers; Drag and lift",
  ], ["ap-physics-1"]);
  add("Mechanics of Materials", [
    "Stress & Strain >> Basics: Normal and shear stress; Strain; Hooke's law; Stress-strain diagrams; Factor of safety",
    "Axial Loading & Torsion >> Members: Axially loaded members; Thermal stress; Torsion of circular shafts",
    "Bending >> Beams: Shear and moment diagrams; Flexure formula; Shear stress in beams",
    "Stress Transformation >> Analysis: Plane stress; Mohr's circle; Combined loading",
    "Deflection & Buckling >> Stability: Beam deflection; Statically indeterminate beams; Column buckling (Euler)",
  ]);
  add("Control Systems", [
    "Modeling >> Systems: Laplace transforms; Transfer functions; Block diagrams; State-space models",
    "Time Response >> Response: First- and second-order systems; Steady-state error; Stability (Routh-Hurwitz)",
    "Root Locus >> Design: Root locus; PID controllers",
    "Frequency Response >> Methods: Bode plots; Nyquist criterion; Gain and phase margins",
  ]);

  // ---------- Psychology ----------
  add("Introduction to Psychology", [
    "Science of Psychology >> Methods: History and perspectives; Research methods; Statistics and ethics",
    "Biological Psychology >> Brain: Neurons and neurotransmission; Brain structures; Endocrine system; Genetics and behavior",
    "Sensation, Perception & Consciousness >> Experience: Vision and hearing; Perception; Sleep and dreams; Drugs and consciousness",
    "Learning, Memory & Cognition >> Mind: Classical and operant conditioning; Observational learning; Memory; Thinking and language; Intelligence",
    "Development & Personality >> Lifespan: Developmental stages; Personality theories",
    "Social Psychology & Disorders >> Behavior: Social influence; Psychological disorders; Therapy",
  ], ["ap-psychology"]);
  add("Research Methods in Psychology", [
    "Scientific Thinking >> Foundations: Theories and hypotheses; Variables and operational definitions; Ethics and the IRB",
    "Measurement >> Quality: Reliability; Validity; Scales of measurement; Surveys and questionnaires",
    "Research Designs >> Designs: Descriptive and observational; Correlational; Experimental (between- and within-subjects); Quasi-experimental; Single-case",
    "Statistics >> Analysis: Descriptive statistics; t-tests; ANOVA; Correlation and regression; Effect size and power",
    "Communicating Research >> Writing: APA style; Literature review; Replication and open science",
  ], ["ap-statistics"]);
  add("Cognitive Psychology", [
    "Foundations >> Approaches: History of cognitive psychology; Cognitive neuroscience methods",
    "Perception & Attention >> Processes: Object recognition; Attention (selective, divided); Automaticity",
    "Memory >> Systems: Working memory; Long-term memory encoding and retrieval; Everyday memory and false memories",
    "Knowledge & Language >> Representation: Concepts and categories; Imagery; Language comprehension and production",
    "Thinking >> Reasoning: Problem solving; Decision making; Heuristics and biases; Creativity",
  ], ["ap-psychology"]);
  add("Developmental Psychology", [
    "Foundations >> Theories: Theories of development; Research designs (longitudinal, cross-sectional); Nature and nurture",
    "Prenatal & Infancy >> Early Life: Prenatal development; Newborn capacities; Motor and perceptual development; Attachment",
    "Childhood >> Growth: Piaget and Vygotsky; Language development; Theory of mind; Social and emotional development",
    "Adolescence >> Change: Puberty; Identity; Peer relationships; Risk-taking and brain development",
    "Adulthood & Aging >> Later Life: Early and middle adulthood; Cognitive aging; Death and dying",
  ], ["ap-psychology"]);
  add("Social Psychology", [
    "Social Thinking >> Cognition: The self; Social cognition; Attribution; Attitudes and cognitive dissonance",
    "Social Influence >> Influence: Conformity; Compliance; Obedience; Persuasion",
    "Group Processes >> Groups: Social facilitation and loafing; Group decision-making; Deindividuation",
    "Social Relations >> Relations: Prejudice and stereotyping; Aggression; Attraction and relationships; Prosocial behavior",
  ], ["ap-psychology"]);
  add("Abnormal Psychology", [
    "Foundations >> Models: Defining abnormality; Biological, psychological and sociocultural models; Assessment and the DSM",
    "Anxiety & Mood >> Disorders: Anxiety disorders; OCD; Trauma and stress disorders; Depressive disorders; Bipolar disorders",
    "Psychosis & Personality >> Disorders: Schizophrenia spectrum; Personality disorders; Dissociative disorders",
    "Other Disorders >> Disorders: Eating disorders; Substance use disorders; Neurodevelopmental disorders; Neurocognitive disorders",
    "Treatment >> Therapy: Psychotherapies; Pharmacotherapy; Evidence-based practice; Ethics and law",
  ], ["ap-psychology"]);
  add("Biological Psychology", [
    "Neurons & Communication >> Cells: Neuron anatomy; Action potentials; Synapses; Neurotransmitters and drugs @ap-biology/3",
    "Nervous System Anatomy >> Brain: Brain structures; Research methods; Development and plasticity",
    "Sensory & Motor Systems >> Systems: Vision; Other senses; Movement",
    "Regulation & Behavior >> Systems: Sleep and circadian rhythms; Hunger and thirst; Hormones and sex differences; Emotion and stress",
    "Cognition & Disorders >> Brain: Learning and memory; Lateralization and language; Biology of psychological disorders",
  ], ["ap-psychology", "ap-biology"]);

  // ---------- Economics & Business ----------
  add("Principles of Microeconomics", [
    "Thinking Like an Economist >> Basics: Scarcity and opportunity cost; Production possibilities; Comparative advantage",
    "Supply & Demand >> Markets: Demand and supply; Equilibrium; Elasticity; Price controls and taxes",
    "Consumers & Firms >> Behavior: Utility and consumer choice; Production and costs",
    "Market Structures >> Competition: Perfect competition; Monopoly; Monopolistic competition; Oligopoly and game theory",
    "Market Failure >> Government: Externalities; Public goods; Labor markets; Inequality",
  ], ["ap-microeconomics"]);
  add("Principles of Macroeconomics", [
    "Measuring the Economy >> Indicators: GDP; Unemployment; Inflation and price indices",
    "Long-Run Growth >> Growth: Productivity; Saving, investment and the financial system",
    "Money & Banking >> Money: Money and the banking system; The Federal Reserve; Monetary policy",
    "Short-Run Fluctuations >> AD-AS: Aggregate demand and supply; Fiscal policy; Phillips curve",
    "Open Economy >> International: Trade; Exchange rates; Balance of payments",
  ], ["ap-macroeconomics"]);
  add("Econometrics", [
    "Regression Basics >> OLS: Simple linear regression; Multiple regression; Assumptions of OLS; Interpretation",
    "Inference >> Testing: Hypothesis tests and confidence intervals; F-tests; Functional form",
    "Problems >> Violations: Heteroskedasticity; Multicollinearity; Omitted variable bias; Measurement error",
    "Causal Inference >> Methods: Instrumental variables; Difference-in-differences; Regression discontinuity; Panel data and fixed effects",
    "Time Series >> Series: Stationarity; Autocorrelation; Forecasting",
  ], ["ap-statistics"]);
  add("Financial Accounting", [
    "Accounting Basics >> Framework: The accounting equation; Double-entry bookkeeping; Debits and credits; Journal entries",
    "The Accounting Cycle >> Cycle: Adjusting entries; Trial balance; Closing entries",
    "Financial Statements >> Reports: Income statement; Balance sheet; Statement of cash flows; Statement of equity",
    "Assets & Liabilities >> Accounts: Cash and receivables; Inventory (FIFO, LIFO); Long-term assets and depreciation; Liabilities and bonds; Stockholders' equity",
    "Analysis >> Ratios: Financial ratio analysis; Profitability, liquidity and solvency",
  ]);
  add("Corporate Finance", [
    "Time Value of Money >> Valuation: Present and future value; Annuities and perpetuities; Bond valuation; Stock valuation",
    "Capital Budgeting >> Decisions: NPV; IRR; Payback; Cash flow estimation",
    "Risk & Return >> Markets: Risk and diversification; CAPM; Cost of capital (WACC)",
    "Financing >> Structure: Capital structure; Dividend policy; Working capital management",
  ]);

  // ---------- Health Sciences ----------
  add("Nutrition", [
    "Nutrition Basics >> Foundations: Dietary guidelines; Digestion and absorption @ap-biology/0",
    "Macronutrients >> Nutrients: Carbohydrates; Lipids; Proteins @ap-biology/0",
    "Energy Balance >> Metabolism: Energy metabolism @ap-biology/2; Weight management; Physical activity",
    "Micronutrients >> Nutrients: Water-soluble vitamins; Fat-soluble vitamins; Minerals; Water and electrolytes",
    "Life Cycle & Public Health >> Applications: Nutrition across the life span; Food safety; Global nutrition",
  ], ["ap-biology"]);
  add("Pharmacology", [
    "Principles >> Pharmacokinetics: Absorption, distribution, metabolism, excretion | Pharmacodynamics: Receptors; Dose-response; Agonists and antagonists @ap-biology/3",
    "Autonomic & CNS Drugs >> Classes: Cholinergic and adrenergic drugs; Analgesics; Anxiolytics and antidepressants; Antipsychotics",
    "Cardiovascular Drugs >> Classes: Antihypertensives; Anticoagulants; Lipid-lowering drugs",
    "Antimicrobials >> Classes: Antibiotics and mechanisms; Resistance; Antivirals @ap-biology/6",
    "Special Topics >> Safety: Adverse effects; Drug interactions; Drug development and clinical trials",
  ], ["ap-biology"]);
  add("Epidemiology", [
    "Foundations >> Concepts: History of epidemiology; Disease causation; Natural history of disease",
    "Measures >> Rates: Incidence and prevalence; Mortality and morbidity; Risk ratios and odds ratios",
    "Study Designs >> Designs: Descriptive studies; Cohort studies; Case-control studies; Randomized controlled trials",
    "Bias & Causation >> Validity: Bias; Confounding; Causal inference (Bradford Hill criteria)",
    "Infectious Disease & Screening >> Applications: Outbreak investigation; Transmission dynamics (R₀); Screening tests (sensitivity, specificity)",
  ]);

  // ---------- Philosophy & Writing ----------
  add("Ethics", [
    "Metaethics >> Foundations: Moral relativism; Moral realism; Divine command theory",
    "Normative Theories >> Theories: Utilitarianism; Kantian deontology; Virtue ethics; Social contract theory",
    "Applied Ethics >> Issues: Bioethics; Ethics of technology and AI; Environmental ethics; Justice and equality",
  ]);
  add("Symbolic Logic", [
    "Sentential Logic >> Propositions: Symbolization; Truth tables; Validity and soundness",
    "Natural Deduction >> Proofs: Rules of inference; Conditional and indirect proof",
    "Predicate Logic >> Quantifiers: Symbolizing quantified statements; Proofs with quantifiers; Relations and identity",
  ]);
  add("English Composition I", [
    "The Writing Process >> Process: Invention and prewriting; Drafting; Revising and editing",
    "Rhetoric >> Analysis: Rhetorical situation; Ethos, pathos, logos; Audience and purpose",
    "Argument >> Writing: Thesis statements; Evidence and reasoning; Counterarguments",
    "Research Writing >> Sources: Finding and evaluating sources; Integrating quotations; MLA and APA citation",
  ], ["ap-english-language"]);
})();
