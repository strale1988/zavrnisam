/* ===== Jedinica mere na celom sajtu: cm (podrazumevano) ili mm =====
   Računica i Studio ostaju u mm. Ovde se menja samo ono što kupac vidi i upisuje:
   polja za mere (select data-field="unit") i svaki ispisani „N mm“ / „N cm“. */
(function(){
var K='zs_jedinica',u='cm';
try{if(localStorage.getItem(K)==='mm')u='mm'}catch(e){}
var N='\\d+(?:[.,]\\d+)?',S='(?:\\s*[×–\\/]\\s*|\\s+(?:x|ili|do)\\s+)';
var RE=new RegExp('((?:'+N+S+')*'+N+')(\\s*)(mm|cm)(?![0-9A-Za-zČčĆćŽžŠšĐđ²³])','g');
function txt(s){
  return String(s).replace(RE,function(all,niz,raz,j){
    if(j===u)return all;
    var k=u==='cm'?0.1:10;
    return niz.replace(new RegExp(N,'g'),function(x){return String(Math.round(parseFloat(x.replace(',','.'))*k*100)/100).replace('.',',')})+raz+u;
  });
}
var AT=['aria-label','placeholder','title'];
function skip(el){return !el||/^(SCRIPT|STYLE|TEXTAREA)$/.test(el.nodeName)||!!(el.closest&&el.closest('[data-nounit]'))}
function text(n){if(skip(n.parentNode))return;var v=n.nodeValue,c=txt(v);if(c!==v)n.nodeValue=c}
function attr(el,a){if(el.closest&&el.closest('[data-nounit]'))return;var v=el.getAttribute(a);if(v==null)return;var c=txt(v);if(c!==v)el.setAttribute(a,c)}
function walk(root){
  if(root.nodeType===3){text(root);return}
  if(root.nodeType!==1)return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n,l=[];
  while((n=w.nextNode()))l.push(n);
  l.forEach(text);
  [root].concat([].slice.call(root.querySelectorAll('[aria-label],[placeholder],[title]'))).forEach(function(el){
    AT.forEach(function(a){if(el.hasAttribute(a))attr(el,a)})});
}
function buttons(){[].forEach.call(document.querySelectorAll('[data-jed]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-jed')===u?'true':'false')})}
function set(v){
  if(v!=='mm'&&v!=='cm'||v===u)return;
  u=v;try{localStorage.setItem(K,u)}catch(e){}
  buttons();
  [].forEach.call(document.querySelectorAll('select[data-field="unit"]'),function(s){s.value=u;s.dispatchEvent(new Event('change',{bubbles:true}))});
  walk(document.body);
}
window.ZSJed={get:function(){return u},set:set,txt:txt};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-jed]');if(b)set(b.getAttribute('data-jed'))});
function start(){
  buttons();walk(document.body);
  new MutationObserver(function(ms){ms.forEach(function(m){
    if(m.type==='characterData')text(m.target);
    else if(m.type==='attributes')attr(m.target,m.attributeName);
    else [].forEach.call(m.addedNodes,walk);
  })}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
