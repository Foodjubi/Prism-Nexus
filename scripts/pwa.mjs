import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const dir = "dist";
const walk = (d) =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((f) =>
      f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)],
    );
fs.copyFileSync("assets/icon.png",dir+"/app-icon.png");
const icon=dir+"/app-icon.png";
const manifest = {
  name: "Prism Nexus",
  short_name: "Prism Nexus",
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#F4F3F1",
  theme_color: "#F4F3F1",
  orientation: "portrait",
  icons: icon
    ? [
        {
          src: "/" + icon.slice(dir.length + 1),
          sizes: "512x512",
          type: "image/png",
        },
      ]
    : [],
};
fs.writeFileSync(dir + "/manifest.json", JSON.stringify(manifest));
let index = fs.readFileSync(dir + "/index.html", "utf8");
index = index
  .replace(
    "</head>",
    '<link rel="manifest" href="/manifest.json"><meta name="theme-color" content="#F4F3F1"></head>',
  )
  .replace(
    "</body>",
    '<script>if("serviceWorker"in navigator){navigator.serviceWorker.register("/sw.js").catch(console.warn);}</script></body>',
  );
fs.writeFileSync(dir + "/index.html", index);
const list = walk(dir)
  .filter((p) => !p.endsWith("/sw.js"))
  .map((p) => "/" + p.slice(dir.length + 1));
const hash = crypto.createHash("sha256");
for (const p of list) hash.update(fs.readFileSync(dir + p));
const version = "prism-" + hash.digest("hex").slice(0, 16);
fs.writeFileSync(
  dir + "/sw.js",
  `const CACHE=${JSON.stringify(version)},FILES=${JSON.stringify(list)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('prism-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('/index.html'):Response.error())));});`,
);
console.log("PWA offline assets:", list.length);
