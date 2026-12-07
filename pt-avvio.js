// Transizione tra le pagine, primo pezzo: gira nello <head>, prima che la pagina si veda.
// Se si arriva da un'altra pagina del sito mette subito la tendina chiusa, con il nome della pagina (o il titolo del servizio
// dov'era), così il passaggio continua senza buchi durante il caricamento. Il resto è in src/transizione.js:
// la struttura della tendina è la stessa di tenda() lì.
(function () {
  // Il righello di caricamento. Tre pezzi (linea arancione, le sue tacche, l'ago) mossi solo con transform animati dal browser: girano
  // sulla scheda grafica anche quando la pagina è occupata a caricare.
  // 07/12 (Daniele: "nelle transizioni tra una pagina e l'altra il caricamento non scorre fluido"): prima la linea frenava alla fine della
  // pagina vecchia e ripartiva più volte nella nuova. Ora c'è una corsa sola che comincia al clic, dipende solo dal tempo passato e quindi
  // continua identica nella pagina nuova. Quando tutto è pronto prosegue fino in fondo partendo dalla velocità che ha in quel momento.
  window.__ptBarra = function (bar, inizio) {
    var parts = bar ? [bar.querySelector('.pt-carica'), bar.querySelector('.pt-carica > i'), bar.querySelector('.pt-ago')] : [], anims = [];
    if (!bar || !parts[0] || !parts[0].animate) return { fine: function (cb) { cb(); } };
    var META = 0.94, TAU = 1500, p = function (t) { return META * (1 - Math.exp(-Math.max(0, t) / TAU)); };
    var tf = function (i, x) { return 'translate3d(' + ((i === 1 ? 1 - x : x - 1) * 100).toFixed(3) + '%,0,0)'; };
    var muovi = function (f, ms, n) {
      var v = []; for (var k = 0; k <= n; k++) v.push(f(k / n));
      var nuove = parts.map(function (el, i) { el.style.transform = tf(i, v[n]); return el.animate(v.map(function (x) { return { transform: tf(i, x) }; }), { duration: ms, easing: 'linear' }); });
      anims.forEach(function (a) { a.cancel(); }); anims = nuove;
    };
    var t0 = Math.max(0, Date.now() - inizio), attesa = Math.max(0, inizio - Date.now()), p0 = performance.now(), DURA = 9000;
    muovi(function (u) { return p(t0 - attesa + u * DURA); }, DURA, 120);
    return {
      fine: function (cb) {
        var t = t0 - attesa + performance.now() - p0, a = p(t), ms = 520, v = (META - a) / TAU * ms;   // da dove si trova, con la velocità che ha
        muovi(function (u) { var q = u * u, w = q * u; return (2 * w - 3 * q + 1) * a + (w - 2 * q + u) * v + (3 * q - 2 * w); }, ms, 26);
        setTimeout(cb, ms);
      },
    };
  };
  // 07/12 (Daniele): chi arriva da un link diretto a una pagina interna trova la porta d'ingresso, come nella home. Qui si copre la pagina
  // prima che si veda; la porta la disegna src/porta.js. Se lo script non parte, la copertura se ne va da sola.
  var portaSeServe = function () {
    if (/\/(index\.html)?$/.test(location.pathname)) return;   // la home ha già la sua
    var h = document.documentElement, L = document.createElement('div');
    L.className = 'loader'; L.id = 'loader'; L.setAttribute('aria-hidden', 'true');
    L.style.cssText = 'position:fixed;inset:0;z-index:100;background:#050505';
    h.classList.add('porta-attesa'); h.appendChild(L);
    setTimeout(function () { if (h.classList.contains('porta-attesa')) { h.classList.remove('porta-attesa'); L.remove(); } }, 9000);
  };
  try {
    var raw = sessionStorage.getItem('kalibro-pt');
    if (!raw) { if (!sessionStorage.getItem('kalibro-entrato')) portaSeServe(); return; }
    var html = document.documentElement, el = null, d = {};
    if (raw.charAt(0) === '{') d = JSON.parse(raw);
    var fresh = raw === '1' || (d.path === location.pathname && Date.now() - d.t < 8000);
    if (!fresh) { if (!sessionStorage.getItem('kalibro-entrato')) portaSeServe(); return; }
    sessionStorage.setItem('kalibro-entrato', '1');   // sta già navigando: ricaricando non serve la porta
    html.classList.add('pt-in', 'pt-coperta');   // finché la pagina carica il 3D non disegna: la scheda grafica serve alla tendina
    var pt = document.createElement('div');
    pt.className = 'pt';
    pt.setAttribute('aria-hidden', 'true');
    pt.setAttribute('data-state', 'held');
    pt.setAttribute('data-dir', d.dir === 'down' ? 'down' : 'up');
    var sotto = d.modo === 'sotto';   // da un servizio all'altro: solo il nero che sfuma, il titolo resta in alto
    pt.setAttribute('data-modo', sotto ? 'sotto' : 'tenda');
    var nome = sotto ? '' : d.label || d.text;   // verso un servizio il nome è quello in volo: qui resta il suo posto, con il righello
    pt.innerHTML = '<div class="pt-tela"><i class="pt-filo"></i><i class="pt-nero"></i></div>' + (nome
      ? '<div class="pt-dove' + (d.text ? ' pt-dove--vola' : '') + '"><span><b class="pt-t"></b></span><i class="pt-righello"><i class="pt-carica"><i></i></i><i class="pt-ago"></i></i></div>' : '');
    if (nome) { var tt = pt.querySelector('.pt-t'); tt.textContent = nome; if (d.text) tt.style.fontSize = d.fs + 'px'; }
    html.appendChild(pt);
    // l'arrivo in fondo lo decide src/transizione.js, quando la pagina è pronta a farsi vedere e lo sfondo 3D è già acceso
    window.__ptCarica = window.__ptBarra(pt.querySelector('.pt-righello'), d.c || Date.now());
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
