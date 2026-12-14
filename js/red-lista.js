/* ZavrniSam: red čekanja.
   Mesto u redu = nivo brzine (eko, standard, brzo, hitno), pa pomeranje menja nivo, rok i cenu.
   Za isto mesto važi najjeftiniji nivo, pa narudžbina "upada" na najbliže mesto koje postoji.

   ZSRed.mount(host,{            klijent pomera SVOJU narudžbinu kroz celu listu (prevlačenje ili strelice na tastaturi)
     base:   [{tip,nivo,uid,placeno}]   tuđe narudžbine po redu (bez vaše)
     nivoi:  [{kljuc,naziv,opis,faktor,poz,datum,cena}]   po rangu, od najsporijeg
     current:'standard', myUid:'ZS-…', osnova:{od,do,konacna}|null, locked:false,
     onChange:function(kljuc,odKlijenta){}
   }) -> {get(), set(k), update(opts)}

   ZSRed.list(host,{rows:[{uid,tip,nivo,placeno,datum,moj}], myUid})   samo prikaz cele liste, bez pomeranja */
(function(){
'use strict';
var CSS='.zr{--zr-l:var(--line,#dfdfdf);--zr-a:var(--accent,#343c3f);--zr-m:var(--muted,#5e5e5e);min-width:0;overflow-anchor:none}'
+'.zr *{min-width:0}'
+'.zr-sum{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 10px}'
+'.zr-box{border:1px solid var(--zr-l);border-radius:12px;padding:8px 12px;background:var(--soft,#f5f5f5);min-height:64px}'
+'.zr-box.wide{grid-column:1/-1}'
+'.zr-box small{display:block;color:var(--zr-m);font-size:.78rem;line-height:1.3}.zr-box b{display:block;font-size:1.1rem;line-height:1.3}'
+'.zr-box.wide b{font-size:1.3rem}.zr-box:not(.wide) b{font-size:1rem;white-space:nowrap}'
+'.zr-hint{font-size:.85rem;color:var(--zr-m);margin:0 0 10px}'
+'.zr-list{list-style:none;margin:0;padding:0;display:grid;gap:5px;position:relative}'
+'.zr-it{display:flex;align-items:center;gap:8px;padding:0 10px;min-height:44px;border:1px solid var(--zr-l);border-radius:10px;background:var(--surface,#fff);font-size:.88rem}'
+'.zr-it .n{font-weight:800;min-width:2.2ch;color:var(--zr-m)}.zr-it .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.zr-it .t i{font-style:normal;color:var(--zr-m);font:600 .72rem ui-monospace,Menlo,Consolas,monospace;margin-left:6px}'
+'.zr-it .tag{flex:none;font-size:.7rem;padding:2px 8px;border-radius:99px;background:var(--soft,#f5f5f5);color:var(--zr-m);white-space:nowrap}'
+'.zr-it .rk{flex:none;font-size:.74rem;color:var(--zr-m);white-space:nowrap}'
+'.zr-it.ghost{opacity:.6}'
+'.zr-me{border:2px solid var(--zr-a);background:color-mix(in srgb,var(--zr-a) 9%,var(--surface,#fff))}'
+'.zr-me .n{color:var(--zr-a)}.zr-me .t{font-weight:700}.zr-me.lock{border-color:var(--zr-a)}'
+'.zr-me.drag{position:relative;z-index:5;box-shadow:0 8px 24px rgba(0,0,0,.25);opacity:.97;transition:none}'
+'.zr-grip{flex:none;width:40px;height:40px;margin:0 0 0 -4px;border:0;border-radius:8px;background:transparent;color:var(--zr-a);font:700 1.3rem/1 inherit;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;align-items:center;justify-content:center}'
+'.zr-grip:focus-visible{outline:2px solid var(--zr-a);outline-offset:1px}.zr-me.drag .zr-grip{cursor:grabbing}'
+'.zr-drop{position:absolute;left:0;right:0;height:0;border-top:3px solid var(--zr-a);pointer-events:none;z-index:4;display:none}'
+'.zr-drop span{position:absolute;right:0;top:-26px;background:var(--zr-a);color:var(--on-accent,#fff);font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:6px;white-space:nowrap}'
+'.zr-card{align-items:flex-start;padding:12px 14px;gap:12px}.zr-card .n{padding-top:2px}.zr-body{flex:1;min-width:0;display:grid;gap:4px}'
+'.zr-id{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.zr-id b{font:700 .95rem ui-monospace,Menlo,Consolas,monospace;letter-spacing:.01em;color:var(--zr-a);overflow-wrap:anywhere}'
+'.zr-sub{font-size:.92rem;color:var(--text,#111)}.zr-meta{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}'
+'.zr-it .tag.mine{background:var(--zr-a);color:var(--on-accent,#fff)}.zr-it .tag.fz{background:color-mix(in srgb,var(--zr-a) 12%,#fff);color:var(--zr-a);font-weight:600}'
+'@media(min-width:560px){.zr-sum{grid-template-columns:1fr 1fr 1.4fr}.zr-box.wide{grid-column:auto}}'
+'@media(prefers-reduced-motion:reduce){.zr *{scroll-behavior:auto!important}}';
function css(){if(document.getElementById('zr-css'))return;var s=document.createElement('style');s.id='zr-css';s.textContent=CSS;document.head.appendChild(s)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function r10(n){return Math.round(n/10)*10}
function dat(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?(+m[3])+'.'+(+m[2])+'.'+m[1]+'.':''}
function dat2(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?(+m[3])+'.'+(+m[2])+'.':''}
function pct(f){if(f==null)return '';var p=Math.round(f*100);return p===0?'osnovna cena':(p>0?'+':'−')+Math.abs(p)+'%'}
var NIVO={eko:'Ekonomično',standard:'Standard',brzo:'Brzo',hitno:'Hitno'};

/* ===== samo prikaz cele liste (red.html) ===== */
var FAZA={upit:'Narudžbina',ponuda:'Narudžbina',crtez:'U crtanju',pregled:'3D pregled',ostatak:'Čeka ostatak',paket:'Paket spreman',predato:'Predato'};
function list(host,opts){
  css();var O=opts||{},rows=O.rows||[],ul=el('ul','zr zr-list zr-all');host.textContent='';
  if(!rows.length){host.appendChild(el('p','zr-hint','Trenutno nema narudžbina.'));return}
  rows.forEach(function(x,i){
    var me=x.moj||(O.myUid&&x.uid===O.myUid);
    var li=el('li','zr-it zr-card'+(me?' zr-me lock':''));
    li.appendChild(el('span','n',String(x.poz||i+1)));
    var body=el('div','zr-body');
    var top=el('div','zr-id');
    var u=el('b',null,x.uid||'—');u.setAttribute('data-notr','');top.appendChild(u);
    if(me)top.appendChild(el('span','tag mine','Vaša'));
    body.appendChild(top);
    var sub=el('div','zr-sub');
    sub.appendChild(el('span','zr-what',x.tip||'Narudžbina'));
    body.appendChild(sub);
    var meta=el('div','zr-meta');
    var fz=FAZA[x.faza];if(fz)meta.appendChild(el('span','tag fz',fz));
    if(x.nivo)meta.appendChild(el('span','tag',NIVO[x.nivo]||x.nivo));
    if(x.datum)meta.appendChild(el('span','rk','Rok: '+dat2(x.datum)));
    if(meta.childNodes.length)body.appendChild(meta);
    li.appendChild(body);ul.appendChild(li)});
  host.appendChild(ul);
  var m=ul.querySelector('.zr-me');if(m&&O.scrollToMe)m.scrollIntoView({block:'center',behavior:'smooth'})}

/* ===== klijent pomera svoju narudžbinu ===== */
function mount(host,opts){
  css();
  var O=opts||{},root=el('div','zr'),sum=el('div','zr-sum'),hint=el('p','zr-hint'),ul=el('ul','zr-list'),drop=el('div','zr-drop'),
      dropTxt=el('span');drop.appendChild(dropTxt);
  var b1=el('div','zr-box'),b2=el('div','zr-box'),b3=el('div','zr-box wide');
  [b1,b2,b3].forEach(function(b){b.appendChild(el('small'));b.appendChild(el('b'));sum.appendChild(b)});
  root.appendChild(sum);root.appendChild(hint);root.appendChild(ul);
  host.textContent='';host.appendChild(root);
  var refocus=false;

  function nivoi(){return O.nivoi||[]}
  function byKey(k){return nivoi().filter(function(n){return n.kljuc===k})[0]}
  /* dozvoljena mesta: po jedno za svaku različitu poziciju (najjeftiniji nivo), od prvog mesta ka poslednjem */
  function stops(){
    var best={};nivoi().forEach(function(n,i){if(n.poz==null)return;var o=best[n.poz];if(!o||i<o.i)best[n.poz]={n:n,i:i}});
    return Object.keys(best).map(function(k){return best[k].n}).sort(function(a,b){return a.poz-b.poz})}
  function idx(){var s=stops(),c=byKey(O.current);if(!c)return -1;for(var i=0;i<s.length;i++)if(s[i].poz===c.poz)return i;return -1}
  /* najbliže dozvoljeno mesto za željeno (1-based); kod izjednačenja ide sporije i jeftinije */
  function snap(want){var s=stops(),b=null,bd=1e9;s.forEach(function(n){var d=Math.abs(n.poz-want);if(d<bd||(d===bd&&n.poz>b.poz)){b=n;bd=d}});return b}
  function price(n){
    if(!n)return '—';
    if(n.cena!=null)return fmt(n.cena)+' RSD';
    if(n.faktor==null)return '—';
    var o=O.osnova;if(!o||!o.konacna)return pct(n.faktor);
    return fmt(r10(o.od*(1+n.faktor)))+' RSD'}
  function pick(k,user){
    if(O.locked||!byKey(k))return;
    if(k===O.current){render();return}
    O.current=k;render();if(O.onChange)O.onChange(k,!!user)}
  function go(d){var s=stops(),i=idx();if(i<0)return;var j=Math.max(0,Math.min(s.length-1,i+d));if(j!==i){refocus=true;pick(s[j].kljuc,true)}}

  function row(x,k,cur,lock){
    var li=el('li','zr-it'+(x.moj?' zr-me'+(lock?' lock':''):(x.placeno===false?' ghost':'')));
    if(x.moj&&!lock){
      var g=el('button','zr-grip','⋮⋮');g.type='button';
      g.setAttribute('aria-label','Pomerite narudžbinu u redu. Prevucite, ili koristite strelice gore i dole.');
      g.addEventListener('pointerdown',function(e){drag(e,li,g)});
      g.addEventListener('keydown',function(e){
        if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();go(-1)}
        else if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();go(1)}});
      li.appendChild(g)}
    li.appendChild(el('span','n',String(k)));
    var t=el('span','t');
    if(x.moj){t.appendChild(document.createTextNode('Vaša narudžbina'));if(O.myUid){var u=el('i',null,O.myUid);u.setAttribute('data-notr','');t.appendChild(u)}}
    else{t.appendChild(document.createTextNode(x.tip||'Narudžbina'));if(x.uid){var u2=el('i',null,x.uid);u2.setAttribute('data-notr','');t.appendChild(u2)}}
    li.appendChild(t);
    var tg=x.moj?(cur?cur.naziv.split(' · ')[0]:''):(NIVO[x.nivo]||x.nivo);if(tg)li.appendChild(el('span','tag',tg));
    return li}

  /* prevlačenje: red se ne preuređuje dok traje, pokazuje se samo linija gde narudžbina upada */
  function drag(e,li,grip){
    if(O.locked||(e.button!=null&&e.button>0))return;
    e.preventDefault();
    var others=Array.prototype.filter.call(ul.children,function(r){return r!==li&&r!==drop});
    if(!others.length)return;
    var startY=e.clientY+window.scrollY,lastY=e.clientY,target=null,raf=0,done=false,pid=e.pointerId;
    try{grip.setPointerCapture(pid)}catch(x){}
    li.classList.add('drag');ul.appendChild(drop);drop.style.display='block';
    function slot(){
      var pageY=lastY+window.scrollY,t=0;
      others.forEach(function(r){var b=r.getBoundingClientRect(),mid=b.top+window.scrollY+b.height/2;if(mid<pageY)t++});
      return t}
    function upd(){
      var pageY=lastY+window.scrollY;li.style.transform='translateY('+(pageY-startY)+'px)';
      var s=snap(slot()+1);target=s;
      var at=Math.max(0,Math.min(others.length,s.poz-1));
      var top=at<others.length?others[at].offsetTop-3:others[others.length-1].offsetTop+others[others.length-1].offsetHeight+1;
      drop.style.top=top+'px';dropTxt.textContent='Mesto '+s.poz+' · '+s.naziv.split(' · ')[0]+(s.datum?' · do '+dat2(s.datum):'')}
    function tick(){
      if(done)return;
      var h=window.innerHeight,z=70,v=0;
      if(lastY<z)v=-Math.ceil((z-lastY)/5);else if(lastY>h-z)v=Math.ceil((lastY-(h-z))/5);
      if(v){window.scrollBy(0,v);upd()}
      raf=requestAnimationFrame(tick)}
    function mv(ev){if(ev.pointerId!==pid)return;lastY=ev.clientY;upd()}
    function end(ev,cancel){
      if(ev&&ev.pointerId!==pid)return;
      done=true;cancelAnimationFrame(raf);
      grip.removeEventListener('pointermove',mv);grip.removeEventListener('pointerup',up);grip.removeEventListener('pointercancel',cn);
      try{grip.releasePointerCapture(pid)}catch(x){}
      li.classList.remove('drag');li.style.transform='';drop.style.display='none';
      refocus=true;
      if(!cancel&&target)pick(target.kljuc,true);else render()}
    function up(ev){end(ev,false)}function cn(ev){end(ev,true)}
    grip.addEventListener('pointermove',mv);grip.addEventListener('pointerup',up);grip.addEventListener('pointercancel',cn);
    upd();raf=requestAnimationFrame(tick)}

  function render(){
    var s=stops(),i=idx(),cur=byKey(O.current),base=O.base||[],lock=!!O.locked;
    var poz=cur&&cur.poz!=null?cur.poz:base.length+1,total=base.length+1,pos=Math.max(0,Math.min(base.length,poz-1));
    b1.firstChild.textContent=lock?'Vaše mesto':'Mesto u redu';b1.lastChild.textContent=poz+' od '+total;
    b2.firstChild.textContent='Rok za crtež';b2.lastChild.textContent=cur&&cur.datum?'do '+dat(cur.datum):'—';
    b3.firstChild.textContent=cur?'Cena · '+cur.naziv.split(' · ')[0]+(cur.faktor==null||!cur.faktor?'':' ('+pct(cur.faktor)+')'):'Cena';
    b3.lastChild.textContent=price(cur);
    var many=s.length>1&&!lock;
    hint.textContent=lock?'Mesto i nivo su zaključani.':(many
      ?'Prevucite svoju narudžbinu (ručka ⋮⋮ levo) gore ili dole. Što je bliže početku, rok je kraći, a cena veća. Mesto birate sada, posle slanja se ne menja. Mesta između nisu moguća: narudžbina sama upada na najbliže mesto.'
      :'Trenutno nema razlike između nivoa brzine.');
    var all=base.slice();all.splice(pos,0,{moj:true});
    ul.textContent='';
    all.forEach(function(x,k){ul.appendChild(row(x,k+1,cur,lock))});
    ul.appendChild(drop);drop.style.display='none';
    if(refocus){refocus=false;var g=ul.querySelector('.zr-grip');if(g)try{g.focus({preventScroll:true})}catch(x){}}}

  render();
  return{
    get:function(){return O.current},
    set:function(k){pick(k,false)},
    update:function(o){for(var k in o)O[k]=o[k];if(!byKey(O.current)&&nivoi().length){var d=byKey('standard')||nivoi()[0];O.current=d.kljuc}render()}}
}
window.ZSRed={mount:mount,list:list};
})();
