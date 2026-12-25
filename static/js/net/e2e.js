// @ts-check
// End-to-end encrypted chat using Web Crypto API (ECDH + AES-GCM)
// Each client generates an ECDH keypair on P-256, exchanges public keys,
// derives shared secret per peer, encrypts messages with AES-GCM.

import { chatLines, recordHistory } from "./chatlog.js";
import { peerIds } from "./peers.js";
import { send } from "./live.js";

const ALGO_ECDH = { name: "ECDH", namedCurve: "P-256" };
const ALGO_HKDF = { name: "HKDF", hash: "SHA-256" };

/**
 * @type {CryptoKeyPair | null}
 */
let myKeyPair = null;
/**
 * @type {Uint8Array<ArrayBuffer> | null}
 */
let myPublicKeyRaw = null; // Uint8Array (uncompressed X9.62)
const peerPublicKeys = new Map(); // id -> CryptoKey (public)
const sharedSecrets = new Map(); // id -> CryptoKey (AES-GCM)
/**
 * @type {string | null}
 */
let myId = null; // assigned by server in welcome message (numeric)

// Generate our ECDH keypair on load
async function initE2E() {
  myKeyPair = await crypto.subtle.generateKey(ALGO_ECDH, true, [
    "deriveKey",
    "deriveBits",
  ]);
  const exported = await crypto.subtle.exportKey("raw", myKeyPair.publicKey);
  myPublicKeyRaw = new Uint8Array(exported);
}
const ready = initE2E(); // the key pair exists before the first message uses it

/**
 * @param {ArrayLike<any> | Iterable<any>} bytes
 */
function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
/**
 * @param {string} hex
 */
function hexToBytes(hex) {
  if (typeof hex !== "string" || !/^([0-9a-f]{2})+$/.test(hex))
    throw new Error("not hex");
  return new Uint8Array(
    (hex.match(/../g) ?? []).map((byte) => parseInt(byte, 16)),
  );
}

// Call this when we receive our server-assigned ID
/**
 * @param {number} id
 */
export async function setMyId(id) {
  myId = String(id);
  await ready;
  broadcastPublicKey();
}

// Send our public key to all peers (via server relay)
function broadcastPublicKey() {
  if (!myPublicKeyRaw) return;
  send({ type: "e2e_key", key: bytesToHex(myPublicKeyRaw) });
}

// Handle incoming e2e messages from live.js (non-async, returns promises)
/**
 * @param {{ type: "e2e_key"; from: number; key: string; } | { type: "e2e_chat"; from: number; ciphertext: string; iv: string; }} message
 */
export function handleE2EMessage(message) {
  try {
    if (message.type === "e2e_key")
      receivePeerPublicKey(message.from, message.key);
    else if (message.type === "e2e_chat")
      receiveEncryptedChat(message.from, message.ciphertext, message.iv);
  } catch (e) {
    console.warn(
      "[e2e] ignored a malformed message:",
      /** @type {Error} */ (e).message,
    ); // from a peer
  }
}

/**
 * @param {any} fromId
 * @param {any} hexKey
 */
function receivePeerPublicKey(fromId, hexKey) {
  if (String(fromId) === myId) return; // ignore own
  const raw = hexToBytes(hexKey);
  crypto.subtle
    .importKey("raw", raw, ALGO_ECDH, true, [])
    .then((peerPubKey) => {
      peerPublicKeys.set(String(fromId), peerPubKey);
      // derive shared secret
      return crypto.subtle.deriveBits(
        { name: "ECDH", public: peerPubKey },
        /** @type {CryptoKeyPair} */ (myKeyPair).privateKey,
        256,
      );
    })
    .then((sharedBits) => {
      return crypto.subtle.importKey("raw", sharedBits, ALGO_HKDF, false, [
        "deriveKey",
      ]);
    })
    .then((aesKey) => {
      return crypto.subtle.deriveKey(
        {
          name: "HKDF",
          hash: "SHA-256",
          salt: new Uint8Array(16),
          info: new TextEncoder().encode("palace-chat"),
        },
        aesKey,
        { name: "AES-GCM", length: 256 }, // need length for HKDF->AES
        false,
        ["encrypt", "decrypt"],
      );
    })
    .then((derived) => {
      sharedSecrets.set(String(fromId), derived);
      sendHistoryIfOldest(fromId);
    })
    .catch((e) => {
      console.error("[e2e] failed to establish secret with", fromId, e);
    });
}

const HISTORY = "\u0001history:";
// The server passes on at most 1500 bytes at a time, 16 of them the cipher's
// own, so the history goes in parts with this much room for lines.
const PART = 1400;
let historyTaken = false;
/** the parts that have come so far, in their places @type {unknown[][]} */
let parts = [];
let partsOf = ""; // whose they are, and how many

