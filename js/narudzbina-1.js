/* Svaki element ima svoj kompletan upit i zaseban tab. */
(function(){
 var tabs=document.getElementById('item-tabs'),panels=document.getElementById('item-panels'),add=document.getElementById('add-item');
 if(!tabs||!panels||!add)return;
 var count=0;
 /* activate(n,el) otvara element u čarobnjaku (na fazi u kojoj je polje el, ili na dimenzijama kad se menja potvrđen element) */
 function activate(n,el){var p=panels.querySelector('.item-panel[data-item="'+n+'"]');if(!p)return;
   tabs.querySelectorAll('button.tab').forEach(function(b){var a=+b.dataset.item===n;b.classList.toggle('on',a);b.setAttribute('aria-selected',a?'true':'false')});
   panels.querySelectorAll('.item-panel').forEach(function(x){x.classList.toggle('on',x===p)});
   setMode('edit');var ph=0;if(el&&el.closest){var a=el.closest('[data-ph]');if(a)ph=+a.dataset.ph}
   if(!ph)ph=p.dataset.conf==='1'&&!(el&&el.closest&&el.closest('.pw-nav'))?3:(+p.dataset.phase||1);
   setPhase(p,ph,true)}
 var MAX=10,cntEl=document.getElementById('item-count'),limEl=document.getElementById('item-limit');
 function sync(){var k=panels.querySelectorAll('.item-panel').length;if(cntEl)cntEl.textContent=k+'/'+MAX;add.disabled=k>=MAX;if(limEl)limEl.textContent=k>=MAX?'Dostigli ste najviše od 10 elemenata po narudžbini. Za više pošaljite drugu narudžbinu.':'Želite li da dodate još jedan element?';panels.querySelectorAll('.item-panel').forEach(function(p,i){var c=p.querySelector('.ih-cnt');if(c)c.textContent=(i+1)+'/'+k});panels.querySelectorAll('[data-remove]').forEach(function(b){b.disabled=k<=1;b.title=k<=1?'Narudžbina mora da ima bar jedan element':''})}

 var TIPS=[{v:'Plakar',t:'Plakar',ime:'Plakar',s:'Šarke ili klizna vrata'},{v:'Komoda / cipelarnik',t:'Komoda ili ormarić',ime:'Komoda',s:'Fioke, vrata, cipelarnik'},{v:'TV komoda / polica',t:'TV komoda',ime:'TV komoda',s:'Niska i viseća TV komoda'},{v:'Regal / biblioteka',t:'Regal, biblioteka',ime:'Regal',s:'Regali i biblioteke, stoje na podu'},{v:'Police',t:'Police',ime:'Polica',s:'Zidne, viseće i otvorene police'},{v:'Radni sto',t:'Sto',ime:'Sto',s:'Radni, pisaći, trpezarijski'},{v:'Ormarić za kupatilo',t:'Kupatilo',ime:'Ormarić za kupatilo',s:'Viseći, donji, kolona'},{v:'Vitrina / servant',t:'Vitrina, servant',ime:'Vitrina',s:'Staklena vrata, fioke'},{v:'Garderober / hodnik',t:'Hodnik, garderober',ime:'Garderober',s:'Šipka, police, vrata'},{v:'Kuhinja',t:'Kuhinja',ime:'Kuhinja',s:'Jedan zid, donji i gornji elementi'}];
 /* gotovi modeli: mere u mm (kao u Studiju), raspored odozgo nanize: [vrsta, broj, visina mm]; d = vrata po poljima */
 var NG='Na nogicama',SK='Na podu, sa soklom',VS='Viseći na zid';
 var PRE={
  'Plakar':[
   {n:'Plakar sa 2 vrata',s:'šipka i police',w:900,h:2100,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',5]]],d:[{od:0,'do':1,m:2}]}},
   {n:'Plakar sa 4 vrata',s:'dva polja, šipka i police',w:1600,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',5]]],d:[{od:0,m:2},{od:1,m:2}]}},
   {n:'Plakar sa kliznim vratima (2 krila)',s:'šipka i police',w:1600,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',4]]],kl:2}},
   {n:'Plakar sa kliznim vratima (3 krila)',s:'šipka i police',w:2400,h:2400,d:650,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',5]],[['sipka'],['police',2,500]]],kl:3}},
   {n:'Plakar sa 3 vrata',s:'tri polja, šipka i police',w:1350,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',5]],[['sipka'],['police',2,600]]],d:[{od:0,m:1},{od:1,m:1},{od:2,m:1}]}},
   {n:'Plakar sa 6 vrata',s:'tri polja sa dvokrilnim vratima',w:2400,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',5]],[['sipka'],['police',2,600]]],d:[{od:0,m:2},{od:1,m:2},{od:2,m:2}]}},
   {n:'Plakar sa fiokama',s:'šipka sa vratima i fioke',w:1200,h:2200,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',3],['fioke',3,500]]],d:[{od:0,m:1}]}},
   {n:'Niski plakar',s:'šipka i police, do 1,8 m',w:800,h:1800,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]]],d:[{od:0,m:2}]}},
   {n:'Plakar sa ogledalom',s:'šipka, police i ogledalo na vratima',w:800,h:2200,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]]],d:[{od:0,m:2,v:'ogledalo'}]}},
   {n:'Američki plakar, 4 klizna krila',s:'do plafona, šipka i police',w:3200,h:2600,d:650,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',5]],[['sipka'],['police',2,500]],[['police',5]]],kl:4}},
   {n:'Uski plakar sa kliznim vratima',s:'2 krila, šipka i police',w:1200,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',5]]],kl:2}},
   {n:'Plakar u nišu sa kliznim vratima',s:'ugradni, 2 krila',w:1800,h:2400,d:600,pos:'Ugradni u nišu',l:{f:[[['sipka'],['police',2,500]],[['police',5]],[['sipka'],['police',2,500]]],kl:2}},
   {n:'Dečiji plakar',s:'šipka, police, do 1,8 m',w:1000,h:1800,d:550,pos:SK,sk:80,l:{f:[[['sipka'],['police',2,400]],[['police',4]]],d:[{od:0,m:1},{od:1,m:1}]}},
   {n:'Visoki ormar za jakne',s:'šipka, jedna vrata',w:600,h:2200,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',1,300]]],d:[{od:0,m:1}]}},
   {n:'Plakar sa 5 vrata',s:'tri polja, šipka i police',w:1800,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',5]],[['sipka'],['police',2,600]]],d:[{od:0,m:2},{od:1,m:1},{od:2,m:2}]}},
   {n:'Plakar sa kliznim vratima (2 krila), široki',s:'šipka i police',w:1800,h:2400,d:600,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',5]],[['sipka'],['police',2,500]]],kl:2}},
   {n:'Plakar sa dve šipke',s:'kraće stvari, dve šipke jedna iznad druge',w:800,h:2200,d:580,pos:SK,sk:100,l:{f:[[['sipka'],['sipka'],['police',2,400]]],d:[{od:0,m:2}]}},
   {n:'Plakar za veš i čaršave',s:'police i vrata',w:800,h:2200,d:550,pos:SK,sk:100,l:{f:[[['police',6]]],d:[{od:0,m:2}]}},
   {n:'Ugradni plakar u nišu, šarke',s:'3 vrata u niši',w:1500,h:2400,d:600,pos:'Ugradni u nišu',l:{f:[[['sipka'],['police',2,600]],[['police',5]],[['police',5]]],d:[{od:0,m:1},{od:1,m:1},{od:2,m:1}]}}],
  'Komoda / cipelarnik':[
   {n:'Komoda sa 4 fioke',s:'4 fioke',w:1000,h:800,d:450,pos:NG,sk:150,l:{f:[[['fioke',4]]]}},
   {n:'Komoda sa fiokama i vratima',s:'fioke u sredini, vrata sa strane',w:1400,h:800,d:450,pos:NG,sk:150,l:{f:[[['police',1]],[['fioke',4]],[['police',1]]],d:[{od:0,m:1},{od:2,m:1}]}},
   {n:'Cipelarnik',s:'police i dupla vrata',w:800,h:1100,d:350,pos:SK,sk:100,l:{f:[[['police',4]]],d:[{od:0,m:2}]}},
   {n:'Noćni ormarić',s:'2 fioke i polica',w:450,h:500,d:400,pos:NG,sk:150,l:{f:[[['fioke',2,260],['police',1]]]}},
   {n:'Viseća komoda',s:'2 fioke, kači se na zid',w:1200,h:400,d:400,pos:VS,l:{f:[[['fioke',2]],[['fioke',2]]]}},
   {n:'Komoda sa 3 fioke',s:'3 fioke',w:900,h:850,d:450,pos:NG,sk:150,l:{f:[[['fioke',3]]]}},
   {n:'Komoda sa 6 fioka',s:'dva polja sa po 3 fioke',w:1400,h:900,d:450,pos:NG,sk:150,l:{f:[[['fioke',3]],[['fioke',3]]]}},
   {n:'Komoda sa vratima',s:'dva polja sa vratima',w:1200,h:800,d:400,pos:NG,sk:150,l:{f:[[['police',1]],[['police',1]]],d:[{od:0,m:1},{od:1,m:1}]}},
   {n:'Visoka komoda (šifonjer)',s:'5 fioka',w:700,h:1300,d:420,pos:NG,sk:150,l:{f:[[['fioke',5]]]}},
   {n:'Uski cipelarnik',s:'police i jedna vrata',w:600,h:1200,d:250,pos:SK,sk:100,l:{f:[[['police',4]]],d:[{od:0,m:1}]}},
   {n:'Noćni ormarić sa fiokom',s:'fioka i polica',w:450,h:450,d:380,pos:NG,sk:150,l:{f:[[['fioke',1,160],['police',1]]]}},
   {n:'Viseći noćni ormarić',s:'fioka, kači se na zid',w:400,h:200,d:350,pos:VS,l:{f:[[['fioke',1]]]}},
   {n:'Komoda za spavaću sobu',s:'tri polja, fioke',w:1600,h:850,d:480,pos:NG,sk:150,l:{f:[[['fioke',4]],[['fioke',4]],[['fioke',4]]]}},
   {n:'Niska komoda za hodnik',s:'police i fioke',w:1000,h:900,d:350,pos:NG,sk:150,l:{f:[[['police',1]],[['fioke',3]]],d:[{od:0,m:1}]}},
   {n:'Klupa za cipele',s:'otvorene police ispod sedišta',w:1000,h:500,d:350,pos:SK,sk:50,l:{f:[[['police',1]],[['police',1]]]}},
   {n:'Komoda sa 5 fioka',s:'5 fioka',w:900,h:1000,d:450,pos:NG,sk:150,l:{f:[[['fioke',5]]]}},
   {n:'Komoda sa 2 fioke i vratima',s:'fioke gore, vrata dole',w:800,h:900,d:450,pos:NG,sk:150,l:{f:[[['fioke',2,300],['police',1]]],d:[{od:0,m:2}]}},
   {n:'Dugačka niska komoda',s:'4 polja, fioke i vrata',w:2000,h:700,d:450,pos:NG,sk:150,l:{f:[[['police',1]],[['fioke',2]],[['fioke',2]],[['police',1]]],d:[{od:0,m:1},{od:3,m:1}]}},
   {n:'Cipelarnik sa 2 vrata',s:'4 police i dvokrilna vrata',w:800,h:1000,d:300,pos:SK,sk:100,l:{f:[[['police',4]]],d:[{od:0,m:2}]}},
   {n:'Viseći cipelarnik',s:'police i vrata, kači se na zid',w:800,h:450,d:250,pos:VS,l:{f:[[['police',1]]],d:[{od:0,m:2}]}},
   {n:'Ormarić sa fiokama za šminku',s:'3 male fioke',w:600,h:500,d:350,pos:NG,sk:100,l:{f:[[['fioke',3]]]}}],
  'TV komoda / polica':[
   {n:'TV komoda sa fiokama',s:'vrata, otvoreno, fioke',w:1800,h:500,d:400,pos:NG,sk:100,l:{f:[[['police',1]],[['prazno']],[['fioke',2]]],d:[{od:0,m:2}]}},
   {n:'TV komoda sa vratima',s:'dva polja sa vratima',w:1400,h:500,d:400,pos:NG,sk:100,l:{f:[[['police',1]],[['police',1]]],d:[{od:0,m:2},{od:1,m:2}]}},
   {n:'Viseća TV polica',s:'otvorena, kači se na zid',w:1600,h:350,d:350,pos:VS,l:{f:[[['prazno']],[['prazno']]]}},
   {n:'TV komoda sa 2 fioke',s:'otvoreno i 2 fioke',w:1500,h:450,d:400,pos:NG,sk:100,l:{f:[[['prazno']],[['fioke',2]]]}},
   {n:'Niska TV komoda, otvorena',s:'police bez vrata',w:1800,h:400,d:400,pos:NG,sk:100,l:{f:[[['police',1]],[['police',1]],[['police',1]]]}},
   {n:'Viseća TV komoda sa vratima',s:'vrata, kači se na zid',w:1600,h:450,d:350,pos:VS,l:{f:[[['police',1]],[['police',1]]],d:[{od:0,m:2},{od:1,m:2}]}},
   {n:'TV komoda 2 m',s:'tri polja, vrata i fioke',w:2000,h:500,d:400,pos:NG,sk:100,l:{f:[[['police',1]],[['fioke',2]],[['police',1]]],d:[{od:0,m:2},{od:2,m:2}]}},
   {n:'TV komoda sa 3 fioke',s:'3 fioke',w:1000,h:450,d:400,pos:NG,sk:100,l:{f:[[['fioke',3]]]}},
   {n:'Visoka TV komoda sa policama',s:'otvorene police',w:1200,h:1600,d:400,pos:SK,sk:80,l:{f:[[['police',2,300],['police',2]],[['police',2,300],['police',2]]],d:[]}},
   {n:'TV komoda, 4 fioke',s:'otvoreno u sredini i 4 fioke',w:1800,h:450,d:400,pos:NG,sk:100,l:{f:[[['fioke',2]],[['prazno']],[['fioke',2]]]}},
   {n:'TV komoda sa vratima i otvorenim poljem',s:'vrata sa strane, otvoreno u sredini',w:1700,h:500,d:400,pos:NG,sk:100,l:{f:[[['police',1]],[['prazno']],[['police',1]]],d:[{od:0,m:2},{od:2,m:2}]}},
   {n:'Visoki regal uz TV',s:'police sa strane',w:500,h:1800,d:350,pos:SK,sk:50,l:{f:[[['police',6]]]}}],
  'Regal / biblioteka':[
   {n:'Regal sa 5 polica',g:'Regali i biblioteke',s:'otvorene police',w:800,h:1800,d:300,pos:SK,sk:50,l:{f:[[['police',5]]]}},
   {n:'Biblioteka sa 2 polja',g:'Regali i biblioteke',s:'otvorene police',w:1600,h:2000,d:300,pos:SK,sk:50,l:{f:[[['police',5]],[['police',5]]]}},
   {n:'Niski regal',g:'Regali i biblioteke',s:'2 polja, po 2 police',w:1200,h:800,d:350,pos:SK,sk:50,l:{f:[[['police',2]],[['police',2]]]}},
   {n:'Uski visoki regal',g:'Regali i biblioteke',s:'6 polica',w:400,h:2000,d:300,pos:SK,sk:50,l:{f:[[['police',6]]]}},
   {n:'Regal sa 3 polja',g:'Regali i biblioteke',s:'otvorene police',w:2400,h:2000,d:300,pos:SK,sk:50,l:{f:[[['police',5]],[['police',5]],[['police',5]]]}},
   {n:'Biblioteka do plafona',g:'Regali i biblioteke',s:'tri polja, otvorene police',w:1500,h:2600,d:300,pos:SK,sk:50,l:{f:[[['police',7]],[['police',7]],[['police',7]]]}},
   {n:'Regal pregrada',g:'Regali i biblioteke',s:'otvoren sa obe strane',w:1000,h:1800,d:350,pos:SK,sk:50,l:{f:[[['police',4]],[['police',4]]]}},
   {n:'Regal za obuću',g:'Regali i biblioteke',s:'otvorene police',w:800,h:600,d:300,pos:SK,sk:50,l:{f:[[['police',2]]]}},
   {n:'Niski regal za knjige',g:'Regali i biblioteke',s:'3 polja',w:1500,h:1100,d:300,pos:SK,sk:50,l:{f:[[['police',3]],[['police',3]],[['police',3]]]}},
   {n:'Regal sa 4 polja',g:'Regali i biblioteke',s:'otvorene police',w:1600,h:2000,d:300,pos:SK,sk:50,l:{f:[[['police',5]],[['police',5]],[['police',5]],[['police',5]]]}},
   {n:'Regal sa 2 polja',g:'Regali i biblioteke',s:'otvorene police',w:1000,h:1800,d:350,pos:SK,sk:50,l:{f:[[['police',4]],[['police',4]]]}},
   {n:'Regal za tegle (špajz)',g:'Regali i biblioteke',s:'uski, 7 polica',w:600,h:2000,d:400,pos:SK,sk:50,l:{f:[[['police',7]]],d:[{od:0,m:1}]}},
   {n:'Niski regal, jedno polje',g:'Regali i biblioteke',s:'3 police',w:800,h:1100,d:300,pos:SK,sk:50,l:{f:[[['police',3]]]}},
   {n:'Regal sa fiokama',g:'Regali i biblioteke',s:'police gore, fioke dole',w:800,h:1800,d:350,pos:SK,sk:50,l:{f:[[['police',3],['fioke',2,300]]]}},
    {n:'Cik-cak regal',g:'Zanimljivi dizajni',s:'4 polja, ploče na naizmeničnoj visini',w:1600,h:1800,d:300,pos:SK,sk:50,l:{f:[[['prazno',0,300],['prazno',0,500],['prazno']],[['prazno',0,500],['prazno',0,500],['prazno']],[['prazno',0,300],['prazno',0,500],['prazno']],[['prazno',0,500],['prazno',0,500],['prazno']]]}},
    {n:'Asimetričan regal',g:'Zanimljivi dizajni',s:'uski, široki i uski stub, otvoreno',w:1400,h:2000,d:320,pos:SK,sk:50,l:{w:[1,2,1],f:[[['police',5]],[['police',2],['prazno',0,500],['police',2]],[['police',5]]]}},
    {n:'Regal sa zatvorenim poljem',g:'Zanimljivi dizajni',s:'sredina na vratima, strane otvorene',w:1500,h:1800,d:350,pos:SK,sk:50,l:{f:[[['police',4]],[['police',3]],[['police',4]]],d:[{od:1,m:1}]}},
    {n:'Regal sa velikom nišom',g:'Zanimljivi dizajni',s:'široka otvorena niša u sredini',w:1600,h:2000,d:350,pos:SK,sk:50,l:{w:[1,2,1],f:[[['police',5]],[['prazno',0,900],['police',3]],[['police',5]]]}},
    {n:'Stepenasti regal',g:'Zanimljivi dizajni',s:'visina polica opada sa leva na desno',w:1600,h:1800,d:300,pos:SK,sk:50,l:{f:[[['police',6]],[['prazno',0,500],['police',4]],[['prazno',0,900],['police',2]],[['prazno',0,1200],['police',1]]]}},
    {n:'Regal mozaik',g:'Zanimljivi dizajni',s:'4 polja sa različitim brojem polica',w:1800,h:1800,d:300,pos:SK,sk:50,l:{f:[[['police',2]],[['police',4]],[['police',1]],[['police',3]]]}},
    {n:'Polu-otvoreni regal',g:'Zanimljivi dizajni',s:'otvorene police i jedno polje sa vratima',w:1200,h:2000,d:350,pos:SK,sk:50,l:{f:[[['police',5]],[['police',5]],[['police',5]]],d:[{od:2,m:1}]}}],
  'Police':[
   {n:'Viseća polica',s:'jedna otvorena polica na zid',w:1000,h:250,d:250,pos:VS,l:{f:[[['prazno']]]}},
   {n:'Dve viseće police',s:'dve niše jedna iznad druge, na zid',w:800,h:500,d:250,pos:VS,l:{f:[[['police',1]]]}},
   {n:'Viseća polica sa 3 niše',s:'tri otvorena polja, na zid',w:1200,h:300,d:250,pos:VS,l:{f:[[['prazno']],[['prazno']],[['prazno']]]}},
   {n:'Polica iznad kreveta',s:'duga, tri otvorena polja, na zid',w:1800,h:300,d:250,pos:VS,l:{f:[[['prazno']],[['prazno']],[['prazno']]]}},
   {n:'Polica iznad radnog stola',s:'dva otvorena polja, na zid',w:1200,h:350,d:250,pos:VS,l:{f:[[['police',1]],[['police',1]]]}},
   {n:'Zidna polica za knjige',s:'3 police, na zid',w:800,h:900,d:250,pos:VS,l:{f:[[['police',3]]]}},
   {n:'Polica za začine',s:'uska, 2 police, na zid',w:600,h:600,d:150,pos:VS,l:{f:[[['police',2]]]}},
   {n:'Polica za kupatilo',s:'jedna polica, na zid',w:600,h:400,d:150,pos:VS,l:{f:[[['police',1]]]}},
   {n:'Niska polica na nogicama',s:'otvorena, za obuću ili knjige',w:800,h:400,d:300,pos:NG,sk:150,l:{f:[[['police',1]]]}},
   {n:'Uska polica do plafona',s:'uska, mnogo polica',w:300,h:2200,d:250,pos:SK,sk:50,l:{f:[[['police',8]]]}},
   {n:'Niša sa policama',s:'ugradna u nišu, otvorene police',w:800,h:1200,d:300,pos:'Ugradni u nišu',l:{f:[[['police',4]]]}},
    {n:'Cik-cak polica',g:'Zanimljivi dizajni',s:'4 otvorena polja, ploče na naizmeničnoj visini',w:1600,h:700,d:250,pos:VS,l:{f:[[['prazno',0,200],['prazno']],[['prazno',0,400],['prazno']],[['prazno',0,200],['prazno']],[['prazno',0,400],['prazno']]]}},
    {n:'Asimetrična polica',g:'Zanimljivi dizajni',s:'tri polja različite širine, otvorena',w:1400,h:600,d:250,pos:VS,l:{w:[2,1,1.5],f:[[['prazno',0,250],['prazno']],[['police',1]],[['prazno']]]}},
    {n:'Mešovita mreža 3 polja',g:'Zanimljivi dizajni',s:'otvorene niše, svako polje drugačije podeljeno',w:1000,h:900,d:250,pos:VS,l:{f:[[['police',2]],[['police',1]],[['police',2]]]}},
    {n:'Polu-otvorena polica',g:'Zanimljivi dizajni',s:'sredina zatvorena vratima, strane otvorene',w:1200,h:700,d:300,pos:VS,l:{f:[[['police',2]],[['police',1]],[['police',2]]],d:[{od:1,m:1}]}},
    {n:'Stepenasta polica',g:'Zanimljivi dizajni',s:'sve manje niša sa leva na desno',w:1200,h:900,d:250,pos:VS,l:{f:[[['police',3]],[['police',2]],[['police',1]],[['prazno']]]}},
    {n:'Polica sa fiokama',g:'Zanimljivi dizajni',s:'otvorena polja i dve male fioke',w:1600,h:700,d:350,pos:VS,l:{f:[[['prazno',0,400],['fioke',1,200]],[['prazno']],[['prazno',0,400],['fioke',1,200]]]}},
    {n:'Asimetrična visoka polica',g:'Zanimljivi dizajni',s:'uska i široka kolona, uz zid',w:700,h:2000,d:300,pos:SK,sk:50,l:{w:[1,2],f:[[['police',6]],[['prazno',0,500],['police',2],['prazno',0,400]]]}},
    {n:'Kockasta polica',g:'Zanimljivi dizajni',s:'4 polja, naizmenične visine',w:800,h:800,d:250,pos:VS,l:{f:[[['prazno',0,300],['prazno']],[['prazno',0,500],['prazno']]]}},
    {n:'Mozaik 4 kolone',g:'Zanimljivi dizajni',s:'4 kolone, svaka sa drugačijom podelom kockica',w:1000,h:1000,d:250,pos:VS,l:{f:[[['prazno',0,230],['prazno',0,230],['prazno',0,230],['prazno']],[['prazno',0,470],['prazno',0,230],['prazno']],[['prazno',0,230],['prazno',0,470],['prazno']],[['prazno',0,350],['prazno',0,350],['prazno']]]}},
    {n:'Široko polje u sredini',g:'Zanimljivi dizajni',s:'uski stubovi sa strana, veliko polje u sredini',w:1400,h:800,d:250,pos:VS,l:{w:[1,2.2,1],f:[[['prazno',0,300],['prazno']],[['police',1]],[['prazno',0,400],['prazno']]]}},
    {n:'Visoki mozaik uz zid',g:'Zanimljivi dizajni',s:'dve uske kolone, kockice različite visine',w:700,h:1600,d:250,pos:SK,sk:50,l:{f:[[['prazno',0,300],['prazno',0,500],['prazno']],[['prazno',0,500],['prazno',0,300],['prazno']]]}},
    {n:'Dijagonalni mozaik',g:'Zanimljivi dizajni',s:'pet polja, linija ploča se spušta dijagonalno',w:1500,h:1100,d:250,pos:VS,l:{f:[[['prazno',0,800],['prazno']],[['prazno',0,650],['prazno']],[['prazno',0,500],['prazno']],[['prazno',0,350],['prazno']],[['prazno',0,200],['prazno']]]}},
    {n:'Mozaik sa fiokama',g:'Zanimljivi dizajni',s:'otvorene kockice i dve fioke',w:1600,h:800,d:350,pos:VS,l:{f:[[['prazno',0,500],['fioke',1]],[['prazno',0,300],['prazno',0,300],['prazno']],[['prazno',0,500],['fioke',1]]]}},
    {n:'Mozaik sa zatvorenom sredinom',g:'Zanimljivi dizajni',s:'strane otvorene kockice, sredina na vratima',w:1500,h:900,d:300,pos:VS,l:{w:[1,1.2,1],f:[[['prazno',0,280],['prazno',0,280],['prazno']],[['police',2]],[['prazno',0,420],['prazno']]],d:[{od:1,m:1}]}},
    {n:'Dugi mozaik',g:'Zanimljivi dizajni',s:'šest polja, naizmenično niže i više',w:1800,h:600,d:250,pos:VS,l:{f:[[['prazno',0,200],['prazno']],[['prazno',0,350],['prazno']],[['prazno',0,200],['prazno']],[['prazno',0,350],['prazno']],[['prazno',0,200],['prazno']],[['prazno',0,350],['prazno']]]}},
    {n:'Mozaik tri visine',g:'Zanimljivi dizajni',s:'tri kolone, svaka drugačije podeljena',w:1200,h:1200,d:250,pos:VS,l:{f:[[['prazno',0,200],['prazno',0,300],['prazno']],[['prazno',0,500],['prazno']],[['prazno',0,300],['prazno',0,300],['prazno']]]}},
    {n:'Kula i niša',g:'Zanimljivi dizajni',s:'uska kula sa policama, široka kolona od tri kockice',w:1200,h:1600,d:280,pos:VS,l:{w:[1,2],f:[[['police',7]],[['prazno',0,600],['prazno',0,400],['prazno']]]}},
    {n:'Mozaik sa policama',g:'Zanimljivi dizajni',s:'kockice i police u poljima, na zid',w:1200,h:1000,d:250,pos:VS,l:{f:[[['prazno',0,300],['police',1]],[['police',2]],[['prazno',0,500],['prazno']],[['prazno',0,300],['police',1]]]}},
    {n:'Jedna lebdeća polica',g:'Lebdeće police',s:'daska bez stranica, skriveni nosači',w:800,h:36,d:200,pos:VS,lb:{n:1,ras:'lin',dbl:1,lam:0}},
    {n:'Duga lebdeća polica',g:'Lebdeće police',s:'jedna duga daska, za dnevnu sobu',w:1200,h:36,d:250,pos:VS,lb:{n:1,ras:'lin',dbl:1,lam:0}},
    {n:'Polica za kupatilo i hodnik',g:'Lebdeće police',s:'kratka tanka daska',w:600,h:18,d:150,pos:VS,lb:{n:1,ras:'lin',dbl:0,lam:0}},
    {n:'Dve lebdeće police',g:'Lebdeće police',s:'dve daske jedna iznad druge',w:800,h:400,d:200,pos:VS,lb:{n:2,ras:'lin',dbl:1,lam:0}},
    {n:'Tri lebdeće police',g:'Lebdeće police',s:'tri iste daske u nizu',w:900,h:900,d:200,pos:VS,lb:{n:3,ras:'lin',dbl:1,lam:0}},
    {n:'Tri police, kraće ka vrhu',g:'Lebdeće police',s:'svaka sledeća daska je kraća',w:1000,h:800,d:200,pos:VS,lb:{n:3,ras:'kra',dbl:1,lam:0}},
    {n:'Cik-cak police',g:'Lebdeće police',s:'četiri daske, naizmenično levo i desno',w:900,h:1000,d:200,pos:VS,lb:{n:4,ras:'cik',dbl:1,lam:0}},
    {n:'Stepenice naviše',g:'Lebdeće police',s:'četiri kratke daske penju se udesno',w:1000,h:1100,d:200,pos:VS,lb:{n:4,ras:'step',dbl:1,lam:0}},
    {n:'Pet polica različitih dužina',g:'Lebdeće police',s:'dekorativan raspored, uz levu ivicu',w:1000,h:1300,d:200,pos:VS,lb:{n:5,ras:'asi',dbl:1,lam:0}},
    {n:'Police na lamelama',g:'Lebdeće police',s:'četiri daske ispred rebraste pozadine',w:900,h:1100,d:200,pos:VS,lb:{n:4,ras:'asi',dbl:1,lam:1}},
    {n:'Cik-cak na lamelama',g:'Lebdeće police',s:'tri daske naizmenično, rebrasta pozadina',w:700,h:800,d:200,pos:VS,lb:{n:3,ras:'cik',dbl:1,lam:1}},
    {n:'Dugačke police iznad kreveta',g:'Lebdeće police',s:'dve duge daske, mirna linija',w:1800,h:300,d:200,pos:VS,lb:{n:2,ras:'lin',dbl:1,lam:0}},
    {n:'Stepenice',g:'Mozaik i spojeni okviri',s:'šest kutija, silueta stepenica',w:900,h:900,d:250,pos:VS,mz:{m:['X..', 'XX.', 'XXX']}},
    {n:'Krst',g:'Mozaik i spojeni okviri',s:'pet kutija u obliku krsta',w:900,h:900,d:250,pos:VS,mz:{m:['.X.', 'XXX', '.X.']}},
    {n:'Veliko L',g:'Mozaik i spojeni okviri',s:'pet kutija u obliku slova L',w:900,h:900,d:250,pos:VS,mz:{m:['XXX', 'X..', 'X..']}},
    {n:'Okvir sa prazninom',g:'Mozaik i spojeni okviri',s:'osam kutija oko praznog polja',w:900,h:900,d:250,pos:VS,mz:{m:['XXX', 'X.X', 'XXX']}},
    {n:'Munja',g:'Mozaik i spojeni okviri',s:'dva reda pomerena za jedno polje',w:1200,h:600,d:250,pos:VS,mz:{m:['XXX.', '.XXX']}},
    {n:'Preklopljeni okviri',g:'Mozaik i spojeni okviri',s:'sedam kutija različite veličine, nakrivo spojene',w:1200,h:900,d:250,pos:VS,mz:{m:['..XX', 'XXX.', 'XX..'],cr:[1, 1, 1.4, 1],rr:[1, 1.3, 1]}},
    {n:'Mozaik 5 × 2',g:'Mozaik i spojeni okviri',s:'sedam kutija u dva reda',w:1500,h:600,d:250,pos:VS,mz:{m:['XX.XX', '.XXX.']}},
    {n:'Visoki zid',g:'Mozaik i spojeni okviri',s:'uska visoka kompozicija',w:600,h:1200,d:250,pos:VS,mz:{m:['X.', 'XX', '.X', 'XX']}},
    {n:'Piramida',g:'Mozaik i spojeni okviri',s:'jedna kutija na vrhu, šest ispod',w:900,h:900,d:250,pos:VS,mz:{m:['.X.', 'XXX', 'XXX']}},
    {n:'Dijagonala',g:'Mozaik i spojeni okviri',s:'deset kutija u dijagonalnom pojasu',w:1200,h:1200,d:250,pos:VS,mz:{m:['XX..', 'XXX.', '.XXX', '..XX']}},
    {n:'U okvir',g:'Mozaik i spojeni okviri',s:'dva stuba i police, prazno u sredini',w:1200,h:900,d:250,pos:VS,mz:{m:['X..X', 'X..X', 'XXXX']}},
    {n:'Šahovski mozaik',g:'Mozaik i spojeni okviri',s:'devet kutija sa prazninama',w:1200,h:900,d:250,pos:VS,mz:{m:['XX.X', 'X.XX', 'XXX.']}}],
  'Radni sto':[
   {n:'Radni sto',s:'noge i pojas',w:1400,h:750,d:700,sto:{kon:'noge',pojas:1}},
   {n:'Pisaći sto, manji',s:'noge i pojas',w:1200,h:750,d:600,sto:{kon:'noge',pojas:1}},
   {n:'Trpezarijski sto',s:'bočne ploče',w:1600,h:750,d:800,sto:{kon:'ploce',pojas:0}},
   {n:'Trpezarijski sto, veći',s:'bočne ploče',w:1800,h:750,d:900,sto:{kon:'ploce',pojas:0}},
   {n:'Radni sto, veći',s:'noge i pojas',w:1600,h:750,d:800,sto:{kon:'noge',pojas:1}},
   {n:'Uski pisaći sto',s:'noge i pojas',w:1000,h:750,d:500,sto:{kon:'noge',pojas:1}},
   {n:'Trpezarijski sto, manji',s:'bočne ploče',w:1200,h:750,d:800,sto:{kon:'ploce',pojas:0}},
   {n:'Konzolni sto',s:'uzak, za hodnik',w:1000,h:800,d:350,sto:{kon:'noge',pojas:0}},
   {n:'Sto za računar',s:'noge i pojas',w:1400,h:750,d:600,sto:{kon:'noge',pojas:1}},
   {n:'Školski sto',s:'noge i pojas',w:1200,h:750,d:600,sto:{kon:'noge',pojas:1}},
   {n:'Toaletni sto',s:'noge i pojas',w:1000,h:750,d:450,sto:{kon:'noge',pojas:1}},
   {n:'Klub sto, nizak',s:'noge',w:1000,h:450,d:500,sto:{kon:'noge',pojas:0}},
   {n:'Barski pult',s:'bočne ploče, visina 1050 mm',w:1400,h:1050,d:500,sto:{kon:'ploce',pojas:0}},
   {n:'Sto za šivaću mašinu',s:'noge i pojas',w:1200,h:750,d:600,sto:{kon:'noge',pojas:1}},
   {n:'Veliki trpezarijski sto',s:'bočne ploče, 8 mesta',w:2200,h:750,d:1000,sto:{kon:'ploce',pojas:0}},
   {n:'Stočić pored kauča',s:'noge',w:500,h:550,d:500,sto:{kon:'noge',pojas:0}},
   {n:'Radni sto za kancelariju',s:'bočne ploče',w:1800,h:750,d:800,sto:{kon:'ploce',pojas:0}}],
  'Ormarić za kupatilo':[
   {n:'Viseći ormarić sa vratima',s:'police i vrata, kači se na zid',w:600,h:700,d:170,pos:VS,l:{f:[[['police',2]]],d:[{od:0,m:1}]}},
   {n:'Donji ormarić ispod lavaboa',s:'2 fioke',w:800,h:550,d:450,pos:NG,sk:100,l:{f:[[['fioke',2]]]}},
   {n:'Visoka kolona',s:'police i vrata',w:400,h:1800,d:300,pos:SK,sk:100,l:{f:[[['police',4]]],d:[{od:0,m:1}]}},
   {n:'Viseći ormarić sa ogledalom',s:'ogledalo na vratima, kači se na zid',w:600,h:700,d:150,pos:VS,l:{f:[[['police',2]]],d:[{od:0,m:1,v:'ogledalo'}]}},
   {n:'Donji ormarić sa vratima',s:'police i vrata',w:600,h:550,d:450,pos:NG,sk:100,l:{f:[[['police',1]]],d:[{od:0,m:2}]}},
   {n:'Ormarić ispod lavaboa, 2 vrata',s:'police i dvokrilna vrata',w:800,h:550,d:450,pos:NG,sk:100,l:{f:[[['police',1]]],d:[{od:0,m:2}]}},
   {n:'Visoka kolona sa fiokama',s:'police gore, fioke dole',w:400,h:1800,d:350,pos:SK,sk:100,l:{f:[[['police',3],['fioke',2,400]]]}},
   {n:'Viseći ormarić, 2 vrata',s:'police i dvokrilna vrata',w:800,h:700,d:170,pos:VS,l:{f:[[['police',2]]],d:[{od:0,m:2}]}},
   {n:'Ormarić ispod lavaboa, fioke',s:'3 fioke',w:800,h:550,d:450,pos:NG,sk:100,l:{f:[[['fioke',3]]]}},
   {n:'Viseći ormarić, jedna vrata',s:'police, uski',w:400,h:700,d:170,pos:VS,l:{f:[[['police',2]]],d:[{od:0,m:1}]}},
   {n:'Visoka kolona sa vratima za peškire',s:'police i vrata',w:500,h:1900,d:300,pos:SK,sk:100,l:{f:[[['police',5]]],d:[{od:0,m:1}]}}],
  'Vitrina / servant':[
   {n:'Vitrina sa staklenim vratima',s:'police i staklena vrata',w:800,h:1800,d:400,pos:SK,sk:100,l:{f:[[['police',4]]],d:[{od:0,m:2,v:'staklena'}]}},
   {n:'Niska vitrina',s:'3 police, staklena vrata',w:800,h:1200,d:350,pos:SK,sk:100,l:{f:[[['police',3]]],d:[{od:0,m:2,v:'staklena'}]}},
   {n:'Servant sa fiokama i vratima',s:'fioke u sredini, vrata sa strane',w:1200,h:900,d:450,pos:NG,sk:150,l:{f:[[['police',1]],[['fioke',3]],[['police',1]]],d:[{od:0,m:1},{od:2,m:1}]}},
   {n:'Vitrina sa 2 polja',s:'dva polja, staklena vrata',w:1200,h:1900,d:400,pos:SK,sk:100,l:{f:[[['police',5]],[['police',5]]],d:[{od:0,m:1,v:'staklena'},{od:1,m:1,v:'staklena'}]}},
   {n:'Vitrina sa fiokama',s:'police i fioke',w:800,h:1800,d:400,pos:SK,sk:100,l:{f:[[['police',3],['fioke',2,350]]],d:[]}},
   {n:'Bife, niski sa 4 vrata',s:'dva polja, dvokrilna vrata',w:1600,h:900,d:450,pos:NG,sk:150,l:{f:[[['police',1]],[['police',1]]],d:[{od:0,m:2},{od:1,m:2}]}},
   {n:'Uska vitrina',s:'police i staklena vrata',w:500,h:1800,d:350,pos:SK,sk:100,l:{f:[[['police',5]]],d:[{od:0,m:1,v:'staklena'}]}},
   {n:'Vitrina sa 3 polja',s:'tri polja, staklena vrata',w:1800,h:1900,d:400,pos:SK,sk:100,l:{f:[[['police',5]],[['police',5]],[['police',5]]],d:[{od:0,m:1,v:'staklena'},{od:1,m:1,v:'staklena'},{od:2,m:1,v:'staklena'}]}},
   {n:'Servant sa 2 vrata',s:'police i dvokrilna vrata',w:800,h:850,d:450,pos:NG,sk:150,l:{f:[[['police',1]]],d:[{od:0,m:2}]}},
   {n:'Vinski ormarić',s:'police za flaše, staklena vrata',w:600,h:1400,d:350,pos:SK,sk:100,l:{f:[[['police',4]]],d:[{od:0,m:1,v:'staklena'}]}}],
  'Garderober / hodnik':[
   {n:'Ormar za hodnik',s:'šipka, police i vrata',w:800,h:2100,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]]],d:[{od:0,m:2}]}},
   {n:'Otvoreni garderober',s:'šipka i police, bez vrata',w:1200,h:2000,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',5]]]}},
   {n:'Vešalica sa policom za cipele',s:'otvoren, polica za cipele',w:800,h:1800,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]]]}},
   {n:'Garderober sa 2 polja',s:'šipka i police, vrata',w:1400,h:2100,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,600]],[['police',5]]],d:[{od:0,m:2},{od:1,m:2}]}},
   {n:'Ormar sa ogledalom za hodnik',s:'šipka, police i ogledalo',w:600,h:2000,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]]],d:[{od:0,m:1,v:'ogledalo'}]}},
   {n:'Klupa sa policama za cipele',s:'otvorena, polica za obuću',w:1000,h:500,d:350,pos:SK,sk:50,l:{f:[[['police',1]],[['police',1]]]}},
   {n:'Hodnik: visoki ormar za jakne',s:'šipka i police, vrata',w:800,h:2200,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]]],d:[{od:0,m:2}]}},
   {n:'Otvorena vešalica sa policama',s:'otvoreno, šipka i police gore',w:800,h:2000,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',1,300],['police',1]]]}},
   {n:'Ormar za hodnik, 2 polja',s:'šipka, police i fioke',w:1200,h:2200,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',2,500]],[['police',3],['fioke',2,350]]],d:[{od:0,m:1},{od:1,m:1}]}},
   {n:'Ormar za obuću i jakne',s:'police za cipele dole, šipka gore',w:800,h:2000,d:550,pos:SK,sk:100,l:{f:[[['sipka'],['police',3,600]]],d:[{od:0,m:2}]}},
   {n:'Zidni panel sa policom',s:'viseća polica za ključeve i poštu',w:800,h:200,d:150,pos:VS,l:{f:[[['prazno']]]}}]};
 window.ZS_PRESETI=PRE;
 function bMM(v){var m=String(v||'').match(/^\s*(\d+)/);return m?+m[1]:18}
 window.zsBoardMM=bMM;
 window.zsPlain=function(p){var k=p.dataset.kind;return k==='sto'||k==='lebd'||k==='moz'};
 function esc2(x){return String(x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function tipCards(){return TIPS.map(function(t){return '<button type="button" class="tipcard" role="radio" aria-checked="false" data-tip="'+esc2(t.v)+'"><span class="pimg">'+(window.ZSSlike?(t.v==='Kuhinja'?ZSSlike.kuhinja():ZSSlike.tip(t.v)):'')+'</span><strong>'+t.t+'</strong></button>'}).join('')}
 function setupPanel(panel,name){
   var q=function(k){return panel.querySelector('[data-field="'+k+'"]')},sel=q('type'),rest=panel.querySelector('[data-rest]'),pbox=panel.querySelector('[data-presets]'),pc=panel.querySelector('[data-pcards]'),
       tb=panel.querySelector('[data-tipbox]'),nm=panel.querySelector('[data-nm]'),sto=panel.querySelector('[data-sto]'),lbf=panel.querySelector('[data-lbf]'),mzf=panel.querySelector('[data-mzf]'),poj=panel.querySelector('[data-sto-pojas]');
   panel.dataset.auto='1';
   function ev(x,t){x.dispatchEvent(new Event(t,{bubbles:true}))}
   function setVal(k,v){var x=q(k);if(!x)return;x.value=v;ev(x,x.tagName==='SELECT'?'change':'input')}
   var unit=function(){return q('unit').value||'mm'},conv=function(mm){return String(Math.round((unit()==='cm'?mm/10:mm)*10)/10)};
   function setName(base){if(panel.dataset.auto!=='1')return;var taken=[];panels.querySelectorAll('.item-panel').forEach(function(p){if(p!==panel){var x=p.querySelector('[data-field="name"]');if(x)taken.push(x.value.trim().toLowerCase())}});
     var v=base,i=2;while(taken.indexOf(v.toLowerCase())>-1)v=base+' '+(i++);name.value=v;ev(name,'input')}
   name.addEventListener('input',function(e){if(e.isTrusted)panel.dataset.auto='0';nm.textContent=name.value.trim()||'—'});
   function renderPresets(){var L=PRE[panel.dataset.tip]||[],cur=panel.dataset.pi||'';
     if(panel.dataset.tip==='Kuhinja'&&window.ZSKuhinja){var gn=(window.ZSOblik&&ZSOblik.info(panel)||{}).od||1;if(panel.dataset.pset!==String(gn)){panel.dataset.pset=String(gn);if(cur!==''&&cur!=='-1'){cur='';panel.dataset.pi=''}}pc.innerHTML=ZSKuhinja.cardsHtml(cur,panel);pbox.hidden=!(window.ZSOblik&&ZSOblik.chosen(panel));return}
     var sc=window.ZSSlike?ZSSlike.fit(L,104,108):0;
     var lg='';pc.innerHTML=L.map(function(p,i){var gh=(p.g&&p.g!==lg)?'<div class="pgrp">'+esc2(p.g)+'</div>':'';if(p.g)lg=p.g;return gh+'<button type="button" class="pcard'+(String(i)===cur?' on':'')+'" data-pi="'+i+'" title="'+esc2(p.s)+'"><span class="pimg">'+(sc?ZSSlike.preset(p,sc):'')+'</span><strong>'+esc2(p.n)+'</strong><span>'+conv(p.w)+' × '+conv(p.h)+' × '+conv(p.d)+' '+unit()+'</span></button>'}).join('')+'<button type="button" class="pcard own'+(cur==='-1'?' on':'')+'" data-pi="-1"><span class="pimg">'+(window.ZSSlike?ZSSlike.own():'')+'</span><strong>Po sopstvenoj meri</strong><span>sami upisujete mere</span></button>';
     pbox.hidden=!L.length}
   /* vrste komada bez rasporeda polja: sto, lebdeće police i mozaik okvira (drugačiji obrazac, bez frontova) */
   function setKind(kd){var isKuh=panel.dataset.tip==='Kuhinja';panel.setAttribute('data-kind',kd);sto.hidden=kd!=='sto';lbf.hidden=kd!=='lebd';mzf.hidden=kd!=='moz';
     panel.querySelectorAll('[data-cab],[data-cabonly]').forEach(function(e){e.hidden=!!kd||isKuh});drawKind()}
   function mmv(k){var v=parseFloat(String(q(k).value||'').replace(',','.'));return isNaN(v)?0:v*(unit()==='cm'?10:1)}
   /* jedna debljina ploče za ceo element: 18 / 16 / 25 mm; „Ne znam, predložite“ = 18. Polica je 1× ili 2× ta debljina. */
   function boardMM(){return window.zsBoardMM((q('board')||{}).value)}
   function lbThick(){return boardMM()*(+q('lb_dbl').value===1?2:1)}
   function syncLb(){var sel=q('lb_dbl');if(!sel)return;var b=boardMM(),o=sel.options;
     o[0].textContent='Dve lepljene ploče ('+2*b+' mm, masivniji izgled)';o[1].textContent='Jedna ploča ('+b+' mm)';
     if(panel.dataset.kind==='lebd'&&(+q('lb_n').value||1)===1){var hv=conv(lbThick()),hf=q('height');if(hf&&hf.value!==hv){hf.value=hv;ev(hf,'input')}}}
   function drawKind(){if(panel.dataset.kind==='lebd')syncLb();if(!window.ZSSlike)return;var kd=panel.dataset.kind,box,p;
     if(kd==='lebd'){box=panel.querySelector('[data-lb-draw]');p={n:'',w:mmv('width')||800,h:mmv('height')||36,d:mmv('depth')||200,pos:VS,lb:{n:+q('lb_n').value||1,ras:q('lb_ras').value,lt:lbThick(),lam:+q('lb_lam').value||0}};
       if(box)box.innerHTML=ZSSlike.preset(p,Math.min(260/(p.w+120),190/(p.h+120)))}
     else if(kd==='moz'){box=panel.querySelector('[data-mz-draw]');var b=(PRE[panel.dataset.tip]||[])[+panel.dataset.pi];
       if(box&&b&&b.mz){p={n:'',w:mmv('width')||b.w,h:mmv('height')||b.h,d:mmv('depth')||b.d,pos:VS,mz:b.mz};box.innerHTML=ZSSlike.preset(p,Math.min(260/p.w,190/p.h))}}}
   function applyType(tip){
     var isSto=tip==='Radni sto',t=TIPS.filter(function(x){return x.v===tip})[0];
     panel.dataset.tip=tip;panel.dataset.preset='';panel.dataset.pi='';panel.setAttribute('data-kind',isSto?'sto':'');sel.value=tip;
     tb.querySelectorAll('.tipcard[data-tip]').forEach(function(b){var on=b.dataset.tip===tip;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false')});
     var isKuh=tip==='Kuhinja';panel.setAttribute('data-kuhinja',isKuh?'1':'');
     panel._kauto=null;var ka=panel.querySelector('[data-krasp]');if(ka&&!isKuh){ka.hidden=true;ka.innerHTML=''}
     rest.hidden=false;sto.hidden=!isSto;lbf.hidden=true;mzf.hidden=true;
     panel.querySelectorAll('[data-cab],[data-cabonly]').forEach(function(e){e.hidden=isSto||isKuh});
     var kd=panel.querySelector('[data-kuhdraw]');if(kd)kd.hidden=!isKuh;
     kuhLabels(isKuh);try{panel.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}
     renderPresets();ev(sel,'change');
     if(isSto){setVal('position','Nisam siguran/na, predložite');setVal('push','Sa ručicama');if(window.ZSSto){ZSSto.mount(panel);ZSSto.draw(panel)}}
     if(window.ZSRaspored)ZSRaspored.reset(panel);
     if(window.ZSKuhinja)ZSKuhinja.reset(panel);
     if(window.ZSOblik)ZSOblik.onType(panel);
     setName(t?t.ime:tip);if(window.ZSOblik&&isKuh)ZSOblik.rename(panel);ev(panel,'change')}
   /* za kuhinju se isti obrazac mera zove drugačije: dužina zida, visina zida, dubina donjih elemenata */
   function kuhLabels(isK){var fs3=panel.querySelector('fieldset[data-ph="3"]'),lg=fs3&&fs3.querySelector('legend'),ls=fs3?fs3.querySelectorAll('.lt'):[];
     if(lg)lg.textContent=isK?'Dubina donjih elemenata i visina sokle, obavezno':'Dimenzije elementa (Š × V × D), obavezno';
     ['width','height'].forEach(function(k){var x=q(k),lb=x&&x.closest('label');if(lb)lb.hidden=isK});
     var T=isK?['Dužina zida','Visina zida','Dubina donjih elem.']:['Širina','Visina','Dubina'],P=isK?[360,260,60]:[240,260,60];
     for(var i=0;i<3&&i<ls.length;i++){if(ls[i].firstChild)ls[i].firstChild.nodeValue=T[i]}
     ['width','height','depth'].forEach(function(k,i){var x=q(k);if(x)x.placeholder=conv(P[i]*10)})}
   function applyPreset(i){
     var tip=panel.dataset.tip,p=(PRE[tip]||[])[i],cab=tip!=='Radni sto';
     panel.dataset.pi=String(i);pc.querySelectorAll('.pcard').forEach(function(b){b.classList.toggle('on',+b.dataset.pi===i)});
     if(tip==='Kuhinja'&&window.ZSKuhinja){var kn=ZSKuhinja.pick(panel,i);if(kn===null){panel.dataset.pi='';renderPresets();return}panel.dataset.preset=i>=0?kn:'';setName('Kuhinja');if(window.ZSOblik)ZSOblik.rename(panel);ev(panel,'change');return}
     if(tip!=='Radni sto')setKind(!p?'':p.lb?'lebd':p.mz?'moz':'');
     if(!p){panel.dataset.preset='';if(window.ZSRaspored)ZSRaspored.reset(panel);return}
     setVal('width',conv(p.w));setVal('height',conv(p.h));setVal('depth',conv(p.d));setVal('push','Sa ručicama');
     if(cab){setVal('position',p.pos||SK);setVal('sokla',p.sk?conv(p.sk):'')}
     if(p.lb){setVal('lb_n',String(p.lb.n));setVal('lb_ras',p.lb.ras);setVal('lb_dbl',String(p.lb.dbl));setVal('lb_lam',String(p.lb.lam))}
     if(!cab){setVal('sto_kon',p.sto.kon);var cb=q('sto_pojas');cb.checked=!!p.sto.pojas;ev(cb,'change')}
     panel.dataset.preset=p.n;
     if(cab&&!p.lb&&!p.mz&&window.ZSRaspored)ZSRaspored.setPreset(panel,p.l);else if(cab&&window.ZSRaspored)ZSRaspored.reset(panel);
     drawKind();
     setName(p.n);ev(panel,'change')}
   tb.addEventListener('click',function(e){var b=e.target.closest('.tipcard[data-tip]');if(b&&b.dataset.tip!==panel.dataset.tip)applyType(b.dataset.tip)});
   pc.addEventListener('click',function(e){var b=e.target.closest('.pcard');if(b)applyPreset(+b.dataset.pi)});
   panel.addEventListener('zs:presets',function(){if(panel.dataset.tip==='Kuhinja')renderPresets();if(window.ZSRasporedKuh&&ZSRasporedKuh.render)ZSRasporedKuh.render(panel)});
   var lastU=unit();
   q('unit').addEventListener('change',function(){var u=unit();
     if(u!==lastU){var k=u==='mm'?10:0.1;['width','height','depth','sokla'].forEach(function(f){var x=q(f),v=parseFloat(String(x.value||'').replace(',','.'));if(!isNaN(v)&&v>0)x.value=String(Math.round(v*k*10)/10)});lastU=u;ev(q('width'),'input')}
     if(panel.dataset.tip){kuhLabels(panel.dataset.tip==='Kuhinja');renderPresets()}});
   q('sto_kon').addEventListener('change',function(){poj.hidden=this.value==='ploce'});
   ['input','change'].forEach(function(t){panel.addEventListener(t,function(e){if(panel.dataset.kind==='lebd'||panel.dataset.kind==='moz')drawKind()})});
 }

 /* ===== Čarobnjak po elementu: 1 šta pravite, 2 model, 3 dimenzije, 4 raspored, 5 završetak. Dodavanje novog elementa se nudi tek kad je element potvrđen. ===== */
 var step2=document.querySelector('.step[data-step="1"]'),listEl=document.getElementById('el-list'),msgEl=document.getElementById('el-msg'),mode='edit';
 var PHN={1:'Šta pravite',2:'Model',3:'Dimenzije i opis',4:'Raspored'},PHT={1:'Šta pravite?',2:'Izaberite najbliži gotov model',3:'Dimenzije, naziv i napomene',4:'Raspored: polja, police, fioke i vrata'};
 var PHK={2:'Oblik kuhinje i gotov model zida',3:'Zid kuhinje: dubina, sokla i napomene',4:'Zid kuhinje: donji, gornji i visoki elementi'};
 function setMode(m){mode=m;if(step2)step2.dataset.mode=m}
 function phases(p){return [1,2,3,4]}
 function el_(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
 function renderSteps(p){var box=p.querySelector('.pw-steps'),L=phases(p),cur=+p.dataset.phase,mx=+p.dataset.maxph||1;box.textContent='';
   L.forEach(function(ph,i){var li=el_('li',ph===cur?'on':(ph<cur?'done':'')),b=el_('button'),n=el_('span','n',String(i+1)),t=el_('span','t',(ph===4&&window.zsPlain(p))?'Dekor':PHN[ph]);b.type='button';b.setAttribute('data-pw',ph);b.disabled=ph>mx;if(ph===cur)b.setAttribute('aria-current','step');b.appendChild(n);b.appendChild(t);li.appendChild(b);box.appendChild(li)});
   var h=p.querySelector('.pw-title');if(h)h.textContent=(p.dataset.tip==='Kuhinja'&&PHK[cur])||(cur===4&&window.zsPlain(p)?(p.dataset.kind==='sto'?'Dekor stola':'Dekor'):PHT[cur]);
   var L2=L.indexOf(cur),bk=p.querySelector('.pw-back'),nx=p.querySelector('.pw-next');bk.style.visibility=L2>0?'visible':'hidden';
   nx.textContent=L2===L.length-1?(p.dataset.conf==='1'?'✓ Sačuvaj element':'✓ Potvrdi element'):'Dalje →';nx.classList.toggle('pw-final',L2===L.length-1)}
 function setPhase(p,ph,keep){if(phases(p).indexOf(ph)<0)ph=ph===5?3:1;
   p.dataset.phase=ph;if(ph>(+p.dataset.maxph||1))p.dataset.maxph=ph;
   p.querySelectorAll('[data-ph]').forEach(function(e){e.classList.toggle('ph-on',+e.dataset.ph===ph)});
   var er=p.querySelector('.pw-err');if(er)er.textContent='';renderSteps(p);
   if(!keep){try{var r=p.getBoundingClientRect();if(r.top<0||r.top>window.innerHeight*.6)window.scrollTo({top:window.pageYOffset+r.top-80,behavior:'smooth'})}catch(e){}}}
 function checkPh(p,ph){return window.zsPhaseCheck?window.zsPhaseCheck(p,ph):null}
 /* označi polje sa greškom: crveni okvir, poruka ispod polja, skrol do njega i fokus; skida se čim se polje promeni */
 function flag(p,el,msg){
   clearFlags(p);if(!el)return;
   var lb=el.closest&&el.closest('label'),tg=lb||el;
   tg.classList.add('bad','pw-flag');tg.setAttribute('data-pwflag','1');
   if(lb){var fe=lb.querySelector('.fe');if(!fe){fe=el_('span','fe');fe.setAttribute('data-pwfe','1');lb.appendChild(fe)}fe.textContent=msg||'';el.setAttribute('aria-invalid','true')}
   setTimeout(function(){try{tg.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}try{if(el.focus)el.focus({preventScroll:true})}catch(e){}},60)}
 function clearFlags(p){p.querySelectorAll('[data-pwflag]').forEach(function(t){t.classList.remove('bad','pw-flag');t.removeAttribute('data-pwflag');var fe=t.querySelector('[data-pwfe]');if(fe)fe.textContent='';var i=t.querySelector&&t.querySelector('[aria-invalid="true"]');if(i)i.setAttribute('aria-invalid','false')})}
 /* t.14: crvena oznaka nestaje čim polje dobije vrednost, i kada ga je označio drugi zid */
 ['input','change'].forEach(function(ev){document.addEventListener(ev,function(e){var t=e.target,tg=t.closest&&t.closest('.pw-flag');if(!tg)return;var v=String(t.value||'').trim(),n=parseFloat(v.replace(',','.'));if(!v||(t.inputMode==='numeric'||t.inputMode==='decimal'||t.type==='number')&&!(n>0))return;tg.classList.remove('bad','pw-flag');tg.removeAttribute('data-pwflag');var fe=tg.querySelector('[data-pwfe]');if(fe)fe.remove();t.removeAttribute('aria-invalid')},true)});
 function showErr(p,r){var er=p.querySelector('.pw-err');if(er)er.textContent=r.m;flag(p,r.el,r.m)}
 /* prvi korak koji nije u redu: otvara ga i označava polje (koristi se pri prelasku na podatke i pri potvrdi) */
 window.zsWizardFix=function(p){var L=phases(p);for(var i=0;i<L.length;i++){var r=checkPh(p,L[i]);if(r){setPhase(p,L[i],true);showErr(p,r);return r}}return null};
 window.zsPhaseTo=function(p,el){var f=el&&el.closest&&el.closest('[data-ph]');if(f&&+f.dataset.ph!==+p.dataset.phase)setPhase(p,+f.dataset.ph,true)};
 function advance(p){var ph=+p.dataset.phase,r=checkPh(p,ph),er=p.querySelector('.pw-err');
   if(r){showErr(p,r);return}clearFlags(p);
   var L=phases(p),i=L.indexOf(ph);if(i<L.length-1)setPhase(p,L[i+1]);else confirmEl(p)}
 function confirmEl(p){var er=p.querySelector('.pw-err'),L=[1,2,3,4];
   for(var i=0;i<L.length;i++){var r=checkPh(p,L[i]);if(r){setPhase(p,L[i],true);showErr(p,r);return}}clearFlags(p);
   var nov=p.dataset.conf!=='1';p.dataset.conf='1';
   var tb=tabs.querySelector('[data-item="'+p.dataset.item+'"]');if(tb)tb.classList.remove('bad');
   if(msgEl)msgEl.textContent=nov?'Element je dodat.':'Izmene su sačuvane.';
   if(window.zsRefresh)window.zsRefresh();
   showList(true)}
 function wizardInit(p){
   var head=p.querySelector('.item-head'),steps=el_('ol','pw-steps wide'),ttl=el_('h4','pw-title wide'),er=el_('p','pw-err wide'),nav=el_('div','pw-nav wide'),bk=el_('button','btn btn-o pw-back','← Nazad'),nx=el_('button','btn btn-p pw-next','Dalje →');
   steps.setAttribute('aria-label','Koraci za ovaj element');er.setAttribute('role','alert');bk.type='button';nx.type='button';nav.appendChild(bk);nav.appendChild(nx);
   head.insertAdjacentElement('afterend',ttl);head.insertAdjacentElement('afterend',steps);p.appendChild(er);p.appendChild(nav);
   p.dataset.phase=1;p.dataset.maxph=1;p.dataset.conf='0';p.dataset.tipw='';p.dataset.piw='';
   p.addEventListener('click',function(e){
     var t=e.target;if(!t.closest)return;
     var sb=t.closest('[data-pw]');if(sb){if(sb.disabled)return;var tp=+sb.getAttribute('data-pw'),cp=+p.dataset.phase;if(tp>cp){var LL=phases(p);for(var q=LL.indexOf(cp);q<LL.indexOf(tp);q++){var rr=checkPh(p,LL[q]);if(rr){if(LL[q]!==cp)setPhase(p,LL[q],true);showErr(p,rr);return}}}clearFlags(p);setPhase(p,tp);return}
     if(t.closest('.pw-next')){advance(p);return}
     if(t.closest('.pw-back')){var L=phases(p),i=L.indexOf(+p.dataset.phase);if(i>0)setPhase(p,L[i-1]);return}
     var tc=t.closest('.tipcard[data-tip]');
     if(tc&&!tc.disabled){var ch=p.dataset.tip!==p.dataset.tipw;p.dataset.tipw=p.dataset.tip||'';if(ch){p.dataset.maxph=1;p.dataset.piw=''}
       /* izbor vrste odmah vodi na sledeći korak (bez skrolovanja do dugmeta) */
       if(+p.dataset.phase===1&&p.dataset.tip)setTimeout(function(){if(+p.dataset.phase===1&&p.dataset.tip)advance(p)},260);
       return}
     var pc=t.closest('.pcard');
     if(pc){var ch2=p.dataset.pi!==p.dataset.piw;p.dataset.piw=p.dataset.pi||'';if(ch2)p.dataset.maxph=2}});
   p.addEventListener('input',function(e){var t=e.target.closest&&e.target.closest('[data-pwflag]');if(t)clearFlags(p)});p.addEventListener('change',function(e){var t=e.target.closest&&e.target.closest('[data-pwflag]');if(t){clearFlags(p);var er=p.querySelector('.pw-err');if(er)er.textContent=''}});
   /* kad se promeni vrsta elementa, raspored i mere se ponovo prave: sve posle modela se ponovo prolazi */
   setPhase(p,1,true)}

 /* ===== lista potvrđenih elemenata ===== */
 function toMM(d){var k=d.dimenzije.jedinica==='cm'?10:1;return{w:d.dimenzije.sirina*k,h:d.dimenzije.visina*k,d:d.dimenzije.dubina*k}}
 function specOf(d){var m=toMM(d),p={n:d.naziv,w:m.w,h:m.h,d:m.d,pos:d.kako_stoji||'',sk:d.visina_sokle_mm||0};
   if(d.sto){p.sto={kon:d.sto.konstrukcija,pojas:d.sto.pojas};return p}
   if(d.lebdeca){p.lb={n:d.lebdeca.broj,ras:d.lebdeca.raspored,lt:d.lebdeca.debljina_mm,dbl:(d.lebdeca.lepljena!=null?d.lebdeca.lepljena:d.lebdeca.debljina_mm>=30)?1:0,lam:d.lebdeca.lamele?1:0};return p}
   if(d.mozaik){p.mz={m:d.mozaik.sema,cr:d.mozaik.sirine,rr:d.mozaik.visine};return p}
   var R=d.raspored;
   if(R&&R.polja)p.l={f:R.polja.map(function(f){return f.delovi.map(function(q){return q.tip==='prazno'?['prazno']:[q.tip,q.n||1,q.visina_mm||0]})}),d:(R.vrata||[]).map(function(v){return{od:v.od,'do':v['do'],m:v.krila}}),kl:R.klizna?R.klizna.krila:0};
   return p}
 window.zsThumb=function(d,mw,mh){if(d&&d.kuhinja&&d.kuhinja.raspored&&window.ZSKuhinja)return ZSKuhinja.thumb(d.kuhinja.raspored,mw||150,mh||120);if(!window.ZSSlike||!d||!d.dimenzije)return '';try{var p=specOf(d);return ZSSlike.preset(p,ZSSlike.fit([p],mw||150,mh||120))}catch(e){return ''}};
 window.zsSummary=function(d){if(d.lebdeca)return d.lebdeca.broj+(d.lebdeca.broj===1?' polica':' polica')+', '+d.lebdeca.debljina_mm+' mm'+(d.lebdeca.lepljena?' (2 lepljene)':'')+(d.lebdeca.lamele?', lamele':'');if(d.mozaik)return d.mozaik.sema.join('').split('X').length-1+' kutija';if(d.sto)return d.sto.konstrukcija==='ploce'?'Bočne ploče':'Noge'+(d.sto.pojas?' sa pojasom':' bez pojasa');
   var L=[[d.broj_polja,'polja'],[d.broj_polica,'polica'],[d.broj_fioka,'fioka'],[d.broj_vrata,'vrata'],[d.broj_klizna,'kliznih krila'],[d.broj_sipki,'šipki']].filter(function(x){return x[0]>0}).map(function(x){return x[0]+' '+x[1]});return L.join(', ')};
 function fmtN(v){return String(Math.round(v*100)/100).replace('.',',')}
 /* detalji elementa (isti kao nekadašnji pregled): koristi ih lista elemenata */
 window.zsDetailRows=function(d){var u=d.dimenzije.jedinica,rows=el_('div','pv-rows');
   function row(k,v){var r=el_('div','pv-row');r.appendChild(el_('span','pv-k',k));r.appendChild(el_('span','pv-v',v));return r}
      rows.appendChild(row('Tip',d.tip==='Radni sto'?'Sto':d.tip));if(d.preset)rows.appendChild(row('Gotov model',d.preset));
      rows.appendChild(row('Mere (Š × V × D)',fmtN(d.dimenzije.sirina)+' × '+fmtN(d.dimenzije.visina)+' × '+fmtN(d.dimenzije.dubina)+' '+u));
      rows.appendChild(row(d.lebdeca||d.mozaik?'Montaža':d.sto?'Konstrukcija':'Kako stoji',d.lebdeca||d.mozaik?'Na zid, skriveni nosači / vešalice':d.sto?(d.sto.konstrukcija==='ploce'?'Bočne ploče':'Noge'+(d.sto.pojas?' sa pojasom':' bez pojasa')):d.kako_stoji));
      if(d.visina_sokle_mm)rows.appendChild(row('Visina sokle / nogica',fmtN(u==='cm'?d.visina_sokle_mm/10:d.visina_sokle_mm)+' '+u));
      rows.appendChild(row('Debljina ploče',d.debljina_ploce));
      var L=[[d.broj_polja,'polja'],[d.broj_polica,'polica'],[d.broj_fioka,'fioka'],[d.broj_vrata,'vrata na šarke'],[d.broj_klizna,'kliznih krila'],[d.broj_ogledala,'ogledala na vratima'],[d.broj_staklena,'staklenih vrata'],[d.broj_sipki,'šipki za garderobu'],[d.broj_push,'otvaranja bez ručice']].filter(function(x){return x[0]>0}).map(function(x){return x[0]+' '+x[1]});
      if(d.kuhinja&&d.kuhinja.raspored){var KR=d.kuhinja.raspored,ku=d.dimenzije.jedinica==='cm'?10:1;
        var KH=d.kuhinja,mw=KR.zid.od>1?' (zid '+KR.zid.redni+' od '+KR.zid.od+')':({jedan:'',prvi:' (prvi zid)',drugi:' (drugi zid)',treci:' (treći zid)'}[KR.zid.uloga]||'');
        if(KH.oblik&&KR.zid.od>1)rows.appendChild(row('Oblik kuhinje',KH.oblik+(KH.uglovi_deg&&KH.uglovi_deg.length?', uglovi između zidova: '+KH.uglovi_deg.join('°, ')+'°':'')));
        if(KH.ostrvo){var KO=KH.ostrvo,ko=[];if(KO.sudopera)ko.push('sudopera');if(KO.ploca)ko.push('ploča za kuvanje'+(KO.napa?' sa napom':''));if(KO.sudomasina)ko.push('sudomašina');if(KO.gornji_red)ko.push('gornji red');rows.appendChild(row('Ostrvo',fmtN(KO.duzina_mm/ku)+(KO.dubina_mm?' × '+fmtN(KO.dubina_mm/ku):'')+' '+u+(KO.sedenje?', sedenje (prepust '+KO.prepust_mm+' mm)':'')+(ko.length?', '+ko.join(', '):'')+(KO.prolaz_mm?', prolaz '+KO.prolaz_mm+' mm':'')+(KO.napomena?'. '+KO.napomena:'')))}
        rows.appendChild(row('Zid kuhinje',fmtN(KR.zid.sirina_mm/ku)+' × '+fmtN(KR.zid.visina_mm/ku)+' '+u+mw));
        rows.appendChild(row('Elementi',KR.donji.length+' donjih, '+KR.visoki.length+' visokih, '+KR.gornji.length+' gornjih'));
        if(KR.ugao&&(KR.ugao.levo||KR.ugao.desno))rows.appendChild(row('Ugaoni element','na '+(KR.ugao.levo&&KR.ugao.desno?'oba kraja zida':KR.ugao.levo?'levom kraju zida':'desnom kraju zida')+((KR.ugao.levo&&KR.ugao.levo_deg)?', ugao '+KR.ugao.levo_deg+'°'+((KR.ugao.desno&&KR.ugao.desno_deg)?' / '+KR.ugao.desno_deg+'°':''):((KR.ugao.desno&&KR.ugao.desno_deg)?', ugao '+KR.ugao.desno_deg+'°':''))));
        else if(KR.ugao&&KR.ugao.strana)rows.appendChild(row('Ugaoni (L) element','na '+(KR.ugao.strana==='levo'?'levom':'desnom')+' kraju zida'));
        if(d.kuhinja.aparati&&d.kuhinja.aparati.length)rows.appendChild(row('Aparati',d.kuhinja.aparati.join(', ')))}
      if(!d.sto&&!d.lebdeca&&!d.mozaik)rows.appendChild(row('Raspored',L.length?L.join(', '):'—'));
      if(d.lebdeca)rows.appendChild(row('Lebdeće police',d.lebdeca.broj+' kom, debljina '+d.lebdeca.debljina_mm+' mm'+(d.lebdeca.lepljena?' (dve lepljene ploče od '+d.lebdeca.debljina_mm/2+' mm)':' (jedna ploča)')+', raspored: '+({lin:'iste dužine',kra:'kraće ka vrhu',cik:'cik-cak',step:'stepenice',asi:'različite dužine'}[d.lebdeca.raspored]||d.lebdeca.raspored)+(d.lebdeca.lamele?', sa lamelama':'')));
      if(d.dekor)rows.appendChild(row('Dekor',d.dekor));
      if(d.ploca_opis)rows.appendChild(row(d.tip==='Kuhinja'?'Radna ploča':'Gornja ploča',d.ploca_opis));
      if(d.klizaci)rows.appendChild(row('Klizači za fioke',KLIZ[d.klizaci]));
      if(d.dno_fioke)rows.appendChild(row('Dno fioke',DNO[d.dno_fioke]));
      if(d.sarke)rows.appendChild(row('Šarke',SARKE[d.sarke]));
      if(/nogic/i.test(d.kako_stoji||'')||(d.kuhinja&&d.kuhinja.raspored&&d.kuhinja.raspored.mere&&d.kuhinja.raspored.mere.postolje==='nogice'))rows.appendChild(row('O nogicama','Ukupna visina zavisi od nogica. Prvo izaberite i pogledajte nogice (visinu i raspon podešavanja), pa proverite visinu na mestu gde element stoji.'));
      var HRL=window.zsHandleList?window.zsHandleList(d):[];
      if(!d.sto&&!d.lebdeca&&!d.mozaik)rows.appendChild(row('Otvaranje',d.broj_push>0?d.broj_push+' bez ručice (push), ostalo sa ručicama':'Sa ručicama'));
      if(HRL.length)rows.appendChild(row('Ručke',HRL.join(', ')));
      if(window.ZSRucke&&!d.sto&&!d.lebdeca&&!d.mozaik)rows.appendChild(row('O ručkama',window.ZSRucke.NAPOMENA));
      if(d.dodatno&&d.dodatno.length)rows.appendChild(row('Dodatno',d.dodatno.join(', ')));
      if(d.opis)rows.appendChild(row('Opis i želje',d.opis));
      if(d.komentar)rows.appendChild(row('Napomena',d.komentar));
   return rows};
 function renderList(){
   listEl.textContent='';var it=window.zsCollectItems?window.zsCollectItems().data:[],all=panels.querySelectorAll('.item-panel');
   all.forEach(function(p,i){if(p.dataset.conf!=='1')return;
     var d=it.filter(function(x){return x.redni_broj===i+1})[0],n=p.dataset.item,c=el_('div','el-card'),th=el_('div','el-thumb'),inf=el_('div','el-info'),ac=el_('div','el-act');
     var nm=p.querySelector('[data-field="name"]'),title=(nm&&nm.value.trim())||'Element '+(i+1);
     if(d)th.innerHTML=window.zsThumb(d,170,140);
     inf.appendChild(el_('strong',null,title));
     if(d)inf.appendChild(window.zsDetailRows(d));
     var eb=el_('button','btn btn-o','Izmeni'),db=el_('button','btn btn-o el-del','Obriši');eb.type=db.type='button';eb.setAttribute('data-el-edit',n);db.setAttribute('data-el-del',n);eb.setAttribute('aria-label','Izmeni: '+title);db.setAttribute('aria-label','Obriši: '+title);
     ac.appendChild(eb);ac.appendChild(db);c.appendChild(th);c.appendChild(inf);c.appendChild(ac);listEl.appendChild(c)})}
 function showList(scroll){panels.querySelectorAll('.item-panel').forEach(function(x){x.classList.remove('on')});setMode('list');renderList();sync();
   if(scroll){var h=step2&&step2.querySelector('h3');try{(h||step2).scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}}
 window.zsShowList=showList;
 listEl.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
   var ed=b.getAttribute('data-el-edit'),dl=b.getAttribute('data-el-del');
   if(ed){activate(+ed);var pe=panels.querySelector('.item-panel.on');if(pe)try{pe.scrollIntoView({behavior:'smooth',block:'start'})}catch(x){}}
   else if(dl){var p=panels.querySelector('.item-panel[data-item="'+dl+'"]');if(p)removePanel(p,true)}});
 function removePanel(p,ask){var nm=p.querySelector('[data-field="name"]'),lbl=(nm&&nm.value.trim())||'element';
   if(ask&&!confirm('Obrisati „'+lbl+'“ iz narudžbine?'+(window.ZSOblik&&ZSOblik.wallsOf(p)>1?'\n\nOvo je zid kuhinje: oblik kuhinje će se prilagoditi preostalim zidovima.':'')))return;
   if(window.ZSOblik)ZSOblik.left(p);
   var tb=tabs.querySelector('[data-item="'+p.dataset.item+'"]');if(tb)tb.remove();p.remove();
   var rest=panels.querySelectorAll('.item-panel');
   if(!rest.length){create();return}
   var un=Array.prototype.filter.call(rest,function(x){return x.dataset.conf!=='1'})[0];
   if(un)activate(+un.dataset.item);else showList();
   sync();if(window.zsRefresh)window.zsRefresh()}
 window.zsAddItem=function(){if(window.zsGoStep)window.zsGoStep(1,true);create()};

 function create(){
   if(panels.querySelectorAll('.item-panel').length>=MAX)return;
   count++;var n=count;
   var tab=document.createElement('button');tab.type='button';tab.className='tab';tab.dataset.item=n;tab.setAttribute('role','tab');tab.setAttribute('aria-selected','false');tab.textContent='Element '+n;tab.addEventListener('click',function(){activate(n)});tabs.appendChild(tab);
   var panel=document.createElement('div');panel.className='item-panel';panel.dataset.item=n;
   panel.innerHTML=
    '<div class="item-head wide"><strong><span class="cnt ih-cnt"></span><span class="ih-t">Element '+n+'</span></strong><button class="btn remove-item" type="button" data-remove="'+n+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>Obriši element</button></div>'+
    '<div class="tipbox wide" data-tipbox data-ph="1"><span class="lt">Šta pravite?<i class="rq">*</i></span><div class="tipcards" role="radiogroup" aria-label="Tip elementa">'+tipCards()+'</div><span class="fe"></span></div>'+
    '<select data-field="type" name="item_'+n+'_type" hidden aria-hidden="true" tabindex="-1"><option value="">—</option><option value="Plakar">Plakar</option><option value="Komoda / cipelarnik">Komoda / cipelarnik</option><option value="Kuhinja">Kuhinja</option><option value="TV komoda / polica">TV komoda / polica</option><option value="Radni sto">Radni sto</option><option value="Regal / biblioteka">Regal / biblioteka</option><option value="Police">Police</option><option value="Ormarić za kupatilo">Ormarić za kupatilo</option><option value="Vitrina / servant">Vitrina / servant</option><option value="Garderober / hodnik">Garderober / hodnik</option></select>'+
    '<div class="kshape wide" data-kshape data-ph="2" hidden></div>'+
    '<div class="kauto wide" data-krasp data-ph="2" hidden></div>'+
    '<div class="presets wide" data-presets data-ph="2" hidden><span class="lt">Izaberite najbliži gotov model, pa sve možete da promenite</span><div class="pcards" data-pcards></div></div>'+
    '<div class="item-rest" data-rest hidden>'+
    '<details class="wide namebox" data-namebox data-ph="3"><summary>Naziv elementa: <b data-nm>Element '+n+'</b> <span>(promeni)</span></summary><label>Naziv elementa<input data-field="name" maxlength="100" name="item_'+n+'_name" value="Element '+n+'" placeholder="npr. TV komoda u dnevnoj sobi"></label></details>'+
    '<fieldset class="fs wide" data-ph="3"><legend>Dimenzije elementa (Š × V × D), obavezno</legend><div class="dims"><label><span class="lt">Širina<i class="rq">*</i></span><input data-field="width" name="item_'+n+'_width" type="number" inputmode="decimal" step="any" min="0" placeholder="'+(ZSJed.get()==='cm'?240:2400)+'"><span class="fe"></span></label><label><span class="lt">Visina<i class="rq">*</i></span><input data-field="height" name="item_'+n+'_height" type="number" inputmode="decimal" step="any" min="0" placeholder="'+(ZSJed.get()==='cm'?260:2600)+'"><span class="fe"></span></label><label><span class="lt">Dubina<i class="rq">*</i></span><input data-field="depth" name="item_'+n+'_depth" type="number" inputmode="decimal" step="any" min="0" placeholder="'+(ZSJed.get()==='cm'?60:600)+'"><span class="fe"></span></label><label hidden>Jedinica<select data-field="unit" name="item_'+n+'_unit"><option value="cm"'+(ZSJed.get()==='cm'?' selected':'')+'>cm</option><option value="mm"'+(ZSJed.get()==='mm'?' selected':'')+'>mm</option></select></label></div></fieldset>'+
    '<label data-cabonly data-ph="3">Kako stoji<select data-field="position" name="item_'+n+'_position"><option value="Nisam siguran/na, predložite">Nisam siguran/na, predložite</option><option value="Na podu, sa soklom">Na podu, sa soklom</option><option value="Na nogicama">Na nogicama</option><option value="Viseći na zid">Viseći na zid</option><option value="Ugradni u nišu">Ugradni u nišu</option></select></label>'+
    '<label data-ph="3">Debljina ploče (dekor potvrdite uživo u radnji)<select data-field="board" name="item_'+n+'_board"><option value="18 mm (standard)">18 mm (standard)</option><option value="16 mm">16 mm</option><option value="25 mm">25 mm</option><option value="Ne znam, predložite">Ne znam, predložite</option></select></label>'+
    '<label data-soklaf data-ph="3" hidden><span class="lt">Visina sokle / nogica (<span data-sunit>mm</span>)</span><input data-field="sokla" name="item_'+n+'_sokla" type="number" inputmode="decimal" min="0" step="any" placeholder="5"><span class="fe"></span></label>'+
    '<fieldset class="fs wide" data-sto data-ph="3" hidden><legend>Konstrukcija stola</legend><div class="sto-wrap"><div class="sto-draw" data-sto-draw></div><div class="sto-opt"><label>Oslonac<select data-field="sto_kon" name="item_'+n+'_sto_kon"><option value="noge">Noge (radni, pisaći sto)</option><option value="ploce">Bočne ploče (trpezarijski sto)</option></select></label><label class="chk" data-sto-pojas><input type="checkbox" data-field="sto_pojas" name="item_'+n+'_sto_pojas" checked> Pojas (okvir) ispod ploče</label><fieldset class="chips" style="border:0;padding:0;margin:8px 0 0"><legend>Dodatno za sto</legend><label><input type="checkbox" data-field="extra" name="item_'+n+'_extra" value="Rupa za kablove"> Rupa za kablove</label><label><input type="checkbox" data-field="extra" name="item_'+n+'_extra" value="Fioka ispod ploče"> Fioka ispod ploče</label><label><input type="checkbox" data-field="extra" name="item_'+n+'_extra" value="Zaštitna ploča pozadi"> Zaštitna ploča pozadi</label></fieldset><p class="note" style="margin:8px 0 0">Crtež je shema, mere ploče su one koje ste upisali iznad. Dodatke ćemo ubaciti pri crtanju.</p></div></div></fieldset>'+
    '<fieldset class="fs wide" data-lbf data-ph="3" hidden><legend>Lebdeće police</legend><div class="sto-wrap"><div class="sto-draw" data-lb-draw style="max-width:300px"></div><div class="sto-opt"><label>Broj polica<select data-field="lb_n" name="item_'+n+'_lb_n">'+[1,2,3,4,5,6,7,8,9,10].map(function(k){return '<option value="'+k+'">'+k+'</option>'}).join('')+'</select></label><label>Raspored<select data-field="lb_ras" name="item_'+n+'_lb_ras"><option value="lin">Iste dužine, jedna iznad druge</option><option value="kra">Sve kraće ka vrhu</option><option value="cik">Cik-cak: naizmenično levo i desno</option><option value="step">Stepenice naviše udesno</option><option value="asi">Različite dužine, uz levu ivicu</option></select></label><label>Izvedba police<select data-field="lb_dbl" name="item_'+n+'_lb_dbl"><option value="1">Dve lepljene ploče (masivniji izgled)</option><option value="0">Jedna ploča</option></select></label><label>Rebrasta pozadina (panel sa lamelama)<select data-field="lb_lam" name="item_'+n+'_lb_lam"><option value="0">Ne</option><option value="1">Da</option></select></label><p class="note" style="margin:8px 0 0">Debljina police se računa od debljine ploče koju ste izabrali iznad: jedna ploča ili dve zalepljene. Police vise na skrivenim nosačima, bez vidljivih šrafova. Širina je dužina najduže police, visina je cela grupa (za jednu policu visina je debljina police i upisuje se sama). Panel sa lamelama je malo širi i viši od polica.</p></div></div></fieldset>'+
    '<fieldset class="fs wide" data-mzf data-ph="3" hidden><legend>Mozaik okvira</legend><div class="sto-wrap"><div class="sto-draw" data-mz-draw style="max-width:300px"></div><div class="sto-opt"><p class="note" style="margin:0">Kutije dele zajedničke zidove i kače se na zid kao jedan komad. Mere iznad su spoljašnje mere cele grupe, kutije se razmeravaju srazmerno. Za drugačiji oblik izaberite drugi model iznad ili nam opišite svoj u napomeni.</p></div></div></fieldset>'+
    '<fieldset class="fs wide" data-cab data-ph="4"><legend>Raspored elementa, obavezno</legend><p class="note" style="margin:0 0 10px">Mere ste već upisali, pa na crtežu fronta složite raspored: polja (vertikalne pregrade), police, fioke, šipku i vrata. Ništa ne morate da brojite, brojevi se računaju sami i od njih se računa konačna cena.</p><div data-rsp-host></div><div class="cnt-grid" style="margin-top:14px">'+
    '<label hidden data-derived><span class="lt">Vertikalna polja (pregrade)<i class="rq">*</i></span><input data-field="n_polja" name="item_'+n+'_n_polja" type="number" inputmode="numeric" min="1" max="12" step="1" placeholder="1"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Police<i class="rq">*</i></span><input data-field="n_police" name="item_'+n+'_n_police" type="number" inputmode="numeric" min="0" max="30" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Fioke<i class="rq">*</i></span><input data-field="n_fioke" name="item_'+n+'_n_fioke" type="number" inputmode="numeric" min="0" max="20" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Vrata na šarke (krila)<i class="rq">*</i></span><input data-field="n_vrata" name="item_'+n+'_n_vrata" type="number" inputmode="numeric" min="0" max="12" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Klizna vrata (krila)<i class="rq">*</i></span><input data-field="n_klizna" name="item_'+n+'_n_klizna" type="number" inputmode="numeric" min="0" max="8" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Ogledala na vratima<i class="rq">*</i></span><input data-field="n_ogledala" name="item_'+n+'_n_ogledala" type="number" inputmode="numeric" min="0" max="8" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Staklena vrata (krila)<i class="rq">*</i></span><input data-field="n_staklena" name="item_'+n+'_n_staklena" type="number" inputmode="numeric" min="0" max="8" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-hide><span class="lt">Izvlačni elementi (korpa, nosač)<i class="rq">*</i></span><input data-field="n_izvlacni" name="item_'+n+'_n_izvlacni" type="number" inputmode="numeric" min="0" max="10" step="1" placeholder="0" value="0"><span class="fe"></span></label>'+
    '<label hidden data-derived><span class="lt">Šipke za garderobu<i class="rq">*</i></span><input data-field="n_sipke" name="item_'+n+'_n_sipke" type="number" inputmode="numeric" min="0" max="6" step="1" placeholder="0"><span class="fe"></span></label>'+
    '<label hidden data-hide><span class="lt">LED osvetljenje (kom)<i class="rq">*</i></span><input data-field="n_led" name="item_'+n+'_n_led" type="number" inputmode="numeric" min="0" max="6" step="1" placeholder="0" value="0"><span class="fe"></span></label>'+
    '<label hidden data-hide><span class="lt">Bez ručica (kom)<i class="rq">*</i></span><input data-field="n_push" name="item_'+n+'_n_push" type="number" inputmode="numeric" min="0" max="60" step="1" placeholder="0" value="0"><span class="fe"></span></label></div></fieldset>'+
    '<fieldset class="fs wide" data-kuhdraw data-ph="4" hidden><legend>Zid kuhinje: raspored po izgledu, obavezno</legend><p class="note" style="margin:0 0 10px">Popunite zid po frontovima: donji, gornji i visoki elementi (frižider, kolona). Ugaoni element se sam postavlja tamo gde se zid spaja sa drugim zidom. Svaki zid crtate u svom elementu.</p><div data-kh-host></div></fieldset>'+
    '<div class="wide" data-ph="4"><label data-klizbox hidden>Klizači za fioke (od vrste zavise mere fioka)<select data-field="klizaci" name="item_'+n+'_klizaci"></select></label>'+
    '<label data-dnobox hidden>Dno fioke<select data-field="dno_fioke" name="item_'+n+'_dno_fioke"><option value="hdf">HDF 3 mm (standardno)</option><option value="iv">Ploča kao ostatak elementa (čvršće dno)</option></select></label>'+
    '<label data-sarbox hidden>Šarke na vratima<select data-field="sarke" name="item_'+n+'_sarke"><option value="soft">Sa usporivačem, vrata se tiho zatvaraju (preporuka)</option><option value="std">Standardne</option></select></label></div>'+
    '<fieldset class="fs wide" data-ph="4"><legend>Dekor ovog elementa, obavezno</legend><p class="dek-note"><strong>Želite li više dekora? Označite to sada.</strong> Od broja dekora zavisi na koliko ploča se seče. Ako tačnu boju još ne znate, dovoljno je da izaberete „Drugi dekor – biram kasnije“.</p><div class="dek-grid"><label><span class="lt">Korpus<i class="rq">*</i></span><select data-field="dk_korpus" name="item_'+n+'_dk_korpus"></select></label><label data-dkfront>Frontovi (vrata i fioke)<select data-field="dk_front" name="item_'+n+'_dk_front"></select></label><label data-dkfront>Police i pregrade<select data-field="dk_unutra" name="item_'+n+'_dk_unutra"></select></label><label data-dkfioke>Kutije fioka<select data-field="dk_fioke" name="item_'+n+'_dk_fioke"></select></label><label data-dkledja>Leđa<select data-field="dk_ledja" name="item_'+n+'_dk_ledja"></select></label></div></fieldset>'+
    '<div class="wide" data-ph="4"><label data-plocabox hidden><span class="lt" data-plocat></span><select data-field="ploca" name="item_'+n+'_ploca"></select><span class="fe"></span></label></div>'+
    '<fieldset class="chips wide" data-ph="3"><legend>Dodatno za ovaj element</legend><label><input type="checkbox" data-field="extra" name="item_'+n+'_extra" value="Imam fotografiju / skicu"> Imam fotografiju / skicu</label><label><input type="checkbox" data-field="extra" name="item_'+n+'_extra" value="Nemam ideju, predložite mi rešenje"> Predložite mi rešenje</label></fieldset>'+
    '<div class="rdy wide" data-ready hidden></div>'+
    '<label class="wide" data-ph="3">Opis i želje<textarea data-field="description" name="item_'+n+'_description" placeholder="Sve što ne može da se nacrta: posebne mere polja, okov, razmaci, način spajanja i sve što vam je važno..."></textarea></label>'+
    '<label class="wide" data-ph="3">Komentar / napomena<textarea data-field="comment" name="item_'+n+'_comment" placeholder="Dodatne napomene za ovaj element..."></textarea></label>'+
    '</div>';
   panels.appendChild(panel);
   var name=panel.querySelector('[data-field="name"]');
   name.addEventListener('input',function(){var label=name.value.trim()||'Element '+n;tab.textContent=label.length>22?label.slice(0,20)+'…':label;panel.querySelector('.ih-t').textContent=label});
   function syncSokla(){var pos=panel.querySelector('[data-field="position"]').value,u=panel.querySelector('[data-field="unit"]').value||'mm',sl=panel.querySelector('[data-soklaf]');
     sl.hidden=!(panel.dataset.tip==='Kuhinja'||pos==='Na podu, sa soklom'||pos==='Na nogicama');sl.querySelector('[data-sunit]').textContent=u;sl.querySelector('input').placeholder=u==='mm'?'50':'5'}
   panel.addEventListener('change',syncSokla);syncSokla();

   if(window.ZSRaspored)ZSRaspored.mount(panel);else panel.querySelectorAll('[data-derived]').forEach(function(l){l.hidden=false});
   if(window.ZSKuhinja)ZSKuhinja.mount(panel);
   if(window.ZSOblik)ZSOblik.mount(panel);
   var RD=panel.querySelector('[data-ready]');
   function syncOpt(){}
   function ready(){var g=function(k){var x=panel.querySelector('[data-field="'+k+'"]');return x?String(x.value||'').trim():''};
     var feats=['n_polja','n_police','n_fioke','n_vrata','n_klizna','n_ogledala','n_staklena','n_izvlacni','n_sipke','n_led'].every(function(k){return g(k)!==''});
     var ex=Array.from(panel.querySelectorAll('[data-field="extra"]:checked')).map(function(x){return x.value});
     var sto=window.zsPlain(panel),L=[['Tip',!!panel.dataset.tip],['Mere',parseFloat(g('width'))>0&&parseFloat(g('height'))>0&&parseFloat(g('depth'))>0]].concat(sto?[]:[['Kako stoji',g('position').indexOf('Nisam')!==0],['Raspored',feats]]);
     var d=L.filter(function(x){return x[1]}).length;RD.innerHTML='<b>Spremnost elementa '+d+'/'+L.length+':</b>'+L.map(function(x){return '<span class="'+(x[1]?'y':'')+'">'+(x[1]?'✓ ':'○ ')+x[0]+'</span>'}).join('')}
   ['input','change','click'].forEach(function(t){panel.addEventListener(t,function(){setTimeout(function(){klizSync(panel);plocaSync(panel);dekSync(panel)},0)})});klizSync(panel);plocaSync(panel);dekSync(panel);
   panel.addEventListener('change',function(e){var k=e.target.dataset.field;if(k==='dk_korpus'||k==='dk_front'||k==='dk_unutra'||k==='dk_fioke'||k==='dk_ledja'){window.ZS_DEK=window.ZS_DEK||{};window.ZS_DEK[k]=e.target.value}});
   panel.addEventListener('change',function(e){if(e.target.dataset.field==='ploca'&&panel.dataset.tip==='Kuhinja')radnaZaSve(e.target.value)});
   panel.addEventListener('input',function(){syncOpt();ready()});panel.addEventListener('change',function(){syncOpt();ready()});syncOpt();ready();
   setupPanel(panel,name);wizardInit(panel);
   panel.querySelector('[data-remove]').addEventListener('click',function(){if(panels.querySelectorAll('.item-panel').length<=1)return;removePanel(panel,true)});
   activate(n);sync();if(window.zsRefresh)window.zsRefresh();
 }
 window.zsActivate=activate;
 /* za izbor oblika kuhinje: tihi dodatak/uklanjanje zida (bez prebacivanja na novi element) */
 window.ZSPanels={max:MAX,count:function(){return panels.querySelectorAll('.item-panel').length},
  create:function(){var cur=panels.querySelector('.item-panel.on'),before=panels.querySelectorAll('.item-panel').length;create();var all=panels.querySelectorAll('.item-panel');if(all.length<=before)return null;var np=all[all.length-1];if(cur&&cur!==np)activate(+cur.dataset.item);return np},
  remove:function(p){var tb=tabs.querySelector('[data-item="'+p.dataset.item+'"]');if(tb)tb.remove();p.remove();sync();if(window.zsRefresh)window.zsRefresh()},
  activate:function(p){activate(+p.dataset.item)},
  draw:function(p){var kd=p.querySelector('[data-kuhdraw]'),w=p.querySelector('[data-field="width"]');activate(+p.dataset.item,kd&&w&&w.value!==''?kd:null);try{p.scrollIntoView({behavior:'smooth',block:'start'})}catch(x){}}};
 add.addEventListener('click',function(){create();try{step2.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}});
 create();
 window.zsCollectItems=function(){
   var output=[],data=[],hasUrgent=false,problems=[],warnings=[];
   panels.querySelectorAll('.item-panel').forEach(function(panel,i){
     var get=function(k){var x=panel.querySelector('[data-field="'+k+'"]');return x?String(x.value||'').trim():''};
     var num=function(k){var v=parseFloat(get(k).replace(',','.'));return isNaN(v)?0:v};
     var title=get('name')||'Element '+(i+1),unit=get('unit')||'mm',w=num('width'),h=num('height'),d=num('depth');
     var description=get('description'),comment=get('comment');
     if(!get('type')){problems.push(title+': izaberite šta pravite.');return;}
     if(!(w>0&&h>0&&d>0)){problems.push(title+': unesite širinu, visinu i dubinu.');return;}
     var max=unit==='cm'?500:5000,min=unit==='mm'?10:0.5,maxW=get('type')==='Kuhinja'?max*1.6:max;
     if([w,h,d].some(function(v,ix){return v>(ix===0?maxW:max)||(v>0&&v<min)})){problems.push(title+': proverite dimenzije i jedinicu ('+unit+').');return;}
     var dims='Širina '+w+', Visina '+h+', Dubina '+d+' '+unit;
     var cv=function(k){var r=get(k);if(r==='')return null;var v=parseFloat(r.replace(',','.'));return isNaN(v)?null:Math.max(0,Math.round(v))};
     var C={polja:cv('n_polja'),police:cv('n_police'),fioke:cv('n_fioke'),vrata:cv('n_vrata'),klizna:cv('n_klizna'),ogledala:cv('n_ogledala'),staklena:cv('n_staklena'),izvlacni:cv('n_izvlacni'),sipke:cv('n_sipke'),led:cv('n_led'),push:cv('n_push')};
     var KL=klizSync(panel),PL=plocaSync(panel),DK=dekSync(panel),isK=get('type')==='Kuhinja',RS=window.ZSRaspored&&!window.zsPlain(panel)&&!isK?ZSRaspored.json(panel):null,push=(C.push||0)>0,features=[];
     [['police','Police'],['fioke','Fioke'],['vrata','Vrata na šarke'],['klizna','Klizna vrata'],['ogledala','Ogledalo na vratima'],['izvlacni','Izvlačni element'],['staklena','Staklena vrata'],['sipke','Šipka za garderobu'],['led','LED osvetljenje']].forEach(function(q){if(C[q[0]]>0)features.push(q[1])});
     if(push)features.push('Bez ručica (push)');
     var extras=Array.from(panel.querySelectorAll('[data-field="extra"]:checked')).map(function(x){return x.value;});
     if(extras.some(function(x){return x.indexOf('Hitno')===0}))hasUrgent=true;
     var side='',kuh=null,sokOn=get('position')==='Na podu, sa soklom'||get('position')==='Na nogicama',sokV=sokOn&&num('sokla')>0?num('sokla'):0,isSto=panel.dataset.kind==='sto',stoPojas=!!(panel.querySelector('[data-field="sto_pojas"]')||{}).checked;
     if(get('type')==='Kuhinja'){var KR=window.ZSKuhinja?ZSKuhinja.json(panel):null,KM=window.ZSKuhinja?ZSKuhinja.misc(panel):null,kmul=unit==='cm'?10:1;kuh={oblik:KM&&KM.zid==='treci'?'U':(KM&&(KM.zid==='prvi'||KM.zid==='drugi'||KM.ugao)?'L':'Ravna'),zidovi_mm:[Math.round(w*kmul)],aparati:KM?KM.aparati:[],raspored:KR};
       var OB=window.ZSOblik?ZSOblik.info(panel):null;if(OB){kuh.oblik=OB.oblik;kuh.format=3;kuh.zid_redni=OB.redni;kuh.zidova=OB.od;kuh.uglovi_deg=OB.uglovi;if(OB.ostrvo)kuh.ostrvo=OB.ostrvo;kuh.ugao_prema_prethodnom_deg=OB.prethodni;kuh.ugao_prema_sledecem_deg=OB.sledeci}}
     var bits=['ELEMENT '+(i+1)+': '+title,'Tip: '+get('type'),'Gotov model: '+(panel.dataset.preset||'po sopstvenoj meri'),'Dimenzije: '+dims,(isSto?'Konstrukcija: '+(get('sto_kon')==='ploce'?'bočne ploče':'noge'+(stoPojas?' sa pojasom':' bez pojasa')):panel.dataset.kind==='lebd'?'Lebdeće police: '+get('lb_n')+' kom, raspored '+get('lb_ras')+', debljina police '+(bMM(get('board'))*(get('lb_dbl')==='1'?2:1))+' mm ('+(get('lb_dbl')==='1'?'dve lepljene ploče':'jedna ploča')+')'+(get('lb_lam')==='1'?', sa lamelama':''):panel.dataset.kind==='moz'?'Mozaik okvira: '+(panel.dataset.preset||''):'Kako stoji: '+get('position')),'Visina sokle / nogica: '+(sokV?sokV+' '+unit:'nije navedeno'),'Debljina ploče: '+get('board'),'Sadržaj: polja '+C.polja+', polica '+C.police+', fioka '+C.fioke+', vrata '+C.vrata+', kliznih '+C.klizna+', ogledala '+C.ogledala+', staklenih '+C.staklena+', izvlačnih '+C.izvlacni+', šipki '+C.sipke+', LED '+C.led+', ručke: '+(push?C.push+' otvaranja bez ručice':'sva otvaranja sa ručicama'),'Dodatno: '+(extras.join(', ')||'nije navedeno'),'Opis i želje: '+(description||'nije navedeno'),'Komentar / napomena: '+(comment||'nije navedeno')];
     if(kuh&&kuh.zid_redni&&kuh.zidova>1)bits.splice(2,0,'Oblik kuhinje: '+kuh.oblik+', zid '+kuh.zid_redni+' od '+kuh.zidova+(kuh.uglovi_deg&&kuh.uglovi_deg.length?', uglovi između zidova: '+kuh.uglovi_deg.join('°, ')+'°':''));
     if(kuh&&kuh.ostrvo){var KO2=kuh.ostrvo;bits.splice(3,0,'Ostrvo u kuhinji: dužina '+KO2.duzina_mm+' mm'+(KO2.dubina_mm?', dubina '+KO2.dubina_mm+' mm':'')+(KO2.sedenje?', sedenje (prepust '+KO2.prepust_mm+' mm)':', bez sedenja')+', sudopera '+(KO2.sudopera?'da':'ne')+', ploča '+(KO2.ploca?'da':'ne')+(KO2.ploca?', napa '+(KO2.napa?'da':'ne'):'')+', sudomašina '+(KO2.sudomasina?'da':'ne')+', gornji red '+(KO2.gornji_red?'da':'ne')+(KO2.prolaz_mm?', prolaz '+KO2.prolaz_mm+' mm':'')+(KO2.oblik==='poluostrvo'?', poluostrvo uz zid '+KO2.poluostrvo_zid+' ('+KO2.poluostrvo_kraj+' kraj)':'')+(KO2.zadnja_strana&&KO2.zadnja_strana!=='panel'?', zadnja strana: '+({vrata:'vrata sa obe strane',police:'otvorene police',otvoreno:'otvoreno'}[KO2.zadnja_strana]||KO2.zadnja_strana):'')+(KO2.bocne_strane==='police'?', bočne otvorene police':'')+(KO2.napomena?', napomena: '+KO2.napomena:''))}
     if(KL)bits.push('Klizači za fioke: '+KLIZ[KL]);
     var dnS=panel.querySelector('[data-field="dno_fioke"]'),DN=KL&&dnS?dnS.value:'',srS=panel.querySelector('[data-field="sarke"]'),SR=srS&&!srS.closest('[data-sarbox]').hidden?srS.value:'';
     if(DN)bits.push('Dno fioke: '+DNO[DN]);if(SR)bits.push('Šarke: '+SARKE[SR]);
     if(PL.kuh&&!PL.v)problems.push(title+': izaberite radnu ploču.');
     if(PL.tekst)bits.push((PL.kuh?'Radna ploča: ':'Gornja ploča: ')+PL.tekst);
     if(!DK.korpus)problems.push(title+': izaberite dekor korpusa.');
     if(DK.tekst)bits.push('Dekor: '+DK.tekst);
     if(kuh&&kuh.raspored){var dkE=[],dkN=function(id){var q=(window.PLOCE||[]).filter(function(x){return x.id===id})[0];return q?q.naziv+' ('+q.sifra+')':id};[['donji','donji'],['visoki','visoki'],['gornji','gornji']].forEach(function(r){(kuh.raspored[r[0]]||[]).forEach(function(m){var o=m.opcije||{};if(!o.dekor_korpus&&!o.dekor_front)return;dkE.push(r[1]+' element '+m.redni+' ('+m.tip+', '+m.sirina_mm+' mm): '+(o.dekor_korpus?'korpus '+dkN(o.dekor_korpus):'')+(o.dekor_korpus&&o.dekor_front?', ':'')+(o.dekor_front?'frontovi '+dkN(o.dekor_front):''))})});if(dkE.length)bits.push('Poseban dekor po elementu: '+dkE.join('; '))}
     output.push(bits.join('\n'));
     var cnt=function(feat,k){return features.indexOf(feat)>-1&&num(k)>0?Math.round(num(k)):null};
     var rowObj={redni_broj:i+1,naziv:title,tip:get('type'),dimenzije:{sirina:w||null,visina:h||null,dubina:d||null,jedinica:unit},kako_stoji:get('position'),visina_sokle_mm:sokV?Math.round(sokV*(unit==='cm'?10:1)*10)/10:null,debljina_ploce:get('board'),sadrzi:features,dodatno:extras,opis:description,komentar:comment,broj_polica:C.police,broj_fioka:C.fioke,broj_vrata:C.vrata,broj_klizna:C.klizna,broj_ogledala:C.ogledala,broj_izvlacni:C.izvlacni,broj_staklena:C.staklena,broj_polja:C.polja,broj_sipki:C.sipke,broj_led:C.led,broj_push:C.push||0,klizaci:KL,dno_fioke:DN,sarke:SR,radna_ploca:PL.kuh?PL.v:'',gornja_ploca:PL.kuh?'':PL.v,ploca_opis:PL.tekst,dekor_korpus:DK.korpus,dekor_front:DK.front,dekor_unutra:DK.unutra,dekor_fioke:DK.fioke,dekor_ledja:DK.ledja,raspored:RS,raspored_nepotvrdjen:isK?!(kuh&&kuh.raspored):(!!window.ZSRaspored&&!window.zsPlain(panel)&&!RS),preset:panel.dataset.preset||'',sto:isSto?{konstrukcija:get('sto_kon')==='ploce'?'ploce':'noge',pojas:get('sto_kon')==='ploce'?false:stoPojas}:null,otvaranje:push?'Bez ručica (push)':'Sa ručicama',strana_sarki:features.indexOf('Vrata na šarke')>-1?side:'',kuhinja:kuh};
     if(panel.dataset.kind==='lebd')rowObj.lebdeca={broj:+get('lb_n')||1,raspored:get('lb_ras')||'lin',lepljena:get('lb_dbl')==='1',ploca_mm:bMM(get('board')),debljina_mm:bMM(get('board'))*(get('lb_dbl')==='1'?2:1),lamele:get('lb_lam')==='1'};
     if(panel.dataset.kind==='moz'){var mzp=(PRE[panel.dataset.tip]||[])[+panel.dataset.pi];if(mzp&&mzp.mz)rowObj.mozaik={sema:mzp.mz.m.slice(),sirine:mzp.mz.cr||null,visine:mzp.mz.rr||null}}
     if(!rowObj.raspored_nepotvrdjen)delete rowObj.raspored_nepotvrdjen;
     if(DK.tekst)rowObj.dekor=DK.tekst;
      if(window.ZSSmisao){var sm=ZSSmisao.proveri(rowObj);sm.err.forEach(function(m){problems.push(title+': '+m)});sm.warn.forEach(function(m){warnings.push(title+': '+m)})}
      data.push(rowObj);
   });
   return {text:output.join('\n\n--------------------\n\n'),data:data,problems:problems,warnings:warnings,urgent:hasUrgent,count:output.length};
 };
})();

var f=document.getElementById('f');
var TO='zavrnisam@gmail.com', PHONE=''; // za WhatsApp / Viber upišite broj bez + i razmaka, npr. '381601234567'
function qs(i){return document.getElementById(i)}
var fileName='',fileJson='',mailBody='',mailSub='';
function makeFile(){
  var types=['application/json','text/plain'];
  for(var i=0;i<types.length;i++){try{var f=new File([fileJson],fileName,{type:types[i]});if(!navigator.canShare||navigator.canShare({files:[f]}))return f}catch(e){}}
  return null;
}
function canShareFile(f){try{return !!(f&&navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){return false}}
function downloadFile(){
  var u=URL.createObjectURL(new Blob([fileJson],{type:'application/json'})),a=document.createElement('a');
  a.href=u;a.download=fileName;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);
}
/* ===== Supabase: upit se upisuje u bazu, fajl ide u privatni bucket 'upiti' (klijent / narudžbina) ===== */
var SB_URL='https://mlamsgpxlrubhvfnglkm.supabase.co',SB_KEY='sb_publishable_KmlPMqAgl9x_h7R7Rx9c7A_8aZdAH3_';
function sb(path,opts){
  opts=opts||{};opts.headers=Object.assign({'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY},opts.headers||{});
  var c=window.AbortController?new AbortController():null,t=c?setTimeout(function(){c.abort()},25000):0;if(c)opts.signal=c.signal;
  return fetch(SB_URL+path,opts).then(function(r){clearTimeout(t);return r},function(e){clearTimeout(t);throw e});
}
function rpc(fn,args){
  return sb('/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)}).then(function(r){
    return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.message)||('HTTP '+r.status));return j});
  });
}
function uploadFile(path,json){
  var enc=path.split('/').map(encodeURIComponent).join('/');
  return sb('/storage/v1/object/upiti/'+enc,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'false'},body:new Blob([json],{type:'application/json'})}).then(function(r){
    if(!r.ok)throw new Error('upload '+r.status);
  });
}
function resetSend(){
  var b=f.querySelector('button[type=submit]');b.disabled=false;b.textContent='Naručite';
}
function procenaHtml(p){
  if(!p||!p.stavke||!p.stavke.length)return '';
  var F=window.ZSCene.fmt,R=p.valuta||'RSD',h='<b>Okvirna cena crtanja po elementu</b><div class="note" style="margin:4px 0 8px">Procena iz cenovnika sa sajta. Konačna cena se pojavljuje kad su popunjena sva polja koja je određuju.</div><table style="width:100%;border-collapse:collapse;font-size:.95em">';
  p.stavke.forEach(function(s){
    h+='<tr><td style="padding:3px 0">'+String(s.naziv).replace(/[&<>]/g,'')+'</td><td style="text-align:right;white-space:nowrap">'+
      (s.nema?'<i>potrebne mere</i>':(p.akcija?'<del style="opacity:.6">'+F(s.od)+' – '+F(s['do'])+'</del> <b>'+F(s.akcija_od)+' – '+F(s.akcija_do)+'</b>':'<b>'+F(s.od)+' – '+F(s['do'])+'</b>')+' '+R)+'</td></tr>'});
  var t=p.ukupno;
  h+='<tr><td style="padding-top:6px;border-top:1px solid currentColor"><b>Ukupno</b>'+(p.popust?' <small>(uračunat popust '+p.popust+'% na količinu)</small>':'')+'</td><td style="text-align:right;white-space:nowrap;padding-top:6px;border-top:1px solid currentColor">'+
    (p.akcija?'<del style="opacity:.6">'+F(t.od)+' – '+F(t['do'])+'</del><br><b>'+F(t.akcija_od)+' – '+F(t.akcija_do)+' '+R+'</b>':'<b>'+F(t.od)+' – '+F(t['do'])+' '+R+'</b>')+'</td></tr></table>';
  if(p.akcija)h+='<div class="note" style="margin-top:6px">'+p.akcija.naziv+' −'+p.akcija.procenat+'%'+(p.akcija['do']?' važe do '+p.akcija['do'].split('-').reverse().join('.')+'.':'')+'</div>';
  return h}
