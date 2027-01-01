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
    return { board, tray, score: int(r.score), combo: int(r.combo), dry: int(r.dry), startBest: int(r.startBest), lines: int(r.lines), top: int(r.top), moves: int(r.moves), ms: int(Math.round(r.ms)), base: r.ms >= 0 ? int(r.base) : r.score };
  }
  // Виджеты: где стоят (доли экрана от 0 до 1) и как выглядят
  const HUD_COLORS = { gold: '#ffd23c', white: '#ffffff', red: '#ff5d5d', green: '#5dff8f', blue: '#5cc8ff', pink: '#ff8ae0', rainbow: '' };
  function readHud(h) {
    const on = {}; for (const [id, p] of Object.entries(h?.on || {})) if (p?.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) on[id] = { x: p.x, y: p.y, auto: p.auto === true };
    return { on, size: h?.size >= .7 && h.size <= 1.6 ? h.size : 1, color: h?.color in HUD_COLORS ? h.color : 'gold', bg: h?.bg !== false };
  }
  const UIS = [['normal', 'Обычный'], ['glass', 'Стекло'], ['fire', 'Огонь']];
  const s0 = old.stat || {};
  const st = {
    best: int(old.best), sound: old.sound !== false, haptic: old.haptic !== false, theme: old.theme || null, ready: !!old.ready, updated: int(old.updated), played: !!old.played,
    ui: UIS.some(u => u[0] === old.ui) ? old.ui : 'normal', got: Array.isArray(old.got) ? old.got : [],
    stat: { games: int(s0.games), lines: int(s0.lines), combo: int(s0.combo), multi: int(s0.multi), clean: int(s0.clean), themes: s0.themes || [], uis: s0.uis || [] },
    hud: readHud(old.hud),
    run: readRun(old.run) || readRun(old.runs?.free) || readRun(old),
  };
  let run = st.run;

  // Тема даёт цвета и картинки, стиль интерфейса меняет материал: краска, стекло или раскалённый металл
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
    fog = null; if (st.ui !== 'glass') return;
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
    const dt = Math.min(.05, (t - airT) / 1000); if (dt < .028) return; airT = t;
    const f = theme.fx, top = f.m === 'bat' ? F * .45 : F + 30; ag.clearRect(0, 0, W, F);
    for (const p of air) {
      p.x += ((f.dx || 0) * 42 * p.v + Math.sin(t / 900 + p.p) * 9) * dt; p.y += (f.dy * 42 * p.v + (f.flap ? Math.cos(t / 700 + p.p) * 16 : 0)) * dt;
      if (p.y > top) p.y = f.flap ? 0 : -25; if (p.y < -30) p.y = f.flap ? F * .4 : F + 20; if (p.x > W + 30) p.x = -25; if (p.x < -30) p.x = W + 25;
      ag.globalAlpha = f.m === 'bat' ? .9 : f.m === 'ring' ? .5 : .85;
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
    if (shake > 0 && !calm) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    const size = cell * N, pad = Math.min(8, bx - 2);
    const plate = (x, y, w, h, r, a) => {
      g.beginPath(); g.roundRect(x, y, w, h, r);
      if (fog) {
        g.save(); g.clip(); g.drawImage(fog, 0, 0, W, F); g.globalAlpha = a > .9 ? .5 : .36; g.fillStyle = theme.panel; g.fillRect(x, y, w, h);
        g.globalAlpha = 1; const s = g.createLinearGradient(x, y, x + w * .6, y + h); s.addColorStop(0, 'rgba(255,255,255,.26)'); s.addColorStop(.4, 'rgba(255,255,255,.04)'); s.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = s; g.fillRect(x, y, w, h); g.restore();
        g.beginPath(); g.roundRect(x + .75, y + .75, w - 1.5, h - 1.5, r); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); return;
      }
      g.globalAlpha = a; g.fillStyle = theme.panel; g.fill(); g.globalAlpha = 1;
      if (st.ui === 'fire') { g.lineWidth = 2; g.strokeStyle = a > .9 ? '#ff7a1a' : 'rgba(255,122,26,.55)'; g.stroke(); }
    };
    if (!fog) { g.globalAlpha = .4; g.fillStyle = '#000'; g.beginPath(); g.roundRect(bx - pad, by - pad + 5, size + pad * 2, size + pad * 2, 18); g.fill(); g.globalAlpha = 1; }
    plate(bx - pad, by - pad, size + pad * 2, size + pad * 2, 18, .97);
    plate(bx - pad, trayY, size + pad * 2, trayH, 18, .8);
    g.fillStyle = fog ? 'rgba(255,255,255,.13)' : theme.cell; for (let i = 0; i < V; i++) { g.beginPath(); g.roundRect(bx + (i % N) * cell + 1, by + (i / N | 0) * cell + 1, cell - 2, cell - 2, cell * .12); g.fill(); }

    const hit = target(); let glowing = null;
    if (hit) { const r = Logic.place(run.board, SHAPES[drag.p.s], hit.x, hit.y, drag.p.c + 1); if (r.lines.count) glowing = new Set(r.cleared); }
    for (let i = 0; i < V; i++) if (run.board[i]) {
      const x = bx + (i % N) * cell, y = by + (i / N | 0) * cell, dead = over && (i / N | 0) >= N - grey;
      let z = 1; if (dropAt?.set.has(i)) z = 1 + .14 * Math.max(0, 1 - (t - dropAt.t) / 130);
      if (dead) g.globalAlpha = .38;
      g.drawImage(sprite(glowing?.has(i) ? drag.p.c : run.board[i] - 1), x - cell * (z - 1) / 2, y - cell * (z - 1) / 2, cell * z, cell * z); g.globalAlpha = 1;
    }
    if (hit) drawPiece(drag.p, bx + hit.x * cell, by + hit.y * cell, cell, .5);
    if (glowing) {
      g.globalAlpha = .2 + .14 * Math.sin(t / 110); g.fillStyle = '#fff';
      for (const i of glowing) { g.beginPath(); g.roundRect(bx + (i % N) * cell + 1, by + (i / N | 0) * cell + 1, cell - 2, cell - 2, cell * .14); g.fill(); } g.globalAlpha = 1;
    }
    for (const f of fades) {
      const k = (t - f.t) / 260; const x = bx + (f.i % N) * cell, y = by + (f.i / N | 0) * cell;
      if (k < 0) { g.drawImage(sprite(f.c), x, y, cell, cell); continue; }
      if (k >= 1) continue;
      const z = k < .25 ? 1 + k * .6 : 1.15 * (1 - (k - .25) / .75); g.save(); g.translate(x + cell / 2, y + cell / 2); g.rotate(k * .7); g.drawImage(sprite(f.c), -cell * z / 2, -cell * z / 2, cell * z, cell * z);
      g.globalAlpha = Math.max(0, .8 - k * 1.6); g.fillStyle = '#fff'; g.fillRect(-cell * z / 2, -cell * z / 2, cell * z, cell * z); g.restore();
    }
    run.tray.forEach((p, k) => {
      if (!p || drag?.k === k || back?.k === k) return;
      const a = pieceAt(k, p), z = calm ? 1 : clamp((t - born[k]) / 200, .01, 1), e = 1 - (1 - z) ** 3, s = SHAPES[p.s], q = a.q * e;
      drawPiece(p, a.x + s.w * (a.q - q) / 2, a.y + s.h * (a.q - q) / 2, q, 1);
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
    if (back) { const k = clamp((t - back.t) / 160, 0, 1), e = 1 - (1 - k) ** 3, a = pieceAt(back.k, back.p); drawPiece(back.p, back.x + (a.x - back.x) * e, back.y + (a.y - back.y) * e, cell + (a.q - cell) * e); if (k >= 1) { back = null; dirty = true; } }
    if (drag) drawPiece(drag.p, drag.x, drag.y, drag.q);
  }

  // ---------- главный цикл: рисуем поле, только когда что-то меняется ----------
  let dirty = true, fireT = 0;
  const bump = () => { const c = $('score').classList; if (c.contains('bump')) return; c.add('bump'); setTimeout(() => c.remove('bump'), 320); };
  function frame(t) {
    requestAnimationFrame(frame);
    if (t - fireT > (calm ? 1e9 : 32) || !fireT) { fireT = t; burn(t / 1000); }
    if (air.length && !document.querySelector('dialog[open]')) drawAir(t);
    if (drag) { drag.q += (cell - drag.q) * .35; aim(); }
    if (shake > 0) shake = shake < .4 ? 0 : shake * .88;
    tick(t);
    if (atHome || !run) return;
    if (shown !== run.score) { if (run.score - shown > 9) bump(); shown += Math.ceil((run.score - shown) / 9) || run.score - shown; $('score').textContent = shown; $('score').classList.toggle('long', shown > 99999); }
    fades = fades.filter(f => t - f.t < 260); bits = bits.filter(b => t - b.t < b.life); texts = texts.filter(b => t - b.t < b.life);
    const live = drag || back || shake || fades.length || bits.length || texts.length || over || t - Math.max(...born) < 260 || dropAt;
    if (live || dirty) { dirty = !!live; draw(t); }
    if (dropAt && t - dropAt.t > 140) dropAt = null;
  }

  // ---------- ход игры ----------
  const anyFits = () => run.tray.some(p => p && Logic.fitsAnywhere(run.board, SHAPES[p.s]));
  const say = (txt, x, y, size, c, wait = 0, life = 1100) => texts.push({ txt, x, y, size: cell * size, c, t: now() + wait, life });

  const toasts = []; let toasting = false;
  function toast(txt) { if (txt) toasts.push(txt); if (toasting || !toasts.length) return; toasting = true; const el = $('toast'); el.textContent = toasts.shift(); (document.querySelector('dialog[open]') || document.body).append(el); el.hidden = false; setTimeout(() => { el.hidden = true; toasting = false; toast(); }, 2600); }

  function refill() {
    const used = []; run.tray = Logic.deal(run.board, Math.random, run.score).map(s => { let c; do c = Math.random() * 7 | 0; while (used.includes(c)); used.push(c); return { s, c }; });
    const t = now(); born = [t, t + 70, t + 140];
  }
  function reset() { over = false; grey = 0; fades = []; bits = []; texts = []; back = drag = null; shown = run.score; $('score').textContent = shown; $('score').classList.toggle('long', shown > 99999); dirty = true; hud(); }
  function start() {
    run = st.run = { board: Logic.emptyBoard(), score: 0, combo: 0, dry: 0, lines: 0, top: 0, moves: 0, ms: 0, startBest: st.best };
    st.stat.games++; refill(); reset(); save();
  }
  // Полоска над полем: линии за партию, комбо и сколько ходов оно ещё продержится
  function hud() {
    $('best').textContent = st.best; $('lines').textContent = run.lines;
    $('combo').classList.toggle('on', run.combo > 0); $('comboText').textContent = run.combo ? 'Комбо ×' + run.combo : 'Комбо';
    $('combo').querySelectorAll('i').forEach((el, i) => el.classList.toggle('lit', run.combo > 0 && i < 3 - run.dry));
    paintHud();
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
    run.board = r.next; run.tray[k] = null; run.moves++;
    // комбо держится, пока линии убираются не реже чем раз в три хода
    if (n) { run.combo++; run.dry = 0; } else if (++run.dry >= 3) run.combo = 0;
    const clean = n > 0 && r.next.every(v => !v), add = Logic.points(shape, n, run.combo, clean);
    run.score += add; dropAt = { t, set: new Set(shape.cells.map(([x, y]) => (at.y + y) * N + at.x + x)) };
    sfx.drop(); buzz(n ? n > 1 || run.combo > 2 ? 'heavy' : 'medium' : 'light');
    if (n) {
      explode(r.cleared, r.filled, mx, my, 60);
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
    const step = setInterval(() => { if (run !== mine || !over || atHome) return clearInterval(step); grey = ++i; if (i >= N) { clearInterval(step); setTimeout(() => run === mine && over && !atHome && showOver(), 350); } }, 70);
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
['theme8', 'Вокруг света', 'Поиграйте во всех темах', s => s.themes.length, 8], ['ui3', 'Модник', 'Попробуйте все три стиля', s => s.uis.length, 3],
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
  let mood = 'happy';
  function paintHome() {
    const c = $('hero'), q = c.getContext('2d'), L = $('logo'), l = L.getContext('2d'), k = 3; c.width = c.height = 900; q.scale(8.5, 8.5); q.translate(2.9, 2.5); Themes.hero(q, theme.id, mood);
    L.width = 380 * k; L.height = 168 * k; l.scale(k, k); const plain = { ...theme, motifs: [] };
    [['G', 2, 98, 2, 88, -.06], ['O', 4, 192, 6, 88, .05], ['B', 0, 6, 94, 70, -.05], ['L', 1, 80, 90, 70, .04], ['A', 3, 154, 95, 70, -.03], ['S', 4, 228, 91, 70, .05], ['T', 6, 302, 94, 70, -.04]].forEach(([ch, col, x, y, z, a]) => {
      l.save(); l.translate(x + z / 2, y + z / 2); l.rotate(a); Themes.block(l, plain, col, -z / 2, -z / 2, z); l.font = `900 ${z * .74}px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif`; l.textAlign = 'center'; l.textBaseline = 'middle';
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
  const rgba = (c, a) => `rgba(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))},${a})`;
  function setTheme(id) {
    theme = skin(id); document.body.dataset.ui = st.ui;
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
    for (const b of $('grid').children) {
      const q = b.firstChild.getContext('2d'), t = Themes.get(b.dataset.id);
      q.save(); q.translate(0, -236); Themes.scene(t.id, q, 400, 430); q.restore();
      [[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 2, 1]].forEach(([c, x, y]) => Themes.block(q, t, c, 122 + x * 52, 42 + y * 52, 52));
    }
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.id; setTheme(st.theme); awards(); save(); wake(); sfx.clear(1, 1); buzz('light'); });
  $('styles').innerHTML = UIS.map(([id, name]) => `<button data-id="${id}"><div data-ui="${id}"><i class="b main">▶</i></div><span>${name}</span></button>`).join('');
  $('styles').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.ui = b.dataset.id; setTheme(theme.id); awards(); save(); wake(); sfx.clear(1, 1); buzz('light'); };
  for (const id of ['openLook', 'homeLook']) $(id).onclick = () => { paintCards(); $('look').showModal(); };

  // Огонь: у каждой горящей кнопки свой холст под надписью
  function burn(t) {
    const list = [];
    for (const el of document.querySelectorAll('[data-ui=fire] .b')) {
      const box = el.closest('[data-ui]'); if (box.dataset.ui !== 'fire' || !el.offsetWidth) continue;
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
  for (const id of ['look', 'menu', 'awards', 'hudSet']) $(id).addEventListener('click', e => { if (e.target !== $(id)) return; const r = $(id).getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $(id).close(); });
  for (const id of ['sound', 'haptic']) { $(id).checked = st[id]; $(id).onchange = () => { st[id] = $(id).checked; save(); if (id === 'sound') { wake(); sfx.drop(); } else buzz('medium'); }; }
  $('hapticRow').hidden = !native && !navigator.vibrate; if ($('hapticRow').hidden) $('hapticRow').style.display = 'none';

  // ---------- виджеты на экране (HUD) ----------
  const clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
  // название, значение и самое длинное значение: под него резервируем место
  const LONG = { best: '99999', left: '99999', time: '99:59', moves: '999', lines: '999', spm: '9999', combo: '×99', top: '×99', fill: '100%', games: '999', clock: '23:59', fps: '120' };
  const WIDGETS = [
    ['best', 'Рекорд', () => st.best], ['left', 'До рекорда', () => (!st.best ? 0 : run.score >= st.best ? 'побит!' : st.best - run.score)],
    ['time', 'Время', () => clock(run.ms / 1000)], ['moves', 'Ходы', () => run.moves],
    ['lines', 'Линии', () => run.lines], ['spm', 'Очки/мин', () => (run.ms < 5000 ? 0 : Math.round((run.score - (run.base || 0)) / run.ms * 60000))],
    ['combo', 'Комбо', () => '×' + run.combo], ['top', 'Лучшее комбо', () => '×' + run.top],
    ['fill', 'Поле занято', () => Math.round(run.board.filter(Boolean).length / V * 100) + '%'], ['games', 'Партий', () => st.stat.games],
    ['clock', 'Часы', () => new Date().toTimeString().slice(0, 5)], ['fps', 'FPS', () => fps],
  ];
  let fps = 60, frames = 0, tickT = 0, lastT = 0, editing = null;
  const hudEls = new Map();
  // Раз в полсекунды обновляем цифры. Время партии идёт, только пока на экране сама игра
  function tick(t) {
    frames++; const dt = t - lastT; lastT = t;
    if (run && !atHome && !over && !editing && !document.querySelector('dialog[open]')) run.ms += Math.min(dt, 100);
    if (t - tickT > 500) { fps = Math.round(frames * 1000 / (t - tickT)); frames = 0; tickT = t; paintHud(); }
  }
  function paintHud() {
    if (atHome || !run) return;
    for (const [id, , val] of WIDGETS) { const el = hudEls.get(id); if (!el) continue; const v = String(val()); if (el.lastChild.textContent !== v) el.lastChild.textContent = v; }
  }
  const putHud = (el, p) => { el.style.left = `calc(10px + ${p.x} * (100% - 20px))`; el.style.top = p.y * 100 + '%'; el.style.transform = `translate(${-p.x * 100}%,${-p.y * 100}%)`; };
  function buildHud() {
    const box = $('hud'), h = st.hud; for (const el of hudEls.values()) el.remove(); hudEls.clear();
    box.style.setProperty('--hs', h.size); box.style.setProperty('--hc', HUD_COLORS[h.color] || '#fff'); box.classList.toggle('bare', !h.bg); box.classList.toggle('rainbow', h.color === 'rainbow');
    for (const [id, name] of WIDGETS) if (h.on[id]) {
      const el = document.createElement('div'), a = document.createElement('b'), b = document.createElement('span'); el.className = 'w'; el.dataset.id = id; a.textContent = name; b.textContent = LONG[id];
      el.append(a, b); box.append(el); el.room = el.offsetWidth; hudEls.set(id, el); putHud(el, h.on[id]);
    }
    paintHud();
  }
  // Новому виджету ищем свободное место: под фигурами, потом под счётом, потом по краям полки и поля.
  // Меряем настоящие размеры, чтобы виджеты не налезали друг на друга
  function autoPlace(id) {
    const el = hudEls.get(id), box = $('hud'), top = box.offsetTop, full = box.offsetHeight, w = el.room, h = el.offsetHeight, ys = [], left = (k, x) => 10 + x * (W - 20 - hudEls.get(k).room);
    const taken = [...hudEls].filter(([k]) => k !== id && !st.hud.on[k].wait).map(([k, e]) => { const l = left(k, st.hud.on[k].x), r = e.getBoundingClientRect(); return { left: l, right: l + e.room, top: r.top, bottom: r.bottom }; });
    const safeB = parseFloat(getComputedStyle($('safe')).paddingBottom) || 0;
    for (let y = trayY + trayH + 8; y + h < H - Math.max(8, safeB); y += h + 6) ys.push(y);
    for (let y = by - 48 - h; y > top + 72; y -= h + 6) ys.push(y);
    for (const y of [trayY + trayH - h - 4, trayY + 4, by + 5]) ys.push(y);
    for (let y = by + cell * N - h - 5; y > by + h; y -= h + 6) ys.push(y);
    let spot = { x: .5, y: .5 };
    find: for (const y of ys) for (const fx of [0, 1, .5]) {
      const x = left(id, fx);
      if (!taken.some(r => x < r.right + 6 && x + w + 6 > r.left && y < r.bottom + 3 && y + h > r.top - 3)) { spot = { x: fx, y: clamp((y - top) / (full - h), 0, 1) }; break find; }
    }
    st.hud.on[id] = { ...spot, auto: true }; putHud(el, st.hud.on[id]);
  }
  // Сменился размер: заново раскладываем те, что игрок сам не двигал
  function reflow() {
    buildHud(); const ids = WIDGETS.map(w => w[0]).filter(id => st.hud.on[id]?.auto);
    for (const id of ids) st.hud.on[id].wait = true;
    for (const id of ids) autoPlace(id);
  }
  function hudForm() {
    const h = st.hud;
    for (const b of $('hudList').children) b.setAttribute('aria-pressed', !!h.on[b.dataset.id]);
    for (const b of $('hudColors').children) b.setAttribute('aria-pressed', b.dataset.id === h.color);
    $('hudSize').textContent = Math.round(h.size * 100) + '%'; $('hudLess').disabled = h.size <= .71; $('hudMore').disabled = h.size >= 1.59; $('hudBg').checked = h.bg; $('hudPlace').disabled = !Object.keys(h.on).length;
  }
  const hudSave = () => { buildHud(); hudForm(); save(); };
  $('hudList').innerHTML = WIDGETS.map(([id, name]) => `<button data-id="${id}">${name}</button>`).join('');
  $('hudColors').innerHTML = Object.entries(HUD_COLORS).map(([id, c]) => `<button data-id="${id}" aria-label="${{ gold: 'Золотой', white: 'Белый', red: 'Красный', green: 'Зелёный', blue: 'Голубой', pink: 'Розовый', rainbow: 'Радуга' }[id]}" style="${c ? 'background:' + c : ''}"></button>`).join('');
  $('hudList').onclick = e => { const id = e.target.dataset.id; if (!id) return; wake(); if (st.hud.on[id]) delete st.hud.on[id]; else { st.hud.on[id] = { x: .5, y: .5, wait: true }; buildHud(); autoPlace(id); } sfx.pick(); buzz('light'); hudSave(); };
  $('hudColors').onclick = e => { if (!e.target.dataset.id) return; st.hud.color = e.target.dataset.id; buzz('light'); hudSave(); };
  for (const [id, d] of [['hudLess', -.1], ['hudMore', .1]]) $(id).onclick = () => { st.hud.size = clamp(Math.round((st.hud.size + d) * 10) / 10, .7, 1.6); reflow(); hudSave(); };
  $('hudBg').onchange = () => { st.hud.bg = $('hudBg').checked; hudSave(); };
  $('menuHud').onclick = () => { $('menu').close(); hudForm(); $('hudSet').showModal(); };

  // Расстановка: игра стоит, виджеты двигаются пальцем и прилипают к краям, центру и друг к другу
  const bar = document.createElement('div'); bar.id = 'hudBar'; bar.innerHTML = '<p>Двигайте виджеты пальцем</p><button class="b" id="hudMoreSet">Виджеты</button><button class="b main" id="hudDone">Готово</button>';
  const guides = ['gx', 'gy'].map(c => { const el = document.createElement('i'); el.className = c; el.hidden = true; return el; });
  $('hud').append(bar, ...guides);
  $('hudPlace').onclick = () => {
    $('hudSet').close(); if (editing) return;
    editing = { home: atHome };
    if (atHome) { run = st.run || { board: Logic.emptyBoard(), tray: [{ s: 8, c: 0 }, { s: 4, c: 3 }, { s: 13, c: 5 }], score: 0, combo: 0, dry: 0, lines: 0, top: 0, moves: 0, ms: 0, startBest: st.best }; atHome = false; document.body.classList.remove('home'); $('hint').hidden = true; reset(); }
    $('hud').classList.add('edit'); paintHud();
  };
  $('hudMoreSet').onclick = () => { hudForm(); $('hudSet').showModal(); };
  $('hudDone').onclick = () => { const back = editing?.home; editing = null; $('hud').classList.remove('edit'); save(); if (back) { run = st.run; home(); } };
  let grab = null;
  $('hud').addEventListener('pointerdown', e => {
    const el = e.target.closest('.w'); if (!editing || !el || grab) return;
    const r = el.getBoundingClientRect(); grab = { id: e.pointerId, el, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
    try { el.setPointerCapture(e.pointerId); } catch { /* палец уже поднят */ }
    $('hud').classList.add('drag'); wake(); sfx.pick(); buzz('light');
  });
  $('hud').addEventListener('pointermove', e => {
    if (grab?.id !== e.pointerId) return;
    const box = $('hud').getBoundingClientRect(), { w, h } = grab, lines = [null, null], pos = [e.clientX - grab.dx - box.left, e.clientY - grab.dy - box.top];
    const rest = [...hudEls.values()].filter(o => o !== grab.el).map(o => o.getBoundingClientRect());
    [[box.width, w, 'left', 'right', box.left], [box.height, h, 'top', 'bottom', box.top]].forEach(([full, s, a, b, o], k) => {
      let near = 7; const main = [[10, 10], [full - 10 - s, full - 10], [(full - s) / 2, full / 2]], p = pos[k];
      // края и центр экрана важнее соседей
      const stops = main.some(m => Math.abs(p - m[0]) < 7) ? main : [...rest.flatMap(r => [[r[a] - o, r[a] - o], [r[b] - o - s, r[b] - o], [r[b] - o + 5, r[b] - o + 2], [r[a] - o - s - 5, r[a] - o - 2]])];
      for (const [v, line] of stops) if (Math.abs(p - v) < near) { near = Math.abs(p - v); pos[k] = v; lines[k] = line; }
      pos[k] = clamp(pos[k], k ? 0 : 10, full - s - (k ? 0 : 10));
    });
    guides.forEach((g, k) => { g.hidden = lines[k] === null; g.style[k ? 'top' : 'left'] = lines[k] + 'px'; });
    const p = st.hud.on[grab.el.dataset.id]; p.auto = false; p.x = clamp((pos[0] - 10) / Math.max(1, box.width - 20 - w), 0, 1); p.y = clamp(pos[1] / Math.max(1, box.height - h), 0, 1); putHud(grab.el, p);
  });
  for (const ev of ['pointerup', 'pointercancel']) $('hud').addEventListener(ev, e => { if (grab?.id !== e.pointerId) return; grab = null; guides.forEach(g => { g.hidden = true; }); $('hud').classList.remove('drag'); sfx.drop(); save(); });

  // ---------- запуск ----------
  setTheme(theme.id);
  addEventListener('resize', layout);
  buildHud();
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
