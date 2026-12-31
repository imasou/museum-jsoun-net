// The events the palace sends to itself with `new CustomEvent("palace:...")`.
export {};

declare global {
  interface WindowEventMap {
    "palace:chat": CustomEvent<{ name: string; message: string }>;
    "palace:e2e_chat": CustomEvent<{ from: number; message: string }>;
    "palace:refused": CustomEvent<{ why: string }>;
    "palace:reload": CustomEvent<{ own: boolean }>;
    "palace:hurt": CustomEvent<number>;
  }
}
