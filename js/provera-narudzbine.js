/* ZavrniSam: „Provera pre slanja“ u koraku Elementi.
   Na jednom mestu skuplja šta još nedostaje ili ne štima (nepotvrđen element ili zid, obavezna polja, greške u crtežu kuhinje,
   zidovi iste kuhinje sa različitim visinama) i jednim klikom otvara taj element ili zid. Ništa ne blokira slanje, samo upozorava. */
(function () {
  'use strict';
  var host = document.getElementById('el-check'); if (!host) return;
  var acts = [], timer = 0;
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function panels() { return Array.prototype.slice.call(document.querySelectorAll('#item-panels .item-panel')); }
  function nameOf(p, i) { var x = p.querySelector('[data-field="name"]'); return (x && x.value.trim()) || 'Element ' + (i + 1); }
  function open(p) { if (!window.ZSPanels) return; if (p.dataset.tip === 'Kuhinja') ZSPanels.draw(p); else ZSPanels.activate(p); }
  function mm(v) { return Math.round(v) + ' mm'; }

  function collect() {
    var out = [], ps = panels(), done = [], items = window.zsCollectItems ? zsCollectItems() : { problems: [] };
    var add = function (lvl, txt, p) { out.push({ l: lvl, t: txt, p: p }); };
    ps.forEach(function (p, i) {
      var title = nameOf(p, i), conf = p.dataset.conf === '1', kuh = p.dataset.tip === 'Kuhinja';
      if (!conf && !p.dataset.tip) return;                       /* prazan element koji još nije počet */
      if (kuh) return;                                          /* kuhinja se proverava po grupi zidova niže */
      if (!conf) add('err', '„' + title + '“ nije potvrđen.', p);
      else { items.problems.forEach(function (m) { if (m.indexOf(title + ': ') === 0) add('err', m, p); });
        (items.warnings || []).forEach(function (m) { if (m.indexOf(title + ': ') === 0) add('warn', m, p); }); }
    });
    /* kuhinje: po grupi zidova */
    ps.forEach(function (p, i) {
      if (p.dataset.tip !== 'Kuhinja' || done.indexOf(p) > -1) return;
      var g = window.ZSOblik ? ZSOblik.groupOf(p) : [p]; g.forEach(function (x) { done.push(x); });
      var multi = g.length > 1, nm = function (q) { return multi ? 'zid ' + (g.indexOf(q) + 1) : '„' + nameOf(q, ps.indexOf(q)) + '“'; };
      var ob = window.ZSOblik ? ZSOblik.check(p) : null;
      if (ob) add('err', 'Kuhinja: ' + ob.m, p);
      var K = g.map(function (q) { return window.ZSKuhinja ? ZSKuhinja.check(q) : null; });
      g.forEach(function (q, j) {
        var c = K[j]; if (!c) return;
        var started = q.dataset.conf === '1' || c.n > 0 || (q.querySelector('[data-field="width"]') || {}).value;
        if (!started && g.length === 1) return;
        var pref = (multi ? 'Zid ' + (j + 1) + ': ' : 'Kuhinja: ');
        if (c.err.length) c.err.slice(0, 2).forEach(function (m) { add('err', pref + m, q); });
        else if (!c.conf) add('err', (multi ? 'Zid ' + (j + 1) + ' nije potvrđen.' : 'Raspored kuhinje nije potvrđen.'), q);
        else items.problems.forEach(function (m) { var t = nameOf(q, ps.indexOf(q)); if (m.indexOf(t + ': ') === 0) add('err', m, q); });
      });
      if (!multi) return;
      /* zidovi iste kuhinje moraju da se poklope u uglu */
      var base = K[0]; if (!base) return;
      for (var j = 1; j < g.length; j++) {
        var c = K[j]; if (!c) continue;
        if (Math.abs(c.H - base.H) > 1 && c.H > 0 && base.H > 0) add('warn', 'Visina zida 1 je ' + mm(base.H) + ', a zida ' + (j + 1) + ' ' + mm(c.H) + '. Ako je tako i u prostoriji, ostavite.', g[j]);
        if (c.m.rad !== base.m.rad) add('warn', 'Radna ploča je na zidu 1 na ' + mm(base.m.rad) + ' od poda, a na zidu ' + (j + 1) + ' na ' + mm(c.m.rad) + '. Ploče se neće poravnati u uglu.', g[j]);
        if (c.hasG && base.hasG && (c.m.gd !== base.m.gd || c.m.gv !== base.m.gv)) add('warn', 'Gornji elementi su na zidu 1 na ' + mm(base.m.gd) + ' (visina ' + mm(base.m.gv) + '), a na zidu ' + (j + 1) + ' na ' + mm(c.m.gd) + ' (visina ' + mm(c.m.gv) + ').', g[j]);
        var d0 = parseFloat(((g[0].querySelector('[data-field="depth"]') || {}).value || '').replace(',', '.')), d1 = parseFloat(((g[j].querySelector('[data-field="depth"]') || {}).value || '').replace(',', '.'));
        if (d0 > 0 && d1 > 0 && Math.abs(d0 - d1) > 0.01) add('warn', 'Dubina elemenata je različita: zid 1 ' + d0 + ', zid ' + (j + 1) + ' ' + d1 + '. Proverite da li je to namerno.', g[j]);
      }
      for (var k = 0; k < g.length - 1; k++) {
        var a = K[k], b = K[k + 1]; if (!a || !b || !(a.n || b.n)) continue;
        if (a.ugaoR !== b.ugaoL) add('err', 'Ugaoni element na spoju zida ' + (k + 1) + ' i zida ' + (k + 2) + ' postoji samo sa jedne strane.', a.ugaoR ? g[k + 1] : g[k]);
      }
    });
    return out;
  }

  function render() {
    var any = panels().some(function (p) { return p.dataset.conf === '1'; });
    if (!any) { host.hidden = true; host.textContent = ''; return; }
    var L = collect(), e = L.filter(function (x) { return x.l === 'err'; }).length, w = L.length - e;
    acts = L;
    var h = '<div class="ck-h"><strong>Provera pre slanja</strong><span class="ck-s ' + (e ? 'err' : w ? 'warn' : 'ok') + '">' + (L.length ? (e ? e + (e === 1 ? ' stvar traži pažnju' : ' stvari traže pažnju') : '') + (e && w ? ' · ' : '') + (w ? w + (w === 1 ? ' upozorenje' : ' upozorenja') : '') : 'Sve je potvrđeno i usklađeno') + '</span></div>';
    if (L.length) {
      h += '<ul class="ck-l">';
      L.forEach(function (x, i) { h += '<li class="' + x.l + '"><span>' + esc(x.t) + '</span><button type="button" class="btn btn-o" data-ck="' + i + '">Otvori</button></li>'; });
      h += '</ul>';
    }
    host.innerHTML = h; host.hidden = false;
  }
  function later() { clearTimeout(timer); timer = setTimeout(function () { if (!host.closest('[data-mode="edit"]')) render(); }, 120); }

  host.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ck]'); if (!b) return; var a = acts[+b.getAttribute('data-ck')]; if (a && a.p) open(a.p); });
  ['click', 'change', 'input'].forEach(function (t) { document.addEventListener(t, later, true); });
  var rf = window.zsRefresh; window.zsRefresh = function () { var r = rf ? rf.apply(this, arguments) : undefined; later(); return r; };
  var sl = window.zsShowList; window.zsShowList = function () { var r = sl ? sl.apply(this, arguments) : undefined; render(); return r; };
  window.ZSProvera = { collect: collect, render: render };
  render();
})();