function showOk(title,help,mailOptions,uid,pay){
  var ok=qs('ok'),sh=qs('s-share');
  var pe=qs('s-procena'),ph=window.ZSCene&&uid?(window.ZS_FINAL||''):'';pe.hidden=!ph;pe.innerHTML=ph;
  ok.querySelector('strong').textContent=title;qs('s-help').textContent=help;
  var up=qs('s-uplata'),ks=qs('s-koraci'),U=pay&&window.ZS_UPL&&window.ZSUplata?window.ZS_UPL:null;
  up.hidden=ks.hidden=!U;
  if(U){ZSUplata.render(up,{uid:U.uid,iznos:U.avans,naslov:'Uplatite avans (50%)'});
    var dd=U.datum?String(U.datum).split('-').reverse().join('.')+'.':'';
    ks.textContent='Čim uplata bude evidentirana, krećemo sa crtanjem i vaša narudžbina ulazi u red čekanja. Uplate evidentiramo radnim danima, a vikendom ne radimo, pa uplata iz vikenda važi od ponedeljka.'+(dd?' Ako avans bude evidentiran '+(U.zadrziDan?'do '+U.zadrzi:'danas ('+U.zadrzi+')')+', rok za crtež je do '+dd:'')+' Svaki sledeći dan bez uplate narudžbina se pomera nazad u redu, a kad avans bude evidentiran, mesto se zaključava. Rok se računa u radnim danima.'}
  ok.querySelector('.send').hidden=!mailOptions;
  qs('s-mail').hidden=qs('s-gm').hidden=!mailOptions;qs('s-dl').hidden=!mailOptions;
  sh.hidden=!mailOptions||!canShareFile(makeFile());
  qs('s-idbox').hidden=!uid;if(uid){qs('s-id').textContent=uid;qs('s-copy').textContent='Kopiraj broj';var rl=qs('s-red');if(rl)rl.href='red.html?id='+encodeURIComponent(uid)}
  /* narudžbina je poslata: sklanjamo formu i uvod, ostaje samo potvrda sa brojem, uplatom i sledećim koracima */
  var poslata=!!(uid&&pay);
  document.querySelector('.contact').classList.toggle('poslato',poslata);
  f.classList.toggle('poslato',poslata);
  var nv=qs('s-nova');if(nv)nv.hidden=!poslata;
  ok.classList.add('show');
  if(poslata){window.scrollTo({top:0,behavior:'smooth'})}else ok.scrollIntoView({behavior:'smooth',block:'nearest'});
}
/* mejl potvrda sa brojem narudžbine i podacima za uplatu; ako ne uspe, ništa se ne prikazuje (broj i uplata su već na ekranu) */
function mejlPotvrda(payload){
  var box=qs('s-mejl');if(!box)return;
  var em=payload.klijent.email;
  box.textContent='Šaljemo potvrdu sa brojem narudžbine i podacima za uplatu na '+em+'…';box.hidden=false;
  var c=window.AbortController?new AbortController():null,t=c?setTimeout(function(){c.abort()},20000):0;
  fetch(SB_URL+'/functions/v1/posalji-potvrdu',{method:'POST',signal:c?c.signal:undefined,headers:{'Content-Type':'application/json','apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY},body:JSON.stringify({uid:payload.id})})
   .then(function(r){clearTimeout(t);return r.json()}).then(function(j){
     if(j&&j.ok&&j.poslato)box.textContent='Poslali smo potvrdu sa brojem narudžbine i podacima za uplatu na '+em+'. Ako je nema, proverite spam.';
     else if(j&&j.ok)box.textContent='Potvrda je već poslata na '+em+'. Ako je nema, proverite spam.';
     else throw 0;
   }).catch(function(){clearTimeout(t);box.textContent='Potvrdu mejlom nismo uspeli da pošaljemo na '+em+'. Broj narudžbine i podaci za uplatu su na ovoj stranici, a javljamo vam se i mejlom.'})}
/* isti naziv elementa (u narudžbini ili u ranijim narudžbinama klijenta): preimenujemo sami ("Kuhinja" → "Kuhinja 2") i šaljemo ponovo, klijenta ne gnjavimo */
var AUTO_REN={n:0};
function autoPreimenuj(dups,postojeci){
  if(AUTO_REN.n>=8||!dups||!dups.length)return false;
  var norm=function(s){return String(s||'').trim().replace(/\s+/g,' ').toLowerCase()},want={},seen={},used={},did=false;
  dups.forEach(function(d){want[norm(d)]=1});
  var inputs=Array.from(document.querySelectorAll('.item-panel')).map(function(p){return p.querySelector('[data-field="name"]')}).filter(Boolean);
  inputs.forEach(function(i){used[norm(i.value)]=1});
  inputs.forEach(function(inp){
    var cur=String(inp.value).trim().replace(/\s+/g,' '),key=norm(cur);
    if(!want[key])return;
    var keep=!postojeci&&!seen[key];seen[key]=1;
    if(keep)return;
    var base=cur,k=2;
    if(inp.dataset.zsBase&&key===norm(inp.dataset.zsBase+' '+inp.dataset.zsK)){base=inp.dataset.zsBase;k=(+inp.dataset.zsK)+1}
    var nn=base+' '+k;
    while(used[norm(nn)]){k++;nn=base+' '+k}
    used[norm(nn)]=1;
    inp.value=nn;inp.dataset.zsBase=base;inp.dataset.zsK=k;did=true;
    inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));
  });
  if(!did)return false;
  AUTO_REN.n++;
  /* posle resetSend() iz tekućeg lanca, da dugme ostane zaključano dok traje novo slanje */
  setTimeout(function(){f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}))},0);
  return true;
}
function autoPreimenNapomena(){
  var out=[];document.querySelectorAll('.item-panel [data-field="name"]').forEach(function(i){if(i.dataset.zsBase&&String(i.value).trim())out.push('„'+i.dataset.zsBase+'“ vodimo kao „'+String(i.value).trim()+'“')});
  return out.length?'Da se elementi ne pomešaju, preimenovali smo: '+out.join(', ')+'. ':''}
