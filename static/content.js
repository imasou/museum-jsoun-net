// @ts-check
// Your palace. Each module is a building; each week is a floor of it, week 1 on
// the ground floor, with stairs between the floors. Items stand round each
// floor clockwise from the door, in the order listed: that order is your route.
//
// module: name, hue (its colour), weeks
// week:   name, blocks (optional): extra steps and platforms, { x, z, w, d, h }
//         measured from the floor's centre. You walk up anything 0.45 high or
//         less; jump (space) for taller ones. Up to 30 items a floor.
// item:   title (the cue), shape (what stands on the table: a book shape or a
//         cue object, see SHAPES in modules.js), color (optional hex like
//         0xff2e88; neon by default), image (an optional picture to go with
//         it), recall (what it stands for). Write maths in LaTeX between $…$,
//         or $$…$$ for a line of its own.
//
// Maths Year 2 (Engineering Mathematics 2, term 1), from the Obsidian vault:
// one floor per week, bite-sized items covering the topic notes, each standing
// as an object that cues it.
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
            title: "what an ODE is",
            shape: "tree",
            image: "",
            recall:
              "A relation between a function of one variable and its derivatives. Two or more independent variables make it a PDE.",
          },
          {
            title: "order",
            shape: "ladder",
            image: "",
            recall:
              "The order is the order of the highest derivative: $y''$ makes it second order.",
          },
          {
            title: "linear or not",
            shape: "ruler",
            image: "",
            recall:
              "Linear: $y$ and its derivatives appear only to the first power, with no products. $y\\,y'$, $(y')^2$, $y^2$ and $\\cos y$ all make it non-linear.",
          },
          {
            title: "homogeneous, constant coefficient",
            shape: "metronome",
            image: "",
            recall:
              "Homogeneous (linear ODE): right-hand side zero, e.g. $ay''+by'+cy=0$. Constant coefficient: the coefficients of $y, y', y''$ are constants. $xy''+2y=0$ is linear but not constant coefficient.",
          },
          {
            title: "IVP or BVP",
            shape: "signpost",
            image: "",
            recall:
              "Initial value problem: conditions at one point, e.g. $y(0)=y_0$. Boundary value problem: conditions at two points.",
          },
          {
            title: "general vs particular solution",
            shape: "jigsaw",
            image: "",
            recall:
              "An $n$-th order ODE's general solution has $n$ arbitrary constants. A particular solution has them fixed by the conditions.",
          },
          {
            title: "which first-order method",
            shape: "toolbox",
            image: "",
            recall:
              "Check the type first: separable → separate; linear → integrating factor; already $\\frac{d}{dx}(\\dots)$ → exact.",
          },
          {
            title: "Newton's law of cooling",
            shape: "mug",
            image: "",
            recall:
              "$$\\frac{d\\theta}{dt}=-k(\\theta-\\theta_s),\\quad k>0$$ The minus sign: hotter than the surroundings means it cools.",
          },
          {
            title: "cooling solution",
            shape: "icecube",
            image: "",
            recall:
              "$$\\theta(t)=\\theta_s+(\\theta_0-\\theta_s)e^{-kt}$$ Exponential decay towards $\\theta_s$, time constant $1/k$.",
          },
          {
            title: "when separation works",
            shape: "scissors",
            image: "",
            recall:
              "$\\frac{dy}{dx}=f(x)\\,g(y)$, a product. $y'=x^2y^3$ works; $y'=x^2+y^3$ (a sum) does not.",
          },
          {
            title: "separation method",
            shape: "comb",
            image: "",
            recall:
              "$$\\int\\frac{dy}{g(y)}=\\int f(x)\\,dx+C$$ One constant is enough. Rearrange for $y$, then apply the initial condition.",
          },
          {
            title: "lost solutions",
            shape: "net",
            image: "",
            recall:
              "Dividing by $g(y)$ loses constant solutions with $g(y)=0$, e.g. $y=0$ for $y'=x^2y^3$.",
          },
          {
            title: "separable exam example",
            shape: "envelope",
            image: "",
            recall:
              "$y'=2t(y+2)$, $y(0)=1$: $\\ln|y+2|=t^2+C$, $C=\\ln 3$, so $$y=3e^{t^2}-2.$$",
          },
          {
            title: "substitution $y=vx$",
            shape: "plug",
            image: "",
            recall:
              "$y'=\\frac{y^2}{x^2}+\\frac yx+1$ isn't separable, but $y=vx$ gives $xv'=v^2+1$, so $\\arctan v=\\ln|x|+C$ and $y=x\\tan(\\ln|x|+C)$.",
          },
          {
            title: "exact: product rule in disguise",
            shape: "mask",
            image: "",
            recall:
              "$$f(x)y'+f'(x)y=g(x)\\iff\\frac{d}{dx}\\big(f(x)y\\big)=g(x)$$ so $f(x)\\,y=\\int g\\,dx$. e.g. $xy'+y=3x^2$ gives $y=x^2+C/x$.",
          },
          {
            title: "exact: $M+Ny'=0$",
            shape: "seesaw",
            image: "",
            recall:
              "Exact if $\\frac{\\partial M}{\\partial y}=\\frac{\\partial N}{\\partial x}$. Then find $\\psi$ with $\\psi_x=M$, $\\psi_y=N$; the solution is $\\psi(x,y)=C$.",
          },
          {
            title: "exact worked example",
            shape: "anvil",
            image: "",
            recall:
              "$3x^2-2y^2+(1-4xy)y'=0$: $M_y=N_x=-4y$. $\\psi=x^3-2xy^2+h(y)$, $h'=1$, so $$x^3-2xy^2+y=C.$$",
          },
          {
            title: "integrating factor",
            shape: "flask",
            image: "",
            recall:
              "Standard form $y'+f(x)y=g(x)$. $$\\text{I.F.}=e^{\\int f\\,dx}$$ (no constant). Then $(\\text{I.F.}\\cdot y)'=\\text{I.F.}\\cdot g$.",
          },
          {
            title: "integrating factor steps",
            shape: "stairs",
            image: "",
            recall:
              "1. Divide so $y'$ has coefficient 1. 2. $\\int f\\,dx$. 3. I.F. $=e^{\\int f}$. 4. Multiply: the left side is $(\\text{I.F.}\\cdot y)'$. 5. Integrate and divide by I.F.",
          },
          {
            title: "I.F. examples",
            shape: "testtube",
            image: "",
            recall:
              "$y'+2y=e^{-2x}$: $e^{2x}$. $y'-(\\tan x)y=1$: $\\cos x$, giving $y=\\tan x+C\\sec x$. $y'+\\frac3xy=x$: $x^3$.",
          },
          {
            title: "LR circuit",
            shape: "inductor",
            image: "",
            recall:
              "$L\\frac{di}{dt}+Ri=E\\cos\\omega t$, I.F. $e^{Rt/L}$: $$i=\\frac{E(\\omega L\\sin\\omega t+R\\cos\\omega t)}{L^2\\omega^2+R^2}+Ce^{-Rt/L}$$ steady oscillation plus a decaying transient.",
          },
          {
            title: "RC high-cut filter",
            shape: "capacitor",
            image: "",
            recall:
              "$R\\dot q+q/C=v_ie^{j\\omega t}$ gives $$\\frac{|v_C|}{|v_i|}=\\frac{1}{\\sqrt{1+(RC\\omega)^2}}$$ Low frequencies pass, high ones are cut.",
          },
          {
            title: "high-cut frequency",
            shape: "lamp",
            image: "",
            recall:
              "Ratio $=1/\\sqrt2$ at $\\omega_{hc}=1/RC$. $R=1\\,\\mathrm{k\\Omega}$, $C=1\\,\\mathrm{\\mu F}$: $\\omega_{hc}=1000$ rad/s, $f_{hc}=\\omega/2\\pi\\approx159$ Hz.",
          },
          {
            title: "second order: $y=y_{cf}+y_p$",
            shape: "bridge",
            image: "",
            recall:
              "For $ay''+by'+cy=f(x)$: $y_{cf}$ solves the homogeneous equation and has two constants; $y_p$ is any particular integral, no constants. Apply ICs after adding them.",
          },
          {
            title: "auxiliary equation",
            shape: "parabola",
            image: "",
            recall:
              "Try $y=e^{kx}$: $$ak^2+bk+c=0$$ Distinct real: $Ae^{k_1x}+Be^{k_2x}$. Repeated: $(A+Bx)e^{kx}$. Complex $\\alpha\\pm i\\beta$: $e^{\\alpha x}(A\\cos\\beta x+B\\sin\\beta x)$.",
          },
          {
            title: "special cases $y''\\pm n^2y=0$",
            shape: "pendulum",
            image: "",
            recall:
              "$y''-n^2y=0\\Rightarrow Ae^{nx}+Be^{-nx}=C\\cosh nx+D\\sinh nx$. $y''+n^2y=0\\Rightarrow A\\cos nx+B\\sin nx$.",
          },
          {
            title: "trial functions",
            shape: "shoe",
            image: "",
            recall:
              "Copy the form of $f(x)$: constant → $k$; $ax+b$ → $Ax+B$ (not $Ax$); $\\cos kx$ or $\\sin kx$ → $A\\cos kx+B\\sin kx$; $e^{kx}$ → $Ae^{kx}$.",
          },
          {
            title: "trial already in $y_{cf}$",
            shape: "doll",
            image: "",
            recall:
              "If the trial duplicates a term of $y_{cf}$, multiply by $x$: $e^{kx}$ already there → try $Axe^{kx}$.",
          },
          {
            title: "PI example",
            shape: "pie",
            image: "",
            recall:
              "$y''-y'-6y=e^{2x}$: try $Ae^{2x}$, $(4-2-6)A=1$, $A=-\\tfrac14$. $y''-6y'+8y=x$ needs $Ax+B$: $y_p=\\frac x8+\\frac3{32}$.",
          },
          {
            title: "exam 1(b)",
            shape: "trophy",
            image: "",
            recall:
              "$y''+y'-2y=4e^{2t}$, $y(0)=y'(0)=1$: $y_{cf}=Ae^t+Be^{-2t}$, $y_p=e^{2t}$, $$y=-\\tfrac13e^t+\\tfrac13e^{-2t}+e^{2t}.$$",
          },
        ],
      },
      {
        name: "week 2: laplace transform",
        loci: [
          {
            title: "Laplace transform",
            shape: "funnel",
            image: "",
            recall:
              "$$F(s)=\\mathcal L\\{f\\}=\\int_0^\\infty f(t)e^{-st}\\,dt$$ defined for $s$ large enough that it converges.",
          },
          {
            title: "from the definition",
            shape: "hammer",
            image: "",
            recall:
              "$\\mathcal L\\{1\\}=\\frac1s$ ($s>0$). $\\mathcal L\\{e^{-at}\\}=\\frac1{s+a}$ ($s>-a$). $\\mathcal L\\{te^{-2t}\\}=\\frac1{(s+2)^2}$ by parts ($s>-2$).",
          },
          {
            title: "table: powers and exponentials",
            shape: "stack",
            image: "",
            recall:
              "$u(t)\\to\\frac1s$, $\\quad t^n\\to\\frac{n!}{s^{n+1}}$, $\\quad e^{-at}\\to\\frac1{s+a}$",
          },
          {
            title: "table: sin and cos",
            shape: "clock",
            image: "",
            recall:
              "$\\sin at\\to\\frac{a}{s^2+a^2}$, $\\quad\\cos at\\to\\frac{s}{s^2+a^2}$, $\\quad e^{-at}\\sin bt\\to\\frac{b}{(s+a)^2+b^2}$, $\\quad e^{-at}\\cos bt\\to\\frac{s+a}{(s+a)^2+b^2}$",
          },
          {
            title: "linearity",
            shape: "train",
            image: "",
            recall: "$\\mathcal L\\{\\alpha f+\\beta g\\}=\\alpha F+\\beta G$.",
          },
          {
            title: "first shift ($s$-shift)",
            shape: "slide",
            image: "",
            recall:
              "$$\\mathcal L\\{e^{-at}f(t)\\}=F(s+a)$$ e.g. $\\mathcal L\\{te^{-at}\\}=\\frac1{(s+a)^2}$.",
          },
          {
            title: "multiply by $t$",
            shape: "calculator",
            image: "",
            recall: "$\\mathcal L\\{t\\,f(t)\\}=-F'(s)$.",
          },
          {
            title: "derivatives",
            shape: "ski",
            image: "",
            recall:
              "$$\\mathcal L\\{f'\\}=sF-f(0),\\qquad\\mathcal L\\{f''\\}=s^2F-sf(0)-f'(0)$$",
          },
          {
            title: "inverse strategy",
            shape: "mirror",
            image: "",
            recall:
              "1. Partial fractions. 2. Complete the square for irreducible quadratics. 3. Pull out $e^{-as}$ (delay by $a$). 4. Read off the table.",
          },
          {
            title: "complete the square",
            shape: "frame",
            image: "",
            recall:
              "$s^2+4s+13=(s+2)^2+9$, so it inverts to $e^{-2t}\\cos3t$ and $e^{-2t}\\sin3t$ terms.",
          },
          {
            title: "exam 2(b)",
            shape: "scroll",
            image: "",
            recall:
              "$$\\mathcal L^{-1}\\Big\\{\\frac{1}{s^2+4s+3}\\Big\\}=\\mathcal L^{-1}\\Big\\{\\frac{1/2}{s+1}-\\frac{1/2}{s+3}\\Big\\}=\\tfrac12(e^{-t}-e^{-3t})u(t)$$",
          },
          {
            title: "Heaviside step",
            shape: "switch",
            image: "",
            recall:
              "$u(t-a)=0$ for $t<a$, $1$ for $t\\ge a$. A causal function is $0$ for $t<0$; $f(t)u(t)$ makes any $f$ causal.",
          },
          {
            title: "pulses",
            shape: "torch",
            image: "",
            recall:
              "On during $[a,b)$: $u(t-a)-u(t-b)$. $f$ on during $[1,3)$ only: $f(t)\\,[u(t-1)-u(t-3)]$.",
          },
          {
            title: "switched on vs delayed",
            shape: "dominoes",
            image: "",
            recall:
              "$f(t)u(t-a)$ is $f$ switched on at $a$. $f(t-a)u(t-a)$ is the whole graph moved right by $a$. They are different.",
          },
          {
            title: "step transforms",
            shape: "stepstool",
            image: "",
            recall:
              "$$\\mathcal L\\{u(t-a)\\}=\\frac{e^{-as}}{s},\\qquad\\mathcal L\\{f(t-a)u(t-a)\\}=e^{-as}F(s)$$ (second shift theorem)",
          },
          {
            title: "rewrite before shifting",
            shape: "pencil",
            image: "",
            recall:
              "For $g(t)u(t-a)$, write $g$ in terms of $t-a$: $t\\,u(t-2)=[(t-2)+2]u(t-2)\\to e^{-2s}\\big(\\frac1{s^2}+\\frac2s\\big)$.",
          },
          {
            title: "partial fractions: make it proper",
            shape: "tophat",
            image: "",
            recall:
              "If the numerator's degree is at least the denominator's, divide first: $\\frac{x^3+4x^2-x+1}{x(x-1)}=x+5+\\frac{4x+1}{x(x-1)}$.",
          },
          {
            title: "partial fractions: which terms",
            shape: "menu",
            image: "",
            recall:
              "$(x-r)\\to\\frac{A}{x-r}$. $(x-r)^m\\to\\frac{A_1}{x-r}+\\dots+\\frac{A_m}{(x-r)^m}$. Irreducible $x^2+px+q\\to\\frac{Bx+C}{x^2+px+q}$.",
          },
          {
            title: "cover-up",
            shape: "umbrella",
            image: "",
            recall:
              "Multiply through and put $x$ = each root. $\\frac{4x+1}{x(x-1)}$: $x=0$ gives $A=-1$, $x=1$ gives $B=5$. Compare coefficients for the rest.",
          },
          {
            title: "repeated factor",
            shape: "chain",
            image: "",
            recall:
              "$$\\frac{1}{(s+1)^2(s+3)}=-\\frac{1/4}{s+1}+\\frac{1/2}{(s+1)^2}+\\frac{1/4}{s+3}$$ $s=-1$ gives $B$, $s=-3$ gives $C$, the $s^2$ coefficients give $A$.",
          },
          {
            title: "denominator $1+x^2$",
            shape: "donut",
            image: "",
            recall:
              "$$\\int\\frac{ax+b}{1+x^2}dx=\\frac a2\\ln(1+x^2)+b\\arctan x+C$$",
          },
          {
            title: "Dirac delta",
            shape: "needle",
            image: "",
            recall:
              "A pulse of area 1 squeezed to zero width: $\\delta(t-d)=0$ for $t\\ne d$ and $\\int\\delta(t-d)\\,dt=1$. Only the area of a blow matters, not its height.",
          },
          {
            title: "sifting property",
            shape: "sieve",
            image: "",
            recall:
              "$$\\int_\\alpha^\\beta f(t)\\,\\delta(t-d)\\,dt=f(d)\\quad\\text{if }\\alpha<d<\\beta\\text{, else }0$$",
          },
          {
            title: "delta transform",
            shape: "star",
            image: "",
            recall:
              "$\\mathcal L\\{\\delta(t-d)\\}=e^{-sd}$, $\\quad\\mathcal L\\{\\delta(t)\\}=1$.",
          },
          {
            title: "struck spring",
            shape: "spring",
            image: "",
            recall:
              "$x''+4x=\\delta(t-2)$, at rest: $X=\\frac{e^{-2s}}{s^2+4}$, so $x=\\tfrac12\\sin\\big(2(t-2)\\big)u(t-2)$: still until struck at $t=2$, then oscillates.",
          },
        ],
      },
      {
        name: "week 3: laplace for ODEs and systems",
        loci: [
          {
            title: "Laplace method for ODEs",
            shape: "rocket",
            image: "",
            recall:
              "1. Transform both sides with the derivative rules. 2. Solve the algebra for $Y(s)$. 3. Partial fractions. 4. Invert, and write the answer times $u(t)$.",
          },
          {
            title: "why Laplace",
            shape: "compass",
            image: "",
            recall:
              "Initial conditions are built in, nothing to guess, and step or impulse forcing is easy.",
          },
          {
            title: "RC charging",
            shape: "phone",
            image: "",
            recall:
              "$R\\dot q+\\frac qC=v_0u(t)$, $q(0)=0$: $Q=Cv_0\\big(\\frac1s-\\frac1{s+1/RC}\\big)$, $$q=Cv_0(1-e^{-t/RC})u(t).$$",
          },
          {
            title: "exam 2(c)",
            shape: "inkpot",
            image: "",
            recall:
              "$x''+4x'+3x=e^{-t}$, zero ICs: $X=\\frac{1}{(s+1)^2(s+3)}$, $$x=\\big(-\\tfrac14e^{-t}+\\tfrac12te^{-t}+\\tfrac14e^{-3t}\\big)u(t).$$",
          },
          {
            title: "non-zero ICs",
            shape: "flag",
            image: "",
            recall:
              "$y''+3y'+2y=0$, $y(0)=1$, $y'(0)=0$: $Y=\\frac{s+3}{(s+1)(s+2)}=\\frac2{s+1}-\\frac1{s+2}$, $y=2e^{-t}-e^{-2t}$.",
          },
          {
            title: "pulse forcing",
            shape: "glove",
            image: "",
            recall:
              "$F_0[u(t)-u(t-a)]$ gives $\\frac{F_0(1-e^{-as})}{s}$. Solve the undelayed part, then subtract it delayed by $a$: oscillation about a new rest point while pushed, then about zero.",
          },
          {
            title: "impulse forcing",
            shape: "bat",
            image: "",
            recall:
              "$\\delta(t-a)$ on the right adds $e^{-as}$ to the transformed equation.",
          },
          {
            title: "systems: method",
            shape: "matrix",
            image: "",
            recall:
              "Transform every equation with its ICs, solve the linear algebra for $X(s), Y(s)$, then partial fractions and invert.",
          },
          {
            title: "Cramer's rule",
            shape: "easel",
            image: "",
            recall:
              "For $a_{11}X+a_{12}Y=b_1$, $a_{21}X+a_{22}Y=b_2$: $X=\\Delta_X/\\Delta$, $Y=\\Delta_Y/\\Delta$, where $\\Delta_X$ swaps the $b$ column into the $X$ column.",
          },
          {
            title: "system example",
            shape: "padlock",
            image: "",
            recall:
              "$x'=y$, $y'=x$, $x(0)=1$, $y(0)=0$: $\\Delta=s^2-1$, $X=\\frac{s}{s^2-1}$, $Y=\\frac1{s^2-1}$, so $x=\\cosh t$, $y=\\sinh t$.",
          },
          {
            title: "complex roots of $\\Delta$",
            shape: "snail",
            image: "",
            recall:
              "Complex roots of the determinant give $e^{\\alpha t}\\cos$ and $e^{\\alpha t}\\sin$ terms in the solution.",
          },
          {
            title: "coupled circuit",
            shape: "resistor",
            image: "",
            recall:
              "Two loops driven by a 100 V step ($100/s$): both currents tend to a steady state. Check with $\\lim_{s\\to0}sI(s)$.",
          },
          {
            title: "coupled masses",
            shape: "dumbbell",
            image: "",
            recall:
              "Two masses on springs: partial fractions in $s^2$ give $\\frac{s}{s^2+2}$, $\\frac{\\sqrt6}{s^2+6}$, so $y_1=\\cos\\sqrt2t+\\sin\\sqrt6t$: two normal modes, forever if undamped.",
          },
          {
            title: "second-order systems need both ICs",
            shape: "chopsticks",
            image: "",
            recall:
              "For a coupled pair of second-order ODEs you need $y(0)$ and $y'(0)$ for each unknown.",
          },
        ],
      },
      {
        name: "week 4: convolution, transfer fns",
        loci: [
          {
            title: "convolution",
            shape: "gears",
            image: "",
            recall: "$$(f*g)(t)=\\int_0^t f(t-x)\\,g(x)\\,dx$$ and $f*g=g*f$.",
          },
          {
            title: "convolution theorem",
            shape: "key",
            image: "",
            recall:
              "$$\\mathcal L\\{f*g\\}=F(s)G(s)$$ so the inverse of a product is a convolution: $\\mathcal L^{-1}\\{\\frac1{s^2(s+1)}\\}=t*e^{-t}=t-1+e^{-t}$.",
          },
          {
            title: "flip and slide",
            shape: "cards",
            image: "",
            recall:
              "$f(-x)$ folds $f$; $f(t-x)$ slides the fold right by $t$. $(f*g)(t)$ is the area under $f(t-x)g(x)$. Width of $f*g$ = width of $f$ + width of $g$.",
          },
          {
            title: "$t*t^2$",
            shape: "blocks",
            image: "",
            recall:
              "$\\int_0^t(t-x)x^2dx=\\frac{t^4}{12}$. Check: $\\frac1{s^2}\\cdot\\frac2{s^3}=\\frac2{s^5}\\to\\frac{2t^4}{4!}$.",
          },
          {
            title: "delta is the identity",
            shape: "stamp",
            image: "",
            recall:
              "$\\delta*f=f$, and $\\delta(t-t_1)*f=f(t-t_1)$: convolving with a shifted delta copies $f$ to $t_1$.",
          },
          {
            title: "convolution in the wild",
            shape: "robot",
            image: "",
            recall:
              "A linear system's output is impulse response $*$ input. A CNN layer is a discrete convolution $y_i=\\sum_kw_kx_{i-k}$ (libraries skip the flip).",
          },
          {
            title: "sampling",
            shape: "fence",
            image: "",
            recall:
              "Sampling every $T$ seconds multiplies the signal by an impulse train $\\sum_k\\delta(t-kT)$, which replicates the spectrum every $f_s=1/T$.",
          },
          {
            title: "aliasing",
            shape: "wheel",
            image: "",
            recall:
              "If $f_s<2B$ the spectral copies overlap: high frequencies pose as low ones. A film's wagon wheel turns backwards.",
          },
          {
            title: "Nyquist",
            shape: "antenna",
            image: "",
            recall:
              "Avoid aliasing by sampling at $f_s>2f_{\\max}$, or low-pass filter first (e.g. an RC high-cut filter).",
          },
          {
            title: "aliasing in numbers",
            shape: "camera",
            image: "",
            recall:
              "$\\cos(2\\pi\\cdot9\\cdot\\frac n{10})=\\cos(2\\pi\\cdot1\\cdot\\frac n{10})$: 9 cycles per unit sampled 10 times per unit looks like 1.",
          },
          {
            title: "transfer function",
            shape: "toaster",
            image: "",
            recall:
              "$ay''+by'+cy=f$, zero ICs: $$\\tilde h(s)=\\frac{\\tilde y(s)}{\\tilde f(s)}=\\frac1{as^2+bs+c}$$",
          },
          {
            title: "impulse response",
            shape: "bell",
            image: "",
            recall:
              "If $f=\\delta$ then $\\tilde f=1$ and $\\tilde y=\\tilde h$: $h(t)=\\mathcal L^{-1}\\{\\tilde h\\}$ is the impulse response.",
          },
          {
            title: "response to any input",
            shape: "speaker",
            image: "",
            recall:
              "$\\tilde y=\\tilde h\\tilde f$, so $$y(t)=\\int_0^th(t-x)f(x)\\,dx=(h*f)(t).$$ The impulse response tells you everything.",
          },
          {
            title: "transfer function example",
            shape: "radio",
            image: "",
            recall:
              "$y''+3y'+2y=f$: $h=e^{-t}-e^{-2t}$. Step input: $y=\\tfrac12-e^{-t}+\\tfrac12e^{-2t}$.",
          },
          {
            title: "systems in series",
            shape: "pipeline",
            image: "",
            recall:
              "$\\tilde x=G_1\\tilde f$, $\\tilde y=G_2\\tilde x$ gives $\\tilde y=G_1G_2\\tilde f$: cascaded transfer functions multiply.",
          },
          {
            title: "stability",
            shape: "anchor",
            image: "",
            recall:
              "Poles of $\\tilde h$ (roots of $as^2+bs+c$) in the left half-plane make $h(t)\\to0$: stable.",
          },
        ],
      },
      {
        name: "week 5: numerical methods",
        loci: [
          {
            title: "IVP for numerics",
            shape: "door",
            image: "",
            recall:
              "$\\frac{dy}{dt}=f(t,y)$, $y(0)=y_0$. Find $y_n\\approx y(nh)$ at $t_n=nh$; $y_0$ is exact.",
          },
          {
            title: "two accuracy questions",
            shape: "caliper",
            image: "",
            recall:
              "How well does the ODE model reality? How well does the method solve the ODE? Numerical methods only answer the second.",
          },
          {
            title: "Euler's method",
            shape: "skateboard",
            image: "",
            recall:
              "$$y_{n+1}=y_n+h\\,f(t_n,y_n)$$ from a forward difference. Explicit: everything on the right is known.",
          },
          {
            title: "Euler: picture",
            shape: "snake",
            image: "",
            recall:
              "A polygon whose sides follow the slope at the current point. Local error $O(h^2)$ per step, global error $O(h)$.",
          },
          {
            title: "Euler example",
            shape: "stopwatch",
            image: "",
            recall:
              "$y'=-y^2$, $y(0)=0.5$, $h=0.01$: $y_1=0.4975$, $y_2=0.495025$ (exact $\\frac1{t+2}$: 0.497512, 0.495050).",
          },
          {
            title: "exam 3: Euler",
            shape: "medal",
            image: "",
            recall:
              "$y'=t+1-y$, $y(0)=2$. $h=0.2$: $y_1=1.8$, $y_2=1.68$. $h=0.1$: $y_2=1.82$. Exact $y(0.2)=1.837462$.",
          },
          {
            title: "errors accumulate",
            shape: "bucket",
            image: "",
            recall:
              "$y'=-y+x+1$, $h=0.2$: errors 0.0187, 0.0303, 0.0368 after 1, 2, 3 steps. Exam 3 at $t=0.4$: error 0.0606.",
          },
          {
            title: "population by Euler",
            shape: "rabbit",
            image: "",
            recall:
              "$P'=2.5\\times10^{-3}P$: $P_{n+1}=(1+2.5\\times10^{-3}h)P_n$. From 58.043 m (1996), $h=0.5$, 2050: about 66.4 million.",
          },
          {
            title: "logistic map",
            shape: "butterfly",
            image: "",
            recall:
              "Euler on $y'=ry(1-y)$ is the logistic map. $hr=0.25$ converges, $1.5$ oscillates in, $2.3$ cycles, $2.8$ is chaos. Beyond $hr=2$ it misses the limit $y=1$.",
          },
          {
            title: "trapezium rule",
            shape: "trapezoid",
            image: "",
            recall:
              "$$\\int_a^bf\\,dx\\approx\\tfrac12(b-a)\\big(f(a)+f(b)\\big)$$ the curve replaced by its chord.",
          },
          {
            title: "trapezium method",
            shape: "lampshade",
            image: "",
            recall:
              "$$y_{n+1}=y_n+\\frac h2\\big(f(t_n,y_n)+f(t_{n+1},y_{n+1})\\big)$$ $O(h^3)$ per step.",
          },
          {
            title: "implicit",
            shape: "safe",
            image: "",
            recall:
              "$y_{n+1}$ is on both sides. For linear $f$ rearrange; otherwise bisection, Newton–Raphson or predictor–corrector each step.",
          },
          {
            title: "trapezium example",
            shape: "kettle",
            image: "",
            recall:
              "$y'=2-2y$, $y(0)=2$, $h=0.1$: $1.1y_{n+1}=0.9y_n+0.2$, $y_1=1.818182$ (exact 1.818731).",
          },
          {
            title: "rectangle vs trapezium",
            shape: "brick",
            image: "",
            recall:
              "Integrate the ODE over a step: a rectangle $hf_n$ gives Euler; a trapezium $\\frac h2(f_n+f_{n+1})$ gives the trapezium method.",
          },
          {
            title: "order of accuracy",
            shape: "podium",
            image: "",
            recall:
              "Error $\\approx Ch^p$ means order $p$: a line of slope $p$ on log–log axes. Euler is first order, trapezium second.",
          },
          {
            title: "halving $h$",
            shape: "moon",
            image: "",
            recall:
              "Halve $h$: Euler's error halves, the trapezium error quarters. $y'=y$ to $t=1$, $h=0.1$: Euler error 0.1245, trapezium 0.0023.",
          },
          {
            title: "Euler stability",
            shape: "volcano",
            image: "",
            recall:
              "$y'=-ky$: Euler multiplies the error by $1-hk$ each step. Stable only if $hk<2$. $i'=1000-100i$, $h=0.025$: factor $-1.5$, it blows up.",
          },
          {
            title: "trapezium stability",
            shape: "tripod",
            image: "",
            recall:
              "Factor $\\frac{1-hk/2}{1+hk/2}$ has modulus below 1 for every $h>0$: always stable. Why implicit methods suit stiff problems.",
          },
        ],
      },
      {
        name: "week 6: PDEs",
        loci: [
          {
            title: "what a PDE is",
            shape: "palm",
            image: "",
            recall:
              "Partial derivatives of one dependent variable with respect to two or more independent variables. $u_x=\\frac{\\partial u}{\\partial x}$, $u_{xx}$, $u_t$, $u_{tt}$.",
          },
          {
            title: "verifying a solution",
            shape: "magnifier",
            image: "",
            recall:
              "Differentiate and substitute. $u=\\sin x\\cosh y$: $u_{xx}+u_{yy}=0$. $u=x^2-y^2$ also solves Laplace but isn't a product $X(x)Y(y)$.",
          },
          {
            title: "ODEs you need",
            shape: "backpack",
            image: "",
            recall:
              "$y'=ky\\Rightarrow Ae^{kx}$. $y''-n^2y=0\\Rightarrow C\\cosh nx+D\\sinh nx$. $y''+n^2y=0\\Rightarrow A\\cos nx+B\\sin nx$. $y''=0\\Rightarrow A+Bx$.",
          },
          {
            title: "direct integration",
            shape: "shovel",
            image: "",
            recall:
              "Integrate as for an ODE, but each constant becomes an arbitrary function of the other variable: $u_x=2x+y\\Rightarrow u=x^2+xy+f(y)$.",
          },
          {
            title: "direct integration twice",
            shape: "icecream",
            image: "",
            recall:
              "$u_{xy}=6xy^2$: $u_x=2xy^3+f(x)$, $u=x^2y^3+F(x)+g(y)$. Check by differentiating back.",
          },
          {
            title: "direct integration with conditions",
            shape: "tag",
            image: "",
            recall:
              "$u_{xx}=12x^2t$, $u(0,t)=0$, $u_x(0,t)=t^2$: $u=x^4t+xt^2$.",
          },
          {
            title: "separation: assume a product",
            shape: "shakers",
            image: "",
            recall:
              "Assume $u=X(x)T(t)$, substitute, divide by $XT$: each side depends on one variable, so both equal a separation constant.",
          },
          {
            title: "choosing the sign",
            shape: "lever",
            image: "",
            recall:
              "Zero BCs at both ends need $X$ oscillatory: $\\frac{X''}{X}=-\\lambda^2$. A positive constant gives $e^{\\pm\\lambda x}$, which can't vanish twice.",
          },
          {
            title: "eigenvalues",
            shape: "xylophone",
            image: "",
            recall:
              "$X=A\\cos\\lambda x+B\\sin\\lambda x$ with $X(0)=X(L)=0$: $A=0$, $\\sin\\lambda L=0$, so $\\lambda=\\frac{n\\pi}L$.",
          },
          {
            title: "superpose",
            shape: "cake",
            image: "",
            recall:
              "Add up the product solutions for every $n$, then use the initial conditions to fix the coefficients.",
          },
          {
            title: "heat equation",
            shape: "heatbar",
            image: "",
            recall:
              "$$u_{xx}=\\frac1ku_t,\\quad k>0$$ temperature in an insulated bar: BCs at the ends and one initial condition $u(x,0)=f(x)$.",
          },
          {
            title: "heat: separated",
            shape: "radiator",
            image: "",
            recall:
              "$\\frac{X''}X=\\frac1k\\frac{T'}T=-\\lambda^2$: $X''+\\lambda^2X=0$ and $T'=-k\\lambda^2T$, so $T=Ce^{-k\\lambda^2t}$.",
          },
          {
            title: "heat: solution",
            shape: "candle",
            image: "",
            recall:
              "$$u=\\sum_{n\\ge1}B_n\\sin\\frac{n\\pi x}{L}\\,e^{-kn^2\\pi^2t/L^2}$$ $B_n$ from $u(x,0)=f(x)$. Higher modes die faster.",
          },
          {
            title: "heat: lecture example",
            shape: "teapot",
            image: "",
            recall:
              "$u_{xx}=u_t$, $0<x<3$, ends at 0, $u(x,0)=5\\sin4\\pi x$: $n=12$, $$u=5\\sin(4\\pi x)\\,e^{-16\\pi^2t}.$$",
          },
          {
            title: "wave equation",
            shape: "guitar",
            image: "",
            recall:
              "$$u_{tt}=c^2u_{xx},\\qquad c^2=\\frac T\\rho$$ tension over mass per unit length; a string fixed at both ends.",
          },
          {
            title: "wave: assumptions and variants",
            shape: "boat",
            image: "",
            recall:
              "No damping, weight negligible, small deflection and slope. With weight: $u_{tt}=c^2u_{xx}-g$; with damping: $-\\kappa u_t$.",
          },
          {
            title: "wave: two ICs",
            shape: "drum",
            image: "",
            recall:
              "Second order in $t$, so two initial conditions: position $u(x,0)=f(x)$ and velocity $u_t(x,0)=g(x)$.",
          },
          {
            title: "wave: solution",
            shape: "wave",
            image: "",
            recall:
              "$$u=\\sum\\sin\\frac{n\\pi x}L\\Big(A_n\\cos\\frac{n\\pi ct}L+B_n\\sin\\frac{n\\pi ct}L\\Big)$$ $f$ fixes $A_n$, $g$ fixes $B_n$.",
          },
          {
            title: "released from rest",
            shape: "bow",
            image: "",
            recall:
              "$f=u_0\\sin\\frac{\\pi x}L$, $g=0$: $u=u_0\\sin\\frac{\\pi x}L\\cos\\frac{\\pi ct}L$, a standing wave at frequency $\\frac c{2L}$.",
          },
          {
            title: "Laplace's equation",
            shape: "trampoline",
            image: "",
            recall:
              "$$u_{xx}+u_{yy}=0$$ steady state (temperature, potential, flow): no time, only boundary conditions. Not the Laplace transform.",
          },
          {
            title: "Laplace: separated",
            shape: "lantern",
            image: "",
            recall:
              "$\\frac{X''}X=-\\frac{Y''}Y=-\\lambda^2$: $X=A\\cos\\lambda x+B\\sin\\lambda x$, $Y=C\\cosh\\lambda y+D\\sinh\\lambda y$.",
          },
          {
            title: "Laplace: plate problem",
            shape: "tray",
            image: "",
            recall:
              "Three edges at 0, $u(x,b)=f(x)$: $$u=\\sum K_n\\sin\\frac{n\\pi x}a\\sinh\\frac{n\\pi y}a$$ $K_n$ from the last edge.",
          },
        ],
      },
      {
        name: "week 7: probability",
        loci: [
          {
            title: "events and probability",
            shape: "die",
            image: "",
            recall:
              "$0\\le P(A)\\le1$. Equally likely outcomes: the fraction in $A$. Frequency view: the long-run fraction. Bayesian view: degree of belief.",
          },
          {
            title: "complement",
            shape: "yinyang",
            image: "",
            recall: "$P(A^c)=1-P(A)$. Fair die: $P(\\text{not }6)=\\frac56$.",
          },
          {
            title: "conditional probability",
            shape: "gate",
            image: "",
            recall: "$$P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}$$",
          },
          {
            title: "multiplication rule",
            shape: "fork",
            image: "",
            recall:
              "$P(A\\cap B)=P(A\\mid B)P(B)=P(B\\mid A)P(A)$. Two hearts without replacement: $\\frac{13}{52}\\cdot\\frac{12}{51}=\\frac1{17}$.",
          },
          {
            title: "independence",
            shape: "rails",
            image: "",
            recall: "$P(A\\mid B)=P(A)$, equivalently $P(A\\cap B)=P(A)P(B)$.",
          },
          {
            title: "addition rule",
            shape: "venn",
            image: "",
            recall:
              "$P(A\\cup B)=P(A)+P(B)-P(A\\cap B)$. Diamond or ace: $\\frac{13}{52}+\\frac4{52}-\\frac1{52}=\\frac4{13}$.",
          },
          {
            title: "mutually exclusive",
            shape: "trafficlight",
            image: "",
            recall:
              "$P(A\\cap B)=0$, so $P(A\\cup B)=P(A)+P(B)$. Mutually exclusive events (with non-zero probability) are dependent, never independent.",
          },
          {
            title: "at least one",
            shape: "lifebuoy",
            image: "",
            recall:
              "De Morgan: $P(A\\cup B\\cup\\dots)=1-P(A^c\\cap B^c\\cap\\dots)$; independent: $1-P(A^c)P(B^c)\\cdots$",
          },
          {
            title: "total probability",
            shape: "piechart",
            image: "",
            recall:
              "If $A_1,\\dots,A_k$ partition the outcomes: $$P(B)=\\sum_jP(B\\mid A_j)P(A_j)$$",
          },
          {
            title: "Bayes' theorem",
            shape: "crystalball",
            image: "",
            recall:
              "$$P(A\\mid B)=\\frac{P(B\\mid A)P(A)}{\\sum_jP(B\\mid A_j)P(A_j)}$$ Infer the cause from what you observe. Draw a tree.",
          },
          {
            title: "Bayes: TV screens",
            shape: "tv",
            image: "",
            recall:
              "10% defective, test flags 80% of them and 20% of good ones: $P(F)=0.26$, $P(D\\mid F)=\\frac{0.08}{0.26}\\approx0.31$.",
          },
          {
            title: "Bayes: witness",
            shape: "binoculars",
            image: "",
            recall:
              "Cars 90% black, 10% grey, witness right 80%, says grey: $P=\\frac{0.08}{0.26}\\approx0.31$. More likely black.",
          },
          {
            title: "Bayes: drugs test",
            shape: "pill",
            image: "",
            recall:
              "99% reliable both ways, 1% take drugs: $P(\\text{taker}\\mid+)=0.5$. Base rates matter.",
          },
          {
            title: "series reliability",
            shape: "battery",
            image: "",
            recall:
              "$$R=R_1R_2\\cdots R_n$$ all must work: worse than the weakest part.",
          },
          {
            title: "parallel reliability",
            shape: "bulb",
            image: "",
            recall:
              "$$R=1-(1-R_1)(1-R_2)\\cdots$$ at least one must work. Two 0.7 parts: 0.91; three: 0.973.",
          },
          {
            title: "bottom-up analysis",
            shape: "pyramid",
            image: "",
            recall:
              "Replace the innermost series or parallel block by one component, repeat. A (0.9) ∥ B (0.8) = 0.98, then series with C (0.95): 0.931.",
          },
          {
            title: "permutations",
            shape: "rubik",
            image: "",
            recall:
              "$k!$ orderings of $k$ items, $0!=1$. Ordered picks of $k$ from $n$: $\\frac{n!}{(n-k)!}$.",
          },
          {
            title: "combinations",
            shape: "lottery",
            image: "",
            recall:
              "$$\\binom nk=\\frac{n!}{k!(n-k)!}$$ order doesn't matter. $\\binom63=20$. Lottery $\\binom{49}6=13\\,983\\,816$.",
          },
          {
            title: "coin sequences",
            shape: "coins",
            image: "",
            recall:
              "Every specific sequence of 4 tosses has probability $\\frac1{16}$, but $P(\\text{exactly 2 heads})=\\binom42/16=\\frac6{16}$.",
          },
          {
            title: "discrete random variable",
            shape: "abacus",
            image: "",
            recall: "Countable values with $P(X=k)\\ge0$ and $\\sum P(X=k)=1$.",
          },
          {
            title: "expected value",
            shape: "scales",
            image: "",
            recall:
              "$$E[X]=\\sum_kk\\,P(X=k)$$ and $E[f(X)]=\\sum f(k)P(X=k)$. Fair die: 3.5.",
          },
          {
            title: "Bernoulli trial",
            shape: "thumbs",
            image: "",
            recall:
              "One trial, success with probability $p$, failure $1-p$: a coin toss, a good or bad item.",
          },
          {
            title: "binomial",
            shape: "galton",
            image: "",
            recall:
              "$X\\sim B(n,p)$: successes in $n$ independent trials with the same $p$. $$P(X=k)=\\binom nkp^k(1-p)^{n-k}$$",
          },
          {
            title: "binomial mean and variance",
            shape: "chair",
            image: "",
            recall:
              "$E[X]=np$, $\\operatorname{Var}(X)=np(1-p)$: a sum of $n$ Bernoullis, each with mean $p$ and variance $p-p^2$.",
          },
          {
            title: "binomial example",
            shape: "crown",
            image: "",
            recall:
              "$B(10,0.5)$: $P(X\\le6)=\\sum_{k=0}^6\\binom{10}k0.5^{10}=0.8281$.",
          },
        ],
      },
      {
        name: "week 8: random variables",
        loci: [
          {
            title: "means always add",
            shape: "cups",
            image: "",
            recall:
              "$E[aX+bY]=a\\mu_X+b\\mu_Y$ for any $X,Y$, dependent or not.",
          },
          {
            title: "product of independents",
            shape: "dicepair",
            image: "",
            recall:
              "$X,Y$ independent: $E[XY]=E[X]E[Y]$. Two dice: $3.5^2=12.25$.",
          },
          {
            title: "variance",
            shape: "accordion",
            image: "",
            recall:
              "$$\\operatorname{Var}(X)=E[(X-\\mu)^2]=E[X^2]-\\mu^2$$ $\\sigma=\\sqrt{\\operatorname{Var}}$, same units as $X$. Die: $\\frac{35}{12}$, $\\sigma\\approx1.71$.",
          },
          {
            title: "scaling variance",
            shape: "projector",
            image: "",
            recall: "$\\operatorname{Var}(aX+b)=a^2\\operatorname{Var}(X)$.",
          },
          {
            title: "variances add",
            shape: "heart",
            image: "",
            recall:
              "Independent: $\\operatorname{Var}(X+Y)=\\operatorname{Var}X+\\operatorname{Var}Y$, and $\\operatorname{Var}(X-Y)$ is the same: still plus.",
          },
          {
            title: "plane passengers",
            shape: "plane",
            image: "",
            recall:
              "200 passengers, $\\mu=72.4$, $\\sigma=15$ kg: total mean 14 480 kg, SD $\\sqrt{200}\\cdot15\\approx212$ kg. SD grows like $\\sqrt n$.",
          },
          {
            title: "Poisson",
            shape: "fish",
            image: "",
            recall:
              "Independent random events in a fixed interval, mean $\\lambda$: $$P(X=k)=\\frac{e^{-\\lambda}\\lambda^k}{k!}$$ $E=\\operatorname{Var}=\\lambda$.",
          },
          {
            title: "Poisson process",
            shape: "geiger",
            image: "",
            recall:
              "Rate $v$: the count in time $t$ is Poisson with $\\lambda=vt$. Independent Poissons add to a Poisson.",
          },
          {
            title: "Poisson or not",
            shape: "busstop",
            image: "",
            recall:
              "Not Poisson: timetabled trains or planes, floods hitting many at once, a fixed number of trials (binomial), a time (exponential).",
          },
          {
            title: "Poisson approximates binomial",
            shape: "hook",
            image: "",
            recall:
              "$B(n,p)\\approx\\text{Po}(np)$ for large $n$, small $p$ ($np\\lesssim7$). $p=10^{-6}$, $n=5\\times10^6$: $P(X\\ge3)\\approx0.875$.",
          },
          {
            title: "exam 4: packets",
            shape: "router",
            image: "",
            recall:
              "2 per minute, $N_t\\sim\\text{Po}(2t)$: $P(N_3=4)=54e^{-6}\\approx0.134$, $P(N_1\\ge1)=1-e^{-2}\\approx0.865$.",
          },
          {
            title: "exam 4: switch-off time",
            shape: "remote",
            image: "",
            recall:
              "$P(\\text{miss one})\\le0.05$ needs $e^{-2t}\\ge0.95$: $t\\le\\frac{-\\ln0.95}2\\approx0.0256$ min $\\approx1.54$ s.",
          },
          {
            title: "continuous RV",
            shape: "hose",
            image: "",
            recall:
              "$P(X=x)=0$ for any exact value; only intervals have probability. $$P(a\\le X\\le b)=\\int_a^bf\\,dx,\\quad\\int f=1$$ $f$ can exceed 1.",
          },
          {
            title: "cdf",
            shape: "ramp",
            image: "",
            recall:
              "$F(x)=P(X\\le x)=\\int_{-\\infty}^xf$, $f=F'$. $F$ rises from 0 to 1.",
          },
          {
            title: "mean, variance, median",
            shape: "boxplot",
            image: "",
            recall:
              "$\\mu=\\int xf\\,dx$, $\\sigma^2=\\int x^2f\\,dx-\\mu^2$, median $m$: $F(m)=\\frac12$. Mode: where $f$ peaks.",
          },
          {
            title: "pdf exam checklist",
            shape: "clipboard",
            image: "",
            recall:
              "Normalise ($\\int f=1$ gives $k$), mean, probability over the range, cdf piecewise (0, integral, 1), median from $F(m)=\\frac12$.",
          },
          {
            title: "uniform",
            shape: "tie",
            image: "",
            recall:
              "$U(\\alpha_1,\\alpha_2)$: $f=\\frac1{\\alpha_2-\\alpha_1}$, $E=\\frac{\\alpha_1+\\alpha_2}2$, $\\operatorname{Var}=\\frac{(\\alpha_2-\\alpha_1)^2}{12}$. A bus every 10 min: wait $\\sim U(0,10)$, mean 5.",
          },
          {
            title: "exponential",
            shape: "hourglass",
            image: "",
            recall:
              "Time to the next event at rate $v$: $$f=ve^{-vy},\\quad F=1-e^{-vy},\\quad P(Y>y)=e^{-vy}$$ $E=\\frac1v$, $\\sigma=\\mu$.",
          },
          {
            title: "Poisson vs exponential",
            shape: "bookends",
            image: "",
            recall:
              "Poisson counts events (discrete); exponential times them (continuous). $P(\\text{none in }t)=e^{-vt}=P(T>t)$.",
          },
          {
            title: "memoryless",
            shape: "fishbowl",
            image: "",
            recall:
              "$P(T>s+t\\mid T>s)=P(T>t)$: an old part is as good as new. If used parts fail sooner, it isn't exponential.",
          },
          {
            title: "exponential example",
            shape: "barrel",
            image: "",
            recall:
              "10% fail by 1000 h: $v=\\frac{-\\ln0.9}{1000}=1.054\\times10^{-4}$/h. $P(>5000\\text{ h})=0.9^5\\approx0.59$. Mean $=$ SD $\\approx9491$ h.",
          },
          {
            title: "lightning",
            shape: "bolt",
            image: "",
            recall:
              "3 deaths a year: $P(\\text{one within a year})=1-e^{-3}\\approx0.95$.",
          },
          {
            title: "normal",
            shape: "bellcurve",
            image: "",
            recall:
              "$$X\\sim N(\\mu,\\sigma^2),\\quad f=\\frac1{\\sqrt{2\\pi\\sigma^2}}e^{-(x-\\mu)^2/2\\sigma^2}$$ The second parameter is the variance.",
          },
          {
            title: "standardise",
            shape: "cutter",
            image: "",
            recall:
              "$$Z=\\frac{X-\\mu}\\sigma\\sim N(0,1)$$ then use the tables: there is no closed-form integral.",
          },
        ],
      },
      {
        name: "week 9: normal distribution and CLT",
        loci: [
          {
            title: "key $z$ values",
            shape: "target",
            image: "",
            recall:
              "Two-sided 90%: $1.645$. 95%: $1.96$. 99%: $2.576$. So $\\mu\\pm1.96\\sigma$ holds 95%.",
          },
          {
            title: "symmetry",
            shape: "kite",
            image: "",
            recall: "$P(Z<-a)=P(Z>a)=1-P(Z<a)$.",
          },
          {
            title: "thermometer error",
            shape: "thermometer",
            image: "",
            recall: "$Z\\sim N(0,1)$: $P(Z<-1.54)=0.0618$.",
          },
          {
            title: "copper pipe",
            shape: "pipe",
            image: "",
            recall:
              "$X\\sim N(15.00,0.02^2)$: $P(X>14.99)=P(Z>-0.5)=0.6915$. 95% range $15\\pm1.96(0.02)$: 14.96 to 15.04 mm.",
          },
          {
            title: "sums of normals",
            shape: "totem",
            image: "",
            recall:
              "Independent: $$\\sum c_iX_i\\sim N\\Big(\\sum c_i\\mu_i,\\ \\sum c_i^2\\sigma_i^2\\Big)$$",
          },
          {
            title: "pipe and fitting",
            shape: "wrench",
            image: "",
            recall:
              "$Y-X\\sim N(0.07,\\ 0.02^2+0.022^2)$, SD 0.0297: $P(\\text{fits})=P(Z>-2.35)\\approx0.991$. Fit more often: smaller variance or bigger gap.",
          },
          {
            title: "central limit theorem",
            shape: "dicecup",
            image: "",
            recall:
              "IID with mean $\\mu$, variance $\\sigma^2$: $$\\bar X\\approx N\\Big(\\mu,\\frac{\\sigma^2}n\\Big),\\quad\\sum X_i\\approx N(n\\mu,n\\sigma^2)$$ whatever the original distribution.",
          },
          {
            title: "London Eye",
            shape: "ferris",
            image: "",
            recall:
              "800 people, $\\mu=72.4$, $\\sigma=15$ kg: total $\\sim N(57\\,920,\\ 180\\,000)$, SD $\\approx424$ kg.",
          },
          {
            title: "normal approx to binomial",
            shape: "skyline",
            image: "",
            recall:
              "$n$ large, $np$ not near $0$ or $n$: $B(n,p)\\approx N(np,\\ np(1-p))$.",
          },
          {
            title: "continuity correction",
            shape: "bandage",
            image: "",
            recall:
              "$P(X\\le6)\\to P(Y<6.5)$, $P(X\\ge3)\\to P(Y>2.5)$, $P(X=4)\\to P(3.5<Y<4.5)$.",
          },
          {
            title: "coin check",
            shape: "piggybank",
            image: "",
            recall:
              "$B(10,0.5)$, $P(X\\le6)$: exact 0.8281, normal $\\Phi(1.5/\\sqrt{2.5})=\\Phi(0.9487)=0.8286$.",
          },
          {
            title: "normal approx to Poisson",
            shape: "jellyfish",
            image: "",
            recall:
              "$\\lambda>7$: $\\text{Po}(\\lambda)\\approx N(\\lambda,\\lambda)$, with continuity correction. Stock with $\\lambda=20$, $P(\\text{run out})<0.005$: order 32.",
          },
          {
            title: "types of data",
            shape: "crate",
            image: "",
            recall:
              "Nominal (a word), ordinal (ordered categories), quantitative: discrete (counts) or continuous (measurements).",
          },
          {
            title: "charts",
            shape: "bars",
            image: "",
            recall:
              "Discrete: frequency table and bar chart. Continuous: grouped table and histogram, area $\\propto$ frequency.",
          },
          {
            title: "mean, median, mode",
            shape: "cones",
            image: "",
            recall:
              "Mean $\\bar x=\\frac1n\\sum x_i$, pulled by tails. Median: the middle value, robust. Mode: the most frequent. 3, 7, 1, 9, 4 → median 4.",
          },
          {
            title: "skew",
            shape: "fin",
            image: "",
            recall:
              "Right skew: long tail of high values, mean > median. Left skew: mean < median. Most values above the mean → negatively skewed.",
          },
          {
            title: "estimators",
            shape: "darts",
            image: "",
            recall:
              "Unbiased: $E[\\hat\\theta]=\\theta$ on average over samples. Efficient: small $\\operatorname{Var}(\\hat\\theta)$.",
          },
          {
            title: "maximum likelihood",
            shape: "telescope",
            image: "",
            recall:
              "The $\\theta$ that maximises $P(\\text{data}\\mid\\theta)$. For normal data it minimises $\\sum(X_i-\\mu)^2$, giving $\\hat\\mu=\\bar X$, unbiased.",
          },
          {
            title: "ML variance is biased",
            shape: "bowling",
            image: "",
            recall:
              "$\\hat\\sigma^2=\\frac1n\\sum(X_i-\\bar X)^2$ has $E=\\frac{n-1}n\\sigma^2$: too low, because $\\bar X$ sits closer to the data than $\\mu$. Use $n-1$.",
          },
          {
            title: "sampling bias",
            shape: "spoon",
            image: "",
            recall:
              "Sussex students or newspaper volunteers: biased for all UK adults. A bigger sample doesn't cure bias: a precise answer to the wrong question.",
          },
        ],
      },
      {
        name: "week 10: CIs, acceptance sampling",
        loci: [
          {
            title: "sample variance",
            shape: "tape",
            image: "",
            recall:
              "$$s^2=\\frac1{n-1}\\sum(x_i-\\bar x)^2=\\frac{\\sum x_i^2-n\\bar x^2}{n-1}$$ $n-1$ makes it unbiased.",
          },
          {
            title: "frequency data",
            shape: "tally",
            image: "",
            recall:
              "Values $x_i$ with frequencies $f_i$, $n=\\sum f_i$: $\\bar x=\\frac{\\sum f_ix_i}n$, $s^2=\\frac{\\sum f_ix_i^2-n\\bar x^2}{n-1}$.",
          },
          {
            title: "quick check",
            shape: "tick",
            image: "",
            recall:
              "Deviations $-2,2,0$: $s^2=\\frac{4+4+0}2=4$, $s=2$. 80 drivers' accidents: $s\\approx1.45$.",
          },
          {
            title: "CI idea",
            shape: "ringtoss",
            image: "",
            recall:
              "$\\bar X\\sim N(\\mu,\\sigma^2/n)$, so 95% of the time $\\bar X$ is within $1.96\\sigma/\\sqrt n$ of $\\mu$. Turn it round to bound $\\mu$.",
          },
          {
            title: "CI with $\\sigma$ known",
            shape: "clamp",
            image: "",
            recall:
              "$$\\bar X\\pm z\\frac{\\sigma}{\\sqrt n}$$ (or $n$ large so $\\sigma\\approx s$). 95%: $z=1.96$, 99%: $2.576$.",
          },
          {
            title: "one-sided bound",
            shape: "bollard",
            image: "",
            recall: "One-sided 95% uses $z=1.645$: all 5% in one tail.",
          },
          {
            title: "CI meaning",
            shape: "lasso",
            image: "",
            recall:
              "Repeat the sampling: about 95% of the intervals contain the true $\\mu$. $\\mu$ never moves; the interval does.",
          },
          {
            title: "about the mean, not individuals",
            shape: "pawns",
            image: "",
            recall:
              "A 95% CI for mean weight doesn't hold 95% of items: individuals spread $\\pm1.96\\sigma$, about $\\sqrt n$ times wider.",
          },
          {
            title: "fuel efficiency",
            shape: "car",
            image: "",
            recall:
              "$n=100$, $\\bar X=55.40$, $\\sigma=1.2$: SE 0.12. 95%: $(55.165,\\ 55.635)$. 99%: $55.40\\pm0.309$.",
          },
          {
            title: "proportion CI",
            shape: "pizza",
            image: "",
            recall:
              "$$\\hat p\\pm z\\sqrt{\\frac{\\hat p(1-\\hat p)}n}$$ 350 of 1000: $0.35\\pm0.030$, 32% to 38%.",
          },
          {
            title: "$t$ interval",
            shape: "tent",
            image: "",
            recall:
              "$\\sigma$ unknown, normal data, small $n$: $$\\bar X\\pm t_{n-1}\\frac s{\\sqrt n}$$",
          },
          {
            title: "$t$ distribution",
            shape: "sombrero",
            image: "",
            recall:
              "Lower peak, fatter tails than normal. 95% two-sided $t_\\nu$: 12.71 ($\\nu=1$), 2.57 (5), 2.23 (10), 2.09 (20), 1.96 ($\\infty$).",
          },
          {
            title: "steel plates",
            shape: "plate",
            image: "",
            recall:
              "$n=10$, $\\bar X=2.13$, $s=0.25$: $t_9=2.2622$, $2.13\\pm0.18$ kg. Using 1.96 is about 13% too narrow.",
          },
          {
            title: "narrower CI",
            shape: "tweezers",
            image: "",
            recall:
              "Lower confidence, larger $n$ or smaller $\\sigma$. A smaller sample mean doesn't change the width. 99% is about 31% wider than 95%.",
          },
          {
            title: "acceptance sampling",
            shape: "conveyor",
            image: "",
            recall:
              "Inspect a sample of $n$ from a large batch, $X$ = defectives $\\sim B(n,p)$. Reject if $X>c$, accept if $X\\le c$.",
          },
          {
            title: "OC curve",
            shape: "hill",
            image: "",
            recall:
              "$$L(p)=P(\\text{accept})=\\sum_{k=0}^c\\binom nkp^k(1-p)^{n-k}$$ decreasing in $p$. A lower $c$ lowers $L$ everywhere.",
          },
          {
            title: "quality levels",
            shape: "rosette",
            image: "",
            recall:
              "Acceptable quality level $p_1$ (want to accept). Unacceptable quality level $p_2$ (want to reject).",
          },
          {
            title: "producer's and consumer's risk",
            shape: "shopbag",
            image: "",
            recall:
              "Producer's risk $\\alpha=1-L(p_1)$: a good batch rejected. Consumer's risk $\\beta=L(p_2)$: a bad batch accepted.",
          },
          {
            title: "using the tables",
            shape: "map",
            image: "",
            recall:
              "$p_1=2\\%$, $p_2=6\\%$, $\\alpha=\\beta=10\\%$: $n=153$, $c=5$. $p_1=1\\%$, $p_2=3\\%$, $\\alpha=\\beta=5\\%$: $n=521$, $c=9$.",
          },
          {
            title: "computing the risks",
            shape: "warnsign",
            image: "",
            recall:
              "$n=100$, $c=2$, $p_1=0.01$, $p_2=0.05$: $\\alpha\\approx0.079$, $\\beta\\approx0.118$.",
          },
          {
            title: "what raises $\\beta$",
            shape: "jack",
            image: "",
            recall:
              "Lowering $p_2$ (to 4%) raises $\\beta$. Changing $p_1$ doesn't affect $\\beta$. Rejecting if more than 1 lowers it.",
          },
        ],
      },
      {
        name: "week 11: reliability and exam prep",
        loci: [
          {
            title: "two-stage plan",
            shape: "bunkbed",
            image: "",
            recall:
              "Sample $n_1$: accept if $X_1\\le c_1$, reject if $X_1>c_2$. In between, sample $n_2$ more and accept if $X_2\\le c_3$.",
          },
          {
            title: "two-stage example",
            shape: "parcel",
            image: "",
            recall:
              "$n_1=75$ (accept $<2$, reject $>3$), else 120 more, reject if $X_2>4$. At $p=0.02$: $$P(\\text{reject})=P(X_1>3)+[P(X_1{=}2)+P(X_1{=}3)]P(X_2>4)\\approx0.099$$",
          },
          {
            title: "reliability function",
            shape: "helmet",
            image: "",
            recall: "$$R(t)=P(T>t)=1-F(t)=\\int_t^\\infty f\\,dx$$",
          },
          {
            title: "failure rate",
            shape: "matchstick",
            image: "",
            recall:
              "$$\\phi(t)=\\frac{f(t)}{R(t)}$$ the failure rate among survivors at $t$. MTTF $=\\int_0^\\infty tf\\,dt$.",
          },
          {
            title: "exponential: constant rate",
            shape: "tap",
            image: "",
            recall:
              "$f=ve^{-vt}$ gives $R=e^{-vt}$ and $\\phi=v$: no ageing. MTTF $=1/v$.",
          },
          {
            title: "bathtub curve",
            shape: "bathtub",
            image: "",
            recall:
              "Real parts: falling failure rate early (infant mortality, burn-in), constant in the middle, rising at the end (wear-out).",
          },
          {
            title: "accelerated life testing",
            shape: "oven",
            image: "",
            recall:
              "Test long-lived parts under harsher conditions (heat, voltage, load) to see failures sooner, then extrapolate.",
          },
          {
            title: "censored data",
            shape: "redacted",
            image: "",
            recall:
              "Constant rate: $$\\hat v=\\frac{\\text{failures}}{\\text{total time on test}}$$ 50 parts, 2 weeks, 20 fail at 1.2 wk on average: 84 component-weeks, MTTF 4.2 wk.",
          },
          {
            title: "power-law lifetime",
            shape: "pylon",
            image: "",
            recall:
              "$f=kt^{-3}$, $t\\ge1$: $k=2$, $E[T]=2$, $R=t^{-2}$, $\\phi=\\frac2t$: falling, so survivors get more reliable.",
          },
          {
            title: "exam format",
            shape: "calendar",
            image: "",
            recall:
              "2 hours, in person, 80% of the module. Five problems in two parts. Two worksheets make up the other 20%.",
          },
          {
            title: "exam problem 1",
            shape: "lighthouse",
            image: "",
            recall:
              "1a: first-order ODEs (integrating factor, separable). 1b: second order: auxiliary equation (real, repeated, complex roots), undetermined coefficients, ICs.",
          },
          {
            title: "exam problem 2",
            shape: "windmill",
            image: "",
            recall:
              "2a: (inverse) Laplace transforms from the table. 2b–c: solve ODEs with Laplace, including step and delta functions.",
          },
          {
            title: "exam problem 3",
            shape: "igloo",
            image: "",
            recall:
              "One of: convolution theorem with Laplace, numerical methods (Euler), or PDEs (direct integration, separation of variables).",
          },
          {
            title: "exam problem 4",
            shape: "tower",
            image: "",
            recall:
              "Binomial, Poisson and normal distributions, and confidence intervals.",
          },
          {
            title: "exam problem 5",
            shape: "balloon",
            image: "",
            recall:
              "A pdf: normalise, mean, cdf, median. Acceptance sampling (one stage). Reliability.",
          },
          {
            title: "problem set 2",
            shape: "gift",
            image: "",
            recall:
              "Same layout: separable and second-order ODE; Laplace from the definition, inverse, ODE; integrating factor and Euler; Poisson; a pdf.",
          },
        ],
      },
    ],
  },
];
