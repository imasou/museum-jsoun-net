// @ts-check
// Fails if a shape is unknown or used twice in one module of the sample palace,
// so every note keeps its own cue object.
import { MODULES } from "../static/content.js";
import { SHAPES } from "../static/modules.js";

let bad = 0;
for (const m of MODULES) {
  const seen = new Map();
  for (const w of m.weeks)
    for (const l of w.loci) {
      const shape = l.shape ?? "book";
      if (!SHAPES.includes(shape)) {
        console.error(`${m.name}: "${l.title}" has unknown shape ${shape}`);
        bad++;
      } else if (seen.has(shape)) {
        console.error(
          `${m.name}: ${shape} on "${seen.get(shape)}" and "${l.title}"`,
        );
        bad++;
      } else seen.set(shape, l.title);
    }
}
if (bad) process.exit(1);
console.log("every note has its own shape");
