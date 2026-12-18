// The rules every saved palace follows, whichever editor it came from.
const SHAPES = ["book", "open", "page", "stack"];
export const MAX_ROOMS = 8;
export const MAX_ITEMS = 12;

export const text = (value, max) => String(value ?? "").slice(0, max);

function cleanLocus(l) {
  const locus = {
    title: text(l?.title, 60) || "untitled",
    shape: SHAPES.includes(l?.shape) ? l.shape : "book",
    image: text(l?.image, 600),
    recall: text(l?.recall, 600),
  };
  const colour = l?.color;
  if (Number.isInteger(colour) || /^#[0-9a-f]{6}$/i.test(colour))
    locus.color = colour;
  return locus;
}

const hasItems = (rooms) => rooms.some((room) => room.loci.length > 0);

// one item: index -1 adds, locus null removes
function editItem(rooms, { room, index, locus }) {
  const list = rooms[room]?.loci;
  if (!list) return false;
  if (index === -1 && locus && list.length < MAX_ITEMS)
    list.push(cleanLocus(locus));
  else if (!list[index]) return false;
  else if (locus) list[index] = cleanLocus(locus);
  else list.splice(index, 1);
  return true;
}

function editRoom(rooms, { op, room, name }) {
  const title = text(name, 40).trim();
  if (op === "add" && title && rooms.length < MAX_ROOMS)
    rooms.push({ name: title, hue: (rooms.length * 0.17) % 1, loci: [] });
  else if (op === "rename" && title && rooms[room]) rooms[room].name = title;
  else if (op === "remove" && rooms[room] && rooms.length > 1)
    rooms.splice(room, 1);
  else return false;
  return true;
}

// apply a change to a copy; null if it breaks a rule
export function change(current, message) {
  const rooms = structuredClone(current);
  const apply = message.type === "room" ? editRoom : editItem;
  return apply(rooms, message) && hasItems(rooms) ? rooms : null;
}

// a whole palace from the text editor; rooms keep their colour and blocks
export function replace(current, wanted) {
  if (!Array.isArray(wanted) || !wanted.length || wanted.length > MAX_ROOMS)
    return null;
  const rooms = wanted.map((room, i) => {
    const name = text(room?.name, 40) || "room";
    const old = current.find((r) => r.name === name);
    const loci = Array.isArray(room?.loci) ? room.loci : [];
    return {
      hue: (i * 0.17) % 1,
      ...old,
      name,
      loci: loci.slice(0, MAX_ITEMS).map(cleanLocus),
    };
  });
  return hasItems(rooms) ? rooms : null;
}
