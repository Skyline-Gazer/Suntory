// Pure observation helpers for the SP-05 sitemap/feed/SEO harness.
// Every helper returns data, never a verdict; the caller decides PASS/FAIL.
// No dependency on the candidate source tree: these read only built artifacts.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export function readFile(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

export function existsDist(dist, rel) {
  return fs.existsSync(path.join(dist, rel));
}

export function decodeXml(value) {
  return String(value)
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

// Well-formedness is delegated to a real XML parser; a regex is not a validator.
export function xmlWellFormed(text) {
  if (text === null) return { ok: false, error: "file absent" };
  const tmp = path.join(process.env.SP05_XML_TMP ?? "/tmp", `sp05-${process.pid}-${Math.random().toString(16).slice(2)}.xml`);
  try {
    fs.writeFileSync(tmp, text);
    execFileSync("python3", ["-c", "import sys,xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", tmp], { stdio: "pipe" });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: String(error.stderr ?? error.message).split("\n")[0].slice(0, 200) };
  } finally {
    try { fs.unlinkSync(tmp); } catch { /* ignore */ }
  }
}

export function sitemapLocs(xml) {
  return [...String(xml ?? "").matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map((m) => decodeXml(m[1].trim()));
}

export function sitemapAltHrefs(xml) {
  return [...String(xml ?? "").matchAll(/<xhtml:link[^>]*href="([^"]*)"/g)].map((m) => decodeXml(m[1]));
}

export function urlEntries(xml) {
  return [...String(xml ?? "").matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
}

export function rssChannel(xml) {
  const src = String(xml ?? "");
  const channel = /<channel>([\s\S]*?)<\/channel>/.exec(src);
  const str = channel ? channel[1] : "";
  const self = /<atom:link[^>]*href="([^"]*)"[^>]*rel="self"/.exec(str);
  const link = /<link>([\s\S]*?)<\/link>/.exec(str);
  return { link: link ? decodeXml(link[1]) : null, self: self ? decodeXml(self[1]) : null };
}

export function rssItems(xml) {
  return [...String(xml ?? "").matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const body = m[1];
    const tag = (name) => {
      const re = new RegExp(`<${name}([^>]*)>([\\s\\S]*?)</${name}>`);
      const hit = re.exec(body);
      return hit ? { attrs: hit[1], value: decodeXml(hit[2].trim()) } : null;
    };
    const guid = /<guid([^>]*)>([\s\S]*?)<\/guid>/.exec(body);
    return {
      title: tag("title")?.value ?? null,
      link: tag("link")?.value ?? null,
      pubDate: tag("pubDate")?.value ?? null,
      description: tag("description")?.value ?? null,
      guid: guid ? decodeXml(guid[2].trim()) : null,
      isPermaLink: guid ? (/isPermaLink="([^"]*)"/.exec(guid[1])?.[1] ?? null) : null,
      raw: body,
    };
  });
}

export function atomEntries(xml) {
  return [...String(xml ?? "").matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
    const body = m[1];
    const tag = (name) => {
      const re = new RegExp(`<${name}([^>]*)>([\\s\\S]*?)</${name}>`);
      const hit = re.exec(body);
      return hit ? decodeXml(hit[2].trim()) : null;
    };
    return { title: tag("title"), id: tag("id"), link: /<link[^>]*href="([^"]*)"/.exec(body)?.[1] ?? null, raw: body };
  });
}

export function canonicalOf(html) {
  const m = /<link[^>]*rel="canonical"[^>]*href="([^"]*)"/i.exec(String(html ?? ""));
  return m ? decodeXml(m[1]) : null;
}

export function htmlAlternates(html) {
  return [...String(html ?? "").matchAll(/<link[^>]*rel="alternate"[^>]*hreflang="([^"]*)"[^>]*href="([^"]*)"/gi)].map((m) => ({
    hreflang: m[1],
    href: decodeXml(m[2]),
  }));
}

export function hasOgTitle(html) {
  return /<meta[^>]*property="og:title"[^>]*>/i.test(String(html ?? ""));
}

export function hasJsonLd(html) {
  return /<script[^>]*type="application\/ld\+json"[^>]*>/i.test(String(html ?? ""));
}

export function hasRelatedBlock(html) {
  return /(?:class|id|data-[\w-]+)="[^"]*related[^"]*"|>\s*Related(?: posts)?\s*</i.test(String(html ?? ""));
}

export function htmlLinks(html) {
  return [...String(html ?? "").matchAll(/<a[^>]*href="([^"]*)"/gi)].map((m) => decodeXml(m[1]));
}

export function containsUrl(text, url) {
  return String(text ?? "").includes(url);
}

export function listDist(dist) {
  const out = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out.push(path.relative(dist, abs).replaceAll("\\", "/"));
    }
  };
  walk(dist);
  return out.sort();
}

export function allLocsUnder(locs, base) {
  const prefix = base.endsWith("/") ? base : `${base}/`;
  return locs.every((loc) => {
    try {
      const pathname = new URL(loc).pathname;
      return pathname === prefix.slice(0, -1) || pathname.startsWith(prefix);
    } catch {
      return false;
    }
  });
}

export function baseLessUrls(text, siteUrl, base) {
  const prefix = base.endsWith("/") ? base : `${base}/`;
  const origin = new URL(siteUrl).origin;
  const escaped = [origin, `${origin}${prefix.slice(0, -1)}`].map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`${escaped[0]}/[^\\s"'<>)]*`, "g");
  const seen = new Set();
  for (const raw of String(text ?? "").matchAll(re)) {
    const value = raw[0];
    const rest = value.slice(origin.length);
    if (base === "/") continue;
    if (!(rest === prefix.slice(0, -1) || rest.startsWith(prefix))) seen.add(value);
  }
  return [...seen];
}
