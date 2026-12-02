// Transizione tra le pagine, primo pezzo: gira nello <head>, prima che la pagina si veda.
// Se si arriva da un'altra pagina del sito mette subito la tendina chiusa, con il nome della pagina (o il titolo del servizio
// dov'era), così il passaggio continua senza buchi durante il caricamento. Il resto è in src/transizione.js:
// la struttura della tendina è la stessa di tenda() lì.
(function () {
  try {
    var raw = sessionStorage.getItem('kalibro-pt');
    if (!raw) return;
    var html = document.documentElement, el = null, d = {};
    if (raw.charAt(0) === '{') d = JSON.parse(raw);
    var fresh = raw === '1' || (d.path === location.pathname && Date.now() - d.t < 8000);
    if (!fresh) return;
    html.classList.add('pt-in');
    var pt = document.createElement('div');
    pt.className = 'pt';
    pt.setAttribute('aria-hidden', 'true');
    pt.setAttribute('data-state', 'held');
    pt.setAttribute('data-dir', d.dir === 'down' ? 'down' : 'up');
    var sotto = d.modo === 'sotto';   // da un servizio all'altro: solo il nero che sfuma, il titolo resta in alto
    pt.setAttribute('data-modo', sotto ? 'sotto' : 'tenda');
    var nome = sotto ? '' : d.label || d.text;   // verso un servizio il nome è quello in volo: qui resta il suo posto, con il numero e il righello
    pt.innerHTML = '<div class="pt-tela"><i class="pt-filo"></i><i class="pt-nero"></i></div>' + (nome
      ? '<div class="pt-dove' + (d.text ? ' pt-dove--vola' : '') + '"><span><b class="pt-n">0' + ((d.n || 0) + 1) + ' — 04</b></span><span><b class="pt-t"></b></span><i class="pt-righello"><i class="pt-carica"></i></i></div>' : '');
    if (nome) { var tt = pt.querySelector('.pt-t'); tt.textContent = nome; if (d.text) tt.style.fontSize = d.fs + 'px'; }
    html.appendChild(pt);
    // 02/12 (Fede): il righello si riempie con il caricamento vero. Tappe: pagina arrivata, HTML letto, caratteri pronti,
    // tutto scaricato; l'ultima la mette src/transizione.js quando la pagina è pronta a farsi vedere (anche il 3D della home).
    // La linea corre verso la tappa raggiunta e tra una tappa e l'altra avanza piano, così non sembra mai ferma.
    var bar = pt.querySelector('.pt-righello'), v = Math.min(0.2, d.p || 0), goal = 0.28, end = null, last = 0;
    var tappa = function (x) { if (x > goal) goal = x; };
    var step = function (now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      if (!end && goal < 0.9) goal += dt * 0.025;
      v += (goal - v) * (1 - Math.exp(-dt * (end ? 16 : 7)));
      if (end && v > 0.985) v = 1;
      if (bar) bar.style.setProperty('--p', v.toFixed(4));
      if (end && v === 1) { var cb = end; end = null; cb(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    document.addEventListener('DOMContentLoaded', function () { tappa(0.5); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { tappa(0.62); });
    addEventListener('load', function () { tappa(0.8); });
    window.__ptCarica = { tappa: tappa, fine: function (cb) { goal = 1; end = cb; } };
    // se lo script della pagina non parte, la tendina si apre comunque da sola
    setTimeout(function () {
      if (!html.classList.contains('pt-in')) return;
      html.classList.remove('pt-in', 'pt-titolo');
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
