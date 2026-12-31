// @ts-check
// Fails if a shape is unknown, has no model, or is used twice in one module of the
// sample palace, so every note keeps its own cue object.
import { readFileSync } from "node:fs";
import { MODULES } from "../static/content.js";
import { SHAPES } from "../static/modules.js";

let bad = 0;
// the models need a browser to load, so look for their names in the source
const models = ["items", "things", "things-more"]
  .map((f) =>
    readFileSync(
      new URL(`../static/js/world/${f}.js`, import.meta.url),
      "utf8",
    ),
  )
  .join("\n");
for (const s of SHAPES)
  if (
    s !== "book" &&
    !new RegExp(`^ {2}"?${s}"?: |kind === "${s}"`, "m").test(models)
  ) {
    console.error(`${s} has no model, so it would be drawn as a book`);
    bad++;
  }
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
