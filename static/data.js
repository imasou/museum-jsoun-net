// @ts-check
// The shared palace from the server, or the built-in sample when there is none.
import { asModules, floorsOf } from "./modules.js";

// the built-in palace, fetched only when the server does not send one
const sample = async () => (await import("./content.js")).MODULES;

/** which state of the palace this page holds: a save made from an older one is refused */
export let VERSION = "";

/** @returns {Promise<import("./modules.js").Module[]>} */
async function load() {
  try {
    const reply = await fetch("/api/palace");
    const saved = reply.ok && asModules(await reply.json());
    VERSION = reply.headers.get("Palace-Version") ?? "";
    return saved || (await sample());
  } catch (e) {
    return sample(); // no server: a plain static preview
  }
}

/** one building per module, one floor per week */
export const MODULES = await load();
/** every floor of every building, in order (see floorsOf) */
export const ROOMS = floorsOf(MODULES);
