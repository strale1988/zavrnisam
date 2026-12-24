/* Provera ugaonog (L) elementa u crtežu kuhinje: zaklonjen deo uz ugao, vidljiv front, izbor vrata, deljenje izbora sa susednim zidom, izvoz.
   Traži jsdom:  npm i jsdom   →   node test-ugao-vrata.js */
const {JSDOM}=require("jsdom"),path=require("path"),fs=require("fs");
(async()=>{
 const dom=await JSDOM.fromFile(path.resolve(__dirname,"narudzbina.html"),{runScripts:"dangerously",resources:"usable",pretendToBeVisual:true,beforeParse(win){
  win.fetch=(u)=>{u=String(u);const f=path.resolve(__dirname,u.split("?")[0].replace(/^file:\/\/.*Web\//,""));
   if(/^https?:/.test(u)||!fs.existsSync(f))return Promise.reject(new Error("offline"));
   const t=fs.readFileSync(f,"utf8");return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(t)),text:()=>Promise.resolve(t)})};
  win.scrollTo=()=>{};win.Element.prototype.scrollIntoView=()=>{};}});
 const w=dom.window,d=w.document;w.confirm=()=>true;w.alert=()=>{};
 await new Promise(r=>setTimeout(r,2500));
 let bad=0;const ok=(c,m)=>{console.log((c?"OK   ":"GREŠKA ")+m);if(!c)bad++};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const P=()=>[...d.querySelectorAll("#item-panels .item-panel")];
 const p1=P()[0];p1.querySelector('.tipcard[data-tip="Kuhinja"]').click();await wait(300);
 p1.querySelector('[data-ks="L"]').click();await wait(400);
 const [a,b]=P();
 for(const p of [a,b]){
  const set=(k,v)=>{const x=p.querySelector('[data-field="'+k+'"]');x.value=v;x.dispatchEvent(new w.Event(x.tagName=="SELECT"?"change":"input",{bubbles:true}))};
  set("unit","mm");set("width",p===a?"3000":"2400");set("height","2600");set("depth","600");set("sokla","100");
  p.querySelector("[data-pcards] .pcard").click();
 }
 await wait(300);
 const svgOf=p=>p.querySelector(".kh-one.on svg")||p.querySelector(".kh-svg svg");
 const cnt=(p,sel)=>svgOf(p).querySelectorAll(sel).length;
 ok(cnt(a,".kcov")>=1&&cnt(b,".kcov")>=1,"oba zida crtaju zaklonjen deo uz ugao (kcov: "+cnt(a,".kcov")+"/"+cnt(b,".kcov")+")");
 const rects=(p,cls)=>[...svgOf(p).querySelectorAll("rect."+cls)].map(r=>({x:+r.getAttribute("x"),w:+r.getAttribute("width")}));
 /* donji ugaoni 900 mm: zaklonjeno 600 (dubina), vidljivo 300 */
 const cvs=rects(a,"kcov").map(r=>Math.round(r.w));ok(cvs.includes(600)&&cvs.includes(320),"zaklonjeno: donji 600 (dubina korpusa), gornji 320 (dubina gornjih) – "+cvs.join("/"));
 ok(/front 30/.test(svgOf(a).textContent),"na crtežu piše vidljivi front 30 (cm)");
 const hdr=x=>[...x.querySelectorAll(".kh-opts, .kh-strip")].map(n=>n.textContent).join(" ");
 /* izaberi ugaoni element zida 1 i promeni vrata */
 const kms=[...a.querySelectorAll(".kh-one.on .km[data-r='d']")];const last=kms[kms.length-1];last.dispatchEvent(new w.MouseEvent("click",{bubbles:true}));await wait(150);
 const btn=v=>a.querySelector('.kh button[data-a="ugv"][data-v="'+v+'"]');
 ok(!!btn("ovde")&&!!btn("drugi")&&!!btn("oba")&&!!btn("kosa")&&!!btn("auto"),"panel ugla nudi 5 izbora vrata");
 ok(a.querySelectorAll(".kh .kh-ug svg").length==5,"svaki izbor ima mali tlocrt");
 btn("drugi").dispatchEvent(new w.MouseEvent("click",{bubbles:true}));await wait(150);
 ok(btn("drugi").classList.contains("on"),"izabrano: vrata samo na drugom zidu");
 ok(/slepi front/.test(svgOf(a).textContent),"zid 1 crta slepi front kad su vrata na drugom zidu");
 ok(!/slepi front/.test(svgOf(b).textContent),"zid 2 (susedni) ima vrata na vidljivom frontu");
 /* potvrda i izvoz */
 for(const p of [a,b]){const bt=p.querySelector('.kh-sum button[data-a="confirm"]');ok(!!bt&&!bt.disabled,"potvrda aktivna");if(bt&&!bt.disabled)bt.click();await wait(100)}
 const R=JSON.parse(w.eval("JSON.stringify((function(){var r=zsCollectItems();return{data:r.data,problems:r.problems}})())"));
 const cor=r=>r.donji.filter(m=>m.tip=="ugao")[0];
 const r1=R.data[0].kuhinja.raspored,r2=R.data[1].kuhinja.raspored;
 ok(r1&&r2&&cor(r1).opcije.ugao_vrata=="drugi"&&cor(r2).opcije.ugao_vrata=="ovde","izvoz: zid 1 'drugi', zid 2 'ovde' (zrcalno): "+(r1&&cor(r1).opcije.ugao_vrata)+" / "+(r2&&cor(r2).opcije.ugao_vrata));
 /* uvoz u Studio: isti izbor mora da stigne kao slepi krak A */
 ok(!R.problems.some(x=>/ugao/i.test(x)),"nema problema vezanih za ugao: "+R.problems.join(" | "));
 fs.writeFileSync("/tmp/order_L_vrata.json",JSON.stringify({format:"zavrnisam-upit",verzija:2,poslato:new Date().toISOString(),kontakt:"a",materijali:{radna_ploca:"=korpus"},elementi:R.data}));
 /* preuzak ugaoni element: front < 100 mm = greška */
 const kms2=[...a.querySelectorAll(".kh-one.on .km[data-r='d']")];kms2[kms2.length-1].dispatchEvent(new w.MouseEvent("click",{bubbles:true}));await wait(100);
 const wi=a.querySelector('.kh-opts input[type="number"]');
 if(wi){wi.value="65";wi.dispatchEvent(new w.Event("change",{bubbles:true}));await wait(150);
  ok(/preuzak/.test(a.querySelector(".kh").textContent),"ugaoni od 65 cm (dubina 60) javlja da je preuzak")}
 else ok(false,"nema polja za širinu ugaonog elementa");
 console.log(bad?("GREŠAKA: "+bad):"sve prošlo");process.exit(bad?1:0);
})();
