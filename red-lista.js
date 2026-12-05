/* ZavrniSam: lista reda čekanja u kojoj klijent pomera svoje mesto gore/dole.
   Koristi se u upit.html (pre slanja) i u red.html (dok avans nije uplaćen).
   Mesto u redu = nivo brzine: svako dozvoljeno mesto odgovara jednom nivou (eko, standard, brzo, hitno),
   pa se pomeranjem menja nivo, a time i cena. Za isto mesto uvek se bira najjeftiniji nivo.

   ZSRed.mount(host,{
     base:   [{tip,nivo,uid,moj,placeno}]   tuđe narudžbine, po redu (bez vaše)
     nivoi:  [{kljuc,naziv,opis,faktor,poz,datum,cena}]   po rangu, od najsporijeg
     current:'standard', myUid:'ZS-…', osnova:{od,do}|null, locked:false,
     onChange:function(kljuc){}
   }) -> {set(kljuc),get(),update(opts)} */
(function(){
'use strict';
var CSS='.zr{--zr-l:var(--line,#dfdfdf);--zr-a:var(--accent,#0058a3);--zr-m:var(--muted,#5e5e5e)}'
+'.zr-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 12px}'
+'.zr-box{border:1px solid var(--zr-l);border-radius:12px;padding:10px 14px;background:var(--soft,#f5f5f5)}'
+'.zr-box small{display:block;color:var(--zr-m);font-size:.8rem}.zr-box b{display:block;font-size:1.15rem;line-height:1.3}'
+'.zr-hint{font-size:.88rem;color:var(--zr-m);margin:0 0 10px}'
+'.zr-list{position:relative;list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:380px;overflow-y:auto;overscroll-behavior:contain}'
+'.zr-it{display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--zr-l);border-radius:10px;background:var(--surface,#fff);font-size:.92rem}'
+'.zr-it .n{font-weight:800;min-width:2.2ch;color:var(--zr-m)}.zr-it .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.zr-it .t i{font-style:normal;color:var(--zr-m);font:600 .78rem ui-monospace,Menlo,Consolas,monospace;margin-left:6px}'
+'.zr-it .tag{font-size:.75rem;padding:2px 9px;border-radius:99px;background:var(--soft,#f5f5f5);color:var(--zr-m);white-space:nowrap}'
+'.zr-it.ghost{opacity:.55}'
+'.zr-me{border:2px solid var(--zr-a);background:color-mix(in srgb,var(--zr-a) 9%,var(--surface,#fff));padding:10px 12px}'
+'.zr-me .n{color:var(--zr-a)}.zr-me .t{font-weight:700}'
+'.zr-ctl{display:flex;gap:4px;align-items:center}'
+'.zr-b{width:36px;height:36px;border-radius:9px;border:1.5px solid var(--zr-a);background:var(--surface,#fff);color:var(--zr-a);font:700 16px/1 inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}'
+'.zr-b:disabled{opacity:.35;cursor:default}.zr-b:focus-visible{outline:2px solid var(--zr-a);outline-offset:2px}'
+'.zr-grip{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.zr-drag .zr-grip{cursor:grabbing}'
+'.zr-me.lock{border-color:var(--zr-l);background:var(--soft,#f5f5f5)}.zr-me.lock .n{color:var(--zr-m)}'
+'.zr-foot{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}'
+'.zr-chip{font-size:.8rem;padding:4px 10px;border-radius:99px;border:1px solid var(--zr-l);background:var(--surface,#fff);color:var(--zr-m)}'
+'.zr-chip.on{background:var(--zr-a);border-color:var(--zr-a);color:var(--on-accent,#fff);font-weight:700}'
+'@media(prefers-reduced-motion:no-preference){.zr-it{transition:background .2s,border-color .2s}}';
function css(){if(document.getElementById('zr-css'))return;var s=document.createElement('style');s.id='zr-css';s.textContent=CSS;document.head.appendChild(s)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function r10(n){return Math.round(n/10)*10}
function dat(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?(+m[3])+'.'+(+m[2])+'.'+m[1]+'.':''}
function pct(f){if(f==null)return '';var p=Math.round(f*100);return p===0?'osnovna cena':(p>0?'+':'−')+Math.abs(p)+'%'}

function mount(host,opts){
  css();
  var O=opts||{},drag=false,root=el('div','zr'),sum=el('div','zr-sum'),hint=el('p','zr-hint'),ul=el('ul','zr-list'),foot=el('div','zr-foot');
  root.appendChild(sum);root.appendChild(hint);root.appendChild(ul);root.appendChild(foot);
  host.textContent='';host.appendChild(root);

  function nivoi(){return O.nivoi||[]}
  function byKey(k){return nivoi().filter(function(n){return n.kljuc===k})[0]}
  /* dozvoljena mesta: po jedno za svaku različitu poziciju, najjeftiniji nivo; od prvog mesta ka poslednjem */
  function stops(){
    var best={};nivoi().forEach(function(n,i){if(n.poz==null)return;var o=best[n.poz];if(!o||i<o.i)best[n.poz]={n:n,i:i}});
    return Object.keys(best).map(function(k){return best[k].n}).sort(function(a,b){return a.poz-b.poz})}
  function idx(){var s=stops(),c=byKey(O.current);if(!c)return -1;for(var i=0;i<s.length;i++)if(s[i].poz===c.poz)return i;return -1}
  function price(n){
    if(!n)return '';
    if(n.cena!=null)return fmt(n.cena)+' RSD';
    if(n.faktor==null)return '—';
    var o=O.osnova;if(!o)return pct(n.faktor);
    var a=r10(o.od*(1+n.faktor)),b=r10(o['do']*(1+n.faktor));
    return a===b?'oko '+fmt(a)+' RSD':fmt(a)+' – '+fmt(b)+' RSD'}

  function pick(k,fromUser){
    if(O.locked||!byKey(k)||k===O.current)return;
    O.current=k;render(false);if(O.onChange)O.onChange(k,!!fromUser)}
  function move(d){
    var s=stops(),i=idx();if(i<0)return;var j=Math.max(0,Math.min(s.length-1,i+d));if(j===i)return;
    pick(s[j].kljuc,true)}

  function render(scroll){
    var s=stops(),i=idx(),cur=byKey(O.current),base=O.base||[],lock=!!O.locked;
    var poz=cur&&cur.poz!=null?cur.poz:base.length+1,total=base.length+1,pos=Math.max(0,Math.min(base.length,poz-1));
    /* sažetak */
    sum.textContent='';
    var b1=el('div','zr-box'),b2=el('div','zr-box'),b3=el('div','zr-box');
    b1.appendChild(el('small',null,lock?'Vaše mesto':'Mesto u redu'));b1.appendChild(el('b',null,poz+' od '+total));
    b2.appendChild(el('small',null,'Rok za crtež'));b2.appendChild(el('b',null,cur&&cur.datum?'do '+dat(cur.datum):'—'));
    b3.appendChild(el('small',null,cur?cur.naziv.split(' · ')[0]+(cur.faktor==null?'':' ('+pct(cur.faktor)+')'):'Cena'));b3.appendChild(el('b',null,price(cur)||'—'));
    sum.appendChild(b1);sum.appendChild(b2);sum.appendChild(b3);
    hint.textContent=lock?'Avans je uplaćen, mesto i nivo su zaključani.':(s.length>1?'Pomerite svoj upit strelicama ili prevlačenjem. Što je bliže početku reda, to je rok kraći, a cena veća.':'Trenutno nema razlike između nivoa brzine.');
    /* lista */
    var keep=ul.scrollTop;ul.textContent='';
    var list=base.slice();list.splice(pos,0,{moj:true});
    list.forEach(function(x,k){
      var li=el('li','zr-it'+(x.moj?' zr-me'+(lock?' lock':''):(x.placeno===false?' ghost':'')));
      li.appendChild(el('span','n',String(k+1)));
      var t=el('span','t');
      if(x.moj){t.appendChild(document.createTextNode('Vaš upit'));if(O.myUid){t.appendChild(el('i',null,O.myUid))}}
      else{t.appendChild(document.createTextNode(x.tip||'Narudžbina'));if(x.uid)t.appendChild(el('i',null,x.uid))}
      li.appendChild(t);
      if(x.moj){
        li.appendChild(el('span','tag',cur?cur.naziv.split(' · ')[0]:''));
        if(!lock&&s.length>1){
          var c=el('span','zr-ctl'),up=el('button','zr-b','▲'),dn=el('button','zr-b','▼'),gr=el('span','zr-b zr-grip','⠿');
          up.type=dn.type='button';up.setAttribute('aria-label','Pomeri upit ispred sledeće narudžbine (brže, skuplje)');dn.setAttribute('aria-label','Pomeri upit iza prethodne narudžbine (sporije, jeftinije)');gr.setAttribute('aria-hidden','true');gr.title='Prevucite';
          up.disabled=i<=0;dn.disabled=i>=s.length-1;
          up.addEventListener('click',function(){move(-1)});dn.addEventListener('click',function(){move(1)});
          c.appendChild(up);c.appendChild(dn);c.appendChild(gr);li.appendChild(c);
          gr.addEventListener('pointerdown',startDrag)}
      }else if(x.nivo)li.appendChild(el('span','tag',x.nivo));
      ul.appendChild(li)});
    ul.scrollTop=keep;
    var me=ul.querySelector('.zr-me');   /* vaš upit uvek ostaje u vidnom polju liste */
    if(me&&ul.scrollHeight>ul.clientHeight&&(scroll||me.offsetTop<ul.scrollTop||me.offsetTop+me.offsetHeight>ul.scrollTop+ul.clientHeight))ul.scrollTop=Math.max(0,me.offsetTop-ul.clientHeight/2)
    /* čipovi nivoa */
    foot.textContent='';
    if(!lock)s.forEach(function(n){var c=el('button','zr-chip'+(n.kljuc===O.current||(cur&&n.poz===cur.poz)?' on':''),n.naziv.split(' · ')[0]+' · mesto '+n.poz);c.type='button';c.addEventListener('click',function(){pick(n.kljuc,true)});foot.appendChild(c)})}

  /* prevlačenje: pointer capture na listi, mesto se računa iz položaja miša/prsta među tuđim stavkama */
  function startDrag(e){
    if(O.locked||e.button>0)return;e.preventDefault();drag=true;root.classList.add('zr-drag');
    try{ul.setPointerCapture(e.pointerId)}catch(x){}
    ul.addEventListener('pointermove',onMove);ul.addEventListener('pointerup',endDrag);ul.addEventListener('pointercancel',endDrag)}
  function onMove(e){
    if(!drag)return;var rows=ul.querySelectorAll('.zr-it:not(.zr-me)'),k=0;
    for(var r=0;r<rows.length;r++){var b=rows[r].getBoundingClientRect();if(e.clientY>b.top+b.height/2)k=r+1}
    var want=k+1,s=stops(),best=null,bd=1e9;
    s.forEach(function(n){var d=Math.abs(n.poz-want);if(d<bd||(d===bd&&best&&n.poz>best.poz)){bd=d;best=n}});
    if(best)pick(best.kljuc,true);
    var b2=ul.getBoundingClientRect();if(e.clientY<b2.top+24)ul.scrollTop-=10;else if(e.clientY>b2.bottom-24)ul.scrollTop+=10}
  function endDrag(e){drag=false;root.classList.remove('zr-drag');ul.removeEventListener('pointermove',onMove);ul.removeEventListener('pointerup',endDrag);ul.removeEventListener('pointercancel',endDrag);try{ul.releasePointerCapture(e.pointerId)}catch(x){}}

  render(true);
  return{
    get:function(){return O.current},
    set:function(k){pick(k,false)},
    update:function(o){for(var k in o)O[k]=o[k];if(!byKey(O.current)&&nivoi().length){var d=byKey('standard')||nivoi()[0];O.current=d.kljuc}render(false)}}
}
window.ZSRed={mount:mount};
})();
