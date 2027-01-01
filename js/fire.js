// Живой огонь для кнопок. Пламя считает видеокарта одной полосой,
// а каждая кнопка берёт из неё свой кусок, поэтому батарея почти не тратится.
const Fire = (() => {
  const H = 160, LONG = 9; // высота полосы в точках и её длина в высотах
  let gl, strip, uTime, flat = null;

  const FRAG = `precision highp float; uniform float t; varying vec2 p;
  float h(vec2 v){ v = fract(v * vec2(123.34, 345.45)); v += dot(v, v + 34.345); return fract(v.x * v.y); }
  float n(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 v){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*n(v); v = v*2.03 + 7.1; a *= .5; } return s; }
  void main(){
    float y = p.y; vec2 q = vec2(p.x * 2.6, y * 1.7 - t * 1.25);
    float w = fbm(q * .9 + vec2(0., -t * .35)); q.x += (w - .5) * 1.5 * y;
    float f = fbm(q) * .68 + fbm(vec2(p.x * 6.5, y * 3.2 - t * 2.3)) * .32;
    float tongue = .5 + .5 * sin(p.x * 5.2 + fbm(vec2(p.x * 1.3, t * .5)) * 7.);
    float e = f * 1.75 + tongue * .2 - y * 1.28 + .02;
    float a = smoothstep(.06, .3, e);
    vec3 c = mix(vec3(.55,.03,.0), vec3(.95,.2,.02), smoothstep(.08,.36,e));
    c = mix(c, vec3(1.,.5,.05), smoothstep(.34,.68,e)); c = mix(c, vec3(1.,.8,.25), smoothstep(.72,1.15,e));
    vec2 g = vec2(p.x * 9., y * 7. - t * 2.6); vec2 id = floor(g); float s = h(id); vec2 o = fract(g) - vec2(.3 + .4*h(id+3.), .5);
    float spark = step(.93, s) * smoothstep(.16, .02, length(o)) * smoothstep(1., .75, y);
    gl_FragColor = vec4(mix(c, vec3(1.,.86,.4), spark) * max(a, spark), max(a, spark));
  }`;

  const blank = () => Object.assign(document.createElement('canvas'), { width: H * LONG, height: H });
  const noGpu = () => { strip = blank(); flat = strip.getContext('2d'); };

  function init() {
    strip = blank();
    gl = strip.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return noGpu();
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec2 a; varying vec2 p; void main(){ p = (a*.5+.5)*vec2(${LONG}.,1.); gl_Position = vec4(a,0.,1.); }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return noGpu();
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uTime = gl.getUniformLocation(pr, 't'); gl.viewport(0, 0, strip.width, H);
    // iOS может отобрать видеокарту у свёрнутого приложения: тогда готовим всё заново
    strip.addEventListener('webglcontextlost', () => { strip = null; });
  }

  // Запасной вариант без видеокарты: языки пламени обычным рисованием
  function plain(time) {
    const g = flat; g.clearRect(0, 0, strip.width, H);
    [['#c41c04', 1, 0], ['#ff6a0a', .74, 2], ['#ffc23a', .42, 4]].forEach(([c, k, ph]) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= strip.width; x += 5) g.lineTo(x, H - H * k * (.55 + .28 * Math.sin(x / 23 + time * 3 + ph) * Math.sin(x / 41 - time * 2) + .14 * Math.sin(x / 9 + time * 6 + ph)));
      g.lineTo(strip.width, H); g.fill();
    });
  }

  // Рисует пламя на каждом холсте из списка
  function paint(list, time) {
    if (!list.length) return;
    if (!strip) init();
    if (flat) plain(time); else { gl.uniform1f(uTime, time % 600); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    list.forEach((c, i) => {
      const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
      const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * k), T = Math.round(h * k);
      if (c.width !== W || c.height !== T) { c.width = W; c.height = T; }
      const g = c.getContext('2d'), long = Math.min(LONG, w / h), sx = (i * 1.37 % Math.max(.01, LONG - long)) * H;
      g.clearRect(0, 0, W, T); g.drawImage(strip, sx, 0, long * H, H, 0, 0, W, T);
      // над углами кнопки пламя сходит на нет, а не обрывается
      const r = Math.min(h * .55, 34) * k; g.globalCompositeOperation = 'destination-out';
      for (const x of [0, W]) { const q = g.createRadialGradient(x, 0, r * .45, x, 0, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x ? W - r : 0, 0, r, r); }
      g.globalCompositeOperation = 'source-over';
    });
  }
  return { paint };
})();
