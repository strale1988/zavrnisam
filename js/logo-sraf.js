/* Sraf u logou: pri učitavanju kreće od 45° pa dolazi na 90°; povremeno se malo zavrne pa se vrati, na klik napravi pun krug, na hover se okrene za 45°.
   Sraf se uvek zaustavi pod pravim uglom (krst uspravan). Slojevi: metal (nepomičan), odsjaj (nepomičan), krst (jedini se okreće). Bez skaliranja. Klik na sraf zavrti sraf pa vodi na početni ekran. */
(function () {
  var sr = document.querySelector('.logo .sraf');
  if (!sr) return;
  var rots = sr.querySelectorAll('.sr-rot'), busy = false, hov = false, t = null;
  var mirno = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function postavi(a) { sr.style.setProperty('--sr', a + 'deg'); }
  function tiho(a) { rots.forEach(function (r) { r.style.transition = 'none'; }); postavi(a); void sr.offsetWidth; rots.forEach(function (r) { r.style.transition = ''; }); }
  function trenutni() {   /* stvarni ugao u ovom trenutku (i usred animacije) */
    if (!rots.length) return 0;
    var m = getComputedStyle(rots[0]).transform; if (!m || m === 'none') return 0;
    var v = m.match(/matrix\(([^)]+)\)/); if (!v) return 0; var p = v[1].split(',');
    return Math.atan2(parseFloat(p[1]), parseFloat(p[0])) * 180 / Math.PI;
  }
  function zavrni() {
    if (busy || hov || document.hidden) return;
    var smer = Math.random() < 0.75 ? 1 : -1, d = (35 + Math.random() * 55) * smer;
    postavi(d);
    setTimeout(function () { if (!busy && !hov) postavi(0); }, 700);      /* vraća se u pravi ugao */
  }
  function raspored() { t = setTimeout(function () { zavrni(); raspored(); }, 5000 + Math.random() * 6000); }
  /* Pri učitavanju: sraf stoji pod 45°, pa se kad se stranica učita dovrši do 90° (uspravan krst) */
  function uvod() {
    busy = true; tiho(45);
    function kreni() {
      setTimeout(function () {
        postavi(90);
        setTimeout(function () { tiho(0); busy = false; if (hov) postavi(45); }, 700);   /* 90° izgleda isto kao 0°, bez vidljivog skoka */
      }, 250);
    }
    if (document.readyState === 'complete') kreni(); else window.addEventListener('load', kreni, { once: true });
  }
  if (!mirno) { uvod(); raspored(); }
  sr.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; hov = true; if (!busy && !mirno) postavi(45); });
  sr.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse') return; hov = false; if (!busy) postavi(0); });
  var lnk = sr.closest('a');
  function kuci() {   /* posle zavrtanja vodi na početni ekran (na početnoj stranici na vrh) */
    if (!lnk) return;
    var h = lnk.getAttribute('href') || 'index.html';
    if (h.charAt(0) === '#') { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) { window.scrollTo(0, 0); } }
    else window.location.href = h;
  }
  sr.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (busy) { kuci(); return; }
    setTimeout(kuci, 450);
    busy = true;
    var cur = trenutni(), meta = 360 * (Math.floor(cur / 360) + 1);
    if (meta - cur < 270) meta += 360;                                       /* uvek bar skoro pun krug */
    tiho(cur);                                                               /* kreće tačno odatle gde je sraf sada */
    sr.classList.add('klik');
    postavi(meta);                                                           /* završava na 360° = uspravan krst */
    setTimeout(function () {
      sr.classList.remove('klik'); busy = false;
      tiho(0);                                                               /* isti izgled kao 360°, bez vidljivog skoka */
    }, 760);
  });
})();
