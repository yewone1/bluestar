// 여행 기록 앱의 오프라인 도우미.
// 해외에서 인터넷이 없거나 느려도 바로 열리도록, 저장해 둔 화면을 먼저 띄우고
// 인터넷이 되면 뒤에서 새 화면을 받아 둬요(다음에 열 때 반영). 여행 기록 데이터는 여기서 다루지 않아요.
const CACHE = 'travel-shell-v10';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;   // 지도 같은 바깥 주소는 건드리지 않음
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const key = req.mode === 'navigate' && new URL(req.url).pathname.endsWith('/') ? './index.html' : req;
      const cached = await cache.match(key, { ignoreSearch: true });
      const fresh = fetch(req).then(res => {
        if (res.ok) cache.put(key, res.clone());
        return res;
      }).catch(() => null);
      if (cached) { e.waitUntil(fresh); return cached; }
      return (await fresh) || cache.match('./index.html');
    })
  );
});
