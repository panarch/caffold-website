import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const root = new URL("../dist/", import.meta.url);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".mp4":"video/mp4", ".webm":"video/webm",
};

export function preview(port = 0, overrides = new Map()) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      const page = /^\/(?:[a-z]{2}(?:-Han[st])?\/(?:[a-z0-9-]+\/?){0,2})?$/.test(path);
      const file = new URL(page ? "index.html" : "." + path, root);
      const type = types[extname(file.pathname)];
      if (!type || !file.href.startsWith(root.href)) throw new Error("Invalid path");
      const body = overrides.get(page ? "/index.html" : path) ?? await readFile(file);
      res.writeHead(200, {
        "Content-Type": type,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Content-Length": body.length,
      });
      res.end(body);
    } catch {
      res.writeHead(404).end("Not found");
    }
  });
  return server.listen(port, "127.0.0.1");
}

if (import.meta.main) {
  const server = preview(Number(process.argv[2] ?? 0));
  server.on("listening", () => console.log(`http://127.0.0.1:${server.address().port}/ko/`));
}
