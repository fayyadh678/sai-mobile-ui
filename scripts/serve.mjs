import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve("out");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain", ".json": "application/json" };
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  try {
    const path = resolve(root, `.${decodeURIComponent(new URL(req.url, "http://localhost").pathname)}`);
    if (path !== root && !path.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    let file = path;
    try { if ((await stat(file)).isDirectory()) file = resolve(file, "index.html"); } catch {}
    let body;
    try { body = await readFile(file); }
    catch {
      file = resolve(root, "404.html");
      body = await readFile(file);
      res.statusCode = 404;
    }
    res.setHeader("Content-Type", mime[extname(file)] || "application/octet-stream");
    res.end(body);
  } catch {
    res.writeHead(400).end("Bad request");
  }
}).listen(port, "0.0.0.0", () => console.log(`SAI preview: http://localhost:${port}`));
