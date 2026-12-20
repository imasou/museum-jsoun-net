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
// This is sample content. Replace it with your own.
/** @type {import("./modules.js").Module[]} */
export const MODULES = [
  {
    name: "robotics",
    hue: 0.08,
    weeks: [
      {
        name: "week 1: motors",
        loci: [
          {
            title: "back-emf",
            shape: "open",
            image:
              "A spinning brass flywheel shoves back against your hand, harder the faster it goes.",
            recall: "e = Ke·ω. Terminal equation: V = iR + L·di/dt + Ke·ω.",
          },
          {
            title: "torque constant",
            shape: "book",
            image:
              "A wrench that tightens itself harder every time you feed it more current.",
            recall: "τ = Kt·i. In SI units Kt and Ke are numerically equal.",
          },
          {
            title: "stall",
            shape: "page",
            image:
              "A motor frozen mid-turn, glowing red: every amp is going into heat.",
            recall:
              "ω = 0 means no back-emf, so i_stall = V/R and stall torque = Kt·V/R.",
          },
        ],
      },
      {
        name: "week 2: control",
        blocks: [
          {
            x: 2.5,
            z: 0,
            w: 3,
            d: 3,
            h: 0.4,
          },
          {
            x: 2.5,
            z: 0,
            w: 1.8,
            d: 1.8,
            h: 0.8,
          },
        ],
        loci: [
          {
            title: "proportional",
            shape: "book",
            image:
              "A dog straining at its leash exactly as hard as it is far from you.",
            recall: "Kp·e: reacts to the present error.",
          },
          {
            title: "integral",
            shape: "stack",
            image:
              "A bath slowly filling with every past error until the overflow tips the scale.",
            recall:
              "Ki·∫e dt: accumulates past error and removes steady-state offset, but can wind up.",
          },
          {
            title: "derivative",
            shape: "open",
            image:
              "A brake pedal pressed by how fast the car is closing on the wall.",
            recall:
              "Kd·de/dt: reacts to the rate of change, damping overshoot but amplifying noise.",
          },
        ],
      },
    ],
  },
  {
    name: "unix",
    hue: 0.33,
    weeks: [
      {
        name: "week 1",
        loci: [
          {
            title: "one thing well",
            shape: "page",
            image: "A single sharp chisel in a plain wooden handle.",
            recall: "Make each program do one thing well.",
          },
          {
            title: "compose",
            shape: "stack",
            image:
              "Pipes joined end to end across the ceiling, each one carrying plain text.",
            recall:
              "Expect the output of every program to become the input of another.",
          },
          {
            title: "text streams",
            shape: "book",
            image:
              "A river of readable paper scrolls, the same in every town it passes.",
            recall:
              "Handle text streams, because that is a universal interface.",
          },
        ],
      },
    ],
  },
];
