/* ===== Broj telefona: razmaci se dodaju sami dok kucate (64 123 4567) ===== */
(function(){
  var t=document.querySelector('input[name="telefon"]');if(!t)return;
  function fmt(d){var o=d.slice(0,2);if(d.length>2)o+=' '+d.slice(2,5);if(d.length>5)o+=' '+d.slice(5,9);return o}
  function clear(raw){var d=String(raw||'').replace(/\D/g,'');
    if(/^\s*(\+|00)381/.test(raw))d=d.replace(/^(00)?381/,'');      /* nalepljen međunarodni broj */
    return d.replace(/^0+/,'').slice(0,9)}
  function run(){var v=t.value,pos=t.selectionStart==null?v.length:t.selectionStart,
      before=clear(v.slice(0,pos)+(/^\s*(\+|00)381/.test(v)?'':'')).length,d=clear(v),out=fmt(d);
    if(out===v)return;t.value=out;
    var n=0,i=0;if(document.activeElement===t){for(;i<out.length&&n<Math.min(before,d.length);i++)if(/\d/.test(out[i]))n++;
      try{t.setSelectionRange(i,i)}catch(e){}}}
  t.addEventListener('input',run);t.addEventListener('blur',run);
  t.setAttribute('maxlength','12');t.setAttribute('inputmode','numeric');
  if(t.value)run();
})();
/* ===== Provera polja u toku kucanja ===== */
(function(){
  var f=document.getElementById('f'),need=document.getElementById('need'),panelsEl=document.getElementById('item-panels'),tabsEl=document.getElementById('item-tabs');
  if(!f||!need||!panelsEl||!tabsEl)return;
  var att1=false,att2=false,clean=function(v){return String(v||'').trim().replace(/\s+/g,' ')};
  var NAME=function(w){return function(v){v=clean(v);
    if(!v)return{m:'Unesite '+w,soft:1};
    if(!/^[\p{L}][\p{L} '.\-]*$/u.test(v))return{m:'Dozvoljena su samo slova'};
    if(v.length<2)return{m:'Prekratko',soft:1};return null}};
  var RULES={
    ime:NAME('ime'),prezime:NAME('prezime'),
    telefon:function(v){v=clean(v);
      if(!v)return{m:'Unesite broj telefona',soft:1};
      if(!/^[0-9 ()-]+$/.test(v))return{m:'Samo cifre, razmaci i crtice'};
      var c=v.replace(/\D/g,'');
      if(c.charAt(0)==='0')return{m:'Bez početne nule, prefiks +381 je već dodat'};
      if(c.length>9)return{m:'Previše cifara, dozvoljeno je 8 ili 9'};
      if(c.length<8)return{m:'Fali još cifara (8 ili 9 posle +381, sada '+c.length+')',soft:1};return null},
    email:function(v){v=clean(v);
      if(!v)return{m:'Unesite email adresu',soft:1};
      if(/\s/.test(v))return{m:'Email ne sme da sadrži razmake'};
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))return{m:'Proverite email adresu (npr. ime@primer.com)',soft:1};return null}
  };
  var LBL={ime:'Ime',prezime:'Prezime',telefon:'Telefon',email:'Email'},KEYS=['ime','prezime','telefon','email'];
  var fld=function(k){return f.querySelector('[name="'+k+'"]')};
  function showField(k,force){
    var inp=fld(k),lab=inp.closest('label'),fe=lab.querySelector('.fe'),r=RULES[k](inp.value);
    var show=!!r&&(force||att1||inp.dataset.t||!r.soft);
    lab.classList.toggle('bad',show);lab.classList.toggle('good',!r&&clean(inp.value)!=='');
    fe.textContent=show?r.m:'';inp.setAttribute('aria-invalid',show?'true':'false');return r}
  var CNT={n_polja:[1,12],n_police:[0,30],n_fioke:[0,20],n_vrata:[0,12],n_klizna:[0,8],n_ogledala:[0,8],n_staklena:[0,8],n_izvlacni:[0,10],n_sipke:[0,6],n_led:[0,6]};
  var DK=['width','height','depth','sokla'].concat(Object.keys(CNT)),DL={width:'Širina',height:'Visina',depth:'Dubina'};
  function dimRule(panel,k){
    /* kuhinja: brojeve računa crtež, pa se proverava samo da li je raspored potvrđen i bez grešaka */
    if(CNT[k]&&panel.dataset.tip==='Kuhinja'&&window.ZSKuhinja)return ZSKuhinja.confirmed(panel)?null:{m:'Raspored na crtežu nije potvrđen ili ima grešku'};
    if(CNT[k]){var ci=panel.querySelector('[data-field="'+k+'"]'),cr=String(ci.value||'').trim(),cv=parseFloat(cr.replace(',','.')),lo=CNT[k][0],hi=panel.dataset.tip==='Kuhinja'?300:CNT[k][1]; /* granice važe za jedan element, ne za ceo zid kuhinje */
      if(cr===''||isNaN(cv))return{m:lo===0?'Upišite količinu (0 ako nema)':'Upišite broj (najmanje '+lo+')',soft:1};
      if(cv<lo)return{m:'Najmanje '+lo};if(cv>hi)return{m:'Najviše '+hi};if(cv!==Math.round(cv))return{m:'Unesite ceo broj'};return null}
    if(k==='sokla'){var sl=panel.querySelector('[data-soklaf]'),si=panel.querySelector('[data-field="sokla"]'),su=panel.querySelector('[data-field="unit"]').value||'mm',sr=String(si.value||'').trim().replace(',','.'),sv=parseFloat(sr);
      if(!sl||sl.hidden||sr==='')return null;if(isNaN(sv)||sv<0)return{m:'Unesite broj'};var sm=su==='cm'?30:300;if(sv>sm)return{m:'Najviše '+sm+' '+su+'. Proverite jedinicu'};return null}
    var inp=panel.querySelector('[data-field="'+k+'"]'),unit=panel.querySelector('[data-field="unit"]').value||'mm',raw=String(inp.value||'').trim().replace(',','.'),v=parseFloat(raw);
    var max=unit==='cm'?500:5000,min=unit==='mm'?10:0.5;if(k==='width'&&panel.dataset.tip==='Kuhinja')max*=1.6;
    if(raw===''||isNaN(v))return{m:'Obavezno polje',soft:1};
    if(v<=0)return{m:'Unesite broj veći od 0'};
    if(v>max)return{m:'Najviše '+max+' '+unit+'. Proverite jedinicu'};
    if(v<min)return{m:'Najmanje '+min+' '+unit+'. Proverite jedinicu',soft:1};return null}
  function showDim(panel,k,force){
    var inp=panel.querySelector('[data-field="'+k+'"]'),lab=inp.closest('label'),fe=lab.querySelector('.fe'),r=dimRule(panel,k);
    var show=!!r&&(force||att2||inp.dataset.t||!r.soft);
    lab.classList.toggle('bad',show);lab.classList.toggle('good',!r);
    if(fe)fe.textContent=show?r.m:'';inp.setAttribute('aria-invalid',show?'true':'false');return r}
  function checkItem(panel,force){
    var n=0,first=null,dn=0,why=[],rs=panel.querySelector(panel.dataset.tip==='Kuhinja'?'.kh':'.rsp'),tbx=panel.querySelector('[data-tipbox]'),tabx=tabsEl.querySelector('[data-item="'+panel.dataset.item+'"]');
    if(!panel.dataset.tip){var shw=!!(force||att2);tbx.classList.toggle('bad',shw);tbx.querySelector('.fe').textContent=shw?'Izaberite šta pravite':'';if(tabx)tabx.classList.toggle('bad',shw);return{n:1,first:tbx.querySelector('button'),panel:panel}}
    tbx.classList.remove('bad');tbx.querySelector('.fe').textContent='';
    DK.forEach(function(k){var r=showDim(panel,k,force);if(r){var inp=panel.querySelector('[data-field="'+k+'"]'),lab=inp.closest('[data-derived]');
      if(lab&&lab.hidden&&rs){dn++;why.push(lab.querySelector('.lt').firstChild.textContent+': '+r.m);return}n++;if(!first){first=inp;if(panel.dataset.tip==='Kuhinja'&&(k==='width'||k==='height')){var kw=panel._kg?panel._kg.walls.indexOf(panel):0,ki=panel.querySelector('[data-kdw="'+kw+'"][data-kdf="'+k+'"]');if(ki)first=ki}}}});
    /* brojeve (polja, police, fioke, vrata...) računa crtež rasporeda: za validaciju je to jedna stavka */
    if(dn&&rs){n++;if(!first)first=rs}
    if(rs){rs.classList.toggle('bad',dn>0&&!!(force||att2));
      /* kaži šta tačno ne valja, a ne samo crveni okvir */
      var wb=panel.querySelector('.zs-why');if(wb)wb.remove();
      if(dn&&(force||att2)){wb=document.createElement('div');wb.className='zs-why';wb.setAttribute('role','alert');wb.style.cssText='color:#9b1c1c;font-weight:700;margin:8px 0';wb.textContent=why.map(function(t){return String(t).replace(/^[^:]*: /,'')}).filter(function(m,i,a){return a.indexOf(m)===i}).join(' · ');rs.parentNode.insertBefore(wb,rs)}}
    var tab=tabsEl.querySelector('[data-item="'+panel.dataset.item+'"]');
    if(tab)tab.classList.toggle('bad',!!panel.querySelector('label.bad'));
    return{n:n,first:first,panel:panel}}
  /* provera jedne faze čarobnjaka; vraća {m:poruka} ili null */
  window.zsPhaseCheck=function(panel,ph){
    if(ph===1){var tb=panel.querySelector('[data-tipbox]');if(!panel.dataset.tip){tb.classList.add('bad');tb.querySelector('.fe').textContent='Izaberite šta pravite';return{m:'Izaberite šta pravite.'}}tb.classList.remove('bad');tb.querySelector('.fe').textContent='';return null}
    if(ph===2){if(panel.dataset.tip==='Kuhinja'&&window.ZSOblik){var ob=ZSOblik.check(panel);if(ob){ob.el=ob.el||panel.querySelector('[data-kshape]');return ob}
        /* mere zidova (dužina i visina) upisuju se samo ovde, uz oblik kuhinje */
        var wl=ZSOblik.groupOf(panel),wb=0;wl.forEach(function(wp,q){['width','height'].forEach(function(k){var r=dimRule(wp,k);ZSOblik.mark(panel,q,k,!!r);if(r)wb++})});
        if(wb)return{m:'Upišite dužinu i visinu '+(wl.length>1?'svih zidova':'zida')+' kuhinje (označena polja).',el:panel.querySelector('[data-kshape] label.bad input')||panel.querySelector('[data-kshape]')}}
      if(panel.dataset.pi===''||panel.dataset.pi==null)return{m:'Izaberite gotov model ili „Po sopstvenoj meri“.',el:panel.querySelector('[data-pcards]')};return null}
    if(ph===3){var bad=0;(panel.dataset.tip==='Kuhinja'?['depth','sokla']:['width','height','depth','sokla']).forEach(function(k){if(showDim(panel,k,true))bad++});
      var tab=tabsEl.querySelector('[data-item="'+panel.dataset.item+'"]');if(tab)tab.classList.toggle('bad',!!bad);
      return bad?{m:'Proverite dimenzije, označena polja nisu ispravna.',el:panel.querySelector('[data-ph="3"] label.bad input, [data-ph="3"] label.bad select')}:null}
    if(ph===4){if(window.zsPlain(panel))return dekSync(panel).korpus?null:{m:panel.dataset.kind==='sto'?'Izaberite dekor stola (može i „Još ne znam“).':'Izaberite dekor (može i „Još ne znam“).',el:panel.querySelector('[data-field="dk_korpus"]')};
      if(panel.dataset.tip==='Kuhinja'){var kh=panel.querySelector('.kh'),kok=window.ZSKuhinja?ZSKuhinja.confirmed(panel):true;if(kh)kh.classList.toggle('bad',!kok);if(!kok)return{m:'Popunite zid kuhinje na crtežu, pa kliknite „✓ Potvrđujem raspored“.',el:kh};if(!dekSync(panel).korpus){var gm=window.ZSOblik&&ZSOblik.groupOf?ZSOblik.groupOf(panel)[0]:panel;return{m:gm!==panel?'Izaberite dekor cele kuhinje na zidu 1.':'Izaberite dekor kuhinje (može i „Još ne znam“).',el:gm.querySelector('[data-field="dk_korpus"]')}}var pl=plocaSync(panel);if(pl.kuh&&!pl.v)return{m:'Izaberite radnu ploču.',el:panel.querySelector('[data-field="ploca"]')};return null}
      var rs=panel.querySelector('.rsp'),ok=window.ZSRaspored?ZSRaspored.confirmed(panel):true;
      if(rs)rs.classList.toggle('bad',!ok);if(!ok)return{m:'Prilagodite raspored na crtežu, pa kliknite „✓ Potvrđujem raspored“.',el:rs};if(!dekSync(panel).korpus)return{m:'Izaberite dekor korpusa (može i „Još ne znam“).',el:panel.querySelector('[data-field="dk_korpus"]')};return null}
    return null};
  function firstUnconf(){var r=null;Array.prototype.forEach.call(panelsEl.querySelectorAll('.item-panel'),function(p){if(!r&&p.dataset.conf!=='1')r=p});return r}
  function itemTitle(panel,i){var x=panel.querySelector('[data-field="name"]'),t=x&&x.value.trim();return t||'Element '+(i+1)}
  function updateNeed(){
    var h='<b>Obavezno za slanje:</b>';
    KEYS.forEach(function(k){var ok=!RULES[k](fld(k).value);h+='<span data-k="'+k+'" class="'+(ok?'y':'')+'">'+(ok?'✓ ':'○ ')+LBL[k]+'</span>'});
    Array.prototype.forEach.call(panelsEl.querySelectorAll('.item-panel'),function(p,i){
      var ok=!!p.dataset.tip&&DK.every(function(k){return !dimRule(p,k)});
      var t=itemTitle(p,i);if(t.length>18)t=t.slice(0,16)+'…';
      h+='<span data-p="'+p.dataset.item+'" class="'+(ok?'y':'')+'">'+(ok?'✓ ':'○ ')+t+': podaci</span>'});
    need.innerHTML=h}
  var errEl=document.getElementById('err');
  window.zsFieldsMsg=function(n){return 'Još '+n+' '+(n===1?'polje nije ispravno. Označeno je':'polja nisu ispravna. Označena su')+' crvenom bojom.'};
  function whyText(p){
    var out=[];DK.forEach(function(k){var r=dimRule(p,k);if(!r)return;
      var i=p.querySelector('[data-field="'+k+'"]'),l=i&&i.closest('label'),t=l&&l.querySelector('.lt'),m=(CNT[k]&&p.dataset.tip==='Kuhinja')?r.m:((t?t.firstChild.textContent:k)+': '+r.m);
      if(out.indexOf(m)<0)out.push(m)});
    if(!p.dataset.tip)out=['Izaberite šta pravite'];
    var n=p.querySelector('[data-field="name"]');return out.length?'Element „'+((n&&n.value.trim())||'bez naziva')+'“: '+out.join(' · '):''}
  function focusFirst(first){
    if(window.zsGoStep)window.zsGoStep(first.panel?1:2,true);
    if(first.panel&&window.zsActivate)window.zsActivate(+first.panel.dataset.item,first.el);
    if(first.panel&&window.zsPhaseTo)window.zsPhaseTo(first.panel,first.el);
    if(first.panel){var pe=first.panel.querySelector('.pw-err'),tx=whyText(first.panel);if(pe&&tx)pe.textContent=tx}
    first.el.scrollIntoView({behavior:'smooth',block:'center'});
    setTimeout(function(){try{first.el.focus({preventScroll:true})}catch(e){}},250)}
  function collectItems(force,count,first){
    Array.prototype.forEach.call(panelsEl.querySelectorAll('.item-panel'),function(p){var e=checkItem(p,!!force);if(e.n){count.n+=e.n;if(!first.v)first.v={el:e.first,panel:p}}})}
  /* ponovo proverava sva polja i skida crveno čim su ispravljena; poruka o greškama se skida ili osvežava */
  function refreshAll(){
    var r=window.zsValidateAll(false);
    if(errEl&&errEl.textContent){
      if(errEl.dataset.k==='fields'&&r)errEl.textContent=window.zsFieldsMsg(r.count);
      else{errEl.textContent='';delete errEl.dataset.k}}
    Array.prototype.forEach.call(document.querySelectorAll('.step-err'),function(e){e.textContent=''})}
  window.zsRefresh=function(){refreshAll()};
  window.zsValidateAll=function(force){
    if(force){att1=att2=true}
    var count=0,first=null;
    KEYS.forEach(function(k){var r=showField(k,!!force);if(r){count++;if(!first)first={el:fld(k)}}});
    var c={n:0},fv={v:null};collectItems(force,c,fv);count+=c.n;if(!first&&fv.v)first=fv.v;
    updateNeed();
    if(!count)return null;
    return{count:count,first:function(){focusFirst(first)}}};
  /* provera jednog koraka pre prelaska dalje */
  window.zsValidateStep=function(st){
    var count=0,first=null;
    if(st===2){att1=true;KEYS.forEach(function(k){var r=showField(k,true);if(r){count++;if(!first)first={el:fld(k)}}})}
    else if(st===1){att2=true;var uc=firstUnconf();
      if(uc){updateNeed();var nm=uc.querySelector('[data-field="name"]'),fx=window.zsWizardFix?window.zsWizardFix(uc):null,en=((nm&&nm.value.trim())||'bez naziva');
        return{count:1,msg:fx&&fx.m?'Element „'+en+'“ nije gotov: '+fx.m:'Završite i potvrdite element „'+en+'“ pre nastavka.',first:function(){focusFirst({el:(fx&&fx.el)||uc.querySelector('.pw-next')||uc,panel:uc})}}}
      var c={n:0},fv={v:null};collectItems(true,c,fv);count=c.n;first=fv.v}
    updateNeed();
    if(!count)return null;
    return{count:count,first:function(){focusFirst(first)}}};
  f.addEventListener('input',function(e){
    var t=e.target,k=t.name;
    if(RULES[k]){showField(k,false)}
    else if(t.closest&&t.closest('.item-panel')){var p=t.closest('.item-panel'),fl=t.getAttribute('data-field');
      if(DK.indexOf(fl)>-1||fl==='unit')checkItem(p,false);
      if(fl==='name'){t.closest('label').classList.remove('bad')}}
    updateNeed();refreshAll()});
  f.addEventListener('change',function(e){var p=e.target.closest&&e.target.closest('.item-panel');if(p&&e.target.getAttribute('data-field')==='unit')checkItem(p,false);updateNeed();refreshAll()});
  f.addEventListener('zs-rsp',function(){refreshAll()});
  f.addEventListener('focusout',function(e){
    var t=e.target,k=t.name;
    if(RULES[k]){t.dataset.t=1;showField(k,false)}
    else if(t.closest&&t.closest('.item-panel')&&DK.indexOf(t.getAttribute('data-field'))>-1){t.dataset.t=1;checkItem(t.closest('.item-panel'),false)}
    updateNeed()});
  need.addEventListener('click',function(e){
    var s=e.target.closest('span[data-k],span[data-p]');if(!s)return;
    if(window.zsGoStep)window.zsGoStep(s.dataset.k?2:1,true);
    var el;if(s.dataset.k)el=fld(s.dataset.k);else{var p=panelsEl.querySelector('.item-panel[data-item="'+s.dataset.p+'"]');if(window.zsActivate)window.zsActivate(+s.dataset.p);el=p.querySelector('[data-field="width"]')}
    el.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(function(){try{el.focus({preventScroll:true})}catch(x){}},250)});
  updateNeed();
})();
