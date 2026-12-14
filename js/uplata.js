/* ZavrniSam: podaci za uplatu (žiro račun + IPS QR kod).
   >>> OVDE UPIŠITE SVOJE PODATKE. Dok je "racun" prazan, prikazuje se [BROJ RAČUNA] i nema QR koda. <<<
     racun    račun primaoca, npr. 160-0000012345678-90 (sa crticama ili bez, 18 cifara)
     primalac naziv primaoca (ime i prezime ili firma)
     mesto    mesto primaoca, npr. Novi Sad
     sifra    šifra plaćanja (289 = ostala plaćanja građana, 221 = promet robe i usluga, finalna potrošnja)
   Koristi: ZSUplata.render(host,{uid,iznos,naslov}) */
(function(){
'use strict';
var CFG={racun:'265-0000007111238-85',primalac:'Strahinja Dražić',mesto:'Novi Sad',sifra:'289'};

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function ascii(s,max){return String(s||'').replace(/đ/g,'dj').replace(/Đ/g,'Dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[|\r\n]+/g,' ').trim().slice(0,max)}
/* 18 cifara: banka (3) + broj računa (dopunjen nulama do 13) + kontrolni broj (2) */
function acc18(r){
  var s=String(r||'').trim(),p=s.split(/[-\s]+/).filter(Boolean),d;
  if(p.length===3&&/^\d+$/.test(p.join('')))d=p[0]+('0000000000000'+p[1]).slice(-13)+p[2];
  else d=s.replace(/\D/g,'');
  if(!/^\d{18}$/.test(d))return '';
  /* kontrolni broj (mod 97): ako je račun pogrešno prepisan, QR bi banka odbila, pa ga ne prikazujemo */
  var m=0,n=d.slice(0,16)+'00';for(var i=0;i<n.length;i++)m=(m*10+(+n[i]))%97;
  if(98-m!==+d.slice(16)){if(window.console)console.error('ZSUplata: kontrolni broj žiro računa nije ispravan, proverite broj u uplata.js');return ''}
  return d}
function accShow(d){return d.slice(0,3)+'-'+d.slice(3,16)+'-'+d.slice(16)}
function ready(){return !!(acc18(CFG.racun)&&CFG.primalac)}
/* NBS IPS QR (K:PR, verzija 01, UTF-8) */
function ipsString(o){
  var a=acc18(CFG.racun);if(!a||!CFG.primalac)return '';
  var n=ascii(CFG.primalac,70)+(CFG.mesto?'\r\n'+ascii(CFG.mesto,35):'');
  var iznos='RSD'+(Math.round(o.iznos*100)/100).toFixed(2).replace('.',',');
  return 'K:PR|V:01|C:1|R:'+a+'|N:'+n.slice(0,70)+'|I:'+iznos+'|SF:'+(CFG.sifra||'289')+'|S:'+ascii(o.svrha,35)}
function qrSvg(text){
  if(!window.qrcode)return null;
  var q=window.qrcode(0,'M');q.addData(text);q.make();
  var n=q.getModuleCount(),m=4,d='';
  for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+m)+' '+(r+m)+'h1v1h-1z';
  var NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');
  s.setAttribute('viewBox','0 0 '+(n+2*m)+' '+(n+2*m));s.setAttribute('role','img');s.setAttribute('aria-label','IPS QR kod za uplatu');
  s.setAttribute('shape-rendering','crispEdges');s.style.cssText='width:100%;height:auto;display:block';
  var bg=document.createElementNS(NS,'rect');bg.setAttribute('width',n+2*m);bg.setAttribute('height',n+2*m);bg.setAttribute('fill','#fff');s.appendChild(bg);
  var p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.setAttribute('fill','#000');s.appendChild(p);
  return s}
function copy(txt,btn){
  var done=function(){var o=btn.textContent;btn.textContent='Kopirano';setTimeout(function(){btn.textContent=o},1500)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,function(){prompt('Kopirajte:',txt)});
  else prompt('Kopirajte:',txt)}

var CSS='.zu{border:1.5px solid var(--accent,#343c3f);border-radius:14px;padding:16px;margin:12px 0;background:var(--surface,#fff);color:var(--text,inherit)}'
+'.zu h3{margin:0 0 4px;font-size:1.1rem}.zu .zu-amt{font-size:1.6rem;font-weight:800;margin:4px 0 12px}'
+'.zu-g{display:grid;grid-template-columns:200px 1fr;gap:16px;align-items:start}'
+'.zu-qr{width:200px;max-width:100%;border:1px solid var(--line,#dfdfdf);border-radius:10px;padding:6px;background:#fff}.zu-qr small{display:block;text-align:center;color:#555;font-size:.74rem;margin-top:4px}'
+'.zu-r{display:grid;gap:8px;min-width:0}.zu-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;border-bottom:1px solid var(--line,#dfdfdf);padding-bottom:6px}'
+'.zu-row small{display:block;color:var(--muted,#5e5e5e);font-size:.76rem}.zu-row b{font-size:1rem;overflow-wrap:anywhere}'
+'.zu-row .btn{width:auto;padding:5px 12px;font-size:.85rem}'
+'@media(max-width:560px){.zu-g{grid-template-columns:1fr}.zu-qr{margin:0 auto}}';
function css(){if(document.getElementById('zu-css'))return;var s=document.createElement('style');s.id='zu-css';s.textContent=CSS;document.head.appendChild(s)}

function row(label,val,copyTxt){
  var r=el('div','zu-row'),w=el('div'),s=el('small',null,label),b=el('b',null,val);b.setAttribute('data-notr','');
  w.appendChild(s);w.appendChild(b);r.appendChild(w);
  if(copyTxt){var c=el('button','btn btn-o','Kopiraj');c.type='button';c.addEventListener('click',function(){copy(copyTxt,c)});r.appendChild(c)}
  return r}

/* o: {uid, iznos (RSD), naslov, svrha (podrazumevano „Avans <uid>“)} */
function render(host,o){
  css();host.textContent='';
  var box=el('div','zu'),svrha=o.svrha||('Avans '+o.uid),a=acc18(CFG.racun);
  box.appendChild(el('h3',null,o.naslov||'Uplata avansa (50%)'));
  box.appendChild(el('div','zu-amt',fmt(o.iznos)+' RSD'));
  var g=el('div','zu-g'),svg=null;
  if(ready()){try{svg=qrSvg(ipsString({iznos:o.iznos,svrha:svrha}))}catch(e){svg=null}}
  if(svg){var q=el('div','zu-qr');q.appendChild(svg);q.appendChild(el('small',null,'IPS QR: skenirajte u mobilnom bankarstvu'));g.appendChild(q)}
  var r=el('div','zu-r');
  r.appendChild(row('Primalac',CFG.primalac||'[NAZIV PRIMAOCA]',null));
  r.appendChild(row('Žiro račun',a?accShow(a):'[BROJ RAČUNA]',a?accShow(a):null));
  r.appendChild(row('Iznos',fmt(o.iznos)+',00 RSD',String(Math.round(o.iznos))+',00'));
  r.appendChild(row('Svrha uplate (obavezno)',svrha,svrha));
  if(CFG.sifra)r.appendChild(row('Šifra plaćanja',CFG.sifra,null));
  g.appendChild(r);box.appendChild(g);host.appendChild(box);return box}

function foot(){var a=acc18(CFG.racun),t=a?accShow(a)+' ('+CFG.primalac+')':'[BROJ RAČUNA]';
  [].forEach.call(document.querySelectorAll('[data-zs-racun]'),function(e){e.textContent=t})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',foot);else foot();

window.ZSUplata={render:render,ready:ready,ipsString:ipsString,_cfg:CFG};
})();