/** share lines out over as few parts as they fit in @param {unknown[]} lines */
function inParts(lines) {
  /** @type {unknown[][]} */
  const out = [];
  let room = 0;
  for (const line of lines) {
    const size = new TextEncoder().encode(JSON.stringify(line)).length + 1; // and a comma
    if (size > PART) continue;
    if (size > room) {
      out.push([]);
      room = PART;
    }
    out[out.length - 1].push(line);
    room -= size;
  }
  return out;
}

// The oldest player in the room hands a newcomer the recent chat, encrypted
// like any message. It goes to the scrollback, not up as new messages.
/**
 * @param {any} newId
 */
async function sendHistoryIfOldest(newId) {
  const mine = Number(myId);
  if (Number(newId) < mine || peerIds().some((id) => Number(id) < mine)) return;
  const all = inParts(chatLines().slice(-50));
  for (const [part, lines] of all.entries()) {
    const encrypted = await encryptForPeer(
      newId,
      HISTORY + JSON.stringify({ part, of: all.length, lines }),
    );
    if (!encrypted) return;
    send({
      type: "e2e_chat",
      to: newId,
      ciphertext: bytesToHex(encrypted.ciphertext),
      iv: bytesToHex(encrypted.iv),
    });
  }
}

// accepted once, and only from the oldest player here
/**
 * @param {any} fromId
 * @param {string} plaintext
 */
function takeHistory(fromId, plaintext) {
  const oldest = Math.min(...peerIds().map(Number));
  if (historyTaken || Number(fromId) !== oldest) return;
  try {
    const { part, of, lines } = JSON.parse(plaintext.slice(HISTORY.length));
    if (!(part >= 0 && part < of && of <= 50 && Array.isArray(lines))) return;
    const source = `${fromId} ${of}`;
    if (source !== partsOf) parts = []; // someone else took over halfway
    partsOf = source;
    parts[part] = lines;
    if (Object.keys(parts).length < of) return;
    historyTaken = true;
    recordHistory(parts.flat());
  } catch (e) {
    console.warn("[e2e] ignored a malformed history");
  }
}

/**
 * @param {any} fromId
 * @param {any} ciphertextHex
 * @param {any} ivHex
 */
function receiveEncryptedChat(fromId, ciphertextHex, ivHex) {
  const key = sharedSecrets.get(String(fromId));
  if (!key) {
    console.warn("[e2e] no shared secret for", fromId);
    return;
  }
  const ciphertext = hexToBytes(ciphertextHex);
  const iv = hexToBytes(ivHex);
  crypto.subtle
    .decrypt({ name: "AES-GCM", iv }, key, ciphertext)
    .then((decrypted) => {
      const plaintext = new TextDecoder().decode(decrypted);
      if (plaintext.startsWith(HISTORY)) return takeHistory(fromId, plaintext);
      dispatchEvent(
        new CustomEvent("palace:e2e_chat", {
          detail: { from: fromId, message: plaintext },
        }),
      );
    })
    .catch((e) => {
      console.error("[e2e] decrypt failed:", e);
    });
}

// Encrypt a message for a specific peer
/**
 * @param {any} peerId
 * @param {string | undefined} plaintext
 */
export async function encryptForPeer(peerId, plaintext) {
  const key = sharedSecrets.get(String(peerId));
  if (!key) return null; // no shared secret yet
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded,
  );
  return { ciphertext: new Uint8Array(ciphertext), iv };
}

// Send encrypted chat to all peers (broadcast)
// Returns how many people it was sent to
/**
 * @param {any} plaintext
 */
export async function sendE2EChat(plaintext) {
  const ids = peerIds();
  let sent = 0;
  for (const pid of ids) {
    const encrypted = await encryptForPeer(pid, plaintext);
    if (encrypted) {
      send({
        type: "e2e_chat",
        to: pid, // numeric ID
        ciphertext: bytesToHex(encrypted.ciphertext),
        iv: bytesToHex(encrypted.iv),
      });
      sent += 1;
    }
  }
  return sent;
}

// A short code both people can compare out loud. The server hands out the
// public keys, so only this check tells you it was not swapped on the way.
/**
 * @param {any} peerId
 */
export async function fingerprint(peerId) {
  const theirs = peerPublicKeys.get(String(peerId));
  if (!theirs) return null;
  const raw = await crypto.subtle.exportKey("raw", theirs);
  const both = [/** @type {Uint8Array} */ (myPublicKeyRaw), new Uint8Array(raw)]
    .map((bytes) => bytesToHex(bytes))
    .sort()
    .join("");
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(both),
  );
  return (
    bytesToHex(new Uint8Array(hash).slice(0, 6)).match(/.{4}/g)?.join(" ") ?? ""
  );
}

// Export for debugging
export { myId, myPublicKeyRaw, peerPublicKeys, sharedSecrets };
