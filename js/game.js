// Экран, управление пальцем, анимация, звук и сохранение.
{
  const { N, SHAPES } = Logic, V = N * N;
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const native = window.webkit?.messageHandlers?.native;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  // ---------- сохранение ----------
  const KEY = 'kubiki.v1';
  const store = {
    load() { try { return JSON.parse(window.__saved || localStorage.getItem(KEY)) || {}; } catch { return {}; } },
    save(o) { const s = JSON.stringify(o); if (native) native.postMessage({ type: 'save', data: s }); else try { localStorage.setItem(KEY, s); } catch { /* приватный режим */ } },
  };
  const old = store.load();
  const int = (v, d = 0) => (Number.isInteger(v) && v >= 0 ? v : d);
  // В старых сохранениях бывают клетки 11..17 (кубик с кристаллом): оставляем от них только цвет
  function readRun(r) {
    if (!r || !Array.isArray(r.board) || r.board.length !== V || !Array.isArray(r.tray) || r.tray.length !== 3) return null;
    const board = r.board.map(v => (Number.isInteger(v) && v > 0 && v < 18 ? v % 10 : 0)), tray = r.tray.map(p => (SHAPES[p?.s] && p.c >= 0 && p.c < 7 ? { s: p.s, c: p.c } : null));
    if (board.some(v => v > 7) || !tray.some(Boolean)) return null;
    return { board, tray, score: int(r.score), combo: int(r.combo), dry: int(r.dry), startBest: int(r.startBest), lines: int(r.lines), top: int(r.top) };
  }
  const UIS = [['normal', 'Обычный'], ['glass', 'Стекло'], ['fire', 'Огонь']];
  const s0 = old.stat || {};
  const st = {
    best: int(old.best), sound: old.sound !== false, haptic: old.haptic !== false, theme: old.theme || null, ready: !!old.ready, updated: int(old.updated), played: !!old.played,
    ui: UIS.some(u => u[0] === old.ui) ? old.ui : 'normal', got: Array.isArray(old.got) ? old.got : [],
    stat: { games: int(s0.games), lines: int(s0.lines), combo: int(s0.combo), multi: int(s0.multi), clean: int(s0.clean), themes: s0.themes || [], uis: s0.uis || [] },
    run: readRun(old.run) || readRun(old.runs?.free) || readRun(old),
  };
  let run = st.run;

  // Тема даёт цвета и картинки, стиль интерфейса меняет материал: краска, стекло или раскалённый металл
  // У «Тёмного стекла» в обычном стиле свои кнопки и поле
  const look = () => (st.ui === 'normal' && theme.mat) || st.ui;
  function skin(id) {
    const t = { ...Themes.get(id) };
    if (st.ui === 'glass') t.cut = 'glass';
    if (st.ui === 'fire') { t.panel = Themes.mix(t.panel, '#1d0602', .78); t.cell = Themes.mix(t.cell, '#4d1607', .78); t.btn = '#d9420b'; }
    return t;
  }
  let theme = skin(st.theme || Themes.seasonal());
  const save = () => store.save(st);

  // ---------- звук и вибрация ----------
  let ac;
  function wake() { if (!st.sound) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { /* звука нет */ } }
  function tone(f, at, dur, vol, type = theme.wave, to) {
    if (!st.sound || !ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (type === 'square') vol *= .35;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  const note = i => theme.root * 2 ** ((theme.scale[i % theme.scale.length] + 12 * (i / theme.scale.length | 0)) / 12);
  const sfx = {
    pick: () => tone(theme.root / 2, 0, .07, .12),
    drop: () => { tone(190, 0, .11, .3, 'sine', 80); tone(theme.root, 0, .05, .06); },
    back: () => tone(220, 0, .12, .12, 'sine', 140),
    clear: (n, combo) => { for (let i = 0; i < 3 + n; i++) tone(note(i + Math.min(combo - 1, 6)), i * .06, .35, .16); },
    boom: () => { tone(150, 0, .5, .45, 'sine', 35); tone(90, .03, .35, .2, 'sawtooth', 30); },
    over: () => [7, 4, 2, 0].forEach((s, i) => tone(theme.root / 2 * 2 ** (s / 12), i * .17, .4, .16)),
    record: () => [0, 2, 4, 6, 6].forEach((s, i) => tone(note(s), i * .11, .4, .16)),
  };
  function buzz(kind) {
    if (!st.haptic) return;
    if (native) native.postMessage({ type: 'haptic', kind });
    else navigator.vibrate?.({ light: 8, medium: 18, heavy: 35, success: [20, 40, 30], error: 60 }[kind]);
  }

  // ---------- размеры ----------
  const installed = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const cv = { scene: $('scene'), air: $('air'), game: $('game') };
  const g = cv.game.getContext('2d'), ag = cv.air.getContext('2d');
  let W, H, F, D, cell, bx, by, trayY, trayH, slotW;
  function layout() {
    W = innerWidth; H = innerHeight;
    // На iPhone игра с иконки получает высоту без строки состояния, хотя видна на весь экран.
    // F — настоящая высота: до неё дотягиваем фон, а кнопки и поле остаются в пределах H
    const gap = installed && innerHeight > innerWidth ? screen.height - H : 0; F = gap > 0 && gap < 120 ? screen.height : H;
    document.documentElement.style.setProperty('--full', F + 'px');
    document.documentElement.style.setProperty('--view', H + 'px'); D = Math.min(devicePixelRatio || 1, 3);
    for (const [k, d] of [['scene', D], ['game', D], ['air', Math.min(D, 1.5)]]) { cv[k].width = Math.round(W * d); cv[k].height = Math.round((k === 'game' ? H : F) * d); cv[k].getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
    const safeB = parseFloat(getComputedStyle($('safe')).paddingBottom) || 0;
    const safeT = parseFloat(getComputedStyle($('safe')).paddingTop) || 0;
    const head = Math.max(10, safeT) + 64, top = head + 38, room = H - top - Math.max(10, safeB) - 6;
    cell = Math.max(20, Math.floor(Math.min((W - 24) / N, 470 / N, (room - 26) / (N + 3.1))));
    const size = cell * N; trayH = cell * 3.1;
    const spare = Math.max(0, room - size - 26 - trayH);
    bx = Math.round((W - size) / 2); by = Math.round(top + 6 + spare * .22);
    trayY = by + size + 14 + Math.min(18, spare * .14); slotW = size / 3;
    $('hint').style.top = by + size / 2 - 14 + 'px';
    const wide = size + Math.min(8, bx - 2) * 2;
    Object.assign($('info').style, { top: by - 44 + 'px', width: wide + 'px' });
    Object.assign($('rim').style, { top: by - 38 + 'px', left: (W - wide) / 2 + 6 + 'px', width: wide - 12 + 'px', height: '40px' });
    Themes.scene(theme.id, cv.scene.getContext('2d'), W, F);
    frost();
    sprites.clear(); seedAir(); paintHome(); dirty = true;
  }

  // Матовое стекло: сильно уменьшаем фон и растягиваем обратно, получается размытие
  let fog = null;
  function frost() {
    fog = null; if (look() !== 'glass' && look() !== 'dark') return;
    let src = cv.scene;
    for (const k of [6, 14, 30, 14, 5]) { const c = document.createElement('canvas'); c.width = Math.ceil(W / k); c.height = Math.ceil(F / k); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, c.width, c.height); src = c; }
    fog = src;
  }

  const sprites = new Map();
  function sprite(i) {
    if (!sprites.has(i)) {
      const c = document.createElement('canvas'); c.width = c.height = Math.round(cell * D);
      const q = c.getContext('2d'); q.scale(c.width / cell, c.width / cell); Themes.block(q, theme, i, 0, 0, cell); sprites.set(i, c);
    }
    return sprites.get(i);
  }

  // ---------- живой фон ----------
  let air = [], airT = 0;
  function seedAir() {
    const f = theme.fx, n = calm ? 0 : Math.round(f.n * clamp(W / 420, 1, 2.2));
    air = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * F, s: f.size[0] + Math.random() * (f.size[1] - f.size[0]), v: .6 + Math.random() * .8, r: Math.random() * 6, c: f.c[Math.random() * f.c.length | 0], p: Math.random() * 6 }));
    ag.clearRect(0, 0, W, F);
  }
  function drawAir(t) {
    const dt = Math.min(.05, (t - airT) / 1000); if (dt < .012) return; airT = t;
    const f = theme.fx, top = f.m === 'bat' ? F * .45 : F + 30; ag.clearRect(0, 0, W, F);
    for (const p of air) {
      p.x += ((f.dx || 0) * 42 * p.v + Math.sin(t / 900 + p.p) * 9) * dt; p.y += (f.dy * 42 * p.v + (f.flap ? Math.cos(t / 700 + p.p) * 16 : 0)) * dt;
      const e = Math.max(30, p.s); if (p.y > top + e - 30) p.y = f.flap ? 0 : 5 - e; if (p.y < -e) p.y = f.flap ? F * .4 : F + e - 10; if (p.x > W + e) p.x = 5 - e; if (p.x < -e) p.x = W + e - 5;
      ag.globalAlpha = (f.a || (f.m === 'bat' ? .9 : f.m === 'ring' ? .5 : .85)) * (f.tw ? .35 + .65 * Math.sin(t / 520 * p.v + p.p) ** 2 : 1);
      if (f.m === 'glow') { const im = Themes.stamp('glow', p.c, 96), r = p.s * (1 + .12 * Math.sin(t / 1300 + p.p)); ag.drawImage(im, p.x - r, p.y - r, r * 2, r * 2); continue; }
      if (f.m === 'dot') { ag.fillStyle = p.c; ag.beginPath(); ag.arc(p.x, p.y, p.s, 0, 7); ag.fill(); continue; }
      if (f.m === 'ring' || f.m === 'streak') { Themes.motif(ag, f.m, p.x, p.y, p.s, p.c); continue; }
      const im = Themes.stamp(f.m, p.c, 48); ag.save(); ag.translate(p.x, p.y);
      if (f.flap) ag.scale(1, .55 + .45 * Math.abs(Math.sin(t / 110 + p.p))); else { ag.rotate(p.r + t / 1400 * p.v); ag.scale(1, .5 + .5 * Math.abs(Math.cos(t / 800 + p.p))); }
      ag.drawImage(im, -p.s, -p.s, p.s * 2, p.s * 2); ag.restore();
    }
    ag.globalAlpha = 1;
  }

  // ---------- состояние анимаций ----------
  let drag = null, back = null, over = false, atHome = true;
  let fades = [], bits = [], texts = [], shake = 0, shown = 0, born = [0, 0, 0], dropAt = null, grey = 0;
  let boardT = -1e9, greyT = [], ghost = null, beams = [], rings = [];
  const spring = (k, a = .2, f = 6) => 1 + a * (1 - k) ** 2 * Math.cos(k * f); // упругое затухание: k от 0 до 1
  const ease = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
  const pieceAt = (k, p) => { const s = SHAPES[p.s], q = cell * Math.min(.62, 2.5 / Math.max(s.w, s.h)); return { x: bx + slotW * (k + .5) - s.w * q / 2, y: trayY + trayH / 2 - s.h * q / 2, q }; };

  function drawPiece(p, x, y, q, a = 1) {
    g.globalAlpha = a;
    for (const [cx, cy] of SHAPES[p.s].cells) g.drawImage(sprite(p.c), x + cx * q, y + cy * q, q, q);
    g.globalAlpha = 1;
  }

  // Куда встанет фигура: ближайшая к пальцу клетка, где есть место
  function target() {
    if (!drag) return null;
    const s = SHAPES[drag.p.s], fx = (drag.x - bx) / cell, fy = (drag.y - by) / cell, rx = Math.round(fx), ry = Math.round(fy);
    let hit = null, dist = .95;
    for (let y = ry - 1; y <= ry + 1; y++) for (let x = rx - 1; x <= rx + 1; x++) { const d = Math.hypot(x - fx, y - fy); if (d < dist && Logic.canPlace(run.board, s, x, y)) { dist = d; hit = { x, y }; } }
    return hit;
  }

  function draw(t = now()) {
    if (!run) return;
    g.clearRect(0, 0, W, H); g.save();
    if (shake > 0 && !calm) g.translate(Math.sin(t / 19) * shake * .45, Math.cos(t / 23) * shake * .45);
    const size = cell * N, pad = Math.min(8, bx - 2);
    const plate = (x, y, w, h, r, a) => {
      g.beginPath(); g.roundRect(x, y, w, h, r);
      if (fog) {
        g.save(); g.clip(); g.drawImage(fog, 0, 0, W, F); const dk = look() === 'dark'; g.globalAlpha = dk ? .66 : a > .9 ? .5 : .36; g.fillStyle = theme.panel; g.fillRect(x, y, w, h);
        g.globalAlpha = 1; const s = g.createLinearGradient(x, y, x + w * .6, y + h); s.addColorStop(0, `rgba(255,255,255,${dk ? .13 : .26})`); s.addColorStop(.4, `rgba(255,255,255,${dk ? .015 : .04})`); s.addColorStop(1, `rgba(255,255,255,${dk ? .06 : .12})`); g.fillStyle = s; g.fillRect(x, y, w, h); g.restore();
        g.beginPath(); g.roundRect(x + .75, y + .75, w - 1.5, h - 1.5, r); g.lineWidth = 1.5; g.strokeStyle = dk ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.55)'; g.stroke(); return;
      }
      g.globalAlpha = a; g.fillStyle = theme.panel; g.fill(); g.globalAlpha = 1;
      if (st.ui === 'fire') { g.lineWidth = 2; g.strokeStyle = a > .9 ? '#ff7a1a' : 'rgba(255,122,26,.55)'; g.stroke(); }
    };
    if (!fog) { g.globalAlpha = .4; g.fillStyle = '#000'; g.beginPath(); g.roundRect(bx - pad, by - pad + 5, size + pad * 2, size + pad * 2, 18); g.fill(); g.globalAlpha = 1; }
    plate(bx - pad, by - pad, size + pad * 2, size + pad * 2, 18, .97);
    plate(bx - pad, trayY, size + pad * 2, trayH, 18, .8);
    g.fillStyle = look() === 'dark' ? 'rgba(255,255,255,.055)' : fog ? 'rgba(255,255,255,.13)' : theme.cell;
    // в начале партии поле собирается волной из левого верхнего угла
    const wake1 = i => (calm ? 1 : ease((t - boardT - (i % N + (i / N | 0)) * 24) / 300));
    for (let i = 0; i < V; i++) { const z = wake1(i), q = (cell - 2) * z; if (z <= 0) continue; g.beginPath(); g.roundRect(bx + (i % N + .5) * cell - q / 2, by + ((i / N | 0) + .5) * cell - q / 2, q, q, cell * .12); g.fill(); }

    const hit = target(); let glowing = null;
    if (hit) { const r = Logic.place(run.board, SHAPES[drag.p.s], hit.x, hit.y, drag.p.c + 1); if (r.lines.count) glowing = new Set(r.cleared); }
    for (let i = 0; i < V; i++) if (run.board[i]) {
      const x = bx + (i % N) * cell, y = by + (i / N | 0) * cell, dead = over && (i / N | 0) >= N - grey;
      let z = wake1(i); if (z <= 0) continue;
      if (dropAt && !calm) {
        const a = t - dropAt.t;
        if (dropAt.set.has(i)) z *= spring(clamp(a / 380, 0, 1), .2, 7);
        else { const d = Math.hypot(i % N + .5 - dropAt.x, (i / N | 0) + .5 - dropAt.y); z *= 1 - .09 * Math.exp(-((d - a / 62) ** 2) * 1.6) * Math.max(0, 1 - a / 420); } // по соседям идёт лёгкая волна
      }
      if (dead) { const k = calm ? 1 : ease((t - (greyT[N - 1 - (i / N | 0)] || t)) / 320); g.globalAlpha = 1 - .62 * k; z *= 1 - .08 * k; }
      g.drawImage(sprite(glowing?.has(i) ? drag.p.c : run.board[i] - 1), x - cell * (z - 1) / 2, y - cell * (z - 1) / 2, cell * z, cell * z); g.globalAlpha = 1;
    }
    // тень фигуры плавно переезжает с клетки на клетку
    if (hit) { const a = ghost && ghost.p === drag.p ? ghost : (ghost = { p: drag.p, x: hit.x, y: hit.y, a: 0 }), k = calm ? 1 : .38; a.x += (hit.x - a.x) * k; a.y += (hit.y - a.y) * k; a.a += (.5 - a.a) * (calm ? 1 : .3); } else if (ghost) { ghost.a *= drag ? .75 : 0; if (ghost.a < .02) ghost = null; }
    if (ghost) drawPiece(ghost.p, bx + ghost.x * cell, by + ghost.y * cell, cell, ghost.a);
    if (glowing) {
      g.globalAlpha = .2 + .14 * Math.sin(t / 150); g.fillStyle = '#fff';
      for (const i of glowing) { g.beginPath(); g.roundRect(bx + (i % N) * cell + 1, by + (i / N | 0) * cell + 1, cell - 2, cell - 2, cell * .14); g.fill(); } g.globalAlpha = 1;
    }
    for (const f of fades) {
      const k = (t - f.t) / 360; const x = bx + (f.i % N) * cell, y = by + (f.i / N | 0) * cell;
      if (k < 0) { g.drawImage(sprite(f.c), x, y, cell, cell); continue; }
      if (k >= 1) continue;
      const z = k < .25 ? 1 + k * .6 : 1.15 * (1 - (k - .25) / .75); g.save(); g.translate(x + cell / 2, y + cell / 2); g.rotate(k * .7); g.drawImage(sprite(f.c), -cell * z / 2, -cell * z / 2, cell * z, cell * z);
      g.globalAlpha = Math.max(0, .62 - k * 1.4); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-cell * z * .47, -cell * z * .47, cell * z * .94, cell * z * .94, cell * z * .22); g.fill(); g.restore();
    }
    // луч вдоль сгоревшей линии и расходящееся кольцо
    for (const b of beams) {
      const k = (t - b.t) / 460; if (k < 0 || k > 1) continue;
      const len = size * ease(k * 1.5), th = cell * (.95 - .75 * k), c = clamp(b.c * cell, len / 2, size - len / 2); g.save(); g.globalAlpha = (1 - k) ** 1.5 * .9;
      if (b.row) g.translate(bx + c, by + (b.i + .5) * cell); else { g.translate(bx + (b.i + .5) * cell, by + c); g.rotate(Math.PI / 2); }
      const l = g.createLinearGradient(-len / 2, 0, len / 2, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.2, '#fff'); l.addColorStop(.8, '#fff'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.beginPath(); g.roundRect(-len / 2, -th / 2, len, th, th / 2); g.fill(); g.restore();
    }
    for (const r of rings) { const k = (t - r.t) / r.life; if (k < 0 || k > 1) continue; g.globalAlpha = (1 - k) * .7; g.strokeStyle = r.c; g.lineWidth = cell * .22 * (1 - k); g.beginPath(); g.arc(r.x, r.y, r.r * ease(k), 0, 7); g.stroke(); } g.globalAlpha = 1;
    run.tray.forEach((p, k) => {
      if (!p || drag?.k === k || back?.k === k) return;
      const a = pieceAt(k, p), z = calm ? 1 : clamp((t - born[k]) / 420, .001, 1), s = SHAPES[p.s], q = a.q * Math.max(.01, 1 - (1 - z) ** 3 * Math.cos(z * 4.5));
      drawPiece(p, a.x + s.w * (a.q - q) / 2, a.y + s.h * (a.q - q) / 2 + (1 - ease(z)) * cell * .7, q, clamp(z * 3, 0, 1));
    });
    g.restore();

    for (const b of bits) { const k = (t - b.t) / b.life; if (k < 0 || k > 1) continue; const s = k * b.life / 1000, x = b.x + b.vx * s, y = b.y + b.vy * s + 520 * s * s, r = b.r * (1 - k * .6); g.save(); g.globalAlpha = 1 - k * k; g.translate(x, y); g.rotate(b.a + b.w * s); g.drawImage(Themes.stamp(b.m, b.c, 48), -r, -r, r * 2, r * 2); g.restore(); }
    for (const b of texts) {
      const k = (t - b.t) / b.life; if (k < 0 || k > 1) continue;
      const z = k < .15 ? .5 + k / .15 * .6 : 1.1 - Math.min(.1, (k - .15)); g.save(); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
      g.font = `900 ${b.size}px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const half = g.measureText(b.txt).width / 2 + 10; g.translate(clamp(b.x, half, Math.max(half, W - half)), b.y - (calm ? 0 : k * 26)); g.scale(z, z);
      g.lineJoin = 'round'; g.lineWidth = b.size * .22; g.strokeStyle = theme.panel; g.strokeText(b.txt, 0, 0); g.fillStyle = b.c; g.fillText(b.txt, 0, 0); g.restore();
    }
    if (back) { const k = clamp((t - back.t) / 260, 0, 1), e = ease(k), a = pieceAt(back.k, back.p); drawPiece(back.p, back.x + (a.x - back.x) * e, back.y + (a.y - back.y) * e, cell + (a.q - cell) * e); if (k >= 1) { back = null; dirty = true; } }
    // фигура в руке чуть наклоняется по ходу движения
    if (drag) {
      const s = SHAPES[drag.p.s], w = s.w * drag.q, h = s.h * drag.q, want = calm ? 0 : clamp((drag.px - (drag.lx ?? drag.px)) * .022, -.16, .16); drag.lx = drag.px; drag.tilt = (drag.tilt || 0) + (want - (drag.tilt || 0)) * .16;
      g.save(); g.translate(drag.x + w / 2, drag.y + h / 2); g.rotate(drag.tilt);
      g.globalAlpha = .22; g.fillStyle = '#000'; for (const [cx, cy] of s.cells) g.fillRect(cx * drag.q - w / 2 + 3, cy * drag.q - h / 2 + cell * .2, drag.q - 6, drag.q); g.globalAlpha = 1;
      drawPiece(drag.p, -w / 2, -h / 2, drag.q); g.restore();
    }
  }

  // ---------- главный цикл: рисуем поле, только когда что-то меняется ----------
  let dirty = true, fireT = 0;
  const bump = () => { const c = $('score').classList; if (c.contains('bump')) return; c.add('bump'); setTimeout(() => c.remove('bump'), 320); };
  function frame(t) {
    requestAnimationFrame(frame);
    if (t - fireT > (calm ? 1e9 : 32) || !fireT) { fireT = t; burn(t / 1000); }
    if (air.length && !document.querySelector('dialog[open]')) drawAir(t);
    if (drag) { drag.q += (cell - drag.q) * .35; aim(); }
    if (shake > 0) shake = shake < .3 ? 0 : shake * .9;
    if (atHome || !run) return;
    if (shown !== run.score) { if (run.score - shown > 9) bump(); shown += Math.ceil((run.score - shown) / 9) || run.score - shown; $('score').textContent = shown; $('score').classList.toggle('long', shown > 99999); }
    fades = fades.filter(f => t - f.t < 360); bits = bits.filter(b => t - b.t < b.life); texts = texts.filter(b => t - b.t < b.life); beams = beams.filter(b => t - b.t < 460); rings = rings.filter(b => t - b.t < b.life);
    const live = drag || back || shake || fades.length || bits.length || texts.length || beams.length || rings.length || ghost || over || t - Math.max(...born) < 440 || t - boardT < 750 || dropAt;
    if (live || dirty) { dirty = !!live; draw(t); }
    if (dropAt && t - dropAt.t > 430) { dropAt = null; dirty = true; }
  }

  // ---------- ход игры ----------
  const anyFits = () => run.tray.some(p => p && Logic.fitsAnywhere(run.board, SHAPES[p.s]));
  const say = (txt, x, y, size, c, wait = 0, life = 1100) => texts.push({ txt, x, y, size: cell * size, c, t: now() + wait, life });

  const toasts = []; let toasting = false;
  function toast(txt) { if (txt) toasts.push(txt); if (toasting || !toasts.length) return; toasting = true; const el = $('toast'); el.textContent = toasts.shift(); (document.querySelector('dialog[open]') || document.body).append(el); el.hidden = false; setTimeout(() => { el.hidden = true; toasting = false; toast(); }, 2600); }

  function refill() {
    const used = []; run.tray = Logic.deal(run.board, Math.random, run.score).map(s => { let c; do c = Math.random() * 7 | 0; while (used.includes(c)); used.push(c); return { s, c }; });
    const t = now(); born = [t, t + 80, t + 160];
  }
  function reset() { over = false; grey = 0; fades = []; bits = []; texts = []; beams = []; rings = []; ghost = dropAt = null; greyT = []; boardT = now(); born = [boardT + 260, boardT + 340, boardT + 420]; back = drag = null; shown = run.score; $('score').textContent = shown; $('score').classList.toggle('long', shown > 99999); dirty = true; hud(); }
  function start() {
    run = st.run = { board: Logic.emptyBoard(), score: 0, combo: 0, dry: 0, lines: 0, top: 0, startBest: st.best };
    st.stat.games++; refill(); reset(); save();
  }
  // Полоска над полем: линии за партию, комбо и сколько ходов оно ещё продержится
  function hud() {
    $('best').textContent = st.best; $('lines').textContent = run.lines;
    $('combo').classList.toggle('on', run.combo > 0); $('comboText').textContent = run.combo ? 'Комбо ×' + run.combo : 'Комбо';
    $('combo').querySelectorAll('i').forEach((el, i) => el.classList.toggle('lit', run.combo > 0 && i < 3 - run.dry));
  }

  function explode(list, from, x, y, value) {
    const t = now();
    for (const i of list) {
      const d = Math.hypot(i % N + .5 - x, (i / N | 0) + .5 - y) * 28, c = from[i] - 1;
      fades.push({ i, c, t: t + d });
      if (!calm) for (let j = 0; j < 3; j++) { const a = Math.random() * 7, q = value + Math.random() * 190; bits.push({ x: bx + (i % N + .5) * cell, y: by + ((i / N | 0) + .5) * cell, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 120, a, w: (Math.random() - .5) * 9, r: cell * (.13 + Math.random() * .15), m: st.ui === 'fire' ? 'drop' : theme.bits[j % 2], c: st.ui === 'fire' ? FLAME[j] : theme.blocks[c], t: t + d + 60, life: 650 + Math.random() * 350 }); }
    }
  }
  const FLAME = ['#ffd84a', '#ff8a1e', '#ff4a12'];
  const PRAISE = ['', '', 'Хорошо!', 'Отлично!', 'Супер!', 'Невероятно!', 'Фантастика!'];

  function drop(k, p, at) {
    const shape = SHAPES[p.s], r = Logic.place(run.board, shape, at.x, at.y, p.c + 1), n = r.lines.count, t = now();
    const mx = at.x + shape.w / 2, my = at.y + shape.h / 2, cx = bx + mx * cell, ty = clamp(by + my * cell, by + cell * 2.2, by + cell * 6.5);
    run.board = r.next; run.tray[k] = null;
    // комбо держится, пока линии убираются не реже чем раз в три хода
    if (n) { run.combo++; run.dry = 0; } else if (++run.dry >= 3) run.combo = 0;
    const clean = n > 0 && r.next.every(v => !v), add = Logic.points(shape, n, run.combo, clean);
    run.score += add; dropAt = { t, x: mx, y: my, set: new Set(shape.cells.map(([x, y]) => (at.y + y) * N + at.x + x)) };
    sfx.drop(); buzz(n ? n > 1 || run.combo > 2 ? 'heavy' : 'medium' : 'light');
    if (n) {
      explode(r.cleared, r.filled, mx, my, 60);
      if (!calm) {
        for (const i of r.lines.rows) beams.push({ row: true, i, c: mx, t }); for (const i of r.lines.cols) beams.push({ row: false, i, c: my, t });
        rings.push({ x: cx, y: by + my * cell, r: cell * (2.4 + n), c: Themes.light(theme.blocks[p.c], .45), t, life: 620 });
        if (clean) for (let i = 0; i < 3; i++) rings.push({ x: W / 2, y: by + cell * N / 2, r: cell * N * .75, c: theme.blocks[i * 2], t: t + 150 + i * 150, life: 900 });
      }
      say('+' + add, cx, ty, .8, '#fff', 0, 1000);
      if (run.combo > 1) say('Комбо ×' + run.combo, cx, ty - cell * .95, .68, '#ffd84a', 80);
      const word = clean ? 'Чистое поле!' : PRAISE[Math.min(n, 6)]; if (word) say(word, W / 2, ty + cell * 1.05, .85, '#ffd84a', 140, 1200);
      if (n > 1 || run.combo > 3) shake = Math.min(12, 3 + n * 2);
      sfx.clear(n, run.combo);
      const s = st.stat; s.lines += n; s.combo = Math.max(s.combo, run.combo); s.multi = Math.max(s.multi, n); if (clean) s.clean++;
      run.lines += n; run.top = Math.max(run.top, run.combo);
    }
    if (!st.played) { st.played = true; $('hint').hidden = true; }
    settle(n ? 700 : 350);
  }

  // Общий конец любого действия: рекорд, победа, новые фигуры, проверка на проигрыш
  function settle(wait = 300) {
    if (run.score > st.best) { if (run.startBest && st.best === run.startBest) say('Новый рекорд!', W / 2, by + cell, .9, '#ffd84a', 300, 1600); st.best = run.score; }
    awards();
    if (run.tray.every(p => !p)) refill();
    hud(); save(); dirty = true; check(wait);
  }
  function check(wait = 0) {
    if (over || anyFits()) return;
    const mine = run; over = true;
    setTimeout(() => { if (run === mine && !atHome) finish(); }, wait);
  }
  // ---------- конец партии ----------
  function face(id, mood) { const c = $(id), q = c.getContext('2d'); c.width = c.height = 360; q.scale(3.3, 3.3); q.translate(4.5, 3); Themes.hero(q, theme.id, mood); }
  function finish() {
    over = true; hud(); buzz('error'); sfx.over(); const mine = run; let i = 0;
    const step = setInterval(() => { if (run !== mine || !over || atHome) return clearInterval(step); greyT[i] = now(); grey = ++i; if (i >= N) { clearInterval(step); setTimeout(() => run === mine && over && !atHome && showOver(), 350); } }, 70);
  }
  function showOver() {
    if ($('over').open) return;
    const rec = run.score > 0 && run.score > run.startBest; face('overFace', rec ? 'wow' : 'sad');
    $('ot').textContent = rec ? 'Новый рекорд!' : 'Места больше нет'; $('overScore').textContent = run.score;
    tiles('overTiles', [[run.lines, 'линий'], ['×' + run.top, 'лучшее комбо'], rec ? [run.startBest || '—', 'было'] : [st.best, 'рекорд']]);
    // проигранную партию не продолжаем: иначе её можно было бы открыть снова
    st.run = null; save();
    $('over').showModal();
    if (rec) {
      sfx.record(); buzz('success');
      if (!calm) for (let i = 0; i < 70; i++) bits.push({ x: Math.random() * W, y: -20, vx: (Math.random() - .5) * 90, vy: Math.random() * 120, a: Math.random() * 7, w: (Math.random() - .5) * 9, r: 7 + Math.random() * 8, m: theme.bits[i % 2], c: theme.blocks[i % 7], t: now() + Math.random() * 1200, life: 1900 });
    }
  }
  const tiles = (id, list) => { $(id).innerHTML = list.map(([v, n]) => `<div><b>${v}</b>${n}</div>`).join(''); };

  // ---------- награды ----------
  const AWARDS = [
    ['line1', 'Первый взрыв', 'Уберите линию', s => s.lines, 1], ['line100', 'Подрывник', 'Уберите 100 линий', s => s.lines, 100], ['line1000', 'Мастер взрывов', 'Уберите 1000 линий', s => s.lines, 1000],
    ['multi3', 'Тройной удар', 'Уберите 3 линии за ход', s => s.multi, 3], ['multi4', 'Четыре сразу', 'Уберите 4 линии за ход', s => s.multi, 4],
    ['combo5', 'Разогрев', 'Соберите комбо ×5', s => s.combo, 5], ['combo12', 'Не остановить', 'Соберите комбо ×12', s => s.combo, 12],
    ['clean', 'Чистюля', 'Очистите всё поле', s => s.clean, 1],
    ['best1', 'Тысячник', 'Наберите 1000 очков за партию', () => st.best, 1000], ['best5', 'Пять тысяч', 'Наберите 5000 очков за партию', () => st.best, 5000], ['best20', 'Легенда Go Blast', 'Наберите 20000 очков за партию', () => st.best, 20000],
    ['games10', 'Завсегдатай', 'Сыграйте 10 партий', s => s.games, 10], ['games100', 'Ветеран', 'Сыграйте 100 партий', s => s.games, 100],
['theme8', 'Путешественник', 'Поиграйте в 8 темах', s => s.themes.length, 8], ['themeAll', 'Вокруг света', 'Поиграйте во всех темах', s => s.themes.length, Themes.list.length], ['ui3', 'Модник', 'Попробуйте все три стиля', s => s.uis.length, 3],
  ];
  function awards() {
    if (!st.stat.themes.includes(theme.id)) st.stat.themes.push(theme.id);
    if (!st.stat.uis.includes(st.ui)) st.stat.uis.push(st.ui);
    for (const [id, name, , val, goal] of AWARDS) if (!st.got.includes(id) && val(st.stat) >= goal) { st.got.push(id); toast(`Награда «${name}»`); }
  }
  function openAwards() {
    tiles('stats', [[AWARDS.filter(a => st.got.includes(a[0])).length + '/' + AWARDS.length, 'наград'], [st.stat.games, 'партий'], [st.stat.lines, 'линий']]);
    $('list').innerHTML = AWARDS.map(([id, name, what, val, goal]) => `<li class="${st.got.includes(id) ? 'got' : ''}">${name}<small>${what}</small><em>${Math.min(val(st.stat), goal)} из ${goal}</em><u style="width:${Math.min(1, val(st.stat) / goal) * 100}%"></u></li>`).join('');
    $('awards').showModal();
  }

  // ---------- главный экран ----------
  let mood = 'happy', logoFor = '';
  function paintHome() {
    const c = $('hero'), q = c.getContext('2d'); c.width = c.height = 900; q.scale(8.5, 8.5); q.translate(2.9, 2.5); Themes.hero(q, theme.id, mood);
    if (logoFor === theme.id + st.ui) return; logoFor = theme.id + st.ui; const plain = { ...theme, motifs: [] };
    [['G', 2, 98, 2, 88, -.06], ['O', 4, 192, 6, 88, .05], ['B', 0, 6, 94, 70, -.05], ['L', 1, 80, 90, 70, .04], ['A', 3, 154, 95, 70, -.03], ['S', 4, 228, 91, 70, .05], ['T', 6, 302, 94, 70, -.04]].forEach(([ch, col, x, y, z, a], i) => {
      let L = $('logo').children[i]; if (!L) { L = document.createElement('canvas'); $('logo').append(L); L.style.cssText = `left:${(x - 4) / 3.8}%;top:${(y - 4) / 1.68}%;width:${(z + 8) / 3.8}%;height:${(z + 8) / 1.68}%;animation-delay:${i * .13}s`; }
      L.width = L.height = (z + 8) * 3; const l = L.getContext('2d'); l.scale(3, 3);
      l.save(); l.translate(z / 2 + 4, z / 2 + 4); l.rotate(a); Themes.block(l, plain, col, -z / 2, -z / 2, z); l.font = `900 ${z * .74}px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif`; l.textAlign = 'center'; l.textBaseline = 'middle';
      l.lineJoin = 'round'; l.lineWidth = z * .13; l.strokeStyle = 'rgba(20,8,40,.55)'; l.strokeText(ch, 0, z * .02); l.fillStyle = '#fff'; l.fillText(ch, 0, z * .02); l.restore();
    });
  }
  // Окно обновления показываем только на главном экране, чтобы не прервать партию
  let offer = null, skipped = 0;
  const size = b => (b < 1e6 ? Math.max(1, Math.round(b / 1024)) + ' КБ' : (b / 1048576).toFixed(1).replace('.', ',') + ' МБ');
  function showOffer(asked) {
    $('menuUpd').hidden = !offer; if (offer) $('menuUpd').textContent = `Обновить (${size(offer.size)})`;
    if (!offer || document.querySelector('dialog[open]') || (!asked && (!atHome || offer.version === skipped))) return;
    $('updList').replaceChildren(...offer.items.map(txt => { const li = document.createElement('li'); li.textContent = txt; return li; }));
    $('updNotes').textContent = 'Обновить можно и позже, в настройках.'; $('updGo').textContent = `Обновить (${size(offer.size)})`;
    $('updGo').disabled = $('updSkip').disabled = false; $('updBar').hidden = true; $('update').showModal();
  }
  let busy = false;
  async function askSite() {
    if (busy) return; busy = true;
    try {
      offer = await Update.check();
      // Во вкладке браузера не спрашиваем: отсюда игру ставят на экран «Домой», и ставиться должна свежая
      if (offer && !installed) { await Update.install(() => {}); offer = null; if (atHome) { save(); location.reload(); return; } }
    } catch { /* нет связи: играем как есть */ }
    busy = false; showOffer();
  }
  $('menuUpd').onclick = () => { $('menu').close(); showOffer(true); };
  $('updSkip').onclick = () => { skipped = offer.version; $('update').close(); };
  $('updGo').onclick = async () => {
    const { version } = offer;
    $('updGo').disabled = $('updSkip').disabled = true; $('updGo').textContent = 'Скачиваю…'; $('updBar').hidden = false; $('updBar').firstChild.style.transform = 'scaleX(0)';
    try { await Update.install(k => { $('updBar').firstChild.style.transform = `scaleX(${k})`; }); st.updated = version; save(); location.reload(); }
    catch { showRetry(); }
  };
  function showRetry() { $('updGo').disabled = $('updSkip').disabled = false; $('updBar').hidden = true; $('updGo').textContent = 'Попробовать ещё раз'; $('updNotes').textContent = 'Не получилось скачать. Проверьте интернет. Игра и рекорд на месте.'; }
  $('update').addEventListener('cancel', e => e.preventDefault());
  function home() {
    atHome = true; document.body.classList.add('home'); for (const d of document.querySelectorAll('dialog[open]')) d.close();
    $('play').textContent = st.run?.score ? `Продолжить: ${st.run.score}` : 'Играть'; $('homeBest').lastChild.textContent = 'Рекорд: ' + st.best; $('homeBest').hidden = !st.best; showOffer();
  }
  function enter() {
    wake(); atHome = false; document.body.classList.remove('home'); run = st.run;
    if (!run) start(); else reset();
    $('hint').hidden = st.played; check(200);
  }
  $('play').onclick = enter;
  $('homeAwards').onclick = openAwards;
  // Кубик иногда моргает
  if (!calm) setInterval(() => { if (!atHome || mood !== 'happy' || document.hidden || document.querySelector('dialog[open]')) return; mood = 'blink'; paintHome(); setTimeout(() => { if (mood === 'blink') { mood = 'happy'; paintHome(); } }, 140); }, 3400);
  let calmDown; function cheer() { mood = 'wow'; paintHome(); clearTimeout(calmDown); calmDown = setTimeout(() => { mood = 'happy'; paintHome(); }, 1200); }
  $('heroBtn').onclick = () => { wake(); sfx.clear(1, 1 + Math.random() * 5 | 0); buzz('light'); cheer(); };

  // ---------- управление ----------
  // Фигура висит над пальцем, чтобы он её не закрывал
  function aim() { const s = SHAPES[drag.p.s]; drag.x = drag.px - s.w * drag.q / 2; drag.y = drag.py - s.h * drag.q - (drag.touch ? cell * 1.3 : -s.h * drag.q / 2); }
  cv.game.addEventListener('pointerdown', e => {
    wake(); if (drag || over || e.button) return;
    const k = Math.floor((e.clientX - bx) / slotW);
    if (k < 0 || k > 2 || e.clientY < trayY - 8 || e.clientY > trayY + trayH + 24 || !run.tray[k]) return;
    if (back?.k === k) back = null;
    try { cv.game.setPointerCapture(e.pointerId); } catch { /* палец уже поднят */ }
    drag = { id: e.pointerId, k, p: run.tray[k], px: e.clientX, py: e.clientY, q: pieceAt(k, run.tray[k]).q, touch: e.pointerType !== 'mouse' }; aim(); sfx.pick(); buzz('light');
  });
  cv.game.addEventListener('pointermove', e => { if (drag?.id === e.pointerId) { drag.px = e.clientX; drag.py = e.clientY; aim(); } });
  function release(e, cancelled) {
    wake(); if (drag?.id !== e.pointerId) return;
    drag.q = cell; aim(); const hit = cancelled ? null : target(), d = drag; drag = null;
    if (hit) drop(d.k, d.p, hit); else { back = { k: d.k, p: d.p, x: d.x, y: d.y, t: now() }; sfx.back(); dirty = true; }
  }
  cv.game.addEventListener('pointerup', e => release(e, false));
  cv.game.addEventListener('pointercancel', e => release(e, true));
  for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest?.('dialog')) e.preventDefault(); }, { passive: false });

  // ---------- темы и окна ----------
  // Смена темы: прежний фон плавно растворяется поверх нового
  function fadeScene() {
    const o = $('old'); if (!W || calm) return;
    o.width = Math.round(W); o.height = Math.round(F); const q = o.getContext('2d'); q.drawImage(cv.scene, 0, 0, o.width, o.height); q.drawImage(cv.air, 0, 0, o.width, o.height);
    for (const a of [o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 620, easing: 'ease-out', fill: 'forwards' }), cv.air.animate([{ opacity: 0 }, { opacity: 1 }], 900)]) a.onfinish = () => { if (o.getAnimations().length < 2) o.width = o.height = 0; };
  }
  const rgba = (c, a) => `rgba(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))},${a})`;
  function setTheme(id) {
    theme = skin(id); fadeScene(); document.body.dataset.ui = look();
    for (const c of document.querySelectorAll('.fl')) if (c.closest('[data-ui]').dataset.ui !== 'fire') c.remove();
    const css = document.documentElement.style, raw = Themes.get(id);
    for (const k of ['ink', 'panel', 'cell', 'btn']) css.setProperty('--' + k, theme[k]);
    const extra = { 'panel-l': Themes.light(raw.panel, .2), 'btn-l': Themes.light(raw.btn, .28), 'btn-n': raw.btn, 'panel-n': raw.panel, tint: rgba(raw.panel, .42), 'tint-d': rgba(raw.panel, .66), 'btn-t': rgba(raw.btn, .62) };
    for (const k in extra) css.setProperty('--' + k, extra[k]);
    for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.id === st.ui);
    for (const b of $('grid').children) b.setAttribute('aria-pressed', b.dataset.id === theme.id);
    layout();
  }
  $('grid').innerHTML = Themes.list.map(t => `<button data-id="${t.id}"><canvas width="400" height="184"></canvas><span>${t.name}</span></button>`).join('');
  let painted = false;
  function paintCards() {
    if (painted) return; painted = true;
    const todo = [...$('grid').children]; (function next() { const b = todo.shift(); if (!b) return; requestAnimationFrame(next);
      const q = b.firstChild.getContext('2d'), t = Themes.get(b.dataset.id);
      q.save(); q.translate(0, -236); Themes.scene(t.id, q, 400, 430); q.restore();
      [[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 2, 1]].forEach(([c, x, y]) => Themes.block(q, t, c, 122 + x * 52, 42 + y * 52, 52)); b.firstChild.classList.add('in');
    })();
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.id; setTheme(st.theme); awards(); save(); wake(); sfx.clear(1, 1); buzz('light'); });
  $('styles').innerHTML = UIS.map(([id, name]) => `<button data-id="${id}"><div data-ui="${id}"><i class="b main">▶</i></div><span>${name}</span></button>`).join('');
  $('styles').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.ui = b.dataset.id; setTheme(theme.id); awards(); save(); wake(); sfx.clear(1, 1); buzz('light'); };
  for (const id of ['openLook', 'homeLook']) $(id).onclick = () => { paintCards(); $('look').showModal(); };

  // Огонь: у каждой горящей кнопки свой холст под надписью
  function burn(t) {
    const list = [];
    for (const el of document.querySelectorAll('[data-ui=fire] .b')) {
      const box = el.closest('[data-ui]'); if (box.dataset.ui !== 'fire' || !el.offsetWidth || (!atHome && el.closest('#home')) || (atHome && el.closest('#head'))) continue;
      // под открытым окном кнопки не видны толком, их не пересчитываем
      const d = document.querySelector('dialog[open]'); if (d && !d.contains(el)) continue;
      let c = el.querySelector('.fl'); if (!c) { c = document.createElement('canvas'); c.className = 'fl'; el.prepend(c); }
      list.push(c);
    }
    if (st.ui === 'fire' && !atHome && !document.querySelector('dialog[open]')) list.push($('rim'));
    Fire.paint(list, t);
  }
  let sure = false;
  const calmRestart = () => { sure = false; $('restart').textContent = 'Заново'; };
  const openMenu = () => { calmRestart(); $('mt').textContent = atHome ? 'Настройки' : 'Пауза'; $('resume').textContent = atHome ? 'Готово' : 'Продолжить'; $('restart').parentNode.hidden = atHome; $('menu').showModal(); if (site) askSite(); };
  $('openMenu').onclick = $('homeMenu').onclick = openMenu;
  $('restart').onclick = () => { if (!sure && run.score) { sure = true; $('restart').textContent = 'Точно?'; return; } $('menu').close(); start(); };
  $('again').onclick = () => { wake(); $('over').close(); start(); };
  for (const id of ['toHome', 'overHome']) $(id).onclick = () => { save(); home(); };
  $('over').addEventListener('cancel', e => e.preventDefault());
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
  for (const id of ['look', 'menu', 'awards']) $(id).addEventListener('click', e => { if (e.target !== $(id)) return; const r = $(id).getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $(id).close(); });
  for (const id of ['sound', 'haptic']) { $(id).checked = st[id]; $(id).onchange = () => { st[id] = $(id).checked; save(); if (id === 'sound') { wake(); sfx.drop(); } else buzz('medium'); }; }
  $('hapticRow').hidden = !native && !navigator.vibrate; if ($('hapticRow').hidden) $('hapticRow').style.display = 'none';

  // ---------- запуск ----------
  setTheme(theme.id);
  addEventListener('resize', layout);
  requestAnimationFrame(frame);
  home(); save();
  // Версия с сайта: складываем игру в память телефона и помогаем поставить её на экран «Домой»
  const site = !native && self === top && 'serviceWorker' in navigator && isSecureContext && location.protocol.startsWith('http');
  if (site) {
    Update.installed().then(v => { $('ver').textContent = 'Версия ' + v.name; if (st.updated === v.version) toast('Игра обновлена'); if (st.updated) { st.updated = 0; save(); } }).catch(() => {});
    Update.tidy().then(askSite, askSite).then(() => {
      if (!busy && atHome && !installed && /iPhone|iPad|iPod/.test(navigator.userAgent) && !document.querySelector('dialog[open]')) $('install').showModal();
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { skipped = 0; askSite(); } });
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
      if (!installed || st.ready) return;
      st.ready = true; save(); toast('Готово! Игра работает без интернета');
    }).catch(() => {});
  }
}