function dupFail(dups,postojeci){
  var norm=function(s){return String(s||'').trim().replace(/\s+/g,' ').toLowerCase()},first=null;
  var want=dups.map(norm);
  document.querySelectorAll('.item-panel').forEach(function(p){
    var inp=p.querySelector('[data-field="name"]'),hit=inp&&want.indexOf(norm(inp.value))>-1;
    inp.closest('label').classList.toggle('bad',!!hit);
    if(hit&&!first){first=p;}
  });
  var list=dups.map(function(d){return '„'+d+'“'}).join(', ');
  qs('err').textContent=(postojeci
    ?'Po email adresi vidimo da ste već naš klijent, a '+(dups.length>1?'elementi ':'element ')+list+' već '+(dups.length>1?'postoje':'postoji')+' u vašim ranijim narudžbinama.'
    :'U narudžbini imate elemente sa istim nazivom: '+list+'.')
    +' Preimenujte ga (npr. dodajte „2“ ili sobu) pa pošaljite ponovo.';
  if(first){if(window.zsGoStep)window.zsGoStep(1,true);if(window.zsActivate)window.zsActivate(+first.dataset.item);var el=first.querySelector('[data-field="name"]'),dt=el.closest('details');if(dt)dt.open=true;el.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(function(){try{el.focus({preventScroll:true})}catch(x){}},250)}
}
/* ===== Slike: izbor, smanjivanje u pregledaču, slanje u bucket 'upiti-slike' (posle uspešnog upisa upita) ===== */
var SLIKE=[],SL_MAX=10,SL_PDF=5*1048576;
function fmtKB(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.round(n/1024)+' KB'}
function slSlug(n){return String(n).replace(/\.[^.]*$/,'').replace(/đ/gi,'dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'slika'}
function compressImg(file){return new Promise(function(res,rej){
  var u=URL.createObjectURL(file),im=new Image();
  im.onload=function(){URL.revokeObjectURL(u);
    var w=im.naturalWidth,h=im.naturalHeight,k=Math.min(1,1600/Math.max(w,h)),W=Math.round(w*k),H=Math.round(h*k),c=document.createElement('canvas');
    c.width=W;c.height=H;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(im,0,0,W,H);
    c.toBlob(function(b){b?res(b):rej(new Error('kompresija'))},'image/jpeg',.8)};
  im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('format'))};im.src=u})}
