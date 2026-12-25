/* Oblik kuhinje: prvi korak je izbor ravna / L / U / prilagođeni oblik.
   Sajt sam pravi zidove (svaki zid je jedan element „Kuhinja“) i spojeve: ugaoni element na krajevima koji se spajaju
   (to radi crtez-kuhinje.js preko ZSKuhinja.setLink), a klijent unosi ugao između zidova (90° običan, 120°/135° kosi zid, erker).
   Ostrvo (opciono, jedno po kuhinji): kuhinja.ostrvo = { duzina_mm, dubina_mm|null, prolaz_mm|null, sedenje, prepust_mm, sudopera, ploca, napa, sudomasina, gornji_red, napomena, rotacija_90 }.
   U narudžbinu ide: kuhinja.oblik, zid_redni, zidova, uglovi_deg[j] (spoj zida j+1 i j+2, mereno u prostoriji), raspored.zid.redni/od. */
(function () {
  'use strict';
  var G = [], GID = 0, MAXW = 5, AMIN = 45, AMAX = 175;
  var ULO = ['', 'prvi', 'drugi', 'treci', 'cetvrti', 'peti'];
  var SH = [
    { k: 'ravna', n: 'Ravna', s: 'jedan zid', w: 1 },
    { k: 'L', n: 'L oblik', s: 'dva zida pod uglom', w: 2 },
    { k: 'U', n: 'U oblik', s: 'tri zida', w: 3 },
    { k: 'custom', n: 'Prilagođeni oblik', s: 'erker, kosi zid, više zidova', w: 2 }
  ];
  var LBL = { ravna: 'Ravna', L: 'L', U: 'U', custom: 'Prilagođeni' };
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function PN() { return window.ZSPanels; }
  function isKuh(p) { return p && p.dataset.tip === 'Kuhinja'; }
  function wallsOf(p) { return p && p._kg ? p._kg.walls.length : 0; }

  /* ---------- tlocrt (pogled odozgo): zidovi pod uglovima ---------- */
  function plan(ang, W, H, act, labels, isl) {
    var n = ang.length + 1, th = 0, x = 0, y = 0, P = [[0, 0]], i, IC = null;
    for (i = 0; i < n; i++) { x += Math.cos(th); y += Math.sin(th); P.push([x, y]); if (i < n - 1) th += (180 - ang[i]) * Math.PI / 180; }
    /* ostrvo: shematski, u sredini prostorije (prostorija je sa one strane na koju se zidovi savijaju) */
    if (isl) {
      if (n === 1) { IC = [0.5, 0.5]; P.push([0.5, 0.9]); }
      else { var qx = P.map(function (q) { return q[0]; }), qy = P.map(function (q) { return q[1]; }); var ry = Math.max.apply(null, qy) - Math.min.apply(null, qy); IC = [(Math.min.apply(null, qx) + Math.max.apply(null, qx)) / 2, (Math.min.apply(null, qy) + Math.max.apply(null, qy)) / 2 + 0.12 * ry]; }
    }
    var x0 = Math.min.apply(null, P.map(function (q) { return q[0]; })), x1 = Math.max.apply(null, P.map(function (q) { return q[0]; })),
      y0 = Math.min.apply(null, P.map(function (q) { return q[1]; })), y1 = Math.max.apply(null, P.map(function (q) { return q[1]; })),
      pad = labels ? 34 : 12, bw = Math.max(0.6, x1 - x0), bh = Math.max(0.6, y1 - y0), sc = Math.min((W - 2 * pad) / bw, (H - 2 * pad) / bh),
      ox = (W - bw * sc) / 2 - x0 * sc, oy = (H - bh * sc) / 2 - y0 * sc,
      T = function (q) { return [ox + q[0] * sc, oy + q[1] * sc]; }, o = [];
    o.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="ksvg" role="img" aria-hidden="true">');
    if (IC) {
      var ic = T(IC), hl = Math.max(10, Math.min(0.9, Math.max(0.2, isl.r || 0.5)) * sc / 2), th2 = labels ? 7 : 5;
      var rx = isl.rot ? th2 : hl, ry2 = isl.rot ? Math.min(hl, 0.35 * sc) : th2;
      o.push('<rect x="' + (ic[0] - rx).toFixed(1) + '" y="' + (ic[1] - ry2).toFixed(1) + '" width="' + (rx * 2).toFixed(1) + '" height="' + (ry2 * 2).toFixed(1) + '" rx="3" class="ksi"/>');
      if (labels) o.push('<text x="' + ic[0].toFixed(1) + '" y="' + (ic[1] + ry2 + 12).toFixed(1) + '" text-anchor="middle" class="ksit">ostrvo</text>');
    }
    for (i = 0; i < n; i++) {
      var a = T(P[i]), b = T(P[i + 1]), on = act === i + 1;
      o.push('<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" class="ksw' + (on ? ' on' : '') + '"/>');
      if (labels) {
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * 18, ny = -dx / l * 18;
        o.push('<circle cx="' + (mx + nx).toFixed(1) + '" cy="' + (my + ny).toFixed(1) + '" r="10" class="ksn' + (on ? ' on' : '') + '"/><text x="' + (mx + nx).toFixed(1) + '" y="' + (my + ny + 4).toFixed(1) + '" text-anchor="middle" class="kst' + (on ? ' on' : '') + '">' + (i + 1) + '</text>');
      }
    }
    if (labels) for (i = 0; i < n - 1; i++) {
      var v = T(P[i + 1]), pr = T(P[i]), nx2 = T(P[i + 2]), u1 = [pr[0] - v[0], pr[1] - v[1]], u2 = [nx2[0] - v[0], nx2[1] - v[1]],
        l1 = Math.hypot(u1[0], u1[1]) || 1, l2 = Math.hypot(u2[0], u2[1]) || 1, bs = [u1[0] / l1 + u2[0] / l2, u1[1] / l1 + u2[1] / l2], bl = Math.hypot(bs[0], bs[1]) || 1;
      o.push('<text x="' + (v[0] + bs[0] / bl * 28).toFixed(1) + '" y="' + (v[1] + bs[1] / bl * 28 + 4).toFixed(1) + '" text-anchor="middle" class="ksa">' + ang[i] + '°</text>');
    }
    return o.join('') + '</svg>';
  }

  /* ---------- grupa zidova jedne kuhinje ---------- */
  function derive(g) {
    var n = g.walls.length;
    if (n === 1) return 'ravna';
    if (g.shape === 'custom') return 'custom';
    return n === 2 ? 'L' : n === 3 ? 'U' : 'custom';
  }
  function gIndex(g) { var k = 0, i; for (i = 0; i < G.length; i++) { if (G[i] === g) return k; if (G[i].walls.length > 1) k++; } return 0; }
  function setName(p, base) {
    if (p.dataset.auto !== '1') return;
    var nm = p.querySelector('[data-field="name"]'); if (!nm) return;
    var taken = [];
    document.querySelectorAll('#item-panels .item-panel').forEach(function (q) { if (q !== p) { var x = q.querySelector('[data-field="name"]'); if (x) taken.push(x.value.trim().toLowerCase()); } });
    var v = base, i = 2; while (taken.indexOf(v.toLowerCase()) > -1) v = base + ' (' + (i++) + ')';
    if (nm.value !== v) { nm.value = v; nm.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  function wallName(g, i) { var n = g.walls.length, gi = gIndex(g); return n === 1 ? 'Kuhinja' : 'Kuhinja' + (gi > 0 ? ' ' + (gi + 1) : '') + ' – zid ' + (i + 1); }
  function rename(p) { var g = p._kg; if (!g) return; var i = g.walls.indexOf(p); if (i >= 0) setName(p, wallName(g, i)); }

  function linkOf(g, i) {
    var n = g.walls.length, levo = i > 0, desno = i < n - 1;
    var opis = n === 1 ? 'Jedini zid kuhinje (ravna kuhinja)' : 'Zid ' + (i + 1) + ' od ' + n + ' · ' + (g.shape === 'custom' ? 'prilagođeni oblik' : g.shape + ' kuhinja') +
      (levo ? ' · ugao prema zidu ' + i + ': ' + g.ang[i - 1] + '°' : '') + (desno ? ' · ugao prema zidu ' + (i + 2) + ': ' + g.ang[i] + '°' : '');
    return { uloga: n === 1 ? 'jedan' : ULO[i + 1], redni: i + 1, od: n, levo: levo, desno: desno, angL: levo ? g.ang[i - 1] : null, angR: desno ? g.ang[i] : null, nbL: levo ? 'zid ' + i : '', nbR: desno ? 'zid ' + (i + 2) : '', opis: opis, pod: g.pod };
  }
  function apply(g, quiet) {
    var n = g.walls.length;
    g.shape = derive(g);
    while (g.ang.length > Math.max(0, n - 1)) g.ang.pop();
    while (g.ang.length < n - 1) g.ang.push(90);
    g.walls.forEach(function (p, i) {
      p.dataset.kg = g.id; p.dataset.kw = i; p.dataset.kn = n; p.dataset.kshape = g.shape;
      if (window.ZSKuhinja && ZSKuhinja.setLink(p, linkOf(g, i))) {
        /* spoj se promenio posle potvrde: raspored mora ponovo da se potvrdi */
        p.dataset.conf = '0';
        var tb = document.querySelector('#item-tabs [data-item="' + p.dataset.item + '"]'); if (tb) tb.classList.add('bad');
        var em = document.getElementById('el-msg'); if (em) em.textContent = 'Oblik kuhinje je promenjen: proverite i ponovo potvrdite raspored zida „' + (p.querySelector('[data-field="name"]') || {}).value + '“.';
      }
      if (window.ZSKuhinja) ZSKuhinja.setPod(p, g.pod, i === 0 && g.zl, i === n - 1 && g.zd);
      var pb = p.querySelector('[data-presets]'); if (pb && isKuh(p)) pb.hidden = false;
      p.dispatchEvent(new Event('zs:presets'));
      setName(p, wallName(g, i));
    });
    g.walls.forEach(render);
    g.walls.forEach(function (p) { if (window.ZSKuhinja && ZSKuhinja.share) ZSKuhinja.share(p); });
    if (window.zsRefresh) window.zsRefresh();
  }
  function startGroup(p) {
    if (p._kg) return p._kg;
    var g = { id: ++GID, shape: '', ang: [], walls: [p], bad: {}, pod: 'sokla', zl: false, zd: false, isl: newIsl() }; p._kg = g; G.push(g); return g;
  }
  function touched(p) { return p.dataset.conf === '1' || !!(p.querySelector('[data-field="width"]') || {}).value; }
  function activateFirst(g) { if (g.walls.length && PN()) PN().activate(g.walls[0]); }

  function choose(panel, shape) {
    var g = panel._kg, cur = g ? g.walls.length : 1, def = SH.filter(function (x) { return x.k === shape; })[0];
    if (!def) return;
    if (g && g.shape === shape && shape !== 'custom') return;
    var want = shape === 'custom' ? Math.max(2, Math.min(MAXW, g && g.shape === 'custom' ? cur : (cur > 1 ? cur : 2))) : def.w;
    g = startGroup(panel);
    var have = g.walls.length;
    if (want < have) {
      var del = g.walls.slice(want);
      if (del.some(touched) && !window.confirm('Oblik „' + def.n + '“ ima ' + want + (want === 1 ? ' zid' : ' zida') + '. Zidovi koje ste već počeli da crtate (' + del.length + ') biće obrisani. Nastaviti?')) { render(panel); return; }
      var origin = del.indexOf(panel) > -1;
      del.forEach(function (x) { g.walls.splice(g.walls.indexOf(x), 1); x._kg = null; PN().remove(x); });
      if (origin) activateFirst(g);
    }
    var lim = false;
    while (g.walls.length < want) {
      var np = PN() ? PN().create() : null;
      if (!np) { lim = true; break; }
      np._kg = g; g.walls.push(np);
      var card = np.querySelector('.tipcard[data-tip="Kuhinja"]'); if (card) card.click();
      np.dataset.kg = g.id;
      copyDims(g.walls[0], np);
    }
    g.shape = lim ? derive(g) : shape;
    if (shape === 'ravna') g.ang = [];
    apply(g);
    if (lim) g.walls.forEach(function (p) { var m = p.querySelector('[data-kmsg]'); if (m) { m.textContent = 'Narudžbina može da ima najviše ' + PN().max + ' elemenata, pa oblik nema sve zidove. Obrišite neki drugi element ili izaberite manji oblik.'; m.hidden = false; } });
  }
  function setAngle(panel, j, v) {
    var g = panel._kg; if (!g || j < 0 || j >= g.ang.length) return;
    v = Math.round(+v);
    if (!(v >= AMIN && v <= AMAX)) { g.bad[j] = true; render(panel); return; }
    delete g.bad[j]; g.ang[j] = v; apply(g);
  }
  function setWalls(panel, d) {
    var g = panel._kg; if (!g || g.shape !== 'custom') return;
    var n = g.walls.length + d; if (n < 2 || n > MAXW) return;
    if (d < 0) {
      var last = g.walls[g.walls.length - 1];
      if (touched(last) && !window.confirm('Obrisati zid ' + g.walls.length + ' koji ste već počeli da crtate?')) return;
      var origin = last === panel; g.walls.pop(); last._kg = null; PN().remove(last); g.ang.pop(); if (origin) activateFirst(g);
    } else {
      var np = PN() ? PN().create() : null;
      if (!np) { var m = panel.querySelector('[data-kmsg]'); if (m) { m.textContent = 'Narudžbina može da ima najviše ' + PN().max + ' elemenata.'; m.hidden = false; } return; }
      np._kg = g; g.walls.push(np); var card = np.querySelector('.tipcard[data-tip="Kuhinja"]'); if (card) card.click(); copyDims(g.walls[0], np); g.ang.push(90);
    }
    g.shape = 'custom'; apply(g);
  }

  /* zidovi iste kuhinje podrazumevano imaju iste mere (visina zida, dubina, sokla); klijent može da ih promeni po zidu */
  var DIMS = ['unit', 'height', 'depth', 'sokla', 'board', 'klizaci'];
  function copyDims(from, to) {
    DIMS.forEach(function (k) {
      var a = from.querySelector('[data-field="' + k + '"]'), b = to.querySelector('[data-field="' + k + '"]');
      if (!a || !b || a.value === '' || b.value === a.value) return;
      b.value = a.value; b.dataset.kauto = '1'; b.dispatchEvent(new Event(b.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    });
  }
  function onField(panel, e) {
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-field');
    if (!k || DIMS.indexOf(k) < 0) return;
    if (e.isTrusted) t.dataset.kauto = '';
    var g = panel._kg; if (!g || g.walls.length < 2 || !e.isTrusted) return;
    g.walls.forEach(function (p) {
      if (p === panel) return;
      var b = p.querySelector('[data-field="' + k + '"]'); if (!b || b.value === t.value) return;
      if (k === 'unit' || b.value === '' || b.dataset.kauto === '1') { b.value = t.value; b.dataset.kauto = '1'; b.dispatchEvent(new Event(b.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
    });
  }

  /* ---------- izgled bloka u koraku „Model“ ---------- */
  /* mere zidova (dužina i visina) odmah uz izbor oblika; to su ista polja kao u koraku „Dimenzije“ */
  function fval(p, k) { var x = p.querySelector('[data-field="' + k + '"]'); return x ? x.value : ''; }
  function dimsHtml(g, cur) {
    var h = '<div class="kswd"><span class="lt">Mere zidova</span>';
    g.walls.forEach(function (p, q) {
      var u = fval(p, 'unit') || 'mm', inp = function (f, lab) { return '<label>' + lab + '<span class="ksin"><input type="number" inputmode="decimal" step="any" min="0" data-kdw="' + q + '" data-kdf="' + f + '" value="' + esc(fval(p, f)) + '" aria-label="' + lab + ' zida ' + (q + 1) + ' (' + u + ')"><b>' + u + '</b></span></label>'; };
      h += '<div class="kswr' + (q === cur ? ' on' : '') + '"><b>' + (g.walls.length > 1 ? 'Zid ' + (q + 1) : 'Zid') + '</b>' + inp('width', 'Dužina') + inp('height', 'Visina') + '</div>';
    });
    return h + '<p class="note" style="margin:4px 0 0">Upišite mere celog zida gde ide kuhinja. Visina se podrazumevano prenosi na ostale zidove dok je ne promenite na nekom od njih. Dubina donjih elemenata i visina sokle upisuju se u sledećem koraku.</p></div>';
  }
  function refreshDims(g) {
    if (!g) return;
    g.walls.forEach(function (p) {
      var host = p.querySelector('[data-kshape]'); if (!host) return;
      Array.prototype.forEach.call(host.querySelectorAll('[data-kdf]'), function (el) {
        var w = g.walls[+el.getAttribute('data-kdw')]; if (!w || el === document.activeElement) return;
        var v = fval(w, el.getAttribute('data-kdf')); if (el.value !== v) el.value = v;
      });
    });
  }
  function setDim(panel, q, f, v) {
    var g = panel._kg, p = g ? g.walls[q] : (q === 0 ? panel : null), fld = p && p.querySelector('[data-field="' + f + '"]'); if (!fld) return;
    fld.value = v; fld.dispatchEvent(new Event('input', { bubbles: true }));
    fld.dataset.kauto = ''; onField(p, { target: fld, isTrusted: true });
    refreshDims(g || { walls: [panel] });
  }
  /* označi / skini grešku sa polja mere zida q (data-kdf = width|height) */
  function mark(panel, q, f, bad) {
    var host = panel.querySelector('[data-kshape]'), el = host && host.querySelector('[data-kdw="' + q + '"][data-kdf="' + f + '"]'), lb = el && el.closest('label');
    if (lb) lb.classList.toggle('bad', !!bad);
  }

  /* ---------- ostrvo u kuhinji (opciono) ---------- */
  function newIsl() { return { on: false, l: '', d: '', p: '', sed: false, ov: '', sud: false, plo: false, nap: false, sam: false, gor: false, nt: '', ob: 'ostrvo', rot: false, pz: '1', pk: 'desno', zs: 'panel', zn: '2', bs: 'panel', bn: '2' }; }
  var ISL_FULL = { ob: 1, zs: 1, bs: 1 };
  function isl(g) { if (!g.isl) g.isl = newIsl(); return g.isl; }
  function uOf(g) { return fval(g.walls[0], 'unit') || 'mm'; }
  function mmOf(g, v) { var q = parseFloat(String(v).replace(',', '.')); return q > 0 ? Math.round(q * (uOf(g) === 'cm' ? 10 : 1)) : 0; }
  /* mere ostrva se čuvaju kako su upisane, pa se pri promeni jedinice preračunavaju */
  function islUnit(g) {
    var s = isl(g), u = uOf(g), old = g.islU || u; g.islU = u; if (old === u) return;
    ['l', 'd', 'p', 'ov'].forEach(function (k) { var v = parseFloat(String(s[k]).replace(',', '.')); if (!isNaN(v)) s[k] = String(Math.round(v * (u === 'cm' ? 0.1 : 10) * 10) / 10); });
  }
  function islArg(g) {
    var s = isl(g); if (!s.on) return null;
    var l = parseFloat(String(s.l).replace(',', '.')), w1 = parseFloat(String(fval(g.walls[0], 'width')).replace(',', '.'));
    return { r: l > 0 && w1 > 0 ? l / w1 : 0.5, rot: !!s.rot && s.ob !== 'poluostrvo' };
  }
  function islNote(g) {
    var s = isl(g), p = mmOf(g, s.p);
    var cm = uOf(g) === 'cm', f = function (v) { return (cm ? Math.round(v / 10 * 10) / 10 : v) + (cm ? ' cm' : ' mm'); };
    return p > 0 && p < 1000 ? 'Prolaz od ' + f(p) + ' je uži od ' + f(1000) + '. Studio na to upozorava (ne blokira), pa proverite meru.' : '';
  }
  /* izvedba ostrva: oblik (slobodno / poluostrvo), zadnja (barska) strana i bočne strane */
  function islVar(g, s) {
    var sel = function (k, lab, opts) { return '<label>' + lab + '<select data-ki="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(s[k]) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; };
    var n = g.walls.length, wz = []; for (var q = 1; q <= n; q++) wz.push([String(q), 'Zid ' + q]);
    var cnt = function (k, lab) { return '<label>' + lab + '<span class="ksin"><input type="number" min="0" max="6" step="1" data-ki="' + k + '" value="' + esc(s[k]) + '"><b>kom</b></span></label>'; };
    var h = '<span class="lt" style="margin-top:10px">Izvedba ostrva</span><div class="ksig">' +
      sel('ob', 'Oblik', [['ostrvo', 'Slobodnostojeće ostrvo'], ['poluostrvo', 'Poluostrvo (jednim krajem uz kuhinju)']]);
    if (s.ob !== 'poluostrvo') h += '<label class="kh-c"><input type="checkbox" data-ki="rot"' + (s.rot ? ' checked' : '') + '> Zarotiraj ostrvo za 90°</label>';
    if (s.ob === 'poluostrvo') h += sel('pz', 'Uz koji zid', wz) + sel('pk', 'Na kom kraju zida', [['levo', 'Levi kraj'], ['desno', 'Desni kraj']]);
    h += sel('zs', 'Zadnja (barska) strana', [['panel', 'Zatvoreno, panel kao front'], ['vrata', 'Vrata sa obe strane'], ['police', 'Otvorene police'], ['otvoreno', 'Otvoreno, bez fronta']]);
    if (s.zs === 'police') h += cnt('zn', 'Broj polica (zadnja strana)');
    h += sel('bs', 'Bočne strane (krajevi)', [['panel', 'Zatvorene, kao frontovi'], ['police', 'Otvorene police sa strane']]);
    if (s.bs === 'police') h += cnt('bn', 'Broj polica (bočno)');
    h += '</div>';
    if (s.ob === 'poluostrvo') h += '<p class="note" style="margin:6px 0 0">Poluostrvo ide upravno na izabrani zid, na njegovom slobodnom kraju (levi kraj prvog zida ili desni kraj poslednjeg). Dužina je ista kao dužina ostrva. Pozicija ostrva u prostoriji se određuje u Studiju, a šema gore je samo orijentaciona. Sokla ide sa svih strana.</p>';
    return h;
  }
  function islHtml(g) {
    var s = isl(g), u = uOf(g);
    var num = function (k, lab, ph) { return '<label>' + lab + '<span class="ksin"><input type="number" inputmode="decimal" step="any" min="0" data-ki="' + k + '" value="' + esc(s[k]) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' aria-label="' + lab.replace(/<[^>]*>/g, '') + ' (' + u + ')"><b>' + u + '</b></span></label>'; };
    var cb = function (k, lab, dis) { return '<label class="kh-c"><input type="checkbox" data-ki="' + k + '"' + (s[k] ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + lab + '</label>'; };
    var h = '<div class="ksisl"><span class="lt">Kuhinjsko ostrvo (nije obavezno)</span>' + cb('on', 'Želim i ostrvo u kuhinji (slobodnostojeći niz elemenata sa radnom pločom)');
    if (s.on) {
      h += '<div class="ksig">' + num('l', 'Dužina ostrva (obavezno)') + num('p', 'Slobodan prolaz oko ostrva', 'ne znam') + '</div>' +
        '<p class="note ksiw" data-kiw style="margin:6px 0">' + esc(islNote(g)) + '</p>' +
        '<span class="lt" style="margin-top:8px">Šta ide na ostrvo</span><div class="ksic">' +
        cb('sud', 'Sudopera') + cb('plo', 'Ploča za kuvanje') + cb('nap', 'Napa iznad ploče', !s.plo) + cb('sam', 'Sudomašina') + cb('gor', 'Gornji red iznad ostrva') + '</div>' +
        '<div class="ksic" style="margin-top:6px">' + cb('sed', 'Sedenje uz ostrvo (barska strana sa prepustom ploče)') +
        (s.sed ? '<label>Prepust ploče<span class="ksin"><input type="number" inputmode="decimal" step="any" min="0" data-ki="ov" value="' + esc(s.ov) + '" placeholder="' + (uOf(g) === 'cm' ? '30' : '300') + '" aria-label="Prepust ploče u ' + uOf(g) + '"><b>' + uOf(g) + '</b></span></label>' : '') + '</div>' +
        islVar(g, s) +
        '<label style="display:block;margin-top:8px">Napomena za ostrvo<input type="text" maxlength="300" data-ki="nt" value="' + esc(s.nt) + '" placeholder="npr. stolice, izvod za struju, položaj u prostoriji"></label>' +
        '<figure class="ksishema"><svg viewBox="0 0 380 280" role="img" aria-label="Shematski tlocrt: elementi uz zid, ostrvo u sredini, kuhinjska i barska strana, slobodan prolaz"><rect x="30" y="30" width="300" height="36" fill="#E2E8F0" stroke="#18314F" stroke-width="1.6"/><rect x="30" y="66" width="36" height="190" fill="#E2E8F0" stroke="#18314F" stroke-width="1.6"/><rect x="120" y="140" width="180" height="44" rx="4" fill="#FFF3EB" stroke="#D96B27" stroke-width="2"/><g stroke="#D96B27" stroke-width="1.4"><line x1="165" y1="140" x2="165" y2="150"/><line x1="210" y1="140" x2="210" y2="150"/><line x1="255" y1="140" x2="255" y2="150"/></g><text x="210" y="168" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#18314F">OSTRVO</text><text x="120" y="132" font-family="Inter, sans-serif" font-size="10" fill="#475569">kuhinjska strana: vrata, fioke</text><g fill="#fff" stroke="#18314F" stroke-width="1.4"><circle cx="150" cy="208" r="9"/><circle cx="210" cy="208" r="9"/><circle cx="270" cy="208" r="9"/></g><text x="120" y="240" font-family="Inter, sans-serif" font-size="10" fill="#475569">barska strana: sedenje, prepust ploče</text><g stroke="#D96B27" stroke-width="1.5" fill="none"><line x1="352" y1="68" x2="352" y2="138"/><polyline points="348,74 352,68 356,74"/><polyline points="348,132 352,138 356,132"/></g><text x="344" y="98" text-anchor="end" font-family="Inter, sans-serif" font-size="10" fill="#475569">slobodan</text><text x="344" y="111" text-anchor="end" font-family="Inter, sans-serif" font-size="10" fill="#475569">prolaz</text></svg><figcaption>Shema, pogled odozgo. Razmere su orijentacione.</figcaption></figure>' +
        '<p class="note" style="margin:8px 0 0">Ostrvo ulazi u cenu kuhinje, a konačnu cenu vidite pre slanja narudžbine. Ostrvo ima dve strane: kuhinjsku (vrata i fioke) i barsku (zatvoren panel, a uz sedenje i prepust ploče). Gornji red nad ostrvom kači se bez zida, pa se nosač ili plafon proveravaju na licu mesta.</p>';
    }
    return h + '</div>';
  }
  function refreshIsl(g, full) {
    if (full) { g.walls.forEach(render); return; }
    g.walls.forEach(function (p, i) {
      var host = p.querySelector('[data-kshape]'); if (!host) return;
      var pl = host.querySelector('.ksplan'); if (pl) pl.innerHTML = plan(g.ang, 220, 150, i + 1, true, islArg(g));
      var w = host.querySelector('[data-kiw]'); if (w) w.textContent = islNote(g);
      Array.prototype.forEach.call(host.querySelectorAll('[data-ki]'), function (el) {
        var k = el.getAttribute('data-ki'); if (el === document.activeElement || el.type === 'checkbox') return;
        if (String(g.isl[k]) !== el.value) el.value = g.isl[k];
      });
    });
  }
  function setIsl(panel, k, v) {
    var g = panel._kg; if (!g) return; var s = isl(g);
    if (!(k in s)) return;
    g.islU = uOf(g); s[k] = typeof s[k] === 'boolean' ? !!v : String(v);
    if (k === 'plo' && !s.plo) s.nap = false;
    if (k === 'l') g.walls.forEach(function (p) { var e = p.querySelector('[data-ki="l"]'), lb = e && e.closest('label'); if (lb) lb.classList.remove('bad'); });
    refreshIsl(g, typeof s[k] === 'boolean' || !!ISL_FULL[k]);
    if (window.zsRefresh) window.zsRefresh();
  }
  function islInfo(g) {
    var s = isl(g); if (!s.on) return null;
    var d = 0, p = mmOf(g, s.p), ovq = parseFloat(String(s.ov).replace(',', '.')), ov = ovq >= 0 ? ovq * (uOf(g) === 'cm' ? 10 : 1) : 300;
    return { duzina_mm: mmOf(g, s.l), dubina_mm: d || null, prolaz_mm: p || null, sedenje: !!s.sed, prepust_mm: s.sed ? (ov >= 0 ? Math.round(ov) : 300) : 0,
      sudopera: !!s.sud, ploca: !!s.plo, napa: !!(s.plo && s.nap), sudomasina: !!s.sam, gornji_red: !!s.gor, napomena: String(s.nt || '').trim(), rotacija_90: !!s.rot && s.ob !== 'poluostrvo',
      oblik: s.ob === 'poluostrvo' ? 'poluostrvo' : 'ostrvo', poluostrvo_zid: s.ob === 'poluostrvo' ? Math.max(1, Math.min(g.walls.length, parseInt(s.pz, 10) || 1)) : null, poluostrvo_kraj: s.ob === 'poluostrvo' ? (s.pk === 'levo' ? 'levo' : 'desno') : null,
      zadnja_strana: ['vrata', 'police', 'otvoreno'].indexOf(s.zs) >= 0 ? s.zs : 'panel', police_broj: s.zs === 'police' ? Math.max(0, Math.min(6, parseInt(s.zn, 10) || 0)) : null,
      bocne_strane: s.bs === 'police' ? 'police' : 'panel', bocne_police_broj: s.bs === 'police' ? Math.max(0, Math.min(6, parseInt(s.bn, 10) || 0)) : null };
  }
  function render(panel) {
    var host = panel.querySelector('[data-kshape]'); if (!host) return;
    var on = isKuh(panel); host.hidden = !on; if (!on) { host.innerHTML = ''; return; }
    var g = panel._kg, n = g ? g.walls.length : 0, i = g ? g.walls.indexOf(panel) : -1, h = '';
    h += '<span class="lt">Kakvog je oblika kuhinja?<i class="rq">*</i></span><div class="kscards" role="radiogroup" aria-label="Oblik kuhinje">';
    SH.forEach(function (s) {
      var sel = g && ((s.k === g.shape) || (s.k === 'custom' && g.shape === 'custom'));
      var ang = s.k === 'ravna' ? [] : s.k === 'L' ? [90] : s.k === 'U' ? [90, 90] : [135, 135];
      h += '<button type="button" class="kscard' + (sel ? ' on' : '') + '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '" data-ks="' + s.k + '"><span class="ksimg">' + plan(ang, 120, 84, 0, false) + '</span><strong>' + s.n + '</strong><span>' + s.s + '</span></button>';
    });
    h += '</div><p class="kserr" data-kmsg hidden></p>';
    if (g && n > 0) {
      h += '<div class="ksbox"><div class="ksplan">' + plan(g.ang, 220, 150, i + 1, true, islArg(g)) + '</div><div class="ksside">';
      h += dimsHtml(g, i);
      if (n > 1) {
        h += '<p class="note" style="margin:0 0 8px">Ugao između zidova merite u prostoriji, sa strane gde ide kuhinja. Običan ugao je 90°, a kosi zid ili erker obično ima 120° ili 135°.</p>';
        g.ang.forEach(function (a, j) {
          h += '<div class="ksj' + (g.bad[j] ? ' bad' : '') + '"><label>Ugao između zida ' + (j + 1) + ' i zida ' + (j + 2) + '<span class="ksin"><input type="number" inputmode="numeric" min="' + AMIN + '" max="' + AMAX + '" step="1" data-kj="' + j + '" value="' + a + '" aria-label="Ugao između zida ' + (j + 1) + ' i zida ' + (j + 2) + ' u stepenima"><b>°</b></span></label>' +
            '<span class="ksq">' + [90, 120, 135].map(function (v) { return '<button type="button" data-kq="' + j + '" data-v="' + v + '"' + (a === v ? ' class="on"' : '') + '>' + v + '°</button>'; }).join('') + '</span>' +
            (g.bad[j] ? '<span class="fe">Ugao mora biti između ' + AMIN + '° i ' + AMAX + '°.</span>' : '') + '</div>';
        });
        if (g.shape === 'custom') h += '<div class="ksn2"><span>Broj zidova</span><button type="button" data-kwd="-1" aria-label="Manje zidova"' + (n <= 2 ? ' disabled' : '') + '>−</button><b>' + n + '</b><button type="button" data-kwd="1" aria-label="Više zidova"' + (n >= MAXW ? ' disabled' : '') + '>+</button></div>';
        h += '<div class="kswalls"><span>Zidovi:</span>' + g.walls.map(function (p, q) { return '<button type="button" data-kgo="' + q + '"' + (q === i ? ' class="on"' : '') + '>Zid ' + (q + 1) + '</button>'; }).join('') + '</div>';
        h += '<p class="note" style="margin:8px 0 0">Ovo je <b>zid ' + (i + 1) + ' od ' + n + '</b>. Svaki zid crtate posebno, u svom elementu (kartice gore). Ugaoni element se sam postavlja na mestu gde se zidovi spajaju.</p>';
      } else {
        h += '<p class="note" style="margin:0">Ravna kuhinja ima jedan zid. Ako se kuhinja nastavlja uz drugi zid, izaberite L, U ili prilagođeni oblik.</p>';
      }
      h += '</div></div>';
    } else {
      h += '<p class="note" style="margin:10px 0 0">Izaberite oblik pre crtanja: sajt će sam napraviti zidove i spojeve među njima.</p>';
    }
    if (g && n > 0) {
      h += '<div class="kspod"><span class="lt">Postolje (dole ispod elemenata)</span><div class="kscards kspc">' +
        [['sokla', 'Sokla po elementu', 'zatvorena sokla, elementi stoje na podu'], ['nogice', 'Podesive nogice + sokla', 'sokla se kači na klik napred i sa strane']].map(function (o) {
          return '<button type="button" class="kscard kspb' + (g.pod === o[0] ? ' on' : '') + '" role="radio" aria-checked="' + (g.pod === o[0] ? 'true' : 'false') + '" data-kp="' + o[0] + '"><strong>' + o[1] + '</strong><span>' + o[2] + '</span></button>';
        }).join('') + '</div>' +
        (g.pod === 'nogice' ? '<p class="note" style="margin:8px 0 4px">Ima li zid sa strane? Tamo se bočna sokla ne pravi.</p><label class="kh-c"><input type="checkbox" data-kz="l"' + (g.zl ? ' checked' : '') + '> Levi kraj kuhinje (zid 1) je uz zid</label><label class="kh-c"><input type="checkbox" data-kz="d"' + (g.zd ? ' checked' : '') + '> Desni kraj kuhinje' + (n > 1 ? ' (zid ' + n + ')' : '') + ' je uz zid</label>' : '') + '</div>';
    }
    if (g && n > 0) h += islHtml(g);
    host.innerHTML = h;
  }
  function setPod(panel, pod, zl, zd) {
    var g = panel._kg; if (!g) return;
    if (pod) g.pod = pod === 'nogice' ? 'nogice' : 'sokla';
    if (zl != null) g.zl = !!zl; if (zd != null) g.zd = !!zd;
    if (g.pod !== 'nogice') { g.zl = false; g.zd = false; }
    apply(g);
  }
  function mount(panel) {
    var host = panel.querySelector('[data-kshape]'); if (!host || host._kmounted) return; host._kmounted = true;
    host.addEventListener('click', function (e) {
      var t = e.target; if (!t.closest) return;
      var b = t.closest('[data-ks]'); if (b) { choose(panel, b.getAttribute('data-ks')); return; }
      b = t.closest('[data-kp]'); if (b) { setPod(panel, b.getAttribute('data-kp')); return; }
      b = t.closest('[data-kq]'); if (b) { setAngle(panel, +b.getAttribute('data-kq'), +b.getAttribute('data-v')); return; }
      b = t.closest('[data-kwd]'); if (b && !b.disabled) { setWalls(panel, +b.getAttribute('data-kwd')); return; }
      b = t.closest('[data-kgo]'); if (b && panel._kg && PN()) { var w = panel._kg.walls[+b.getAttribute('data-kgo')]; if (w) PN().activate(w); }
    });
    host.addEventListener('input', function (e) {
      var t = e.target; if (t && t.getAttribute && t.getAttribute('data-kdf')) setDim(panel, +t.getAttribute('data-kdw'), t.getAttribute('data-kdf'), t.value);
      else if (t && t.getAttribute && t.getAttribute('data-ki') && t.type !== 'checkbox') setIsl(panel, t.getAttribute('data-ki'), t.value);
    });
    host.addEventListener('change', function (e) {
      var t = e.target; if (t && t.getAttribute && t.getAttribute('data-ki') && t.type === 'checkbox') setIsl(panel, t.getAttribute('data-ki'), t.checked);
      else if (t && t.getAttribute && t.getAttribute('data-kj') != null) setAngle(panel, +t.getAttribute('data-kj'), t.value);
      else if (t && t.getAttribute && t.getAttribute('data-kz')) setPod(panel, null, t.getAttribute('data-kz') === 'l' ? t.checked : null, t.getAttribute('data-kz') === 'd' ? t.checked : null);
    });
    host.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') { e.preventDefault(); e.target.blur(); } });
    var fromOther = function (e) {
      var k = e.target && e.target.getAttribute && e.target.getAttribute('data-field');
      if (k === 'unit') { var g0 = panel._kg; if (g0) islUnit(g0); (g0 ? g0.walls : [panel]).forEach(render); }
      else if (k === 'width' || k === 'height') { refreshDims(panel._kg || { walls: [panel] }); if (panel._kg && panel._kg.isl && panel._kg.isl.on) refreshIsl(panel._kg, false); }
    };
    panel.addEventListener('input', function (e) { onField(panel, e); fromOther(e); });
    panel.addEventListener('change', function (e) { onField(panel, e); fromOther(e); });
    render(panel);
  }

  /* panel je postao / prestao da bude kuhinja */
  function left(panel) {
    var g = panel._kg; if (!g) return;
    var i = g.walls.indexOf(panel), n = g.walls.length;
    g.walls.splice(i, 1); panel._kg = null; delete panel.dataset.kg; delete panel.dataset.kw; delete panel.dataset.kn; delete panel.dataset.kshape;
    if (window.ZSKuhinja) ZSKuhinja.setLink(panel, null);
    if (!g.walls.length) { G.splice(G.indexOf(g), 1); return; }
    if (n > 1) { if (i === 0) g.ang.shift(); else if (i === n - 1) g.ang.pop(); else g.ang.splice(i, 1); }
    g.bad = {}; apply(g);
  }
  function onType(panel) {
    if (isKuh(panel)) { render(panel); return; }
    if (panel._kg) left(panel);
    render(panel);
  }
  function chosen(panel) { return !!(panel && panel._kg && panel._kg.shape); }
  function check(panel) {
    var g = panel._kg;
    if (!g || !g.shape) { var m = panel.querySelector('[data-kmsg]'); if (m) { m.textContent = 'Izaberite oblik kuhinje.'; m.hidden = false; } return { m: 'Izaberite oblik kuhinje (ravna, L, U ili prilagođeni).' }; }
    for (var j = 0; j < g.ang.length; j++) if (!(g.ang[j] >= AMIN && g.ang[j] <= AMAX) || g.bad[j]) return { m: 'Proverite ugao između zida ' + (j + 1) + ' i zida ' + (j + 2) + ' (' + AMIN + '°–' + AMAX + '°).' };
    var si = isl(g);
    if (si.on && !(mmOf(g, si.l) > 0)) {
      var e = panel.querySelector('[data-ki="l"]'), lb = e && e.closest('label'); if (lb) lb.classList.add('bad');
      return { m: 'Upišite dužinu ostrva (ili isključite ostrvo).', el: e || panel.querySelector('[data-kshape]') };
    }
    if (si.on) {
      /* ostrvo mora da primi uređaje i da ima prolaz koji može da se napravi (PRETPOSTAVKA: sudopera 800, ploča i sudomašina 600, razmak 300) */
      var need = (si.sud ? 800 : 0) + (si.plo ? 600 : 0) + (si.sam ? 600 : 0) + (si.sud && si.plo ? 300 : 0), pr = mmOf(g, si.p);
      var no = function (k, msg) { var f = panel.querySelector('[data-ki="' + k + '"]'), l = f && f.closest('label'); if (l) l.classList.add('bad'); return { m: msg, el: f || panel.querySelector('[data-kshape]') }; };
      if (mmOf(g, si.l) < need) return no('l', 'Za izabrane uređaje ostrvo mora biti dugačko najmanje ' + need / 10 + ' cm. Produžite ga ili uklonite neki uređaj.');
      if (pr > 0 && pr < 1000) return no('p', 'Prolaz oko ostrva mora biti najmanje 100 cm.');
    }
    return null;
  }
  function info(panel) {
    var g = panel._kg; if (!g) return null;
    var i = g.walls.indexOf(panel), n = g.walls.length;
    return { oblik: LBL[g.shape] || 'Ravna', redni: i + 1, od: n, uglovi: g.ang.slice(), prethodni: i > 0 ? g.ang[i - 1] : null, sledeci: i < n - 1 ? g.ang[i] : null, ostrvo: islInfo(g) };
  }

  /* za crtež: spisak zidova ove kuhinje, mali tlocrt i prelazak na drugi zid */
  function walls(panel) { var g = panel._kg; return g ? g.walls.map(function (p, q) { return { i: q, on: p === panel, conf: p.dataset.conf === '1', has: touched(p) }; }) : []; }
  function siblings(panel) { var g = panel._kg; return g ? g.walls.filter(function (p) { return p !== panel; }) : []; }
  function groupOf(panel) { var g = panel._kg; return g ? g.walls.slice() : [panel]; }
  function go(panel, q) { var g = panel._kg, w = g && g.walls[q]; if (w && w !== panel && PN()) PN().draw(w); }
  function planOf(panel, W, H) { var g = panel._kg; return g ? plan(g.ang, W, H, g.walls.indexOf(panel) + 1, true, islArg(g)) : ''; }
  window.ZSOblik = { mark: mark, siblings: siblings, groupOf: groupOf, walls: walls, go: go, planOf: planOf, mount: mount, onType: onType, left: left, chosen: chosen, check: check, info: info, rename: rename, wallsOf: wallsOf, _choose: choose, _setAngle: setAngle, _setWalls: setWalls, _groups: G };
})();
