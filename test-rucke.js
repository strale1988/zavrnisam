/* Vrsta ručke u crtežu kuhinje: izbor profila, crtanje celom dužinom, "isto za sve donje", izvoz (rucka_tip / rucka_boja), pregled narudžbine.
   Traži jsdom:  npm i jsdom   →   node test-rucke.js */
const {JSDOM}=require("jsdom"),path=require("path"),fs=require("fs");
(async()=>{
 const dom=await JSDOM.fromFile(path.resolve(__dirname,"narudzbina.html"),{runScripts:"dangerously",resources:"usable",pretendToBeVisual:true,beforeParse(win){
  win.fetch=(u)=>{u=String(u);const f=path.resolve(__dirname,u.split("?")[0].replace(/^file:\/\/.*Web\//,""));
   if(/^https?:/.test(u)||!fs.existsSync(f))return Promise.reject(new Error("offline"));
   const t=fs.readFileSync(f,"utf8");return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(t)),text:()=>Promise.resolve(t)})};
  win.scrollTo=()=>{};win.Element.prototype.scrollIntoView=()=>{};}});
 const w=dom.window,d=w.document;w.confirm=()=>true;w.alert=()=>{};
 await new Promise(r=>setTimeout(r,2500));
 let bad=0;const ok=(c,m)=>{console.log((c?"OK   ":"GREŠKA ")+m);if(!c)bad++};const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true}));
 ok(typeof w.ZSRucke=="object","katalog ručki je učitan na stranici narudžbine");
 const p=d.querySelector("#item-panels .item-panel");p.querySelector('.tipcard[data-tip="Kuhinja"]').click();await wait(300);
 const set=(k,v)=>{const x=p.querySelector('[data-field="'+k+'"]');x.value=v;x.dispatchEvent(new w.Event(x.tagName=="SELECT"?"change":"input",{bubbles:true}))};
 set("unit","mm");set("width","3000");set("height","2600");set("depth","600");set("sokla","100");
 p.querySelector("[data-pcards] .pcard").click();await wait(400);
 const svg=()=>p.querySelector(".kh-svg svg");
 ok(svg().querySelectorAll(".khprof").length==0,"na početku nema profila na crtežu (šipke)");
 const kms=[...p.querySelectorAll(".kh .km[data-r='d']")];click(kms[0]);await wait(150);
 const radios=()=>[...p.querySelectorAll('.kh input[data-o="rucka_tip"]')];
 ok(radios().length==6,"element nudi 6 vrsta ručke: "+radios().length);
 const pick=v=>{const r=radios().find(x=>x.value==v);r.checked=true;r.dispatchEvent(new w.Event("change",{bubbles:true}))};
 pick("prof-g");await wait(200);
 ok(svg().querySelectorAll(".khprof").length>=1,"G profil se crta celom dužinom fronta ("+svg().querySelectorAll(".khprof").length+")");
 const bw=[...svg().querySelectorAll(".khprof")].map(r=>+r.getAttribute("width"));ok(bw.some(x=>x>200),"profil je širok kao front, ne kratka crtica ("+bw.join("/")+")");
 const hb=p.querySelector('.kh select[data-o="rucka_boja"]');hb.value="crna";hb.dispatchEvent(new w.Event("change",{bubbles:true}));await wait(150);
 ok(/#25272b/.test(svg().innerHTML),"boja profila se vidi na crtežu");
 const all=p.querySelector('.kh button[data-a="hdall"][data-v="d"]');ok(!!all,"postoji dugme „svi donji elementi“");click(all);await wait(200);
 click(p.querySelector('.kh-sum button[data-a="confirm"]'));await wait(150);
 const R=JSON.parse(w.eval("JSON.stringify((function(){var r=zsCollectItems();return{data:r.data,problems:r.problems}})())"));
 const dn=R.data[0].kuhinja.raspored.donji.filter(m=>m.opcije&&m.opcije.rucke===true);
 ok(dn.length>0&&dn.every(m=>m.opcije.rucka_tip=="prof-g"&&m.opcije.rucka_boja=="crna"),"izvoz: svi donji elementi sa ručkama imaju rucka_tip prof-g / crna ("+dn.length+")");
 const gn=R.data[0].kuhinja.raspored.gornji.filter(m=>m.opcije&&m.opcije.rucke===true);
 ok(gn.every(m=>!m.opcije.rucka_tip),"gornji elementi nisu promenjeni ("+gn.length+")");
 ok(w.zsHandleList(R.data[0]).some(x=>/G profil/.test(x)),"pregled narudžbine navodi G profil: "+w.zsHandleList(R.data[0]).join(", "));
 /* bez ručica: nema vrste u izvozu */
 click(kms[0]);await wait(100);const sel=p.querySelector('.kh select[data-o="rucke"]');
 if(sel){sel.value="ne";sel.dispatchEvent(new w.Event("change",{bubbles:true}));await wait(150);
  const R2=JSON.parse(w.eval("JSON.stringify(zsCollectItems().data)"));const f=R2[0].kuhinja.raspored.donji[0];
  ok(f.opcije.rucke===false&&!("rucka_tip" in f.opcije),"element bez ručica (push) ne nosi vrstu ručke u izvozu")}
 console.log(bad?("GREŠAKA: "+bad):"sve prošlo");process.exit(bad?1:0);
})();
