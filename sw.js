/* Offline support. The app shell is saved at install; audio and photos as they are first used. */
const CACHE = "soulful-japa-674805ab9982";
/* Audio and photos keep their own cache, so an update does not download them again. */
const MEDIA = "soulful-japa-media-007d987e6d0c";
const SHELL = ["./", "index.html", "manifest.webmanifest", "update.js", "css/app.css", "fonts/Cormorant-Italic.woff2", "fonts/Cormorant.woff2", "fonts/Inter.woff2", "fonts/OFL-Cormorant.txt", "fonts/OFL-Inter.txt", "fonts/OFL-Tiro.txt", "fonts/TiroDevanagari.woff2", "icons/icon-192.png", "icons/icon-512.png", "js/app.js", "js/chant.js", "js/content.js", "js/content_hi.js", "js/engine.js", "js/guides.js", "js/i18n.js", "js/screens.js", "js/store.js", "js/ui.js", "js/voice.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("soulful-japa-") && k !== CACHE && k !== MEDIA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function full(url) {
  const cache = await caches.open(/\/(audio|photos)\//.test(new URL(url).pathname) ? MEDIA : CACHE);
  const hit = await cache.match(url, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(url);
  if (res.status === 200) await cache.put(url, res.clone());
  return res;
}

/* Audio players ask for byte ranges, which have to be cut from the saved whole file. */
async function ranged(request) {
  const res = await full(request.url);
  if (res.status !== 200) return res;
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get("range"));
  if (!m) return res;
  const blob = await res.blob();
  let start = m[1] ? Number(m[1]) : Math.max(0, blob.size - Number(m[2]));
  let end = m[1] && m[2] ? Math.min(Number(m[2]), blob.size - 1) : blob.size - 1;
  if (start >= blob.size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + blob.size } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": res.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + start + "-" + end + "/" + blob.size,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(r.headers.has("range") ? ranged(r) : full(r.url));
});
