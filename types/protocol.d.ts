// The messages between the page (static/js/net/) and the Worker (server/worker.js).
// Types only: nothing here is shipped. A field renamed on one side but not the
// other now fails `tsc`, instead of quietly doing nothing in the browser.

export type Device = "phone" | "tablet" | "laptop" | "desktop";

/** What others see of a player. */
export interface Visible {
  id: number;
  name: string;
  device: Device;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  zoom: number;
  /** whose axes x, y and z are in: the nearest planet (core/planets.js) */
  on: number;
  /** how high the seat they are on is; 0 while standing */
  sit: number;
  grounded: boolean;
  /** the turn from upright to their way up, in the axes of `on` (x, y, z, w) */
  tilt?: number[];
  ping: number | null;
}

// page -> Worker
export type ClientMessage =
  | { type: "name"; name: string; device: Device }
  | { type: "device"; device: Device }
  | {
      type: "move";
      x: number;
      y: number;
      z: number;
      yaw: number;
      pitch: number;
      zoom: number;
      sit?: number;
      on?: number;
      grounded?: boolean;
      tilt?: number[];
      /** the sender's clock (ms) when this position was true: others space their updates by it */
      t?: number;
    }
  | { type: "time"; sec: number; key: string }
  | { type: "e2e_key"; key: string }
  | { type: "e2e_chat"; to: number; ciphertext: string; iv: string }
  | { type: "hit"; yaw: number; pitch: number }
  /** put food down for the cat, where you look */
  | { type: "feed"; yaw: number }
  | { type: "ping"; t: number; ms: number | null }
  /** version: the palace the page holds (see data.js); room: the floor (index into the flat list of every week of every module) */
  | { type: "edit"; key: string; version: string; room: number; index: number; locus: unknown }
  /** toIndex: swap with that item, or -1 to go last on the floor */
  | { type: "place"; key: string; version: string; room: number; index: number; toRoom: number; toIndex: number }
  | { type: "room"; key: string; version: string; op: RoomOp; room: number; name?: string };

/** what the rooms panel and commands can do, from the floor you are on */
export type RoomOp = "module" | "week" | "renamemodule" | "renameweek" | "removeweek";

/** one part of the cat's body, in its own axes */
export interface CatSegment {
  name: string;
  shapes: { shape: CatShape; offset: { x: number; y: number; z: number } }[];
}
/** halfHeight: half of the straight part of a capsule */
export type CatShape =
  | { kind: "capsule"; radius: number; halfHeight: number; axis: "x" | "y" | "z" }
  | { kind: "sphere"; radius: number };
/** what is new with the cat: all of it to someone who arrives, then what changes.
 * Its poses come as binary messages (static/js/net/playback.js). */
export interface CatNews {
  type: "cat";
  segments?: CatSegment[];
  doing?: "awake" | "eating" | "asleep" | "fallen";
  /** what lies about to eat, on the plan of its planet */
  food?: { x: number; z: number }[];
}

// Worker -> page
export type ServerMessage =
  | {
      type: "welcome";
      now: number;
      you: Visible & { publicKey?: string };
      others: (Visible & { publicKey?: string })[];
    }
  | ({ type: "move"; t?: number } & Visible)
  | { type: "join"; id: number; name: string }
  | { type: "leave"; id: number; name: string }
  | { type: "push"; vx: number; vz: number; vy: number }
  | { type: "hurt"; id: number }
  | CatNews
  | { type: "pong"; t: number }
  | { type: "time"; now: number; by?: string }
  | { type: "changed"; by?: number }
  | { type: "refused"; why: string }
  | { type: "e2e_key"; from: number; key: string }
  | { type: "e2e_chat"; from: number; ciphertext: string; iv: string };
