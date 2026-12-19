import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { pathToFileURL } from "node:url";
export function server(root = "dist") {
  const types = {
    ".js": "text/javascript",
    ".json": "application/json",
    ".css": "text/css",
    ".html": "text/html",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".woff2": "font/woff2",
    ".webmanifest": "application/manifest+json",
  };
  return createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    let path = url.pathname.replace(/^\/LittleTally\//, "/");
    if (path === "/") path = "/index.html";
    const file = resolve(root, "." + path);
    try {
      if (!file.startsWith(resolve(root) + sep)) throw Error();
      const body = await readFile(file);
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "text/plain",
        "Cache-Control": "no-cache",
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  server().listen(4397, "127.0.0.1", () =>
    console.log("http://127.0.0.1:4397/LittleTally/"),
  );
