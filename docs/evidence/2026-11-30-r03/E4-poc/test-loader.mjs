import { loadThemeConfig, defaults, deepMerge } from "./theme/src/index.mjs";
const cases = [
  ["valid",   (c) => { if (c.config.site.title !== "我的博客") throw new Error("title not merged: " + c.config.site.title);
                       if (c.config.site.lang !== defaults.site.lang) throw new Error("default lang lost");
                       if (c.config.features.comment.provider !== "giscus") throw new Error("nested provider lost");
                       if (JSON.stringify(c.config.nav.items) !== JSON.stringify(["/","/archive/","/about/"])) throw new Error("nav replace failed: " + JSON.stringify(c.config.nav.items)); }],
  ["badkey",  null],
  ["badtype", null],
  ["badempty",null],
];
for (const [name, assert] of cases) {
  try {
    const c = loadThemeConfig(new URL(`fixtures/${name}/`, import.meta.url).pathname, null);
    if (assert) { assert(c); console.log(`PASS  ${name}`); } else console.log(`UNEXPECTED PASS ${name}`);
  } catch (e) {
    if (assert) console.log(`UNEXPECTED FAIL ${name}: ${e.message}`);
    else console.log(`REJECTED ${name}\n${e.message.split("\n").map(l=>l.slice(0,160)).join("\n")}`);
  }
}
// P3 merge semantics unit checks
const m1 = deepMerge({a:{b:1}, arr:[1,2,3], n:"x"}, {a:{c:2}, arr:[9], n:null});
console.log("merge obj-deep:", JSON.stringify(m1.a) === '{"b":1,"c":2}');
console.log("merge arr-replace:", JSON.stringify(m1.arr) === "[9]");
console.log("merge null-explicit:", m1.n === null);
const m2 = deepMerge({k:{deep:{x:1}}}, {k:{deep:{y:2}}});
console.log("merge nested-deep:", m2.k.deep.x === 1 && m2.k.deep.y === 2);
