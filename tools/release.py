#!/usr/bin/env python3
"""Готовит новую версию игры: python3 tools/release.py "Что нового".
Поднимает номер в web/version.json и записывает размер и отпечаток каждого файла."""
import hashlib, json, pathlib, re, sys

web = pathlib.Path(__file__).resolve().parent.parent / 'web'
out = web / 'version.json'
version = json.loads(out.read_text())['version'] + 1 if out.exists() else 8
# Номер версии в адресах файлов: иначе сразу после обновления браузер покажет старые файлы из своей памяти
page = web / 'index.html'
page.write_text(re.sub(r'((?:href|src)="(?:style\.css|js/\w+\.js))(?:\?v=\d+)?"', rf'\g<1>?v={version}"', page.read_text()))
files = {}
for p in sorted(web.rglob('*')):
    name = p.relative_to(web).as_posix()
    if p.is_file() and name not in ('version.json', 'sw.js'):
        data = p.read_bytes()
        files['./' if name == 'index.html' else name] = {'size': len(data), 'hash': hashlib.sha256(data).hexdigest()[:16]}
out.write_text(json.dumps({'version': version, 'notes': sys.argv[1], 'files': files}, ensure_ascii=False, indent=1))
print('версия', version, 'файлов', len(files))
