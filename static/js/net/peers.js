// @ts-check
// Other people: a plain figure with a name over it, matte white, with two black eyes.
import * as THREE from "three";
import { SITTING } from "../core/config.js";
import {
  PLANETS,
  both,
  frameAt,
  fromSpace,
  nearest,
  toSpace,
} from "../core/planets.js";
import { follow } from "../core/upright.js";
import { tread } from "../grass/trail.js";
import { CAPSULE_CENTER_Y, makeBody } from "../world/figure.js";
import { drawDevice } from "../ui/devices.js";
import { newTrack, record, shownPose } from "./smoothing.js";

/** @typedef {import("../../../types/protocol").Device} Device */
/** @typedef {import("../core/planets.js").Quat} Quat */
/**
 * @typedef {object} Peer
 * @property {number} id
 * @property {string} name
 * @property {Device} device
 * @property {THREE.Mesh<THREE.CapsuleGeometry, THREE.MeshLambertMaterial>} figure
 * @property {THREE.Group} eyeGroup
 * @property {THREE.Mesh[]} eyes
 * @property {THREE.Sprite} label
 * @property {import("./smoothing.js").Track} track their recent updates
 * @property {import("../core/planets.js").Planet} on the planet their track is on
 * @property {{ x: number, y: number, z: number }} target their feet, as drawn, on that planet
 * @property {THREE.Vector3} up their way up as drawn, in space
 * @property {THREE.Vector3} at where their feet were last drawn, in space
 * @property {number} zoom
 * @property {number} shownZoom eased copy
 * @property {number} sit how high their seat is, or the last one was
 * @property {boolean} [seated]
 * @property {number} low eased from 0, standing, to 1, sitting
 * @property {boolean} grounded
 * @property {number | null} [ping]
 * @property {number} [hurt] seconds of red flash left
 */
const UP = new THREE.Vector3(0, 1, 0),
  leaning = new THREE.Quaternion(),
  goal = new THREE.Vector3(),
  off = new THREE.Vector3(),
  feet = new THREE.Vector3();
/** @type {Map<number, Peer>} */
const peers = new Map();
export const hasPeers = () => peers.size > 0;
// the name over someone's head, with their device's icon before it
/**
 * @param {string} name
 * @param {Device} device
 */
function label(name, device) {
  const canvas = Object.assign(document.createElement("canvas"), {
    width: 512,
    height: 128,
  });
  const pen = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  pen.font = "600 56px 'JetBrains Mono', ui-monospace, monospace";
  pen.textAlign = "left";
  pen.textBaseline = "middle";
  pen.fillStyle = "#f3efe4"; // pale, with a dark glow: it is always night
  pen.shadowColor = "#10131f";
  pen.shadowBlur = 10;
  const icon = 48;
  const gap = 14;
  const width = Math.min(pen.measureText(name).width, 512 - icon - gap);
  const left = (512 - icon - gap - width) / 2;
  drawDevice(pen, device, left, 64 - icon / 2, icon);
  pen.fillText(name, left + icon + gap, 66, width);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
  sprite.scale.set(1.6, 0.4, 1);
  sprite.position.y = 1.15;
  return sprite;
}

/**
 * @param {string} name
 * @param {Device} device
 */
function makeFigure(name, device) {
  const made = makeBody();
  const nameLabel = label(name, device);
  made.figure.add(nameLabel);
  return { ...made, nameLabel };
}

/**
 * @param {THREE.Scene} scene
 * @param {import("../../../types/protocol").Visible & { t?: number }} visible
 */
export function addPeer(scene, visible) {
  const { id, name, device, x, y, z, yaw, pitch, zoom, sit, on, t } = visible;
  const { grounded, ping, tilt } = visible;
  let peer = peers.get(id);
  if (!peer) {
    const made = makeFigure(name, device);
    made.figure.position.set(x, y + CAPSULE_CENTER_Y, z);
    scene.add(made.figure);
    peer = {
      id,
      name,
      device,
      figure: made.figure,
      eyeGroup: made.eyeGroup,
      eyes: made.eyes,
      label: made.nameLabel,
      track: newTrack(),
      target: { x, y, z },
      up: new THREE.Vector3(),
      at: new THREE.Vector3(Infinity),
      on: PLANETS[on] ?? nearest(x, y, z),
      zoom: zoom ?? 1,
      shownZoom: zoom ?? 1,
      ...{ sit: 0, low: 0 },
      grounded: grounded !== false,
    };
    peers.set(id, peer);
  }
  peer.grounded = grounded !== false;
  peer.ping = Number.isFinite(ping) ? ping : null;
  if (peer.name !== name || peer.device !== device) {
    peer.figure.remove(peer.label);
    peer.label = label(name, device);
    peer.figure.add(peer.label);
    peer.name = name;
    peer.device = device;
  }
  moveTo(peer, PLANETS[on] ?? nearest(x, y, z));
  const way =
      /** @type {Quat | undefined} */ (tilt) ?? frameAt(x, y, z, peer.on).q,
    q = both(way, [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]);
  record(peer.track, { x, y, z, q, pitch: pitch ?? 0 }, t);
  peer.zoom = zoom ?? 1;
  if (sit) peer.sit = sit;
  peer.seated = Boolean(sit);
}

