// Chat lines this window has seen: the scrollback, and what newcomers are sent.
const LIMIT = 100;
const lines = [];

export const chatLines = () => lines.slice();

export function record(name, text) {
  lines.push({ name, text });
  if (lines.length > LIMIT) lines.shift();
}

const valid = (l) =>
  typeof l?.name === "string" &&
  typeof l?.text === "string" &&
  l.name.length <= 20 &&
  l.text.length <= 200;

// older lines from another player go before anything seen since joining
export function recordHistory(older) {
  const clean = older.filter(valid).slice(-50);
  lines.unshift(...clean.map(({ name, text }) => ({ name, text })));
  while (lines.length > LIMIT) lines.shift();
}
