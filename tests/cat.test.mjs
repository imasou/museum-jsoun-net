// The palace's side of the cat: the link to its Worker, the plan, and playback.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { CatLink, gardenForCat } from "../server/cat.js";
import { CAT_GARDEN, CAT_PLANET } from "../static/js/core/cat-garden.js";
import { mealSpot, onPlan, pushWay } from "../static/js/core/cat-plan.js";
import { PLANETS, frameAt, surface } from "../static/js/core/planets.js";
import { addFrame, newPlayback, playOn } from "../static/js/net/playback.js";

const planet = PLANETS[CAT_PLANET],
  { spawn } = CAT_GARDEN;
const at = (x, z) => surface(planet, x, z);
const q = (place) => frameAt(...place, planet).q;

/** a cat that only notes what it hears */
function fakeCat() {
  const sockets = [];
  const fetch = async () => {
    const on = {},
      heard = [];
    const socket = {
      ...{ on, heard, closed: false },
      accept() {},
      addEventListener: (type, hear) => (on[type] = hear),
      send: (text) => heard.push(JSON.parse(text)),
      close: () => (socket.closed = true),
      tell: (data) => on.message({ data }),
    };
    sockets.push(socket);
    return { webSocket: socket };
  };
  const CAT = { idFromName: (name) => name, get: () => ({ fetch }) };
  return { sockets, env: { CAT, CAT_NAME: "test" } };
}
function setUp(env, count = 1) {
  const sent = [],
    players = new Map();
  for (let id = 1; id <= count; id++) {
    const [x, y, z] = at(spawn.x + id, spawn.z + 1.5);
    players.set(`socket ${id}`, {
      ...{ id, x, y, z, yaw: 0, on: CAT_PLANET, named: true },
    });
  }
  const link = new CatLink(env, players, (to, data) => sent.push([to, data]));
  return { link, players, sent };
}
const ready = { type: "ready", protocol: 1, ageS: 1, segments: [{}] };
const frame = (age, x, z, qy = 0, qw = 1) => {
  const data = new ArrayBuffer(8 + 28);
  new DataView(data).setFloat64(0, age, true);
  new Float32Array(data, 8).set([x, 0.2, z, 0, qy, 0, qw]);
  return data;
};
const settle = () => new Promise((resolve) => setImmediate(resolve));
/** with the clock in our hands */
const timed = (name, run) =>
  test(name, async () => {
    mock.timers.enable({ apis: ["setInterval", "Date"], now: 1e6 });
    mock.method(console, "warn", () => {});
    try {
      await run(async (ms) => {
        for (let t = 0; t < ms; t += 150) {
          mock.timers.tick(150);
          await settle();
        }
      });
    } finally {
      mock.timers.reset();
      mock.restoreAll();
    }
  });

test("the garden is one the cat accepts, and the same every time", () => {
  const garden = gardenForCat(),
    { bounds, things, food, water } = garden;
  assert.deepEqual(gardenForCat(), garden);
  assert.ok(things.length <= 500);
  assert.equal(new Set(things.map((o) => o.id)).size, things.length);
  for (const list of [food, water])
    assert.ok(list.length >= 1 && list.length <= 8);
  const inside = ({ x, z }) =>
    x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;
  assert.ok([...food, ...water, garden.spawn].every(inside));
  assert.ok(food.every((o) => o.r > 0));
  const kerbs = things.filter((o) => o.id.startsWith("kerb"));
  assert.ok(kerbs.length > 0);
  assert.ok(kerbs.every((o) => o.base === 0 && o.shape.height === 0.5));
  const marks = things.filter((o) => o.landmark);
  assert.ok(marks.length >= 3);
  for (const { colour } of marks)
    assert.ok(Math.max(...colour) - Math.min(...colour) >= 0.4);
});

timed(
  "the cat is woken, told who is there, and left when they go",
  async (pass) => {
    const { sockets, env } = fakeCat(),
      { link, players, sent } = setUp(env, 2);
    link.wake();
    await settle();
    const [socket] = sockets;
    assert.equal(socket.heard[0].type, "hello");
    socket.tell(JSON.stringify(ready));
    socket.tell(frame(1, spawn.x, spawn.z));
    assert.equal(sent.length, 4); // what it looks like, then where it is, to both
    assert.equal(JSON.parse(sent[0][1]).type, "cat");
    // everyone stands still: it still hears from us well within 10 s
    const before = socket.heard.length;
    await pass(6000);
    const since = socket.heard.slice(before);
    assert.ok(since.length >= 2 && since.length <= 4);
    assert.equal(since[0].list.length, 2);
    assert.equal(typeof since[0].list[0].id, "string");
    for (const p of players.values()) p.on = 0;
    await pass(15000);
    assert.equal(socket.closed, false);
    await pass(8000);
    assert.equal(socket.closed, true);
    assert.equal(sockets.length, 1);
  },
);

