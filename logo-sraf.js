/* Sraf u logou: povremeno se malo zavrne (zanimljivosti radi), na klik napravi pun krug.
   Klik na sraf ne vodi na link; klik na ostatak logoa radi kao i pre. */
(function () {
  var sr = document.querySelector('.logo .sraf');
  if (!sr) return;
  var ugao = 0, busy = false, t = null;
  var mirno = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function postavi(a) { ugao = a; sr.style.setProperty('--sr', a + 'deg'); }
  function zavrni() {
    if (busy || document.hidden) return;
    var smer = Math.random() < 0.75 ? 1 : -1, d = (35 + Math.random() * 55) * smer;
    postavi(ugao + d);
    setTimeout(function () { if (!busy) postavi(ugao - d * 0.25); }, 700);   /* mali povratak, kao kad se odvijač olabavi */
  }
  function raspored() { t = setTimeout(function () { zavrni(); raspored(); }, 5000 + Math.random() * 6000); }
  if (!mirno) raspored();
  sr.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (busy) return; busy = true;
    sr.classList.add('klik');
    sr.style.setProperty('--ss', '0.94');                                    /* malo se "utisne" */
    postavi(ugao + 360);
    setTimeout(function () { sr.style.removeProperty('--ss'); }, 350);
    setTimeout(function () {
      sr.classList.remove('klik'); busy = false;
      ugao = ugao % 360; sr.style.transition = 'none'; postavi(ugao); void sr.offsetWidth; sr.style.transition = '';
    }, 750);
  });
})();
