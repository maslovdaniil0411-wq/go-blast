// Правила игры. Здесь нет ничего про экран, поэтому файл проверяется тестами в Node.
const Logic = (() => {
  const N = 8;

  // [рисунок, вес]: чем больше вес, тем чаще выпадает фигура
  const DEFS = [
    ['##', 3], ['#/#', 3], ['###', 5], ['#/#/#', 5], ['####', 5], ['#/#/#/#', 5],
    ['#####', 3], ['#/#/#/#/#', 3], ['##/##', 7], ['###/###', 5], ['##/##/##', 5], ['###/###/###', 4],
    ['#./##', 4], ['.#/##', 4], ['##/#.', 4], ['##/.#', 4],
    ['#./#./##', 3], ['.#/.#/##', 3], ['##/#./#.', 3], ['##/.#/.#', 3],
    ['#../###', 3], ['..#/###', 3], ['###/#..', 3], ['###/..#', 3],
    ['#../#../###', 2], ['..#/..#/###', 2], ['###/#../#..', 2], ['###/..#/..#', 2],
    ['.#./###', 3], ['###/.#.', 3], ['#./##/#.', 3], ['.#/##/.#', 3],
    ['##./.##', 2], ['.##/##.', 2], ['#./##/.#', 2], ['.#/##/#.', 2],
    ['#./.#', 1], ['.#/#.', 1],
  ];

  const SHAPES = DEFS.map(([txt, weight]) => {
    const rows = txt.split('/');
    const cells = [];
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') cells.push([x, y]); }));
    return { w: rows[0].length, h: rows.length, cells, weight };
  });

  const emptyBoard = () => new Array(N * N).fill(0);

  function canPlace(board, shape, x, y) {
    if (x < 0 || y < 0 || x + shape.w > N || y + shape.h > N) return false;
    for (const [cx, cy] of shape.cells) if (board[(y + cy) * N + x + cx]) return false;
    return true;
  }

  function fitsAnywhere(board, shape) {
    for (let y = 0; y <= N - shape.h; y++)
      for (let x = 0; x <= N - shape.w; x++) if (canPlace(board, shape, x, y)) return true;
    return false;
  }

  function fullLines(board) {
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      let r = true, c = true;
      for (let j = 0; j < N; j++) {
        if (!board[i * N + j]) r = false;
        if (!board[j * N + i]) c = false;
      }
      if (r) rows.push(i);
      if (c) cols.push(i);
    }
    return { rows, cols, count: rows.length + cols.length };
  }

  // Ставит фигуру, убирает заполненные линии и возвращает новое поле
  function place(board, shape, x, y, value) {
    const filled = board.slice();
    for (const [cx, cy] of shape.cells) filled[(y + cy) * N + x + cx] = value;
    const lines = fullLines(filled);
    const next = filled.slice();
    const cleared = new Set();
    for (const r of lines.rows) for (let i = 0; i < N; i++) cleared.add(r * N + i);
    for (const c of lines.cols) for (let i = 0; i < N; i++) cleared.add(i * N + c);
    for (const i of cleared) next[i] = 0;
    return { filled, next, lines, cleared: [...cleared] };
  }

  // Очки: 1 за кубик, 10/30/60/100... за линии, умноженные на комбо, 300 за чистое поле
  function points(shape, lineCount, combo, boardEmpty) {
    const lines = 10 * lineCount * (lineCount + 1) / 2;
    return shape.cells.length + lines * Math.max(1, combo) + (boardEmpty ? 300 : 0);
  }

  // Можно ли поставить все фигуры в каком-нибудь порядке
  function solvable(board, ids, budget) {
    if (!ids.length) return true;
    for (let k = 0; k < ids.length; k++) {
      if (ids.indexOf(ids[k]) !== k) continue;
      const shape = SHAPES[ids[k]];
      const rest = ids.filter((_, i) => i !== k);
      for (let y = 0; y <= N - shape.h; y++)
        for (let x = 0; x <= N - shape.w; x++) {
          if (!canPlace(board, shape, x, y)) continue;
          if (--budget.n < 0) return false;
          if (solvable(place(board, shape, x, y, 1).next, rest, budget)) return true;
        }
    }
    return false;
  }

  // Случайная фигура. Чем теснее на поле, тем чаще маленькие и реже громоздкие
  function randomShape(rnd, crowd) {
    const w = SHAPES.map(s => { const n = s.cells.length; return s.weight * (n <= 3 ? 1 + crowd : n >= 5 ? 1 - .75 * crowd : 1); });
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i;
    return w.length - 1;
  }
  const bulky = i => SHAPES[i].cells.length >= 5;

  // Ход обычного игрока: прижимает фигуру к соседям, любит линии, но выбирает не идеально
  function casualMove(board, shape, rnd) {
    let best = null, top = -1e9;
    for (let y = 0; y <= N - shape.h; y++)
      for (let x = 0; x <= N - shape.w; x++) {
        if (!canPlace(board, shape, x, y)) continue;
        let v = rnd() * 4;
        for (const [cx, cy] of shape.cells) {
          const a = x + cx, b = y + cy;
          if (!a || board[b * N + a - 1]) v++; if (a === N - 1 || board[b * N + a + 1]) v++;
          if (!b || board[(b - 1) * N + a]) v++; if (b === N - 1 || board[(b + 1) * N + a]) v++;
        }
        if (v > top) { top = v; best = [x, y]; }
      }
    return best && place(board, shape, best[0], best[1], 1).next;
  }

  // Пробуем тройку много раз руками обычного игрока: ok — как часто встали все три фигуры, left — сколько кубиков осталось
  function rehearse(board, ids, rnd, tries) {
    let ok = 0, left = 0;
    for (let t = 0; t < tries; t++) {
      let b = board; const rest = ids.slice();
      while (b && rest.length) b = casualMove(b, SHAPES[rest.splice(rnd() * rest.length | 0, 1)[0]], rnd);
      if (b) { ok++; left += b.filter(Boolean).length; } else left += N * N;
    }
    return { ok: ok / tries, left: left / tries };
  }

  // Тройка фигур. Раздаём такую, которую можно поставить, даже играя неидеально.
  // mercy = 1 в начале партии: игра почти не даёт проиграть и помогает расчистить поле. К 2500 очкам помощь сходит на нет
  function deal(board, rnd = Math.random, score = 0) {
    const fill = board.filter(Boolean).length / (N * N), crowd = Math.min(1, Math.max(0, (fill - .25) / .35));
    const mercy = Math.max(0, 1 - score / 2500), need = .5 + .5 * mercy, picks = 1 + Math.round(9 * mercy * crowd);
    let best = null, good = 0;
    for (let t = 0; t < 14 + 26 * mercy; t++) {
      const c = t < 8 ? crowd : 1, ids = [randomShape(rnd, c), randomShape(rnd, c), randomShape(rnd, c)];
      if (ids.filter(bulky).length > 1 || (ids[0] === ids[1] && ids[1] === ids[2])) continue;
      const r = { ids, ...rehearse(board, ids, rnd, 10 + Math.round(14 * mercy)) }, pass = r.ok >= need;
      if (!r.ok) continue;
      // сначала важна надёжность тройки, среди надёжных — насколько чище станет поле
      if (!best || (pass ? !best.pass || r.left < best.left : !best.pass && r.ok > best.ok)) best = { ...r, pass };
      if (pass && ++good >= picks) break;
    }
    if (best) return best.ids;
    // совсем тесно: ищем хотя бы одну тройку, которую реально поставить целиком
    let spare = null, ids;
    for (let t = 0; t < 40; t++) {
      ids = [randomShape(rnd, 1), randomShape(rnd, 1), randomShape(rnd, 1)];
      if (solvable(board, ids, { n: 1200 })) return ids;
      if (!spare && ids.some(i => fitsAnywhere(board, SHAPES[i]))) spare = ids;
    }
    return spare || ids;
  }

  return { N, SHAPES, emptyBoard, canPlace, fitsAnywhere, fullLines, place, points, deal, solvable };
})();
if (typeof module !== 'undefined') module.exports = Logic;
