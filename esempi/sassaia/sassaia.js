/* Sassaia · Franciacorta. Sito dimostrativo di Kalibro. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;
  const TEL = matchMedia('(max-width: 900px)').matches;   // si decide al caricamento
  gsap.defaults({ ease: 'expo.out' });

  /* ---------------- scorrimento morbido ---------------- */
  let lenis = null;
  if (!RIDOTTO && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.3 });
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const vaiA = (y, durata = 0.8) => new Promise((ok) => {
    if (Math.abs(scrollY - y) < 2) return ok();
    if (lenis) lenis.scrollTo(y, { duration: durata, easing: (x) => 1 - Math.pow(1 - x, 4), force: true, lock: true, onComplete: ok });
    else { scrollTo({ top: y, behavior: 'smooth' }); setTimeout(ok, durata * 1000); }
  });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2) { e.preventDefault(); vaiA(0, 1.4); return; }
    const t = $(id); if (!t) return; e.preventDefault();
    vaiA(t.getBoundingClientRect().top + scrollY, 1.4);
  }));

  /* ---------------- un gesto, un'animazione intera ----------------
     Un colpo leggero (rotella, dito, tastiera) verso il basso quando la sezione arriva: la pagina si porta sulla sezione,
     l'animazione parte e arriva sempre in fondo. Una sezione può avere più tappe: un gesto per tappa.
     La coda d'inerzia del trackpad non conta come un gesto nuovo. Verso l'alto si scorre sempre liberi. */
  const voci = []; let corre = false, finito = 0, uW = 0, uD = 0, tY = null, fermo = true;
  const dentro = (v) => { const r = v.el.getBoundingClientRect(); return r.top < innerHeight * 0.95 && r.top > -innerHeight * 0.3; };
  const parti = async (v) => {
    corre = true; lenis?.stop();
    if (Math.abs(v.el.getBoundingClientRect().top) > 3) await vaiA(v.el.getBoundingClientRect().top + scrollY, v.passo ? 0.5 : 0.7);
    const tl = v.crea(v.passo); v.passo++; v.tl = tl;
    tl.eventCallback('onComplete', () => { corre = false; finito = performance.now(); lenis?.start(); });
    tl.play(0);
  };
  const gesto = (e, giu, nuovo = true) => {
    if (fermo || root.classList.contains('menu-aperto')) return;
    if (corre) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation?.(); return; }
    if (!nuovo && performance.now() - finito < 900) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation?.(); return; }
    if (!giu) return;
    const v = voci.find((v) => v.passo < v.tappe && dentro(v));
    if (v) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation?.(); parti(v); }
  };
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now(), d = Math.abs(e.deltaY), nuovo = now - uW > 140 || d > uD * 1.4 + 6; uW = now; uD = d;
    gesto(e, e.deltaY > 0, nuovo);
  }, { passive: false, capture: true });
  addEventListener('touchstart', (e) => { tY = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true, capture: true });
  addEventListener('touchmove', (e) => { if (tY == null) return; const d = tY - e.touches[0].clientY; if (Math.abs(d) > 8) { gesto(e, d > 0); if (corre) tY = null; } }, { passive: false, capture: true });
  addEventListener('keydown', (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !(e.key === ' ' && e.target.closest?.('a,button'))) gesto(e, true);
  }, { capture: true });
  const momento = (el, crea, { unaVolta = false, azzera, tappe = 1 } = {}) => {
    const v = { el, crea, tappe, passo: 0, tl: null };
    voci.push(v);
    if (!unaVolta) new IntersectionObserver(([x]) => {
      if (!x.isIntersecting && v.passo && !corre) { v.tl?.kill(); v.tl = null; azzera?.(); v.passo = 0; }
    }).observe(el);
    return v;
  };

  /* ---------------- titoli parola per parola ---------------- */
  $$('.titolo').forEach((t) => {
    const fai = (nodo) => [...nodo.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const pezzi = n.textContent.split(/(\s+)/);
        const f = document.createDocumentFragment();
        pezzi.forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { f.append(p); return; } const w = document.createElement('span'); w.className = 'parola'; w.innerHTML = `<span>${p}</span>`; f.append(w); });
        n.replaceWith(f);
      } else if (n.nodeType === 1 && !n.classList.contains('parola')) fai(n);
    });
    fai(t);
  });
  const entraTitolo = (t, ritardo = 0) => gsap.fromTo($$('.parola > span', t), { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.06, delay: ritardo });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const t = e.target;
    if (t.matches('.titolo')) entraTitolo(t);
    else if (t.matches('.rivela')) gsap.fromTo(t, { clipPath: 'inset(100% 0 0 0 round 10px)' }, { clipPath: 'inset(0% 0 0 0 round 10px)', duration: 1.6, ease: 'expo.inOut' });
    t.dispatchEvent(new CustomEvent('arriva'));
  }), { rootMargin: '0px 0px -18% 0px' });

  /* ---------------- apertura ----------------
     Il nome è fatto di vigna: ogni lettera porta la stessa foto della finestra, allineata allo schermo.
     Al gesto le lettere diventano pietra e volano una dopo l'altra nel marchio della barra (stessa geometria: nessuno scambio),
     mentre dietro di loro la vigna si allarga, prima in una fascia larga quanto il nome, poi nella finestra. */
  const ap = $('#apertura'), pelle = $('#pelle'), celle = $$('.l', pelle), lettere = $$('i', pelle), marchio = $$('#marchio span');
  const foto = $('#ap-foto'), fin = $('#ap-finestra');
  let G = null, apFatta = false;
  if (!RIDOTTO) gsap.set(lettere, { yPercent: 108 });
  const misuraApertura = () => {
    if (apFatta) return;
    const A = ap.getBoundingClientRect();
    pelle.style.fontSize = '100px';
    const fs = 100 * (A.width * 0.94) / pelle.scrollWidth;
    pelle.style.fontSize = fs + 'px';
    const cx = document.createElement('canvas').getContext('2d');
    cx.font = `900 ${fs}px Archivo`; if ('fontStretch' in cx) cx.fontStretch = 'expanded';
    const cap = cx.measureText('S').actualBoundingBoxAscent || fs * 0.72;
    const base = $('.base', pelle).getBoundingClientRect().top - A.top + fs * 0.06;
    const k = Math.max(A.width / 1600, A.height / 900), iw = 1600 * k, ih = 900 * k;
    lettere.forEach((l) => {
      const y = gsap.getProperty(l, 'yPercent'); gsap.set(l, { yPercent: 0 });
      const r = l.getBoundingClientRect();
      l.style.backgroundSize = `${iw}px ${ih}px`;
      l.style.backgroundImage = `url(${foto.getAttribute('src')})`;
      l.style.backgroundPosition = `${(A.width - iw) / 2 - (r.left - A.left)}px ${(A.height - ih) / 2 - (r.top - A.top)}px`;
      gsap.set(l, { yPercent: y });
    });
    const P = pelle.getBoundingClientRect();
    G = { W: A.width, H: A.height, fs, base, cap, left: P.left - A.left, right: A.right - P.right };
    gsap.set(fin, { clipPath: `inset(${base - cap * 0.5}px ${G.right}px ${G.H - base + cap * 0.5}px ${G.left}px round 0px)`, autoAlpha: 0 });
  };
  addEventListener('resize', () => { if (!apFatta) misuraApertura(); });

  const entrataApertura = () => {
    const tl = gsap.timeline();
    tl.fromTo(lettere, { yPercent: 108 }, { yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.07 }, 0)
      .fromTo('.ap-sotto .riga > span', { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.09 }, 0.55)
      .fromTo('.ap-dx > *, #ap-dato, .barra nav, #scorri', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.06 }, 0.8);
    return tl;
  };

  const gestoApertura = () => {
    apFatta = true;
    const vw = G.W / 100, vh = G.H / 100;
    const F = TEL ? { t: 11 * vh, r: 5 * vw, b: 55 * vh, l: 5 * vw } : { t: 13 * vh, r: 3 * vw, b: 9 * vh, l: 37 * vw };
    const kk = parseFloat(getComputedStyle($('#marchio')).fontSize) / G.fs;
    const tl = gsap.timeline({ paused: true });
    // 1. la vigna esce dalle lettere: le lettere diventano pietra e dietro compare la fascia di vigna
    tl.set(fin, { autoAlpha: 1 }, 0)
      .to(lettere, { color: 'rgba(230,228,220,1)', duration: 0.5, ease: 'power2.out', stagger: 0.035 }, 0)
      .to(fin, { clipPath: `inset(${G.base - G.cap - 8}px ${G.right}px ${G.H - G.base - 8}px ${G.left}px round 0px)`, duration: 0.75, ease: 'expo.out' }, 0.05);
    // 2. ogni lettera vola nel marchio con la sua traiettoria
    celle.forEach((c, i) => {
      const bm = marchio[i].getBoundingClientRect(), ai = lettere[i].getBoundingClientRect(), a = c.getBoundingClientRect();
      gsap.set(c, { transformOrigin: `${ai.left - a.left}px ${ai.top - a.top}px` });
      const t0 = 0.28 + i * 0.038;
      tl.to(c, { x: bm.left - ai.left, duration: 1.6, ease: 'expo.inOut' }, t0)
        .to(c, { y: bm.top - ai.top, duration: 1.6, ease: 'expo.inOut' }, t0 + 0.06)
        .to(c, { scale: kk, duration: 1.6, ease: 'expo.inOut' }, t0);
    });
    const fine = 0.28 + 6 * 0.038 + 1.66;
    tl.set(marchio, { opacity: 1 }, fine).set(pelle, { visibility: 'hidden' }, fine);
    // 3. la fascia si apre nella finestra
    tl.to(fin, { clipPath: `inset(${F.t}px ${F.r}px ${F.b}px ${F.l}px round ${TEL ? 18 : 28}px)`, duration: 1.7, ease: 'expo.inOut' }, 0.55)
      .fromTo([foto, '#ap-film'], { scale: 1.12 }, { scale: 1, duration: 2.6, ease: 'expo.out' }, 0.55);
    // 4. testi
    tl.to('.ap-sotto .riga > span', { yPercent: 140, opacity: 0, duration: 0.8, ease: 'power3.in', stagger: 0.05 }, 0)
      .to('.ap-dx, #ap-dato, #scorri', { opacity: 0, y: 24, duration: 0.6, ease: 'power2.in' }, 0)
      .set('#ap-terra', { visibility: 'visible' }, 1.3)
      .fromTo($$('#ap-terra .parola > span'), { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.06 }, 1.35)
      .fromTo('#ap-terra p, #ap-terra .fatti li', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1, stagger: 0.07 }, 1.6);
    return tl;
  };

  /* ---------------- porta: caricamento e controllo dell'età ---------------- */
  const porta = $('#porta'), entra = $('#entra');
  const daCaricare = ['img/alba-prima.webp', 'img/brolo-2.webp', 'img/vendemmia-2.webp', 'img/bottiglia-brut.webp'];
  let caricati = 0, pronto = false;
  const avanzamento = { v: 0 };
  const segna = () => {
    const k = Math.min(1, caricati / daCaricare.length);
    gsap.to(avanzamento, { v: k, duration: 0.9, ease: 'power2.out', overwrite: true, onUpdate() {
      $('#porta-barra').style.transform = `scaleX(${avanzamento.v})`;
    }, onComplete() { if (avanzamento.v >= 0.999 && !pronto) { pronto = true; entra.disabled = false; entra.focus({ preventScroll: true }); } } });
  };
  daCaricare.forEach((src) => { const i = new Image(); i.onload = i.onerror = () => { caricati++; segna(); }; i.src = src; });
  document.fonts.ready.then(() => { misuraApertura(); });
  root.style.overflow = 'hidden';
  if (!RIDOTTO) gsap.fromTo('.porta-centro > *', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08, delay: 0.2 });

  entra.addEventListener('click', async () => {
    await document.fonts.ready; misuraApertura();
    root.style.overflow = ''; scrollTo(0, 0);
    $$('[inert]:not(#menu)').forEach((n) => n.removeAttribute('inert'));
    if (RIDOTTO) {
      porta.classList.add('via'); fermo = false; marchio.forEach((m) => (m.style.opacity = 1));
      return;
    }
    const tl = gsap.timeline();
    // l'orizzonte si apre: la porta si chiude sulla linea al centro e lascia vedere l'apertura
    tl.to('.porta-centro > *', { opacity: 0, y: -14, duration: 0.5, ease: 'power2.in', stagger: 0.04 })
      .fromTo(porta, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(50% 0% 50% 0%)', duration: 1.25, ease: 'expo.inOut', onComplete() { porta.classList.add('via'); } }, '>-0.1')
      .to('.porta-linea', { opacity: 0, duration: 0.4 }, '>-0.3')
      .add(entrataApertura(), '<-0.75')
      .add(() => { fermo = false; lenis?.start(); }, '>-1.6');
  });

  momento(ap, gestoApertura, { unaVolta: true });

  /* barra: si nasconde scendendo, torna salendo */
  let yP = 0;
  addEventListener('scroll', () => {
    const y = scrollY, barra = $('#barra');
    if (apFatta) { barra.classList.toggle('via', y > yP + 2 && y > innerHeight * 0.8); if (y < yP - 2) barra.classList.remove('via'); }
    barra.classList.toggle('piena', y > innerHeight * 0.6);
    yP = y;
  }, { passive: true });

  /* ---------------- dalla vigna al calice ----------------
     Quattro tappe. La prima entra da sola quando la sezione arriva; poi un gesto per tappa.
     A ogni tappa la finestra cambia forma (larga, alta, sottile, tonda) e la scena nuova sale dal basso sopra la vecchia. */
  const vigna = $('#vigna'), vFin = $('#v-finestra'), vScene = $$('.v-scena', vFin), vTappe = $$('.v-tappa'), vLinee = $$('.v-avanza i');
  $$('.v-t').forEach((t) => {
    const fai = (nodo) => [...nodo.childNodes].forEach((n) => {
      if (n.nodeType === 3) { const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { f.append(p); return; } const w = document.createElement('span'); w.className = 'parola'; w.innerHTML = `<span>${p}</span>`; f.append(w); }); n.replaceWith(f); }
      else if (n.nodeType === 1 && !n.classList.contains('parola')) fai(n);
    });
    fai(t);
  });
  const forme = () => {
    const W = innerWidth, H = vigna.clientHeight, vw = W / 100, vh = H / 100;
    if (TEL) {
      const cy = 32.5 * vh, s = Math.min(40 * vh, 86 * vw), alto = 45 * vh;
      return [
        { t: 10 * vh, r: 5 * vw, b: 45 * vh, l: 5 * vw, k: 18 },
        { t: 10 * vh, r: 25 * vw, b: 45 * vh, l: 25 * vw, k: 999 },
        { t: cy - 9 * vh, r: 5 * vw, b: H - cy - 9 * vh, l: 5 * vw, k: 10 },
        { t: cy - s / 2, r: (W - s) / 2, b: H - cy - s / 2, l: (W - s) / 2, k: s / 2 },
      ];
    }
    const cx = 68.5 * vw, s = Math.min(76 * vh, 50 * vw);
    return [
      { t: 13 * vh, r: 3 * vw, b: 13 * vh, l: 40 * vw, k: 24 },
      { t: 7 * vh, r: W - (cx + 13 * vw), b: 7 * vh, l: cx - 13 * vw, k: 999 },
      { t: 30 * vh, r: 3 * vw, b: 30 * vh, l: 40 * vw, k: 12 },
      { t: (H - s) / 2, r: W - (cx + s / 2), b: (H - s) / 2, l: cx - s / 2, k: s / 2 },
    ];
  };
  const ins = (f) => `inset(${f.t}px ${f.r}px ${f.b}px ${f.l}px round ${f.k}px)`;
  let vPasso = 0;
  const vAzzera = () => {
    const F = forme(); vPasso = 0;
    gsap.set(vFin, { clipPath: ins(F[0]) });
    vScene.forEach((s, i) => gsap.set(s, { clipPath: i ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 0% 0%)', scale: 1, filter: 'brightness(1)' }));
    vTappe.forEach((t, i) => { gsap.set($$('.parola > span', t), { yPercent: i ? 115 : 0 }); gsap.set($('p', t), { opacity: i ? 0 : 1, y: 0 }); });
    vLinee.forEach((l, i) => gsap.set(l, { '--k': i ? 0 : 1 }));
    gsap.set('#v-scorri', { opacity: 1 });
  };
  addEventListener('resize', () => { if (!corre) gsap.set(vFin, { clipPath: ins(forme()[vPasso]) }); });
  // stato di partenza nascosto: la prima tappa entra con il primo gesto, appena la sezione si affaccia
  function nascondiVigna() {
    gsap.set(vFin, { clipPath: TEL ? `inset(32% 5vw 68% 5vw round 18px)` : `inset(50% 3vw 50% 40vw round 24px)` });
    gsap.set($$('.parola > span', vTappe[0]), { yPercent: 115 }); gsap.set($('p', vTappe[0]), { opacity: 0 }); gsap.set(vLinee[0], { '--k': 0 }); gsap.set('#v-scorri', { opacity: 0 });
  }
  if (RIDOTTO) vAzzera();
  else {
    vAzzera(); nascondiVigna();
  }
  momento(vigna, (i) => {
    const F = forme(), tl = gsap.timeline({ paused: true });
    if (i === 0) {
      // la prima tappa: la finestra si apre da una linea, la vigna si posa, il titolo sale
      vPasso = 0;
      return tl.to(vFin, { clipPath: ins(F[0]), duration: 1.6, ease: 'expo.inOut' }, 0)
        .fromTo(vScene[0], { scale: 1.25 }, { scale: 1, duration: 2.4 }, 0.1)
        .to($$('.parola > span', vTappe[0]), { yPercent: 0, duration: 1.2, stagger: 0.06 }, 0.5)
        .to($('p', vTappe[0]), { opacity: 1, duration: 1 }, 0.9)
        .to(vLinee[0], { '--k': 1, duration: 1.2, ease: 'expo.inOut' }, 0.6)
        .to('#v-scorri', { opacity: 1, duration: 0.8 }, 1.4);
    }
    const n = i, p = i - 1;
    vPasso = n;
    tl.to(vFin, { clipPath: ins(F[n]), duration: 1.5, ease: 'expo.inOut' }, 0)
      .fromTo(vScene[n], { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.3 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.5, ease: 'expo.inOut' }, 0.05)
      .to(vScene[p], { scale: 1.12, filter: 'brightness(0.45)', duration: 1.5, ease: 'expo.inOut' }, 0)
      .to($$('.parola > span', vTappe[p]), { yPercent: -115, duration: 0.6, ease: 'power3.in', stagger: 0.03 }, 0)
      .to($('p', vTappe[p]), { opacity: 0, y: -12, duration: 0.5, ease: 'power2.in' }, 0)
      .fromTo($$('.parola > span', vTappe[n]), { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.06 }, 0.6)
      .fromTo($('p', vTappe[n]), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, 0.9)
      .to(vLinee[n], { '--k': 1, duration: 1.2, ease: 'expo.inOut' }, 0.3);
    if (n === 3) tl.to('#v-scorri', { opacity: 0, duration: 0.5 }, 0.3);
    return tl;
  }, { tappe: 4, azzera: () => { vAzzera(); if (!RIDOTTO) nascondiVigna(); } });

  /* ---------------- il tempo ---------------- */
  const tempo = $('#tempo');
  if (!RIDOTTO) {
    gsap.set('#tempo-finestra', { clipPath: 'inset(50% 0% 50% 0% round 999px)' });
    gsap.set('.altri li, .tempo-dx p', { opacity: 0, y: 16 });
  } else $('#conta-mesi').textContent = 24;
  io.observe(tempo);
  tempo.addEventListener('arriva', () => {
    if (RIDOTTO) return;
    const n = { v: 0 };
    gsap.timeline()
      .to('#tempo-finestra', { clipPath: 'inset(0% 0% 0% 0% round 999px)', duration: 1.8, ease: 'expo.inOut' }, 0)
      .fromTo('#tempo-finestra img', { scale: 1.3 }, { scale: 1, duration: 2.6 }, 0)
      .to(n, { v: 24, duration: 2.2, ease: 'power3.out', onUpdate() { $('#conta-mesi').textContent = Math.round(n.v); } }, 0.3)
      .to('.altri li', { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 1.4)
      .to('.tempo-dx p', { opacity: 1, y: 0, duration: 1.1, stagger: 0.12 }, 0.9);
  });

  /* ---------------- i vini ---------------- */
  const VINI = [
    { frase: 'Il vino delle sere buone: fresco, dritto, con un fondo di crosta di pane.', uve: 'Chardonnay e Pinot Nero', mesi: '24 mesi', tavola: 'aperitivo, fritti, risotti', prezzo: '24 € la bottiglia' },
    { frase: 'Bollicine più morbide, setose come il nome che porta.', uve: 'Chardonnay', mesi: '36 mesi', tavola: 'pesce di lago, formaggi freschi', prezzo: '29 € la bottiglia' },
    { frase: 'Il Pinot Nero in rosa: piccoli frutti rossi e una punta di sale.', uve: 'Pinot Nero', mesi: '36 mesi', tavola: 'salumi, tartare, pizza', prezzo: '31 € la bottiglia' },
    { frase: 'Dalla vigna più calda del brolo, solo nelle annate migliori. Si aspetta, e ripaga.', uve: 'Chardonnay e Pinot Nero di una sola annata', mesi: '72 mesi', tavola: 'piatti importanti, fine cena', prezzo: '58 € la bottiglia' },
  ];
  const bottiglie = $$('.bottiglia'), nomi = $$('.vino-nome');
  let vAtt = 0;
  const scheda = (i, anima) => {
    const v = VINI[i];
    const metti = () => { $('#vs-frase').textContent = v.frase; $('#vs-uve').textContent = v.uve; $('#vs-mesi').textContent = v.mesi; $('#vs-tavola').textContent = v.tavola; $('#vs-prezzo').textContent = v.prezzo; };
    if (!anima || RIDOTTO) return metti();
    gsap.timeline().to('.vini-scheda > *', { opacity: 0, y: -10, duration: 0.25, ease: 'power2.in', stagger: 0.03 }).add(metti)
      .to('.vini-scheda > *', { opacity: 1, y: 0, duration: 0.7, stagger: 0.05 });
  };
  scheda(0, false);
  const scegliVino = (i) => {
    if (i === vAtt) return;
    nomi.forEach((n, k) => n.setAttribute('aria-pressed', String(k === i)));
    const prima = bottiglie[vAtt], dopo = bottiglie[i];
    bottiglie.forEach((b, k) => { if (k !== i && k !== vAtt) { b.classList.remove('su'); gsap.set(b, { zIndex: 0, clipPath: 'inset(100% 0 0 0)' }); } });
    gsap.set(prima, { zIndex: 1 }); gsap.set(dopo, { zIndex: 2 });
    if (RIDOTTO) { gsap.set(dopo, { clipPath: 'inset(0% 0 0 0)', scale: 1 }); }
    else gsap.timeline()
      .fromTo(dopo, { clipPath: 'inset(100% 0 0 0)', scale: 1.12 }, { clipPath: 'inset(0% 0 0 0)', scale: 1, duration: 1.1, ease: 'expo.inOut' })
      .to(prima, { scale: 0.96, duration: 1.1, ease: 'expo.inOut' }, 0)
      .add(() => { prima.classList.remove('su'); gsap.set(prima, { clipPath: 'inset(100% 0 0 0)', scale: 1 }); });
    dopo.classList.add('su');
    vAtt = i; scheda(i, true);
  };
  nomi.forEach((n) => { n.addEventListener('click', () => scegliVino(+n.dataset.v)); n.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && scegliVino(+n.dataset.v)); });
  bottiglie.forEach((b, k) => k && gsap.set(b, { clipPath: 'inset(100% 0 0 0)' }));

  /* ---------------- visite: la foto nuova entra da destra come una tenda ---------------- */
  const esp = $$('.esp'), espFoto = $$('.esp-foto');
  let eAtt = 0;
  const scegliEsp = (i) => {
    if (i === eAtt) return;
    esp.forEach((e, k) => e.classList.toggle('attiva', k === i));
    const prima = espFoto[eAtt], dopo = espFoto[i];
    espFoto.forEach((f, k) => gsap.set(f, { zIndex: k === i ? 2 : k === eAtt ? 1 : 0 }));
    gsap.killTweensOf([prima, dopo]);
    if (RIDOTTO) { gsap.set(dopo, { clipPath: 'inset(0 0 0 0%)' }); gsap.set(prima, { clipPath: 'inset(0 0 0 100%)' }); }
    else gsap.timeline()
      .fromTo(dopo, { clipPath: 'inset(0 0 0 100%)', scale: 1.15, xPercent: 6 }, { clipPath: 'inset(0 0 0 0%)', scale: 1, xPercent: 0, duration: 1.2, ease: 'expo.inOut' })
      .to(prima, { xPercent: -8, scale: 1.04, filter: 'brightness(.6)', duration: 1.2, ease: 'expo.inOut' }, 0)
      .add(() => gsap.set(prima, { clipPath: 'inset(0 0 0 100%)', xPercent: 0, scale: 1, filter: 'brightness(1)' }));
    eAtt = i;
  };
  esp.forEach((e, i) => {
    e.addEventListener('mouseenter', () => scegliEsp(i)); e.addEventListener('focus', () => scegliEsp(i)); e.addEventListener('click', () => scegliEsp(i));
  });

  /* ---------------- prenota ---------------- */
  const modulo = $('#modulo');
  const oggi = new Date(); oggi.setDate(oggi.getDate() + 2);
  modulo.giorno.min = oggi.toISOString().slice(0, 10);
  modulo.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    $$('input[required]', modulo).forEach((c) => { const v = c.checkValidity(); c.setAttribute('aria-invalid', String(!v)); if (!v && ok) { c.focus(); ok = false; } });
    $('#stato').textContent = ok ? 'Questo è un sito dimostrativo di Kalibro: la richiesta non è stata inviata a nessuno.' : 'Controlla i campi segnati: servono giorno, nome ed email.';
  });

  /* ---------------- rivelazioni ---------------- */
  $$('.titolo').forEach((t) => { if (!t.closest('#ap-terra')) { if (RIDOTTO) return; gsap.set($$('.parola > span', t), { yPercent: 115 }); io.observe(t); } });
  $$('.prenota-foto, .vini-palco, .esp-palco').forEach((f) => { f.classList.add('rivela'); if (!RIDOTTO) { gsap.set(f, { clipPath: 'inset(100% 0 0 0 round 10px)' }); io.observe(f); } });
  if (!RIDOTTO) gsap.set($$('#ap-terra .parola > span'), { yPercent: 115 });
  if (!RIDOTTO) {
    const fila = (sel, figli, da) => $$(sel).forEach((g) => { gsap.set($$(figli, g), da); io.observe(g); g.addEventListener('arriva', () => gsap.to($$(figli, g), { opacity: 1, y: 0, yPercent: 0, duration: 1.2, stagger: 0.08 })); });
    fila('.dove-righe', ':scope > div', { opacity: 0, y: 30 });
    fila('.piede-nome', 'span', { yPercent: 105 });
    fila('.modulo', ':scope > *', { opacity: 0, y: 18 });
    fila('.vini-scheda', ':scope > *', { opacity: 0, y: 18 });
    fila('.vini-lista', 'li', { opacity: 0, y: 30 });
    fila('.esperienze', '.esp', { opacity: 0, y: 30 });
  }

  /* ---------------- cursore e bottoni magnetici ---------------- */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !RIDOTTO) {
    const c = $('#cursore'); const pos = { x: -100, y: -100 }; const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', (e) => { pos.x = e.clientX; pos.y = e.clientY; xTo(pos.x); yTo(pos.y); c.style.opacity = 1; }, { passive: true });
    document.addEventListener('pointerleave', () => (c.style.opacity = 0));
    document.addEventListener('pointerover', (e) => c.classList.toggle('grande', !!e.target.closest('a, button, .esp, .vino-nome, select, input')));
    $$('.magnete').forEach((b) => {
      const qx = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3' }), qy = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.25); qy((e.clientY - r.top - r.height / 2) * 0.35); });
      b.addEventListener('pointerleave', () => { qx(0); qy(0); });
    });
  }

  /* ---------------- film ----------------
     I loop partono quando si vedono e si fermano fuori schermo. Compaiono sopra la loro foto solo quando scorrono davvero.
     La sboccatura si gioca una volta sola, quando la finestra a bottiglia si apre. Con "riduci movimento" restano le foto. */
  const FILM = $$('video.film');
  const carica = (v) => { if (!v.src) { v.src = v.dataset.src; v.load(); } };
  const mostra = (v) => v.addEventListener('playing', () => v.classList.add('va'), { once: true });
  if (RIDOTTO) $('#tempo-film').remove();
  else {
    FILM.forEach(mostra);
    const vio = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target; if (v.id === 'tempo-film') return;
      if (e.isIntersecting) { carica(v); v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: '200px' });
    FILM.forEach((v) => vio.observe(v));
    carica($('#tempo-film'));
    tempo.addEventListener('arriva', () => { const v = $('#tempo-film'); v.currentTime = 0; setTimeout(() => v.play().catch(() => {}), 900); });
  }

  /* il nome nel piede occupa tutta la larghezza */
  const piede = $('.piede-nome');
  const misuraPiede = () => { const P = piede.parentElement, cs = getComputedStyle(P), libero = P.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); piede.style.fontSize = '100px'; piede.style.fontSize = (100 * libero * 0.99 / piede.scrollWidth) + 'px'; };
  document.fonts.ready.then(misuraPiede); addEventListener('resize', misuraPiede);

  /* ---------------- menu del telefono ---------------- */
  const menu = $('#menu'), mBtn = $('#menu-btn');
  let mAperto = false;
  const apriMenu = (si) => {
    if (si === mAperto) return; mAperto = si;
    mBtn.setAttribute('aria-expanded', String(si)); mBtn.setAttribute('aria-label', si ? 'Chiudi il menu' : 'Apri il menu');
    root.classList.toggle('menu-aperto', si);
    if (si) { lenis?.stop(); menu.removeAttribute('inert'); menu.classList.add('aperto'); $('#main').setAttribute('inert', ''); }
    else { lenis?.start(); menu.setAttribute('inert', ''); $('#main').removeAttribute('inert'); }
    const voci = $$('nav a span, .menu-piede > *', menu);
    gsap.killTweensOf([menu, ...voci]);
    if (RIDOTTO) { gsap.set(menu, { clipPath: si ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)' }); if (!si) menu.classList.remove('aperto'); }
    else if (si) {
      gsap.timeline().to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.inOut' })
        .fromTo($$('nav a span', menu), { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.05 }, 0.3)
        .fromTo($$('.menu-piede > *', menu), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06 }, 0.5);
    } else gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.55, ease: 'expo.in', onComplete: () => menu.classList.remove('aperto') });
    (si ? $('nav a', menu) : mBtn).focus({ preventScroll: true });
  };
  mBtn.addEventListener('click', () => apriMenu(!mAperto));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && mAperto) apriMenu(false); });
  $$('a', menu).forEach((a) => a.addEventListener('click', () => apriMenu(false), { capture: true }));

  /* scorciatoia per le prove: ?entra salta il controllo dell'età */
  if (/[?&]entra/.test(location.search)) { const t = setInterval(() => { if (!entra.disabled) { clearInterval(t); entra.click(); } }, 100); }
})();
