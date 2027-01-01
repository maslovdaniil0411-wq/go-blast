// Хранит игру в памяти телефона, чтобы она открывалась без интернета.
// Сам ничего не обновляет: новую версию скачивает игра (js/update.js), когда игрок нажал «Обновить».
// Записка «current» в кэше goblast-meta говорит, какой набор файлов сейчас рабочий.
const META = 'goblast-meta';
async function current() {
  const note = await (await caches.open(META)).match('current'), name = note && await note.text();
  return name && await caches.has(name) ? name : null;
}
self.addEventListener('install', e => e.waitUntil((async () => {
  if (!await current()) {
    const info = await (await fetch('version.json', { cache: 'reload' })).json(), name = 'goblast-v' + info.version, c = await caches.open(name);
    await c.addAll(Object.keys(info.files).map(f => new Request(f, { cache: 'reload' })));
    await c.put('version.json', new Response(JSON.stringify(info)));
    await (await caches.open(META)).put('current', new Response(name));
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const name = await current();
  for (const k of await caches.keys()) if (k !== META && k !== name) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // запросы с пометкой fresh — это проверка и скачивание обновления, им нужен сайт
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('fresh')) return;
  e.respondWith((async () => {
    const name = await current(), hit = name && await (await caches.open(name)).match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
