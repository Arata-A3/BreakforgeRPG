// オフラインでも遊べるようにするサービスワーカー。
// ページ類はネットワーク優先（ブラウザの保存分を使わずに取る）で、つながらないときだけ保存分を返す。
const CACHE = 'breakforgerpg-v0.45';
const FILES = [
  './',
  'index.html',
  'css/style.css',
  'js/version-history.js',
  'js/sprites.js',
  'js/icons.js',
  'js/audio.js',
  'js/data.js',
  'js/deep.js',
  'js/save-store.js',
  'js/codex.js',
  'js/app.js',
  'version.json',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png'
];

// 絵の画像の一覧は js/sprites.js から読む（tools/art/art.py build で作る）
importScripts('js/sprites.js');
const ART_FILES = (self.BF_SPRITES && self.BF_SPRITES.files) || [];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.concat(ART_FILES).map((f) => new Request(f, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

// 古い保存は、このゲームの名前で始まるものだけを消す（同じドメインのほかのアプリの保存は消さない）
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('breakforgerpg-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // navigate のリクエストは init 付きで作り直せないので、URL から作る
  const fresh = req.mode === 'navigate'
    ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })
    : new Request(req, { cache: 'no-cache' });
  e.respondWith(
    fetch(fresh)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined))
        .then((hit) => hit || Response.error()))
  );
});
