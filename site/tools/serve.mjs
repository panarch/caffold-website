import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../dist/", import.meta.url);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".mp4":"video/mp4", ".webm":"video/webm",
  ".xml":"application/xml; charset=utf-8",
};

export function preview(port = 0, fonts) {
  const server = createServer(async (req, res) => {
    try {
      const {pathname, search} = new URL(req.url, "http://localhost");
      const directory = !extname(pathname);
      const path = directory ? pathname.replace(/\/?$/, "/index.html") : pathname;
      const file = new URL("." + path, root);
      const type = types[extname(path)];
      if (!type || !file.href.startsWith(root.href)) throw new Error("Invalid path");
      let body = fonts?.assets.get(path);
      if (!body) {
        // Also enforce URL case on case-insensitive development volumes.
        if (await realpath(file) !== fileURLToPath(file)) throw new Error("Invalid path");
        if (directory && !pathname.endsWith("/")) {
          res.writeHead(308, {Location: pathname + "/" + search}).end();
          return;
        }
        body = await readFile(file);
        if (fonts && path.endsWith("/index.html")) body = fonts.localize(body);
      }
      res.writeHead(200, {
        "Content-Type": type,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Content-Length": body.length,
      });
      res.end(body);
    } catch {
      const body = await readFile(new URL("404.html",root)).catch(() => "Not found");
      res.writeHead(404, {"Content-Type": types[".html"], "Cache-Control": "no-cache"}).end(body);
    }
  });
  return server.listen(port, "127.0.0.1");
}

if (import.meta.main) {
  const server = preview(Number(process.argv[2] ?? 0));
  server.on("listening", () => console.log(`http://127.0.0.1:${server.address().port}/ko/`));
}
