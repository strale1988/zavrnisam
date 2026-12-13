/* Izbor dekora na sajtu. Spisak je u materijali.json (pravi ga Studio). Samo boje za šematski prikaz. */
(function(){
 var box=document.getElementById('mat-box');if(!box)return;
 var ULOGE=[['front','Frontovi (vrata i fioke)','ploca'],['korpus','Korpus i sokla','ploca'],['radna_ploca','Radna ploča (kuhinja)','radna']];
 var KOMBI=[['Sve belo',['W1000','W1000','F204']],['Belo i hrast',['W1000','W1000','H3303']],['Kašmir i beton',['U702','W1000','F186']],['Antracit i hrast',['U999','W1000','H1180']]];
 var L=[],by={},S={},open='front';
 try{S=JSON.parse(localStorage.getItem('zs_mat'))||{}}catch(e){}
 function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function tamna(h){var n=parseInt(h.slice(1),16);return((n>>16)*299+(n>>8&255)*587+(n&255)*114)/1000<105}
 function css(m){return m.sara==='drvo'?'repeating-linear-gradient(90deg,'+m.boja+' 0 6px,rgba(60,35,15,.22) 6px 7px,'+m.boja+' 7px 11px)':m.boja}
 function sara(u,m){var p='<pattern id="zsm-'+u+'" patternUnits="userSpaceOnUse" width="160" height="160"><rect width="160" height="160" fill="'+m.boja+'"/>';
  if(m.sara==='drvo')p+='<path d="M20 0V160M55 0C70 60 40 100 55 160M98 0V160M132 0C122 70 145 110 132 160" stroke="#3c230f" stroke-opacity=".22" stroke-width="5" fill="none"/>';
  if(m.sara==='kamen')p+='<path d="M10 30l30 14 24-8M90 100l20 26 40 6M120 20l14 20" stroke="#777" stroke-opacity=".3" stroke-width="4" fill="none"/>';
  return p+'</pattern>'}
 function primeni(){var r=document.documentElement,defs='';
  ULOGE.forEach(function(u){var m=by[S[u[0]]],k=u[0].charAt(0);r.classList.toggle('zsm-'+k,!!m);
   if(!m){r.style.removeProperty('--m-'+k);r.style.removeProperty('--m-'+k+'l');return}
   defs+=sara(k,m);r.style.setProperty('--m-'+k,'url(#zsm-'+k+')');r.style.setProperty('--m-'+k+'l',tamna(m.boja)?'#e8eaed':'#14171c')});
  document.getElementById('mat-defs').innerHTML=defs}
 function tekst(){return ULOGE.slice(0,2).map(function(u){var m=by[S[u[0]]];return m?u[1]+': '+m.naziv+' ('+m.sifra+')':''}).filter(Boolean).join('; ')}
 function crtaj(){
  var h='<div class="mat-kombi"><span>Brze kombinacije:</span>'+KOMBI.map(function(k,i){return'<button type="button" data-k="'+i+'">'+k[0]+'</button>'}).join('')+'<button type="button" data-k="-1">Odluka kasnije</button></div><div class="mat-tabs">'+
   ULOGE.slice(0,2).map(function(u){var m=by[S[u[0]]];return'<button type="button" data-u="'+u[0]+'" aria-pressed="'+(open===u[0])+'"><i style="background:'+(m?css(m):'#fff')+'"></i><span><b>'+u[1]+'</b>'+(m?esc(m.naziv):'nije izabrano')+'</span></button>'}).join('')+'</div><div class="mat-grid">';
  var g=ULOGE.filter(function(u){return u[0]===open})[0][2];
  L.forEach(function(m){if(m.grupa!==g)return;h+='<button type="button" data-m="'+esc(m.id)+'" aria-pressed="'+(S[open]===m.id)+'"><i style="background:'+css(m)+'"></i>'+esc(m.naziv)+'<small>'+esc(m.sifra)+'</small></button>'});
  document.getElementById('mat-host').innerHTML=h+'</div>';
  var p=document.getElementById('mat-pregled');if(p){var t=tekst();p.hidden=!t;p.textContent=t?'Izabrani dekori (okvirno): '+t+'. Pre naručivanja ploča pogledajte uzorke uživo.':''}
  primeni()}
 box.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
  if(b.dataset.u)open=b.dataset.u;
  else if(b.dataset.m)S[open]=S[open]===b.dataset.m?'':b.dataset.m;
  else if(b.dataset.k){S={radna_ploca:S.radna_ploca};var k=KOMBI[b.dataset.k];if(k)ULOGE.slice(0,2).forEach(function(u,i){var m=L.filter(function(x){return x.sifra===k[1][i]&&x.grupa===u[2]})[0];if(m)S[u[0]]=m.id})}
  try{localStorage.setItem('zs_mat',JSON.stringify(S))}catch(x){}
  crtaj()});
 window.ZSMat={radna:function(id){S.radna_ploca=by[id]?id:'';try{localStorage.setItem('zs_mat',JSON.stringify(S))}catch(x){}if(L.length)crtaj()},tekst:tekst,izbor:function(){var o={};ULOGE.forEach(function(u){if(by[S[u[0]]])o[u[0]]=S[u[0]]});return o}};
 fetch('materijali.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(l){L=l;l.forEach(function(m){if(/^#[0-9a-f]{6}$/i.test(m.boja))by[m.id]=m});L=l.filter(function(m){return by[m.id]});box.hidden=false;crtaj()}).catch(function(){});
})();
