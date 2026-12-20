// The two Cloudflare Workers pieces the Worker uses and TypeScript's DOM types lack.
declare class WebSocketPair {
  0: WebSocket;
  1: WebSocket & { accept(): void };
}
interface ResponseInit {
  webSocket?: WebSocket;
}
