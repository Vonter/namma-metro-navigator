/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />

import { build, files, prerendered, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;

const CACHE = `namma-metro-${version}`;

// Everything needed to run the app fully offline: hashed JS/CSS (which bundle the
// timetable data), static assets, and the prerendered app shell. The large source
// GTFS archive is intentionally excluded — it is only used at build time.
const PRECACHE = [...build, ...files.filter((path) => !path.endsWith('.zip')), ...prerendered];

const APP_SHELL = prerendered.includes('/') ? '/' : (prerendered[0] ?? '/');

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			// Cache each asset individually so one failure can't abort the whole install.
			await Promise.all(PRECACHE.map((path) => cache.add(path).catch(() => undefined)));
			await sw.skipWaiting();
		})()
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== location.origin) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);

			// Page navigations (including query-param routes like /?s=…) are all served by
			// the single prerendered app shell, so return it straight from the cache.
			if (request.mode === 'navigate') {
				const shell = await cache.match(APP_SHELL);
				if (shell) return shell;
			}

			// Precached and previously-seen assets: cache first for instant, offline loads.
			const cached = await cache.match(request);
			if (cached) return cached;

			// Anything else: go to the network and cache successful same-origin responses.
			try {
				const response = await fetch(request);
				if (response.ok && response.type === 'basic') {
					cache.put(request, response.clone());
				}
				return response;
			} catch {
				const shell = await cache.match(APP_SHELL);
				if (shell) return shell;
				throw new Error('Offline and no cached response available');
			}
		})()
	);
});
