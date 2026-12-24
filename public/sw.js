const CACHE = "pinball-knight-v1";

const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
];

const GAME_ASSETS = [
  "./assets/bg_castle_ramparts.jpg",
  "./assets/bg_lava_forge.jpg",
  "./assets/bg_frozen_crypt.jpg",
  "./assets/tile_stone.jpg",
  "./assets/tile_wood.jpg",
  "./assets/knight_run.png",
  "./assets/knight_run_1.png",
  "./assets/knight_run_2.png",
  "./assets/knight_run_3.png",
  "./assets/knight_run_4.png",
  "./assets/knight_slash.png",
  "./assets/knight_swing_1.png",
  "./assets/knight_swing_2.png",
  "./assets/knight_swing_3.png",
  "./assets/knight_ball.png",
  "./assets/enemy_skeleton.png",
  "./assets/enemy_skeleton_1.png",
  "./assets/enemy_skeleton_2.png",
  "./assets/enemy_goblin.png",
  "./assets/enemy_goblin_1.png",
  "./assets/enemy_goblin_2.png",
  "./assets/boss_skeleton_king.png",
  "./assets/boss_goblin_king.png",
  "./assets/boss_magma_golem.png",
  "./assets/coin.png",
  "./assets/chest.png",
  "./assets/bumper_mushroom.png",
  "./assets/playfield_courtyard.jpg",
  "./assets/playfield_lava_forge.jpg",
  "./assets/playfield_frozen_crypt.jpg",
];

function isHtmlRequest(request) {
  if (request.mode === "navigate") return true;
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html");
}

async function putOk(cache, url, response) {
  if (response && response.ok) await cache.put(url, response);
}

async function precacheIndexBundles(cache) {
  const index = await fetch("./index.html", { cache: "no-store" });
  if (!index.ok) return;
  const html = await index.clone().text();
  await cache.put("./index.html", index.clone());
  await cache.put("./", index.clone());
  const urls = [...html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)].map((match) => match[1]);
  await Promise.all(
    urls.map(async (url) => {
      if (!url.startsWith("./assets/") && !url.endsWith(".css") && !url.endsWith(".js")) return;
      try {
        await putOk(cache, url, await fetch(url));
      } catch {
        // Bundle fetch can fail during a partial deploy; runtime caching fills the gap.
      }
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        [...SHELL, ...GAME_ASSETS].map(async (url) => {
          try {
            await putOk(cache, url, await fetch(url));
          } catch {
            // Keep installing even if one optional asset is briefly unavailable.
          }
        }),
      );
      try {
        await precacheIndexBundles(cache);
      } catch {
        // Navigation fallback still works from the shell cache when present.
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) {
      await cache.put("./index.html", fresh.clone());
      await cache.put("./", fresh.clone());
    }
    return fresh;
  } catch {
    return (
      (await cache.match("./index.html")) ||
      (await cache.match("./")) ||
      (await caches.match(request)) ||
      Response.error()
    );
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const fetching = fetch(request)
    .then(async (fresh) => {
      if (fresh && fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    })
    .catch(() => null);
  if (cached) {
    void fetching;
    return cached;
  }
  const fresh = await fetching;
  return fresh || Response.error();
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isHtmlRequest(request)) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});
