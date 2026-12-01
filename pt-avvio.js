// Transizione tra le pagine, primo pezzo: gira nello <head>, prima che la pagina si veda.
// Se si arriva da un'altra pagina del sito tiene lo schermo coperto e ridisegna il titolo dov'era,
// così non sparisce mai durante il caricamento. Il resto è in src/transizione.js.
(function () {
  try {
    var raw = sessionStorage.getItem('kalibro-pt');
    if (!raw) return;
    var html = document.documentElement, el = null;
    html.classList.add('pt-in');
    // se lo script della pagina non parte, la copertura si toglie comunque da sola
    setTimeout(function () {
      if (!html.classList.contains('pt-in')) return;
      html.classList.remove('pt-in', 'pt-titolo');
      if (el) el.remove();
    }, 4000);
    if (raw.charAt(0) !== '{') return;
    var d = JSON.parse(raw);
    if (d.path !== location.pathname || Date.now() - d.t > 8000) return;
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
