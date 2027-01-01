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
  const page = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || url.origin !== location.origin || (url.searchParams.has('fresh') && !page)) return;
  e.respondWith((async () => {
    const name = await current(), hit = name && await (await caches.open(name)).match(page ? './' : e.request, { ignoreSearch: true });
    // страницу по ссылке с ?fresh и файлы другой сборки берём с сайта, чтобы не смешать старое с новым
    const v = url.searchParams.get('v'), site = page ? url.searchParams.has('fresh') : v && name !== 'goblast-v' + v;
    if (hit && site) { try { const r = await fetch(e.request); if (r.ok) return r; } catch { /* нет связи */ } }
    return hit || fetch(e.request);
  })());
});
