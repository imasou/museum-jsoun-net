// @ts-check
// What kind of device a player is on, shown as a small icon by their name. The
// browser does not say whether a computer is a laptop, so that part is a guess:
// a battery that is not full, or a screen no wider than a laptop's.
import { send } from "../net/live.js";

/** @typedef {import("../../../types/protocol").Device} Device */

/** @type {Device[]} */
export const DEVICES = ["phone", "tablet", "laptop", "desktop"];

// 24 by 24 outline icons, drawn with a 2 px stroke
const PATHS = {
  phone:
    "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  tablet:
    "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 17h2",
  laptop: "M5 5h14a1 1 0 0 1 1 1v10H4V6a1 1 0 0 1 1-1zM2 19h20",
  desktop:
    "M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 21h8M12 17v4",
};

/** @returns {Device} */
function guess() {
  const touchMac =
    /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1; // an iPad asking for the desktop site
  const coarse = matchMedia("(pointer: coarse)").matches;
  if (coarse || touchMac || /Mobi|Android/.test(navigator.userAgent))
    return Math.min(screen.width, screen.height) < 600 ? "phone" : "tablet";
  return Math.max(screen.width, screen.height) <= 1800 ? "laptop" : "desktop";
}

/** @type {Device} */
let mine = guess();
export const myDevice = () => mine;

// a battery that is running down or not full can only be a laptop's
// (Chromium only; desktops report a full battery that is charging)
/** @type {any} */ (navigator)
  .getBattery?.()
  .then((/** @type {{ charging: any; level: number; }} */ battery) => {
    const portable = !battery.charging || battery.level < 1;
    if (mine !== "desktop" || !portable) return;
    mine = "laptop";
    send({ type: "device", device: mine });
  })
  .catch(() => {});

/**
 * @param {string | null} device
 */
export function deviceIcon(device) {
  const kind = DEVICES.includes(/** @type {any} */ (device))
    ? /** @type {Device} */ (device)
    : "desktop";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "device");
  svg.setAttribute("aria-label", kind);
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", PATHS[kind]);
  svg.append(path);
  const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
  title.textContent = kind;
  svg.append(title);
  return svg;
}

// the same icon on a canvas, for the name over someone's head
/**
 * @param {CanvasRenderingContext2D} pen
 * @param {string | number} device
 * @param {number} x
 * @param {number} y
 * @param {number} size
 */
export function drawDevice(pen, device, x, y, size) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 24, size / 24);
  pen.lineWidth = 2;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.strokeStyle = pen.fillStyle;
  pen.stroke(
    new Path2D(PATHS[/** @type {Device} */ (device)] ?? PATHS.desktop),
  );
  pen.restore();
}
