import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = process.cwd();
const types = { ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png" };
createServer(async (req, res) => {
  try {
    const path = req.url === "/" ? "/preview/index.html" : req.url.split("?")[0];
    const file = join(root, path);
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(4173, "127.0.0.1", () => {
  console.log("Preview: http://127.0.0.1:4173");
});
