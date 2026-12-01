// Positive controls for the SP-09 navigation detectors: each control injects the
// surface the detector looks for and must be seen. Proves the negative findings
// on C1 are real absences, not broken selectors.
import { chromium } from "playwright-core";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const out = {};

// 1. Client-script detector
await page.setContent('<script src="/injected.js"></script><h1>x</h1>');
out.scriptDetector = await page.evaluate(() => ({
  scriptSrcCount: document.querySelectorAll("script[src]").length,
  inlineNonLdScripts: [...document.querySelectorAll("script")].filter((s) => s.type !== "application/ld+json").length,
}));

// 2. Motion / stylesheet detector
await page.setContent('<style>.a{transition:all 1s}@media (prefers-reduced-motion: reduce){.a{transition:none}}</style><div class="a">a</div>');
out.motionDetector = await page.evaluate(() => {
  const els = [...document.querySelectorAll("*")];
  let transitioned = 0;
  for (const el of els) if (getComputedStyle(el).transitionDuration.split(",").some((d) => parseFloat(d) > 0)) transitioned++;
  return {
    styleSheets: document.styleSheets.length,
    transitioned,
    reducedMotionMediaRule: [...document.styleSheets]
      .flatMap((s) => {
        try {
          return [...s.cssRules];
        } catch {
          return [];
        }
      })
      .some((r) => r.conditionText?.includes("prefers-reduced-motion")),
  };
});

// 3. Theme-control detector
await page.setContent('<button data-theme-toggle="1">Dark</button>');
out.themeDetector = await page.evaluate(() => ({
  controls: document.querySelectorAll("button, [role=switch], [data-theme], [data-theme-toggle], input[type=checkbox]").length,
}));

// 4. Focus-management detector
await page.setContent('<main><h1 tabindex="-1">Heading</h1></main>');
await page.evaluate(() => document.querySelector("h1").focus());
out.focusDetector = await page.evaluate(() => ({
  activeElement: document.activeElement?.tagName,
  mainFocus: document.querySelector("main")?.contains(document.activeElement) ?? false,
  h1Focused: document.activeElement === document.querySelector("h1"),
}));

await browser.close();
console.log(JSON.stringify(out, null, 2));
