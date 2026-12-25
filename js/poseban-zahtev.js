/* Tačka 30: „Imam poseban zahtev“ uz svaki element. Tekst ide u upit (elementi[].poseban i komentar),
   a u Studiju staje na vrh liste za ručno, pa se paket ne pravi dok se ne reši. */
(function () {
  function add() {
    document.querySelectorAll('.item-panel').forEach(function (p) {
      if (p.querySelector('[data-field="poseban"]')) return;
      var c = p.querySelector('[data-field="comment"]'); if (!c) return;
      var at = c.closest('label') || c, d = document.createElement('details');
      d.style.cssText = 'margin:10px 0;grid-column:1/-1';
      d.innerHTML = '<summary style="cursor:pointer;font-weight:700">Imam poseban zahtev</summary>' +
        '<p style="margin:6px 0">Opišite šta želite i na kom delu. To prvo proveravamo: cena i izvodljivost još nisu potvrđene.</p>' +
        '<textarea data-field="poseban" rows="3" style="width:100%" aria-label="Poseban zahtev"></textarea>';
      at.parentNode.insertBefore(d, at.nextSibling);
    });
  }
  new MutationObserver(add).observe(document.body, { childList: true, subtree: true });
  add();
})();
