/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { matchPrecache, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: any }

self.skipWaiting()
clientsClaim()

// Precache the built assets. directoryIndex/cleanURLs are disabled so "/" is
// never answered from the precache while online (see below).
precacheAndRoute(self.__WB_MANIFEST, { directoryIndex: '', cleanURLs: false })

// Navigations are network-first, bypassing the HTTP cache, so the server (or any proxy in front of it)
// always sees them and can respond normally - including redirects, which redirect:'manual' hands back to the browser to follow.
// The precached shell is only used when the network is unreachable.
registerRoute(
  new NavigationRoute(async ({ request }) => {
    try {
      return await fetch(request, { redirect: 'manual', cache: 'no-store' })
    } catch {
      return (await matchPrecache('/index.html')) ?? Response.error()
    }
  }),
)