function slRender(){
  var box=qs('slike-list');box.innerHTML='';
  var st=qs('slike-status');if(st){var n=SLIKE.length;st.textContent=n?('Izabrano: '+n+' od '+SL_MAX):'Nijedan fajl nije izabran'}
  SLIKE.forEach(function(s,i){
    var d=document.createElement('div');d.style.cssText='display:flex;align-items:center;gap:10px;padding:4px 0';
    var t=document.createElement('span');t.style.flex='1';t.textContent=s.name+' ('+fmtKB(s.size)+')';
    var b=document.createElement('button');b.type='button';b.className='btn btn-o';b.style.cssText='width:auto;padding:4px 10px';b.textContent='Ukloni';
    b.onclick=function(){SLIKE.splice(i,1);slRender()};
    d.appendChild(t);d.appendChild(b);box.appendChild(d)})}
qs('slike').addEventListener('change',async function(){
  var inp=this,er=qs('slike-err'),msgs=[];er.hidden=true;
  for(var f of Array.from(inp.files)){
    if(SLIKE.length>=SL_MAX){msgs.push('Najviše '+SL_MAX+' fajlova.');break}
    try{
      if(f.type==='application/pdf'){
        if(f.size>SL_PDF){msgs.push(f.name+': PDF je veći od 5 MB.');continue}
        SLIKE.push({name:f.name,blob:f,type:'application/pdf',size:f.size,safe:slSlug(f.name)+'.pdf'});
      }else if(/^image\//.test(f.type)){
        var b=await compressImg(f);
        SLIKE.push({name:f.name,blob:b,type:'image/jpeg',size:b.size,safe:slSlug(f.name)+'.jpg'});
      }else msgs.push(f.name+': format nije podržan (slika ili PDF).');
    }catch(e){msgs.push(f.name+': ne mogu da pročitam fajl (probajte JPG ili PNG).')}
  }
  inp.value='';slRender();
  if(msgs.length){er.textContent=msgs.join(' ');er.hidden=false}
});
qs('s-copy').addEventListener('click',function(){
  var id=qs('s-id').textContent,b=this,done=function(){b.textContent='Kopirano'};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(id).then(done,function(){prompt('Kopirajte broj narudžbine:',id)});
  else prompt('Kopirajte broj narudžbine:',id)});
