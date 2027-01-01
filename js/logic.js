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
  const TOTAL = SHAPES.reduce((s, p) => s + p.weight, 0);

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

  function randomShape(rnd) {
    let r = rnd() * TOTAL;
    for (let i = 0; i < SHAPES.length; i++) if ((r -= SHAPES[i].weight) < 0) return i;
    return SHAPES.length - 1;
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

  // Тройка фигур. Подбираем такую, которую реально поставить целиком
  function deal(board, rnd = Math.random) {
    let spare = null, ids;
    for (let t = 0; t < 40; t++) {
      ids = [randomShape(rnd), randomShape(rnd), randomShape(rnd)];
      if (solvable(board, ids, { n: 1200 })) return ids;
      if (!spare && ids.some(i => fitsAnywhere(board, SHAPES[i]))) spare = ids;
    }
    return spare || ids;
  }

  return { N, SHAPES, emptyBoard, canPlace, fitsAnywhere, fullLines, place, points, deal, solvable };
})();
if (typeof module !== 'undefined') module.exports = Logic;
