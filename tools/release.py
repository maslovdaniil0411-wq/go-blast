#!/usr/bin/env python3
"""Готовит новую версию игры: python3 tools/release.py "Первое изменение." "Второе изменение."
Каждое изменение — отдельный пункт списка в окне обновления: что именно добавилось и где это найти.
Поднимает скрытый счётчик version в web/version.json и записывает размер и отпечаток каждого файла."""
import hashlib, json, pathlib, re, sys

web = pathlib.Path(__file__).resolve().parent.parent / 'web'
out = web / 'version.json'
items = [a.strip() for a in sys.argv[1:] if a.strip()]
if not items: sys.exit('Напишите, что нового: каждое изменение отдельным параметром')
last = json.loads(out.read_text()) if out.exists() else {'version': 7}
version = last['version'] + 1
shown = '1.0'  # номер, который видит игрок: при обновлениях не меняем
# Номер версии в адресах файлов: иначе сразу после обновления браузер покажет старые файлы из своей памяти
page = web / 'index.html'
page.write_text(re.sub(r'((?:href|src)="(?:style\.css|manifest\.webmanifest|js/\w+\.js))(?:\?v=\d+)?"', rf'\g<1>?v={version}"', page.read_text()))
files = {}
for p in sorted(web.rglob('*')):
    name = p.relative_to(web).as_posix()
    if p.is_file() and name not in ('version.json', 'sw.js'):
        data = p.read_bytes()
        files['./' if name == 'index.html' else name] = {'size': len(data), 'hash': hashlib.sha256(data).hexdigest()[:16]}
# В log только последнее обновление: пропущенные игроку не показываем. notes читает окно в сборках до 13
log = [{'version': version, 'items': items}]
out.write_text(json.dumps({'version': version, 'name': shown, 'notes': ' '.join(items), 'log': log, 'files': files}, ensure_ascii=False, indent=1))
print('сборка', version, 'версия', shown, 'файлов', len(files))
