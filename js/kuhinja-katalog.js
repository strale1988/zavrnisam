/* ZavrniSam: JEDAN katalog kuhinje za sajt (crtez-kuhinje.js) i Studio (js/uvoz.js).
   Novi tip elementa ili gotovu kolonu dodaj ovde, pa pokreni: node Studio/test/uvoz.test.js */
(function (g) {
  'use strict';
  var TD = {
    vrata: { n: 'Vrata', w: 600 }, fioke: { n: 'Fioke', w: 600 }, sudopera: { n: 'Sudopera', w: 800 },
    ploca: { n: 'Ploča za kuvanje', w: 600 }, sporet: { n: 'Šporet (slobodnostojeći)', w: 600 },
    sudomasina: { n: 'Sudomašina', w: 600 }, frizpod: { n: 'Podpultni frižider', w: 600 },
    kargo: { n: 'Izvlačna korpa (ulja, začini)', w: 150 }, otvoreno: { n: 'Otvorene police', w: 600 }, ugao: { n: 'Ugaoni element (L)', w: 900 },
    popuna: { n: 'Popuna', w: 50 }, prazno: { n: 'Prazan prostor', w: 600 }
  };
  var TV = { frizider: { n: 'Frižider (visoki)', w: 600 }, kolona: { n: 'Visoka kolona', w: 600 } };
  var TG = {
    vrata: { n: 'Vrata', w: 600 }, staklo: { n: 'Staklena vrata', w: 600 }, police: { n: 'Otvorene police', w: 600 }, lebdeca: { n: 'Lebdeće police', w: 600 },
    otvoreno: { n: 'Otvorena niša', w: 600 }, klapna: { n: 'Podizna vrata', w: 800 }, napa: { n: 'Napa', w: 600 },
    mikro: { n: 'Mikrotalasna (niša)', w: 600 }, sus: { n: 'Sušilica sudova', w: 600 },
    ugao: { n: 'Ugaoni gornji (L)', w: 600 }, popuna: { n: 'Popuna', w: 50 }, prazno: { n: 'Prazan prostor', w: 600 }
  };
  var KOL = { rerna_mikro: 'Rerna + mikrotalasna', rerna: 'Samo rerna', rerna_fioke: 'Rerna + fioke', mikro: 'Samo mikrotalasna', ostava: 'Ostava (vrata)', ostava_police: 'Ostava (police)', sekcije: 'Po sekcijama (sami slažete)' };
  /* sekcije visoke kolone, odozgo nadole: h = visina u mm (0 = automatski, popunjava ostatak) */
  var SEK = {
    vrata: { n: 'Vrata', h: 0 }, police: { n: 'Otvorene police', h: 0, br: 5 }, fioke: { n: 'Fioke', h: 0, br: 2 },
    rerna: { n: 'Ugradna rerna', h: 600 }, mikro: { n: 'Ugradna mikrotalasna', h: 380 }, kafa: { n: 'Ugradni aparat za kafu', h: 450 },
    frizider: { n: 'Ugradni frižider', h: 1780 }, zamrzivac: { n: 'Ugradni zamrzivač', h: 880 }
  };
  function sekH(q) { return q.h > 0 ? q.h : (q.t === 'fioke' ? (q.n || 2) * 250 : 0); }
  function newSek(t) { var d = SEK[t] || SEK.vrata, q = { t: t, h: d.h }; if (d.br) q.n = d.br; if (t === 'fioke') q.h = 0; return q; }
  function toSek(kc, rucke) {
    var r = [{ t: 'vrata', h: 0 }];
    if (kc === 'rerna_mikro') r = [{ t: 'vrata', h: 0 }, { t: 'mikro', h: 380 }, { t: 'rerna', h: 600 }, { t: 'fioke', n: 1, h: 280 }];
    else if (kc === 'rerna') r = [{ t: 'vrata', h: 0 }, { t: 'rerna', h: 600 }, { t: 'fioke', n: 1, h: 280 }];
    else if (kc === 'rerna_fioke') r = [{ t: 'vrata', h: 0 }, { t: 'rerna', h: 600 }, { t: 'fioke', n: 2, h: 500 }];
    else if (kc === 'mikro') r = [{ t: 'vrata', h: 0 }, { t: 'mikro', h: 380 }, { t: 'vrata', h: 700 }];
    else if (kc === 'ostava_police') r = [{ t: 'police', n: 5, h: 0 }];
    return r;
  }
  /* sekcije odozgo nadole sa izračunatim visinama (mm); visina = cela kolona sa soklom */
  function razradi(sek, visina, sokla) {
    var fx = 0, au = 0;
    sek.forEach(function (q) { var h = sekH(q); if (h > 0) fx += h; else au++; });
    var ah = au ? Math.max(0, (visina - sokla - fx) / au) : 0;
    return sek.map(function (q) {
      var e = { tip: q.t, visina_mm: Math.round(sekH(q) > 0 ? sekH(q) : ah) };
      if (q.n && (q.t === 'fioke' || q.t === 'police')) e.broj = q.n;
      return e;
    });
  }
  g.ZSKatalog = { TD: TD, TV: TV, TG: TG, KOL: KOL, SEK: SEK, sekH: sekH, newSek: newSek, toSek: toSek, razradi: razradi };
})(typeof window !== 'undefined' ? window : globalThis);
