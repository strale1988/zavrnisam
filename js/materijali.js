/* Boje izabranog dekora na crtežu, posebno za svaki element. Spisak je u materijali.json (pravi ga Studio). */
(function(){
 var by={};
 function tamna(h){var n=parseInt(h.slice(1),16);return((n>>16)*299+(n>>8&255)*587+(n&255)*114)/1000<105}
 function sara(m){var p='<pattern id="zsm-'+m.id+'" patternUnits="userSpaceOnUse" width="160" height="160"><rect width="160" height="160" fill="'+m.boja+'"/>';
  if(m.sara==='drvo')p+='<path d="M20 0V160M55 0C70 60 40 100 55 160M98 0V160M132 0C122 70 145 110 132 160" stroke="#3c230f" stroke-opacity=".22" stroke-width="5" fill="none"/>';
  if(m.sara==='kamen')p+='<path d="M10 30l30 14 24-8M90 100l20 26 40 6M120 20l14 20" stroke="#777" stroke-opacity=".3" stroke-width="4" fill="none"/>';
  return p+'</pattern>'}
 /* spisak za izbor dekora: samo materijali koji smeju u tu ulogu (korpus, front, polica, bok_fioke, radna_ploca), grupisani po kategoriji iz kataloga */
 function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
 /* deb (mm, nije obavezno): izostavlja dekore koji se ne prave u toj debljini ploče; dekor bez navedenih debljina ostaje */
 function ima(m,deb){if(!deb||!m.debljine)return true;return String(m.debljine).split(',').some(function(x){return parseFloat(x)===deb})}
 function opcije(lista,grupa,uloga,sel,deb){var g=[],idx={};(lista||[]).forEach(function(m){if(!m||m.grupa!==grupa)return;if(uloga&&m.uloge&&m.uloge.indexOf(uloga)<0)return;if(!ima(m,deb))return;var k=m.kat||'';if(!(k in idx)){idx[k]=g.length;g.push({k:k,m:[]})}g[idx[k]].m.push(m)});
  var o=function(m){return'<option value="'+esc(m.id)+'"'+(m.id===sel?' selected':'')+'>'+esc(m.naziv+' ('+m.sifra+')')+'</option>'};
  return g.map(function(x){var h=x.m.map(o).join('');return x.k&&g.length>1?'<optgroup label="'+esc(x.k)+'">'+h+'</optgroup>':h}).join('')}
 window.ZSMat={
  opcije:opcije,ima:ima,
  /* podaci o dekoru za crtež po elementu: {f: fill, l: boja linija, naziv} ili null */
  info:function(id){var m=by[id];return m?{f:'url(#zsm-'+m.id+')',l:tamna(m.boja)?'#e8eaed':'#14171c',naziv:m.naziv}:null},
  ucitaj:function(l){l.forEach(function(m){if(/^#[0-9a-f]{6}$/i.test(m.boja))by[m.id]=m});var d=document.getElementById('mat-defs');if(d)d.innerHTML=Object.keys(by).map(function(k){return sara(by[k])}).join('')},
  boji:function(el,front,korpus,radna,unutra){[['f',front],['k',korpus],['r',radna],['u',unutra]].forEach(function(u){var m=by[u[1]],k=u[0];el.classList.toggle('zsm-'+k,!!m);
   if(!m){el.style.removeProperty('--m-'+k);el.style.removeProperty('--m-'+k+'l');return}
   el.style.setProperty('--m-'+k,'url(#zsm-'+m.id+')');el.style.setProperty('--m-'+k+'l',tamna(m.boja)?'#e8eaed':'#14171c')})}
 };
})();
