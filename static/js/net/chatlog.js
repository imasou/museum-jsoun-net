// @ts-check
// Chat lines this window has seen: the scrollback, and what newcomers are sent.
const LIMIT = 100;
/**
 * @type {{ name: any; text: any; }[]}
 */
const lines = [];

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
  const clean = older.filter(valid).slice(-50);
  lines.unshift(...clean.map(({ name, text }) => ({ name, text })));
  while (lines.length > LIMIT) lines.shift();
}
