/* Uzorci dekora: boja, šara i materijal; svi dekori su stalno vidljivi dok se bira.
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
    if ((s.dataset.field === 'dk_front' || s.dataset.field === 'dk_unutra' || s.dataset.field === 'dk_fioke') && v === '') v = val('dk_korpus');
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

  var DELOVI = [['dk_korpus', 'Korpus'], ['dk_front', 'Frontovi'], ['dk_unutra', 'Police'], ['dk_fioke', 'Kutije fioka'], ['dk_ledja', 'Leđa'], ['ploca', 'Radna / gornja ploča']];
  /* nazivi delova zavise od vrste komada: lebdeće police imaju police i (uz lamele) panel, mozaik samo okvire */
  var naziv = function (panel, d) {
    var k = panel.getAttribute('data-kind') || '';
    if (k === 'lebd') { if (d[0] === 'dk_korpus') return 'Police'; if (d[0] === 'dk_unutra') return 'Panel sa lamelama'; }
    if (k === 'moz' && d[0] === 'dk_korpus') return 'Mozaik';
    return d[1];
  };
  var polje = function (panel, k) { return panel.querySelector('[data-field="' + k + '"]'); };

  /* jedan birač: prikaz izabranog dekora + svi dekori; klik bira (bez promene prikaza na hover) */
  function bez(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'dj'); }
  function birac(panel, s, host) {
    var veliki = el('div', 'uz-veliki'), lista = el('div', 'uz-lista');
    var pokazi = function (v) {
      var m = dekor(panel, s, v); veliki.textContent = ''; veliki.hidden = !m;
      if (!m) return;
      var p = el('span', 'uz-ploha'); p.style.backgroundImage = slika(m);
      veliki.appendChild(p); veliki.appendChild(opis(m));
    };
    var zadnja = null;
    Array.prototype.forEach.call(s.options, function (o) {
      if (/^—/.test(o.text)) return;
      var gl = o.parentNode && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '';
      if (gl && gl !== zadnja) { lista.appendChild(el('div', 'uz-grupa', gl)); }
      zadnja = gl;
      var m = nadji(o.value), b = el('button', m ? 'uz-kom' : 'uz-kom uz-tekst'); b.type = 'button';
      if (m) { var p = el('i'); p.style.backgroundImage = slika(m); b.appendChild(p); }
      b.appendChild(el('span', '', m ? m.naziv : o.text));
      b.dataset.grupa = gl.toLowerCase(); b.dataset.trazi = bez(o.text + ' ' + o.value + ' ' + (m ? Object.values(m).join(' ') : ''));
      b.setAttribute('aria-pressed', String(o.value === s.value));
      b.addEventListener('click', function () {
        s.value = o.value;
        ['input', 'change'].forEach(function (t) { s.dispatchEvent(new Event(t, { bubbles: true })); });
        window.dekSync(panel);
      });
      lista.appendChild(b);
    });
    pokazi(s.value);
    /* t.2: pretraga po nazivu i šifri + filteri */
    var alat = el('div', 'uz-alat'), upit = el('input'), nema = el('p', 'note', 'Nema dekora za ovu pretragu.'), izbor = null;
    upit.type = 'search'; upit.placeholder = 'Naziv ili šifra'; upit.setAttribute('aria-label', 'Pretraga dekora'); upit.value = host.dataset.q || '';
    var komadi = [].slice.call(lista.querySelectorAll('.uz-kom'));
    var filtriraj = function () {
      var q = bez(upit.value.trim()), ima = 0; host.dataset.q = upit.value;
      komadi.forEach(function (b) { var da = (!q || b.dataset.trazi.indexOf(q) > -1) && (!izbor || izbor.test(b.dataset.grupa)); b.hidden = !da; b.style.display = da ? '' : 'none'; if (da) ima++; });
      [].forEach.call(lista.querySelectorAll('.uz-grupa'), function (g) { var x = g.nextElementSibling; while (x && x.className !== 'uz-grupa' && x.hidden) x = x.nextElementSibling; g.style.display = x && x.className !== 'uz-grupa' ? '' : 'none'; });
      nema.hidden = !!ima;
    };
    upit.addEventListener('input', function (e) { e.stopPropagation(); filtriraj(); });
    alat.appendChild(upit);
    [['Jednobojni', /uni|jednoboj/], ['Drvo', /drv|hrast|orah/], ['Kamen', /kamen|mermer|beton|kvarc/]].forEach(function (f) {
      if (!komadi.some(function (b) { return f[1].test(b.dataset.grupa); })) return;
      var c = el('button', '', f[0]); c.type = 'button'; c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', function () {
        var on = c.getAttribute('aria-pressed') !== 'true';
        [].forEach.call(alat.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', 'false'); });
        c.setAttribute('aria-pressed', String(on)); izbor = on ? f[1] : null; filtriraj();
      });
      alat.appendChild(c);
    });
    filtriraj();
    host.appendChild(veliki); host.appendChild(alat); host.appendChild(lista); host.appendChild(nema);
  }

  /* crta ponovo samo kad se nešto promeni, da se lista ne pomera pod prstom */
  function crtaj(host, potpis, fn) {
    if (host.dataset.potpis === potpis) return;
    var stara = host.querySelector('.uz-lista'), y = stara ? stara.scrollTop : 0, deo = host.dataset.deo;
    host.dataset.potpis = potpis; host.textContent = ''; fn();
    var nova = host.querySelector('.uz-lista'); if (nova && deo === host.dataset.deo) nova.scrollTop = y;
  }

  function osvezi(panel) {
    if (!PLOCE.length) return;
    var grid = panel.querySelector('.dek-grid');
    if (grid) {
      var host = grid.nextElementSibling;
      if (!host) { host = el('div', 'uz'); grid.insertAdjacentElement('afterend', host); grid.classList.add('uz-skriveno'); }
      var delovi = DELOVI.slice(0, 5).filter(function (d) { return !polje(panel, d[0]).parentNode.hidden; });
      /* t.15: radna / gornja ploča je kartica u istom redu */
      var pl = polje(panel, 'ploca'), pbox = pl && pl.closest('[data-plocabox]');
      if (pbox && !pbox.hidden) delovi.push(['ploca', (panel.querySelector('[data-plocat]').textContent || 'Radna ploča').split(' (')[0]]);
      var akt = delovi.filter(function (d) { return d[0] === host.dataset.deo; })[0] || delovi[0];
      host.dataset.deo = akt[0];
      var potpis = akt[0] + '|' + polje(panel, akt[0]).options.length + '|' + (panel.getAttribute('data-kind') || '') + '|' + delovi.map(function (d) { return d[0] + '=' + polje(panel, d[0]).value; }).join('|');
      crtaj(host, potpis, function () {
        var tabs = el('div', 'uz-tabovi');
        delovi.forEach(function (d) {
          var s = polje(panel, d[0]), m = dekor(panel, s, s.value), b = el('button', 'uz-tab'); b.type = 'button';
          b.setAttribute('aria-pressed', String(d[0] === akt[0]));
          var i = el('i'); if (m) i.style.backgroundImage = slika(m); b.appendChild(i);
          var t = el('span'); t.appendChild(el('b', '', d[0] === 'ploca' ? d[1] : naziv(panel, d)));
          t.appendChild(el('small', '', m ? m.naziv : (s.value ? s.options[s.selectedIndex].text : 'izaberite')));
          b.appendChild(t);
          b.addEventListener('click', function () { host.dataset.deo = d[0]; osvezi(panel); });
          tabs.appendChild(b);
        });
        host.appendChild(tabs);
        birac(panel, polje(panel, akt[0]), host);
      });
    }
    var r = polje(panel, 'ploca');
    if (r && grid) {
      /* zaseban blok se ne crta */
      r.classList.add('uz-skriveno'); r.closest('[data-ph]').classList.add('uz-ploca');
    } else if (r) {
      var h = r.parentNode.nextElementSibling;
      if (!h || !h.classList.contains('uz')) { h = el('div', 'uz'); r.parentNode.insertAdjacentElement('afterend', h); r.classList.add('uz-skriveno'); }
      crtaj(h, r.value + '|' + r.options.length + '|' + polje(panel, 'dk_korpus').value + '|' + polje(panel, 'dk_front').value, function () { birac(panel, r, h); });
    }
  }

  var staro = window.dekSync;
  window.dekSync = function (panel) { var r = staro(panel); osvezi(panel); return r; };
})();
