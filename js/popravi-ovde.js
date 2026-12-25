/* ZavrniSam: kad nešto fali, izbor se nudi odmah ispod poruke o grešci (dekor sa bojama),
   da kupac ne traži polje po koracima. Upisuje se u isto polje forme, pa ostatak sajta radi kao i pre. */
(function () {
  'use strict';
  var PRAVILA = [
    { k: 'ploca', re: /izaberite radnu plo/i, naslov: 'Izaberite radnu ploču ovde:' },
    { k: 'dk_korpus', re: /izaberite dekor korpusa/i, naslov: 'Izaberite dekor korpusa ovde:' },
    { k: 'potvrda', re: /potvrdite (raspored|element .{0,40}pre nastavka)/i }
  ];
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function vidi(x) { for (; x && x.nodeType === 1; x = x.parentNode) { if (x.hidden || x.style.display === 'none') return false; } return true; }
  /* najmanji vidljiv element koji sadrži poruku; uzima se poslednji, da izbor stoji ispod svih poruka */
  function poruka(re) {
    var svi = document.querySelectorAll('.fe,.step-err,.pw-err,.err,.zs-why,#el-msg,[role="alert"]'), nadjen = null;
    Array.prototype.forEach.call(svi, function (x) { if (re.test(x.textContent) && vidi(x) && !x.closest('.po')) nadjen = x; });
    return nadjen;
  }
  function panelZa(x, k) {
    var p = x.closest('.item-panel'); if (p) return p;
    var svi = document.querySelectorAll('.item-panel');
    for (var i = 0; i < svi.length; i++) { var s = svi[i].querySelector('[data-field="' + k + '"]'); if (s && !s.value) return svi[i]; }
    return null;
  }
  function boja(v) { var m = window.ZSMat && ZSMat.info ? ZSMat.info(v) : null; return m && m.f ? m.f : ''; }
  function izbor(sel, pravilo) {
    var box = el('div', 'po'); box.setAttribute('data-po', pravilo.k);
    box.appendChild(el('b', 'po-n', pravilo.naslov));
    var lista = el('div', 'po-l');
    Array.prototype.forEach.call(sel.options, function (o) {
      if (!o.value) return;
      var g = o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '';
      if (g && lista.getAttribute('data-g') !== g) { lista.setAttribute('data-g', g); lista.appendChild(el('span', 'po-g', g)); }
      var b = el('button', 'po-k'), c = boja(o.value); b.type = 'button';
      if (c) { var i = el('i'); i.style.background = c; b.appendChild(i); }
      b.appendChild(el('span', '', o.textContent));
      b.addEventListener('click', function () {
        sel.value = o.value;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        var lb = sel.closest('label'); if (lb) { lb.classList.remove('bad'); var fe = lb.querySelector('.fe'); if (fe) fe.textContent = ''; }
        Array.prototype.forEach.call(lista.querySelectorAll('.po-k'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        box.classList.add('ok'); box.firstChild.textContent = '✓ Izabrano: ' + o.textContent;
      });
      lista.appendChild(b);
    });
    box.appendChild(lista);
    return box;
  }
  function potvrda(panel) {
    var box = el('div', 'po'); box.setAttribute('data-po', 'potvrda');
    var b = el('button', 'btn btn-p', 'Potvrđujem ceo raspored'); b.type = 'button';
    b.addEventListener('click', function () {
      var c = panel.querySelector('.kh [data-a="confirm"]'); if (!c) return;
      if (c.disabled) { c.scrollIntoView({ block: 'center' }); return; }
      c.click();
      var m = panel.querySelector('.kh-bar'); box.appendChild(el('span', 'po-n', m ? m.textContent : ''));
      b.hidden = true;
    });
    box.appendChild(b);
    return box;
  }
  function osvezi() {
    PRAVILA.forEach(function (r) {
      var x = poruka(r.re), stari = document.querySelector('.po[data-po="' + r.k + '"]');
      /* posle izbora poruka nestaje, a izabrano ostaje vidljivo dok je taj deo forme na ekranu */
      if (!x) { if (stari && !stari.classList.contains('ok') && !(r.k === 'potvrda' && stari.querySelector('span'))) stari.remove(); return; }
      var panel = panelZa(x, r.k); if (!panel) return;
      var sel = r.k === 'potvrda' ? null : panel.querySelector('[data-field="' + r.k + '"]');
      if (r.k === 'potvrda' ? !panel.querySelector('.kh [data-a="confirm"]') : (!sel || sel.value || sel.options.length < 2)) return;
      var gde = x.closest('label') || x;
      if (stari && stari.previousElementSibling === gde && !stari.classList.contains('ok')) return;
      if (stari) stari.remove();
      gde.parentNode.insertBefore(r.k === 'potvrda' ? potvrda(panel) : izbor(sel, r), gde.nextSibling);
    });
  }
  var ceka = false;
  function zakazi() { if (ceka) return; ceka = true; setTimeout(function () { ceka = false; osvezi(); }, 60); }
  new MutationObserver(zakazi).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  zakazi();
})();
