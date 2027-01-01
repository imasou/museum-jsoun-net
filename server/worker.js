// @ts-check
// One shared palace: saved content, edits, and everyone's positions.
import { MODULES } from "../static/content.js";
import { asModules } from "../static/modules.js";
import {
  HOME,
  PLANETS,
  frameAt,
  surface,
  turnBack,
  turnBy,
} from "../static/js/core/planets.js";
import { CAT_PLANET } from "../static/js/core/cat-garden.js";
import { CatLink } from "./cat.js";
import { change, replace, text, versionOf } from "./content.js";

// Simple in-memory rate limiter (per Durable Object instance)
class RateLimiter {
  constructor() {
    this.requests = new Map(); // ip or socket -> { count, windowStart }
  }
  /** whether the limit is used up, without counting @param {string} ip */
  full(ip, maxRequests = 30, windowMs = 60000) {
    const entry = this.requests.get(ip);
    return Boolean(
      entry &&
        Date.now() - entry.windowStart <= windowMs &&
        entry.count >= maxRequests,
    );
  }
  /**
   * @param {string | WebSocket} ip
   */
  check(ip, maxRequests = 30, windowMs = 60000) {
    const now = Date.now();
    const entry = this.requests.get(ip);
    if (!entry || now - entry.windowStart > windowMs) {
      this.requests.set(ip, { count: 1, windowStart: now });
      return true;
    }
    if (entry.count >= maxRequests) return false;
    entry.count++;
    return true;
  }
  cleanup() {
    const now = Date.now();
    for (const [ip, entry] of this.requests) {
      if (now - entry.windowStart > 60000) this.requests.delete(ip);
    }
  }
}

/** @typedef {import("../types/protocol").Visible} Visible */
/** @typedef {import("../types/protocol").ClientMessage} ClientMessage */
/** @typedef {import("../types/protocol").ServerMessage} ServerMessage */
/**
 * What the server keeps for each connection: what others see, plus its own books.
 * @typedef {Visible & { sent: number, seen: number, named?: boolean, at?: number,
 *   vx?: number, vz?: number, lastSwing?: number,
 *   hurtUntil?: number, past?: Spot[], pushed?: number, fed?: number,
 *   met?: import("../types/protocol").CatNews | null }} Player
 *   pushed, fed: when they last did that to the cat; met: the cat they were told of
 * @typedef {{ at: number, x: number, y: number, z: number }} Spot
 */

// a house or a campus can share one address
const MAX_PER_IP = 10;
const MAX_JOINS = 30; // from one address, a minute
const MAX_PLAYERS = 32;
/** close code for a refused connection: the page shows the reason */
const REFUSED = 4001;
// a page sends about 25 messages a second at most; the rest is room for chat
const MAX_MESSAGES = 600; // from one connection
const MESSAGES_MS = 10000; // in this long
const MAX_WRONG_KEYS = 10; // from one address, a minute
/** @type {import("../types/protocol").Device[]} */
const DEVICES = ["phone", "tablet", "laptop", "desktop"];
const IDLE_MS = 120000; // silent this long: the page is frozen or gone
// Bodies are circles of this radius. Overlapping players push each other with
// a bounce (E) and a gentle spring; a right click is a blow.
const BODY = 0.4;
const BOUNCE = 0.3;
const SPRING = 6; // metres a second per metre of overlap
const MAX_PUSH = 6;

