import Swup from "swup";
import "./swup-router.css";

const STATE_KEY = "__SUNTORY_SWUP_STATE__";

if (typeof window !== "undefined" && !window[STATE_KEY]) {
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const initialHeader = document.querySelector("header");

  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.setAttribute("aria-atomic", "true");
  announcer.setAttribute("data-router-announcer", "swup");
  announcer.className = "sr-only-router-announcer";
  document.body.appendChild(announcer);

  const metrics = {
    variant: "variant-a-swup",
    navigations: 0,
    visitStarts: 0,
    contentReplaces: 0,
    pageViews: 0,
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

  function applyReducedMotionClass() {
    metrics.reducedMotionActive = reducedMotionQuery.matches;
    document.documentElement.classList.toggle("router-reduced-motion", reducedMotionQuery.matches);
  }

  applyReducedMotionClass();
  reducedMotionQuery.addEventListener("change", applyReducedMotionClass);
  bindPageScopedHandlers();

  const swup = new Swup({
    containers: ["main"],
    animationSelector: '[class*="transition-"]',
    animateHistoryBrowsing: !reducedMotionQuery.matches,
  });

  swup.hooks.on("visit:start", () => {
    metrics.visitStarts += 1;
  });

  swup.hooks.on("content:replace", (visit) => {
    metrics.contentReplaces += 1;
    const nextLang = visit?.to?.document?.documentElement?.getAttribute("lang");
    if (nextLang) {
      document.documentElement.setAttribute("lang", nextLang);
    }
    const currentHeader = document.querySelector("header");
    metrics.shellPreservedChecks.push(currentHeader === initialHeader);
    bindPageScopedHandlers();
  });

  swup.hooks.on("page:view", () => {
    metrics.pageViews += 1;
    metrics.navigations += 1;
    const main = document.querySelector("main");
    if (main) {
      main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
    announcer.textContent = document.title || window.location.pathname;
  });

  window[STATE_KEY] = { swup, metrics };
  window.__ROUTER_METRICS__ = metrics;
}
