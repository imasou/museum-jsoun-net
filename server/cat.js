// @ts-check
// The cat lives in a Worker of its own. This is the one connection to it: it tells
// the cat who is near, passes on food and pushes, and sends everyone on its planet
// what the cat answers. Without the cat the palace carries on as it is.
import { CAT_GARDEN, CAT_PLANET } from "../static/js/core/cat-garden.js";
import {
  FEED_GAP,
  mealSpot,
  onPlan,
  outOfDoors,
  pushWay,
} from "../static/js/core/cat-plan.js";
import { PLANETS, frameAt } from "../static/js/core/planets.js";

/** @typedef {import("./worker.js").Player} Player */
/** @typedef {import("../types/protocol").CatNews} CatNews */
/** @typedef {import("../static/js/core/planets.js").Vec} Vec */

const TICK = 150, // ms: how often the cat hears who is where, while they move
  REST = 2000, // and while nobody does: it stops if it hears nothing for 10 s
  LINGER = 20000, // it stays awake so long after the last one left its planet
  DEAF = 30000, // silent for so long, the connection is dead
  STEADY = 60000, // a connection that lasted so long was a good one
  PUSH_GAP = 1000,
  RUN = 6.5, // m/s, as fast as anyone runs
  GENTLE = 0.25, // the push of someone who stands still, of at most 1
  WIDE = 7 * 4, // bytes for the pose of one segment
  AGE = 8; // and for the age in front of them

const round = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;
const BOWL = 0xb8b0a0; // the cat sees the water by it
const KERB_HIGH = 0.5; // m: told its real height, the cat trips over the kerb

/** the garden in the cat's words. It knows its way only as long as this stays the
 * same to the last digit, hence the rounding. */
export function gardenForCat() {
  const { things, food, water, spawn, outline } = CAT_GARDEN,
    xs = outline.map(([x]) => x),
    zs = outline.map(([, z]) => z);
  const thing = (
    /** @type {import("../static/js/core/cat-garden.js").Thing} */ o,
    /** @type {number} */ i,
  ) => {
    const [a, size, c] = o.size,
      b = o.name === "kerb" ? KERB_HIGH : size,
      high = o.shape === "sphere" ? 2 * a : b;
    return {
      id: `${o.name} ${i}`,
      shape: {
        box: { kind: "box", width: a, depth: c, height: b },
        cylinder: { kind: "cylinder", radius: a, height: b },
        sphere: { kind: "sphere", radius: a },
      }[o.shape],
      ...{ x: o.x, z: o.z, yaw: o.turn, base: Math.max(0, o.y - high / 2) },
      colour: [16, 8, 0].map((by) => ((o.color >> by) & 255) / 255),
      landmark: o.landmark,
    };
  };
  const bowl = (
    /** @type {{ x: number, z: number, r: number, high: number }} */ o,
    /** @type {number} */ i,
  ) => ({
    ...thing(
      {
        ...{ name: "bowl", shape: "cylinder", x: o.x, y: o.high / 2, z: o.z },
        ...{ size: [o.r, o.high], turn: 0, color: BOWL, landmark: false },
      },
      i,
    ),
    solid: false,
  });
  const garden = {
    bounds: {
      ...{ minX: Math.min(...xs) - 0.5, maxX: Math.max(...xs) + 0.5 },
      ...{ minZ: Math.min(...zs) - 0.5, maxZ: Math.max(...zs) + 0.5 },
    },
    things: [...things.map(thing), ...water.map(bowl)],
    food: food.map(({ x, z, r }) => ({ x, z, r })),
    water: water.map(({ x, z, r }) => ({ x, z, r })),
    // unturned, the cat looks along x, and things in the palace along z
    spawn: { x: spawn.x, z: spawn.z, yaw: spawn.turn - Math.PI / 2 },
  };
  return JSON.parse(
    JSON.stringify(garden, (_, v) => (typeof v === "number" ? round(v) : v)),
  );
}
const GARDEN = gardenForCat();

const place = (/** @type {Player} */ p) => /** @type {Vec} */ ([p.x, p.y, p.z]);
const upright = (/** @type {Player} */ p) =>
  frameAt(p.x, p.y, p.z, PLANETS[CAT_PLANET]).q;

export class CatLink {
  /**
   * @param {any} env
   * @param {Map<WebSocket, Player>} players
   * @param {(socket: WebSocket, data: string | ArrayBuffer) => void} post
   */
  constructor(env, players, post) {
    this.env = env;
    this.players = players;
    this.post = post;
    /** @type {WebSocket | null} */
    this.socket = null;
    /** which try to connect this is: what comes of an older one is ignored */
    this.attempt = 0;
    this.fails = 0;
    this.retryAt = 0;
    this.heardAt = 0;
    this.openedAt = 0;
    this.lastGuest = 0;
    this.toldAt = 0;
    this.told = "";
    /** @type {CatNews | null} what someone who arrives has to hear first */
    this.news = null;
    /** @type {[number, number] | null} */
    this.at = null;
    /** @type {ReturnType<typeof setInterval> | undefined} */
    this.timer = undefined;
  }

  guests() {
    return [...this.players].filter(([, p]) => p.named && p.on === CAT_PLANET);
  }

  /** someone is on the cat's planet */
  wake() {
    if (this.timer !== undefined || !this.env.CAT?.get || !this.env.CAT_NAME)
      return;
    this.lastGuest = Date.now();
    this.timer = setInterval(() => this.tick(), TICK);
    this.tick();
  }

  sleep() {
    clearInterval(this.timer);
    this.timer = undefined;
    this.hangUp();
  }

