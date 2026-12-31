// @ts-check
// Chat lines this window has seen: the scrollback, and what newcomers are sent.
const LIMIT = 100;
/**
 * @type {{ name: any; text: any; }[]}
 */
const lines = [];

// a saved change reloads the page: the chat comes along, in this tab only
const KEPT = "palace-chat";
const kept = sessionStorage.getItem(KEPT);
sessionStorage.removeItem(KEPT);
if (kept) lines.push(...JSON.parse(kept));
addEventListener("palace:reload", () =>
  sessionStorage.setItem(KEPT, JSON.stringify(lines)),
);

export const chatLines = () => lines.slice();

/**
 * @param {string} name
 * @param {any} text
 */
export function record(name, text) {
  lines.push({ name, text });
  if (lines.length > LIMIT) lines.shift();
}

const valid = (
  /** @type {{ name: string | any[]; text: string | any[]; }} */ l,
) =>
  typeof l?.name === "string" &&
  typeof l?.text === "string" &&
  l.name.length <= 20 &&
  l.text.length <= 200;

// older lines from another player go before anything seen since joining
/**
 * @param {any[]} older
 */
export function recordHistory(older) {
  if (kept) return; // we still have our own
  const clean = older.filter(valid).slice(-50);
  lines.unshift(...clean.map(({ name, text }) => ({ name, text })));
  while (lines.length > LIMIT) lines.shift();
}
