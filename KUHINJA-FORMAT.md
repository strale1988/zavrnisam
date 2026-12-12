# Kuhinja iz narudžbine: format za Studio

Klijent crta **jedan zid** kuhinje u `narudzbina.html` (modul `crtez-kuhinje.js`). Svaki zid je jedan element
u `elementi[]` sa `tip: "Kuhinja"`. L ili U kuhinja = više elemenata Kuhinja u istoj narudžbini
(`kuhinja.raspored.zid.uloga` = `prvi` / `drugi` / `treci`, ili `jedan`).

Sve mere su u **mm**. Postojeća polja ostaju: `kuhinja.oblik` (`Ravna`/`L`/`U`), `kuhinja.zidovi_mm` (`[dužina zida]`),
`kuhinja.aparati[]`. Novo je `kuhinja.raspored` (verzija 2). Za kuhinju `raspored` (korpus) je `null`.

```
elementi[i].kuhinja.raspored = {
  verzija: 2, tip: "kuhinja_front", preset: "Kuhinja u liniji",
  zid:  { sirina_mm, visina_mm, uloga: "jedan|prvi|drugi|treci" },
  mere: { sokla_mm, radna_visina_mm, debljina_radne_mm: 38, dubina_donji_mm,
          gornji_od_poda_mm, gornji_visina_mm, dubina_gornji_mm: 320 },   // gornji_* = null ako nema gornjih
  ugao: { strana: "levo"|"desno"|null, donji: bool, gornji: bool },        // L element na kraju zida
  gornji_prati_donje: bool,   // true = klijent je tražio da gornji red prati širine donjeg (isti redosled i širine)
  donji:  [ modul... ],   // redom sleva udesno, x_mm od levog ugla zida
  visoki: [ modul... ],   // frižider / kolona, stoje u donjem redu, + visina_mm
  gornji: [ modul... ],   // gornji red (preskače visoke)
  slobodno: { donji_mm, gornji_mm }, ukupno: { polja, police, fioke, vrata, staklena },
  aparati: [..], broj_bez_rucki: n }

modul = { redni, tip, x_mm, sirina_mm, opcije:{...}, napomena, visoki?:true, visina_mm? }
```

## Tipovi
- **donji**: `vrata`, `fioke` (`broj`), `sudopera` (`korito`: jedno|dvostruko|sa_ocedivacem, `krila`), `ploca` (`vrsta`: gas|elektricna|indukciona, `ispod`: rerna|fioke|vrata),
  `sporet` (slobodnostojeći, bez korpusa), `sudomasina` (`front`), `frizpod`, `otvoreno` (`broj` polica), `ugao` (`ugao_tip`: slepi|karusel|fioke), `popuna`, `prazno`
- **visoki**: `frizider` (`frizider`: ugradni|slobodnostojeci), `kolona` (`kolona`: rerna_mikro|rerna|rerna_fioke|mikro|ostava|ostava_police|sekcije)
- **gornji**: `vrata`, `staklo`, `police` (`broj`), `otvoreno` (niša), `klapna` (podizna), `napa` (`napa`: ugradna|izvlacna|dekorativna), `mikro`, `sus`, `ugao`, `popuna`, `prazno`
- `opcije.rucke: false` = bez ručica (push). `opcije.krila` je uvek konkretan broj u izvozu.

- **kolona `sekcije`** (celom visinom: spajz, ugradni frižider/rerna/mikro/aparat za kafu): `opcije.sekcije = [ { tip, visina_mm, broj? } ]`, redom **odozgo nadole**.
  `tip`: `vrata`, `police` (`broj` polica), `fioke` (`broj`), `rerna`, `mikro`, `kafa`, `frizider`, `zamrzivac`. `visina_mm` je već izračunata
  (sekcija bez zadate visine popunjava ostatak). Zbir = `visina_mm` kolone minus soklu. `opcije.rucke` važi za vrata i fioke.

## Pravila koja crtež garantuje
- zbir `sirina_mm` donjeg reda <= širina zida; gornji red + visoki <= širina zida; `slobodno.*` je ostatak
- gornji red nikad ne preklapa visoki element (x pozicije su već izračunate)
- `ugao.strana` je samo kad je ugaoni modul prvi (levo) ili poslednji (desno) u redu; gore i dole na istoj strani
- gornji elementi najmanje 300 mm iznad radne ploče i ne iznad visine zida

Izvezeno samo kad je klijent kliknuo „✓ Potvrđujem raspored“ (inače `raspored_nepotvrdjen: true`).
Cena: dužina zida × cena po metru iz cene.json (`crtanje.kuhinja`) + stavke (fioke, vrata, police) iznad uračunatih po metru.
