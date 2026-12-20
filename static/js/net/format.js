// @ts-check
// The plain-text form of a palace, used by edit.html:
//   # module        a building
//   ## week         a floor of it (items before the first one go on "week 1")
//   title | shape | #colour, then picture: (optional) and recall: lines, for each item
import { MAX_ITEMS, MAX_MODULES, MAX_WEEKS } from "../../modules.js";

/** @typedef {import("../../modules.js").Module} Module */
/** @typedef {import("../../modules.js").Locus} Locus */

const hex = (/** @type {string | number | undefined} */ colour) =>
  typeof colour === "number"
    ? `#${colour.toString(16).padStart(6, "0")}`
    : colour;
const line = (/** @type {unknown} */ value) =>
  String(value ?? "").replace(/\s*\n\s*/g, " ");

const item = (/** @type {Locus} */ l) =>
  [
    [l.title.replaceAll("|", "/"), l.shape, hex(l.color)]
      .filter(Boolean)
      .join(" | "),
    l.image ? `picture: ${line(l.image)}` : "",
    `recall: ${line(l.recall)}`,
  ]
    .filter(Boolean)
    .join("\n");

/** @param {Module[]} modules */
export function toText(modules) {
  return modules
    .map((m) =>
      [
        `# ${m.name}`,
        ...m.weeks.map((w) =>
          [`## ${w.name}`, ...w.loci.map(item)].join("\n\n"),
        ),
      ].join("\n\n"),
    )
    .join("\n\n\n");
}

/**
 * @param {string} source
 * @returns {{ name: string, weeks: { name: string, loci: Record<string, string>[] }[] }[]}
 */
export function fromText(source) {
  /** @type {{ name: string, weeks: { name: string, loci: Record<string, string>[] }[] }[]} */
  const modules = [];
  /** @type {Record<string, string> | null} */
  let current = null;
  source.split("\n").forEach((raw, i) => {
    const row = raw.trim();
    /** @type {(why: string) => never} */
    const fail = (why) => {
      throw new Error(`line ${i + 1}: ${why}`);
    };
    const module = modules.at(-1);
    const field = row.match(/^(picture|recall):\s*(.*)$/i);
    if (!row) return;
    if (row.startsWith("##")) {
      if (!module) fail("start with a module, like: # robotics");
      module.weeks.push({ name: row.slice(2).trim(), loci: [] });
      if (module.weeks.length > MAX_WEEKS)
        fail(`${MAX_WEEKS} weeks a module at most`);
      current = null;
    } else if (row.startsWith("#")) {
      modules.push({ name: row.slice(1).trim(), weeks: [] });
      if (modules.length > MAX_MODULES) fail(`${MAX_MODULES} modules at most`);
      current = null;
    } else if (field) {
      if (!current) fail("write a title line first");
      current[field[1].toLowerCase() === "picture" ? "image" : "recall"] =
        field[2];
    } else {
      if (!module) fail("start with a module, like: # robotics");
      if (!module.weeks.length) module.weeks.push({ name: "week 1", loci: [] });
      const week = module.weeks[module.weeks.length - 1];
      const [title, shape = "book", color] = row
        .split("|")
        .map((s) => s.trim());
      current = { title, shape, color, image: "", recall: "" };
      week.loci.push(current);
      if (week.loci.length > MAX_ITEMS)
        fail(`${MAX_ITEMS} items a week at most`);
    }
  });
  for (const m of modules)
    if (!m.weeks.length) m.weeks.push({ name: "week 1", loci: [] });
  return modules;
}
