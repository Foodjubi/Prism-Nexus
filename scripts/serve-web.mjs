import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const base = path.resolve("dist");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};
http
  .createServer((req, res) => {
    let file = path.resolve(
      base,
      "." + decodeURIComponent((req.url ?? "/").split("?")[0]),
    );
    if (!file.startsWith(base + path.sep) && file !== base) {
      res.writeHead(403);
      return res.end();
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory())
      file = path.join(base, "index.html");
    res.setHeader(
      "content-type",
      mime[path.extname(file)] ?? "application/octet-stream",
    );
    fs.createReadStream(file).pipe(res);
  })
  .listen(Number(process.env.PORT ?? 8080), "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + String(process.env.PORT ?? 8080)),
  );
