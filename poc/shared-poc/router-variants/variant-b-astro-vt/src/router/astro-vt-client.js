import { supportsViewTransitions, navigate } from "astro:transitions/client";
import "./astro-vt.css";

const STATE_KEY = "__SUNTORY_ASTRO_VT_STATE__";

if (typeof window !== "undefined" && !window[STATE_KEY]) {
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const initialHeader = document.querySelector("header");

  const metrics = {
    variant: "variant-b-astro-vt",
    navigations: 0,
    beforePreparations: 0,
    afterSwaps: 0,
    pageLoads: 0,
    activeListeners: 0,
    peakListeners: 0,
    shellPreservedChecks: [],
    reducedMotionActive: reducedMotionQuery.matches,
  };

  let pageAbortController = null;

  function bindPageScopedHandlers() {
    if (pageAbortController) {
      pageAbortController.abort();
      metrics.activeListeners = Math.max(0, metrics.activeListeners - 1);
    }
    pageAbortController = new AbortController();
    const main = document.querySelector("main");
    if (main) {
      main.addEventListener("click", () => {}, { signal: pageAbortController.signal });
      metrics.activeListeners += 1;
      metrics.peakListeners = Math.max(metrics.peakListeners, metrics.activeListeners);
    }
  }

  // Mirror Astro's <ClientRouter /> click handler delegating to astro:transitions/client navigate()
  if (supportsViewTransitions || document.querySelector('[name="astro-view-transitions-fallback"]')?.getAttribute("content") !== "none") {
    document.addEventListener("click", (ev) => {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
      const target = ev.composed ? ev.composedPath()[0] : ev.target;
      const link = target instanceof Element ? target.closest("a") : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.dataset.astroReload !== undefined || link.hasAttribute("download") || !link.href) return;
      if (link.target && link.target !== "_self") return;
      if (new URL(link.href, location.href).origin !== location.origin) return;
      ev.preventDefault();
      navigate(link.href, {
        history: link.dataset.astroHistory === "replace" ? "replace" : "auto",
        sourceElement: link,
      });
    });
  }

  document.addEventListener("astro:before-preparation", () => {
    metrics.beforePreparations += 1;
  });

  document.addEventListener("astro:after-swap", () => {
    metrics.afterSwaps += 1;
    const currentHeader = document.querySelector("header");
    metrics.shellPreservedChecks.push(currentHeader === initialHeader);
    bindPageScopedHandlers();
  });

  document.addEventListener("astro:page-load", () => {
    metrics.pageLoads += 1;
    if (metrics.afterSwaps > 0) {
      metrics.navigations += 1;
      const main = document.querySelector("main");
      if (main) {
        main.setAttribute("tabindex", "-1");
        main.focus({ preventScroll: true });
      }
    }
  });

  bindPageScopedHandlers();
  window[STATE_KEY] = { metrics };
  window.__ROUTER_METRICS__ = metrics;
}
