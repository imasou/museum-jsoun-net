// @ts-check
// The plain-text form of a palace, used by edit.html.
const hex = (/** @type {any} */ colour) =>
  Number.isInteger(colour)
    ? `#${colour.toString(16).padStart(6, "0")}`
    : colour;
const line = (/** @type {any} */ value) =>
  String(value ?? "").replace(/\s*\n\s*/g, " ");

/**
 * @param {any[]} rooms
 */
export function toText(rooms) {
  const item = (
    /** @type {{ title: string; shape: any; color: any; image: any; recall: any; }} */ l,
  ) =>
    [
      [l.title.replaceAll("|", "/"), l.shape, hex(l.color)]
        .filter(Boolean)
        .join(" | "),
      `picture: ${line(l.image)}`,
      `recall: ${line(l.recall)}`,
    ].join("\n");
  return rooms
    .map((/** @type {{ name: any; loci: any[]; }} */ room) =>
      [`# ${room.name}`, ...room.loci.map(item)].join("\n\n"),
    )
    .join("\n\n\n");
}

/**
 * @param {string} source
 */
export function fromText(source) {
  /** @type {{ name: string, loci: Record<string, any>[] }[]} */
  const rooms = [];
  /** @type {Record<string, any> | null} */
  let item = null;
  source
    .split("\n")
    .forEach((/** @type {string} */ raw, /** @type {number} */ i) => {
      const row = raw.trim();
      const field = row.match(/^(picture|recall):\s*(.*)$/i);
      /** @type {(why: string) => never} */
      const fail = (why) => {
        throw new Error(`line ${i + 1}: ${why}`);
      };
      if (!row) return;
      if (row.startsWith("#")) {
        rooms.push({ name: row.slice(1).trim(), loci: [] });
        item = null;
        if (rooms.length > 8) fail("8 rooms at most");
      } else if (field) {
        if (!item) fail("write a title line first");
        const key = field[1].toLowerCase() === "picture" ? "image" : "recall";
        /** @type {Record<string, any>} */ (item)[key] = field[2];
      } else {
        const room = rooms.at(-1);
        if (!room) fail("start with a room, like: # kitchen");
        const [title, shape = "book", color] = row
          .split("|")
          .map((/** @type {string} */ s) => s.trim());
        item = { title, shape, color, image: "", recall: "" };
        room.loci.push(item);
        if (room.loci.length > 12) fail("12 items a room at most");
      }
    });
  return rooms;
}
