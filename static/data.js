// @ts-check
// The shared palace from the server, or the built-in sample when there is none.
import { ROOMS as SAMPLE } from "./content.js";

async function load() {
  try {
    const reply = await fetch("/api/palace");
    return reply.ok ? await reply.json() : SAMPLE;
  } catch (e) {
    return SAMPLE; // no server: a plain static preview
  }
}

export const ROOMS = await load();
