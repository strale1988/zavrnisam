/* ZavrniSam: zajednički obračun cena.
   Koristi ga i sajt (okvirna cena crtanja) i aplikacija za crtanje (cena finalnog nameštaja).
   Sve cene dolaze iz cene.json. Kod ne sadrži nijednu cenu.
   Browser: <script src="cene-racun.js"></script>  ->  window.ZSCene
   Node:    const ZS = require('./cene-racun.js'); */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ZSCene = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function r10(n) { return Math.round(n / 10) * 10; }
  function num(v) { v = parseFloat(v); return isNaN(v) ? 0 : v; }
  function nadji(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }

  /* ---------- 1) Cena crtanja (usluga), za sajt i za ponudu ----------
     u = { tip, sirina_mm, visina_mm, komada, fioke, klizna(bool), cnc(bool) }
     vraća { od, do, kategorija, popust, cnc } ili null ako nema dovoljno podataka */
  function cenaCrtanja(cene, u) {
    var c = cene && cene.crtanje; if (!c) return null;
    var n = Math.max(1, Math.floor(num(u.komada)) || 1);
    var pr = (c.tip_u_kategoriju || {})[u.tip] || { kategorija: 'srednji' };
    var od, doo, kat, popust = 0;

    if (pr.kuhinja) {
      var m = num(u.sirina_mm) / 1000; if (m <= 0) return null;
      od = c.kuhinja.od * m; doo = c.kuhinja['do'] * m; kat = 'kuhinja';
      if (m >= c.kuhinja.popust_od_metara) popust = c.kuhinja.popust_procenat;
    } else {
      kat = pr.kategorija;
      if (pr.ako_fioke && num(u.fioke) > 0) kat = pr.ako_fioke;
      if (pr.ako_visina_mm && num(u.visina_mm) >= pr.ako_visina_mm[0]) kat = pr.ako_visina_mm[1];
      if (pr.ako_klizna && u.klizna) kat = pr.ako_klizna;
      var k = nadji(c.kategorije, kat); if (!k) return null;
      od = k.od; doo = k['do'];
    }
    od *= n; doo *= n;
    (c.popusti_kolicina || []).forEach(function (p) {
      if (n >= p.od && (p['do'] == null || n <= p['do'])) popust = Math.max(popust, p.procenat);
    });
    var f = 1 - popust / 100, cnc = u.cnc ? c.dodaci.cnc_procenat : 0;
    f *= 1 + cnc / 100;
    return { od: r10(od * f), 'do': r10(doo * f), kategorija: kat, popust: popust, cnc: cnc };
  }

  /* ---------- 2) Cena finalnog nameštaja (materijal + kant + sečenje + okov) ----------
     d = {
       delovi: [ { duzina_mm, sirina_mm, kom, ploca:'lmdp18', kant_mm:{ abs_04:0, abs_2:0 } }, ... ],
       okov:   { sarka:8, konfirmat:12, ... },        // id iz cene.json -> okovi
       ogledalo_m2: 0
     }
     vraća { ploce:[{id,naziv,m2,iznos}], kant, secenje, okov:[...], ogledalo, ukupno } */
  function cenaNamestaja(cene, d) {
    var mat = cene.materijali, out = { ploce: [], okov: [] }, ukupno = 0;
    var m2 = {}, kantM = {}, obimMm = 0;

    (d.delovi || []).forEach(function (p) {
      var kom = Math.max(1, num(p.kom) || 1), a = num(p.duzina_mm), b = num(p.sirina_mm);
      var id = p.ploca || 'lmdp18';
      m2[id] = (m2[id] || 0) + a * b * kom / 1e6;
      obimMm += 2 * (a + b) * kom;
      var km = p.kant_mm || {};
      Object.keys(km).forEach(function (t) { kantM[t] = (kantM[t] || 0) + num(km[t]) * kom / 1000; });
    });

    Object.keys(m2).forEach(function (id) {
      var pl = nadji(mat.ploce, id); if (!pl) return;
      var kv = m2[id] * (1 + mat.otpad_procenat / 100), iznos = kv * pl.cena_m2;
      out.ploce.push({ id: id, naziv: pl.naziv, m2: Math.round(kv * 100) / 100, iznos: r10(iznos) });
      ukupno += iznos;
    });

    out.kant = Object.keys(kantM).map(function (t) {
      var k = cene.kantovanje[t]; if (!k) return null;
      var iznos = kantM[t] * k.cena_m; ukupno += iznos;
      return { id: t, naziv: k.naziv, m: Math.round(kantM[t] * 10) / 10, iznos: r10(iznos) };
    }).filter(Boolean);

    var sm = obimMm / 2 / 1000, siz = Math.max(sm * cene.secenje.cena_m, (d.delovi || []).length ? cene.secenje.minimum : 0);
    out.secenje = { m: Math.round(sm * 10) / 10, iznos: r10(siz) }; ukupno += siz;

    Object.keys(d.okov || {}).forEach(function (id) {
      var o = nadji(cene.okovi, id), q = num(d.okov[id]); if (!o || q <= 0) return;
      var iznos = q * o.cena; ukupno += iznos;
      out.okov.push({ id: id, naziv: o.naziv, kom: q, iznos: r10(iznos) });
    });

    var og = num(d.ogledalo_m2);
    out.ogledalo = og > 0 ? { m2: og, iznos: r10(og * mat.ogledalo.cena_m2) } : null;
    if (out.ogledalo) ukupno += og * mat.ogledalo.cena_m2;

    out.ukupno = r10(ukupno);
    return out;
  }

  function ucitaj(url) {
    return fetch(url || 'cene.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('cene.json ' + r.status); return r.json();
    });
  }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  return { cenaCrtanja: cenaCrtanja, cenaNamestaja: cenaNamestaja, ucitaj: ucitaj, fmt: fmt };
});
