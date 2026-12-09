// 퍼렁별여행 오프라인 도우미.
// 화면(index.html)은 인터넷이 되면 항상 새로 받아 와서, 고친 내용이 앱을 열자마자 보여요.
// 인터넷이 없거나 3초 안에 안 오면 저장해 둔 화면을 띄워요(해외에서도 열리게).
// 아이콘 같은 나머지 파일은 저장해 둔 걸 먼저 쓰고 뒤에서 새로 받아 둬요. 여행 기록 데이터는 여기서 다루지 않아요.
const CACHE = 'travel-shell-v13';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fetchFresh(req, key, cache) {
  return fetch(req, { cache: 'no-store' }).then(res => {
    if (res.ok) cache.put(key, res.clone());
    return res;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 지도 같은 바깥 주소는 건드리지 않음
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/index.html');
  e.respondWith(caches.open(CACHE).then(async cache => {
    if (isPage) {
      const key = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html') ? './index.html' : req;
      const fresh = fetchFresh(req, key, cache);
      const timeout = new Promise(r => setTimeout(r, 3000, null));
      const res = await Promise.race([fresh.catch(() => null), timeout]);
      if (res) return res;
      const cached = await cache.match(key, { ignoreSearch: true });
      return cached || fresh;
    }
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetchFresh(req, req, cache).catch(() => null);
    if (cached) { e.waitUntil(fresh); return cached; }
    return (await fresh) || Response.error();
  }));
});
