const CACHE = 's2-learning-v1';

const ASSETS = [
    './index.html',
    './manifest.json',
    './css/main.css',
    './css/mini-dark.min.css',
    './css/mini-nord.css',
    './js/model/topics.js',
    './js/model/users.js',
    './js/view/common.js',
    './js/view/index.js',
    './js/sw-register.js',
    './img/logo.png',
    './img/icon-192.png',
    './img/icon-512.png',
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE).then(cache => cache.addAll(ASSETS))
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
        )
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    if (!event.request.url.startsWith(self.location.origin)) return;

    event.respondWith(
        caches.match(event.request).then(cached => cached || fetch(event.request))
    );
});
