/* ===== Koraci: 1 podaci, 2 elementi, 3 potvrda i narudžbina ===== */
(function(){
  var f=document.getElementById('f'),bar=document.getElementById('steps'),contact=document.querySelector('.contact'),
      steps=Array.prototype.slice.call(f.querySelectorAll('.step')),lis=Array.prototype.slice.call(bar.querySelectorAll('li')),cur=1;
  if(!steps.length)return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function row(k,v){var r=el('div','pv-row');r.appendChild(el('span','pv-k',k));r.appendChild(el('span','pv-v',v));return r}
  function card(title,go,item){var c=el('div','pv-card'),h=el('div','pv-h'),b=el('button','btn btn-o pv-edit','Izmeni');
    h.appendChild(el('strong',null,title));b.type='button';b.setAttribute('data-go',go);if(item)b.setAttribute('data-item',item);
    b.setAttribute('aria-label','Izmeni: '+title);h.appendChild(b);c.appendChild(h);return c}
  var fmtN=function(v){return String(Math.round(v*100)/100).replace('.',',')};
  function pregled(){
    var host=document.getElementById('pregled');if(!host)return;host.textContent='';
    var v=function(n){var x=f.querySelector('[name="'+n+'"]');return x?String(x.value||'').trim():''};
    host.appendChild(el('h3','pv-title','Proverite narudžbinu'));
    host.appendChild(el('p','note','Ovo su svi elementi koje ste napravili. Ako nešto nije u redu, „Izmeni“ vas vraća na taj element, a po snimanju se vraćate ovde. Tek posle pregleda sledi naručivanje.'));
    var c=card('Vaši podaci',1);
    c.appendChild(row('Ime i prezime',v('ime')+' '+v('prezime')));
    c.appendChild(row('Telefon','+381 '+v('telefon')));
    c.appendChild(row('Email',v('email')));
    host.appendChild(c);
    var it=window.zsCollectItems?window.zsCollectItems():{data:[]},pan=document.querySelectorAll('.item-panel');
    it.data.forEach(function(d){
      var p=pan[d.redni_broj-1],cd=card('Element '+d.redni_broj+': '+d.naziv,2,p?p.dataset.item:''),u=d.dimenzije.jedinica,body=el('div','pv-body'),rows=el('div','pv-rows');
      var th=window.zsThumb?window.zsThumb(d,170,140):'';if(th){var tw=el('div','pv-thumb');tw.innerHTML=th;body.appendChild(tw)}
      rows.appendChild(row('Tip',d.tip==='Radni sto'?'Sto':d.tip));if(d.preset)rows.appendChild(row('Gotov model',d.preset));
      rows.appendChild(row('Mere (Š × V × D)',fmtN(d.dimenzije.sirina)+' × '+fmtN(d.dimenzije.visina)+' × '+fmtN(d.dimenzije.dubina)+' '+u));
      rows.appendChild(row(d.sto?'Konstrukcija':'Kako stoji',d.sto?(d.sto.konstrukcija==='ploce'?'Bočne ploče':'Noge'+(d.sto.pojas?' sa pojasom':' bez pojasa')):d.kako_stoji));
      if(d.visina_sokle_mm)rows.appendChild(row('Visina sokle / nogica',fmtN(u==='cm'?d.visina_sokle_mm/10:d.visina_sokle_mm)+' '+u));
      rows.appendChild(row('Debljina ploče',d.debljina_ploce));
      var L=[[d.broj_polja,'polja'],[d.broj_polica,'polica'],[d.broj_fioka,'fioka'],[d.broj_vrata,'vrata na šarke'],[d.broj_klizna,'kliznih krila'],[d.broj_ogledala,'ogledala na vratima'],[d.broj_staklena,'staklenih vrata'],[d.broj_sipki,'šipki za garderobu'],[d.broj_push,'otvaranja bez ručice']].filter(function(x){return x[0]>0}).map(function(x){return x[0]+' '+x[1]});
      if(d.kuhinja&&d.kuhinja.raspored){var KR=d.kuhinja.raspored,ku=d.dimenzije.jedinica==='cm'?10:1;
        rows.appendChild(row('Zid kuhinje',fmtN(KR.zid.sirina_mm/ku)+' × '+fmtN(KR.zid.visina_mm/ku)+' '+u+({jedan:'',prvi:' (prvi zid)',drugi:' (drugi zid)',treci:' (treći zid)'}[KR.zid.uloga]||'')));
        rows.appendChild(row('Elementi',KR.donji.length+' donjih, '+KR.visoki.length+' visokih, '+KR.gornji.length+' gornjih'));
        if(KR.ugao&&KR.ugao.strana)rows.appendChild(row('Ugaoni (L) element','na '+(KR.ugao.strana==='levo'?'levom':'desnom')+' kraju zida'));
        if(d.kuhinja.aparati&&d.kuhinja.aparati.length)rows.appendChild(row('Aparati',d.kuhinja.aparati.join(', ')))}
      if(!d.sto)rows.appendChild(row('Raspored',L.length?L.join(', '):'—'));
      if(d.dekor)rows.appendChild(row('Dekor',d.dekor));
      if(d.ploca_opis)rows.appendChild(row(d.tip==='Kuhinja'?'Radna ploča':'Gornja ploča',d.ploca_opis));
      if(d.klizaci)rows.appendChild(row('Klizači za fioke',KLIZ[d.klizaci]));
      if(!d.sto)rows.appendChild(row('Otvaranje',d.broj_push>0?d.broj_push+' bez ručice (push), ostalo sa ručicama':'Sa ručicama'));
      if(d.dodatno&&d.dodatno.length)rows.appendChild(row('Dodatno',d.dodatno.join(', ')));
      if(d.opis)rows.appendChild(row('Opis i želje',d.opis));
      if(d.komentar)rows.appendChild(row('Napomena',d.komentar));
      body.appendChild(rows);cd.appendChild(body);host.appendChild(cd)});
    var ad=el('button','btn btn-o','+ Dodaj još jedan element');ad.type='button';ad.id='pv-add';ad.style.cssText='width:auto;margin:6px 0 4px';host.appendChild(ad);
    var n=typeof SLIKE!=='undefined'?SLIKE.length:0,sc=card('Slike i fajlovi',2);sc.appendChild(row('Priloženo',n?n+(n===1?' fajl':' fajlova'):'Nema priloženih fajlova'));host.appendChild(sc)}
  function show(n,quiet){
    cur=n;
    steps.forEach(function(x){x.classList.toggle('on',+x.dataset.step===n)});
    lis.forEach(function(li,i){li.classList.toggle('on',i+1===n);li.classList.toggle('done',i+1<n);var b=li.querySelector('button');if(i+1===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
    if(contact)contact.classList.toggle('wide-step',n!==1);
    if(n===3)pregled();
    if(n!==2)window.zsRetStep=0;
    if(!quiet)try{bar.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}
  function check(st){
    var r=window.zsValidateStep(st);if(!r)return true;
    show(st);
    var se=steps[st-1].querySelector('.step-err');if(se)se.textContent=r.msg||window.zsFieldsMsg(r.count);
    r.first();return false}
  function go(n,skip){
    n=Math.max(1,Math.min(4,n));
    if(!skip&&n>cur){for(var s=cur;s<n;s++)if(!check(s))return}
    show(n)}
  window.zsGoStep=go;window.zsStep=function(){return cur};window.zsNext=function(){go(cur+1)};
  f.addEventListener('click',function(e){
    var b=e.target.closest('[data-go]');if(!b)return;
    e.preventDefault();var it=b.getAttribute('data-item'),from=cur;
    go(+b.getAttribute('data-go'));
    if(it&&window.zsActivate){window.zsActivate(+it);window.zsRetStep=from===3?3:0}});
  /* pregled ostaje tačan i ako se nešto promeni dok je korak 3 otvoren */
  f.addEventListener('change',function(){if(cur===3)pregled()});
  f.addEventListener('click',function(e){if(e.target.closest('#pv-add')){e.preventDefault();window.zsRetStep=0;window.zsAddItem()}});
  show(1,true);
})();
