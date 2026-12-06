/* ZavrniSam: red čekanja u kojem klijent pomera svoje mesto (narudzbina.html pre slanja, red.html pre uplate avansa).
   Mesto u redu = nivo brzine (eko, standard, brzo, hitno), pa pomeranje menja nivo i cenu. Za isto mesto važi najjeftiniji nivo.
   Za telefon: nema unutrašnjeg skrolovanja i nema prevlačenja. Lista je prozor od 5 redova oko vašeg mesta,
   a upravljanje (strelice i klizač) je van liste, pa se ne gubi i ne skače pri pomeranju.

   ZSRed.mount(host,{
     base:   [{tip,nivo,uid,placeno}]   tuđe narudžbine po redu (bez vaše)
     nivoi:  [{kljuc,naziv,opis,faktor,poz,datum,cena}]   po rangu, od najsporijeg
     current:'standard', myUid:'ZS-…', osnova:{od,do,konacna}|null, locked:false,
     onChange:function(kljuc,odKlijenta){}
   }) -> {get(), set(k), update(opts)} */
(function(){
'use strict';
var WIN=5;
var CSS='.zr{--zr-l:var(--line,#dfdfdf);--zr-a:var(--accent,#0058a3);--zr-m:var(--muted,#5e5e5e);min-width:0;overflow-anchor:none}'
+'.zr *{min-width:0}'
+'.zr-sum{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}'
+'.zr-box{border:1px solid var(--zr-l);border-radius:12px;padding:8px 12px;background:var(--soft,#f5f5f5);min-height:64px}'
+'.zr-box.wide{grid-column:1/-1}'
+'.zr-box small{display:block;color:var(--zr-m);font-size:.78rem;line-height:1.3}.zr-box b{display:block;font-size:1.1rem;line-height:1.3}'
+'.zr-box.wide b{font-size:1.3rem}.zr-box:not(.wide) b{font-size:1rem;white-space:nowrap}'
+'.zr-ctl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 8px}'
+'.zr-b{min-height:46px;border-radius:10px;border:1.5px solid var(--zr-a);background:var(--surface,#fff);color:var(--zr-a);font:700 .95rem/1.2 inherit;cursor:pointer;padding:6px 10px;touch-action:manipulation}'
+'.zr-b:disabled{opacity:.35;cursor:default}.zr-b:focus-visible{outline:2px solid var(--zr-a);outline-offset:2px}'
+'.zr-sl{display:block;width:100%;margin:6px 0 2px;accent-color:var(--zr-a);touch-action:pan-y;height:32px}'
+'.zr-ends{display:flex;justify-content:space-between;gap:8px;font-size:.76rem;color:var(--zr-m);margin:0 0 10px}'
+'.zr-list{list-style:none;margin:0;padding:0;display:grid;gap:5px}'
+'.zr-it{display:flex;align-items:center;gap:8px;padding:0 10px;height:44px;border:1px solid var(--zr-l);border-radius:10px;background:var(--surface,#fff);font-size:.88rem}'
+'.zr-it .n{font-weight:800;min-width:2.2ch;color:var(--zr-m)}.zr-it .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.zr-it .t i{font-style:normal;color:var(--zr-m);font:600 .72rem ui-monospace,Menlo,Consolas,monospace;margin-left:6px}'
+'.zr-it .tag{flex:none;font-size:.7rem;padding:2px 8px;border-radius:99px;background:var(--soft,#f5f5f5);color:var(--zr-m);white-space:nowrap}'
+'.zr-it.ghost{opacity:.6}'
+'.zr-me{border:2px solid var(--zr-a);background:color-mix(in srgb,var(--zr-a) 9%,var(--surface,#fff))}'
+'.zr-me .n{color:var(--zr-a)}.zr-me .t{font-weight:700}.zr-me.lock{border-color:var(--zr-l);background:var(--soft,#f5f5f5)}'
+'.zr-gap{height:24px;display:flex;align-items:center;justify-content:center;font-size:.78rem;color:var(--zr-m)}'
+'.zr-hint{font-size:.85rem;color:var(--zr-m);margin:0 0 10px;min-height:4.2em}@media(min-width:560px){.zr-hint{min-height:2.8em}}'
+'@media(min-width:560px){.zr-sum{grid-template-columns:1fr 1fr 1.4fr}.zr-box.wide{grid-column:auto}}';
function css(){if(document.getElementById('zr-css'))return;var s=document.createElement('style');s.id='zr-css';s.textContent=CSS;document.head.appendChild(s)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function r10(n){return Math.round(n/10)*10}
function dat(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?(+m[3])+'.'+(+m[2])+'.'+m[1]+'.':''}
function pct(f){if(f==null)return '';var p=Math.round(f*100);return p===0?'osnovna cena':(p>0?'+':'−')+Math.abs(p)+'%'}

function mount(host,opts){
  css();
  var O=opts||{},root=el('div','zr'),sum=el('div','zr-sum'),
      ctl=el('div','zr-ctl'),up=el('button','zr-b','▲ Ispred (brže)'),dn=el('button','zr-b','▼ Iza (jeftinije)'),
      sl=document.createElement('input'),ends=el('div','zr-ends'),hint=el('p','zr-hint'),ul=el('ul','zr-list');
  up.type=dn.type='button';sl.type='range';sl.className='zr-sl';sl.step='1';sl.min='0';
  sl.setAttribute('aria-label','Mesto u redu: levo je brže i skuplje, desno je sporije i jeftinije');
  ctl.appendChild(up);ctl.appendChild(dn);
  ends.appendChild(el('span',null,'Brže, skuplje'));ends.appendChild(el('span',null,'Sporije, jeftinije'));
  var b1=el('div','zr-box'),b2=el('div','zr-box'),b3=el('div','zr-box wide');
  [b1,b2,b3].forEach(function(b){b.appendChild(el('small'));b.appendChild(el('b'));sum.appendChild(b)});
  root.appendChild(sum);root.appendChild(ctl);root.appendChild(sl);root.appendChild(ends);root.appendChild(hint);root.appendChild(ul);
  host.textContent='';host.appendChild(root);

  function nivoi(){return O.nivoi||[]}
  function byKey(k){return nivoi().filter(function(n){return n.kljuc===k})[0]}
  /* dozvoljena mesta: po jedno za svaku različitu poziciju (najjeftiniji nivo), od prvog mesta ka poslednjem */
  function stops(){
    var best={};nivoi().forEach(function(n,i){if(n.poz==null)return;var o=best[n.poz];if(!o||i<o.i)best[n.poz]={n:n,i:i}});
    return Object.keys(best).map(function(k){return best[k].n}).sort(function(a,b){return a.poz-b.poz})}
  function idx(){var s=stops(),c=byKey(O.current);if(!c)return -1;for(var i=0;i<s.length;i++)if(s[i].poz===c.poz)return i;return -1}
  function price(n){
    if(!n)return '—';
    if(n.cena!=null)return fmt(n.cena)+' RSD';
    if(n.faktor==null)return '—';
    var o=O.osnova;if(!o||!o.konacna)return pct(n.faktor);
    return fmt(r10(o.od*(1+n.faktor)))+' RSD'}
  function pick(k,user){
    if(O.locked||!byKey(k)||k===O.current)return;
    O.current=k;render();if(O.onChange)O.onChange(k,!!user)}
  function go(d){var s=stops(),i=idx();if(i<0)return;var j=Math.max(0,Math.min(s.length-1,i+d));if(j!==i)pick(s[j].kljuc,true)}
  up.addEventListener('click',function(){go(-1)});dn.addEventListener('click',function(){go(1)});
  sl.addEventListener('input',function(){var s=stops(),j=+sl.value;if(s[j])pick(s[j].kljuc,true)});

  function row(x,k,lock,cur){
    var li=el('li','zr-it'+(x.moj?' zr-me'+(lock?' lock':''):(x.placeno===false?' ghost':'')));
    li.appendChild(el('span','n',String(k)));
    var t=el('span','t');
    if(x.moj){t.appendChild(document.createTextNode('Vaša narudžbina'));if(O.myUid)t.appendChild(el('i',null,O.myUid))}
    else{t.appendChild(document.createTextNode(x.tip||'Narudžbina'));if(x.uid)t.appendChild(el('i',null,x.uid))}
    li.appendChild(t);
    var tg=x.moj?(cur?cur.naziv.split(' · ')[0]:''):x.nivo;if(tg)li.appendChild(el('span','tag',tg));
    return li}

  function render(){
    var s=stops(),i=idx(),cur=byKey(O.current),base=O.base||[],lock=!!O.locked;
    var poz=cur&&cur.poz!=null?cur.poz:base.length+1,total=base.length+1,pos=Math.max(0,Math.min(base.length,poz-1));
    b1.firstChild.textContent=lock?'Vaše mesto':'Mesto u redu';b1.lastChild.textContent=poz+' od '+total;
    b2.firstChild.textContent='Rok za crtež';b2.lastChild.textContent=cur&&cur.datum?'do '+dat(cur.datum):'—';
    b3.firstChild.textContent=cur?'Cena · '+cur.naziv.split(' · ')[0]+(cur.faktor==null||!cur.faktor?'':' ('+pct(cur.faktor)+')'):'Cena';
    b3.lastChild.textContent=price(cur);
    var many=s.length>1&&!lock;
    ctl.style.display=sl.style.display=ends.style.display=many?'':'none';
    up.disabled=i<=0;dn.disabled=i>=s.length-1;
    if(many){sl.max=String(s.length-1);sl.value=String(Math.max(0,i))}
    hint.textContent=lock?'Avans je uplaćen, mesto i nivo su zaključani.':(many?'Što je bliže početku reda, to je rok kraći, a cena veća. Cena se menja odmah.':'Trenutno nema razlike između nivoa brzine.');
    /* prozor od WIN redova oko vašeg mesta */
    var list=base.slice();list.splice(pos,0,{moj:true});
    var n=list.length,st=Math.max(0,Math.min(pos-Math.floor(WIN/2),n-WIN)),en=Math.min(n,st+WIN);if(n<=WIN){st=0;en=n}
    ul.textContent='';
    ul.appendChild(el('li','zr-gap',st>0?'… još '+st+' ispred':'\u00a0'));
    for(var k=st;k<en;k++)ul.appendChild(row(list[k],k+1,lock,cur));
    ul.appendChild(el('li','zr-gap',en<n?'… još '+(n-en)+' iza':'\u00a0'))}

  render();
  return{
    get:function(){return O.current},
    set:function(k){pick(k,false)},
    update:function(o){for(var k in o)O[k]=o[k];if(!byKey(O.current)&&nivoi().length){var d=byKey('standard')||nivoi()[0];O.current=d.kljuc}render()}}
}
window.ZSRed={mount:mount};
})();
