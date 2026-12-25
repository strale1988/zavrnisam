/* ZavrniSam: crtež kuhinje po izgledima (front jednog zida) za narudžbinu.
   Klijent izmeri ceo zid gde ide kuhinja, pa na njemu crta donji red, gornji red i visoke elemente
   (frižider, kolona sa rernom) po frontovima. Donji i gornji red se menjaju odvojeno. Ugaoni (L) element
   se označi na levom ili desnom kraju zida, da Studio zna kako da ga učita. Drugi zid L ili U kuhinje
   je novi element (Kuhinja) u istoj narudžbini.

   Sve mere su u mm. Izvoz (elementi[].kuhinja.raspored, verzija 2), opisan u KUHINJA-FORMAT.md:
   { verzija:2, tip:"kuhinja_front", preset, zid:{sirina_mm,visina_mm,uloga},
     mere:{sokla_mm,radna_visina_mm,debljina_radne_mm,dubina_donji_mm,gornji_od_poda_mm,gornji_visina_mm,dubina_gornji_mm,
           postolje:"sokla"|"nogice", zid_levo:bool, zid_desno:bool},   // nogice = podesive nogice + sokla na klik (napred i sa strane, osim uz zid)
     ugao:{strana:"levo"|"desno"|null, donji:bool, gornji:bool},
     donji:[ {redni,tip,x_mm,sirina_mm,opcije{...},napomena} ], visoki:[ ... + visina_mm ], gornji:[ ... ],
     slobodno:{donji_mm,gornji_mm}, ukupno:{...}, aparati:[...], broj_bez_rucki }
   Browser: <script src="crtez-kuhinje.js"></script>  ->  window.ZSKuhinja */
