// Темы. Всё рисуется кодом, поэтому картинок и загрузок из сети нет.
// Чтобы добавить тему: допишите сцену в SCENES и запись в THEMES.
const Themes = (() => {
  const TAU = Math.PI * 2;

  // ---------- цвет и мелкие помощники ----------
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const p = rgb(a), q = rgb(b);
    return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const light = (c, t) => mix(c, '#ffffff', t);
  const dark = (c, t) => mix(c, '#000000', t);
  const seeded = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  function sky(g, w, h, ...stops) {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  const disc = (g, x, y, r, c) => { if (c) g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const oval = (g, x, y, a, b, c, rot = 0) => { if (c) g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill(); };
  const poly = (g, pts, c) => { if (c) g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); };
  const line = (g, pts, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); };
  function glow(g, x, y, r, c, a = 1) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r), [R, G, B] = rgb(c);
    gr.addColorStop(0, `rgba(${R},${G},${B},${a})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const wave = (y, a, len, ph) => x => y + Math.sin(x / len + ph) * a + Math.sin(x / len * 2.3 + ph * 2) * a * .35;
  function hill(g, w, h, f, c, c2) {
    if (c2) { const gr = g.createLinearGradient(0, f(w / 2), 0, h); gr.addColorStop(0, c); gr.addColorStop(1, c2); g.fillStyle = gr; } else g.fillStyle = c;
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, f(x));
    g.lineTo(w + 6, h); g.fill();
  }
  function stars(g, w, h, n, seed, c = '#ffffff') {
    const r = seeded(seed);
    for (let i = 0; i < n; i++) { g.globalAlpha = .3 + r() * .7; disc(g, r() * w, r() * h, .5 + r() * 1.3, c); }
    g.globalAlpha = 1;
  }

  // ---------- значки на кубиках, координаты от -1 до 1 ----------
  const petalRing = (g, n, r, a, b) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); oval(g, 0, -r, a, b); g.restore(); } };
  const starPath = (g, n, R, r) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); };
  const hole = (g, f) => { g.save(); g.globalCompositeOperation = 'destination-out'; f(); g.restore(); };
  const curve = (g, d, lw) => { const p = new Path2D(d); if (lw) { g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } else g.fill(p); };
  const M = {
    snowflake(g) { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); curve(g, 'M0 0V-.95M-.28-.82L0-.58L.28-.82M-.22-.48L0-.28L.22-.48', .15); g.restore(); } },
    star: g => starPath(g, 5, 1, .46),
    spark: g => starPath(g, 4, 1, .28),
    spruce: g => curve(g, 'M0-1L.5-.38H.26L.68.14H.36L.85.66H.16V1H-.16V.66H-.85L-.36.14H-.68L-.26-.38H-.5Z'),
    bauble(g) { disc(g, 0, .18, .74); g.fillRect(-.18, -.82, .36, .3); curve(g, 'M-.1-.85A.12.12 0 1 1 .1-.85', .1); hole(g, () => curve(g, 'M-.66.1L-.33.32L0 .1L.33.32L.66.1', .14)); },
    gift(g) { curve(g, 'M-.85-.2H.85V.12H-.85ZM-.72.22H-.13V.95H-.72ZM.13.22H.72V.95H.13Z'); curve(g, 'M0-.28C-.9-.3-.62-1.05 0-.28C.62-1.05.9-.3 0-.28', .17); },
    cane: g => curve(g, 'M-.1.92V-.35A.38.38 0 0 1 .62-.35V-.18', .32),
    pumpkin(g) { curve(g, 'M-.72-.5L-.2-.05H-.85ZM.72-.5L.2-.05H.85ZM0-.02L.14.22H-.14Z'); curve(g, 'M-.9.28C-.5.42.5.42.9.28C.7 1-.7 1-.9.28Z'); hole(g, () => { g.fillRect(-.36, .28, .22, .24); g.fillRect(.16, .28, .22, .24); g.fillRect(-.1, .62, .22, .3); }); },
    bat: g => curve(g, 'M0-.1L.14-.42L.24-.2C.5-.55.8-.5 1-.3C.8-.2.76.02.78.3C.6.1.44.14.36.36C.24.2.1.28 0 .56C-.1.28-.24.2-.36.36C-.44.14-.6.1-.78.3C-.76.02-.8-.2-1-.3C-.8-.5-.5-.55-.24-.2L-.14-.42Z'),
    ghost(g) { curve(g, 'M-.7.9V-.25A.7.7 0 0 1 .7-.25V.9L.36.62L0 .9L-.36.62Z'); hole(g, () => { oval(g, -.26, -.22, .13, .19); oval(g, .26, -.22, .13, .19); oval(g, 0, .2, .12, .15); }); },
    web(g) { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * TAU / 8); curve(g, 'M0-1V1', .08); g.restore(); } for (const r of [.42, .8]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * TAU / 8, b = a - TAU / 16; if (i) g.quadraticCurveTo(Math.sin(b) * r * .74, -Math.cos(b) * r * .74, Math.sin(a) * r, -Math.cos(a) * r); else g.moveTo(0, -r); } g.lineWidth = .08; g.stroke(); } },
    eye(g) { curve(g, 'M-1 0C-.5-.8.5-.8 1 0C.5.8-.5.8-1 0Z'); hole(g, () => disc(g, 0, 0, .42)); oval(g, 0, 0, .13, .36); },
    bone(g) { g.rotate(-.78); g.fillRect(-.6, -.18, 1.2, .36); for (const x of [-.68, .68]) for (const y of [-.2, .2]) disc(g, x, y, .26); },
    moon(g) { disc(g, -.05, 0, .88); hole(g, () => disc(g, .38, -.2, .74)); },
    fish(g) { curve(g, 'M-.95 0C-.55-.68.2-.66.5-.08L.98-.5V.5L.5.08C.2.66-.55.68-.95 0Z'); hole(g, () => disc(g, -.5, -.1, .12)); },
    shell(g) { curve(g, 'M0 .85L-.28.72C-1.05.2-1-.75 0-.82C1-.75 1.05.2.28.72Z'); hole(g, () => curve(g, 'M0 .6V-.55M-.14.56L-.5-.34M.14.56L.5-.34', .1)); },
    starfish(g) { g.lineJoin = 'round'; g.lineWidth = .3; starPath(g, 5, .78, .34); g.stroke(); hole(g, () => { disc(g, 0, 0, .1); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; disc(g, Math.cos(a) * .42, Math.sin(a) * .42, .09); } }); },
    waves: g => curve(g, 'M-.9-.38C-.55-.75-.35-.75 0-.38S.55 0 .9-.38M-.9.3C-.55-.07-.35-.07 0 .3S.55.68.9.3', .24),
    bubbles(g) { for (const [x, y, r] of [[-.25, .25, .55], [.52, -.35, .33], [-.3, -.68, .2]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = .14; g.stroke(); } },
    anchor: g => curve(g, 'M0-.42V.85M-.42-.18H.42M-.8.2C-.7.7-.35.85 0 .85C.35.85.7.7.8.2M0-.92A.24.24 0 1 1 0-.44A.24.24 0 1 1 0-.92', .2),
    octopus(g) { oval(g, 0, -.28, .6, .62); curve(g, 'M-.42.1C-.5.6-.6.75-.88.68M-.15.2C-.15.7-.25.85-.42.88M.15.2C.15.7.25.85.42.88M.42.1C.5.6.6.75.88.68', .22); hole(g, () => { disc(g, -.22, -.18, .12); disc(g, .22, -.18, .12); }); },
    planet(g) { disc(g, 0, 0, .56); g.save(); g.rotate(-.42); hole(g, () => { g.beginPath(); g.ellipse(0, 0, .98, .3, 0, 0, Math.PI); g.lineWidth = .32; g.stroke(); }); g.beginPath(); g.ellipse(0, 0, .98, .3, 0, -.5, Math.PI + .5); g.lineWidth = .15; g.stroke(); g.restore(); },
    rocket(g) { g.rotate(.6); curve(g, 'M0-1C.45-.6.42.1.3.5H-.3C-.42.1-.45-.6 0-1ZM-.38.05L-.74.62L-.32.5ZM.38.05L.74.62L.32.5ZM-.16.6H.16L0 1Z'); hole(g, () => disc(g, 0, -.32, .17)); },
    comet(g) { disc(g, -.38, .38, .44); curve(g, 'M-.1.02L.8-.88M.1.34L.9-.4M-.44-.12L.34-.88', .16); },
    orbit(g) { disc(g, 0, 0, .24); for (const a of [0, 1.05, 2.1]) { g.beginPath(); g.ellipse(0, 0, .95, .36, a, 0, TAU); g.lineWidth = .11; g.stroke(); } },
    ufo(g) { oval(g, 0, .12, 1, .34); curve(g, 'M-.46-.1C-.42-.85.42-.85.46-.1Z'); hole(g, () => { for (const x of [-.56, 0, .56]) disc(g, x, .15, .1); }); },
    swirl(g) { g.beginPath(); for (let a = 0; a < 13.5; a += .2) g.lineTo(Math.cos(a) * a * .066, Math.sin(a) * a * .066); g.lineWidth = .2; g.lineCap = 'round'; g.stroke(); },
    heart: g => curve(g, 'M0 .88C-1.5-.1-.85-1.15 0-.42C.85-1.15 1.5-.1 0 .88Z'),
    sweet(g) { oval(g, 0, 0, .52, .46, null, -.5); curve(g, 'M-.42.2L-.95.14L-.6.78ZM.42-.2L.95-.14L.6-.78Z'); hole(g, () => curve(g, 'M-.18.3C-.06.1-.1-.1.16-.3', .12)); },
    donut(g) { disc(g, 0, 0, .85); hole(g, () => { disc(g, 0, 0, .3); for (const [x, y, a] of [[-.5, -.3, 1], [.1, -.6, .3], [.56, -.1, 1.6], [.35, .48, .6], [-.3, .55, 2.2]]) { g.save(); g.translate(x, y); g.rotate(a); curve(g, 'M-.09 0H.09', .11); g.restore(); } }); },
    cone(g) { curve(g, 'M-.46.02H.46L0 1Z'); disc(g, 0, -.42, .46); oval(g, 0, -.1, .62, .15); },
    lolly(g) { curve(g, 'M0 .2V.98', .16); disc(g, 0, -.3, .64); hole(g, () => { g.translate(0, -.3); g.scale(.55, .55); M.swirl(g); }); },
    drops(g) { for (const [x, y, a] of [[-.5, -.5, .5], [.35, -.6, 2], [0, 0, 1.2], [-.55, .5, 2.6], [.55, .35, .3], [.1, .75, 1.7]]) { g.save(); g.translate(x, y); g.rotate(a); curve(g, 'M-.16 0H.16', .22); g.restore(); } },
    blossom(g) { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); curve(g, 'M0 0C-.62-.35-.42-.95-.13-.95L0-.8L.13-.95C.42-.95.62-.35 0 0Z'); g.restore(); } hole(g, () => disc(g, 0, 0, .15)); },
    fan(g) { curve(g, 'M0 .78L-.98-.2C-.5-.85.5-.85.98-.2Z'); hole(g, () => curve(g, 'M0 .6L-.5-.34M0 .6V-.5M0 .6L.5-.34', .08)); },
    lantern(g) { oval(g, 0, 0, .66, .58); g.fillRect(-.3, -.82, .6, .18); g.fillRect(-.3, .64, .6, .18); hole(g, () => curve(g, 'M-.6-.16H.6M-.6.16H.6', .09)); },
    petal: g => curve(g, 'M0 .9C-.95.3-.6-.7-.16-.88L0-.62L.16-.88C.6-.7.95.3 0 .9Z'),
    bird(g) { curve(g, 'M-.95-.1C-.5-.1-.4-.75.1-.95C0-.5.2-.35.4-.3L.96-.42L.6 0C.4.6-.2.7-.5.4L-.9.5L-.62.14Z'); },
    bamboo(g) { curve(g, 'M-.2.95V.4M-.2.24V-.3M-.2-.46V-.95', .26); curve(g, 'M-.05-.3C.2-.8.6-.8.95-.72C.75-.3.4-.15-.05-.3ZM0 .4C.25-.05.6-.05.9.05C.7.4.35.55 0 .4Z'); },
    maple: g => curve(g, 'M0-1L.2-.56L.44-.68L.4-.2L.72-.5L.78-.28L1-.24L.72.08L.82.24L.1.46L.08 1H-.08L-.1.46L-.82.24L-.72.08L-1-.24L-.78-.28L-.72-.5L-.4-.2L-.44-.68L-.2-.56Z'),
    leaf(g) { g.rotate(.7); curve(g, 'M0-1C.7-.5.6.35 0 .72C-.6.35-.7-.5 0-1Z'); curve(g, 'M0 .6V.98', .12); hole(g, () => curve(g, 'M0 .55V-.55M0 .2L.26-.05M0 .2L-.26-.05M0-.14L.22-.36M0-.14L-.22-.36', .08)); },
    acorn(g) { curve(g, 'M-.56-.05H.56C.56.5.25.75 0 .98C-.25.75-.56.5-.56-.05Z'); curve(g, 'M-.72-.16C-.7-.8.7-.8.72-.16ZM0-.6V-.9', .1); curve(g, 'M-.72-.16C-.7-.8.7-.8.72-.16Z'); },
    mushroom(g) { curve(g, 'M-.95.1C-.9-1.1.9-1.1.95.1Z'); curve(g, 'M-.28.2H.28L.36.85H-.36Z'); hole(g, () => { disc(g, -.4, -.25, .15); disc(g, .15, -.5, .14); disc(g, .5, -.12, .12); }); },
    apple(g) { curve(g, 'M0-.42C-.3-.68-.9-.5-.85.1C-.8.7-.35 1.05 0 .82C.35 1.05.8.7.85.1C.9-.5.3-.68 0-.42Z'); curve(g, 'M.02-.5C.05-.8.2-.95.45-.98', .15); },
    drop: g => curve(g, 'M0-.95C.3-.4.68 0 .68.32A.68.66 0 0 1-.68.32C-.68 0-.3-.4 0-.95Z'),
  };

  // ---------- фигуры для сцен ----------
  function spruce(g, x, y, s, c, snow) {
    g.fillStyle = dark(c, .45); g.fillRect(x - s * .05, y - s * .12, s * .1, s * .12);
    for (let i = 0; i < 4; i++) {
      const top = y - s + i * s * .19, half = s * (.15 + i * .075), bot = top + s * .33;
      poly(g, [[x, top], [x + half, bot], [x - half, bot]], c);
      poly(g, [[x, top], [x + half, bot], [x + half * .15, bot]], dark(c, .22));
      if (snow) { g.fillStyle = snow; g.beginPath(); g.moveTo(x, top); g.lineTo(x - half * .62, top + s * .2); g.quadraticCurveTo(x - half * .3, top + s * .15, x - half * .12, top + s * .22); g.quadraticCurveTo(x + half * .1, top + s * .13, x + half * .4, top + s * .14); g.fill(); }
    }
  }
  function pumpkin(g, x, y, r, lit) {
    oval(g, x, y + r * .72, r * 1.25, r * .16, 'rgba(0,0,0,.45)');
    if (lit) glow(g, x, y, r * 2.6, '#ff8a1e', .4);
    for (const [dx, a, c] of [[-.62, .5, '#b84508'], [.62, .5, '#9c3805'], [-.32, .55, '#dc5f0c'], [.32, .55, '#c9520a'], [0, .48, '#f27a18']]) oval(g, x + dx * r, y, r * a, r * .8, c);
    curve2(g, `M${x - r * .07} ${y - r * .72}C${x - r * .05} ${y - r},${x + r * .05} ${y - r * 1.12},${x + r * .22} ${y - r * 1.15}L${x + r * .28} ${y - r}C${x + r * .14} ${y - r * .96},${x + r * .12} ${y - r * .85},${x + r * .1} ${y - r * .72}Z`, '#3f5a23');
    g.save(); g.translate(x, y - r * .02); g.scale(r * .62, r * .62);
    g.fillStyle = lit ? '#ffe066' : '#3a1204';
    curve(g, 'M-.72-.5L-.2-.05H-.85ZM.72-.5L.2-.05H.85ZM0-.02L.14.22H-.14Z');
    curve(g, 'M-.9.28L-.5.42L-.38.3L-.22.46L.2.46L.36.3L.5.42L.9.28C.7 1-.7 1-.9.28Z');
    g.restore();
  }
  const curve2 = (g, d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
  function cloud(g, x, y, s, c, c2) {
    for (const [dx, dy, r] of [[-.9, .12, .36], [-.45, -.1, .5], [.1, -.28, .62], [.62, -.02, .46], [1, .16, .3]]) disc(g, x + dx * s, y + dy * s, r * s, c2);
    for (const [dx, dy, r] of [[-.9, .04, .34], [-.45, -.18, .48], [.1, -.36, .6], [.62, -.1, .44], [1, .08, .28]]) disc(g, x + dx * s, y + dy * s, r * s, c);
  }
  function lollipop(g, x, y, s, c, c2) {
    line(g, [[x, y], [x, y - s]], '#ffffff', s * .07);
    disc(g, x, y - s, s * .36, c);
    g.save(); g.translate(x, y - s); g.scale(s * .36, s * .36); g.strokeStyle = c2; M.swirl(g); g.restore();
    g.globalAlpha = .5; oval(g, x - s * .14, y - s * 1.17, s * .09, s * .05, '#ffffff', -.6); g.globalAlpha = 1;
  }

  // ---------- сцены ----------
  const SCENES = {
    classic(g, w, h) {
      sky(g, w, h, '#4a68d8', '#3550b4', '#25388a');
      const r = seeded(11), u = Math.min(w, h * .6);
      for (let i = 0; i < 16; i++) {
        const s = u * (.1 + r() * .22), x = r() * w, y = (i + r()) / 16 * h;
        g.save(); g.translate(x, y); g.rotate(r() * 1.5); g.globalAlpha = .5;
        g.fillStyle = i % 2 ? '#5a78e6' : '#2c449f'; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * .16); g.fill();
        g.globalAlpha = .35; g.fillStyle = '#8aa2ff'; g.beginPath(); g.roundRect(-s * .34, -s * .34, s * .68, s * .68, s * .08); g.fill(); g.restore();
      }
      g.globalAlpha = 1;
    },
    newyear(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#0a1638', '#16306b', '#2f5fa8', '#7fa9d8');
      stars(g, w, h * .6, 90, 7);
      const mx = w * .8, my = h * .17; glow(g, mx, my, u * .34, '#cfe2ff', .5); disc(g, mx, my, u * .085, '#f4f7ff'); disc(g, mx + u * .025, my - u * .015, u * .018, '#d5def0'); disc(g, mx - u * .03, my + u * .03, u * .012, '#d5def0');
      hill(g, w, h, wave(h * .7, u * .05, u * .22, 1), '#5c87c2');
      const r = seeded(5);
      for (let x = -10; x < w + 20; x += u * .075) spruce(g, x + r() * 12, h * .755 + r() * u * .03, u * (.15 + r() * .1), '#2d5a8c', '#a9c8e8');
      hill(g, w, h, wave(h * .755, u * .025, u * .3, 2), '#c4dbf2', '#9dbfe4');
      for (let x = u * .02; x < w + 20; x += u * .19) spruce(g, x + r() * 20, h * .83 + r() * u * .03, u * (.24 + r() * .09), '#1c5a4c', '#eef6ff');
      hill(g, w, h, wave(h * .85, u * .02, u * .26, 4), '#f5faff', '#b9d3ee');
      // ёлка с игрушками
      const tx = Math.max(w * .17, w / 2 - u * .62), ty = h * .955, ts = u * .46;
      oval(g, tx, ty, ts * .36, ts * .05, '#93b4d8'); spruce(g, tx, ty, ts, '#14694a', '#f7fbff');
      const balls = ['#ff3b4e', '#ffc93c', '#49b6ff', '#ff7ad1'];
      for (const [i, [dx, dy]] of [[-.1, .6], [.1, .66], [-.2, .36], [.03, .44], [.22, .36], [-.28, .17], [-.06, .2], [.14, .19], [.3, .16]].entries()) { const x = tx + dx * ts, y = ty - dy * ts; glow(g, x, y, ts * .1, balls[i % 4], .6); disc(g, x, y, ts * .032, balls[i % 4]); disc(g, x - ts * .01, y - ts * .01, ts * .009, '#ffffff'); }
      glow(g, tx, ty - ts, ts * .25, '#ffe27a', .8); g.save(); g.translate(tx, ty - ts); g.scale(ts * .075, ts * .075); g.fillStyle = '#ffd84a'; M.star(g); g.restore();
      // снеговик
      const sx = Math.min(w * .83, w / 2 + u * .62), sy = h * .955, s = u * .105;
      oval(g, sx, sy, s * 1.3, s * .22, '#93b4d8');
      for (const [dy, r2] of [[.75, .85], [2, .62], [3, .46]]) { disc(g, sx, sy - dy * s, r2 * s, '#c3d8ee'); disc(g, sx - s * .07, sy - dy * s - s * .05, r2 * s * .92, '#ffffff'); }
      line(g, [[sx - s * .55, sy - s * 2.1], [sx - s * 1.3, sy - s * 2.8]], '#5a3a22', s * .1); line(g, [[sx + s * .55, sy - s * 2.1], [sx + s * 1.3, sy - s * 2.6]], '#5a3a22', s * .1);
      g.fillStyle = '#e0273d'; g.beginPath(); g.roundRect(sx - s * .5, sy - s * 2.66, s, s * .22, s * .1); g.fill(); g.fillRect(sx + s * .12, sy - s * 2.6, s * .24, s * .75);
      disc(g, sx - s * .16, sy - s * 3.08, s * .06, '#22303f'); disc(g, sx + s * .16, sy - s * 3.08, s * .06); poly(g, [[sx - s * .02, sy - s * 3], [sx + s * .5, sy - s * 2.9], [sx - s * .02, sy - s * 2.86]], '#ff8a1e');
      disc(g, sx, sy - s * 2, s * .06, '#22303f'); disc(g, sx, sy - s * 1.7, s * .06); g.fillRect(sx - s * .55, sy - s * 3.42, s * 1.1, s * .12); g.fillRect(sx - s * .36, sy - s * 4, s * .72, s * .62); g.fillStyle = '#e0273d'; g.fillRect(sx - s * .36, sy - s * 3.56, s * .72, s * .14);
      // гирлянда
      const n = Math.max(3, Math.round(w / (u * .34))), seg = w / n;
      for (let i = 0; i < n; i++) {
        g.strokeStyle = '#0c2a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * seg, 0); g.quadraticCurveTo(i * seg + seg / 2, u * .13, (i + 1) * seg, 0); g.stroke();
        for (let k = 1; k < 5; k++) { const t = k / 5, x = (i + t) * seg, y = 2 * t * (1 - t) * u * .13 + 3, c = balls[(i * 4 + k) % 4]; glow(g, x, y + 5, u * .045, c, .75); oval(g, x, y + 5, u * .0095, u * .014, c); }
      }
    },
    halloween(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#170826', '#3a1152', '#7b2358', '#d9571f');
      stars(g, w, h * .4, 50, 3, '#ffe9c4');
      const mx = w * .24, my = h * .2; glow(g, mx, my, u * .6, '#ffb347', .45); disc(g, mx, my, u * .19, '#ffcf7a'); g.globalAlpha = .25; for (const [x, y, r] of [[-.06, -.05, .04], [.07, .03, .055], [-.03, .09, .03], [.05, -.1, .022]]) disc(g, mx + x * u, my + y * u, r * u, '#c97a2a'); g.globalAlpha = 1;
      hill(g, w, h, wave(h * .76, u * .04, u * .24, 2), '#5a1a4a');
      const hx = Math.min(w * .72, w / 2 + u * .4), hy = h * .84, s = u * .3, C = '#1d0a24';
      hill(g, w, h, x => h * .85 - Math.exp(-(((x - hx) / (u * .34)) ** 2)) * u * .07, '#2d0e30');
      g.fillStyle = C; g.fillRect(hx - s * .5, hy - s * .75, s, s * .85); g.fillRect(hx - s * .66, hy - s * 1.15, s * .34, s * 1.2); g.fillRect(hx + s * .24, hy - s * .98, s * .3, s);
      poly(g, [[hx - s * .76, hy - s * 1.12], [hx - s * .49, hy - s * 1.75], [hx - s * .22, hy - s * 1.12]], C); poly(g, [[hx - s * .36, hy - s * .74], [hx - s * .02, hy - s * 1.22], [hx + s * .36, hy - s * .74]]); poly(g, [[hx + s * .15, hy - s * .95], [hx + s * .39, hy - s * 1.45], [hx + s * .63, hy - s * .95]]); g.fillRect(hx - s * .5, hy - s * 1.9, s * .02, s * .2);
      const win = (x, y, a, b) => { glow(g, hx + x * s, hy + y * s, s * .24, '#ffb52e', .55); g.fillStyle = '#ffcf4a'; g.beginPath(); g.roundRect(hx + (x - a / 2) * s, hy + (y - b / 2) * s, a * s, b * s, [a * s / 2, a * s / 2, 0, 0]); g.fill(); g.fillStyle = C; g.fillRect(hx + x * s - s * .008, hy + (y - b / 2) * s, s * .016, b * s); g.fillRect(hx + (x - a / 2) * s, hy + y * s, a * s, s * .016); };
      win(-.49, -.9, .13, .22); win(-.49, -.42, .13, .2); win(-.13, -.52, .14, .2); win(.13, -.52, .14, .2); win(.39, -.72, .12, .2); win(.39, -.34, .12, .18); win(0, -.1, .2, .3);
      // сухое дерево
      const t = Math.max(w * .13, w / 2 - u * .66), b = h * .9, q = u * .4; 
      const branch = (x, y, a, l, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; line(g, [[x, y], [x2, y2]], '#16071c', q * .02 * d); if (d > 1) { branch(x2, y2, a - .5, l * .7, d - 1); branch(x2, y2, a + .42, l * .74, d - 1); } };
      branch(t, b, -1.5, q * .34, 5);
      hill(g, w, h, wave(h * .885, u * .018, u * .2, 1), '#170719', '#0c0410');
      for (const x of [.3, .36, .42, .48, .54, .6]) { const X = w / 2 + (x - .45) * u * 1.6, Y = h * .905; g.fillStyle = '#2a0f30'; g.fillRect(X, Y - u * .09, u * .018, u * .12); poly(g, [[X - 1, Y - u * .09], [X + u * .009, Y - u * .12], [X + u * .018 + 1, Y - u * .09]]); } g.fillRect(w / 2 - u * .28, h * .905 - u * .06, u * .56, u * .012);
      pumpkin(g, Math.max(w * .17, w / 2 - u * .6), h * .945, u * .088, true); pumpkin(g, Math.max(w * .17, w / 2 - u * .6) + u * .17, h * .965, u * .056, false); pumpkin(g, Math.min(w * .85, w / 2 + u * .64), h * .95, u * .075, true);
    },
    ocean(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#3fd0d8', '#1393c0', '#0c5d9c', '#0a3a74');
      for (let i = 0; i < 6; i++) { const x = w * (i * .2 - .05); const gr = g.createLinearGradient(0, 0, 0, h * .75); gr.addColorStop(0, 'rgba(255,255,255,.26)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); poly(g, [[x, 0], [x + u * .1, 0], [x + u * .34, h * .75], [x + u * .02, h * .75]], gr); }
      hill(g, w, h, wave(h * .78, u * .07, u * .17, 1), '#0f5f9a'); hill(g, w, h, wave(h * .85, u * .05, u * .13, 3), '#0c4f88');
      const fish = (x, y, s, c, c2) => { g.save(); g.translate(x, y); g.scale(s, Math.abs(s)); poly(g, [[.6, 0], [1.15, -.45], [1.15, .45]], c2); poly(g, [[-.1, -.45], [.4, -.8], [.4, -.3]]); oval(g, 0, 0, .8, .52, c); g.save(); g.beginPath(); g.ellipse(0, 0, .8, .52, 0, 0, TAU); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(-.28, -1, .18, 2); g.fillRect(.24, -1, .15, 2); g.restore(); disc(g, -.5, -.12, .12, '#ffffff'); disc(g, -.52, -.12, .065, '#12263a'); g.restore(); };
      fish(w * .84, h * .135, -u * .05, '#ffd23f', '#f2a51a'); fish(w * .14, h * .8, -u * .06, '#ff7a2f', '#e2541a'); fish(w * .24, h * .765, -u * .035, '#ff7a2f', '#e2541a');
      const weed = (x, y, s, c, ph) => { g.strokeStyle = c; g.lineWidth = s * .085; g.lineCap = 'round'; g.beginPath(); for (let t = 0; t <= 1; t += .05) g.lineTo(x + Math.sin(t * 6 + ph) * s * .09, y - t * s); g.stroke(); };
      const L = Math.max(w * .08, w / 2 - u * .68), R = Math.min(w * .92, w / 2 + u * .68);
      for (const [i, d] of [0, .06, .12, .17].entries()) weed(L + d * u, h * .97, u * (.38 - i * .06), i % 2 ? '#2fb574' : '#1c8a66', i); for (const [i, d] of [0, .05, .1].entries()) weed(R - d * u, h * .97, u * (.3 - i * .05), i % 2 ? '#2fb574' : '#1c8a66', i + 2);
      hill(g, w, h, wave(h * .935, u * .014, u * .2, 2), '#f2d79a', '#d3a862');
      const coral = (x, y, a, l, d, c) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; line(g, [[x, y], [x2, y2]], c, l * .42); if (d) { coral(x2, y2, a - .55, l * .74, d - 1, c); coral(x2, y2, a + .5, l * .74, d - 1, c); } };
      coral(R - u * .2, h * .95, -1.6, u * .06, 3, '#ff5d7d'); coral(L + u * .28, h * .955, -1.5, u * .042, 3, '#b56cff');
      g.save(); g.translate(w / 2 + u * .06, h * .962); g.rotate(.3); g.scale(u * .045, u * .045); g.fillStyle = g.strokeStyle = '#ff8a3d'; g.lineJoin = 'round'; g.lineWidth = .3; starPath(g, 5, .78, .34); g.stroke(); g.restore();
    },
    space(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#090a24', '#1a1450', '#2a1458', '#120a30');
      glow(g, w * .2, h * .4, u * .8, '#c23bd0', .32); glow(g, w * .95, h * .65, u * .8, '#2f7bff', .35); glow(g, w * .6, h * .08, u * .55, '#ff5a8a', .22);
      stars(g, w, h, 190, 19);
      const px = w * .17, py = h * .165, R = u * .095; g.save(); g.translate(px, py); g.rotate(-.35);
      g.strokeStyle = '#f7c98b'; g.lineWidth = R * .2; g.beginPath(); g.ellipse(0, 0, R * 1.75, R * .5, 0, Math.PI, TAU); g.stroke();
      const gr = g.createLinearGradient(-R, -R, R, R); gr.addColorStop(0, '#ffb26b'); gr.addColorStop(1, '#b23a6b'); disc(g, 0, 0, R, gr); g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); g.globalAlpha = .25; g.fillStyle = '#fff'; g.fillRect(-R, -R * .5, R * 2, R * .2); g.fillRect(-R, R * .15, R * 2, R * .12); g.restore();
      g.beginPath(); g.ellipse(0, 0, R * 1.75, R * .5, 0, 0, Math.PI); g.stroke(); g.restore();
      const bx = w * .9, by = h * .775; disc(g, bx, by, u * .13, '#2a78d8'); g.save(); g.beginPath(); g.arc(bx, by, u * .13, 0, TAU); g.clip(); oval(g, bx - u * .05, by - u * .05, u * .07, u * .04, '#4cc27a', .4); oval(g, bx + u * .04, by + u * .05, u * .08, u * .035, '#4cc27a', -.3); disc(g, bx + u * .07, by + u * .06, u * .15, 'rgba(6,8,40,.4)'); g.restore();
      hill(g, w, h, x => h * .9 + ((x - w / 2) / w) ** 2 * u * .12 + Math.sin(x / u * 9) * u * .005, '#b9b4d8', '#6a628f');
      for (const [x, y, r] of [[.1, .955, .045], [.36, .93, .03], [.55, .97, .055], [.78, .94, .035], [.93, .975, .04]]) { oval(g, x * w, y * h, r * u, r * u * .38, '#7d76a6'); oval(g, x * w, y * h + r * u * .08, r * u * .86, r * u * .28, '#958eb9'); }
      const rx = Math.max(w * .2, w / 2 - u * .55), ry = h * .93, s = u * .15;
      oval(g, rx, ry, s * .7, s * .12, '#6a628f');
      poly(g, [[rx - s * .3, ry - s * .6], [rx - s * .62, ry], [rx - s * .22, ry - s * .2]], '#e0345a'); poly(g, [[rx + s * .3, ry - s * .6], [rx + s * .62, ry], [rx + s * .22, ry - s * .2]], '#a91f45');
      curve2(g, `M${rx} ${ry - s * 1.9}C${rx + s * .55} ${ry - s * 1.3},${rx + s * .45} ${ry - s * .5},${rx + s * .28} ${ry - s * .14}H${rx - s * .28}C${rx - s * .45} ${ry - s * .5},${rx - s * .55} ${ry - s * 1.3},${rx} ${ry - s * 1.9}Z`, '#f5f5ff');
      curve2(g, `M${rx} ${ry - s * 1.9}C${rx + s * .55} ${ry - s * 1.3},${rx + s * .45} ${ry - s * .5},${rx + s * .28} ${ry - s * .14}H${rx + s * .1}C${rx + s * .22} ${ry - s * .6},${rx + s * .2} ${ry - s * 1.3},${rx} ${ry - s * 1.9}Z`, '#c5c4e2');
      curve2(g, `M${rx} ${ry - s * 1.9}Q${rx + s * .26} ${ry - s * 1.62} ${rx + s * .33} ${ry - s * 1.4}H${rx - s * .33}Q${rx - s * .26} ${ry - s * 1.62} ${rx} ${ry - s * 1.9}Z`, '#e0345a'); disc(g, rx, ry - s * .98, s * .2, '#e0345a'); disc(g, rx, ry - s * .98, s * .13, '#6fd3ff');
    },
    candy(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#ff9fcf', '#ffc4dc', '#ffe6d6', '#fff3da');
      for (const [i, c] of ['#ff7f9f', '#ffb56b', '#ffe783', '#a6ecc0', '#9ad4ff', '#d3b0ff'].entries()) { g.strokeStyle = c; g.globalAlpha = .75; g.lineWidth = u * .034; g.beginPath(); g.arc(w * .5, h * .8, u * (.98 - i * .034), Math.PI, TAU); g.stroke(); } g.globalAlpha = 1;
      cloud(g, w * .1, h * .17, u * .12, '#ffffff', '#ffd9ec'); cloud(g, w * .92, h * .13, u * .1, '#ffffff', '#ffd9ec');
      hill(g, w, h, wave(h * .77, u * .05, u * .2, 1), '#c9a7ff', '#a67ff0');
      const drip = (y, a, len, ph, c, d) => { hill(g, w, h, wave(y, a, len, ph), c); const f = wave(y, a, len, ph); g.fillStyle = d; const r = seeded(9), st = u * .085; g.beginPath(); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, f(x)); for (let x = Math.ceil(w / st) * st; x >= -st; x -= st) { const b = u * (.03 + r() * .05); const y2 = f(x + st / 2) + b; g.lineTo(x + st, f(x + st) + u * .02); g.bezierCurveTo(x + st, y2 + u * .02, x + st * .35, y2 + u * .02, x + st * .3, f(x) + u * .02); } g.fill(); };
      const L = Math.max(w * .1, w / 2 - u * .66), R = Math.min(w * .9, w / 2 + u * .66);
      lollipop(g, L + u * .02, h * .9, u * .26, '#ff4f8b', '#ffffff'); lollipop(g, L + u * .2, h * .92, u * .17, '#37c6c0', '#fff6c9'); lollipop(g, R, h * .9, u * .22, '#ffa52e', '#ffffff');
      const cane = (x, y, s) => { const p = new Path2D(`M${x} ${y}V${y - s}A${s * .2} ${s * .2} 0 0 0 ${x - s * .4} ${y - s}V${y - s * .9}`); g.lineCap = 'round'; g.lineWidth = s * .15; g.strokeStyle = '#ffffff'; g.stroke(p); g.lineCap = 'butt'; g.setLineDash([s * .09, s * .11]); g.strokeStyle = '#f0304f'; g.stroke(p); g.setLineDash([]); };
      cane(R - u * .15, h * .93, u * .17);
      drip(h * .865, u * .022, u * .22, 3, '#8a4b2c', '#ff8fbd');
      const r = seeded(21); for (let i = 0; i < w * h / 9000; i++) { const x = r() * w, y = h * (.945 + r() * .055); g.save(); g.translate(x, y); g.rotate(r() * 3); g.strokeStyle = ['#ffe783', '#9ad4ff', '#ffffff', '#a6ecc0'][i % 4]; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.stroke(); g.restore(); }
    },
    sakura(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#8fcbe8', '#c9e6f0', '#ffe3e6', '#ffd0da');
      disc(g, w * .78, h * .17, u * .1, '#ff6f6a');
      const fx = w * .46, top = h * .645, b = h * .83, k = u * .62;
      curve2(g, `M${fx - k} ${b}C${fx - k * .5} ${b - u * .06},${fx - k * .22} ${top + u * .05},${fx - k * .13} ${top}H${fx + k * .13}C${fx + k * .22} ${top + u * .05},${fx + k * .5} ${b - u * .06},${fx + k} ${b}Z`, '#7f9cc9');
      curve2(g, `M${fx + k * .02} ${top}H${fx + k * .13}C${fx + k * .22} ${top + u * .05},${fx + k * .5} ${b - u * .06},${fx + k} ${b}H${fx + k * .25}Z`, '#6a87b8');
      curve2(g, `M${fx - k * .13} ${top}H${fx + k * .13}C${fx + k * .18} ${top + u * .03},${fx + k * .22} ${top + u * .05},${fx + k * .27} ${top + u * .08}L${fx + k * .14} ${top + u * .06}L${fx + k * .07} ${top + u * .11}L${fx - k * .02} ${top + u * .055}L${fx - k * .1} ${top + u * .1}L${fx - k * .16} ${top + u * .055}L${fx - k * .27} ${top + u * .08}C${fx - k * .22} ${top + u * .05},${fx - k * .18} ${top + u * .03},${fx - k * .13} ${top}Z`, '#ffffff');
      hill(g, w, h, wave(h * .82, u * .02, u * .1, 1), '#f5a3bd', '#ee8fae'); hill(g, w, h, wave(h * .87, u * .015, u * .3, 2), '#9fd0e4', '#6fb0d0');
      for (let i = 0; i < 9; i++) line(g, [[w * ((i * .37) % 1), h * (.89 + i * .007)], [w * ((i * .37) % 1) + u * .1, h * (.89 + i * .007)]], 'rgba(255,255,255,.5)', 2);
      // тории
      const x = Math.min(w * .74, w / 2 + u * .36), y = h * .93, s = u * .24; g.fillStyle = '#d8402f'; g.fillRect(x - s * .42, y - s * .9, s * .1, s * .9); g.fillRect(x + s * .32, y - s * .9, s * .1, s * .9); g.fillRect(x - s * .55, y - s * .7, s * 1.1, s * .09); curve2(g, `M${x - s * .75} ${y - s * 1.1}Q${x} ${y - s * .92} ${x + s * .75} ${y - s * 1.1}V${y - s * .96}Q${x} ${y - s * .8} ${x - s * .75} ${y - s * .96}Z`, '#d8402f'); curve2(g, `M${x - s * .78} ${y - s * 1.16}Q${x} ${y - s * .98} ${x + s * .78} ${y - s * 1.16}V${y - s * 1.08}Q${x} ${y - s * .9} ${x - s * .78} ${y - s * 1.08}Z`, '#4a2330');
      hill(g, w, h, wave(h * .965, u * .012, u * .2, 4), '#7fb069', '#5d9150');
      // ветки
      const r = seeded(31), flower = (X, Y, q) => { g.save(); g.translate(X, Y); g.rotate(r() * 6); g.scale(q, q); g.fillStyle = ['#ff9dbd', '#ffc3d5', '#ffffff', '#f77fa8'][r() * 4 | 0]; petalRing(g, 5, .5, .36, .48); disc(g, 0, 0, .2, '#e0457a'); g.restore(); };
      const bough = (pts, n) => { for (let i = 1; i < pts.length; i++) line(g, [pts[i - 1], pts[i]], '#5b3340', u * .02 * (1 - i / pts.length * .7)); for (let i = 0; i < n; i++) { const a = r() * (pts.length - 1), j = a | 0, t = a - j; flower(pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t + (r() - .5) * u * .13, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t + (r() - .5) * u * .1, u * (.018 + r() * .016)); } };
      bough([[-5, h * .02], [w * .1, h * .035], [w * .2, h * .028], [w * .32, h * .05]], 34); bough([[w + 5, h * .73], [w - u * .1, h * .745], [w - u * .2, h * .735]], 20);
    },
    autumn(g, w, h) {
      const u = Math.min(w, h * .6);
      sky(g, w, h, '#ffb35c', '#ffcf86', '#ffe2ae', '#f7b673');
      glow(g, w * .22, h * .19, u * .5, '#fff3c4', .9); disc(g, w * .22, h * .19, u * .085, '#fffbe6');
      hill(g, w, h, wave(h * .73, u * .06, u * .22, 1), '#e58f4e'); hill(g, w, h, wave(h * .78, u * .045, u * .17, 3), '#cf6a34');
      const r = seeded(8), tree = (x, y, s, c) => { line(g, [[x, y], [x, y - s * .6]], '#5f3420', s * .08); line(g, [[x, y - s * .35], [x + s * .14, y - s * .55]], '#5f3420', s * .045); for (const [dx, dy, q, t] of [[-.2, .6, .22, .18], [.2, .6, .22, .25], [0, .78, .27, .1], [-.08, .84, .16, -.16], [-.22, .68, .1, -.16]]) disc(g, x + dx * s, y - dy * s, q * s, t > 0 ? dark(c, t) : light(c, -t)); };
      const cs = ['#e2452a', '#f08a1d', '#f5b82e', '#c9341f'];
      for (let x = u * .03; x < w + 20; x += u * .13) tree(x + r() * 10, h * .815 + r() * u * .03, u * (.17 + r() * .06), cs[r() * 4 | 0]);
      hill(g, w, h, wave(h * .85, u * .02, u * .24, 5), '#a9502a', '#7f3820');
      const L = Math.max(w * .13, w / 2 - u * .62), R = Math.min(w * .87, w / 2 + u * .62); tree(L, h * .95, u * .42, '#f08a1d'); tree(R, h * .945, u * .36, '#dc3d27');
      hill(g, w, h, wave(h * .935, u * .012, u * .17, 2), '#6b3a1e', '#4a2715');
      const shroom = (x, y, s) => { curve2(g, `M${x - s * .25} ${y - s * .6}H${x + s * .25}L${x + s * .32} ${y}H${x - s * .32}Z`, '#fff1dc'); curve2(g, `M${x - s * .8} ${y - s * .5}C${x - s * .75} ${y - s * 1.6},${x + s * .75} ${y - s * 1.6},${x + s * .8} ${y - s * .5}Z`, '#d9302a'); for (const [a, b, q] of [[-.38, .8, .13], [.1, 1.08, .12], [.42, .74, .1]]) disc(g, x + a * s, y - b * s, q * s, '#ffffff'); };
      shroom(L + u * .22, h * .965, u * .07); shroom(L + u * .3, h * .972, u * .045);
      for (let i = 0; i < w / 12; i++) { g.save(); g.translate(r() * w, h * (.955 + r() * .045)); g.rotate(r() * 6); g.scale(u * .022, u * .022); g.fillStyle = cs[i % 4]; M.maple(g); g.restore(); }
    },
  };

  // ---------- список тем ----------
  // blocks: 7 цветов; motifs: значок для каждого цвета; cut: форма кубика
  // fx: что падает на фоне; wave/scale: звук
  const S = { major: [0, 4, 7, 12, 16, 19, 24], minor: [0, 3, 7, 12, 15, 19, 24], penta: [0, 2, 4, 7, 9, 12, 14] };
  const THEMES = [
    { id: 'newyear', name: 'Новый год', cut: 'glossy', ink: '#ffffff', panel: '#0d2250', cell: '#1a3674', btn: '#d92a41',
      blocks: ['#e8304a', '#1fa463', '#f4b52a', '#2f8df0', '#a457e8', '#f26fb0', '#35c3d6'], motifs: ['gift', 'spruce', 'star', 'snowflake', 'bauble', 'cane', 'spark'], fx: { n: 46, m: 'dot', c: ['#ffffff'], dy: 1, size: [1.2, 3.6] }, bits: ['snowflake', 'star'], wave: 'sine', scale: S.major, root: 523 },
    { id: 'halloween', name: 'Хеллоуин', cut: 'gem', ink: '#ffe3b8', panel: '#1c0b2b', cell: '#34174b', btn: '#e8640f',
      blocks: ['#f27a14', '#8a3fd1', '#63b32e', '#d22f3f', '#3f78d8', '#e0a91c', '#d14a9e'], motifs: ['pumpkin', 'bat', 'eye', 'ghost', 'moon', 'bone', 'web'], fx: { n: 7, m: 'bat', c: ['#12051a'], dy: 0, dx: 1, flap: 1, size: [8, 17] }, bits: ['bat', 'ghost'], wave: 'triangle', scale: S.minor, root: 392 },
    { id: 'ocean', name: 'Океан', cut: 'glossy', ink: '#ffffff', panel: '#083a6b', cell: '#0f5390', btn: '#ff7a2f',
      blocks: ['#ff7a3c', '#22b8cf', '#ffc933', '#ff5d8a', '#4f7df2', '#2dbd7f', '#a56cf0'], motifs: ['fish', 'waves', 'starfish', 'shell', 'anchor', 'bubbles', 'octopus'], fx: { n: 22, m: 'ring', c: ['#ffffff'], dy: -1, size: [2.5, 8] }, bits: ['bubbles', 'starfish'], wave: 'sine', scale: S.penta, root: 440 },
    { id: 'space', name: 'Космос', cut: 'gem', ink: '#ffffff', panel: '#120f3a', cell: '#231d5e', btn: '#7a4dff',
      blocks: ['#8a5cff', '#ff4f7b', '#21b9e8', '#ffb02e', '#3ecf8e', '#f06be0', '#5b7cff'], motifs: ['planet', 'rocket', 'comet', 'star', 'ufo', 'orbit', 'moon'], fx: { n: 12, m: 'streak', c: ['#ffffff'], dy: .9, dx: -1.2, size: [7, 20] }, bits: ['star', 'spark'], wave: 'square', scale: S.penta, root: 494 },
    { id: 'candy', name: 'Сладости', cut: 'soft', ink: '#7a1f4f', panel: '#a83a78', cell: '#c35793', btn: '#e8397d',
      blocks: ['#ff4f8b', '#ffa63d', '#35c9b5', '#8f6cf5', '#4fb0ff', '#ffd23f', '#a5683f'], motifs: ['heart', 'sweet', 'lolly', 'donut', 'swirl', 'cone', 'drops'], fx: { n: 20, m: 'heart', c: ['#ff4f8b', '#8f6cf5', '#35c9b5', '#ffffff'], dy: .7, size: [6, 11] }, bits: ['heart', 'drops'], wave: 'triangle', scale: S.major, root: 587 },
    { id: 'sakura', name: 'Сакура', cut: 'soft', ink: '#5b2138', panel: '#6d2f4b', cell: '#864262', btn: '#d8402f',
      blocks: ['#ff8fb3', '#e2473b', '#6cbf84', '#6fa8e8', '#f3c04b', '#a58be0', '#f4efe6'], motifs: ['blossom', 'fan', 'bamboo', 'bird', 'lantern', 'petal', 'blossom'], fx: { n: 24, m: 'petal', c: ['#ff9dbd', '#ffc3d5', '#ffffff'], dy: .8, dx: .5, size: [5, 9] }, bits: ['petal', 'blossom'], wave: 'sine', scale: S.penta, root: 587 },
    { id: 'autumn', name: 'Осень', cut: 'soft', ink: '#54240d', panel: '#55270f', cell: '#713a1c', btn: '#c9341f',
      blocks: ['#e2452a', '#f08a1d', '#f2bd35', '#7ea43a', '#a8623a', '#c2486f', '#3f93a8'], motifs: ['maple', 'leaf', 'acorn', 'apple', 'mushroom', 'maple', 'drop'], fx: { n: 18, m: 'maple', c: ['#e2452a', '#f08a1d', '#f5d03e'], dy: .9, dx: .4, size: [7, 12] }, bits: ['maple', 'leaf'], wave: 'triangle', scale: S.major, root: 440 },
    { id: 'classic', name: 'Классика', cut: 'gem', ink: '#ffffff', panel: '#1b2a68', cell: '#26387f', btn: '#f08a1d',
      blocks: ['#e8413c', '#f28a1e', '#f5c52b', '#3fbf4f', '#2fb5ee', '#4a6cf5', '#a04de0'], motifs: [], fx: { n: 0 }, bits: ['dot', 'dot'], wave: 'triangle', scale: S.major, root: 523 },
  ];

  // ---------- кубик ----------
  function motif(g, name, cx, cy, r, color, rot = 0) {
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(r, r);
    g.fillStyle = g.strokeStyle = color;
    if (name === 'dot') disc(g, 0, 0, .7);
    else if (name === 'ring') { g.beginPath(); g.arc(0, 0, .9, 0, TAU); g.lineWidth = .2; g.stroke(); disc(g, -.35, -.35, .18); }
    else if (name === 'streak') { const gr = g.createLinearGradient(-.6, .45, .6, -.45); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; curve(g, 'M-.6.45L.6-.45', .1); }
    else M[name](g);
    g.restore();
  }
  const stampCache = new Map();
  // Значок отдельной картинкой: вырезы внутри него не должны дырявить кубик
  function stamp(name, color, px) {
    const key = name + color + px;
    if (!stampCache.has(key)) { const c = document.createElement('canvas'); c.width = c.height = px; motif(c.getContext('2d'), name, px / 2, px / 2, px * .47, color); stampCache.set(key, c); }
    return stampCache.get(key);
  }

  // Персонаж игры. Шапка зависит от темы, mood: happy, wow, sad
  const HATS = {
    newyear(g) { curve2(g, 'M21 33C24 8 50 2 74 16C86 22 90 34 88 44C82 36 78 33 74 33Z', '#e0273d'); curve2(g, 'M52 7C66 9 88 20 88 44C82 36 78 33 74 33H60Z', '#b81a30'); disc(g, 88, 45, 7, '#ffffff'); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(15, 27, 66, 13, 6.5); g.fill(); g.fillStyle = '#cfdcec'; g.beginPath(); g.roundRect(19, 35, 60, 5, 2.5); g.fill(); },
    halloween(g) { oval(g, 50, 33, 44, 8, '#2a1240'); curve2(g, 'M26 32C36 22 40 8 58 0C56 8 62 12 64 16C60 15 58 15 57 16C62 22 68 28 74 32C60 38 40 38 26 32Z', '#4a2170'); curve2(g, 'M29 28C40 33 60 33 71 28L74 32C60 38 40 38 26 32Z', '#f27a14'); g.strokeStyle = '#ffd84a'; g.lineWidth = 2.4; g.strokeRect(45, 28.5, 10, 6.5); },
    ocean(g) { g.strokeStyle = '#ff7a2f'; g.lineWidth = 6; g.lineCap = 'round'; g.stroke(new Path2D('M90 58V22A5 5 0 0 1 96 17')); g.fillStyle = '#ffffff'; g.fillRect(87, 20, 7, 8); g.strokeStyle = '#123a5e'; g.lineWidth = 5; g.beginPath(); g.roundRect(22, 42, 56, 25, 11); g.stroke(); g.fillStyle = 'rgba(120,230,255,.28)'; g.fill(); },
    space(g) { g.strokeStyle = '#dfe3ff'; g.lineWidth = 4; g.beginPath(); g.roundRect(9, 18, 82, 82, 32); g.fillStyle = 'rgba(140,200,255,.2)'; g.fill(); g.stroke(); g.globalAlpha = .7; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke(new Path2D('M18 46C19 34 26 27 36 25')); g.globalAlpha = 1; line(g, [[50, 18], [50, 8]], '#dfe3ff', 3); disc(g, 50, 7, 4.5, '#ff4f7b'); },
    candy(g) { for (const [x, c] of [[-1, '#ff4f8b'], [1, '#e8397d']]) curve2(g, `M50 27C${50 + x * 12} 8 ${50 + x * 34} 8 ${50 + x * 31} 26C${50 + x * 32} 42 ${50 + x * 12} 42 50 29Z`, c); disc(g, 50, 27, 6.5, '#ffffff'); },
    sakura(g) { for (const [x, y, r, c] of [[24, 33, 13, '#ff9dbd'], [40, 27, 9, '#ffffff'], [70, 29, 11, '#ffc3d5']]) { g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = c; petalRing(g, 5, .5, .38, .5); disc(g, 0, 0, .22, '#e0457a'); g.restore(); } },
    autumn(g) { for (const [x, y, r, c, a] of [[30, 27, 14, '#e2452a', -.5], [64, 28, 13, '#f08a1d', .5], [47, 23, 15, '#f5d03e', .05]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r); g.fillStyle = c; M.maple(g); g.restore(); } },
    classic() {},
  };
  function hero(g, id, mood = 'happy') {
    const C = '#ffc52b';
    for (const x of [34, 66]) oval(g, x, 97, 11, 5.5, '#c97a06');
    for (const [x, y] of mood === 'sad' ? [[14, 78], [86, 78]] : [[11, 54], [89, 54]]) { disc(g, x, y + 1.5, 7.5, '#c97a06'); disc(g, x, y, 7.2, C); }
    g.fillStyle = '#d98a08'; g.beginPath(); g.roundRect(16, 30, 68, 68, 17); g.fill();
    const gr = g.createLinearGradient(0, 30, 0, 94); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(.5, C); gr.addColorStop(1, '#ffae17'); g.fillStyle = gr; g.beginPath(); g.roundRect(16, 30, 68, 63, 17); g.fill();
    g.globalAlpha = .65; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(25, 34, 50, 6, 3); g.fill(); g.globalAlpha = 1;
    for (const x of [26, 74]) oval(g, x, 70, 6, 4, '#ff8f5a');
    for (const x of [38, 62]) { oval(g, x, 55, 9, 11, '#ffffff'); const dy = mood === 'sad' ? 3 : 0; oval(g, x + (x < 50 ? 1.5 : -1.5), 56 + dy, 5.4, mood === 'wow' ? 8 : 7, '#2b1a3d'); disc(g, x + (x < 50 ? 3.3 : .3), 52.5 + dy, 2.3, '#ffffff'); }
    if (mood === 'sad') { line(g, [[28, 45], [41, 40]], '#8a4f04', 3); line(g, [[72, 45], [59, 40]], '#8a4f04', 3); g.strokeStyle = '#6b2410'; g.lineWidth = 3.4; g.lineCap = 'round'; g.stroke(new Path2D('M41 82C45 75 55 75 59 82')); }
    else { const p = new Path2D(mood === 'wow' ? 'M50 69C61 69 61 89 50 89C39 89 39 69 50 69Z' : 'M36 70C43 73 57 73 64 70C64 92 36 92 36 70Z'); g.fillStyle = '#6b2410'; g.fill(p); g.save(); g.clip(p); oval(g, 50, 89, 10, 6.5, '#ff5d6e'); g.restore(); }
    HATS[id]?.(g);
  }

  function block(g, theme, i, x, y, s) {
    const c = theme.blocks[i], p = s * .025, q = s - p * 2;
    g.save(); g.translate(x + p, y + p);
    const box = (a, r) => { g.beginPath(); g.roundRect(a, a, q - a * 2, q - a * 2, r); };
    if (theme.cut === 'gem') {
      const b = q * .15, e = q - b;
      box(0, q * .07); g.clip();
      poly(g, [[0, 0], [q, 0], [e, b], [b, b]], light(c, .5)); poly(g, [[0, 0], [b, b], [b, e], [0, q]], light(c, .2));
      poly(g, [[q, 0], [q, q], [e, e], [e, b]], dark(c, .22)); poly(g, [[0, q], [b, e], [e, e], [q, q]], dark(c, .42));
      const gr = g.createLinearGradient(0, b, 0, e); gr.addColorStop(0, light(c, .1)); gr.addColorStop(1, dark(c, .05)); g.fillStyle = gr; g.fillRect(b, b, e - b, e - b);
    } else if (theme.cut === 'glossy') {
      box(0, q * .2); g.fillStyle = dark(c, .38); g.fill(); g.clip();
      g.beginPath(); g.roundRect(0, 0, q, q * .91, q * .2); const gr = g.createLinearGradient(0, 0, 0, q); gr.addColorStop(0, light(c, .28)); gr.addColorStop(.55, c); gr.addColorStop(1, dark(c, .14)); g.fillStyle = gr; g.fill();
      g.globalAlpha = .42; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(q * .1, q * .06, q * .8, q * .15, q * .08); g.fill(); g.globalAlpha = 1;
    } else if (theme.cut === 'glass') {
      box(0, q * .22); g.clip(); g.globalAlpha = .84; const gr = g.createLinearGradient(0, 0, q, q); gr.addColorStop(0, light(c, .42)); gr.addColorStop(.5, c); gr.addColorStop(1, dark(c, .12)); g.fillStyle = gr; g.fillRect(0, 0, q, q);
      g.globalAlpha = .3; poly(g, [[0, 0], [q * .78, 0], [0, q * .78]], '#ffffff'); g.globalAlpha = .9; box(q * .035, q * .19); g.lineWidth = q * .045; const e = g.createLinearGradient(0, 0, q, q); e.addColorStop(0, '#ffffff'); e.addColorStop(.5, light(c, .35)); e.addColorStop(1, light(c, .75)); g.strokeStyle = e; g.stroke(); g.globalAlpha = 1;
    } else {
      box(0, q * .28); g.fillStyle = dark(c, .28); g.fill(); g.clip();
      g.beginPath(); g.roundRect(0, 0, q, q * .9, q * .28); g.fillStyle = light(c, .36); g.fill();
      g.beginPath(); g.roundRect(q * .05, q * .06, q * .9, q * .84, q * .24); g.fillStyle = c; g.fill();
    }
    if (theme.motifs[i]) {
      const px = Math.max(16, Math.round(q * .6 * (g.getTransform().a || 1))), pale = rgb(c).reduce((a, v) => a + v) > 640;
      g.globalAlpha = .9; g.drawImage(stamp(theme.motifs[i], pale ? '#d8607f' : light(c, .86), px), q * .2, q * .18, q * .6, q * .6);
    }
    g.restore();
  }

  // Тема по календарю для первого запуска
  function seasonal(d = new Date()) {
    const m = d.getMonth(), day = d.getDate();
    if (m === 11 || m === 0) return 'newyear';
    if (m === 9 && day >= 15 || m === 10 && day <= 2) return 'halloween';
    if (m >= 8 && m <= 10) return 'autumn';
    if (m >= 2 && m <= 4) return 'sakura';
    return m >= 5 && m <= 7 ? 'ocean' : 'classic';
  }

  return { list: THEMES, get: id => THEMES.find(t => t.id === id) || THEMES[0], scene: (id, g, w, h) => { g.save(); SCENES[id](g, w, h); g.restore(); }, block, hero, mix, light, stamp, motif, seasonal };
})();
