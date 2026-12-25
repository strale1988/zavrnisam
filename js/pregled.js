(function(){
 var U='https://mlamsgpxlrubhvfnglkm.supabase.co',K='sb_publishable_KmlPMqAgl9x_h7R7Rx9c7A_8aZdAH3_',tok=location.hash.slice(1);
 var $=function(i){return document.getElementById(i)};
 function rpc(fn,a){return fetch(U+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:K,Authorization:'Bearer '+K,'Content-Type':'application/json'},body:JSON.stringify(a)}).then(function(r){return r.text().then(function(s){var j=s?JSON.parse(s):null;if(!r.ok)throw new Error(j&&j.message||'Greška');return j})})}
 var NAP=null,UPL=false;
 /* posle potvrde Studio je već upisao iznos ostatka uz pregled: prikazujemo iznos, račun i IPS QR (isti prikaz kao za avans) */
 function uplata(){if(UPL||!window.ZSUplata)return;UPL=true;rpc('pregled_uplata',{p_token:tok}).then(function(u){
  if(!u||!(+u.iznos>0)){UPL=false;return}
  $('upl').hidden=false;ZSUplata.render($('upl'),{uid:u.poziv||'',iznos:+u.iznos,naslov:'Uplatite ostatak (50%)',svrha:u.svrha||('Ostatak '+(u.poziv||''))})}).catch(function(){UPL=false})}
 window.addEventListener('message',function(e){if(e.source!==$('f').contentWindow||!e.data)return;if(e.data.zs==='napomene')NAP=e.data;
  if(e.data.zs==='visina'&&+e.data.h>200)$('f').style.height=Math.ceil(+e.data.h)+'px'});
 /* jedna traka za pomeranje: okvir sa prikazom se rasteže na visinu svog sadržaja (javlja je sam, jer je u sandbox-u).
    3D ima stalnu visinu po ekranu kupca – 62vh bi unutar rastegnutog okvira raslo bez kraja. */
 function uOkvir(html){var h=Math.max(360,Math.round(window.innerHeight*.62));
  return html.replace('</head>','<style>#odg{display:none!important}#st{height:'+h+'px!important}</style><script>addEventListener("DOMContentLoaded",function(){var b=document.body,zadnje=0;function javi(){var n=Math.ceil(b.getBoundingClientRect().bottom+(parseFloat(getComputedStyle(b).marginBottom)||0)+scrollY);if(Math.abs(n-zadnje)>1){zadnje=n;parent.postMessage({zs:"visina",h:n},"*")}}document.documentElement.style.overflow="hidden";if(window.ResizeObserver)new ResizeObserver(javi).observe(b);addEventListener("load",javi);setInterval(javi,1000);javi()})<\/script></head>')}
 var ST={ceka:'Pogledajte prikaz, pa ga potvrdite ili napišite šta da izmenimo.',potvrdjeno:'Potvrdili ste pregled. Hvala! Podaci za uplatu ostatka su ispod, a stižu i mejlom.',izmene:'Zahtev za izmene je primljen. Javićemo vam se sa novim pregledom.',zamenjen:'Poslali smo vam noviji pregled. Otvorite link iz poslednjeg mejla.'};
 var CI=null,CT='';
 function cenaT(){return CI?(CI.iznos?Math.round(CI.iznos).toLocaleString('sr-RS')+' RSD':CI.procenat+'% cene'):''}
 function cena(){rpc('pregled_cena_izmene',{p_token:tok}).then(function(c){CI=c;var b=document.querySelector('[data-v=izmene]');CT=CT||b.textContent;delete b.dataset.sig;b.textContent=CT+(c?' (+'+cenaT()+')':'')}).catch(function(){})}
 function prikazi(d){
  if(d.status==='ceka'&&!CI)cena();
  $('st').textContent='Narudžbina '+d.uid+'. '+ST[d.status];
  var c=$('chat');c.textContent='';d.poruke.forEach(function(m){var e=document.createElement('div');e.className='pr-m';e.textContent=(m.od==='studio'?'ZavrniSam':'Vi')+': '+(m.vrsta==='potvrda'?'✔ Potvrđujem. ':m.vrsta==='izmene'?'✎ Izmene: ':'')+String(m.tekst).replace(/^(nap|izb|sag):.*$/gm,'').trim();c.appendChild(e)});
  if(d.status==='potvrdjeno')uplata();
  [].forEach.call(document.querySelectorAll('[data-v]'),function(b){b.hidden=b.dataset.v!=='poruka'&&d.status!=='ceka';b.disabled=d.status==='zamenjen'})}
 function osvezi(prvi){return rpc('pregled_ucitaj',{p_token:tok,p_html:!!prvi}).then(function(d){
  if(!d)throw new Error('Link nije ispravan ili je istekao.');
  if(prvi){$('c').hidden=false;$('f').srcdoc=uOkvir(d.html)}
  prikazi(d)})}
 document.addEventListener('click',function(e){var v=e.target.dataset&&e.target.dataset.v;if(!v)return;
  var t=$('t').value.trim();
  if(v!=='potvrda'&&!t){$('t').focus();$('t').placeholder='Upišite poruku pa kliknite ponovo.';return}
  if(v==='potvrda'&&NAP&&!NAP.kompletno){alert('Pre potvrde označite izbore ispod 3D prikaza ('+(NAP.ukupno-NAP.odgovoreno)+' bez odgovora).');return}
  if(v==='potvrda'&&!e.target.dataset.sig){e.target.dataset.sig=1;e.target.textContent='Kliknite još jednom za potvrdu';return}
  if(v==='izmene'&&CI&&!e.target.dataset.sig){e.target.dataset.sig=1;e.target.textContent='Izmena se naplaćuje '+cenaT()+'. Kliknite još jednom';return}
  e.target.disabled=true;
  /* izbor iz 3D prikaza ide na kraj poruke, Studio ga čita iz teksta; baza čuva najviše 2000 znakova */
  if(v==='potvrda'&&NAP&&NAP.tekst)t=(t.slice(0,Math.max(0,1999-NAP.tekst.length))+'\n'+NAP.tekst).trim();
  rpc('pregled_posalji',{p_token:tok,p_vrsta:v,p_tekst:t}).then(function(){$('t').value='';return osvezi()}).catch(function(x){alert(x.message)}).then(function(){e.target.disabled=false})});
 osvezi(true).catch(function(x){$('st').textContent=x.message});
 setInterval(function(){if(!$('c').hidden&&!document.hidden)osvezi().catch(function(){})},30000);
})();