function uploadSlike(uid){
  var fail=[],p=Promise.resolve(),n=SLIKE.length,btn=f.querySelector('button[type=submit]');
  SLIKE.forEach(function(s,i){p=p.then(function(){
    btn.textContent='Šaljem slike '+(i+1)+'/'+n+'…';
    return sb('/storage/v1/object/upiti-slike/'+uid+'/'+encodeURIComponent((i+1)+'-'+s.safe),{method:'POST',headers:{'Content-Type':s.type,'x-upsert':'false'},body:s.blob}).then(function(r){if(!r.ok)throw new Error('slika '+r.status)})
  }).catch(function(){fail.push(s.name)})});
  return p.then(function(){return fail})}
function sendOnline(payload){
  var b=f.querySelector('button[type=submit]'),stage='proveri',names=payload.elementi.map(function(e){return e.naziv});
  b.disabled=true;b.textContent='Šaljem…';qs('ok').classList.remove('show');
  rpc('upit_proveri',{p_email:payload.klijent.email,p_nazivi:names}).then(function(c){
    if(c.duplikati&&c.duplikati.length){if(!autoPreimenuj(c.duplikati,c.postojeci))dupFail(c.duplikati,c.postojeci);return null}
    stage='upis';
    return rpc('posalji_upit',{p:payload}).then(function(r){try{var h=JSON.parse(localStorage.getItem('zs_sent')||'[]').filter(function(t){return Date.now()-t<3600000});h.push(Date.now());localStorage.setItem('zs_sent',JSON.stringify(h))}catch(x){}
      if(!r.ok){
        if(r.greska==='duplikat'){if(!autoPreimenuj(r.duplikati,r.postojeci))dupFail(r.duplikati,r.postojeci);return null}
        if(r.greska==='limit'){qs('err').textContent=r.poruka||'Previše narudžbina. Pokušajte kasnije ili pišite na zavrnisam@gmail.com.';return null}
        if(r.greska==='smisao'||r.greska==='podaci'){qs('err').textContent=(r.poruke&&r.poruke.length?r.poruke.join(' '):(r.poruka||'Proverite unete podatke.'));return null}
        throw new Error(r.greska||'greska')}
      stage='fajl';
      /* lokacija u oblaku ide u sam fajl: lokalni folder u studiju dobija isti broj narudžbine */
      payload.lokacija={klijent_folder:r.klijent_folder,folder:r.folder,redni_broj:r.redni_broj,putanja:r.putanja};
      fileJson=JSON.stringify(payload,null,2);
      return uploadFile(r.putanja,fileJson).then(function(){return rpc('upit_fajl_potvrdi',{p_upit_uid:payload.id})}).then(function(){return SLIKE.length?uploadSlike(payload.id).then(function(fl){r.slikeFail=fl;return r}):r});
    });
  }).then(function(r){
    resetSend();if(!r)return;
    var upisano=redPosle(payload);
    var sf=r.slikeFail||[];
    showOk('Hvala na narudžbini!',autoPreimenNapomena()+(sf.length?'Ove slike nisu stigle: '+sf.join(', ')+'. Pošaljite ih mejlom na zavrnisam@gmail.com i navedite broj narudžbine. ':'')+'Ništa više ne morate da šaljete, samo zapamtite broj narudžbine. Mesto u redu i rok uvek vidite na stranici Red čekanja.',false,payload.id,true);
    upisano.then(function(){mejlPotvrda(payload)});
  }).catch(function(e){
    resetSend();if(window.console)console.warn('Slanje nije uspelo ('+stage+')',e);
    showOk(stage==='fajl'?'Narudžbina je upisana, ali fajl nije stigao. Pošaljite ga mejlom:':'Slanje direktno nije uspelo. Pošaljite narudžbinu ovim putem:',
      'Fajl se preuzima na vaš uređaj. U mejl ga dodajte kao prilog (attachment)'+(SLIKE.length?', zajedno sa slikama koje ste izabrali,':'')+' i pošaljite na zavrnisam@gmail.com. Javljamo se sa podacima za uplatu avansa.',true,payload.id);
  });
}
/* ===== Red čekanja pre slanja: broj upita je unapred određen, a mesto u redu (nivo brzine) bira klijent ===== */
var RED={uid:'',pick:'standard',touched:false,c:null,n:0,t:0};
function redNoviUid(){var d=new Date(),p=function(n){return(n<10?'0':'')+n};
  RED.uid='ZS-'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
  var u=qs('red-uid');if(u)u.textContent=RED.uid;if(RED.c)RED.c.update({myUid:RED.uid})}
