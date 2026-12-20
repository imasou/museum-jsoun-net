// @ts-check
// Your palace. Each module is a building; each week is a floor of it, week 1 on
// the ground floor, with stairs between the floors. Loci are placed around each
// floor clockwise, in the order listed: that order is your route.
//
// module: name, hue (its colour), weeks
// week:   name, blocks (optional): extra steps and platforms, { x, z, w, d, h }
//         measured from the floor's centre. You walk up anything 0.45 high or
//         less; jump (space) for taller ones.
// locus:  title (the cue), shape, color (optional hex like 0xff2e88; neon by
//         default), image (the vivid picture), recall (what it stands for)
// shapes: book  open  page  stack
//
// Maths Year 2 (Engineering Mathematics 2, term 1), ported from the Obsidian
// vault: one floor per week note, one item per topic note. The pictures are
// made up as memory cues; the recall text comes from the notes.
/** @type {import("./modules.js").Module[]} */
export const MODULES = [
  {
    name: "maths year 2",
    hue: 0.58,
    weeks: [
      {
        name: "week 1: ODE refresher",
        loci: [
          {
            title: "ODE terminology",
            shape: "book",
            image:
              "A ladder whose rungs are derivatives; the top rung's number is the order, and a rung squared or wrapped in cos snaps the ladder (non-linear).",
            recall:
              "Order = highest derivative. Linear: y and its derivatives only to the first power, no products (no y·y′, no cos y). Homogeneous: RHS = 0. IVP: conditions at one point; BVP: at two. General solution of an n-th order ODE has n constants.",
          },
          {
            title: "Newton's law of cooling",
            shape: "open",
            image:
              "A mug of tea sliding down an exponential slide that flattens out exactly at room temperature.",
            recall:
              "dθ/dt = −k(θ − θs), θ(0) = θ0, k > 0. Separable: θ(t) = θs + (θ0 − θs)e^(−kt). Exponential decay towards θs, time constant 1/k.",
          },
          {
            title: "separation of variables (ODEs)",
            shape: "page",
            image:
              "A butcher's cleaver splitting the equation so every y lands on the left board and every x on the right.",
            recall:
              "Works when dy/dx = f(x)·g(y) (a product, not a sum). ∫dy/g(y) = ∫f(x)dx + C, then apply the IC. Dividing by g(y) loses constant solutions with g(y) = 0. Exam: y′ = 2t(y+2), y(0)=1 ⇒ y = 3e^(t²) − 2.",
          },
          {
            title: "exact equations",
            shape: "stack",
            image:
              "The product rule wearing a cheap disguise: peel off the moustache and it's d/dx(f·y).",
            recall:
              "f(x)y′ + f′(x)y = g(x) ⇔ d/dx(f(x)y) = g(x) ⇒ f(x)y = ∫g dx. Form 2: M + N·y′ = 0 is exact if ∂M/∂y = ∂N/∂x; then solution is ψ(x,y) = C with ψx = M, ψy = N.",
          },
          {
            title: "integrating factor",
            shape: "book",
            image:
              "A magic multiplier e^(∫f) poured over the equation turns the left side into one neat derivative.",
            recall:
              "Standard form y′ + f(x)y = g(x). I.F. = e^(∫f dx) (no constant). Then (I.F.·y)′ = I.F.·g, so I.F.·y = ∫I.F.·g dx + C. Exam: y′ = t+1−y, y(0)=2 ⇒ y = t + 2e^(−t).",
          },
          {
            title: "RC high-cut filter",
            shape: "open",
            image:
              "A bouncer at 159 Hz lets low notes into the club and throws the high ones out.",
            recall:
              "R dq/dt + q/C = vi e^(jωt). |vC|/|vi| = 1/√(1 + (RCω)²). High-cut where ratio = 1/√2: ωhc = 1/RC. R = 1 kΩ, C = 1 µF ⇒ ωhc = 1000 rad/s, fhc ≈ 159 Hz. Low frequencies pass, high are cut.",
          },
          {
            title: "second-order linear ODEs",
            shape: "page",
            image:
              "Three doors for the auxiliary equation's roots: two separate rooms, one double room, and a spiral staircase of cos and sin.",
            recall:
              "y = y_cf + y_p. Auxiliary ak² + bk + c = 0. Distinct real: Ae^(k1x) + Be^(k2x). Repeated: (A + Bx)e^(kx). Complex α ± iβ: e^(αx)(A cos βx + B sin βx). Apply ICs to y_cf + y_p, not y_cf alone.",
          },
          {
            title: "particular integrals",
            shape: "stack",
            image:
              "A costume shop where the trial function always dresses like the right-hand side, cos never without its partner sin.",
            recall:
              "Try the form of f(x): constant → k; ax+b → Ax+B (not Ax); cos/sin kx → A cos kx + B sin kx; e^(kx) → Ae^(kx); if already in y_cf, multiply by x. e.g. y″−y′−6y = e^(2x) ⇒ y_p = −¼e^(2x).",
          },
        ],
      },
      {
        name: "week 2: laplace transform",
        loci: [
          {
            title: "heaviside step",
            shape: "book",
            image:
              "A light switch that flicks on at t = a and drags the whole graph right with it.",
            recall:
              "u(t−a) = 0 for t < a, 1 for t ≥ a. Pulse on [a,b): u(t−a) − u(t−b). L{u(t)} = 1/s, L{u(t−a)} = e^(−as)/s, L{f(t−a)u(t−a)} = e^(−as)F(s). Rewrite g(t) in terms of (t−a) first, e.g. t·u(t−2) → e^(−2s)(1/s² + 2/s).",
          },
          {
            title: "laplace transform",
            shape: "open",
            image:
              "A machine eating functions of time and spitting out functions of s, with a table of recipes taped to its side.",
            recall:
              "F(s) = ∫₀^∞ f(t)e^(−st) dt. Table: 1/s, n!/s^(n+1), 1/(s+a), a/(s²+a²), s/(s²+a²). First shift: e^(−at)f → F(s+a). L{f′} = sF − f(0), L{f″} = s²F − sf(0) − f′(0), L{tf} = −F′(s). Inverse: partial fractions, complete the square, read off the table.",
          },
          {
            title: "partial fractions",
            shape: "page",
            image:
              "A fraction smashed with a hammer into neat little pieces, each one matching a line of the Laplace table.",
            recall:
              "Make it proper first (divide). (x−r) → A/(x−r); (x−r)^m → A1/(x−r) + … + Am/(x−r)^m; irreducible quadratic → (Bx+C)/(x²+px+q). Cover-up: put x = each root; compare coefficients for the rest. e.g. 1/((s+1)²(s+3)) = −¼/(s+1) + ½/(s+1)² + ¼/(s+3).",
          },
          {
            title: "dirac delta",
            shape: "stack",
            image:
              "A hammer blow so thin it has no width, yet always hits with an area of exactly one.",
            recall:
              "δ(t−d) = 0 for t ≠ d, ∫δ dt = 1. Sifting: ∫f(t)δ(t−d)dt = f(d). L{δ(t−d)} = e^(−sd), L{δ} = 1. δ*f = f. Response to δ with zero ICs = impulse response h(t). e.g. x″+4x = δ(t−2) ⇒ x = ½ sin(2(t−2))u(t−2).",
          },
        ],
      },
      {
        name: "week 3: laplace for ODEs and systems",
        loci: [
          {
            title: "solving ODEs with laplace",
            shape: "book",
            image:
              "A three-stage conveyor belt: transform, do the algebra, transform back, with the initial conditions already riding on it.",
            recall:
              "1. Transform both sides using L{y′} = sY − y(0), L{y″} = s²Y − sy(0) − y′(0). 2. Solve for Y(s). 3. Partial fractions and invert. ICs are built in; steps and impulses are easy. Exam: x″+4x′+3x = e^(−t), zero ICs ⇒ x = −¼e^(−t) + ½te^(−t) + ¼e^(−3t).",
          },
          {
            title: "RC charging by laplace",
            shape: "open",
            image:
              "A capacitor filling like a bath that slows as it nears the brim.",
            recall:
              "R dq/dt + q/C = v0 u(t), q(0) = 0 ⇒ Q = Cv0(1/s − 1/(s + 1/RC)) ⇒ q(t) = Cv0(1 − e^(−t/RC))u(t). A pulse F0[u(t) − u(t−a)] gives F0(1 − e^(−as))/s: solve the undelayed part, subtract it delayed by a.",
          },
          {
            title: "systems of ODEs",
            shape: "page",
            image:
              "Cramer stands at a blackboard swapping columns of a 2×2 determinant to free X and Y.",
            recall:
              "Transform every equation with its ICs, solve the algebraic system (Cramer: X = Δx/Δ, Y = Δy/Δ), partial fractions, invert. e.g. x′ = y, y′ = x, x(0)=1, y(0)=0 ⇒ Δ = s²−1, X = s/(s²−1), Y = 1/(s²−1) ⇒ x = cosh t, y = sinh t.",
          },
          {
            title: "coupled masses",
            shape: "stack",
            image:
              "Two masses on springs dancing to two tunes at once, ω = √2 and ω = √6, forever.",
            recall:
              "Coupled 2nd-order ODEs: after Cramer, partial fractions in s² give terms like s/(s²+2) and √6/(s²+6), so y1 = cos √2t + sin √6t: a superposition of two normal modes; undamped ⇒ vibrates forever. Coupled circuit with 100 V step: currents tend to steady state (final value lim s→0 of sI(s)).",
          },
        ],
      },
      {
        name: "week 4: convolution, transfer fns",
        loci: [
          {
            title: "convolution",
            shape: "book",
            image:
              "A cardboard cut-out flipped over and slid across another graph, the overlap shaded as it goes.",
            recall:
              "(f*g)(t) = ∫₀^t f(t−x)g(x)dx, commutative. Theorem: L{f*g} = F(s)G(s). Flip and slide; width of f*g = width f + width g. e.g. t * t² = t⁴/12. δ*f = f; δ(t−t1)*f = f(t−t1).",
          },
          {
            title: "sampling and aliasing",
            shape: "open",
            image:
              "A film of a wagon wheel spinning backwards because the camera blinks too slowly.",
            recall:
              "Sampling = multiplying by an impulse train ⇒ spectrum replicated every fs. If fs < 2B the copies overlap: aliasing, high frequencies pose as low. Nyquist: fs > 2fmax, or low-pass filter first (e.g. RC high-cut).",
          },
          {
            title: "transfer functions",
            shape: "page",
            image:
              "A black box that, struck once with a hammer, rings with the answer to every possible input.",
            recall:
              "h̃(s) = ỹ(s)/f̃(s) with zero ICs = 1/(as²+bs+c). Impulse response h(t) = L⁻¹{h̃}. Any input: y = h * f. Systems in series multiply: ỹ = G1G2f̃. Poles in the left half-plane ⇒ stable. e.g. y″+3y′+2y = f ⇒ h = e^(−t) − e^(−2t).",
          },
        ],
      },
      {
        name: "week 5: numerical methods",
        loci: [
          {
            title: "initial value problems",
            shape: "book",
            image:
              "A starting flag at t = 0 and a rulebook for each step forward.",
            recall:
              "An IVP = a model (dy/dt = f(t,y)) + an initial value y(0) = y0. Numerical solution: y_n ≈ y(nh) at t_n = nh. Methods differ only in how one step uses the ODE. Two accuracy questions: how good is the model, how good is the method.",
          },
          {
            title: "euler's method",
            shape: "open",
            image:
              "A walker who only ever looks at the slope under their feet, then strides off in a straight line.",
            recall:
              "y_{n+1} = y_n + h f(t_n, y_n). Explicit. Local error O(h²) per step, global O(h): first order. e.g. y′ = −y + x + 1, y(0)=1, h=0.2: y = 1, 1, 1.04, 1.112. Logistic y′ = ry(1−y) goes wrong beyond hr = 2 (period-2, then chaos).",
          },
          {
            title: "trapezium method",
            shape: "page",
            image:
              "A chord laid across the curve like a plank, leaning on both ends of the step.",
            recall:
              "y_{n+1} = y_n + (h/2)(f(t_n, y_n) + f(t_{n+1}, y_{n+1})). Implicit: y_{n+1} on both sides, rearrange (linear f) or iterate. O(h³) per step, second order. e.g. y′ = 2 − 2y, h = 0.1 ⇒ 1.1y_{n+1} = 0.9y_n + 0.2.",
          },
          {
            title: "order and stability",
            shape: "stack",
            image:
              "Halve the stride: Euler's error halves, trapezium's quarters; and Euler trips and explodes on a stiff hill.",
            recall:
              "Error ≈ Ch^p ⇒ order p (slope on log–log). Euler 1st, trapezium 2nd. Stability for y′ = −ky: Euler factor 1 − hk, needs hk < 2; trapezium (1 − hk/2)/(1 + hk/2), stable for every h. e.g. i′ = 1000 − 100i, h = 0.025: Euler blows up.",
          },
        ],
      },
      {
        name: "week 6: PDEs",
        loci: [
          {
            title: "PDE basics",
            shape: "book",
            image:
              "One dependent variable pulled by two independent ones, x and t, like a tug of war.",
            recall:
              "Partial derivatives in two or more variables. Verify by differentiating and substituting. Key ODEs: y′ = ky ⇒ Ae^(kx); y″ − n²y = 0 ⇒ Ae^(nx) + Be^(−nx) (cosh, sinh); y″ + n²y = 0 ⇒ A cos nx + B sin nx; y″ = 0 ⇒ A + Bx.",
          },
          {
            title: "heat equation",
            shape: "open",
            image:
              "A glowing bar with ice at both ends, each higher ripple fading faster than the last.",
            recall:
              "u_xx = (1/k)u_t. BCs u(0,t) = u(L,t) = 0 and one IC. u = Σ Bn sin(nπx/L) e^(−kn²π²t/L²). L18 example: 0<x<3, u(x,0) = 5 sin 4πx ⇒ n = 12, u = 5 sin(4πx)e^(−16π²t).",
          },
          {
            title: "wave equation",
            shape: "page",
            image:
              "A guitar string pinned at both ends, plucked and humming its fundamental c/2L.",
            recall:
              "u_tt = c²u_xx, c² = T/ρ. BCs u(0,t) = u(L,t) = 0; two ICs: u(x,0) = f, u_t(x,0) = g. u = Σ sin(nπx/L)(An cos(nπct/L) + Bn sin(nπct/L)). Released from rest with u0 sin(πx/L): u = u0 sin(πx/L) cos(πct/L).",
          },
          {
            title: "laplace's equation",
            shape: "stack",
            image:
              "A metal plate at steady temperature, no clock in sight, only its edges talking.",
            recall:
              "u_xx + u_yy = 0: steady state, BCs only. Separate: X″/X = −Y″/Y = −λ² ⇒ X = A cos λx + B sin λx, Y = C cosh λy + D sinh λy. Plate with three edges at 0: u = Σ Kn sin(nπx/a) sinh(nπy/a). Not the Laplace transform!",
          },
          {
            title: "separation of variables (PDEs)",
            shape: "book",
            image:
              "u splits into X(x) and T(t), two strangers who must agree on one constant, −λ².",
            recall:
              "Assume u = X(x)T(t), divide by XT, set both sides = separation constant. Zero BCs at both ends need X oscillatory ⇒ constant −λ², λ = nπ/L. Heat: T′ + kλ²T = 0. Wave: T″ + c²λ²T = 0. Laplace: Y″ − λ²Y = 0. Superpose, then apply ICs.",
          },
          {
            title: "direct integration (PDEs)",
            shape: "open",
            image:
              "Integrating in x and finding the constant has grown into a whole function of y.",
            recall:
              "When the PDE has derivatives in one variable only, integrate like an ODE; constants become arbitrary functions of the other variable. u_x = 2x + y ⇒ u = x² + xy + f(y). u_xx = 12x²t, u(0,t)=0, u_x(0,t)=t² ⇒ u = x⁴t + xt².",
          },
        ],
      },
      {
        name: "week 7: probability",
        loci: [
          {
            title: "probability rules",
            shape: "book",
            image:
              "Two overlapping circles on the floor; stepping in both is counted twice unless you subtract it.",
            recall:
              "P(Aᶜ) = 1 − P(A). P(A|B) = P(A∩B)/P(B). P(A∩B) = P(A|B)P(B). Independent ⇔ P(A∩B) = P(A)P(B). P(A∪B) = P(A) + P(B) − P(A∩B). At least one (independent) = 1 − ΠP(Aᶜ). Mutually exclusive events are dependent.",
          },
          {
            title: "bayes' theorem",
            shape: "open",
            image:
              "A drugs test 99% reliable, yet half the athletes it flags are innocent: the base rate whispers in the judge's ear.",
            recall:
              "Total probability: P(B) = Σ P(B|Aj)P(Aj). Bayes: P(A|B) = P(B|A)P(A) / Σ P(B|Aj)P(Aj). TV screens: P(D|F) = 0.08/0.26 ≈ 0.31. Drugs (99%, 1% prevalence): P(taker|+) = 0.5. Base rates matter; draw a tree.",
          },
          {
            title: "system reliability",
            shape: "page",
            image:
              "A chain of fairy lights in series that dies with one bulb, next to a parallel bundle that shines while any bulb lives.",
            recall:
              "Series: R = R1R2…Rn (worse than the weakest). Parallel: R = 1 − (1−R1)(1−R2)…. Reduce innermost blocks first. A (0.9) ∥ B (0.8) = 0.98, then series with C (0.95) = 0.931. Two 0.7 in parallel: 0.91.",
          },
          {
            title: "combinatorics",
            shape: "stack",
            image:
              "A lottery drum of 49 balls with 13,983,816 ways to pull six.",
            recall:
              "Orderings: k!. Ordered picks: n!/(n−k)!. Combinations: nCk = n!/(k!(n−k)!). C(6,3) = 20. Lottery C(49,6) = 13,983,816. Every specific coin sequence is equally likely; P(exactly 2 heads in 4) = C(4,2)/16 = 6/16.",
          },
          {
            title: "discrete random variables",
            shape: "book",
            image: "A die with prices on its faces; on average it pays 3.5.",
            recall:
              "X takes countable values with P(X=k) ≥ 0, Σ = 1. Mean E[X] = Σ k P(X=k); E[f(X)] = Σ f(k)P(X=k). Fair die: 3.5. Bernoulli trial: success p, failure 1 − p; n independent ones → Binomial.",
          },
          {
            title: "binomial distribution",
            shape: "open",
            image:
              "Ten identical coins tossed in a row, a scoreboard counting the heads.",
            recall:
              "X ~ B(n,p): successes in n independent trials, same p. P(X=k) = C(n,k)p^k(1−p)^(n−k). E = np, Var = np(1−p). Large n, small p (np ≲ 7) ≈ Po(np); otherwise ≈ N(np, np(1−p)) with continuity correction. B(10,0.5): P(X ≤ 6) = 0.8281.",
          },
        ],
      },
      {
        name: "week 8: random variables",
        loci: [
          {
            title: "expectation and variance",
            shape: "book",
            image:
              "Two hundred passengers stepping onto a scale: the weights add, but the wobble only grows like √n.",
            recall:
              "E is linear always: E[aX+bY] = aμX + bμY. Independent ⇒ E[XY] = E[X]E[Y]. Var = E[X²] − μ², Var(aX+b) = a²Var(X). Independent: Var(X ± Y) = Var X + Var Y (plus either way). 200 passengers, σ = 15: SD of total ≈ 212 kg.",
          },
          {
            title: "poisson distribution",
            shape: "open",
            image:
              "Rare raindrops landing at random on a pavement square, counted per minute.",
            recall:
              "Independent random events in a fixed interval, mean λ: P(X=k) = e^(−λ)λ^k/k!, E = Var = λ. Rate v over time t: λ = vt. Sum of Poissons is Poisson. Not Poisson: timetabled trains, floods hitting many at once, times (→ exponential). Packets 2/min: P(N3 = 4) = 54e^(−6) ≈ 0.134.",
          },
          {
            title: "continuous random variables",
            shape: "page",
            image:
              "A smooth hill of probability where only areas count, never a single point.",
            recall:
              "P(a ≤ X ≤ b) = ∫f dx, ∫f = 1, f can exceed 1. F(x) = P(X ≤ x), f = F′. Mean ∫xf, Var ∫x²f − μ², median F(m) = ½. Checklist: normalise for k, mean, probability, piecewise cdf, median.",
          },
          {
            title: "uniform distribution",
            shape: "stack",
            image:
              "A bus stop with a bus every 10 minutes, and you arriving at any moment equally.",
            recall:
              "X ~ U(α1, α2): f = 1/(α2 − α1) on the range. F = (x − α1)/(α2 − α1). E = (α1+α2)/2, Var = (α2 − α1)²/12. Bus every 10 min ⇒ wait ~ U(0,10), mean 5. Random number generators give U(0,1).",
          },
          {
            title: "exponential distribution",
            shape: "book",
            image: "A component that never ages: an old one is as good as new.",
            recall:
              "Time to the next event at rate v: f = ve^(−vy), F = 1 − e^(−vy), P(Y > y) = e^(−vy). E = 1/v, σ = μ. Memoryless. Links to Poisson: P(no events in t) = e^(−vt). 10% fail by 1000 h ⇒ v = −ln 0.9/1000, P(Y > 5000) = 0.9⁵ ≈ 0.59.",
          },
          {
            title: "normal distribution",
            shape: "open",
            image:
              "A bell rung at μ, its sound fading symmetrically either side.",
            recall:
              "X ~ N(μ, σ²), second parameter is the variance. Standardise: Z = (X − μ)/σ ~ N(0,1), then tables. Two-sided 90%: 1.645, 95%: 1.96, 99%: 2.576. P(Z < −a) = 1 − P(Z < a).",
          },
        ],
      },
      {
        name: "week 9: normal and CLT",
        loci: [
          {
            title: "normal: combinations",
            shape: "book",
            image:
              "A copper pipe and its fitting, each wobbling in size; they fit when the gap between them stays positive.",
            recall:
              "Independent Normals: Σ ciXi ~ N(Σ ciμi, Σ ci²σi²). Pipe X ~ N(15.00, 0.02²), fitting Y ~ N(15.07, 0.022²): Y − X ~ N(0.07, 0.000884), SD 0.0297, P(fit) = P(Z > −2.35) ≈ 0.991. Fit more often: smaller variance or bigger mean gap.",
          },
          {
            title: "central limit theorem",
            shape: "open",
            image:
              "Any shape of dice, thrown enough times and averaged, settles into the same bell.",
            recall:
              "IID with mean μ, variance σ²: ΣXi → N(nμ, nσ²), X̄ ≈ N(μ, σ²/n), whatever the original distribution. Binomial ≈ N(np, np(1−p)); Poisson (λ > 7) ≈ N(λ, λ). Continuity correction: P(X ≤ 6) → P(Y < 6.5), P(X = 4) → P(3.5 < Y < 4.5).",
          },
          {
            title: "descriptive statistics",
            shape: "page",
            image:
              "A crowd with a few very short people at the back dragging the mean down below the median.",
            recall:
              "Data: nominal, ordinal, discrete, continuous (bar chart vs histogram). Mean (pulled by tails), median (robust), mode. Right skew: mean > median; left skew: mean < median. Most values above the mean ⇒ negatively skewed.",
          },
          {
            title: "maximum likelihood and bias",
            shape: "stack",
            image:
              "A hundred Sussex students giving a very precise answer to the wrong question.",
            recall:
              "MLE: the θ that makes the data most likely. Normal mean: μ̂ = X̄, unbiased. ML variance (1/n)Σ(Xi − X̄)² is biased low by (n−1)/n, so use s² with n − 1. A larger sample doesn't cure sampling bias (students, self-selected volunteers).",
          },
        ],
      },
      {
        name: "week 10: CIs, acceptance sampling",
        loci: [
          {
            title: "sample variance",
            shape: "book",
            image:
              "Eighty drivers and their accident tallies, spread measured by dividing by 79, not 80.",
            recall:
              "s² = Σ(xi − x̄)²/(n − 1) = (Σxi² − n x̄²)/(n − 1). Frequency data: x̄ = Σfixi/n, s² = (Σfixi² − n x̄²)/(n − 1). n − 1 makes it unbiased. Quick check: deviations −2, 2, 0 ⇒ s² = 4.",
          },
          {
            title: "confidence intervals",
            shape: "open",
            image:
              "A net thrown again and again at a fish that never moves; 95% of the throws catch it.",
            recall:
              "σ known or n large: X̄ ± z σ/√n (95%: 1.96, 99%: 2.576, one-sided 95%: 1.645). σ unknown, small n, Normal data: X̄ ± t(n−1) s/√n. Proportion: p̂ ± z√(p̂(1−p̂)/n). About the mean, not individuals. Narrower: lower confidence, bigger n, smaller σ.",
          },
          {
            title: "acceptance sampling: one stage",
            shape: "page",
            image:
              "A quality inspector pulling 153 widgets from a crate, rejecting it if more than 5 are bad.",
            recall:
              "Plan (n, c): reject if X > c, X ~ B(n,p). OC curve L(p) = P(X ≤ c). Producer's risk α = 1 − L(p1), consumer's risk β = L(p2). From tables: p1 = 2%, p2 = 6%, α = β = 10% ⇒ n = 153, c = 5. n = 100, c = 2, p1 = 0.01, p2 = 0.05 ⇒ α ≈ 0.079, β ≈ 0.118.",
          },
        ],
      },
      {
        name: "week 11: reliability, exam prep",
        loci: [
          {
            title: "acceptance sampling: two stage",
            shape: "book",
            image:
              "An inspector who, unsure after the first handful, reaches back into the crate for a second.",
            recall:
              "Sample n1: accept if X1 ≤ c1, reject if X1 > c2; otherwise sample n2 more and accept if X2 ≤ c3. Example n1 = 75 (accept X1 < 2, reject X1 > 3), else 120 more, reject if X2 > 4. At p = 0.02: P(reject) = P(X1 > 3) + [P(X1=2) + P(X1=3)]P(X2 > 4) ≈ 0.099.",
          },
          {
            title: "reliability and failure rate",
            shape: "open",
            image:
              "A bathtub-shaped graph: newborn parts dying early, a calm middle, old parts wearing out.",
            recall:
              "R(t) = P(T > t) = 1 − F(t). Hazard φ(t) = f(t)/R(t). MTTF = ∫t f dt. Exponential ⇒ constant φ = v. Censored, constant rate: v̂ = failures / total time on test; 50 parts, 20 fail at 1.2 wk avg, 2 wk test ⇒ 84 component-weeks, MTTF 4.2 wk. f = 2t^(−3) ⇒ φ = 2/t, decreasing.",
          },
          {
            title: "exam part 1: ODEs and PDEs",
            shape: "page",
            image:
              "Three exam rooms off one corridor: first-order and second-order ODEs, Laplace, then one of convolution, Euler or PDEs.",
            recall:
              "2 hours, 80%, five problems. 1a: integrating factor, separable. 1b: 2nd order, auxiliary equation, undetermined coefficients, ICs. 2a: (inverse) Laplace from the table. 2b–c: solve ODEs with Laplace, step and delta. 3: convolution, or Euler, or PDEs (direct integration, separation).",
          },
          {
            title: "exam part 2: probability and stats",
            shape: "stack",
            image:
              "Two more rooms: one full of dice and bells, the other an inspector weighing a crate and a hill-shaped pdf.",
            recall:
              "4: Binomial, Poisson, Normal, confidence intervals. 5: pdf → normalise, mean, cdf, median; acceptance sampling (one stage); reliability. Problem Set 2 follows the same layout: separable + 2nd order, Laplace, integrating factor + Euler, Poisson, pdf.",
          },
        ],
      },
    ],
  },
];
