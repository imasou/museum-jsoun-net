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
// Three Year 2 modules: mathematics 2, fluid mechanics and strength of materials. One
// floor per week, bite-sized items covering the topic notes, each standing as
// an object that cues it.
/** @type {import("./modules.js").Module[]} */
export const MODULES = [
  {
    name: "mathematics 2",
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
  {
    name: "fluid mechanics",
    hue: 0.5,
    weeks: [
      {
        name: "week 1: properties, statics",
        loci: [
          {
            title: "what a fluid is",
            shape: "jellyfish",
            image: "",
            recall:
              "A liquid or gas. It can't resist a shear stress by static deformation: it keeps deforming for as long as the shear acts.",
          },
          {
            title: "density and specific gravity",
            shape: "brick",
            image: "",
            recall:
              "$\\rho$ = mass per unit volume, kg/m³. Specific gravity is relative to water, so mercury at 13.6 means $\\rho=13\\,600$ kg/m³.",
          },
          {
            title: "Newton's law of viscosity",
            shape: "honey",
            image: "",
            recall:
              "$$\\tau=\\mu\\,\\frac{du}{dy}$$ $\\mu$ is the dynamic viscosity, in kg/(m s) = N s/m²: the resistance to shear.",
          },
          {
            title: "kinematic viscosity",
            shape: "oilcan",
            image: "",
            recall:
              "$$\\nu=\\frac\\mu\\rho$$ in m²/s: viscosity per unit density.",
          },
          {
            title: "ideal gas law",
            shape: "balloon",
            image: "",
            recall: "$$p=\\rho RT$$ $R=287$ J/(kg K) for air, $T$ in kelvin.",
          },
          {
            title: "air density at 1 bar, 20 °C",
            shape: "scales",
            image: "",
            recall:
              "$$\\rho=\\frac{10^5}{287\\times293.15}=1.19\\text{ kg/m}^3$$",
          },
          {
            title: "gas viscosity and temperature",
            shape: "oven",
            image: "",
            recall:
              "Rises with temperature, because there are more molecular collisions. Air at 20 °C: $\\mu=1.89\\times10^{-5}$ kg/(m s).",
          },
          {
            title: "liquid viscosity and temperature",
            shape: "pancake",
            image: "",
            recall:
              "Set by cohesion, so it usually falls as the liquid warms: hot syrup runs faster.",
          },
          {
            title: "continuum assumption",
            shape: "shakers",
            image: "",
            recall:
              "Properties vary continuously in space. It holds because even $10^{-9}$ mm³ of air has about $3\\times10^7$ molecules.",
          },
          {
            title: "streamline",
            shape: "darts",
            image: "",
            recall:
              "Tangent to the velocity at every point, at one instant. No fluid crosses it, so a solid boundary is a streamline.",
          },
          {
            title: "streakline",
            shape: "candle",
            image: "",
            recall:
              "Joins all the particles that have passed through one given point, like smoke from a wick or dye from a needle.",
          },
          {
            title: "pathline",
            shape: "snail",
            image: "",
            recall: "The route one particle follows over time.",
          },
          {
            title: "when the lines coincide",
            shape: "trafficlight",
            image: "",
            recall:
              "Streamline, streakline and pathline are the same in steady flow. In unsteady flow they generally differ.",
          },
          {
            title: "pairs of flow types",
            shape: "switch",
            image: "",
            recall:
              "Steady: variables independent of time. Inviscid: viscosity negligible. Incompressible: density effectively constant. Irrotational: zero vorticity.",
          },
          {
            title: "Mach regimes",
            shape: "speedometer",
            image: "",
            recall:
              "$M=V/a$. Below 0.3 treat as incompressible; 0.3–0.8 subsonic; 0.8–1.2 transonic; above 1.2 supersonic; above 5 hypersonic.",
          },
          {
            title: "pressure in every direction",
            shape: "beachball",
            image: "",
            recall:
              "At a point in a fluid at rest the pressure is the same in every direction. A small prism's weight vanishes faster than its face forces.",
          },
          {
            title: "pressure with height",
            shape: "diver",
            image: "",
            recall:
              "$$\\frac{dp}{dz}=-\\rho g\\quad(z\\text{ up})$$ Constant $\\rho$: $p+\\rho gz$ is constant. Only the height matters, not the container's shape.",
          },
          {
            title: "inclined tube example",
            shape: "slide",
            image: "",
            recall:
              "3.6 m at 30°, 1.0 bar at the top and 1.2 bar at the bottom: $\\Delta z=1.8$ m, so $\\rho=\\frac{0.2\\times10^5}{9.81\\times1.8}=1133$ kg/m³.",
          },
          {
            title: "hydraulic lever",
            shape: "jack",
            image: "",
            recall:
              "Two pistons at one level feel the same pressure, so $$\\frac{F_2}{F_1}=\\frac{A_2}{A_1}$$",
          },
          {
            title: "force on a flat surface",
            shape: "dam",
            image: "",
            recall:
              "$$F=(\\text{pressure at the centroid})\\times A$$ It acts normal to the surface.",
          },
          {
            title: "centre of pressure",
            shape: "gate",
            image: "",
            recall:
              "Where the resultant acts. Vertical wall, zero pressure at the top edge: two-thirds of the way down. Horizontal plate: the centroid.",
          },
          {
            title: "inclined or curved surface",
            shape: "hill",
            image: "",
            recall:
              "$R_H$ = force on the vertical projection. $R_V$ = weight of fluid above. $R=\\sqrt{R_H^2+R_V^2}$ at $\\tan^{-1}(R_V/R_H)$.",
          },
          {
            title: "submerged plate example",
            shape: "fishbowl",
            image: "",
            recall:
              "3 m plate at 30°, bottom edge 3 m deep: mean depth 2.25 m, so $R=(101\\,325+22\\,073)\\times3=3.70\\times10^5$ N per metre.",
          },
          {
            title: "oil on water example",
            shape: "cake",
            image: "",
            recall:
              "0.5 m oil (500 kg/m³) on 1 m water: $613+7358=7970$ N per metre of wall. The oil's pressure carries down into the water.",
          },
          {
            title: "reservoir valve example",
            shape: "valve",
            image: "",
            recall:
              "2 m valve with its lowest point at the base, held by $9\\times10^4$ Pa: $\\rho g(H-1)=9\\times10^4$, so it opens at $H=10.17$ m.",
          },
          {
            title: "Archimedes",
            shape: "duck",
            image: "",
            recall:
              "Upthrust = weight of the fluid displaced. A floating body displaces its own weight of fluid.",
          },
        ],
      },
      {
        name: "week 2: atmosphere, Bernoulli",
        loci: [
          {
            title: "standard atmosphere, sea level",
            shape: "globe",
            image: "",
            recall:
              "ISA: $P_{SL}=101\\,325$ Pa, $T_{SL}=288.15$ K (15 °C), $\\rho=1.225$ kg/m³. Treated as a fluid at rest.",
          },
          {
            title: "lapse rate",
            shape: "snowman",
            image: "",
            recall:
              "Falls 6.5 K/km up to 11 km (troposphere): $T=T_{SL}-Lz$. Above that, constant at 216.5 K.",
          },
          {
            title: "pressure at altitude",
            shape: "tent",
            image: "",
            recall:
              "$$\\frac P{P_{SL}}=\\left(1-\\frac{Lz}{T_{SL}}\\right)^{g/LR}$$ with $\\frac g{LR}=5.26$. Use $L=0.0065$ K/m.",
          },
          {
            title: "deriving pressure at altitude",
            shape: "ladder",
            image: "",
            recall:
              "Put $\\rho=\\frac p{RT}$ and $T=T_{SL}-Lz$ into $\\frac{dp}{dz}=-\\rho g$, separate, and integrate.",
          },
          {
            title: "altitude from pressure",
            shape: "stairs",
            image: "",
            recall:
              "$$z=\\frac{T_{SL}}L\\left[1-\\left(\\frac P{P_{SL}}\\right)^{LR/g}\\right]$$",
          },
          {
            title: "how an altimeter goes wrong",
            shape: "altimeter",
            image: "",
            recall:
              "It measures pressure and converts it with ISA values, so it is wrong when real sea-level conditions differ.",
          },
          {
            title: "correcting an altimeter",
            shape: "plane",
            image: "",
            recall:
              "1. Reading + ISA constants → actual pressure. 2. That pressure + actual $P_{SL}$, $T_{SL}$ → true altitude.",
          },
          {
            title: "altimeter example",
            shape: "parachute",
            image: "",
            recall:
              "Reads 5000 m, sea level 101 500 Pa and 25 °C: $P=5.40\\times10^4$ Pa, true $z\\approx5186$ m. On landing it shows −14.5 m.",
          },
          {
            title: "QNH, QFE, QNE",
            shape: "radio",
            image: "",
            recall:
              "QNH: altitude above mean sea level. QFE: height above the airfield. QNE (1013.25 hPa): flight level.",
          },
          {
            title: "manometer",
            shape: "manometer",
            image: "",
            recall:
              "$$p_{abs}=p_{ref}+\\rho_mgh$$ $\\rho_m$ is the manometer liquid's density, $h$ the level difference.",
          },
          {
            title: "manometer method",
            shape: "seesaw",
            image: "",
            recall:
              "Pick a level through the same liquid in both limbs: the pressures there are equal. Write each side and solve. Ignore gas columns.",
          },
          {
            title: "which way the liquid moves",
            shape: "straw",
            image: "",
            recall:
              "Pushed down on the high-pressure side. Open limb higher: the pressure is above atmospheric. Sealed, evacuated limb: reads absolute.",
          },
          {
            title: "mercury example",
            shape: "thermometer",
            image: "",
            recall:
              "0.9 m, open limb higher: $p_g=13\\,600\\times9.81\\times0.9=1.20\\times10^5$ Pa, $p_{abs}=2.20\\times10^5$ Pa. Water would need 12.24 m.",
          },
          {
            title: "continuity in a pipe",
            shape: "hose",
            image: "",
            recall:
              "$$\\dot m=\\rho AU=\\text{constant}$$ Constant density: $A_1U_1=A_2U_2$. Half the diameter, four times the speed.",
          },
          {
            title: "bulk velocity",
            shape: "calculator",
            image: "",
            recall:
              "$$\\bar U=\\frac{\\dot m}{\\rho A}=\\frac1{\\rho A}\\int_A\\rho U\\,dA$$ Use it when the velocity varies over the section.",
          },
          {
            title: "2D continuity",
            shape: "crate",
            image: "",
            recall:
              "$$\\frac{\\partial u}{\\partial x}+\\frac{\\partial v}{\\partial y}=0$$ for incompressible flow. $u=2x$, $v=-2y$ gives $2-2=0$, so it is possible.",
          },
          {
            title: "Bernoulli's equation",
            shape: "rollercoaster",
            image: "",
            recall:
              "$$p+\\tfrac12\\rho U^2+\\rho gz=\\text{constant}$$ along a streamline.",
          },
          {
            title: "Bernoulli's conditions",
            shape: "clipboard",
            image: "",
            recall: "Steady, inviscid, incompressible, along a streamline.",
          },
          {
            title: "Bernoulli's terms",
            shape: "totem",
            image: "",
            recall:
              "$p$ static, $\\frac12\\rho U^2$ dynamic, $\\rho gz$ hydrostatic; the sum is total pressure. Each is energy per unit volume.",
          },
          {
            title: "choosing the two points",
            shape: "map",
            image: "",
            recall:
              "Free surface: $p=p_{atm}$. Large tank: $U\\approx0$. Free jet: $p=p_{atm}$. Two unknown speeds: add continuity.",
          },
          {
            title: "draining tank",
            shape: "tap",
            image: "",
            recall:
              "$$U=\\sqrt{2g\\,\\Delta z}$$ $\\Delta z=9.9$ m gives 13.94 m/s. Through a 10 mm pipe, $\\dot m=1.09$ kg/s.",
          },
          {
            title: "narrowing tube example",
            shape: "trumpet",
            image: "",
            recall:
              "Air at 5 m/s, 0.1 m narrowing to 0.08 m: $U_2=5(0.1/0.08)^2=7.81$ m/s and $p_1-p_2=22.1$ Pa.",
          },
          {
            title: "when Bernoulli fails",
            shape: "warnsign",
            image: "",
            recall:
              "In boundary layers and wakes, across pumps, fans and shocks, and above $M=0.3$.",
          },
        ],
      },
      {
        name: "week 3: momentum, stream function",
        loci: [
          {
            title: "force–momentum equation",
            shape: "bat",
            image: "",
            recall:
              "$$\\sum F_x=\\dot m\\,(U_{x2}-U_{x1})$$ for steady flow. Momentum out minus momentum in, and $F$ is the force on the fluid.",
          },
          {
            title: "control volume steps",
            shape: "parcel",
            image: "",
            recall:
              "Cut the inlet and outlet, axes along the inlet. Continuity → speed, Bernoulli → pressure, then momentum in $x$ and $y$.",
          },
          {
            title: "pressure on the cut faces",
            shape: "thumbs",
            image: "",
            recall:
              "$p_1A_1$ and $p_2A_2$ both push inwards on the control volume.",
          },
          {
            title: "pipe bend, $F_x$",
            shape: "pipe",
            image: "",
            recall:
              "$$F_x=p_1A_1-p_2A_2\\cos\\theta-\\dot m(u_2\\cos\\theta-u_1)$$ Fluid on pipe, along the inlet flow.",
          },
          {
            title: "pipe bend, $F_y$",
            shape: "elbow",
            image: "",
            recall:
              "$$F_y=p_2A_2\\sin\\theta+\\dot mu_2\\sin\\theta$$ on the outside of the bend. $F=\\sqrt{F_x^2+F_y^2}$, $\\alpha=\\tan^{-1}(F_y/F_x)$.",
          },
          {
            title: "60° reducing bend example",
            shape: "compass",
            image: "",
            recall:
              "$u_2=200$ m/s, $\\dot m=4.35$ kg/s, $p_2=7.69\\times10^4$ Pa: $F_x=6171$, $F_y=1930$, so $F=6466$ N at 17.4°.",
          },
          {
            title: "gauge or absolute",
            shape: "easel",
            image: "",
            recall:
              "For the force on a pipe's supports use gauge pressures, since the atmosphere pushes on the outside too.",
          },
          {
            title: "jet hitting a plate",
            shape: "waterwheel",
            image: "",
            recall:
              "$$F_n=\\dot mV\\sin\\theta,\\quad F_t=0$$ $\\theta$ is between the jet and the plate, without friction.",
          },
          {
            title: "stream function $\\psi$",
            shape: "trident",
            image: "",
            recall:
              "$$u=\\frac{\\partial\\psi}{\\partial y},\\quad v=-\\frac{\\partial\\psi}{\\partial x}$$ It satisfies 2D continuity automatically.",
          },
          {
            title: "$\\psi$ in polar form",
            shape: "windmill",
            image: "",
            recall:
              "$$v_r=\\frac1r\\frac{\\partial\\psi}{\\partial\\theta},\\quad v_t=-\\frac{\\partial\\psi}{\\partial r}$$",
          },
          {
            title: "$\\psi$ on a streamline",
            shape: "rails",
            image: "",
            recall:
              "$\\psi$ is constant along it. $\\lvert\\psi_2-\\psi_1\\rvert$ is the flow rate per unit depth between two of them, in m²/s.",
          },
          {
            title: "velocity from $\\psi$",
            shape: "signpost",
            image: "",
            recall:
              "$\\psi=6x^2+5y$ at $(1,3)$: $u=5$, $v=-12x=-12$, so $V=13$ m/s at $-67.4°$. Check the quadrant.",
          },
          {
            title: "$\\psi=6x+3y$",
            shape: "ruler",
            image: "",
            recall:
              "$u=3$, $v=-6$: 6.71 m/s at $-63.4°$. Straight streamlines $y=-2x+c$, and irrotational.",
          },
          {
            title: "$\\psi$ from $u$ and $v$",
            shape: "rubik",
            image: "",
            recall:
              "Integrate $u$ with respect to $y$, then use $v$ to fix the unknown function of $x$.",
          },
          {
            title: "circulation $\\Gamma$",
            shape: "carousel",
            image: "",
            recall:
              "$$\\Gamma=\\oint V_t\\,ds$$ round a closed loop, in m²/s. A property of a region.",
          },
          {
            title: "vorticity $\\omega$",
            shape: "spinningtop",
            image: "",
            recall:
              "$$\\omega=\\frac{\\partial v}{\\partial x}-\\frac{\\partial u}{\\partial y}$$ Circulation per unit area at a point, in s⁻¹. $\\Gamma=\\int\\omega\\,dA$.",
          },
          {
            title: "curved path, no spin",
            shape: "ferris",
            image: "",
            recall:
              "Vorticity is the spin of an element, not of its path. A point vortex goes in circles but is irrotational except at its centre.",
          },
          {
            title: "walls create vorticity",
            shape: "comb",
            image: "",
            recall:
              "Between plates $\\omega=-\\frac1\\mu\\frac{dp}{dx}y$: rotational except on the centreline.",
          },
          {
            title: "velocity potential $\\phi$",
            shape: "battery",
            image: "",
            recall:
              "$$u=\\frac{\\partial\\phi}{\\partial x},\\quad v=\\frac{\\partial\\phi}{\\partial y}$$ Exists only for irrotational flow.",
          },
          {
            title: "streamlines and equipotentials",
            shape: "net",
            image: "",
            recall:
              "$\\psi$ is constant on streamlines, $\\phi$ on equipotentials. They cross at right angles.",
          },
          {
            title: "why flows can be added",
            shape: "blocks",
            image: "",
            recall:
              "$\\nabla^2\\phi=0$ and $\\nabla^2\\psi=0$ are linear. Velocities add; pressures don't: total the velocity, then use Bernoulli.",
          },
          {
            title: "finding $\\phi$",
            shape: "magnifier",
            image: "",
            recall:
              "$u=2y$, $v=2x$: $\\phi=2xy+f(y)$ and $f'=0$, so $\\phi=2xy$. Likewise $\\psi=y^2-x^2$.",
          },
        ],
      },
      {
        name: "week 4: elementary flows",
        loci: [
          {
            title: "uniform flow",
            shape: "flag",
            image: "",
            recall: "$$u=U,\\ v=0:\\quad\\psi=Uy,\\quad\\phi=Ux$$",
          },
          {
            title: "source",
            shape: "fountain",
            image: "",
            recall:
              "$$v_r=\\frac q{2\\pi r},\\quad\\psi=\\frac q{2\\pi}\\theta,\\quad\\phi=\\frac q{2\\pi}\\ln\\frac r{r_0}$$ $q$ is the flow per unit depth.",
          },
          {
            title: "sink",
            shape: "funnel",
            image: "",
            recall:
              "A source with the sign reversed: $$v_r=-\\frac q{2\\pi r},\\quad\\psi=-\\frac q{2\\pi}\\theta$$",
          },
          {
            title: "point vortex",
            shape: "tornado",
            image: "",
            recall:
              "$$v_t=\\frac\\Gamma{2\\pi r},\\quad\\psi=-\\frac\\Gamma{2\\pi}\\ln\\frac r{r_0},\\quad\\phi=\\frac\\Gamma{2\\pi}\\theta$$ $\\Gamma>0$ is anticlockwise.",
          },
          {
            title: "doublet",
            shape: "magnet",
            image: "",
            recall:
              "$$\\psi=-\\frac{C\\sin\\theta}{2\\pi r},\\quad\\phi=\\frac{C\\cos\\theta}{2\\pi r}$$ A source and sink brought together with $2bq=C$ fixed.",
          },
          {
            title: "source and vortex patterns",
            shape: "wheel",
            image: "",
            recall:
              "Source: radial streamlines, circular equipotentials. Vortex: the reverse.",
          },
          {
            title: "remember one, derive the rest",
            shape: "donut",
            image: "",
            recall:
              "All of $q$ crosses a circle of circumference $2\\pi r$, so $v_r=q/2\\pi r$. For a vortex, $\\Gamma=2\\pi rv_t$. Integrate for $\\psi$, $\\phi$.",
          },
          {
            title: "half body",
            shape: "bullet",
            image: "",
            recall:
              "Uniform flow + source: $$\\psi=Ur\\sin\\theta+\\frac q{2\\pi}\\theta$$ A blunt nose, endless downstream.",
          },
          {
            title: "half body stagnation point",
            shape: "helmet",
            image: "",
            recall:
              "Source and stream cancel upstream on the axis: $$x_s=-\\frac q{2\\pi U}$$",
          },
          {
            title: "dividing streamline",
            shape: "scissors",
            image: "",
            recall:
              "$\\psi=\\frac q2$: $$y=\\frac q{2\\pi U}(\\pi-\\theta)$$ It parts source fluid from stream fluid, and can be made a wall.",
          },
          {
            title: "half body thickness",
            shape: "caliper",
            image: "",
            recall:
              "$\\frac q{2U}$ level with the source and $\\frac qU$ far downstream.",
          },
          {
            title: "half body example",
            shape: "submarine",
            image: "",
            recall:
              "$q=100$ m²/s, $U=30$ m/s: $t_{max}=3.33$ m, 1.67 m at the source, nose 0.53 m ahead of it.",
          },
          {
            title: "cylinder = uniform + doublet",
            shape: "barrel",
            image: "",
            recall:
              "$$\\psi=U\\sin\\theta\\left(r-\\frac{R^2}r\\right),\\quad R=\\sqrt{\\frac C{2\\pi U}}$$ $\\psi=0$ on $r=R$.",
          },
          {
            title: "velocity round a cylinder",
            shape: "lighthouse",
            image: "",
            recall:
              "$v_r=U\\cos\\theta(1-\\frac{R^2}{r^2})$, $v_t=-U\\sin\\theta(1+\\frac{R^2}{r^2})$. On the surface $v_r=0$, $v_t=-2U\\sin\\theta$.",
          },
          {
            title: "pressure coefficient",
            shape: "heart",
            image: "",
            recall:
              "$$C_p=\\frac{p-p_\\infty}{\\frac12\\rho U_\\infty^2}=1-\\left(\\frac v{U_\\infty}\\right)^2$$",
          },
          {
            title: "$C_p$ on a cylinder",
            shape: "bollard",
            image: "",
            recall: "$$C_p=1-4\\sin^2\\theta$$",
          },
          {
            title: "fastest points on a cylinder",
            shape: "stopwatch",
            image: "",
            recall:
              "Top and bottom: speed $2U$, $C_p=-3$. Front and rear: speed 0, $C_p=1$. At 30° from the axis: speed $U$, $C_p=0$.",
          },
          {
            title: "d'Alembert's paradox",
            shape: "mirror",
            image: "",
            recall:
              "Inviscid pressure is symmetric front to back, so the predicted drag is zero.",
          },
          {
            title: "why real cylinders have drag",
            shape: "boat",
            image: "",
            recall:
              "The boundary layer separates on the rear half, the pressure doesn't recover, and a low-pressure wake gives form drag.",
          },
        ],
      },
      {
        name: "week 5: lift, flow measurement",
        loci: [
          {
            title: "Kutta–Joukowsky theorem",
            shape: "aerofoil",
            image: "",
            recall:
              "$$L=-\\rho U\\Gamma$$ per unit span, for any body shape. $\\Gamma$ anticlockwise positive, flow left to right.",
          },
          {
            title: "which spin lifts",
            shape: "rollingpin",
            image: "",
            recall:
              "Flow left to right: clockwise circulation ($\\Gamma<0$) lifts upwards.",
          },
          {
            title: "spinning cylinder",
            shape: "drum",
            image: "",
            recall:
              "Uniform + doublet + vortex. On the surface $$v_t=-2U\\sin\\theta+\\frac\\Gamma{2\\pi R}$$",
          },
          {
            title: "$C_p$ on a spinning cylinder",
            shape: "heatbar",
            image: "",
            recall:
              "$$C_p=1-\\left(2\\sin\\theta-\\frac\\Gamma{2\\pi UR}\\right)^2$$",
          },
          {
            title: "spinning cylinder stagnation",
            shape: "target",
            image: "",
            recall: "$$\\sin\\theta=\\frac\\Gamma{4\\pi UR}$$",
          },
          {
            title: "how many stagnation points",
            shape: "chopsticks",
            image: "",
            recall:
              "$\\lvert\\Gamma\\rvert<4\\pi UR$: two on the surface. Equal: they merge at the top or bottom. Greater: one, off the surface.",
          },
          {
            title: "spinning cylinder example",
            shape: "bowling",
            image: "",
            recall:
              "$R=0.2$, $\\Gamma=-20$, $U=10$, $\\rho=1.225$: $L=245$ N/m up. $\\sin\\theta=-0.796$, so $\\theta=232.7°$ and $307.3°$.",
          },
          {
            title: "Magnus effect",
            shape: "football",
            image: "",
            recall:
              "Spin speeds the flow on one side and slows it on the other. Bernoulli makes that a pressure difference, so the ball curves.",
          },
          {
            title: "wing-tip vortices",
            shape: "fin",
            image: "",
            recall:
              "On a finite wing the circulation leaves at the tips as trailing vortices.",
          },
          {
            title: "pitot-static tube",
            shape: "pitot",
            image: "",
            recall:
              "$$U=\\sqrt{\\frac{2(p_{total}-p)}\\rho}=\\sqrt{\\frac{2\\rho_mg\\,\\Delta h}\\rho}$$ $\\rho$ flowing fluid, $\\rho_m$ manometer liquid.",
          },
          {
            title: "what each hole reads",
            shape: "flute",
            image: "",
            recall:
              "Front hole faces the flow, fluid stops: total pressure. Side holes lie along the flow: static pressure.",
          },
          {
            title: "pitot example",
            shape: "windtunnel",
            image: "",
            recall:
              "10 mm of water in air at 1.2 kg/m³: $$U=\\sqrt{\\frac{2\\times1000\\times9.81\\times0.010}{1.2}}=12.8\\text{ m/s}$$",
          },
          {
            title: "pitot limit",
            shape: "padlock",
            image: "",
            recall:
              "It uses incompressible Bernoulli, so keep to $M<0.3$. Faster: use the isentropic relations.",
          },
          {
            title: "Venturi equation",
            shape: "venturi",
            image: "",
            recall:
              "$$U_1=\\sqrt{\\frac{2(p_1-p_2)/\\rho}{(A_1/A_2)^2-1}},\\quad\\dot Q=C_dU_1A_1$$",
          },
          {
            title: "deriving the Venturi equation",
            shape: "hourglass",
            image: "",
            recall:
              "Bernoulli from pipe to throat, then $U_2=U_1\\frac{A_1}{A_2}$. Sloping pipe: use $p+\\rho gz$ in place of $p$.",
          },
          {
            title: "discharge coefficients",
            shape: "medal",
            image: "",
            recall:
              "Venturi $C_d\\approx0.98$: smooth, little loss. Orifice plate 0.60–0.65.",
          },
          {
            title: "orifice plate",
            shape: "orifice",
            image: "",
            recall:
              "Flow separates at the sharp edge and the jet narrows further (vena contracta). Cheap and short, but wastes more pressure.",
          },
          {
            title: "using $C_d$",
            shape: "fork",
            image: "",
            recall: "$C_d$ multiplies the flow rate, not the pressure drop.",
          },
          {
            title: "orifice example",
            shape: "lifebuoy",
            image: "",
            recall:
              "Air, 0.25 m pipe, 0.15 m orifice, $\\Delta p=500$ Pa, $C_d=0.65$: $U_1=11.19$ m/s, so $\\dot Q=0.357$ m³/s.",
          },
        ],
      },
      {
        name: "week 6: similarity, mass conservation",
        loci: [
          {
            title: "Buckingham's $\\pi$ theorem",
            shape: "pie",
            image: "",
            recall:
              "$n$ variables with $j$ basic dimensions give $$k=n-j$$ independent dimensionless groups.",
          },
          {
            title: "dimensional homogeneity",
            shape: "abacus",
            image: "",
            recall:
              "Every term of a physical equation has the same dimensions, so dividing by one term makes it all dimensionless.",
          },
          {
            title: "repeating variables",
            shape: "toolbox",
            image: "",
            recall:
              "Choose $j$ that contain all the dimensions between them and don't form a group on their own.",
          },
          {
            title: "finding a $\\pi$ group",
            shape: "key",
            image: "",
            recall:
              "Multiply a remaining variable by powers of the repeating ones, then solve for the powers of $M$, $L$ and $T$.",
          },
          {
            title: "Bernoulli's groups",
            shape: "jigsaw",
            image: "",
            recall:
              "$n=5$, $j=3$, so $k=2$. Repeating $\\rho,U,z$: $$\\pi_1=\\frac p{\\rho U^2},\\quad\\pi_2=\\frac{gz}{U^2}$$",
          },
          {
            title: "why use groups",
            shape: "bars",
            image: "",
            recall:
              "Fewer experiments, one graph for every scale and fluid ($C_D$ against $Re$), and the matching rules for models.",
          },
          {
            title: "geometric similarity",
            shape: "doll",
            image: "",
            recall: "Same shape: all lengths in one fixed ratio.",
          },
          {
            title: "kinematic similarity",
            shape: "fish",
            image: "",
            recall: "Same velocity patterns: streamlines have the same shape.",
          },
          {
            title: "dynamic similarity",
            shape: "dumbbell",
            image: "",
            recall:
              "Same force ratios: all the relevant dimensionless groups are equal. Then $C_L$, $C_D$ and $C_p$ match too.",
          },
          {
            title: "Reynolds number",
            shape: "pawns",
            image: "",
            recall:
              "$$Re=\\frac{\\rho UL}\\mu=\\frac{\\text{inertia force}}{\\text{viscous force}}$$",
          },
          {
            title: "Mach number",
            shape: "whip",
            image: "",
            recall: "$$M=\\frac Ua=\\frac U{\\sqrt{\\gamma RT}}$$",
          },
          {
            title: "which groups to match",
            shape: "matrix",
            image: "",
            recall: "Incompressible: $Re$. Compressible: $Re$ and $M$.",
          },
          {
            title: "model sense check",
            shape: "microscope",
            image: "",
            recall:
              "A smaller model needs a higher speed, a higher density or a lower viscosity.",
          },
          {
            title: "car model in water",
            shape: "car",
            image: "",
            recall:
              "1:8, 24.6 m/s in air: $$U_m=24.6\\times8\\times\\frac{10^{-6}}{1.5\\times10^{-5}}=13.1\\text{ m/s}$$ In air it would need 197 m/s.",
          },
          {
            title: "cold tunnel example",
            shape: "icecube",
            image: "",
            recall:
              "1/3 aircraft model, $M=0.6$ at 7 km, matching $Re$ and $M$: $T_m=T_{fs}\\left(\\frac{p_m}{3p_{fs}}\\right)^2=164.5$ K, $U_m=154$ m/s.",
          },
          {
            title: "whose temperature",
            shape: "tag",
            image: "",
            recall:
              "Use $T_{fs}$ for the aircraft's speed of sound and $T_m$ only for the model's.",
          },
          {
            title: "conservation of mass in words",
            shape: "bathtub",
            image: "",
            recall: "Rate mass builds up inside + net rate it leaves = 0.",
          },
          {
            title: "integral form of continuity",
            shape: "bucket",
            image: "",
            recall:
              "$$\\iiint\\frac{\\partial\\rho}{\\partial t}d\\vartheta+\\iint\\rho\\mathbf V\\cdot d\\mathbf S=0$$",
          },
          {
            title: "differential form of continuity",
            shape: "sieve",
            image: "",
            recall:
              "$$\\frac{\\partial\\rho}{\\partial t}+\\nabla\\cdot(\\rho\\mathbf V)=0$$",
          },
          {
            title: "integral to differential",
            shape: "bridge",
            image: "",
            recall:
              "Gauss: $\\iint\\mathbf X\\cdot d\\mathbf S=\\iiint\\nabla\\cdot\\mathbf X\\,d\\vartheta$. Zero for any volume, so the integrand is zero. The forms are equivalent.",
          },
          {
            title: "incompressible continuity",
            shape: "sponge",
            image: "",
            recall: "$$\\nabla\\cdot\\mathbf V=0$$ steady or not.",
          },
        ],
      },
      {
        name: "week 7: momentum, energy equations",
        loci: [
          {
            title: "Navier–Stokes in words",
            shape: "crown",
            image: "",
            recall:
              "Mass × acceleration = net force, per unit volume: pressure + viscous + gravity.",
          },
          {
            title: "the $x$-momentum equation",
            shape: "train",
            image: "",
            recall:
              "$$\\rho\\frac{Du}{Dt}=-\\frac{\\partial p}{\\partial x}+\\mu\\nabla^2u$$ Incompressible, constant viscosity, no body force.",
          },
          {
            title: "unsteady term",
            shape: "clock",
            image: "",
            recall:
              "$\\rho\\,\\partial u/\\partial t$: the velocity at a point changing with time.",
          },
          {
            title: "convective acceleration",
            shape: "conveyor",
            image: "",
            recall:
              "$$u\\frac{\\partial u}{\\partial x}+v\\frac{\\partial u}{\\partial y}+w\\frac{\\partial u}{\\partial z}$$ Fluid speeding up as it moves somewhere faster.",
          },
          {
            title: "pressure term",
            shape: "syringe",
            image: "",
            recall:
              "$-\\partial p/\\partial x$: flow is pushed from high to low pressure. A surface force normal to the face.",
          },
          {
            title: "viscous term",
            shape: "butter",
            image: "",
            recall:
              "$\\mu\\nabla^2u$ in the $x$ equation, $\\nabla\\cdot\\boldsymbol\\tau$ in general: a surface force, normal and shear.",
          },
          {
            title: "gravity term",
            shape: "apple",
            image: "",
            recall:
              "$\\rho\\mathbf g$: a volume force, usually small in aerodynamics.",
          },
          {
            title: "Newtonian shear stress",
            shape: "book",
            image: "",
            recall:
              "$$\\tau_{xy}=\\tau_{yx}=\\mu\\left(\\frac{\\partial u}{\\partial y}+\\frac{\\partial v}{\\partial x}\\right)$$",
          },
          {
            title: "nine stress components",
            shape: "cards",
            image: "",
            recall:
              "The viscous stress tensor has nine components and is symmetric. $\\tau_{xx}=2\\mu\\frac{\\partial u}{\\partial x}-\\frac23\\mu\\nabla\\cdot\\mathbf V$.",
          },
          {
            title: "Euler equation",
            shape: "ski",
            image: "",
            recall: "Navier–Stokes with no viscosity.",
          },
          {
            title: "what Navier–Stokes simplifies to",
            shape: "tree",
            image: "",
            recall:
              "No viscosity: Euler, then Bernoulli. Thin layer at a wall: boundary layer equations. Parallel flow: Couette and Poiseuille.",
          },
          {
            title: "explain the terms",
            shape: "phone",
            image: "",
            recall:
              "Name each group, say what it means physically, and state the assumptions: incompressible, constant viscosity, no body force.",
          },
          {
            title: "five equations in 3D",
            shape: "glove",
            image: "",
            recall:
              "Mass 1, momentum 3, energy 1. Compressible flow also needs the gas law.",
          },
          {
            title: "first law, control volume",
            shape: "kettle",
            image: "",
            recall:
              "$$\\frac{dE_t}{dt}=\\dot Q+\\dot W$$ $\\dot Q$ heat into the fluid, $\\dot W$ work done on it.",
          },
          {
            title: "energy per unit mass",
            shape: "coins",
            image: "",
            recall:
              "$$E=e+\\tfrac12V^2$$ Internal plus kinetic; potential is usually ignored.",
          },
          {
            title: "energy equation terms",
            shape: "menu",
            image: "",
            recall:
              "$\\nabla\\cdot(\\rho\\mathbf VE)$: carried by the flow. $\\nabla\\cdot(k\\nabla T)$: conduction. $-\\nabla\\cdot(p\\mathbf V)$: pressure work. $\\Phi$: viscous work.",
          },
          {
            title: "Fourier's law",
            shape: "radiator",
            image: "",
            recall:
              "$$\\mathbf q=-k\\nabla T$$ Heat conducts from hot to cold.",
          },
          {
            title: "enthalpy",
            shape: "flask",
            image: "",
            recall: "$$h=e+\\frac p\\rho,\\quad H=h+\\tfrac12V^2$$",
          },
          {
            title: "steady adiabatic flow",
            shape: "lantern",
            image: "",
            recall:
              "Total enthalpy $H$ is constant, which leads to the stagnation temperature.",
          },
        ],
      },
      {
        name: "week 8: boundary layer theory",
        loci: [
          {
            title: "no slip",
            shape: "shoe",
            image: "",
            recall: "Fluid touching a wall doesn't move relative to it.",
          },
          {
            title: "boundary layer",
            shape: "bandage",
            image: "",
            recall:
              "The thin region where the speed rises from zero at the wall to the free stream. Viscosity matters inside, not outside.",
          },
          {
            title: "skin friction drag",
            shape: "sandpaper",
            image: "",
            recall:
              "From wall shear stress. Dominates for slender, streamlined bodies.",
          },
          {
            title: "form drag",
            shape: "bus",
            image: "",
            recall:
              "From low pressure in the separated wake. Dominates for blunt bodies.",
          },
          {
            title: "wall shear stress",
            shape: "shovel",
            image: "",
            recall: "$$\\tau_w=\\mu\\left.\\frac{du}{dy}\\right|_{y=0}$$",
          },
          {
            title: "skin friction coefficient",
            shape: "stamp",
            image: "",
            recall:
              "$$c_f=\\frac{\\tau_w}{\\frac12\\rho_\\infty U_\\infty^2}$$",
          },
          {
            title: "boundary layer thickness $\\delta$",
            shape: "frame",
            image: "",
            recall:
              "Distance from the wall where $u=0.99U_\\infty$. It grows along the surface.",
          },
          {
            title: "displacement thickness",
            shape: "bookends",
            image: "",
            recall:
              "$$\\delta^*=\\int_0^\\delta\\left(1-\\frac u{U_\\infty}\\right)dy$$ The missing mass flow; how far streamlines are pushed out.",
          },
          {
            title: "momentum thickness",
            shape: "skateboard",
            image: "",
            recall:
              "$$\\theta=\\int_0^\\delta\\frac u{U_\\infty}\\left(1-\\frac u{U_\\infty}\\right)dy$$ The missing momentum flow.",
          },
          {
            title: "order of the thicknesses",
            shape: "cups",
            image: "",
            recall: "Always $\\delta>\\delta^*>\\theta$.",
          },
          {
            title: "shape factor",
            shape: "tophat",
            image: "",
            recall:
              "$$H=\\frac{\\delta^*}\\theta$$ Laminar about 2.5, turbulent about 1.4, above 3 separated or about to.",
          },
          {
            title: "integrating a profile",
            shape: "pencil",
            image: "",
            recall:
              "Let $\\eta=y/\\delta$, $f=u/U_\\infty$: $$\\frac{\\delta^*}\\delta=\\int_0^1(1-f)\\,d\\eta,\\quad\\frac\\theta\\delta=\\int_0^1f(1-f)\\,d\\eta$$",
          },
          {
            title: "laminar profile example",
            shape: "parabola",
            image: "",
            recall:
              "$f=2\\eta-\\eta^2$: $\\frac{\\delta^*}\\delta=\\frac13$, $\\frac\\theta\\delta=\\frac2{15}$, $H=2.5$.",
          },
          {
            title: "power law profile",
            shape: "lever",
            image: "",
            recall:
              "$f=\\eta^{1/n}$: $\\frac{\\delta^*}\\delta=\\frac1{n+1}$, $\\frac\\theta\\delta=\\frac n{(n+1)(n+2)}$, $H=\\frac{n+2}n$. $n=7$ gives 1.29.",
          },
          {
            title: "boundary layer equation",
            shape: "page",
            image: "",
            recall:
              "$$u\\frac{\\partial u}{\\partial x}+v\\frac{\\partial u}{\\partial y}=-\\frac1\\rho\\frac{\\partial p}{\\partial x}+\\nu\\frac{\\partial^2u}{\\partial y^2}$$ with 2D continuity. Steady, incompressible.",
          },
          {
            title: "pressure across the layer",
            shape: "tray",
            image: "",
            recall:
              "$\\partial p/\\partial y=0$: the wall feels the outer flow's pressure, which inviscid theory gives.",
          },
          {
            title: "two length scales",
            shape: "telescope",
            image: "",
            recall:
              "$x\\sim L$, $y\\sim\\delta\\ll L$, $u\\sim U_\\infty$. Continuity then gives $v\\sim U_\\infty\\delta/L$, which is small.",
          },
          {
            title: "which viscous term goes",
            shape: "cutter",
            image: "",
            recall:
              "$\\nu U_\\infty/L^2$ is far smaller than $\\nu U_\\infty/\\delta^2$, so drop $\\partial^2u/\\partial x^2$.",
          },
          {
            title: "how thin the layer is",
            shape: "yinyang",
            image: "",
            recall:
              "Viscous and convective terms balance: $$\\nu\\frac{U_\\infty}{\\delta^2}\\sim\\frac{U_\\infty^2}L\\Rightarrow\\frac\\delta L\\sim\\frac1{\\sqrt{Re_L}}$$",
          },
        ],
      },
      {
        name: "week 9: transition, drag, viscous flow",
        loci: [
          {
            title: "laminar flow",
            shape: "xylophone",
            image: "",
            recall:
              "Smooth, regular layers at low $Re$: viscosity damps disturbances. Thinner, lower skin friction, but separates easily.",
          },
          {
            title: "turbulent flow",
            shape: "volcano",
            image: "",
            recall:
              "Chaotic mixing at high $Re$. Fuller profile, thicker, more skin friction, but resists separation well.",
          },
          {
            title: "critical Reynolds number",
            shape: "stopsign",
            image: "",
            recall:
              "$Re_{cr}=\\rho U_\\infty x_{cr}/\\mu$. Not a fixed number; about $5\\times10^5$ on a smooth flat plate.",
          },
          {
            title: "what brings transition forward",
            shape: "bell",
            image: "",
            recall:
              "Roughness, curvature, free-stream turbulence, sound, vibration, an adverse pressure gradient and wall temperature.",
          },
          {
            title: "laminar sublayer",
            shape: "tape",
            image: "",
            recall:
              "Even under a turbulent layer a very thin laminar one stays next to the wall.",
          },
          {
            title: "laminar flat plate",
            shape: "plate",
            image: "",
            recall:
              "$$\\delta=\\frac{5x}{\\sqrt{Re_x}},\\quad c_f=\\frac{0.664}{\\sqrt{Re_x}}$$ so $\\delta\\propto\\sqrt x$.",
          },
          {
            title: "turbulent flat plate",
            shape: "mushroom",
            image: "",
            recall:
              "$$\\delta=\\frac{0.37x}{Re_x^{1/5}},\\quad c_f=\\frac{0.0592}{Re_x^{1/5}}$$ $\\delta\\propto x^{4/5}$ grows faster.",
          },
          {
            title: "plate drag, one side",
            shape: "butterfly",
            image: "",
            recall:
              "$$D=\\tfrac12\\rho U_\\infty^2\\,bl\\,C_D$$ Laminar $C_D=1.328/\\sqrt{Re_l}$, turbulent $0.074/Re_l^{1/5}$. A wing has two sides: double it.",
          },
          {
            title: "wing drag example",
            shape: "glider",
            image: "",
            recall:
              "9.4 × 1.78 m at 210 m/s, taken as laminar: $Re_l=2.54\\times10^7$, $\\delta=1.76$ mm, 119 N a side, 238 N in all.",
          },
          {
            title: "adverse pressure gradient",
            shape: "ramp",
            image: "",
            recall:
              "$dp/dx>0$ slows the flow, and slow fluid at the wall may stop and reverse. Needed for separation, but no guarantee of it.",
          },
          {
            title: "separation point",
            shape: "hook",
            image: "",
            recall:
              "$\\left.\\frac{du}{dy}\\right|_{wall}=0$, so $\\tau_w=0$. Beyond it the flow near the wall runs backwards.",
          },
          {
            title: "what separation does",
            shape: "kite",
            image: "",
            recall:
              "A wide low-pressure wake raises form drag. On a wing, lift is lost: stall.",
          },
          {
            title: "why golf balls have dimples",
            shape: "golfball",
            image: "",
            recall:
              "Dimples trip the layer turbulent, so it separates later and the wake is narrower. Form drag falls far more than friction rises.",
          },
          {
            title: "sphere drag drop",
            shape: "cricketball",
            image: "",
            recall:
              "$C_D$ falls from about 0.4 to 0.1 past $Re\\approx3\\times10^5$. Ball seams and rough javelin tails use this.",
          },
          {
            title: "Couette flow",
            shape: "sandwich",
            image: "",
            recall:
              "Top plate moves at $V$, bottom fixed, $dp/dx=0$: $$u=\\frac V{2h}(y+h)$$",
          },
          {
            title: "deriving a viscous profile",
            shape: "dominoes",
            image: "",
            recall:
              "Simplify Navier–Stokes with $u=u(y)$, integrate twice, apply no slip at both walls.",
          },
          {
            title: "Couette shear stress",
            shape: "spoon",
            image: "",
            recall:
              "$$\\tau=\\frac{\\mu V}{2h}$$ the same everywhere. Mean velocity $V/2$.",
          },
          {
            title: "flow between fixed plates",
            shape: "letterbox",
            image: "",
            recall:
              "$$u=\\frac1{2\\mu}\\frac{dp}{dx}(y^2-h^2),\\quad u_{max}=-\\frac{h^2}{2\\mu}\\frac{dp}{dx}$$ $dp/dx<0$ for flow in $+x$.",
          },
          {
            title: "mean velocity, plates",
            shape: "podium",
            image: "",
            recall: "$$\\bar u=\\tfrac23u_{max}$$ so $u_{max}=1.5\\,\\bar u$.",
          },
          {
            title: "wall stress, plates",
            shape: "clamp",
            image: "",
            recall:
              "$$\\tau_w=-h\\frac{dp}{dx}$$ $\\omega$ is largest at the walls, so there is no velocity potential.",
          },
          {
            title: "flow in a round pipe",
            shape: "pipeline",
            image: "",
            recall:
              "$$v_x=-\\frac1{4\\mu}\\frac{dp}{dx}(R^2-r^2),\\quad v_{max}=2\\bar v$$ Laminar, fully developed.",
          },
          {
            title: "pipe flow rate",
            shape: "pizza",
            image: "",
            recall:
              "$$\\dot Q=-\\frac{\\pi R^4}{8\\mu}\\frac{dp}{dx},\\quad\\lvert\\tau_w\\rvert=\\frac R2\\left\\lvert\\frac{dp}{dx}\\right\\rvert$$ Double the radius, 16 times the flow.",
          },
          {
            title: "plates or pipe",
            shape: "dicepair",
            image: "",
            recall:
              "$u_{max}/\\bar u$ is 1.5 between plates, 2 in a pipe. The factor is $\\frac1{2\\mu}$ for plates, $\\frac1{4\\mu}$ for a pipe.",
          },
        ],
      },
      {
        name: "week 10: compressible flow",
        loci: [
          {
            title: "compressible flow",
            shape: "accordion",
            image: "",
            recall:
              "Density changes matter, roughly $M>0.3$: fast flight, gas turbines, nozzles, high-pressure gas pipes.",
          },
          {
            title: "gas processes",
            shape: "pump",
            image: "",
            recall:
              "Isothermal: $p/\\rho$ constant. Isentropic (adiabatic, reversible): $p/\\rho^\\gamma$ constant, $\\gamma=1.4$ for air.",
          },
          {
            title: "compressible continuity",
            shape: "tripod",
            image: "",
            recall:
              "$$\\frac{dV}V+\\frac{dA}A+\\frac{d\\rho}\\rho=0$$ from $\\rho AV$ constant.",
          },
          {
            title: "Euler along a streamline",
            shape: "chain",
            image: "",
            recall: "$$\\frac{dp}\\rho+V\\,dV+g\\,dz=0$$",
          },
          {
            title: "compressible Bernoulli",
            shape: "turbine",
            image: "",
            recall:
              "$$\\frac\\gamma{\\gamma-1}\\frac p\\rho+\\frac{V^2}2+gz=\\text{constant}$$",
          },
          {
            title: "from Euler to Bernoulli",
            shape: "stepstool",
            image: "",
            recall:
              "Integrate $\\int dp/\\rho$ with $p=k\\rho^\\gamma$: it gives $\\frac\\gamma{\\gamma-1}\\frac p\\rho$. Constant $\\rho$ gives the usual Bernoulli.",
          },
          {
            title: "energy in compressible flow",
            shape: "torch",
            image: "",
            recall:
              "$\\frac\\gamma{\\gamma-1}\\frac p\\rho=c_pT$, so $c_pT+\\frac12V^2$ is constant: total enthalpy is conserved.",
          },
          {
            title: "speed of sound",
            shape: "speaker",
            image: "",
            recall:
              "$$a=\\sqrt{\\frac{dp}{d\\rho}}=\\sqrt{\\frac{\\gamma p}\\rho}=\\sqrt{\\gamma RT}$$ Only temperature matters for a given gas. Use kelvin.",
          },
          {
            title: "deriving $a$",
            shape: "piston",
            image: "",
            recall:
              "Mass: $\\rho v=a\\,d\\rho$. Momentum: $dp=\\rho av$. So $a^2=\\frac{dp}{d\\rho}$, and $p=k\\rho^\\gamma$ gives $\\gamma RT$.",
          },
          {
            title: "Mach cone",
            shape: "cones",
            image: "",
            recall:
              "$$\\sin\\theta=\\frac1M$$ $\\theta$ is the half angle. No cone forms below $M=1$.",
          },
          {
            title: "why a cone forms",
            shape: "umbrella",
            image: "",
            recall:
              "In time $t$ the source moves $Vt$ and its sound $at$, so waves pile up on a cone. Outside it you hear nothing.",
          },
          {
            title: "Mach cone example",
            shape: "bolt",
            image: "",
            recall:
              "30° cone, air at 5 °C: $M=2$, $a=\\sqrt{1.4\\times287\\times278.15}=334.3$ m/s, so $V=669$ m/s.",
          },
        ],
      },
      {
        name: "week 11: isentropic flow, nozzles",
        loci: [
          {
            title: "stagnation values",
            shape: "anchor",
            image: "",
            recall:
              "What the gas would have if brought to rest with no losses or heat transfer. Subscript 0.",
          },
          {
            title: "stagnation temperature",
            shape: "matchstick",
            image: "",
            recall:
              "$$\\frac{T_0}T=1+\\frac{\\gamma-1}2M^2$$ For air $\\frac{\\gamma-1}2=0.2$.",
          },
          {
            title: "stagnation pressure",
            shape: "extinguisher",
            image: "",
            recall:
              "$$\\frac{p_0}p=\\left(1+\\frac{\\gamma-1}2M^2\\right)^{\\frac\\gamma{\\gamma-1}}$$ The exponent is 3.5 for air.",
          },
          {
            title: "stagnation density",
            shape: "marbles",
            image: "",
            recall:
              "$$\\frac{\\rho_0}\\rho=\\left(1+\\frac{\\gamma-1}2M^2\\right)^{\\frac1{\\gamma-1}}$$ The exponent is 2.5 for air.",
          },
          {
            title: "static temperature first",
            shape: "igloo",
            image: "",
            recall:
              "$$T=T_0-\\frac{V^2}{2c_p},\\quad c_p=1004.5\\text{ J/(kg K)}$$ Then $a=\\sqrt{\\gamma RT}$ and $M$. Never put $T_0$ in $a$.",
          },
          {
            title: "stagnation example",
            shape: "testtube",
            image: "",
            recall:
              "$T_0=60$ °C, $p_0=3$ bar, 450 m/s: $T=232.4$ K, $a=305.5$ m/s, $M=1.47$, $p=0.85$ bar.",
          },
          {
            title: "gas mass flow",
            shape: "cloud",
            image: "",
            recall:
              "$$\\rho=\\frac p{RT},\\quad\\dot m=\\rho AV$$ with static values throughout.",
          },
          {
            title: "small $M$ check",
            shape: "snake",
            image: "",
            recall:
              "Expanding $p_0/p$ gives $p_0\\approx p+\\frac12\\rho V^2$, the incompressible result.",
          },
          {
            title: "area–velocity relation",
            shape: "megaphone",
            image: "",
            recall: "$$\\frac{dA}A=(M^2-1)\\frac{dV}V$$",
          },
          {
            title: "converging passage",
            shape: "icecream",
            image: "",
            recall: "Subsonic flow speeds up. Supersonic flow slows down.",
          },
          {
            title: "diverging passage",
            shape: "lampshade",
            image: "",
            recall: "Subsonic flow slows down. Supersonic flow speeds up.",
          },
          {
            title: "where $M=1$",
            shape: "needle",
            image: "",
            recall:
              "$M=1$ makes $dA=0$, so sonic flow can only occur at a minimum area: the throat.",
          },
          {
            title: "choked flow",
            shape: "bottle",
            image: "",
            recall:
              "Once the throat is sonic, lowering the downstream pressure can't raise the mass flow. Only upstream stagnation conditions can.",
          },
          {
            title: "converging–diverging nozzle",
            shape: "nozzle",
            image: "",
            recall:
              "Small pressure drop: subsonic throughout, fastest at the throat. Lower: throat reaches $M=1$ and it chokes.",
          },
          {
            title: "shocks in a nozzle",
            shape: "firework",
            image: "",
            recall:
              "Lower exit pressure: supersonic after the throat, then a normal shock, which moves to the exit and becomes oblique shocks outside.",
          },
          {
            title: "optimum nozzle",
            shape: "rocket",
            image: "",
            recall:
              "Exit pressure equals the surroundings, with no shock. Lower still: expansion waves outside.",
          },
          {
            title: "the exam",
            shape: "trophy",
            image: "",
            recall:
              "2 hours, 3 of 4 questions, 60%. No formula sheet: only special formulae are printed on the last page.",
          },
        ],
      },
    ],
  },
  {
    name: "strength of materials",
    hue: 0.08,
    weeks: [
      {
        name: "week 1: forces and stress",
        loci: [
          {
            title: "the solution chain",
            shape: "chain",
            image: "",
            recall:
              "loads → reactions → internal forces → stresses → strains → deformations. If stuck, ask where you are on it.",
          },
          {
            title: "three checks",
            shape: "tripod",
            image: "",
            recall:
              "Strength: will it break or yield? Stiffness: will it deform too much? Stability: will it buckle?",
          },
          {
            title: "one pattern for every member",
            shape: "totem",
            image: "",
            recall:
              "Force over stiffness: $\\frac{N\\ell}{EA}$ in tension, $\\frac{T\\ell}{GI_p}$ in torsion, $\\frac{d^2v}{dx^2}=\\frac M{EI}$ in bending.",
          },
          {
            title: "units",
            shape: "ruler",
            image: "",
            recall:
              "Work in N and mm. Stress comes out in N/mm² = MPa, and $E$ goes in as MPa: 200 GPa = 200 000 MPa.",
          },
          {
            title: "hanging walkway collapse",
            shape: "hanger",
            image: "",
            recall:
              "One long hanger rod became two short ones. Same load, but the upper connection carried twice the force. Redraw the FBD after a change.",
          },
          {
            title: "equilibrium in a plane",
            shape: "scales",
            image: "",
            recall:
              "$$\\sum F_x=0,\\ \\sum F_y=0,\\ \\sum M_O=0$$ At most three unknown reactions for each free body.",
          },
          {
            title: "support reactions",
            shape: "skateboard",
            image: "",
            recall:
              "Roller: 1 force, normal to the surface. Pin: 2 components. Fixed: 2 components + a moment. Cable: 1 force along its line.",
          },
          {
            title: "free body diagram",
            shape: "frame",
            image: "",
            recall:
              "Draw the body alone with every load and reaction. A negative answer just means the force acts the other way.",
          },
          {
            title: "distributed load",
            shape: "shovel",
            image: "",
            recall:
              "Replace it by its resultant: the area of the load diagram, acting at its centroid.",
          },
          {
            title: "beam reactions example",
            shape: "seesaw",
            image: "",
            recall:
              "4 m beam, 6 kN at 1 m from A, 10 kN at 1 m from B. About A: $4R_B=6+30$, so $R_B=9$ and $R_A=7$ kN.",
          },
          {
            title: "truss members",
            shape: "truss",
            image: "",
            recall:
              "Axial force only, tension positive. Joints: start where two members are unknown. Sections: cut three or fewer.",
          },
          {
            title: "zero-force member",
            shape: "feather",
            image: "",
            recall:
              "Unloaded joint, two members in line and a third at an angle: the third carries nothing.",
          },
          {
            title: "method of sections",
            shape: "saw",
            image: "",
            recall:
              "Cut where you want, keep one side, replace the other by its internal forces, and balance.",
          },
          {
            title: "internal forces",
            shape: "toolbox",
            image: "",
            recall:
              "Axial $N$ normal to the cut, shear $V$ in its plane, torque $T$ about the axis, bending moment $M$.",
          },
          {
            title: "normal stress",
            shape: "nail",
            image: "",
            recall:
              "$$\\sigma=\\frac NA$$ Force per unit area normal to the cut. Positive in tension.",
          },
          {
            title: "shear stress",
            shape: "stack",
            image: "",
            recall:
              "$$\\tau=\\frac{\\Delta F_t}{\\Delta A}$$ in the limit: force per unit area along the cut. $V=\\int\\tau\\,dA$.",
          },
          {
            title: "reading $\\tau_{xy}$",
            shape: "signpost",
            image: "",
            recall:
              "First subscript: the face (its normal). Second: the direction. Positive acts in $+y$ on the $+x$ face.",
          },
          {
            title: "complementary shear",
            shape: "pawns",
            image: "",
            recall:
              "$$\\tau_{xy}=\\tau_{yx}$$ from moment equilibrium of a tiny element. The arrows both meet at a corner or both leave it.",
          },
          {
            title: "stress components in 3D",
            shape: "die",
            image: "",
            recall:
              "Nine components, but only 6 are independent: three normal and three shear.",
          },
          {
            title: "stresses are not forces",
            shape: "coins",
            image: "",
            recall:
              "You can't add stresses on different areas. Multiply each by its own area, then add the forces.",
          },
          {
            title: "direct shear",
            shape: "scissors",
            image: "",
            recall:
              "$$\\tau_m=\\frac V{A_s}$$ $A_s$ is the total sheared area.",
          },
          {
            title: "single or double shear",
            shape: "bolt",
            image: "",
            recall:
              "Single: one section, $\\frac{\\pi d^2}4$. Double: two, $2\\times\\frac{\\pi d^2}4$. Punched hole: $\\pi dt$. Glued lap: overlap × width.",
          },
          {
            title: "scissor-jack pin example",
            shape: "jack",
            image: "",
            recall:
              "$W=3500$ N, worst at 15°: $R_A=\\frac{3500}{2\\sin15°}=6762$ N. Double shear at 30 MPa: $d\\ge12.0$ mm. Round up.",
          },
        ],
      },
      {
        name: "week 2: strain and principal stresses",
        loci: [
          {
            title: "normal strain",
            shape: "rubberband",
            image: "",
            recall:
              "$$\\varepsilon=\\frac\\delta\\ell,\\quad\\nu=-\\frac{\\varepsilon_{lateral}}\\varepsilon$$ No units; elongation is positive.",
          },
          {
            title: "Hooke's law",
            shape: "spring",
            image: "",
            recall:
              "$$\\sigma=E\\varepsilon,\\quad\\tau=G\\gamma,\\quad G=\\frac E{2(1+\\nu)}$$ Only two of $E,G,\\nu$ are independent.",
          },
          {
            title: "shear strain",
            shape: "setsquare",
            image: "",
            recall:
              "$\\gamma$ is the change of a right angle, in radians. Positive when the angle between $+x$ and $+y$ closes.",
          },
          {
            title: "hollow rod example",
            shape: "pipe",
            image: "",
            recall:
              "60 mm rod, partly hollow (35 mm) reading 470 µε. Same force, so $\\varepsilon\\propto1/A$: the solid part has 310 µε.",
          },
          {
            title: "stress–strain curve",
            shape: "taffy",
            image: "",
            recall:
              "Straight to $\\sigma_p$, yield at $\\sigma_Y$, strain hardening to $\\sigma_u$, then necking and fracture. Unloading leaves permanent strain.",
          },
          {
            title: "ductile or brittle",
            shape: "plate",
            image: "",
            recall:
              "Ductile deforms a lot first: design against yield. Brittle gives little warning and is weak in tension: design against fracture.",
          },
          {
            title: "factor of safety",
            shape: "helmet",
            image: "",
            recall:
              "$$\\sigma_{allow}=\\frac{\\sigma_Y}n$$ Compare the magnitude of the stress. Structural steel: $\\sigma_Y=250$, $\\sigma_u=400$ MPa.",
          },
          {
            title: "plane stress",
            shape: "sheet",
            image: "",
            recall:
              "$\\sigma_z=\\tau_{xz}=\\tau_{yz}=0$: thin plates and any free surface.",
          },
          {
            title: "stress on a rotated plane",
            shape: "protractor",
            image: "",
            recall:
              "$$\\sigma_n=\\tfrac{\\sigma_x+\\sigma_y}2+\\tfrac{\\sigma_x-\\sigma_y}2\\cos2\\phi+\\tau_{xy}\\sin2\\phi$$",
          },
          {
            title: "shear on a rotated plane",
            shape: "rubik",
            image: "",
            recall:
              "$$\\tau_n=-\\tfrac{\\sigma_x-\\sigma_y}2\\sin2\\phi+\\tau_{xy}\\cos2\\phi$$",
          },
          {
            title: "which angle is $\\phi$",
            shape: "compass",
            image: "",
            recall:
              "From $x$ to the normal of the plane, not to the plane itself. Anticlockwise is positive.",
          },
          {
            title: "transformation check",
            shape: "yinyang",
            image: "",
            recall: "$$\\sigma_n+\\sigma_{n'}=\\sigma_x+\\sigma_y$$",
          },
          {
            title: "rotated element example",
            shape: "ramp",
            image: "",
            recall:
              "$\\sigma_x=-46$, $\\sigma_y=12$, $\\tau_{xy}=-19$ MPa, $\\phi=-15°$: $\\sigma_{x'}=-32.6$, $\\sigma_{y'}=-1.4$, $\\tau_{x'y'}=-31.0$ MPa.",
          },
          {
            title: "inclined weld example",
            shape: "torch",
            image: "",
            recall:
              "Bar at 100 MPa, weld normal at 25° to the axis: $\\sigma_n=50+50\\cos50°=82.1$ MPa, $\\tau_n=-50\\sin50°=-38.3$ MPa.",
          },
          {
            title: "principal stresses",
            shape: "crown",
            image: "",
            recall:
              "$$\\sigma_{1,2}=\\frac{\\sigma_x+\\sigma_y}2\\pm\\sqrt{\\left(\\frac{\\sigma_x-\\sigma_y}2\\right)^2+\\tau_{xy}^2}$$",
          },
          {
            title: "principal directions",
            shape: "needle",
            image: "",
            recall:
              "$$\\tan2\\phi_p=\\frac{2\\tau_{xy}}{\\sigma_x-\\sigma_y}$$ 90° apart, and the shear stress on those planes is zero.",
          },
          {
            title: "which angle goes with $\\sigma_1$",
            shape: "key",
            image: "",
            recall:
              "$\\sigma_x>\\sigma_y$: $\\phi_p$ is for $\\sigma_1$. Otherwise it is for $\\sigma_2$, so add 90°. Safe way: substitute back into $\\sigma_n$.",
          },
          {
            title: "concrete wall example",
            shape: "wall",
            image: "",
            recall:
              "$\\sigma_x=0$, $\\sigma_y=-8$, $\\tau_{xy}=-3$: $-4\\pm5$, so 1 and −9 MPa, $\\phi_p=-18.4°$. Only pushed, yet it has tension.",
          },
          {
            title: "is a rotor safe",
            shape: "turbine",
            image: "",
            recall:
              "$\\sigma_x=80$, $\\sigma_y=20$, $\\tau_{xy}=40$, allowable 90 MPa: $\\sigma_1=50+50=100$, so it is not safe, though both given stresses are below 90.",
          },
          {
            title: "maximum shear stress",
            shape: "cutter",
            image: "",
            recall:
              "$$\\tau_{max}=\\frac{\\sigma_1-\\sigma_2}2,\\quad\\phi_s=\\phi_p\\pm45°$$ The normal stress there is the mean, not zero.",
          },
          {
            title: "allowable range example",
            shape: "gate",
            image: "",
            recall:
              "$\\sigma_x=43$, $\\tau_{xy}=10$, limit 15 MPa: $\\lvert43-\\sigma_y\\rvert\\le2\\sqrt{125}$, so $20.6\\le\\sigma_y\\le65.4$ MPa. A range, not two answers.",
          },
          {
            title: "out-of-plane shear",
            shape: "globe",
            image: "",
            recall:
              "With $\\sigma_3=0$, use $\\frac12(\\sigma_{max}-\\sigma_{min})$ over all three. If $\\sigma_1,\\sigma_2$ have the same sign it beats the in-plane value.",
          },
        ],
      },
      {
        name: "week 3: strain gauges, axial bars",
        loci: [
          {
            title: "strain from stress",
            shape: "sponge",
            image: "",
            recall:
              "$$\\varepsilon_x=\\frac{\\sigma_x-\\nu\\sigma_y}E,\\quad\\varepsilon_z=-\\frac\\nu E(\\sigma_x+\\sigma_y)$$ The plate still gets thinner: $\\varepsilon_z\\neq0$.",
          },
          {
            title: "stress from strain",
            shape: "mirror",
            image: "",
            recall:
              "$$\\sigma_x=\\frac E{1-\\nu^2}(\\varepsilon_x+\\nu\\varepsilon_y),\\quad\\tau_{xy}=G\\gamma_{xy}$$",
          },
          {
            title: "pure shear links $E$ and $G$",
            shape: "bridge",
            image: "",
            recall:
              "Pure shear is $\\pm\\tau$ at 45°. $\\varepsilon_1=\\frac{\\tau(1+\\nu)}E=\\frac\\tau{2G}$, so $G=\\frac E{2(1+\\nu)}$.",
          },
          {
            title: "steel plate example",
            shape: "tray",
            image: "",
            recall:
              "400 × 550 × 20 mm, 67 and −23 MPa: $\\gamma_{max}=0.585\\times10^{-3}$, $\\Delta t=-1.32$ µm, $\\Delta V=387$ mm³.",
          },
          {
            title: "strain transformation",
            shape: "kite",
            image: "",
            recall:
              "$$\\varepsilon_n=\\tfrac{\\varepsilon_x+\\varepsilon_y}2+\\tfrac{\\varepsilon_x-\\varepsilon_y}2\\cos2\\phi+\\tfrac{\\gamma_{xy}}2\\sin2\\phi$$ Same as stress, with $\\gamma/2$.",
          },
          {
            title: "principal strains",
            shape: "podium",
            image: "",
            recall:
              "$$\\varepsilon_{1,2}=\\tfrac{\\varepsilon_x+\\varepsilon_y}2\\pm\\sqrt{\\left(\\tfrac{\\varepsilon_x-\\varepsilon_y}2\\right)^2+\\left(\\tfrac{\\gamma_{xy}}2\\right)^2}$$ $\\gamma_{max}=\\varepsilon_1-\\varepsilon_2$.",
          },
          {
            title: "plane strain",
            shape: "dam",
            image: "",
            recall:
              "$\\varepsilon_z=\\gamma_{xz}=\\gamma_{yz}=0$: long dams and tunnels.",
          },
          {
            title: "brass plate, one gauge",
            shape: "trumpet",
            image: "",
            recall:
              "$\\sigma_x=74$ MPa, 35° gauge reads 390 µε, $E=110$ GPa, $\\nu=0.34$: $\\sigma_y=15.1$, $\\tau_{max}=29.5$ MPa.",
          },
          {
            title: "strain rosette",
            shape: "rosette",
            image: "",
            recall:
              "A gauge reads only the normal strain along itself. Three gauges give three equations for $\\varepsilon_x$, $\\varepsilon_y$, $\\gamma_{xy}$.",
          },
          {
            title: "45° rosette",
            shape: "darts",
            image: "",
            recall:
              "Gauges at 0°, 45°, 90°: $$\\varepsilon_x=\\varepsilon_a,\\ \\varepsilon_y=\\varepsilon_c,\\ \\gamma_{xy}=2\\varepsilon_b-(\\varepsilon_a+\\varepsilon_c)$$",
          },
          {
            title: "60° rosette",
            shape: "pizza",
            image: "",
            recall:
              "Gauges at 0°, 60°, 120°: $$\\varepsilon_y=\\tfrac13(2\\varepsilon_b+2\\varepsilon_c-\\varepsilon_a),\\ \\gamma_{xy}=\\tfrac2{\\sqrt3}(\\varepsilon_b-\\varepsilon_c)$$ and $\\varepsilon_x=\\varepsilon_a$.",
          },
          {
            title: "from gauges to stresses",
            shape: "pipeline",
            image: "",
            recall:
              "Readings → $\\varepsilon_x,\\varepsilon_y,\\gamma_{xy}$ → $\\varepsilon_{1,2}$ → Hooke's law → $\\sigma_{1,2}$.",
          },
          {
            title: "rosette example",
            shape: "clipboard",
            image: "",
            recall:
              "520, 360, −80 µε on steel: $\\gamma_{xy}=280$, $\\varepsilon_{1,2}=551,-111$ µε at 12.5°, so $\\sigma_1=113.8$, $\\sigma_2=11.9$ MPa.",
          },
          {
            title: "elongation of a bar",
            shape: "accordion",
            image: "",
            recall:
              "$$\\delta=\\frac{N\\ell}{EA},\\quad\\delta=\\sum\\frac{N_i\\ell_i}{E_iA_i}$$ Add the signed elongations.",
          },
          {
            title: "Saint-Venant's principle",
            shape: "stone",
            image: "",
            recall:
              "Local effects near a point load fade within about one width, so $\\sigma=N/A$ holds away from it.",
          },
          {
            title: "axial force diagram",
            shape: "stairs",
            image: "",
            recall:
              "Cut each region and draw $N$ as tension. The diagram jumps at every point load. Check the largest $\\lvert\\sigma\\rvert$.",
          },
          {
            title: "stepped load example",
            shape: "snake",
            image: "",
            recall:
              "$N=-50,10,50,20$ kN over 300, 200, 200, 400 mm, $A=500$ mm², 200 GPa: $\\delta=+0.05$ mm.",
          },
          {
            title: "hanging under its own weight",
            shape: "icicle",
            image: "",
            recall:
              "$$\\sigma=\\frac PA+\\gamma x,\\quad\\delta=\\frac{P\\ell}{EA}+\\frac{\\gamma\\ell^2}{2E}$$ $\\gamma$ is weight per unit volume, $x$ from the free end.",
          },
          {
            title: "longest hanging rod",
            shape: "rope",
            image: "",
            recall:
              "$$\\ell_{cr}=\\frac{\\sigma_{allow}}{\\rho g}$$ whatever its area. Steel at 125 MPa: about 1620 m.",
          },
          {
            title: "bar of equal strength",
            shape: "tower",
            image: "",
            recall:
              "$$A(x)=A_0e^{\\gamma x/\\sigma}$$ keeps the stress constant along the length.",
          },
        ],
      },
      {
        name: "week 4: indeterminate bars, impact",
        loci: [
          {
            title: "strain energy, axial",
            shape: "battery",
            image: "",
            recall:
              "$$U=\\frac{N^2\\ell}{2EA},\\quad u=\\frac{\\sigma^2}{2E}\\text{ per unit volume}$$",
          },
          {
            title: "stress on an inclined section",
            shape: "slide",
            image: "",
            recall:
              "$$\\sigma_\\phi=\\sigma_x\\cos^2\\phi,\\quad\\lvert\\tau_\\phi\\rvert=\\frac{\\sigma_x}2\\sin2\\phi$$ Shear is largest at 45°: $\\sigma_x/2$.",
          },
          {
            title: "how bars break in tension",
            shape: "matchstick",
            image: "",
            recall:
              "Ductile: yields by shear on 45° planes. Brittle: breaks straight across.",
          },
          {
            title: "indeterminate: three ingredients",
            shape: "jigsaw",
            image: "",
            recall:
              "Equilibrium, compatibility (how deformations fit together), and force–deformation $\\delta=\\frac{N\\ell}{EA}$.",
          },
          {
            title: "bar fixed at both ends",
            shape: "bookends",
            image: "",
            recall:
              "Load at C: $\\delta_{AC}+\\delta_{CB}=0$. Uniform bar: $\\lvert R_A\\rvert=P\\frac{\\ell_{CB}}\\ell$, $\\lvert R_B\\rvert=P\\frac{\\ell_{AC}}\\ell$.",
          },
          {
            title: "composite bar",
            shape: "sandwich",
            image: "",
            recall:
              "Same $\\delta$ in each part: $$W_i=W\\frac{E_iA_i}{\\sum EA}$$ Stiffer parts attract more load.",
          },
          {
            title: "rigid bar on a hinge",
            shape: "door",
            image: "",
            recall:
              "Two identical bars at $a$ and $\\ell$: $\\frac{\\delta_1}{\\delta_2}=\\frac a\\ell$, so force is proportional to distance from the hinge.",
          },
          {
            title: "nut on a bolt and tube",
            shape: "wrench",
            image: "",
            recall:
              "$$\\Delta=np,\\quad F=\\frac\\Delta{\\frac{\\ell_b}{E_bA_b}+\\frac{\\ell_t}{E_tA_t}}$$ $n$ turns, pitch $p$. Bolt in tension, tube in compression.",
          },
          {
            title: "quarter turn example",
            shape: "nut",
            image: "",
            recall:
              "Pitch 1.5 mm, 400 mm long: $\\Delta=0.375$ mm, so $F=11.6$ kN. Bolt +77.2, tube −38.6 MPa.",
          },
          {
            title: "misfits",
            shape: "shoe",
            image: "",
            recall:
              "A part of the wrong length stresses an indeterminate structure with no load on it. In a determinate one it doesn't.",
          },
          {
            title: "thermal strain",
            shape: "thermometer",
            image: "",
            recall:
              "$$\\delta=\\frac{N\\ell}{EA}+\\alpha\\,\\Delta T\\,\\ell$$ Free to expand: no stress.",
          },
          {
            title: "fully restrained and heated",
            shape: "clamp",
            image: "",
            recall:
              "$$\\sigma=-E\\alpha\\Delta T$$ Compression, whatever the length or area. Steel at +100 K: 252 MPa.",
          },
          {
            title: "expansion with a gap",
            shape: "rails",
            image: "",
            recall:
              "Compare $\\alpha\\Delta T\\ell$ with the gap $g$. Doesn't close: no stress. Closes: $\\delta=g$.",
          },
          {
            title: "bolt and sleeve example",
            shape: "kettle",
            image: "",
            recall:
              "Steel bolt, aluminium sleeve, +80 K: equal elongation gives $R=25.3$ kN. Bolt +63.3, sleeve −42.2 MPa. Use the change in $T$.",
          },
          {
            title: "impact loading",
            shape: "hammer",
            image: "",
            recall:
              "$$\\delta=\\delta_{st}\\left(1+\\sqrt{1+\\frac{2h}{\\delta_{st}}}\\right),\\quad\\delta_{st}=\\frac{P\\ell}{EA}$$ The bracket is the impact factor.",
          },
          {
            title: "sudden load",
            shape: "trampoline",
            image: "",
            recall:
              "$h=0$ gives a factor of 2, not 1. A longer, more flexible bar takes less stress, as it absorbs more energy.",
          },
          {
            title: "horizontal impact",
            shape: "car",
            image: "",
            recall:
              "$$\\delta=v\\sqrt{\\frac{M\\ell}{EA}},\\quad\\lvert\\sigma\\rvert=v\\sqrt{\\frac{ME}{A\\ell}}$$ from $\\frac12Mv^2=U$.",
          },
          {
            title: "bar falling on a cord",
            shape: "pendulum",
            image: "",
            recall:
              "Use the drop of the cord's attachment, 0.4 m, not the centre of mass: $\\delta=3.97$ mm, $\\sigma=33.3$ MPa.",
          },
        ],
      },
      {
        name: "week 5: limit load, vessels, torsion",
        loci: [
          {
            title: "first yield and limit load",
            shape: "paperclip",
            image: "",
            recall:
              "$P_Y$: the most stressed bar reaches $\\sigma_Y$ (elastic solution). $P_{limit}$: enough bars yield to collapse (equilibrium only).",
          },
          {
            title: "three-bar example",
            shape: "fork",
            image: "",
            recall:
              "Each bar yields at 155 kN: $P_Y=155(1+2\\cos^345°)=264.6$ kN, $P_{limit}=155(1+2\\cos45°)=374.2$ kN.",
          },
          {
            title: "residual stress",
            shape: "pillow",
            image: "",
            recall:
              "Unloading is elastic, so subtract the elastic solution for that load. Middle bar −64.2 kN, side bars +45.4 kN.",
          },
          {
            title: "thin cylinder stresses",
            shape: "sausage",
            image: "",
            recall:
              "$$\\sigma_{hoop}=\\frac{pR_i}t,\\quad\\sigma_{long}=\\frac{pR_i}{2t}$$ Hoop is double, so sausages split lengthwise. Thin: $t\\lesssim R_i/10$.",
          },
          {
            title: "thin sphere",
            shape: "beachball",
            image: "",
            recall:
              "$$\\sigma=\\frac{pR_i}{2t}$$ in every direction: half the wall of a cylinder for the same $p$ and $R$.",
          },
          {
            title: "torsion shear stress",
            shape: "screwdriver",
            image: "",
            recall:
              "$$\\tau=\\frac{T\\rho}{I_p},\\quad\\tau_{max}=\\frac{16T}{\\pi d^3}\\text{ (solid)}$$",
          },
          {
            title: "where torsion stress acts",
            shape: "target",
            image: "",
            recall: "Zero at the centre, largest at the surface.",
          },
          {
            title: "polar moment of inertia",
            shape: "donut",
            image: "",
            recall:
              "$$I_p=\\frac{\\pi d^4}{32},\\quad\\text{hollow: }\\frac{\\pi(d_2^4-d_1^4)}{32}$$",
          },
          {
            title: "why hollow shafts",
            shape: "straw",
            image: "",
            recall:
              "Material near the axis does little work, so a tube is more efficient for its weight.",
          },
          {
            title: "shear strain in a shaft",
            shape: "towel",
            image: "",
            recall:
              "$\\gamma=\\rho\\theta$: sections rotate rigidly. With $\\tau=G\\rho\\theta$ and $T=G\\theta I_p$ this gives $\\tau=\\frac{T\\rho}{I_p}$.",
          },
          {
            title: "stress at 45° in a shaft",
            shape: "candycane",
            image: "",
            recall:
              "The surface is in pure shear: $\\sigma_1=\\tau$, $\\sigma_2=-\\tau$ at ±45° to the axis, and $\\varepsilon_1=\\gamma/2$.",
          },
          {
            title: "how shafts break",
            shape: "chalk",
            image: "",
            recall:
              "Brittle (chalk, cast iron): a 45° helix, weak in tension. Ductile: flat across, weak in shear.",
          },
          {
            title: "aluminium tube example",
            shape: "sodacan",
            image: "",
            recall:
              "80/60 mm, 4 kN m, $G=27$ GPa: $I_p=2.749\\times10^6$ mm⁴, $\\tau_{max}=58.2$ MPa, $\\gamma=2.16\\times10^{-3}$.",
          },
          {
            title: "angle of twist",
            shape: "clock",
            image: "",
            recall:
              "$$\\varphi=\\frac{T\\ell}{GI_p},\\quad\\varphi=\\sum\\frac{T_i\\ell_i}{G_iI_{p,i}}$$ in radians. $GI_p$ is the torsional rigidity.",
          },
          {
            title: "twist method",
            shape: "corkscrew",
            image: "",
            recall:
              "Cut each segment for its internal torque with sign, draw the torque diagram, then add the signed twists from the fixed end.",
          },
          {
            title: "three torques example",
            shape: "abacus",
            image: "",
            recall:
              "14 mm shaft, $T=160,-140,-200$ N m over 400, 300, 500 mm, 80 GPa: $\\varphi_D=-0.259$ rad, against its own torque.",
          },
          {
            title: "check it stays elastic",
            shape: "warnsign",
            image: "",
            recall:
              "That shaft has $\\tau_{max}=371$ MPa. A twist from elastic theory only counts if the shaft stays elastic.",
          },
          {
            title: "tapered shaft",
            shape: "carrot",
            image: "",
            recall:
              "$$\\varphi=\\frac{2T\\ell}{3\\pi G}\\,\\frac{r_1^2+r_1r_2+r_2^2}{r_1^3r_2^3}$$",
          },
          {
            title: "strain energy, torsion",
            shape: "spinningtop",
            image: "",
            recall: "$$U=\\frac{T^2\\ell}{2GI_p}$$",
          },
        ],
      },
      {
        name: "week 6: power, shafts, beam diagrams",
        loci: [
          {
            title: "power transmission",
            shape: "gears",
            image: "",
            recall:
              "$$P=T\\omega,\\quad\\omega=\\frac{2\\pi N}{60},\\quad T=\\frac{30P}{\\pi N}$$ $N$ in rev/min.",
          },
          {
            title: "shaft diameter",
            shape: "caliper",
            image: "",
            recall: "$$d\\ge\\sqrt[3]{\\frac{16T}{\\pi\\tau_{allow}}}$$",
          },
          {
            title: "slower means thicker",
            shape: "windmill",
            image: "",
            recall:
              "Same power, slower shaft: more torque, $d\\propto N^{-1/3}$. A turbine shaft 100 times slower needs about 4.6 times the diameter.",
          },
          {
            title: "propeller shaft example",
            shape: "propeller",
            image: "",
            recall:
              "200 kW at 300 rev/min, 100 MPa: $T=6366$ N m, $d\\ge68.7$ mm. Choose 70 mm.",
          },
          {
            title: "minimum speed example",
            shape: "stopwatch",
            image: "",
            recall:
              "42/30 mm, 90 kW, 50 MPa: $T_{max}=538$ N m, so $N=1597$ rev/min. Slower needs more torque.",
          },
          {
            title: "shaft fixed at both ends",
            shape: "rollingpin",
            image: "",
            recall: "$$T_A+T_B=T_0,\\quad\\text{total twist}=0$$",
          },
          {
            title: "core and tube shaft",
            shape: "pencil",
            image: "",
            recall:
              "Same twist: $$T_i=T\\frac{G_iI_{p,i}}{\\sum GI_p},\\quad\\varphi=\\frac{T\\ell}{\\sum GI_p}$$",
          },
          {
            title: "solid then tube example",
            shape: "bowling",
            image: "",
            recall:
              "50 mm, bore 30 mm in the last 400 mm, $T_0=2.5$ kN m: $T_A=1581$, $T_B=919$ N m. $\\tau=64.4,37.5,43.0$ MPa.",
          },
          {
            title: "steel core example",
            shape: "cable",
            image: "",
            recall:
              "40 mm core, 60/40 aluminium tube, 2 kN m: $T_s=843$, $T_t=1157$ N m. Aluminium takes more, as it lies further out.",
          },
          {
            title: "centroid",
            shape: "balancebird",
            image: "",
            recall:
              "$$y_C=\\frac{\\sum A_iy_{Ci}}{\\sum A_i},\\quad Q_x=\\int y\\,dA$$ $Q=0$ about any axis through the centroid.",
          },
          {
            title: "second moment of area",
            shape: "brick",
            image: "",
            recall:
              "$$I=\\int y^2dA$$ Rectangle $\\frac{bh^3}{12}$, circle $\\frac{\\pi d^4}{64}$. $I\\propto h^3$, so deep beats wide.",
          },
          {
            title: "parallel axis theorem",
            shape: "ladder",
            image: "",
            recall:
              "$$I=I_C+Ad^2$$ $I_C$ is about the part's own centroid. Holes count as negative areas.",
          },
          {
            title: "inverted T example",
            shape: "tbeam",
            image: "",
            recall:
              "120 × 30 flange, 30 × 120 web: $y_C=52.5$ mm from the bottom, $I_z=14.72\\times10^6$ mm⁴.",
          },
          {
            title: "load, shear, moment",
            shape: "rollercoaster",
            image: "",
            recall:
              "$$\\frac{dV}{dx}=-w,\\quad\\frac{dM}{dx}=V$$ $w$ positive downwards. $M$ peaks where $V=0$ or changes sign.",
          },
          {
            title: "shapes of the diagrams",
            shape: "wave",
            image: "",
            recall:
              "Uniform load: $V$ slopes, $M$ is a parabola. Point force: $V$ jumps, $M$ kinks. Point moment: only $M$ jumps.",
          },
          {
            title: "simply supported peak moment",
            shape: "bench",
            image: "",
            recall:
              "Central $F$: $\\frac{F\\ell}4$. At $a$ from an end: $\\frac{Fa(\\ell-a)}\\ell$. Uniform $w$: $\\frac{w\\ell^2}8$.",
          },
          {
            title: "cantilever peak moment",
            shape: "divingboard",
            image: "",
            recall:
              "At the wall, hogging. End load: $-F\\ell$. Uniform $w$: $-\\frac{w\\ell^2}2$.",
          },
          {
            title: "overhanging beam example",
            shape: "crane",
            image: "",
            recall:
              "$R_A=R_B=15$ kN. $V=0$ at 1.5 m: $+11.25$ kN m. Over the roller: $-10$ kN m. Check both peaks.",
          },
        ],
      },
      {
        name: "week 7: bending stress and deflection",
        loci: [
          {
            title: "flexure formula",
            shape: "bow",
            image: "",
            recall:
              "$$\\sigma=\\frac{My}I,\\quad\\frac1\\rho=\\frac M{EI}$$ $y$ from the neutral axis, which passes through the centroid.",
          },
          {
            title: "where bending stress acts",
            shape: "hourglass",
            image: "",
            recall:
              "Zero at the neutral axis, largest at the furthest fibre. Plane sections stay plane, so $\\varepsilon=y/\\rho$.",
          },
          {
            title: "section modulus",
            shape: "book",
            image: "",
            recall:
              "$$S=\\frac I{y_{max}},\\quad\\sigma_{max}=\\frac{\\lvert M\\rvert}S$$ Rectangle $\\frac{bh^2}6$, circle $\\frac{\\pi d^3}{32}$.",
          },
          {
            title: "sagging and hogging",
            shape: "hammock",
            image: "",
            recall:
              "Sagging: bottom in tension, top in compression. Hogging: the reverse. Add the sign by inspection.",
          },
          {
            title: "T-beam strength check",
            shape: "stamp",
            image: "",
            recall:
              "$M_{max}=9$ kN m, $y_{max}=97.5$ mm: $\\sigma=59.6$ MPa. $M_{allow}=18.1$ kN m at 120 MPa, so it is safe.",
          },
          {
            title: "why I-beams",
            shape: "ibeam",
            image: "",
            recall:
              "Flanges sit far from the neutral axis and carry most of the moment. The web carries most of the shear.",
          },
          {
            title: "shear stress in a beam",
            shape: "cake",
            image: "",
            recall:
              "$$\\tau=\\frac{VQ}{Ib}$$ $Q$ is for the area beyond the level, $b$ the width there.",
          },
          {
            title: "shear in a rectangle",
            shape: "parabola",
            image: "",
            recall:
              "$\\tau_{max}=\\frac{3V}{2A}$ at the neutral axis, zero at top and bottom. Circle: $\\frac{4V}{3A}$. I-beam: about $V/A_{web}$.",
          },
          {
            title: "I-beam web example",
            shape: "fence",
            image: "",
            recall:
              "$V=100$ kN, $I=1.037\\times10^8$ mm⁴: 42.4 MPa at the top of the web, 47.2 MPa at the neutral axis.",
          },
          {
            title: "bending and shear at a point",
            shape: "flag",
            image: "",
            recall:
              "50 × 200 cantilever, 160 kN: 144 and 20.2 MPa give $\\sigma_{1,2}=72\\pm\\sqrt{72^2+20.2^2}=146.8,-2.8$ MPa.",
          },
          {
            title: "deflection curve",
            shape: "ski",
            image: "",
            recall:
              "$$\\frac{d^2v}{dx^2}=\\frac{M}{EI}$$ Integrate once for slope, twice for $v$ (positive up). Two constants per region.",
          },
          {
            title: "deflection boundary conditions",
            shape: "bollard",
            image: "",
            recall:
              "Pin or roller: $v=0$. Fixed: $v=0$ and $v'=0$. Between regions both are continuous. Symmetry: $v'=0$ at mid-span.",
          },
          {
            title: "uniform load deflection",
            shape: "bookshelf",
            image: "",
            recall:
              "$$v_{mid}=\\frac{5w\\ell^4}{384EI}$$ Pine shelf, 1 m, 20 kg of books: 2.6 mm. Stiffness governs, not strength.",
          },
          {
            title: "cantilever, end load",
            shape: "fishingrod",
            image: "",
            recall:
              "$$v=\\frac{F\\ell^3}{3EI},\\quad v'=\\frac{F\\ell^2}{2EI}$$",
          },
          {
            title: "other standard deflections",
            shape: "menu",
            image: "",
            recall:
              "Cantilever, uniform: $\\frac{w\\ell^4}{8EI}$. Cantilever, end moment: $\\frac{M_0\\ell^2}{2EI}$. Simply supported, central $F$: $\\frac{F\\ell^3}{48EI}$.",
          },
          {
            title: "superposition",
            shape: "blocks",
            image: "",
            recall:
              "Deflections from separate loads add. Load at $a$ on a cantilever: $v_{tip}=\\frac{Fa^2(3\\ell-a)}{6EI}$.",
          },
        ],
      },
      {
        name: "week 8: Castigliano, buckling",
        loci: [
          {
            title: "Castigliano's theorem",
            shape: "castle",
            image: "",
            recall:
              "$$\\delta_i=\\frac{\\partial U}{\\partial F_i},\\quad U=\\int\\frac{M^2}{2EI}dx+\\dots$$ In the direction of $F_i$. Linear elastic only.",
          },
          {
            title: "fictitious force",
            shape: "ghost",
            image: "",
            recall:
              "No load where you want $\\delta$? Add $F_0$, differentiate, then set $F_0=0$, then integrate. In that order.",
          },
          {
            title: "L-shaped rod example",
            shape: "bracket",
            image: "",
            recall:
              "300 and 200 mm arms, 20 mm rod, 200 N: $\\delta=0.340+1.146+1.910=3.40$ mm. Twisting gives over half.",
          },
          {
            title: "propped cantilever",
            shape: "crutch",
            image: "",
            recall:
              "Close the gap: $\\frac{w\\ell^4}{8EI}=\\frac{R_B\\ell^3}{3EI}$, so $R_B=\\frac38w\\ell$, $R_A=\\frac58w\\ell$, $\\lvert M_A\\rvert=\\frac18w\\ell^2$.",
          },
          {
            title: "fixed at both ends",
            shape: "padlock",
            image: "",
            recall:
              "Central $F$: end moments $\\frac{F\\ell}8$ hogging, mid-span $\\frac{F\\ell}8$ sagging. For a redundant force $X$, $\\partial U/\\partial X=0$.",
          },
          {
            title: "Euler's formula",
            shape: "spaghetti",
            image: "",
            recall:
              "$$P_{cr}=\\frac{\\pi^2EI_{min}}{\\ell^2}$$ for pinned ends.",
          },
          {
            title: "what buckling is",
            shape: "cards",
            image: "",
            recall:
              "Loss of stability, not strength. Above $P_{cr}$ a column bends sideways suddenly, often well below yield.",
          },
          {
            title: "which way it bends",
            shape: "page",
            image: "",
            recall: "About the axis with the smallest $I$.",
          },
          {
            title: "deriving Euler's formula",
            shape: "guitar",
            image: "",
            recall:
              "$M=-Pv$ gives $v''+k^2v=0$, $k^2=\\frac P{EI}$. $v(0)=v(\\ell)=0$ needs $k\\ell=n\\pi$; $n=1$ is critical: half a sine wave.",
          },
          {
            title: "stronger steel doesn't help",
            shape: "dumbbell",
            image: "",
            recall:
              "$P_{cr}$ depends on $E$, $I$ and $\\ell$, not on yield strength, and $E$ is about the same for all steels.",
          },
          {
            title: "thin rod example",
            shape: "chopsticks",
            image: "",
            recall:
              "6 mm steel rod, 1 m long: $I=63.6$ mm⁴, $P_{cr}=126$ N, about 13 kg. In tension it holds about 7 kN.",
          },
          {
            title: "buckling length",
            shape: "lasso",
            image: "",
            recall:
              "$$P_{cr}=\\frac{\\pi^2EI_{min}}{\\ell_b^2}$$ $\\ell_b$ is the distance between points of zero moment in the buckled shape.",
          },
          {
            title: "fixed–free",
            shape: "flagpole",
            image: "",
            recall: "$\\ell_b=2\\ell$, a quarter of the pinned load.",
          },
          {
            title: "fixed–fixed",
            shape: "column",
            image: "",
            recall: "$\\ell_b=\\ell/2$, four times the pinned load.",
          },
          {
            title: "fixed–pinned",
            shape: "umbrella",
            image: "",
            recall:
              "$\\ell_b=\\frac\\ell{\\sqrt2}\\approx0.7\\ell$, twice the pinned load.",
          },
        ],
      },
      {
        name: "week 9: buckling design",
        loci: [
          {
            title: "guyed post example",
            shape: "tent",
            image: "",
            recall:
              "40/30 mm tube, 2.1 m, fixed–pinned: $P_{cr}=76.9$ kN, $n=3$, cables at $\\beta=43.6°$: $T=17.7$ kN.",
          },
          {
            title: "bar on two columns example",
            shape: "table",
            image: "",
            recall:
              "Columns at $a$, $2a$, load at $4a$. Collapse needs both: $W=\\frac34P_{cr}$. The far one buckles first, at $0.625P_{cr}$.",
          },
          {
            title: "slenderness",
            shape: "tape",
            image: "",
            recall:
              "$$\\lambda=\\frac{\\ell_b}{r_g},\\quad r_g=\\sqrt{\\frac IA}$$ Solid circle $\\frac d4$, rectangle (weak axis) $\\frac b{\\sqrt{12}}$.",
          },
          {
            title: "critical stress",
            shape: "candle",
            image: "",
            recall: "$$\\sigma_{cr}=\\frac{\\pi^2E}{\\lambda^2}$$",
          },
          {
            title: "when Euler is valid",
            shape: "trafficlight",
            image: "",
            recall:
              "$$\\lambda\\ge\\lambda_0=\\pi\\sqrt{\\frac E{\\sigma_p}}$$ About 100 for structural steel. Below it Euler's load is too high: unsafe.",
          },
          {
            title: "slender, intermediate, short",
            shape: "doll",
            image: "",
            recall:
              "Slender: $\\pi^2E/\\lambda^2$. Intermediate: $a-b\\lambda$. Short ($\\lambda\\le\\lambda_1$): yields first at $\\sigma_Y$.",
          },
          {
            title: "roof strut example",
            shape: "house",
            image: "",
            recall:
              "56/48 mm, 1.5 m: Euler gives $F=285$ kN, but $\\lambda=81.3<100$, so it is not valid. $a-b\\lambda$ gives about 240 kN.",
          },
          {
            title: "safety factor for buckling",
            shape: "lifebuoy",
            image: "",
            recall:
              "$$n=\\frac{P_{cr}}{P_{allow}}$$ Higher than for yield, as it is sudden and sensitive to imperfections. Often 2.5.",
          },
          {
            title: "sizing a column",
            shape: "stepstool",
            image: "",
            recall:
              "Assume slender: $I\\ge\\frac{nP\\ell_b^2}{\\pi^2E}$. Choose a size, round up, then check $\\lambda\\ge\\lambda_0$. If not, redo with $a-b\\lambda$.",
          },
          {
            title: "solid strut example",
            shape: "lighthouse",
            image: "",
            recall:
              "20 kN, 2 m pinned, $n=3.5$: $d\\ge40.9$, choose 42 mm. $\\lambda=190$, stress only 14.4 MPa: buckling governs.",
          },
          {
            title: "heated bar between walls",
            shape: "radiator",
            image: "",
            recall:
              "$$\\Delta T_{cr}=\\frac{\\pi^2}{\\alpha\\lambda^2}$$ $E$ cancels. Elastic if $E\\alpha\\Delta T\\le\\sigma_p$, so $\\Delta T\\le80.9$ K here.",
          },
          {
            title: "making a column stronger",
            shape: "scaffold",
            image: "",
            recall:
              "Brace it halfway (four times the load), fix the ends, use a tube, or make $I$ equal about both axes.",
          },
        ],
      },
      {
        name: "week 10: triaxial (not examined)",
        loci: [
          {
            title: "Hooke's law in 3D",
            shape: "crate",
            image: "",
            recall:
              "$$\\varepsilon_x=\\frac1E[\\sigma_x-\\nu(\\sigma_y+\\sigma_z)]$$ and likewise for $y$ and $z$.",
          },
          {
            title: "volume strain",
            shape: "balloon",
            image: "",
            recall:
              "$$e=\\frac{\\Delta V}V=\\frac{1-2\\nu}E(\\sigma_x+\\sigma_y+\\sigma_z)$$",
          },
          {
            title: "bulk modulus",
            shape: "submarine",
            image: "",
            recall:
              "$$\\sigma=Ke,\\quad K=\\frac E{3(1-2\\nu)}$$ for equal stress in all directions.",
          },
          {
            title: "why $\\nu$ stops at 0.5",
            shape: "duck",
            image: "",
            recall:
              "$\\nu=0.5$ makes $K$ infinite: incompressible, like rubber.",
          },
          {
            title: "confined rubber",
            shape: "cork",
            image: "",
            recall:
              "Rubber pushed into a rigid tube can't spread, so $\\varepsilon_r=0$: $$p=\\frac\\nu{1-\\nu}\\frac FA$$",
          },
          {
            title: "steel cube under water",
            shape: "icecube",
            image: "",
            recall:
              "100 m down, $p=0.98$ MPa, $K=166.7$ GPa: $e=-5.9\\times10^{-6}$. Each side of a 100 mm cube shortens 0.2 µm.",
          },
          {
            title: "Lamé's equations",
            shape: "cannon",
            image: "",
            recall:
              "$$\\sigma_r=A-\\frac B{r^2},\\quad\\sigma_\\theta=A+\\frac B{r^2}$$ Find $A,B$ from the pressures: $\\sigma_r=-p$ at a pressurised surface.",
          },
          {
            title: "highest hoop stress, thick wall",
            shape: "barrel",
            image: "",
            recall:
              "At the bore: $$\\sigma_{\\theta,max}=p\\,\\frac{R_1^2+R_2^2}{R_2^2-R_1^2}$$ Never below $p$, however thick the wall.",
          },
          {
            title: "axial stress, thick cylinder",
            shape: "piston",
            image: "",
            recall:
              "Closed ends: $A$. Moving piston: 0. Between rigid supports: $2\\nu A$.",
          },
          {
            title: "hydraulic cylinder example",
            shape: "syringe",
            image: "",
            recall:
              "44 MPa, $R_1=60$ mm, 80 MPa allowed: $R_2=111.4$, $t=51.4$ mm. The thin-wall formula gives an unsafe 33 mm.",
          },
          {
            title: "shrink fit",
            shape: "gift",
            image: "",
            recall:
              "The outer cylinder squeezes the inner one into compression first, which offsets the hoop tension at the bore.",
          },
          {
            title: "solid rotating disc",
            shape: "record",
            image: "",
            recall:
              "$$\\sigma_r=\\sigma_\\theta=\\frac{3+\\nu}8\\rho\\omega^2R^2$$ at the centre, the maximum. Grows with $\\omega^2$: 40% faster doubles it.",
          },
          {
            title: "disc with a hole",
            shape: "cd",
            image: "",
            recall:
              "The maximum is the hoop stress at the hole's edge. Even a tiny hole doubles the solid disc value. A free edge has $\\sigma_r=0$.",
          },
          {
            title: "thin spinning ring",
            shape: "wheel",
            image: "",
            recall:
              "$$\\sigma_\\theta=\\rho\\omega^2R^2$$ On a disc, rotation loosens a shrunk ring: check the contact pressure at full speed.",
          },
        ],
      },
      {
        name: "week 11: final revision",
        loci: [
          {
            title: "signs: bars and shafts",
            shape: "switch",
            image: "",
            recall:
              "$N$, $\\sigma$, $\\varepsilon$: tension. $T$: vector out of the cut face. $\\tau_{xy}$: $+y$ on the $+x$ face. $\\phi$: anticlockwise to the normal.",
          },
          {
            title: "signs: beams",
            shape: "smile",
            image: "",
            recall:
              "$V$ turns the element clockwise, $M$ sags, $w$ acts down. $y$ in $\\frac{My}I$ is down, but deflection $v$ is up.",
          },
          {
            title: "draw it positive",
            shape: "arrow",
            image: "",
            recall:
              "Always draw $N$ as tension on every cut. A negative answer isn't an error: it acts the other way.",
          },
          {
            title: "other sign mistakes",
            shape: "bandage",
            image: "",
            recall:
              "Reading $\\tau_{xy}$ off the wrong face, mixing $y$ down with $v$ up, and losing the minus in $\\frac{dV}{dx}=-w$.",
          },
          {
            title: "not on the formula sheet",
            shape: "backpack",
            image: "",
            recall:
              "Procedures, sign conventions, definitions, standard moments, bolt and tube, horizontal impact, elastoplastic method, how shafts break.",
          },
          {
            title: "worth learning",
            shape: "medal",
            image: "",
            recall:
              "$\\frac{F\\ell}4$, $\\frac{w\\ell^2}8$, and the propped cantilever: $\\frac38w\\ell$ at the prop, $\\frac58w\\ell$ at the wall.",
          },
          {
            title: "sense check",
            shape: "magnifier",
            image: "",
            recall:
              "Steel yields at a few hundred MPa, elastic strains are around $10^{-3}$, deflections are usually millimetres.",
          },
          {
            title: "give the sign in words",
            shape: "microphone",
            image: "",
            recall: '"20 kN compression", "3.4 mm downwards".',
          },
          {
            title: "start of every answer",
            shape: "map",
            image: "",
            recall:
              "Say where you are on the chain, draw the free body diagram with unknowns positive, and work in N, mm and MPa.",
          },
          {
            title: "the exam",
            shape: "calendar",
            image: "",
            recall:
              "January, 2 hours, closed book, 3 of 4 questions, 73%. Formula sheet provided. Triaxial stress isn't examined.",
          },
          {
            title: "the labs",
            shape: "flask",
            image: "",
            recall:
              "Three labs at 9% each, in weeks 5, 7 and 9. The first is a tensile test with strain gauges.",
          },
          {
            title: "combined bracket stresses",
            shape: "trophy",
            image: "",
            recall:
              "At the wall $M=60$, $T=40$ N m, 20 mm rod: $\\sigma=76.4$, $\\tau=25.5$, so $\\sigma_{1,2}=84.1,-7.7$ MPa.",
          },
        ],
      },
    ],
  },
];
