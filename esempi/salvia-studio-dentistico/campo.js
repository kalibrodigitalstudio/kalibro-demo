/* Salvia · campo di puntini a mezzatinta (apertura e prenotazione).
   Una griglia leggera sul processore tiene "inchiostro" e corrente per ogni puntino; il mouse (o un punto che
   vaga da solo sui touch) spinge la corrente, uno shader disegna i puntini più o meno grandi. Niente librerie. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
  const FS = `precision mediump float;
    uniform vec2 uRes, uGrid, uCalmC, uCalmR; uniform float uS, uT, uCalm, uSwell;
    uniform sampler2D uTex; uniform vec3 uBg, uLo, uHi;
    void main(){
      vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
      vec2 id = floor(p / uS); vec2 c = (id + .5) * uS;
      vec4 f = texture2D(uTex, (id + .5) / uGrid);
      vec2 vel = (f.gb - .5) * 2.;
      vec2 n = c / uRes; float asp = uRes.x / uRes.y;
      float y = 1. - n.y, x = n.x * asp;
      float h = .2 + .06 * sin(x * 1.8 + uT * .32) + .03 * sin(x * 4.1 - uT * .24);
      float swell = smoothstep(h + .12, h - .18, y) * (.18 + .1 * sin(x * 2.7 - uT * .45 + y * 8.)) * uSwell;
      float drift = .07 + .07 * sin(x * 3.1 + uT * .2) * sin(y * 4.3 - uT * .17) + .05 * sin(x * 7.3 - uT * .5 + y * 5.1);
      float calm = 1. - uCalm * smoothstep(1., .2, length((n - uCalmC) / uCalmR));
      float v = clamp((f.r + drift) * calm + swell, 0., 1.);
      float r = uS * (.06 + .4 * sqrt(v));
      vec2 off = vel * uS * .5 * (.35 + f.r);
      float d = length(p - c - off) - r;
      float a = 1. - smoothstep(-.8, .8, d);
      vec3 col = mix(uLo, uHi, smoothstep(.12, .7, v));
      gl_FragColor = vec4(mix(uBg, col, a), 1.);
    }`;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const THEMES = {
    hero: { bg: '#0c1211', lo: '#1c302b', hi: '#43dcb9', calm: .82, calmC: [.5, .46], calmR: [.42, .3], swell: 1 },
    cta: { bg: '#43dcb9', lo: '#3bcaa9', hi: '#0b8f73', calm: .0, calmC: [.5, .5], calmR: [1, 1], swell: .7 },
  };

  function field(cv) {
    const th = THEMES[cv.dataset.field] || THEMES.hero;
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) { cv.remove(); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.uniform3fv(U('uBg'), hex(th.bg)); gl.uniform3fv(U('uLo'), hex(th.lo)); gl.uniform3fv(U('uHi'), hex(th.hi));
    gl.uniform1f(U('uCalm'), th.calm); gl.uniform2fv(U('uCalmC'), th.calmC); gl.uniform2fv(U('uCalmR'), th.calmR); gl.uniform1f(U('uSwell'), th.swell);

    let W = 0, H = 0, S = 14, gw = 0, gh = 0, dye, vx, vy, tmp, px;
    function size() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75);
      W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr)); cv.width = W; cv.height = H;
      S = Math.round((r.width < 700 ? 12 : 14) * dpr); gw = Math.ceil(W / S); gh = Math.ceil(H / S);
      dye = new Float32Array(gw * gh); vx = new Float32Array(gw * gh); vy = new Float32Array(gw * gh); tmp = new Float32Array(gw * gh); px = new Uint8Array(gw * gh * 4);
      gl.viewport(0, 0, W, H); gl.uniform2f(U('uRes'), W, H); gl.uniform2f(U('uGrid'), gw, gh); gl.uniform1f(U('uS'), S);
    }
    size(); new ResizeObserver(() => { size(); draw(performance.now()); }).observe(cv);

    // il puntatore: vero sul computer, un punto che vaga da solo sui touch e quando il mouse è fermo
    const ptr = { x: -1, y: -1, px: -1, py: -1, last: 0 };
    const host = cv.parentElement;
    if (fine) host.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width; ptr.y = (e.clientY - r.top) / r.height; ptr.last = performance.now(); }, { passive: true });
    host.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); splat((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 0, 0, 7, .9); });

    function splat(nx, ny, dx, dy, rad, amt) {
      const cx = nx * gw, cy = ny * gh, R = rad, R2 = R * R;
      for (let j = Math.max(0, cy - R | 0); j < Math.min(gh, cy + R + 1); j++) for (let i = Math.max(0, cx - R | 0); i < Math.min(gw, cx + R + 1); i++) {
        const d2 = (i - cx) ** 2 + (j - cy) ** 2; if (d2 > R2) continue; const k = Math.exp(-d2 / (R2 * .35)), o = j * gw + i;
        dye[o] = Math.min(1, dye[o] + amt * k); vx[o] += dx * k; vy[o] += dy * k;
      }
    }
    function step(t) {
      // puntatore automatico quando il mouse non c'è
      if (!fine || t - ptr.last > 2600) { const a = t * .00032; ptr.x = .5 + .34 * Math.sin(a * 1.7) + .08 * Math.sin(a * 4.1); ptr.y = .55 + .26 * Math.sin(a * 1.13 + 1.2); }
      const auto = !fine || t - ptr.last > 2600;
      if (ptr.px >= 0) { const dx = (ptr.x - ptr.px) * gw, dy = (ptr.y - ptr.py) * gh, sp = Math.min(1, Math.hypot(dx, dy) / 3); if (sp > .002) splat(ptr.x, ptr.y, dx * .6, dy * .6, auto ? 3.5 : 4.5, auto ? .025 + .12 * sp : .16 + .4 * sp); }
      ptr.px = ptr.x; ptr.py = ptr.y;
      // trasporto dell'inchiostro lungo la corrente (all'indietro, interpolato), poi tutto si calma
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const o = j * gw + i, sx = Math.min(gw - 1.001, Math.max(0, i - vx[o])), sy = Math.min(gh - 1.001, Math.max(0, j - vy[o]));
        const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, a = y0 * gw + x0;
        tmp[o] = (dye[a] * (1 - fx) + dye[a + 1] * fx) * (1 - fy) + (dye[a + gw] * (1 - fx) + dye[a + gw + 1] * fx) * fy;
      }
      for (let o = 0; o < dye.length; o++) { dye[o] = tmp[o] * .972; vx[o] *= .93; vy[o] *= .93; }
    }
    function draw(t) {
      for (let o = 0, q = 0; o < dye.length; o++, q += 4) { px[q] = dye[o] * 255; px[q + 1] = Math.max(0, Math.min(255, 128 + vx[o] * 60)); px[q + 2] = Math.max(0, Math.min(255, 128 + vy[o] * 60)); px[q + 3] = 255; }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.uniform1f(U('uT'), t / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (reduced) { draw(0); return; }
    let on = false, raf = 0;
    const loop = (t) => { step(t); draw(t); raf = on ? requestAnimationFrame(loop) : 0; };
    new IntersectionObserver((es) => { on = es.at(-1).isIntersecting && !document.hidden; if (on && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '80px' }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (document.hidden) on = false; else { const r = cv.getBoundingClientRect(); on = r.bottom > 0 && r.top < innerHeight; if (on && !raf) raf = requestAnimationFrame(loop); } });
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); on = false; cv.style.display = 'none'; });
  }
  document.querySelectorAll('canvas[data-field]').forEach(field);
})();