// Right click is a blow (no damage here, only the push). It follows Newton:
// - the weapon gives you an impulse away from the attacker and up, and your
//   speed changes by impulse / mass, on top of whatever speed you had
// - if the two of you were closing in on each other, your bodies trade that
//   momentum too, so a running blow carries further
// - every push has its equal and opposite: the attacker is thrown back by as
//   much, less what the grip of their shoes can take up while the blow lasts
// Reach is 3.2 m from the eye along where they look, and whoever was hit cannot
// be hit again for half a second.
const EYE = 1.7;
const BODY_HEIGHT = 1.85;
const HIT_REACH = 3.2; // to the capsule's surface
// the hit zone is a rounded capsule (radius BODY + HIT_MARGIN), not a box:
// 0.15 fatter than the body, so about 0.5 across at eye height, and nobody is hit
// by an empty corner
const HIT_MARGIN = 0.15;
const HURT_TIME = 500; // milliseconds
const MASS = 70; // kg, everyone
const BLOW_SIDE = 330; // N s: 4.7 m/s for one of us
const BLOW_UP = 460; // N s: 6.6 m/s, a metre high in this world's gravity
const BRACE = 1.5 * 22 * 0.08; // m/s: grip x gravity x how long a blow lasts
// Lag compensation: you aim at others where your screen shows them, which is
// where they were a little while ago (their trip here, your trip back, and the
// 100 ms your page draws them behind to keep them smooth). A swing is checked
// against where the target was over that stretch: your ping plus DRAWN_BEHIND
// plus SLACK, but never more than LOOK_BACK.
const DRAWN_BEHIND = 100;
const SLACK = 100;
const LOOK_BACK = 600;
const RELAY_GAP = 30; // ms: a player's moves are passed on at most this often

const HEX = /^[0-9a-f]{1,3000}$/;
const finite = (/** @type {unknown} */ n) => Number.isFinite(n);
const number = (/** @type {any} */ n, /** @type {number} */ fallback) =>
  finite(n) ? n : fallback;

// The ground curves, so everyone measures from their own way up. Client speeds
// are in that same frame.
/** `on`: whose axes the place is in @typedef {{ x: number, y: number, z: number, on?: number }} Point */
const upright = (/** @type {Point} */ { x, y, z, on }) =>
  frameAt(x, y, z, PLANETS[on ?? -1]).q;
/** a step from \`from\` to \`to\`, as someone standing at \`at\` sees it */
function step(
  /** @type {Point} */ at,
  /** @type {Point} */ from,
  /** @type {Point} */ to,
) {
  const [x, y, z] = turnBack(upright(at), [
    to.x - from.x,
    to.y - from.y,
    to.z - from.z,
  ]);
  return { x, y, z };
}

