// The plain logic of the palace. Run with:  node --test tests/*.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { change, replace, versionOf } from "../server/content.js";
import { fromText, textProblem, toText } from "../static/js/net/format.js";
import { MAX_ITEMS, asModules } from "../static/modules.js";

const item = (title) => ({ title, shape: "book", image: "", recall: "r" });
const palace = () => [
  {
    name: "maths",
    hue: 0,
    weeks: [
      { name: "week 1", loci: [item("a"), item("b")] },
      { name: "week 2", loci: [item("c")] },
    ],
  },
];
const titles = (modules) =>
  modules[0].weeks.map((w) => w.loci.map((l) => l.title).join(""));
const edit = (index, locus) => ({ type: "edit", room: 0, index, locus });

test("an edit adds, replaces and removes without touching the original", () => {
  const now = palace();
  assert.deepEqual(titles(change(now, edit(-1, item("d")))), ["abd", "c"]);
  assert.deepEqual(titles(change(now, edit(0, item("d")))), ["db", "c"]);
  assert.deepEqual(titles(change(now, edit(1, null))), ["a", "c"]);
  assert.deepEqual(titles(now), ["ab", "c"]);
  assert.equal(change(now, edit(5, null)), null);
});

test("an edit is cleaned and held to the limits", () => {
  const added = change(
    palace(),
    edit(-1, { title: "x".repeat(99), shape: "?" }),
  );
  const last = added[0].weeks[0].loci.at(-1);
  assert.equal(last.title.length, 60);
  assert.equal(last.shape, "book");
  const full = palace();
  full[0].weeks[0].loci = Array.from({ length: MAX_ITEMS }, () => item("a"));
  assert.equal(change(full, edit(-1, item("d"))), null);
});

test("placing swaps two items, or moves one to the end of a floor", () => {
  const place = { type: "place", room: 0, index: 0, toRoom: 1 };
  assert.deepEqual(titles(change(palace(), { ...place, toIndex: 0 })), [
    "cb",
    "a",
  ]);
  assert.deepEqual(titles(change(palace(), { ...place, toIndex: -1 })), [
    "b",
    "ca",
  ]);
});

test("the last item of the palace cannot be removed", () => {
  const one = [{ name: "m", weeks: [{ name: "w", loci: [item("a")] }] }];
  assert.equal(change(one, edit(0, null)), null);
  assert.equal(
    replace(one, [{ name: "m", weeks: [{ name: "w", loci: [] }] }]),
    null,
  );
});

test("every change gives the palace a new version", () => {
  const now = palace();
  assert.equal(versionOf(now), versionOf(palace()));
  assert.notEqual(versionOf(now), versionOf(change(now, edit(0, item("d")))));
});

test("a palace saved as a list of rooms still loads", () => {
  const [module] = asModules([{ name: "old", loci: [item("a")] }]);
  assert.equal(module.weeks[0].loci[0].title, "a");
});

test("text form round trip", () => {
  const back = fromText(toText(palace()));
  assert.deepEqual(
    back[0].weeks.map((w) => w.loci.map((l) => l.title)),
    [["a", "b"], ["c"]],
  );
  assert.equal(textProblem(palace()), "");
});

test("text form refuses what it would change", () => {
  for (const [field, value] of [
    ["title", "a | b"],
    ["title", "# a"],
    ["title", "recall: a"],
    ["recall", "one\ntwo"],
  ]) {
    const now = palace();
    now[0].weeks[0].loci[0][field] = value;
    assert.match(textProblem(now), /would change/, value);
  }
});

test("the content policy allows each page's import map", () => {
  const read = (name) =>
    readFileSync(new URL(`../static/${name}`, import.meta.url), "utf8");
  for (const page of ["index.html", "edit.html"]) {
    const map = read(page)
      .split('<script type="importmap">')[1]
      .split("</script>")[0];
    const hash = createHash("sha256").update(map).digest("base64");
    assert.ok(read("_headers").includes(`'sha256-${hash}'`), page);
  }
});
