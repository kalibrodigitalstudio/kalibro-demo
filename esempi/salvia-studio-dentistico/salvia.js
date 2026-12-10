/* Salvia · movimento e interazioni */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (reduced || !hasGsap) root.classList.add('no-motion');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  /* tendina d'ingresso: sale appena la pagina è pronta, mai oltre 1,2 s */
  const wipe = $('.wipe');
  const open = () => wipe && wipe.classList.add('is-ready');
  if (document.readyState === 'complete') setTimeout(open, 80); else addEventListener('load', () => setTimeout(open, 80));
  setTimeout(open, 1200);

  /* scorrimento morbido */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: .08, wheelMultiplier: .9, touchMultiplier: 1.3 });
    window.__lenis = lenis;
    if (hasGsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  const goTo = (id) => { const t = $(id); if (!t) return; lenis ? lenis.scrollTo(t, { offset: id === '#top' ? 0 : -10, duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4) }) : t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const id = a.getAttribute('href'); if (id.length < 2 || !$(id)) return; e.preventDefault(); setMenu(false); goTo(id); }));

  /* barra: prende il colore del foglio che le passa sotto, si nasconde scendendo */
  const top = $('.top'), panels = $$('main > section, .foot');
  let lastY = 0;
  function onScroll() {
    const y = scrollY, line = top.offsetHeight / 2; let tone = 'ink';
    panels.forEach((p) => { const b = p.getBoundingClientRect(); if (b.top <= line && b.bottom > line) tone = p.dataset.tone || tone; });
    if (top.dataset.tone !== tone) top.dataset.tone = tone;
    top.classList.toggle('is-scrolled', y > 30);
    if (Math.abs(y - lastY) > 3) top.classList.toggle('is-hidden', y > 420 && y > lastY && !root.classList.contains('menu-open'));
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* menu del telefono */
  const burger = $('.burger'), mm = $('#mmenu');
  function setMenu(o) {
    if (!burger) return; root.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Chiudi il menu' : 'Apri il menu');
    mm.setAttribute('aria-hidden', String(!o)); mm.inert = !o; if (lenis) o ? lenis.stop() : lenis.start();
    $$('nav a span', mm).forEach((s, i) => (s.style.transitionDelay = o ? `${.22 + i * .06}s` : '0s'));
  }
  mm.inert = true; burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });

  /* il numero di telefono è inventato: il clic non chiama, lo dice */
  const note = $('.tap-note');
  $$('a.tel').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (!note) return; note.textContent = 'Sito dimostrativo: il numero è inventato.'; note.classList.add('on'); clearTimeout(note._t); note._t = setTimeout(() => note.classList.remove('on'), 2400); if (a.closest('#prenota, .foot')) { const f = $('.f-note'); if (f) f.textContent = 'Sito dimostrativo: il numero è inventato, la chiamata non parte.'; } }));

  /* cursore */
  const cur = $('.cursor');
  if (cur && fine && !reduced) {
    root.classList.add('has-cursor');
    const dot = $('.cursor-dot', cur), ring = $('.cursor-ring', cur), lab = $('.cursor-label', cur);
    let mx = -100, my = -100, rx = mx, ry = my, seen = false;
    addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; if (!seen) { seen = true; rx = mx; ry = my; } dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    (function loop() { rx += (mx - rx) * .17; ry += (my - ry) * .17; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('mouseover', (e) => { const l = e.target.closest('[data-cursor]'), h = e.target.closest('a, button, summary, label, input, textarea, select');
      if (l) { lab.textContent = l.dataset.cursor; cur.classList.add('is-label'); cur.classList.remove('is-hover'); } else { cur.classList.remove('is-label'); cur.classList.toggle('is-hover', !!h); } });
    document.addEventListener('mouseleave', () => (cur.style.opacity = 0)); document.addEventListener('mouseenter', () => (cur.style.opacity = 1));
  } else if (cur) cur.remove();

  /* pulsanti magnetici */
  if (fine && !reduced) $$('[data-magnetic]').forEach((el) => { const k = parseFloat(el.dataset.magnetic) || .3;
    el.addEventListener('mousemove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${((e.clientX - r.left - r.width / 2) * k).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * k).toFixed(1)}px`; el.style.transition = 'translate .2s ease-out, background-color .35s, color .35s, border-color .35s, transform .16s'; });
    el.addEventListener('mouseleave', () => { el.style.transition = 'translate .9s cubic-bezier(.22,1,.36,1), background-color .35s, color .35s, border-color .35s, transform .16s'; el.style.translate = '0px 0px'; }); });

  /* bordo luminoso delle schede che segue il mouse */
  if (fine) $$('.models, .pillars').forEach((g) => { const cards = $$('.glow', g); g.addEventListener('mousemove', (e) => cards.forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }), { passive: true }); });

  /* apertura: la parola colorata cambia */
  const rot = $('[data-rot]');
  if (rot && !reduced) {
    const list = rot.dataset.rot.split('|'); let i = 0, cur0 = $('.rot-w', rot);
    const h1 = rot.closest('h1');
    setInterval(() => {
      if (document.hidden || scrollY > innerHeight) return;
      i = (i + 1) % list.length;
      const w = document.createElement('span'); w.className = 'rot-w'; w.textContent = list[i]; const d = document.createElement('span'); d.className = 'dot'; d.textContent = '.'; w.appendChild(d); w.style.cssText = 'position:absolute;left:0;top:0'; rot.appendChild(w);
      rot.style.width = cur0.offsetWidth + 'px'; void rot.offsetWidth; rot.style.width = w.offsetWidth + 'px';
      const old = cur0, o = { duration: 850, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'both' };
      old.style.cssText = 'position:absolute;left:0;top:0'; w.style.cssText = '';
      old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-118%)' }], o).onfinish = () => old.remove();
      w.animate([{ transform: 'translateY(118%)' }, { transform: 'translateY(0)' }], o);
      cur0 = w; if (h1) h1.setAttribute('aria-label', `Il dentista che ${list[i]}.`);
    }, 2800);
    addEventListener('resize', () => (rot.style.width = ''));
  }

  /* cure: la foto della riga segue il cursore e si inclina con la velocità */
  const fl = $('.svc-float');
  if (fl && fine) {
    const imgs = $$('img', fl); let fx = 0, fy = 0, tx = 0, ty = 0, raf = 0, hideT = 0;
    const move = () => { fx += (tx - fx) * .14; fy += (ty - fy) * .14; fl.style.transform = `translate3d(${fx}px,${fy}px,0) scale(${fl.classList.contains('is-on') ? 1 : .86}) rotate(${Math.max(-9, Math.min(9, (tx - fx) * .06)).toFixed(2)}deg)`; raf = requestAnimationFrame(move); };
    fl.style.transition = 'opacity .35s';
    $$('.svc-row').forEach((row) => {
      row.addEventListener('mouseenter', (e) => { clearTimeout(hideT); if (!fl.classList.contains('is-on')) { tx = fx = e.clientX; ty = fy = e.clientY; } imgs.forEach((im) => im.classList.toggle('is-active', im.dataset.key === row.dataset.key)); fl.classList.add('is-on'); if (!raf) move(); });
      row.addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; });
      row.addEventListener('mouseleave', () => { fl.classList.remove('is-on'); hideT = setTimeout(() => { if (!fl.classList.contains('is-on')) { cancelAnimationFrame(raf); raf = 0; } }, 450); });
    });
    // le foto si caricano quando l'elenco si avvicina, così il primo passaggio è già pronto
    new IntersectionObserver((es, o) => { if (es.some((x) => x.isIntersecting)) { imgs.forEach((im) => (im.loading = 'eager')); o.disconnect(); } }, { rootMargin: '600px' }).observe($('.svc-list'));
  }

  /* foto dello studio: si spostano un poco verso il mouse */
  if (fine && !reduced) $$('.wk-media').forEach((m) => { const img = $('img', m), card = m.closest('.wk'); let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const run = () => { x += (tx - x) * .09; y += (ty - y) * .09; img.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; raf = Math.abs(tx - x) + Math.abs(ty - y) > .05 ? requestAnimationFrame(run) : 0; };
    card.addEventListener('mousemove', (e) => { const r = m.getBoundingClientRect(); tx = (e.clientX - r.left - r.width / 2) * -.03; ty = ((e.clientY - r.top) / r.height - .5) * -r.height * .025; if (!raf) raf = requestAnimationFrame(run); });
    card.addEventListener('mouseleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(run); }); });

  /* "di cosa ci occupiamo": le parole vicine al mouse si accendono */
  const build = $('[data-build]');
  if (build && fine && !reduced) { const ws = $$('li', build).map((el) => ({ el, n: 0, t: 0 })); let raf = 0;
    const run = () => { let live = false; ws.forEach((w) => { w.n += (w.t - w.n) * .14; if (Math.abs(w.t - w.n) > .004) live = true; else w.n = w.t; w.el.style.setProperty('--n', w.n.toFixed(3)); }); raf = live ? requestAnimationFrame(run) : 0; };
    const aim = (f) => { ws.forEach((w) => (w.t = f(w.el))); if (!raf) raf = requestAnimationFrame(run); };
    build.addEventListener('mousemove', (e) => aim((el) => { const r = el.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom); return Math.max(0, 1 - Math.hypot(dx, dy) / 150) ** 1.6; }), { passive: true });
    build.addEventListener('mouseleave', () => aim(() => 0)); }

  /* recensioni: si trascinano, frecce e linea */
  const qs = $('.quotes');
  if (qs) { const items = $$('.quote', qs), line = $('.q-line'); let at = 0, lock = 0, down = false, sx = 0, sl = 0, moved = false;
    const mark = () => { items.forEach((el, i) => el.classList.toggle('is-active', i === at)); line && line.style.setProperty('--p', ((at + 1) / items.length).toFixed(3)); };
    const pitch = () => items[0].offsetWidth + (parseFloat(getComputedStyle(qs).columnGap) || 0);
    const go = (d) => { at = (at + d + items.length) % items.length; lock = Date.now() + 800; mark(); qs.scrollTo({ left: at * pitch(), behavior: reduced ? 'auto' : 'smooth' }); };
    qs.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = qs.scrollLeft; qs.classList.add('is-dragging'); });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 3) moved = true; qs.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; qs.classList.remove('is-dragging'); const n = Math.round(qs.scrollLeft / pitch()); at = Math.max(0, Math.min(items.length - 1, n)); go(0); });
    qs.addEventListener('scroll', () => { if (Date.now() > lock && !down) { at = Math.min(items.length - 1, Math.round(qs.scrollLeft / pitch())); mark(); } }, { passive: true });
    $$('[data-q]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.q))); mark(); }

  /* modulo dimostrativo: controlla i campi ma non invia niente */
  const form = $('#form');
  if (form) form.addEventListener('submit', (e) => { e.preventDefault(); const nt = $('.f-note', form); const miss = ['f-nome', 'f-tel'].filter((id) => !$('#' + id).value.trim());
    if (miss.length) { nt.textContent = miss.includes('f-nome') ? 'Scrivi il tuo nome, così sappiamo chi richiamare.' : 'Scrivi un numero di telefono per richiamarti.'; $('#' + miss[0]).focus(); return; }
    nt.textContent = 'Questo è un sito dimostrativo: la richiesta non viene inviata.'; });

  /* lettere del piede: si afferrano, si lanciano, rimbalzano e si rimettono a posto */
  const play = $('[data-play]');
  if (play) {
    const ps = $$('.piece', play).map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, rest: 0, drag: false, home: false }));
    let z = 10, running = false, last = 0;
    const render = (p) => (p.el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) rotate(${p.r.toFixed(2)}deg)`);
    const box = (p) => { const pr = play.getBoundingClientRect(), r = p.el.getBoundingClientRect(), ox = r.left - pr.left - p.x, oy = r.top - pr.top - p.y, pad = pr.width * .03;
      return { minX: -ox - pad, maxX: pr.width - ox - r.width + pad, minY: -oy - pr.height * .5, maxY: pr.height - oy - r.height + pr.height * .05 }; };
    const step = (now) => { const dt = Math.min((now - last) / 16.67, 3); last = now; let act = false;
      ps.forEach((p) => {
        if (p.drag) { act = true; p.r += (Math.max(-16, Math.min(16, p.vx * .9)) - p.r) * .2; render(p); return; }
        if (p.home) { p.x -= p.x * .14 * dt; p.y -= p.y * .14 * dt; p.r -= p.r * .14 * dt; if (Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.r) < .3) { p.x = p.y = p.r = 0; p.home = false; } else act = true; render(p); return; }
        if (Math.abs(p.vx) + Math.abs(p.vy) < .05 && Math.abs(p.r - p.rest) < .05) return;
        act = true; p.vy += .55 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.97, dt); p.vy *= Math.pow(.985, dt);
        const b = box(p);
        if (p.x < b.minX) { p.x = b.minX; p.vx = Math.abs(p.vx) * .5; } if (p.x > b.maxX) { p.x = b.maxX; p.vx = -Math.abs(p.vx) * .5; }
        if (p.y < b.minY) { p.y = b.minY; p.vy = Math.abs(p.vy) * .5; } if (p.y > b.maxY) { p.y = b.maxY; p.vy = -Math.abs(p.vy) * .42; p.vx *= .8; if (Math.abs(p.vy) < 1.2) p.vy = 0; }
        p.r += p.vr * dt; p.vr *= Math.pow(.9, dt); p.r += (p.rest - p.r) * .06 * dt; render(p);
      });
      play.classList.toggle('is-messy', ps.some((p) => Math.abs(p.x) + Math.abs(p.y) > 2));
      if (act) requestAnimationFrame(step); else running = false; };
    const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); } };
    ps.forEach((p) => { let sx = 0, sy = 0, ox = 0, oy = 0, lx = 0, ly = 0, lt = 0, moved = false;
      p.el.addEventListener('pointerdown', (e) => { e.preventDefault(); p.el.setPointerCapture(e.pointerId); p.drag = true; p.home = false; moved = false; p.el.classList.add('is-grabbed'); p.el.style.zIndex = ++z; sx = p.x; sy = p.y; ox = lx = e.clientX; oy = ly = e.clientY; lt = performance.now(); p.vx = p.vy = 0; kick(); });
      p.el.addEventListener('pointermove', (e) => { if (!p.drag) return; const now = performance.now(), f = Math.max(now - lt, 1) / 16.67; p.vx = p.vx * .5 + (e.clientX - lx) / f * .5; p.vy = p.vy * .5 + (e.clientY - ly) / f * .5; lx = e.clientX; ly = e.clientY; lt = now;
        if (Math.abs(e.clientX - ox) + Math.abs(e.clientY - oy) > 3) moved = true; const b = box(p); p.x = Math.max(b.minX, Math.min(b.maxX, sx + e.clientX - ox)); p.y = Math.max(b.minY, Math.min(b.maxY, sy + e.clientY - oy)); });
      const drop = () => { if (!p.drag) return; p.drag = false; p.el.classList.remove('is-grabbed'); if (!moved) { p.vy = -11; p.vr = (Math.random() - .5) * 16; } if (reduced) p.vx = p.vy = p.vr = 0;
        p.rest = moved ? Math.max(-12, Math.min(12, p.vx * .7 + (Math.random() - .5) * 8)) : 0; kick(); };
      p.el.addEventListener('pointerup', drop); p.el.addEventListener('pointercancel', drop); p.el.addEventListener('lostpointercapture', drop); });
    $('.play-reset')?.addEventListener('click', () => { ps.forEach((p) => { p.home = true; p.vx = p.vy = p.vr = 0; p.rest = 0; }); kick(); });
    addEventListener('resize', () => ps.forEach((p) => { p.x = p.y = p.r = p.vx = p.vy = p.vr = p.rest = 0; render(p); }));
  }

  /* ------- da qui in poi solo con GSAP e movimento attivo ------- */
  const splitWords = (el, cls) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) { const frag = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          if (cls === 'fill') { const s = document.createElement('span'); s.className = 'fw' + (node.classList?.contains('mint-w') ? ' mint-w' : ''); s.textContent = p; frag.appendChild(s); }
          else { const o = document.createElement('span'); o.className = 'split-w'; const i = document.createElement('span'); i.className = 'split-wi'; i.textContent = p; o.appendChild(i); frag.appendChild(o); } });
        n.replaceWith(frag); }
      else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('dot')) walk(n); });
    if (/^H[1-6]$/.test(el.tagName)) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    const dot = $('.dot', el), lastW = $$('.split-wi', el).pop(); if (dot && lastW) lastW.appendChild(dot);
    if (/^H[1-6]$/.test(el.tagName)) $$(cls === 'fill' ? '.fw' : '.split-w', el).forEach((s) => s.setAttribute('aria-hidden', 'true'));
    return $$(cls === 'fill' ? '.fw' : '.split-wi', el);
  };
  /* righe del titolo (divise dai <br>) e lettere dentro le parole */
  const wrapLines = (el) => { if (!$('br', el) || $('.ln-line', el)) return; const groups = [[]]; [...el.childNodes].forEach((n) => { if (n.nodeName === 'BR') { groups.push([]); n.remove(); } else groups[groups.length - 1].push(n); });
    groups.forEach((g) => { const s = document.createElement('span'); s.className = 'ln-line'; g.forEach((n) => s.appendChild(n)); el.appendChild(s); }); };
  const splitChars = (el) => { wrapLines(el); const ws = splitWords(el); const out = [];
    ws.forEach((w) => [...w.childNodes].forEach((n) => { if (n.nodeType !== 3) { out.push(n); return; } const f = document.createDocumentFragment(); [...n.textContent].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; f.appendChild(s); out.push(s); }); n.replaceWith(f); }));
    $$('.split-w', el).forEach((w) => (w.style.overflow = 'visible')); return out; };
  window.__splitChars = splitChars;
  if (!hasGsap || reduced) { $$('[data-count]').forEach((el) => (el.textContent = el.dataset.count)); return; }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm2 = gsap.matchMedia();

  /* titoli: parole che salgono dalla maschera */
  $$('[data-split]').forEach((el) => { const cs = splitChars(el);
    gsap.fromTo(cs, { yPercent: 118, rotate: 10, opacity: 0, filter: 'blur(10px)' }, { yPercent: 0, rotate: 0, opacity: 1, filter: 'blur(0px)', duration: 1.15, ease: 'expo.out', stagger: .016, clearProps: 'filter', scrollTrigger: { trigger: el, start: 'top 86%' } });
    // scorrendo, le righe del titolo si muovono in versi opposti
    $$('.ln-line', el).forEach((ln, i) => { const a = (innerWidth > 900 ? 2.6 : 1.6) * innerWidth / 100;
      gsap.fromTo(ln, { x: i % 2 ? 0 : a }, { x: i % 2 ? a : 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1, invalidateOnRefresh: true } }); }); });

  /* blocchi che salgono */
  gsap.set('[data-reveal]', { opacity: 0, y: 30 });
  ScrollTrigger.batch('[data-reveal]', { start: 'top 90%', onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .08, overwrite: 'auto' }) });

  /* frase dello studio: le parole si accendono scorrendo */
  $$('[data-fill]').forEach((el) => { const ws = splitWords(el, 'fill'); gsap.to(ws, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true } }); });

  /* numeri */
  $$('[data-count]').forEach((el) => { const end = +el.dataset.count, o = { v: 0 }; el.textContent = '0';
    gsap.to(o, { v: end, duration: 2, ease: 'expo.out', delay: el.closest('.hero') ? 1.1 : 0, scrollTrigger: el.closest('.hero') ? null : { trigger: el, start: 'top 92%' }, onUpdate: () => (el.textContent = Math.round(o.v)) }); });

  /* fogli: il nuovo sale sopra, il precedente scende un poco e si scurisce */
  $$('.sheet').forEach((sh) => { const prev = sh.previousElementSibling || (sh.tagName === 'FOOTER' ? $('main').lastElementChild : null); const host = prev && prev.tagName === 'MAIN' ? prev.lastElementChild : prev; if (!host) return;
    const veil = document.createElement('div'); veil.className = 'veil'; host.appendChild(veil);
    gsap.timeline({ scrollTrigger: { trigger: sh, start: 'clamp(top bottom)', end: 'top top', scrub: true } })
      .fromTo(host, { y: 0 }, { y: () => innerHeight * .16, ease: 'none' }, 0)
      .fromTo(veil, { opacity: 0 }, { opacity: host.dataset.tone === 'ink' ? .5 : .3, ease: 'none' }, 0); });

  /* apertura: righe del titolo che salgono, poi il resto; scorrendo il contenuto sale e si spegne */
  { const hc = []; $$('.hero-title .hl > span').forEach((sp) => [...sp.childNodes].forEach((n) => { if (n.nodeType !== 3 || !n.textContent.trim()) return; const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(' ')); return; } const wb = document.createElement('span'); wb.style.display = 'inline-block'; [...w].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; wb.appendChild(s); hc.push(s); }); f.appendChild(wb); }); n.replaceWith(f); }));
    gsap.fromTo(hc, { yPercent: 120, rotate: 12, opacity: 0, filter: 'blur(12px)' }, { yPercent: 0, rotate: 0, opacity: 1, filter: 'blur(0px)', duration: 1.3, ease: 'expo.out', stagger: .03, delay: .5, clearProps: 'filter' });
    gsap.fromTo('.hero-title .rot', { yPercent: 110, opacity: 0, filter: 'blur(12px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', delay: .5 + hc.length * .03, clearProps: 'filter' }); }
  gsap.from('.hero .lead, .hero .acts, .hero-foot .wrap > *, .scroll-cue', { opacity: 0, y: 26, duration: 1.2, ease: 'expo.out', stagger: .08, delay: .9, clearProps: 'opacity,transform' });
  gsap.to('.hero > .wrap', { yPercent: -14, opacity: .1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 25%', scrub: true } });

  /* foto dello studio: si aprono dal ritaglio, scorrono nella cornice; colonne sfalsate */
  $$('.wk-media').forEach((m) => {
    gsap.fromTo(m, { clipPath: 'inset(16% 10% 16% 10% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: m, start: 'top 88%' } });
    gsap.fromTo($('img', m), { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from($$('.wk-row', m.parentElement), { opacity: 0, y: 22, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: m, start: 'top 60%' } });
  });
  mm2.add('(min-width: 901px)', () => { const tws = $$('.wk').map((w, i) => (i % 2 ? gsap.fromTo(w, { y: 70 }, { y: -70, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: .8 } }) : null)).filter(Boolean); return () => tws.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); }); });

  /* cure: le righe entrano una dopo l'altra */
  ScrollTrigger.batch('.svc-row', { start: 'top 92%', once: true, onEnter: (els) => gsap.from(els.map((el) => $('.svc-title', el)), { opacity: 0, x: innerWidth > 900 ? -50 : 0, y: innerWidth > 900 ? 0 : 16, duration: 1.2, ease: 'expo.out', stagger: .08, clearProps: 'all' }) });

  /* come lavoriamo: le parole si accendono, la linea del percorso si disegna */
  if (build) gsap.fromTo($$('li', build), { '--p': 0 }, { '--p': 1, ease: 'none', stagger: .5, scrollTrigger: { trigger: build, start: 'top 82%', end: 'bottom 52%', scrub: true } });
  $$('.tl').forEach((tl) => { const steps = $$('.tl-step', tl);
    ScrollTrigger.create({ trigger: tl, start: 'top 78%', end: () => (tl.offsetHeight > innerHeight * .6 ? 'bottom 62%' : 'top 30%'), scrub: .5, invalidateOnRefresh: true,
      animation: gsap.fromTo(tl, { '--p': 0 }, { '--p': 1, ease: 'none', onUpdate() { const p = parseFloat(tl.style.getPropertyValue('--p')) || 0, vert = steps[1].offsetTop > 40;
        steps.forEach((s) => s.classList.toggle('is-on', p > .004 && p >= (vert ? s.offsetTop / tl.offsetHeight : s.offsetLeft / tl.offsetWidth) - .004)); } }) }); });

  /* righe enormi: una entra da destra, una da sinistra, si fermano sfalsate */
  $$('.mega-wrap').forEach((w) => { const tl = gsap.timeline({ scrollTrigger: { trigger: w, start: 'top 98%', end: 'center 52%', scrub: 1, invalidateOnRefresh: true } });
    $$('[data-drift]', w).forEach((r) => tl.fromTo(r, { x: () => (+r.dataset.drift || 1) * innerWidth * .7, opacity: 0 }, { x: 0, opacity: 1, ease: 'power3.out', duration: 1 }, 0)); });

  /* muro di foto: colonne in versi opposti, tutto il muro si inclina col mouse */
  const wall = $('.wall');
  if (wall) { $$('.wall-col', wall).forEach((c) => { const d = +c.dataset.wall; gsap.fromTo(c, { yPercent: d > 0 ? 4 : -16 }, { yPercent: d > 0 ? -18 : 6, ease: 'none', scrollTrigger: { trigger: wall, start: 'top bottom', end: 'bottom top', scrub: .6 } }); });
    const plane = $('.wall-plane', wall); gsap.set(plane, { rotation: 9, skewX: -5 });
    if (fine) { const to = Object.fromEntries(['rotationX', 'rotationY', 'x', 'y'].map((k) => [k, gsap.quickTo(plane, k, { duration: 1.1, ease: 'power3.out' })]));
      wall.closest('section').addEventListener('mousemove', (e) => { const r = wall.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; to.rotationY(px * 12); to.rotationX(-py * 9); to.x(px * -40); to.y(py * -30); });
      wall.closest('section').addEventListener('mouseleave', () => ['rotationX', 'rotationY', 'x', 'y'].forEach((k) => to[k](0))); } }

  /* domande: le altezze cambiano, i punti di aggancio si ricalcolano */
  $$('.faq details').forEach((d) => d.addEventListener('toggle', () => { ScrollTrigger.refresh(); lenis?.resize?.(); }));
  addEventListener('load', () => ScrollTrigger.refresh());
})();