function redCena(){
  try{var it=window.zsCollectItems();
    if(window.ZSCene&&window.ZS_CENE&&it.data.length){var r=ZSCene.cenaSajta(window.ZS_CENE,it.data);if(r)return{r:r,urgent:!!it.urgent,n:it.data.length,data:it.data}}}catch(e){}
  return null}
function redOsnova(){
  var c=redCena();if(!c||!c.r.konacna)return null;var t=c.r.ukupno.za_uplatu;return{od:t,'do':t,hitno:c.urgent,konacna:true}}
function cenaRender(){
  var box=qs('cena-box'),host=qs('cena-host'),c=redCena();
  if(!c){box.hidden=!window.ZSCene;if(!box.hidden){host.textContent='Upišite mere elementa da vidite cenu.'}return}
  box.hidden=false;var r=c.r,F=ZSCene.fmt,R=(window.ZS_CENE&&window.ZS_CENE.valuta)||'RSD';host.textContent='';
  var bd=document.createElement('div');bd.style.cssText='display:inline-block;padding:3px 12px;border-radius:99px;font-weight:700;font-size:.85rem;margin-bottom:10px;'+(r.konacna?'background:#e3f4e8;color:#1b6b34':'background:#fff3cd;color:#7a5b00');
  bd.textContent=r.konacna?'Konačna cena':'Još nedostaju podaci za konačnu cenu';host.appendChild(bd);
  if(!r.konacna){var ms=document.createElement('div');ms.style.fontSize='.92rem';
    r.nedostaje.forEach(function(x){var d=document.createElement('div');d.textContent=x.naziv+': '+x.polja.join(', ');ms.appendChild(d)});
    if(!r.nedostaje.length)ms.textContent='Upišite mere i sve količine.';
    host.appendChild(ms);return}
  r.ponuda.stavke.forEach(function(t,i){
    var w=document.createElement('div');w.style.cssText='border-top:1px solid var(--line);padding:8px 0';
    var h=document.createElement('div');h.style.cssText='display:flex;justify-content:space-between;gap:10px;font-weight:600';
    var nm=document.createElement('span');nm.textContent=t.naziv;var pr=document.createElement('span');pr.style.whiteSpace='nowrap';
    pr.textContent=t.nema?'potrebne mere':F(t.redovno)+' '+R;h.appendChild(nm);h.appendChild(pr);w.appendChild(h);
    if(!t.nema){var L=[['Osnova ('+({mali:'mali',srednji:'srednji',veliki:'veliki'}[t.kategorija]||t.kategorija)+' element)',t.osnova]].concat((t.linije||[]).map(function(l){return[l.naziv+' ×'+l.kolicina,l.iznos]}));
      L.forEach(function(l){var d=document.createElement('div');d.style.cssText='display:flex;justify-content:space-between;gap:10px;font-size:.88rem;color:var(--muted)';
        var a=document.createElement('span'),b=document.createElement('span');a.textContent=l[0];b.textContent='+'+F(l[1]);d.appendChild(a);d.appendChild(b);w.appendChild(d)});
      if(t.ostrvo_mm>0){var os=document.createElement('div');os.style.cssText='font-size:.88rem;color:var(--muted)';os.textContent='Uračunato ostrvo: '+String(Math.round(t.ostrvo_mm/10)/100).replace('.',',')+' m, kao dodatni dužni metar kuhinje.';w.appendChild(os)}
      if(t.iznad_raspona){var n=document.createElement('div');n.className='note';n.style.margin='4px 0 0';n.textContent='Cena je ograničena na vrh raspona ove kategorije.';w.appendChild(n)}}
    var nd=r.nedostaje.filter(function(x){return x.i===i})[0];
    if(nd){var m=document.createElement('div');m.style.cssText='font-size:.88rem;color:#7a5b00;margin-top:4px';m.textContent='Dopunite: '+nd.polja.join(', ');w.appendChild(m)}
    host.appendChild(w)});
  var u=r.ukupno;
  if(r.konacna&&u.redovno>u.za_uplatu){var dl=[];if(r.popust)dl.push('količina −'+r.popust+'%');if(r.akcija)dl.push(r.akcija.naziv+' −'+r.akcija.procenat+'%');
    var pd=document.createElement('div');pd.style.cssText='border-top:1px solid var(--line);padding:8px 0;display:flex;justify-content:space-between;gap:10px;font-weight:600;color:#1f7a3f';
    var pa=document.createElement('span'),pb=document.createElement('span');pa.textContent='Popust'+(dl.length?' ('+dl.join(', ')+')':'');pb.style.whiteSpace='nowrap';pb.textContent='−'+F(u.redovno-u.za_uplatu)+' '+R;pd.appendChild(pa);pd.appendChild(pb);host.appendChild(pd)}
  var tt=document.createElement('div');tt.style.cssText='border-top:2px solid currentColor;padding-top:8px;display:flex;justify-content:space-between;gap:10px;font-weight:800;font-size:1.1rem;flex-wrap:wrap';
  var l1=document.createElement('span'),l2=document.createElement('span');l1.textContent='Ukupno';
  l2.textContent=r.konacna?F(u.za_uplatu)+' '+R:(r.raspon&&r.raspon.ukupno?'od '+F(r.raspon.akcija?r.raspon.ukupno.akcija_od:r.raspon.ukupno.od)+' do '+F(r.raspon.akcija?r.raspon.ukupno.akcija_do:r.raspon.ukupno['do'])+' '+R:'—');
  tt.appendChild(l1);tt.appendChild(l2);host.appendChild(tt);
  var ex=[];if(r.popust)ex.push('uračunat popust '+r.popust+'% na količinu');if(r.akcija)ex.push(r.akcija.naziv+' −'+r.akcija.procenat+'% već uračunato'+(r.akcija['do']?' (važi do '+r.akcija['do'].split('-').reverse().join('.')+'.)':''));
  if(r.konacna&&u.redovno>u.za_uplatu){ex=r.akcija&&r.akcija['do']?['Akcija važi do '+r.akcija['do'].split('-').reverse().join('.')+'.']:[]}
  var nt=document.createElement('p');nt.className='note';nt.style.margin='8px 0 0';
  nt.textContent=(ex.length?ex.join(' · ')+(/\.$/.test(ex[ex.length-1])?' ':'. '):'')+(r.konacna?'Cena važi za narudžbinu onakvu kakva je opisana. Ako se sadržaj promeni, menja se i cena. Nivo brzine u sledećem koraku menja cenu.':'Konačna cena se pojavljuje kad su popunjena sva polja koja je određuju.');
  host.appendChild(nt)}
