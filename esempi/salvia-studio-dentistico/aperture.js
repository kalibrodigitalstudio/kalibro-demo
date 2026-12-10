/* Salvia · apertura: lo studio dietro una finestra; un gesto (rotella, dito o tastiera) la apre a tutto schermo. */
addEventListener('DOMContentLoaded', () => {
  const H = 'studio';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const hero = $('.hero'), top = $('.top');
  const lenis = window.__lenis || null, G = window.gsap;
  const setTone = (t) => { hero.dataset.tone = t; if (scrollY < innerHeight * .5) top.dataset.tone = t; };
  setTone('light');

  /* un gesto fa partire un'animazione intera: rotella, dito o tastiera; la pagina resta ferma finché non finisce */
  function gesture(onDown, onUp) {
    addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) < 2) return; (e.deltaY > 0 ? onDown : onUp)?.(e); }, { passive: true });
    let ty = null; addEventListener('touchstart', (e) => (ty = e.touches[0].clientY), { passive: true });
    addEventListener('touchmove', (e) => { if (ty == null) return; const d = ty - e.touches[0].clientY; if (Math.abs(d) > 10) { (d > 0 ? onDown : onUp)?.(e); ty = null; } }, { passive: true });
    addEventListener('keydown', (e) => { const d = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (d && !e.target.closest('input, textarea, select')) (d > 0 ? onDown : onUp)?.(e); });
  }
  const lock = () => lenis && lenis.stop();
  const unlock = (ms = 450) => setTimeout(() => lenis && lenis.start(), ms);   // assorbe la coda d'inerzia del trackpad

  /* ---------- STUDIO: un gesto e si entra nello studio ---------- */
  if (H === 'studio') {
    const st = $('.hv-stage'), full = $('.hv-full'), inn = $('.hero-in');
    let open = false, busy = false, tl = null;
    const inset = () => { const h = hero.getBoundingClientRect(), r = st.getBoundingClientRect(); return `inset(${(r.top - h.top).toFixed(1)}px ${(h.right - r.right).toFixed(1)}px ${Math.max(0, h.bottom - r.bottom).toFixed(1)}px ${(r.left - h.left).toFixed(1)}px round 26px 26px 0 0)`; };
    const build = () => { tl?.kill(); tl = G.timeline({ paused: true })
      .add(() => full.classList.add('on'), 0).fromTo(full, { clipPath: inset() }, { clipPath: 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)', duration: 1.5, ease: 'expo.inOut' }, 0)
      .fromTo($('img', full), { scale: 1.16 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, .1)
      .to(inn, { opacity: 0, y: -40, duration: .7, ease: 'power2.in' }, 0)
      .to($('i', full), { opacity: 1, duration: .8 }, .7)
      .to($('p', full), { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out' }, 1.05); };
    if (G && !reduced && lenis) {
      build(); addEventListener('resize', () => { if (!open && !busy) build(); });
      gesture(() => { if (open || busy || scrollY > innerHeight * .25) return; busy = true; lock(); lenis.scrollTo(0, { immediate: true, force: true });
          tl.play(0).eventCallback('onComplete', () => { open = true; busy = false; unlock(); }); },
        () => { if (!open || busy || scrollY > 4) return; busy = true; lock(); setTone('light');
          tl.reverse().eventCallback('onReverseComplete', () => { open = false; busy = false; full.className = 'hv-full'; unlock(250); }); });
    }
  }
});
