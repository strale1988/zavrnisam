/* Provera pravila „smisao“ (js/smisao.js): ispravni primeri (uključujući prave narudžbine) prolaze, nemoguće se odbijaju.  node test-smisao.js */
const S=require("./js/smisao.js");let bad=0;
const ok=(n,c,i)=>{console.log((c?"OK   ":"GREŠKA ")+n+(c?"":" "+JSON.stringify(i)));if(!c)bad++};
const el=(tip,w,h,d,j,x)=>Object.assign({tip,dimenzije:{sirina:w,visina:h,dubina:d,jedinica:j||"cm"}},x||{});
/* prave narudžbine iz baze */
[el("Komoda / cipelarnik",50,50,40,"cm",{visina_sokle_mm:100,broj_polja:1,broj_fioka:2}),
 el("Plakar",240,245,60,"cm",{visina_sokle_mm:100,broj_polja:3,broj_vrata:4,broj_polica:9}),
 el("Kuhinja",380,260,60,"cm",{visina_sokle_mm:100,broj_polja:5,broj_fioka:3,broj_vrata:8}),
 el("Komoda / cipelarnik",145,133,35,"cm",{visina_sokle_mm:20,broj_fioka:5}),
 el("Komoda / cipelarnik",60,90,36,"cm",{visina_sokle_mm:30,broj_polja:1,broj_fioka:4}),
 el("Police",1500,1100,200,"mm",{broj_polja:1}),el("Police",30,220,25,"cm"),
 el("Plakar",815,2600,500,"mm",{visina_sokle_mm:50}),el("Regal / biblioteka",80,35,25,"cm"),
 el("TV komoda / polica",150,40,35,"cm"),el("Garderober / hodnik",140,210,50,"cm"),
 el("Plakar",270,240,60,"cm",{visina_sokle_mm:100,broj_polja:3,broj_fioka:3,broj_vrata:6,broj_polica:7}),
 el("Komoda / cipelarnik",80,110,35,"cm",{visina_sokle_mm:100,broj_polja:1,broj_fioka:5})
].forEach((e,i)=>{const r=S.proveri(e);ok("prava narudžbina "+(i+1)+" prolazi bez grešaka",r.err.length==0,r)});
const err=(n,e,re)=>{const r=S.proveri(e);ok(n,r.err.length>0&&(!re||re.test(r.err.join("|"))),r)};
const warn=(n,e)=>{const r=S.proveri(e);ok(n,r.err.length==0&&r.warn.length>0,r)};
err("plakar širine 90 mm (zabuna mm/cm)",el("Plakar",90,240,60,"mm"),/Širina/);
err("plakar 240 x 245 x 6 cm (dubina 6)",el("Plakar",240,245,6,"cm"),/Dubina/);
err("plakar visok 24 m",el("Plakar",240,2450,60,"cm"),/Visina/);
err("stolić visok 2 m",el("Radni sto",120,200,60,"cm"),/Visina/);
err("bez tipa",{dimenzije:{sirina:1,visina:1,dubina:1,jedinica:"cm"}});
err("sokla viša od elementa",el("Komoda / cipelarnik",80,50,40,"cm",{visina_sokle_mm:600}),/Sokla/);
err("10 polja na 90 cm",el("Plakar",90,240,60,"cm",{broj_polja:10}),/polja/);
err("12 vrata na 90 cm",el("Plakar",90,240,60,"cm",{broj_vrata:12}),/preuska/);
err("jedno krilo od 150 cm",el("Plakar",150,240,60,"cm",{broj_vrata:1}),/preširoka/);
err("20 fioka u 50 cm",el("Komoda / cipelarnik",80,50,40,"cm",{broj_fioka:20,broj_polja:1}),/fioka/);
warn("vrata na šarke 80 cm",el("Plakar",80,240,60,"cm",{broj_vrata:1}));
warn("fioke od 10 cm",el("Komoda / cipelarnik",80,55,40,"cm",{broj_fioka:5,broj_polja:1}));
warn("šipka u niskom elementu",el("Plakar",100,70,60,"cm",{broj_sipki:1}));
warn("plitak plakar sa šipkom",el("Plakar",100,240,35,"cm",{broj_sipki:1}));
ok("kuhinja: brojevi se ne proveravaju po širini",S.proveri(el("Kuhinja",800,260,60,"cm",{broj_vrata:40,broj_polja:30})).err.length==0);
ok("lebdeće police: nema pravila za brojeve",S.proveri(el("Police",150,5,20,"cm",{lebdeca:{broj:3},broj_polja:50})).err.length==0);
/* gotovi modeli sajta (tačka 23): visoka TV komoda, zidni panel, vrata samo na srednjem polju */
ok("visoki TV regal 180 cm prolazi",S.proveri(el("TV komoda / polica",500,1800,350,"mm")).err.length==0);
ok("zidni panel 800×200×150 prolazi",S.proveri(el("Garderober / hodnik",800,200,150,"mm")).err.length==0);
const rsp=(od,d,krila)=>({raspored:{polja:[{sirina_mm:476},{sirina_mm:476},{sirina_mm:476}],vrata:[{od,do:d,vrsta:"sarke",krila}]},broj_vrata:krila});
ok("jedno krilo preko srednjeg polja u komadu od 150 cm prolazi",S.proveri(el("Regal / biblioteka",1500,1800,350,"mm",rsp(1,1,1))).err.length==0);
err("jedno krilo preko sva tri polja se odbija",el("Regal / biblioteka",1500,1800,350,"mm",rsp(0,2,1)),/preširoka/);
console.log(bad?"\n"+bad+" GREŠAKA":"\nsve prošlo");process.exit(bad?1:0)
