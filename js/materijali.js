/* Boje izabranog dekora na crtežu, posebno za svaki element. Spisak je u materijali.json (pravi ga Studio). */
(function(){
 var by={};
 function tamna(h){var n=parseInt(h.slice(1),16);return((n>>16)*299+(n>>8&255)*587+(n&255)*114)/1000<105}
 function sara(m){var p='<pattern id="zsm-'+m.id+'" patternUnits="userSpaceOnUse" width="160" height="160"><rect width="160" height="160" fill="'+m.boja+'"/>';
  if(m.sara==='drvo')p+='<path d="M20 0V160M55 0C70 60 40 100 55 160M98 0V160M132 0C122 70 145 110 132 160" stroke="#3c230f" stroke-opacity=".22" stroke-width="5" fill="none"/>';
  if(m.sara==='kamen')p+='<path d="M10 30l30 14 24-8M90 100l20 26 40 6M120 20l14 20" stroke="#777" stroke-opacity=".3" stroke-width="4" fill="none"/>';
  return p+'</pattern>'}
 window.ZSMat={
  ucitaj:function(l){l.forEach(function(m){if(/^#[0-9a-f]{6}$/i.test(m.boja))by[m.id]=m});var d=document.getElementById('mat-defs');if(d)d.innerHTML=Object.keys(by).map(function(k){return sara(by[k])}).join('')},
  boji:function(el,front,korpus,radna,unutra){[['f',front],['k',korpus],['r',radna],['u',unutra]].forEach(function(u){var m=by[u[1]],k=u[0];el.classList.toggle('zsm-'+k,!!m);
   if(!m){el.style.removeProperty('--m-'+k);el.style.removeProperty('--m-'+k+'l');return}
   el.style.setProperty('--m-'+k,'url(#zsm-'+m.id+')');el.style.setProperty('--m-'+k+'l',tamna(m.boja)?'#e8eaed':'#14171c')})}
 };
})();
