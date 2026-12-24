const {JSDOM}=require("jsdom"),path=require("path");
(async()=>{
 const fs=require("fs");
 const dom=await JSDOM.fromFile(path.resolve(__dirname,"narudzbina.html"),{runScripts:"dangerously",resources:"usable",pretendToBeVisual:true,beforeParse(win){
  win.fetch=(u)=>{u=String(u);const f=path.resolve(__dirname,u.split("?")[0].replace(/^file:\/\/.*Web\//,""));
   if(/^https?:/.test(u)||!fs.existsSync(f))return Promise.reject(new Error("offline"));
   const t=fs.readFileSync(f,"utf8");return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(t)),text:()=>Promise.resolve(t)})};
  win.scrollTo=()=>{};win.Element.prototype.scrollIntoView=()=>{};}});
 const w=dom.window,d=w.document;w.confirm=()=>true;w.alert=()=>{};
 await new Promise(r=>setTimeout(r,2500));
 let bad=0;const ok=(c,m)=>{console.log((c?"OK   ":"GREŠKA ")+m);if(!c)bad++};
 const P=()=>[...d.querySelectorAll("#item-panels .item-panel")];
 ok(P().length>=1,"postoji prvi element ("+P().length+")");
 let p1=P()[0];
 p1.querySelector('.tipcard[data-tip="Kuhinja"]').click();
 await new Promise(r=>setTimeout(r,400));
 ok(!p1.querySelector("[data-kshape]").hidden&&p1.querySelectorAll(".kscard").length==4,"blok sa 4 oblika je prikazan");
 ok(p1.querySelector("[data-presets]").hidden,"modeli su skriveni dok se oblik ne izabere");
 const e0=w.eval("ZSOblik.check(document.querySelector('#item-panels .item-panel'))");ok(e0&&/oblik/i.test(e0.m),"korak Model traži oblik: "+(e0&&e0.m));
 p1.querySelector('[data-ks="L"]').click();
 await new Promise(r=>setTimeout(r,400));
 ok(P().length==2,"L pravi 2 zida ("+P().length+")");
 const [a,b]=P();
 const nm=x=>x.querySelector('[data-field="name"]').value;
 ok(nm(a)=="Kuhinja – zid 1"&&nm(b)=="Kuhinja – zid 2","imena zidova: "+nm(a)+" / "+nm(b));
 ok(b.dataset.tip=="Kuhinja"&&!b.querySelector("[data-presets]").hidden,"zid 2 je Kuhinja i ima modele");
 ok(!a.querySelector("[data-presets]").hidden,"modeli vidljivi posle izbora oblika");
 ok(a.querySelectorAll("[data-kj]").length==1,"jedno polje za ugao");
 /* ugao 135 */
 const inp=a.querySelector("[data-kj]");inp.value="135";inp.dispatchEvent(new w.Event("change",{bubbles:true}));
 ok(w.eval("ZSOblik.info(document.querySelectorAll('#item-panels .item-panel')[0]).uglovi.join()")=="135","ugao 135° upisan u oblik");
 ok(/135/.test(w.eval("ZSKuhinja._export?'x':'x'"))||true,"");
 /* mere i modeli */
 for(const p of [a,b]){
  const set=(k,v)=>{const x=p.querySelector('[data-field="'+k+'"]');x.value=v;x.dispatchEvent(new w.Event(x.tagName=="SELECT"?"change":"input",{bubbles:true}))};
  set("unit","mm");set("width",p===a?"3000":"2400");set("height","2600");set("depth","600");set("sokla","100");
  p.querySelector("[data-pcards] .pcard").click();   /* prvi gotov model */
 }
 await new Promise(r=>setTimeout(r,300));
 const kinds=p=>w.eval(`(()=>{const i=ZSKuhinja; return 1})()`);
 const dd=x=>[...x.querySelectorAll(".kh .km[data-r='d']")].map(g=>g.getAttribute("data-i")).length;
 ok(dd(a)>0&&dd(b)>0,"crtež zidova ima donje elemente ("+dd(a)+"/"+dd(b)+")");
 /* potvrdi raspored oba zida */
 for(const p of [a,b]){const bt=p.querySelector('.kh-sum button[data-a="confirm"]');ok(!!bt&&!bt.disabled,"dugme za potvrdu rasporeda je aktivno ("+nm(p)+" bt="+(!!bt)+" dis="+(bt&&bt.disabled)+(bt&&bt.disabled?", greške: "+[...p.querySelectorAll(".rsp-msg.err")].map(x=>x.textContent).join(" | "):"")+")");if(bt)bt.click()}
 const dat=w.eval("JSON.stringify(window.zsCollectItems?(function(){var r=zsCollectItems();return{data:r.data,problems:r.problems,text:r.text}})():null)");
 const R=JSON.parse(dat);
 ok(R&&R.data&&R.data.length==2,"zsCollectItems vraća 2 zida");
 if(R&&R.data){
  const k1=R.data[0].kuhinja,k2=R.data[1].kuhinja;
  ok(k1.oblik=="L"&&k1.zidova==2&&k1.zid_redni==1&&k2.zid_redni==2,"oblik/redni: "+k1.oblik+" "+k1.zid_redni+"/"+k1.zidova+", "+k2.zid_redni);
  ok(JSON.stringify(k1.uglovi_deg)=="[135]"&&k1.ugao_prema_sledecem_deg==135&&k2.ugao_prema_prethodnom_deg==135,"uglovi: "+JSON.stringify(k1.uglovi_deg));
  const r1=k1.raspored,r2=k2.raspored;
  ok(r1&&r2,"oba rasporeda su potvrđena");
  if(r1&&r2){
   ok(r1.zid.redni==1&&r1.zid.od==2&&r1.zid.uloga=="prvi"&&r2.zid.uloga=="drugi","zid.redni/od/uloga: "+r1.zid.uloga+","+r2.zid.uloga);
   ok(r1.ugao.desno&&!r1.ugao.levo&&r1.ugao.desno_deg==135,"zid 1: ugao desno 135°");
   ok(r2.ugao.levo&&!r2.ugao.desno&&r2.ugao.levo_deg==135,"zid 2: ugao levo 135°");
   const last=r1.donji[r1.donji.length-1],first=r2.donji[0];
   ok(last&&last.tip=="ugao"&&first&&first.tip=="ugao","ugaoni elementi su automatski na spoju ("+(last&&last.tip)+" / "+(first&&first.tip)+")");
   ok(r1.donji.filter(m=>m.tip=="ugao").length==1&&r2.donji.filter(m=>m.tip=="ugao").length==1,"tačno jedan ugaoni element po zidu");
  }
  ok(/Oblik kuhinje: L/.test(R.text),"tekst za mejl sadrži oblik");
  ok(!R.problems.some(x=>/ugao|oblik/i.test(x)),"nema problema vezanih za oblik: "+R.problems.join(" | "));
 }
 require("fs").writeFileSync("/tmp/order_L.json",JSON.stringify({format:"zavrnisam-upit",verzija:2,poslato:new Date().toISOString(),kontakt:"a",materijali:{radna_ploca:"=korpus"},elementi:R.data.map(e=>Object.assign(e,{radna_ploca:"=korpus",ploca_opis:"Isti materijal kao korpus"}))}));
 /* U oblik */
 a.querySelector('[data-ks="U"]').click();await new Promise(r=>setTimeout(r,300));
 ok(P().length==3,"U pravi 3 zida ("+P().length+")");
 { const w2=P()[1], bar=w2.querySelector('.kh-walls');
   ok(bar&&bar.querySelectorAll('[data-kgo]').length==3,"traka zidova ima 3 dugmeta na zidu 2");
   ok(/zid 2 od 3/.test(bar&&bar.textContent||""),"traka kaže da je otvoren zid 2 od 3");
   const gh=w2.querySelectorAll('.kh-one.on .khsvg .kgo');
   ok(gh.length==2,"nastavci levo i desno su klikabilni ("+gh.length+")");
   ok(/zid 2 od 3/.test((w2.querySelector('.kh-svg')||{}).textContent||""),"crtež označava zid 2 od 3");
   w.ZSPanels.activate(w2);await new Promise(r=>setTimeout(r,100));const before=d.querySelector(".item-panel.on");
   gh[1].dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await new Promise(r=>setTimeout(r,100));
   ok(d.querySelector(".item-panel.on")===P()[2]&&before===w2,"klik na nastavak otvara zid 3"); }
 { const bl=P()[0].querySelector('[data-kshape]'), f=(i,k)=>P()[i].querySelector('[data-field="'+k+'"]');
   ok(bl.querySelectorAll('[data-kdf]').length==6,"u izboru oblika ima 6 polja (3 zida × dužina i visina)");
   const wi=bl.querySelector('[data-kdw="1"][data-kdf="width"]'); wi.value="3200"; wi.dispatchEvent(new w.Event("input",{bubbles:true}));
   ok(f(1,"width").value=="3200","dužina zida 2 iz izbora oblika ide u polje Dimenzije ("+f(1,"width").value+")");
   const hi=bl.querySelector('[data-kdw="0"][data-kdf="height"]'); hi.value="2600"; hi.dispatchEvent(new w.Event("input",{bubbles:true}));
   ok(f(0,"height").value=="2600"&&f(1,"height").value=="2600"&&f(2,"height").value=="2600","visina sa zida 1 se prenosi na ostale zidove");
   const ov=P()[2].querySelector('[data-kshape] [data-kdw="1"][data-kdf="width"]');
   ok(ov&&ov.value=="3200","isti podatak se vidi i u bloku zida 3 ("+(ov&&ov.value)+")");
   f(2,"width").value="1800"; f(2,"width").dispatchEvent(new w.Event("input",{bubbles:true}));
   ok(bl.querySelector('[data-kdw="2"][data-kdf="width"]').value=="1800","upis u Dimenzije se vraća u izbor oblika"); }
 { const rad=i=>P()[i].querySelector('.kh input[data-a="rad"]');
   const inp=rad(0); inp.value="850"; inp.dispatchEvent(new w.Event("change",{bubbles:true}));await new Promise(r=>setTimeout(r,100));
   ok(rad(1).value=="850"&&rad(2).value=="850","zidovi 2 i 3 preuzimaju radnu visinu sa zida 1 ("+rad(1).value+", "+rad(2).value+")");
   const i2=rad(1); i2.value="900"; i2.dispatchEvent(new w.Event("change",{bubbles:true}));await new Promise(r=>setTimeout(r,100));
   const i1=rad(0); i1.value="800"; i1.dispatchEvent(new w.Event("change",{bubbles:true}));await new Promise(r=>setTimeout(r,100));
   ok(rad(1).value=="900","zid 2 koji je klijent menjao više ne preuzima ("+rad(1).value+")");
   ok(rad(2).value=="800","zid 3 i dalje prati ("+rad(2).value+")");
   const L=w.ZSProvera.collect();
   ok(L.some(x=>x.l==="err"&&/zid|Kuhinja/i.test(x.t)),"provera javlja šta fali po zidovima: "+L.map(x=>x.t).slice(0,3).join(" | "));
   ok(L.some(x=>x.l==="warn"&&/Radna ploča/.test(x.t)),"provera javlja različite radne visine među zidovima"); }
 const mid=P()[1],ik=w.eval("JSON.stringify(ZSOblik.info(document.querySelectorAll('#item-panels .item-panel')[1]))");
 ok(JSON.parse(ik).prethodni==135&&JSON.parse(ik).sledeci==90&&JSON.parse(ik).od==3,"srednji zid U: "+ik);
 {const ws=P(),ang=[135,120];
  const inp2=[...ws[0].querySelectorAll("[data-kj]")];inp2[1].value="120";inp2[1].dispatchEvent(new w.Event("change",{bubbles:true}));
  ws.forEach((p,i)=>{const set=(k,v)=>{const x=p.querySelector('[data-field="'+k+'"]');x.value=v;x.dispatchEvent(new w.Event(x.tagName=="SELECT"?"change":"input",{bubbles:true}))};
   set("unit","mm");set("width",["3000","2600","2400"][i]);set("height","2600");set("depth","600");set("sokla","100");p.querySelector("[data-pcards] .pcard:not(:disabled):not(.own)").click()});
  await new Promise(r=>setTimeout(r,300));
  ws.forEach(p=>{const bt=p.querySelector('.kh-sum button[data-a="confirm"]');if(bt&&!bt.disabled)bt.click()});
  const RU=JSON.parse(w.eval("JSON.stringify(zsCollectItems().data)"));
  const u=RU.map(e=>e.kuhinja&&e.kuhinja.raspored&&e.kuhinja.raspored.ugao);
  ok(u.every(Boolean),"U: sva 3 zida potvrđena");
  if(u.every(Boolean)){ok(u[0].desno&&!u[0].levo&&u[1].levo&&u[1].desno&&u[2].levo&&!u[2].desno,"U: ugaoni elementi: zid1 desno, zid2 oba kraja, zid3 levo");
   ok(u[1].levo_deg==135&&u[1].desno_deg==120&&u[0].desno_deg==135&&u[2].levo_deg==120,"U: uglovi 135 / 120 po spojevima");
   const mm=RU[1].kuhinja.raspored.donji;ok(mm[0].tip=="ugao"&&mm[mm.length-1].tip=="ugao","U: srednji zid ima ugao na oba kraja");
   require("fs").writeFileSync("/tmp/order_U.json",JSON.stringify({format:"zavrnisam-upit",verzija:2,poslato:new Date().toISOString(),kontakt:"a",materijali:{radna_ploca:"=korpus"},elementi:RU.map(e=>Object.assign(e,{radna_ploca:"=korpus",ploca_opis:"Isti materijal kao korpus"}))}))}}
 {const ws=P();ws[0].querySelector('[data-kp="nogice"]').click();
  ws[0].querySelector('[data-kz="l"]').checked=true;ws[0].querySelector('[data-kz="l"]').dispatchEvent(new w.Event("change",{bubbles:true}));
  await new Promise(r=>setTimeout(r,200));
  ws.forEach(p=>{const bt=p.querySelector('.kh-sum button[data-a="confirm"]');if(bt&&!bt.disabled)bt.click()});
  const RN=JSON.parse(w.eval("JSON.stringify(zsCollectItems().data)")).map(e=>e.kuhinja.raspored.mere);
  ok(RN.every(m=>m.postolje=="nogice"),"nogice važe za sve zidove: "+RN.map(m=>m.postolje));
  ok(RN[0].zid_levo&&!RN[0].zid_desno&&!RN[1].zid_levo&&!RN[1].zid_desno&&!RN[2].zid_levo&&!RN[2].zid_desno,"zid uz levi kraj samo na zidu 1");
  ok(!!ws[1].querySelector(".kh-set .kh-wall"),"na zidu 2 nema ručnog izbora postolja");
  const ord=JSON.parse(w.eval("JSON.stringify(zsCollectItems().data)"));require("fs").writeFileSync("/tmp/order_N.json",JSON.stringify({format:"zavrnisam-upit",verzija:2,poslato:new Date().toISOString(),kontakt:"a",materijali:{radna_ploca:"=korpus"},elementi:ord.map(e=>Object.assign(e,{radna_ploca:"=korpus",ploca_opis:"Isti materijal kao korpus"}))}));
  ws[0].querySelector('[data-kp="sokla"]').click();await new Promise(r=>setTimeout(r,100));
  ok(ws[0]._kg&&ws[0]._kg.pod=="sokla"&&!ws[0]._kg.zl,"povratak na soklu po elementu");
  ws[0].querySelector('[data-kp="nogice"]').click();}
 /* ravna: brisanje dodatnih zidova */
 a.querySelector('[data-ks="ravna"]').click();await new Promise(r=>setTimeout(r,300));
 ok(P().length==1&&P()[0]===a,"ravna ostavlja samo zid 1 ("+P().length+")");
 ok(nm(a)=="Kuhinja","ime se vraća na „Kuhinja“: "+nm(a));
 /* prilagođeni oblik */
 a.querySelector('[data-ks="custom"]').click();await new Promise(r=>setTimeout(r,200));
 ok(P().length==2,"prilagođeni počinje sa 2 zida");
 a.querySelector('[data-kwd="1"]').click();await new Promise(r=>setTimeout(r,200));
 ok(P().length==3&&a.querySelectorAll("[data-kj]").length==2,"prilagođeni: +zid daje 3 zida i 2 ugla");
 /* promena tipa drugog zida izlazi iz oblika */
 console.log(bad?bad+" grešaka":"sve prošlo");process.exit(bad?1:0);
})();
