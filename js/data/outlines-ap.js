/*
 * College Board course outlines (Course and Exam Descriptions) for every AP course.
 * Format per unit:  "Unit title >> Chapter: topic; topic | Chapter: topic; topic  @course-id/unitIndex"
 * The optional "@course-id/unitIndex" links the unit to an interactive 3D unit of another course.
 * CED_TOPICS adds the official topic list to units of the fully interactive courses.
 */
(function () {
  const O = (window.OUTLINE_SRC = window.OUTLINE_SRC || {});

  // ---------- Official topic lists for the interactive courses ----------
  window.CED_TOPICS = {
    "ap-chemistry": [
      "1.1 Moles and Molar Mass; 1.2 Mass Spectroscopy of Elements; 1.3 Elemental Composition of Pure Substances; 1.4 Composition of Mixtures; 1.5 Atomic Structure and Electron Configuration; 1.6 Photoelectron Spectroscopy; 1.7 Periodic Trends; 1.8 Valence Electrons and Ionic Compounds",
      "2.1 Types of Chemical Bonds; 2.2 Intramolecular Force and Potential Energy; 2.3 Structure of Ionic Solids; 2.4 Structure of Metals and Alloys; 2.5 Lewis Diagrams; 2.6 Resonance and Formal Charge; 2.7 VSEPR and Hybridization",
      "3.1 Intermolecular Forces; 3.2 Properties of Solids; 3.3 Solids, Liquids, and Gases; 3.4 Ideal Gas Law; 3.5 Kinetic Molecular Theory; 3.6 Deviation from Ideal Gas Law; 3.7 Solutions and Mixtures; 3.8 Representations of Solutions; 3.9 Separation of Solutions and Mixtures (Chromatography); 3.10 Solubility; 3.11 Spectroscopy and the Electromagnetic Spectrum; 3.12 Properties of Photons; 3.13 Beer-Lambert Law",
      "4.1 Introduction for Reactions; 4.2 Net Ionic Equations; 4.3 Representations of Reactions; 4.4 Physical and Chemical Changes; 4.5 Stoichiometry; 4.6 Introduction to Titration; 4.7 Types of Chemical Reactions; 4.8 Introduction to Acid-Base Reactions; 4.9 Oxidation-Reduction (Redox) Reactions",
      "5.1 Reaction Rates; 5.2 Introduction to Rate Law; 5.3 Concentration Changes Over Time; 5.4 Elementary Reactions; 5.5 Collision Model; 5.6 Reaction Energy Profile; 5.7 Introduction to Reaction Mechanisms; 5.8 Reaction Mechanism and Rate Law; 5.9 Steady-State Approximation; 5.10 Multistep Reaction Energy Profile; 5.11 Catalysis",
      "6.1 Endothermic and Exothermic Processes; 6.2 Energy Diagrams; 6.3 Heat Transfer and Thermal Equilibrium; 6.4 Heat Capacity and Calorimetry; 6.5 Energy of Phase Changes; 6.6 Introduction to Enthalpy of Reaction; 6.7 Bond Enthalpies; 6.8 Enthalpy of Formation; 6.9 Hess's Law",
      "7.1 Introduction to Equilibrium; 7.2 Direction of Reversible Reactions; 7.3 Reaction Quotient and Equilibrium Constant; 7.4 Calculating the Equilibrium Constant; 7.5 Magnitude of the Equilibrium Constant; 7.6 Properties of the Equilibrium Constant; 7.7 Calculating Equilibrium Concentrations; 7.8 Representations of Equilibrium; 7.9 Introduction to Le Châtelier's Principle; 7.10 Reaction Quotient and Le Châtelier's Principle; 7.11 Introduction to Solubility Equilibria; 7.12 Common-Ion Effect; 7.13 pH and Solubility; 7.14 Free Energy of Dissolution",
      "8.1 Introduction to Acids and Bases; 8.2 pH and pOH of Strong Acids and Bases; 8.3 Weak Acid and Base Equilibria; 8.4 Acid-Base Reactions and Buffers; 8.5 Acid-Base Titrations; 8.6 Molecular Structure of Acids and Bases; 8.7 pH and pKa; 8.8 Properties of Buffers; 8.9 Henderson-Hasselbalch Equation; 8.10 Buffer Capacity",
      "9.1 Introduction to Entropy; 9.2 Absolute Entropy and Entropy Change; 9.3 Gibbs Free Energy and Thermodynamic Favorability; 9.4 Thermodynamic and Kinetic Control; 9.5 Free Energy and Equilibrium; 9.6 Coupled Reactions; 9.7 Galvanic (Voltaic) and Electrolytic Cells; 9.8 Cell Potential and Free Energy; 9.9 Cell Potential Under Nonstandard Conditions; 9.10 Electrolysis and Faraday's Law",
    ],
    "ap-physics-1": [
      "1.1 Scalars and Vectors in One Dimension; 1.2 Displacement, Velocity, and Acceleration; 1.3 Representing Motion; 1.4 Reference Frames and Relative Motion; 1.5 Vectors and Motion in Two Dimensions",
      "2.1 Systems and Center of Mass; 2.2 Forces and Free-Body Diagrams; 2.3 Newton's Third Law; 2.4 Newton's First Law; 2.5 Newton's Second Law; 2.6 Gravitational Force; 2.7 Kinetic and Static Friction; 2.8 Spring Forces; 2.9 Circular Motion",
      "3.1 Translational Kinetic Energy; 3.2 Work; 3.3 Potential Energy; 3.4 Conservation of Energy; 3.5 Power",
      "4.1 Linear Momentum; 4.2 Change in Momentum and Impulse; 4.3 Conservation of Linear Momentum; 4.4 Elastic and Inelastic Collisions",
      "5.1 Rotational Kinematics; 5.2 Connecting Linear and Rotational Motion; 5.3 Torque; 5.4 Rotational Inertia; 5.5 Rotational Equilibrium and Newton's First Law in Rotational Form; 5.6 Newton's Second Law in Rotational Form",
      "6.1 Rotational Kinetic Energy; 6.2 Torque and Work; 6.3 Angular Momentum and Angular Impulse; 6.4 Conservation of Angular Momentum; 6.5 Rolling; 6.6 Motion of Orbiting Satellites",
      "7.1 Defining Simple Harmonic Motion (SHM); 7.2 Frequency and Period of SHM; 7.3 Representing and Analyzing SHM; 7.4 Energy of Simple Harmonic Oscillators",
      "8.1 Internal Structure and Density; 8.2 Pressure; 8.3 Fluids and Newton's Laws; 8.4 Fluids and Conservation Laws",
    ],
  };

  // ---------- Mathematics ----------
  O["ap-calculus-bc"] = { related: ["ap-calculus-ab"], units: [
    "Limits & Continuity >> Limits: Introducing Calculus; Defining Limits; Estimating Limits from Graphs and Tables; Algebraic Properties and Manipulations; Squeeze Theorem | Continuity: Types of Discontinuities; Continuity at a Point and over an Interval; Removing Discontinuities; Infinite Limits and Vertical Asymptotes; Limits at Infinity; Intermediate Value Theorem @ap-calculus-ab/0",
    "Differentiation: Definition & Fundamental Properties >> The Derivative: Average and Instantaneous Rates; Derivative Definition and Notation; Estimating Derivatives; Differentiability and Continuity | Rules: Power Rule; Constant, Sum, Difference, Constant Multiple; Derivatives of cos x, sin x, eˣ, ln x; Product Rule; Quotient Rule; tan, cot, sec, csc @ap-calculus-ab/1",
    "Differentiation: Composite, Implicit & Inverse Functions >> Chain Rule: The Chain Rule; Implicit Differentiation | Inverses & Strategy: Differentiating Inverse Functions; Inverse Trigonometric Functions; Selecting Procedures; Higher-Order Derivatives @ap-calculus-ab/2",
    "Contextual Applications of Differentiation >> Rates in Context: Meaning of the Derivative in Context; Straight-Line Motion; Applied Rates of Change | Related Rates & Approximation: Introduction to Related Rates; Solving Related Rates; Local Linearity and Linearization; L'Hospital's Rule @ap-calculus-ab/3",
    "Analytical Applications of Differentiation >> Theorems & Extrema: Mean Value Theorem; Extreme Value Theorem and Critical Points; Increasing/Decreasing; First Derivative Test; Candidates Test | Concavity & Optimization: Concavity; Second Derivative Test; Sketching f, f′, f″; Optimization; Implicit Relations @ap-calculus-ab/4",
    "Integration & Accumulation of Change >> Accumulation: Riemann Sums; Summation and Definite Integral Notation; FTC and Accumulation Functions; Properties of Definite Integrals | Techniques: Antiderivatives; Substitution; Long Division and Completing the Square; Integration by Parts (BC); Linear Partial Fractions (BC); Improper Integrals (BC); Selecting Techniques @ap-calculus-ab/5",
    "Differential Equations >> Modeling: Modeling with Differential Equations; Verifying Solutions; Slope Fields; Euler's Method (BC) | Solving: Separation of Variables; Particular Solutions; Exponential Models; Logistic Models (BC) @ap-calculus-ab/6",
    "Applications of Integration >> Accumulation: Average Value; Position, Velocity, Acceleration with Integrals; Applied Accumulation | Area & Volume: Area Between Curves (x and y); Cross Sections; Disc and Washer Methods; Arc Length of a Smooth Planar Curve (BC) @ap-calculus-ab/7",
    "Parametric Equations, Polar Coordinates & Vector-Valued Functions >> Parametric: Defining and Differentiating Parametric Equations; Second Derivatives of Parametric Equations; Arc Length of Parametric Curves | Vectors: Defining and Differentiating Vector-Valued Functions; Integrating Vector-Valued Functions; Motion with Parametric and Vector Functions | Polar: Polar Coordinates and Differentiating in Polar Form; Area of a Polar Region; Area Bounded by Two Polar Curves",
    "Infinite Sequences & Series >> Convergence: Convergent and Divergent Series; Geometric Series; nth Term Test; Integral Test; Harmonic and p-Series; Comparison Tests; Alternating Series Test; Ratio Test; Absolute vs. Conditional Convergence | Power Series: Alternating Series Error Bound; Taylor Polynomial Approximations; Lagrange Error Bound; Radius and Interval of Convergence; Taylor and Maclaurin Series; Representing Functions as Power Series",
  ]};

  O["ap-precalculus"] = { related: ["ap-calculus-ab"], units: [
    "Polynomial & Rational Functions >> Change: Change in Tandem; Rates of Change; Rates of Change in Linear and Quadratic Functions; Polynomial Functions and Rates of Change | Polynomials: Complex Zeros; End Behavior | Rational Functions: End Behavior; Zeros; Vertical Asymptotes; Holes; Equivalent Representations | Modeling: Transformations of Functions; Model Selection and Assumptions; Model Construction and Application",
    "Exponential & Logarithmic Functions >> Sequences & Exponentials: Arithmetic and Geometric Sequences; Linear vs. Exponential Change; Exponential Functions; Exponential Manipulation; Exponential Modeling; Competing Model Validation | Composition & Inverses: Composition of Functions; Inverse Functions | Logarithms: Logarithmic Expressions; Inverses of Exponential Functions; Logarithmic Functions; Log Manipulation; Exponential and Log Equations and Inequalities; Logarithmic Modeling; Semi-log Plots",
    "Trigonometric & Polar Functions >> Periodic Functions: Periodic Phenomena; Sine, Cosine, and Tangent; Sine and Cosine Values; Sine and Cosine Graphs | Sinusoids: Sinusoidal Functions; Transformations; Sinusoidal Modeling; The Tangent Function | Inverses & Identities: Inverse Trig Functions; Trig Equations and Inequalities; Secant, Cosecant, Cotangent; Equivalent Representations | Polar: Trigonometry and Polar Coordinates; Polar Function Graphs; Rates of Change in Polar Functions",
    "Functions Involving Parameters, Vectors & Matrices >> Parametric: Parametric Functions; Planar Motion; Rates of Change in Parametric Functions; Parametrically Defined Circles and Lines; Implicitly Defined Functions; Conic Sections; Parametrization of Implicit Functions | Vectors & Matrices: Vectors; Vector-Valued Functions; Matrices; Inverses and Determinants; Linear Transformations and Matrices; Matrices as Functions; Matrices Modeling Contexts",
  ]};

  O["ap-statistics"] = { units: [
    "Exploring One-Variable Data >> Categorical: Variation in Data; Variables; Representing Categorical Variables (tables, bar graphs) | Quantitative: Representing Quantitative Variables; Describing Distributions; Summary Statistics; Graphical Representations of Summary Statistics; Comparing Distributions | The Normal Distribution: z-Scores; Normal Distribution; Percentiles",
    "Exploring Two-Variable Data >> Categorical: Two Categorical Variables; Statistics for Two Categorical Variables | Quantitative: Scatterplots; Correlation; Linear Regression Models; Residuals; Least-Squares Regression; Analyzing Departures from Linearity",
    "Collecting Data >> Planning a Study: Introducing Statistics; Planning a Study; Random Sampling and Data Collection; Potential Problems with Sampling | Experiments: Introduction to Experimental Design; Selecting an Experimental Design; Inference and Experiments",
    "Probability, Random Variables & Probability Distributions >> Probability: Estimating Probabilities Using Simulation; Introduction to Probability; Mutually Exclusive Events; Conditional Probability; Independent Events and Unions | Random Variables: Discrete Random Variables; Mean and SD; Combining Random Variables | Distributions: Binomial Distribution; Parameters for a Binomial Distribution; Geometric Random Variables",
    "Sampling Distributions >> Variation: Introducing Variation; The Normal Distribution, Revisited; The Central Limit Theorem; Biased and Unbiased Point Estimates | Sample Statistics: Sampling Distributions for Sample Proportions; Differences in Proportions; Sample Means; Differences in Means",
    "Inference for Categorical Data: Proportions >> Confidence Intervals: Introducing Statistics: Why Be Normal?; Constructing a Confidence Interval for a Proportion; Justifying a Claim; Interpreting Confidence Intervals | Significance Tests: Setting Up a Test for a Proportion; Carrying Out a Test; Type I and Type II Errors | Two Proportions: Confidence Intervals and Tests for a Difference",
    "Inference for Quantitative Data: Means >> t-Procedures: Why Be Normal? (t-distribution); Confidence Intervals for a Mean; Significance Tests for a Mean | Differences: Confidence Intervals and Tests for a Difference of Two Means; Paired Data; Skills Focus: Selecting Inference Procedures",
    "Inference for Categorical Data: Chi-Square >> Goodness of Fit: Expected Counts; The Chi-Square Statistic; Chi-Square Goodness-of-Fit Tests | Two-Way Tables: Expected Counts in Two-Way Tables; Tests for Homogeneity; Tests for Independence; Selecting an Appropriate Chi-Square Test",
    "Inference for Quantitative Data: Slopes >> Regression Inference: Variation in Slopes; Confidence Interval for the Slope of a Regression Model; Justifying a Claim About the Slope; Significance Test for the Slope; Selecting an Inference Procedure",
  ]};

  // ---------- Computer Science ----------
  O["ap-csa"] = { units: [
    "Using Objects & Methods >> Java Basics: Algorithms, Programming and Compilers; Variables and Data Types; Expressions and Output; Assignment Statements and Input; Casting and Range of Variables | Methods & Objects: Compound Assignment; Application Program Interface and Libraries; Documentation with Comments; Method Signatures; Calling Class Methods; Math Class; Objects: Instances of Classes; Object Creation and Storage; Calling Instance Methods; String Manipulation",
    "Selection & Iteration >> Selection: Algorithms with Selection and Repetition; Boolean Expressions; if Statements; Nested if Statements; Compound Boolean Expressions; Comparing Boolean Expressions | Iteration: while Loops; for Loops; Implementing Selection and Iteration Algorithms; Implementing String Algorithms; Nested Iteration; Informal Run-Time Analysis",
    "Class Creation >> Designing Classes: Abstraction and Program Design; Impact of Program Design; Anatomy of a Class; Constructors; Methods: How to Write Them; Passing and Returning References of an Object | Scope & this: Class Variables and Methods; Scope and Access; this Keyword",
    "Data Collections >> Arrays: Ethical and Social Issues Around Data Collection; Introduction to Using Data Sets; Array Creation and Access; Array Traversals; Implementing Array Algorithms | Files & ArrayLists: Using Text Files; Wrapper Classes; ArrayList Methods; ArrayList Traversals; Implementing ArrayList Algorithms | 2D Arrays & Algorithms: 2D Array Creation and Access; 2D Array Traversals; Implementing 2D Array Algorithms; Searching Algorithms; Sorting Algorithms (selection, insertion, merge); Recursion; Recursive Searching and Sorting",
  ]};

  O["ap-csp"] = { units: [
    "Big Idea 1 · Creative Development >> Collaboration & Design: Collaboration; Program Function and Purpose; Program Design and Development | Errors: Identifying and Correcting Errors",
    "Big Idea 2 · Data >> Representation: Binary Numbers; Data Compression | Using Data: Extracting Information from Data; Using Programs with Data",
    "Big Idea 3 · Algorithms & Programming >> Basics: Variables and Assignments; Data Abstraction; Mathematical Expressions; Strings; Boolean Expressions | Control: Conditionals; Nested Conditionals; Iteration; Developing Algorithms; Lists; Binary Search | Abstraction: Calling Procedures; Developing Procedures; Libraries; Random Values; Simulations | Limits: Algorithmic Efficiency; Undecidable Problems",
    "Big Idea 4 · Computer Systems & Networks >> The Internet: The Internet; Fault Tolerance | Computing at Scale: Parallel and Distributed Computing",
    "Big Idea 5 · Impact of Computing >> Society: Beneficial and Harmful Effects; Digital Divide; Computing Bias; Crowdsourcing | Responsibility: Legal and Ethical Concerns; Safe Computing (encryption, phishing, PII)",
    "Create Performance Task >> Build: Program Requirements; Input, Output, Lists and Procedures | Write: Personalized Project Reference; Written Response Prompts",
  ]};

  // ---------- Physics ----------
  O["ap-physics-2"] = { related: ["ap-physics-1", "ap-chemistry"], units: [
    "Thermodynamics >> Gases: Kinetic Theory of Temperature and Pressure; The Ideal Gas Law | Energy: Thermal Energy Transfer and Equilibrium; The First Law of Thermodynamics; Specific Heat and Thermal Conductivity; Entropy and the Second Law @ap-chemistry/2",
    "Electric Force, Field & Potential >> Charge & Force: Electric Charge and Electric Force; Conservation of Electric Charge and the Process of Charging | Fields & Potential: Electric Fields; Electric Potential Energy; Electric Potential; Capacitors; Conservation of Electric Energy",
    "Electric Circuits >> DC Circuits: Electric Current; Simple Circuits; Resistance, Resistivity and Ohm's Law; Electric Power; Compound Direct Current Circuits; Kirchhoff's Loop Rule; Kirchhoff's Junction Rule | RC Circuits: Resistor-Capacitor (RC) Circuits",
    "Magnetism & Electromagnetism >> Fields & Forces: Magnetic Systems; Magnetic Permeability; Magnetic Fields; Magnetism and Moving Charges; Magnetism and Current-Carrying Wires | Induction: Electromagnetic Induction and Faraday's Law",
    "Geometric Optics >> Reflection: Reflection; Images Formed by Mirrors | Refraction: Refraction; Images Formed by Lenses",
    "Waves, Sound & Physical Optics >> Wave Basics: Properties of Classical Waves; Periodic Waves; Boundary Behavior; Electromagnetic Waves | Interference: Interference and Standing Waves; Diffraction; Doppler Effect; Double-Slit Interference; Thin-Film Interference",
    "Modern Physics >> Quantum: Quantum Theory and Wave-Particle Duality; Energy in Modern Physics (E = mc²); Blackbody Radiation; Photoelectric Effect; Compton Scattering @ap-chemistry/0 | Nuclear: Atomic Structure and Energy Levels; Fission, Fusion and Nuclear Decay; Types of Radioactive Decay; Half-Life",
  ]};

  O["ap-physics-c-mech"] = { related: ["ap-physics-1", "ap-calculus-ab"], units: [
    "Kinematics >> One Dimension: Scalars and Vectors; Displacement, Velocity and Acceleration (with calculus); Representing Motion | Two Dimensions: Reference Frames and Relative Motion; Vectors and Motion in Two Dimensions @ap-physics-1/0",
    "Force & Translational Dynamics >> Newton's Laws: Systems and Center of Mass (integrals); Forces and Free-Body Diagrams; Newton's Third Law; Newton's First Law; Newton's Second Law | Forces: Gravitational Force; Kinetic and Static Friction; Spring Forces; Resistive Forces (drag, terminal velocity); Circular Motion @ap-physics-1/1",
    "Work, Energy & Power >> Energy: Translational Kinetic Energy; Work (line integrals of force); Potential Energy and F = −dU/dx | Conservation: Conservation of Energy; Power @ap-physics-1/2",
    "Linear Momentum >> Momentum: Linear Momentum; Change in Momentum and Impulse (∫F dt) | Collisions: Conservation of Linear Momentum; Elastic and Inelastic Collisions @ap-physics-1/3",
    "Torque & Rotational Dynamics >> Rotation: Rotational Kinematics; Connecting Linear and Rotational Motion; Torque | Inertia: Rotational Inertia (∫r² dm); Parallel Axis Theorem; Rotational Equilibrium; Newton's Second Law in Rotational Form @ap-physics-1/4",
    "Energy & Momentum of Rotating Systems >> Energy: Rotational Kinetic Energy; Torque and Work | Angular Momentum: Angular Momentum and Angular Impulse; Conservation of Angular Momentum; Rolling; Motion of Orbiting Satellites @ap-physics-1/5",
    "Oscillations >> Simple Harmonic Motion: Defining SHM (differential equation); Frequency and Period; Representing and Analyzing SHM; Energy of Simple Harmonic Oscillators | Pendulums: Simple and Physical Pendulums @ap-physics-1/6",
  ]};

  O["ap-physics-c-em"] = { related: ["ap-physics-2"], units: [
    "Electric Charges, Fields & Gauss's Law >> Charge & Field: Electric Charge and Electric Force; Conservation of Charge; Electric Fields (continuous charge distributions) | Gauss's Law: Electric Flux; Gauss's Law; Fields of Spheres, Cylinders and Planes",
    "Electric Potential >> Potential: Electric Potential Energy; Electric Potential; Equipotential Surfaces; Conservation of Electric Energy | Calculus Links: E = −∇V; Potential of Continuous Distributions",
    "Conductors & Capacitors >> Conductors: Electrostatics with Conductors; Redistribution of Charge | Capacitors: Capacitors; Dielectrics; Energy Stored in a Capacitor",
    "Electric Circuits >> DC Circuits: Electric Current and Current Density; Simple Circuits; Resistance, Resistivity and Ohm's Law; Electric Power; Compound Circuits; Kirchhoff's Rules | Time-Dependent: Resistor-Capacitor (RC) Circuits (differential equations)",
    "Magnetic Fields & Electromagnetism >> Forces: Magnetic Fields and Forces on Moving Charges; Forces on Current-Carrying Wires | Sources: Biot-Savart Law; Ampère's Law; Fields of Wires, Loops and Solenoids",
    "Electromagnetic Induction >> Induction: Magnetic Flux; Faraday's Law and Lenz's Law; Motional EMF | Inductance: Inductance; RL Circuits; LC Circuits; Maxwell's Equations (overview)",
  ]};

  // ---------- Science ----------
  O["ap-environmental-science"] = { related: ["ap-biology"], units: [
    "The Living World: Ecosystems >> Ecosystems: Introduction to Ecosystems; Terrestrial Biomes; Aquatic Biomes | Cycles: The Carbon Cycle; The Nitrogen Cycle; The Phosphorus Cycle; The Hydrologic (Water) Cycle | Energy: Primary Productivity; Trophic Levels; Energy Flow and the 10% Rule; Food Chains and Food Webs @ap-biology/7",
    "The Living World: Biodiversity >> Diversity: Introduction to Biodiversity; Ecosystem Services; Island Biogeography | Change: Ecological Tolerance; Natural Disruptions to Ecosystems; Adaptations; Ecological Succession",
    "Populations >> Strategies: Generalist and Specialist Species; K-Selected and r-Selected Species; Survivorship Curves; Carrying Capacity; Population Growth and Resource Availability @ap-biology/7 | Human Populations: Age Structure Diagrams; Total Fertility Rate; Human Population Dynamics; Demographic Transition",
    "Earth Systems & Resources >> Geology: Plate Tectonics; Soil Formation and Erosion; Soil Composition and Properties | Atmosphere & Climate: Earth's Atmosphere; Global Wind Patterns; Watersheds; Solar Radiation and Earth's Seasons; Earth's Geography and Climate; El Niño and La Niña",
    "Land & Water Use >> Land: The Tragedy of the Commons; Clearcutting; The Green Revolution; Impact of Agricultural Practices; Irrigation Methods; Pest Control Methods; Meat Production Methods; Impacts of Overfishing; Impacts of Mining; Impacts of Urbanization | Sustainability: Ecological Footprints; Introduction to Sustainability; Methods to Reduce Urban Runoff; Integrated Pest Management; Sustainable Agriculture; Aquaculture; Sustainable Forestry",
    "Energy Resources & Consumption >> Fossil Fuels: Renewable and Nonrenewable Resources; Global Energy Consumption; Fuel Types and Uses; Distribution of Natural Energy Resources; Fossil Fuels; Nuclear Power | Renewables: Energy from Biomass; Solar Energy; Hydroelectric Power; Geothermal Energy; Hydrogen Fuel Cell; Wind Energy; Energy Conservation",
    "Atmospheric Pollution >> Air Pollutants: Introduction to Air Pollution; Photochemical Smog; Thermal Inversion; Atmospheric CO₂ and Particulates; Indoor Air Pollutants | Solutions: Reduction of Air Pollutants; Acid Rain; Noise Pollution @ap-chemistry/7",
    "Aquatic & Terrestrial Pollution >> Water: Sources of Pollution; Human Impacts on Ecosystems; Endocrine Disruptors; Human Impacts on Wetlands and Mangroves; Eutrophication; Thermal Pollution; Persistent Organic Pollutants; Bioaccumulation and Biomagnification | Waste & Health: Solid Waste Disposal; Waste Reduction Methods; Sewage Treatment; Lethal Dose 50% (LD50); Dose Response Curve; Pollution and Human Health; Pathogens and Infectious Diseases",
    "Global Change >> Atmosphere: Stratospheric Ozone Depletion; Reducing Ozone Depletion; The Greenhouse Effect; Increases in Greenhouse Gases; Global Climate Change | Oceans & Species: Ocean Warming; Ocean Acidification; Invasive Species; Endangered Species; Human Impacts on Biodiversity",
  ]};

  // ---------- Psychology ----------
  O["ap-psychology"] = { units: [
    "Biological Bases of Behavior >> Nervous System: Interaction of Heredity and Environment; Overview of the Nervous System; The Neuron and Neural Firing; Influence of Drugs on Neural Firing; The Brain; Tools for Examining Brain Structure and Function; The Adaptable Brain; Endocrine System | Consciousness: Sleep; Sensation (vision, hearing, chemical senses, body senses)",
    "Cognition >> Perception: Perception (top-down and bottom-up processing, depth cues, illusions) | Thinking: Thinking, Problem-Solving, Judgments and Decision-Making; Introduction to Memory; Encoding Memories; Storing Memories; Retrieving Memories; Forgetting and Other Memory Challenges | Intelligence: Intelligence and Achievement; Testing Reliability and Validity",
    "Development & Learning >> Development: Themes and Methods in Developmental Psychology; Physical Development Across the Lifespan; Gender and Sexual Orientation; Cognitive Development (Piaget, Vygotsky); Communication and Language Development; Social-Emotional Development (attachment, Erikson); Classic Research in Development | Learning: Classical Conditioning; Operant Conditioning; Social, Cognitive and Neurological Factors in Learning",
    "Social Psychology & Personality >> Social Thinking: Attribution Theory and Person Perception; Attitude Formation and Attitude Change; Psychology of Social Situations (conformity, obedience, group behavior) | Personality: Psychodynamic and Humanistic Theories; Social-Cognitive and Trait Theories; Measuring Personality | Motivation & Emotion: Motivation; Emotion",
    "Mental & Physical Health >> Health: Introduction to Health Psychology; Positive Psychology | Disorders: Explaining and Classifying Psychological Disorders (DSM); Selection of Categories of Psychological Disorders (anxiety, depressive, bipolar, schizophrenia spectrum, OCD, trauma, dissociative, personality, neurodevelopmental, eating) | Treatment: Treatment of Psychological Disorders (psychodynamic, humanistic, behavioral, cognitive, biomedical)",
    "Science Practices & Research Methods >> Research: The Scientific Method; Research Design (experiments, correlation, case studies, surveys); Sampling and Bias; Ethics in Research | Data: Descriptive Statistics; Normal Curve; Statistical Significance and Effect Size",
  ]};

  // ---------- History & Social Science ----------
  O["ap-human-geography"] = { units: [
    "Thinking Geographically >> Maps & Data: Introduction to Maps; Geographic Data; The Power of Geographic Data; Spatial Concepts | Places & Regions: Human-Environmental Interaction; Scales of Analysis; Regional Analysis",
    "Population & Migration Patterns >> Population: Population Distribution; Consequences of Population Distribution; Population Composition; Population Dynamics; The Demographic Transition Model; Malthusian Theory; Population Policies; Women and Demographic Change; Aging Populations | Migration: Causes of Migration; Forced and Voluntary Migration; Effects of Migration",
    "Cultural Patterns & Processes >> Culture: Introduction to Culture; Cultural Landscapes; Cultural Patterns | Diffusion: Types of Diffusion; Historical Causes of Diffusion; Contemporary Causes of Diffusion; Diffusion of Religion and Language; Effects of Diffusion",
    "Political Patterns & Processes >> Political Geography: Introduction to Political Geography; Political Processes; Political Power and Territoriality | Boundaries: Defining Political Boundaries; The Function of Political Boundaries; Internal Boundaries | Challenges: Forms of Governance; Defining Devolutionary Factors; Challenges to Sovereignty; Consequences of Centrifugal and Centripetal Forces",
    "Agriculture & Rural Land-Use >> Origins: Introduction to Agriculture; Settlement Patterns and Survey Methods; Agricultural Origins and Diffusions; The Second Agricultural Revolution; The Green Revolution | Systems: Agricultural Production Regions; Spatial Organization of Agriculture; Von Thünen Model; The Global System of Agriculture; Consequences of Agricultural Practices; Challenges of Contemporary Agriculture; Women in Agriculture",
    "Cities & Urban Land-Use >> Cities: The Origin and Influences of Urbanization; Cities Across the World; Cities and Globalization; The Size and Distribution of Cities | Urban Structure: The Internal Structure of Cities (Burgess, Hoyt, Harris-Ullman, Latin American, African, Southeast Asian models); Density and Land Use; Infrastructure | Challenges: Urban Sustainability; Urban Data; Challenges of Urban Changes; Challenges of Urban Sustainability",
    "Industrial & Economic Development >> Industrialization: The Industrial Revolution; Economic Sectors and Patterns; Measures of Development; Women and Economic Development | Theories: Theories of Development (Rostow, Wallerstein); Trade and the World Economy; Changes as a Result of the World Economy; Sustainable Development",
  ]};

  O["ap-us-history"] = { units: [
    "Period 1 · 1491–1607 >> Before Contact: Native American Societies Before European Contact; European Exploration in the Americas | Contact: The Columbian Exchange, Spanish Exploration and Conquest; Labor, Slavery and Caste in the Spanish Colonial System; Cultural Interactions Between Europeans, Native Americans and Africans",
    "Period 2 · 1607–1754 >> Colonies: European Colonization; The Regions of British Colonies; Transatlantic Trade; Interactions Between American Indians and Europeans | Society: Slavery in the British Colonies; Colonial Society and Culture",
    "Period 3 · 1754–1800 >> Revolution: The Seven Years' War; Taxation Without Representation; Philosophical Foundations of the American Revolution; The American Revolution; The Influence of Revolutionary Ideals | Republic: The Articles of Confederation; The Constitutional Convention and Debates over Ratification; The Constitution; Shaping a New Republic; Developing an American Identity; Movement in the Early Republic",
    "Period 4 · 1800–1848 >> Democracy: The Rise of Political Parties and the Era of Jefferson; Politics and Regional Interests; America on the World Stage; Market Revolution | Reform & Society: Expanding Democracy; Jackson and Federal Power; The Development of an American Culture; The Second Great Awakening; An Age of Reform; African Americans in the Early Republic; The Society of the South in the Early Republic",
    "Period 5 · 1844–1877 >> Expansion: Manifest Destiny; The Mexican-American War; The Compromise of 1850 | Sectional Conflict: Sectional Conflict: Regional Differences; Failure of Compromise; Election of 1860 and Secession | War & Reconstruction: Military Conflict in the Civil War; Government Policies During the Civil War; Reconstruction; Failure of Reconstruction",
    "Period 6 · 1865–1898 >> The West: Westward Expansion: Economic Development; Westward Expansion: Social and Cultural Development | Gilded Age: The 'New South'; Technological Innovation; The Rise of Industrial Capitalism; Labor in the Gilded Age; Immigration and Migration in the Gilded Age; Responses to Immigration; Development of the Middle Class; Reform in the Gilded Age; Controversies over the Role of Government; Politics in the Gilded Age",
    "Period 7 · 1890–1945 >> Progressives & Empire: Imperialism: Debates; The Spanish-American War; The Progressives | World War I & 1920s: World War I: Military and Diplomacy; World War I: Home Front; 1920s: Innovations in Communication and Technology; 1920s: Cultural and Political Controversies | Depression & WWII: The Great Depression; The New Deal; Interwar Foreign Policy; World War II: Mobilization; World War II: Military; Postwar Diplomacy",
    "Period 8 · 1945–1980 >> Cold War: The Cold War from 1945 to 1980; The Red Scare; Economy after 1945; Culture after 1945; Early Steps in the Civil Rights Movement (1940s and 1950s); America as a World Power; The Vietnam War | Society & Rights: The Great Society; The African American Civil Rights Movement (1960s); The Civil Rights Movement Expands; Youth Culture of the 1960s; The Environment and Natural Resources from 1968 to 1980; Society in Transition",
    "Period 9 · 1980–Present >> Politics: Reagan and Conservatism; The End of the Cold War | Global Age: A Changing Economy; Migration and Immigration in the 1990s and 2000s; Challenges of the 21st Century",
  ]};

  O["ap-world-history"] = { units: [
    "The Global Tapestry (c. 1200–1450) >> Asia: Developments in East Asia; Developments in Dar al-Islam; Developments in South and Southeast Asia | Elsewhere: State Building in the Americas; State Building in Africa; Developments in Europe; Comparison in the Period",
    "Networks of Exchange (c. 1200–1450) >> Trade Routes: The Silk Roads; The Mongol Empire and the Making of the Modern World; Exchange in the Indian Ocean; Trans-Saharan Trade Routes | Effects: Cultural Consequences of Connectivity; Environmental Consequences of Connectivity; Comparison of Economic Exchange",
    "Land-Based Empires (c. 1450–1750) >> Empires: Empires Expand; Empires: Administration; Empires: Belief Systems; Comparison in Land-Based Empires",
    "Transoceanic Interconnections (c. 1450–1750) >> Exploration: Technological Innovations; Exploration: Causes and Events; Columbian Exchange; Maritime Empires Established; Maritime Empires Maintained and Developed | Resistance & Society: Internal and External Challenges to State Power; Changing Social Hierarchies; Continuity and Change",
    "Revolutions (c. 1750–1900) >> Political: The Enlightenment; Nationalism and Revolutions | Industrial: Industrial Revolution Begins; Industrialization Spreads; Technology of the Industrial Age; Industrialization: Government's Role; Economic Developments and Innovations; Reactions to the Industrial Economy; Society and the Industrial Age; Continuity and Change in the Industrial Age",
    "Consequences of Industrialization (c. 1750–1900) >> Imperialism: Rationales for Imperialism; State Expansion; Indigenous Responses to State Expansion | Global Effects: Global Economic Development; Economic Imperialism; Causes of Migration in an Interconnected World; Effects of Migration; Causation in the Imperial Age",
    "Global Conflict (c. 1900–present) >> World War I: Shifting Power After 1900; Causes of World War I; Conducting World War I | Interwar & WWII: Economy in the Interwar Period; Unresolved Tensions After World War I; Causes of World War II; Conducting World War II; Mass Atrocities After 1900; Causation in Global Conflict",
    "Cold War & Decolonization (c. 1900–present) >> Cold War: Setting the Stage for the Cold War and Decolonization; The Cold War; Effects of the Cold War; Spread of Communism After 1900 | Decolonization: Decolonization After 1900; Newly Independent States; Global Resistance to Established Power Structures; End of the Cold War",
    "Globalization (c. 1900–present) >> Technology: Advances in Technology and Exchange After 1900; Technological Advances and Limitations After 1900: Disease; Technological Advances: Debates About the Environment | Economy & Society: Economics in the Global Age; Calls for Reform and Responses After 1900; Globalized Culture After 1900; Resistance to Globalization After 1900; Institutions Developing in a Globalized World",
  ]};

  O["ap-european-history"] = { units: [
    "Renaissance & Exploration (c. 1450–1648) >> Renaissance: Contextualizing Renaissance and Discovery; Italian Renaissance; Northern Renaissance | Exploration: The Printing Revolution; New Monarchies; Technological Advances and the Age of Exploration; Rivals on the World Stage; Colonial Expansion and Columbian Exchange; The Slave Trade; The Commercial Revolution",
    "Age of Reformation >> Reformation: Contextualizing the Age of Reformation; Luther and the Protestant Reformation; Protestant Reform Continues; Wars of Religion; The Catholic Reformation | Society: 16th-Century Society and Politics; Art of the 16th Century: Mannerism and Baroque Art",
    "Absolutism & Constitutionalism >> States: Contextualizing State Building; The Exercise of Absolutism; English Civil War and the Glorious Revolution; Continuities and Changes to Economic Practice; Economic Development and Mercantilism; The Dutch Golden Age; Balance of Power; Absolutist Approaches to Power",
    "Scientific, Philosophical & Political Developments >> Science: Contextualizing the Scientific Revolution; The Scientific Revolution | Enlightenment: The Enlightenment; 18th-Century Society and Demographics; 18th-Century Culture and Arts; Enlightened and Other Approaches to Power",
    "Conflict, Crisis & Reaction (Late 18th Century) >> Revolution: Contextualizing 18th-Century States; The Rise of Global Markets; Britain's Ascendancy; The French Revolution; The French Revolution's Effects; Napoleon's Rise, Dominance and Defeat; The Congress of Vienna; Romanticism",
    "Industrialization & Its Effects >> Industry: Contextualizing Industrialization; The Spread of Industry Throughout Europe; Second Wave Industrialization and Its Effects | Society: Social Effects of Industrialization; The Concert of Europe and European Conservatism; Reactions and Revolutions; Ideologies of Change and Reform Movements; 19th-Century Social Reform; Institutional Responses and Reform",
    "19th-Century Perspectives & Political Developments >> Nations: Contextualizing Change; Nationalism; National Unification and Diplomatic Tensions | Ideas & Empire: Darwinism, Social Darwinism; The Age of Progress and Modernity; New Imperialism: Motivations and Methods; Imperialism's Global Effects; 19th-Century Culture and Arts",
    "20th-Century Global Conflicts >> World War I: Contextualizing 20th-Century Global Conflicts; World War I; The Russian Revolution and Its Effects; Versailles Conference and Peace Settlement | Interwar & WWII: Global Economic Crisis; Fascism and Totalitarianism; Europe During the Interwar Years; World War II; The Holocaust; 20th-Century Cultural, Intellectual and Artistic Developments",
    "Cold War & Contemporary Europe >> Cold War: Contextualizing Cold War and Contemporary Europe; Rebuilding Europe; The Cold War; Two Super Powers Emerge; Postwar Nationalism, Ethnic Conflict and Atrocities; Contemporary Western Democracies; The Fall of Communism | Contemporary: 20th-Century Feminism; Decolonization; The European Union; Advances in Technology, Science and Medicine; Demographic Trends and Migration; Contemporary Culture and Arts",
  ]};

  O["ap-us-gov"] = { units: [
    "Foundations of American Democracy >> Ideals: Ideals of Democracy; Types of Democracy | Constitution: Government Power and Individual Rights; Challenges of the Articles of Confederation; Ratification of the U.S. Constitution; Principles of American Government | Federalism: Relationship Between the States and Federal Government; Constitutional Interpretations of Federalism; Federalism in Action",
    "Interactions Among Branches of Government >> Congress: Congress: The Senate and the House of Representatives; Structures, Powers and Functions of Congress; Congressional Behavior | Presidency: Roles and Powers of the President; Checks on the Presidency; Expansion of Presidential Power; Presidential Communication | Courts & Bureaucracy: The Judicial Branch; Legitimacy of the Judicial Branch; The Court in Action; Checks on the Judicial Branch; The Bureaucracy; Discretionary and Rule-Making Authority; Holding the Bureaucracy Accountable; Policy and the Branches of Government",
    "Civil Liberties & Civil Rights >> Liberties: The Bill of Rights; First Amendment: Freedom of Religion; First Amendment: Freedom of Speech; First Amendment: Freedom of the Press; Second Amendment: Right to Bear Arms; Amendments: Balancing Individual Freedom with Public Order and Safety; Selective Incorporation; Amendments: Due Process and the Rights of the Accused; Amendments: Due Process and the Right to Privacy | Rights: Social Movements and Equal Protection; Government Responses to Social Movements; Balancing Minority and Majority Rights; Affirmative Action",
    "American Political Ideologies & Beliefs >> Political Culture: American Attitudes About Government and Politics; Political Socialization; Changes in Ideology | Public Opinion: Influence of Political Events on Ideology; Measuring Public Opinion; Evaluating Public Opinion Data | Ideology & Policy: Ideologies of Political Parties; Ideology and Policymaking; Ideology and Economic Policy; Ideology and Social Policy",
    "Political Participation >> Voting: Voting Rights and Models of Voting Behavior; Voter Turnout | Parties & Groups: Political Parties; How and Why Political Parties Change and Adapt; Third-Party Politics; Interest Groups Influencing Policy Making; Groups Influencing Policy Outcomes | Elections & Media: Electing a President; Congressional Elections; Modern Campaigns; Campaign Finance; The Media; Changing Media",
  ]};

  O["ap-comparative-gov"] = { units: [
    "Political Systems, Regimes & Governments >> Concepts: Methods of Political Analysis; Sovereignty, Authority and Power; Political Systems and Regimes; Democratization; Political Legitimacy and Stability; Internal and External Forces | Case Studies: United Kingdom; Russia; China; Iran; Mexico; Nigeria",
    "Political Institutions >> Structures: Parliamentary, Presidential and Semi-Presidential Systems; Comparing Executives; Executive Term Limits; Removal of Executives; Comparing Legislatures; Legislative Independence | Courts: Comparing Judicial Systems; Judicial Independence",
    "Political Culture & Participation >> Culture: Civil Society; Political Culture; Political Ideologies; Political Values and Beliefs; Nature and Role of Political Participation; Forces Impacting Political Participation | Cleavages: Civil Rights and Liberties; Political and Social Cleavages; Changes to Cleavages",
    "Party & Electoral Systems and Citizen Organizations >> Elections: Electoral Systems and Rules; Objectives of Election Rules; Political Party Systems; Role of Political Parties | Organizations: Impact of Social Movements; Interest Groups (pluralist and corporatist); Social Movements and Interest Groups",
    "Political & Economic Changes & Development >> Economy: Impact of Global Economic Forces; Political Responses to Global Market Forces; Causes and Effects of Economic Liberalization | Policy: Social Policy and Social Welfare; Causes and Effects of Demographic Change; Impact of Natural Resources; Impact of Industrialization and Economic Development",
  ]};

  O["ap-african-american-studies"] = { units: [
    "Origins of the African Diaspora >> Africa: Interdisciplinary Approaches; African Geography; Early West African Societies; The Kingdom of Kush; City-States of the Swahili Coast; Great Zimbabwe; The Mali Empire; Women in West African Societies; Kongo and Christianity | First Contacts: Africans in Early Europe; Portuguese and Spanish Exploration",
    "Freedom, Enslavement & Resistance >> Middle Passage: The Transatlantic Slave Trade; The Middle Passage; Resistance on Slave Ships | Slavery: Communities of Enslaved People; Labor and the Economy; Gender and Slavery; Resistance Strategies; Maroon Societies; Haitian Revolution | Abolition: The Abolition Movement; Black Women's Abolitionist Writing; Fugitive Slave Narratives; The Underground Railroad",
    "The Practice of Freedom >> Reconstruction: Emancipation and the Civil War; Reconstruction and Black Politics; Jim Crow and Its Resistance; Black Institutions (HBCUs, churches, press) | Renaissance: The Great Migration; The New Negro Renaissance; Black Intellectual Traditions (Du Bois, Washington, Garvey); Black Feminism and Women's Clubs",
    "Movements & Debates >> Civil Rights: The Civil Rights Movement; Black Power; Black Arts Movement; Black Feminism | Contemporary: The African Diaspora Today; Reparations and Policy Debates; Black Lives Matter; Black Studies as a Discipline; Individual Research Project",
  ]};

  // ---------- Economics ----------
  O["ap-macroeconomics"] = { related: ["ap-microeconomics"], units: [
    "Basic Economic Concepts >> Scarcity: Scarcity; Opportunity Cost and the Production Possibilities Curve; Comparative Advantage and Gains from Trade | Markets: Demand; Supply; Market Equilibrium, Disequilibrium and Changes in Equilibrium",
    "Economic Indicators & the Business Cycle >> Output: The Circular Flow and GDP; Limitations of GDP | Unemployment & Inflation: Unemployment; Price Indices and Inflation; Costs of Inflation; Real vs. Nominal GDP | The Cycle: Business Cycles",
    "National Income & Price Determination >> Spending: Aggregate Demand (AD); Multipliers | Supply: Short-Run Aggregate Supply (SRAS); Long-Run Aggregate Supply (LRAS) | Equilibrium: Equilibrium in the AD-AS Model; Changes in the AD-AS Model in the Short Run; Long-Run Self-Adjustment; Fiscal Policy; Automatic Stabilizers",
    "Financial Sector >> Money: Financial Assets; Nominal vs. Real Interest Rates; Definition, Measurement and Functions of Money; Banking and the Expansion of the Money Supply | Monetary Policy: The Money Market; Monetary Policy; The Loanable Funds Market",
    "Long-Run Consequences of Stabilization Policies >> Phillips Curve: Fiscal and Monetary Policy Actions in the Short Run; The Phillips Curve; Money Growth and Inflation | Growth: Government Deficits and the National Debt; Crowding Out; Economic Growth; Public Policy and Economic Growth",
    "Open Economy: International Trade & Finance >> Trade: Balance of Payments Accounts | Exchange Rates: Exchange Rates; The Foreign Exchange Market; Effect of Changes in Policies and Economic Conditions on the Foreign Exchange Market; Changes in the Foreign Exchange Market and Net Exports; Real Interest Rates and International Capital Flows",
  ]};

  O["ap-microeconomics"] = { related: ["ap-macroeconomics"], units: [
    "Basic Economic Concepts >> Choices: Scarcity; Resource Allocation and Economic Systems; Production Possibilities Curve | Trade & Behavior: Comparative Advantage and Trade; Cost-Benefit Analysis; Marginal Analysis and Consumer Choice",
    "Supply & Demand >> Demand & Supply: Demand; Supply; Price Elasticity of Demand; Price Elasticity of Supply; Other Elasticities | Markets: Market Equilibrium and Consumer and Producer Surplus; Market Disequilibrium and Changes in Equilibrium; The Effects of Government Intervention in Markets; International Trade and Public Policy",
    "Production, Cost & the Perfect Competition Model >> Costs: The Production Function; Short-Run Production Costs; Long-Run Production Costs; Types of Profit | Competition: Profit Maximization; Firms' Short-Run Decisions to Produce and Long-Run Decisions to Enter or Exit a Market; Perfect Competition",
    "Imperfect Competition >> Monopoly: Introduction to Imperfectly Competitive Markets; Monopoly; Price Discrimination | Other Structures: Monopolistic Competition; Oligopoly and Game Theory",
    "Factor Markets >> Labor: Introduction to Factor Markets; Changes in Factor Demand and Factor Supply; Profit-Maximizing Behavior in Perfectly Competitive Factor Markets; Monopsonistic Markets",
    "Market Failure & the Role of Government >> Externalities: Socially Efficient and Inefficient Market Outcomes; Externalities; Public and Private Goods | Policy: The Effects of Government Intervention in Different Market Structures; Inequality",
  ]};

  // ---------- English ----------
  const langUnit = (n, focus) => `Unit ${n} >> Rhetorical Situation: ${focus[0]} | Claims & Evidence: ${focus[1]} | Reasoning & Organization: ${focus[2]} | Style: ${focus[3]}`;
  O["ap-english-language"] = { units: [
    langUnit(1, ["Exigence, purpose and audience; The rhetorical situation of a text", "Claims and evidence; Identifying a writer's claim", "How evidence supports reasoning", "Word choice and its relationship to the audience"]),
    langUnit(2, ["Audience's beliefs, values and needs; Building credibility", "Types of evidence (anecdote, data, expert testimony)", "Line of reasoning; Organizing evidence", "Descriptive words and tone"]),
    langUnit(3, ["Analyzing a writer's choices for the audience", "Qualifying a claim; Commentary connecting evidence to claims", "Thesis and line of reasoning; Writing a thesis", "Precise word choice"]),
    langUnit(4, ["Introductions and conclusions; Engaging the audience", "Developing commentary", "Methods of development: narration, cause-effect, comparison, definition", "Syntax and sentence structure"]),
    langUnit(5, ["How writers adjust to audiences", "Developing complex arguments", "Transitions and cohesion; Modifiers", "Coordination and subordination"]),
    langUnit(6, ["Bias and perspective", "Sources: synthesis of multiple sources; Citing sources", "Developing an argument using sources", "Tone and shifts in tone"]),
    langUnit(7, ["Complexity in rhetorical situations", "Counterarguments and concessions; Rebuttals", "Organizing complex arguments", "Style for a purpose"]),
    langUnit(8, ["Changes in tone for audience", "Comparisons and contrasting evidence", "Developing a line of reasoning across a whole piece", "Comparisons, figures of speech and their effects"]),
    langUnit(9, ["Analyzing complex rhetorical situations; Exam preparation", "Synthesis, rhetorical analysis and argument essays", "Refining a line of reasoning; Timed writing", "Revising for style, conventions and clarity"]),
  ]};

  const litUnit = (n, kind, topics) => `Unit ${n} · ${kind} >> ${topics}`;
  O["ap-english-literature"] = { units: [
    litUnit(1, "Short Fiction I", "Character: Character description and perspective | Setting: Setting and its relationship to character | Structure: Plot and sequence of events | Narration: Narrator and speaker | Writing: Developing a thesis about a text"),
    litUnit(2, "Poetry I", "Character & Setting in Poetry: Speaker and its relationship to the poem | Structure: Structure of poems, line breaks, stanzas | Figurative Language: Words with multiple meanings; Similes and metaphors"),
    litUnit(3, "Longer Fiction or Drama I", "Character: Complex characters, motives and contrasts | Setting & Structure: Setting in longer works; Contrasts and juxtaposition | Narration: Narrator reliability | Writing: Literary argument with evidence"),
    litUnit(4, "Short Fiction II", "Character: Changes in character and dynamic arcs | Structure: Pacing, tension, foreshadowing | Narration: Point of view and perspective; Unreliable narrators | Figurative Language: Symbols and imagery"),
    litUnit(5, "Poetry II", "Structure: Closed and open forms (sonnet, villanelle, free verse) | Figurative Language: Extended metaphor; Conceit; Personification; Allusion | Writing: Analyzing contrasts and shifts"),
    litUnit(6, "Longer Fiction or Drama II", "Character: Foils and groups of characters | Structure: Non-linear plots; Flashback; Subplots | Narration: Stream of consciousness; Multiple narrators | Writing: Commentary that explains complexity"),
    litUnit(7, "Short Fiction III", "Character: Inconsistencies and ambiguity in character | Setting: Symbolic settings | Narration: Shifts in perspective | Writing: Line of reasoning and sophistication"),
    litUnit(8, "Poetry III", "Structure: Tension between form and content | Figurative Language: Ambiguity and multiple interpretations | Writing: Comparing poems; Timed poetry analysis essays"),
    litUnit(9, "Longer Fiction or Drama III", "Character & Theme: Characters representing values and ideas | Structure: Contrasts that create meaning | Narration: Irony; Dramatic irony; Ambiguity | Writing: Literary argument essay and exam preparation"),
  ]};

  // ---------- World Languages (six College Board themes) ----------
  const themes = [
    ["Families in Different Societies", "Families and Communities: Family structures; Customs and traditions; Childhood and adolescence; Citizenship"],
    ["The Influence of Language & Culture on Identity", "Personal and Public Identities: Language and identity; Alienation and assimilation; Heroes and historical figures; Nationalism and patriotism; Beliefs and values"],
    ["Influences of Beauty & Art", "Beauty and Aesthetics: Visual and performing arts; Architecture; Literature; Ideals of beauty; Defining creativity"],
    ["How Science & Technology Affect Our Lives", "Science and Technology: Access to technology; Effects of technology on self and society; Health care and medicine; Innovations; Ethical questions"],
    ["Factors That Impact the Quality of Life", "Contemporary Life: Education and careers; Entertainment, travel and leisure; Housing; Holidays and celebrations; Rites of passage"],
    ["Environmental, Political & Societal Challenges", "Global Challenges: Economic issues; Environmental issues; Health issues; Human rights; Peace and war; Social conscience"],
  ];
  const skills = "Interpretive Communication: Reading authentic print and audio texts; Visual and audiovisual sources | Interpersonal Communication: Email reply; Simulated conversation | Presentational Communication: Argumentative essay; Cultural comparison";
  const langCourse = (extra) => ({ units: themes.map(([t, d]) => `${t} >> ${d} | ${skills}${extra ? " | " + extra : ""}`) });
  O["ap-spanish-language"] = langCourse();
  O["ap-french"] = langCourse();
  O["ap-german"] = langCourse();
  O["ap-italian"] = langCourse();
  O["ap-chinese"] = langCourse("Characters: Simplified and traditional characters; Pinyin and tones");
  O["ap-japanese"] = langCourse("Writing System: Hiragana, katakana and kanji; Politeness levels (keigo)");

  O["ap-spanish-literature"] = { units: [
    "La época medieval >> Obras: Romance de la pérdida de Alhama; Don Juan Manuel, Conde Lucanor (Exemplo XXXV) | Análisis: Temas y estilo medievales; Contexto histórico",
    "El siglo XVI >> Obras: Lazarillo de Tormes (Tratados 1, 2, 3, 7); Garcilaso de la Vega, Soneto XXIII; Hernán Cortés and the conquest (Cartas de relación) | Análisis: Picaresca; Renacimiento",
    "El siglo XVII >> Obras: Miguel de Cervantes, Don Quijote (selections); Sor Juana Inés de la Cruz, 'Hombres necios que acusáis'; Luis de Góngora, 'Mientras por competir con tu cabello'; Lope de Vega | Análisis: Barroco; Teatro del Siglo de Oro",
    "La literatura romántica, realista y naturalista >> Obras: José de Espronceda, 'Canción del pirata'; Gustavo Adolfo Bécquer, Rima LIII; Emilia Pardo Bazán, 'Las medias rojas'; José Martí, 'Nuestra América' | Análisis: Romanticismo; Realismo; Naturalismo",
    "La Generación del 98 y el modernismo >> Obras: Rubén Darío, 'A Roosevelt'; Miguel de Unamuno, San Manuel Bueno, mártir; Antonio Machado, 'He andado muchos caminos' | Análisis: Modernismo; Crisis de identidad nacional",
    "Teatro y poesía del siglo XX >> Obras: Federico García Lorca, La casa de Bernarda Alba; Pablo Neruda, 'Walking around'; Julia de Burgos, 'A Julia de Burgos'; Nicolás Guillén, 'Balada de los dos abuelos' | Análisis: Vanguardias; Voz femenina; Identidad afrocaribeña",
    "El boom latinoamericano >> Obras: Jorge Luis Borges, 'Borges y yo' and 'El Sur'; Julio Cortázar, 'La noche boca arriba'; Gabriel García Márquez, 'La siesta del martes'; Juan Rulfo, 'No oyes ladrar los perros'; Horacio Quiroga, 'El hijo' | Análisis: Realismo mágico; Lo fantástico",
    "Escritores contemporáneos >> Obras: Rosa Montero, 'Como la vida misma'; Isabel Allende, 'Dos palabras'; Tomás Rivera, '...y no se lo tragó la tierra'; Sabine Ulibarrí, 'Mi caballo mago'; Dolores Prida | Análisis: Literatura chicana y latina en Estados Unidos; Comparación de textos",
  ]};

  O["ap-latin"] = { units: [
    "Vergil, Aeneid Book 1 >> Text: Book 1 lines 1–209 (proem, storm, landing at Libya) | Skills: Dactylic hexameter and scansion; Translation; Literary devices; Roman values (pietas, fatum)",
    "Caesar, De Bello Gallico Book 1 >> Text: Book 1 chapters 1–7 (Gaul described, the Helvetii) | Skills: Historical narrative; Indirect statement; Ablative absolute; Caesar's self-presentation",
    "Vergil, Aeneid Book 2 >> Text: Book 2 lines 40–56, 201–249, 268–297 (Laocoön, the Trojan horse, Hector's ghost) | Skills: Imagery and foreshadowing; Contextual analysis",
    "Caesar, De Bello Gallico Book 4 >> Text: Book 4 chapters 24–35 (invasion of Britain) | Skills: Military narrative; Purpose and result clauses; Comparing Roman and Gallic culture",
    "Vergil, Aeneid Book 4 >> Text: Book 4 lines 160–218, 259–361, 659–705 (Dido and Aeneas) | Skills: Character analysis; Tragedy and duty; Speeches",
    "Caesar, De Bello Gallico Book 5 >> Text: Book 5 chapters 24–48 (revolt of Ambiorix, Cicero's camp) | Skills: Subjunctive uses; Historical context and bias",
    "Vergil, Aeneid Book 6 >> Text: Book 6 lines 450–476, 847–899 (Dido in the underworld, Rome's mission) | Skills: Epic themes; Augustan context",
    "Caesar, De Bello Gallico Book 6 >> Text: Book 6 chapters 13–20 (customs of the Gauls and Germans, druids) | Skills: Ethnography; Sight-reading; Analytical essay",
  ]};

  // ---------- Arts ----------
  O["ap-art-history"] = { units: [
    "Global Prehistory (30,000–500 BCE) >> Works: Apollo 11 Stones; Great Hall of the Bulls (Lascaux); Camelid sacrum; Running horned woman; Beaker with ibex motifs; Anthropomorphic stele; Jade cong; Stonehenge; The Ambum Stone; Tlatilco female figurine; Terra cotta fragment | Themes: Human expression; Ritual and early materials",
    "Ancient Mediterranean (3500 BCE–300 CE) >> Near East & Egypt: White Temple and ziggurat; Statues of votive figures; Standard of Ur; Code of Hammurabi; Lamassu; Palette of King Narmer; Seated scribe; Great Pyramids and Sphinx; King Menkaura and queen; Temple of Amun-Re; Mortuary temple of Hatshepsut; Akhenaton, Nefertiti and daughters; Tutankhamun's tomb; Last judgment of Hunefer | Greece & Rome: Athenian agora; Anavysos Kouros; Peplos Kore; Doryphoros; Acropolis; Grave stele of Hegeso; Winged Victory of Samothrace; Great Altar of Zeus; House of the Vettii; Alexander Mosaic; Seated boxer; Head of a Roman patrician; Augustus of Prima Porta; Colosseum; Forum of Trajan; Pantheon; Ludovisi Battle Sarcophagus",
    "Early Europe & Colonial Americas (200–1750 CE) >> Medieval: Catacomb of Priscilla; Santa Sabina; Rossano Gospels; Hagia Sophia; Merovingian looped fibulae; Lindisfarne Gospels; Chartres Cathedral; Bayeux Tapestry; Arena (Scrovegni) Chapel | Renaissance & Baroque: Ghent Altarpiece; David (Donatello); Arnolfini Portrait; Last Supper; Sistine Chapel; School of Athens; Isenheim Altarpiece; Venus of Urbino; Calling of Saint Matthew; Las Meninas; Versailles; Screen with the Siege of Belgrade",
    "Later Europe & Americas (1750–1980 CE) >> 18th–19th Century: The Swing; Monticello; Oath of the Horatii; Self-Portrait (Vigée Le Brun); Y no hai remedio (Goya); Liberty Leading the People; The Oxbow; Slave Ship; Olympia; The Saint-Lazare Station; The Starry Night; The Coiffure | Modernism: Les Demoiselles d'Avignon; The Kiss (Klimt); Goldfish; Self-Portrait with Thorn Necklace; Fallingwater; Woman I; Marilyn Diptych; Spiral Jetty",
    "Indigenous Americas (1000 BCE–1980 CE) >> Mesoamerica & Andes: Chavín de Huántar; Mesa Verde cliff dwellings; Yaxchilán; Great Serpent Mound; Templo Mayor; Ruler's feather headdress; City of Cusco; Maize cobs; Machu Picchu; All-T'oqapu tunic | North America: Bandolier bag; Transformation mask; Painted elk hide; Black-on-black ceramic vessel",
    "Africa (1100–1980 CE) >> Works: Conical tower and circular wall of Great Zimbabwe; Great Mosque of Djenné; Wall plaque from Oba's palace; Sika dwa kofi (Golden Stool); Ndop; Power figure (Nkisi n'kondi); Female (Pwo) mask; Portrait mask (Mblo); Bundu mask; Ikenga; Lukasa; Aka elephant mask; Reliquary figure (byeri); Veranda post of enthroned king and senior wife (Olowe of Ise)",
    "West & Central Asia (500 BCE–1980 CE) >> Works: Petra, Jordan; Buddha (Bamiyan); The Kaaba; Jowo Rinpoche; Dome of the Rock; Great Mosque (Isfahan); Folio from a Qur'an; Basin (Baptistère de Saint Louis); Bahram Gur Fights the Karg; The Court of Gayumars; The Ardabil Carpet",
    "South, East & Southeast Asia (300 BCE–1980 CE) >> Works: Great Stupa at Sanchi; Terra cotta warriors; Funeral banner of Lady Dai; Longmen caves; Gold and jade crown; Todai-ji; Borobudur Temple; Angkor Wat; Lakshmana Temple; Travelers among Mountains and Streams; Shiva as Lord of Dance; Night Attack on the Sanjô Palace; The David Vases; Portrait of Sin Sukju; Forbidden City; Ryoan-ji; Jahangir Preferring a Sufi Shaikh to Kings; Taj Mahal; White and Red Plum Blossoms; Under the Wave off Kanagawa; Chairman Mao en Route to Anyuan",
    "The Pacific (700–1980 CE) >> Works: Nan Madol; Moai on platform (ahu); 'Ahu 'ula (feather cape); Staff god; Female deity; Buk (mask); Hiapo (tapa); Tamati Waka Nene; Navigation chart; Malagan display and mask; Presentation of Fijian mats and tapa cloths to Queen Elizabeth II",
    "Global Contemporary (1980 CE–Present) >> Works: The Gates; Vietnam Veterans Memorial; Horn Players; Summer Trees; Androgyne III; A Book from the Sky; Pink Panther; Untitled #228; Dancing at the Louvre; Trade (Gifts for Trading Land with White People); Earth's Creatures; Rebellious Silence; En la Barberia no se Llora; Pisupo Lua Afe; Electronic Superhighway; The Crossing; Guggenheim Museum Bilbao; Pure Land; Lying with the Wolf; Darkytown Rebellion; The Swing (after Fragonard); Old Man's Cloth; Stadia II; Preying Mantra; Shibboleth; MAXXI; Kui Hua Zi (Sunflower Seeds)",
  ]};

  O["ap-music-theory"] = { units: [
    "Music Fundamentals I >> Pitch: Pitch and pitch notation; Half and whole steps; Major scales and scale degrees; Major key signatures | Rhythm: Rhythm and meter; Simple and compound meter; Rhythmic patterns; Tempo and expressive elements",
    "Music Fundamentals II >> Minor: Minor scales (natural, harmonic, melodic); Minor key signatures; Relative and parallel keys; Other scales (chromatic, whole-tone, pentatonic) | Melody & Texture: Intervals (size and quality); Interval inversion; Transposing instruments; Timbre; Melodic features; Texture",
    "Music Fundamentals III >> Chords: Triads and triad qualities; Seventh chords; Chord inversions and figured bass; Roman numeral analysis | Harmony: Diatonic chords in major and minor keys",
    "Harmony & Voice Leading I >> Voice Leading: Chord function; Four-part SATB writing; Voice-leading rules (parallel fifths and octaves); Root-position triads | Cadences: Authentic, plagal, half and deceptive cadences; Phrase and period",
    "Harmony & Voice Leading II >> Progressions: Predominant function (ii, IV); First-inversion triads; Second-inversion (6/4) triads; Harmonic rhythm | Writing: Realizing figured bass; Harmonizing a melody",
    "Harmony & Voice Leading III >> Embellishments: Nonchord tones (passing, neighbor, suspension, appoggiatura, escape tone, anticipation, pedal) | Melody: Motives and motivic transformation; Melodic sequence; Harmonic sequence",
    "Harmony & Voice Leading IV >> Secondary Function: Secondary dominants; Secondary leading-tone chords; Tonicization | Modulation: Closely related keys; Pivot-chord modulation",
    "Modes & Form >> Modes: Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Locrian | Form: Phrase structure; Binary and ternary forms; Strophic and through-composed; Rondo and sonata (overview)",
  ]};

  const portfolio = (medium, ideas) => ({ units: [
    `Inquiry & Investigation >> Questions: Developing a guiding question; Researching artists and sources; Sketchbook practice | ${medium}: ${ideas}`,
    "Practice, Experimentation & Revision >> Process: Experimenting with materials and approaches; Revising based on feedback; Documenting process | Reflection: Critique and self-assessment",
    "Materials, Processes & Ideas >> Making: Choosing materials for meaning; Technical skill and craft; Synthesizing materials, processes and ideas",
    "Elements & Principles of Design >> Elements: Point, line, shape, plane, form, space, texture, color, value | Principles: Unity, variety, rhythm, movement, proportion, scale, balance, emphasis, contrast, repetition, figure-ground",
    "Sustained Investigation (60%) >> Portfolio: 15 images of works and process; Inquiry, practice, experimentation and revision; Written identification of the question and process",
    "Selected Works (40%) >> Portfolio: 5 works that demonstrate synthesis of materials, processes and ideas; Writing about ideas and materials; Final portfolio review",
  ]});
  O["ap-2d-art"] = portfolio("2-D Design", "Graphic design; Photography; Collage; Printmaking; Digital imaging; Fashion illustration");
  O["ap-3d-art"] = portfolio("3-D Design", "Sculpture; Ceramics; Architectural models; Jewelry; Installation; Fiber arts");
  O["ap-drawing"] = portfolio("Drawing", "Mark-making; Line quality; Light and shade; Rendering of form; Composition; Illusion of depth");

  // ---------- Capstone ----------
  O["ap-seminar"] = { units: [
    "Question & Explore >> Inquiry: Identifying a problem or issue; Developing questions; Strategies for searching | Sources: Evaluating relevance and credibility; Perspectives and lenses",
    "Understand & Analyze >> Arguments: Reading critically; Identifying claims, reasoning and evidence; Explaining the argument's line of reasoning | Context: Analyzing the author's purpose and audience",
    "Evaluate Multiple Perspectives >> Perspectives: Comparing arguments; Identifying bias; Implications and consequences | Synthesis: Connecting perspectives across sources",
    "Synthesize Ideas >> Argument: Formulating a well-reasoned argument; Using evidence; Attributing and citing sources; Plagiarism and academic integrity | Solutions: Proposing resolutions and solutions",
    "Team, Transform & Transmit >> Collaboration: Team project and presentation (Performance Task 1) | Communication: Individual research-based essay and presentation (Performance Task 2); Delivery and media | Exam: End-of-course exam",
  ]};
  O["ap-research"] = { units: [
    "Question & Explore >> Topic: Selecting a topic; Narrowing a research question; Literature review strategies | Ethics: Research ethics and IRB; Informed consent",
    "Understand & Analyze >> Methods: Research methods (qualitative, quantitative, mixed); Data collection instruments; Sampling | Literature: Situating research within a scholarly conversation",
    "Evaluate Multiple Perspectives >> Analysis: Analyzing data; Limitations and validity; Alternative interpretations",
    "Synthesize Ideas >> Writing: Academic paper (4,000–5,000 words); Discussing findings and implications; New understanding",
    "Team, Transform & Transmit >> Presentation: Presentation and oral defense; Process and reflection portfolio",
  ]};
})();
