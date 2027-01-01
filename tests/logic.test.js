// Запуск: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');
const L = require('../web/js/logic.js');
const id = (w, h, n) => L.SHAPES.findIndex(s => s.w === w && s.h === h && s.cells.length === n);

test('фигура не выходит за поле и не ложится на занятое', () => {
  const s = L.SHAPES[id(5, 1, 5)], b = L.emptyBoard();
  assert.ok(L.canPlace(b, s, 3, 0));
  assert.ok(!L.canPlace(b, s, 4, 0));
  assert.ok(!L.canPlace(b, s, -1, 0));
  b[5] = 1;
  assert.ok(!L.canPlace(b, s, 3, 0));
});

test('строка и столбец убираются одновременно', () => {
  const b = L.emptyBoard();
  for (let i = 1; i < 8; i++) { b[i] = 2; b[i * 8] = 3; }
  b[63] = 4;
  b[1] = 0;
  const r = L.place(b, L.SHAPES[id(2, 1, 2)], 0, 0, 1);
  assert.deepStrictEqual([r.lines.rows, r.lines.cols], [[0], [0]]);
  assert.strictEqual(r.cleared.length, 15);
  assert.strictEqual(r.next.filter(Boolean).length, 1);
  assert.strictEqual(b[0], 0, 'исходное поле не меняется');
});

test('очки растут от числа линий и комбо', () => {
  const s = L.SHAPES[id(2, 2, 4)];
  assert.strictEqual(L.points(s, 0, 0, false), 4);
  assert.strictEqual(L.points(s, 1, 1, false), 14);
  assert.strictEqual(L.points(s, 2, 3, false), 94);
  assert.strictEqual(L.points(s, 1, 1, true), 314);
});

test('проигрыш: на поле в шахматку ничего крупного не влезает', () => {
  const b = L.emptyBoard().map((_, i) => ((i + (i >> 3)) % 2 ? 1 : 0));
  assert.ok(!L.fitsAnywhere(b, L.SHAPES[id(2, 1, 2)]));
});

test('1000 партий бота: партия всегда кончается честно, раздача быстрая', () => {
  let worst = 0; const turns = [];
  for (let g = 0; g < 1000; g++) {
    let b = L.emptyBoard(), tray = [], n = 0;
    while (n < 400) {
      if (!tray.length) { const t = performance.now(); tray = L.deal(b); worst = Math.max(worst, performance.now() - t); }
      const moves = [];
      tray.forEach((p, k) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (L.canPlace(b, L.SHAPES[p], x, y)) moves.push([k, x, y]); });
      if (!moves.length) { assert.ok(tray.every(p => !L.fitsAnywhere(b, L.SHAPES[p]))); break; }
      const [k, x, y] = moves[Math.random() * moves.length | 0];
      b = L.place(b, L.SHAPES[tray[k]], x, y, 1).next; tray.splice(k, 1); n++;
    }
    turns.push(n);
  }
  turns.sort((a, b) => a - b);
  console.log('ходов у случайного бота, медиана:', turns[500], ' самая долгая раздача, мс:', worst.toFixed(1));
  assert.ok(worst < 250);
});

test('обычный игрок почти никогда не проигрывает в самом начале', () => {
  let seed = 2024; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const games = 150; let early = 0, lost = 0;
  for (let g = 0; g < games; g++) {
    let b = L.emptyBoard(), score = 0, combo = 0, dry = 0, left = [];
    while (score < 400) {
      if (!left.length) left = L.deal(b, rnd, score);
      let best = null;
      left.forEach((id, k) => { const s = L.SHAPES[id];
        for (let y = 0; y <= L.N - s.h; y++) for (let x = 0; x <= L.N - s.w; x++) if (L.canPlace(b, s, x, y)) {
          const r = L.place(b, s, x, y, 1); let v = r.lines.count * 5 + rnd() * 6;
          for (const [cx, cy] of s.cells) { const a = x + cx, c = y + cy; v += (!a || b[c * 8 + a - 1] ? 1 : 0) + (a === 7 || b[c * 8 + a + 1] ? 1 : 0) + (!c || b[c * 8 - 8 + a] ? 1 : 0) + (c === 7 || b[c * 8 + 8 + a] ? 1 : 0); }
          if (!best || v > best.v) best = { v, k, r, s };
        } });
      if (!best) { lost++; if (score < 100) early++; break; }
      const n = best.r.lines.count; if (n) { combo++; dry = 0; } else if (++dry >= 3) combo = 0;
      b = best.r.next; score += L.points(best.s, n, combo, n > 0 && b.every(v => !v)); left.splice(best.k, 1);
    }
  }
  assert.ok(early <= 3, `до 100 очков проиграно ${early} из ${games}`);
  assert.ok(lost <= 12, `до 400 очков проиграно ${lost} из ${games}`);
});
