// Обновления с сайта: узнать о новой версии, скачать изменившиеся файлы, переключиться на неё.
const Update = (() => {
  const fresh = f => `${f}${f.includes('?') ? '&' : '?'}fresh=${Date.now()}`;
  const json = async (url, opt) => { const r = await fetch(url, opt); if (!r.ok) throw Error(r.status); return r.json(); };
  let now = null, next = null;

  // Установленная версия: лежит в памяти телефона вместе с игрой
  const installed = async () => (now ??= await json('version.json'));

  // version — скрытый счётчик обновлений, игрок видит name («1.0»).
  // Возвращает { version, items, size } или null, если обновляться не на что
  async function check() {
    if (!navigator.onLine || !navigator.serviceWorker.controller) return null;
    const mine = await installed(), site = await json(fresh('version.json'), { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!(site.version > mine.version)) return null;
    const changed = Object.keys(site.files).filter(f => site.files[f].hash !== mine.files[f]?.hash);
    next = { ...site, changed };
    // Сколько бы обновлений игрок ни пропустил, показываем только новинки последнего
    return { version: site.version, items: site.log[0].items, size: changed.reduce((s, f) => s + site.files[f].size, 0) };
  }

  const hash = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

  // Новая версия собирается рядом со старой. Если что-то сорвётся, старая останется рабочей
  async function install(progress) {
    const { changed, ...info } = next, name = 'goblast-v' + info.version, total = changed.reduce((s, f) => s + info.files[f].size, 0) || 1;
    await caches.delete(name);
    const meta = await caches.open('goblast-meta'), old = await caches.open(await (await meta.match('current')).text()), c = await caches.open(name);
    let done = 0;
    try {
      for (const f of Object.keys(info.files)) {
        const kept = !changed.includes(f) && await old.match(f);
        if (kept) { await c.put(f, kept); continue; }
        const r = await fetch(fresh(f), { cache: 'no-store', signal: AbortSignal.timeout(60000) }); if (!r.ok) throw Error(f);
        const body = await r.arrayBuffer(); if (await hash(body) !== info.files[f].hash) throw Error('Файл повреждён: ' + f);
        await c.put(f, new Response(body, { headers: { 'content-type': r.headers.get('content-type') || '' } }));
        progress((done += info.files[f].size) / total);
      }
      await c.put('version.json', new Response(JSON.stringify(info)));
    } catch (e) { await caches.delete(name); throw e; }
    await meta.put('current', new Response(name));
  }

  // После перезапуска убираем файлы прошлой версии
  async function tidy() {
    const note = await (await caches.open('goblast-meta')).match('current'); if (!note) return;
    const name = await note.text(); for (const k of await caches.keys()) if (k !== 'goblast-meta' && k !== name) await caches.delete(k);
  }
  return { installed, check, install, tidy };
})();
