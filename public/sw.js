importScripts("/controller/controller.sw.js");

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);

self.addEventListener("fetch", (event) => {
  if (self.$scramjetController && self.$scramjetController.shouldRoute(event)) {
    event.respondWith(
      Promise.resolve(self.$scramjetController.route(event)).then((res) => {
        if (!res || res.type === "opaque" || res.status === 0) return res;
        const headers = new Headers(res.headers);
        headers.delete("x-frame-options");
        headers.delete("content-security-policy");
        headers.delete("content-security-policy-report-only");
        headers.delete("cross-origin-opener-policy");
        headers.set("cross-origin-embedder-policy", "credentialless");
        headers.set("cross-origin-resource-policy", "cross-origin");
        return new Response(NULL_BODY_STATUSES.has(res.status) ? null : res.body, {
          status: res.status,
          statusText: res.statusText,
          headers
        });
      })
    );
  }
});
