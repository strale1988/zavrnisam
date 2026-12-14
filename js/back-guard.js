/* ZavrniSam: opšta zaštita dugmeta Nazad.
   Jedan popstate slušalac za sve slojeve (AR, mobilni meni, ...) i za nesačuvan unos.

   Slojevi (overlay):
     ZSBack.push(id, close)   otvara sloj: dodaje history unos; Nazad poziva close() umesto da napusti stranu
     ZSBack.pop(id, after)    sloj je zatvoren dugmetom u aplikaciji: skida history unos; after() se poziva
                              kad se povratak završi (korisno ako treba odmah da se ide na link)
     ZSBack.drop(id)          samo skida sloj, history unos ostaje (retko potrebno)
     ZSBack.has(id)           da li je sloj otvoren
     close() se poziva iz popstate-a i NE sme da zove pop().

   Nesačuvan unos (npr. formular):
     ZSBack.guard(fn, poruka) fn() vraća true dok ima šta da se izgubi
     ZSBack.arm()             pozvati pri prvom unosu (iz korisničke radnje), dodaje zaštitni unos
     Pokriva i Nazad i zatvaranje/osvežavanje taba (beforeunload). */
(function (w) {
  'use strict';
  if (w.ZSBack) return;
  var H = w.history, stack = [], skip = 0, pend = null, gFn = null, gMsg = '', armed = 0, tmr = 0;

  function mark(id) { try { H.pushState({ zsBack: id }, '') } catch (e) { return false } return true }
  function find(id) { for (var i = stack.length - 1; i >= 0; i--) if (stack[i].id === id) return i; return -1 }
  function flush() { clearTimeout(tmr); skip = 0; if (pend) { var p = pend; pend = null; try { p() } catch (e) {} } }
  function back(after) {
    skip++; if (after) pend = after;
    clearTimeout(tmr); tmr = setTimeout(flush, 500); /* ako popstate ne stigne (nema prethodnog unosa) */
    try { H.back() } catch (e) { flush() }
  }

  function push(id, close) {
    if (find(id) > -1) return;
    if (!mark(id)) return;
    stack.push({ id: id, close: close });
  }
  function pop(id, after) {
    var i = find(id);
    if (i < 0) { if (after) after(); return }
    stack.splice(i, 1); back(after);
  }
  function drop(id) { var i = find(id); if (i > -1) stack.splice(i, 1) }

  function arm() { if (!armed && gFn && mark('leave')) armed = 1 }
  function guard(fn, msg) { gFn = fn; gMsg = msg || 'Ako izađete, uneti podaci će biti izgubljeni. Izaći?' }

  w.addEventListener('popstate', function () {
    if (skip > 0) { skip--; if (!skip) flush(); return }
    if (stack.length) { var l = stack.pop(); try { l.close() } catch (e) {} return }
    var s = H.state;
    if (s && s.zsBack === 'leave') return;            /* vratili smo se na zaštitni unos, sve u redu */
    if (armed) {                                      /* pokušaj izlaska sa strane */
      if (gFn && gFn()) {
        if (w.confirm(gMsg)) { armed = 0; back() }    /* izlazi */
        else mark('leave');                           /* ostaje: vrati zaštitni unos */
      } else { armed = 0; back() }                    /* nema šta da se izgubi: preskoči unos */
      return;
    }
    if (s && s.zsBack) back();                        /* zaostali unos zatvorenog sloja: preskoči */
  });

  w.addEventListener('beforeunload', function (e) {
    if (gFn && gFn()) { e.preventDefault(); e.returnValue = '' }
  });

  w.ZSBack = { push: push, pop: pop, drop: drop, has: function (id) { return find(id) > -1 }, guard: guard, arm: arm };
})(window);
