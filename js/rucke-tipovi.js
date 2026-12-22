/* Vrste ručki i profila za ručke: jedan katalog za sajt i Studio (Studio ga učitava iz ../Web/js/).
   id u narudžbini:  rucka_tip = "sipka" | "gombica" | "skoljka" | "prof-g" | "prof-j" | "prof-c"
                     rucka_boja = "alu" | "crna" | "inox" | "mesing"
   Profili idu celom dužinom krila (vrata ili fronta fioke). Mere su tipične (mm), tačne zavise od proizvođača profila.
   Profil se kupuje u šipkama (obično 2,7 m, neki prodavci 3 m) i seče na meru krila. */
(function (w) {
  'use strict';
  var TIPOVI = [
    { id: 'sipka', naziv: 'Ručka šipka', grupa: 'rucka', kratko: 'šipka', opis: 'Klasična ručka na dva šrafa. Razmak rupa (c–c) 128 do 320 mm, prema veličini fronta.', pr: 31 },
    { id: 'gombica', naziv: 'Gombica', grupa: 'rucka', kratko: 'gombica', opis: 'Okrugla ili kockasta gombica, jedan šraf. Za manje fioke i vrata.', pr: 28, d: 30 },
    { id: 'skoljka', naziv: 'Školjka (ugradna)', grupa: 'rucka', kratko: 'školjka', opis: 'Ugradna ručka u udubljenju fronta, ne viri. Udubljenje se pravi glodanjem ili kupuje gotova ugradna školjka.', pr: 0, sw: 100, sh: 36 },
    { id: 'prof-g', naziv: 'G profil', grupa: 'profil', kratko: 'G profil', opis: 'Aluminijumski profil celom dužinom krila. Hvata se prstima sa gornje ivice (kod gornjih elemenata sa donje ivice).', pr: 9, vh: 24 },
    { id: 'prof-j', naziv: 'J profil', grupa: 'profil', kratko: 'J profil', opis: 'Profil celom dužinom, sa dubljim hvatom iza ivice. Štrči malo više, ali se lako hvata.', pr: 14, vh: 30 },
    { id: 'prof-c', naziv: 'C profil (ugradni)', grupa: 'profil', kratko: 'C profil', opis: 'Profil ugrađen u žleb na ivici fronta, skoro u ravni sa frontom. Najčistiji izgled, traži glodanje žleba.', pr: 2, vh: 18 }
  ];
  var BOJE = [
    { id: 'alu', naziv: 'Aluminijum (srebrna)', hex: '#c3c8ce' },
    { id: 'crna', naziv: 'Crna mat', hex: '#25272b' },
    { id: 'inox', naziv: 'Inox (čelik)', hex: '#aab1b8' },
    { id: 'mesing', naziv: 'Mesing mat (zlatna)', hex: '#b59a5b' }
  ];
  var DEF = 'sipka', DEFB = 'alu', PROFIL_SIPKA_MM = 2700;
  function get(id) { for (var i = 0; i < TIPOVI.length; i++) if (TIPOVI[i].id === id) return TIPOVI[i]; return TIPOVI[0]; }
  function ima(id) { for (var i = 0; i < TIPOVI.length; i++) if (TIPOVI[i].id === id) return true; return false; }
  function norm(id) { return ima(id) ? id : DEF; }
  function profil(id) { return get(id).grupa === 'profil'; }
  function boja(id) { for (var i = 0; i < BOJE.length; i++) if (BOJE[i].id === id) return BOJE[i]; return BOJE[0]; }
  function normBoja(id) { for (var i = 0; i < BOJE.length; i++) if (BOJE[i].id === id) return id; return DEFB; }
  function naziv(id, b) { var t = get(id); return t.naziv + (profil(id) || id !== 'sipka' ? ' · ' + boja(b).naziv.replace(/ \(.*\)$/, '').toLowerCase() : ''); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* mala ikona: prednji pogled krila sa ručkom, a kod profila i presek profila */
  function ikona(id, b) {
    var hx = boja(b).hex, s = '<svg class="ht-ic" viewBox="0 0 76 48" width="76" height="48" aria-hidden="true" focusable="false">' +
      '<rect x="3" y="4" width="40" height="40" rx="2" fill="#f3f1ec" stroke="#18314F" stroke-width="1.5"/>';
    if (id === 'sipka') s += '<line x1="36" y1="14" x2="36" y2="34" stroke="' + hx + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="36" cy="16" r="1.6" fill="#18314F"/><circle cx="36" cy="32" r="1.6" fill="#18314F"/>';
    else if (id === 'gombica') s += '<circle cx="35" cy="24" r="5" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
    else if (id === 'skoljka') s += '<ellipse cx="33" cy="24" rx="5.5" ry="9" fill="#18314F" opacity=".85"/><ellipse cx="33" cy="22.5" rx="3.8" ry="6.5" fill="' + hx + '" opacity=".9"/>';
    else if (id === 'prof-g') s += '<rect x="3" y="4" width="40" height="5.5" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
    else if (id === 'prof-j') s += '<rect x="3" y="4" width="40" height="7" fill="' + hx + '" stroke="#18314F" stroke-width="1"/><line x1="3" y1="11" x2="43" y2="11" stroke="#18314F" stroke-width=".8" stroke-dasharray="2 2"/>';
    else if (id === 'prof-c') s += '<rect x="3" y="4" width="40" height="4.5" fill="' + hx + '" stroke="#18314F" stroke-width="1"/><line x1="3" y1="7.2" x2="43" y2="7.2" stroke="#18314F" stroke-width=".8"/>';
    if (profil(id)) {
      s += '<g transform="translate(50 6)"><rect x="0" y="6" width="9" height="34" fill="#f3f1ec" stroke="#18314F" stroke-width="1.2"/>';
      if (id === 'prof-g') s += '<path d="M-3 4h18v5h-3V7H-1v9h-2z" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
      else if (id === 'prof-j') s += '<path d="M-3 4h18v4h-2V6H8v14H5V6h-8z" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
      else s += '<path d="M-1 5h14v3H4v5h8v3H-1z" fill="' + hx + '" stroke="#18314F" stroke-width="1"/>';
      s += '</g>';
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
    h += '</div><p class="rsp-hint ht-op">' + esc(get(cur).opis) + '</p>';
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
        out.push({ tip: e.tip, boja: e.boja, red: t.naziv + ', ' + boja(e.boja).naziv.toLowerCase() + ': oko ' + (Math.round(e.mm / 10) / 100).toString().replace('.', ',') + ' m sa rezervom 5 % = ' + sip + ' šipka(e) od 2,7 m, i ' + (e.kom * 2) + ' čepova za krajeve' });
      } else out.push({ tip: e.tip, boja: e.boja, red: t.naziv + ', ' + boja(e.boja).naziv.toLowerCase() + ': ' + e.kom + ' kom' });
    });
    return out;
  }

  w.ZSRucke = { tipovi: TIPOVI, boje: BOJE, DEF: DEF, DEFB: DEFB, get: get, ima: ima, norm: norm, profil: profil, boja: boja, normBoja: normBoja, naziv: naziv, ikona: ikona, birac: birac, spisak: spisak, SIPKA_MM: PROFIL_SIPKA_MM };
  if (typeof module !== 'undefined' && module.exports) module.exports = w.ZSRucke;
})(typeof window !== 'undefined' ? window : globalThis);
