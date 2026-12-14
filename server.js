// Local / self-hosted server. Serves public/ and runs the same handlers in api/ that Vercel runs.
// Usage: npm start   (reads .env)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const ROUTES = new Set(["state", "done", "photo", "auth", "goals"]);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
const MAX_BODY = 4_500_000; // same as Vercel's limit

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error("too large"), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function decorate(res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); return res; };
  res.send = (b) => { res.end(b); return res; };
  return res;
}

createServer(async (req, res) => {
  decorate(res);
  const url = new URL(req.url, "http://localhost");
  try {
    const m = /^\/api\/([a-z]+)\/?$/.exec(url.pathname);
    if (m && ROUTES.has(m[1])) {
      req.query = Object.fromEntries(url.searchParams);
      const raw = ["POST", "PUT", "PATCH"].includes(req.method) ? await readBody(req) : null;
      req.body = raw && raw.length && /json/.test(req.headers["content-type"] || "") ? JSON.parse(raw) : undefined;
      const { default: handler } = await import(`./api/${m[1]}.js`);
      return await handler(req, res);
    }
    if (url.pathname.startsWith("/api/")) return res.status(404).json({ error: "Not found" });
    const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const file = normalize(join(root, "public", rel));
    if (!file.startsWith(join(root, "public"))) return res.status(403).send("Forbidden");
    const body = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
    res.end(body);
  } catch (e) {
    if (e.code === "ENOENT") return res.status(404).send("Not found");
    if (e.code === 413) return res.status(413).json({ error: "Too large" });
    if (e instanceof SyntaxError) return res.status(400).json({ error: "Bad JSON" });
    console.error(e);
    if (!res.headersSent) res.status(500).json({ error: "Server error" });
  }
}).listen(PORT, () => console.log(`Bucket list deck on http://localhost:${PORT}`));
