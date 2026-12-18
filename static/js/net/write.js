// The text editor page: load the palace, edit it, save it back.
import { ROOMS } from "../../data.js";
import { fromText, toText } from "./format.js";

const form = document.querySelector("#write");
const note = document.querySelector("#note");
const { palace, key } = form.elements;

palace.value = toText(ROOMS);
key.value = localStorage.getItem("palace-key") ?? "";

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  localStorage.setItem("palace-key", key.value);
  try {
    const rooms = fromText(palace.value);
    const reply = await fetch("/api/palace", {
      method: "PUT",
      body: JSON.stringify({ key: key.value, rooms }),
    });
    note.textContent = await reply.text();
  } catch (error) {
    note.textContent = error.message;
  }
});
