// Rend l'espace gérante installable comme une appli. Rien n'est mis en cache :
// on laisse passer toutes les requêtes, sauf un petit message si on n'a pas de connexion.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    "<meta name=viewport content='width=device-width'><body style='font:18px system-ui;padding:40px;text-align:center'><h2>Pas de connexion</h2><p>Vérifie le wifi ou la 4G, puis réessaie.</p></body>",
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
