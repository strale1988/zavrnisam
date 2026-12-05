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

  /* ---------- 3) Procena za ceo upit, po komadu ----------
     elementi = niz iz fajla upita (tip, dimenzije{sirina,visina,jedinica}, sadrzi[], dodatno[], broj_fioka, kuhinja{zidovi_mm[]}).
     Popust na količinu zavisi od ukupnog broja elemenata u upitu i važi na ukupan iznos (cene.json: popust_primena).
     Vraća { stavke:[{naziv,tip,kategorija,od,do,popust,cnc,akcija_od,akcija_do,nema}], ukupno:{od,do,akcija_od,akcija_do},
             popust, akcija:{naziv,procenat,do}|null } */
  function akcijaAktivna(c, danas) {
    var a = c && c.akcija; if (!a || !a.aktivna) return null;
    var kraj = a['do'] ? Date.parse(a['do'] + 'T23:59:59') : Infinity;
    return (danas || Date.now()) <= kraj ? a : null;
  }
  function osnova(c, u) {
    var pr = (c.tip_u_kategoriju || {})[u.tip] || { kategorija: 'srednji' }, od, doo, kat, kuhPop = 0;
    if (pr.kuhinja) {
      var m = num(u.sirina_mm) / 1000; if (m <= 0) return null;
      od = c.kuhinja.od * m; doo = c.kuhinja['do'] * m; kat = 'kuhinja';
      if (m >= c.kuhinja.popust_od_metara) kuhPop = c.kuhinja.popust_procenat;
    } else {
      kat = pr.kategorija;
      if (pr.ako_fioke && num(u.fioke) > 0) kat = pr.ako_fioke;
      if (pr.ako_visina_mm && num(u.visina_mm) >= pr.ako_visina_mm[0]) kat = pr.ako_visina_mm[1];
      if (pr.ako_klizna && u.klizna) kat = pr.ako_klizna;
      var k = nadji(c.kategorije, kat); if (!k) return null;
      od = k.od; doo = k['do'];
    }
    return { od: od, 'do': doo, kategorija: kat, kuhPopust: kuhPop };
  }
  function elementUlaz(e) {
    var d = e.dimenzije || {}, k = /mm/i.test(d.jedinica || '') ? 1 : 10, s = e.sadrzi || [], x = e.dodatno || [];
    var tip = String(e.tip || ''); if (/^Ostalo/i.test(tip)) tip = 'Ostalo';
    var sir = num(d.sirina) * k, kuh = e.kuhinja;
    if (kuh) { var z = kuh.zidovi_mm || kuh.zidovi || [], zs = 0; for (var i = 0; i < z.length; i++) zs += num(z[i]); if (zs > 0) sir = zs; }
    return { tip: tip, sirina_mm: sir, visina_mm: num(d.visina) * k,
      fioke: num(e.broj_fioka) > 0 || s.indexOf('Fioke') > -1 ? Math.max(1, num(e.broj_fioka)) : 0,
      klizna: s.indexOf('Klizna vrata') > -1,
      cnc: x.some(function (t) { return /CNC/i.test(t); }) };
  }
  function cenaUpita(cene, elementi, danas) {
    var c = cene && cene.crtanje; if (!c) return null;
    var N = Math.max(1, (elementi || []).length), qp = 0;
    (c.popusti_kolicina || []).forEach(function (p) { if (N >= p.od && (p['do'] == null || N <= p['do'])) qp = Math.max(qp, p.procenat); });
    var ak = akcijaAktivna(c, danas), out = { stavke: [], popust: qp, akcija: ak ? { naziv: ak.naziv, procenat: ak.procenat, 'do': ak['do'] } : null,
      ukupno: { od: 0, 'do': 0, akcija_od: 0, akcija_do: 0 } };
    (elementi || []).forEach(function (e, i) {
      var u = elementUlaz(e), b = osnova(c, u), naziv = e.naziv || ('Element ' + (i + 1));
      if (!b) { out.stavke.push({ naziv: naziv, tip: e.tip || '', nema: true }); return; }
      var pop = Math.max(qp, b.kuhPopust), cnc = u.cnc ? c.dodaci.cnc_procenat : 0, f = (1 - pop / 100) * (1 + cnc / 100);
      var od = r10(b.od * f), doo = r10(b['do'] * f), aod = od, ado = doo;
      if (ak) {
        var g = 1 - ak.procenat / 100;
        if (ak.sabira_sa_popustom === false) { var pm = Math.max(pop, ak.procenat); var f2 = (1 - pm / 100) * (1 + cnc / 100); aod = r10(b.od * f2); ado = r10(b['do'] * f2); }
        else { aod = r10(od * g); ado = r10(doo * g); }
      }
      out.stavke.push({ naziv: naziv, tip: e.tip || '', kategorija: b.kategorija, od: od, 'do': doo, popust: pop, cnc: cnc, akcija_od: aod, akcija_do: ado });
      out.ukupno.od += od; out.ukupno['do'] += doo; out.ukupno.akcija_od += aod; out.ukupno.akcija_do += ado;
    });
    return out;
  }

  /* ---------- 4) Konačna cena crteža po pravilima (Studio) ----------
     e = { naziv, tip, sirina_mm, visina_mm, komada, cnc(bool),
           fioke, vrata, klizna_vrata, ogledala, polja, delova }   (brojevi iz stvarnog crteža)
     Početak je 'od' cene kategorije, pa se dodaje po stavkama iz cene.json -> crtanje.pravila.
     cenaCrteza vraća cenu JEDNOG komada pre popusta: { cena, osnova, linije[], po_pravilima, raspon_od, raspon_do,
                                                        iznad_raspona, kategorija, kuhPopust } ili null. */
  function cenaCrteza(cene, e) {
    var c = cene && cene.crtanje; if (!c) return null;
    var b = osnova(c, { tip: e.tip, sirina_mm: e.sirina_mm, visina_mm: e.visina_mm, fioke: e.fioke, klizna: num(e.klizna_vrata) > 0 });
    if (!b) return null;
    var pr = c.pravila || {}, kuh = b.kategorija === 'kuhinja', m = kuh ? num(e.sirina_mm) / 1000 : 1;
    var linije = [], extra = 0;
    (pr.stavke || []).forEach(function (s) {
      var q = num(e[s.mera]), n = Math.floor(q - num(s.uracunato) * m + 1e-9);
      if (n <= 0 || !num(s.iznos)) return;
      var iz = n * num(s.iznos); extra += iz;
      linije.push({ id: s.id, naziv: s.naziv, kolicina: n, jedinica: s.jedinica || '', iznos: r10(iz) });
    });
    var zbir = b.od + extra, cena = zbir, iznad = false;
    if (pr.ne_prelazi_raspon !== false) { iznad = zbir > b['do'] + 0.5; cena = Math.min(Math.max(zbir, b.od), b['do']); }
    return { cena: r10(cena), osnova: r10(b.od), linije: linije, po_pravilima: r10(zbir), raspon_od: r10(b.od), raspon_do: r10(b['do']),
      iznad_raspona: iznad, kategorija: b.kategorija, kuhPopust: b.kuhPopust };
  }

  /* ---------- 5) Konačna ponuda za ceo projekat ----------
     elementi = niz kao za cenaCrteza (svaki RAZLIČIT komad, 'komada' = koliko ih ima).
     Popust na količinu zavisi od ukupnog broja komada, akcija se računa kao na sajtu (cene.json -> akcija).
     Vraća { stavke:[{naziv,tip,kategorija,komada,osnova,linije,po_pravilima,iznad_raspona,raspon_od,raspon_do,popust,cnc,
                      redovno,cena,akcija_cena,nema}], komada, popust, akcija:{naziv,procenat,do}|null,
             ukupno:{redovno,sa_popustom,akcija,za_uplatu} }
     redovno = jedna cena bez popusta (sa CNC), cena = sa popustom na količinu, akcija_cena = sa akcijom (ili null). */
  function cenaPonude(cene, elementi, danas) {
    var c = cene && cene.crtanje; if (!c) return null;
    var N = 0; (elementi || []).forEach(function (e) { N += Math.max(1, Math.floor(num(e.komada)) || 1); });
    N = Math.max(1, N);
    var qp = 0; (c.popusti_kolicina || []).forEach(function (p) { if (N >= p.od && (p['do'] == null || N <= p['do'])) qp = Math.max(qp, p.procenat); });
    var ak = akcijaAktivna(c, danas);
    var out = { stavke: [], komada: N, popust: qp, akcija: ak ? { naziv: ak.naziv, procenat: ak.procenat, 'do': ak['do'] } : null,
      ukupno: { redovno: 0, sa_popustom: 0, akcija: 0, za_uplatu: 0 } };
    (elementi || []).forEach(function (e, i) {
      var q = Math.max(1, Math.floor(num(e.komada)) || 1), naziv = e.naziv || ('Element ' + (i + 1)), r = cenaCrteza(cene, e);
      if (!r) { out.stavke.push({ naziv: naziv, tip: e.tip || '', komada: q, nema: true }); return; }
      var pop = Math.max(qp, r.kuhPopust), cnc = e.cnc ? c.dodaci.cnc_procenat : 0;
      var redovno = r10(r.cena * (1 + cnc / 100)), jed = r10(r.cena * (1 - pop / 100) * (1 + cnc / 100)), jedAk = null;
      if (ak) {
        if (ak.sabira_sa_popustom === false) jedAk = r10(r.cena * (1 - Math.max(pop, ak.procenat) / 100) * (1 + cnc / 100));
        else jedAk = r10(jed * (1 - ak.procenat / 100));
      }
      out.stavke.push({ naziv: naziv, tip: e.tip || '', kategorija: r.kategorija, komada: q, osnova: r.osnova, linije: r.linije, po_pravilima: r.po_pravilima,
        iznad_raspona: r.iznad_raspona, raspon_od: r.raspon_od, raspon_do: r.raspon_do, popust: pop, cnc: cnc, redovno: redovno, cena: jed, akcija_cena: jedAk });
      out.ukupno.redovno += redovno * q; out.ukupno.sa_popustom += jed * q; out.ukupno.akcija += (jedAk == null ? jed : jedAk) * q;
    });
    out.ukupno.za_uplatu = ak ? out.ukupno.akcija : out.ukupno.sa_popustom;
    return out;
  }

  function ucitaj(url) {
    return fetch(url || 'cene.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('cene.json ' + r.status); return r.json();
    });
  }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  return { cenaCrtanja: cenaCrtanja, cenaNamestaja: cenaNamestaja, cenaUpita: cenaUpita, cenaCrteza: cenaCrteza, cenaPonude: cenaPonude, akcijaAktivna: akcijaAktivna, elementUlaz: elementUlaz, ucitaj: ucitaj, fmt: fmt };
});
