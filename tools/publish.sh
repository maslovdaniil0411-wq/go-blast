#!/bin/bash
# Выкладывает папку web в ветку gh-pages: оттуда игру раздаёт GitHub Pages.
# Дополнительные строки к описанию коммита можно передать первым параметром.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(python3 -c "import json;print(json.load(open('web/version.json'))['version'])")
export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git --work-tree=web add -A .
nojekyll=$(git hash-object -w --stdin </dev/null)
git update-index --add --cacheinfo "100644,$nojekyll,.nojekyll"
tree=$(git write-tree)
parent=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
[ -z "$parent" ] || git fetch -q origin gh-pages
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Go Blast, версия $version${1:-}")
git push origin "$commit:refs/heads/gh-pages"
