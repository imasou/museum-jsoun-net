const browser = ["fetch", "confirm", "Event", "dispatchEvent", "URLSearchParams", "WebSocket", "sessionStorage", "setInterval", "Worker", "Blob", "clearInterval", "WebSocketPair", "Response", "structuredClone", "window", "document", "innerWidth", "innerHeight", "devicePixelRatio", "addEventListener", "localStorage",
  "matchMedia", "setTimeout", "clearTimeout", "performance", "screen", "console", "location", "history", "requestAnimationFrame",
  "cancelAnimationFrame", "IntersectionObserver", "ResizeObserver", "getComputedStyle", "scrollY", "scrollTo", "Option", "navigator",
  "URL", "CSS", "removeEventListener", "scrollBy", "CustomEvent", "crypto", "TextEncoder", "TextDecoder", "Path2D", "HTMLElement", "MutationObserver", "MessageChannel"];
export default [
  { ignores: ["**/vendor/**", "**/public/**", "**/.wrangler/**"] },
  {
    files: ["**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: Object.fromEntries(browser.map((n) => [n, "readonly"])) },
    rules: {
      "no-undef": "error", "no-unused-vars": ["error", { caughtErrors: "none" }],
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
    },
  },
];
