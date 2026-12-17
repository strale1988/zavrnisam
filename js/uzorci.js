/* Uzorci dekora: ispod svake liste pokazuje boju, šaru i materijal; klik otvara sve dekore.
   Lista (select) ostaje izvor istine, pa cena, crtež i narudžbina rade kao i pre. */
(function () {
  'use strict';
  var kes = {};
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function nadji(id) { return PLOCE.filter(function (m) { return m.id === id; })[0]; }

  /* Približan izgled površine, crtan iz boje dekora (SVG šum). */
  function slika(m) {
    if (kes[m.id]) return kes[m.id];
    var f, a;
    if (m.sara === 'drvo') { f = m.smer === 'h' ? '0.006 0.11' : '0.11 0.006'; a = 1.15; }
    else if (m.sara === 'kamen') { f = '0.025'; a = 1.1; }
    else { f = m.struktura === 'ST2' ? '0.3' : '0.8'; a = m.struktura === 'ST2' ? 0.45 : 0.25; }
    var sloj = function (seme, v, freq) {
      return '<filter id="f' + seme + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="4" seed="' + seme + '"/>' +
        '<feColorMatrix values="0 0 0 0 ' + v + ' 0 0 0 0 ' + v + ' 0 0 0 0 ' + v + ' ' + a + ' 0 0 0 ' + (-a / 2) + '"/></filter>' +
        '<rect width="320" height="320" filter="url(#f' + seme + ')"/>';
    };
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="' + m.boja + '"/>' +
      sloj(3, 0, f) + sloj(11, 1, f) + '</svg>';
    return (kes[m.id] = 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")');
  }

  /* "Isti kao korpus" i sl. -> dekor koji se stvarno vidi */
  function dekor(panel, s, v) {
    var val = function (k) { var i = panel.querySelector('[data-field="' + k + '"]'); return i ? i.value : ''; };
    if (s.dataset.field === 'dk_front' && v === '') v = val('dk_korpus');
    if (v === '=korpus') v = val('dk_korpus');
    if (v === '=front') v = val('dk_front') || val('dk_korpus');
    return nadji(v);
  }

  function opis(m) {
    var d = el('span', 'uz-opis');
    d.appendChild(el('b', '', m.naziv));
    var k = el('span', '', [m.brend, m.sifra, m.struktura].filter(Boolean).join(' · ')); k.setAttribute('data-notr', ''); d.appendChild(k);
    if (m.materijal) d.appendChild(el('span', '', m.materijal + (m.debljine ? ', ' + m.debljine + ' mm' : '')));
    if (m.povrsina) d.appendChild(el('span', '', 'Površina: ' + m.povrsina));
    return d;
  }

  var dlg, lista, veliki, naslov;
  function prozor() {
    if (dlg) return;
    dlg = el('dialog', 'uz-dlg');
    var vrh = el('div', 'uz-vrh'); naslov = el('strong');
    var x = el('button', 'uz-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Zatvori'); x.onclick = function () { dlg.close(); };
    vrh.appendChild(naslov); vrh.appendChild(x);
    veliki = el('div', 'uz-veliki'); lista = el('div', 'uz-lista');
    dlg.appendChild(vrh); dlg.appendChild(veliki); dlg.appendChild(lista);
    dlg.appendChild(el('p', 'uz-nap', 'Prikaz na ekranu je okviran. Boju i strukturu potvrdite na pravom uzorku u stovarištu.'));
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    document.body.appendChild(dlg);
  }

  function otvori(panel, s) {
    prozor();
    var izabran = s.value;
    naslov.textContent = { dk_korpus: 'Dekor korpusa', dk_front: 'Dekor frontova', ploca: 'Radna / gornja ploča' }[s.dataset.field];
    lista.textContent = '';
    var pokazi = function (v) {
      var m = dekor(panel, s, v); veliki.textContent = ''; veliki.hidden = !m;
      if (!m) return;
      var p = el('span', 'uz-ploha'); p.style.backgroundImage = slika(m);
      veliki.appendChild(p); veliki.appendChild(opis(m));
    };
    var ok = el('button', 'btn btn-p uz-ok', 'Izaberi ovaj dekor'); ok.type = 'button';
    ok.onclick = function () {
      s.value = izabran; dlg.close();
      ['input', 'change'].forEach(function (t) { s.dispatchEvent(new Event(t, { bubbles: true })); });
    };
    Array.prototype.forEach.call(s.options, function (o) {
      var m = nadji(o.value), b = el('button', m ? 'uz-kom' : 'uz-kom uz-tekst'); b.type = 'button';
      if (!o.value && !m && s.dataset.field !== 'dk_front' && /^—/.test(o.text)) return;
      if (m) { var p = el('i'); p.style.backgroundImage = slika(m); b.appendChild(p); }
      b.appendChild(el('span', '', m ? m.naziv : o.text));
      b.setAttribute('aria-pressed', String(o.value === izabran));
      b.onclick = function () {
        izabran = o.value;
        Array.prototype.forEach.call(lista.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
        pokazi(izabran);
      };
      lista.appendChild(b);
    });
    lista.appendChild(ok);
    pokazi(izabran);
    dlg.showModal();
  }

  function osvezi(panel) {
    if (!PLOCE.length) return;
    panel.querySelectorAll('[data-field="dk_korpus"],[data-field="dk_front"],[data-field="ploca"]').forEach(function (s) {
      var b = s.parentNode.querySelector('.uz');
      if (!b) {
        b = el('button', 'uz'); b.type = 'button';
        b.addEventListener('click', function (e) { e.preventDefault(); otvori(panel, s); });
        s.insertAdjacentElement('afterend', b);
      }
      var m = dekor(panel, s, s.value), kljuc = m ? m.id : '';
      if (b.dataset.id === kljuc) return;
      b.dataset.id = kljuc; b.textContent = '';
      if (!m) { b.appendChild(el('span', 'uz-svi', 'Pogledajte boje i materijale')); return; }
      var p = el('i'); p.style.backgroundImage = slika(m); b.appendChild(p); b.appendChild(opis(m));
    });
  }

  var staro = window.dekSync;
  window.dekSync = function (panel) { var r = staro(panel); osvezi(panel); return r; };
})();
