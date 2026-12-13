(function(){
 var U='https://mlamsgpxlrubhvfnglkm.supabase.co',K='sb_publishable_KmlPMqAgl9x_h7R7Rx9c7A_8aZdAH3_',tok=location.hash.slice(1);
 var $=function(i){return document.getElementById(i)};
 function rpc(fn,a){return fetch(U+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:K,Authorization:'Bearer '+K,'Content-Type':'application/json'},body:JSON.stringify(a)}).then(function(r){return r.text().then(function(s){var j=s?JSON.parse(s):null;if(!r.ok)throw new Error(j&&j.message||'Greška');return j})})}
 var NAP=null;
 window.addEventListener('message',function(e){if(e.source===$('f').contentWindow&&e.data&&e.data.zs==='napomene')NAP=e.data});
 var ST={ceka:'Pogledajte prikaz, pa ga potvrdite ili napišite šta da izmenimo.',potvrdjeno:'Potvrdili ste pregled. Hvala! Uputstvo za uplatu ostatka stiže mejlom.',izmene:'Zahtev za izmene je primljen. Javićemo vam se sa novim pregledom.',zamenjen:'Poslali smo vam noviji pregled. Otvorite link iz poslednjeg mejla.'};
 function prikazi(d){
  $('st').textContent='Narudžbina '+d.uid+'. '+ST[d.status];
  var c=$('chat');c.textContent='';d.poruke.forEach(function(m){var e=document.createElement('div');e.className='pr-m';e.textContent=(m.od==='studio'?'ZavrniSam':'Vi')+': '+(m.vrsta==='potvrda'?'✔ Potvrđujem. ':m.vrsta==='izmene'?'✎ Izmene: ':'')+String(m.tekst).replace(/^(nap|izb):.*$/gm,'').trim();c.appendChild(e)});
  [].forEach.call(document.querySelectorAll('[data-v]'),function(b){b.hidden=b.dataset.v!=='poruka'&&d.status!=='ceka';b.disabled=d.status==='zamenjen'})}
 function osvezi(prvi){return rpc('pregled_ucitaj',{p_token:tok,p_html:!!prvi}).then(function(d){
  if(!d)throw new Error('Link nije ispravan ili je istekao.');
  if(prvi){$('c').hidden=false;$('f').srcdoc=d.html.replace('</head>','<style>#odg{display:none!important}</style></head>')}
  prikazi(d)})}
 document.addEventListener('click',function(e){var v=e.target.dataset&&e.target.dataset.v;if(!v)return;
  var t=$('t').value.trim();
  if(v!=='potvrda'&&!t){$('t').focus();$('t').placeholder='Upišite poruku pa kliknite ponovo.';return}
  if(v==='potvrda'&&NAP&&!NAP.kompletno){alert('Pre potvrde označite izbore ispod 3D prikaza ('+(NAP.ukupno-NAP.odgovoreno)+' bez odgovora).');return}
  if(v==='potvrda'&&!e.target.dataset.sig){e.target.dataset.sig=1;e.target.textContent='Kliknite još jednom za potvrdu';return}
  e.target.disabled=true;
  /* izbor iz 3D prikaza ide na kraj poruke, Studio ga čita iz teksta; baza čuva najviše 2000 znakova */
  if(v==='potvrda'&&NAP&&NAP.tekst)t=(t.slice(0,Math.max(0,1999-NAP.tekst.length))+'\n'+NAP.tekst).trim();
  rpc('pregled_posalji',{p_token:tok,p_vrsta:v,p_tekst:t}).then(function(){$('t').value='';return osvezi()}).catch(function(x){alert(x.message)}).then(function(){e.target.disabled=false})});
 osvezi(true).catch(function(x){$('st').textContent=x.message});
 setInterval(function(){if(!$('c').hidden&&!document.hidden)osvezi().catch(function(){})},30000);
})();
