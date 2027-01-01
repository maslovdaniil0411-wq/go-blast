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
    bolt: g => curve(g, 'M.25-1L-.62.18H-.06L-.28 1L.62-.24H.06Z'),
    note(g) { oval(g, -.5, .62, .36, .27, null, -.3); oval(g, .52, .42, .36, .27, null, -.3); curve(g, 'M-.22.6V-.62L.8-.84V.4', .16); curve(g, 'M-.24-.8L.86-1V-.58L-.24-.36Z'); },
    pad(g) { curve(g, 'M-.5-.52H.5C.9-.52 1.05.2.96.6C.86.95.55.8.36.34H-.36C-.55.8-.86.95-.96.6C-1.05.2-.9-.52-.5-.52Z'); hole(g, () => { curve(g, 'M-.5-.32V.1M-.71-.11H-.29', .15); disc(g, .38, .02, .11); disc(g, .62, -.2, .11); }); },
    diamond(g) { curve(g, 'M-.56-.72H.56L.98-.2L0 .92L-.98-.2Z'); hole(g, () => curve(g, 'M-.86-.2H.86M-.3-.2L0 .74L.3-.2M-.3-.2L0-.64L.3-.2', .08)); },
    shard(g) { g.rotate(.35); curve(g, 'M0-1L.42-.5V.55L0 1L-.42.55V-.5Z'); hole(g, () => curve(g, 'M0-.8V.8M.02-.35L.36-.5', .08)); },
    pick(g) { g.rotate(.78); curve(g, 'M0-.6V.95', .24); curve(g, 'M-.95-.28C-.6-1.05.6-1.05.95-.28C.5-.62-.5-.62-.95-.28Z'); },
    peak(g) { curve(g, 'M-1 .75L-.3-.72L.06-.02L.34-.42L1 .75Z'); hole(g, () => curve(g, 'M-.56-.1L-.38.06L-.28-.1L-.14.06L.02-.08', .1)); },
    pyramid(g) { curve(g, 'M0-.85L1 .75H-1Z'); hole(g, () => curve(g, 'M0-.7L.3.75M-.4-.1L.12-.06M-.68.34L.2.38', .09)); },
    sun(g) { disc(g, 0, 0, .48); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); curve(g, 'M0-.68V-.95', .17); g.restore(); } },
    palm(g) { curve(g, 'M.08-.3C.2.2.1.6-.08.98', .2); for (const [x, y] of [[-.95, .12], [-.85, -.5], [-.15, -.95], [.7, -.72], [.98, 0]]) curve(g, `M.05-.3Q${x * .6} ${y - .42} ${x} ${y}Q${x * .5} ${y - .1} .05-.3Z`); },
    ankh: g => curve(g, 'M0 0V.95M-.58.06H.58M0 0C-.62-.45-.4-.92 0-.92C.4-.92.62-.45 0 0Z', .2),
    vase(g) { curve(g, 'M-.3-.95H.3V-.72H.2C.24-.5.68-.3.68.12C.68.55.34.72.26.95H-.26C-.34.72-.68.55-.68.12C-.68-.3-.24-.5-.2-.72H-.3Z'); hole(g, () => curve(g, 'M-.62-.02L-.37.18L-.12-.02L.12.18L.37-.02L.62.18', .1)); },
    flame(g) { curve(g, 'M.05-1C.15-.5.72-.25.72.3A.72.7 0 0 1-.72.3C-.72-.02-.5-.2-.42-.5C-.2-.4-.18-.28-.14-.16C.02-.4.1-.65.05-1Z'); hole(g, () => curve(g, 'M.04.1C.1.3.3.4.3.62A.3.28 0 0 1-.3.62C-.3.42-.05.35.04.1Z')); },
    volcano(g) { curve(g, 'M-.3-.15H.3L1 .85H-1Z'); curve(g, 'M0-.42V-.9M-.3-.45L-.48-.8M.3-.45L.48-.8', .16); hole(g, () => curve(g, 'M-.1-.15V.2M.14-.15V.42', .12)); },
    paw(g) { curve(g, 'M0 0C.5 0 .72.4.62.66C.5.95.2.78 0 .78C-.2.78-.5.95-.62.66C-.72.4-.5 0 0 0Z'); for (const [x, y, a] of [[-.74, -.12, -.4], [-.28, -.56, -.12], [.28, -.56, .12], [.74, -.12, .4]]) oval(g, x, y, .19, .27, null, a); },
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

  function palm(g, x, y, s, c, c2) {
    const tx = x + s * .09, ty = y - s; g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = s * .065; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - s * .06, y - s * .5, tx, ty); g.stroke();
    for (const [dx, dy, t] of [[-.56, .2, .2], [-.52, -.08, 0], [-.3, -.27, 0], [.12, -.33, .08], [.42, -.2, 0], [.56, .06, .12], [.44, .32, .24], [-.36, .36, .28]]) curve2(g, `M${tx} ${ty}Q${tx + dx * s * .5} ${ty + (dy - .3) * s} ${tx + dx * s} ${ty + dy * s}Q${tx + dx * s * .5} ${ty + (dy - .1) * s * .8} ${tx} ${ty}Z`, dark(c2, t));
    for (const d of [-.03, .03]) disc(g, tx + d * s, ty + s * .035, s * .032, dark(c, .3));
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
    dark(g, w, h) {
      const u = Math.min(w, h * .6); sky(g, w, h, '#101014', '#0a0a0d', '#060608', '#0c0c11');
      glow(g, w * .9, h * .06, u * .75, '#dfe4ff', .2); glow(g, w * .02, h * .36, u * .6, '#8f9bff', .12); glow(g, w * .1, h * .98, u * .85, '#ffffff', .13); glow(g, w * 1.02, h * .8, u * .6, '#a7b0ff', .13);
      // большие стеклянные пластины: чуть светлее фона, с тонкой кромкой
      for (const [x, y, s, a] of [[.93, .1, .62, .5], [.04, .2, .44, -.35], [.96, .6, .36, .25], [.1, .9, .66, .6], [.78, .97, .4, -.3]]) {
        const q = u * s; g.save(); g.translate(x * w, y * h); g.rotate(a); g.beginPath(); g.roundRect(-q / 2, -q / 2, q, q, q * .2);
        let gr = g.createLinearGradient(-q / 2, -q / 2, q / 2, q / 2); gr.addColorStop(0, 'rgba(255,255,255,.13)'); gr.addColorStop(.5, 'rgba(255,255,255,.02)'); gr.addColorStop(1, 'rgba(255,255,255,.07)'); g.fillStyle = gr; g.fill();
        gr = g.createLinearGradient(-q / 2, -q / 2, q / 2, q / 2); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.45, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(255,255,255,.3)'); g.strokeStyle = gr; g.lineWidth = 1.3; g.stroke(); g.restore();
      }
    },
    neon(g, w, h) {
      const u = Math.min(w, h * .6), y0 = h * .8; sky(g, w, h, '#0d0229', '#2a0a5c', '#7a1687', '#ff3f8e', '#ff9a6b'); stars(g, w, h * .45, 80, 12);
      const sy = h * .62, R = u * .34; glow(g, w / 2, sy, R * 2.1, '#ff5fa8', .6); g.save(); g.beginPath(); g.arc(w / 2, sy, R, 0, TAU); g.clip(); const sg = g.createLinearGradient(0, sy - R, 0, sy + R); sg.addColorStop(0, '#fff07a'); sg.addColorStop(.5, '#ff9a4a'); sg.addColorStop(1, '#ff2f8f'); g.fillStyle = sg; g.fillRect(w / 2 - R, sy - R, R * 2, R * 2); g.fillStyle = '#8a1a86'; for (let i = 0; i < 7; i++) g.fillRect(w / 2 - R, sy + R * (-.05 + i * .15), R * 2, R * (.02 + i * .011)); g.restore();
      const r = seeded(14); for (let x = -5; x < w;) { const b = u * (.07 + r() * .08), t = u * (.1 + r() * .3) * (.5 + Math.abs(x / w - .5) * 1.5); g.fillStyle = '#1b0640'; g.fillRect(x, y0 - t, b + 1, t); g.fillStyle = '#ff4fd0'; g.fillRect(x, y0 - t, b, 1.5); for (let a = x + 5; a < x + b - 5; a += 8) for (let d = y0 - t + 8; d < y0 - 5; d += 10) if (r() < .42) { g.globalAlpha = .5 + r() * .5; g.fillStyle = r() < .5 ? '#5ff2ff' : '#ffe27a'; g.fillRect(a, d, 3, 4); } g.globalAlpha = 1; x += b; }
      const fl = g.createLinearGradient(0, y0, 0, h); fl.addColorStop(0, '#4a0a78'); fl.addColorStop(1, '#14022f'); g.fillStyle = fl; g.fillRect(0, y0, w, h - y0); glow(g, w / 2, y0, u * .8, '#ff3fb4', .35);
      for (const [lw, a] of [[5, .16], [1.5, .9]]) { g.globalAlpha = a; g.strokeStyle = '#3ff0ff'; g.lineWidth = lw; g.beginPath(); for (let i = -14; i <= 14; i++) { g.moveTo(w / 2 + i * u * .05, y0); g.lineTo(w / 2 + i * u * .36, h); } for (let i = 0; i < 9; i++) { const y = y0 + (h - y0) * (i / 8) ** 2; g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); } g.globalAlpha = 1;
      palm(g, Math.max(w * .07, w / 2 - u * .7), h * .97, u * .42, '#12032c', '#12032c'); palm(g, Math.min(w * .95, w / 2 + u * .7), h * .99, u * .36, '#12032c', '#12032c');
    },
    aurora(g, w, h) {
      const u = Math.min(w, h * .6); sky(g, w, h, '#050a24', '#0a2044', '#11405e', '#2b7480'); stars(g, w, h * .6, 130, 23);
      // сияние: вертикальные полосы вдоль волны
      g.globalCompositeOperation = 'lighter';
      for (const [y, a, c, c2, ph, len] of [[.2, .07, '#2dffa8', '#6a5cff', 0, .3], [.33, .08, '#3fe0ff', '#b04dff', 2.2, .36], [.09, .05, '#7dff8a', '#2d9cff', 4, .26]]) {
        const f = wave(h * y, u * a, u * len, ph), R = rgb(c), Q = rgb(c2);
        for (let x = 0; x < w; x += 3) { const t = u * (.22 + .1 * Math.sin(x / u * 11 + ph)), q = f(x), al = .2 + .13 * Math.sin(x / u * 5 + ph * 2), gr = g.createLinearGradient(0, q - t, 0, q + u * .05); gr.addColorStop(0, `rgba(${Q},0)`); gr.addColorStop(.55, `rgba(${Q},${al * .6})`); gr.addColorStop(.88, `rgba(${R},${al * 1.5})`); gr.addColorStop(1, `rgba(${R},0)`); g.fillStyle = gr; g.fillRect(x, q - t, 3.5, t + u * .05); }
      }
      g.globalCompositeOperation = 'source-over';
      const peak = (x, y, s, c, c2) => { poly(g, [[x - s, y], [x, y - s * 1.1], [x + s, y]], c); poly(g, [[x, y - s * 1.1], [x + s, y], [x + s * .1, y]], dark(c, .25)); poly(g, [[x, y - s * 1.1], [x - s * .3, y - s * .77], [x - s * .12, y - s * .68], [x, y - s * .8], [x + s * .14, y - s * .66], [x + s * .3, y - s * .77]], c2); };
      peak(w * .1, h * .83, u * .34, '#1b4a66', '#d8f4ff'); peak(w * .88, h * .83, u * .4, '#1b4a66', '#d8f4ff'); peak(w * .5, h * .83, u * .26, '#17425e', '#c3e6f5'); peak(w * .3, h * .83, u * .2, '#225874', '#d8f4ff'); peak(w * .7, h * .83, u * .18, '#225874', '#d8f4ff');
      g.fillStyle = '#0d3350'; g.fillRect(0, h * .825, w, h); glow(g, w * .5, h * .86, u * .5, '#3fe0b8', .5); g.fillStyle = '#9fffe0'; for (let i = 0; i < 16; i++) { g.globalAlpha = .12 + (i % 4) * .07; g.fillRect(w * ((i * .31) % 1), h * (.835 + (i % 8) * .01), u * .13, 2); } g.globalAlpha = 1;
      hill(g, w, h, x => h * .955 - Math.abs(x / w - .5) ** 2 * u * .24 + Math.sin(x / u * 8) * u * .006, '#e9f6ff', '#9cc4dd');
      const r = seeded(6), L = Math.max(0, w / 2 - u * .75), R = Math.min(w, w / 2 + u * .75); for (const d of [.02, .13, .22]) { spruce(g, L + d * u, h * (.95 + d * .1), u * (.3 - d * .4 + r() * .04), '#0f4a50', '#dff4ff'); spruce(g, R - d * u, h * (.95 + d * .1), u * (.3 - d * .4 + r() * .04), '#0f4a50', '#dff4ff'); }
      const x = w / 2 + u * .17, y = h * .962, s = u * .17; glow(g, x, y - s * .3, s * 1.5, '#ffb84a', .5); g.fillStyle = '#5a3626'; g.fillRect(x - s * .45, y - s * .5, s * .9, s * .5); g.fillStyle = '#472a1d'; for (let i = 1; i < 4; i++) g.fillRect(x - s * .45, y - s * .5 + i * s * .125, s * .9, 1.5); g.fillRect(x + s * .2, y - s * 1.02, s * .13, s * .3); poly(g, [[x - s * .62, y - s * .46], [x, y - s * .98], [x + s * .62, y - s * .46]], '#f4fbff'); g.fillStyle = '#ffd870'; g.fillRect(x - s * .3, y - s * .35, s * .2, s * .18); g.fillRect(x + s * .08, y - s * .36, s * .2, s * .36);
    },
    egypt(g, w, h) {
      const u = Math.min(w, h * .6); sky(g, w, h, '#f5803e', '#ffb255', '#ffd98a', '#ffe9b5'); glow(g, w * .78, h * .17, u * .5, '#fff2b8', .9); disc(g, w * .78, h * .17, u * .095, '#fff8dc');
      hill(g, w, h, wave(h * .77, u * .02, u * .3, 1), '#eebb6a');
      const pyr = (x, y, s) => { poly(g, [[x - s, y], [x, y - s * 1.15], [x + s, y]], '#e8ac52'); poly(g, [[x, y - s * 1.15], [x + s, y], [x + s * .28, y]], '#b97a30'); g.strokeStyle = 'rgba(120,70,20,.28)'; g.lineWidth = 1.5; for (let i = 1; i < 9; i++) { const t = i / 9; g.beginPath(); g.moveTo(x - s * t, y - s * 1.15 * (1 - t)); g.lineTo(x + s * .28 * t, y - s * 1.15 * (1 - t)); g.lineTo(x + s * t, y - s * 1.15 * (1 - t)); g.stroke(); } poly(g, [[x - s * .13, y - s], [x, y - s * 1.15], [x + s * .13, y - s]], '#ffe28a'); };
      pyr(w * .5 - u * .05, h * .81, u * .36); pyr(w * .5 + u * .36, h * .83, u * .24); pyr(w * .5 - u * .42, h * .83, u * .2);
      hill(g, w, h, wave(h * .845, u * .025, u * .25, 3), '#dd9a45', '#c67f33'); hill(g, w, h, wave(h * .9, u * .02, u * .2, 5), '#f0bd6c', '#cf8a3c');
      oval(g, w / 2, h * .955, u * .25, u * .035, '#2f9fb0'); oval(g, w / 2 - u * .03, h * .952, u * .18, u * .02, '#6fd6d8'); 
      const L = Math.max(w * .12, w / 2 - u * .62), R = Math.min(w * .88, w / 2 + u * .62); palm(g, L, h * .97, u * .42, '#8a5426', '#3c8a3f'); palm(g, R, h * .975, u * .34, '#8a5426', '#3c8a3f'); palm(g, R - u * .15, h * .985, u * .22, '#8a5426', '#4fa04a');
      for (const [x, s] of [[L + u * .17, .09], [L + u * .25, .065]]) { const y = h * .982, q = u * s; curve2(g, `M${x - q * .3} ${y}C${x - q} ${y - q * .8},${x - q * .5} ${y - q * 1.3},${x - q * .2} ${y - q * 1.5}V${y - q * 1.75}H${x + q * .2}V${y - q * 1.5}C${x + q * .5} ${y - q * 1.3},${x + q} ${y - q * .8},${x + q * .3} ${y}Z`, '#b8502c'); g.fillStyle = '#2f7fb0'; g.fillRect(x - q * .6, y - q * .95, q * 1.2, q * .16); }
    },
    volcano(g, w, h) {
      const u = Math.min(w, h * .6), cx = w / 2, cy = h * .5; sky(g, w, h, '#14060c', '#3d0d14', '#8f2214', '#f0701c');
      glow(g, cx, cy, u * .8, '#ff8a1e', .7); for (const [x, y, s] of [[-.05, .4, .17], [.14, .29, .21], [-.14, .17, .25], [.16, .07, .28]]) { g.globalAlpha = .8; cloud(g, cx + x * u, h * y, u * s, '#4a2026', '#2a1016'); } g.globalAlpha = 1;
      for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + (i / 21 - .5) * 1.9, d = u * (.12 + ((i * 37) % 23) / 23 * .34); line(g, [[cx + Math.cos(a) * d, cy + Math.sin(a) * d], [cx + Math.cos(a) * (d + u * .03), cy + Math.sin(a) * (d + u * .03)]], i % 2 ? '#ffd84a' : '#ff8a1e', 2.5); }
      const side = x => { const d = Math.abs(x - cx) / u; return d < .1 ? cy + u * .012 : cy + (d - .1) ** .72 * u * .75; }; hill(g, w, h, x => side(x) + Math.sin(x / u * 40) * u * .006, '#3a1519', '#1c090d');
      const lava = (d, lw) => { const p = new Path2D(d); g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [['#ff4a12', 1], ['#ff9a1e', .6], ['#ffe27a', .24]]) { g.strokeStyle = c; g.lineWidth = lw * k; g.stroke(p); } };
      lava(`M${cx - u * .05} ${cy + u * .01}Q${cx - u * .09} ${h * .6} ${cx - u * .2} ${h * .68}T${cx - u * .2} ${h * .86}`, u * .04); lava(`M${cx + u * .05} ${cy + u * .01}Q${cx + u * .07} ${h * .58} ${cx + u * .16} ${h * .65}T${cx + u * .3} ${h * .86}`, u * .034); lava(`M${cx} ${cy + u * .01}V${h * .62}`, u * .024); oval(g, cx, cy + u * .012, u * .105, u * .018, '#ffd24a');
      hill(g, w, h, wave(h * .86, u * .03, u * .12, 2), '#1b0a10', '#12060a'); g.fillStyle = '#ff5a12'; g.fillRect(0, h * .925, w, h); const lg = g.createLinearGradient(0, h * .92, 0, h); lg.addColorStop(0, '#ffb52e'); lg.addColorStop(1, '#e8380c'); hill(g, w, h, wave(h * .925, u * .008, u * .1, 1), lg);
      const r = seeded(17); for (let i = 0; i < 11; i++) { const x = r() * w, y = h * (.935 + r() * .06), s = u * (.03 + r() * .05); oval(g, x, y, s * 1.15, s * .32, '#ffe27a'); oval(g, x, y - 2, s, s * .3, '#2a0f14'); }
      for (const [x, k] of [[0, 1], [w, -1]]) { poly(g, [[x, h * .8], [x + k * u * .1, h * .84], [x + k * u * .13, h * .9], [x + k * u * .24, h * .945], [x + k * u * .2, h], [x, h]], '#12060a'); poly(g, [[x, h * .8], [x + k * u * .1, h * .84], [x + k * u * .05, h * .9], [x, h * .88]], '#3a161b'); }
    },
    jungle(g, w, h) {
      const u = Math.min(w, h * .6); sky(g, w, h, '#0f5a4a', '#2c8f5a', '#8fcf72', '#d9f2a0'); glow(g, w * .5, h * .42, u * .8, '#fbffd0', .6);
      for (let i = 0; i < 5; i++) { const x = w * (.1 + i * .2), gr = g.createLinearGradient(0, 0, 0, h * .7); gr.addColorStop(0, 'rgba(255,255,210,.28)'); gr.addColorStop(1, 'rgba(255,255,210,0)'); poly(g, [[x, 0], [x + u * .07, 0], [x - u * .14, h * .7], [x - u * .34, h * .7]], gr); }
      const r = seeded(13); for (const [c, n, y] of [['#4fa560', 9, .8], ['#2f8550', 7, .84]]) { for (let i = 0; i < n; i++) { const x = w * (i + r()) / n, t = u * (.02 + r() * .025); g.fillStyle = dark(c, .18); g.fillRect(x, h * .3, t, h * .6); disc(g, x, h * (.33 + r() * .08), u * (.1 + r() * .07), c); disc(g, x + u * .09, h * (.38 + r() * .06), u * .09, c); } hill(g, w, h, wave(h * y, u * .03, u * .15, n), c); }
      const fx = w / 2, fw = u * .15, ft = h * .6, fb = h * .9; poly(g, [[fx - u * .36, fb], [fx - u * .22, ft], [fx + u * .22, ft], [fx + u * .36, fb]], '#4f6a5a'); const wg = g.createLinearGradient(0, ft, 0, fb); wg.addColorStop(0, '#e8fbff'); wg.addColorStop(1, '#7fd6ea'); g.fillStyle = wg; g.fillRect(fx - fw, ft, fw * 2, fb - ft); g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 9; i++) g.fillRect(fx - fw + fw * 2 * ((i * .37) % 1), ft, 3, fb - ft);
      g.fillStyle = '#3aa9bd'; g.fillRect(0, fb, w, h); for (let i = 0; i < 9; i++) disc(g, fx - fw * 1.2 + fw * .3 * i, fb, u * .035, '#f2fdff'); for (let i = 0; i < 10; i++) line(g, [[w * ((i * .37) % 1), h * (.92 + i * .006)], [w * ((i * .37) % 1) + u * .1, h * (.92 + i * .006)]], 'rgba(255,255,255,.4)', 2);
      const leaf = (x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); curve2(g, 'M0 0C.45-.25.5-.8 0-1.25C-.5-.8-.45-.25 0 0Z', c); curve2(g, 'M0 0C.45-.25.5-.8 0-1.25Z', dark(c, .16)); line(g, [[0, 0], [0, -1.15]], light(c, .25), .025); for (let i = 1; i < 5; i++) { line(g, [[0, -i * .2], [.27, -i * .2 - .18]], light(c, .14), .016); line(g, [[0, -i * .2], [-.27, -i * .2 - .18]], light(c, .14), .016); } g.restore(); };
      for (const [x, k] of [[0, 1], [w, -1]]) { for (const [dx, dy, s, a, c] of [[-.03, .99, .36, .2, '#1f7a45'], [-.02, .98, .33, .75, '#2c9a52'], [.03, 1.01, .3, 1.2, '#176238'], [.1, 1.02, .24, .35, '#3bb35f']]) leaf(x + k * dx * u, h * dy, u * s, k * a, c); for (const [dx, dy, s, a, c] of [[.02, -.02, .27, 2.3, '#176238'], [-.03, .05, .25, 1.8, '#1f7a45'], [.16, -.03, .2, 2.9, '#2c9a52']]) leaf(x + k * dx * u, h * dy, u * s, k * a, c); }
      for (const [x, y, c] of [[.16, .965, '#ff4f7b'], [.27, .985, '#ffb02e'], [.8, .97, '#c65cff'], [.71, .988, '#ff4f7b']]) { g.save(); g.translate(x * w, y * h); g.scale(u * .036, u * .036); g.fillStyle = c; petalRing(g, 6, .55, .3, .5); disc(g, 0, 0, .28, '#fff3a8'); g.restore(); }
    },
    crystal(g, w, h) {
      const u = Math.min(w, h * .6); sky(g, w, h, '#150b36', '#2b1a68', '#3a2388', '#1d0f48'); glow(g, w / 2, h * .55, u * .85, '#7a5cff', .5); glow(g, w * .1, h * .9, u * .55, '#2fe0ff', .4); glow(g, w * .92, h * .88, u * .55, '#ff5fd0', .4);
      const r = seeded(29); for (const [c, n, a] of [['#22134f', 9, .2], ['#160b38', 11, .15]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i < n; i++) { const x = w * i / n, d = w / n; g.lineTo(x, u * .035); g.lineTo(x + d * (.35 + r() * .3), u * (.07 + r() * a)); } g.lineTo(w, u * .035); g.lineTo(w, 0); g.fill(); }
      hill(g, w, h, wave(h * .84, u * .04, u * .12, 2), '#22134f', '#160b38');
      // кристалл: шестигранник с тремя гранями
      const gem = (x, y, s, a, c) => { glow(g, x, y - s * .5, s * .9, c, .35); g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); poly(g, [[-.17, 0], [-.2, -.75], [-.03, -1], [-.05, 0]], light(c, .35)); poly(g, [[-.05, 0], [-.06, -.68], [-.03, -1], [.1, -.66], [.1, 0]], c); poly(g, [[.1, 0], [.1, -.66], [-.03, -1], [.2, -.76], [.17, 0]], dark(c, .35)); line(g, [[-.13, -.15], [-.15, -.68]], 'rgba(255,255,255,.7)', .025); g.restore(); };
      const L = Math.max(w * .12, w / 2 - u * .62), R = Math.min(w * .88, w / 2 + u * .62);
      hill(g, w, h, wave(h * .915, u * .02, u * .2, 5), '#2e1b66', '#150a33');
      for (const [x, c, c2] of [[L, '#2fc8f0', '#4f7dff'], [R, '#f05cc8', '#a45cff']]) for (const [d, s, a, k] of [[-.1, .2, -.5, 1], [.11, .22, .45, 1], [-.04, .33, -.16, 0], [.045, .27, .2, 0], [.16, .11, .75, 0]]) gem(x + d * u, h * .965, u * s, a, k ? c2 : c);
      for (const [x, s, a, c] of [[-.17, .1, -.2, '#4fe0a0'], [-.1, .14, .15, '#4fe0a0'], [.14, .11, -.1, '#ffb84a'], [.2, .08, .35, '#ffb84a']]) gem(w / 2 + x * u, h * .985, u * s, a, c);
      for (let i = 0; i < 40; i++) { g.globalAlpha = .3 + r() * .7; const x = r() * w, y = r() * h * .9, s = 1.5 + r() * 2.5; poly(g, [[x, y - s], [x + s * .4, y], [x, y + s], [x - s * .4, y]], '#dcd0ff'); } g.globalAlpha = 1;
    },
    pixel(g, w, h) {
      const u = Math.min(w, h * .6), b = Math.round(u * .066), r = seeded(41), n = Math.ceil(w / b) + 1, p = b / 4; sky(g, w, h, '#5fa8ff', '#8cc4ff', '#c8e6ff');
      const cube = (x, y, c, c2) => { g.fillStyle = c; g.fillRect(x, y, b + .5, b + .5); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? light(c, .1) : dark(c, .1); g.fillRect(x + (r() * 4 | 0) * p, y + (r() * 4 | 0) * p, p + .3, p + .3); } if (c2) for (let i = 0; i < 4; i++) { g.fillStyle = c2; g.fillRect(x + i * p, y, p + .3, p * (1 + (r() * 2 | 0)) + .3); } };
      g.fillStyle = '#fff6b8'; g.fillRect(w * .74, h * .1, b * 2.2, b * 2.2); g.fillStyle = '#ffe45c'; g.fillRect(w * .74 + p, h * .1 + p, b * 2.2 - p * 2, b * 2.2 - p * 2);
      for (const [x, y, l] of [[.06, .08, 4], [.13, .065, 2], [.5, .15, 3], [.58, .135, 2], [.02, .36, 3], [.8, .4, 4]]) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(w * x, h * y, b * l, b * .9); }
      g.fillStyle = '#8fc79a'; for (let i = 0; i < n; i++) { const t = Math.round(3 + Math.sin(i * .45) * 2 + Math.sin(i * .9 + 1)) * b; g.fillRect(i * b, h * .82 - t, b + .5, h); }
      const top = i => Math.ceil(h * .88 / b) - Math.round(1.2 + Math.sin(i * .5 + 2) * 1.2 + Math.cos(i * .22) * .8), off = h - Math.ceil(h / b) * b, rows = Math.ceil(h / b), pool = i => i > n * .42 && i < n * .62;
      for (let i = 0; i < n; i++) { const t = pool(i) ? Math.ceil(h * .88 / b) : top(i); for (let j = t; j < rows + 1; j++) { const d = j - t; if (pool(i)) cube(i * b, j * b + off, d < 2 ? '#3f86e8' : '#d9c48a'); else if (!d) cube(i * b, j * b + off, '#8a5f3c', '#5fb344'); else cube(i * b, j * b + off, d < 3 ? '#8a5f3c' : '#8b8d92'); if (!pool(i) && d >= 3 && r() < .3) { g.fillStyle = ['#4fe3e0', '#ffd23f', '#e8413c'][r() * 3 | 0]; for (const [a, c] of [[1, 1], [2, 2], [0, 2], [2, 0]]) g.fillRect(i * b + a * p, j * b + off + c * p, p + .3, p + .3); } } }
      const tree = (i, k) => { const y = top(i); for (let j = 1; j <= k; j++) cube(i * b, (y - j) * b + off, '#6e4a2a'); for (let a = -2; a <= 2; a++) for (let d = 0; d < 4; d++) if (!(Math.abs(a) === 2 && (d === 3 || d === 0)) && !(d === 3 && Math.abs(a) > 1)) cube((i + a) * b, (y - k - d) * b + off, '#3f9a3c'); };
      tree(2, 3); tree(n - 4, 4);
      for (const [i, c] of [[5, '#ff4f5c'], [Math.round(n * .68), '#ffd23f']]) { const y = top(i) * b + off; g.fillStyle = '#3f9a3c'; g.fillRect(i * b + p * 1.5, y - p * 2, p, p * 2); g.fillStyle = c; g.fillRect(i * b + p, y - p * 3.6, p * 2, p * 2); }
    },
  };

  // ---------- список тем ----------
  // blocks: 7 цветов; motifs: значок для каждого цвета; cut: форма кубика
  // fx: что падает на фоне; wave/scale: звук
  const S = { major: [0, 4, 7, 12, 16, 19, 24], minor: [0, 3, 7, 12, 15, 19, 24], penta: [0, 2, 4, 7, 9, 12, 14] };
  const THEMES = [
    { id: 'newyear', name: 'Новый год', cut: 'glossy', ink: '#ffffff', panel: '#0d2250', cell: '#1a3674', btn: '#d92a41',
      blocks: ['#e8304a', '#1fa463', '#f4b52a', '#2f8df0', '#a457e8', '#f26fb0', '#35c3d6'], motifs: ['gift', 'spruce', 'star', 'snowflake', 'bauble', 'cane', 'spark'], fx: { n: 46, m: 'dot', c: ['#ffffff'], dy: 1, size: [1.2, 3.6] }, bits: ['snowflake', 'star'], wave: 'sine', scale: S.major, root: 523 },
    // mat: в обычном стиле интерфейса тема приносит свой материал кнопок и поля
    { id: 'dark', name: 'Тёмное стекло', cut: 'dark', mat: 'dark', ink: '#ffffff', panel: '#121216', cell: '#1e1e24', btn: '#6d74ff',
      blocks: ['#f4f5ff', '#8b8cff', '#55b8ff', '#ff6f9c', '#56dfb0', '#ffb765', '#b57bff'], motifs: [], fx: { n: 7, m: 'glow', c: ['#ffffff', '#9aa4ff', '#c9ceff'], dy: -.12, dx: .1, size: [70, 150], a: .16 }, bits: ['spark', 'dot'], wave: 'sine', scale: S.penta, root: 466 },
    { id: 'neon', name: 'Неон', cut: 'neon', ink: '#ffffff', panel: '#1a0638', cell: '#2b0d57', btn: '#f0269a',
      blocks: ['#ff3fb4', '#3ff0ff', '#ffe44a', '#8a6bff', '#4dff9a', '#ff7a3f', '#4f8cff'], motifs: ['heart', 'bolt', 'star', 'pad', 'note', 'spark', 'diamond'], fx: { n: 20, m: 'spark', c: ['#3ff0ff', '#ff6fd0', '#ffffff'], dy: -.45, size: [3, 7], tw: 1 }, bits: ['bolt', 'spark'], wave: 'square', scale: S.minor, root: 440 },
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
    { id: 'aurora', name: 'Северное сияние', cut: 'glossy', ink: '#ffffff', panel: '#0a2c48', cell: '#134263', btn: '#12a57f',
      blocks: ['#22c98f', '#3fb4ff', '#8a6bff', '#e8f4ff', '#ff6f91', '#ffb84a', '#1f9fa8'], motifs: ['spruce', 'snowflake', 'moon', 'peak', 'heart', 'star', 'waves'], fx: { n: 30, m: 'dot', c: ['#ffffff', '#c8fff0'], dy: .5, dx: .15, size: [1, 2.8], tw: 1 }, bits: ['snowflake', 'spark'], wave: 'sine', scale: S.penta, root: 523 },
    { id: 'egypt', name: 'Египет', cut: 'soft', ink: '#5a2c0a', panel: '#5e3413', cell: '#7a471d', btn: '#1f7fa8',
      blocks: ['#e8a92e', '#2f8fc0', '#d2552f', '#2fa37a', '#8a5bc0', '#c98a4a', '#e06a8a'], motifs: ['pyramid', 'eye', 'sun', 'palm', 'ankh', 'vase', 'bird'], fx: { n: 30, m: 'dot', c: ['#fff0c0', '#ffd98a'], dy: .12, dx: 1.1, size: [1, 2.6], tw: 1 }, bits: ['sun', 'pyramid'], wave: 'triangle', scale: S.minor, root: 440 },
    { id: 'volcano', name: 'Вулкан', cut: 'gem', ink: '#ffe9c9', panel: '#2a0d12', cell: '#45191c', btn: '#e8480f',
      blocks: ['#f2441c', '#ff9a1e', '#8a4a52', '#ffcf3a', '#c22f5a', '#6f6a86', '#d9702a'], motifs: ['flame', 'volcano', 'bone', 'bolt', 'drop', 'diamond', 'star'], fx: { n: 34, m: 'glow', c: ['#ffb52e', '#ff7a1e', '#ffe27a'], dy: -1, dx: .2, size: [3, 8], a: 1, tw: 1 }, bits: ['flame', 'spark'], wave: 'sawtooth', scale: S.minor, root: 330 },
    { id: 'jungle', name: 'Джунгли', cut: 'glossy', ink: '#ffffff', panel: '#0f3f2e', cell: '#195a41', btn: '#f0851a',
      blocks: ['#3fb34f', '#f0781e', '#ff5c8a', '#2fa9d8', '#a8763f', '#f2c12e', '#9a5ce0'], motifs: ['leaf', 'paw', 'blossom', 'drop', 'palm', 'bird', 'mushroom'], fx: { n: 22, m: 'glow', c: ['#f4ff9a', '#d8ff6a'], dy: -.1, size: [4, 9], a: 1, tw: 1 }, bits: ['leaf', 'blossom'], wave: 'triangle', scale: S.penta, root: 392 },
    { id: 'crystal', name: 'Кристаллы', cut: 'gem', ink: '#ffffff', panel: '#1c1048', cell: '#2e1d6b', btn: '#d9409f',
      blocks: ['#37c8f0', '#f05cc8', '#8f6cff', '#43dca0', '#ffb43f', '#ff5c74', '#5b82ff'], motifs: ['diamond', 'shard', 'spark', 'pick', 'shard', 'diamond', 'moon'], fx: { n: 26, m: 'spark', c: ['#ffffff', '#c9b8ff', '#9af0ff'], dy: -.08, size: [3, 8], tw: 1 }, bits: ['shard', 'diamond'], wave: 'sine', scale: S.major, root: 659 },
    { id: 'pixel', name: 'Пиксельный мир', cut: 'pixel', ink: '#123a63', panel: '#4a3322', cell: '#644730', btn: '#3f9a3c',
      blocks: ['#5fb344', '#9a6b42', '#8b8d92', '#3f86e8', '#e04b3c', '#f2c12e', '#9a5ce0'], motifs: [], fx: { n: 16, m: 'square', c: ['#ffffff', '#d8f0ff'], dy: .35, dx: .25, size: [2, 4], a: .8 }, bits: ['square', 'square'], wave: 'square', scale: S.major, root: 440 },
    { id: 'classic', name: 'Классика', cut: 'gem', ink: '#ffffff', panel: '#1b2a68', cell: '#26387f', btn: '#f08a1d',
      blocks: ['#e8413c', '#f28a1e', '#f5c52b', '#3fbf4f', '#2fb5ee', '#4a6cf5', '#a04de0'], motifs: [], fx: { n: 0 }, bits: ['dot', 'dot'], wave: 'triangle', scale: S.major, root: 523 },
  ];

  // ---------- кубик ----------
  function motif(g, name, cx, cy, r, color, rot = 0) {
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(r, r);
    g.fillStyle = g.strokeStyle = color;
    if (name === 'dot') disc(g, 0, 0, .7);
    else if (name === 'square') g.fillRect(-.7, -.7, 1.4, 1.4);
    else if (name === 'glow') { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1), q = rgb(color); gr.addColorStop(0, `rgba(${q},1)`); gr.addColorStop(.25, `rgba(${q},.55)`); gr.addColorStop(.6, `rgba(${q},.13)`); gr.addColorStop(1, `rgba(${q},0)`); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); }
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
    dark(g) { g.fillStyle = '#0c0c10'; curve(g, 'M25 43H47.5C48 62 43 67 36.5 67C29 67 25 60 25 47ZM52.5 43H75C75 60 71 67 63.5 67C57 67 52 62 52.5 47Z'); line(g, [[17, 45], [83, 45]], '#0c0c10', 5); g.strokeStyle = 'rgba(255,255,255,.75)'; curve(g, 'M29 52L33 62M34 52L37 59M57 52L61 62M62 52L65 59', 1.8); g.strokeStyle = '#1a1a20'; curve(g, 'M13 50C12 12 88 12 87 50', 7); g.strokeStyle = 'rgba(255,255,255,.45)'; curve(g, 'M19 34C27 19 73 19 81 34', 1.6); for (const x of [6, 81]) { g.fillStyle = '#1a1a20'; g.beginPath(); g.roundRect(x, 42, 13, 24, 6); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x + 5, 47, 3, 14, 1.5); g.fill(); } },
    neon(g) { const gr = g.createLinearGradient(20, 0, 80, 0); gr.addColorStop(0, '#ff3fb4'); gr.addColorStop(.5, '#8a5cff'); gr.addColorStop(1, '#3ff0ff'); g.fillStyle = gr; g.beginPath(); g.roundRect(19, 43, 62, 24, 9); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(20,2,47,.55)'; for (let i = 0; i < 4; i++) g.fillRect(23, 48.5 + i * 4, 54, 1.7); g.fillStyle = '#ff3fb4'; g.beginPath(); g.roundRect(15, 32, 70, 7, 3); g.fill(); g.fillStyle = '#3ff0ff'; g.fillRect(15, 34.6, 70, 2); },
    aurora(g) { curve2(g, 'M17 34C17 4 83 4 83 34Z', '#2f8fd8'); curve2(g, 'M50 11.500C72 11 83 20 83 34H62C62 24 58 16 50 11.500Z', '#2474b5'); g.strokeStyle = '#ffffff'; curve(g, 'M25 25L33 17L41 25L50 17L59 25L67 17L75 25', 3); g.fillStyle = '#eaf7ff'; g.beginPath(); g.roundRect(13, 29, 74, 12, 6); g.fill(); for (const [x, y, r] of [[50, 8, 8.5], [45, 5, 4], [55, 5, 4]]) disc(g, x, y, r, '#ffffff'); },
    egypt(g) { for (const k of [-1, 1]) { g.save(); g.translate(50, 0); g.scale(k, 1); curve2(g, 'M0 20C30 18 42 34 44 62L46 88H33V44C30 38 20 37 0 37Z', '#f4c542'); g.strokeStyle = '#2456a8'; curve(g, 'M36 54H41M36 63H42M36 72H43M36 81H43', 4.5); curve(g, 'M8 25V34M18 28V35M28 34L27 40', 4); g.restore(); } g.fillStyle = '#ffe28a'; g.beginPath(); g.roundRect(17, 33, 66, 6, 3); g.fill(); curve2(g, 'M50 8C57 12 57 22 52 26V36H48V26C43 22 43 12 50 8Z', '#2fae7a'); disc(g, 50, 17, 2.6, '#e0273d'); },
    volcano(g) { curve2(g, 'M28 34C14 14 32 12 32-2C42 4 42 12 44 15C46 6 52 0 50-7C66 2 62 12 64 17C67 13 68 10 68 6C80 16 80 26 72 34Z', '#ff4a12'); curve2(g, 'M34 34C26 22 36 18 37 10C44 15 43 21 46 23C48 16 53 12 53 6C61 14 58 21 61 25C64 22 65 20 66 17C72 24 70 30 66 34Z', '#ff9a1e'); curve2(g, 'M41 34C37 27 44 24 45 20C50 23 51 27 53 28C55 25 56 22 57 20C62 26 61 31 59 34Z', '#ffe27a'); },
    jungle(g) { oval(g, 50, 33, 45, 8, '#b98a4a'); curve2(g, 'M23 31C23 4 77 4 77 31C60 36 40 36 23 31Z', '#dcb26c'); curve2(g, 'M50 11C68 11 77 18 77 31C70 33 64 34 58 34C60 26 58 17 50 11Z', '#c99c56'); curve2(g, 'M23 25C40 30 60 30 77 25V32C60 37 40 37 23 32Z', '#5b3a20'); g.save(); g.translate(70, 29); g.rotate(.5); curve2(g, 'M0 0C14-6 16-20 6-32C-8-22-10-8 0 0Z', '#2fae55'); line(g, [[0, 0], [5, -26]], '#1b7a3a', 1.8); g.restore(); },
    crystal(g) { curve2(g, 'M17 35C17 6 83 6 83 35Z', '#f5b52a'); curve2(g, 'M56 13.500C74 15 83 22 83 35H64C64 26 62 19 56 13.500Z', '#d8920f'); g.fillStyle = '#e0a11c'; g.beginPath(); g.roundRect(11, 31, 78, 7, 3.5); g.fill(); glow(g, 50, 21, 24, '#fff6c0', .9); disc(g, 50, 21, 9, '#5a4a6a'); disc(g, 50, 21, 6.5, '#fffbe0'); },
    pixel(g) { const q = 8.5, C = ['#5fb344', '#4f9c38', '#74c956']; for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { g.fillStyle = C[(x * 5 + y * 3 + (x * y)) % 3]; g.fillRect(11.7 + x * q, 13 + y * q, q + .3, q + .3); } g.fillStyle = C[1]; for (const [x, l] of [[0, 2], [1, 1], [3, 1], [6, 1], [7, 1], [8, 2]]) g.fillRect(11.7 + x * q, 38.500, q + .3, l * q * .6); g.fillStyle = '#3f9a3c'; g.fillRect(60, 2, 4, 11); g.fillStyle = '#ff4f5c'; g.fillRect(56, -6, 12, 9); g.fillStyle = '#ffd23f'; g.fillRect(60, -3.500, 4, 4); },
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
    if (mood === 'blink') for (const x of [38, 62]) { g.strokeStyle = '#8a4f04'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(new Path2D(`M${x - 8} 56Q${x} 62 ${x + 8} 56`)); }
    else for (const x of [38, 62]) { oval(g, x, 55, 9, 11, '#ffffff'); const dy = mood === 'sad' ? 3 : 0; oval(g, x + (x < 50 ? 1.5 : -1.5), 56 + dy, 5.4, mood === 'wow' ? 8 : 7, '#2b1a3d'); disc(g, x + (x < 50 ? 3.3 : .3), 52.5 + dy, 2.3, '#ffffff'); }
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
    } else if (theme.cut === 'dark') {
      // тёмное стекло: почти чёрный кубик, цвет светится изнутри и по кромке
      box(0, q * .24); g.clip(); let gr = g.createLinearGradient(0, 0, q, q); gr.addColorStop(0, mix(c, '#0b0b10', .34)); gr.addColorStop(.55, mix(c, '#0b0b10', .62)); gr.addColorStop(1, mix(c, '#0b0b10', .46)); g.fillStyle = gr; g.fillRect(0, 0, q, q);
      glow(g, q * .5, q * 1.05, q * .8, c, .5); gr = g.createLinearGradient(0, 0, 0, q * .5); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,.02)'); g.fillStyle = gr; g.beginPath(); g.roundRect(q * .09, q * .08, q * .82, q * .36, q * .16); g.fill();
      box(q * .035, q * .21); g.lineWidth = q * .05; gr = g.createLinearGradient(0, 0, q, q); gr.addColorStop(0, light(c, .7)); gr.addColorStop(.5, mix(c, '#0b0b10', .3)); gr.addColorStop(1, light(c, .25)); g.strokeStyle = gr; g.stroke();
    } else if (theme.cut === 'neon') {
      box(0, q * .2); g.clip(); g.fillStyle = mix(c, '#14022f', .74); g.fillRect(0, 0, q, q); glow(g, q / 2, q / 2, q * .75, c, .5);
      g.strokeStyle = c; box(q * .075, q * .15); g.globalAlpha = .45; g.lineWidth = q * .15; g.stroke(); g.globalAlpha = 1; g.lineWidth = q * .075; g.stroke(); g.strokeStyle = light(c, .75); g.lineWidth = q * .025; g.stroke();
    } else if (theme.cut === 'pixel') {
      const r = seeded(77 + i * 991), e = q / 8; g.fillStyle = c; g.fillRect(0, 0, q, q);
      for (let a = 0; a < 64; a++) { const v = r(); g.fillStyle = v < .3 ? dark(c, .13) : v > .72 ? light(c, .14) : c; g.fillRect((a % 8) * e, (a >> 3) * e, e + .4, e + .4); }
      if (i === 0) { g.fillStyle = '#8a5f3c'; g.fillRect(0, q * .5, q, q * .5); for (let a = 0; a < 8; a++) { g.fillStyle = a % 3 ? c : dark(c, .13); g.fillRect(a * e, q * .5, e + .4, e * (a % 3 === 1 ? 2 : 1)); } }
      if (i > 3) { g.fillStyle = light(c, .6); for (const [a, b] of [[2, 2], [3, 2], [5, 3], [2, 5], [5, 5], [4, 5]]) g.fillRect(a * e, b * e, e + .4, e + .4); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, q, e * .7); g.fillRect(0, 0, e * .7, q); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, q - e * .7, q, e * .7); g.fillRect(q - e * .7, 0, e * .7, q);
    } else {
      box(0, q * .28); g.fillStyle = dark(c, .28); g.fill(); g.clip();
      g.beginPath(); g.roundRect(0, 0, q, q * .9, q * .28); g.fillStyle = light(c, .36); g.fill();
      g.beginPath(); g.roundRect(q * .05, q * .06, q * .9, q * .84, q * .24); g.fillStyle = c; g.fill();
    }
    if (theme.motifs[i]) {
      const px = Math.max(16, Math.round(q * .6 * (g.getTransform().a || 1))), pale = rgb(c).reduce((a, v) => a + v) > 640;
      g.globalAlpha = .9; g.drawImage(stamp(theme.motifs[i], theme.cut === 'neon' ? light(c, .7) : pale ? '#d8607f' : light(c, .86), px), q * .2, q * .18, q * .6, q * .6);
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
