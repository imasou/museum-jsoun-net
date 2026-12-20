// @ts-check
// Client-Side Prediction and Server Reconciliation
// - Client predicts movement locally, stores history by sequence number
// - Client sends inputs + sequence number to server (20Hz)
// - Server runs authoritative simulation, returns corrected state with sequence number
// - Client reconciles: if server state differs from prediction, correct and replay

import { player } from "../player/physics.js";
import { state } from "../core/state.js";
import { movePlayer } from "../loop/movement.js";

let sequence = 0;
const predictionHistory = new Map(); // seq -> { x, y, z, yaw, pitch, vx, vz, vy, stepOff, wasGrounded }
const MAX_HISTORY = 60; // ~1.2 seconds at 50Hz

// Snapshot current player state
function snapshotPlayer() {
  return {
    x: player.x,
    y: player.y,
    z: player.z,
    yaw: player.yaw,
    pitch: player.pitch,
    vx: player.vx,
    vz: player.vz,
    vy: player.vy,
    stepOff: state.stepOff,
    wasGrounded: state.wasGrounded,
  };
}

// The server only knows position and facing. Anything it leaves out
// (speed, step smoothing, ground contact) stays as the client has it.
/**
 * @param {Record<string, any>} snap
 */
function applyMotion(snap) {
  for (const key of /** @type {const} */ (["vx", "vz", "vy"]))
    if (Number.isFinite(snap[key])) player[key] = snap[key];
  if (Number.isFinite(snap.stepOff)) state.stepOff = snap.stepOff;
  if (typeof snap.wasGrounded === "boolean")
    state.wasGrounded = snap.wasGrounded;
}

// Restore player state
/**
 * @param {Record<string, any>} snap
 */
function restorePlayer(snap) {
  for (const key of /** @type {const} */ (["x", "y", "z", "yaw", "pitch"]))
    if (Number.isFinite(snap[key])) player[key] = snap[key];
  applyMotion(snap);
}

// Run one step of movement and remember where it ended.
/**
 * @param {{ forward: number; strafe: number; turn: number; tilt: number; }} input
 * @param {number} dt
 */
export function predict(input, dt) {
  const seq = ++sequence;
  movePlayer(input, dt);
  // the state after the step: it is what main.js sends with this number, so
  // the server's echo of it matches exactly unless the server really moved us
  predictionHistory.set(seq, snapshotPlayer());
  if (predictionHistory.size > MAX_HISTORY) {
    predictionHistory.delete(predictionHistory.keys().next().value);
  }
  return seq;
}

// Reconcile with the server: nudge toward its answer instead of snapping.
// Only a large gap (a teleport, a fall into the sea) is taken at once.
/**
 * @param {{ type?: "reconciled"; seq?: number; x: any; y: any; z: any; yaw?: number; pitch?: number; zoom?: number; }} serverState
 * @param {number} serverSeq
 */
export function reconcile(serverState, serverSeq) {
  const predicted = predictionHistory.get(serverSeq);
  for (const seq of predictionHistory.keys())
    if (seq <= serverSeq) predictionHistory.delete(seq);
  if (!predicted) return undefined; // an answer to a step we no longer hold
  const error = {
    x: serverState.x - predicted.x,
    y: serverState.y - predicted.y,
    z: serverState.z - predicted.z,
  };
  const gap = Math.hypot(error.x, error.z);
  if (gap < 0.02) return applyMotion(serverState);
  if (gap > 3) return restorePlayer(serverState);
  const k = 0.2; // a fifth of the error per reply: about a tenth of a second
  player.x += error.x * k;
  player.y += error.y * k;
  player.z += error.z * k;
  return undefined;
}

// Get current sequence number
export function getSequence() {
  return sequence;
}

// Get prediction history for debugging
export function getHistory() {
  return predictionHistory;
}
