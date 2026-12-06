/* ZavrniSam: crtež stola za narudžbinu (pogled spreda + odozgo). Konstrukcije su iste kao u Studiju:
   „noge“ = ploča + 4 noge (+ pojas), „ploce“ = ploča na dve bočne ploče sa vezom. window.ZSSto.mount(panel) */
(function (w) {
  'use strict';
  function fv(p, k) { var x = p.querySelector('[data-field="' + k + '"]'); return x ? x.value : ''; }
  function num(p, k) { var v = parseFloat(String(fv(p, k) || '').replace(',', '.')); return isNaN(v) ? 0 : v; }
  function R(x, y, ww, hh, c, extra) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(1, ww).toFixed(1) + '" height="' + Math.max(1, hh).toFixed(1) + '" class="' + c + '"' + (extra || '') + '/>'; }
  function T(x, y, s, a) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || 'middle') + '">' + s + '</text>'; }
  function fmt(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function draw(panel) {
    var host = panel.querySelector('[data-sto-draw]'); if (!host || panel.getAttribute('data-kind') !== 'sto') return;
    var unit = fv(panel, 'unit') || 'cm', mm = unit === 'cm' ? 10 : 1, rw = num(panel, 'width'), rh = num(panel, 'height'), rd = num(panel, 'depth');
    var W = rw * mm, H = rh * mm, D = rd * mm, ok = W > 0 && H > 0 && D > 0;
    if (!ok) { W = 1400; H = 750; D = 700; }
    var t = 18; /* shema: debljina ploče se ne prikazuje, fiksna tanka linija */
    var kon = fv(panel, 'sto_kon') || 'noge', cb = panel.querySelector('[data-field="sto_pojas"]'), poj = !cb || cb.checked;
    var s = Math.min(300 / W, 150 / H, 110 / D), fw = W * s, fh = H * s, dh = D * s, ts = Math.max(4, t * s), x0 = 46, y0 = 26, yT = y0 + fh + 46, o = [];
    /* pogled spreda */
    o.push(R(x0, y0, fw, ts, 'st-top'));
    if (kon === 'noge') {
      var lg = Math.max(5, 50 * s), ins = 60 * s;
      o.push(R(x0 + ins, y0 + ts, lg, fh - ts, 'st-leg'), R(x0 + fw - ins - lg, y0 + ts, lg, fh - ts, 'st-leg'));
      if (poj) o.push(R(x0 + ins + lg, y0 + ts, fw - 2 * (ins + lg), 80 * s, 'st-apr'));
    } else {
      var pr = Math.min(100, W / 3) * s, tt = Math.max(4, t * s);
      o.push(R(x0 + pr, y0 + ts, tt, fh - ts, 'st-leg'), R(x0 + fw - pr - tt, y0 + ts, tt, fh - ts, 'st-leg'), R(x0 + pr + tt, y0 + ts, fw - 2 * (pr + tt), 100 * s, 'st-apr'));
    }
    o.push('<line x1="' + (x0 - 6) + '" y1="' + (y0 + fh) + '" x2="' + (x0 + fw + 6) + '" y2="' + (y0 + fh) + '" class="st-floor"/>');
    /* pogled odozgo */
    o.push(R(x0, yT, fw, dh, 'st-top'));
    if (kon === 'noge') { var q = Math.max(5, 50 * s), i2 = 60 * s; [[i2, i2], [fw - i2 - q, i2], [i2, dh - i2 - q], [fw - i2 - q, dh - i2 - q]].forEach(function (p) { o.push(R(x0 + p[0], yT + p[1], q, q, 'st-leg2')); }); }
    else { var pr2 = Math.min(100, W / 3) * s, pd = Math.min(60, D / 3) * s, tt2 = Math.max(4, t * s); [pr2, fw - pr2 - tt2].forEach(function (x) { o.push(R(x0 + x, yT + pd, tt2, dh - 2 * pd, 'st-leg2')); }); }
    /* mere (kako ih je klijent uneo) */
    o.push(T(x0 + fw / 2, y0 - 8, 'Š ' + (rw > 0 ? fmt(rw) + ' ' + unit : '?')));
    o.push('<text transform="translate(' + (x0 + fw + 18) + ',' + (y0 + fh / 2) + ') rotate(90)" text-anchor="middle">V ' + (rh > 0 ? fmt(rh) + ' ' + unit : '?') + '</text>');
    o.push('<text transform="translate(' + (x0 + fw + 18) + ',' + (yT + dh / 2) + ') rotate(90)" text-anchor="middle">D ' + (rd > 0 ? fmt(rd) + ' ' + unit : '?') + '</text>');
    o.push(T(x0, yT - 8, 'odozgo', 'start'));
    var vw = fw + x0 + 40, vh = yT + dh + 14;
    host.innerHTML = '<svg class="sto-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw.toFixed(0) + ' ' + vh.toFixed(0) + '" role="img" aria-label="Crtež stola: pogled spreda i odozgo">' + o.join('') + '</svg>';
  }
  function mount(panel) {
    if (panel.__sto) return; panel.__sto = 1;
    panel.addEventListener('input', function () { draw(panel); }); panel.addEventListener('change', function () { draw(panel); });
  }
  w.ZSSto = { mount: mount, draw: draw };
})(window);
