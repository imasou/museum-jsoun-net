// @ts-check
// The heading strip along the top of the screen.
import { select } from "../core/config.js";
import * as THREE from "three";
import { camera } from "../core/renderer.js";

// ---- compass: a strip of headings along the top; north is -z (toward the halls from the start), the the sun sets in the west ------------------------------
const compassEl = select("#compass"),
  compassTrack = select("#compass-track"),
  compassDeg = select("#compass-deg"),
  CPX = 3; // 3 px per degree
{
  const NAMES = {
    0: "N",
    45: "NE",
    90: "E",
    135: "SE",
    180: "S",
    225: "SW",
    270: "W",
    315: "NW",
  };
  let html = "";
  for (let d = -360; d < 720; d += 15) {
    // three turns, so the strip wraps without a seam
    const k = ((d % 360) + 360) % 360,
      x = (d + 360) * CPX;
    html += `<i class="${k % 45 === 0 ? "major" : ""}" style="left:${x}px"></i>`;
    const label = /** @type {Record<number, string>} */ (NAMES)[k];
    if (label)
      html += `<b class="${label.length === 1 ? "cardinal" : ""}" style="left:${x}px">${label}</b>`;
  }
  compassTrack.innerHTML = html;
}
const compassDir = new THREE.Vector3();
let lastBearing = -999;
export function updateCompass() {
  camera.getWorldDirection(compassDir);
  const b =
    ((((Math.atan2(compassDir.x, -compassDir.z) * 180) / Math.PI) % 360) +
      360) %
    360; // clockwise from north
  if (Math.abs(b - lastBearing) < 0.1) return;
  lastBearing = b;
  compassTrack.style.transform = `translateX(${compassEl.clientWidth / 2 - (b + 360) * CPX}px)`;
  compassDeg.textContent = String(Math.round(b) % 360).padStart(3, "0") + "°";
}
