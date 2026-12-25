/* ZavrniSam t.32: kratko uputstvo za merenje sa crtežima, tamo gde se upisuju mere. */
(function () {
  'use strict';
  function svg(opis, sadrzaj) { return '<svg viewBox="0 0 160 110" role="img" aria-label="' + opis + '">' + sadrzaj + '</svg>'; }
  var ZID = '<rect x="15" y="10" width="130" height="90" class="vm-z"/>';
  function t(x, y, s) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + s + '</text>'; }
  var KORACI = [
    ['Širina ili dužina zida na tri visine', 'Izmerite pri podu, na sredini i pri vrhu. Upišite najmanju meru.',
      svg('Tri vodoravne mere na zidu', ZID + '<path class="vm-m" d="M15 25H145M15 55H145M15 85H145"/>' + t(80, 21, '1') + t(80, 51, '2') + t(80, 81, '3'))],
    ['Visina na tri mesta', 'Izmerite levo, na sredini i desno, od gotovog poda do plafona. Upišite najmanju meru. Ako komad ne ide do plafona, upišite visinu koju želite.',
      svg('Tri uspravne mere na zidu', ZID + '<path class="vm-m" d="M30 10V100M80 10V100M130 10V100"/>' + t(38, 58, '1') + t(88, 58, '2') + t(138, 58, '3'))],
    ['Da li je ugao prav', 'Od ugla obeležite 60 cm po jednom zidu i 80 cm po drugom. Ako je između oznaka tačno 100 cm, ugao je 90°. Ako nije, upišite to u napomenu.',
      svg('Provera ugla merama 60, 80 i 100', '<path class="vm-z" d="M20 12V95H145" fill="none"/><path class="vm-m" d="M20 35L100 95"/>' + t(36, 68, '60') + t(60, 107, '80') + t(72, 58, '100'))],
    ['Da li je zid ravan', 'Prislonite dugačku ravnu letvu. Ako se negde vidi procep, izmerite ga i upišite gde je.',
      svg('Ravna letva uz neravan zid', '<path class="vm-z" d="M20 40Q80 75 140 40" fill="none"/><path class="vm-m" d="M10 40H150"/>' + t(80, 34, 'letva') + t(80, 76, 'procep'))],
    ['Prozori, vrata, voda, struja i gas', 'Za svako upišite u napomenu koliko je udaljeno od levog ugla, na kojoj je visini od poda i koliko je široko. Proverite i soklu, lajsne i radijator.',
      svg('Udaljenost priključka od levog ugla i od poda', ZID + '<circle cx="100" cy="68" r="6" class="vm-z"/><path class="vm-m" d="M15 68H94M100 74V100"/>' + t(55, 63, 'od ugla') + t(128, 90, 'od poda'))]
  ];
  function vodic() {
    var d = document.createElement('details'); d.className = 'vm wide';
    d.innerHTML = '<summary>📏 Kako da izmerite? (crteži)</summary><ol>' + KORACI.map(function (k) {
      return '<li>' + k[2] + '<div><b>' + k[0] + '</b><p>' + k[1] + '</p></div></li>';
    }).join('') + '</ol>';
    return d;
  }
  function dodaj() {
    Array.prototype.forEach.call(document.querySelectorAll('.item-panel'), function (p) {
      var mesta = [], w = p.querySelector('[data-field="width"]');
      if (w) mesta.push(w.closest('[data-ph]') || w.closest('label').parentNode);
      var k = p.querySelector('[data-kshape]'); if (k && k.firstElementChild) mesta.push(k);
      mesta.forEach(function (m) {
        if (m.querySelector(':scope > .vm')) return;
        var l = m.querySelector(':scope > legend');
        m.insertBefore(vodic(), l ? l.nextSibling : m.firstChild);
      });
    });
  }
  var ceka = false;
  new MutationObserver(function () { if (ceka) return; ceka = true; setTimeout(function () { ceka = false; dodaj(); }, 80); }).observe(document.body, { childList: true, subtree: true });
  dodaj();
})();
