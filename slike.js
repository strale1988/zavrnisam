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
  var F=(p.l&&p.l.f)||[],n=Math.max(1,F.length),cw=(W-(n+1)*t)/n,ih=Hb-2*t,fx=[];
  F.forEach(function(parts,i){
    var x=t+i*(cw+t);fx.push(x);
    if(i>0)o+=R(x-t,t,t,ih,'fill="'+INK+'" opacity=".85"');
    var fixed=0,free=0;
    parts.forEach(function(q){if(q[2])fixed+=q[2]*sc;else free++});
    var each=free?Math.max(4,(ih-fixed)/free):0,y=t;
    parts.forEach(function(q){
      var hh=q[2]?q[2]*sc:each,k=q[0],c=q[1]||1;
      if(k==='police'){for(var s=1;s<=c;s++){var yy=y+hh*s/(c+1);o+=R(x,yy-t/2,cw,Math.max(1.2,t*.8),'fill="'+INK+'" opacity=".8"')}}
      else if(k==='fioke'){var dh=hh/c;for(var d=0;d<c;d++){o+=R(x+1,y+d*dh+1,cw-2,dh-2,'fill="'+SOFT+'" '+TH)+L(x+cw*.38,y+d*dh+dh/2,x+cw*.62,y+d*dh+dh/2,'stroke="'+ACC+'" stroke-width="1.6" stroke-linecap="round"')}}
      else if(k==='sipka'){var ry=y+Math.min(hh*.12,10);o+=L(x+2,ry,x+cw-2,ry,'stroke="'+ACC+'" stroke-width="2" stroke-linecap="round"');
        for(var h=0;h<3;h++){var hx=x+cw*(h+1)/4;o+=L(hx,ry,hx-3,ry+Math.min(hh*.4,22),TH)+L(hx,ry,hx+3,ry+Math.min(hh*.4,22),TH)}}
      y+=hh})});
  /* vrata: puna, preko polja od-do */
  (p.l&&p.l.d||[]).forEach(function(d){
    var a=d.od,b=d['do']==null?d.od:d['do'],m=d.m||1;
    var x0=fx[a]-t/2,x1=fx[b]+cw+t/2,w=(x1-x0)/m;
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

function preset(p,sc){return p.sto?sto(p,sc):cabinet(p,sc)}
function fit(list,mw,mh){var W=1,H=1;list.forEach(function(p){if(p.w>W)W=p.w;if(p.h>H)H=p.h});return Math.min(mw/W,mh/H)}

var REP={'Plakar':1,'Komoda / cipelarnik':1,'TV komoda / polica':0,'Regal / biblioteka':0,'Radni sto':0,'Ormarić za kupatilo':0,'Vitrina / servant':0,'Garderober / hodnik':0};
function tip(k){var l=(window.ZS_PRESETI||{})[k];if(!l||!l.length)return '';var p=l[REP[k]||0];return preset(p,Math.min(100/p.w,76/p.h))}
function own(){return wrap(92,70,'<rect x="6" y="6" width="80" height="52" rx="3" fill="none" stroke="'+INK+'" stroke-width="1.2" stroke-dasharray="4 3"/>'
  +'<path d="M6 66h80M6 63v6M86 63v6" stroke="'+ACC+'" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
  +'<path d="M92 6v52M89 6h6M89 58h6" stroke="'+ACC+'" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
  +'<path d="M30 46l22-22 8 8-22 22-10 2z" fill="'+SOFT+'" stroke="'+INK+'" stroke-width="1.2" stroke-linejoin="round"/>','Po sopstvenoj meri')}
function kuhinja(){var o='';
  o+=R(0,0,26,24,'fill="'+SUR+'" '+LN)+R(28,0,26,24,'fill="'+SUR+'" '+LN)+R(56,0,36,24,'fill="'+SUR+'" '+LN);
  o+=R(0,40,92,5,'fill="'+SOFT+'" '+LN)+R(2,45,28,22,'fill="'+SUR+'" '+LN)+R(32,45,28,22,'fill="'+SUR+'" '+LN)+R(62,45,28,22,'fill="'+SUR+'" '+LN);
  return wrap(92,67,o,'Kuhinja')}
window.ZSSlike={preset:preset,fit:fit,tip:tip,own:own,kuhinja:kuhinja};
})();