function finalHtml(payload){
  var c=payload.cena;if(!c||!c.konacna||!window.ZSCene)return '';
  var F=ZSCene.fmt,R=c.valuta||'RSD',fk=0,nz='',n=(RED.nivoi||[]).filter(function(x){return x.kljuc===payload.nivo})[0];
  if(n){fk=n.faktor||0;nz=String(n.naziv).split(' · ')[0]}
  var cena=Math.round(c.osnova*(1+fk)/10)*10,S=(window.ZS_CENE&&window.ZS_CENE.sajt)||{},Z=zadrziDo();
  return '<b>Konačna cena: '+F(cena)+' '+R+'</b>'+(nz?' <small>(nivo: '+nz+')</small>':'')+'<div class="note" style="margin:6px 0 0">Avans 50%: <b>'+F(cena/2)+' '+R+'</b>. Ovo mesto u redu važi '+(Z.dn?'do <b>'+Z.ds+'</b>':'<b>danas ('+Z.ds+')</b>.')+' Svaki sledeći dan bez uplate narudžbina se pomera nazad u redu, a kad avans bude evidentiran, mesto se zaključava i više se ne pomera. Posle '+(S.istice_dana||14)+' dana bez uplate narudžbina ističe.</div>'}
/* do kog dana važi mesto u redu bez uplate (zadrzi_dana iz baze; 0 = samo danas, od sutra se pomera) */
function zadrziDo(){
  var S=(window.ZS_CENE&&window.ZS_CENE.sajt)||{},dn=S.zadrzi_dana!=null&&!isNaN(+S.zadrzi_dana)?Math.max(0,+S.zadrzi_dana):0,d=new Date(Date.now()+dn*864e5);
  return{dn:dn,ds:d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()+'.',kr:d.getDate()+'.'+(d.getMonth()+1)+'.'}}