/** where they were is kept as the planet they are on has it, which turns with it:
 * in flight they pass from one to the next, and that must not look like a jump
 * @param {Peer} peer @param {import("../core/planets.js").Planet} p */
function moveTo(peer, p) {
  if (peer.on === p) return;
  for (const pose of peer.track.poses) {
    const { x, y, z } = pose,
      [a, b, c, d] = p.q;
    [pose.x, pose.y, pose.z] = fromSpace(p, ...toSpace(peer.on, x, y, z));
    pose.q = both([-a, -b, -c, d], both(peer.on.q, pose.q));
  }
  peer.on = p;
}

/**
 * @param {THREE.Scene} scene
 * @param {number} id
 */
export function removePeer(scene, id) {
  const peer = peers.get(id);
  if (peer) {
    const name = peer.name;
    scene.remove(peer.figure);
    peers.delete(id);
    dispatchEvent(
      new CustomEvent("palace:chat", {
        detail: { name: "system", message: `${name} left` },
      }),
    );
  }
}

export const peerCount = () => peers.size;
export const peerNames = () => [...peers.values()].map((p) => p.name);
export const peerName = (/** @type {any} */ id) =>
  peers.get(Number(id))?.name ?? "someone";
export const peerIds = () => [...peers.values()].map((p) => p.id);

// Draw each figure where its player was a moment ago (see smoothing.js); the
// squint eases toward theirs.
/**
 * @param {Peer} peer
 * @param {number} k
 * @param {number} dt
 */
function placeFigure(peer, k, dt) {
  // sitting makes them shorter, and lifts them onto the seat
  peer.low += ((peer.seated ? 1 : 0) - peer.low) * k * 0.6;
  const tall = 1 - (1 - SITTING) * peer.low;
  peer.figure.scale.y = tall;
  peer.eyeGroup.scale.y = 1 / tall;
  peer.label.scale.y = 0.4 / tall;
  peer.label.position.y = CAPSULE_CENTER_Y + 0.1 / tall;
  const pose = shownPose(peer.track);
  if (pose) {
    const p = peer.on,
      { x: a, y: b, z: c } = pose,
      at = toSpace(p, a, b, c);
    peer.target = { x: a, y: b, z: c };
    peer.figure.quaternion.fromArray(both(p.q, pose.q));
    goal.copy(UP).applyQuaternion(peer.figure.quaternion);
    // put somewhere else: no turn to show
    if (peer.at.distanceTo(feet.fromArray(at)) > 50) peer.up.copy(goal);
    else follow(peer.up, goal, dt);
    peer.at.copy(feet);
    peer.figure.quaternion.premultiply(
      leaning.setFromUnitVectors(goal, peer.up),
    );
    off.copy(peer.up);
    off.multiplyScalar(CAPSULE_CENTER_Y * tall + peer.sit * peer.low);
    peer.figure.position.copy(feet).add(off);
    peer.eyeGroup.rotation.x = pose.pitch; // eyes only pitch
  }
  peer.shownZoom += (peer.zoom - peer.shownZoom) * k;
}

function squintEyes() {
  // each peer squints based on THEIR zoom state (sent from their client)
  for (const peer of peers.values()) {
    const zoom = peer.shownZoom;
    const s = zoom > 1 ? Math.max(0.4, 2.0 - zoom) : 1; // less squint (min 0.4)
    for (const eye of peer.eyes) eye.scale.set(1, s, 1);
  }
}

const WHITE = new THREE.Color(0xffffff);
const DEEP_RED = new THREE.Color(0x8a0808);
const FLASH = 0.5; // seconds
const easeOutExpo = (/** @type {number} */ t) =>
  t >= 1 ? 1 : 1 - 2 ** (-10 * t);

// a hit turns the figure deep red, fading back to white
/**
 * @param {any} id
 */
export function flashPeer(id) {
  const peer = peers.get(Number(id));
  if (peer) peer.hurt = FLASH;
}

/**
 * @param {Peer} peer
 * @param {number} dt
 */
function tint(peer, dt) {
  if (!peer.hurt || peer.hurt <= 0) return;
  peer.hurt = Math.max(0, peer.hurt - dt);
  const left = 1 - peer.hurt / FLASH; // 0 at the hit, 1 when over
  const k = left >= 1 ? 0 : 1 - easeOutExpo(left); // red, easing out
  peer.figure.material.color.lerpColors(WHITE, DEEP_RED, k);
}

/**
 * @param {number} dt
 */
export function movePeers(dt) {
  const k = 1 - Math.exp(-20 * dt);
  for (const peer of peers.values()) {
    tint(peer, dt);
    placeFigure(peer, k, dt);
  }
  squintEyes();
}

// the grass bends under every peer's feet too
export function updatePeerTrails() {
  for (const { grounded, target } of peers.values())
    if (grounded !== false) tread(target);
}
export const peerList = () => [...peers.values()];
