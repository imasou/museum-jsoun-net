// @ts-check
// The shared palace from the server, or the built-in sample when there is none.
import { MODULES as SAMPLE } from "./content.js";
import { asModules, floorsOf } from "./modules.js";

/** @returns {Promise<import("./modules.js").Module[]>} */
async function load() {
  try {
    const reply = await fetch("/api/palace");
    return (reply.ok && asModules(await reply.json())) || SAMPLE;
  } catch (e) {
    return SAMPLE; // no server: a plain static preview
  }
}

/** one building per module, one floor per week */
export const MODULES = await load();
/** every floor of every building, in order (see floorsOf) */
export const ROOMS = floorsOf(MODULES);
