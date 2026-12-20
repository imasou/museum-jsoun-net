// @ts-check
// Other people: a plain figure with a name over it, matte white, with two black eyes.
import * as THREE from "three";
import { BODY_RADIUS, BODY_HEIGHT, EYE_HEIGHT } from "../core/config.js";
import { writeTrail } from "../grass/trail.js";
import { drawDevice } from "../ui/devices.js";

/** @typedef {import("../../../types/protocol").Device} Device */
/** @typedef {{ x: number, z: number }} Spot */
/**
 * @typedef {object} Peer
 * @property {number} id
 * @property {string} name
 * @property {Device} device
 * @property {THREE.Mesh<THREE.CapsuleGeometry, THREE.MeshLambertMaterial>} figure
 * @property {THREE.Group} eyeGroup
 * @property {THREE.Mesh[]} eyes
 * @property {THREE.Sprite} label
 * @property {THREE.Vector3} to where the figure is heading (capsule centre)
 * @property {{ x: number, y: number, z: number }} target their feet, as sent
 * @property {Spot | null} last their last trail point
 * @property {number} yaw
 * @property {number} pitch
 * @property {number} zoom
 * @property {{ yaw: number, pitch: number, zoom: number }} shown eased copies
 * @property {boolean} grounded
 * @property {number | null} [ping]
 * @property {number} [hurt] seconds of red flash left
 */
/** @type {Map<number, Peer>} */
const peers = new Map();
// match player capsule: radius 0.4, total height 2.1 -> cylinder length = 2.1 - 0.8 = 1.3
// center at feet + 1.05
const CAPSULE_RADIUS = BODY_RADIUS;
const CAPSULE_LENGTH = BODY_HEIGHT - 2 * BODY_RADIUS; // 1.3
const CAPSULE_CENTER_Y = BODY_HEIGHT / 2; // 1.05
const body = new THREE.CapsuleGeometry(CAPSULE_RADIUS, CAPSULE_LENGTH, 4, 12);
const skin = new THREE.MeshLambertMaterial({ color: 0xffffff }); // matte white
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
// eyeGroup sits at eye height relative to capsule center: EYE_HEIGHT - CAPSULE_CENTER_Y = 1.7 - 1.05 = 0.65
// forward is -Z (yaw=0 looks toward negative Z), so EYE_Z is negative
// eyes are elongated along Z (into the capsule) so they sit flush
const EYE_GROUP_Y = EYE_HEIGHT - CAPSULE_CENTER_Y, // 0.65 above capsule center
  EYE_X = 0.22,
  EYE_Z = -0.28, // slightly forward from center, inside capsule
  EYE_SIZE_Y = 0.14,
  EYE_SIZE_Z = 0.22; // elongated along Z (depth)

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
  pen.fillStyle = getComputedStyle(document.body).color || "#1d1d1b";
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
  const figure = new THREE.Mesh(body, skin.clone()); // own colour: it can flash
  figure.castShadow = true;
  figure.receiveShadow = true;
  // eyeGroup positioned at eye height relative to capsule center, so pitch rotates around eye level
  const eyeGroup = new THREE.Group();
  eyeGroup.position.y = EYE_GROUP_Y; // 0.65 - rotates around camera height (feet + 1.7)
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.BoxGeometry(EYE_SIZE_Y, EYE_SIZE_Y, EYE_SIZE_Z),
      eyeMat,
    );
    // eyes relative to eyeGroup (which is at eye height)
    eye.position.set(side * EYE_X, 0, EYE_Z);
    eyeGroup.add(eye);
    eyes.push(eye);
  }
  figure.add(eyeGroup);
  const nameLabel = label(name, device);
  figure.add(nameLabel);
  return { figure, eyeGroup, eyes, nameLabel };
}

function resolveTarget(/** @type {Peer} */ peer) {
  // server handles collision; just update visual target (capsule center)
  peer.to.set(peer.target.x, peer.target.y + CAPSULE_CENTER_Y, peer.target.z);
}

/**
 * @param {THREE.Scene} scene
 * @param {import("../../../types/protocol").Visible} peer
 */
export function addPeer(
  scene,
  { id, name, device, x, y, z, yaw, pitch, zoom, grounded, ping },
) {
  let peer = peers.get(id);
  if (!peer) {
    const made = makeFigure(name, device);
    made.figure.position.set(x, y + CAPSULE_CENTER_Y, z);
    made.figure.rotation.y = yaw;
    scene.add(made.figure);
    peer = {
      id,
      name,
      device,
      figure: made.figure,
      eyeGroup: made.eyeGroup,
      eyes: made.eyes,
      label: made.nameLabel,
      to: new THREE.Vector3(x, y + CAPSULE_CENTER_Y, z),
      target: { x, y, z },
      last: null,
      yaw,
      pitch: pitch ?? 0,
      zoom: zoom ?? 1,
      shown: { yaw, pitch: pitch ?? 0, zoom: zoom ?? 1 }, // eased copies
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
  peer.target.x = x;
  peer.target.y = y;
  peer.target.z = z;
  peer.yaw = yaw;
  peer.pitch = pitch ?? 0;
  peer.zoom = zoom ?? 1;
  resolveTarget(peer);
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

// Updates arrive at most 20 a second; the figure turns and squints toward them
// a little every frame instead of in steps. Yaw takes the short way round.
/**
 * @param {Peer} peer
 * @param {number} k
 */
function easeLook(peer, k) {
  const { shown } = peer;
  const turn = ((peer.yaw - shown.yaw + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  shown.yaw += turn * k;
  shown.pitch += (peer.pitch - shown.pitch) * k;
  shown.zoom += (peer.zoom - shown.zoom) * k;
}

function squintEyes() {
  // each peer squints based on THEIR zoom state (sent from their client)
  for (const peer of peers.values()) {
    const zoom = peer.shown.zoom;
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
  // faster interpolation for 20ms tick rate (50Hz)
  const k = 1 - Math.exp(-20 * dt);
  for (const { figure, to } of peers.values()) figure.position.lerp(to, k);
  for (const peer of peers.values()) {
    tint(peer, dt);
    easeLook(peer, k);
    peer.figure.rotation.y = peer.shown.yaw; // body only yaws
    peer.eyeGroup.rotation.x = peer.shown.pitch; // eyes only pitch
  }
  squintEyes();
}

// the grass trail of every peer: the same flattened path, on their own footsteps
export function updatePeerTrails(/** @type {number} */ dt) {
  for (const peer of peers.values()) {
    const on = peer.grounded !== false; // only the ground takes a footprint
    const b = { x: peer.target.x, z: peer.target.z };
    const a =
      peer.last && Math.hypot(peer.last.x - b.x, peer.last.z - b.z) < 5
        ? peer.last
        : b;
    writeTrail(dt, on, a, b);
    peer.last = b;
  }
}
export const peerList = () => [...peers.values()];
