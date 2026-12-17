/* ===== Koraci: 1 elementi (sa detaljima i cenom), 2 podaci i naručivanje ===== */
(function(){
  var f=document.getElementById('f'),bar=document.getElementById('steps'),contact=document.querySelector('.contact'),
      steps=Array.prototype.slice.call(f.querySelectorAll('.step')),lis=Array.prototype.slice.call(bar.querySelectorAll('li')),cur=1;
  if(!steps.length)return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function show(n,quiet){
    cur=n;
    steps.forEach(function(x){x.classList.toggle('on',+x.dataset.step===n)});
    lis.forEach(function(li,i){li.classList.toggle('on',i+1===n);li.classList.toggle('done',i+1<n);var b=li.querySelector('button');if(i+1===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
    if(!quiet)try{bar.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}
  function check(st){
    var r=window.zsValidateStep(st);if(!r)return true;
    show(st);
    var se=steps[st-1].querySelector('.step-err');if(se)se.textContent=r.msg||window.zsFieldsMsg(r.count);
    r.first();return false}
  function go(n,skip){
    n=Math.max(1,Math.min(2,n));
    if(!skip&&n>cur){for(var s=cur;s<n;s++)if(!check(s))return}
    show(n)}
  window.zsGoStep=go;window.zsStep=function(){return cur};window.zsNext=function(){go(cur+1)};
  f.addEventListener('click',function(e){
    var b=e.target.closest('[data-go]');if(!b)return;
    e.preventDefault();go(+b.getAttribute('data-go'))});
  if(contact)contact.classList.add('wide-step');
  show(1,true);
})();
