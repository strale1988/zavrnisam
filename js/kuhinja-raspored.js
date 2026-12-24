/* ZavrniSam: „Napravi mi raspored“ (tačka 7). Kupac upiše zidove i štiklira šta mu treba, sajt popuni sve zidove.
   Ovde su samo pravila slaganja; elemente, ugaone i crtež pravi crtez-kuhinje.js (ZSKuhinja.auto*).
   Pravila: visoki elementi samo na slobodnom kraju niza · sudomašina uz sudoperu · sudopera i ploča nisu jedna do druge ·
   ploča nije tik uz ugao ni uz visoki element · fioke nikad uz ugaoni element (sudar pri otvaranju) · ništa se ne izostavlja tiho.
   Browser: <script src="js/kuhinja-raspored.js"></script> -> window.ZSRasporedKuh */
(function () {
  'use strict';
  /* PRETPOSTAVKE (potvrditi): najmanji element između sudopere i ploče i uz ploču, najmanji element koji se uopšte pravi */
  var RAZMAK = 300, NAJMANJI = 200, SIR = 600;
  var IME = { sudopera: 'sudopera', sudomasina: 'sudomašina', ploca: 'ploča za kuvanje', rerna: 'rerna', frizider: 'frižider', mikro: 'mikrotalasna', ostava: 'ostava', napa: 'napa' };

  function podrazumevano() { return { sudopera: true, ploca: true, rerna: 'ispod', frizider: true, sudomasina: true, napa: true, mikro: false, ostava: false }; }
  /* međusobne zavisnosti izbora; vraća očišćenu kopiju i razloge za ugašena polja */
  function uskladi(o) {
    var x = {}, k, off = {};
    for (k in o) x[k] = o[k];
    if (x.na_ostrvu_sudopera) { x.sudopera = false; off.sudopera = 'na ostrvu je'; }
    if (x.na_ostrvu_ploca) { x.ploca = false; x.napa = false; off.ploca = 'na ostrvu je'; off.napa = 'na ostrvu je'; }
    if (!x.sudopera && !x.na_ostrvu_sudopera) { x.sudomasina = false; off.sudomasina = 'ide uz sudoperu'; }
    if (x.na_ostrvu_sudopera) { x.sudomasina = false; off.sudomasina = 'ide uz sudoperu na ostrvu'; }
    if (!x.ploca) { x.napa = false; off.napa = off.napa || 'ide iznad ploče'; if (x.rerna === 'ispod') x.rerna = 'visoko'; off.ispod = 'nema ploče na zidu'; }
    if (x.rerna !== 'visoko') { x.mikro = false; off.mikro = 'za sada samo u visokom elementu, uz rernu'; }
    return { o: x, off: off };
  }
  function visoki(o) {
    var a = [];
    if (o.frizider) a.push('frizider');
    if (o.rerna === 'visoko') a.push('kolona');
    if (o.ostava) a.push('ostava');
    return a;
  }
  function visokiEl(k, o, H) {
    var vis = Math.min(2120, H - 60);
    if (k === 'frizider') return ['frizider', SIR, { frizider: 'ugradni', visina: 1780 }, true];
    if (k === 'kolona') return ['kolona', SIR, { kolona: o.mikro ? 'rerna_mikro' : 'rerna', visina: vis }, true];
    return ['kolona', SIR, { kolona: 'ostava', visina: vis }, true];
  }

  /* jedan zid: ivice „visoki / ugao / zid“, u jezgru sudopera(+sudomašina) i ploča. Vraća {items, kazna} ili null. */
  function zid(w, levi, desni, sud, ploca, dw, o) {
    var C = w.W - w.cwL - w.cwR - SIR * (levi.length + desni.length);
    if (C < 0) return null;
    var L = levi.length ? 'visoki' : w.cwL ? 'ugao' : 'kraj', D = desni.length ? 'visoki' : w.cwR ? 'ugao' : 'kraj';
    var redosledi = [[]];
    if (sud && ploca) redosledi = [['S', 'P'], ['P', 'S']];
    else if (sud) redosledi = [['S']];
    else if (ploca) redosledi = [['P']];
    var naj = null;
    redosledi.forEach(function (red) {
      (sud && dw ? [0, 1] : [0]).forEach(function (dwLevo) {
        var u = [], i;
        red.forEach(function (r) {
          if (r === 'P') u.push({ t: 'ploca', w: SIR });
          else {
            var s = { t: 'sudopera', w: SIR }, m = { t: 'sudomasina', w: dw };
            if (!dw) u.push(s); else if (dwLevo) u.push(m, s); else u.push(s, m);
          }
        });
        /* razmaci: g[0] levo od prvog, g[n] desno od poslednjeg */
        var n = u.length, g = [], min = [];
        for (i = 0; i <= n; i++) {
          var a = i === 0 ? L : u[i - 1].t, b = i === n ? D : u[i].t, m0 = 0;
          if ((a === 'ploca' && /^(sudopera|sudomasina)$/.test(b)) || (b === 'ploca' && /^(sudopera|sudomasina)$/.test(a))) m0 = RAZMAK;
          if ((a === 'ploca' && /^(ugao|visoki)$/.test(b)) || (b === 'ploca' && /^(ugao|visoki)$/.test(a))) m0 = RAZMAK;
          min.push(m0); g.push(m0);
        }
        var rest = C - u.reduce(function (s, x) { return s + x.w; }, 0) - min.reduce(function (s, x) { return s + x; }, 0);
        if (rest < 0) return;
        var kazna = 0, S = u.filter(function (x) { return x.t === 'sudopera'; })[0], P = u.filter(function (x) { return x.t === 'ploca'; })[0];
        if (S && rest >= 200) { S.w = 800; rest -= 200; }
        if (n) {
          /* redosled punjenja: radna površina između sudopere i ploče, zatim uz ploču, pa ostalo */
          var vaznost = [];
          for (i = 0; i <= n; i++) {
            var a2 = i === 0 ? L : u[i - 1].t, b2 = i === n ? D : u[i].t;
            var izmedju = (a2 === 'ploca' && /sudo/.test(b2)) || (b2 === 'ploca' && /sudo/.test(a2));
            var uzP = a2 === 'ploca' || b2 === 'ploca';
            /* sudomašina i sudopera se ne razdvajaju */
            if ((a2 === 'sudopera' && b2 === 'sudomasina') || (a2 === 'sudomasina' && b2 === 'sudopera')) continue;
            vaznost.push({ i: i, p: izmedju ? 0 : uzP ? 1 : 2 });
          }
          vaznost.sort(function (x, y) { return x.p - y.p || y.i - x.i; });
          vaznost.forEach(function (v) {
            if (v.p > 1 || !rest) return;
            var cilj = v.p === 0 ? 600 : RAZMAK, add = Math.min(rest, Math.max(0, cilj - g[v.i]));
            if (g[v.i] + add < NAJMANJI) return;
            g[v.i] += add; rest -= add;
          });
          if (rest) {
            var gde = vaznost.filter(function (v) { return g[v.i] > 0 || rest >= NAJMANJI; }).sort(function (x, y) { return y.p - x.p || y.i - x.i; })[0];
            if (gde) { g[gde.i] += rest; rest = 0; }
            /* sudopera najviše 800: nad širom Studio sušilicu pravi sa pregradom koja ulazi u letvu; višak ide u popunu */
            else g[n] += rest;
          }
          if (P) {
            var ip = u.indexOf(P);
            if ((ip === 0 && L === 'kraj' && g[0] < RAZMAK) || (ip === n - 1 && D === 'kraj' && g[n] < RAZMAK)) kazna += 25;
          }
          if (S && P) {
            var is = u.indexOf(S), ip2 = u.indexOf(P), od = Math.min(is, ip2), doo = Math.max(is, ip2), put = 0;
            for (i = od + 1; i <= doo; i++) put += g[i];
            if (put < 600) kazna += 20; else if (put > 1800) kazna += 10;
          }
          if (S) {
            var k = u.indexOf(S);
            if ((k === 0 && !g[0] && L !== 'kraj') || (k === n - 1 && !g[n] && D !== 'kraj')) kazna += 8;
            if (dw) { var j = u.map(function (x) { return x.t; }).indexOf('sudomasina'); if ((j === 0 && !g[0] && L === 'ugao') || (j === n - 1 && !g[n] && D === 'ugao')) kazna += 15; }
          }
        } else g[0] = C;

        /* slaganje u elemente */
        var items = [];
        levi.forEach(function (k) { items.push(visokiEl(k, o, w.H)); });
        for (i = 0; i <= n; i++) {
          var sir = g[i], lt = i === 0 ? L : u[i - 1].t, rt = i === n ? D : u[i].t;
          if (sir > 0) {
            if (sir < NAJMANJI) items.push(['popuna', sir, null, false]);
            else {
              var kom = Math.ceil(sir / 800), po = Math.floor(sir / kom / 10) * 10, q;
              for (q = 0; q < kom; q++) {
                var sw = q === kom - 1 ? sir - po * (kom - 1) : po;
                var uzUgao = (q === 0 && lt === 'ugao') || (q === kom - 1 && rt === 'ugao');
                var fioke = !uzUgao && sw >= 300 && (lt === 'ploca' || rt === 'ploca' ? (lt === 'ploca' ? q === 0 : q === kom - 1) : q % 2 === 1);
                items.push([fioke ? 'fioke' : 'vrata', sw, null, false]);
              }
            }
          }
          if (i < n) {
            var e = u[i];
            items.push([e.t, e.w, e.t === 'ploca' ? { ispod: o.rerna === 'ispod' ? 'rerna' : 'fioke' } : null, false]);
          }
        }
        desni.forEach(function (k) { items.push(visokiEl(k, o, w.H)); });
        if (!naj || kazna < naj.kazna) naj = { items: items, kazna: kazna };
      });
    });
    return naj;
  }

  /* svi zidovi: sve raspodele sudopere, ploče i visokih elemenata; vraća predloge od najboljeg */
  function predlozi(zidovi, o, dw) {
    var n = zidovi.length, T = visoki(o), out = [], vidjeno = {};
    var mesta = [{ z: 0, s: 'L' }, { z: n - 1, s: 'D' }];
    var sudZ = o.sudopera ? zidovi.map(function (_, i) { return i; }) : [-1];
    var plZ = o.ploca ? zidovi.map(function (_, i) { return i; }) : [-1];
    var najduzi = zidovi.reduce(function (a, z, i) { return z.W > zidovi[a].W ? i : a; }, 0);
    for (var m = 0; m < (1 << T.length); m++) {
      var kraj = mesta.map(function () { return []; });
      T.forEach(function (k, i) { kraj[(m >> i) & 1].push(k); });
      /* na levom kraju frižider je krajnji, na desnom takođe */
      kraj[1].reverse();
      sudZ.forEach(function (s) {
        plZ.forEach(function (p) {
          var items = [], kazna = 0, i;
          for (i = 0; i < n; i++) {
            var levi = i === 0 ? kraj[0] : [], desni = i === n - 1 ? kraj[1] : [];
            var r = zid(zidovi[i], levi, desni, s === i, p === i, o.sudomasina ? dw : 0, o);
            if (!r) return;
            items.push(r.items); kazna += r.kazna;
            /* prazan ostatak zida koji ne može ni popunom da se popuni nije greška */
          }
          if (kraj[0].length && kraj[1].length) kazna += T.indexOf('frizider') >= 0 && kraj[0].indexOf('frizider') >= 0 ? 4 : 6;
          if (kraj[1].indexOf('frizider') >= 0) kazna += 2;
          if (s >= 0) { kazna += n === 3 ? (s === 1 ? 0 : 6) : (s === najduzi ? 0 : 4); }
          if (s >= 0 && p >= 0 && s !== p && Math.abs(s - p) > 1) kazna += 12;
          if (n > 1 && p >= 0 && s >= 0 && s === p) kazna += 5;
          var sig = JSON.stringify(items);
          if (vidjeno[sig]) return; vidjeno[sig] = 1;
          out.push({ zidovi: items, kazna: kazna });
        });
      });
    }
    return out.sort(function (a, b) { return a.kazna - b.kazna; });
  }

  /* zidovi = [{W,H,cwL,cwR}]; izbor = kao podrazumevano(). Vraća {ok, predlozi, napomene, izbor} ili {ok:false, razlog, bez[]} */
  function napravi(zidovi, izbor) {
    var o = uskladi(izbor).o, napomene = [], i;
    for (i = 0; i < zidovi.length; i++) {
      var z = zidovi[i];
      if (z.cwL + z.cwR > z.W + 0.5) return { ok: false, razlog: 'Zid ' + (zidovi.length > 1 ? i + 1 + ' ' : '') + 'je prekratak za ugaone elemente: treba najmanje ' + (z.cwL + z.cwR) + ' mm, a upisano je ' + z.W + ' mm.', bez: [] };
      if (z.H < (visoki(o).length ? 1900 : 1700)) return { ok: false, razlog: 'Visina zida ' + z.H + ' mm je premala' + (visoki(o).length ? ' za visoke elemente (potrebno najmanje 1900 mm).' : ' za gornje elemente (potrebno najmanje 1700 mm).'), bez: [] };
    }
    if (!(o.sudopera || o.ploca || visoki(o).length)) return { ok: false, razlog: 'Štiklirajte bar jedan uređaj ili ostavu.', bez: [] };
    var p = predlozi(zidovi, o, 600);
    if (!p.length && o.sudomasina) { p = predlozi(zidovi, o, 450); if (p.length) napomene.push('Sudomašina je 45 cm, jer šira (60 cm) ne staje.'); }
    if (p.length) return { ok: true, predlozi: p.slice(0, 6), napomene: napomene, izbor: o };
    /* ne staje: koje jedno (ili dva) skidanje sa spiska rešava; kupac bira, ništa se ne skida samo */
    var kand = ['ostava', 'mikro', 'sudomasina', 'frizider', 'rerna', 'ploca', 'sudopera'].filter(function (k) { return k !== 'mikro' && (k === 'rerna' ? o.rerna === 'visoko' : o[k]); });
    function bezOvih(a) {
      var x = {}, k; for (k in o) x[k] = o[k];
      a.forEach(function (k) { x[k] = k === 'rerna' ? (x.ploca ? 'ispod' : '') : false; });
      var u = uskladi(x).o;
      return (u.sudopera || u.ploca || visoki(u).length) && (predlozi(zidovi, u, 600).length || (u.sudomasina && predlozi(zidovi, u, 450).length));
    }
    var bez = kand.filter(function (k) { return bezOvih([k]); }).map(function (k) { return [k]; });
    if (!bez.length) kand.forEach(function (a, x) { kand.slice(x + 1).forEach(function (b) { if (bez.length < 4 && bezOvih([a, b])) bez.push([a, b]); }); });
    var vis = visoki(o).length * SIR, ima = zidovi.reduce(function (s, z) { return s + Math.max(0, z.W - z.cwL - z.cwR); }, 0);
    var treba = vis + (o.sudopera ? SIR : 0) + (o.ploca ? SIR : 0) + (o.sudomasina ? 450 : 0) + (o.sudopera && o.ploca ? RAZMAK : 0);
    return { ok: false, razlog: 'Ne staje sve što ste izabrali: ' + (treba > ima ? 'potrebno je najmanje ' + treba + ' mm, a slobodno uz zidove ima ' + ima + ' mm.' : 'uređaji ne mogu da se rasporede uz pravila o razmaku (ploča ne ide tik uz ugao, visoki element ni sudoperu).'), bez: bez.map(function (a) { return { kljuc: a, ime: a.map(function (k) { return k === 'rerna' ? 'rerne u visini (ide ispod ploče)' : IME[k]; }).join(' i ') }; }) };
  }

  var api = { podrazumevano: podrazumevano, uskladi: uskladi, napravi: napravi, IME: IME };

  /* ---------- kartica na sajtu ---------- */
  if (typeof document !== 'undefined') {
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var vlasnik = function (p) { var w = window.ZSOblik && ZSOblik.groupOf(p); return (w && w[0]) || p; };
    var zidoviOf = function (p) { var w = (window.ZSOblik && ZSOblik.groupOf(p)) || []; return w.length ? w : [p]; };
    var stanje = function (p) { var v = vlasnik(p); if (!v._kauto) v._kauto = { izbor: podrazumevano(), rez: null, i: 0, mere: '' }; return v._kauto; };
    var saOstrva = function (p, o) {
      var inf = window.ZSOblik && ZSOblik.info ? ZSOblik.info(p) : null, io = inf && inf.ostrvo, x = {}, k;
      for (k in o) x[k] = o[k];
      x.na_ostrvu_sudopera = !!(io && io.sudopera); x.na_ostrvu_ploca = !!(io && io.ploca);
      return x;
    };
    var render = function (p) {
      var host = p.querySelector('[data-krasp]'); if (!host) return;
      var on = p.dataset.tip === 'Kuhinja' && window.ZSOblik && ZSOblik.chosen(p) && window.ZSKuhinja;
      host.hidden = !on; if (!on) { host.innerHTML = ''; return; }
      var s = stanje(p), u = uskladi(saOstrva(p, s.izbor)), o = u.o, off = u.off;
      var ck = function (k, lab) { return '<label class="kauto-c' + (off[k] ? ' off' : '') + '"><input type="checkbox" data-ka="' + k + '"' + (o[k] ? ' checked' : '') + (off[k] ? ' disabled' : '') + '> <span>' + lab + (off[k] ? '<i>' + off[k] + '</i>' : '') + '</span></label>'; };
      var h = '<span class="lt">Napravi mi raspored</span><p class="note">Štiklirajte šta treba da stane, a sajt sam raspoređuje po vašim zidovima. Posle sve možete da menjate.</p><div class="kauto-g">' +
        ck('sudopera', 'Sudopera') + ck('sudomasina', 'Sudomašina') + ck('ploca', 'Ploča za kuvanje') + ck('napa', 'Napa') +
        ck('frizider', 'Frižider (ugradni, visoki)') + ck('ostava', 'Ostava (visoki element)') + ck('mikro', 'Mikrotalasna') +
        '<label class="kauto-s"><span>Rerna</span><select data-ka="rerna"><option value=""' + (!o.rerna ? ' selected' : '') + '>Ne treba</option><option value="ispod"' + (o.rerna === 'ispod' ? ' selected' : '') + (off.ispod ? ' disabled' : '') + '>Ispod ploče</option><option value="visoko"' + (o.rerna === 'visoko' ? ' selected' : '') + '>U visini (visoki element)</option></select></label></div>' +
        '<div class="kauto-a"><button type="button" class="btn-p" data-ka-go>✨ Napravi mi raspored</button>' +
        (s.rez && s.rez.ok && s.rez.predlozi.length > 1 ? '<button type="button" data-ka-drugi>↻ Drugi raspored (' + (s.i + 1) + '/' + s.rez.predlozi.length + ')</button>' : '') + '</div>';
      if (s.rez && !s.rez.ok) {
        h += '<div class="rsp-msg err" role="alert">' + esc(s.rez.razlog) + '</div>';
        if (s.rez.bez.length) h += '<div class="kauto-a">' + s.rez.bez.map(function (b) { return '<button type="button" data-ka-bez="' + b.kljuc.join(',') + '">Napravi bez: ' + esc(b.ime) + '</button>'; }).join('') + '</div>';
      }
      if (s.rez && s.rez.ok) {
        var zast = s.mere !== ZSKuhinja.autoMere(p);
        if (zast) h += '<div class="rsp-msg warn">Mere ili raspored su promenjeni posle predloga. Kliknite „Napravi mi raspored“ da ga napravim ponovo.</div>';
        s.rez.napomene.forEach(function (t) { h += '<div class="rsp-msg warn">' + esc(t) + '</div>'; });
        h += '<div class="kauto-p">' + ZSKuhinja.autoPrikaz(p) + '</div><p class="note">Ovako izgleda spreda. Kliknite „Dalje“ da upišete dubinu i soklu, pa raspored doterate i potvrdite.</p>';
      }
      host.innerHTML = h;
    };
    var renderAll = function (p) { zidoviOf(p).forEach(render); };
    var primeni = function (p, s) {
      if (!ZSKuhinja.autoPrimeni(p, s.rez.predlozi[s.i].zidovi, s.rez.izbor)) return;
      s.mere = ZSKuhinja.autoMere(p); renderAll(p);
    };
    var idi = function (p) {
      var s = stanje(p), z = ZSKuhinja.autoZidovi(p);
      if (!z) { s.rez = { ok: false, razlog: 'Prvo upišite dužinu i visinu svakog zida (polja iznad).', bez: [] }; renderAll(p); return; }
      s.rez = napravi(z, saOstrva(p, s.izbor)); s.i = 0;
      if (!s.rez.ok) { renderAll(p); return; }
      if (ZSKuhinja.autoRadjeno(p) && !window.confirm('Predlog će zameniti raspored koji ste već napravili na zidovima. Nastaviti?')) { s.rez = null; renderAll(p); return; }
      primeni(p, s);
    };
    document.addEventListener('change', function (e) {
      var t = e.target, k = t && t.getAttribute && t.getAttribute('data-ka'); if (!k) return;
      var p = t.closest('.item-panel'), s = stanje(p); s.izbor[k] = t.type === 'checkbox' ? t.checked : t.value; if (s.rez && !s.rez.ok) s.rez = null; renderAll(p);
    });
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-ka-go],[data-ka-drugi],[data-ka-bez]') : null; if (!t) return;
      var p = t.closest('.item-panel'), s = stanje(p);
      if (t.hasAttribute('data-ka-go')) idi(p);
      else if (t.hasAttribute('data-ka-drugi')) {
        if (ZSKuhinja.autoMenjano(p, s.mere) && !window.confirm('Predlog će zameniti izmene koje ste napravili. Nastaviti?')) return;
        s.i = (s.i + 1) % s.rez.predlozi.length; primeni(p, s);
      } else {
        t.getAttribute('data-ka-bez').split(',').forEach(function (k) { s.izbor[k] = k === 'rerna' ? 'ispod' : false; });
        idi(p);
      }
    });
    api.render = render;
  }
  if (typeof window !== 'undefined') window.ZSRasporedKuh = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
