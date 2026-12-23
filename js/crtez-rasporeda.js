/* ZavrniSam: crtež rasporeda (front korpusa) za narudžbinu.
   Klijent upiše osnovne mere korpusa, a polja (vertikalne pregrade), police, fioke, šipku i vrata
   postavlja na crtežu fronta. Iz crteža se računaju brojevi koje forma već traži (polja, police, fioke,
   vrata...), a sam raspored ide u fajl upita kao elementi[].raspored, pa ga Studio učitava bez ručnog unosa.

   Format (raspored.verzija = 1), sve mere u mm, delovi polja idu ODOZGO NANIŽE (kao u Studiju):
   { verzija:1,
     polja:[ { sirina_mm, delovi:[ { tip:"police"|"fioke"|"sipka"|"prazno", n, visina_mm|null } ] } ],
     vrata:[ { od, do, vrsta:"sarke"|"staklena"|"ogledalo", krila, rucke:bool, preko_fioka:bool } ],   // preko_fioka: fioke su unutrašnje (fronta unutar korpusa), vrata se zatvaraju preko njih   // od/do = indeksi polja (uključivo); fioke u delovima imaju rucke:bool; broj_bez_rucki = ukupno
     klizna:{ krila, ogledalo }|null }
   Browser: <script src="crtez-rasporeda.js"></script>  ->  window.ZSRaspored */
