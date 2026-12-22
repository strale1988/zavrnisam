/* Dekor kuhinje: jedan glavni dekor za celu kuhinju.
   Bira se jednom, u prvom zidu („Dekor cele kuhinje“). Ostali zidovi ga uvek preuzimaju: njihovo polje za dekor je sakriveno,
   a izbor sa glavnog zida se prepisuje u sva polja dekora (korpus, frontovi, police, kutije fioka, leđa).
   Ako klijent želi drugačiji dekor za jedan element, klikne taj element na crtežu zida i tamo izabere dekor korpusa i / ili
   fronta samo za njega (crtez-kuhinje.js, opcije.dekor_korpus / opcije.dekor_front).
   Polja (select) ostaju izvor istine, pa cena, crtež i narudžbina rade kao i do sada. */
(function () {
  'use strict';
  var KEYS = ['dk_korpus', 'dk_front', 'dk_unutra', 'dk_fioke', 'dk_ledja'], tmr = 0;
  var NOTE = 'Ovaj dekor važi za celu kuhinju, na svim zidovima. Ako neki element treba da bude drugačiji, kliknite na njega na crtežu zida i tamo izaberite dekor samo za taj element.';
  function panels() { return Array.prototype.slice.call(document.querySelectorAll('#item-panels .item-panel')); }
  function isKuh(p) { return p.dataset.tip === 'Kuhinja'; }
  function fld(p, k) { return p.querySelector('[data-field="' + k + '"]'); }
  function grp(p) { return window.ZSOblik && ZSOblik.groupOf ? ZSOblik.groupOf(p) : [p]; }
  function txt(s) { return s && s.selectedIndex > -1 && s.value ? s.options[s.selectedIndex].text : ''; }

  function ui(p) {
    var g = p.querySelector('.dek-grid'), fs = g && g.closest('fieldset'); if (!fs) return null;
    var u = fs.querySelector('.dkk');
    if (!u) {
      u = document.createElement('div'); u.className = 'dkk';
      u.innerHTML = '<p class="note" data-dkm style="margin:0 0 8px">' + NOTE + '</p>';
      fs.insertBefore(u, fs.querySelector('.dek-note') || g);
    }
    return { fs: fs, u: u, lg: fs.querySelector('legend'), nt: fs.querySelector('.dek-note') };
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
    /* t.1: kad komad više nije kuhinja, vrati naslov, napomenu i izbor */
    panels().forEach(function (p) {
      if (isKuh(p) || !p.querySelector('.dkk')) return;
      var x = ui(p); if (!x) return;
      if (x.lg && x.lg.dataset.orig != null) x.lg.innerHTML = x.lg.dataset.orig;
      if (x.nt) x.nt.hidden = false;
      x.u.hidden = true; x.fs.hidden = false;
    });
    panels().filter(isKuh).forEach(function (p) {
      var x = ui(p); if (!x) return;
      var g = grp(p), main = g[0];
      /* kuhinja ima jedan dekor: naslov i objašnjenje odgovaraju tome, a „Želite li više dekora?“ se ne prikazuje */
      if (x.lg && x.lg.dataset.orig == null) x.lg.dataset.orig = x.lg.innerHTML;
      if (x.lg) x.lg.innerHTML = g.length > 1 ? 'Dekor cele kuhinje, obavezno' : 'Dekor kuhinje, obavezno';
      if (x.nt) x.nt.hidden = true;
      x.u.hidden = false;
      if (p === main) { x.fs.hidden = false; return; }
      /* ostali zidovi: bez sopstvenog izbora, uvek isto kao glavni dekor */
      x.fs.hidden = true;
      if (copy(main, p) && window.dekSync) window.dekSync(p);
    });
  }
  function later() { clearTimeout(tmr); tmr = setTimeout(sync, 30); }
  ['change', 'input', 'click'].forEach(function (t) { document.addEventListener(t, later, true); });
  var box = document.getElementById('item-panels');
  if (box && window.MutationObserver) new MutationObserver(later).observe(box, { childList: true, subtree: true });
  [400, 1500].forEach(function (ms) { setTimeout(sync, ms); });
  window.ZSKuhDekor = { sync: sync };
})();
