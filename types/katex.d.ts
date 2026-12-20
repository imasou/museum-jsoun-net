// KaTeX is loaded as a classic script from static/vendor/katex, so it is a
// global here; only what the card uses is typed.
declare var katex:
  | {
      render(
        tex: string,
        element: HTMLElement,
        options?: {
          displayMode?: boolean;
          throwOnError?: boolean;
          trust?: boolean;
        },
      ): void;
    }
  | undefined;
