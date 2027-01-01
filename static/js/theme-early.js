// @ts-check
// Light or dark, before anything is drawn. A plain script in the head: a module
// would run after the page had already shown. The choice is the palace's own
// "menus" setting (0 light, 1 dark, 2 as the device has it).
(() => {
  const KEY = "palace-settings";
  const device = matchMedia("(prefers-color-scheme: dark)");
  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "{}");
    } catch (e) {
      return {};
    }
  };
  const save = (/** @type {number} */ dark) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...saved(), dark }));
    } catch (e) {}
  };
  const apply = () => {
    const { dark = 2 } = saved();
    const on = dark === 2 ? device.matches : dark === 1;
    document.documentElement.classList.toggle("dark", on);
  };

  // the blog and the portfolio say which they were showing
  const url = new URL(location.href);
  const theme = url.searchParams.get("theme");
  if (theme === "dark" || theme === "light") {
    save(theme === "dark" ? 1 : 0);
    // once only, so that a reload keeps what you have chosen since
    url.searchParams.delete("theme");
    history.replaceState(history.state, "", url);
  }
  apply();
  // tells a screen reader whether the toggle is on, however the theme changed
  const press = () =>
    document
      .querySelector(".theme-toggle")
      ?.setAttribute(
        "aria-pressed",
        String(document.documentElement.classList.contains("dark")),
      );
  addEventListener("DOMContentLoaded", press);
  new MutationObserver(press).observe(document.documentElement, {
    attributeFilter: ["class"],
  });
  device.addEventListener("change", apply);
  addEventListener("storage", apply);

  addEventListener("click", (e) => {
    const at = /** @type {Element} */ (e.target);
    if (!at.closest?.(".theme-toggle")) return;
    const dark = document.documentElement.classList.contains("dark") ? 0 : 1;
    save(dark);
    apply();
    dispatchEvent(new CustomEvent("palace:theme", { detail: dark }));
  });
})();
