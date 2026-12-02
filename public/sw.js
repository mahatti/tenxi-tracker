// Service worker TensiTrack: agar aplikasi yang sudah dipasang tetap bisa dibuka tanpa internet.
// - Halaman: ambil dari jaringan dulu; salinan tersimpan hanya dipakai saat offline (tidak pernah basi).
// - File /_next/static: namanya berubah setiap deploy, jadi aman disimpan permanen.
// - Permintaan ke domain lain (Supabase) tidak disentuh: data selalu langsung dari server.
const CACHE = "tensitrack-v1";
const MAX_ENTRIES = 120;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add("/")).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  // Hapus yang paling lama disimpan (urutan penyisipan); halaman "/" selalu dipertahankan
  const old = keys.filter((r) => new URL(r.url).pathname !== "/").slice(0, Math.max(0, keys.length - MAX_ENTRIES));
  await Promise.all(old.map((r) => cache.delete(r)));
}

async function networkFirstPage(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put("/", res.clone()); // satu halaman saja (aplikasi satu halaman)
    return res;
  } catch {
    return (await cache.match("/")) || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request, res.clone());
    trim(cache);
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith("/_next/static/") || /\.(png|ico|webmanifest)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
  }
});
