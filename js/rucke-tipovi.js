/* Vrste ručki i profila za ručke: jedan katalog za sajt i Studio (Studio ga učitava iz ../Web/js/).
   id u narudžbini:  rucka_tip = "sipka" | "gombica" | "skoljka" | "iv-rucka" | "iv-profil"
   Stare narudžbine i projekti: "prof-g" / "prof-j" / "prof-c" (G, J, C profil, više se ne nude) čitaju se kao "iv-profil".
                     rucka_boja = "alu" | "crna" | "inox" | "mesing"
   Profil ide celom dužinom krila (vrata ili fronta fioke). Mere su tipične (mm), tačne zavise od proizvođača profila.
   Profil se kupuje u šipkama (obično 2,7 m, neki prodavci 3 m) i seče na meru krila. */
(function (w) {
  'use strict';
  var TIPOVI = [
    { id: 'sipka', naziv: 'Ručka šipka', grupa: 'rucka', kratko: 'šipka', opis: 'Klasična ručka na dva šrafa. Razmak rupa (c–c) 128 do 320 mm, prema veličini fronta.', pr: 31 },
    { id: 'gombica', naziv: 'Gombica', grupa: 'rucka', kratko: 'gombica', opis: 'Okrugla ili kockasta gombica, jedan šraf. Za manje fioke i vrata.', pr: 28, d: 30 },
    { id: 'skoljka', naziv: 'Školjka (ugradna)', grupa: 'rucka', kratko: 'školjka', opis: 'Ugradna ručka u udubljenju fronta, ne viri. Udubljenje se pravi glodanjem ili kupuje gotova ugradna školjka.', pr: 0, sw: 100, sh: 36 },
    { id: 'iv-rucka', naziv: 'Ivična ručka (kratka)', grupa: 'rucka', kratko: 'ivična ručka', opis: 'Kratka ručka (oko 200 mm) koja se šrafi preko ivice fronta. Ne smeta pri otvaranju.', pr: 18, vh: 14 },
    { id: 'iv-profil', naziv: 'Ivični profil (celom dužinom)', grupa: 'profil', kratko: 'ivični profil', opis: 'Tanak profil preko ivice, celom dužinom vrata ili fronta fioke. Hvata se prstima i ne smeta pri otvaranju.', pr: 18, vh: 14 }
  ];
  var BOJE = [
    { id: 'alu', naziv: 'Aluminijum (srebrna)', hex: '#c3c8ce' },
    { id: 'crna', naziv: 'Crna mat', hex: '#25272b' },
    { id: 'inox', naziv: 'Inox (čelik)', hex: '#aab1b8' },
    { id: 'mesing', naziv: 'Mesing mat (zlatna)', hex: '#b59a5b' }
  ];
  var DEF = 'sipka', DEFB = 'alu', PROFIL_SIPKA_MM = 2700;
  var STARI = { 'prof-g': 'iv-profil', 'prof-j': 'iv-profil', 'prof-c': 'iv-profil' };
  var NAPOMENA = 'Ručke su na crtežu i u 3D prikazane samo okvirno. Pre kupovine proverite ručku koju kupujete: izgled, dimenzije i način montaže.';
  var NAPOMENA_RUPE = 'Rupe i položaj ručki u planu sklapanja su samo primer. Bušite i montirajte prema uputstvu proizvođača ručke koju ste kupili.';
  function novi(id) { return STARI[id] || id; }
  function get(id) { id = novi(id); for (var i = 0; i < TIPOVI.length; i++) if (TIPOVI[i].id === id) return TIPOVI[i]; return TIPOVI[0]; }
  function ima(id) { id = novi(id); for (var i = 0; i < TIPOVI.length; i++) if (TIPOVI[i].id === id) return true; return false; }
  function norm(id) { return ima(id) ? novi(id) : DEF; }
  function profil(id) { return get(id).grupa === 'profil'; }
  function boja(id) { for (var i = 0; i < BOJE.length; i++) if (BOJE[i].id === id) return BOJE[i]; return BOJE[0]; }
  function normBoja(id) { for (var i = 0; i < BOJE.length; i++) if (BOJE[i].id === id) return id; return DEFB; }
  function naziv(id, b) { id = novi(id); var t = get(id); return t.naziv + (profil(id) || id !== 'sipka' ? ' · ' + boja(b).naziv.replace(/ \(.*\)$/, '').toLowerCase() : ''); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* mala ikona: prednji pogled krila sa ručkom, a kod profila i presek profila */
  function ikona(id, b) {
    id = novi(id); var hx = boja(b).hex, s = '<svg class="ht-ic" viewBox="0 0 76 48" width="76" height="48" aria-hidden="true" focusable="false">' +
      '<rect x="3" y="4" width="40" height="40" rx="2" fill="#f3f1ec" stroke="#18314F" stroke-width="1.5"/>';
    if (id === 'sipka') s += '<line x1="36" y1="14" x2="36" y2="34" stroke="' + hx + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="36" cy="16" r="1.6" fill="#18314F"/><circle cx="36" cy="32" r="1.6" fill="#18314F"/>';
    else if (id === 'gombica') s += '<circle cx="35" cy="24" r="5" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
    else if (id === 'skoljka') s += '<ellipse cx="33" cy="24" rx="5.5" ry="9" fill="#18314F" opacity=".85"/><ellipse cx="33" cy="22.5" rx="3.8" ry="6.5" fill="' + hx + '" opacity=".9"/>';
    else if (id === 'iv-rucka') s += '<rect x="19" y="2" width="20" height="6" rx="1" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
    else if (id === 'iv-profil') s += '<rect x="3" y="2" width="40" height="6" rx="1" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
    if (id === 'iv-rucka' || id === 'iv-profil') {   /* presek: pločica preko ivice fronta i mali spušten rub napred */
      s += '<g transform="translate(50 6)"><rect x="6" y="6" width="9" height="34" fill="#f3f1ec" stroke="#18314F" stroke-width="1.2"/>' +
        '<path d="M-2 2H15V6H1V14H-2z" fill="' + hx + '" stroke="#18314F" stroke-width="1"/></g>';
    }
    return s + '</svg>';
  }

  /* birač za sajt: kartice sa ikonom. opt = { name, attr: 'data-a="dht" data-j="2"', battr: 'data-a="dhb" data-j="2"', cur, boja } */
  function birac(opt) {
    var cur = norm(opt.cur), cb = normBoja(opt.boja), h = '<div class="rsp-ht" role="radiogroup" aria-label="Vrsta ručke">';
    TIPOVI.forEach(function (t) {
      var on = t.id === cur;
      h += '<label class="ht-c' + (on ? ' on' : '') + '" title="' + esc(t.opis) + '"><input type="radio" name="' + esc(opt.name) + '" ' + opt.attr + ' value="' + t.id + '"' + (on ? ' checked' : '') + '>' +
        ikona(t.id, cb) + '<b>' + esc(t.naziv) + '</b><small>' + (t.grupa === 'profil' ? 'celom dužinom' : 'komad') + '</small></label>';
    });
    h += '</div><p class="rsp-hint ht-op">' + esc(get(cur).opis) + '</p><p class="rsp-hint ht-nap">' + esc(NAPOMENA) + '</p>';
    {
      h += '<label class="rsp-in ht-b">boja / završna obrada <select ' + opt.battr + '>' + BOJE.map(function (b) { return '<option value="' + b.id + '"' + (b.id === cb ? ' selected' : '') + '>' + esc(b.naziv) + '</option>'; }).join('') + '</select></label>';
    }
    return h;
  }

  /* stavke za spisak za kupovinu: lista { tip, boja, komada, mm } -> redovi teksta. Profil: ukupna dužina + rezerva, u šipkama od 2,7 m */
  function spisak(lista) {
    var g = {}, out = [];
    (lista || []).forEach(function (x) {
      var t = norm(x.tip), k = t + '|' + normBoja(x.boja);
      g[k] = g[k] || { tip: t, boja: normBoja(x.boja), kom: 0, mm: 0 };
      g[k].kom += +x.komada || 0; g[k].mm += +x.mm || 0;
    });
    Object.keys(g).forEach(function (k) {
      var e = g[k], t = get(e.tip);
      if (t.grupa === 'profil') {
        var tot = Math.ceil(e.mm * 1.05 / 10) * 10, sip = Math.max(1, Math.ceil(tot / PROFIL_SIPKA_MM));
        out.push({ tip: e.tip, boja: e.boja, red: t.naziv + ', ' + boja(e.boja).naziv.toLowerCase() + ': oko ' + (Math.round(e.mm / 10) / 100).toString().replace('.', ',') + ' m sa rezervom 5 % = ' + sip + ' šipka(e) od 2,7 m, i ' + (e.kom * 2) + ' čepova za krajeve (ako ih proizvođač nudi)' });
      } else out.push({ tip: e.tip, boja: e.boja, red: t.naziv + ', ' + boja(e.boja).naziv.toLowerCase() + ': ' + e.kom + ' kom' });
    });
    return out;
  }

  w.ZSRucke = { tipovi: TIPOVI, boje: BOJE, DEF: DEF, DEFB: DEFB, get: get, ima: ima, norm: norm, profil: profil, boja: boja, normBoja: normBoja, naziv: naziv, ikona: ikona, birac: birac, spisak: spisak, NAPOMENA: NAPOMENA, NAPOMENA_RUPE: NAPOMENA_RUPE, SIPKA_MM: PROFIL_SIPKA_MM };
  if (typeof module !== 'undefined' && module.exports) module.exports = w.ZSRucke;
})(typeof window !== 'undefined' ? window : globalThis);
