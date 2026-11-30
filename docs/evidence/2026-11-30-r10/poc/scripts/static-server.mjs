// R10 isolated static file server with mime map (for built dists)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2];
const port = Number(process.argv[3]);
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif",
  ".gif": "image/gif", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf", ".wasm": "application/wasm", ".xml": "application/xml", ".txt": "text/plain",
  ".map": "application/json", ".md": "text/plain", ".webmanifest": "application/manifest+json",
  ".mp3": "audio/mpeg", ".flac": "audio/flac", ".ogg": "audio/ogg", ".zip": "application/zip",
};
http.createServer((req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.join(root, p);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const nf = path.join(root, "404.html");
      if (fs.existsSync(nf)) { res.writeHead(404, { "content-type": "text/html" }); return fs.createReadStream(nf).pipe(res); }
      res.writeHead(404); return res.end("not found");
    }
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
}).listen(port, "127.0.0.1", () => console.log("serving", root, "on", port));