timed(
  "a lost cat is tried again, later each time, and brings a new start",
  async (pass) => {
    const { sockets, env } = fakeCat(),
      { link, sent } = setUp(env);
    link.wake();
    await settle();
    sockets[0].tell(JSON.stringify(ready));
    sockets[0].on.close({});
    await pass(1500);
    assert.equal(sockets.length, 1);
    await pass(1000);
    assert.equal(sockets.length, 2);
    sockets[1].tell(JSON.stringify({ type: "error", message: "no" }));
    await pass(3000);
    assert.equal(sockets.length, 2);
    await pass(1500);
    assert.equal(sockets.length, 3);
    sockets[2].tell(JSON.stringify(ready));
    sockets[2].tell(frame(1, spawn.x, spawn.z));
    assert.equal(sent.length, 2);
    await pass(39000); // silent for 30 s: as good as gone
    assert.equal(sockets.length, 4);
    link.sleep();
  },
);

timed("a cat that cannot be reached stops nothing", async (pass) => {
  const fetch = async () => {
    throw new Error("no such Worker");
  };
  const CAT = { idFromName: () => 0, get: () => ({ fetch }) };
  const { link, players } = setUp({ CAT, CAT_NAME: "test" });
  link.wake();
  await pass(10000);
  const [p] = players.values();
  link.push(p, 0);
  link.feed(p, 0);
  link.sleep();
  setUp({}).link.wake(); // and with no cat at all
});

timed("food and pushes reach it, but not too often", async (pass) => {
  const { sockets, env } = fakeCat(),
    { link, players } = setUp(env),
    [p] = players.values();
  link.wake();
  await settle();
  const [socket] = sockets;
  socket.tell(JSON.stringify(ready));
  socket.tell(frame(1, spawn.x + 1, spawn.z));
  const heard = (type) => socket.heard.filter((m) => m.type === type);
  for (let i = 0; i < 3; i++) {
    link.push(p, 0);
    link.feed(p, 0);
  }
  assert.equal(heard("push").length, 1);
  assert.equal(heard("push")[0].strength, 0.25);
  assert.ok(heard("push")[0].dz < -0.99);
  assert.equal(heard("feed").length, 1);
  await pass(1200);
  p.vz = -6.5; // running at it
  link.push(p, 0);
  assert.equal(heard("push")[1].strength, 1);
  await pass(1200);
  link.push(p, Math.PI); // looking away
  assert.equal(heard("push").length, 2);
  link.feed(p, 0);
  assert.equal(heard("feed").length, 1);
  link.sleep();
});

test("food goes in front of you, in the garden and not into things", () => {
  const you = at(spawn.x, spawn.z + 1),
    [x, z] = mealSpot(you, q(you), 0);
  assert.ok(Math.hypot(x - spawn.x, z - spawn.z) < 0.02);
  const [bx, bz] = CAT_GARDEN.outline[0],
    far = at(bx + 4, bz + 6);
  assert.equal(mealSpot(far, q(far), 0), null);
  const post = CAT_GARDEN.things.find((o) => o.name === "lamp post"),
    by = at(post.x, post.z + 1);
  assert.equal(mealSpot(by, q(by), 0), null);
  const high = you.map((v, k) => v + 4 * (k === 1 ? 1 : 0));
  assert.equal(mealSpot(high, q(high), 0), null);
  assert.equal(pushWay(you, q(you), 0, onPlan(at(spawn.x, spawn.z - 2))), null);
});

/** plays one second of frames, with the gaps the network has */
function play(arrivals, seconds) {
  const list = newPlayback(),
    out = new Float32Array(7),
    shown = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    while (arrivals.length && arrivals[0].at <= t)
      addFrame(list, arrivals.shift().data);
    if (playOn(list, 1 / 60, out)) shown.push([t, out[0]]);
  }
  return shown;
}
const walk = (at) =>
  Array.from({ length: 200 }, (_, i) => ({
    at: at(i * 0.05),
    data: frame(100 + i * 0.05, i * 0.05, 0),
  }));
const steps = (shown, from) =>
  shown.slice(1).flatMap(([t, x], i) => (t > from ? [x - shown[i][1]] : []));

test("a pause of half a second does not show", () => {
  const held = walk((t) => (t > 4 && t < 4.5 ? 4.5 : t)),
    moved = steps(play(held, 9), 1);
  assert.ok(Math.min(...moved) > 0.8 / 60, `${Math.min(...moved)}`);
  assert.ok(Math.max(...moved) < 1.2 / 60, `${Math.max(...moved)}`);
});

test("after time the cat lost for good, it is as far behind as before", () => {
  const late = walk((t) => (t > 2 ? t + 0.45 : t)),
    shown = play(late, 9.5),
    [t, x] = shown.at(-1);
  assert.ok(Math.abs(t - 0.45 - x - 0.5) < 0.08, `${t - 0.45 - x}`);
});

test("turns go the short way, and being stood up is not a leap", () => {
  const list = newPlayback(),
    out = new Float32Array(7);
  addFrame(list, frame(1, 0, 0, 1, 0.01));
  addFrame(list, frame(1.05, 0, 0, -1, 0.01));
  list.clock = 1.01;
  playOn(list, 0.015, out);
  assert.ok(Math.abs(out[4]) > 0.99);
  const leap = [0, 0, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4];
  const arrivals = [...leap, ...leap.slice(2), ...leap.slice(2)].map(
    (x, i) => ({
      at: i * 0.05,
      data: frame(1 + i * 0.05, i < 2 ? 0 : x, 0),
    }),
  );
  const shown = play(arrivals, 1.6);
  assert.ok(Math.max(...steps(shown, 0)) < 0.03);
  assert.ok(Math.abs(shown.at(-1)[1] - 0.4) < 1e-6);
});
