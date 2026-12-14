/* ===== Ćirilica / latinica: automatska transliteracija celog sajta ===== */
(function(){
var LC={a:'а',b:'б',c:'ц',č:'ч',ć:'ћ',d:'д',đ:'ђ',e:'е',f:'ф',g:'г',h:'х',i:'и',j:'ј',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',r:'р',s:'с',š:'ш',t:'т',u:'у',v:'в',z:'з',ž:'ж',q:'к',w:'в',y:'ј'};
var KEEP={mm:1,cm:1,qr:1,rsd:1};
var DICT={online:'онлајн',email:'имејл',gmail:'џимејл',whatsapp:'вотсап',viber:'вибер',browseru:'бровсеру',push:'пуш'};
function cap(r,w){if(w.length>1&&w===w.toUpperCase())return r.toUpperCase();if(w[0]!==w[0].toLowerCase())return r.charAt(0).toUpperCase()+r.slice(1);return r}
function word(w){
  var k=w.toLowerCase();
  if(KEEP[k])return w;
  if(DICT[k])return cap(DICT[k],w);
  var out='',i,ch,l,nl,up;
  for(i=0;i<w.length;i++){
    ch=w.charAt(i);l=ch.toLowerCase();up=ch!==l;nl=i+1<w.length?w.charAt(i+1).toLowerCase():'';
    if(l==='n'&&nl==='j'){out+=up?'Њ':'њ';i++;continue}
    if(l==='l'&&nl==='j'){out+=up?'Љ':'љ';i++;continue}
    if(l==='d'&&nl==='ž'){out+=up?'Џ':'џ';i++;continue}
    if(l==='x'){out+=up?'Кс':'кс';continue}
    var c=LC[l];out+=c?(up?c.toUpperCase():c):ch;
  }
  return out;
}
function toCyr(t){
  return String(t).split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+|https?:\/\/\S+)/).map(function(p,i){
    return i%2?p:p.replace(/[A-Za-zČčĆćŽžŠšĐđ]+/g,word);
  }).join('');
}
window.zsT=function(t){return cyr?toCyr(t):t};
var cyr=false,orig=new WeakMap(),aorig=new WeakMap(),AT=['aria-label','placeholder','title'];
var meta=document.querySelector('meta[name=description]'),title0=document.title,meta0=meta&&meta.getAttribute('content');
function skip(n){var p=n.parentNode;return !p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)||(p.closest&&p.closest('[data-notr]'))}
function conv(n){
  if(skip(n))return;
  var v=n.nodeValue,o=orig.get(n);
  if(o&&o.c===v)return;
  var c=toCyr(v);orig.set(n,{o:v,c:c});if(c!==v)n.nodeValue=c;
}
function convAttr(el,a){
  if(el.closest&&el.closest('[data-notr]'))return;
  var v=el.getAttribute(a);if(v==null)return;
  var m=aorig.get(el)||{},o=m[a];
  if(o&&o.c===v)return;
  var c=toCyr(v);m[a]={o:v,c:c};aorig.set(el,m);if(c!==v)el.setAttribute(a,c);
}
function walk(root){
  if(root.nodeType===3){conv(root);return}
  if(root.nodeType!==1)return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n,list=[];
  while((n=w.nextNode()))list.push(n);
  list.forEach(conv);
  var els=[root].concat([].slice.call(root.querySelectorAll('[aria-label],[placeholder],[title]')));
  els.forEach(function(el){AT.forEach(function(a){if(el.hasAttribute&&el.hasAttribute(a))convAttr(el,a)})});
}
function restore(){
  var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n,list=[];
  while((n=w.nextNode()))list.push(n);
  list.forEach(function(n){var o=orig.get(n);if(o&&n.nodeValue===o.c)n.nodeValue=o.o});
  [].slice.call(document.querySelectorAll('[aria-label],[placeholder],[title]')).forEach(function(el){
    var m=aorig.get(el);if(!m)return;
    AT.forEach(function(a){var o=m[a];if(o&&el.getAttribute(a)===o.c)el.setAttribute(a,o.o)});
  });
  orig=new WeakMap();aorig=new WeakMap();
}
var mo=new MutationObserver(function(ms){
  if(!cyr)return;
  ms.forEach(function(m){
    if(m.type==='characterData')conv(m.target);
    else if(m.type==='attributes')convAttr(m.target,m.attributeName);
    else m.addedNodes.forEach(walk);
  });
  mo.takeRecords();
});
var btn=document.getElementById('lang');
function apply(on,save){
  if(on===cyr)return;
  cyr=on;
  if(on){
    walk(document.body);
    document.title=toCyr(title0);
    if(meta)meta.setAttribute('content',toCyr(meta0));
    document.documentElement.lang='sr-Cyrl';
    btn.textContent='LAT';btn.setAttribute('aria-label','Prebaci na latinicu');
    mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});
  }else{
    mo.disconnect();restore();
    document.title=title0;
    if(meta)meta.setAttribute('content',meta0);
    document.documentElement.lang='sr-Latn';
    btn.textContent='ЋИР';btn.setAttribute('aria-label','Prebaci na ćirilicu');
  }
  mo.takeRecords();
  if(save){try{localStorage.setItem('zs-pismo',on?'cir':'lat')}catch(e){}}
}
btn.addEventListener('click',function(){apply(!cyr,true)});
var want=null;
try{want=/[?&]pismo=cir/.test(location.search)?'cir':localStorage.getItem('zs-pismo')}catch(e){}
if(want==='cir')apply(true,false);
})();