(function () {
  'use strict';
  var INST = typeof WeakMap === 'function' ? new WeakMap() : null, UID = 0;
  var WT = 38, DG = 320, MAXM = 40, MAXLEAF = 600;
  var DIMK = ['width', 'height', 'depth', 'unit', 'sokla', 'type'];
  var DERIVED = ['n_polja', 'n_police', 'n_fioke', 'n_vrata', 'n_klizna', 'n_ogledala', 'n_staklena', 'n_sipke', 'n_push'];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function r5(v) { return Math.round(v / 5) * 5; }
  function val(p, k) { var x = p.querySelector('[data-field="' + k + '"]'); return x ? String(x.value || '').trim() : ''; }

  /* ---------- tipovi ---------- */
  var Z = window.ZSKatalog, TD = Z.TD, TV = Z.TV, TG = Z.TG, KOL = Z.KOL, SEK = Z.SEK, sekH = Z.sekH, newSek = Z.newSek, toSek = Z.toSek;

  function clsOf(t) { return (t === 'ploca' || t === 'sporet') ? 'hob' : t === 'sudopera' ? 'sink' : /^(ugao|popuna|prazno|otvoreno)$/.test(t) ? t : 'gen'; }
  var NAMES = function (m, row) { return (m.v ? TV[m.t] : row === 'g' ? TG[m.t] : TD[m.t]).n; };

  function defO(row, t, v) {
    var o = { rucke: true };
    if (row === 'd' && !v) {
      if (t === 'fioke') o.broj = 3;
      if (t === 'sudopera') { o.korito = 'jedno'; o.krila = 0; }
      if (t === 'ploca') { o.vrsta = 'indukciona'; o.ispod = 'rerna'; o.krila = 0; }
      if (t === 'sporet') { o.vrsta = 'kombinovani'; delete o.rucke; }
      if (t === 'sudomasina') { o.front = true; }
      if (t === 'frizpod') { o.front = true; }
      if (t === 'otvoreno') { o.broj = 2; delete o.rucke; }
      if (t === 'ugao') { o.ugao_tip = 'slepi'; }
      if (t === 'vrata') o.krila = 0;
      if (/^(popuna|prazno)$/.test(t)) delete o.rucke;
    } else if (v) {
      if (t === 'frizider') { o.frizider = 'ugradni'; delete o.rucke; }
      if (t === 'kolona') { o.kolona = 'rerna_mikro'; }
    } else {
      if (t === 'vrata' || t === 'staklo') o.krila = 0;
      if (t === 'police') { o.broj = 2; if (t === 'lebdeca') { o.broj = 2; delete o.rucke; } delete o.rucke; }
      if (t === 'napa') { o.napa = 'ugradna'; delete o.rucke; }
      if (/^(otvoreno|mikro|sus|popuna|prazno)$/.test(t)) delete o.rucke;
      if (t === 'ugao') o.ugao_tip = 'vrata';
    }
    return o;
  }
  function mk(row, t, w, extra, v) {
    var m = { id: 'm' + (++UID), t: t, w: w, v: !!v, o: defO(row, t, v), nap: '' };
    if (extra) for (var k in extra) m.o[k] = Array.isArray(extra[k]) ? clone(extra[k]) : extra[k];
    return m;
  }
  /* ---------- spojevi zidova (oblik kuhinje): ugaoni element se sam postavlja na krajeve zida koji se spajaju sa drugim zidom ---------- */
  function normJoints(inst) {
    var J = inst.link; if (!J) return;
    var st = inst.st;
    [['d', 900], ['g', 600]].forEach(function (z) {
      var row = z[0], R = st[row], core = R.filter(function (m) { return m.t !== 'ugao'; });
      var pool = R.filter(function (m) { return m.t === 'ugao'; });
      var first = R.length && R[0].t === 'ugao' ? R[0] : null, last = R.length > 1 && R[R.length - 1].t === 'ugao' ? R[R.length - 1] : null;
      var take = function (pref) { var i = pool.indexOf(pref); if (pref && i >= 0) { pool.splice(i, 1); return pref; } return pool.length ? pool.shift() : null; };
      var uL = null, uR = null;
      if (row === 'd') {
        if (J.levo) uL = take(first) || mk('d', 'ugao', defCW(inst, 'd', 'l'));
        if (J.desno) uR = take(last) || mk('d', 'ugao', defCW(inst, 'd', 'r'));
      } else {
        /* gornji ugaoni: sam se dodaje jednom, čim gornji red ima elemente; klijent ga može obrisati (otvoren gornji ugao) */
        st.ga = st.ga || { l: 0, r: 0 };
        if (J.levo) { uL = take(first); if (uL) st.ga.l = 1; else if (core.length && !st.ga.l) { uL = mk('g', 'ugao', defCW(inst, 'g', 'l')); st.ga.l = 1; } }
        if (J.desno) { uR = take(last); if (uR) st.ga.r = 1; else if (core.length && !st.ga.r) { uR = mk('g', 'ugao', defCW(inst, 'g', 'r')); st.ga.r = 1; } }
      }
      st[row] = (uL ? [uL] : []).concat(core, uR ? [uR] : []);
    });
  }
  function fitJoints(inst) {
    if (!inst.link) return;
    normJoints(inst); absorb(inst);
    if (inst.st.sync && inst.st.g.length) syncUpper(inst.st);
  }
  function leaves(m) { return m.o.krila ? m.o.krila : (m.w > MAXLEAF ? 2 : 1); }

  /* ---------- ugaoni (L) element: koliko se vidi na ovom zidu ----------
     Ugaoni element je JEDAN korpus koji zalazi iza ugla. Na zidu koji gledamo, deo uz ugao (dubina susednog kraka, mereno ugaono)
     zaklanja kuhinja koja se nastavlja uz drugi zid; vrata mogu samo na preostalom, vidljivom frontu.
     Isto pravilo koristi Studio (vidljiv front = krak - dubina / tan(ugao/2)). Vrata ugla (opcije.ugao_vrata, sa gledišta ovog zida):
     auto | ovde (vrata samo na ovom zidu) | drugi (vrata samo na drugom zidu) | oba | kosa */
  var UFR = 250, UMIN = 100;
  function covOf(D, ang) { var a = (ang >= 45 && ang <= 175 ? ang : 90) * Math.PI / 180; return D * (1 + Math.cos(a)) / Math.sin(a); }
  function cornerRes(w, wOther, D, ang, sel, open) {
    var cov = covOf(D, ang), fa = Math.max(0, w - cov), fb = wOther > 0 ? Math.max(0, wOther - cov) : fa, mode = sel;
    if (open) mode = 'otv';
    else if (!/^(oba|ovde|drugi|kosa)$/.test(mode || '')) mode = fa >= UFR && fb >= UFR ? 'oba' : (fa < UFR && fb < UFR ? 'kosa' : (fa >= UFR ? 'ovde' : 'drugi'));
    return { cov: Math.min(w, cov), front: fa, other: fb, mode: mode, sel: /^(oba|ovde|drugi|kosa)$/.test(sel || '') ? sel : 'auto', open: !!open };
  }
  function mirV(v) { return v === 'ovde' ? 'drugi' : v === 'drugi' ? 'ovde' : v; }
  function nbInst(inst, side) {
    if (!inst.link || !window.ZSOblik || !ZSOblik.groupOf) return null;
    var gw = ZSOblik.groupOf(inst.panel), i = gw.indexOf(inst.panel), p = gw[side === 'l' ? i - 1 : i + 1];
    return p && INST ? (INST.get(p) || null) : null;
  }
  function cornerEl(inst, row, side) {
    var R = inst.st[row]; if (!R.length || (side === 'r' && R.length < 2)) return null;
    var m = side === 'l' ? R[0] : R[R.length - 1]; return m && m.t === 'ugao' ? m : null;
  }
  function cornerInfo(inst, row, side) {
    var m = cornerEl(inst, row, side); if (!m) return null;
    var nb = nbInst(inst, side), nm = nb ? cornerEl(nb, row, side === 'l' ? 'r' : 'l') : null;
    var D = row === 'g' ? DG : ((inst.dm && inst.dm.D) || 600), ang = inst.link ? (side === 'l' ? inst.link.angL : inst.link.angR) : 90;
    return cornerRes(m.w, nm ? nm.w : 0, D, ang, m.o.ugao_vrata, row === 'g' && /^(police|lebdeca)$/.test(m.o.ugao_tip));
  }
  /* mali tlocrt ugla (pogled odozgo): gornji zid je OVAJ zid, levi je drugi zid; narandžasto = vrata, isprekidano = slepi front */
  function cornerIco(mode, on) {
    var A = mode === 'oba' || mode === 'ovde', B = mode === 'oba' || mode === 'drugi', K = mode === 'kosa';
    var dr = 'stroke="#D96B27" stroke-width="3.5" stroke-linecap="round"', bl = 'stroke="#7a838c" stroke-width="2.5" stroke-dasharray="3 3"';
    return '<svg viewBox="0 0 84 72" width="84" height="72" aria-hidden="true" focusable="false"><polygon points="5,5 80,5 80,27 27,27 27,67 5,67" fill="#e4e8ee" stroke="#1a1d21" stroke-width="1.2"/>' +
      '<line x1="5" y1="5" x2="80" y2="5" stroke="#14171c" stroke-width="3"/><line x1="5" y1="5" x2="5" y2="67" stroke="#14171c" stroke-width="3"/>' +
      (K ? '<line x1="80" y1="27" x2="27" y2="67" ' + dr + '/>' : '<line x1="27" y1="27" x2="80" y2="27" ' + (A ? dr : bl) + '/><line x1="27" y1="27" x2="27" y2="67" ' + (B ? dr : bl) + '/>') +
      '<text x="52" y="19" font-size="7.5" text-anchor="middle" fill="#14171c" font-weight="700">ovaj zid</text><text x="16" y="46" font-size="7.5" text-anchor="middle" fill="#14171c" font-weight="700" transform="rotate(-90 16 46)">drugi zid</text></svg>';
  }
  /* podrazumevana širina ugaonog elementa: dovoljno da vidljiv front bude bar 30 cm i za oštre uglove */
  function defCW(inst, row, side) {
    var D = row === 'g' ? DG : ((inst.dm && inst.dm.D) || 600), ang = inst.link ? (side === 'l' ? inst.link.angL : inst.link.angR) : 90;
    return Math.max(row === 'g' ? 600 : 900, Math.ceil((covOf(D, ang) + 300) / 50) * 50);
  }

  /* ---------- stanje i raspored po x ---------- */
  function newState() { return { d: [], g: [], m: { rad: 900, gd: 1400, gv: 720 }, zid: 'jedan', mown: false, preset: '', touched: false, confirmed: false, sync: false, pod: 'sokla', zl: false, zd: false }; }

  function subTall(a, b, tall) {
    var segs = [[a, b]];
    tall.forEach(function (t) {
      var nx = [];
      segs.forEach(function (s) {
        if (t.b <= s[0] + 0.5 || t.a >= s[1] - 0.5) { nx.push(s); return; }
        if (t.a > s[0] + 0.5) nx.push([s[0], t.a]);
        if (t.b < s[1] - 0.5) nx.push([t.b, s[1]]);
      });
      segs = nx;
    });
    return segs.filter(function (s) { return s[1] - s[0] > 0.5; });
  }
  function layout(st, W) {
    var x = 0, tall = [], i, c, gaps = [];
    st.d.forEach(function (m) { m.x = x; x += m.w; if (m.v) tall.push({ a: m.x, b: m.x + m.w }); });
    var endD = x; c = 0;
    st.g.forEach(function (m) {
      var moved = true, guard = 0;
      while (moved && guard++ < 60) {
        moved = false;
        for (i = 0; i < tall.length; i++) {
          var t = tall[i];
          if (c >= t.a - 0.5 && c < t.b - 0.5) { c = t.b; moved = true; }
          else if (c < t.a - 0.5 && c + m.w > t.a + 0.5) { c = t.b; moved = true; }
        }
      }
      m.x = c; c += m.w;
    });
    var endG = c, prev = 0;
    st.g.forEach(function (m) { if (m.x > prev + 0.5) subTall(prev, m.x, tall).forEach(function (s) { gaps.push(s); }); prev = m.x + m.w; });
    subTall(endG, Math.max(W, endG), tall).forEach(function (s) { gaps.push(s); });
    var freeG = 0; gaps.forEach(function (s) { freeG += s[1] - s[0]; });
    if (endG > W + 0.5) freeG = 0;
    return { endD: endD, endG: endG, tall: tall, gaps: gaps, freeD: Math.max(0, W - endD), freeG: freeG };
  }

  /* ---------- gotovi modeli celog zida ---------- */
  var PRESETS = [
    { k: 'linija', n: 'Kuhinja u liniji', s: 'sudopera, ploča sa rernom, fioke, gore vrata i napa' },
    { k: 'sudomasina', n: 'Sa sudomašinom', s: 'sudopera + sudomašina, gore sušilica i vrata' },
    { k: 'frizider', n: 'Sa visokim frižiderom', s: 'ugradni frižider na kraju zida' },
    { k: 'kolona', n: 'Sa kolonom (rerna + mikro)', s: 'visoka kolona, ploča sa fiokama' },
    { k: 'otvorene', n: 'Gore otvorene police', s: 'donji elementi i otvorene police gore' },
    { k: 'sporet', n: 'Sa slobodnostojećim šporetom', s: 'šporet na mestu, sudopera, fioke' },
    { k: 'bezgornjih', n: 'Samo donji elementi', s: 'bez gornjeg reda' },
    { k: 'spajz', n: 'Sa spajzom (vrata)', s: 'visoki spajz celom visinom, sa vratima' },
    { k: 'spajzpolice', n: 'Sa spajzom (police)', s: 'visoke otvorene police celom visinom' },
    { k: 'frizkol', n: 'Frižider + kolona sa rernom', s: 'ugradni frižider levo, kolona sa rernom desno' }
  ];
  function fillRow(items, W, nPost) {
    var fixed = 0, fl = [], out = [];
    items.forEach(function (e) { var m = mk('d', e[0], e[1], e[2], e[3]); if (e[4]) { m.flex = true; fl.push(m); } else fixed += m.w; out.push(m); });
    var rem = W - fixed, n = fl.length;
    if (!n) return out;
    while (n > 0 && rem / n < 200) { var rm = fl.pop(); out.splice(out.indexOf(rm), 1); n--; }
    while (n > 0 && n < 10 && rem / n > 800) { var ex = mk('d', 'vrata', 0, null); ex.flex = true; out.splice(out.length - (nPost || 0), 0, ex); fl.push(ex); n++; }
    if (!n) return out;
    var per = Math.floor(rem / n / 10) * 10, sum = 0;
    fl.forEach(function (m, i) { m.w = i === n - 1 ? Math.round(rem - sum) : per; sum += per; });
    out.forEach(function (m) { delete m.flex; });
    return out;
  }
  function baseLine(W, o) {
    o = o || {};
    var pl = o.sporet ? ['sporet', 600, null, false, false] : ['ploca', 600, { ispod: o.ispod || 'rerna' }, false, false];
    if (W < 1200) return [['vrata', 0, null, false, true]];
    if (W < 1800) return [['sudopera', 600, null, false, false], pl, ['vrata', 0, null, false, true]];
    if (W < 2600) return [['sudopera', 800, null, false, false], ['fioke', 0, null, false, true], pl];
    if (W < 3200) return o.sm ? [['sudopera', 800, null, false, false], ['sudomasina', 600, null, false, false], ['fioke', 0, null, false, true], pl, ['vrata', 0, null, false, true]] :
      [['vrata', 0, null, false, true], ['sudopera', 800, null, false, false], ['fioke', 0, null, false, true], pl];
    return o.sm ? [['vrata', 0, null, false, true], ['sudopera', 800, null, false, false], ['sudomasina', 600, null, false, false], ['fioke', 0, null, false, true], pl, ['vrata', 0, null, false, true]] :
      [['vrata', 0, null, false, true], ['sudopera', 800, null, false, false], ['fioke', 0, null, false, true], pl, ['vrata', 0, null, false, true]];
  }
  function mirror(d, style, sus) {
    var g = [];
    d.forEach(function (m) {
      if (m.v) return;
      var t = m.t, ng = null;
      if (style === 'nema') return;
      if (t === 'ploca' || t === 'sporet') ng = ['napa', {}];
      else if (t === 'ugao') ng = ['ugao', {}];
      else if (t === 'popuna' || t === 'prazno') ng = [t, {}];
      else if (t === 'otvoreno') ng = ['police', { broj: 2 }];
      else if (t === 'sudopera' && sus && m.w >= 600) ng = ['sus', {}];
      else ng = style === 'police' ? ['police', { broj: 2 }] : ['vrata', {}];
      var w = m.w, made = [];
      if ((ng[0] === 'vrata' || ng[0] === 'police') && w > 800) {
        var h1 = Math.round(w / 2 / 10) * 10; made.push(mk('g', ng[0], h1, ng[1])); made.push(mk('g', ng[0], w - h1, ng[1]));
      } else made.push(mk('g', ng[0], w, ng[1]));
      made.forEach(function (q) { q.src = m.id; q.srcC = clsOf(m.t); g.push(q); });
    });
    return g;
  }
  /* gornji red prati donji: isti redosled i iste širine, tip i opcije gornjih se zadržavaju */
  function syncUpper(st) {
    var prev = {}, out = [];
    st.g.forEach(function (q) { if (q.src) (prev[q.src] = prev[q.src] || []).push(q); });
    var pol = st.g.length > 0 && st.g.every(function (q) { return q.t === 'police'; });
    st.d.forEach(function (m) {
      if (m.v) return;
      var p = prev[m.id];
      if (!p || p[0].srcC !== clsOf(m.t)) { mirror([m], pol ? 'police' : 'vrata', false).forEach(function (q) { out.push(q); }); return; }
      var t0 = p[0], w = m.w, split = (t0.t === 'vrata' || t0.t === 'police') && w > 800, ws = [w];
      if (split) { var h1 = Math.round(w / 2 / 10) * 10; ws = [h1, w - h1]; }
      ws.forEach(function (ww, i) {
        var src = p[Math.min(i, p.length - 1)], q = { id: src.id, t: src.t, w: ww, v: false, o: clone(src.o), nap: src.nap || '', src: m.id, srcC: clsOf(m.t) };
        out.push(q);
      });
    });
    st.g = out;
  }
  /* ---------- gotovi modeli za kuhinju sa više zidova (L, U, prilagođeni) ----------
     Model je skup uloga po zidu: zid 1 / srednji zidovi / poslednji zid. Visoki element (frižider, kolona, spajz) uvek ide na slobodan kraj zida,
     nikad uz ugao, a srednji zid (ugao sa obe strane) nema visokih elemenata. Ploča za kuvanje se ne postavlja tik uz ugao ni uz visoki element. */
  var MPL = [
    { n: 'L: sudopera + ploča sa frižiderom', s: 'zid 1 sudopera, zid 2 ploča; frižider na kraju zida 2', z: [{ c: 'sud' }, { c: 'kuv', t: 'frizider' }] },
    { n: 'L: sudomašina + frižider', s: 'zid 1 sudopera i sudomašina, zid 2 ploča i frižider', z: [{ c: 'sud', sm: 1 }, { c: 'kuv', t: 'frizider' }] },
    { n: 'L: sudopera i ploča na zidu 1', s: 'zid 1 ceo radni deo, zid 2 odlaganje i kolona', z: [{ c: 'both' }, { c: 'puna', t: 'kolona' }] },
    { n: 'L: frižider i kolona', s: 'frižider na kraju zida 1, kolona sa rernom na kraju zida 2', z: [{ c: 'sud', t: 'frizider' }, { c: 'kuv', t: 'kolona' }] },
    { n: 'L: sa spajzom', s: 'zid 1 sudopera i ploča, zid 2 odlaganje i spajz', z: [{ c: 'both' }, { c: 'puna', t: 'spajz' }] },
    { n: 'L: gore otvorene police', s: 'zid 1 radni deo, zid 2 frižider; gore otvorene police', z: [{ c: 'both', g: 'police' }, { c: 'puna', t: 'frizider', g: 'police' }] },
    { n: 'L: samo donji elementi', s: 'bez gornjeg reda', z: [{ c: 'both', g: 'nema' }, { c: 'puna', t: 'frizider', g: 'nema' }] }
  ];
  var MPU = [
    { n: 'U: sudopera na sredini', s: 'zid 1 frižider, zid 2 sudopera, zid 3 ploča i kolona', z: [{ c: 'puna', t: 'frizider' }, { c: 'sud', sm: 1 }, { c: 'kuv', t: 'kolona' }] },
    { n: 'U: ploča na sredini', s: 'zid 1 sudopera i frižider, zid 2 ploča, zid 3 odlaganje i kolona', z: [{ c: 'sud', t: 'frizider' }, { c: 'kuv' }, { c: 'puna', t: 'kolona' }] },
    { n: 'U: sudopera i ploča na krakovima', s: 'zid 1 sudopera, zid 2 odlaganje, zid 3 ploča i frižider', z: [{ c: 'sud' }, { c: 'puna' }, { c: 'kuv', t: 'frizider' }] },
    { n: 'U: sa spajzom', s: 'zid 1 spajz, zid 2 sudopera i sudomašina, zid 3 ploča i frižider', z: [{ c: 'puna', t: 'spajz' }, { c: 'sud', sm: 1 }, { c: 'kuv', t: 'frizider' }] },
    { n: 'U: gore otvorene police', s: 'radni deo na sredini, gore otvorene police', z: [{ c: 'puna', t: 'frizider', g: 'police' }, { c: 'both', g: 'police' }, { c: 'puna', t: 'kolona', g: 'police' }] },
    { n: 'U: samo donji elementi', s: 'bez gornjeg reda', z: [{ c: 'puna', t: 'frizider', g: 'nema' }, { c: 'both', g: 'nema' }, { c: 'puna', t: 'kolona', g: 'nema' }] }
  ];
  function mList(n) { return n === 2 ? MPL : n >= 3 ? MPU : []; }
  function wallRole(P, i, n) {
    var z = P.z;
    if (i === 0) return z[0];
    if (i === n - 1) return z[z.length - 1];
    if (i === 1 && z.length > 2) return z[1];
    return { c: 'puna', g: (z[1] || z[0]).g };
  }
  function tallItem(t, H) {
    var vis = Math.min(2120, H - 60);
    if (t === 'frizider') return ['frizider', 600, { frizider: 'ugradni', visina: 1780 }, true, false];
    if (t === 'kolona') return ['kolona', 600, { kolona: 'rerna_mikro', visina: vis }, true, false];
    if (t === 'spajz') return ['kolona', 600, { kolona: 'sekcije', sek: [{ t: 'vrata', h: 0 }], visina: vis }, true, false];
    return null;
  }
  function baseRole(W, r, hasTall, side) {
    var F = function (t) { return [t, 0, null, false, true]; }, S = W < 1800 ? 600 : 800, c = r.c, sink = ['sudopera', S, null, false, false], sm = ['sudomasina', 600, null, false, false], hob = ['ploca', 600, { ispod: hasTall ? 'fioke' : 'rerna' }, false, false];
    if (c === 'puna') return W < 1200 ? [F('vrata')] : W < 2400 ? [F('vrata'), F('fioke')] : [F('vrata'), F('fioke'), F('vrata')];
    if (c === 'sud') {
      if (W < 700) return [F('vrata')];
      var a = [sink]; if (r.sm && W >= 1500) a.push(sm);
      if (W < 1500) return a.concat([F('vrata')]);
      if (W < 2400) return a.concat([F('fioke')]);
      return [F('vrata')].concat(a, [F('fioke')]);
    }
    if (c === 'kuv') return W < 900 ? [F('vrata')] : W >= 1200 ? [F('fioke'), hob, F('vrata')] : side && side.levo && !side.desno ? [F('fioke'), hob] : [hob, F('fioke')];
    /* both: sudopera + ploča, ploča se ne postavlja na kraj zida */
    if (W < 1500) return [F('vrata')];
    if (W < 1900) return [sink, hob, F('vrata')];
    var b = [sink]; if (r.sm && W >= 2600) b.push(sm);
    return b.concat([F('fioke'), hob, F('vrata')]);
  }
  function buildRole(r, W, H, side) {
    side = side || {};
    var both = !!(side.levo && side.desno), pre = [], post = [], tall = null;
    var need = r.c === 'kuv' ? 600 + 1500 : r.c === 'both' ? 600 + 1500 : 600 + 600;
    if (r.t && !both && W >= need) tall = tallItem(r.t, H);
    if (tall) { if (side.levo) post.push(tall); else pre.push(tall); }
    var extra = tall ? tall[1] : 0;
    var d = apartHob(fillRow(pre.concat(baseRole(W - extra, r, !!tall, side), post), W, post.length));
    /* fioke uz ugao na oba zida bi se pri otvaranju sudarile (tačka 52d): na ovom zidu prvi element uz ugao dobija vrata */
    if (r.nfl && side.levo && d.length && d[0].t === 'fioke') d[0] = mk('d', 'vrata', d[0].w, null);
    if (r.nfr && side.desno && d.length && d[d.length - 1].t === 'fioke') d[d.length - 1] = mk('d', 'vrata', d[d.length - 1].w, null);
    var g = r.g === 'nema' ? [] : mirror(d, r.g === 'police' ? 'police' : 'vrata', !!r.sm);
    return { d: d, g: g };
  }
  /* ---------- šta model obećava i šta je stvarno napravljeno (tačka 52a) ---------- */
  var IME = { sudopera: 'sudopera', sudomasina: 'sudomašina', ploca: 'ploča za kuvanje', sporet: 'šporet', frizider: 'frižider', kolona: 'kolona sa rernom', spajz: 'spajz' };
  function promised(key) {
    if (!key || key === 'prazno') return [];
    if (key.charAt(0) === '{') {
      var r = JSON.parse(key), a = r.c === 'sud' ? ['sudopera'] : r.c === 'kuv' ? ['ploca'] : r.c === 'both' ? ['sudopera', 'ploca'] : [];
      if (r.sm) a.push('sudomasina');
      if (r.t) a.push(r.t);
      return a;
    }
    var base = [key === 'sporet' ? 'sporet' : 'ploca', 'sudopera'];
    var more = { sudomasina: ['sudomasina'], frizider: ['frizider'], kolona: ['kolona'], spajz: ['spajz'], spajzpolice: ['spajz'], frizkol: ['frizider', 'kolona'] };
    return base.concat(more[key] || []);
  }
  function missing(want, d) {
    var have = {};
    d.forEach(function (m) { var k = m.t === 'kolona' && m.o && m.o.kolona === 'sekcije' ? 'spajz' : m.t; have[k] = (have[k] || 0) + 1; });
    return want.filter(function (k) { if (have[k]) { have[k]--; return false; } return true; }).map(function (k) { return IME[k]; });
  }
  /* probno slaganje jednog zida, bez menjanja onoga što kupac vidi */
  function sim(inst, key) {
    var t = { panel: inst.panel, link: inst.link, dm: dims(inst), presetKey: key, st: newState(), f: inst.f };
    t.st.zid = inst.st.zid; applyBuild(t); return t.st.d;
  }
  /* uloge po zidovima; ako visoki element ne staje na svoj zid, proba se drugi krajnji zid */
  function plan(insts, P) {
    var n = insts.length, roles = insts.map(function (x, q) { return wallRole(P, q, n); });
    function miss(rs) {
      var want = [], d = [];
      rs.forEach(function (r, q) { var k = JSON.stringify(r); want = want.concat(promised(k)); d = d.concat(sim(insts[q], k)); });
      return missing(want, d);
    }
    if (insts.some(function (x) { return !dims(x).ok; })) return { roles: roles, miss: [] };
    var best = { roles: roles, miss: miss(roles) };
    function drawerCorners(rs) {
      var ds = rs.map(function (r, q) { return sim(insts[q], JSON.stringify(r)); }), core = function (d) { return d.filter(function (m) { return m.t !== 'ugao'; }); };
      for (var q = 1; q < n; q++) {
        var a = core(ds[q - 1]), b = core(ds[q]);
        if (!a.length || !b.length) continue;
        var ta = a[a.length - 1].t, tb = b[0].t, cab = function (t) { return t === 'fioke' || t === 'vrata'; };
        if (cab(ta) && cab(tb) && (ta === 'fioke' || tb === 'fioke')) { if (ta === 'fioke') rs[q - 1].nfr = 1; if (tb === 'fioke') rs[q].nfl = 1; }
      }
      return rs;
    }
    [0, n - 1].forEach(function (from) {
      [0, n - 1].forEach(function (to) {
        if (!best.miss.length || from === to || !roles[from].t || roles[to].t) return;
        var rs = roles.map(clone); rs[to].t = rs[from].t; delete rs[from].t;
        var m = miss(rs); if (!m.length) best = { roles: rs, miss: m };
      });
    });
    best.roles = drawerCorners(best.roles);
    return best;
  }
  /* ploča ne stoji tik uz visoki element ako fioke mogu da stanu između (tačka 52b) */
  function apartHob(d) {
    var tall = function (m) { return m && (m.t === 'kolona' || m.t === 'frizider'); };
    for (var i = 0; i < d.length; i++) {
      if (d[i].t !== 'ploca') continue;
      var j = tall(d[i + 1]) ? i - 1 : tall(d[i - 1]) ? i + 1 : -1;
      if (j >= 0 && d[j] && d[j].t === 'fioke') { var x = d[i]; d[i] = d[j]; d[j] = x; break; }
    }
    return d;
  }
  function build(key, W, H, side) {
    /* „Napravi mi raspored“ (kuhinja-raspored.js): gotov spisak donjih i visokih elemenata jednog zida */
    if (key && key.charAt(0) === 'a') {
      var A = JSON.parse(key.slice(1)), ad = A.items.map(function (e) { return mk('d', e[0], e[1], e[2], e[3]); }), ag = mirror(ad, 'vrata', A.sm);
      /* bez nape iznad ploče ne stoji ništa */
      if (!A.napa) ag.forEach(function (q) { if (q.t === 'napa') { q.t = 'prazno'; q.o = defO('g', 'prazno'); } });
      return { d: ad, g: ag };
    }
    if (key && key.charAt(0) === '{') return buildRole(JSON.parse(key), W, H, side);
    var d = [], g = [], items, tw = 0, o = { sm: false };
    var big = W >= 2400;
    if (key === 'prazno' || !key) return { d: [], g: [] };
    if (key === 'sudomasina') o.sm = true;
    if (key === 'sporet') o.sporet = true;
    if (key === 'kolona') o.ispod = 'fioke';
    var pre = [], post = [];
    if (key === 'frizider' && W >= 1800) pre.push(['frizider', 600, { frizider: 'ugradni', visina: 1780 }, true, false]);
    if (key === 'kolona' && W >= 1800) post.push(['kolona', 600, { kolona: 'rerna_mikro', visina: Math.min(2120, H - 60) }, true, false]);
    if (key === 'ugaoL' && W >= 1800) post.push(['ugao', 900, null, false, false]);
    if (key === 'spajz' && W >= 1800) pre.push(['kolona', 600, { kolona: 'sekcije', sek: [{ t: 'vrata', h: 0 }], visina: Math.min(2120, H - 60) }, true, false]);
    if (key === 'spajzpolice' && W >= 1800) pre.push(['kolona', 600, { kolona: 'sekcije', sek: [{ t: 'police', n: 5, h: 0 }], visina: Math.min(2120, H - 60) }, true, false]);
    if (key === 'frizkol' && W >= 2600) {
      pre.push(['frizider', 600, { frizider: 'ugradni', visina: 1780 }, true, false]);
      post.push(['kolona', 600, { kolona: 'rerna_mikro', visina: Math.min(2120, H - 60) }, true, false]);
      o.ispod = 'fioke';
    }
    /* kuhinja sa više zidova: visoki element ide na slobodan kraj zida (dalje od ugla), a srednji zid ga nema */
    if (side && side.levo && side.desno) { pre = []; post = []; }
    else if (side && side.levo && !post.length) { post = pre; pre = []; }
    else if (side && side.desno && !pre.length) { pre = post; post = []; }
    var fixedExtra = 0;
    pre.concat(post).forEach(function (e) { fixedExtra += e[1]; });
    items = pre.concat(baseLine(W - fixedExtra, o), post);
    if (key === 'kolona' && !post.length) items = baseLine(W, o);
    if (key === 'frizkol' && !post.length) items = baseLine(W, o);
    d = apartHob(fillRow(items, W, post.length));
    if (key === 'bezgornjih') g = [];
    else if (key === 'otvorene') g = mirror(d, 'police', false);
    else g = mirror(d, 'vrata', key === 'sudomasina');
    return { d: d, g: g };
  }

  /* ---------- ulaz iz forme i brojevi ---------- */
  function dims(inst) {
    var p = inst.panel, K = val(p, 'unit') === 'mm' ? 1 : 10;
    var num = function (k) { var v = parseFloat(val(p, k).replace(',', '.')); return isNaN(v) ? 0 : v * K; };
    var W = num('width'), H = num('height'), D = num('depth'), sk = num('sokla');
    if (!(sk > 0)) sk = 100;
    return { W: W, H: H, D: D, sk: sk, K: K, ok: W > 0 && H > 0 };
  }
  function counts(st) {
    var c = { polja: 0, police: 0, fioke: 0, vrata: 0, klizna: 0, ogledala: 0, staklena: 0, push: 0 };
    function add(m, row) {
      var o = m.o, L, rk = o.rucke !== false;
      function dr(n) { c.fioke += n; if (!rk) c.push += n; }
      function dv(n) { c.vrata += n; if (!rk) c.push += n; }
      switch (m.t) {
        case 'vrata': case 'sudopera': L = leaves(m); if (row === 'g' && m.t === 'vrata') dv(L); else dv(L); break;
        case 'staklo': c.staklena += leaves(m); break;
        case 'fioke': dr(o.broj || 3); break;
        case 'ploca': if (o.ispod === 'rerna') dr(1); else if (o.ispod === 'fioke') dr(3); else dv(leaves(m)); break;
        case 'kargo': dv(1); break;
      case 'otvoreno': case 'police': case 'lebdeca': c.police += o.broj || 0; break;
        case 'ugao': if (row === 'g' && o.ugao_tip === 'lebdeca') c.police += o.broj || 2; else dv(2); break;
        case 'klapna': dv(1); break;
        case 'kolona':
          if (o.kolona === 'sekcije') {
            (o.sek || []).forEach(function (q) {
              if (q.t === 'fioke') dr(q.n || 2); else if (q.t === 'vrata') dv(leaves(m)); else if (q.t === 'police') c.police += q.n || 0;
            });
          } else if (o.kolona === 'rerna_mikro') { dr(1); dv(1); } else if (o.kolona === 'rerna') { dr(1); dv(1); } else if (o.kolona === 'rerna_fioke') dr(3);
          else if (o.kolona === 'mikro') dv(2); else if (o.kolona === 'ostava') dv(leaves(m) * 2); else if (o.kolona === 'ostava_police') c.police += 4;
          break;
        default: break;
      }
    }
    st.d.forEach(function (m) { c.polja++; add(m, 'd'); });
    st.g.forEach(function (m) { add(m, 'g'); });
    c.polja = Math.max(1, c.polja);
    return c;
  }
  function aparati(st) {
    var a = {}, add = function (x) { a[x] = 1; };
    st.d.forEach(function (m) {
      if (m.t === 'sudopera') add('Sudopera');
      if (m.t === 'ploca') { add('Šporet / ploča za kuvanje'); if (m.o.ispod === 'rerna') add('Rerna'); }
      if (m.t === 'sporet') add('Šporet / ploča za kuvanje');
      if (m.t === 'sudomasina') add('Sudomašina');
      if (m.t === 'frizpod') add('Frižider');
      if (m.t === 'frizider') { add('Frižider'); add('Visoki element'); }
      if (m.t === 'kolona') {
        add('Visoki element');
        if (m.o.kolona === 'sekcije') (m.o.sek || []).forEach(function (q) {
          if (q.t === 'rerna') add('Rerna'); if (q.t === 'mikro') add('Mikrotalasna'); if (q.t === 'kafa') add('Aparat za kafu');
          if (q.t === 'frizider') add('Frižider'); if (q.t === 'zamrzivac') add('Zamrzivač');
        });
        else { if (/rerna/.test(m.o.kolona)) add('Rerna'); if (/mikro/.test(m.o.kolona)) add('Mikrotalasna'); }
      }
    });
    st.g.forEach(function (m) { if (m.t === 'napa') add('Napa'); if (m.t === 'mikro') add('Mikrotalasna'); });
    return Object.keys(a);
  }

  /* ---------- provera ---------- */
  function validate(inst) {
    var st = inst.st, D = inst.dm, err = [], warn = [], L = inst.lay = layout(st, D.W), M = st.m, i;
    var fm = function (v) { return inst.f(v); };
    if (!D.ok) { err.push('Upišite dužinu i visinu zida u koraku „Dimenzije“.'); return { err: err, warn: warn, c: counts(st), L: L }; }
    if (!st.d.length && !st.g.length) err.push('Dodajte bar jedan element na zid.');
    var nema = !st.touched && inst.presetKey ? missing(promised(inst.presetKey), st.d) : [];
    if (nema.length) err.push('Gotov model za ove mere ne može da smesti: ' + nema.join(', ') + '. Izaberite drugi model ili uredite zid ručno.');
    if (L.endD > D.W + 0.5) err.push('Donji red je za ' + fm(L.endD - D.W) + ' duži od zida. Smanjite neki element.');
    if (L.endG > D.W + 0.5) err.push('Gornji red (zajedno sa visokim elementima) je za ' + fm(L.endG - D.W) + ' duži od zida.');
    if (st.d.length > MAXM || st.g.length > MAXM) err.push('Najviše ' + MAXM + ' elemenata po redu.');
    if (M.rad < D.sk + 400 || M.rad > 1100) err.push('Visina radne ploče mora biti između ' + fm(D.sk + 400) + ' i ' + fm(1100) + '.');
    if (st.g.length) {
      if (M.gd < M.rad + 300) err.push('Gornji elementi su preniski: najmanje ' + fm(300) + ' iznad radne ploče.');
      if (M.gd + M.gv > D.H + 0.5) err.push('Gornji elementi (' + fm(M.gd + M.gv) + ' od poda) viši su od zida (' + fm(D.H) + ').');
      if (M.gv < 200) err.push('Visina gornjih elemenata je premala.');
    }
    var uD = -1, uG = -1;
    st.d.forEach(function (m, k) {
      var n = NAMES(m, 'd') + ' ' + (k + 1);
      if (m.t !== 'popuna' && m.w < 150) err.push('Donji ' + n + ' je preuzak (najmanje ' + fm(150) + ').');
      if (m.w > 1500) err.push('Donji ' + n + ' je preširok (najviše ' + fm(1500) + ').');
      if (m.v && m.o.visina > D.H + 0.5) err.push(NAMES(m, 'd') + ' je viši od zida.');
      if (m.v && m.o.visina < 1200) err.push(NAMES(m, 'd') + ': visina je premala za visoki element.');
      if (m.v && m.t === 'kolona' && m.o.kolona === 'sekcije') {
        var av = m.o.visina - D.sk, fx = 0, au = 0;
        (m.o.sek || []).forEach(function (q) { var hh = sekH(q); if (hh > 0) fx += hh; else au++; });
        if (!(m.o.sek || []).length) err.push('Kolona ' + (k + 1) + ': dodajte bar jednu sekciju.');
        else if (fx > av + 0.5) err.push('Kolona ' + (k + 1) + ': sekcije su za ' + fm(fx - av) + ' više od visine kolone. Smanjite sekcije ili povećajte visinu.');
        else if (au && (av - fx) / au < 150) err.push('Kolona ' + (k + 1) + ': za sekcije „automatski“ ostaje premalo visine (' + fm((av - fx) / au) + ').');
        else if (!au && av - fx > 0.5) warn.push('Kolona ' + (k + 1) + ': slobodno ' + fm(av - fx) + ' visine. Jednu sekciju (npr. vrata) ostavite na „automatski“.');
      }
      if (m.t === 'ugao') { if (k !== 0 && k !== st.d.length - 1) err.push('Ugaoni (L) element mora biti na levom ili desnom kraju zida.'); else uD = k === 0 ? 'levo' : 'desno'; if (inst.link && !(k === 0 ? inst.link.levo : inst.link.desno)) err.push('Na ovom kraju zida se kuhinja ne nastavlja uz drugi zid, ugaoni element nije potreban.'); }
      if (m.t === 'sudopera' && m.w < 500) warn.push('Sudopera je uska (' + fm(m.w) + '), proverite širinu korita.');
      if (m.t === 'ploca' && (m.w < 450 || m.w > 900)) warn.push('Ploča za kuvanje je obično široka 450–900 mm.');
      if (m.t === 'sudomasina' && m.w !== 450 && m.w !== 600) warn.push('Sudomašina je obično široka 450 ili 600 mm.');
    });
    st.g.forEach(function (m, k) {
      var n = NAMES(m, 'g') + ' ' + (k + 1);
      if (m.t !== 'popuna' && m.w < 150) err.push('Gornji ' + n + ' je preuzak (najmanje ' + fm(150) + ').');
      if (m.w > 1500) err.push('Gornji ' + n + ' je preširok (najviše ' + fm(1500) + ').');
      if (m.t === 'ugao') { if (k !== 0 && k !== st.g.length - 1) err.push('Ugaoni (L) gornji element mora biti na kraju zida.'); else uG = k === 0 ? 'levo' : 'desno'; }
    });
    if (!inst.link && uD && uG && uD !== -1 && uG !== -1 && uD !== uG) err.push('Ugaoni element gore i dole mora biti na istom kraju zida.');
    if (!inst.link && uG !== -1 && uD === -1) warn.push('Gore je ugaoni (L) element, a dole ga nema. Dodajte i donji ugaoni element.');
    if (inst.link) { if (inst.link.levo && !(st.d.length && st.d[0].t === 'ugao')) err.push('Ugaoni element na levom kraju nedostaje.'); if (inst.link.desno && !(st.d.length && st.d[st.d.length - 1].t === 'ugao')) err.push('Ugaoni element na desnom kraju nedostaje.'); }
    [['d', 'Donji'], ['g', 'Gornji']].forEach(function (rw) {
      ['l', 'r'].forEach(function (sd) {
        var ci = cornerInfo(inst, rw[0], sd); if (!ci || ci.open) return;
        var wm = cornerEl(inst, rw[0], sd).w, doors = ci.mode === 'oba' || ci.mode === 'ovde' || ci.mode === 'kosa';
        if (ci.front < UMIN) err.push(rw[1] + ' ugaoni element je preuzak: od ' + fm(wm) + ' njegove širine ' + fm(ci.cov) + ' zaklanja kuhinja koja se nastavlja uz drugi zid, pa ostaje samo ' + fm(ci.front) + ' fronta. Uvećajte ga na bar ' + fm(Math.ceil((ci.cov + 300) / 50) * 50) + '.');
        else if (ci.front < UFR && doors) warn.push(rw[1] + ' ugaoni element: vidljivi front na ovom zidu je samo ' + fm(ci.front) + ', pa su vrata uska. Izaberite slepi front ili kosa vrata, ili uvećajte element.');
      });
    });
    if (L.freeD > 0.5) warn.push('Donji red: slobodno ' + fm(L.freeD) + ' zida (dodajte popunu ili uvećajte element, ili ostavite, pa će Studio predložiti rešenje).');
    if (st.g.length && L.freeG > 0.5 && L.endG <= D.W + 0.5) warn.push('Gornji red: slobodno ' + fm(L.freeG) + ' zida.');
    return { err: err, warn: warn, c: counts(st), L: L, ugao: inst.link ? (inst.link.levo && inst.link.desno ? 'oba' : inst.link.levo ? 'levo' : inst.link.desno ? 'desno' : null) : (uD !== -1 ? uD : (uG !== -1 ? uG : null)) };
  }

  /* ---------- izvoz ---------- */
  function optsOut(m) {
    var o = clone(m.o), r = {}, k;
    if (m.t === 'vrata' || m.t === 'staklo' || m.t === 'sudopera' || (m.t === 'ploca' && o.ispod === 'vrata') || m.t === 'ugao' || (m.t === 'kolona' && /ostava$/.test(o.kolona || ''))) o.krila = leaves(m);
    if (m.t === 'ugao' && m.t) o.krila = 2;
    for (k in o) if (k !== 'visina') r[k] = o[k]; if (r.rucke === false) { delete r.rucka_tip; delete r.rucka_boja; }
    if (m.t === 'ugao') r.ugao_vrata = o.ugao_vrata || 'auto';
    if (m.t === 'kolona' && o.kolona === 'sekcije') {
      r.sekcije = Z.razradi(o.sek || [], o.visina || 0, m.sk || 0);
      delete r.sek;
    }
    return r;
  }
  function modOut(m, k, sk) {
    m.sk = sk || 0;
    var r = { redni: k + 1, tip: m.t, x_mm: Math.round(m.x), sirina_mm: Math.round(m.w), opcije: optsOut(m), napomena: m.nap || '' };
    if (m.v) { r.visoki = true; r.visina_mm = Math.round(m.o.visina); }
    return r;
  }
  function exportSt(inst, V) {
    var st = inst.st, D = inst.dm, M = st.m, c = V.c, L = V.L;
    var tall = st.d.filter(function (m) { return m.v; }), low = st.d.filter(function (m) { return !m.v; });
    return {
      verzija: 2, tip: 'kuhinja_front', preset: inst.presetName || '',
      zid: inst.link ? { sirina_mm: Math.round(D.W), visina_mm: Math.round(D.H), uloga: inst.link.uloga, redni: inst.link.redni, od: inst.link.od } : { sirina_mm: Math.round(D.W), visina_mm: Math.round(D.H), uloga: st.zid },
      mere: { sokla_mm: Math.round(D.sk), radna_visina_mm: Math.round(M.rad), debljina_radne_mm: WT, dubina_donji_mm: Math.round(D.D) || 600, gornji_od_poda_mm: st.g.length ? Math.round(M.gd) : null, gornji_visina_mm: st.g.length ? Math.round(M.gv) : null, dubina_gornji_mm: DG, postolje: st.pod === 'nogice' ? 'nogice' : 'sokla', zid_levo: st.pod === 'nogice' && !!st.zl, zid_desno: st.pod === 'nogice' && !!st.zd },
      ugao: { strana: V.ugao === 'oba' ? null : (V.ugao || null), levo: !!(inst.link && inst.link.levo), desno: !!(inst.link && inst.link.desno), levo_deg: inst.link && inst.link.levo ? inst.link.angL : null, desno_deg: inst.link && inst.link.desno ? inst.link.angR : null, donji: st.d.some(function (m) { return m.t === 'ugao'; }), gornji: st.g.some(function (m) { return m.t === 'ugao'; }) },
      donji: low.map(function (m) { return modOut(m, st.d.indexOf(m), D.sk); }),
      visoki: tall.map(function (m) { return modOut(m, st.d.indexOf(m), D.sk); }),
      gornji: st.g.map(function (m, k) { return modOut(m, k, D.sk); }),
      gornji_prati_donje: !!st.sync,
      slobodno: { donji_mm: Math.round(L.freeD), gornji_mm: Math.round(L.freeG) },
      ukupno: { polja: c.polja, police: c.police, fioke: c.fioke, vrata: c.vrata, staklena: c.staklena },
      aparati: aparati(st), broj_bez_rucki: c.push
    };
  }
  function sceneOf(R) {
    var d = (R.donji || []).concat(R.visoki || []).map(function (m) {
      var o = Object.assign({}, m.opcije || {}, m.visoki ? { visina: m.visina_mm } : {});
      if (o.sekcije) { o.sek = o.sekcije.map(function (q) { return { t: q.tip, h: q.visina_mm, n: q.broj }; }); delete o.sekcije; }
      return { x: m.x_mm, w: m.sirina_mm, t: m.tip, v: !!m.visoki, o: o };
    });
    var g = (R.gornji || []).map(function (m) { return { x: m.x_mm, w: m.sirina_mm, t: m.tip, v: false, o: m.opcije || {} }; });
    var M = R.mere || {};
    return { W: R.zid.sirina_mm, H: R.zid.visina_mm, sk: M.sokla_mm || 100, rad: M.radna_visina_mm || 900, gd: M.gornji_od_poda_mm || 1400, gv: M.gornji_visina_mm || 720, dd: M.dubina_donji_mm || 600, d: d, g: g, ugaoL: !!(R.ugao && (R.ugao.levo || R.ugao.strana === 'levo')), ugaoR: !!(R.ugao && (R.ugao.desno || R.ugao.strana === 'desno')), angL: R.ugao && R.ugao.levo_deg, angR: R.ugao && R.ugao.desno_deg };
  }

  /* ---------- crtež (SVG front zida) ---------- */
  var SVGSEQ = 0;
  function numFmt(mm, K) { var v = K === 1 ? Math.round(mm) : Math.round(mm) / 10; return String(v).replace('.', ','); }
  function sceneLive(inst) {
    var st = inst.st, D = inst.dm, M = st.m;
    var L = st.d.length && st.d[0].t === 'ugao' || st.g.length && st.g[0].t === 'ugao';
    var R = st.d.length && st.d[st.d.length - 1].t === 'ugao' || st.g.length && st.g[st.g.length - 1].t === 'ugao';
    return { W: D.W, H: D.H, sk: D.sk, rad: M.rad, gd: M.gd, gv: M.gv, dd: (D.D || 600), ci: { dl: cornerInfo(inst, 'd', 'l'), dr: cornerInfo(inst, 'd', 'r'), gl: cornerInfo(inst, 'g', 'l'), gr: cornerInfo(inst, 'g', 'r') }, d: st.d, g: st.g, ugaoL: !!L, ugaoR: !!R, goL: inst.link && inst.link.levo ? inst.link.redni - 2 : null, goR: inst.link && inst.link.desno ? inst.link.redni : null, redni: inst.link && inst.link.od > 1 ? inst.link.redni : 0, od: inst.link ? inst.link.od : 1, angL: inst.link && inst.link.angL, angR: inst.link && inst.link.angR, nbL: inst.link && inst.link.nbL, nbR: inst.link && inst.link.nbR, gaps: inst.lay ? inst.lay.gaps : [], endD: inst.lay ? inst.lay.endD : 0 };
  }
  function draw(S, opt) {
    opt = opt || {};
    var mini = !!opt.mini, W = S.W, H = S.H, sk = S.sk, rad = S.rad, K = opt.K || 10, id = 'kh' + (++SVGSEQ);
    var fs = mini ? Math.max(34, Math.round(Math.max(W, H) * 0.0165)) : Math.max(64, Math.round(Math.max(W, H) * 0.031)), gh = mini ? 300 : 520, o = [];
    var sp, side2, dimL = !S.ugaoL, sp = Math.round(fs * 1.35), side2 = Math.round(60 + 3 * sp + fs * 0.9 + 30),
      ML = mini ? 30 : (dimL ? side2 : 150), MR = mini ? 30 : (dimL ? 150 : side2), MT = mini ? 30 : Math.round(120 + fs * 0.95 + 30), MB = mini ? 30 : Math.round(120 + fs * 0.95 + fs * 0.7 + 50);
    if (S.ugaoL) ML += gh; if (S.ugaoR) MR += gh;
    var yK = H - rad + WT, yB = H - sk, hK = yB - yK, gTop = H - S.gd - S.gv, gBot = H - S.gd, hG = S.gv;
    var hasG = S.g && S.g.length;
    o.push('<svg xmlns="http://www.w3.org/2000/svg" class="khsvg" viewBox="' + (-ML) + ' ' + (-MT) + ' ' + (W + ML + MR) + ' ' + (H + MT + MB) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Crtež fronta zida sa kuhinjom. Dodirnite element da ga izaberete."' + (mini ? ' aria-hidden="true"' : '') + '>');
    o.push('<defs><pattern id="' + id + 'h" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="40" class="khh"/></pattern></defs>');
    o.push('<rect class="kw" x="0" y="0" width="' + W + '" height="' + H + '"/>');
    /* L: kuhinja se nastavlja uz drugi zid */
    function ghost(x0, side) {
      var gi = side === 'l' ? S.goL : S.goR, nb = side === 'l' ? S.nbL : S.nbR, go = !mini && gi != null && gi >= 0;
      o.push('<g class="kgh' + (go ? ' kgo' : '') + '"' + (go ? ' data-kgo="' + gi + '" role="button" tabindex="0"' : '') + '>' + (go ? '<title>Otvori ' + nb + '</title>' : '') + '<rect x="' + x0 + '" y="' + (H - rad) + '" width="' + gh + '" height="' + rad + '" fill="url(#' + id + 'h)" class="kghr"/>');
      if (hasG) o.push('<rect x="' + x0 + '" y="' + gTop + '" width="' + gh + '" height="' + hG + '" fill="url(#' + id + 'h)" class="kghr"/>');
      if (!mini) {
        var nbT = side === 'l' ? S.nbL : S.nbR, angT = side === 'l' ? S.angL : S.angR, gfs = (fs * 0.72).toFixed(0), gx = x0 + gh / 2;
        o.push('<text class="kt kgt" x="' + gx + '" y="' + (H - rad - fs * 1.7) + '" text-anchor="middle" font-size="' + gfs + '">' + (nbT ? 'uz ' + nbT + (go ? ' ›' : '') : 'nastavak zida') + '</text>' +
          '<text class="kt kgt" x="' + gx + '" y="' + (H - rad - fs * 0.7) + '" text-anchor="middle" font-size="' + gfs + '">' + (angT ? 'ugao ' + angT + '°' : 'uz drugi zid') + '</text>');
      }
      o.push('</g>');
    }
    if (S.ugaoL) ghost(-gh, 'l'); if (S.ugaoR) ghost(W, 'r');
    function R(x, y, w, h, c) { return '<rect class="' + (c || 'kfr') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '"/>'; }
    function Ln(x1, y1, x2, y2, c) { return '<line class="' + (c || 'kl') + '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>'; }
    function T(x, y, s, sz, c, an) { return '<text class="' + (c || 'kt') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (an || 'middle') + '" font-size="' + (sz || fs * 0.78).toFixed(0) + '">' + esc(s) + '</text>'; }
    function C(x, y, r, c) { return '<circle class="' + (c || 'kk') + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '"/>'; }
    function hv(x, y, len) { return Ln(x, y, x, y + len, 'khd'); }
    function hh(x, y, len) { return Ln(x - len / 2, y, x + len / 2, y, 'khd'); }
    /* ručke: false = bez ručica, inače { ht, hb } (vrsta i boja). Šipka ostaje kao do sada, ostalo crta hdKit */
    function rkOf(o) { return o.rucke === false ? false : { ht: o.rucka_tip || '', hb: o.rucka_boja || '' }; }
    function hdKit(rk, rx, ry, rw, rh, door, top, hxs) {
      var Z = window.ZSRucke, id = Z ? Z.norm(rk.ht) : 'sipka'; if (id === 'sipka') return '';
      var hex = Z.boja(rk.hb).hex, st = ' style="fill:' + hex + '"', P2 = Z.get(id), vh = P2.vh || 24;
      function rc(x, y, w, h, c) { return '<rect class="' + c + '"' + st + ' x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '"/>'; }
      if (id === 'gombica') return '<circle class="khknob"' + st + ' cx="' + (door ? hxs : rx + rw / 2).toFixed(1) + '" cy="' + (door ? (top === 'mid' ? ry + rh / 2 : top ? ry + 50 : ry + rh - 50) : ry + Math.min(40, rh * 0.3)).toFixed(1) + '" r="15"/>';
      if (id === 'skoljka') return door ? '<rect class="khshell" x="' + (hxs - 14).toFixed(1) + '" y="' + (top === 'mid' ? ry + rh / 2 - 50 : top ? ry + 20 : ry + rh - 120).toFixed(1) + '" width="28" height="100"/>' : '<rect class="khshell" x="' + (rx + rw / 2 - 50).toFixed(1) + '" y="' + (ry + Math.min(20, rh * 0.2)).toFixed(1) + '" width="100" height="30"/>';
      var kr = id === 'iv-rucka', L;
      if (door && (top === 'mid' || rh >= 1200)) { L = kr ? Math.min(200, rh - 40) : rh; return rc(hxs > rx + rw / 2 ? rx + rw - vh : rx, ry + (rh - L) / 2, vh, L, 'khprof'); }
      L = kr ? Math.min(200, rw - 40) : rw;
      return rc(!kr ? rx : !door ? rx + (rw - L) / 2 : hxs > rx + rw / 2 ? rx + rw - 20 - L : rx + 20, top === false && door ? ry + rh - vh : ry, L, vh, 'khprof');
    }
    function doors(x, y, w, h, n, rk, top, cls) {
      var g = 3, lw = (w - g * (n + 1)) / n, s = '', i, hx;
      for (i = 0; i < n; i++) {
        var rx = x + g + i * (lw + g); s += R(rx, y + g, lw, h - 2 * g, cls || 'kfr');
        if (rk) {
          hx = (n === 1 || i % 2 === 0) ? rx + lw - 34 : rx + 34; if (n === 1) hx = rx + lw - 34;
          if (rk.ht && rk.ht !== 'sipka') s += hdKit(rk, rx, y + g, lw, h - 2 * g, 1, top, hx);
          else s += hv(hx, top === 'mid' ? y + h / 2 - 75 : top ? y + g + 40 : y + h - g - 40 - 150, 150);
        }
      }
      return s;
    }
    function drawers(x, y, w, h, n, rk) {
      var g = 3, dh = (h - g * (n + 1)) / n, s = '', i;
      for (i = 0; i < n; i++) { var ry = y + g + i * (dh + g); s += R(x + g, ry, w - 2 * g, dh); if (rk) s += (rk.ht && rk.ht !== 'sipka') ? hdKit(rk, x + g, ry, w - 2 * g, dh, 0) : hh(x + w / 2, ry + Math.min(40, dh * 0.3), Math.min(w * 0.5, 260)); }
      return s;
    }
    function oven(x, y, w, h) {
      var g = 3, s = R(x + g, y + g, w - 2 * g, h - 2 * g, 'kap');
      s += R(x + w * 0.12, y + h * 0.3, w * 0.76, h * 0.56, 'kwin');
      s += C(x + w * 0.25, y + h * 0.15, 11) + C(x + w * 0.5, y + h * 0.15, 11) + C(x + w * 0.75, y + h * 0.15, 11);
      return s;
    }
    function micro(x, y, w, h) {
      var g = 3, s = R(x + g, y + g, w - 2 * g, h - 2 * g, 'kap');
      s += R(x + w * 0.08, y + h * 0.16, w * 0.62, h * 0.68, 'kwin');
      s += Ln(x + w * 0.78, y + h * 0.25, x + w * 0.9, y + h * 0.25) + C(x + w * 0.84, y + h * 0.62, 12);
      return s;
    }
    function tall(m, k) {
      var x = m.x, w = m.w, vis = m.o.visina || 2000, yT = H - vis, free = /^slobodnostojeci/.test(m.o.frizider || ''), two = !/^(ugradni|slobodnostojeci_samo)$/.test(m.o.frizider || 'ugradni'), yE = free ? H - 20 : H - sk, h = yE - yT, s = '', hy;
      if (m.t === 'frizider') {
        var sp = yT + h * 0.64;
        s += R(x + 3, yT + 3, w - 6, h - 6, 'kap');
        if (two) s += Ln(x + 3, sp, x + w - 3, sp) + hv(x + w - 40, sp - 190, 160) + hv(x + w - 40, sp + 30, 90);
        else s += hv(x + w - 40, yT + h * 0.35, 200);
        if (!mini) s += T(x + w / 2, yT + h * 0.3, 'Frižider', fs * 0.72);
        if (!free) { /* sokla ispod ugradnog */ }
        return s;
      }
      if (m.o.kolona === 'sekcije') {
        var SK = m.o.sek || [], av = h, fx = 0, au = 0, yy = yT, hh2, q2, ii, rkk = m.o.rucke !== false;
        SK.forEach(function (q) { var z = sekH(q); if (z > 0) fx += z; else au++; });
        var ah = au ? Math.max(0, (av - fx) / au) : 0;
        for (ii = 0; ii < SK.length; ii++) {
          q2 = SK[ii]; hh2 = sekH(q2) > 0 ? sekH(q2) : ah; if (hh2 < 20) continue;
          if (yy + hh2 > yE + 0.5) hh2 = Math.max(0, yE - yy);
          if (q2.t === 'vrata') s += doors(x, yy, w, hh2, w > MAXLEAF ? 2 : 1, rkk, SK.length === 1 || hh2 > 1500 ? 'mid' : (ii === SK.length - 1 ? true : false));
          else if (q2.t === 'fioke') s += drawers(x, yy, w, hh2, q2.n || 2, rkk);
          else if (q2.t === 'rerna') s += oven(x, yy, w, hh2);
          else if (q2.t === 'mikro') s += micro(x, yy, w, hh2);
          else if (q2.t === 'kafa') { s += R(x + 3, yy + 3, w - 6, hh2 - 6, 'kap') + R(x + w * 0.14, yy + hh2 * 0.2, w * 0.5, hh2 * 0.55, 'kwin') + C(x + w * 0.8, yy + hh2 * 0.3, 11) + C(x + w * 0.8, yy + hh2 * 0.55, 11); if (!mini && hh2 > 300) s += T(x + w / 2, yy + hh2 * 0.9, 'Kafa', fs * 0.55); }
          else if (q2.t === 'frizider' || q2.t === 'zamrzivac') {
            var spl = yy + hh2 * (q2.t === 'frizider' && hh2 > 1000 ? 0.7 : 1);
            s += R(x + 3, yy + 3, w - 6, hh2 - 6, 'kap');
            if (q2.t === 'frizider' && hh2 > 1000) s += Ln(x + 3, spl, x + w - 3, spl) + hv(x + w - 40, yy + hh2 * 0.12, 160) + hv(x + w - 40, spl + 30, 90);
            else s += hv(x + w - 40, yy + 40, Math.min(160, hh2 * 0.4));
            if (!mini) s += T(x + w / 2, yy + hh2 * 0.4, q2.t === 'frizider' ? 'Frižider' : 'Zamrzivač', fs * 0.62);
          }
          else if (q2.t === 'police') { s += R(x + 3, yy + 3, w - 6, hh2 - 6, 'kin'); var nn2 = Math.max(0, q2.n || 0), jj; for (jj = 1; jj <= nn2; jj++) s += Ln(x + 3, yy + hh2 * jj / (nn2 + 1), x + w - 3, yy + hh2 * jj / (nn2 + 1), 'kshl'); }
          yy += hh2;
        }
        if (yy < yE - 0.5) s += '<rect class="kgap" x="' + x + '" y="' + yy + '" width="' + w + '" height="' + (yE - yy) + '" fill="url(#' + id + 'h)"/>';
        return s;
      }
      var kc = m.o.kolona || 'rerna_mikro', y = yE, sec = [];
      if (kc === 'rerna_mikro') sec = [['f', 280], ['o', 600], ['m', 380], ['v', 0]];
      else if (kc === 'rerna') sec = [['f', 280], ['o', 600], ['v', 0]];
      else if (kc === 'rerna_fioke') sec = [['f', 250], ['f', 250], ['o', 600], ['v', 0]];
      else if (kc === 'mikro') sec = [['v', 700], ['m', 380], ['v', 0]];
      else if (kc === 'ostava') sec = [['v', Math.max(300, rad - sk)], ['v', 0]];
      else sec = [['p', 0]];
      var used = 0; sec.forEach(function (q) { used += q[1]; });
      var rest = Math.max(0, h - used);
      sec.forEach(function (q) {
        var qh = q[1] || rest; if (qh < 40) return; y -= qh;
        if (q[0] === 'f') s += drawers(x, y, w, qh, 1, rkOf(m.o));
        else if (q[0] === 'o') s += oven(x, y, w, qh);
        else if (q[0] === 'm') s += micro(x, y, w, qh);
        else if (q[0] === 'v') s += doors(x, y, w, qh, w > MAXLEAF ? 2 : 1, rkOf(m.o), q === sec[sec.length - 1]);
        else { s += R(x + 3, yT + 3, w - 6, h - 6, 'kin'); var nn = Math.max(2, Math.floor(h / 380)), j; for (j = 1; j <= nn; j++) s += Ln(x + 3, yT + h * j / (nn + 1), x + w - 3, yT + h * j / (nn + 1), 'kshl'); }
      });
      return s;
    }
    /* ugaoni element: zaklonjen deo uz ugao (nastavlja se uz drugi zid) + vidljiv front sa vratima ili slepom blendom */
    function cdoors(x, y, w, h, n, rk, top, hl) {
      var g = 3, lw = (w - g * (n + 1)) / n, s = '', i;
      for (i = 0; i < n; i++) {
        var rx = x + g + i * (lw + g); s += R(rx, y + g, lw, h - 2 * g, 'kfr');
        if (rk && rk.ht && rk.ht !== 'sipka') s += hdKit(rk, rx, y + g, lw, h - 2 * g, 1, top, (n === 1 ? hl : i % 2 === (hl ? 1 : 0)) ? rx + 34 : rx + lw - 34); else if (rk) s += hv((n === 1 ? hl : i % 2 === (hl ? 1 : 0)) ? rx + 34 : rx + lw - 34, top ? y + g + 40 : y + h - g - 40 - 150, 150);
      }
      return s;
    }
    function cornerDraw(m, k, row, y, h, rk) {
      var arr = row === 'g' ? S.g : S.d, x = m.x, w = m.w, s = '', j;
      var side = k === 0 && !(arr.length === 1 && !S.ugaoL && S.ugaoR) ? 'l' : 'r';
      var info = (S.ci && S.ci[row + side]) || cornerRes(w, 0, row === 'g' ? DG : (S.dd || 600), side === 'l' ? S.angL : S.angR, m.o.ugao_vrata, row === 'g' && /^(police|lebdeca)$/.test(m.o.ugao_tip));
      var cov = info.cov, fw = w - cov, fx = side === 'l' ? x + cov : x, cx = side === 'l' ? x : x + w - cov, md = info.mode, top = row === 'd';
      if (cov > 0.5) s += R(cx, y, cov, h, 'kcov') + '<rect x="' + cx.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + cov.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="url(#' + id + 'h)" class="kghr"/>' + Ln(side === 'l' ? cx + cov : cx, y, side === 'l' ? cx + cov : cx, y + h, 'kdi');
      if (fw < 5) return s;
      var tp = m.o.ugao_tip;
      if (md === 'otv' && row === 'g' && tp === 'lebdeca') {
        var nl = m.o.broj || 2; for (j = 0; j < nl; j++) s += R(fx, y + j * (h - 36) / Math.max(1, nl - 1), fw, 36);
      } else if (md === 'otv') {
        s += R(fx + 3, y + 3, fw - 6, h - 6, 'kin'); for (j = 1; j <= 2; j++) s += Ln(fx + 3, y + h * j / 3, fx + fw - 3, y + h * j / 3, 'kshl');
      } else if (md === 'drugi') {
        s += R(fx + 3, y + 3, fw - 6, h - 6, 'kap'); if (!mini && fw >= 220) s += T(fx + fw / 2, y + h * 0.3, 'slepi front', fs * 0.55, 'kt kmut');
      } else if (md === 'kosa') {
        s += cdoors(fx, y, fw, h, 1, rk, top, side === 'l') + Ln(fx + 3, y + 3, fx + fw - 3, y + h - 3, 'kdi');
      } else if (tp === 'fioke' && row === 'd') {
        s += drawers(fx, y, fw, h, 2, rk);
      } else {
        var n = Math.max(1, Math.ceil(fw / MAXLEAF));
        s += n === 1 ? cdoors(fx, y, fw, h, 1, rk, top, side === 'l') : doors(fx, y, fw, h, n, rk, top);
      }
      if (md !== 'otv') {
        var br = Math.min(fw * 0.2, row === 'd' ? 55 : 45);
        s += C(fx + fw / 2, y + h / 2, br, 'kbadge') + T(fx + fw / 2, y + h / 2 + fs * 0.3, 'L', fs * 0.9, 'ktb');
        if (!mini && fw >= 200) s += T(fx + fw / 2, y + h / 2 + br + fs * 0.95, (tp === 'karusel' && row === 'd' ? 'karusel · ' : '') + 'front ' + numFmt(info.front, K), fs * 0.55, 'kt kmut');
      }
      return s;
    }
    function lower(m, k) {
      var x = m.x, w = m.w, y = yK, h = hK, rk = rkOf(m.o), s = '', n;
      switch (m.t) {
        case 'vrata': s += doors(x, y, w, h, leaves(m), rk, true); break;
        case 'kargo': s += doors(x, y, w, h, 1, rk, true); break;
        case 'fioke': s += drawers(x, y, w, h, m.o.broj || 3, rk); break;
        case 'sudopera':
          s += doors(x, y, w, h, leaves(m), rk, true);
          s += R(x + w * 0.1, H - rad + 5, w * (m.o.korito === 'sa_ocedivacem' ? 0.5 : 0.8), WT - 10, 'ksink');
          if (m.o.korito === 'dvostruko') s += Ln(x + w * 0.5, H - rad + 5, x + w * 0.5, H - rad + WT - 5, 'kl');
          if (m.o.korito === 'sa_ocedivacem') { s += R(x + w * 0.62, H - rad + 5, w * 0.28, WT - 10, 'ksink'); }
          var tx = x + w * (m.o.korito === 'sa_ocedivacem' ? 0.7 : 0.5);
          s += '<path class="khd" fill="none" d="M' + tx + ' ' + (H - rad) + ' V' + (H - rad - 230) + ' H' + (tx + 100) + ' V' + (H - rad - 190) + '"/>';
          break;
        case 'ploca':
          s += R(x + w * 0.08, H - rad - 14, w * 0.84, 14, 'khob');
          if (m.o.ispod === 'rerna') { var oh = Math.min(h * 0.62, 600); s += oven(x, y, w, oh) + drawers(x, y + oh, w, h - oh, 1, rk); }
          else if (m.o.ispod === 'fioke') s += drawers(x, y, w, h, 3, rk);
          else s += doors(x, y, w, h, leaves(m), rk, true);
          break;
        case 'sporet':
          s += R(x + 3, H - 850, w - 6, 850 - 20, 'kap') + R(x + w * 0.1, H - 850 + 220, w * 0.8, 400, 'kwin') + R(x + w * 0.08, H - 864, w * 0.84, 14, 'khob');
          s += C(x + w * 0.25, H - 850 + 110, 13) + C(x + w * 0.5, H - 850 + 110, 13) + C(x + w * 0.75, H - 850 + 110, 13);
          if (!mini) s += T(x + w / 2, H - 850 + 750, 'Šporet', fs * 0.7);
          break;
        case 'sudomasina':
          s += R(x + 3, y + 3, w - 6, h - 6, m.o.front === false ? 'kap' : 'kfr');
          s += Ln(x + 3, y + h * 0.14, x + w - 3, y + h * 0.14) + (m.o.front === false ? '' : hh(x + w / 2, y + h * 0.07, Math.min(260, w * 0.5)));
          if (!mini) s += T(x + w / 2, y + h * 0.58, w >= 500 ? 'Sudomašina' : 'SM', fs * 0.68);
          break;
        case 'frizpod':
          s += R(x + 3, y + 3, w - 6, h - 6, 'kap') + Ln(x + 3, y + h * 0.72, x + w - 3, y + h * 0.72) + hv(x + w - 38, y + h * 0.12, 140);
          if (!mini) s += T(x + w / 2, y + h * 0.4, 'Frižider', fs * 0.68);
          break;
        case 'otvoreno':
          s += R(x + 3, y + 3, w - 6, h - 6, 'kin'); n = m.o.broj || 2;
          for (var j = 1; j <= n; j++) s += Ln(x + 3, y + h * j / (n + 1), x + w - 3, y + h * j / (n + 1), 'kshl');
          break;
        case 'ugao': s += cornerDraw(m, k, 'd', y, h, rk); break;
        case 'popuna': s += R(x, y, w, h, 'kpop') + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#' + id + 'h)" class="kghr"/>'; break;
        case 'prazno': s += R(x + 3, y + 3, w - 6, h - 6, 'kemp'); if (!mini) s += T(x + w / 2, y + h / 2, 'Prazno', fs * 0.62, 'kt kmut'); break;
        default: break;
      }
      return s;
    }
    function upper(m, k) {
      var x = m.x, w = m.w, y = gTop, h = hG, rk = rkOf(m.o), s = '', n, j;
      switch (m.t) {
        case 'vrata': s += doors(x, y, w, h, leaves(m), rk, false); break;
        case 'staklo':
          s += doors(x, y, w, h, leaves(m), rk, false, 'kgl');
          s += Ln(x + 3, y + h * 0.5, x + w - 3, y + h * 0.5, 'kshl');
          break;
        case 'lebdeca': n = m.o.broj || 2; for (j = 0; j < n; j++) s += R(x, y + j * (h - 36) / Math.max(1, n - 1), w, 36); break;
        case 'police':
          s += R(x + 3, y + 3, w - 6, h - 6, 'kin'); n = m.o.broj || 2;
          for (j = 1; j <= n; j++) s += Ln(x + 3, y + h * j / (n + 1), x + w - 3, y + h * j / (n + 1), 'kshl');
          break;
        case 'otvoreno': s += R(x + 3, y + 3, w - 6, h - 6, 'kin'); break;
        case 'klapna':
          s += R(x + 3, y + 3, w - 6, h - 6) + (rk ? hh(x + w / 2, y + h - 40, Math.min(260, w * 0.5)) : '');
          s += '<path class="kl" fill="none" d="M' + (x + w / 2 - 70) + ' ' + (y + 90) + ' l70 -45 l70 45"/>';
          break;
        case 'napa':
          if (m.o.napa === 'dekorativna') {
            var bh = Math.min(300, h * 0.5);
            s += '<polygon class="kfr" points="' + (x + 3) + ',' + (gBot - 3) + ' ' + (x + w - 3) + ',' + (gBot - 3) + ' ' + (x + w * 0.7) + ',' + (gBot - bh) + ' ' + (x + w * 0.3) + ',' + (gBot - bh) + '"/>';
            s += R(x + w * 0.3, 0, w * 0.4, gBot - bh, 'kfr');
          } else if (m.o.napa === 'izvlacna') {
            var ph = Math.min(170, h * 0.3);
            s += R(x + 3, y + 3, w - 6, h - ph - 6) + hh(x + w / 2, y + h - ph - 40, Math.min(240, w * 0.5)) + R(x + 3, y + h - ph, w - 6, ph - 3, 'kap');
            for (j = 1; j < 4; j++) s += Ln(x + 20, y + h - ph + ph * j / 4, x + w - 20, y + h - ph + ph * j / 4, 'kshl');
          } else {
            s += R(x + 3, y + 3, w - 6, h - 6) ;
            var ph2 = Math.min(190, h * 0.3);
            s += R(x + 3, y + h - ph2, w - 6, ph2 - 3, 'kap');
            for (j = 1; j < 4; j++) s += Ln(x + 20, y + h - ph2 + ph2 * j / 4, x + w - 20, y + h - ph2 + ph2 * j / 4, 'kshl');
          }
          if (!mini && m.o.napa !== 'dekorativna') s += T(x + w / 2, y + h * 0.4, 'Napa', fs * 0.68);
          break;
        case 'mikro':
          s += R(x + 3, y + 3, w - 6, h - 6, 'kin') + micro(x + 25, y + h / 2 - 150, w - 50, 300);
          break;
        case 'sus':
          s += R(x + 3, y + 3, w - 6, h - 6, 'kin');
          for (j = 1; j < 7; j++) s += Ln(x + 3 + (w - 6) * j / 7, y + 30, x + 3 + (w - 6) * j / 7, y + h - 30, 'kshl');
          break;
        case 'ugao': s += cornerDraw(m, k, 'g', y, h, rk); break;
        case 'popuna': s += R(x, y, w, h, 'kpop') + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#' + id + 'h)" class="kghr"/>'; break;
        case 'prazno': s += R(x + 3, y + 3, w - 6, h - 6, 'kemp'); break;
        default: break;
      }
      return s;
    }
    /* sokla i radna ploča (samo ispod donjih elemenata koji ih imaju) */
    var runs = [], cur = null;
    S.d.forEach(function (m) {
      var has = !m.v && m.t !== 'sporet' && m.t !== 'prazno';
      if (has) { if (cur && Math.abs(cur.b - m.x) < 1) cur.b = m.x + m.w; else { cur = { a: m.x, b: m.x + m.w }; runs.push(cur); } } else cur = null;
    });
    var sokR = [], c2 = null;
    S.d.forEach(function (m) {
      var has = !m.v && m.t !== 'sporet' && m.t !== 'prazno' && m.t !== 'popuna';
      if (has) { if (c2 && Math.abs(c2.b - m.x) < 1) c2.b = m.x + m.w; else { c2 = { a: m.x, b: m.x + m.w }; sokR.push(c2); } } else c2 = null;
    });
    sokR.forEach(function (r) { o.push(R(r.a, yB, r.b - r.a, sk, 'ksok')); });
    S.d.forEach(function (m, k) {
      if (m.v && !/^slobodnostojeci/.test(m.o.frizider || '')) o.push(R(m.x, H - sk, m.w, sk, 'ksok'));
    });
    /* slobodan prostor */
    if (S.endD < W - 0.5) o.push('<rect class="kgap" x="' + S.endD + '" y="' + yK + '" width="' + (W - S.endD) + '" height="' + hK + '" fill="url(#' + id + 'h)"/>');
    (S.gaps || []).forEach(function (s) { if (hasG) o.push('<rect class="kgap" x="' + s[0] + '" y="' + gTop + '" width="' + (s[1] - s[0]) + '" height="' + hG + '" fill="url(#' + id + 'h)"/>'); });
    runs.forEach(function (r) { o.push(R(r.a, H - rad, r.b - r.a, WT, 'kwtp')); });
    var selR = opt.sel ? opt.sel.r : '', selI = opt.sel ? opt.sel.i : -1;
    function grp(m, k, row, body, bx, by, bw, bh) {
      var on = selR === row && selI === k, ds = dekStyle(m);
      return '<g class="km' + (on ? ' sel' : '') + (ds ? ' ov-f' : '') + '"' + (ds ? ' style="' + ds + '"' : '') + ' data-r="' + row + '" data-i="' + k + '"><rect class="hit" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '"/>' + body + (on ? '<rect class="ksel" x="' + (bx - 4) + '" y="' + (by - 4) + '" width="' + (bw + 8) + '" height="' + (bh + 8) + '"/>' : '') + '</g>';
    }
    S.g.forEach(function (m, k) { o.push(grp(m, k, 'g', upper(m, k), m.x, m.t === 'napa' && m.o.napa === 'dekorativna' ? 0 : gTop, m.w, m.t === 'napa' && m.o.napa === 'dekorativna' ? gBot : hG)); });
    S.d.forEach(function (m, k) {
      if (m.v) { var yT = H - (m.o.visina || 2000); o.push(grp(m, k, 'd', tall(m, k), m.x, yT, m.w, H - yT)); }
      else if (m.t === 'sporet') o.push(grp(m, k, 'd', lower(m, k), m.x, H - 870, m.w, 870));
      else o.push(grp(m, k, 'd', lower(m, k), m.x, yK - (m.t === 'sudopera' ? 240 : m.t === 'ploca' ? 20 : 0) - WT, m.w, hK + WT + (m.t === 'sudopera' ? 240 : m.t === 'ploca' ? 20 : 0)));
    });
    o.push(Ln(-ML * 0.2, H, W + MR * 0.2, H, 'kfl'));
    if (!mini) {
      /* kote */
      var dy = H + 70;
      S.d.forEach(function (m) {
        o.push(Ln(m.x, H + 30, m.x, H + 110, 'kdm'));
        if (m.w >= fs * 1.7) o.push(T(m.x + m.w / 2, dy + fs * 0.95, numFmt(m.w, K), fs * 0.82, 'kd'));
      });
      if (S.d.length) o.push(Ln(S.d[S.d.length - 1].x + S.d[S.d.length - 1].w, H + 30, S.d[S.d.length - 1].x + S.d[S.d.length - 1].w, H + 110, 'kdm'));
      if (S.endD < W - 0.5) o.push(T(S.endD + (W - S.endD) / 2, dy + fs * 0.95, 'slobodno ' + numFmt(W - S.endD, K), fs * 0.7, 'kd kmut'));
      var gy = Math.min(gTop, S.d.reduce(function (a, m) { return m.v ? Math.min(a, H - (m.o.visina || 2000)) : a; }, gTop)) - 30;
      S.g.forEach(function (m) { if (m.w >= fs * 1.7) o.push(T(m.x + m.w / 2, (hasG ? gTop : 0) - 26, numFmt(m.w, K), fs * 0.82, 'kd')); });
      S.d.forEach(function (m) { if (m.v && m.w >= fs * 1.7) o.push(T(m.x + m.w / 2, H - (m.o.visina || 2000) - 26, numFmt(m.w, K), fs * 0.82, 'kd')); });
      /* ukupno zid */
      o.push(Ln(0, -90, W, -90, 'kdl') + Ln(0, -120, 0, -60, 'kdm') + Ln(W, -120, W, -60, 'kdm') + T(W / 2, -110, (S.redni ? 'zid ' + S.redni + ' od ' + S.od + ': ' : 'zid ') + numFmt(W, K), fs * 0.95, 'kd kdb'));
      /* visine */
      var xs = dimL ? -60 : W + 60, sg = dimL ? -1 : 1, an = 'middle';
      function vd(x, y1, y2, label) {
        var r = [Ln(x, y1, x, y2, 'kdl'), Ln(x - 20, y1, x + 20, y1, 'kdm'), Ln(x - 20, y2, x + 20, y2, 'kdm')];
        r.push('<text class="kd" font-size="' + (fs * 0.82).toFixed(0) + '" text-anchor="middle" transform="translate(' + (sg < 0 ? x - 18 : x + fs * 0.8 + 6) + ' ' + ((y1 + y2) / 2) + ') rotate(-90)">' + esc(label) + '</text>');
        return r.join('');
      }
      o.push(vd(xs, H - rad, H, numFmt(rad, K)));
      if (hasG) { o.push(vd(xs + sg * sp, H - S.gd, H, numFmt(S.gd, K))); o.push(vd(xs + sg * 2 * sp, gTop, gBot, numFmt(S.gv, K))); }
      o.push(vd(xs + sg * 3 * sp, 0, H, numFmt(H, K)));
      o.push(T(dimL ? -ML + 14 : W + MR - 14, H + MB - 34, 'mere u ' + (K === 1 ? 'mm' : 'cm'), fs * 0.7, 'kt kmut', dimL ? 'start' : 'end'));
    }
    o.push('</svg>');
    return o.join('');
  }

  /* ---------- paleta elemenata (gotovi elementi i aparati) ---------- */
  var PAL = {
    d: [
      { g: 'Osnovni elementi', i: [
        { l: 'Korpa 150 mm', t: 'kargo', w: 150 }, { l: 'Korpa 200 mm', t: 'kargo', w: 200 }, { l: 'Korpa 300 mm', t: 'kargo', w: 300 }, { l: 'Vrata', t: 'vrata', w: 600 }, { l: 'Fioke (3)', t: 'fioke', w: 600 }, { l: 'Otvorene police', t: 'otvoreno', w: 600 },
        { l: 'Popuna', t: 'popuna', w: 50 }, { l: 'Prazan prostor', t: 'prazno', w: 600 }] },
      { g: 'Sudopera i pranje', i: [
        { l: 'Sudopera (jedno korito)', t: 'sudopera', w: 600, o: { korito: 'jedno' } },
        { l: 'Sudopera + oceđivač', t: 'sudopera', w: 1000, o: { korito: 'sa_ocedivacem' } },
        { l: 'Sudopera (dvostruko)', t: 'sudopera', w: 900, o: { korito: 'dvostruko' } },
        { l: 'Sudomašina 60', t: 'sudomasina', w: 600 }, { l: 'Sudomašina 45', t: 'sudomasina', w: 450 }] },
      { g: 'Šporet, ploča i rerna', i: [
        { l: 'Ploča + rerna ispod', t: 'ploca', w: 600, o: { ispod: 'rerna' } },
        { l: 'Ploča + fioke ispod', t: 'ploca', w: 600, o: { ispod: 'fioke' } },
        { l: 'Ploča + vrata ispod', t: 'ploca', w: 600, o: { ispod: 'vrata' } },
        { l: 'Šporet slobodnostojeći', t: 'sporet', w: 600 }] },
      { g: 'Frižider i visoki elementi', i: [
        { l: 'Podpultni frižider', t: 'frizpod', w: 600 },
        { l: 'Visoki frižider (ugradni)', t: 'frizider', w: 600, v: 1, o: { frizider: 'ugradni', visina: 1780 } },
        { l: 'Visoki frižider + zamrzivač (ugradni)', t: 'frizider', w: 600, v: 1, o: { frizider: 'ugradni_zamrzivac', visina: 1780 } },
        { l: 'Visoki frižider + zamrzivač (slobodnostojeći)', t: 'frizider', w: 600, v: 1, o: { frizider: 'slobodnostojeci', visina: 1850 } },
        { l: 'Frižider bez zamrzivača (slobodnostojeći)', t: 'frizider', w: 600, v: 1, o: { frizider: 'slobodnostojeci_samo', visina: 1450 } },
        { l: 'Kolona: rerna + mikrotalasna', t: 'kolona', w: 600, v: 1, o: { kolona: 'rerna_mikro' } },
        { l: 'Kolona: rerna', t: 'kolona', w: 600, v: 1, o: { kolona: 'rerna' } },
        { l: 'Kolona: ostava (vrata)', t: 'kolona', w: 600, v: 1, o: { kolona: 'ostava' } },
        { l: 'Kolona: ostava (police)', t: 'kolona', w: 600, v: 1, o: { kolona: 'ostava_police' } }] },
      { g: 'Celom visinom (spajz, ugradni aparati)', i: [
        { l: 'Spajz: vrata celom visinom', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2120, sek: [{ t: 'vrata', h: 0 }] } },
        { l: 'Spajz: otvorene police celom visinom', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2120, sek: [{ t: 'police', n: 5, h: 0 }] } },
        { l: 'Spajz: vrata + fioke dole', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2120, sek: [{ t: 'vrata', h: 0 }, { t: 'fioke', n: 2, h: 500 }] } },
        { l: 'Ugradni frižider + vrata iznad', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2300, sek: [{ t: 'vrata', h: 0 }, { t: 'frizider', h: 1780 }] } },
        { l: 'Ugradni frižider + zamrzivač', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2500, sek: [{ t: 'vrata', h: 0 }, { t: 'frizider', h: 1220 }, { t: 'zamrzivac', h: 880 }] } },
        { l: 'Ugradna rerna + mikro + vrata iznad', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2120, sek: [{ t: 'vrata', h: 0 }, { t: 'mikro', h: 380 }, { t: 'rerna', h: 600 }, { t: 'fioke', n: 1, h: 280 }] } },
        { l: 'Kolona po sekcijama (sami slažete)', t: 'kolona', w: 600, v: 1, o: { kolona: 'sekcije', visina: 2120, sek: [{ t: 'vrata', h: 0 }] } }] }
    ],
    g: [
      { g: 'Osnovni elementi', i: [
        { l: 'Vrata', t: 'vrata', w: 600 }, { l: 'Staklena vrata', t: 'staklo', w: 600 }, { l: 'Otvorene police', t: 'police', w: 600 }, { l: 'Lebdeće police', t: 'lebdeca', w: 600 },
        { l: 'Otvorena niša', t: 'otvoreno', w: 600 }, { l: 'Podizna vrata', t: 'klapna', w: 800 },
        { l: 'Popuna', t: 'popuna', w: 50 }, { l: 'Prazan prostor', t: 'prazno', w: 600 }] },
      { g: 'Napa i ugradno', i: [
        { l: 'Napa (ugradna)', t: 'napa', w: 600, o: { napa: 'ugradna' } }, { l: 'Napa (izvlačna)', t: 'napa', w: 600, o: { napa: 'izvlacna' } },
        { l: 'Napa (dekorativna)', t: 'napa', w: 600, o: { napa: 'dekorativna' } },
        { l: 'Mikrotalasna (niša)', t: 'mikro', w: 600 }, { l: 'Sušilica sudova', t: 'sus', w: 600 }] }
    ]
  };

  /* ---------- UI ---------- */
  function selCtrl(label, key, cur, opts, extra) {
    return '<label class="kh-f">' + label + '<select data-o="' + key + '"' + (extra || '') + '>' + opts.map(function (p) { return '<option value="' + p[0] + '"' + (String(p[0]) === String(cur) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select></label>';
  }
  function chk(label, key, on) { return '<label class="kh-c"><input type="checkbox" data-o="' + key + '"' + (on ? ' checked' : '') + '> ' + label + '</label>'; }
  function getSel(inst) {
    var s = inst.sel, L = inst.st[s.r]; return (s.i >= 0 && s.i < L.length) ? L[s.i] : null;
  }
  function lockedU(inst, m, row, k) { return !!(inst.link && m && m.t === 'ugao' && ((k === 0 && inst.link.levo) || (k === inst.st[row].length - 1 && inst.link.desno))); }
  function modLabel(inst, m, row, k) { return (k + 1) + '. ' + NAMES(m, row) + ' · ' + inst.f(m.w); }

  function optsHtml(inst) {
    var st = inst.st, s = inst.sel, row = s.r, L = st[row], m = getSel(inst), h = '', V = inst.V, u = inst.dm.K === 1 ? 'mm' : 'cm';
    if (inst.palOpen) {
      h += '<div class="kh-pal"><div class="kh-ph"><strong>Šta dodajete u ' + (row === 'd' ? 'donji' : 'gornji') + ' red?</strong><button type="button" data-a="palx" class="lnk">Zatvori</button></div>';
      PAL[row].forEach(function (grp, gi) {
        h += '<div class="kh-pg"><span class="rsp-st">' + grp.g + '</span><div class="kh-pb">' + grp.i.map(function (it, ii) { return '<button type="button" data-a="padd" data-gi="' + gi + '" data-ii="' + ii + '">' + esc(it.l) + '</button>'; }).join('') + '</div></div>';
      });
      if (inst.link) h += '<p class="rsp-hint">' + (inst.link.levo || inst.link.desno ? 'Ugaoni element se sam postavlja na mestu gde se zid spaja sa drugim zidom.' : 'Ovaj zid se ne spaja ni sa jednim drugim zidom, pa ugaoni element nije potreban.') + '</p>';
      else h += '<div class="kh-pg"><span class="rsp-st">Ugaoni (L) element</span><div class="kh-pb"><button type="button" data-a="ugao" data-v="levo">L na levom kraju zida</button><button type="button" data-a="ugao" data-v="desno">L na desnom kraju zida</button></div><p class="rsp-hint">L element je ugao gde se kuhinja nastavlja uz drugi zid. Drugi zid dodajte kao novi element „Kuhinja“.</p></div>';
      return h + '</div>';
    }
    if (!m) return '<div class="kh-empty">' + (L.length ? 'Dodirnite element na crtežu ili u listi iznad da ga menjate.' : 'Ovaj red je prazan. Dodajte prvi element dugmetom „＋ Dodaj element“ ili izaberite gotov model u prethodnom koraku.') + '</div>';
    var tl = m.v ? TV : (row === 'g' ? TG : TD), k = s.i, o = m.o;
    h += '<div class="kh-oh"><strong>' + (row === 'd' ? (m.v ? 'Visoki' : 'Donji') : 'Gornji') + ' element ' + (k + 1) + '/' + L.length + '</strong><span class="kh-ob">' +
      '<button type="button" data-a="mv" data-v="-1" title="Pomeri ulevo" aria-label="Pomeri ulevo"' + (k === 0 || lockedU(inst, m, row, k) || lockedU(inst, L[k - 1], row, k - 1) ? ' disabled' : '') + '>◀</button>' +
      '<button type="button" data-a="mv" data-v="1" title="Pomeri udesno" aria-label="Pomeri udesno"' + (k === L.length - 1 || lockedU(inst, m, row, k) || lockedU(inst, L[k + 1], row, k + 1) ? ' disabled' : '') + '>▶</button>' +
      '<button type="button" data-a="dup" title="Dupliraj element"' + (m.t === 'ugao' ? ' disabled' : '') + '>⧉ Dupliraj</button>' +
      '<button type="button" data-a="del" class="kh-del" title="' + (lockedU(inst, m, row, k) && row === 'd' ? 'Ugaoni element je potreban jer se kuhinja ovde nastavlja uz drugi zid' : 'Obriši element') + '"' + (lockedU(inst, m, row, k) && row === 'd' ? ' disabled' : '') + '>🗑 Obriši</button></span></div>';
    h += '<div class="kh-grid">';
    h += '<label class="kh-f">Vrsta elementa<select data-a="type">' + Object.keys(tl).filter(function (t) { return t !== 'ugao' || m.t === 'ugao'; }).map(function (t) { return '<option value="' + t + '"' + (t === m.t ? ' selected' : '') + '>' + esc(tl[t].n) + '</option>'; }).join('') + '</select></label>';
    h += '<label class="kh-f">Širina (' + u + ')<span class="kh-w"><button type="button" data-a="wstep" data-v="-10" aria-label="Uže 10 mm">−</button><input type="number" inputmode="decimal" step="any" min="0" data-a="w" value="' + inst.dv(m.w) + '"><button type="button" data-a="wstep" data-v="10" aria-label="Šire 10 mm">+</button></span></label>';
    if (SUS[m.t]) h += '<div class="kh-f"><span>Kad menjate susede</span><button type="button" data-a="lock" aria-pressed="' + !!o.zakljucan + '">' + (o.zakljucan ? '🔒 Širina je zaključana' : '🔓 Zaključaj širinu') + '</button></div>';
    if (m.v) h += '<label class="kh-f">Visina od poda (' + u + ')<input type="number" inputmode="decimal" step="any" min="0" data-a="vis" value="' + inst.dv(o.visina) + '"></label>';
    var auto = (m.w > MAXLEAF ? 2 : 1), KR = [[0, 'Automatski (' + auto + ')'], [1, '1 krilo'], [2, '2 krila'], [3, '3 krila']];
    if (m.t === 'vrata' || m.t === 'staklo' || m.t === 'sudopera' || (m.t === 'ploca' && o.ispod === 'vrata') || (m.t === 'kolona' && o.kolona === 'ostava')) h += selCtrl('Broj krila vrata', 'krila', o.krila || 0, KR);
    if (m.t === 'fioke') h += selCtrl('Broj fioka', 'broj', o.broj || 3, [[1, '1 fioka'], [2, '2 fioke'], [3, '3 fioke'], [4, '4 fioke'], [5, '5 fioka']]);
    if (m.t === 'lebdeca') h += selCtrl('Broj lebdećih polica', 'broj', o.broj || 2, [[1, '1 polica'], [2, '2 police'], [3, '3 police'], [4, '4 police'], [5, '5 polica']]);
    if (m.t === 'otvoreno' || m.t === 'police') h += selCtrl('Broj polica', 'broj', o.broj || 2, [[0, 'Bez polica'], [1, '1 polica'], [2, '2 police'], [3, '3 police'], [4, '4 police']]);
    if (m.t === 'sudopera') h += selCtrl('Korito', 'korito', o.korito || 'jedno', [['jedno', 'Jedno korito'], ['dvostruko', 'Dvostruko korito'], ['sa_ocedivacem', 'Korito sa oceđivačem']]);
    if (m.t === 'ploca') {
      h += selCtrl('Ploča za kuvanje', 'vrsta', o.vrsta || 'indukciona', [['gas', 'Gasna'], ['elektricna', 'Električna'], ['indukciona', 'Indukciona']]);
      h += selCtrl('Ispod ploče', 'ispod', o.ispod || 'rerna', [['rerna', 'Ugradna rerna + fioka'], ['fioke', 'Fioke'], ['vrata', 'Vrata']]);
    }
    if (m.t === 'sporet') h += selCtrl('Šporet', 'vrsta', o.vrsta || 'kombinovani', [['gas', 'Gasni'], ['elektricni', 'Električni'], ['kombinovani', 'Kombinovani']]);
    if (m.t === 'sudomasina' || m.t === 'frizpod') h += selCtrl('Prednja ploča', 'front', o.front === false ? 'ne' : 'da', [['da', 'Ugradni, sa frontom'], ['ne', 'Slobodnostojeći (bez fronta)']]);
    if (m.t === 'ugao') {
      h += selCtrl('Vrsta ugla', 'ugao_tip', o.ugao_tip || (row === 'g' ? 'vrata' : 'slepi'), row === 'g' ? [['vrata', 'Ugaoni sa vratima'], ['police', 'Ugaoni otvoreni'], ['lebdeca', 'Ugaone lebdeće police']] : [['slepi', 'Ugaoni sa vratima'], ['karusel', 'Ugaoni sa vrtećim policama'], ['fioke', 'Ugaoni sa izvlačnim korpama']]);
    }
    if (m.t === 'ugao' && row === 'g' && o.ugao_tip === 'lebdeca') h += selCtrl('Broj lebdećih polica', 'broj', o.broj || 2, [[1, '1 polica'], [2, '2 police'], [3, '3 police'], [4, '4 police']]);
    if (m.t === 'ugao' && !(row === 'g' && /^(police|lebdeca)$/.test(o.ugao_tip))) {
      var csd = s.i === 0 ? 'l' : 'r', ci = cornerInfo(inst, row, csd);
      if (ci) {
        var OPT = [['auto', 'Automatski', ci.mode], ['ovde', 'Vrata samo na ovom zidu', 'ovde'], ['drugi', 'Vrata samo na drugom zidu', 'drugi'], ['oba', 'Vrata na oba zida', 'oba'], ['kosa', 'Jedna kosa vrata', 'kosa']];
        h += '<div class="kh-f kh-wide kh-ugv"><span class="rsp-st">Vrata ugaonog elementa</span><div class="kh-ugs">' + OPT.map(function (q) {
          var on = ci.sel === q[0];
          return '<button type="button" class="kh-ug' + (on ? ' on' : '') + '" data-a="ugv" data-v="' + q[0] + '" aria-pressed="' + on + '">' + cornerIco(q[2]) + '<span>' + q[1] + (q[0] === 'auto' ? '' : '') + '</span></button>';
        }).join('') + '</div><p class="rsp-hint">Ugaoni element je jedan korpus koji zalazi iza ugla. Na ovom zidu se vidi samo front od <b>' + inst.f(ci.front) + '</b> (od ukupno ' + inst.f(cornerEl(inst, row, csd).w) + '): ostalih ' + inst.f(ci.cov) + ' uz ugao zaklanja kuhinja koja se nastavlja uz drugi zid, pa se tu ne mogu staviti vrata. ' +
          (ci.mode === 'oba' ? 'Vrata su na oba zida, svaka na svom vidljivom frontu.' : ci.mode === 'ovde' ? 'Vrata su samo na ovom zidu, front na drugom zidu je slepi.' : ci.mode === 'drugi' ? 'Ovde je slepi front, vrata su na drugom zidu.' : 'Jedna kosa vrata u uglu.') + '</p></div>';
      }
    }
    if (m.t === 'frizider') h += selCtrl('Frižider', 'frizider', o.frizider || 'ugradni', [['ugradni', 'Ugradni – samo frižider (front u dekoru)'], ['ugradni_zamrzivac', 'Ugradni – frižider + zamrzivač (front u dekoru)'], ['slobodnostojeci', 'Slobodnostojeći – frižider + zamrzivač (u niši)'], ['slobodnostojeci_samo', 'Slobodnostojeći – samo frižider (u niši)']]);
    if (m.t === 'kolona') h += selCtrl('Sadržaj kolone', 'kolona', o.kolona || 'rerna_mikro', Object.keys(KOL).map(function (q) { return [q, KOL[q]]; }));
    if (m.t === 'napa') h += selCtrl('Vrsta nape', 'napa', o.napa || 'ugradna', [['ugradna', 'Ugradna'], ['izvlacna', 'Izvlačna'], ['dekorativna', 'Dekorativna (dimnjak)']]);
    if (m.t === 'kolona' && o.kolona === 'sekcije') {
      var SKL = o.sek || [], avh = o.visina - inst.dm.sk, fxh = 0, auh = 0;
      SKL.forEach(function (q) { var z = sekH(q); if (z > 0) fxh += z; else auh++; });
      var sh = '<div class="kh-sek kh-wide"><span class="rsp-st">Sekcije kolone, odozgo nadole (visina kolone bez sokle: ' + inst.f(avh) + ')</span>';
      SKL.forEach(function (q, qi) {
        var autoH = (!(sekH(q) > 0) && auh) ? Math.max(0, (avh - fxh) / auh) : 0;
        sh += '<div class="kh-sr"><b>' + (qi + 1) + '</b><select data-a="sk-t" data-si="' + qi + '" aria-label="Vrsta sekcije">' + Object.keys(SEK).map(function (t) { return '<option value="' + t + '"' + (t === q.t ? ' selected' : '') + '>' + esc(SEK[t].n) + '</option>'; }).join('') + '</select>';
        if (q.t === 'fioke' || q.t === 'police') sh += '<select data-a="sk-n" data-si="' + qi + '" aria-label="Broj">' + (q.t === 'fioke' ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7, 8]).map(function (n) { return '<option value="' + n + '"' + (n === (q.n || (q.t === 'fioke' ? 2 : 5)) ? ' selected' : '') + '>' + n + (q.t === 'fioke' ? ' fioka' : ' polica') + '</option>'; }).join('') + '</select>';
        sh += '<input type="number" inputmode="decimal" step="any" min="0" data-a="sk-h" data-si="' + qi + '" value="' + (q.h > 0 ? inst.dv(q.h) : '') + '" placeholder="' + (autoH ? 'auto ' + inst.dv(autoH) : 'auto') + '" aria-label="Visina sekcije (' + u + '), prazno je automatski">' +
          '<span class="kh-ob"><button type="button" data-a="sk-up" data-si="' + qi + '" aria-label="Pomeri gore"' + (qi === 0 ? ' disabled' : '') + '>▲</button><button type="button" data-a="sk-dn" data-si="' + qi + '" aria-label="Pomeri dole"' + (qi === SKL.length - 1 ? ' disabled' : '') + '>▼</button><button type="button" data-a="sk-del" data-si="' + qi + '" aria-label="Obriši sekciju" class="kh-del">🗑</button></span></div>';
      });
      sh += '<button type="button" class="kh-chip add" data-a="sk-add">＋ Dodaj sekciju</button><p class="rsp-hint">Visinu sekcije ostavite praznu da popuni ostatak (npr. vrata ili police). Ugradni aparati imaju standardne visine niše.</p></div>';
      h += sh;
    }
    if (o.rucke !== undefined) h += '<label class="kh-f">Otvaranje<select data-o="rucke"><option value="da"' + (o.rucke !== false ? ' selected' : '') + '>Sa ručicama</option><option value="ne"' + (o.rucke === false ? ' selected' : '') + '>Bez ručica (push)</option></select></label>';
    if (o.rucke !== undefined && o.rucke !== false && window.ZSRucke) h += '<div class="kh-f kh-wide ht-box">' + window.ZSRucke.birac({ name: 'kht-' + inst.id + '-' + inst.sel.r + inst.sel.i, attr: 'data-o="rucka_tip"', battr: 'data-o="rucka_boja"', cur: o.rucka_tip, boja: o.rucka_boja }) +
      '<div class="rsp-row"><span class="rsp-st">Isti izbor ručke:</span><button type="button" class="lnk" data-a="hdall" data-v="' + inst.sel.r + '">svi ' + (inst.sel.r === 'g' ? 'gornji' : 'donji') + ' elementi</button><button type="button" class="lnk" data-a="hdall" data-v="all">cela kuhinja</button></div></div>';
    if (!/^(prazno|sporet)$/.test(m.t) && !(m.t === 'napa' && o.napa === 'dekorativna')) h += dekBox(m);
    h += '<label class="kh-f kh-wide">Napomena za Studio<input type="text" maxlength="120" data-a="nap" value="' + esc(m.nap || '') + '" placeholder="npr. ploča 750 mm, rerna Bosch..."></label>';
    h += '</div><div class="kh-wq"><span class="rsp-st">Brza širina (' + u + ')</span>' + [30, 40, 45, 50, 60, 80, 90, 100, 120].map(function (c) { return '<button type="button" data-a="wq" data-v="' + (c * 10) + '"' + (m.w === c * 10 ? ' class="on"' : '') + '>' + (inst.dm.K === 1 ? c * 10 : c) + '</button>'; }).join('') + '</div>';
    return h;
  }
  /* poseban dekor jednog elementa (podrazumevano važi dekor cele kuhinje): opcije.dekor_korpus / opcije.dekor_front */
  function plocePopis() { return (window.PLOCE || []).filter(function (x) { return x && x.grupa === 'ploca'; }); }
  function dekBox(m) {
    var P = plocePopis(); if (!P.length) return '';
    var o = m.o || {};
    function sel(k, lab, def, uloga) {
      var cur = o[k] || '';
      return '<label class="kh-f">' + lab + '<select data-o="' + k + '"><option value="">' + def + '</option>' + (window.ZSMat && ZSMat.opcije ? ZSMat.opcije(window.PLOCE, 'ploca', uloga, cur) : '') + '</select></label>';
    }
    return '<div class="kh-dkbox"><span class="rsp-st">Poseban dekor samo za ovaj element</span>' +
      sel('dekor_korpus', 'Dekor korpusa', 'Kao cela kuhinja', 'korpus') + sel('dekor_front', 'Dekor fronta', 'Kao korpus ovog elementa (ili cela kuhinja)', 'front') +
      '<p class="rsp-hint">Ako ništa ne izaberete, element ima dekor cele kuhinje. Ako izaberete samo korpus, i frontovi su u tom dekoru.</p></div>';
  }
  /* boja fronta na crtežu za element sa posebnim dekorom (CSS promenljive samo za taj element) */
  function dekStyle(m) {
    var id = m.o && (m.o.dekor_front || m.o.dekor_korpus), x = id && window.ZSMat && ZSMat.info ? ZSMat.info(id) : null;
    return x ? '--m-f:' + x.f + ';--m-fl:' + x.l : '';
  }
  function stripHtml(inst) {
    var row = inst.sel.r, L = inst.st[row], h = '';
    L.forEach(function (m, k) {
      var on = inst.sel.i === k;
      h += '<button type="button" class="kh-chip' + (on ? ' on' : '') + (m.v ? ' tall' : '') + '" data-a="selm" data-i="' + k + '"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + (k + 1) + '</b><span>' + esc(NAMES(m, row)) + '</span><i>' + inst.f(m.w) + '</i>' + (m.o && (m.o.dekor_korpus || m.o.dekor_front) ? '<em class="kh-dk" title="Poseban dekor"></em>' : '') + '</button>';
    });
    h += '<button type="button" class="kh-chip add" data-a="add">＋ Dodaj element</button>';
    return h;
  }
  function settingsHtml(inst) {
    var st = inst.st, M = st.m, u = inst.dm.K === 1 ? 'mm' : 'cm';
    var num = function (a, label, v) { return '<label class="kh-f">' + label + ' (' + u + ')<input type="number" inputmode="decimal" step="any" min="0" data-a="' + a + '" value="' + inst.dv(v) + '"></label>'; };
    return '<div class="kh-sg">' + num('rad', 'Radna ploča od poda', M.rad) + num('gd', 'Gornji elementi od poda', M.gd) + num('gv', 'Visina gornjih elemenata', M.gv) +
      (inst.link ? '<div class="kh-f kh-wide kh-wall"><span>Ovaj zid</span><b>' + esc(inst.link.opis) + '</b></div>' : '<label class="kh-f">Ovaj zid je<select data-a="zid"><option value="jedan"' + (st.zid === 'jedan' ? ' selected' : '') + '>Jedini zid kuhinje</option><option value="prvi"' + (st.zid === 'prvi' ? ' selected' : '') + '>Prvi zid (L ili U)</option><option value="drugi"' + (st.zid === 'drugi' ? ' selected' : '') + '>Drugi zid (L ili U)</option><option value="treci"' + (st.zid === 'treci' ? ' selected' : '') + '>Treći zid (U)</option></select></label>') + '</div>' +
      (inst.link ? '<div class="kh-pod"><div class="kh-f kh-wide kh-wall"><span>Postolje</span><b>' + (st.pod === 'nogice' ? 'Podesive nogice + sokla na klik' + (st.zl ? ' · levi kraj uz zid' : '') + (st.zd ? ' · desni kraj uz zid' : '') : 'Sokla po elementu') + '</b><span>(menja se u koraku „Model“, važi za celu kuhinju)</span></div></div>' : '<div class="kh-pod"><label class="kh-f">Dole ispod elemenata<select data-a="pod"><option value="sokla"' + (st.pod !== 'nogice' ? ' selected' : '') + '>Sokla (zatvorena, elementi stoje na podu)</option><option value="nogice"' + (st.pod === 'nogice' ? ' selected' : '') + '>Podesive nogice + sokla na klik (napred i sa strane)</option></select></label>' +
      (st.pod === 'nogice' ? '<p class="rsp-hint">Ukupna visina zavisi od nogica. Prvo izaberite i pogledajte nogice, pa proverite visinu na mestu.</p>' : '') +
      (st.pod === 'nogice' ? '<span class="kh-pz"><span class="rsp-st">Ima li zid sa strane? Tamo sokla ne ide.</span><label class="kh-c"><input type="checkbox" data-a="zl"' + (st.zl ? ' checked' : '') + '> Levi kraj je uz zid</label><label class="kh-c"><input type="checkbox" data-a="zd"' + (st.zd ? ' checked' : '') + '> Desni kraj je uz zid</label></span>' : '') + '</div>') +
      '<label class="kh-c kh-sync"><input type="checkbox" data-a="sync"' + (st.sync ? ' checked' : '') + '> Gornji elementi prate širine donjih</label>' +
      '<div class="kh-q"><span class="rsp-st">Gornji red</span><button type="button" data-a="qg" data-v="vrata">Sva vrata</button><button type="button" data-a="qg" data-v="police">Otvorene police</button><button type="button" data-a="qg" data-v="stakla">Staklena vrata</button><button type="button" data-a="qg" data-v="nema">Bez gornjih</button>' +
      '<span class="rsp-st" style="margin-left:10px">Donji red</span><button type="button" data-a="qd" data-v="fioke">Sve fioke</button><button type="button" data-a="qd" data-v="vrata">Sva vrata</button></div>';
  }
  function msgHtml(V, inst) {
    var h = '';
    V.err.slice(0, 4).forEach(function (m) { h += '<div class="rsp-msg err" role="alert">' + esc(m) + '</div>'; });
    V.warn.slice(0, 3).forEach(function (m) { h += '<div class="rsp-msg warn">' + esc(m) + '</div>'; });
    if (inst.msg) h += '<div class="rsp-msg info">' + esc(inst.msg) + '</div>';
    return h;
  }

  /* t.17: promena širine – susedi se sami prilagode. Menjaju se samo vrata, fioke, police, otvoreni i popune;
     aparati, sudopera, ugaoni, visoki i zaključani zadržavaju širinu. PRETPOSTAVKE: sused 300–1200 mm, popuna 20–300 mm. */
  var SUS = { vrata: [300, 1200], fioke: [300, 1200], otvoreno: [300, 1200], police: [300, 1200], staklo: [300, 1200], popuna: [20, 300] };
  function podesiSirinu(st, row, i, nova, W) {
    var R = st[row], m = R[i], stara = m.w;
    if (!(W > 0)) { m.w = nova; return { w: nova, promene: [], max: 0 }; }
    var Lx = layout(st, W), x0 = m.x, lo = 0, hi = W, iste = R;
    if (row === 'g') { /* gornji red dele visoki elementi: menjaju se samo susedi u istom delu zida */
      Lx.tall.forEach(function (t) { if (t.b <= x0 + 0.5) lo = Math.max(lo, t.b); else if (t.a >= x0) hi = Math.min(hi, t.a); });
      iste = R.filter(function (q) { return q.x >= lo - 0.5 && q.x < hi - 0.5; });
    }
    var j = iste.indexOf(m), zbir = function () { return iste.reduce(function (a, q) { return a + q.w; }, 0); };
    var cilj = Math.max(zbir(), 0), mesto = hi - lo;
    if (cilj < mesto - 0.5) cilj = Math.min(mesto, cilj + Math.max(0, nova - stara)); /* prvo se troši slobodan prostor */
    cilj = Math.min(cilj, mesto);
    var sus = [];
    for (var d = 1; d < iste.length; d++) [iste[j - d], iste[j + d]].forEach(function (q) { if (q && !q.v && SUS[q.t] && !(q.o && q.o.zakljucan)) sus.push({ q: q, d: d, bilo: q.w }); });
    m.w = nova;
    var visak = zbir() - cilj;
    function mogu(e) { var g = SUS[e.q.t]; return visak > 0 ? Math.max(0, e.q.w - g[0]) : Math.max(0, g[1] - e.q.w); }
    /* razlika se deli na levog i desnog suseda; kad oni ne mogu dalje, prelazi na sledeće */
    for (var r = 1; r < iste.length && Math.abs(visak) > 0.5; r++) {
      var par = sus.filter(function (e) { return e.d === r; }), guard = 0;
      while (Math.abs(visak) > 0.5 && guard++ < 400) {
        var moze = par.filter(function (e) { return mogu(e) > 0.5; }); if (!moze.length) break;
        moze.forEach(function (e) {
          if (Math.abs(visak) <= 0.5) return;
          var k = Math.min(10, mogu(e), Math.abs(visak)), zn = visak > 0 ? 1 : -1;
          e.q.w -= zn * k; visak -= zn * k;
        });
      }
    }
    var max = 0;
    if (visak > 0.5) { m.w = Math.max(50, nova - visak); max = m.w; }
    return { w: m.w, max: max, promene: sus.filter(function (e) { return Math.abs(e.q.w - e.bilo) > 0.5; }).map(function (e) { return { br: R.indexOf(e.q) + 1, bilo: e.bilo, sada: e.q.w }; }) };
  }
  function porukaSirine(inst, r) {
    var t = [];
    if (r.max) t.push('Najviše može ' + inst.f(r.max) + ': ostali elementi u ovom delu su aparati, ugaoni, visoki, zaključani ili već na najmanjoj ili najvećoj meri.');
    if (r.promene.length) t.push('Susedi su prilagođeni: ' + r.promene.map(function (p) { return 'element ' + p.br + ' sa ' + inst.f(p.bilo) + ' na ' + inst.f(p.sada); }).join(', ') + '. „Poništi“ vraća sve.');
    return t.join(' ');
  }

  /* ---------- crtanje i upisivanje u formu ---------- */
  function commit(inst, user) {
    var p = inst.panel; if (val(p, 'type') !== 'Kuhinja') return;
    var V = inst.V, ok = inst.st.confirmed && !V.err.length, c = V.c, changed = false;
    var map = { n_polja: c.polja, n_police: c.police, n_fioke: c.fioke, n_vrata: c.vrata, n_klizna: 0, n_ogledala: 0, n_staklena: c.staklena, n_sipke: 0, n_push: c.push };
    DERIVED.forEach(function (k) {
      var x = p.querySelector('[data-field="' + k + '"]'); if (!x) return;
      var v = ok ? String(map[k]) : (k === 'n_push' ? '0' : '');
      if (x.value !== v) { x.value = v; changed = true; }
    });
    if (changed && user) p.querySelector('[data-field="n_polja"]').dispatchEvent(new Event('input', { bubbles: true }));
    else if (changed) p.dispatchEvent(new CustomEvent('zs-rsp', { bubbles: true }));
  }
  /* traka zidova: kod L / U / prilagođene kuhinje, prelazak sa zida na zid iz crteža */
  function wallsHtml(inst) {
    var l = inst.link, W = window.ZSOblik && l && l.od > 1 ? ZSOblik.walls(inst.panel) : [];
    if (W.length < 2) return '';
    var h = '<div class="kh-wp">' + ZSOblik.planOf(inst.panel, 176, 118) + '</div><div class="kh-wb"><span class="rsp-st">Zidovi kuhinje: sada crtate zid ' + l.redni + ' od ' + l.od + '</span><div class="kh-wl">';
    W.forEach(function (w) {
      h += '<button type="button" class="kh-chip' + (w.on ? ' on' : '') + '" data-kgo="' + w.i + '" aria-pressed="' + (w.on ? 'true' : 'false') + '"><b>' + (w.i + 1) + '</b><span>Zid ' + (w.i + 1) + '</span><i>' + (w.on ? 'otvoren' : w.conf ? 'potvrđen' : w.has ? 'u izradi' : 'prazan') + '</i></button>';
    });
    return h + '</div><p class="rsp-hint">' + (l.levo ? 'Levi kraj se spaja sa zidom ' + (l.redni - 1) + '. ' : 'Levi kraj je slobodan. ') + (l.desno ? 'Desni kraj se spaja sa zidom ' + (l.redni + 1) + '. ' : 'Desni kraj je slobodan. ') + 'Kliknite zid ili isprekidani nastavak na crtežu da ga otvorite.</p></div>';
  }
  /* svi zidovi iste kuhinje jedan pored drugog (telefon: jedan ispod drugog), redom obilaska */
  function allWalls(inst, sc, K) {
    var none = '<p class="kh-empty">Upišite dužinu i visinu zida u koraku „Dimenzije“ da bi se zid nacrtao.</p>';
    var G = window.ZSOblik && inst.link && inst.link.od > 1 && INST ? ZSOblik.groupOf(inst.panel) : null;
    if (!G || G.length < 2) return inst.dm.ok ? draw(sc, { sel: inst.sel, K: K }) : none;
    return '<div class="kh-all">' + G.map(function (p, i) {
      var o = p === inst.panel ? inst : INST.get(p), on = o === inst, body = none, w = 3000;
      if (o) {
        if (!on) { o.dm = dims(o); o.f = inst.f; o.dv = inst.dv; if (o.dm.ok) o.V = validate(o); }
        if (o.dm.ok) { w = o.dm.W; body = draw(on ? sc : sceneLive(o), { sel: on ? o.sel : { r: 'd', i: -1 }, K: K }); }
      }
      return '<figure class="kh-one' + (on ? ' on' : '') + '" data-wall="' + i + '" style="flex-grow:' + Math.max(1000, w) + '"><figcaption>Zid ' + (i + 1) + (on ? ' (menjate ovaj)' : '') + '</figcaption>' + body + '</figure>';
    }).join('') + '</div>';
  }
  function render(inst, only) {
    inst.dm = dims(inst); var K = inst.dm.K;
    inst.f = function (mm) { return numFmt(mm, K) + (K === 1 ? ' mm' : ' cm'); };
    inst.dv = function (mm) { return String(K === 1 ? Math.round(mm) : Math.round(mm) / 10); };
    var V = inst.V = validate(inst), root = inst.root, st = inst.st;
    if (inst.sel.i >= st[inst.sel.r].length) inst.sel.i = st[inst.sel.r].length - 1;
    var q = function (s) { return root.querySelector(s); };
    q('.kh-walls').innerHTML = wallsHtml(inst);
    q('.kh-bar').innerHTML = msgHtml(V, inst);
    var sc = sceneLive(inst);
    q('.kh-svg').innerHTML = allWalls(inst, sc, K);
    if (only !== 'lite') {
      q('.kh-set').innerHTML = settingsHtml(inst);
      q('.kh-tabs').innerHTML = '<button type="button" data-a="row" data-v="d"' + (inst.sel.r === 'd' ? ' class="on"' : '') + '>Donji elementi <i>' + st.d.length + '</i></button><button type="button" data-a="row" data-v="g"' + (inst.sel.r === 'g' ? ' class="on"' : '') + '>Gornji elementi <i>' + st.g.length + '</i></button>';
      q('.kh-strip').innerHTML = stripHtml(inst);
      q('.kh-opts').innerHTML = optsHtml(inst);
    }
    var c = V.c, nt = st.d.filter(function (m) { return m.v; }).length;
    var G = group(inst), all = !V.err.length && G.every(function (o) { return o === inst ? st.confirmed : o.st.confirmed; });
    q('.kh-sum').innerHTML = '<span>Donji: <b>' + (st.d.length - nt) + '</b> · Visoki: <b>' + nt + '</b> · Gornji: <b>' + st.g.length + '</b> · Fioke: <b>' + c.fioke + '</b> · Vrata: <b>' + (c.vrata + c.staklena) + '</b></span>' +
      '<span class="kh-act"><button type="button" data-a="undo"' + (inst.hist.length ? '' : ' disabled') + '>↶ Poništi</button><button type="button" class="btn-p" data-a="confirm"' + (V.err.length ? ' disabled' : '') + '>' + (all ? '✓ Raspored potvrđen' : G.length > 1 ? '✓ Potvrđujem ceo raspored' : '✓ Potvrđujem raspored') + '</button></span>';
    root.classList.toggle('conf', !!(st.confirmed && !V.err.length));
    commit(inst, false);
  }
  function snap(st) { var f = function (m) { return { id: m.id, t: m.t, w: m.w, v: m.v, o: m.o, nap: m.nap, src: m.src, srcC: m.srcC }; }; return JSON.stringify({ d: st.d.map(f), g: st.g.map(f), m: st.m, zid: st.zid, sync: !!st.sync, pod: st.pod, zl: !!st.zl, zd: !!st.zd, ga: st.ga || null }); }
  function restore(inst, js) {
    var x = JSON.parse(js), st = inst.st, mm = function (a) { return a.map(function (m) { return { id: m.id || 'm' + (++UID), t: m.t, w: m.w, v: m.v, o: m.o, nap: m.nap || '', src: m.src, srcC: m.srcC }; }); };
    st.d = mm(x.d); st.g = mm(x.g); st.m = x.m; st.zid = x.zid; st.sync = !!x.sync; st.pod = x.pod === 'nogice' ? 'nogice' : 'sokla'; st.zl = !!x.zl; st.zd = !!x.zd; st.ga = x.ga || null;
  }
  function pushHist(inst) { inst.hist.push(snap(inst.st)); if (inst.hist.length > 40) inst.hist.shift(); }
  function touch(inst) { inst.st.touched = true; inst.st.confirmed = true; inst.msg = ''; }
  function redraw(inst, user, only) {
    render(inst, only); commit(inst, user !== false);
    /* ugaoni element je zajednički za dva zida: susedni zid se precrta (širina / vrata ugla) */
    ['l', 'r'].forEach(function (sd) {
      var nb = nbInst(inst, sd), o = sd === 'l' ? 'r' : 'l';
      if (nb && (cornerEl(nb, 'd', o) || cornerEl(nb, 'g', o)) && val(nb.panel, 'type') === 'Kuhinja') render(nb);
    });
  }
  function applyBuild(inst) {
    var D = inst.dm, st = inst.st, cw = inst.link ? (inst.link.levo ? defCW(inst, 'd', 'l') : 0) + (inst.link.desno ? defCW(inst, 'd', 'r') : 0) : 0, b = build(inst.presetKey || 'prazno', cw ? Math.max(600, D.W - cw) : D.W, D.H, inst.link);
    st.d = b.d; st.g = b.g; st.sync = b.g.length > 0;
    st.m.gd = 1400; st.m.gv = 720;
    if (D.H > 0 && st.m.gd + st.m.gv > D.H - 40) { st.m.gv = Math.max(400, D.H - 40 - st.m.gd); if (st.m.gd + st.m.gv > D.H - 20) st.m.gd = Math.max(st.m.rad + 350, D.H - 20 - st.m.gv); }
    st.ga = null; fitJoints(inst);
    st.touched = false; st.confirmed = false; inst.sel = { r: 'd', i: st.d.length ? 0 : -1 }; inst.hist = [];
  }
  function toMM(inst, v) { var x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? NaN : x * inst.dm.K; }

  /* kad novi element ne staje, najšire „obične“ elemente (vrata, fioke, police) skratimo do najmanje 30 cm */
  function absorb(inst) {
    var W = inst.dm.W; if (!(W > 0)) return;
    ['d', 'g'].forEach(function (r) {
      var guard = 0;
      while (guard++ < 60) {
        var L = layout(inst.st, W), over = r === 'd' ? L.endD - W : L.endG - W; if (over <= 0.5) break;
        var c = inst.st[r].filter(function (m) { return !m.v && /^(vrata|fioke|otvoreno|police)$/.test(m.t) && m.w > 300; }).sort(function (a, b) { return b.w - a.w; })[0];
        if (!c) break;
        c.w = Math.max(300, Math.round((c.w - over) / 10) * 10 === c.w ? c.w - 10 : Math.round((c.w - over) / 10) * 10);
      }
    });
  }
  function act(inst, a, el) {
    var st = inst.st, s = inst.sel, L = st[s.r], m = getSel(inst), v = el && el.getAttribute ? el.getAttribute('data-v') : null, D = inst.dm, mm;
    var gEdit = s.r === 'g';
    function mutate(fn, ab, struct, posle) {
      pushHist(inst); fn(); normJoints(inst); if (ab) absorb(inst);
      var brk = false;
      if (struct && gEdit && st.sync) { st.sync = false; brk = true; }
      else if (st.sync && st.g.length) { syncUpper(st); }
      touch(inst); inst.palOpen = false;
      if (posle) inst.msg = posle();
      if (brk) inst.msg = 'Gornji red više ne prati donji jer ste ga menjali. Uključite „Gornji elementi prate širine donjih“ da se ponovo uskladi.';
      redraw(inst);
    }
    switch (a) {
      case 'row': s.r = v; s.i = st[v].length ? 0 : -1; inst.palOpen = false; redraw(inst, false); return;
      case 'selm': s.i = +el.getAttribute('data-i'); inst.palOpen = false; redraw(inst, false); return;
      case 'sel': s.r = el.r; s.i = el.i; inst.palOpen = false; redraw(inst, false); try { inst.root.querySelector('.kh-opts').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { } return;
      case 'add': inst.palOpen = true; redraw(inst, false); return;
      case 'palx': inst.palOpen = false; redraw(inst, false); return;
      case 'padd': {
        var it = PAL[s.r][+el.getAttribute('data-gi')].i[+el.getAttribute('data-ii')];
        mutate(function () {
          var free = s.r === 'd' ? inst.lay.freeD : inst.lay.freeG, w = it.w;
          if (free >= 150 && free < w) w = Math.round(free / 10) * 10;
          var nm = mk(s.r, it.t, w, it.o, it.v), at = s.i >= 0 ? s.i + 1 : L.length;
          if (it.t === 'fioke') nm.o.broj = 3;
          if (it.v) { nm.o.visina = nm.o.visina || Math.min(D.H - 50, st.m.gd + st.m.gv); if (it.t === 'kolona') nm.o.visina = Math.min(D.H - 50, (it.o && it.o.visina) || 2120); }
          L.splice(at, 0, nm); s.i = at;
        }, true, true); return;
      }
      case 'ugao': {
        mutate(function () {
          [['d', 900], ['g', 600]].forEach(function (z) {
            if (z[0] === 'g' && s.r === 'd' && !st.g.length) return;
            var R = st[z[0]], has = R.some(function (q) { return q.t === 'ugao'; });
            if (has) return;
            var nm = mk(z[0], 'ugao', z[1]); if (v === 'levo') R.unshift(nm); else R.push(nm);
            if (z[0] === s.r) s.i = v === 'levo' ? 0 : R.length - 1;
          });
          if (s.r === 'g' && !st.d.some(function (q) { return q.t === 'ugao'; })) { var nd = mk('d', 'ugao', 900); if (v === 'levo') st.d.unshift(nd); else st.d.push(nd); }
        }, true); return;
      }
      case 'ugv': {
        if (!m || m.t !== 'ugao') return;
        var sd = s.i === 0 ? 'l' : 'r', nb = nbInst(inst, sd), nm = nb ? cornerEl(nb, s.r, sd === 'l' ? 'r' : 'l') : null;
        mutate(function () { m.o.ugao_vrata = v; if (nm) nm.o.ugao_vrata = mirV(v); }, false);
        if (nb && nm) { render(nb); commit(nb, false); }
        return;
      }
      case 'hdall': {   /* isti izbor ručke na svim elementima (donjim, gornjim ili celoj kuhinji) koji imaju ručke */
        if (!m) return;
        mutate(function () {
          var tp = m.o.rucka_tip || '', bb = m.o.rucka_boja || '';
          ['d', 'g'].forEach(function (r) {
            if (v !== 'all' && v !== r) return;
            st[r].forEach(function (x) {
              if (!x.o || x.o.rucke === undefined || x.o.rucke === false) return;
              if (tp) x.o.rucka_tip = tp; else delete x.o.rucka_tip;
              if (bb) x.o.rucka_boja = bb; else delete x.o.rucka_boja;
            });
          });
        }, false);
        return;
      }
      case 'del': if (!m) return; mutate(function () { L.splice(s.i, 1); s.i = L.length ? Math.min(s.i, L.length - 1) : -1; }, false, true); return;
      case 'dup': if (!m) return; mutate(function () { var c = mk(s.r, m.t, m.w, null, m.v); c.o = clone(m.o); c.nap = m.nap; L.splice(s.i + 1, 0, c); s.i++; }, false, true); return;
      case 'mv': if (!m) return; mutate(function () { var j = s.i + (+v); if (j < 0 || j >= L.length) return; var t = L[s.i]; L[s.i] = L[j]; L[j] = t; s.i = j; }, false, true); return;
      case 'type': if (!m) return; mutate(function () { var nt = el.value; m.t = nt; var keep = m.o.rucke, kht = m.o.rucka_tip, khb = m.o.rucka_boja, kdk = m.o.dekor_korpus, kdf = m.o.dekor_front; m.o = defO(s.r, nt, m.v); if (kht && m.o.rucke !== undefined) m.o.rucka_tip = kht; if (khb && m.o.rucke !== undefined) m.o.rucka_boja = khb; if (kdk) m.o.dekor_korpus = kdk; if (kdf) m.o.dekor_front = kdf; if (keep === false && m.o.rucke !== undefined) m.o.rucke = false; if (m.v) m.o.visina = m.o.visina || Math.min(D.H - 50, 2120); }); return;
      case 'w': case 'wstep': case 'wq': {
        if (!m) return;
        var nova = a === 'w' ? Math.round(toMM(inst, el.value)) : a === 'wstep' ? m.w + (+v) : +v;
        if (!(nova > 0)) { redraw(inst, false); return; }
        var rez = null;
        mutate(function () { rez = podesiSirinu(st, s.r, s.i, Math.max(50, nova), D.W); }, false, true, function () { return porukaSirine(inst, rez); });
        return;
      }
      case 'lock': if (!m) return; mutate(function () { if (m.o.zakljucan) delete m.o.zakljucan; else m.o.zakljucan = true; }, false); return;
      case 'vis': if (!m) return; mm = toMM(inst, el.value); if (!(mm > 0)) { redraw(inst, false); return; } mutate(function () { m.o.visina = Math.round(mm); }); return;
      case 'nap': if (!m) return; pushHist(inst); m.nap = String(el.value || '').slice(0, 120); touch(inst); redraw(inst, true, 'lite'); return;
      case 'rad': case 'gd': case 'gv': mm = toMM(inst, el.value); if (!(mm > 0)) { redraw(inst, false); return; } mutate(function () { st.m[a] = Math.round(mm); }); shareM(inst, true); return;
      case 'zid': mutate(function () { st.zid = el.value; }); return;
      case 'pod': mutate(function () { st.pod = el.value === 'nogice' ? 'nogice' : 'sokla'; if (st.pod !== 'nogice') { st.zl = false; st.zd = false; } }); return;
      case 'zl': mutate(function () { st.zl = !!el.checked; }); return;
      case 'zd': mutate(function () { st.zd = !!el.checked; }); return;
      case 'qg': mutate(function () {
        if (v === 'nema') { st.g = []; st.sync = false; s.i = s.r === 'g' ? -1 : s.i; return; }
        var src = st.d.filter(function (q) { return !q.v; });
        if (!src.length) return;
        var ng = mirror(src, v === 'police' ? 'police' : 'vrata', false);
        if (v === 'stakla') ng.forEach(function (q) { if (q.t === 'vrata') { q.t = 'staklo'; q.o = defO('g', 'staklo'); } });
        st.g = ng; if (s.r === 'g') s.i = ng.length ? 0 : -1;
      }); return;
      case 'qd': mutate(function () { st.d.forEach(function (q) { if (!q.v && (q.t === 'vrata' || q.t === 'fioke')) { q.t = v; q.o = defO('d', v); } }); }); return;
      case 'sync': mutate(function () {
        st.sync = !!el.checked;
        if (st.sync) { if (!st.g.length) st.g = mirror(st.d.filter(function (q) { return !q.v; }), 'vrata', false); else syncUpper(st); }
      }); return;
      case 'sk-t': case 'sk-n': case 'sk-h': case 'sk-up': case 'sk-dn': case 'sk-del': case 'sk-add': {
        if (!m || m.t !== 'kolona' || !m.o.sek) return;
        var si = +el.getAttribute('data-si'), SK = m.o.sek;
        mutate(function () {
          if (a === 'sk-add') SK.push(newSek('police'));
          else if (a === 'sk-del') SK.splice(si, 1);
          else if (a === 'sk-up' && si > 0) { var t1 = SK[si]; SK[si] = SK[si - 1]; SK[si - 1] = t1; }
          else if (a === 'sk-dn' && si < SK.length - 1) { var t2 = SK[si]; SK[si] = SK[si + 1]; SK[si + 1] = t2; }
          else if (a === 'sk-t') { var old = SK[si]; SK[si] = newSek(el.value); }
          else if (a === 'sk-n') { SK[si].n = +el.value; if (SK[si].t === 'fioke') SK[si].h = 0; }
          else if (a === 'sk-h') { var hv2 = toMM(inst, el.value); SK[si].h = hv2 > 0 ? Math.round(hv2) : 0; }
        }); return;
      }
      case 'undo': if (!inst.hist.length) return; restore(inst, inst.hist.pop()); s.i = Math.min(s.i, st[s.r].length - 1); st.touched = true; st.confirmed = true; inst.palOpen = false; redraw(inst); return;
      case 'confirm': if (inst.V.err.length) return; confirmAll(inst); return;
      default: return;
    }
  }
  function actO(inst, el) {
    var m = getSel(inst); if (!m) return; var k = el.getAttribute('data-o'), v;
    pushHist(inst);
    if (el.type === 'checkbox') v = el.checked;
    else if (k === 'rucke') v = el.value !== 'ne';
    else if (k === 'front') v = el.value !== 'ne';
    else if (/^(krila|broj)$/.test(k)) v = +el.value;
    else v = el.value;
    if (/^dekor_(korpus|front)$/.test(k)) { if (v) m.o[k] = v; else delete m.o[k]; touch(inst); redraw(inst); return; }
    if (m.t === 'kolona' && k === 'kolona' && v === 'sekcije' && !m.o.sek) m.o.sek = toSek(m.o.kolona);
    m.o[k] = v;
    /* gornji ugao je jedan za oba zida: vrsta i broj lebdećih polica se prenose i na susedni zid */
    if (m.t === 'ugao' && inst.sel.r === 'g' && (k === 'ugao_tip' || k === 'broj')) {
      if (m.o.ugao_tip === 'lebdeca' && !m.o.broj) m.o.broj = 2;
      var sd = inst.sel.i === 0 ? 'l' : 'r', nb = nbInst(inst, sd), nm = nb ? cornerEl(nb, 'g', sd === 'l' ? 'r' : 'l') : null;
      if (nm) { nm.o.ugao_tip = m.o.ugao_tip || 'vrata'; if (m.o.broj) nm.o.broj = m.o.broj; render(nb); commit(nb, false); }
    }
    if (m.t === 'ploca' && k === 'ispod' && v === 'vrata') m.o.krila = m.o.krila || 0;
    touch(inst); inst.palOpen = false; redraw(inst);
  }

  /* svi zidovi se vide odjednom, pa je i potvrda jedna: važi za ceo raspored.
     Zid sa greškom ostaje nepotvrđen i poruka kaže koji je i šta fali. */
  function confirmAll(inst) {
    var G = group(inst), lose = [];
    G.forEach(function (o, i) {
      o.dm = dims(o); o.f = o.f || inst.f; o.dv = o.dv || inst.dv;
      var err = o.dm.ok ? validate(o).err : ['Upišite dužinu i visinu zida.'];
      if (err.length) { lose.push('Zid ' + (i + 1) + ': ' + err[0]); return; }
      o.st.confirmed = true;
      if (o !== inst) { o.msg = ''; redraw(o); }
    });
    inst.msg = lose.length ? 'Još nije sve potvrđeno. ' + lose.join(' ') : 'Raspored kuhinje je potvrđen. Možete dalje.';
    redraw(inst);
  }
  function group(inst) {
    var G = window.ZSOblik && inst.link && inst.link.od > 1 && INST ? ZSOblik.groupOf(inst.panel) : null;
    return G && G.length > 1 ? G.map(function (p) { return p === inst.panel ? inst : INST.get(p); }).filter(Boolean) : [inst];
  }

  /* ---------- montaža ---------- */
  function mount(panel) {
    var host = panel.querySelector('[data-kh-host]'); if (!host || (INST && INST.get(panel))) return;
    var inst = { panel: panel, host: host, st: newState(), sel: { r: 'd', i: -1 }, hist: [], palOpen: false, msg: '', presetKey: '', presetName: '' };
    inst.dm = dims(inst);
    if (INST) INST.set(panel, inst);
    host.innerHTML = '<div class="kh" tabindex="-1"><div class="kh-walls"></div><div class="kh-bar" aria-live="polite"></div><div class="kh-set"></div>' +
      '<div class="kh-draw"><div class="kh-scroll"><div class="kh-svg"></div></div><p class="rsp-hint">Dodirnite element na crtežu da ga menjate. Donji i gornji red se podešavaju odvojeno, a visoki elementi (frižider, kolona) stoje u donjem redu i gornji red ih zaobilazi. Na telefonu možete da pomerate crtež prstom.</p></div>' +
      '<div class="kh-tabs" role="tablist"></div><div class="kh-strip"></div><div class="kh-opts"></div><div class="kh-sum"></div></div>';
    inst.root = host.querySelector('.kh');
    /* kad crtež postane vidljiv, ponovo ga nacrtaj: ostali zidovi su možda u međuvremenu promenjeni */
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { if (es[0].isIntersecting && inst.link && inst.link.od > 1) render(inst, 'lite'); }).observe(inst.root);
    inst.root.addEventListener('click', function (e) {
      var wg = e.target.closest ? e.target.closest('[data-kgo]') : null;
      if (wg && window.ZSOblik) { ZSOblik.go(inst.panel, +wg.getAttribute('data-kgo')); return; }
      var g = e.target.closest ? e.target.closest('.km') : null;
      var fw = e.target.closest ? e.target.closest('.kh-one:not(.on)') : null;
      if (fw && window.ZSOblik) { /* klik na drugi zid: otvara ga i bira isti element */
        var n = +fw.getAttribute('data-wall'), p = ZSOblik.groupOf(inst.panel)[n], o = INST.get(p), pick = g && { r: g.getAttribute('data-r'), i: +g.getAttribute('data-i') };
        ZSOblik.go(inst.panel, n); if (o) { if (pick) act(o, 'sel', pick); else render(o); } return;
      }
      if (g) { act(inst, 'sel', { r: g.getAttribute('data-r'), i: +g.getAttribute('data-i') }); return; }
      var b = e.target.closest ? e.target.closest('button[data-a]') : null; if (!b || b.disabled) return;
      act(inst, b.getAttribute('data-a'), b);
    });
    inst.root.addEventListener('change', function (e) {
      var t = e.target; if (!t || t.tagName === 'BUTTON') return;
      var a = t.getAttribute && t.getAttribute('data-a'), o = t.getAttribute && t.getAttribute('data-o');
      if (a) act(inst, a, t); else if (o) actO(inst, t);
    });
    inst.root.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        var tg = e.target; if (tg && /^(INPUT|TEXTAREA)$/.test(tg.tagName) && tg.type !== 'checkbox') return;
        e.preventDefault(); act(inst, 'undo', null);
      }
      if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT' && e.target.type === 'number') { e.preventDefault(); e.target.blur(); }
    });
    var onDims = function (e) {
      if (e.target.closest && e.target.closest('.kh')) return;
      var k = e.target.getAttribute && e.target.getAttribute('data-field'); if (DIMK.indexOf(k) < 0) return;
      if (val(panel, 'type') !== 'Kuhinja') return;
      var d = dims(inst), sig = JSON.stringify([d.W, d.H, d.D, d.sk, d.K]); if (sig === inst.sig) return;
      inst.sig = sig; inst.dm = d;
      if (!inst.st.touched && inst.presetKey) applyBuild(inst);
      render(inst); commit(inst, true); cardsAgain(panel);
    };
    panel.addEventListener('input', onDims); panel.addEventListener('change', onDims);
    ['n_izvlacni', 'n_led'].forEach(function (k) { var x = panel.querySelector('[data-field="' + k + '"]'); if (x && x.value === '') x.value = '0'; });
    inst.sig = JSON.stringify([inst.dm.W, inst.dm.H, inst.dm.D, inst.dm.sk, inst.dm.K]);
    render(inst);
  }
  function setField(p, k, v) {
    var x = p.querySelector('[data-field="' + k + '"]'); if (!x) return;
    x.value = v; x.dispatchEvent(new Event(x.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  }
  /* izbor gotovog modela: i = indeks u PRESETS ili -1 (prazno, po sopstvenoj meri) */
  function groupN(panel) { var o = window.ZSOblik && ZSOblik.info ? ZSOblik.info(panel) : null; return o ? o.od : 1; }
  function applyPick(inst, key, name) {
    var panel = inst.panel, K = dims(inst).K;
    inst.presetKey = key; inst.presetName = name; inst.palOpen = false;
    if (val(panel, 'height') === '') setField(panel, 'height', String(2600 / K));
    if (val(panel, 'depth') === '') setField(panel, 'depth', String(600 / K));
    if (val(panel, 'sokla') === '') setField(panel, 'sokla', String(100 / K));
    setField(panel, 'position', 'Na podu, sa soklom'); setField(panel, 'board', '18 mm (standard)');
    inst.dm = dims(inst); applyBuild(inst); inst.sig = JSON.stringify([inst.dm.W, inst.dm.H, inst.dm.D, inst.dm.sk, inst.dm.K]);
    render(inst); commit(inst, true);
  }
  /* gotov model za kuhinju sa više zidova: važi za sve zidove iste kuhinje odjednom */
  function pickGroup(panel, i) {
    var walls = ZSOblik.groupOf(panel), n = walls.length, P = mList(n)[i], insts = walls.map(function (w) { return INST.get(w); });
    if (!P || insts.some(function (x) { return !x; })) return '';
    var pl = plan(insts, P);
    if (pl.miss.length) return '';
    var busy = [];
    insts.forEach(function (x, q) { if (x.panel !== panel && (x.st.touched || x.st.confirmed)) busy.push(q + 1); });
    if (busy.length && !window.confirm('Zidovi ' + busy.join(', ') + ' su već crtani. Gotov model „' + P.n + '“ će ih zameniti. Nastaviti?')) return null;
    insts.forEach(function (x, q) {
      applyPick(x, JSON.stringify(pl.roles[q]), P.n);
      x.panel.dataset.preset = P.n; x.panel.dataset.pi = String(i);
      if (x.panel !== panel) x.panel.dispatchEvent(new Event('zs:presets'));
    });
    /* t.6: jedna rerna u celoj kuhinji – ako je u koloni na bilo kom zidu, ispod ploče su fioke */
    if (insts.some(function (x) { return x.st.d.some(function (m) { return m.t === "kolona" && /^rerna/.test((m.o && m.o.kolona) || ""); }); }))
      insts.forEach(function (x) { var ch = false; x.st.d.forEach(function (m) { if (m.t === "ploca" && m.o && m.o.ispod === "rerna") { m.o.ispod = "fioke"; ch = true; } }); if (ch) { render(x); commit(x, true); } });
    return P.n;
  }
  function pick(panel, i) {
    var inst = INST && INST.get(panel); if (!inst) return '';
    if (i >= 0 && groupN(panel) >= 2) return pickGroup(panel, i);
    var P = i >= 0 ? PRESETS[i] : null, d0 = dims(inst), K = d0.K;
    if (P && d0.ok && missing(promised(P.k), sim(inst, P.k)).length) return '';
    inst.presetKey = P ? P.k : 'prazno'; inst.presetName = P ? P.n : 'Po sopstvenoj meri';
    inst.palOpen = false;
    if (val(panel, 'height') === '') setField(panel, 'height', String(2600 / K));
    if (val(panel, 'depth') === '') setField(panel, 'depth', String(600 / K));
    if (val(panel, 'sokla') === '') setField(panel, 'sokla', String(100 / K));
    setField(panel, 'position', 'Na podu, sa soklom'); setField(panel, 'board', '18 mm (standard)');
    inst.dm = dims(inst); applyBuild(inst); inst.sig = JSON.stringify([inst.dm.W, inst.dm.H, inst.dm.D, inst.dm.sk, inst.dm.K]);
    render(inst); commit(inst, true);
    return inst.presetName;
  }
  /* ---------- „Napravi mi raspored“ ---------- */
  function autoInsts(panel) {
    var w = window.ZSOblik ? ZSOblik.groupOf(panel) : null, a = (w && w.length ? w : [panel]).map(function (p) { return INST.get(p); });
    return a.some(function (x) { return !x; }) ? null : a;
  }
  /* mere zidova i širine ugaonih elemenata; null dok dužina i visina nisu upisane */
  function autoZidovi(panel) {
    var a = autoInsts(panel); if (!a) return null;
    var out = a.map(function (x) { var d = dims(x); x.dm = d; return d.ok ? { W: Math.round(d.W), H: Math.round(d.H), cwL: x.link && x.link.levo ? defCW(x, 'd', 'l') : 0, cwR: x.link && x.link.desno ? defCW(x, 'd', 'r') : 0 } : null; });
    return out.indexOf(null) >= 0 ? null : out;
  }
  function autoRadjeno(panel) { return (autoInsts(panel) || []).some(function (x) { return x.st.touched || x.st.confirmed || x.st.d.concat(x.st.g).some(function (m) { return m.t !== 'ugao'; }); }); }
  function autoMere(panel) { return (autoInsts(panel) || []).map(function (x) { var d = dims(x); return [d.W, d.H, x.st.d.map(function (m) { return m.t + m.w; }).join(), x.st.g.map(function (m) { return m.t + m.w; }).join()].join('/'); }).join('|'); }
  function autoMenjano(panel, mere) { return autoMere(panel) !== mere; }
  function autoPrimeni(panel, zidovi, izbor) {
    var a = autoInsts(panel); if (!a || a.length !== zidovi.length) return false;
    a.forEach(function (x, q) {
      applyPick(x, 'a' + JSON.stringify({ items: zidovi[q], napa: !!izbor.napa, sm: !!izbor.sudomasina }), 'Automatski raspored');
      /* raspored je sada kupčev: promena mera ga ne pravi ponovo iz spiska fiksnih širina */
      x.presetKey = ''; x.st.touched = true; x.panel.dataset.preset = 'Automatski raspored'; x.panel.dataset.pi = 'auto';
    });
    a.forEach(function (x) { redraw(x, true); });
    cardsAgain(panel); if (window.zsRefresh) window.zsRefresh();
    return true;
  }
  /* frontalni prikaz svih zidova, kao na crtežu u koraku „Raspored“ */
  function autoPrikaz(panel) {
    var a = autoInsts(panel) || [];
    return a.map(function (x, q) {
      var d = dims(x); if (!d.ok) return '';
      x.dm = d; x.f = x.f || function (mm) { return numFmt(mm, d.K) + (d.K === 1 ? ' mm' : ' cm'); }; validate(x);
      return '<figure class="kauto-z" style="flex-grow:' + Math.max(1000, d.W) + '">' + (a.length > 1 ? '<figcaption>Zid ' + (q + 1) + '</figcaption>' : '') + draw(Object.assign(sceneLive(x), { goL: null, goR: null }), { K: d.K }) + '</figure>';
    }).join('');
  }
  function reset(panel) {
    var inst = INST && INST.get(panel); if (!inst) return;
    inst.st = newState(); inst.sel = { r: 'd', i: -1 }; inst.hist = []; inst.palOpen = false; inst.msg = ''; inst.presetKey = ''; inst.presetName = '';
    if (val(panel, 'type') === 'Kuhinja') render(inst);
  }
  function refresh(panel) { var inst = INST && INST.get(panel); if (inst && val(panel, 'type') === 'Kuhinja') { inst.dm = dims(inst); if (!inst.st.touched && inst.presetKey) applyBuild(inst); render(inst); commit(inst, false); cardsAgain(panel); } }
  function cardsAgain(panel) { (groupN(panel) >= 2 ? ZSOblik.groupOf(panel) : [panel]).forEach(function (w) { w.dispatchEvent(new Event('zs:presets')); }); }
  /* visine (radna ploča, gornji elementi) važe za celu kuhinju: zidovi koje klijent još nije dirao preuzimaju ih od zida koji je podesio */
  function shareM(inst, own) {
    var st = inst.st; if (own) st.mown = true;
    if (!st.mown || !window.ZSOblik || !ZSOblik.siblings) return;
    ZSOblik.siblings(inst.panel).forEach(function (p) {
      var o = INST && INST.get(p); if (!o || o === inst || o.st.mown || o.st.confirmed) return;
      o.st.m = { rad: st.m.rad, gd: st.m.gd, gv: st.m.gv }; render(o);
    });
  }
  function share(panel) { var inst = INST && INST.get(panel); if (inst) shareM(inst, false); }
  /* za „Proveru pre slanja“ u koraku Elementi */
  function check(panel) {
    var inst = INST && INST.get(panel); if (!inst) return null;
    inst.dm = dims(inst); var V = validate(inst), st = inst.st, u = function (R) { return R.length && R[0].t === 'ugao'; }, z = function (R) { return R.length && R[R.length - 1].t === 'ugao'; };
    return { err: V.err.slice(), conf: !!st.confirmed && !V.err.length, n: st.d.length + st.g.length, W: inst.dm.W, H: inst.dm.H, hasG: st.g.length > 0, m: { rad: st.m.rad, gd: st.m.gd, gv: st.m.gv },
      ugaoL: !!(u(st.d) || u(st.g)), ugaoR: !!(z(st.d) || z(st.g)) };
  }
  function confirmed(panel) {
    var inst = INST && INST.get(panel); if (!inst) return false;
    inst.dm = dims(inst); var V = validate(inst); return !!(inst.st.confirmed && !V.err.length);
  }
  function json(panel) {
    var inst = INST && INST.get(panel); if (!inst || !inst.st.confirmed) return null;
    inst.dm = dims(inst); var V = validate(inst); if (V.err.length) return null;
    return exportSt(inst, V);
  }
  function misc(panel) {
    var inst = INST && INST.get(panel); if (!inst) return null;
    inst.dm = dims(inst); var V = validate(inst);
    return { aparati: aparati(inst.st), zid: inst.link ? inst.link.uloga : inst.st.zid, ugao: V.ugao || null };
  }
  /* kartice gotovih modela (korak „Model“) */
  function groupCards(cur, n, info) {
    var h = '', W = 3000, H = 2600, cap = Math.min(n, 4);
    mList(n).forEach(function (P, i) {
      var svgs = '';
      for (var q = 0; q < cap; q++) {
        var side = { levo: q > 0, desno: q < n - 1 }, cw = (side.levo ? 900 : 0) + (side.desno ? 900 : 0);
        var b = build(JSON.stringify(wallRole(P, q, n)), W - cw, H, side), fake = { link: side, st: { d: b.d, g: b.g, ga: null } };
        normJoints(fake);
        var st = fake.st, L = layout(st, W), sc = { W: W, H: H, sk: 100, rad: 900, gd: 1400, gv: 720, d: st.d, g: st.g, gaps: L.gaps, endD: L.endD };
        sc.ugaoL = !!(st.d.length && st.d[0].t === 'ugao'); sc.ugaoR = !!(st.d.length && st.d[st.d.length - 1].t === 'ugao');
        svgs += draw(sc, { mini: true });
      }
      h += '<button type="button" class="pcard' + (String(i) === String(cur) ? ' on' : '') + '" data-pi="' + i + '" title="' + esc(P.s) + '"><span class="pimg khp khg khg' + cap + '">' + svgs + '</span><strong>' + esc(P.n) + '</strong><span>' + esc(P.s) + '</span></button>';
    });
    h += '<button type="button" class="pcard own' + (String(cur) === '-1' ? ' on' : '') + '" data-pi="-1"><span class="pimg khp">' + draw({ W: W, H: H, sk: 100, rad: 900, gd: 1400, gv: 720, d: [], g: [], gaps: [], endD: 0 }, { mini: true }) + '</span><strong>Po sopstvenoj meri</strong><span>sami crtate zid po zid, element po element</span></button>';
    return h;
  }
  /* kartica modela koji za upisane mere ne može da napravi sve iz naziva se ne nudi, uz razlog */
  function offer(h, panel) {
    var inst = panel && INST && INST.get(panel); if (!inst) return h;
    var n = groupN(panel), insts = n >= 2 ? ZSOblik.groupOf(panel).map(function (w) { return INST.get(w); }) : [inst];
    if (insts.some(function (x) { return !x || !dims(x).ok; })) return h;
    return h.replace(/<button type="button" class="pcard( on)?" data-pi="(\d+)"([\s\S]*?)<\/button>/g, function (all, on, i, rest) {
      var miss = n >= 2 ? plan(insts, mList(n)[+i]).miss : missing(promised(PRESETS[+i].k), sim(inst, PRESETS[+i].k));
      if (!miss.length) return all;
      return '<button type="button" class="pcard" disabled data-pi="' + i + '"' + rest + '<span class="pno">Ne staje za ove mere: ' + esc(miss.join(', ')) + '</span></button>';
    });
  }
  function cardsHtml(cur, panel) {
    var gn = panel ? groupN(panel) : 1;
    if (gn >= 2) return offer(groupCards(cur, gn), panel);
    var W = 3600, H = 2600, h = '';
    PRESETS.forEach(function (P, i) {
      var b = build(P.k, W, H), st = { d: b.d, g: b.g };
      var sc = { W: W, H: H, sk: 100, rad: 900, gd: 1400, gv: 720, d: st.d, g: st.g, gaps: [], endD: 0 };
      var L = layout(st, W);
      sc.endD = L.endD; sc.gaps = L.gaps;
      sc.ugaoL = false; sc.ugaoR = st.d.length && st.d[st.d.length - 1].t === 'ugao';
      h += '<button type="button" class="pcard' + (String(i) === String(cur) ? ' on' : '') + '" data-pi="' + i + '" title="' + esc(P.s) + '"><span class="pimg khp">' + draw(sc, { mini: true }) + '</span><strong>' + esc(P.n) + '</strong><span>' + esc(P.s) + '</span></button>';
    });
    h += '<button type="button" class="pcard own' + (String(cur) === '-1' ? ' on' : '') + '" data-pi="-1"><span class="pimg khp">' + draw({ W: W, H: H, sk: 100, rad: 900, gd: 1400, gv: 720, d: [], g: [], gaps: [], endD: 0 }, { mini: true }) + '</span><strong>Po sopstvenoj meri</strong><span>sami crtate zid element po element</span></button>';
    return offer(h, panel);
  }
  /* mala slika iz izvezenog JSON-a (lista elemenata, pregled) */
  function thumb(R, mw, mh) {
    try {
      var S = sceneOf(R); S.gaps = []; S.endD = 0;
      var s = draw(S, { mini: true }), w = mw || 150, h = mh || 120;
      return s.replace('<svg ', '<svg style="width:' + w + 'px;height:' + h + 'px" ');
    } catch (e) { return ''; }
  }

  /* spoj sa drugim zidovima (zove ga izbor oblika): link = {uloga, redni, od, levo, desno, angL, angR, nbL, nbR, opis} ili null */
  function setLink(panel, link) {
    var inst = INST && INST.get(panel); if (!inst) return;
    var reset = false, was = JSON.stringify([inst.link && inst.link.levo, inst.link && inst.link.desno]);
    inst.link = link || null;
    if (link) { inst.st.zid = link.uloga; if (!inst.st.d.length && !inst.st.g.length) { /* prazan zid: ugaoni se dodaje čim se izabere model */ } }
    var changed = was !== JSON.stringify([link && link.levo, link && link.desno]);
    if (changed && link && !inst.st.touched && inst.presetKey && inst.presetKey !== 'prazno') { inst.dm = dims(inst); applyBuild(inst); }
    if (link && (inst.st.d.length || inst.st.g.length || changed)) { if (changed && inst.st.touched) pushHist(inst); fitJoints(inst); if (inst.st.confirmed && changed) { inst.st.confirmed = false; reset = true; } }
    if (val(panel, 'type') === 'Kuhinja') { render(inst); }
    return reset;
  }
  /* postolje cele kuhinje (bira se u koraku „Model“): 'sokla' (po elementu) ili 'nogice' (+ sokla na klik); zl / zd = kraj uz zid */
  function setPod(panel, pod, zl, zd) {
    var inst = INST && INST.get(panel); if (!inst) return;
    var st = inst.st; st.pod = pod === 'nogice' ? 'nogice' : 'sokla'; st.zl = st.pod === 'nogice' && !!zl; st.zd = st.pod === 'nogice' && !!zd;
    if (val(panel, 'type') === 'Kuhinja') render(inst);
  }
  window.ZSKuhinja = { check: check, share: share, setPod: setPod, setLink: setLink, mount: mount, pick: pick, reset: reset, refresh: refresh, json: json, confirmed: confirmed, misc: misc, cardsHtml: cardsHtml, thumb: thumb, PRESETS: PRESETS, MPL: MPL, MPU: MPU, _build: build, _layout: layout, _validate: validate, _counts: counts, _draw: draw, _sync: syncUpper, _mk: mk, _export: exportSt, _toSek: toSek, _sirina: podesiSirinu, autoZidovi: autoZidovi, autoRadjeno: autoRadjeno, autoMere: autoMere, autoMenjano: autoMenjano, autoPrimeni: autoPrimeni, autoPrikaz: autoPrikaz };
})();