function uplData(payload){
  var c=payload.cena;if(!c||!c.konacna)return null;
  var n=(RED.nivoi||[]).filter(function(x){return x.kljuc===payload.nivo})[0],fk=n?(n.faktor||0):0,
      cena=Math.round(c.osnova*(1+fk)/10)*10,Z=zadrziDo();
  return{uid:payload.id,cena:cena,avans:Math.round(cena/2),zadrzi:Z.kr,zadrziDan:Z.dn,datum:n&&n.datum||null}}
function redPayloadCena(){
  var c=redCena();if(!c)return null;var r=c.r;
  return{konacna:r.konacna,osnova:r.konacna?r.ukupno.za_uplatu:null,ukupno:r.ukupno,popust:r.popust,akcija:r.akcija,nedostaje:r.nedostaje,ulaz:r.ulaz,
    valuta:window.ZS_CENE.valuta,cene_od:window.ZS_CENE.azurirano}}
function redUcitaj(){
  var n=Math.max(1,Math.min(10,document.querySelectorAll('.item-panel').length));if(RED.c&&n===RED.n)return;RED.n=n;
  rpc('red_pregled',{p_elem:n}).then(function(r){
    if(!r||!r.ok||!r.nivoi||!r.nivoi.length)return;RED.nivoi=r.nivoi;
    var o=redOsnova(),opt={base:r.red||[],nivoi:r.nivoi,osnova:o,myUid:RED.uid};
    if(!RED.c){var cur=RED.pick;
      if(!r.nivoi.some(function(x){return x.kljuc===cur}))cur=r.nivoi[0].kljuc;
      opt.current=cur;opt.onChange=function(k,user){RED.pick=k;if(user)RED.touched=true};
      RED.c=ZSRed.mount(qs('red-host'),opt);qs('red-box').hidden=false}
    else RED.c.update(opt)
  }).catch(function(){})}
function redOsvezi(){
  clearTimeout(RED.t);RED.t=setTimeout(function(){
    cenaRender();
    if(!RED.c){redUcitaj();return}
    redUcitaj();
    var o=redOsnova();RED.c.update({osnova:o});
    if(!RED.touched&&o&&o.hitno)RED.c.set('hitno')},500)}
/* posle uspešnog slanja: upisujemo izabrani nivo (baza ga ne prima u samom upitu) i pripremamo novi broj */
function redPosle(payload){
  var k=payload.nivo,pr=[];
  if(payload.cena&&payload.cena.konacna&&payload.cena.osnova>0)pr.push(rpc('upit_cena_postavi',{p_uid:payload.id,p_email:String(payload.klijent.email||'').toLowerCase(),p_osnova:payload.cena.osnova}).catch(function(){}));
  if(k&&(k!=='standard'||payload.hitno))pr.push(rpc('upit_nivo_promeni',{p_uid:payload.id,p_email:String(payload.klijent.email||'').toLowerCase(),p_nivo:k}).catch(function(){}));
  RED.touched=false;RED.pick='standard';redNoviUid();if(RED.c)RED.c.set('standard');RED.n=0;
  /* mejl potvrda čita nivo i cenu iz baze, pa se šalje tek kad su oba upisana (inače bi mogao da stigne sa pogrešnim nivoom) */
  return Promise.all(pr)}
redNoviUid();
setTimeout(cenaRender,1200);
if(window.ZSRed){redUcitaj();
  f.addEventListener('input',redOsvezi);f.addEventListener('change',redOsvezi);f.addEventListener('zs-rsp',redOsvezi);
  var pe=qs('item-panels');if(pe&&window.MutationObserver)new MutationObserver(redOsvezi).observe(pe,{childList:true})}
var ZS_T0=Date.now();
f.addEventListener('submit',function(e){
  e.preventDefault();
  if(window.zsStep&&window.zsStep()!==2){window.zsNext();return}
  var d=new FormData(f),err=qs('err');
  /* zaštita od spama i botova: skriveno polje, najmanje vreme popunjavanja, ograničenje po uređaju */
  var spam=null;
  if(d.get('website'))spam='bot';
  else if(Date.now()-ZS_T0<25000)spam='brzo';
  else{try{var hist=JSON.parse(localStorage.getItem('zs_sent')||'[]').filter(function(t){return Date.now()-t<3600000});if(hist.length>=3)spam='limit'}catch(x){}}
  if(spam){err.textContent=spam==='limit'?'Poslali ste više narudžbina u kratkom roku. Pokušajte ponovo za sat vremena ili nam pišite na email.':'Proverite podatke još jednom pa pošaljite ponovo.';if(spam==='brzo')ZS_T0=Date.now()-20000;return}
  var ime=String(d.get('ime')||'').trim().replace(/\s+/g,' ');
  var prezime=String(d.get('prezime')||'').trim().replace(/\s+/g,' ');
  var telefonUnet=String(d.get('telefon')||'').trim().replace(/\s+/g,' ');
  var email=String(d.get('email')||'').trim();
  var rok=String(d.get('rok')||'');
  var bad=window.zsValidateAll?window.zsValidateAll(true):null;
  if(bad){err.dataset.k='fields';err.textContent=window.zsFieldsMsg(bad.count);bad.first();return;}
  var telefon='+381 '+telefonUnet;
  var items=window.zsCollectItems();
  if(items.problems.length){err.textContent=items.problems.join(' ');return;}
  var cc=redCena();if(!cc||!cc.r.konacna){err.textContent='Cena još nije konačna. Upišite sve količine u elementima.';return;}
  err.textContent='';
  var enc=encodeURIComponent;
  var names=Array.from(document.querySelectorAll('.item-panel')).map(function(p){var x=p.querySelector('[data-field="name"]');return x&&x.value.trim()}).filter(Boolean);
  var sub=(items.urgent?'HITNO: ':'')+'Narudžbina za '+items.count+' '+(items.count===1?'element':'elementa')+': '+names.slice(0,3).join(', ');
  var now=new Date(),pad=function(n){return(n<10?'0':'')+n};
  var slug=(ime+'-'+prezime).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'dj').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'klijent';
  fileName='upit-'+slug+'-'+now.getFullYear()+pad(now.getMonth()+1)+pad(now.getDate())+'-'+pad(now.getHours())+pad(now.getMinutes())+'.json';
  var uid=RED.uid;
  var payload={format:'zavrnisam-upit',verzija:3,id:uid,nivo:RED.pick,rok:rok,poslato:now.toISOString(),hitno:items.urgent,klijent:{ime:ime,prezime:prezime,telefon:telefon,email:email},materijali:plocaMat(items.data),elementi:items.data};
  try{if(window.ZSCene&&window.ZS_CENE){payload.procena=ZSCene.cenaUpita(window.ZS_CENE,items.data);payload.procena.valuta=window.ZS_CENE.valuta;payload.procena.cene_od=window.ZS_CENE.azurirano}}catch(e){}
  payload.cena=redPayloadCena();window.ZS_PROCENA=payload.procena||null;window.ZS_FINAL=finalHtml(payload);window.ZS_UPL=uplData(payload);
  fileJson=JSON.stringify(payload,null,2);
  mailBody='Poštovanje,\n\nu prilogu je fajl sa mojom narudžbinom ('+fileName+').\n\n'+ime+' '+prezime+'\nTelefon: '+telefon+'\nEmail: '+email+(rok?'\nRok: '+rok:'')+'\nBroj narudžbine: '+uid+'\n';
  mailSub=sub;
  qs('s-mail').href='mailto:'+TO+'?subject='+enc(sub)+'&body='+enc(ZSJed.txt(mailBody));
  qs('s-gm').href='https://mail.google.com/mail/?view=cm&fs=1&to='+TO+'&su='+enc(sub)+'&body='+enc(ZSJed.txt(mailBody));
  sendOnline(payload);
});
qs('s-dl').addEventListener('click',downloadFile);
qs('s-mail').addEventListener('click',downloadFile);
qs('s-gm').addEventListener('click',downloadFile);
qs('s-share').addEventListener('click',function(){
  var fl=makeFile();
  if(!canShareFile(fl)){downloadFile();return}
  navigator.share({files:[fl],title:mailSub,text:ZSJed.txt(mailBody)}).catch(function(e){if(e&&e.name!=='AbortError')downloadFile()});
});
/* vrste ručki izabrane na crtežu (šipka, gombica, školjka, ivične): kratak spisak za pregled narudžbine; prazno ako je sve šipka */
window.zsHandleList=function(d){var Z=window.ZSRucke;if(!Z||!d)return[];var c={},any=0;
  function add(t,b){if(!t)return;var n=Z.norm(t);if(n!=='sipka')any=1;var k=n+'|'+Z.normBoja(b);c[k]=(c[k]||0)+1}
  var r=d.raspored;if(r){(r.vrata||[]).forEach(function(v){if(v.rucke!==false)add(v.rucka_tip,v.rucka_boja)});(r.polja||[]).forEach(function(p){(p.delovi||[]).forEach(function(x){if(x.rucke)add(x.rucka_tip,x.rucka_boja)})})}
  var K=d.kuhinja&&d.kuhinja.raspored;if(K)['donji','visoki','gornji'].forEach(function(n){(K[n]||[]).forEach(function(m){var o=m.opcije||{};if(o.rucke!==false)add(o.rucka_tip,o.rucka_boja)})});
  if(!any)return[];return Object.keys(c).map(function(k){var a=k.split('|');return Z.naziv(a[0],a[1])+(c[k]>1?' ×'+c[k]:'')})};

/* t.23: preporuka za široke police. Prag 600 mm je PRETPOSTAVKA (isti kao shelfInfo u Studiju); ne blokira. */
(function(){
 var PRAG=600;
 function upd(e){var p=e.target.closest&&e.target.closest('[data-item]');if(!p||!p.querySelector)return;
  var f=function(k){return p.querySelector('[data-field="'+k+'"]')},w=f('width'),b=f('board'),u=f('unit');if(!w||!b)return;
  var mm=parseFloat(String(w.value).replace(',','.'))*(u&&u.value==='cm'?10:1),n=p.querySelector('[data-polica]');
  var show=mm>PRAG&&!/^25/.test(b.value)&&!p.getAttribute('data-kind')&&p.dataset.tip!=='Kuhinja';
  if(!show){if(n)n.remove();return}
  if(!n){n=document.createElement('p');n.className='note';n.setAttribute('data-polica','');
   n.appendChild(document.createTextNode('Ako je polica šira od 60 cm i nema pregradu, preporučujemo deblju ploču (25 mm, za ceo element) ili pregradu po sredini. '));
   var t=document.createElement('button');t.type='button';t.textContent='Stavi 25 mm';
   t.onclick=function(){var o=[].filter.call(b.options,function(x){return /^25/.test(x.value)})[0];if(!o)return;b.value=o.value;
    b.dispatchEvent(new Event('input',{bubbles:true}));b.dispatchEvent(new Event('change',{bubbles:true}))};
   n.appendChild(t);(b.closest('label')||b).insertAdjacentElement('afterend',n)}}
 ['input','change'].forEach(function(ev){document.addEventListener(ev,upd,true)});
})();
