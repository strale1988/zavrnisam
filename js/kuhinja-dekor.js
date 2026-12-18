/* Dekor kuhinje: podrazumevano isti na svim zidovima.
   Dekor se bira jednom, na zidu 1. Svaki drugi zid ima kvačicu „Isti dekor kao na zidu 1“ (uključena); dok je uključena,
   izbor sa zida 1 se prepisuje u sva polja dekora tog zida (korpus, frontovi, police, kutije fioka, leđa).
   Ako klijent isključi kvačicu, taj zid ima svoj dekor. Vraćanje kvačice ponovo prepisuje dekor sa zida 1.
   Polja (select) ostaju izvor istine, pa cena, crtež i narudžbina rade kao i do sada. */
(function () {
  'use strict';
  var KEYS = ['dk_korpus', 'dk_front', 'dk_unutra', 'dk_fioke', 'dk_ledja'], tmr = 0;
  function panels() { return Array.prototype.slice.call(document.querySelectorAll('#item-panels .item-panel')); }
  function isKuh(p) { return p.dataset.tip === 'Kuhinja'; }
  function fld(p, k) { return p.querySelector('[data-field="' + k + '"]'); }
  function grp(p) { return window.ZSOblik && ZSOblik.groupOf ? ZSOblik.groupOf(p) : [p]; }
  function txt(s) { return s && s.selectedIndex > -1 && s.value ? s.options[s.selectedIndex].text : ''; }

  function ui(p) {
    var g = p.querySelector('.dek-grid'), fs = g && g.closest('fieldset'); if (!fs) return null;
    var u = fs.querySelector('.dkk');
    if (!u) {
      u = document.createElement('div'); u.className = 'dkk'; u.hidden = true;
      u.innerHTML = '<p class="note" data-dkm hidden style="margin:0 0 8px">Ovaj dekor važi za celu kuhinju, na svim zidovima. Na drugom zidu možete da izaberete drugačiji, ako želite.</p>' +
        '<div data-dks hidden><label class="kh-c"><input type="checkbox" data-dkk checked> Isti dekor kao na zidu 1 (preporuka)</label><p class="note" data-dksum style="margin:6px 0 0"></p></div>';
      fs.insertBefore(u, fs.querySelector('.dek-note') || g);
      u.querySelector('[data-dkk]').addEventListener('change', function (e) {
        p.dataset.dkRaz = e.target.checked ? '0' : '1'; sync();
      });
    }
    return { fs: fs, u: u, m: u.querySelector('[data-dkm]'), s: u.querySelector('[data-dks]'), cb: u.querySelector('[data-dkk]'), sum: u.querySelector('[data-dksum]') };
  }
  /* prepiši dekor sa glavnog zida; vraća true ako je nešto promenjeno */
  function copy(main, p) {
    var ch = false;
    KEYS.forEach(function (k) {
      var a = fld(main, k), b = fld(p, k); if (!a || !b || a.value === b.value) return;
      if (Array.prototype.some.call(b.options, function (o) { return o.value === a.value; })) { b.value = a.value; ch = true; }
    });
    return ch;
  }
  function sync() {
    panels().filter(isKuh).forEach(function (p) {
      var x = ui(p); if (!x) return;
      var g = grp(p), main = g[0];
      if (g.length < 2) { x.u.hidden = true; x.fs.classList.remove('dk-ist'); return; }
      x.u.hidden = false;
      if (p === main) { x.m.hidden = false; x.s.hidden = true; x.fs.classList.remove('dk-ist'); return; }
      x.m.hidden = true; x.s.hidden = false;
      var raz = p.dataset.dkRaz === '1';
      x.cb.checked = !raz; x.fs.classList.toggle('dk-ist', !raz);
      if (raz) { x.sum.textContent = ''; return; }
      if (copy(main, p) && window.dekSync) window.dekSync(p);
      var k = fld(main, 'dk_korpus'), f = fld(main, 'dk_front');
      x.sum.textContent = k && k.value ? 'Dekor sa zida 1: korpus ' + txt(k) + (f && f.value ? ', frontovi ' + txt(f) : ', frontovi isti kao korpus') + '.' : 'Prvo izaberite dekor na zidu 1.';
    });
  }
  function later() { clearTimeout(tmr); tmr = setTimeout(sync, 30); }
  ['change', 'input', 'click'].forEach(function (t) { document.addEventListener(t, later, true); });
  var box = document.getElementById('item-panels');
  if (box && window.MutationObserver) new MutationObserver(later).observe(box, { childList: true, subtree: true });
  [400, 1500].forEach(function (ms) { setTimeout(sync, ms); });
  window.ZSKuhDekor = { sync: sync };
})();
