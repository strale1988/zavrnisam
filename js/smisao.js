/* ZavrniSam: provera da li je element uopšte moguć („smisao“): mere po tipu, mm/cm zabune, broj vrata / polja / fioka u odnosu na mere.
   Isti spisak pravila je u bazi (funkcija zs_smisao, posalji_upit): ako menjaš ovde, menjaj i tamo (docs/AUTOMATIZACIJA.md).
   proveri(el) -> {err:[...], warn:[...]}: err = ne može da se pošalje (nemoguće), warn = samo upozorenje (neobično, ali može).
   Radi u pregledaču i u Node-u. */
(function (root) {
  'use strict';
  /* tip: [šir min, šir max, vis min, vis max, dub min, dub max] u mm */
  var OPSEG = {
    'Plakar': [300, 6000, 600, 3200, 250, 1000],
    'Komoda / cipelarnik': [250, 3500, 200, 2600, 150, 800],
    'TV komoda / polica': [300, 3500, 100, 2000, 150, 700],
    'Regal / biblioteka': [150, 4500, 250, 3200, 100, 800],
    'Police': [100, 4500, 10, 3200, 60, 800],
    'Radni sto': [400, 4000, 400, 1300, 300, 1300],
    'Ormarić za kupatilo': [200, 2500, 150, 2600, 80, 800],
    'Vitrina / servant': [250, 3000, 500, 2600, 150, 800],
    'Garderober / hodnik': [300, 6000, 200, 3200, 150, 1100],
    'Kuhinja': [500, 8000, 500, 3200, 250, 1000]
  };
  var IME = ['Širina', 'Visina', 'Dubina'];
  var n = function (x) { x = Number(x); return isFinite(x) ? x : 0; };

  /* najšire krilo na šarke prema crtežu (vrata mogu da pokrivaju samo neka polja); 0 = nema crteža */
  function sirinaKrila(r) {
    var max = 0;
    if (!r || !Array.isArray(r.polja) || !Array.isArray(r.vrata)) return 0;
    for (var i = 0; i < r.vrata.length; i++) {
      var v = r.vrata[i], w = 0;
      if (!v || v.vrsta === 'klizna') continue;
      for (var j = n(v.od); j <= n(v['do']); j++) { var p = r.polja[j]; if (!p || !(n(p.sirina_mm) > 0)) return 0; w += n(p.sirina_mm); }
      max = Math.max(max, w / Math.max(1, n(v.krila)));
    }
    return max;
  }

  function proveri(e) {
    var err = [], warn = [];
    if (!e || typeof e !== 'object') return { err: ['neispravan element'], warn: warn };
    var d = e.dimenzije || {}, k = d.jedinica === 'cm' ? 10 : 1, tip = String(e.tip || '');
    var M = [n(d.sirina) * k, n(d.visina) * k, n(d.dubina) * k], R = OPSEG[tip];
    var f = function (v) { return Math.round(v * 10) / 10; };
    if (!R) { err.push('izaberite šta pravite'); return { err: err, warn: warn }; }
    for (var i = 0; i < 3; i++) {
      if (!(M[i] > 0)) { err.push(IME[i] + ' nije upisana.'); continue; }
      if (M[i] < R[i * 2] || M[i] > R[i * 2 + 1])
        err.push(IME[i] + ' ' + f(M[i]) + ' mm nije moguća za ovaj tip (od ' + R[i * 2] + ' do ' + R[i * 2 + 1] + ' mm). Proverite jedinicu (mm ili cm).');
    }
    if (err.length) return { err: err, warn: warn };
    var W = M[0], H = M[1], D = M[2];
    var sok = n(e.visina_sokle_mm);
    if (sok > 0 && sok >= H) err.push('Sokla (' + f(sok) + ' mm) ne može biti viša od celog elementa (' + f(H) + ' mm).');
    else if (sok > 0 && sok > Math.min(250, H * 0.5)) warn.push('Sokla od ' + f(sok) + ' mm je neobično visoka. Proverite jedinicu.');
    var posebno = tip === 'Kuhinja' || e.lebdeca || e.mozaik;   /* brojeve za ove računa crtež zida / mozaika */
    if (!posebno) {
      var polja = Math.max(1, Math.round(n(e.broj_polja))), fioke = Math.round(n(e.broj_fioka)), pol = Math.round(n(e.broj_polica));
      var sarke = Math.round(n(e.broj_vrata)), klizna = Math.round(n(e.broj_klizna)), stakl = Math.round(n(e.broj_staklena));
      var unutra = Math.max(0, H - sok);
      if (n(e.broj_polja) > 0 && polja * 150 > W) err.push(polja + ' polja ne mogu stati na širinu ' + f(W) + ' mm (najmanje 150 mm po polju).');
      var vr = sarke + klizna + stakl;
      if (vr > 0) {
        var krilo = W / vr;
        if (krilo < 150) err.push(vr + ' vrata na širini ' + f(W) + ' mm su preuska (' + f(krilo) + ' mm po krilu, najmanje 150).');
        else if (sarke > 0 && klizna === 0) {
          var sk = sirinaKrila(e.raspored) || krilo;
          if (sk > 1200) err.push('Vrata na šarke širine ' + f(sk) + ' mm su preširoka (najviše 1200 mm). Dodajte krila.');
          else if (sk > 700) warn.push('Vrata na šarke od ' + f(sk) + ' mm su vrlo široka, preporuka je do 600 mm po krilu.');
        }
      }
      if (fioke > 0) {
        var poKol = Math.ceil(fioke / polja);
        if (poKol * 80 > unutra) err.push(fioke + ' fioka ne mogu stati u visinu ' + f(unutra) + ' mm (najmanje 80 mm po fioci).');
        else if (poKol * 120 > unutra) warn.push(fioke + ' fioka u visini od ' + f(unutra) + ' mm biće vrlo niske (manje od 120 mm).');
      }
      if (pol > 0 && Math.ceil(pol / polja) * 100 > unutra) warn.push(pol + ' polica je puno za visinu ' + f(unutra) + ' mm.');
      if (n(e.broj_sipki) > 0 && unutra < 800) warn.push('Šipka za garderobu traži visinu od bar 800 mm.');
      if (tip === 'Plakar' && D < 400 && n(e.broj_sipki) > 0) warn.push('Za vešalice plakar treba da bude dubok bar 450 mm.');
    }
    return { err: err, warn: warn };
  }
  var API = { proveri: proveri, OPSEG: OPSEG };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ZSSmisao = API;
})(typeof self !== 'undefined' ? self : this);
