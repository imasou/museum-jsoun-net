// @ts-check
// The text editor page: load the palace, edit it, save it back.
import { MODULES } from "../../data.js";
import { fromText, toText } from "./format.js";

const form = /** @type {HTMLFormElement} */ (document.querySelector("#write"));
const note = /** @type {HTMLElement} */ (document.querySelector("#note"));
const { palace, key } = /** @type {any} */ (form.elements);

palace.value = toText(MODULES);
key.value = localStorage.getItem("palace-key") ?? "";

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  localStorage.setItem("palace-key", key.value);
  try {
    const modules = fromText(palace.value);
    const reply = await fetch("/api/palace", {
      method: "PUT",
      body: JSON.stringify({ key: key.value, modules }),
    });
    note.textContent = await reply.text();
  } catch (error) {
    note.textContent = /** @type {Error} */ (error).message;
  }
});