export class Palace {
  /**
   * @param {{ blockConcurrencyWhile: (fn: () => Promise<void>) => void, storage: { get: (key: string) => Promise<any>, put: (key: string, value: any) => Promise<void> } }} state
   * @param {any} env
   */
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.players = new Map(); // socket -> what other players may see
    this.ips = new Map(); // socket -> address, never sent to anyone
    this.ipCounts = new Map();
    this.touched = new Map(); // when each pair of players last pushed
    this.nextId = 1;
    this.timeShift = 0; // seconds: a time command moves the shared clock
    this.rateLimiter = new RateLimiter();
    this.messages = new RateLimiter(); // by socket
    this.wrongKeys = new RateLimiter(); // by address
    this.publicKeys = new Map(); // player id -> hex public key
    this.cat = new CatLink(env, this.players, (socket, data) =>
      this.post(socket, data),
    );
    state.blockConcurrencyWhile(async () => {
      this.timeShift = (await state.storage.get("timeShift")) ?? 0;
    });
  }

  // the saved palace; one saved before modules (under "rooms", kept as it was)
  // reads as one module per old room
  async rooms() {
    const storage = this.state.storage;
    const saved =
      (await storage.get("modules")) ?? asModules(await storage.get("rooms"));
    return saved ?? structuredClone(MODULES);
  }

  async palace() {
    const rooms = await this.rooms();
    const headers = { "Palace-Version": versionOf(rooms) };
    return Response.json(rooms, { headers });
  }

  now() {
    return Date.now() + this.timeShift * 1000;
  }

  // why this address may not join, or null if it may
  /**
   * @param {Request} request
   */
  refuse(request) {
    if (this.players.size >= MAX_PLAYERS) return "the palace is full";
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (ip === "unknown") return null; // local development
    if (!this.rateLimiter.check(ip, MAX_JOINS, 60000))
      return "too many joins from this network, wait a minute";
    if ((this.ipCounts.get(ip) ?? 0) >= MAX_PER_IP)
      return "too many players on this network";
    return null;
  }

  /**
   * @param {Request} request
   */
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/api/palace")
      return request.method === "PUT" ? this.put(request) : this.palace();
    if (request.headers.get("Upgrade") !== "websocket")
      return new Response("unavailable", { status: 426 });
    const why = this.refuse(request);
    const [client, socket] = Object.values(new WebSocketPair());
    socket.accept();
    // a browser is not told why an upgrade failed, but it can read a close
    if (why) socket.close(REFUSED, why);
    else this.join(socket, request);
    return new Response(null, { status: 101, webSocket: client });
  }

  // a dead connection is dropped, and must not stop anything else
  /** @param {WebSocket} socket @param {string | ArrayBuffer} data */
  post(socket, data) {
    try {
      socket.send(data);
    } catch (e) {
      this.drop(socket);
    }
  }

  /**
   * @param {ServerMessage} message
   * @param {WebSocket} [except] the sender, who already knows
   */
  send(message, except) {
    const data = JSON.stringify(message);
    for (const socket of this.players.keys()) {
      if (socket !== except) this.post(socket, data);
    }
  }

  /**
   * @param {WebSocket} socket
   * @param {Request} request
   */
  join(socket, request) {
    this.rateLimiter.cleanup();
    this.wrongKeys.cleanup();
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    this.ips.set(socket, ip);
    this.ipCounts.set(ip, (this.ipCounts.get(ip) ?? 0) + 1);
    /** @type {Player} */
    const player = {
      id: this.nextId++,
      name: "guest",
      device: "desktop",
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      zoom: 1,
      sit: 0,
      on: 0,
      grounded: true,
      ping: null,
      sent: 0,
      seen: Date.now(),
    };
    const angle = Math.random() * Math.PI * 2; // spread the spawns out
    const radius = 1 + Math.random() * 2;
    [player.x, player.y, player.z] = surface(
      ...[HOME, Math.sin(angle) * radius, 44 + Math.cos(angle) * radius],
    );
    const others = [...this.players.values()]
      .filter((p) => p.named)
      .map((p) => ({
        ...this.visible(p),
        publicKey: this.publicKeys.get(p.id),
      }));
    this.players.set(socket, player);
    const you = this.visible(player);
    const now = this.now();
    this.post(socket, JSON.stringify({ type: "welcome", now, you, others }));
    socket.addEventListener("message", (/** @type {{ data: unknown; }} */ e) =>
      this.receive(socket, e.data),
    );
    socket.addEventListener("close", () => this.drop(socket));
    socket.addEventListener("error", () => this.drop(socket));
  }

  // what other players are allowed to know about someone
  /** @param {Player} player @returns {Visible} */
  visible(player) {
    const { id, name, device, x, y, z, yaw, pitch, zoom, sit, on } = player;
    const { grounded, ping, tilt } = player;
    return {
      id,
      name,
      device,
      x,
      y,
      z,
      yaw,
      pitch,
      zoom,
      sit,
      on,
      grounded,
      tilt,
      ping,
    };
  }

  /**
   * @param {WebSocket} socket
   */
  drop(socket) {
    const player = this.players.get(socket);
    if (!player) return; // already gone: close and error both land here
    const ip = this.ips.get(socket);
    this.ipCounts.set(ip, Math.max(0, (this.ipCounts.get(ip) ?? 1) - 1));
    this.ips.delete(socket);
    this.messages.requests.delete(socket);
    this.publicKeys.delete(player.id);
    this.players.delete(socket);
    for (const key of [...this.touched.keys()])
      if (key.split("-").includes(String(player.id))) this.touched.delete(key);
    if (player.named)
      this.send({ type: "leave", id: player.id, name: player.name });
  }

  // phone, tablet, laptop or desktop: shown as an icon by the name
  /**
   * @param {Player} player
   * @param {unknown} device
   */
  setDevice(player, device) {
    player.device = DEVICES.find((kind) => kind === device) ?? "desktop";
  }

  // the first name makes someone visible: only then do the others hear of them
  /**
   * @param {WebSocket} socket
   * @param {Player} player
   * @param {any} name
   * @param {unknown} [device]
   */
  rename(socket, player, name, device) {
    player.name = text(name, 20).trim() || "guest";
    if (device !== undefined || !player.device) this.setDevice(player, device);
    if (player.named) return;
    player.named = true;
    this.send({ type: "join", id: player.id, name: player.name }, socket);
    this.send({ type: "move", ...this.visible(player) }, socket);
  }

  /**
   * @param {WebSocket} socket
   * @param {Player} player
   * @param {Record<string, any>} message
   */
  move(socket, player, message) {
    const { x, y, z, yaw, pitch, zoom } = message;
    if (![x, y, z, yaw].every(finite)) return;
    if ([x, y, z].some((v) => Math.abs(v) > 1000)) return;
    const on = number(message.on, 0);
    // gone over to another planet: the old places are in that one's axes
    if (on !== player.on)
      Object.assign(player, { at: undefined, past: [], met: undefined, on });
    this.track(player, x, y, z);
    this.remember(player, x, y, z);
    Object.assign(player, { x, y, z, yaw });
    player.grounded = message.grounded !== false;
    player.pitch = number(pitch, 0);
    player.zoom = number(zoom, 1);
    player.sit = Math.max(0, Math.min(1, number(message.sit, 0)));
    const { tilt } = message;
    const turns =
      Array.isArray(tilt) && tilt.length === 4 && tilt.every(finite);
    player.tilt = turns ? tilt : undefined;
    // Position is the client's; the server decides who pushes whom (collide).
    this.collide(socket, player);
    if (player.named && on === CAT_PLANET) this.cat.wake();
    const now = Date.now();
    if (!player.named || now - player.sent < RELAY_GAP) return;
    player.sent = now;
    const t = finite(message.t) ? message.t : undefined; // their clock, passed on
    this.send({ type: "move", ...this.visible(player), t }, socket);
  }

  // answers a ping at once; the client times the round trip and reports the
  // last one it measured, which is shown to everyone in the tab list
  /**
   * @param {WebSocket} socket
   * @param {Player} player
   * @param {Record<string, any>} message
   */
  ping(socket, player, message) {
    const ms = Number(message.ms);
    player.ping = finite(ms) && ms >= 0 && ms < 10000 ? Math.round(ms) : null;
    this.post(
      socket,
      JSON.stringify({ type: "pong", t: number(message.t, 0) }),
    );
  }

  /**
   * @param {WebSocket} socket
   * @param {Player} player
   * @param {Record<string, any>} message
   */
  async setTime(socket, player, message) {
    const sec = Number(message.sec);
    if (!finite(sec)) return;
    const why = this.keyProblem(message.key, this.ips.get(socket));
    if (why) return this.refused(socket, why);
    this.timeShift = sec - Date.now() / 1000;
    await this.state.storage.put("timeShift", this.timeShift);
    this.send({ type: "time", now: this.now(), by: player.name });
  }

  /**
   * @param {WebSocket} socket
   * @param {Player} player
   * @param {Record<string, any>} message
   */
  relayKey(socket, player, message) {
    if (typeof message.key !== "string" || !HEX.test(message.key)) return;
    this.publicKeys.set(player.id, message.key);
    this.send({ type: "e2e_key", from: player.id, key: message.key }, socket);
  }

  /**
   * @param {WebSocket} socket
   * @param {Player} player
   * @param {Record<string, any>} message
   */
  relayChat(socket, player, message) {
    const { to, ciphertext, iv } = message;
    if (!HEX.test(ciphertext) || !HEX.test(iv) || !finite(to)) return;
    const reply = JSON.stringify({
      type: "e2e_chat",
      from: player.id,
      ciphertext,
      iv,
    });
    for (const [other, p] of this.players)
      if (p.id === to && other !== socket) this.post(other, reply);
  }

  /** @param {WebSocket} socket @param {unknown} data */
  async receive(socket, data) {
    const player = this.players.get(socket);
    if (!player) return; // a message that arrives after the connection closed
    if (!this.messages.check(socket, MAX_MESSAGES, MESSAGES_MS)) {
      socket.close(1008, "too many messages");
      return this.drop(socket);
    }
    player.seen = Date.now();
    this.sweep();
    // untrusted: it has the shape of a ClientMessage only if the sender is honest
    /** @type {Record<string, any>} */
    let message;
    try {
      message = JSON.parse(String(data).slice(0, 8000));
    } catch (e) {
      return;
    }
    if (!message || typeof message !== "object") return;
    /** @type {Record<string, (() => unknown) | undefined>} */
    const handlers = {
      name: () => this.rename(socket, player, message.name, message.device),
      device: () => this.setDevice(player, message.device),
      move: () => this.move(socket, player, message),
      time: () => this.setTime(socket, player, message),
      e2e_key: () => this.relayKey(socket, player, message),
      e2e_chat: () => this.relayChat(socket, player, message),
      hit: () => this.hit(socket, player, message),
      feed: () => this.cat.feed(player, number(message.yaw, player.yaw)),
      ping: () => this.ping(socket, player, message),
      edit: () => this.save(socket, message),
      place: () => this.save(socket, message),
      room: () => this.save(socket, message),
    };
    await handlers[message.type]?.();
  }

  // drops players who have said nothing for a long time (a frozen page that
  // never closed its connection); checked at most every 5 seconds
  sweep() {
    const now = Date.now();
    if (now - (this.swept ?? 0) < 5000) return;
    this.swept = now;
    const gone = [...this.players].filter(([, p]) => now - p.seen > IDLE_MS);
    for (const [socket] of gone) {
      try {
        socket.close(1001, "idle");
      } catch (e) {
        // already closed
      }
      this.drop(socket);
    }
  }

  // speed from the last two positions, smoothed
  /**
   * @param {Player} player
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  track(player, x, y, z) {
    const now = Date.now();
    const dt = Math.min(
      0.25,
      Math.max(0.01, (now - (player.at ?? now)) / 1000),
    );
    const had = player.at !== undefined;
    player.at = now;
    const moved = step(player, player, { x, y, z });
    player.vx = ((player.vx ?? 0) + (had ? moved.x / dt : 0)) / 2;
    player.vz = ((player.vz ?? 0) + (had ? moved.z / dt : 0)) / 2;
  }

  // where this player has been lately, for checking swings at them
  /**
   * @param {Player} player
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  remember(player, x, y, z) {
    const at = Date.now();
    const past = (player.past ??= []);
    past.push({ at, x, y, z });
    while (past.length > 1 && past[0].at < at - LOOK_BACK) past.shift();
  }

  // tell one player to add speed; their own physics does the rest
  /**
   * @param {WebSocket} socket
   * @param {number} vx
   * @param {number} vz
   */
  push(socket, vx, vz, vy = 0) {
    const cap = (/** @type {number} */ v) => Math.max(-12, Math.min(12, v));
    const message = { type: "push", vx: cap(vx), vz: cap(vz), vy };
    this.post(socket, JSON.stringify(message));
  }

  // Overlapping players trade momentum and are eased apart, with no walls
  // and no snapping: each gets an impulse and moves by its own physics.
  /**
   * @param {WebSocket} socket
   * @param {Player} a
   */
  collide(socket, a) {
    const now = Date.now();
    for (const [other, b] of this.players) {
      if (other === socket || !b.named || !a.named || a.on !== b.on) continue;
      const apart = step(a, b, a); // from them to you
      const d = Math.hypot(apart.x, apart.z);
      if (d >= BODY * 2 || Math.abs(apart.y) > 1.5) continue;
      const key = [a.id, b.id].sort().join("-");
      if (now - (this.touched.get(key) ?? 0) < 60) continue;
      this.touched.set(key, now);
      const nx = d > 1e-6 ? apart.x / d : 1;
      const nz = d > 1e-6 ? apart.z / d : 0;
      const theirs = this.speedSeenBy(a, b);
      const closing = Math.max(
        0,
        -(((a.vx ?? 0) - theirs.x) * nx + ((a.vz ?? 0) - theirs.z) * nz),
      );
      const j = (closing * (1 + BOUNCE)) / 2 + ((BODY * 2 - d) * SPRING) / 2;
      const push = Math.min(MAX_PUSH, j);
      this.push(socket, nx * push, nz * push);
      const away = turnBack(
        upright(b),
        turnBy(upright(a), [-nx * push, 0, -nz * push]),
      );
      this.push(other, away[0], away[2]);
    }
  }
  /** how fast b moves, measured the way a stands @param {Player} a @param {Player} b */
  speedSeenBy(a, b) {
    const way = turnBy(upright(b), [b.vx ?? 0, 0, b.vz ?? 0]);
    const [x, , z] = turnBack(upright(a), way);
    return { x, z };
  }

  // how far along the ray a capsule (segment y0..y1 above (x, z), radius r) is
  // hit, or null if it is missed: the side tube and both rounded ends
  /**
   * @param {{ x: any; y: any; z: any; }} o
   * @param {{ x: any; y: any; z: any; }} d
   * @param {{ x: number; z: number; }} at
   * @param {number} y0
   * @param {number} y1
   * @param {number} r
   */
  rayCapsule(o, d, at, y0, y1, r) {
    const ox = o.x - at.x;
    const oz = o.z - at.z;
    /**
     * @type {number | null}
     */
    let best = null;
    const keep = (/** @type {number} */ t) => {
      if (t >= 0 && (best === null || t < best)) best = t;
    };
    const flat = d.x * d.x + d.z * d.z;
    if (flat > 1e-9) {
      const bq = ox * d.x + oz * d.z;
      const disc = bq * bq - flat * (ox * ox + oz * oz - r * r);
      if (disc >= 0) {
        const t = (-bq - Math.sqrt(disc)) / flat;
        const y = o.y + t * d.y;
        if (y >= y0 && y <= y1) keep(t);
      }
    }
    for (const cy of [y0, y1]) {
      const oy = o.y - cy;
      const bq = ox * d.x + oy * d.y + oz * d.z;
      const c = ox * ox + oy * oy + oz * oz - r * r;
      const disc = bq * bq - c;
      if (disc < 0) continue;
      const t = -bq - Math.sqrt(disc);
      if (t < 0 && c > 0) continue; // the ball is behind the eye
      const y = o.y + Math.max(t, 0) * d.y;
      if ((cy === y0 && y <= y0) || (cy === y1 && y >= y1) || c < 0)
        keep(Math.max(t, 0));
    }
    return best;
  }

  // How far along the look ray `b` is hit, at any of the spots they were in
  // over the last `back` ms (and where they are now), or null if never. The
  // ray is measured from the feet of a, the way they stand.
  /**
   * @param {Player} a
   * @param {{ x: number, y: number, z: number }} eye
   * @param {{ x: number, y: number, z: number }} dir
   * @param {Player} b
   * @param {number} back
   */
  hitAlong(a, eye, dir, b, back) {
    const since = Date.now() - back;
    const spots = (b.past ?? []).filter((s) => s.at >= since);
    const r = BODY + HIT_MARGIN;
    let best = null;
    for (const spot of [...spots, b]) {
      const s = step(a, a, spot);
      const t = this.rayCapsule(
        eye,
        dir,
        s,
        s.y + BODY,
        s.y + BODY_HEIGHT - BODY,
        r,
      );
      if (t !== null && (best === null || t < best)) best = t;
    }
    return best;
  }

  // the closest player the attacker's look ray hits within reach, where the
  // attacker saw them (see LOOK_BACK)
  /**
   * @param {WebSocket} socket
   * @param {Player} a
   * @param {Record<string, any>} message the swing, with where they looked
   */
  target(socket, a, message) {
    const yaw = number(message.yaw, a.yaw);
    const pitch = number(message.pitch, a.pitch);
    const eye = { x: 0, y: EYE, z: 0 };
    const dir = {
      x: -Math.sin(yaw) * Math.cos(pitch),
      y: Math.sin(pitch),
      z: -Math.cos(yaw) * Math.cos(pitch),
    };
    const back = Math.min(LOOK_BACK, (a.ping ?? 0) + DRAWN_BEHIND + SLACK);
    let best = null;
    for (const [other, b] of this.players) {
      if (other === socket || !b.named || a.on !== b.on) continue;
      const t = this.hitAlong(a, eye, dir, b, back);
      if (t !== null && t <= HIT_REACH && (!best || t < best.t))
        best = { other, b, t };
    }
    return best;
  }

  /** a blow from a to b (see the notes at the top)
   * @param {WebSocket} socket @param {Player} a @param {WebSocket} other @param {Player} b */
  strike(socket, a, other, b) {
    const { x: dx, z: dz } = step(a, a, b),
      d = Math.hypot(dx, dz) || 1,
      [nx, nz] = [dx / d, dz / d],
      theirs = this.speedSeenBy(a, b);
    const closing = Math.max(
      0,
      ((a.vx ?? 0) - theirs.x) * nx + ((a.vz ?? 0) - theirs.z) * nz,
    );
    const side = BLOW_SIDE / MASS + (closing * (1 + BOUNCE)) / 2,
      up = BLOW_UP / MASS;
    const [x, , z] = turnBack(
      upright(b),
      turnBy(upright(a), [nx * side, 0, nz * side]),
    );
    this.push(other, x, z, up);
    const back = a.grounded ? Math.max(0, side - BRACE) : side;
    this.push(socket, -nx * back, -nz * back, a.grounded ? 0 : -up);
  }

  // right click
  /**
   * @param {WebSocket} socket
   * @param {Player} a
   * @param {Record<string, any>} message
   */
  hit(socket, a, message) {
    const now = Date.now();
    if (!a.named || now - (a.lastSwing ?? 0) < 50) return; // one tick of spam guard
    a.lastSwing = now;
    const best = this.target(socket, a, message);
    if (!best) return this.cat.push(a, number(message.yaw, a.yaw));
    if (now < (best.b.hurtUntil ?? 0)) return; // still protected
    best.b.hurtUntil = now + HURT_TIME;
    this.strike(socket, a, best.other, best.b);
    this.send({ type: "hurt", id: best.b.id }); // everyone sees the red flash
  }

  // Why this key may not edit, or null if it may. After too many wrong keys
  // the right one waits too, so guessing tells nothing.
  /**
   * @param {unknown} key
   * @param {string} ip
   */
  keyProblem(key, ip) {
    const wanted = String(this.env.EDIT_KEY ?? "").trim();
    if (!wanted)
      return "the server has no EDIT_KEY (add it as a runtime secret)";
    if (this.wrongKeys.full(ip, MAX_WRONG_KEYS))
      return "too many wrong keys, wait a minute";
    if (typeof key === "string" && key.trim() === wanted) return null;
    this.wrongKeys.check(ip, MAX_WRONG_KEYS);
    return "wrong key";
  }

  /**
   * @param {WebSocket} socket
   * @param {string} why
   */
  refused(socket, why) {
    this.post(socket, JSON.stringify({ type: "refused", why }));
  }

  /**
   * @param {import("../static/modules.js").Module[]} modules
   * @param {number} [by] the player who saved, if it was one
   */
  async store(modules, by) {
    await this.state.storage.put("modules", modules);
    this.send({ type: "changed", by });
  }

  /**
   * @param {WebSocket} socket
   * @param {Record<string, any>} message
   */
  async save(socket, message) {
    const why = this.keyProblem(message.key, this.ips.get(socket));
    if (why) return this.refused(socket, why);
    const now = await this.rooms();
    if (message.version !== versionOf(now))
      return this.refused(socket, "the palace has changed, reload the page");
    const rooms = change(now, message);
    if (rooms) await this.store(rooms, this.players.get(socket)?.id);
    else this.refused(socket, "a limit was reached, or a name is missing");
  }

  /**
   * @param {Request} request
   */
  async put(request) {
    const body = await request.text();
    if (body.length > 1000000) return new Response("too big", { status: 413 });
    let message;
    try {
      message = JSON.parse(body);
    } catch (e) {
      return new Response("not JSON", { status: 400 });
    }
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const why = this.keyProblem(message?.key, ip);
    if (why) return new Response(why, { status: 403 });
    const now = await this.rooms();
    if (message.version !== versionOf(now))
      return new Response(
        "not saved: the palace has changed since you opened this page. Copy your changes (edit as text), then reload",
        { status: 409 },
      );
    const rooms = replace(now, message.modules);
    if (!rooms) return new Response("nothing to save", { status: 400 });
    await this.store(rooms);
    const headers = { "Palace-Version": versionOf(rooms) };
    return new Response("saved", { headers });
  }
}

export default {
  /**
   * @param {Request} request
   * @param {{ PALACE: any, ASSETS: any }} env
   */
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/palace" || path === "/api/live")
      return env.PALACE.get(env.PALACE.idFromName("main")).fetch(request);
    return env.ASSETS.fetch(request);
  },
};