(function () {
  'use strict';
  var MINF = 150, MINS = 30, MINDR = 90;
  var CAP = { polja: 12, police: 30, fioke: 20, sipke: 6, vrata: 12, klizna: 8, ogledala: 8, staklena: 8 };
  var KIND = { police: 'Police', fioke: 'Fioke', sipka: 'Šipka za garderobu', prazno: 'Otvoren prostor' };
  var DOOR = { sarke: 'Puna vrata', staklena: 'Staklena vrata', ogledalo: 'Ogledalo na vratima', nema: 'Bez vrata' };
  var DIMK = ['width', 'height', 'depth', 'unit', 'position', 'board', 'sokla', 'type', 'side'];
  var DERIVED = ['n_polja', 'n_police', 'n_fioke', 'n_vrata', 'n_klizna', 'n_ogledala', 'n_staklena', 'n_sipke', 'n_push'];
  var OPEN = null;   /* instanca sa otvorenim prozorom opcija (samo jedna istovremeno) */
  var INST = typeof WeakMap === 'function' ? new WeakMap() : null;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function r5(v) { return Math.round(v / 5) * 5; }
  function r10(v) { return Math.round(v / 10) * 10; }

  /* ---------- ulaz iz forme ---------- */
  function val(p, k) { var x = p.querySelector('[data-field="' + k + '"]'); return x ? String(x.value || '').trim() : ''; }
  function dims(inst, real) {
    var p = inst.panel, mm = val(p, 'unit') === 'mm' ? 1 : 10;
    var num = function (k) { var v = parseFloat(val(p, k).replace(',', '.')); return isNaN(v) ? 0 : v * mm; };
    var W = num('width'), H = num('height'), D = num('depth'), ok = W > 0 && H > 0 && D > 0;
    var pos = val(p, 'position'), tipv = val(p, 'type'), nis = pos.indexOf('Nisam') === 0, foot = /podu|nogic/.test(pos) || nis, kind = /zid/.test(pos) ? 'zid' : /ni[šs]u/.test(pos) ? 'nisa' : 'pod';
    var skOn = /sokl|nogic/.test(pos), sk = skOn ? parseFloat(val(p, 'sokla').replace(',', '.')) * mm : NaN, soc = foot ? (sk > 0 ? sk : 100) : 0; /* sokla je u izabranoj jedinici (cm ili mm), crtež računa u mm */
    var tr = parseInt(val(p, 'board'), 10); if (!(tr > 0)) tr = 18;
    var t = real ? tr : 18;   /* šema: debljina izabrane ploče se ne vidi na crtežu, crta se uvek ista */
    if (!ok) { W = 1000; H = 800; D = 450; }
    soc = Math.min(soc, H * 0.4);
    var ih = Math.max(1, H - soc - 2 * t);
    return { ok: ok, W: W, H: H, D: D, t: t, soc: soc, ih: ih, legs: /nogic/.test(pos) || (nis && /TV/.test(tipv)), kind: kind, push: false,
      side: val(p, 'side') === 'Desno' ? 'D' : 'L', mm: mm, tip: val(p, 'type') };
  }
  function geo(inst, real) {
    var g = dims(inst, real), st = inst.st, n = st.f.length, clear = g.W - 2 * g.t - (n - 1) * g.t, sum = 0, x = g.t;
    st.fw.forEach(function (w) { sum += w; });
    g.n = n; g.clear = clear; g.cw = []; g.fx = [];
    st.fw.forEach(function (w) { var c = w / sum * clear; g.fx.push(x); g.cw.push(c); x += c + g.t; });
    return g;
  }

  /* ---------- visine sekcija (isto kao zcalc u Studiju) ---------- */
  function zc(z, ih, t) {
    var nz = z.length, fx = 0, bl = 0;
    z.forEach(function (q) { if (q.h > 0) fx += q.h; else bl++; });
    var rest = ih - (nz - 1) * t - fx, hs = z.map(function (q) { return q.h > 0 ? q.h : (bl ? rest / bl : 0); });
    if (!bl) hs[0] += rest;
    var y = 0, out = new Array(nz);
    for (var i = nz - 1; i >= 0; i--) { out[i] = { y: y, h: hs[i] }; y += hs[i] + t; }
    return { out: out, bad: hs.some(function (h) { return h < MINS; }) };
  }

  /* ---------- predlog rasporeda po tipu elementa ---------- */
  function sec(k, n, h) { return { k: k, n: n || 0, h: h || 0 }; }
  function template(inst) {
    var g = dims(inst), tip = g.tip, W = g.W, ih = g.ih, f = [], fd = [], nF = 1, i;
    if (/Plakar/.test(tip)) {
      nF = clamp(Math.ceil(W / 900), 1, 6);
      for (i = 0; i < nF; i++) f.push({ z: i % 2 === 0 ? [sec('sipka'), sec('police', 2, Math.min(600, r10(ih * 0.3)))] : [sec('police', clamp(Math.round(ih / 350) - 1, 2, 8))] });
    } else if (/Regal|Police/.test(tip)) {
      nF = clamp(Math.round(W / 800), 1, 5);
      for (i = 0; i < nF; i++) f.push({ z: [sec('police', clamp(Math.round(ih / 320) - 1, 1, 8))] });
    } else if (/TV/.test(tip)) {
      nF = W > 1500 ? 3 : W > 900 ? 2 : 1;
      for (i = 0; i < nF; i++) f.push({ z: [sec('police', 1)] });
    } else if (/Radni sto/.test(tip)) {
      f.push({ z: [sec('prazno')] });
    } else {
      f.push({ z: [sec('fioke', clamp(Math.round(ih / 200), 2, 5))] });
    }
    var fw = f.map(function () { return 1 / nF; }), cw = (W - 2 * g.t - (nF - 1) * g.t) / nF;
    f.forEach(function () { fd.push({ v: /Plakar/.test(tip) ? 'sarke' : 'nema', m: cw > 700 ? 2 : 1 }); });
    var jn = []; for (i = 0; i < nF - 1; i++) jn.push(false);
    return { fw: fw, f: f, fd: fd, jn: jn, kl: null };
  }

  /* ---------- grupe vrata, brojevi, provera ---------- */
  function groups(st) {
    var out = [], n = st.f.length, j = 0;
    while (j < n) {
      var e = j; while (e < n - 1 && st.jn[e]) e++;
      var s = st.fd[j];
      if (s.v !== 'nema') out.push({ od: j, do: e, v: s.v, m: s.m, pf: !!s.pf, hs: s.hs || '', nr: !!s.nr, ht: s.ht || '', hb: s.hb || '' });
      j = e + 1;
    }
    return out;
  }
  /* strana šarki za vrata sa jednim krilom: ručno (hs = 'L' / 'R') ili automatski, na spoljnoj strani korpusa; u sredini važi izbor sa forme */
  function hingeLeft(g, q) {
    if (q.hs === 'L') return true;
    if (q.hs === 'R') return false;
    var c = (g.fx[q.od] + g.fx[q.do] + g.cw[q.do]) / 2;
    if (c < g.W * 0.4) return true;
    if (c > g.W * 0.6) return false;
    return g.side !== 'D';
  }
  function counts(st) {
    var c = { polja: st.f.length, police: 0, fioke: 0, sipke: 0, vrata: 0, klizna: 0, ogledala: 0, staklena: 0, push: 0, fin: 0 };
    st.f.forEach(function (f) { f.z.forEach(function (q) { if (q.k === 'police') c.police += q.n; else if (q.k === 'fioke') c.fioke += q.n; else if (q.k === 'sipka') c.sipke++; }); });
    if (st.kl) { c.klizna = st.kl.m; if (st.kl.og) c.ogledala += st.kl.m; }
    else groups(st).forEach(function (q) {
      if (q.v === 'sarke') c.vrata += q.m;
      else if (q.v === 'ogledalo') { c.vrata += q.m; c.ogledala += q.m; }
      else if (q.v === 'staklena') c.staklena += q.m;
    });
    return c;
  }
  /* polja čije fioke pokrivaju vrata (fioka tada nema ručicu na frontu) */
  function covSet(inst, g) {
    var cov = [], st = inst.st;
    if (!st.kl) groups(st).forEach(function (q) { if (groupExt(inst, q, g).cov) for (var jc = q.od; jc <= q.do; jc++) cov[jc] = true; });
    return cov;
  }
  /* broj otvaranja (krila vrata + fioka) bez ručice; klizna vrata se ne računaju */
  function pushCount(inst, g, st) {
    var n = 0; if (st.kl) return 0;
    var cov = covSet(inst, g);
    groups(st).forEach(function (q) { if (q.nr) n += q.m; });
    st.f.forEach(function (f, j) { if (cov[j]) return; f.z.forEach(function (q) { if (q.k === 'fioke' && q.nr) n += q.n; }); });
    return n;
  }
  function groupAt(st, j) { var a = j; while (a > 0 && st.jn[a - 1]) a--; var e = a; while (e < st.f.length - 1 && st.jn[e]) e++; return { s: a, e: e }; }
  /* visina vrata u polju. Fioke koje su pri vrhu ili pri dnu polja (uz police) imaju svoju frontu preko korpusa, pa vrata idu iznad / ispod njih.
     Ako vrata treba da idu preko fioka (polje samo sa fiokama, fioke u sredini, ili klijent tako izabere), vrata pokrivaju ceo front,
     a fioke imaju frontu UNUTAR korpusa (bez ručice), kao u Studiju. */
  function fieldExt(inst, j, g) {
    var z = inst.st.f[j].z, nz = z.length, out = zc(z, g.ih, g.t).out, idx = [];
    z.forEach(function (q, i) { if (q.k === 'fioke') idx.push(i); });
    var e = { top: 0, bot: g.H - g.soc, drw: idx.length > 0, part: false };
    if (!idx.length) return e;
    var k = idx.length, consec = idx[k - 1] - idx[0] === k - 1, atBot = idx[0] === nz - k, atTop = idx[0] === 0;
    if (k === nz || !consec || (!atBot && !atTop)) return e;
    e.part = true;
    if (atBot) e.bot = g.H - g.soc - out[nz - k - 1].y;
    else e.top = g.H - g.soc - g.t - out[k - 1].y;
    return e;
  }
  function groupExt(inst, q, g) {
    var top = 0, bot = g.H - g.soc, first = null, over = !!q.pf, drw = false;
    for (var j = q.od; j <= q.do; j++) {
      var e = fieldExt(inst, j, g);
      if (e.drw) { drw = true; if (!e.part) over = true; }
      if (first && (Math.abs(e.top - first.top) > 2 || Math.abs(e.bot - first.bot) > 2)) over = true;
      if (!first) first = e;
      top = Math.max(top, e.top); bot = Math.min(bot, e.bot);
    }
    var cov = over && drw;
    if (over) { top = 0; bot = g.H - g.soc; }
    return { ok: true, top: top, bot: bot, cov: cov };
  }
  function validate(inst, g) {
    var st = inst.st, err = [], warn = [], c = counts(st), j;
    c.push = pushCount(inst, g, st);
    var covV = covSet(inst, g); st.f.forEach(function (f, j) { if (covV[j]) f.z.forEach(function (q) { if (q.k === 'fioke') c.fin += q.n; }); });
    if (!g.ok) err.push('Upišite širinu, visinu i dubinu elementa (iznad), pa će crtež biti u pravoj razmeri.');
    st.f.forEach(function (f, j) {
      var nm = 'Polje ' + (j + 1);
      if (g.cw[j] < MINF - 0.5) err.push(nm + ' je preusko (najmanje ' + fmtL(MINF, g) + ').');
      var zr = zc(f.z, g.ih, g.t);
      if (zr.bad) err.push(nm + ': sekcije ne staju u visinu korpusa. Smanjite neku visinu, broj ili izbacite sekciju.');
      else f.z.forEach(function (q, i) {
        if (q.k === 'fioke' && q.n > 0 && zr.out[i].h / q.n < MINDR) err.push(nm + ': fioke su preniske (manje od ' + fmtL(MINDR, g) + '). Smanjite broj fioka ili povećajte visinu sekcije.');
      });
      if (f.z.some(function (q) { return q.k === 'sipka'; })) {
        if (g.D < 500) warn.push(nm + ': za šipku je potrebna dubina bar 500 mm.');
        if (g.cw[j] > 1200) warn.push(nm + ': šipka šira od 1200 mm se povija pod teretom. Dodajte pregradu.');
      }
      if (f.z.some(function (q) { return q.k === 'police' && q.n > 0; }) && g.cw[j] > 900) warn.push(nm + ': police šire od 900 mm se povijaju. Dodajte pregradu.');
    });
    Object.keys(CAP).forEach(function (k) { if (c[k] > CAP[k]) err.push('Previše elemenata (' + k.replace('sipke', 'šipki') + ': najviše ' + CAP[k] + ' po elementu). Za veće elemente podelite ih na dva.'); });
    if (st.kl) {
      if (g.W < 900) err.push('Klizna vrata traže širinu korpusa bar 900 mm.');
      if (c.fioke > 0) err.push('Klizna vrata ne mogu preko fioka. Uklonite fioke ili izaberite vrata na šarke.');
    } else groups(st).forEach(function (q) {
      var e = groupExt(inst, q, g); if (!e.ok) err.push(e.why);
      var w = 0; for (j = q.od; j <= q.do; j++) w += g.cw[j] + (j < q.do ? g.t : 0);
      if (w / q.m > 700) warn.push('Krilo vrata šire od 700 mm se vremenom povija. Dodajte krilo (polja ' + (q.od + 1) + (q.do > q.od ? '–' + (q.do + 1) : '') + ').');
    });
    return { err: err, warn: warn, c: c };
  }

  /* ---------- formatiranje ---------- */
  function fmtL(mm, g) { return g.mm === 1 ? Math.round(mm) + ' mm' : String(Math.round(mm) / 10).replace('.', ',') + ' cm'; }
  function fmtN(mm, g) { return g.mm === 1 ? String(Math.round(mm)) : String(Math.round(mm) / 10).replace('.', ','); }
  function fmtI(mm, g) { return g.mm === 1 ? String(Math.round(mm)) : String(Math.round(mm) / 10); }

  /* ---------- crtež (isti pravila i izgled kao u Studiju, samo šematski) ----------
     Studio: bokovi idu do poda (sokla je ploča između njih, ispod donje ploče, uvučena 40 mm od prednje ivice);
     kod nogica bokovi počinju iznad nogica; fronte (vrata / fioke) su preko korpusa i počinju iznad sokle;
     međupolice i police su tanke linije (šema); pregrade su između polja. Bočnog pogleda nema (šema). */
  function drawSvg(inst, g, V) {
    var st = inst.st, W = g.W, H = g.H, D = g.D, t = g.t, soc = g.soc, n = st.f.length, bodyB = H - soc, ihb = bodyB - 2 * t;
    var M = Math.max(W + D, H), fs = M / 32, o = [], j, i, k, GP = 3, BT = 3, sel = inst.sel, P = 'class="pp"';
    var tv = M / 260, cc = (t - tv) / 2;   /* šema: uvek ista tanka linija, prava debljina ploče se ne vidi */
    var f1 = function (v) { return v.toFixed(1); };
    var R = function (x, y, w, h, extra) { return '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, w)) + '" height="' + f1(Math.max(0, h)) + '" ' + (extra || '') + '/>'; };
    var T = function (x, y, s, extra) { return '<text x="' + f1(x) + '" y="' + f1(y) + '" font-size="' + f1(fs * .95) + '" ' + (extra || '') + '>' + esc(s) + '</text>'; };
    var Lf = function (x1, y1, x2, y2, extra) { return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" ' + (extra || '') + '/>'; };
    /* izgled ručke na frontu: šipka = crtica kao do sada; gombica, školjka i ivične ručke / profil iz ZSRucke */
    var hdLook = function (ht, hb, x, y, w, h, door, hl) {
      var Z = window.ZSRucke, id = Z ? Z.norm(ht) : 'sipka', cx = x + w / 2, cy = y + h / 2, hex = Z ? Z.boja(hb).hex : '#888', st = 'style="fill:' + hex + '"';
      if (id === 'sipka') return door ? '' : Lf(cx - 30, y + Math.min(28, h * .3), cx + 30, y + Math.min(28, h * .3), 'class="hd"');
      if (id === 'gombica') return '<circle cx="' + f1(door ? (hl ? x + w - 36 : x + 36) : cx) + '" cy="' + f1(door ? cy : y + Math.min(40, h * .35)) + '" r="15" class="hknob" ' + st + '/>';
      if (id === 'skoljka') return R((door ? (hl ? x + w - 50 : x + 22) : cx - 50), (door ? cy - 50 : y + Math.min(20, h * .2)), door ? 28 : 100, door ? 100 : 30, 'rx="12" class="hshell"');
      var P2 = Z.get(id), vh = P2.vh || 24;
      var kr = id === 'iv-rucka', L;
      if (door && h >= 1200) { L = kr ? Math.min(200, h - 40) : h; return R(hl ? x + w - vh : x, y + (h - L) / 2, vh, L, 'class="hprof" ' + st); }     /* visoka vrata: uspravno uz slobodnu ivicu */
      L = kr ? Math.min(200, w - 40) : w;
      return R(!kr ? x : !door ? x + (w - L) / 2 : hl ? x + w - 20 - L : x + 20, g.kind === 'zid' && h < 1200 ? y + h - vh : y, L, vh, 'class="hprof" ' + st);
    };
    var PH = function (x, y, w) { return R(x, y + cc, w, tv, P); };            /* vodoravna ploča (gornji rub y) */
    var PV = function (x, y, h) { return R(x + cc, y, tv, h, P); };            /* uspravna ploča (levi rub x) */
    var dimH = function (x1, x2, y, s, cls) {
      var w = Math.max(s.length * fs * .62 + fs * .9, fs * 1.8), m = (x1 + x2) / 2, e = fs * .3;
      return '<g class="kg">' + Lf(x1, y, x2, y) + Lf(x1, y - e, x1, y + e) + Lf(x2, y - e, x2, y + e) + '</g><g class="kd">' + R(m - w / 2, y - fs * .66, w, fs * 1.32, 'rx="' + f1(fs * .25) + '"') + T(m, y + fs * .34, s, 'text-anchor="middle" class="' + (cls || 'dl') + '"') + '</g>';
    };
    var dimV = function (y1, y2, x, s, cls) {
      var w = Math.max(s.length * fs * .62 + fs * .9, fs * 1.8), m = (y1 + y2) / 2, e = fs * .3;
      return '<g class="kg">' + Lf(x, y1, x, y2) + Lf(x - e, y1, x + e, y1) + Lf(x - e, y2, x + e, y2) + '</g><g class="kd" transform="rotate(-90 ' + f1(x) + ' ' + f1(m) + ')">' + R(x - w / 2, m - fs * .66, w, fs * 1.32, 'rx="' + f1(fs * .25) + '"') + T(x, m + fs * .34, s, 'text-anchor="middle" class="' + (cls || 'dl') + '"') + '</g>';
    };
    var zrs = st.f.map(function (f) { return zc(f.z, g.ih, g.t).out; });
    var hasDr = false;

    /* polja i sekcije (klik), sadržaj sekcija: police, šipka, otvoren prostor */
    for (j = 0; j < n; j++) o.push(R(g.fx[j], t, g.cw[j], ihb, 'class="fld' + (j === sel.f ? ' on' : '') + '" data-f="' + j + '"'));
    st.f.forEach(function (f, j) {
      var zr = zrs[j], x0 = g.fx[j], w = g.cw[j];
      f.z.forEach(function (q, i) {
        var h = zr[i].h, yb = bodyB - t - zr[i].y, yt = yb - h;
        o.push(R(x0, yt, w, h, 'class="sec' + (j === sel.f && i === sel.s ? ' on' : '') + '" data-f="' + j + '" data-s="' + i + '"'));
        if (q.k === 'police') for (k = 1; k <= q.n; k++) o.push(R(x0, yb - h * k / (q.n + 1) - t / 2 + cc, w, tv, 'class="pp pol"'));
        else if (q.k === 'sipka') {
          var ry = yt + Math.min(60, h * .5), hx;                               /* Studio: šipka 60 mm ispod gornje ploče sekcije */
          o.push(Lf(x0 + 15, ry, x0 + w - 15, ry, 'class="rod"'));
          for (hx = x0 + 60; hx < x0 + w - 40; hx += Math.max(120, w / 5)) o.push('<path class="hg" d="M' + f1(hx) + ' ' + f1(ry + 4) + 'l-22 ' + f1(Math.min(120, h * .5)) + 'h44z"/>');
        } else if (q.k === 'prazno') o.push(T(x0 + w / 2, yt + h / 2 + fs * .3, 'otvoreno', 'text-anchor="middle" class="mut"'));
      });
    });

    /* fronte fioka: preko korpusa, kao u Studiju (donja počinje od sokle, gornja do vrha, srednje do sredine ploče) */
    var drY = [], cov = [];
    if (!st.kl) groups(st).forEach(function (q) { if (groupExt(inst, q, g).cov) for (var jc = q.od; jc <= q.do; jc++) cov[jc] = true; });
    st.f.forEach(function (f, j) {
      var zr = zrs[j], xa = (j ? g.fx[j] - t / 2 : 0) + GP / 2, xb = (j < n - 1 ? g.fx[j] + g.cw[j] + t / 2 : W) - GP / 2;
      f.z.forEach(function (q, i) {
        if (q.k !== 'fioke' || !(q.n > 0)) return;
        hasDr = true;
        var yb = bodyB - t - zr[i].y, yt = yb - zr[i].h, ya = zr[i].y <= .5 ? bodyB : yb + t / 2, yu = i === 0 ? 0 : yt - t / 2;
        var fh = (ya - yu - q.n * GP) / q.n;
        if (cov[j]) {   /* vrata idu preko: fronta fioke je unutar korpusa, bez ručice */
          var fi = (zr[i].h - q.n * GP) / q.n;
          for (k = 0; k < q.n; k++) o.push(R(g.fx[j] + GP / 2, yt + GP / 2 + k * (fi + GP), g.cw[j] - GP, fi, 'class="pp fr in"'));
          return;
        }
        for (k = 0; k < q.n; k++) {
          var y0 = yu + GP / 2 + k * (fh + GP), cx = (xa + xb) / 2;
          o.push(R(xa, y0, xb - xa, fh, 'class="pp fr"'));
          if (!q.nr) o.push(hdLook(q.ht, q.hb, xa, y0, xb - xa, fh, 0));
          drY.push([y0, y0 + fh]);
        }
      });
    });

    /* bokovi, plafon, dno, pregrade, međupolice (prave debljine) */
    var sideB = g.legs ? bodyB : H;
    o.push(PV(0, 0, sideB), PV(W - t, 0, sideB), PH(t, 0, W - 2 * t), PH(t, bodyB - t, W - 2 * t));
    for (j = 0; j < n - 1; j++) o.push(PV(g.fx[j] + g.cw[j], t, ihb));
    st.f.forEach(function (f, j) {
      for (var i = 0; i < f.z.length - 1; i++) {
        var yp = bodyB - t - zrs[j][i].y;
        o.push(PH(g.fx[j], yp, g.cw[j]), R(g.fx[j], yp - fs * .45, g.cw[j], t + fs * .9, 'class="hit ns" data-sb="' + j + ':' + i + '"'));
      }
    });
    for (j = 0; j < n - 1; j++) o.push(R(g.fx[j] + g.cw[j] - fs * .5, t, t + fs, ihb, 'class="hit ew" data-div="' + j + '"'));

    /* sokla (ploča između bokova, ispod donje ploče) ili nogice (okrugle, Ø40, kao u Studiju) */
    if (soc > 0) {
      if (g.legs) {
        var nl = W > 1800 ? 8 : W > 1100 ? 6 : 4, cols = Math.ceil(nl / 2), ins = Math.max(20, Math.min(60, W / 2 - 10)), dm = 40;
        for (i = 0; i < cols; i++) { var lx = cols > 1 ? ins + (W - 2 * ins) * i / (cols - 1) : W / 2; o.push(R(lx - dm / 2, bodyB, dm, soc, 'class="ft" rx="' + f1(dm / 3) + '"')); }
      } else {
        o.push(R(t, bodyB, W - 2 * t, soc, P));
        if (soc >= fs * 1.3) o.push(T(W / 2, bodyB + soc / 2 + fs * .33, 'sokla', 'text-anchor="middle" class="mut"'));
      }
    }
    if (sel.f >= 0) o.push(R(g.fx[sel.f], t, g.cw[sel.f], ihb, 'class="selb"'));

    /* vrata (isprekidano preko korpusa, kao u Studiju) */
    var hasDoor = false;
    if (inst.showDoors) {
      var leaf = function (x, y, w, h, v, hingeL, nh, hq) {
        var s = R(x, y, w, h, 'class="door ' + v + '"');
        var hxp = hingeL ? x + 4 : x + w - 4, fx2 = hingeL ? x + w - 4 : x + 4;
        var hw = fs * .55, hh = fs * 1.5, hy = Math.min(fs * 2.2, h * .22), hx0 = hingeL ? x : x + w - hw;
        s += R(hx0, y + hy, hw, hh, 'class="hinge"') + R(hx0, y + h - hy - hh, hw, hh, 'class="hinge"');
        s += '<path class="opn" d="M' + f1(fx2) + ' ' + f1(y + 4) + 'L' + f1(hxp) + ' ' + f1(y + h / 2) + 'L' + f1(fx2) + ' ' + f1(y + h - 4) + '"/>';
        if (!nh) { if (hq && hq.ht && hq.ht !== 'sipka' && window.ZSRucke) s += hdLook(hq.ht, hq.hb, x, y, w, h, 1, hingeL); else { var kx = hingeL ? x + w - 36 : x + 36, kl = Math.min(120, h * .2); s += Lf(kx, y + h / 2 - kl / 2, kx, y + h / 2 + kl / 2, 'class="kn"'); } }
        return s;
      };
      if (st.kl) {
        hasDoor = false;
        var m = st.kl.m, ov = 30, lw = (W - 2 * t + ov * (m - 1)) / m;
        o.push(Lf(t, 14, W - t, 14, 'class="rail"'), Lf(t, bodyB - 14, W - t, bodyB - 14, 'class="rail"'));
        for (k = 0; k < m; k++) o.push('<g opacity="' + (k % 2 ? .95 : .8) + '">' + R(t + k * (lw - ov), k % 2 ? t + 4 : t + 14, lw, ihb - 14, 'class="door ' + (st.kl.og ? 'ogledalo' : 'sarke') + ' kl"') + '</g>');
        o.push(T(W / 2, t + ihb / 2, '⇄ klizna vrata', 'text-anchor="middle" class="mut"'), R(t, t, W - 2 * t, ihb, 'class="dhit" data-dg="kl"'));
      } else groups(st).forEach(function (q) {
        hasDoor = true;
        var e = groupExt(inst, q, g), top = e.ok ? e.top : 0, bot = e.ok ? e.bot : bodyB;
        var xL = q.od === 0 ? 0 : g.fx[q.od] - t / 2, xR = q.do === n - 1 ? W : g.fx[q.do] + g.cw[q.do] + t / 2, dw = (xR - xL - GP - (q.m - 1) * GP) / q.m;
        for (var k2 = 0; k2 < q.m; k2++) {
          var left = q.m === 1 ? hingeLeft(g, q) : k2 < q.m / 2;
          o.push(leaf(xL + GP / 2 + k2 * (dw + GP), top + GP / 2, dw, bot - top - GP, q.v, left, q.nr, q));
          o.push(R(xL + GP / 2 + k2 * (dw + GP), top + GP / 2, dw, bot - top - GP, 'class="dhit" data-dg="' + q.od + '"'));
        }
      });
    }

    /* oznake polja ispod crteža (klik bira polje koje se menja) */
    for (j = 0; j < n; j++) {
      var on3 = j === sel.f, lb = (on3 && g.cw[j] > fs * 6.5) || g.cw[j] > fs * 9 ? 'Polje ' + (j + 1) : String(j + 1), tw = lb.length * fs * .62 + fs * 1.3, tx = g.fx[j] + g.cw[j] / 2;
      o.push('<g class="ftag' + (on3 ? ' on' : '') + '" data-f="' + j + '">' + R(tx - tw / 2, H + fs * 1.0, tw, fs * 1.7, 'rx="' + f1(fs * .35) + '"') + T(tx, H + fs * 2.2, lb, 'text-anchor="middle"') + '</g>');
    }

    /* kote: samo ukupne mere koje je klijent sam upisao (i sokla). Mere polja, sekcija i vrata se ne ispisuju, da se iz crteža ne može sastaviti krojna lista. */
    o.push(dimH(0, W, -fs * 1.0, fmtL(W, g)), dimV(0, H, -fs * 1.0, fmtL(H, g)));
    if (soc > 0) o.push(dimV(bodyB, H, W + fs * 1.4, fmtL(soc, g), 'dl sm'));
    o.push(Lf(-fs * .6, H, W + fs * .6, H, g.kind === 'zid' ? 'class="kf zid"' : 'class="kf"'));

    /* šema: nema bočnog pogleda, a ploče su prikazane tankom linijom (ne i pravom debljinom), da se iz crteža ne vidi kako se sklapa */
    var hasF = hasDr || hasDoor;

    /* ručice za prevlačenje: uvek vidljive, da klijent vidi da se ploča (gore-dole) i pregrada (levo-desno) mogu pomeriti.
       Na dodir pomeraju samo ručice, ostatak crteža ostaje slobodan za skrolovanje stranice. */
    var act = inst.drag || null, lab = null;
    var gsh = function (cx, cy, kind, key, on, pw, ph, hw, hh) {
      var h = '<g class="grip ' + kind + (on ? ' act' : '') + '" data-grip="1" ' + (kind === 'ns' ? 'data-sb="' : 'data-div="') + key + '" transform="translate(' + f1(cx) + ' ' + f1(cy) + ')">' +
        R(-hw / 2, -hh / 2, hw, hh, 'class="gh"') + R(-pw / 2, -ph / 2, pw, ph, 'class="gr" rx="' + f1(Math.min(pw, ph) / 2) + '"') +
        R(-pw / 2, -ph / 2, pw, ph, 'class="gp" rx="' + f1(Math.min(pw, ph) / 2) + '"');
      var a = fs * .3, b = fs * .55;
      if (kind === 'ns') h += '<path class="ga" d="M' + f1(-a) + ' ' + f1(-b * .35) + 'L0 ' + f1(-b) + 'L' + f1(a) + ' ' + f1(-b * .35) + 'M' + f1(-a) + ' ' + f1(b * .35) + 'L0 ' + f1(b) + 'L' + f1(a) + ' ' + f1(b * .35) + '"/>' +
        Lf(-pw * .34, 0, -a * 1.7, 0, 'class="gl2"') + Lf(a * 1.7, 0, pw * .34, 0, 'class="gl2"');
      else h += '<path class="ga" d="M' + f1(-b * .35) + ' ' + f1(-a) + 'L' + f1(-b) + ' 0L' + f1(-b * .35) + ' ' + f1(a) + 'M' + f1(b * .35) + ' ' + f1(-a) + 'L' + f1(b) + ' 0L' + f1(b * .35) + ' ' + f1(a) + '"/>' +
        Lf(0, -ph * .34, 0, -a * 1.7, 'class="gl2"') + Lf(0, a * 1.7, 0, ph * .34, 'class="gl2"');
      return h + '</g>';
    };
    st.f.forEach(function (f, j) {
      for (var i = 0; i < f.z.length - 1; i++) {
        var gy = bodyB - t - zrs[j][i].y + t / 2, gx = g.fx[j] + g.cw[j] / 2, pw = Math.min(fs * 3.8, g.cw[j] * .8), on = !!(act && act.t === 'sb' && act.j === j && act.i === i);
        o.push(gsh(gx, gy, 'ns', j + ':' + i, on, pw, fs * 1.5, Math.min(fs * 6.4, g.cw[j]), fs * 4.8));
        if (on) lab = { x: gx, y: gy, s: 'gore ' + fmtL(zrs[j][i].h, g) + ' · dole ' + fmtL(zrs[j][i + 1].h, g) };
      }
    });
    for (j = 0; j < n - 1; j++) {
      var dx2 = g.fx[j] + g.cw[j] + t / 2, dy2 = t + ihb / 2, ph2 = Math.min(fs * 3.8, ihb * .5), on2 = !!(act && act.t === 'div' && act.q === j);
      o.push(gsh(dx2, dy2, 'ew', String(j), on2, fs * 1.5, ph2, fs * 4.8, Math.min(fs * 6.4, ihb)));
      if (on2) lab = { x: dx2, y: dy2, s: 'levo ' + fmtL(g.cw[j], g) + ' · desno ' + fmtL(g.cw[j + 1], g) };
    }
    if (lab) {
      var lw = lab.s.length * fs * .6 + fs * 1.4, lx = clamp(lab.x, lw / 2, W - lw / 2), ly = Math.max(t + fs * 1.4, lab.y - fs * 2.4);
      o.push('<g class="glab" pointer-events="none">' + R(lx - lw / 2, ly - fs * .8, lw, fs * 1.6, 'rx="' + f1(fs * .4) + '"') + T(lx, ly + fs * .33, lab.s, 'text-anchor="middle"') + '</g>');
    }

    var ml = fs * 3.6, mt = fs * 2.6, mr = fs * 1.8, mb = fs * 4.6;
    return { vb: [-ml, -mt, ml + W + fs * 3.2 + mr, mt + H + mb], html: o.join('') };
  }

  /* ---------- upravljanje: traka ispod crteža + prozor sa opcijama (otvara se dodirom na crtež) ---------- */
  function selOpts(cur, map, order) { return order.map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + map[k] + '</option>'; }).join(''); }
  function toolbar(inst, g) {
    var st = inst.st, n = st.f.length, mode = st.kl ? 'kl' : (groups(st).length ? 'sarke' : 'nema');
    return '<div class="rsp-tb"><div class="rsp-tbr"><span class="rsp-st">Vrata</span><div class="rsp-seg" role="radiogroup" aria-label="Vrata">' +
      [['nema', 'Bez vrata'], ['sarke', 'Na šarke'], ['kl', 'Klizna']].map(function (m) { return '<label class="' + (mode === m[0] ? 'on' : '') + '"><input type="radio" name="rsp-dm-' + inst.id + '" data-a="dm" value="' + m[0] + '"' + (mode === m[0] ? ' checked' : '') + '>' + m[1] + '</label>'; }).join('') + '</div></div>' +
      '<div class="rsp-tbr"><button type="button" data-a="split">+ Dodaj pregradu' + (n > 1 ? ' u Polje ' + (inst.sel.f + 1) : '') + '</button>' +
      '<label class="rsp-ck"><input type="checkbox" data-a="show"' + (inst.showDoors ? ' checked' : '') + '> prikaži vrata na crtežu</label></div>' +
      '<div class="rsp-tbr"><span class="rsp-st">Postavi na crtežu</span>' +
      [['h', '＋ Polica (horizontala)'], ['v', '＋ Pregrada (vertikala)']].map(function (b) { return '<button type="button" class="rsp-tool' + (inst.tool === b[0] ? ' on' : '') + '" data-a="tool" data-t="' + b[0] + '" aria-pressed="' + (inst.tool === b[0]) + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      (inst.tool ? '<p class="rsp-tip"><b>' + (inst.tool === 'v' ? 'Dodirnite crtež tamo gde ide pregrada.' : 'Dodirnite crtež tamo gde ide polica (u poljem koje želite).') + '</b> Možete dodati više njih zaredom, a kad završite ponovo pritisnite isto dugme. Mere posle možete da prevlačite ili upišete.</p>' :
        '<p class="rsp-tip">Dodirnite polje, policu, fioke ili vrata na crtežu da ih podesite. Dugmad „Postavi na crtežu“ dodaju policu ili pregradu tačno gde dodirnete.</p>') + '</div>';
  }
  function fieldBody(inst, g) {
    var st = inst.st, j = inst.sel.f, f = st.f[j], n = st.f.length, h = [], unit = g.mm === 1 ? 'mm' : 'cm', cov = covSet(inst, g);
    h.push('<div class="rsp-box"><div class="rsp-sh">Polje</div>' +
      '<div class="rsp-tabs" role="group" aria-label="Polja">' + st.f.map(function (x, q) { return '<button type="button" data-a="pick" data-j="' + q + '" class="rsp-tab' + (q === j ? ' on' : '') + '" aria-pressed="' + (q === j) + '">Polje ' + (q + 1) + '</button>'; }).join('') + '</div>' +
      '<div class="rsp-row"><label class="rsp-in">željena širina polja <input data-a="wf" type="number" step="any" min="0" placeholder="auto" value="' + (st.fu && st.fu[j] > 0 && Math.abs(st.fu[j] - g.cw[j]) < 1.5 ? fmtI(st.fu[j], g) : '') + '"' + (n < 2 ? ' disabled' : '') + '> ' + unit + '</label></div>' +
      '<div class="rsp-row"><button type="button" data-a="split">+ Dodaj pregradu (podeli polje)</button>' +
      '<button type="button" class="rm" data-a="rmf"' + (n < 2 ? ' disabled' : '') + '>✕ Ukloni ovo polje</button></div></div>');
    h.push('<div class="rsp-box"><div class="rsp-sh">Šta ide u Polje ' + (j + 1) + ' <small>(odozgo nadole)</small></div>' +
      '<div class="rsp-q"><span>Brzo popuni:</span>' + [['police', 'Police'], ['fioke', 'Fioke'], ['fp', 'Fioke + police'], ['sp', 'Šipka + police'], ['prazno', 'Prazno']].map(function (q) { return '<button type="button" data-a="quick" data-q="' + q[0] + '">' + q[1] + '</button>'; }).join('') + '</div>' +
      '<div class="rsp-s"><ol>');
    f.z.forEach(function (q, i) {
      var hv = q.hu && q.h > 0 ? fmtI(q.h, g) : '', cnt = q.k === 'police' || q.k === 'fioke';
      h.push('<li class="' + (i === inst.sel.s ? 'on' : '') + '" data-i="' + i + '">' +
        '<div class="sr-top"><span class="sr-num">' + (i + 1) + '</span>' +
        '<select data-a="sk" data-i="' + i + '" aria-label="Vrsta sekcije">' + selOpts(q.k, KIND, ['police', 'fioke', 'sipka', 'prazno']) + '</select>' +
        (cnt ? '<span class="stp"><button type="button" data-a="dn" data-i="' + i + '" aria-label="Manje">−</button><b>' + q.n + '</b><button type="button" data-a="up" data-i="' + i + '" aria-label="Više">+</button></span>' : '') +
        '<span class="mv"><button type="button" data-a="mvu" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Pomeri gore">↑</button><button type="button" data-a="mvd" data-i="' + i + '"' + (i === f.z.length - 1 ? ' disabled' : '') + ' aria-label="Pomeri dole">↓</button></span></div>' +
        '<div class="sr-bot"><label class="rsp-in">željena visina <input data-a="sh" data-i="' + i + '" type="number" step="any" min="0" placeholder="auto" value="' + hv + '"> ' + unit + '</label>' +
        (q.k === 'fioke' ? '<div class="rsp-seg rsp-fin" role="radiogroup" aria-label="Vrsta fioka">' + [['out', 'Spoljne (fronta spolja)'], ['in', 'Unutrašnje (iza vrata)']].map(function (m) {
          var on = (m[0] === 'in') === !!cov[j];
          return '<label class="' + (on ? 'on' : '') + '"><input type="radio" name="rsp-fin-' + inst.id + '-' + j + '-' + i + '" data-a="fin" data-i="' + i + '" value="' + m[0] + '"' + (on ? ' checked' : '') + (st.kl && m[0] === 'in' ? ' disabled' : '') + '>' + m[1] + '</label>'; }).join('') + '</div>' : '') +
        (q.k === 'fioke' && !cov[j] ? '<label class="rsp-ck"><input type="checkbox" data-a="qh" data-i="' + i + '"' + (q.nr ? '' : ' checked') + '> ručke na fiokama</label>' + (q.nr ? '' : htPick('qht', 'qhb', 'rsp-ht-' + inst.id + '-' + j + '-q' + i, 'data-i="' + i + '"', q.ht, q.hb) + '<button type="button" class="lnk" data-a="htall" data-k="q" data-i="' + i + '">isto za sva vrata i fioke ovog elementa</button>') : '') +
        (q.k === 'fioke' && cov[j] ? '<span class="rsp-hint" style="margin:0">Vrata se zatvaraju preko fioka, fioke su bez ručke.</span>' : '') +
        '<button type="button" class="rm" data-a="del" data-i="' + i + '"' + (f.z.length < 2 ? ' disabled' : '') + ' aria-label="Ukloni ovu sekciju">✕ Ukloni</button></div></li>');
    });
    h.push('</ol><div class="rsp-row"><span class="rsp-st">Dodaj:</span>' + ['police', 'fioke', 'sipka', 'prazno'].map(function (k) { return '<button type="button" data-a="addsec" data-k="' + k + '">+ ' + KIND[k] + '</button>'; }).join('') +
      '<button type="button" data-a="autoh">Visine automatski</button></div>' +
      '<p class="rsp-hint">Visinu ili širinu ostavite praznu (auto) da se rasporedi ravnomerno, ili upišite željenu meru.</p></div></div>');
    return h.join('');
  }
  /* u izvoz: vrsta i boja ručke (samo kad klijent izabere; šipka bez boje ostaje kao do sada) */
  function hdOut(d, q) { if (!window.ZSRucke) return; d.rucka_tip = window.ZSRucke.norm(q.ht); if (q.hb) d.rucka_boja = window.ZSRucke.normBoja(q.hb); }

  /* birač vrste ručke (kartice sa ikonom); bez kataloga ostaje samo prethodni izbor ručke / bez ručke */
  function htPick(a, ab, name, at, ht, hb) {
    if (!window.ZSRucke) return '';
    return '<div class="rsp-box ht-box">' + window.ZSRucke.birac({ name: name, attr: 'data-a="' + a + '" ' + at, battr: 'data-a="' + ab + '" ' + at, cur: ht, boja: hb }) + '</div>';
  }

  function doorBody(inst, g) {
    var st = inst.st, gr = groupAt(st, inst.pop.j), s = st.fd[gr.s], n = st.f.length, hasDrG = false, forced = false, q, h = [];
    for (q = gr.s; q <= gr.e; q++) { var fx2 = fieldExt(inst, q, g); if (fx2.drw) { hasDrG = true; if (!fx2.part) forced = true; } }
    h.push('<div class="rsp-box"><div class="rsp-sh">Vrata</div><div class="rsp-row">' +
      '<label class="rsp-in">vrsta <select data-a="dv" data-j="' + gr.s + '" aria-label="Vrsta vrata">' + selOpts(s.v, DOOR, ['sarke', 'staklena', 'ogledalo', 'nema']) + '</select></label>' +
      '<label class="rsp-in">krila <select data-a="dk" data-j="' + gr.s + '">' + [1, 2, 3, 4].map(function (m) { return '<option' + (s.m === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="rsp-ck"><input type="checkbox" data-a="dnr" data-j="' + gr.s + '"' + (s.nr ? '' : ' checked') + '> ručke na ovim vratima</label>' +
      (s.nr ? '' : htPick('dht', 'dhb', 'rsp-ht-' + inst.id + '-d' + gr.s, 'data-j="' + gr.s + '"', s.ht, s.hb) + '<button type="button" class="lnk" data-a="htall" data-k="d" data-j="' + gr.s + '">isto za sva vrata i fioke ovog elementa</button>') +
      (hasDrG ? '<label class="rsp-ck"><input type="checkbox" data-a="dpf" data-j="' + gr.s + '"' + (forced || s.pf ? ' checked' : '') + (forced ? ' disabled' : '') + '> vrata idu preko fioka (fioke ostaju unutar korpusa, bez ručice na frontu)</label>' : '') +
      '<div class="rsp-row">' + (gr.e < n - 1 ? '<button type="button" data-a="dj" data-j="' + gr.e + '" class="lnk">spoji sa poljem ' + (gr.e + 2) + '</button>' : '') +
      (gr.e > gr.s ? '<button type="button" data-a="du" data-j="' + (gr.e - 1) + '" class="lnk">razdvoji</button>' : '') + '</div></div>');
    var fb = []; for (q = gr.s; q <= gr.e; q++) fb.push('<button type="button" data-a="gof" data-j="' + q + '">Podesi unutrašnjost polja ' + (q + 1) + '</button>');
    h.push('<div class="rsp-box"><div class="rsp-sh">Unutra</div><div class="rsp-row">' + fb.join('') + '</div></div>');
    return h.join('');
  }
  function klBody(inst) {
    var st = inst.st;
    return '<div class="rsp-box"><div class="rsp-sh">Klizna vrata</div><div class="rsp-row"><label class="rsp-in">broj krila <select data-a="kn">' + [2, 3, 4].map(function (m) { return '<option' + (st.kl.m === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>' +
      '<label class="rsp-ck"><input type="checkbox" data-a="kog"' + (st.kl.og ? ' checked' : '') + '> ogledalo na krilima</label></div></div>';
  }
  function sheet(inst, g) {
    var p = inst.pop, st = inst.st, title, body;
    if (!p) return '';
    if (p.t === 'd') { var gr = groupAt(st, p.j); title = 'Vrata, ' + (gr.e > gr.s ? 'polja ' + (gr.s + 1) + '–' + (gr.e + 1) : 'polje ' + (gr.s + 1)); body = doorBody(inst, g); }
    else if (p.t === 'kl') { title = 'Klizna vrata'; body = klBody(inst); }
    else { title = 'Polje ' + (inst.sel.f + 1); body = fieldBody(inst, g); }
    return '<div class="rsp-pc" role="dialog" aria-label="' + esc(title) + '"><div class="rsp-ph"><b>' + esc(title) + '</b><button type="button" class="rsp-x" data-a="popx" aria-label="Zatvori">✕</button></div>' +
      '<div class="rsp-pb">' + body + '</div><div class="rsp-pf"><button type="button" class="btn btn-p" data-a="popx">Gotovo</button></div></div>';
  }
  function normPop(inst) {
    var p = inst.pop, st = inst.st; if (!p) return;
    if (p.t === 'd') { if (st.kl || p.j >= st.f.length) { inst.pop = null; return; } var gr = groupAt(st, p.j); p.j = gr.s; if (st.fd[gr.s].v === 'nema') inst.pop = null; }
    else if (p.t === 'kl') { if (!st.kl) inst.pop = null; }
    else if (inst.sel.f >= st.f.length) inst.pop = null;
  }
  function syncOpen(inst) {
    if (inst.pop) OPEN = inst; else if (OPEN === inst) OPEN = null;
    if (OPEN && !OPEN.host.isConnected) OPEN = null;
    document.body.classList.toggle('zs-pop', !!OPEN);
  }
  function openPop(inst, p) {
    if (OPEN && OPEN !== inst && OPEN.pop) { OPEN.pop = null; render(OPEN); }
    inst.pop = p; render(inst);
    if (window.matchMedia && matchMedia('(max-width:820px)').matches) { var d = inst.host.querySelector('.rsp-draw'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }
  function closePop(inst) { inst.pop = null; render(inst); }

  function summary(c, g) {
    var a = [c.polja + ' ' + (c.polja === 1 ? 'polje' : 'polja'), c.police + ' police', c.fioke + ' fioka' + (c.fin ? ' (' + (c.fin === c.fioke ? 'unutrašnje' : c.fin + ' unutrašnje') + ')' : '')];
    if (c.sipke) a.push(c.sipke + ' šipka');
    if (c.vrata) a.push(c.vrata + ' vrata na šarke');
    if (c.klizna) a.push(c.klizna + ' klizna krila');
    if (c.staklena) a.push(c.staklena + ' staklena krila');
    if (c.ogledala) a.push(c.ogledala + ' ogledalo');
    if (c.push) a.push(c.push + ' bez ručice');
    return a.join(' · ');
  }

  /* ---------- render ---------- */
  function render(inst, only) {
    normPop(inst);
    var g = geo(inst), V = validate(inst, g), svg = inst.host.querySelector('svg');
    inst.dm = { side: g.side };
    var d = drawSvg(inst, g, V);
    svg.setAttribute('viewBox', d.vb.map(function (v) { return v.toFixed(1); }).join(' '));
    svg.classList.toggle('tool', !!inst.tool);
    svg.innerHTML = d.html;
    inst.g = g; inst.V = V;
    if (only === 'svg') return;
    inst.host.querySelector('.rsp-tbh').innerHTML = toolbar(inst, g);
    var pop = inst.host.querySelector('.rsp-pop'), pb0 = pop.querySelector('.rsp-pb'), key = inst.pop ? inst.pop.t + ':' + (inst.pop.t === 'd' ? inst.pop.j : inst.sel.f) : '', sc = pb0 && inst.popKey === key ? pb0.scrollTop : 0;
    pop.innerHTML = sheet(inst, g); pop.classList.toggle('open', !!inst.pop); inst.popKey = key;
    var pb1 = pop.querySelector('.rsp-pb'); if (pb1 && sc) pb1.scrollTop = sc;
    syncOpen(inst);
    var ok = !V.err.length, bar = inst.host.querySelector('.rsp-bar');
    var h = '';
    if (!g.ok) h += '<div class="rsp-msg warn">Upišite širinu, visinu i dubinu iznad. Crtež je za sada u probnoj razmeri.</div>';
    if (inst.msg) h += '<div class="rsp-msg err">' + esc(inst.msg) + '</div>';
    if (inst.note) h += '<div class="rsp-msg info">' + esc(inst.note) + '</div>';
    V.err.forEach(function (m) { if (g.ok || m.indexOf('Upišite širinu') !== 0) h += '<div class="rsp-msg err">' + esc(m) + '</div>'; });
    V.warn.forEach(function (m) { h += '<div class="rsp-msg warn">' + esc(m) + '</div>'; });
    if (!inst.confirmed) h += '<div class="rsp-msg info">Ovo je <b>predlog</b> rasporeda za izabrani tip. Prilagodite ga svom elementu (dodajte pregrade, police, fioke, vrata) pa potvrdite. Cena se računa tek kad potvrdite raspored.</div>';
    bar.innerHTML = h;
    inst.host.querySelector('.rsp-sum').innerHTML = '<span>' + esc(summary(V.c, g)) + '</span>' +
      (inst.confirmed && ok ? '<b class="rsp-ok">✓ Raspored potvrđen</b>' : '<button type="button" class="btn btn-p rsp-conf" data-a="confirm"' + (ok ? '' : ' disabled') + '>✓ Potvrđujem raspored</button>') +
      '<button type="button" class="rsp-undo" data-a="undo"' + (inst.hist && inst.hist.length ? '' : ' disabled') + ' title="Poništi poslednju izmenu (Ctrl+Z)">↶ Poništi</button>' +
      '<button type="button" class="lnk" data-a="reset">Vrati predlog</button>';
    var root = inst.host.querySelector('.rsp');
    root.classList.toggle('conf', inst.confirmed && ok);
  }

  /* upis izvedenih brojeva u skrivena polja forme (ista polja koja forma i cena već koriste) */
  function commit(inst, user) {
    if (val(inst.panel, 'type') === 'Kuhinja') return;   /* kuhinju računa crtež kuhinje (crtez-kuhinje.js) */
    /* sto nema raspored polja: brojevi su fiksni (jedno polje, bez polica, fioka i vrata) */
    if (/^(sto|lebd|moz)$/.test(inst.panel.getAttribute('data-kind') || '')) {
      var ch = false;
      DERIVED.forEach(function (k) { var x = inst.panel.querySelector('[data-field="' + k + '"]'), v = k === 'n_polja' ? '1' : '0'; if (x && x.value !== v) { x.value = v; ch = true; } });
      if (ch) inst.panel.dispatchEvent(user ? new Event('input', { bubbles: true }) : new CustomEvent('zs-rsp', { bubbles: true }));
      return;
    }
    var V = inst.V || validate(inst, geo(inst)), ok = inst.confirmed && !V.err.length, c = V.c, panel = inst.panel, changed = false;
    var map = { n_polja: c.polja, n_police: c.police, n_fioke: c.fioke, n_vrata: c.vrata, n_klizna: c.klizna, n_ogledala: c.ogledala, n_staklena: c.staklena, n_sipke: c.sipke, n_push: c.push };
    DERIVED.forEach(function (k) {
      var x = panel.querySelector('[data-field="' + k + '"]'); if (!x) return;
      var v = ok ? String(map[k]) : (k === 'n_push' ? '0' : '');
      if (x.value !== v) { x.value = v; changed = true; }
    });
    if (changed && user) {
      var first = panel.querySelector('[data-field="n_polja"]');
      first.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (changed) {
      panel.dispatchEvent(new CustomEvent('zs-rsp', { bubbles: true })); /* forma tada skida crveno sa rasporeda */
    }
  }
  function touch(inst) { inst.touched = true; inst.confirmed = true; inst.msg = ''; }
  function redraw(inst, user) { render(inst); commit(inst, user !== false); }

  /* ---------- izmene stanja ---------- */
  function total(inst, k) { return counts(inst.st)[k]; }
  /* poništavanje (undo): pamti se stanje pre svake izmene rasporeda */
  function ser(inst) { return JSON.stringify({ st: inst.st, f: inst.sel.f, s: inst.sel.s, t: inst.touched, c: inst.confirmed }); }
  function pushHist(inst, before) {
    var h = inst.hist || (inst.hist = []);
    if (h.length && h[h.length - 1] === before) return;
    h.push(before); if (h.length > 60) h.shift();
  }
  function undo(inst) {
    var h = inst.hist; if (!h || !h.length) return;
    var o = JSON.parse(h.pop());
    inst.st = o.st; inst.sel = { f: Math.min(o.f, o.st.f.length - 1), s: o.s }; inst.touched = o.t; inst.confirmed = o.c; inst.msg = '';
    redraw(inst);
  }
  function act(inst, a, el) {
    if (a === 'undo') { undo(inst); return; }
    if (a === 'popx') { closePop(inst); return; }
    if (a === 'tool') { var tt = el.getAttribute('data-t'); inst.tool = inst.tool === tt ? null : tt; inst.msg = ''; render(inst); return; }
    if (a === 'show' || a === 'pick' || a === 'gof') { act0(inst, a, el); return; }
    var before = ser(inst);
    act0(inst, a, el);
    if (ser(inst) !== before) { pushHist(inst, before); render(inst); }   /* render: dugme Poništi se tek tada uključuje */
  }
  function act0(inst, a, el) {
    var st = inst.st, j = inst.sel.f, f = st.f[j], g = inst.g, i = el && el.getAttribute('data-i') != null ? +el.getAttribute('data-i') : -1, dj = el && el.getAttribute('data-j') != null ? +el.getAttribute('data-j') : -1;
    inst.msg = ''; inst.note = '';
    switch (a) {
      case 'confirm': touch(inst); break;
      case 'gof': inst.sel.f = clamp(dj, 0, st.f.length - 1); inst.sel.s = 0; inst.pop = { t: 'f' }; break;
      case 'qh': f.z[i].nr = el.checked ? 0 : 1; inst.sel.s = i; touch(inst); break;
      case 'qht': f.z[i].ht = el.value; inst.sel.s = i; touch(inst); break;
      case 'qhb': f.z[i].hb = el.value; inst.sel.s = i; touch(inst); break;
      case 'dht': case 'dhb':
        var e7 = dj; while (e7 < st.f.length - 1 && st.jn[e7]) e7++;
        for (var u7 = dj; u7 <= e7; u7++) st.fd[u7][a === 'dht' ? 'ht' : 'hb'] = el.value;
        touch(inst); break;
      case 'htall': {   /* isti izbor ručke na svim vratima i fiokama elementa koji imaju ručke */
        var srcO = el.getAttribute('data-k') === 'd' ? st.fd[dj] : f.z[i], hT = srcO.ht || '', hB = srcO.hb || '';
        st.fd.forEach(function (x) { if (!x.nr) { x.ht = hT; x.hb = hB; } });
        st.f.forEach(function (ff) { ff.z.forEach(function (x) { if (x.k === 'fioke' && !x.nr) { x.ht = hT; x.hb = hB; } }); });
        touch(inst); break;
      }
      case 'dnr':
        var e6 = dj; while (e6 < st.f.length - 1 && st.jn[e6]) e6++;
        for (var u6 = dj; u6 <= e6; u6++) st.fd[u6].nr = el.checked ? 0 : 1;
        touch(inst); break;
      case 'reset': inst.pop = null; inst.st = template(inst); inst.sel = { f: 0, s: 0 }; inst.touched = false; inst.confirmed = false; break;
      case 'show': inst.showDoors = el.checked; render(inst, 'svg'); return;
      case 'split':
        if (st.f.length >= CAP.polja) { inst.msg = 'Najviše ' + CAP.polja + ' polja.'; break; }
        if (g.cw[j] / 2 - g.t / 2 < MINF) { inst.msg = 'Polje je preusko da se podeli (svako polje mora imati bar ' + fmtL(MINF, g) + ').'; break; }
        var w = st.fw[j] / 2; st.fw.splice(j, 1, w, w); st.f.splice(j + 1, 0, clone(f)); st.fd.splice(j + 1, 0, clone(st.fd[j]));
        st.jn.splice(j, 0, st.fd[j].v !== 'nema' && !st.kl); touch(inst); break;
      case 'pick': inst.sel.f = clamp(dj, 0, st.f.length - 1); inst.sel.s = 0; break;
      case 'rmf':   /* ukloni izabrano polje: njegovu širinu preuzima susedno polje, sadržaj suseda ostaje */
        var nn = st.f.length; if (nn < 2) { inst.msg = 'Mora ostati bar jedno polje.'; break; }
        var nbr = j < nn - 1 ? j + 1 : j - 1;
        st.fw[nbr] += st.fw[j]; st.fw.splice(j, 1); st.f.splice(j, 1); st.fd.splice(j, 1);
        if (j === 0) st.jn.splice(0, 1); else if (j === nn - 1) st.jn.splice(nn - 2, 1); else st.jn.splice(j - 1, 2, !!(st.jn[j - 1] && st.jn[j]));
        st.fu = {}; inst.sel.f = j < nn - 1 ? j : j - 1; inst.sel.s = 0; touch(inst); break;
      case 'wf':
        var v = parseFloat(String(el.value).replace(',', '.')) * g.mm, nb = j < st.f.length - 1 ? j + 1 : j - 1;
        if (!(v > 0) || nb < 0) break;
        var tot = g.cw[j] + g.cw[nb]; v = clamp(v, MINF, tot - MINF);
        var cwn = g.cw.slice(); cwn[j] = v; cwn[nb] = tot - v; var s = 0; cwn.forEach(function (x) { s += x; });
        st.fw = cwn.map(function (x) { return x / s; }); st.fu = st.fu || {}; st.fu[j] = v; touch(inst); break;
      case 'quick':
        var ih = g.ih, kq = el.getAttribute('data-q');
        f.z = kq === 'police' ? [sec('police', clamp(Math.round(ih / 330) - 1, 1, 9))] :
          kq === 'fioke' ? [sec('fioke', clamp(Math.round(ih / 200), 2, 6))] :
          kq === 'fp' ? [sec('police', clamp(Math.round((ih * 0.6) / 330), 1, 6)), sec('fioke', clamp(Math.round((ih * 0.4) / 200), 2, 4), r10(ih * 0.4))] :
          kq === 'sp' ? [sec('sipka'), sec('police', 2, Math.min(600, r10(ih * 0.3)))] : [sec('prazno')];
        inst.sel.s = 0; touch(inst); break;
      case 'addsec':
        var kk = el.getAttribute('data-k'); f.z.push(sec(kk, kk === 'police' ? 2 : kk === 'fioke' ? 2 : 0)); inst.sel.s = f.z.length - 1; touch(inst); break;
      case 'sk':
        var nk = el.value, z = f.z[i]; z.k = nk; if (nk === 'police' || nk === 'fioke') { if (!(z.n > 0)) z.n = nk === 'fioke' ? 2 : 2; } else z.n = 0; inst.sel.s = i; touch(inst); break;
      case 'up': case 'dn':
        var zz = f.z[i]; zz.n = clamp(zz.n + (a === 'up' ? 1 : -1), 1, zz.k === 'fioke' ? 8 : 10); inst.sel.s = i; touch(inst); break;
      case 'sh':
        var hv = parseFloat(String(el.value).replace(',', '.')); f.z[i].h = hv > 0 ? Math.round(hv * g.mm) : 0; f.z[i].hu = hv > 0 ? 1 : 0; inst.sel.s = i; touch(inst); break;
      case 'mvu': case 'mvd':
        var i2 = a === 'mvu' ? i - 1 : i + 1; if (i2 < 0 || i2 >= f.z.length) break;
        var tmp = f.z[i]; f.z[i] = f.z[i2]; f.z[i2] = tmp; inst.sel.s = i2; touch(inst); break;
      case 'del': if (f.z.length > 1) { f.z.splice(i, 1); inst.sel.s = clamp(inst.sel.s, 0, f.z.length - 1); touch(inst); } break;
      case 'autoh': f.z.forEach(function (x) { x.h = 0; x.hu = 0; }); touch(inst); break;
      case 'dm':
        var mv = el.value; inst.pop = null;
        if (mv === 'nema') { st.kl = null; st.fd.forEach(function (d) { d.v = 'nema'; }); st.jn = st.jn.map(function () { return false; }); }
        else if (mv === 'sarke') { st.kl = null; st.fd.forEach(function (d, jx) { d.v = 'sarke'; d.m = g.cw[jx] > 650 ? 2 : 1; }); st.jn = st.jn.map(function () { return false; }); }
        else { st.kl = { m: clamp(Math.ceil(g.W / 900), 2, 4), og: false }; st.fd.forEach(function (d) { d.v = 'nema'; }); st.jn = st.jn.map(function () { return false; }); }
        touch(inst); break;
      case 'dv': case 'dk':
        var e0 = dj; while (e0 < st.f.length - 1 && st.jn[e0]) e0++;
        for (var u = dj; u <= e0; u++) { if (a === 'dv') st.fd[u].v = el.value; else st.fd[u].m = +el.value; }
        if (a === 'dv' && el.value !== 'nema') { /* zadrži broj krila */ }
        touch(inst); break;
      case 'dj': st.jn[dj] = true; var sj = st.fd[dj]; var e1 = dj + 1; while (e1 < st.f.length - 1 && st.jn[e1]) e1++; var s0 = dj; while (s0 > 0 && st.jn[s0 - 1]) s0--;
        for (var u2 = s0; u2 <= e1; u2++) st.fd[u2] = clone(st.fd[s0]);
        if (st.fd[s0].v === 'nema') st.fd[s0].v = 'sarke';
        st.fd[s0].m = clamp(Math.ceil(spanW(g, s0, e1) / 600), 1, 4); for (var u3 = s0; u3 <= e1; u3++) st.fd[u3].m = st.fd[s0].m; if (inst.pop && inst.pop.t === 'd') inst.pop.j = s0; touch(inst); break;
      case 'du': st.jn[dj] = false; touch(inst); break;
      case 'dpf':
        var e2 = dj; while (e2 < st.f.length - 1 && st.jn[e2]) e2++;
        for (var u4 = dj; u4 <= e2; u4++) st.fd[u4].pf = el.checked ? 1 : 0;
        touch(inst); break;
      case 'fin': {   /* fioke unutrašnje (vrata preko njih) ili spoljne (fronta preko korpusa) */
        if (!el.checked) break;
        var gF = groupAt(st, j), uF;
        if (el.value === 'in') {
          if (st.kl) { inst.msg = 'Klizna vrata ne mogu preko fioka. Za unutrašnje fioke izaberite vrata na šarke.'; break; }
          if (st.fd[gF.s].v === 'nema') {
            var wF = spanW(g, gF.s, gF.e), mF = clamp(Math.ceil(wF / 600), 1, 4);
            for (uF = gF.s; uF <= gF.e; uF++) { st.fd[uF].v = 'sarke'; st.fd[uF].m = mF; }
            inst.note = 'Na polje ' + (j + 1) + ' su dodata vrata na šarke koja se zatvaraju preko fioka.';
          }
          for (uF = gF.s; uF <= gF.e; uF++) st.fd[uF].pf = 1;
          inst.showDoors = true;
        } else {
          for (uF = gF.s; uF <= gF.e; uF++) st.fd[uF].pf = 0;
          if (st.fd[gF.s].v !== 'nema' && groupExt(inst, { od: gF.s, 'do': gF.e, pf: false }, g).cov) {
            /* fioke zauzimaju celo polje ili su u sredini: sa vratima mogu biti samo unutrašnje, pa vrata sklanjamo */
            for (uF = gF.s; uF <= gF.e; uF++) st.fd[uF].v = 'nema';
            inst.note = 'Fioke zauzimaju celu visinu polja ili su u sredini, pa su vrata sa ' + (gF.e > gF.s ? 'polja ' + (gF.s + 1) + '–' + (gF.e + 1) : 'polja ' + (gF.s + 1)) + ' uklonjena da bi fioke bile spoljne.';
          }
        }
        inst.sel.s = i; touch(inst); break;
      }
      case 'kn': st.kl.m = +el.value; touch(inst); break;
      case 'kog': st.kl.og = el.checked; touch(inst); break;
    }
    /* granice po elementu: police / fioke / vrata ne smeju preko najvećeg broja */
    var c = counts(st), lim = null;
    if (c.police > CAP.police) lim = 'police'; else if (c.fioke > CAP.fioke) lim = 'fioke'; else if (c.sipke > CAP.sipke) lim = 'šipki'; else if (c.vrata > CAP.vrata) lim = 'vrata';
    if (lim && (a === 'up' || a === 'addsec' || a === 'sk' || a === 'quick' || a === 'dk' || a === 'dj' || a === 'dm')) inst.msg = 'Dostignut je najveći broj ' + lim + ' po elementu. Za veći element podelite ga na dva.';
    inst.sel.f = clamp(inst.sel.f, 0, st.f.length - 1);
    redraw(inst);
  }
  function spanW(g, a, b) { var w = 0; for (var q = a; q <= b; q++) w += g.cw[q] + (q < b ? g.t : 0); return w; }

  /* ---------- slobodno postavljanje: dodir na crtežu dodaje vertikalu (pregradu) ili horizontalu (policu) ---------- */
  var MINC = 100;   /* najmanja visina otvora koji nastaje deljenjem */
  /* vertikala: polje j se deli na x (mm od leve ivice korpusa); ostala polja zadržavaju širinu. Vraća tekst greške ili '' */
  function splitFieldAt(st, g, j, x) {
    if (st.f.length >= CAP.polja) return 'Najviše ' + CAP.polja + ' polja.';
    if (g.cw[j] - g.t < 2 * MINF) return 'Polje je preusko da se podeli (svako polje mora imati bar ' + fmtL(MINF, g) + ').';
    var a = clamp(r5(x - g.t / 2 - g.fx[j]), MINF, g.cw[j] - g.t - MINF), cwn = g.cw.slice();
    cwn.splice(j, 1, a, g.cw[j] - g.t - a);
    st.fw = cwn; st.fu = {};
    st.f.splice(j + 1, 0, clone(st.f[j])); st.fd.splice(j + 1, 0, clone(st.fd[j]));
    st.jn.splice(j, 0, st.fd[j].v !== 'nema' && !st.kl);
    return '';
  }
  /* horizontala: sekcija polja j koja je na visini y (mm odozgo) se deli na dve, a ploča ide na y. Ostale sekcije zadržavaju visinu */
  function splitSecAt(st, g, j, y) {
    var f = st.f[j], zr = zc(f.z, g.ih, g.t).out, bodyB = g.H - g.soc, i = -1, k, yb, yt;
    for (k = 0; k < f.z.length; k++) { yb = bodyB - g.t - zr[k].y; yt = yb - zr[k].h; if (y >= yt - g.t / 2 && y <= yb + g.t / 2) { i = k; break; } }
    if (i < 0) return 'Dodirnite unutar otvora polja, ne na samoj ploči.';
    var q = f.z[i], h = zr[i].h; yb = bodyB - g.t - zr[i].y; yt = yb - h;
    if (q.k === 'fioke') return 'Fioke se ne dele. Promenite sekciju u „Police“ ili „Otvoren prostor“, pa postavite policu.';
    var h1 = r10(y - yt - g.t / 2), h2 = h - g.t - h1;
    if (h1 < MINC || h2 < MINC) return 'Polica bi bila preblizu susednoj ploči (otvor mora biti bar ' + fmtL(MINC, g) + ').';
    var na = 0, kk, top, bot;
    if (q.k === 'police') for (kk = 1; kk <= q.n; kk++) if (yb - h * kk / (q.n + 1) < y) na++;
    top = q.k === 'sipka' ? sec('sipka') : (q.k === 'police' && na > 0 ? sec('police', na) : sec('prazno'));
    bot = q.k === 'police' && q.n - na > 0 ? sec('police', q.n - na) : sec('prazno');
    top.h = h1; bot.h = Math.round(h2);
    f.z.forEach(function (z, m) { if (m !== i && !(z.h > 0)) { z.h = Math.round(zr[m].h); z.hu = 0; } });
    f.z.splice(i, 1, top, bot);
    return '';
  }
  function place(inst, e) {
    if (inst.noClick || !inst.tool) return;
    var svg = inst.host.querySelector('svg'), p = svgPoint(svg, e), g = inst.g, st = inst.st, before = ser(inst), j = -1, k, m;
    for (k = 0; k < st.f.length; k++) if (p.x >= g.fx[k] - g.t / 2 && p.x <= g.fx[k] + g.cw[k] + g.t / 2) { j = k; break; }
    if (j < 0) { inst.msg = 'Dodirnite unutar korpusa.'; render(inst); return; }
    m = inst.tool === 'v' ? splitFieldAt(st, g, j, p.x) : splitSecAt(st, g, j, p.y);
    if (m) { inst.msg = m; render(inst); return; }
    inst.sel.f = inst.tool === 'v' ? j + 1 : j; inst.sel.s = 0; touch(inst); pushHist(inst, before); inst.msg = ''; redraw(inst);
  }
  /* isprekidan vodič dok se miš pomera: pokazuje gde će ploča stati */
  function guide(inst, e) {
    var svg = inst.host.querySelector('svg'), old = svg.querySelector('.gd'), g = inst.g, st = inst.st, p, j = -1, k, ln, bodyB;
    if (old) old.parentNode.removeChild(old);
    if (!inst.tool || !g || e.pointerType === 'touch') return;
    p = svgPoint(svg, e); bodyB = g.H - g.soc;
    for (k = 0; k < st.f.length; k++) if (p.x >= g.fx[k] - g.t / 2 && p.x <= g.fx[k] + g.cw[k] + g.t / 2) { j = k; break; }
    if (j < 0) return;
    ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    if (inst.tool === 'v') { var xv = g.fx[j] + clamp(r5(p.x - g.t / 2 - g.fx[j]), MINF, g.cw[j] - g.t - MINF) + g.t / 2; ln.setAttribute('x1', xv); ln.setAttribute('x2', xv); ln.setAttribute('y1', g.t); ln.setAttribute('y2', bodyB - g.t); }
    else { var yh = r10(p.y); ln.setAttribute('x1', g.fx[j]); ln.setAttribute('x2', g.fx[j] + g.cw[j]); ln.setAttribute('y1', yh); ln.setAttribute('y2', yh); }
    ln.setAttribute('class', 'gd'); svg.appendChild(ln);
  }

  /* ---------- prevlačenje pregrada i ploča ---------- */
  function svgPoint(svg, e) { var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 }; }
  function bindSvg(inst) {
    var svg = inst.host.querySelector('svg'), drag = null, SLOP = 6;   /* SLOP: dok prst/miš nije prešao ovoliko piksela, to je klik (izbor), a ne prevlačenje */
    function pick(e) {
      var t = e.target, grip = t.closest ? t.closest('[data-grip]') : null, d = t.closest ? t.closest('[data-div]') : null, sb = t.closest ? t.closest('[data-sb]') : null, g = inst.g;
      if (e.pointerType === 'touch' && !grip) return null;          /* dodir van ručice: stranica se skroluje, ništa se ne pomera */
      if (d) return { t: 'div', q: +d.getAttribute('data-div') };
      if (sb) { var pr = sb.getAttribute('data-sb').split(':'); return { t: 'sb', j: +pr[0], i: +pr[1] }; }
      return null;
    }
    svg.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var d = pick(e); if (!d) return;
      d.before = ser(inst); d.id = e.pointerId; d.x0 = e.clientX; d.y0 = e.clientY; d.moved = false; d.touch = e.pointerType === 'touch';
      if (d.t === 'sb') { inst.sel.f = d.j; inst.sel.s = d.i; }
      drag = d;
      if (!d.touch) e.preventDefault();
    });
    /* ručica na dodir zaustavlja skrol samo kad je prst baš na njoj (ploča se pomera gore-dole) */
    svg.addEventListener('touchstart', function (e) {
      var t = e.target; if (e.touches.length === 1 && t.closest && t.closest('.grip.ns') && e.cancelable) e.preventDefault();
    }, { passive: false });
    svg.addEventListener('touchmove', function (e) { if (drag && drag.moved && e.cancelable) e.preventDefault(); }, { passive: false });
    svg.addEventListener('pointermove', function (e) {
      if (!drag && inst.tool) { guide(inst, e); return; }
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (Math.sqrt(dx * dx + dy * dy) < SLOP) return;           /* još je klik */
        if (drag.touch && drag.t === 'div' && Math.abs(dy) > Math.abs(dx) * 1.2) { drag = null; return; }  /* uspravan potez na pregradi: korisnik skroluje */
        drag.moved = true; inst.drag = drag; inst.host.querySelector('.rsp').classList.remove('hint');
        try { svg.setPointerCapture(e.pointerId); } catch (x) { }
        svg.classList.add('drag');
      }
      var g = geo(inst), st = inst.st, p = svgPoint(svg, e);
      if (drag.t === 'div') {
        var q = drag.q, tot = g.cw[q] + g.cw[q + 1], nw = clamp(r5(p.x - g.t / 2 - g.fx[q]), MINF, tot - MINF), cwn = g.cw.slice(), s = 0;
        cwn[q] = nw; cwn[q + 1] = tot - nw; cwn.forEach(function (x) { s += x; });
        st.fw = cwn.map(function (x) { return x / s; });
      } else {
        var f = st.f[drag.j], z = f.z, i = drag.i, zr = zc(z, g.ih, g.t).out, yt = g.H - g.soc - g.t - zr[i].y - zr[i].h;
        var lo = Math.max(MINS, z[i].k === 'fioke' ? MINDR * z[i].n : MINS), lo2 = Math.max(MINS, z[i + 1].k === 'fioke' ? MINDR * z[i + 1].n : MINS), sum = zr[i].h + zr[i + 1].h;
        var nh = clamp(r10(p.y - g.t / 2 - yt), lo, Math.max(lo, sum - lo2));
        z[i].h = nh; z[i + 1].h = sum - nh; z[i].hu = 0; z[i + 1].hu = 0;
      }
      render(inst, 'svg');
    });
    var end = function (e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var mv = drag.moved, drag0 = drag; drag = null; inst.drag = null; svg.classList.remove('drag');
      try { svg.releasePointerCapture(e.pointerId); } catch (x) { }
      if (mv) { inst.noClick = true; setTimeout(function () { inst.noClick = false; }, 0); pushHist(inst, drag0.before); touch(inst); redraw(inst); } else if (!inst.tool) render(inst);      /* bez pomeranja: samo izbor sekcije */
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('pointerleave', function () { var o = svg.querySelector('.gd'); if (o) o.parentNode.removeChild(o); });
    svg.addEventListener('click', function (e) {
      if (inst.tool) { place(inst, e); return; }
      var dg = e.target.closest ? e.target.closest('[data-dg]') : null;
      if (dg) { var dv = dg.getAttribute('data-dg'); if (dv === 'kl') openPop(inst, { t: 'kl' }); else { inst.sel.f = +dv; inst.sel.s = 0; openPop(inst, { t: 'd', j: +dv }); } return; }
      var s = e.target.closest ? e.target.closest('[data-f]') : null; if (!s) return;
      inst.sel.f = +s.getAttribute('data-f'); var si = s.getAttribute('data-s'); inst.sel.s = si != null ? +si : 0; openPop(inst, { t: 'f' });
    });
    /* kratko isticanje ručica kad crtež prvi put dođe u vidno polje */
    var root = inst.host.querySelector('.rsp'), hinted = false;
    function hint() { if (hinted) return; hinted = true; root.classList.add('hint'); setTimeout(function () { root.classList.remove('hint'); }, 6500); }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting && x.intersectionRatio > .4) { hint(); io.disconnect(); } }); }, { threshold: [.4] }); io.observe(svg); }
    else hint();
  }

  /* ---------- montiranje ---------- */
  var SEQ = 0;
  function mount(panel) {
    var host = panel.querySelector('[data-rsp-host]'); if (!host || (INST && INST.get(panel))) return;
    var inst = { id: ++SEQ, panel: panel, host: host, st: null, sel: { f: 0, s: 0 }, touched: false, confirmed: false, showDoors: true, msg: '', dm: { side: 'L' } };
    if (INST) INST.set(panel, inst);
    host.innerHTML = '<div class="rsp" tabindex="-1"><div class="rsp-bar" aria-live="polite"></div><div class="rsp-body"><div class="rsp-draw"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Crtež fronta elementa. Dodirnite polje da ga izaberete. Povucite ručice na pregradama i pločama da ih pomerite."></svg></div><div class="rsp-c"><div class="rsp-tbh"></div><div class="rsp-pop"></div></div></div><div class="rsp-sum"></div></div>';
    inst.st = template(inst);
    host.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-a]') : null; if (!b || b.disabled) return;
      act(inst, b.getAttribute('data-a'), b);
    });
    host.addEventListener('change', function (e) {
      var t = e.target, a = t.getAttribute && t.getAttribute('data-a'); if (!a || t.tagName === 'BUTTON') return;
      act(inst, a, t);
    });
    host.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('.rsp-s li') : null; if (!li || e.target.closest('button,select,input,label')) return;
      inst.sel.s = +li.getAttribute('data-i'); render(inst);
    });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && inst.tool) { inst.tool = null; render(inst); return; }
      if (e.key === 'Escape' && inst.pop) { closePop(inst); return; }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        var tg = e.target; if (tg && /^(INPUT|TEXTAREA)$/.test(tg.tagName) && tg.type !== 'checkbox') return;
        e.preventDefault(); undo(inst);
      }
    });
    bindSvg(inst);
    var onDims = function (e) {
      if (e.target.closest && e.target.closest('.rsp')) return;
      if (val(panel, 'type') === 'Kuhinja') return;
      var k = e.target.getAttribute && e.target.getAttribute('data-field'); if (DIMK.indexOf(k) < 0) return;
      /* blur šalje 'change' bez promene vrednosti: bez ovoga bi se dugme zamenilo između pritiska i otpuštanja */
      var sig = JSON.stringify(dims(inst)); if (sig === inst.sig) return; inst.sig = sig;
      if (!inst.touched && k !== 'push' && k !== 'side') { inst.hist = []; inst.st = template(inst); inst.sel = { f: 0, s: 0 }; inst.confirmed = false; }
      render(inst); commit(inst, true);
    };
    panel.addEventListener('input', onDims); panel.addEventListener('change', onDims);
    /* količine koje se ne crtaju: tiho početna 0 (klijent ih može promeniti) */
    ['n_izvlacni', 'n_led'].forEach(function (k) { var x = panel.querySelector('[data-field="' + k + '"]'); if (x && x.value === '') x.value = '0'; });
    inst.sig = JSON.stringify(dims(inst));
    render(inst); commit(inst, false);
  }

  /* ---------- izvoz u fajl upita ---------- */
  function json(panel) {
    var inst = INST && INST.get(panel); if (!inst || !inst.confirmed) return null;
    var g = geo(inst, true), V = validate(inst, g); if (V.err.length) return null;
    var st = inst.st, clear = g.clear, s = 0, covJ = covSet(inst, g); st.fw.forEach(function (w) { s += w; });
    return {
      verzija: 1,
      broj_bez_rucki: V.c.push,
      polja: st.f.map(function (f, j) { return { sirina_mm: Math.round(g.cw[j]), delovi: f.z.map(function (q) { var d = { tip: q.k, n: q.k === 'police' || q.k === 'fioke' ? q.n : 0, visina_mm: q.h > 0 ? Math.round(q.h) : null }; if (q.k === 'fioke') { d.rucke = !(q.nr || covJ[j]); if (d.rucke) hdOut(d, q); } return d; }) }; }),
      vrata: st.kl ? [] : groups(st).map(function (q) { var r = { od: q.od, 'do': q.do, vrsta: q.v, krila: q.m, rucke: !q.nr, preko_fioka: !!groupExt(inst, q, g).cov }; if (!q.nr) hdOut(r, q); if (q.m === 1) r.sarke_strana = hingeLeft(g, q) ? 'levo' : 'desno'; return r; }),
      klizna: st.kl ? { krila: st.kl.m, ogledalo: !!st.kl.og } : null
    };
  }
  /* gotov model: spec = { f:[[[vrsta,n,visina]..]..], d:[{od,do,m}], kl:krila } */
  function setPreset(panel, spec) {
    var inst = INST && INST.get(panel); if (!inst || !spec) return;
    var f = spec.f.map(function (z) { return { z: z.map(function (q) { return sec(q[0], q[1], q[2]); }) }; }), n = f.length, i;
    var fd = f.map(function () { return { v: 'nema', m: 1 }; }), jn = []; for (i = 0; i < n - 1; i++) jn.push(false);
    (spec.d || []).forEach(function (d) { var e = d['do'] == null ? d.od : d['do']; fd[d.od] = { v: d.v || 'sarke', m: d.m || 1 }; for (i = d.od; i < e; i++) jn[i] = true; });
    inst.st = { fw: spec.w && spec.w.length === n ? spec.w.map(function (x) { return x > 0 ? x : 1; }) : f.map(function () { return 1 / n; }), f: f, fd: fd, jn: jn, kl: spec.kl ? { m: spec.kl, og: false } : null };
    inst.sel = { f: 0, s: 0 }; inst.touched = true; inst.confirmed = true; inst.msg = ''; inst.hist = []; inst.sig = JSON.stringify(dims(inst));
    render(inst); commit(inst, true);
  }
  function reset(panel) {
    var inst = INST && INST.get(panel); if (!inst) return;
    inst.sig = JSON.stringify(dims(inst)); inst.st = template(inst); inst.sel = { f: 0, s: 0 }; inst.touched = false; inst.confirmed = false; inst.msg = ''; inst.hist = [];
    render(inst); commit(inst, true);
  }
  function confirmed(panel) { var inst = INST && INST.get(panel); return !!(inst && inst.confirmed && !validate(inst, geo(inst)).err.length); }
  function focusTarget(panel) { return panel.querySelector('.rsp'); }

  window.ZSRaspored = { mount: mount, setPreset: setPreset, reset: reset, json: json, confirmed: confirmed, focusTarget: focusTarget, _zc: zc, _counts: counts, _inst: function (panel) { return INST && INST.get(panel); }, _ops: { splitFieldAt: splitFieldAt, splitSecAt: splitSecAt, geo: geo } };
})();