  tick() {
    const now = Date.now();
    if (this.guests().length) this.lastGuest = now;
    else if (now - this.lastGuest > LINGER) return this.sleep();
    if (this.openedAt && now - this.heardAt > DEAF) this.lose();
    if (this.openedAt) this.tell(now);
    else if (now >= this.retryAt) this.connect(now);
  }

  async connect(/** @type {number} */ now) {
    const attempt = ++this.attempt;
    this.openedAt = this.heardAt = now;
    try {
      const cat = this.env.CAT.get(this.env.CAT.idFromName(this.env.CAT_NAME));
      const { webSocket } = await cat.fetch("https://cat/", {
        headers: { Upgrade: "websocket" },
      });
      if (!webSocket) throw new Error("no connection");
      webSocket.binaryType = "arraybuffer"; // the default here is a Blob
      webSocket.accept();
      if (attempt !== this.attempt) return webSocket.close(1000, "too late");
      const current = () => this.socket === webSocket;
      webSocket.addEventListener("message", (/** @type {any} */ e) => {
        if (current()) this.hear(e.data);
      });
      for (const end of ["close", "error"])
        webSocket.addEventListener(end, () => current() && this.lose());
      this.socket = webSocket;
      this.say({ type: "hello", protocol: 1, garden: GARDEN });
    } catch (e) {
      console.warn("[cat]", e);
      if (attempt === this.attempt) this.lose();
    }
  }

  hangUp() {
    const { socket } = this;
    this.attempt++;
    this.socket = this.news = this.at = null;
    this.openedAt = 0;
    this.told = "";
    try {
      socket?.close(1000, "nobody there");
    } catch (e) {
      // already closed
    }
  }

  /** the connection ended: try again, each time a little later */
  lose() {
    const now = Date.now();
    if (this.news && now - this.openedAt > STEADY) this.fails = 0;
    this.hangUp();
    this.retryAt = now + Math.min(60000, 2000 * 2 ** this.fails++);
  }

  say(/** @type {object} */ message) {
    try {
      this.socket?.send(JSON.stringify(message));
    } catch (e) {
      this.lose();
    }
  }

  tell(/** @type {number} */ now, rest = REST) {
    const list = this.guests()
      .filter(([, p]) => outOfDoors(place(p)))
      .map(([, p]) => {
        const [x, z] = onPlan(place(p));
        return { id: String(p.id), x: round(x), z: round(z) };
      });
    const told = JSON.stringify(list);
    if (told === this.told && now - this.toldAt < rest) return;
    this.told = told;
    this.toldAt = now;
    this.say({ type: "visitors", list });
  }

  hear(/** @type {string | ArrayBuffer} */ data) {
    this.heardAt = Date.now();
    if (typeof data !== "string") return this.pose(data);
    const message = JSON.parse(data);
    if (message.type === "ready") {
      const { segments } = message;
      this.news = { type: "cat", segments, doing: "awake", food: [] };
      this.tell(Date.now(), 0); // it heard nothing before it was ready
    } else if (message.type === "error") {
      console.warn("[cat]", message.message);
      this.lose(); // the connection may stay open, but without a cat
    } else if (this.news && message.type === "state")
      this.spread({ type: "cat", doing: message.doing });
    else if (this.news && message.type === "food")
      this.spread({ type: "cat", food: message.list });
  }

  spread(/** @type {CatNews} */ change) {
    Object.assign(this.news ?? {}, change);
    const data = JSON.stringify(change);
    for (const [socket, p] of this.guests())
      if (p.met === this.news) this.post(socket, data);
  }

  pose(/** @type {ArrayBuffer} */ data) {
    if (!this.news || data.byteLength < AGE + WIDE) return;
    const view = new DataView(data),
      n = Math.floor((data.byteLength - AGE) / WIDE);
    let [x, z] = [0, 0];
    for (let i = 0; i < n; i++) {
      x += view.getFloat32(AGE + i * WIDE, true) / n;
      z += view.getFloat32(AGE + i * WIDE + 8, true) / n;
    }
    this.at = [x, z];
    for (const [socket, p] of this.guests()) {
      if (p.met !== this.news) this.post(socket, JSON.stringify(this.news));
      p.met = this.news;
      this.post(socket, data);
    }
  }

  /** a blow that met nobody: if the cat is in front, it is a push, and a harder
   * one the faster you run into it @param {Player} p @param {number} yaw */
  push(p, yaw) {
    const now = Date.now();
    if (!this.at || p.on !== CAT_PLANET || now - (p.pushed ?? 0) < PUSH_GAP)
      return;
    const way = pushWay(place(p), upright(p), yaw, this.at);
    if (!way) return;
    p.pushed = now;
    const ahead = -(p.vx ?? 0) * Math.sin(yaw) - (p.vz ?? 0) * Math.cos(yaw),
      run = Math.max(0, Math.min(1, ahead / RUN));
    this.tell(now, 0);
    this.say({
      ...{ type: "push", id: String(p.id), dx: way[0], dz: way[1] },
      strength: GENTLE + (1 - GENTLE) * run,
    });
  }

  /** @param {Player} p @param {number} yaw */
  feed(p, yaw) {
    const now = Date.now();
    if (!this.news || p.on !== CAT_PLANET || now - (p.fed ?? 0) < FEED_GAP)
      return;
    const spot = mealSpot(place(p), upright(p), yaw);
    if (!spot) return;
    p.fed = now;
    this.tell(now, 0);
    this.say({ type: "feed", id: String(p.id), x: spot[0], z: spot[1] });
  }
}
