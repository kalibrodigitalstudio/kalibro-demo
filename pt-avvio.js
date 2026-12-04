// Transizione tra le pagine, primo pezzo: gira nello <head>, prima che la pagina si veda.
// Se si arriva da un'altra pagina del sito mette subito la tendina chiusa, con il nome della pagina (o il titolo del servizio
// dov'era), così il passaggio continua senza buchi durante il caricamento. Il resto è in src/transizione.js:
// la struttura della tendina è la stessa di tenda() lì.
(function () {
  // 02/12: il righello di caricamento. Tre pezzi (linea arancione, le sue tacche, l'ago) mossi solo con transform
  // animati dal browser: girano sulla scheda grafica anche quando la pagina è occupata a caricare, quindi niente scatti.
  // go(p, ms, curva) porta la linea al punto p (da 0 a 1) partendo da dove si trova in quel momento.
  window.__ptBarra = function (bar, p0) {
    var parts = bar ? [bar.querySelector('.pt-carica'), bar.querySelector('.pt-carica > i'), bar.querySelector('.pt-ago')] : [];
    var tf = function (i, p) { return 'translate3d(' + ((i === 1 ? 1 - p : p - 1) * 100).toFixed(3) + '%,0,0)'; };
    var anims = [], cur = p0 || 0;
    var read = function () {
      if (!anims.length || !bar.offsetWidth) return cur;
      var m = getComputedStyle(parts[0]).transform, v = m && m !== 'none' ? m.split(',') : null, x = v ? parseFloat(v[m.indexOf('3d') > 0 ? 12 : 4]) : -bar.offsetWidth;
      return Math.max(0, Math.min(1, 1 + x / bar.offsetWidth));
    };
    parts.forEach(function (el, i) { el.style.transform = tf(i, cur); });
    return {
      // con slow e slowMs, arrivata a p la linea continua da sola, piano, fino a slow: è un'unica animazione,
      // così non deve aspettare il codice della pagina (occupato a caricare) per ripartire e l'ago non si ferma mai
      go: function (p, ms, ease, slow, slowMs) {
        if (!bar || !parts[0].animate) return Promise.resolve();
        var c = read(), end = slow > p ? slow : p, tot = ms + (slow > p ? slowMs : 0);
        anims.forEach(function (a) { a.cancel(); });
        cur = end;
        anims = parts.map(function (el, i) {
          el.style.transform = tf(i, end);
          var k = [{ transform: tf(i, c), offset: 0, easing: ease || 'cubic-bezier(.22,1,.36,1)' }, { transform: tf(i, p), offset: ms / tot }];
          if (slow > p) { k[1].easing = 'cubic-bezier(.2,.5,.4,1)'; k.push({ transform: tf(i, slow), offset: 1 }); }
          return el.animate(k, { duration: tot, easing: 'linear' });
        });
        var done = new Promise(function (r) { setTimeout(r, ms); });
        return done;
      },
    };
  };
  try {
    var raw = sessionStorage.getItem('kalibro-pt');
    if (!raw) return;
    var html = document.documentElement, el = null, d = {};
    if (raw.charAt(0) === '{') d = JSON.parse(raw);
    var fresh = raw === '1' || (d.path === location.pathname && Date.now() - d.t < 8000);
    if (!fresh) return;
    html.classList.add('pt-in', 'pt-coperta');   // finché la pagina carica il 3D non disegna: la scheda grafica serve alla tendina
    var pt = document.createElement('div');
    pt.className = 'pt';
    pt.setAttribute('aria-hidden', 'true');
    pt.setAttribute('data-state', 'held');
    pt.setAttribute('data-dir', d.dir === 'down' ? 'down' : 'up');
    var sotto = d.modo === 'sotto';   // da un servizio all'altro: solo il nero che sfuma, il titolo resta in alto
    pt.setAttribute('data-modo', sotto ? 'sotto' : 'tenda');
    var nome = sotto ? '' : d.label || d.text;   // verso un servizio il nome è quello in volo: qui resta il suo posto, con il numero e il righello
    pt.innerHTML = '<div class="pt-tela"><i class="pt-filo"></i><i class="pt-nero"></i></div>' + (nome
      ? '<div class="pt-dove' + (d.text ? ' pt-dove--vola' : '') + '"><span><b class="pt-n">0' + ((d.n || 0) + 1) + ' — 04</b></span><span><b class="pt-t"></b></span><i class="pt-righello"><i class="pt-carica"><i></i></i><i class="pt-ago"></i></i></div>' : '');
    if (nome) { var tt = pt.querySelector('.pt-t'); tt.textContent = nome; if (d.text) tt.style.fontSize = d.fs + 'px'; }
    html.appendChild(pt);
    // 02/12 (Fede): il righello si riempie con il caricamento vero. Tappe: pagina arrivata, HTML letto, caratteri pronti,
    // tutto scaricato; l'ultima la mette src/transizione.js quando la pagina è pronta a farsi vedere (anche il 3D della home).
    // La linea corre verso la tappa raggiunta e tra una tappa e l'altra avanza piano, così non sembra mai ferma.
    var barra = window.__ptBarra(pt.querySelector('.pt-righello'), Math.min(0.2, d.p || 0)), goal = 0, finito = false;
    // a ogni tappa la linea corre fin lì, poi continua ad avanzare piano verso la prossima, così non sembra mai ferma
    var tappa = function (x) {
      if (finito || x <= goal) return;
      goal = x;
      // 04/12 notte (Daniele: "la transizione del calibro che si carica non è fluida"): la corsa a ogni tappa parte dolce
      // (prima partiva di scatto e poi frenava: a ogni tappa si vedeva uno strappo), dura un po' di più e prosegue piano
      barra.go(x, 900, 'cubic-bezier(.4,.08,.3,1)', Math.min(x + 0.14, 0.95), 9000);
    };
    tappa(0.28);
    document.addEventListener('DOMContentLoaded', function () { tappa(0.5); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { tappa(0.62); });
    addEventListener('load', function () { tappa(0.8); });
    window.__ptCarica = { tappa: tappa, fine: function (cb) { finito = true; barra.go(1, 420, 'cubic-bezier(.4,.08,.3,1)').then(cb); } };
    // se lo script della pagina non parte, la tendina si apre comunque da sola
    setTimeout(function () {
      if (!html.classList.contains('pt-in')) return;
      html.classList.remove('pt-in', 'pt-titolo', 'pt-coperta');
      pt.setAttribute('data-state', 'leave');
      if (el) el.remove();
    }, 4500);
    if (!d.text) return;
    el = document.createElement('div');
    el.className = 'pt-nome';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = d.text;
    el.style.left = d.left + 'px';
    el.style.top = d.top + 'px';
    el.style.fontSize = d.fs + 'px';
    html.classList.add('pt-titolo');
    html.appendChild(el);
  } catch (e) { /* senza memoria di sessione le pagine si aprono normalmente */ }
})();
