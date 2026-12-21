/* ZavrniSam: slike gotovih modela za izbor u narudžbini (crtaju se iz istih podataka kao model, bez fajlova).
   ZSSlike.preset(p,sc)  p = gotov model iz narudzbina.html (w,h,d u mm, l = raspored, sto), sc = px po mm
   ZSSlike.fit(lista,maxW,maxH)  zajednička razmera da su modeli u istoj grupi srazmerni
   ZSSlike.tip(kljuc)  slika za izbor vrste, ZSSlike.own(), ZSSlike.kuhinja() */
(function(){
'use strict';
var INK='var(--text,#222)',SOFT='var(--soft,#f1f1f1)',SUR='var(--surface,#fff)',ACC='var(--accent,#343c3f)';
function f(n){return Math.round(n*10)/10}
function R(x,y,w,h,st){return '<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(Math.max(.5,w))+'" height="'+f(Math.max(.5,h))+'" '+(st||'')+'/>'}
function L(x1,y1,x2,y2,st){return '<line x1="'+f(x1)+'" y1="'+f(y1)+'" x2="'+f(x2)+'" y2="'+f(y2)+'" '+(st||'')+'/>'}
var LN='stroke="'+INK+'" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"';
var TH='stroke="'+INK+'" stroke-width=".8" stroke-linecap="round"';
function wrap(w,h,body,label){
  var P=5;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+f(-P)+' '+f(-P)+' '+f(w+2*P)+' '+f(h+2*P)+'" width="'+f(w+2*P)+'" height="'+f(h+2*P)+'" role="img" aria-label="'+(label||'')+'" focusable="false" style="max-width:100%;height:auto;display:block">'+body+'</svg>'}

function cabinet(p,sc){
  var W=p.w*sc,H=p.h*sc,pos=p.pos||'',nog=/nogic/i.test(pos),vis=/Vise[cć]/i.test(pos),base=(vis?0:(p.sk||0))*sc;
  if(base>H*.4)base=H*.4;
  var Hb=H-base,t=Math.max(1.6,18*sc),o='';
  /* postolje */
  if(base>0&&!vis){
    if(nog){var lw=Math.max(2.5,40*sc);o+=R(t,Hb,lw,base,'fill="'+INK+'"')+R(W-t-lw,Hb,lw,base,'fill="'+INK+'"')}
    else o+=R(t*2.5,Hb,W-t*5,base,'fill="'+SOFT+'" '+TH)}
  /* korpus */
  o+=R(0,0,W,Hb,'fill="'+SUR+'" '+LN);
  var F=(p.l&&p.l.f)||[],n=Math.max(1,F.length),ih=Hb-2*t,fx=[],cws=[],xa=t,wts=(p.l&&p.l.w&&p.l.w.length===F.length)?p.l.w:F.map(function(){return 1}),wsum=wts.reduce(function(a,b){return a+b},0)||1;
  F.forEach(function(parts,i){
    var cw=(W-(n+1)*t)*wts[i]/wsum,x=xa;xa+=cw+t;fx.push(x);cws.push(cw);
    if(i>0)o+=R(x-t,t,t,ih,'fill="'+INK+'" opacity=".85"');
    var fixed=0,free=0;
    parts.forEach(function(q){if(q[2])fixed+=q[2]*sc;else free++});
    var each=free?Math.max(4,(ih-fixed)/free):0,y=t;
    parts.forEach(function(q,pi){
      var hh=q[2]?q[2]*sc:each,k=q[0],c=q[1]||1;
      if(pi>0)o+=R(x,y-t/2,cw,Math.max(1.2,t*.8),'fill="'+INK+'" opacity=".8"');
      if(k==='police'){for(var s=1;s<=c;s++){var yy=y+hh*s/(c+1);o+=R(x,yy-t/2,cw,Math.max(1.2,t*.8),'fill="'+INK+'" opacity=".8"')}}
      else if(k==='fioke'){var dh=hh/c;for(var d=0;d<c;d++){o+=R(x+1,y+d*dh+1,cw-2,dh-2,'fill="'+SOFT+'" '+TH)+L(x+cw*.38,y+d*dh+dh/2,x+cw*.62,y+d*dh+dh/2,'stroke="'+ACC+'" stroke-width="1.6" stroke-linecap="round"')}}
      else if(k==='sipka'){var ry=y+Math.min(hh*.12,10);o+=L(x+2,ry,x+cw-2,ry,'stroke="'+ACC+'" stroke-width="2" stroke-linecap="round"');
        for(var h=0;h<3;h++){var hx=x+cw*(h+1)/4;o+=L(hx,ry,hx-3,ry+Math.min(hh*.4,22),TH)+L(hx,ry,hx+3,ry+Math.min(hh*.4,22),TH)}}
      y+=hh})});
  /* vrata: puna, preko polja od-do */
  (p.l&&p.l.d||[]).forEach(function(d){
    var a=d.od,b=d['do']==null?d.od:d['do'],m=d.m||1;
    var x0=fx[a]-t/2,x1=fx[b]+cws[b]+t/2,w=(x1-x0)/m;
    for(var i=0;i<m;i++){
      o+=R(x0+i*w+.6,t*.4,w-1.2,Hb-t*.8,'fill="'+SUR+'" fill-opacity=".72" '+LN)
       +R(i%2?x0+i*w+3:x0+(i+1)*w-4.5,Hb*.48,1.8,Math.min(16,Hb*.14),'fill="'+ACC+'"')}});
  /* klizna vrata */
  if(p.l&&p.l.kl){var k=p.l.kl,pw=W/k+3;
    for(var j=0;j<k;j++){var px=j*(W-pw)/(k-1||1);
      o+=R(px,t*.4+(j%2)*1.6,pw,Hb-t*.8-(j%2)*1.6,'fill="'+SUR+'" fill-opacity=".72" '+LN)+L(px+pw*(j%2?.14:.86),Hb*.4,px+pw*(j%2?.14:.86),Hb*.6,'stroke="'+ACC+'" stroke-width="1.8" stroke-linecap="round"')}}
  /* visi na zid */
  var tot=H;
  if(vis){o+=L(-3,-4,W+3,-4,'stroke="'+ACC+'" stroke-width="1.6" stroke-dasharray="3 2"')+R(W*.14,-4,2.4,4,'fill="'+ACC+'"')+R(W*.86-2.4,-4,2.4,4,'fill="'+ACC+'"')}
  return wrap(W,tot,o,p.n)}

function sto(p,sc){
  var W=p.w*sc,H=p.h*sc,tt=Math.max(3,30*sc),ins=Math.max(3,50*sc),o='',kon=p.sto&&p.sto.kon;
  if(kon==='ploce'){var pw=Math.max(7,110*sc);
    o+=R(ins,tt,pw,H-tt,'fill="'+SOFT+'" '+LN)+R(W-ins-pw,tt,pw,H-tt,'fill="'+SOFT+'" '+LN)+R(ins+pw,tt,W-2*ins-2*pw,Math.max(4,120*sc),'fill="'+SOFT+'" '+TH)}
  else{var lw=Math.max(3,50*sc);
    o+=R(ins,tt,lw,H-tt,'fill="'+SOFT+'" '+LN)+R(W-ins-lw,tt,lw,H-tt,'fill="'+SOFT+'" '+LN);
    if(p.sto&&p.sto.pojas)o+=R(ins+lw,tt,W-2*ins-2*lw,Math.max(4,90*sc),'fill="'+SOFT+'" '+TH)}
  o+=R(0,0,W,tt,'fill="'+SUR+'" '+LN);
  return wrap(W,H,o,p.n)}

/* lebdeće police: iste dužine/pomaci kao u Studiju (Studio/js/police.js, lbLay) */
function lbLay(p){var b=p.lb,lt=b.lt||(b.dbl?36:18),n=Math.max(1,Math.min(10,b.n||1)),W=p.w,H=n===1?lt:Math.max(p.h,lt*n),ras=b.ras||'lin',fac=[1,.7,.85,.55,.95,.65,.8,.6,.9,.75],bs=[],i,L,x;
  function f5(v){return Math.round(v/5)*5}
  for(i=0;i<n;i++){L=W;x=0;
    if(n>1){if(ras==='kra')L=f5(W*(1-.45*i/(n-1)));else if(ras==='cik'){if(i%2){L=f5(W*.62);x=W-L}}
      else if(ras==='step'){L=f5(W*.55);x=f5(i*(W-L)/(n-1));if(x+L>W)x=W-L}else if(ras==='asi')L=f5(W*fac[i%10])}
    L=Math.max(250,Math.min(W,L));bs.push({l:L,x:x,y:n===1?0:Math.round(i*(H-lt)/(n-1))})}
  return{lt:lt,dbl:b.dbl!=null?!!b.dbl:lt>=30,H:H,W:W,bs:bs,lam:b.lam?1:0}}
function lebd(p,sc){var Y=lbLay(p),m=Y.lam?60:0,W=(Y.W+2*m)*sc,H=(Y.H+2*m)*sc,th=Math.max(2.4,Y.lt*sc),o='',i,pitch=45*sc,ns=Math.max(1,Math.floor((W+15*sc)/pitch)),cov=ns*30*sc+(ns-1)*15*sc,off=(W-cov)/2;
  if(Y.lam){o+=R(0,0,W,H,'fill="'+SOFT+'" '+TH);for(i=0;i<ns;i++)o+=R(off+i*pitch,0,30*sc,H,'fill="'+INK+'" opacity=".55"')}
  Y.bs.forEach(function(b){var x=(m+b.x)*sc,y=H-(m+b.y)*sc-th,w=b.l*sc;
    o+=R(x,y,w,th,'fill="'+SUR+'" '+LN);if(Y.dbl)o+=L(x,y+th/2,x+w,y+th/2,'stroke="'+INK+'" stroke-width=".5" opacity=".45"');
    o+=R(x+w*.18,y+th,1.6,Math.max(2,th*.35),'fill="'+ACC+'" opacity=".0"')});
  o+=L(-3,-4,W+3,-4,'stroke="'+ACC+'" stroke-width="1.6" stroke-dasharray="3 2"');
  return wrap(W,H,o,p.n)}
/* mozaik okvira: kutije po mreži, susedne dele zid; horizontalne ploče idu kroz ceo niz, vertikalne se seku */
function moz(p,sc){var rows=p.mz.m,NR=rows.length,NC=0,j,i,t=18,o='';rows.forEach(function(r){if(r.length>NC)NC=r.length});
  function occ(a,b){return b>=0&&b<NR&&a>=0&&a<NC&&rows[b].charAt(a)==='X'}
  function nrm(a,n){var r=[],s=0,k;if(a&&a.length===n)for(k=0;k<n;k++){r.push(+a[k]);s+=+a[k]}else{for(k=0;k<n;k++)r.push(1);s=n}return r.map(function(v){return v/s})}
  var iw=p.w-(NC+1)*t,ih=p.h-(NR+1)*t,cw=nrm(p.mz.cr,NC).map(function(v){return v*iw}),rh=nrm(p.mz.rr,NR).map(function(v){return v*ih}),Lx=[],Ty=[],a=0,b=0;
  for(i=0;i<=NC;i++){Lx.push(i*t+a);if(i<NC)a+=cw[i]}
  for(j=0;j<=NR;j++){Ty.push(j*t+b);if(j<NR)b+=rh[j]}
  var W=p.w*sc,H=p.h*sc,tt=Math.max(1.6,t*sc);
  for(j=0;j<NR;j++)for(i=0;i<NC;i++)if(occ(i,j))o+=R((Lx[i]+t)*sc,(Ty[j]+t)*sc,cw[i]*sc,rh[j]*sc,'fill="'+SOFT+'"');
  var WL='fill="'+INK+'" opacity=".88"';
  for(j=0;j<=NR;j++){i=0;while(i<NC){if(!(occ(i,j-1)||occ(i,j))){i++;continue}var a0=i;while(i<NC&&(occ(i,j-1)||occ(i,j)))i++;o+=R(Lx[a0]*sc,Ty[j]*sc,(Lx[i]+t-Lx[a0])*sc,tt,WL)}}
  for(i=0;i<=NC;i++)for(j=0;j<NR;j++)if(occ(i-1,j)||occ(i,j))o+=R(Lx[i]*sc,(Ty[j]+t)*sc,tt,rh[j]*sc,WL);
  o+=L(-3,-4,W+3,-4,'stroke="'+ACC+'" stroke-width="1.6" stroke-dasharray="3 2"');
  return wrap(W,H,o,p.n)}
function preset(p,sc){return p.lb?lebd(p,sc):p.mz?moz(p,sc):p.sto?sto(p,sc):cabinet(p,sc)}
function fit(list,mw,mh){var W=1,H=1;list.forEach(function(p){if(p.w>W)W=p.w;if(p.h>H)H=p.h});return Math.min(mw/W,mh/H)}

var REP={'Plakar':1,'Komoda / cipelarnik':1,'TV komoda / polica':0,'Regal / biblioteka':0,'Police':1,'Radni sto':0,'Ormarić za kupatilo':0,'Vitrina / servant':0,'Garderober / hodnik':0};
function tip(k){var l=(window.ZS_PRESETI||{})[k];if(!l||!l.length)return '';var p=l[REP[k]||0];return preset(p,Math.min(100/p.w,76/p.h))}
function own(){return wrap(92,70,'<rect x="6" y="6" width="80" height="52" rx="3" fill="none" stroke="'+INK+'" stroke-width="1.2" stroke-dasharray="4 3"/>'
  +'<path d="M6 66h80M6 63v6M86 63v6" stroke="'+ACC+'" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
  +'<path d="M92 6v52M89 6h6M89 58h6" stroke="'+ACC+'" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
  +'<path d="M30 46l22-22 8 8-22 22-10 2z" fill="'+SOFT+'" stroke="'+INK+'" stroke-width="1.2" stroke-linejoin="round"/>','Po sopstvenoj meri')}
function kuhinja(){var o='',HD='stroke="'+ACC+'" stroke-width="1.6" stroke-linecap="round"',SF='fill="'+SUR+'" fill-opacity=".72" '+LN,i,x;
  /* visoki frižider */
  o+=R(0,2,17,70,'fill="'+SOFT+'" '+LN)+L(0,50,17,50,TH)+L(14,36,14,46,HD)+L(14,54,14,62,HD);
  /* gornji elementi: 4 vrata sa ručkama */
  for(i=0;i<4;i++){x=19+i*20.5;o+=R(x,4,19.5,24,SF)+L(x+(i%2?3:16.5),20,x+(i%2?3:16.5),26,HD)}
  /* radna ploča + sudopera sa slavinom */
  o+=R(19,45,81,3,'fill="'+SOFT+'" '+LN)+R(38,44,16,1.6,'fill="'+INK+'" opacity=".5"')+'<path d="M46 44V35q0-3 3-3h3" fill="none" stroke="'+INK+'" stroke-width="1.2" stroke-linecap="round"/>';
  /* donji: vrata */
  o+=R(19,48,16,24,SF)+L(32,52,32,58,HD);
  /* sudopera: dva krila */
  o+=R(36,48,18,24,SF)+L(52,52,52,58,HD)+L(36+9,48,36+9,72,TH);
  /* šporet */
  o+=R(56,48,20,24,'fill="'+SOFT+'" '+LN)+R(59,56,14,10,'fill="'+SUR+'" '+LN)+L(60,53,72,53,HD)+'<circle cx="61" cy="50" r="1.2" fill="'+INK+'"/><circle cx="66" cy="50" r="1.2" fill="'+INK+'"/><circle cx="71" cy="50" r="1.2" fill="'+INK+'"/>';
  /* fioke */
  for(i=0;i<3;i++)o+=R(78,48+i*8,22,7.6,SF)+L(85,51.8+i*8,93,51.8+i*8,HD);
  /* sokla */
  o+=R(19,72,81,4,'fill="'+INK+'" opacity=".75"')+R(0,72,17,4,'fill="'+INK+'" opacity=".75"');
  return wrap(100,76,o,'Kuhinja')}
window.ZSSlike={preset:preset,fit:fit,tip:tip,own:own,kuhinja:kuhinja};
})();
