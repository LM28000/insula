/* ================= Insula (src/v3) : la nouvelle interface, sur le moteur de l'app =================
   Ajoutée après tout le reste par build.py, dans la page d'essai (essai.html) ; index.html garde src/v2 jusqu'à la bascule.
   Quatre espaces, les mêmes sur ordinateur (en haut) et sur téléphone (en bas) :
   - Explorer : l'Ouest › une ville, en carte, en liste ou en graphique, les villes ou les annonces, avec les mêmes filtres ;
   - Nos biens : les biens suivis, par étape (à voir › visité › offre › compromis › acheté), les avis de chacun, un comparateur ;
   - Projet : ce qui est commun au groupe (critères, crédit, associés et impôts, hypothèses, ce qui pèse le plus) ;
   - Réglages : ce qui est à chacun (prénom, groupe et invitations, thème, scénario affiché), l'aide et les remarques.
   Ne calcule rien lui-même : calc, calcBien, irr3, les fiches (bienFicheBody, quartierFiche, villeFiche), la liste
   partagée (BIENS, updBien, mStar) et les annonces viennent de l'app. Ce fichier ne fait que les montrer autrement :
   - un marché filtré par nos critères, vu en carte (Leaflet), en tableau ou en nuage ;
   - une fiche unique en onglets (le bien, le prix, le calcul, le quartier, l'achat) ;
   - les avis à deux (champ « votes » des biens partagés), l'offre et la visite recalculées en direct. */
(function v3(){
 document.documentElement.classList.add("v2","v3");
 const $=id=>document.getElementById(id), cv=c=>typeof colv==="function"?colv(c):c, PH=()=>matchMedia("(max-width:860px)").matches;
 const DEF={tab:"explorer",view:"liste",obj:"annonces",city:null,vue:"crit",sort:["irr",-1],ftab:"bien",n:60,min:false,tous:false,bst:"à voir",popen:{}};
 let V; try{V=Object.assign({},DEF,JSON.parse(localStorage.getItem("v3s")||"{}"));}catch(_){V=Object.assign({},DEF);} V.sel=null;
 /* un état abîmé ou d'une version précédente : retour sur Explorer, en carte */
 if(!["explorer","biens","projet","reglages"].includes(V.tab)) V.tab="explorer"; if(!["carte","liste","graph"].includes(V.view)) V.view="carte";
 if(!["villes","annonces"].includes(V.obj)) V.obj="villes"; if(!V.popen||typeof V.popen!=="object") V.popen={}; if(V.vue==="short") V.vue="crit";
 /* l'accueil est la liste des annonces, la carte un bouton (refonte du 14 novembre 2026) ; une fois pour ceux qui partaient de la carte */
 if(!V.p4){V.p3=V.p4=1; V.view="liste"; V.obj="annonces";}   /* ordinateur aussi, depuis le 14 novembre 2026 */
 const onMap=()=>V.tab==="explorer"&&V.view==="carte";
 const home=()=>"liste";   /* la vue de départ : la liste, sur le téléphone comme sur l'ordinateur */   /* la carte est à l'écran */
 /* critères : communs à deux (13-reglages-communs.js) ; ceux d'avant, gardés dans ce navigateur, sont repris une fois */
 if(!NOSCRIT&&V.crit&&V.crit.done){NOSCRIT={budget:+V.crit.budget||CRIT0.budget,rmin:+V.crit.rmin,bank:V.crit.bank!==false}; try{localStorage.setItem("crit",JSON.stringify(NOSCRIT));}catch(_){}}
 delete V.crit; delete V.loc;
 /* scénario affiché : propre à chacun, gardé d'une ouverture à l'autre */
 try{const s=localStorage.getItem("scn"); if(s){H.pess=s==="prudent"; H.fav=s==="favorable";}}catch(_){}
 const OFFT={};   /* offre en cours d'essai (curseur), pas encore enregistrée */
 const save=()=>{try{const o=Object.assign({},V); delete o.sel; localStorage.setItem("v3s",JSON.stringify(o));}catch(_){}};
 const scn=()=>H.pess?"prudent":H.fav?"favorable":"central";
 const tyl=()=>TYPES[H.type].lab, typl=()=>TYPES[H.type].pl||tyl();
 const pctS=v=>v==null?"n.d.":pct(v);
 const cfC=v=>v>=0?"var(--ok)":"var(--bad)";
 const nf=v=>Math.round(v).toLocaleString("fr-FR");

 /* ---------- le marché : les annonces de vente, avec leur calcul ---------- */
 let FEED=null, LASTF=null, NAVK=false;   /* LASTF : dernière fiche dessinée (partage) ; NAVK : navigation précédente / suivante en cours */
 /* mode « Tous » : studios, T2 et T3 ensemble, chaque annonce calculée avec son type (le type courant revient ensuite) ;
    la liste est gardée jusqu'au prochain recalcul (réglages, liste commune, annonces reçues) */
 const TYS=["studio","t2","t3"];
 function feedType(){return feedList({}).filter(o=>o.x&&o.x.irr!=null&&!horsCalcul(o.a[3]));}
 function feed(){if(FEED) return FEED; STATS={};
  if(V.tous){const t0=H.type; FEED=[]; try{TYS.forEach(t=>{setType(t,true); feedType().forEach(o=>{o.ty=t; FEED.push(o);});});}finally{setType(t0,true);}}
  else FEED=feedType();
  FEED.forEach(o=>{o.ty=o.ty||H.type; o.f=ficx(o.a[3])||{}; o.id=o.a[3];}); return FEED;}
 /* villes et quartiers en mode « Tous » : médiane des vraies annonces (au moins 3), sinon rien */
 let STATS={};
 const med=a=>{const b=a.filter(v=>v!=null&&isFinite(v)).sort((x,y)=>x-y), m=b.length>>1; return b.length?(b.length%2?b[m]:(b[m-1]+b[m])/2):null;};
 function stats(ck,code){const k=ck+"|"+(code||""); if(STATS[k]) return STATS[k]; const A=feed().filter(o=>o.ck===ck&&(!code||o.t&&o.t.code===code)), ok=A.length>=3;
  return STATS[k]={n:A.length,irr:ok?med(A.map(o=>o.x.irr)):null,cf:ok?med(A.map(o=>o.x.cf)):null,cost:ok?med(A.map(o=>o.x.cost)):null,rentHC:ok?med(A.map(o=>o.x.rentHC)):null,tous:true};}
 /* chiffres d'une ville : le type courant (son quartier du milieu, voir calcVille), ou la médiane des annonces en mode « Tous » */
 const cx=c=>V.tous?stats(c.k):calcVille(c);
 const cz=x=>V.tous?{}:(irr3(x)||{});
 const colX=x=>x&&x.irr!=null?cv(colIrr(x.irr)):"#9aa3ad";
 /* sur la carte : les teintes « carte » du design system (--map-ok, --map-warn, --map-bad), plus lisibles sur le fond */
 const mapC=c=>cv(String(c).replace(/^var\(--(ok|warn|bad)\)$/,"var(--map-$1)"));
 const colXm=x=>x&&x.irr!=null?mapC(colIrr(x.irr)):"#9aa3ad";
 const tyLabel=()=>V.tous?"Tous types":tyl(), typlL=()=>V.tous?"annonces":typl();
 const tyOfO=o=>TYPES[o.ty||H.type].lab;
 const z3=o=>o.z||(o.z=irr3(o.x)||{});
 const inShort=o=>{const b=bienOf(o.url); return !!(b&&!isOut(b));};
 const pass=o=>{const c=critV(); return o.x.cost<=c.budget&&o.x.irr>=c.rmin&&(!c.bank||bankOk(o.x.ratio));};
 const VUES=[["crit","Nos critères",o=>pass(o)],["new","Nouvelles",o=>o.nw&&pass(o),"nouvelles annonces pour nos critères depuis votre dernière visite"],["drop","Baisses",o=>!!(o.v&&o.v.last),"prix baissé"],["long","Depuis longtemps",o=>!!(o.v&&o.v.days>=60),"en ligne depuis 60 jours et plus : le vendeur négocie peut-être"],["all","Toutes",()=>true]];
 function market(city){let L=feed(); if(city) L=L.filter(o=>o.ck===city); const f=(VUES.find(v=>v[0]===V.vue)||VUES[0])[2]; L=L.filter(f);
  const [k,d]=V.sort, g={irr:o=>o.x.irr,cf:o=>o.x.cf,p:o=>o.a[2],m2:o=>o.a[2]/o.a[0],s:o=>o.a[0],new:o=>o.nw?1:0,age:o=>o.v?o.v.days:0}[k]||(o=>o.x.irr);
  return L.slice().sort((a,b)=>(g(a)-g(b))*d);}
 function vueChips(city){const L=city?feed().filter(o=>o.ck===city):feed();
  return VUES.map(([k,l,f,tt])=>`<button type="button" class="v2chip" data-v2vue="${k}" aria-pressed="${V.vue===k}"${tt?` title="${tt}"`:""}>${l}<small>${L.filter(f).length}</small></button>`).join("");}
 const rng=(o,w)=>{const z=z3(o), lo=-4, hi=12, p=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)), c=cv(colIrr(o.x.irr)); if(z.prudent==null) return "";
  return `<span class="v2rng" style="width:${w||80}px" title="prudent ${pctS(z.prudent)} · favorable ${pctS(z.favorable)}" aria-label="de ${pctS(z.prudent)} à ${pctS(z.favorable)}"><i style="left:${p(z.prudent)}%;width:${p(z.favorable)-p(z.prudent)}%;background:${c}"></i><b style="left:${p(o.x.irr)}%;background:${c}"></b></span>`;};
 const titre=o=>`${tyOfO(o)} ${String(o.a[0]).replace(".",",")} m²${o.a[1]?" · "+o.a[1]:""}`;
 const where=o=>`${cityName(o.ck)}${o.t?" · "+o.t.name:""}`;
 const photo=(o,w,h)=>o.a[4]?photoUrl(o.a[3],o.a[4],w,h):"";
 /* marge de négociation : ancienneté (publication ou première vue) et baisses de prix */
 const dropPct=o=>o.v&&o.v.drops&&o.v.first>o.a[2]?(1-o.a[2]/o.v.first)*100:0;
 const ageTxt=o=>o.v?`en ligne depuis au moins ${o.v.days} jour${o.v.days>1?"s":""}${o.v.drops?` · ${o.v.drops} baisse${o.v.drops>1?"s":""}, −${fr(dropPct(o),0)} %`:""}`:"";
 const ageChip=o=>o.v&&(o.v.days>=30||o.v.drops)?`<span class="v2age${o.v.days>=60?" long":""}" title="${esc(ageTxt(o))}">${o.v.days} j${o.v.drops?` · ↓${fr(dropPct(o),0)} %`:""}</span>`:"";
 const img=(src,cls)=>src?`<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">`:`<span class="${cls} v2ph"></span>`;
 const starBtn=o=>{const on=inShort(o); return `<button type="button" class="v2star" data-v2star="${o.ck}|${esc(o.id)}" aria-pressed="${on}" aria-label="${on?"Ne plus suivre ce bien":"Suivre ce bien"}" title="${on?"Suivi (dans Nos biens)":"Suivre ce bien"}">${on?"★":"☆"}</button>`;};
 const key=o=>`v|${o.ck}|${o.id}`;

 /* ---------- ce qui a bougé depuis votre dernière visite ----------
    Annonces : la date de votre visite précédente (MSEEN, au jour près) et l'historique des relevés (apparue, baisse, retirée).
    Nos biens : l'état de la liste commune à la fin de votre dernière journée de visite, gardé dans ce navigateur, comparé à l'état
    actuel. Comptent les votes des autres et ce que les autres ont changé (maj.par, posé par la liste commune). */
 const digest=b=>({st:b.statut,v:Object.assign({},b.votes||{}),o:+((b.visite||{}).offre)||0,tr:+b.travaux||0,c:((b.suivi||{}).compromis)||"",ck:Object.values((b.visite||{}).check||{}).filter(v=>v==="oui"||v==="non").length,av:Object.keys((b.visite||{}).avis||{}).length});
 const VU=(()=>{const d=jourIso(); let s=null; try{s=JSON.parse(localStorage.getItem("v2vu")||"null");}catch(_){} if(!s||typeof s!=="object") return {day:d,ref:null,rt:null,last:null,lt:null};
  return s.day===d?s:{day:d,ref:s.last||null,rt:s.lt||null,last:s.last||null,lt:s.lt||null};})();
 function vuSnap(){if(!REGREADY) return; const o={}; BIENS.forEach(b=>{o[b.id]=digest(b);}); VU.last=o; VU.lt=new Date().toISOString(); try{localStorage.setItem("v2vu",JSON.stringify(VU));}catch(_){}}
 let NEWS=null;
 function bouge(){const me=myName()||"", since=MSEEN, ref=VU.ref, F=feed(), t=jourIso(), N={nw:[],dr:[],gone:[],them:[],due:[],reg:null,since,first:!since&&!ref};
  if(since){N.nw=F.filter(o=>o.nw&&pass(o)); N.dr=F.filter(o=>o.v&&o.v.last&&o.v.last.d>since&&(pass(o)||inShort(o))).sort((a,b)=>b.v.last.amt-a.v.last.amt);}
  BIENS.forEach(b=>{if(isOut(b)) return; const suf=bienSuf(b), e=suf&&hEntry(b.ville,suf);
   if(since&&e&&e.g&&e.g>since) N.gone.push(b);
   const nx=suiviNext(b); if(nx&&nx.d>=t&&nx.d<=addD(t,7)) N.due.push([b,nx]);
   if(!ref) return; const r=ref[b.id], d=digest(b), by=(b.maj&&b.maj.par)||"";
   if(!r){if(b.par&&b.par!==me) N.them.push([b,`${b.par} l'a ajouté`]); return;}
   const vo=Object.keys(d.v).filter(k=>k&&k!==me&&(r.v||{})[k]!==d.v[k]).map(k=>`${k} vote « ${((VOT.find(x=>x[0]===d.v[k])||[])[1]||"").toLowerCase()} »`), ch=[];
   if(by&&by!==me){if(d.st!==r.st) ch.push(`statut « ${d.st} »`); if(d.o!==r.o) ch.push(d.o?`offre ${keur(d.o)}`:"offre retirée"); if(d.tr!==r.tr) ch.push(`travaux ${keur(d.tr)}`);
    if(d.c&&d.c!==r.c) ch.push(`compromis le ${dateTxt(d.c)}`); if(d.ck>r.ck) ch.push(`${d.ck-r.ck} point${d.ck-r.ck>1?"s":""} de visite`); if(d.av>r.av) ch.push("avis de visite");}
   const all=vo.concat(ch.length?[`${by} : ${ch.join(", ")}`]:[]); if(all.length) N.them.push([b,all.join(" · ")]);});
  const rd=REGL&&REGL.data; if(rd&&rd.par&&rd.par!==me&&VU.rt&&String(rd.le||"")>VU.rt) N.reg=rd.par;
  return N;}
 function newsHtml(N,part){const rows=[], row=(dat,ic,cls,t,s)=>`<div class="v2nrow" role="button" tabindex="0" ${dat}><i class="v2ni ${cls}" aria-hidden="true">${ic}</i><span><b>${t}</b>${s?`<small>${s}</small>`:""}</span></div>`;
  const bl=b=>`${keur(+b.prix)} · ${esc(b.titre||"Bien")} · ${esc(cityName(b.ville))}`;
  const cities=L=>{const by={}; L.forEach(o=>{by[o.ck]=(by[o.ck]||0)+1;}); const E=Object.entries(by).sort((a,b)=>b[1]-a[1]); return E.slice(0,4).map(([k,n])=>`${esc(cityName(k))} ${n}`).join(" · ")+(E.length>4?" …":"");};
  if(part==="biens"){
   N.them.slice(0,8).forEach(([b,t])=>rows.push(row(`data-v2open="b|${esc(b.id)}"`,"●","a",esc(t),bl(b))));
   if(N.them.length>8) rows.push(`<p class="v2sub" style="padding:4px 14px">Et ${N.them.length-8} autre${N.them.length>9?"s":""} bien${N.them.length>9?"s":""} modifié${N.them.length>9?"s":""}.</p>`);
   if(N.reg) rows.push(row(`data-v2tab="projet"`,"●","a",`${esc(N.reg)} a modifié le projet commun`,"Projet : critères, crédit, hypothèses"));
   N.due.slice(0,3).forEach(([b,x])=>rows.push(row(`data-v2open="b|${esc(b.id)}"`,"!","w",`${esc(x.l)} : ${esc(dateTxt(x.d))}`,bl(b))));
   N.gone.forEach(b=>rows.push(row(`data-v2open="b|${esc(b.id)}"`,"×","x","Retiré de la vente",bl(b))));}
  else{
   if(N.nw.length) rows.push(row(`data-v2gonew="new"`,N.nw.length,"n",`${N.nw.length} nouvelle${N.nw.length>1?"s":""} annonce${N.nw.length>1?"s":""} pour nos critères`,cities(N.nw)));
   if(N.dr.length) rows.push(row(`data-v2gonew="drop"`,"↓","d",`${N.dr.length} baisse${N.dr.length>1?"s":""} de prix`,N.dr.slice(0,2).map(o=>`${keur(o.a[2])} (−${keur(o.v.last.amt)}) · ${esc(cityName(o.ck))}`).join(" ; ")));}
  const h=N.since?`Depuis votre visite du ${dm(N.since)}`:"Ce qui a bougé";
  if(!rows.length){if(part==="biens"||N.first) return ""; const t=`Rien de neuf depuis le ${dm(N.since||jourIso())}.`; return PH()?`<p class="v2sub v2news0">${t}</p>`:`<section class="v2news" aria-label="Ce qui a bougé"><h2>${h}</h2><p class="v2sub">${t}</p></section>`;}
  return `<section class="v2news${part==="biens"?" v3newsb":""}" aria-label="Ce qui a bougé"><h2>${h}</h2>${rows.join("")}</section>`;}
 const cityCnt=ck=>{const A=feed().filter(o=>o.ck===ck); return [A.filter(pass).length,A.length];};

 /* ---------- squelette : quatre espaces, les mêmes sur ordinateur (en haut) et sur téléphone (en bas) ----------
    Réglages : le rond à l'initiale, en haut à droite sur ordinateur, quatrième entrée en bas sur téléphone. */
 const TABS=[["explorer","Explorer"],["biens","Nos biens"],["projet","Projet"],["reglages","Réglages"]];
 const PTABS=[["annonces","Annonces"],["villes","Villes"],["biens","Nos biens"],["projet","Projet"]];
 const pcur=k=>(k==="annonces"?V.tab==="explorer"&&(!!V.city||V.obj==="annonces"):k==="villes"?V.tab==="explorer"&&!V.city&&V.obj==="villes":V.tab===k)?"page":"false";
 const ICO={annonces:'<path d="M4 6h16M4 12h16M4 18h10"/>',villes:'<path d="M4 20V9l5-3v14M9 20V4l7 3v13M16 20v-9l4 2v7M3 20h18"/>',explorer:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2z"/>',biens:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',projet:'<path d="M9 4h6v3H9zM7 5.5H5v15h14v-15h-2M8.5 12h7M8.5 16h5"/>'};
 const MARK='<svg class="v3mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#2c4766"/><path d="M11 28 L32 12 L53 28 Z" fill="#dbe4ef"/><rect x="16" y="28" width="32" height="26" rx="2" fill="#ffffff"/><rect x="21" y="33" width="8" height="7" rx="1.5" fill="#2c4766"/><rect x="35" y="33" width="8" height="7" rx="1.5" fill="#f2c14e"/><rect x="21" y="44" width="8" height="7" rx="1.5" fill="#2c4766"/><rect x="35" y="44" width="8" height="10" rx="1.5" fill="#2c4766"/></svg>';
 const VIEWS=[["carte","Carte",'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'],["liste","Liste",'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'],["graph","Graphique",'<path d="M3 3v18h18"/><circle cx="8" cy="15" r="1.5"/><circle cx="12" cy="10" r="1.5"/><circle cx="16" cy="13" r="1.5"/><circle cx="19" cy="7" r="1.5"/>']];
 const svgI=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</g></svg>`;
 const initial=()=>{const n=(myName()||"").trim(); return n?esc(n[0].toUpperCase()):"?";};
 const app=document.createElement("div"); app.id="v2app";
 app.innerHTML=`<header class="v2top"><span class="v2brand">${MARK}<span>Insula</span></span><nav class="v2tabs" aria-label="Espaces" id="v2tabs"></nav><span class="v2sp"></span><span id="v2type"></span><button type="button" class="v3av" id="v3av" data-v2tab="reglages"></button></header>
  <div class="v3scope" id="v3scope" hidden></div>
  <div class="v2main"><section class="v2page" id="v2p-explorer" style="display:flex;overflow:hidden"><div class="v2mapwrap"><div id="v2map" role="region" aria-label="Carte"></div><div class="v2mlist" id="v2mlist"></div><div class="v2mleg" id="v2mleg"></div></div><div class="v3liste" id="v3liste" hidden></div></section>
  <section class="v2page" id="v2p-biens" hidden></section><section class="v2page" id="v2p-projet" hidden></section><section class="v2page" id="v2p-reglages" hidden></section>
  <aside class="v2fiche" id="v2fiche" hidden aria-label="Fiche"></aside></div>
  <nav class="v2tabbar" id="v2tabbar" aria-label="Espaces"></nav>`;
 document.body.appendChild(app);
 function top(){NEWS=bouge(); const [me,oth]=people(), att=new Set(BIENS.filter(b=>!isOut(b)&&etat(b,me,oth)[0]==="des").map(b=>b.id)); NEWS.them.forEach(([b])=>att.add(b.id));
  const nb=att.size, cur=k=>V.tab===k?"page":"false";
  app.dataset.tab=V.tab; app.dataset.view=V.view;
  $("v2tabs").innerHTML=TABS.filter(t=>t[0]!=="reglages").map(([k,l])=>`<button type="button" data-v2tab="${k}" aria-current="${cur(k)}">${l}${k==="biens"&&nb?`<small title="à trancher ou modifiés par les autres">${nb}</small>`:""}</button>`).join("");
  $("v2tabbar").innerHTML=PTABS.map(([k,l])=>`<button type="button" ${k==="annonces"||k==="villes"?`data-v3nav="${k}"`:`data-v2tab="${k}"`} aria-current="${pcur(k)}">${svgI(ICO[k])}${l}${k==="biens"&&nb?`<small class="v2bdg">${nb}</small>`:""}</button>`).join("");
  const av=$("v3av"); av.innerHTML=initial(); av.setAttribute("aria-current",cur("reglages")); av.setAttribute("aria-label",`Réglages et aide${myName()?" ("+myName()+")":""}`); av.title="Réglages et aide";
  $("v2type").innerHTML=V.tab==="explorer"?typeSeg(true):"";
  scope();}
 const typeSeg=tous=>`<span class="v2seg" role="group" aria-label="Type de bien">${Object.entries(TYPES).map(([k,T])=>`<button type="button" data-type="${k}" aria-pressed="${!(tous&&V.tous)&&H.type===k}">${T.lab}</button>`).join("")}${tous?`<button type="button" data-v2tous aria-pressed="${!!V.tous}" title="Studios, T2 et T3 ensemble">Tous</button>`:""}</span>`;
 const scnSeg=()=>`<span class="v2seg" role="group" aria-label="Scénario">${[["prudent","Prudent"],["central","Central"],["favorable","Favorable"]].map(([k,l])=>`<button type="button" data-v2scn="${k}" aria-pressed="${scn()===k}">${l}</button>`).join("")}</span>`;
 /* raccourci du scénario dans les fiches (le réglage est dans Réglages) */
 const scnRow=()=>`<div class="v3scnrow"><span class="v2sub">Scénario affiché</span>${scnSeg()}</div>`;
 function setScn(k){H.pess=k==="prudent"; H.fav=k==="favorable"; try{localStorage.setItem("scn",k);}catch(_){} const p=$("f-pess"); if(p) p.checked=H.pess; if(typeof CALCC!=="undefined") CALCC.clear(); if(typeof VC!=="undefined") VC.clear(); render();}
 /* barre du périmètre (Explorer) : l'Ouest › une ville, la fiche de la ville, villes ou annonces (ordinateur), carte, liste ou graphique */
 const objSeg=()=>`<span class="v2seg v3obj" role="group" aria-label="Afficher"><button type="button" data-v3obj="villes" aria-pressed="${V.obj==="villes"}">Villes <small>${C.length}</small></button><button type="button" data-v3obj="annonces" aria-pressed="${V.obj==="annonces"}">Annonces <small>${market(null).length}</small></button></span>`;
 /* téléphone : le type de bien en menu compact */
 const typeSel=()=>`<label class="v3typ"><span class="v3vh">Type de bien</span><select data-v3type aria-label="Type de bien">${Object.entries(TYPES).map(([k,T])=>`<option value="${k}"${!V.tous&&H.type===k?" selected":""}>${T.lab}</option>`).join("")}<option value="tous"${V.tous?" selected":""}>Tous</option></select></label>`;
 const cityLink=ck=>`<button type="button" class="v3city" data-v2cfiche="${ck}"><span><b>Tout sur ${esc(cityName(ck))}</b><small>prix, loyers, calcul, quartiers, habitants</small></span>${CHEVR}</button>`;
 const CHEVR='<svg class="v3chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
 const CHEVL='<svg class="v3chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';
 function scope(){const el=$("v3scope"); if(!el) return; el.hidden=V.tab!=="explorer"; if(el.hidden){el.innerHTML=""; return;} const ph=PH();
  el.innerHTML=`<div class="v2crumb v3crumb">${V.city?(ph?`<button type="button" class="v3back" data-v2city="" aria-label="Retour à l'Ouest" title="L'Ouest">${CHEVL}</button><b>${esc(cityName(V.city))}</b>`:`<button type="button" data-v2city="">L'Ouest</button><span aria-hidden="true">›</span><b>${esc(cityName(V.city))}</b>`):ph?`<span class="v3crst"><small>Insula · l'Ouest</small><b>${V.obj==="annonces"?"Annonces":"Villes"}</b></span>`:`<b>L'Ouest</b>`}</div>${ph?typeSel():""}${V.city?(ph?"":`<button type="button" class="v2btn sm" data-v2cfiche="${V.city}" title="Prix, loyers, calcul, quartiers, habitants">Tout sur ${esc(cityName(V.city))}</button>`):ph?"":objSeg()}<span class="v2sp"></span><span class="v3vsw" role="group" aria-label="Vue">${VIEWS.map(([k,l,ic])=>`<button type="button" data-v3view="${k}" aria-pressed="${V.view===k}" aria-label="${l}" title="${l}">${svgI(ic)}${ph&&V.view!==k?"":`<span>${l}</span>`}</button>`).join("")}</span>${ph?`<button type="button" class="v3av v3avp" data-v2tab="reglages" aria-label="Réglages et aide" title="Réglages et aide">${initial()}</button>`:""}`;}

 /* ---------- carte (MapLibre, fonds vectoriels OpenFreeMap, sans clé) ----------
    Tout est sur la carte en même temps et le zoom décide de ce qu'on voit, sans bouton :
    - de loin, l'Ouest à plat : les 22 villes, colorées par leur rendement ;
    - en approchant d'une ville (zoom 9 à 10) : ses quartiers colorés, puis ses annonces ; la carte s'incline et la liste suit
      la ville la plus proche du centre ;
    - de près (zoom 13 et plus, là où les tuiles ont les immeubles) : les immeubles montent en 3D, la carte s'incline davantage.
    L'inclinaison suit le zoom tant qu'on ne l'a pas réglée soi-même (jusqu'au retour sur l'Ouest).
    Fond clair (positron) ou sombre (dark) selon le thème, mêmes couches par-dessus. Repères (gares, campus, centre) : petits
    marqueurs HTML de la ville suivie. Sans WebGL, un message renvoie aux listes. */
 const MLV="4.7.1", MLJS=`https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/${MLV}/maplibre-gl.js`, MLCSS=`https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/${MLV}/maplibre-gl.css`;
 const DARK=()=>document.documentElement.getAttribute("data-theme")==="dark";
 const MLSTYLE=()=>"https://tiles.openfreemap.org/styles/"+(DARK()?"dark":"positron");
 const ZQ=9, ZA=9.5, ZV=10, Z3=13.2;   /* paliers : quartiers, annonces, ville (inclinée, liste de la ville), immeubles */
 const P1=()=>PH()?35:45, P2=()=>PH()?45:58;   /* inclinaison en ville, puis de près */
 let ML=null, M=null, MREADY=false, LCITY=null, LTRY=false, RMK=[], RCK=null, POP=null, HQ=null, PB=0, MANP=false, QSIG=null, QSK="", QNSET=false, QBR=null, PT=0, DOWN=false, WHL=0;
 window.V2MAPN={villes:0,quartiers:0,annonces:0,qnoms:0,lignes:0,conc:0,err:[]};
 /* lignes de bus, tram et métro des 22 réseaux (data/lignes.js, tools/gtfs_lignes.py) : chargées à part, une fois, quand la carte s'ouvre */
 let LIGF=null, LIGT=false;
 function polyDec(s){const P=[]; let i=0, la=0, lo=0; while(i<s.length){for(const k of [0,1]){let r=0, sh=0, b; do{b=s.charCodeAt(i++)-63; r|=(b&31)<<sh; sh+=5;}while(b>=32&&i<=s.length); const d=r&1?~(r>>1):r>>1; if(k) lo+=d; else la+=d;} P.push([lo/1e5,la/1e5]);} return P;}
 const TTYP={0:"Tram",1:"Métro",3:"Bus",11:"Trolleybus"};
 function lignesLoad(){if(LIGF||LIGT) return; LIGT=true; const go=()=>{if(typeof LIGNES==="undefined"||!LIGNES.villes) return; const F=[];
   Object.entries(LIGNES.villes).forEach(([ck,v])=>(v.l||[]).forEach(l=>(l.g||[]).forEach(g=>{const P=polyDec(g); if(P.length>1) F.push({type:"Feature",properties:{c:l.c,tr:l.t===0||l.t===1,f:l.f||0,t:`${TTYP[l.t]||"Ligne"} ${l.n}${l.nm?" · "+l.nm:""} (${v.reseau})`},geometry:{type:"LineString",coordinates:P}});})));
   LIGF=F; if(M&&MREADY){const s=M.getSource("lignes"); if(s) s.setData({type:"FeatureCollection",features:F}); V2MAPN.lignes=F.length;}};
  if(typeof LIGNES!=="undefined") return go();
  const sc=document.createElement("script"); sc.src=(/\/dist\//.test(location.pathname)?"../":"")+"data/lignes.js"+(typeof LIGNESV!=="undefined"?"?v="+LIGNESV:""); sc.onload=go; sc.onerror=()=>{LIGT=false;}; document.head.appendChild(sc);}
 /* quartiers colorés par le rendement (par défaut) ou une autre mesure : une seule teinte, du clair au foncé (inversée en sombre),
    5 classes dont les bornes sont les quintiles des quartiers des 22 villes ; le rouge, l'orange et le vert restent au rendement */
 const RAMP=()=>[1,2,3,4,5].map(i=>cssv("--q-"+i));   /* dégradé ardoise du design system, inversé en sombre */
 const POIC=()=>[cssv("--poi-transport"),cssv("--poi-commerce")];   /* autour d'un bien : arrêts et gares (violet), commerces du quotidien (rose) */
 const nb=v=>{if(!isFinite(v)||!v) return v; const e=Math.pow(10,Math.floor(Math.log10(Math.abs(v)))-1); return Math.round(v/e)*e;};   /* deux chiffres significatifs */
 const typeDe=()=>tyLow()==="studio"?"d'un studio":"d'un "+tyl();
 const QM={irr:{l:"Rendement"},
  prix:{l:"Prix au m²",f:t=>studioPm2(t.ck,t),u:v=>`${nf(v)} €/m²`,d:()=>`prix d'achat ${typeDe()}, d'après les ventes`},
  loyer:{l:"Loyer",f:t=>{const x=QX[t.ck+t.i]; return x?x.rentHC:null;},u:v=>`${eur(v)} HC`,d:()=>`loyer hors charges ${typeDe()} de ${H.surface} m²`},
  traj:{l:"Trajet",f:t=>{const r=trajOf(t); return r&&r.length?Math.min(...r.map(o=>o.best)):null;},u:v=>`${Math.round(v)} min`,d:()=>"jusqu'à la gare, la fac ou le centre, à pied ou en bus"},
  poi:{l:"Commerces",f:t=>{const p=poiOf(t); return p?p[0]:null;},u:v=>`${fr(v,1)}/10`,d:()=>"commerces et services à pied (note sur 10)"},
  etu:{l:"Étudiants",f:t=>{const h=habOf(t); return h?h.scol:null;},u:v=>`${fr(v,0)} % d'étudiants`,d:()=>"part des habitants en études (18-24 ans)"},
  rev:{l:"Revenus",f:t=>{const h=habOf(t); return h&&h.med?h.med:null;},u:v=>`${nf(v)} €/an`,d:()=>"revenu médian des habitants"},
  dpe:{l:"DPE F ou G",f:t=>t.dpe&&t.dpe.reduce((a,b)=>a+b,0)>=5?fgPct(t.dpe):null,u:v=>`${fr(v,0)} % en F-G`,d:()=>"petits appartements classés F ou G"},
  bruit:{l:"Bruit",f:t=>{const v=bruitExpo(t); return v==null?null:v;},u:v=>`${fr(v,0)} % exposé au bruit`,d:()=>"part du quartier près d'une voie rapide, d'un grand axe, d'une voie ferrée ou en zone de bruit d'un aéroport"},
  inond:{l:"Zone inondable",f:t=>{const r=risqOf(t); return r&&r.t?1:0;},u:v=>v?"zone inondable":"hors zone inondable",d:()=>"centre du quartier en zone inondable (TRI)",bin:true}};
 const qmK=()=>QM[V.qm]?V.qm:"irr";
 function qBreaks(k){const m=QM[k]; if(m.bin) return [.5]; const A=[];
  C.forEach(c=>{if(!IR[c.k]) return; IR[c.k].list.forEach(t=>{if(t.type!=="H"||!t.price) return; let v=null; try{v=m.f(t);}catch(_){} if(v!=null&&isFinite(v)) A.push(v);});});
  A.sort((a,b)=>a-b); if(!A.length) return [0]; const B=[.2,.4,.6,.8].map(p=>nb(A[Math.min(A.length-1,Math.floor(p*A.length))])); return B.filter((v,i)=>!i||v>B[i-1]);}
 const qCol=(v,B)=>{let i=0; while(i<B.length&&v>=B[i]) i++; return RAMP()[Math.round(i*4/B.length)];};
 /* précision de la position d'une annonce : Bien'ici floute souvent l'adresse (0 exacte, 1 à 100 m près, 2 approchée, 3 secteur seulement) */
 const posQ=f=>!f||f.la==null?null:f.r===0?0:f.r!=null&&f.r<=100?1:f.r!=null&&f.r<=400?2:3;
 const mpp0=la=>40075016.686*Math.cos(la*Math.PI/180)/512;   /* mètres par pixel au zoom 0 (tuiles de 512 px) */
 const hasLL=b=>!!(b&&isFinite(+b.lat)&&isFinite(+b.lon)&&+b.lat&&+b.lon);
 function posTxt(f,own,bien){const q=own?0:posQ(f);
  return own?"à l'adresse saisie":q==null?(bien?"pas encore sur la carte : saisissez son adresse pour l'y placer":"pas sur la carte : l'annonce ne donne pas de position"):q===0?"à l'adresse exacte, donnée par l'annonce":q===1?`à ${f.r} m près (l'annonce ne donne pas l'adresse exacte)`:f.r!=null?`position approchée, à ${f.r} m près : l'annonce ne donne pas l'adresse ; la zone possible est dessinée sur la carte`:"position approchée, sans précision donnée : l'annonce ne donne pas l'adresse ; un cercle de 400 m est dessiné autour";}
 const POIK={bus_stop:"Arrêt de bus",bus_station:"Gare routière",tram_stop:"Arrêt de tram",station:"Gare",halt:"Halte ferroviaire",subway_entrance:"Métro",supermarket:"Supermarché",convenience:"Supérette",bakery:"Boulangerie",pharmacy:"Pharmacie",greengrocer:"Primeur",butcher:"Boucherie",deli:"Épicerie fine"};
 const poiTxt=p=>`${POIK[p.subclass]||(p.class==="bus"?"Arrêt de bus":p.class==="rail"?"Gare ou arrêt":"Commerce")}${p["name:latin"]||p.name?" · "+(p["name:latin"]||p.name):""}`;   /* ce que la carte montre, et les couches refusées (tests) */
 const mapMsg=t=>{$("v2map").innerHTML=`<p class="v2empty">${t} Les villes et les annonces restent dans la vue Liste.</p>`;};
 function mapLib(cb){if(window.maplibregl) return cb(); if(LTRY) return; LTRY=true;
  const l=document.createElement("link"); l.rel="stylesheet"; l.href=MLCSS; document.head.appendChild(l);
  const s=document.createElement("script"); s.src=MLJS; s.onload=cb; s.onerror=()=>mapMsg("La carte n'a pas pu se charger (hors ligne ?)."); document.head.appendChild(s);}
 const webgl=()=>{try{const c=document.createElement("canvas"); return !!(c.getContext("webgl2")||c.getContext("webgl"));}catch(_){return false;}};
 const sheetH=()=>{const l=$("v2mlist"); return l?l.offsetHeight:260;};   /* téléphone : la liste couvre le bas de la carte */
 /* la carte pivote autour du centre de la partie visible : la liste (à gauche, ou en bas sur téléphone) est une marge permanente
    de la carte ; sans elle, les boutons + et −, l'inclinaison et la rotation tournaient autour d'un point caché sous la liste
    et la ville glissait vers la droite à chaque zoom */
 const padP=()=>{const l=$("v2mlist"), m=$("v2map"); if(!l||!m) return {top:0,left:0,right:0,bottom:0}; const L=l.getBoundingClientRect(), R=m.getBoundingClientRect();
  const F=$("v2fiche"), fh=PH()&&F&&!F.hidden&&F.dataset.half==="1"?Math.round(R.bottom-F.getBoundingClientRect().top):0, lh=L.height?Math.round(R.bottom-L.top):0;   /* liste masquée (fiche ouverte) : 0 */
  const FD=!PH()&&F&&!F.hidden&&onMap()?F.getBoundingClientRect():null, B=FD&&FD.height>R.height*.5?FD:L;
  return PH()?{top:0,left:0,right:0,bottom:Math.max(0,lh,fh)}:{top:0,left:B.height>R.height*.5?Math.max(0,Math.round(B.right-R.left)):0,right:0,bottom:0};};
 function padSync(){if(!M||DOWN||M.isMoving()) return; const p=padP(), c=M.getPadding(); if(["top","left","right","bottom"].some(k=>Math.abs((c[k]||0)-p[k])>2)) M.setPadding(p);}
 const pad=()=>PH()?{top:60,left:56,right:56,bottom:12}:{top:40,left:24,right:40,bottom:40};   /* marges du cadrage, en plus de la marge permanente */
 const EMPTY={type:"FeatureCollection",features:[]};
 const km=(la1,lo1,la2,lo2)=>Math.hypot((lo2-lo1)*Math.cos(la1*Math.PI/180)*111.32,(la2-la1)*110.57);
 function mapInit(){if(M||!window.maplibregl) return; if(!webgl()){mapMsg("Cette carte demande WebGL, indisponible dans ce navigateur."); return;}
  ML=window.maplibregl;
  try{M=new ML.Map({container:"v2map",style:MLSTYLE(),center:[-0.6,47.75],zoom:6,minZoom:4,maxZoom:18.5,maxPitch:70,attributionControl:false});}catch(e){M=null; mapMsg("La carte n'a pas pu démarrer."); return;}
  M.addControl(new ML.AttributionControl({compact:true}),PH()?"top-right":"bottom-right");
  if(!PH()) M.addControl(new ML.NavigationControl({visualizePitch:true}),"top-right");   /* boutons : zoom, boussole (inclinaison et rotation) */
  /* une couche refusée par MapLibre ne lève pas d'erreur : elle est notée (les tuiles et polices manquantes, elles, sont ignorées) */
  M.on("error",e=>{const er=e&&e.error, m=String(er&&er.message||er||""); if(!(er&&er.status)&&!/fetch|network|load|glyph|tile|abort/i.test(m)&&V2MAPN.err.length<10) V2MAPN.err.push(m);});
  M.on("load",()=>{padSync(); mapLayers(); MREADY=true; concMap(V.city); if(FLYP&&FLYP===V.sel&&selPos(FLYP).f){LCITY=V.city; drawMap(); flyAd(FLYP,true); FLYP=null;} else drawMap(true); lignesLoad(); M.on("resize",()=>setTimeout(padSync,0)); const at=$("v2map").querySelector(".maplibregl-ctrl-attrib"); if(at) at.classList.remove("maplibregl-compact-show");});   /* sources de la carte repliées (bouton i) */
  $("v2map").parentNode.classList.add("v2zw");   /* départ sur l'Ouest : pas de légende des quartiers */
  M.on("click",mapClick);
  /* survol (souris seulement) : une fois par image au plus, rien pendant que la carte bouge ; la bulle disparaît dès que la carte bouge ou que la souris sort */
  if(!PH()){let HR=0, HE=null; M.on("mousemove",e=>{HE=e; if(!HR) HR=requestAnimationFrame(()=>{HR=0; mapHover(HE);});}); M.on("mouseout",hoverOff); M.on("movestart",hoverOff);}
  /* gestes en cours (doigt ou bouton appuyé, molette récente) : l'inclinaison automatique attend qu'ils soient finis */
  const cont=M.getCanvasContainer(); cont.addEventListener("pointerdown",()=>{DOWN=true;},true); ["pointerup","pointercancel"].forEach(ev=>addEventListener(ev,()=>{DOWN=false;},true));
  cont.addEventListener("wheel",()=>{WHL=Date.now();},{capture:true,passive:true});
  M.on("movestart",e=>{if(!(e&&e.v2auto)) clearTimeout(PT); if(TPOP) TPOP.remove();});
  M.on("moveend",mapMoved);
  M.on("pitchstart",e=>{if(e&&e.originalEvent) MANP=true;});   /* inclinaison réglée à la main : on n'y touche plus */
  window.V2MAP=()=>M;}
 function mapLayers(){const dk=DARK(), L=M.getStyle().layers, lab=(L.find(l=>l.type==="symbol")||{}).id, below=M.getLayer("building")?"building":lab;
  /* les noms des villes ont leur propre source : sans police (hors ligne), seuls les noms manquent, pas les cercles */
  ["villes","vnoms","quartiers","qnoms","asel"].forEach(s=>{if(!M.getSource(s)) M.addSource(s,{type:"geojson",data:EMPTY});});
  /* annonces regroupées quand elles se recouvrent (même immeuble, ou même position approchée) ; les nombres ont leur propre source
     (mêmes données, mêmes regroupements) : sans police, seuls les nombres manquent */
  const CLU={type:"geojson",data:EMPTY,cluster:true,clusterRadius:9,clusterMaxZoom:19,maxzoom:20,clusterProperties:{irr:["max",["get","irr"]],st:[["any",["accumulated"],["get","st"]],["get","st"]],nw:[["any",["accumulated"],["get","nw"]],["get","nw"]]}};
  ["annonces","anombres"].forEach(s=>{if(!M.getSource(s)) M.addSource(s,Object.assign({},CLU));});
  if(!M.getSource("lignes")) M.addSource("lignes",{type:"geojson",data:LIGF?{type:"FeatureCollection",features:LIGF}:EMPTY}); V2MAPN.lignes=LIGF?LIGF.length:0;
  const zf=(a,b,v0,v1)=>["interpolate",["linear"],["zoom"],a,v0,b,v1], hov=["boolean",["feature-state","hover"],false];
  /* quartiers : apparaissent en approchant d'une ville, sous les immeubles et les rues (la ville se lit à travers) ;
     de près, la teinte s'éclaircit pour laisser voir les immeubles */
  const qo=k=>["case",hov,["+",["*",["get","op"],k],.2],["*",["get","op"],k]];
  M.addLayer({id:"q-fill",type:"fill",source:"quartiers",minzoom:ZQ-.6,paint:{"fill-color":["get","c"],"fill-opacity":["interpolate",["linear"],["zoom"],ZQ-.6,0,ZQ+.3,qo(1),12.5,qo(1),15,qo(dk?.5:.6)]}},below);
  M.addLayer({id:"q-line",type:"line",source:"quartiers",minzoom:ZQ-.6,paint:{"line-color":dk?"#0b1020":"#ffffff","line-opacity":zf(ZQ-.6,ZQ+.3,0,.85),"line-width":zf(10,15,.6,1.8)}},below);
  /* immeubles en 3D, sur les deux fonds : ils montent entre les zooms 13 et 14 */
  if(M.getSource("openmaptiles")){
   if(M.getLayer("building-3d")) M.setLayoutProperty("building-3d","visibility","none");
   if(M.getLayer("building")) M.setLayerZoomRange("building",M.getLayer("building").minzoom||0,13);   /* les immeubles à plat laissent la place aux immeubles en relief */
   M.addLayer({id:"b3d",type:"fill-extrusion",source:"openmaptiles","source-layer":"building",minzoom:13,filter:["!",["has","hide_3d"]],
    paint:{"fill-extrusion-color":dk?"#46536b":"#d9d6cf","fill-extrusion-opacity":.9,
     "fill-extrusion-height":zf(13,14,0,["coalesce",["get","render_height"],8]),"fill-extrusion-base":zf(13,14,0,["coalesce",["get","render_min_height"],0])}},lab);
   /* autour : lignes de tram et de métro en ville ; de près, arrêts, gares et commerces du quotidien (données du fond de carte) */
   const PC=POIC();
   /* trains : voies principales du fond de carte, en traits de chemin de fer, dès que l'on voit la région */
   const rail=["all",["==",["get","class"],"rail"],["!",["has","service"]],["match",["get","brunnel"],["tunnel"],false,true]];
   M.addLayer({id:"p-rail",type:"line",source:"openmaptiles","source-layer":"transportation",minzoom:8,filter:rail,layout:{"line-join":"round"},
    paint:{"line-color":dk?"#8b96a6":"#5b6472","line-width":zf(8,15,1,3),"line-opacity":zf(8,8.6,0,.85)}},lab);
   M.addLayer({id:"p-rail2",type:"line",source:"openmaptiles","source-layer":"transportation",minzoom:11,filter:rail,
    paint:{"line-color":dk?"#0b1020":"#ffffff","line-width":zf(11,15,.6,1.6),"line-dasharray":[2,3],"line-opacity":zf(11,11.6,0,1)}},lab);
   /* vue dézoomée : les grandes lignes (SNCF Réseau, data/rail.json : grande vitesse, et lignes à 140 km/h et plus) ; le fond de carte
      n'a pas de voies ferrées sous le zoom 8 ; en approchant, elles laissent la place aux voies du fond de carte */
   if(!M.getSource("rfn")) M.addSource("rfn",{type:"geojson",data:typeof RAILQ!=="undefined"&&RAILQ&&RAILQ.features?RAILQ:EMPTY});
   M.addLayer({id:"p-rfn",type:"line",source:"rfn",maxzoom:8.6,filter:["==",["get","v"],"gl"],layout:{"line-join":"round","line-cap":"round"},
    paint:{"line-color":dk?"#8b96a6":"#5b6472","line-width":zf(4,8,.8,1.6),"line-opacity":zf(8,8.6,.55,0)}},lab);
   M.addLayer({id:"p-rfn2",type:"line",source:"rfn",maxzoom:8.6,filter:["==",["get","v"],"lgv"],layout:{"line-join":"round","line-cap":"round"},
    paint:{"line-color":dk?"#b4bdca":"#3f4756","line-width":zf(4,8,1.8,3.2),"line-opacity":zf(8,8.6,.65,0)}},lab);
   M.addLayer({id:"p-dot",type:"circle",source:"openmaptiles","source-layer":"poi",minzoom:14,
    filter:["any",["match",["get","class"],["bus","rail"],true,false],["match",["get","subclass"],["supermarket","convenience","bakery","pharmacy","greengrocer","butcher","deli"],true,false]],
    paint:{"circle-color":["case",["match",["get","class"],["bus","rail"],true,false],PC[0],PC[1]],"circle-radius":zf(14,18,2.6,5.5),
     "circle-opacity":zf(14,14.4,0,1),"circle-stroke-color":dk?"#0b1020":"#ffffff","circle-stroke-width":1,"circle-stroke-opacity":zf(14,14.4,0,1)}});}
  /* résidences étudiantes (pleines, taille selon le nombre de logements) et grands projets de logements à venir (cercles vides), de près */
  if(!M.getSource("conc")) M.addSource("conc",{type:"geojson",data:EMPTY});
  {const dk=DARK(), ink=dk?"#cbd5e1":"#334155", rp=["get","s"];
   M.addLayer({id:"p-conc",type:"circle",source:"conc",minzoom:12,
    paint:{"circle-radius":["interpolate",["linear"],["zoom"],12,["*",.55,rp],17,["*",1.3,rp]],"circle-color":["case",["==",["get","k"],"r"],ink,"rgba(0,0,0,0)"],
     "circle-stroke-color":["case",["==",["get","k"],"r"],dk?"#0b1020":"#ffffff",ink],"circle-stroke-width":["case",["==",["get","k"],"r"],1.2,2],
     "circle-opacity":zf(12,12.4,0,.85),"circle-stroke-opacity":zf(12,12.4,0,1)}},M.getLayer("p-dot")?"p-dot":undefined);}
  /* lignes de bus, tram et métro, aux couleurs du réseau ; les plus fréquentées un peu plus épaisses, tram et métro par-dessus */
  const tr=["boolean",["get","tr"],false], fq=["min",1,["/",["get","f"],150]];
  M.addLayer({id:"p-lig",type:"line",source:"lignes",minzoom:10.5,layout:{"line-join":"round","line-cap":"round","line-sort-key":["case",tr,2,1]},
   paint:{"line-color":["get","c"],"line-width":["interpolate",["linear"],["zoom"],10.5,["case",tr,1.8,["+",.5,fq]],16,["case",tr,5.5,["+",1.6,["*",2,fq]]]],
    "line-opacity":["interpolate",["linear"],["zoom"],10.5,0,11.2,["case",tr,.9,.55]]}},M.getLayer("p-dot")?"p-dot":undefined);   /* sous les arrêts, les annonces et les noms */
  /* noms des quartiers, en approchant (source à part : sans police, seuls les noms manquent) */
  M.addLayer({id:"q-lab",type:"symbol",source:"qnoms",minzoom:12.3,layout:{"text-field":["get","lab"],"text-font":["Noto Sans Regular"],"text-size":zf(12.3,16,11,13.5),"text-max-width":8,"symbol-sort-key":["get","rk"],"text-padding":4},
   paint:{"text-color":dk?"#c9d1dc":"#3b4656","text-halo-color":dk?"#0b1020":"#ffffff","text-halo-width":1.5,"text-opacity":zf(12.3,12.9,0,1)}});
  /* annonces : de plus en plus grosses en approchant ; anneau jaune : suivi, ardoise : nouvelle ;
     point plein : adresse exacte ou à 100 m près, point creux : position approchée (la zone possible est dessinée quand l'annonce est ouverte) */
  const sel=["boolean",["get","sel"],false], st=["boolean",["get","st"],false], nw=["boolean",["get","nw"],false], ap=["boolean",["get","ap"],false], seul=["!",["has","point_count"]];
  const irrC=["step",["coalesce",["get","irr"],-99],cv("var(--map-bad)"),2.5,cv("var(--map-warn)"),5,cv("var(--map-ok)")];
  M.addLayer({id:"a-zone",type:"circle",source:"asel",minzoom:ZA,filter:ap,paint:{
   "circle-radius":["interpolate",["exponential",2],["zoom"],0,["get","rz"],22,["*",["get","rz"],4194304]],"circle-pitch-alignment":"map","circle-pitch-scale":"map",
   "circle-color":["get","c"],"circle-opacity":.13,"circle-stroke-color":["get","c"],"circle-stroke-width":1.6,"circle-stroke-opacity":.85}});
  const dot=(id,src,f)=>{M.addLayer({id,type:"circle",source:src,minzoom:ZA-.5,filter:f,paint:{
   "circle-radius":["interpolate",["linear"],["zoom"],ZA-.5,["case",sel,7,3.5],12,["case",sel,11,7],16,["case",sel,14,10]],
   "circle-color":["get","c"],"circle-opacity":zf(ZA-.5,ZA,0,1),"circle-stroke-opacity":zf(ZA-.5,ZA,0,1),
   "circle-stroke-color":["case",st,cv("var(--fenetre)"),nw,cv("var(--accent)"),dk?"#0b1020":"#ffffff"],"circle-stroke-width":["case",["any",st,nw,sel],2.5,1.2]}});
   M.addLayer({id:id.replace("dot","hole"),type:"circle",source:src,minzoom:ZA-.5,filter:["all",f,ap],paint:{
   "circle-radius":["interpolate",["linear"],["zoom"],ZA-.5,["case",sel,3,1.3],12,["case",sel,5,3],16,["case",sel,6.5,4.6]],
   "circle-color":dk?"#0b1020":"#ffffff","circle-opacity":zf(ZA-.5,ZA,0,1)}});};
  dot("a-dot","annonces",seul);
  /* pastille d'un groupe : couleur du meilleur rendement du groupe, son nombre d'annonces au milieu */
  M.addLayer({id:"a-clu",type:"circle",source:"annonces",minzoom:ZA-.5,filter:["has","point_count"],paint:{
   "circle-radius":["interpolate",["linear"],["zoom"],ZA-.5,["+",6,["*",1.2,["sqrt",["get","point_count"]]]],16,["+",12,["*",2,["sqrt",["get","point_count"]]]]],
   "circle-color":irrC,"circle-opacity":zf(ZA-.5,ZA,0,1),"circle-stroke-opacity":zf(ZA-.5,ZA,0,1),
   "circle-stroke-color":["case",["boolean",["get","st"],false],cv("var(--fenetre)"),["boolean",["get","nw"],false],cv("var(--accent)"),dk?"#0b1020":"#ffffff"],"circle-stroke-width":2.5}});
  M.addLayer({id:"a-clu-n",type:"symbol",source:"anombres",minzoom:ZA,filter:["has","point_count"],layout:{"text-field":["to-string",["get","point_count"]],"text-font":["Noto Sans Bold"],"text-size":zf(ZA,16,10,13),"text-allow-overlap":true,"text-ignore-placement":true},
   paint:{"text-color":"#ffffff","text-halo-color":"rgba(0,0,0,.35)","text-halo-width":.8}});
  dot("a-sdot","asel",["boolean",true]);   /* l'annonce ouverte, au-dessus des groupes */
  /* villes : de loin seulement, elles s'effacent quand les quartiers arrivent */
  const vo=zf(ZQ-.4,ZQ+.5,["get","op"],0);
  /* de très loin (zoom 4 à 6,5), les ronds et les noms rapetissent pour ne pas se chevaucher ; les noms qui se gênent encore s'effacent (les villes qui ont le plus d'annonces d'abord) */
  M.addLayer({id:"v-dot",type:"circle",source:"villes",maxzoom:ZV,paint:{"circle-radius":["interpolate",["linear"],["zoom"],4,["*",.35,["get","r"]],5,["*",.55,["get","r"]],6.5,["get","r"]],"circle-color":["get","c"],"circle-opacity":vo,"circle-stroke-color":"#ffffff","circle-stroke-width":zf(4,6.5,1,2),"circle-stroke-opacity":vo}});
  M.addLayer({id:"v-lab",type:"symbol",source:"vnoms",maxzoom:ZV,layout:{"text-field":["get","lab"],"text-font":["Noto Sans Bold"],"text-size":zf(4,6.5,10,12.5),"text-variable-anchor":["bottom","top","right","left"],"text-radial-offset":1.15,"symbol-sort-key":["get","rk"],"text-padding":2},
   paint:{"text-color":dk?"#e5e9f0":"#18202c","text-halo-color":dk?"#0b1020":"#ffffff","text-halo-width":1.7,"text-opacity":vo}});}
 /* contour d'un quartier (latitude, longitude comme Leaflet) en GeoJSON (longitude, latitude), anneaux fermés */
 function geoPoly(g){const dep=a=>Array.isArray(a)?1+dep(a[0]):0, ring=r=>{const o=r.filter(p=>isFinite(p[0])&&isFinite(p[1])).map(p=>[p[1],p[0]]); if(o.length&&(o[0][0]!==o[o.length-1][0]||o[0][1]!==o[o.length-1][1])) o.push(o[0]); return o;};
  const d=dep(g); return d===2?{type:"Polygon",coordinates:[ring(g)]}:d===3?{type:"Polygon",coordinates:g.map(ring)}:d===4?{type:"MultiPolygon",coordinates:g.map(p=>p.map(ring))}:null;}
 function bbox(P){let a=180,b=90,c=-180,d=-90; P.forEach(([x,y])=>{if(x<a)a=x; if(y<b)b=y; if(x>c)c=x; if(y>d)d=y;}); return a<=c?[[a,b],[c,d]]:null;}
 const geoPts=F=>{const P=[], w=a=>{if(typeof a[0]==="number") P.push(a); else a.forEach(w);}; F.forEach(f=>w(f.geometry.coordinates)); return P;};
 /* repères de la ville : gares, campus, centre */
 const REPL={gare:["Gare","M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M9 21l2-4M15 21l-2-4"],univ:["Campus","M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"],centre:["Centre","M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"]};
 function concMap(ck){if(!M||!MREADY||!M.getSource("conc")) return; const J=ck&&typeof concData==="function"?concData(ck):null; if(J===undefined) return;
  const F=[]; if(J){J.res.forEach(x=>F.push({type:"Feature",properties:{k:"r",s:Math.min(11,4+Math.sqrt(x[3]||60)/2.6),t:`Résidence étudiante · ${x[2]}${x[3]?` · ${nf(x[3])} logements`:""}${x[4]==="crous"?" (Crous)":x[5]===2?" · autorisée, pas commencée":x[5]===5?" · en chantier":""}`},geometry:{type:"Point",coordinates:[x[0],x[1]]}}));
   J.pc.filter(x=>x[6]>=20&&x[2]>=CN_DEPUIS&&x[3]!==6&&x[10]!==2).forEach(x=>F.push({type:"Feature",properties:{k:"p",s:Math.min(11,4+Math.sqrt(x[6])/2.6),t:`Projet · ${nf(x[6])} logements${x[7]?` dont ${nf(x[7])} studios`:""}${x[10]?" · "+CNTY[x[10]]:""} · ${x[3]===5?"en chantier":"autorisé en "+cnMois(x[2])}${x[13]?" · "+x[13]:""}`},geometry:{type:"Point",coordinates:[x[0],x[1]]}}));}
  M.getSource("conc").setData({type:"FeatureCollection",features:F}); V2MAPN.conc=F.length;}
 document.addEventListener("v2conc",e=>{if(e.detail&&e.detail.ck===V.city) concMap(V.city);});
 function reperes(ck){concMap(ck); RCK=ck||null; RMK.forEach(m=>m.remove()); RMK=[]; if(!ck||typeof REPQ==="undefined"||!REPQ[ck]) return;
  Object.entries(REPQ[ck]).forEach(([k,p])=>{const d=REPL[k.replace(/\d+$/,"")]; if(!d||!Array.isArray(p)||!isFinite(p[0])) return; const el=document.createElement("div"); el.className="v2rep"; el.title=d[0];
   el.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d[1]}"/></svg><span>${d[0]}</span>`; RMK.push(new ML.Marker({element:el,anchor:"bottom"}).setLngLat([p[1],p[0]]).addTo(M));});}
 /* les quartiers des 22 villes (≈ 900 contours, quelques millisecondes) : refaits seulement quand le calcul a changé */
 function quartiersGeo(){const Q=[]; let id=0; const k=qmK(), m=QM[k]; QBR=k==="irr"?null:qBreaks(k);
  C.forEach(c=>{const ck=c.k; if(!IR[ck]||typeof IRIS==="undefined"||!IRIS[ck]) return; const ll=irisLL(ck);
   IR[ck].list.forEach(t=>{const g=ll[t.i], geo=g&&geoPoly(g); if(!geo) return; let x=null;
    if(V.tous){const q=stats(ck,t.code); if(q.irr!=null) x=q;} else try{x=t.type==="H"?(QX[t.ck+t.i]||calcIris(t)):null;}catch(_){}
    const nom=`${t.name} (${cityName(ck)})`, rd=x&&x.irr!=null?(V.tous?`médiane ${pctS(x.irr)} (${x.n} annonces)`:pctS(x.irr)):"";
    let c=colXm(x), op=x?.38:.12, tt=nom+(rd?" · "+rd:"");
    if(k!=="irr"){let v=null; try{v=t.type==="H"&&t.price?m.f(t):null;}catch(_){}
     if(v==null||!isFinite(v)){c="#9aa3ad"; op=.08; tt=`${nom} · ${m.l.toLowerCase()} : pas de donnée`;}
     else{c=qCol(v,QBR); op=m.bin&&!v?.06:.55; tt=`${nom} · ${m.u(v)}${rd?" · rendement "+rd:""}`;}}
    Q.push({type:"Feature",id:id++,properties:{ck,code:t.code,c,op,t:tt},geometry:geo});});});
  return Q;}
 /* noms des quartiers : au centre de leur plus grande partie, les quartiers où il se vend le plus passent devant */
 function quartiersNoms(){const N=[]; C.forEach(c=>{const ck=c.k; if(!IR[ck]) return; const D=dvfC(ck);
   IR[ck].list.forEach(t=>{if(t.type!=="H"||!isFinite(t.cx)||!isFinite(t.cy)) return; const [la,lo]=unproj(t.cx,t.cy); if(!isFinite(la)||!isFinite(lo)) return;
    N.push({type:"Feature",properties:{lab:t.name,rk:-((D&&D.q[t.code]&&D.q[t.code].n)||0)},geometry:{type:"Point",coordinates:[lo,la]}});});});
  return N;}
 function drawMap(fit){if(!M||!MREADY) return; const set=(s,f)=>{const src=M.getSource(s); if(src) src.setData({type:"FeatureCollection",features:f}); V2MAPN[s]=f.length;};
  const VF=C.map((c,i)=>{const x=cx(c), [m]=cityCnt(c.k);
   return {type:"Feature",id:i,properties:{k:c.k,c:colXm(x),op:m?1:.45,r:m?Math.round((PH()?6:8)+Math.sqrt(m)*1.7):5,lab:`${c.name} ${pctS(x.irr)}${m?` · ${m}`:""}`,rk:-m,t:`${c.name} · ${pctS(x.irr)} · ${m} annonce${m>1?"s":""} pour nos critères · Paris en train : ${hm(c.paris)}`},geometry:{type:"Point",coordinates:[c.lon,c.lat]}};});
  set("villes",VF); set("vnoms",VF);
  const f0=feed(), qk=qmK()+(DARK()?"d":"c"); if(QSIG!==f0||QSK!==qk){QSIG=f0; QSK=qk; set("quartiers",quartiersGeo());}
  if(!QNSET){QNSET=true; set("qnoms",quartiersNoms());}
  /* les annonces de toutes les villes, dans la vue choisie (nos critères, nouvelles, baisses…) ; un bien suivi dont l'adresse
     a été saisie est placé à cette adresse ; une position approchée est dessinée en point creux */
  const AF=[], urls=new Set(f0.map(o=>o.url));
  market(null).forEach(o=>{const bb=bienOf(o.url), own=hasLL(bb), f=own?{la:+bb.lat,lo:+bb.lon,r:0}:o.f; if(!f||f.la==null) return; const q=own?0:posQ(f), r=f.r!=null?+f.r:400;
   AF.push({type:"Feature",id:AF.length,properties:{k:key(o),c:mapC(colIrr(o.x.irr)),irr:o.x.irr,sel:V.sel===key(o),nw:!!o.nw,st:inShort(o),ap:q>=2,rz:r/mpp0(f.la),
    t:`${keur(o.a[2])} · ${String(o.a[0]).replace(".",",")} m² · ${pctS(o.x.irr)}${V.tous?" · "+tyOfO(o):""}${own?" · adresse saisie":q>=2?` · position approchée${f.r!=null?` (à ${f.r} m près)`:""}`:""}`},geometry:{type:"Point",coordinates:[f.lo,f.la]}});});
  /* nos biens saisis à la main (ou dont l'annonce n'est plus relevée), à leur adresse */
  BIENS.filter(b=>!isOut(b)&&hasLL(b)&&!(b.url&&urls.has(b.url))).forEach(b=>{let x=null; try{x=calcBien(b).x;}catch(_){} const k=`b|${b.id}`;
   AF.push({type:"Feature",id:AF.length,properties:{k,c:mapC(colIrr(x&&x.irr)),irr:x&&x.irr,sel:V.sel===k,nw:false,st:true,ap:false,rz:0,t:`${keur(+b.prix)} · ${String(b.surface||"?").replace(".",",")} m² · ${pctS(x&&x.irr)} · nos biens, adresse saisie`},geometry:{type:"Point",coordinates:[+b.lon,+b.lat]}});});
  const AS=AF.filter(f=>f.properties.sel), AO=AF.filter(f=>!f.properties.sel); set("annonces",AO); set("anombres",AO); set("asel",AS); V2MAPN.annonces=AF.length; V2MAPN.groupes=null;
  if(RCK!==(V.city||null)) reperes(V.city);
  if(fit||LCITY!==V.city){LCITY=V.city; MANP=false;
   if(V.city) fitCity(V.city,fit); else {const b=bbox(C.map(c=>[c.lon,c.lat])); if(b) fitLater(b,{pitch:0,bearing:0,duration:fit?0:800,pad:PH()?{top:56,left:20,right:44,bottom:8}:null});}}   /* téléphone : place des noms des villes à droite des points */
  mapLegend();}
 /* une ville : tous ses quartiers dans le cadre, assez près pour être « en ville » (inclinée) */
 function fitCity(ck,now){const P=[]; if(typeof IRIS!=="undefined"&&IRIS[ck]) Object.values(irisLL(ck)).forEach(g=>{const w=a=>{if(typeof a[0]==="number") P.push([a[1],a[0]]); else a.forEach(w);}; w(g);});
  const c=C.find(v=>v.k===ck); if(!P.length&&c) P.push([c.lon-.05,c.lat-.03],[c.lon+.05,c.lat+.03]); const b=bbox(P); if(b) fitLater(b,{pitch:P1(),bearing:-12,duration:now?0:1000},ZV+.3);}
 /* cadrer après que la fiche s'est ouverte ou fermée (la carte change de largeur) */
 function fitLater(b,o,zmin){requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!M) return; M.resize(); padSync(); const cam=M.cameraForBounds(b,{padding:o.pad||pad(),bearing:o.bearing||0}); if(!cam) return;
  if(zmin&&cam.zoom<zmin) cam.zoom=zmin; const opt=Object.assign({},cam,o); camAuto(opt,o.duration?"easeTo":"jumpTo");}));}
 /* nos animations de caméra sont marquées : leur fin, ou leur interruption par un geste, ne relance rien (avant : chaque fin relançait
    l'inclinaison, qui annulait le geste en cours — la carte se bloquait quand on la bougeait pendant l'animation) */
 const camAuto=(o,how)=>M[how||"easeTo"](o,{v2auto:true});
 const band=z=>PB=z<ZV-.5?0:z<ZV?(PB===0?0:1):z<Z3?1:z<Z3+.4?(PB===2?2:1):2;
 /* l'inclinaison suit le zoom, une fois le geste fini (doigt levé, molette arrêtée) */
 function tilt(){if(!M||!MREADY||DOWN||M.isMoving()||Date.now()-WHL<200) return; const b=band(M.getZoom());
  if(!b){MANP=false; if(M.getPitch()>.5||Math.abs(M.getBearing())>.5) camAuto({pitch:0,bearing:0,duration:600});}
  else if(!MANP){const p=b===2?P2():P1(); if(Math.abs(M.getPitch()-p)>3) camAuto({pitch:p,duration:700});}
  mapLegend();}
 /* après chaque mouvement : la liste suit la ville au centre ; l'inclinaison suit, sauf après une de nos animations */
 function mapMoved(e){if(!M||!MREADY) return; const z=M.getZoom(); band(z); if(!onMap()) return;   /* carte cachée (vue Liste, autre espace) : la ville choisie ne bouge pas */
  if(!(e&&e.v2auto)){clearTimeout(PT); PT=setTimeout(tilt,250);}
  let ck=V.city;
  if(z>=ZV){const c=M.getCenter(); let best=null, bd=1e9; C.forEach(v=>{const d=km(c.lat,c.lng,v.lat,v.lon); if(d<bd){bd=d; best=v.k;}}); ck=bd<=25?best:null;}
  else if(z<ZQ) ck=null;
  if(V.sel&&/^[vb]\|/.test(V.sel)) ck=V.city;   /* fiche d'une annonce ouverte : la liste d'avant reste celle d'avant */
  if(ck!==V.city){V.city=ck; LCITY=ck; save(); if(onMap()){mapList(); scope();} reperes(ck);
   if(ck&&V.sel&&V.sel.startsWith("c|")&&V.sel!==`c|${ck}`){V.sel=`c|${ck}`; fiche();}}   /* la fiche d'une ville suit la ville au centre */
  const zl=$("v2map"); if(zl){zl.classList.toggle("v2zlo",z<12.5); zl.parentNode.classList.toggle("v2zw",z<ZQ);}   /* repères : icône seule de loin, nom en approchant */
  mapLegend();}
 /* un clic : annonce, sinon ville (de loin), sinon quartier (une petite marge autour du doigt) */
 function mapClick(e){const r=PH()?12:6, box=[[e.point.x-r,e.point.y-r],[e.point.x+r,e.point.y+r]], at=(l,b)=>M.getLayer(l)?M.queryRenderedFeatures(b||e.point,{layers:[l]}):[];
  const a=at("a-sdot",box).concat(at("a-dot",box)); if(a.length){openSel(a[0].properties.k); return;}
  const g=at("a-clu",box); if(g.length){grpPop(g[0],e.lngLat); return;}
  const pr=PH()?10:5, po=at("p-dot",[[e.point.x-pr,e.point.y-pr],[e.point.x+pr,e.point.y+pr]]); if(po.length){tapPop(poiTxt(po[0].properties),e.lngLat); return;}
  const cn=at("p-conc",[[e.point.x-pr,e.point.y-pr],[e.point.x+pr,e.point.y+pr]]); if(cn.length){tapPop(cn[0].properties.t,e.lngLat); return;}
  const v=M.getZoom()<ZQ+.3?at("v-dot",box).concat(at("v-lab")):[]; if(v.length){goCity(v[0].properties.k); return;}
  const q=at("q-fill"); if(q.length) openSel(`q|${q[0].properties.ck}|${q[0].properties.code}`);}
 /* les annonces d'un groupe, dans une bulle où l'on peut cliquer (la bulle du survol, elle, ne capte jamais la souris) */
 let GPOP=null, TPOP=null, TPT=0;
 /* bulle d'un arrêt ou d'un commerce touché : son nom, quelques secondes */
 function tapPop(t,ll){if(!TPOP) TPOP=new ML.Popup({closeButton:false,closeOnClick:true,className:"v2pop",offset:10}); if(POP) POP.remove();
  TPOP.setLngLat(ll).setText(t); if(!TPOP.isOpen()) TPOP.addTo(M); clearTimeout(TPT); TPT=setTimeout(()=>{if(TPOP) TPOP.remove();},4000);}
 function grpPop(f,ll){const src=M.getSource("annonces"), id=f.properties.cluster_id, n=f.properties.point_count; if(!src||id==null) return;
  Promise.resolve(src.getClusterLeaves(id,60,0)).then(L=>{if(!L||!L.length) return; if(POP) POP.remove(); if(GPOP) GPOP.remove();
   const F=L.map(x=>x.properties).sort((a,b)=>(b.irr??-99)-(a.irr??-99)), ap=F.every(x=>x.ap);
   const html=`<div class="v2gph"><b>${n} annonces ${ap?"dans la même zone":"au même endroit"}</b>${ap?`<small>positions approchées : l'adresse exacte n'est pas donnée</small>`:""}</div><div class="v2gpl">${F.slice(0,12).map(x=>`<button type="button" data-v2open="${esc(x.k)}"><i style="background:${esc(x.c)}"></i>${esc(x.t)}</button>`).join("")}${F.length>12?`<small>et ${F.length-12} autres</small>`:""}</div>`;
   GPOP=new ML.Popup({closeButton:true,closeOnClick:true,className:"v2gpop",maxWidth:"320px",offset:14}).setLngLat(f.geometry.coordinates||ll).setHTML(html).addTo(M);}).catch(()=>{});}
 function hoverQ(id){if(id===HQ) return; if(HQ!=null){try{M.setFeatureState({source:"quartiers",id:HQ},{hover:false});}catch(_){}} HQ=id; if(id!=null){try{M.setFeatureState({source:"quartiers",id},{hover:true});}catch(_){}}}
 function hoverOff(){if(!M) return; if(POP) POP.remove(); hoverQ(null); M.getCanvas().style.cursor="";}
 function mapHover(e){if(!MREADY||!e||M.isMoving()) return; const L=["a-sdot","a-dot","a-clu","p-dot","p-conc","p-lig","v-dot","q-fill"].filter(l=>M.getLayer(l)), f=L.length?M.queryRenderedFeatures([[e.point.x-4,e.point.y-4],[e.point.x+4,e.point.y+4]],{layers:L}):[], h=f.find(x=>x.layer.id!=="v-dot"||M.getZoom()<ZQ+.3);
  M.getCanvas().style.cursor=h&&h.layer.id!=="p-lig"?"pointer":"";
  hoverQ(h&&h.layer.id==="q-fill"&&h.id!=null?h.id:null);
  if(!h){if(POP) POP.remove(); return;}
  if(!POP) POP=new ML.Popup({closeButton:false,closeOnClick:false,className:"v2pop",offset:12});
  POP.setLngLat(e.lngLat).setText(h.layer.id==="p-dot"?poiTxt(h.properties):h.layer.id==="p-conc"?h.properties.t:h.layer.id==="a-clu"?`${h.properties.point_count} annonces ici · jusqu'à ${pctS(h.properties.irr)} · cliquez pour la liste`:h.properties.t); if(!POP.isOpen()) POP.addTo(M);}
 /* une annonce ouverte : la vue s'approche et s'incline, les immeubles autour apparaissent */
 /* position d'une annonce ou d'un bien ouvert ({la, lo, r} ; r = flou en mètres) et sa ville */
 function selPos(s){let f=null, ck=null;
  if(s.startsWith("b|")){const b=BIENS.find(x=>x.id===s.slice(2)); if(b){ck=b.ville; if(hasLL(b)) f={la:+b.lat,lo:+b.lon,r:0};}}
  else if(s[0]==="v"){const o=feed().find(x=>key(x)===s); if(o){ck=o.ck; const bb=bienOf(o.url); f=hasLL(bb)?{la:+bb.lat,lo:+bb.lon,r:0}:o.f;}}
  return {f:f&&f.la!=null&&f.lo!=null?f:null,ck};}
 /* now : la carte s'y place d'un coup (retour sur la carte après avoir ouvert l'annonce dans un autre onglet) */
 function flyAd(s,now){if(!M||!MREADY||!onMap()) return; const f=selPos(s).f;
  if(!f) return; MANP=false; const r=f.r==null?400:+f.r, zt=r<=100?16:r<=300?15.2:r<=600?14.5:13.8, o={center:[f.lo,f.la],zoom:r<=100&&!now?Math.max(M.getZoom(),zt):zt,pitch:P2()};
  if(now) camAuto(o,"jumpTo"); else camAuto(Object.assign(o,{duration:1200,essential:true}),"flyTo");}
 /* annonce ou bien ouvert depuis un autre onglet (Annonces, Nos biens…) : la carte s'y placera quand on y reviendra */
 let FLYP=null;
 function flyPending(){if(!FLYP||FLYP!==V.sel){FLYP=null; return false;} const p=selPos(FLYP);
  if(!p.f){FLYP=null; if(p.ck&&p.ck!==V.city){V.city=p.ck; save();} return false;}   /* sans position : la carte montre sa ville */
  if(p.ck){V.city=p.ck; LCITY=p.ck; save();} return true;}   /* la liste montre sa ville, sans recadrer la carte sur la ville entière */
 /* thème clair (par défaut), sombre, ou celui de l'appareil : propre à chacun ; la carte change de fond et garde ses couches */
 const MQD=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):{matches:false};
 const thMode=()=>{try{const t=localStorage.getItem("theme-v2"); return t==="dark"||t==="auto"?t:"light";}catch(_){return DARK()?"dark":"light";}};
 function setTheme(t){const a=t==="auto"?(MQD.matches?"dark":"light"):t==="dark"?"dark":"light", ch=document.documentElement.getAttribute("data-theme")!==a;
  document.documentElement.setAttribute("data-theme",a); try{localStorage.setItem("theme-v2",t==="auto"?"auto":a);}catch(_){}
  if(ch&&M&&MREADY){MREADY=false; QSIG=null; QNSET=false; hoverOff(); HQ=null; M.once("style.load",()=>{mapLayers(); MREADY=true; drawMap(); concMap(V.city);}); M.setStyle(MLSTYLE(),{diff:false});}
  render();}
 if(MQD.addEventListener) MQD.addEventListener("change",()=>{if(thMode()==="auto") setTheme("auto");});
 const themeSeg=()=>`<span class="v2seg" role="group" aria-label="Thème">${[["light","Clair"],["dark","Sombre"],["auto","Comme l'appareil"]].map(([k,l])=>`<button type="button" data-v2theme="${k}" aria-pressed="${thMode()===k}">${l}</button>`).join("")}</span>`;
 function mapList(){const el=$("v2mlist"); el.dataset.min=V.min?"1":"0"; el.dataset.big=V.big&&!V.min?"1":"0"; setTimeout(()=>{if(el.firstElementChild&&!el.querySelector(".v2grip")) el.insertAdjacentHTML("afterbegin",GRIP);},0);
  const ph=PH(), head=(t,sub)=>`<div class="v2mhead"><div class="v2crumb"><span>${t}</span><span class="v2sp"></span>${ph&&V.city?`<button type="button" class="v3citylk" data-v2cfiche="${V.city}" aria-label="Tout sur ${esc(cityName(V.city))} : prix, loyers, calcul, quartiers, habitants">Tout sur la ville ${CHEVR}</button>`:""}${ph?"":`<button type="button" class="v2btn sm" data-v2min aria-expanded="${!V.min}">${V.min?"Liste":"Réduire"}</button>`}</div>${sub}</div>`;
  const aRow=o=>`<div class="v2row v2r3${V.sel===key(o)?" on":""}" role="button" tabindex="0" data-v2open="${esc(key(o))}">${img(photo(o,200,150),"")}<b>${keur(o.a[2])} · ${String(o.a[0]).replace(".",",")} m²${V.tous?` <span class="v2ty">${tyOfO(o)}</span>`:""}${o.nw?'<span class="v2new">nouv.</span>':""}${inShort(o)?' <span class="v3suivi" title="suivi, dans Nos biens">★</span>':""}${ageChip(o)}</b><span class="v2rv" style="color:${cv(colIrr(o.x.irr))}">${pctS(o.x.irr)}</span><span class="v2rs">${esc(V.city?(o.t?o.t.name:o.a[1]||""):where(o))}${o.f.dpe?" · DPE "+o.f.dpe:""}</span><span style="text-align:right">${rng(o,64)}</span>${cfLine(o)}</div>`;
  const aRows=L=>(L.length?L.slice(0,80).map(aRow).join(""):`<p class="v2empty">Aucune annonce dans cette vue.</p>`)+(L.length>80?`<p class="v2sub" style="padding:10px 14px">Les 80 premières sur ${L.length} : toutes dans la vue Liste.</p>`:"");
  if(!V.city){const tip=tipB();
   if(V.obj==="annonces"){const L0=market(null);
    el.innerHTML=head(`L'Ouest · ${L0.length} ${typlL()}`,`${ph?objSeg():""}<div class="v2chips v2scroll">${vueChips(null)}</div><p class="v2sub">triés par rendement ${scn()}</p>`)+`<div class="v2mrows">${tip}${newsHtml(NEWS||bouge(),"ann")}${aRows(L0)}</div>`; return;}
   const rows=C.map(c=>({c,x:cx(c),k:cityCnt(c.k)})).sort((a,b)=>(b.x.irr??-99)-(a.x.irr??-99)), tot=rows.reduce((s,r)=>s+r.k[0],0);
   el.innerHTML=head(`L'Ouest · ${C.length} villes`,`${ph?objSeg():""}<p class="v2sub">${tyLabel()} · ${tot} annonce${tot>1?"s":""} pour nos critères, dans ${rows.filter(r=>r.k[0]).length} villes sur ${C.length}.</p>`)+`<div class="v2mrows">${tip}${newsHtml(NEWS||bouge(),"ann")}<h2 class="v2mh2">Les villes · ${V.tous?"médiane de leurs annonces, tous types":`moyenne d'${tyLow()==="studio"?"un studio":"un "+tyl()} type`}</h2>${rows.map(({c,x,k:[m,n]})=>`<div class="v2row${m?"":" v2dim"}" role="button" tabindex="0" data-v2city="${c.k}" style="grid-template-columns:minmax(0,1fr) auto"><b>${esc(c.name)}</b><span class="v2rv" style="color:${colX(x)}">${pctS(x.irr)}</span><span class="v2rs">${x.cost!=null?`${keur(x.cost)} tout compris · ${sgn(x.cf)}/mois`:"trop peu d'annonces pour une médiane"} · Paris ${hm(c.paris)}</span><span class="v2rs" style="text-align:right">${rng({x,z:cz(x)},70)}</span><span class="v2rs v2match">${n?(m?`<b>${m}</b> annonce${m>1?"s":""} sur ${n} pour nos critères`:n>1?`aucune des ${n} annonces pour nos critères`:"son annonce ne correspond pas à nos critères"):"pas d'annonces relevées"}</span></div>`).join("")}</div>`; return;}
  const L0=market(V.city);
  el.innerHTML=head(`${esc(cityName(V.city))} · ${L0.length} ${typlL()}`,`<div class="v2chips v2scroll">${vueChips(V.city)}</div><p class="v2sub">triés par rendement ${scn()}</p>`)+`<div class="v2mrows">${aRows(L0)}</div>`;}
 /* téléphone : la liste s'ouvre basse (la carte d'abord) ; sa poignée l'agrandit ou la réduit, au toucher ou en la tirant */
 const GRIP=`<div class="v2grip" role="button" tabindex="0" aria-label="Agrandir ou réduire la liste" data-v2grip><i></i></div>`;
 function sheetSet(big,min){V.big=!!big; V.min=!!min; save(); const el=$("v2mlist"); if(el) el.style.height=""; mapList(); setTimeout(padSync,280);}
 (()=>{let y0=0, h0=0, el=null, moved=false;
  let tapT=false;
  document.addEventListener("pointerdown",e=>{if(!PH()||!e.target.closest||e.pointerType==="touch") return; let g=e.target.closest("[data-v2grip]"); tapT=!!g;
   if(!g){const hd=e.target.closest("#v2mlist .v2mhead"); if(!hd||e.target.closest("button,a,input,select,.v2scroll,.v2seg")) return; g=hd;}
   el=$("v2mlist"); y0=e.clientY; h0=el.offsetHeight; moved=false; try{g.setPointerCapture(e.pointerId);}catch(_){} if(tapT) e.preventDefault();});
  document.addEventListener("pointermove",e=>{if(!el) return; const dy=e.clientY-y0; if(Math.abs(dy)>6) moved=true; if(moved){const H=$("v2map").offsetHeight; el.style.transition="none"; el.style.minHeight="0"; el.style.height=Math.max(56,Math.min(H*.9,h0-dy))+"px";}});
  document.addEventListener("pointerup",()=>{if(!el) return; const H=$("v2map").offsetHeight, h=el.offsetHeight; el.style.transition=""; el.style.minHeight=""; const e0=el; el=null;
   if(!moved){e0.style.height=""; if(!tapT) return; return V.min?sheetSet(false,false):sheetSet(!V.big,false);}
   sheetSet(h>H*.65,h<H*.2);});
  document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("[data-v2grip]")){e.preventDefault(); if(V.min) sheetSet(false,false); else sheetSet(!V.big,false);}});})();
 function mapLegend(){const el=$("v2mleg"); if(!el) return; const z=M&&MREADY?M.getZoom():0, k=qmK(), m=QM[k], R=RAMP(), PC=POIC(), B=QBR;
  if(document.activeElement&&document.activeElement.matches&&document.activeElement.matches("[data-v2qm]")) return;
  const sw=c=>`<i style="background:${c}"></i>`, rdt=`<span>${sw(cv("var(--map-bad)"))}&lt; 2,5 %</span><span>${sw(cv("var(--map-warn)"))}2,5–5</span><span>${sw(cv("var(--map-ok)"))}≥ 5 %</span>`;
  const selq=`<label class="v2mlq"><svg class="v2mlqi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5"/></svg><span>Quartiers</span><select data-v2qm aria-label="Couleur des quartiers">${Object.entries(QM).map(([kk,o])=>`<option value="${kk}"${kk===k?" selected":""}>${o.l}</option>`).join("")}</select></label>`;
  const qleg=k==="irr"?`<span class="v2mlr">${rdt}</span>`:!B?"":m.bin?`<span title="${esc(m.d())}">${sw(R[4])}zone inondable</span>`:`<span class="v2ramp" title="${esc(m.d())}">&lt; ${esc(m.u(B[0]))} ${R.map(sw).join("")} ≥ ${esc(m.u(B[B.length-1]))}</span>`;
  const near=z>=ZQ||PB, ann=near?`<span class="v2mlx">${k==="irr"?"":`<b>Annonces</b> <span>${rdt}</span> · `}<span><i class="v2pl"></i>adresse ou à 100 m près</span><span><i class="v2pl v2ph"></i>position approchée</span><span><i class="v2pl v2pn">2</i>plusieurs au même endroit</span> · contour ardoise : nouvelle · jaune : suivi</span>`:"";
  const aut=z>=8?`<span class="v2mlx"><b>Autour</b> <span><i class="v2ln v2rl"></i>train</span>${z>=10.5?`<span><i class="v2ln v2lg"></i>bus et tram (couleurs du réseau)</span>`:""}${z<10.5?"":z>=14.2?`<span><i class="v2pl" style="background:${PC[0]}"></i>arrêts, gares</span><span><i class="v2pl" style="background:${PC[1]}"></i>commerces</span>`:" · approchez : arrêts et commerces"}</span>`:`<span class="v2mlx"><b>Train</b> <span><i class="v2ln v2lgv"></i>grande vitesse</span><span><i class="v2ln v2lr2"></i>140 km/h et plus</span></span>`;
  const res=z>=12&&V2MAPN.conc?`<span class="v2mlx"><b>Étudiants</b> <span><i class="v2pl v2lres"></i>résidence étudiante</span><span><i class="v2pl v2lpc"></i>projet de logements à venir</span></span>`:"";
  const html=`${selq}${qleg}${near?"":`<span class="v2mlx">villes : ${k==="irr"?"même couleur":`rendement ${rdt}`} · taille : annonces pour nos critères · approchez : quartiers et annonces</span>`}${ann}${res}${aut}${PB===1?`<span class="v2mlx">approchez : immeubles en 3D</span>`:""}`;
  if(el._h!==html){el._h=html; el.innerHTML=html;}}
 function goCity(ck){RET=null; V.city=ck||null; LCITY=undefined; if(V.city&&!ADS[V.city]) V.vue="crit"; V.tab="explorer"; V.sel=null; save(); show();}

 /* ---------- photos en grand : la photo de la fiche ouvre toutes les photos de l'annonce (flèches, clavier, glisser au doigt) ---------- */
 let LB=null;
 function lbList(ck,suf,p0){const f=suf?ficheOf(ck,suf):null, P=f&&f.ph&&f.ph.length?f.ph:[];
  return {L:P.length?P.map(p=>photoFull(suf,p)):(p0?[p0]:[]), T:P.length?P.map(p=>photoUrl(suf,p,160,120)):(p0?[p0]:[]), wait:f===undefined};}
 function lbOpen(ck,suf,p0){const x=lbList(ck,suf,p0); if(!x.L.length) return; LB=Object.assign({ck,suf,p0,i:0,back:document.activeElement},x); lbDraw(true);}
 function lbClose(){const b=LB&&LB.back; LB=null; const el=document.querySelector(".v2lb"); if(el) el.remove(); if(b&&b.focus) try{b.focus();}catch(_){}}
 function lbGo(i){if(!LB) return; const n=LB.L.length; LB.i=(i+n)%n; lbDraw();}
 function lbDraw(first){let el=document.querySelector(".v2lb"); if(!LB){if(el) el.remove(); return;}
  if(!el){el=document.createElement("div"); el.className="v2lb"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-label","Photos de l'annonce"); document.body.appendChild(el);
   el.addEventListener("click",e=>{const t=e.target.closest("[data-lb]"); if(t){const v=t.dataset.lb; if(v==="x") lbClose(); else if(v.startsWith("go")) lbGo(+v.slice(2)); else lbGo(LB.i+(+v)); return;} if(e.target.classList.contains("v2lbm")) lbClose();});
   let x0=null; el.addEventListener("pointerdown",e=>{if(e.target.closest(".v2lbm")) x0=e.clientX;}); el.addEventListener("pointerup",e=>{if(x0==null) return; const dx=e.clientX-x0; x0=null; if(Math.abs(dx)>50) lbGo(LB.i+(dx<0?1:-1));});}
  const n=LB.L.length, i=LB.i;
  el.innerHTML=`<div class="v2lbbar"><span class="v2lbc">${i+1} / ${n}${LB.wait?" · chargement des autres photos…":""}</span><span class="v2sp"></span><button type="button" class="v2lbx" data-lb="x" aria-label="Fermer les photos">×</button></div>
   <div class="v2lbm"><button type="button" class="v2lbnav" data-lb="-1" aria-label="Photo précédente"${n<2?" hidden":""}>‹</button><img src="${esc(LB.L[i])}" alt="Photo ${i+1} sur ${n}" referrerpolicy="no-referrer" draggable="false"><button type="button" class="v2lbnav" data-lb="1" aria-label="Photo suivante"${n<2?" hidden":""}>›</button></div>
   ${n>1?`<div class="v2lbt">${LB.T.map((u,k)=>`<button type="button" data-lb="go${k}" aria-label="Photo ${k+1}" aria-current="${k===i}"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join("")}</div>`:""}`;
  const cur=el.querySelector('.v2lbt [aria-current="true"]'); if(cur&&cur.scrollIntoView) cur.scrollIntoView({block:"nearest",inline:"center"});
  if(n>1){const im=new Image(); im.referrerPolicy="no-referrer"; im.src=LB.L[(i+1)%n];}   /* la suivante est prête */
  if(first){const x=el.querySelector(".v2lbx"); if(x) x.focus();}}
 /* clavier : Échap ferme la visionneuse (pas la fiche), flèches pour naviguer */
 document.addEventListener("keydown",e=>{if(!LB) return; if(e.key==="Escape"){e.stopImmediatePropagation(); e.preventDefault(); lbClose();} else if(e.key==="ArrowRight"){e.preventDefault(); lbGo(LB.i+1);} else if(e.key==="ArrowLeft"){e.preventDefault(); lbGo(LB.i-1);}},true);
 /* les photos d'une fiche arrivent après coup (liste commune) : la visionneuse et le compte de la photo se mettent à jour */
 if(typeof ficheRefresh==="function"){const _fr=ficheRefresh; ficheRefresh=function(ck){_fr.apply(this,arguments);
  document.querySelectorAll("[data-v2photos]").forEach(bt=>{const [c,...r]=bt.dataset.v2photos.split("|"); if(c!==ck) return; const f=ficheOf(c,r.join("|")), n=f&&f.ph?f.ph.length:0, z=bt.querySelector(".v2fthn"); if(z) z.textContent=n>1?`${n} photos`:"agrandir";});
  if(LB&&LB.ck===ck&&LB.wait){const x=lbList(ck,LB.suf,LB.p0); if(x.L.length){Object.assign(LB,x); LB.i=Math.min(LB.i,LB.L.length-1); lbDraw();}}};}

 /* ---------- nuage (même échelle partout) ---------- */
 function nuage(o){const W=o.w||900,Hh=o.h||460,l=56,r=16,t=30,b=40, X=v=>l+(v-o.x[0])/(o.x[1]-o.x[0]||1)*(W-l-r), Y=v=>t+(o.y[1]-Math.max(o.y[0],Math.min(o.y[1],v)))/(o.y[1]-o.y[0])*(Hh-t-b);
  const tk=(a,z,n)=>{const st=Math.pow(10,Math.floor(Math.log10((z-a)/n))), m=[1,2,2.5,5,10].find(m=>(z-a)/(st*m)<=n)*st, out=[]; for(let v=Math.ceil(a/m)*m; v<=z+1e-9; v+=m) out.push(+v.toFixed(6)); return out;};
  let s=`<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(o.label)}">`;
  if(o.zone) s+=`<rect x="${X(o.x[0])}" y="${Y(o.y[1])}" width="${Math.max(0,X(Math.min(o.zone.x,o.x[1]))-X(o.x[0]))}" height="${Math.max(0,Y(o.zone.y)-Y(o.y[1]))}" fill="${cv("var(--ok)")}" fill-opacity=".08"/><text x="${X(o.x[0])+6}" y="${Y(o.y[1])+14}" style="fill:var(--ok);font-weight:700">${esc(o.zone.t)}</text>`;
  tk(o.y[0],o.y[1],7).forEach(v=>{s+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${v?'stroke-dasharray="2 4"':""}/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end">${o.yf(v)}</text>`;});
  (o.xt||tk(o.x[0],o.x[1],8)).forEach(v=>{s+=`<text x="${X(v)}" y="${Hh-b+16}" text-anchor="middle">${o.xf(v)}</text>`;});
  s+=`<text x="${W-r}" y="${Hh-4}" text-anchor="end">${esc(o.xl)}</text><text x="${l}" y="${t-6}">${esc(o.yl)}</text>`;
  (o.lines||[]).forEach(q=>{s+=q.x!=null?`<line x1="${X(q.x)}" x2="${X(q.x)}" y1="${t}" y2="${Hh-b}" stroke="var(--accent)" stroke-dasharray="5 4"/><text x="${X(q.x)-4}" y="${t+12}" text-anchor="end" style="fill:var(--accent)">${esc(q.t)}</text>`:`<line x1="${l}" x2="${W-r}" y1="${Y(q.y)}" y2="${Y(q.y)}" stroke="var(--accent)" stroke-dasharray="5 4"/><text x="${l+6}" y="${Y(q.y)+15}" text-anchor="start" style="fill:var(--accent)">${esc(q.t)}</text>`;});
  o.pts.forEach(p=>{const x=X(Math.max(o.x[0],Math.min(o.x[1],p.x))), y=Y(p.y), dat=p.open?` data-v2open="${esc(p.open)}"`:p.city?` data-v2city="${p.city}"`:"", tl=`<title>${esc(p.t||"")}</title>`;
   if(p.lo!=null) s+=`<line x1="${x}" x2="${x}" y1="${Y(p.hi)}" y2="${Y(p.lo)}" stroke="${p.c}" stroke-opacity=".3" stroke-width="2"/>`;
   if(p.shape==="star") s+=`<path d="M${x} ${y-9}l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="${p.c}" stroke="var(--surface)" stroke-width="1.5"${dat}>${tl}</path>`;
   else if(p.shape==="sq") s+=`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="${p.c}" stroke="var(--surface)"${dat}>${tl}</rect>`;
   else s+=`<circle cx="${x}" cy="${y}" r="${p.r||5}" fill="${p.c}" fill-opacity="${p.op||.88}" stroke="${p.on?"var(--fg)":"var(--surface)"}" stroke-width="${p.on?3:1}"${dat}>${tl}</circle>`;
   if(p.ring) s+=`<circle cx="${x}" cy="${y}" r="${(p.r||5)+4}" fill="none" stroke="var(--accent)" stroke-width="1.5" pointer-events="none"/>`;
   if(p.lab) s+=`<text x="${x+9}" y="${y-7}" style="fill:var(--fg);font-weight:700">${esc(p.lab)}</text>`;});
  return `<div class="v2chart">${s}</svg></div>`;}

 /* ---------- onglet Annonces : tableau ou nuage ---------- */
 const sortTh=(att,cur)=>(k,l,r)=>`<th class="${r?"r":""}"><button type="button" ${att}="${k}" title="Trier">${l}${cur[0]===k?(cur[1]<0?" ↓":" ↑"):'<span class="v2srt" aria-hidden="true"> ↕</span>'}</button></th>`;
 const th=(k,l,r)=>sortTh("data-v2sort",V.sort)(k,l,r);
 /* ligne du cash-flow d'une annonce (listes du téléphone et de la carte) ; tri des annonces sur téléphone */
 const cfLine=o=>`<span class="v2rs v2cfl">cash-flow <b style="color:${cfC(o.x.cf)}">${sgn(o.x.cf)}</b> par mois</span>`;
 const SORTM=[["irr|-1","Rendement, le plus haut"],["cf|-1","Cash-flow, le plus haut"],["p|1","Prix, le plus bas"],["m2|1","Prix au m², le plus bas"],["s|-1","Surface, la plus grande"],["age|-1","En ligne depuis le plus longtemps"]];
 const tipB=()=>V.guide||(()=>{try{return localStorage.getItem("guide-vu");}catch(_){return 1;}})()?"":`<div class="v2tip"><p><b>Première visite ?</b> En deux minutes : les annonces, le rendement, les fiches, à plusieurs.</p><div class="v2bar"><button type="button" class="v2btn sm pri" data-v2guide>Comment lire l'app</button><button type="button" class="v2btn sm" data-v2tipx>Plus tard</button></div></div>`;
 /* la ville des annonces, au choix dans un menu (l'Ouest entier ou une ville), comme dans l'app */
 const villeM=()=>{const n={}; feed().forEach(o=>{n[o.ck]=(n[o.ck]||0)+1;}); return `<label class="v2sortm"><span>Ville</span><select data-v3city aria-label="Ville des annonces"><option value="">Toutes les villes</option>${[...C].sort((a,b)=>a.name.localeCompare(b.name,"fr")).map(c=>`<option value="${c.k}"${V.city===c.k?" selected":""}>${esc(c.name)}${n[c.k]?` (${n[c.k]})`:""}</option>`).join("")}</select></label>`;};
 const CSORTM=[["irr|-1","Rendement, le plus haut"],["cf|-1","Cash-flow, le plus haut"],["cost|1","Budget, le plus bas"],["m|-1","Annonces pour nos critères"],["paris|1","Le plus près de Paris"],["stu|-1","Étudiants, le plus"],["rent|-1","Loyer, le plus haut"]];
 function pListe(){if(V.city||V.obj==="annonces") pAnnonces(); else pVilles();}
 function pAnnonces(){const el=$("v3liste"), L0=market(V.city), cities=Object.keys(ADS).filter(k=>ADS[k]&&ADS[k].ventes);
  let body; const ph=PH(), av=V.view==="graph"?"nuage":"tableau", shown=L0.slice(0,V.n), showBank=shown.some(o=>!bankOk(o.x.ratio));
  if(av==="nuage"){const pts=L0.map(o=>{const z=z3(o), c=cv(colIrr(o.x.irr)); return {x:o.x.cost/1000,y:o.x.irr,lo:z.prudent,hi:z.favorable,c,open:key(o),ring:o.nw,on:V.sel===key(o),shape:inShort(o)?"star":null,t:`${titre(o)} · ${where(o)} · ${keur(o.a[2])} · ${pctS(o.x.irr)}`};});
   const cr=critV(), xs=pts.map(p=>p.x).concat([cr.budget/1000]), yT=Math.min(30,Math.max(12,...pts.map(p=>Math.ceil(p.hi??p.y)))), yB=Math.max(-12,Math.min(-4,...pts.map(p=>Math.floor(p.lo??p.y))));
   body=pts.length?nuage({w:ph?420:900,h:ph?480:460,label:"Rendement selon le budget, une pastille par annonce",x:[Math.floor(Math.min(...xs)/10)*10-5,Math.ceil(Math.max(...xs)/10)*10+5],y:[yB,yT],xf:v=>v+" k€",yf:v=>fr(v,0)+" %",xl:"budget tout compris",yl:`rendement 15 ans · ${scn()}`,pts,lines:[{x:cr.budget/1000,t:"budget max"},{y:cr.rmin,t:"rendement min."}],zone:{x:cr.budget/1000,y:cr.rmin,t:"Nos critères"}})+`<div class="v2leg"><span>Trait : du scénario prudent au favorable</span><span>Anneau : nouvelle</span><span>Étoile : suivi</span><span>Touchez une pastille pour sa fiche</span></div>`:`<p class="v2empty">Aucune annonce dans cette vue.</p>`;}
  else if(ph||V.sel) body=`<div class="v2tw">${shown.map(o=>`<div class="v2row v2r3${V.sel===key(o)?" on":""}" role="button" tabindex="0" data-v2open="${esc(key(o))}">${img(photo(o,200,150),"")}<b>${keur(o.a[2])} · ${String(o.a[0]).replace(".",",")} m²${V.tous?` <span class="v2ty">${tyOfO(o)}</span>`:""}${o.nw?'<span class="v2new">nouv.</span>':""}${ageChip(o)}</b><span class="v2rv" style="color:${cv(colIrr(o.x.irr))}">${pctS(o.x.irr)}</span><span class="v2rs">${esc(where(o))}</span><span>${rng(o,64)}</span>${cfLine(o)}</div>`).join("")}</div>`;
  else body=`<div class="v2tw"><table class="v2t v2wide"><thead><tr><th></th><th></th>${th("p","Prix",1)}${th("s","m²",1)}<th>Ville · quartier</th>${th("irr","Rendement 15 ans",1)}<th>Fourchette</th>${th("cf","Cash-flow",1)}${th("m2","€/m²",1)}${th("age","En ligne",1)}${showBank?"<th>Banque</th>":""}<th>DPE · signaux</th></tr></thead><tbody>${shown.map(o=>{const [bc,bt]=bank(o.x.ratio); return `<tr class="${V.sel===key(o)?"on":""}" data-v2open="${esc(key(o))}" tabindex="0"><td>${starBtn(o)}</td><td>${img(photo(o,160,120),"v2th")}</td><td class="r mono"><b>${keur(o.a[2])}</b>${o.nw?'<span class="v2new">nouv.</span>':""}${o.v&&o.v.last?`<span class="v2drop">↓ ${keur(o.v.last.amt)}</span>`:""}</td><td class="r mono">${String(o.a[0]).replace(".",",")}${V.tous?`<div class="v2sub" style="font-size:11.5px">${tyOfO(o)}</div>`:""}</td><td><b>${esc(cityName(o.ck))}</b><div class="v2sub" style="font-size:12px">${esc(o.t?o.t.name:o.a[1]||"")}</div></td><td class="r mono" style="color:${cv(colIrr(o.x.irr))};font-weight:700">${pctS(o.x.irr)}</td><td>${rng(o)}</td><td class="r mono" style="color:${cfC(o.x.cf)}">${sgn(o.x.cf)}</td><td class="r mono">${nf(o.a[2]/o.a[0])}</td><td class="r mono" title="${esc(ageTxt(o))}">${o.v?`${o.v.days} j`:"—"}${o.v&&o.v.drops?`<div class="v2sub" style="font-size:11.5px;color:var(--ok)">↓ ${fr(dropPct(o),0)} % (${o.v.drops})</div>`:""}</td>${showBank?`<td><span class="v2pill ${bc==="p-ok"?"ok":bc==="p-warn"?"warn":"bad"}">${bt}</span></td>`:""}<td>${o.f.dpe?`<span class="v2pill ${"FG".includes(o.f.dpe)?"bad":o.f.dpe==="E"?"warn":""}">DPE ${o.f.dpe}</span> `:""}${ficheBadges(o.a[3],true)||""}</td></tr>`;}).join("")}</tbody></table></div>`;
  const critB=`<button type="button" class="v2btn sm v2critb" data-v2crit title="Modifier nos critères">≤ ${keur(critV().budget)} · ≥ ${fr(critV().rmin)} %${critV().bank?" · banque":""}</button>`;
  el.innerHTML=`<div class="v2in">${V.city?"":tipB()}${ph&&V.city?cityLink(V.city):""}
   <div class="v2bar"><div class="v2chips v2scroll">${vueChips(V.city)}${ph?critB:""}</div>${ph?"":`<span class="v2sp"></span>${critB}`}</div>
   <p class="v2sub">${L0.length} ${typlL()}${V.city?" à "+esc(cityName(V.city)):` dans ${cities.length} villes`} · relevé du ${esc(ADSRAW.date||ADS.date||"")}${av==="nuage"?"":` · ${(SORTM.find(([v])=>v===V.sort.join("|"))||[0,"tri choisi"])[1].toLowerCase()}`}</p>
   <div class="v3tools">${villeM()}${av!=="nuage"&&L0.length>1?`<label class="v2sortm"><span>Trier</span><select data-v2sortm aria-label="Trier les annonces">${SORTM.map(([v,l])=>`<option value="${v}"${V.sort.join("|")===v?" selected":""}>${l}</option>`).join("")}${SORTM.some(([v])=>v===V.sort.join("|"))?"":`<option selected>${esc(V.sort[0])}</option>`}</select></label>`:""}</div>
   ${L0.length?body:`<p class="v2empty">Aucune annonce dans cette vue. Élargissez les critères ou choisissez « Toutes ».</p>`}
   ${av!=="nuage"&&L0.length>V.n?`<div class="v2more"><button type="button" class="v2btn" data-v2more>Afficher ${Math.min(60,L0.length-V.n)} de plus (${L0.length-V.n} restantes)</button></div>`:""}</div>`;}

 /* ---------- onglet Villes ---------- */
 function pVilles(){const ph=PH(), gr=V.view==="graph", cs=V.csort||["irr",-1], kf={irr:r=>r.x.irr??-99,cf:r=>r.x.cf,cost:r=>r.x.cost,rent:r=>r.x.rentHC,stu:r=>r.c.students,m:r=>r.m,paris:r=>r.c.paris??1e9}[cs[0]]||(r=>r.x.irr??-99);
  const el=$("v3liste"), R=C.map(c=>{const x=cx(c), [m,n]=cityCnt(c.k); return {c,x,z:cz(x),m,n};}).sort((a,b)=>(kf(a)-kf(b))*cs[1]), showBank=!V.tous&&R.some(r=>!bankOk(r.x.ratio)), cth=sortTh("data-v2csort",cs);
  const body=!gr&&(ph||V.sel)?`<div class="v2tw">${R.map(r=>`<div class="v2row${r.m?"":" v2dim"}${V.sel==="c|"+r.c.k?" on":""}" role="button" tabindex="0" data-v2open="c|${r.c.k}" style="grid-template-columns:minmax(0,1fr) auto"><b>${esc(r.c.name)}</b><span class="v2rv" style="color:${cv(colIrr(r.x.irr))}">${pctS(r.x.irr)}</span><span class="v2rs">${keur(r.x.cost)} tout compris · ${sgn(r.x.cf)}/mois · loyer ${eur(r.x.rentHC)}</span><span class="v2rs" style="text-align:right">${rng(r,64)}</span><span class="v2rs v2match">${r.n?`<b>${r.m}</b> sur ${r.n} pour nos critères · ${nf(r.c.students)} étudiants${(e=>e&&e.tend!=null?` (${e.tend>=0?"+":"−"}${fr(Math.abs(e.tend),1)} %/an)`:"")(etuOf(r.c.k))}`:`${nf(r.c.students)} étudiants · pas d'annonces relevées`}</span></div>`).join("")}</div>`
   :gr?nuage({w:ph?420:900,h:ph?480:460,label:"Rendement des villes selon le nombre d'étudiants",x:[3.2,5],xt:[3.3,3.5,3.7,4,4.3,4.6,4.9],y:[-4,9],xf:v=>nf(Math.pow(10,v)/1000)+" k",yf:v=>fr(v,0)+" %",xl:"étudiants (échelle logarithmique)",yl:`rendement 15 ans · ${scn()}`,pts:R.map(r=>({x:Math.log10(r.c.students),y:r.x.irr,lo:r.z.prudent,hi:r.z.favorable,c:cv(colIrr(r.x.irr)),r:r.m?8:6,op:r.m?.95:.55,city:r.c.k,lab:r.c.name,t:`${r.c.name} · ${pctS(r.x.irr)} · ${r.m} annonce${r.m>1?"s":""} pour nos critères`}))})+`<div class="v2leg"><span>Grandes pastilles : des annonces pour nos critères</span><span>Trait : du prudent au favorable</span></div>`
   :`<div class="v2tw"><table class="v2t v2wide"><thead><tr><th>Ville</th>${cth("irr","Rendement 15 ans",1)}<th>Fourchette</th>${cth("cf","Cash-flow",1)}${cth("cost","Budget",1)}${cth("rent","Loyer HC",1)}${cth("stu","Étudiants",1)}${cth("m","Nos critères",1)}${showBank?"<th>Banque</th>":""}</tr></thead><tbody>${R.map(r=>{const [bc,bt]=bank(r.x.ratio); return `<tr data-v2open="c|${r.c.k}" tabindex="0"${V.sel==="c|"+r.c.k?' class="on"':""}><td><b>${esc(r.c.name)}</b></td><td class="r mono" style="color:${cv(colIrr(r.x.irr))};font-weight:700">${pctS(r.x.irr)}</td><td>${rng(r)}</td><td class="r mono" style="color:${cfC(r.x.cf)}">${sgn(r.x.cf)}</td><td class="r mono" title="prix ${keur(r.x.bien)} + notaire, meubles et travaux">${keur(r.x.cost)}</td><td class="r mono">${eur(r.x.rentHC)}</td><td class="r mono">${nf(r.c.students)}${(e=>e&&e.tend!=null?`<small class="v2sub" style="display:block">${e.tend>=0?"+":"−"}${fr(Math.abs(e.tend),1)} %/an</small>`:"")(etuOf(r.c.k))}</td><td class="r mono">${r.n?`${r.m} / ${r.n}`:"—"}</td>${showBank?`<td><span class="v2pill ${bc==="p-ok"?"ok":bc==="p-warn"?"warn":"bad"}">${bt}</span></td>`:""}</tr>`;}).join("")}</tbody></table></div>`;
  el.innerHTML=`<div class="v2in">${tipB()}${gr?"":`<div class="v3tools"><label class="v2sortm"><span>Trier</span><select data-v3csortm aria-label="Trier les villes">${CSORTM.map(([v,l])=>`<option value="${v}"${cs.join("|")===v?" selected":""}>${l}</option>`).join("")}${CSORTM.some(([v])=>v===cs.join("|"))?"":`<option selected>${esc(cs[0])}</option>`}</select></label></div>`}<p class="v2sub">${C.length} villes · ${V.tous?"tous types, médiane des annonces de chaque ville":`${tyl().toLowerCase()} type de ${H.surface} m²`} · ${eur(H.apport)} d'apport · scénario ${scn()}</p>${body}<p class="v2sub">Touchez une ville pour voir ses annonces. Une ville sans annonces relevées est calculée sur ses ventes réelles et ses loyers.</p></div>`;}

 /* ---------- onglet Nos biens : avis à deux ---------- */
 const VOT=[["o","Garder"],["m","À voir"],["n","Passer"]];
 function people(){const me=myName()||"", s=new Set(H.assoc.map(a=>a.nom).filter(Boolean)); BIENS.forEach(b=>{if(b.par) s.add(b.par); Object.keys(b.votes||{}).forEach(k=>s.add(k)); Object.keys((b.visite||{}).avis||{}).forEach(k=>s.add(k));}); s.delete(me); s.delete(""); return [me,[...s].slice(0,5)];}
 const voteBtns=(b,who,dis)=>`<span class="v2vote">${VOT.map(([c,l])=>`<button type="button" class="${c}" data-v2vote="${esc(b.id)}|${c}" aria-pressed="${(b.votes||{})[who]===c}"${dis?" disabled":""}>${l}</button>`).join("")}</span>`;
 const voteTxt=(b,who)=>{const v=(b.votes||{})[who]; return v?`<span class="v2pill ${v==="o"?"ok":v==="m"?"warn":"bad"}">${VOT.find(x=>x[0]===v)[1]}</span>`:`<span class="v2sub">pas encore d'avis</span>`;};
 /* d'accord : tout le monde a voté pareil ; à trancher : un avis diffère ; sinon on attend des avis */
 function etat(b,me,oth){const v=b.votes||{}, a=v[me], c=oth.map(n=>v[n]).filter(Boolean); if(!a||!c.length) return ["att","en attente"]; if(c.some(x=>x!==a)) return ["des","à trancher"]; return c.length===oth.length?["acc","d'accord"]:["att","en attente"];}
 const STEPS=[["à voir","À voir"],["visité","Visité"],["offre faite","Offre"],["compromis","Compromis"],["acheté","Acheté"]];
 const stOf=b=>STEPS.some(s=>s[0]===b.statut)?b.statut:"à voir";
 function bCard(o,me,oth,col){const {b,r,e}=o, x=r.x;
  return `<div class="v2row v2r3 v2brow${col?" v3bcard":""}" role="button" tabindex="0" data-v2open="b|${esc(b.id)}">${img(bienPhoto(b,col?400:200,col?240:150),"")}<b>${keur(+b.prix)} · ${esc(b.titre||"Bien")}</b><span class="v2rv" style="color:${cv(colIrr(x.irr))}">${pctS(x.irr)}</span><span class="v2rs">${esc(cityName(b.ville))}${b.quartier?" · "+esc(b.quartier):""}${b.dpe?" · DPE "+esc(b.dpe):""}</span><span style="text-align:right">${col?"":rng({x,z:irr3(x)||{}},64)}</span><span class="v2rs v2cfl">cash-flow <b style="color:${cfC(x.cf)}">${sgn(x.cf)}</b> par mois</span>
   <div class="v2bmeta">${stPill(b)}<span class="v2pill ${e[0]==="acc"?"ok":e[0]==="des"?"warn":""}">${e[1]}</span>${oth.filter(n=>(b.votes||{})[n]).map(n=>`<span class="v2bvo">${esc(n)} : ${voteTxt(b,n)}</span>`).join("")}</div>
   <div class="v2bact">${me?voteBtns(b,me):`<button type="button" class="v2btn sm" data-v2tab="reglages">Votre prénom d'abord</button>`}<label class="v2cmpl"><input type="checkbox" class="v2cmpck" data-v2cmp="${esc(b.id)}" aria-label="Comparer ${esc(b.titre||"ce bien")}"${CMPS.has(b.id)?" checked":""}>Comparer</label></div></div>`;}
 function pBiens(){const el=$("v2p-biens"), [me,oth]=people(), ph=PH(), L0=BIENS.filter(b=>!isOut(b)).map(b=>({b,r:calcBien(b),e:etat(b,me,oth)}));
  L0.sort((p,q)=>(q.r.x.irr??-99)-(p.r.x.irr??-99));
  const by={}; STEPS.forEach(([k])=>{by[k]=[];}); L0.forEach(o=>by[stOf(o.b)].push(o));
  const n={acc:0,des:0,att:0}; L0.forEach(o=>n[o.e[0]]++);
  const cur=STEPS.some(s=>s[0]===V.bst)?V.bst:"à voir", nOut=BIENS.filter(isOut).length;
  const who=oth.length?`À ${oth.length+1}, avec ${oth.join(", ")}`:me?"Rien que vous pour l'instant : invitez les autres depuis Réglages.":"Indiquez votre prénom dans Réglages pour donner votre avis.";
  const steps=`<div class="v3steps" role="group" aria-label="Étapes">${STEPS.map(([k,l])=>`<button type="button" class="v3step" data-v3bst="${esc(k)}" aria-pressed="${k===cur}"><b>${by[k].length}</b>${l}</button>`).join("")}</div>`;
  const empty=`<div class="v2card"><p class="v2empty">Aucun bien pour l'instant. Touchez « Suivre » sur une annonce pour la retrouver ici, ou ajoutez un bien repéré ailleurs.</p></div>`;
  const body=!L0.length?empty:ph?`<div class="v2tw">${by[cur].length?by[cur].map(o=>bCard(o,me,oth)).join(""):`<p class="v2empty">Aucun bien à l'étape « ${esc((STEPS.find(s=>s[0]===cur)||[])[1]||cur)} ».</p>`}</div>`
   :`<div class="v3cols">${STEPS.map(([k,l])=>`<section class="v3col" aria-label="${l}"><h2 class="v3colh">${l} <small>${by[k].length}</small></h2>${by[k].map(o=>bCard(o,me,oth,true)).join("")||`<p class="v2sub v3col0">${k==="à voir"?"Les biens suivis arrivent ici.":"Aucun bien à cette étape."}</p>`}</section>`).join("")}</div>`;
  el.innerHTML=`<div class="v2in v3biens"><div class="v2bar"><h1 class="v2h1">Nos biens</h1><span class="v2sub">${esc(who)}</span><span class="v2sp"></span><button type="button" class="v2btn sm pri" data-v2add>Ajouter un bien</button><button type="button" class="v3av v3avp" data-v2tab="reglages" aria-label="Réglages et aide" title="Réglages et aide">${initial()}</button></div>
   ${newsHtml(NEWS||bouge(),"biens")}
   ${cmpCard(L0)}
   ${L0.length?`${ph?steps:""}<div class="v2chips">${n.des?`<span class="v2pill warn">${n.des} à trancher</span>`:""}${n.att?`<span class="v2pill">${n.att} en attente d'un avis</span>`:""}${n.acc?`<span class="v2pill ok">${n.acc} d'accord</span>`:""}${L0.length>1&&CMPS.size<2?`<span class="v2sub">Cochez 2 à 4 biens pour les comparer.</span>`:""}</div>`:""}
   ${body}
   ${ecListe()}
   ${nOut?`<p class="v2sub">${nOut} bien${nOut>1?"s":""} écarté${nOut>1?"s":""}, qui ne ${nOut>1?"s'affichent":"s'affiche"} plus ici.</p>`:""}
   ${!sbCode()?`<div class="v2card"><h2>À plusieurs</h2><p class="v2sub">Sans code de groupe, cette liste reste dans ce navigateur. Créez votre groupe, ou entrez son code, dans Réglages, puis invitez les autres.</p><div><button type="button" class="v2btn" data-v2tab="reglages">Ouvrir Réglages</button></div></div>`:""}</div>`;}
 /* comparer 2 à 4 biens suivis, côte à côte ; la meilleure valeur de chaque ligne en gras */
 const CMPS=new Set();
 function cmpCard(L0){const R=L0.filter(o=>CMPS.has(o.b.id)).map(o=>Object.assign({},o,{x:o.r.x,V:o.r.V,z:irr3(o.r.x)||{}})); if(R.length<2) return CMPS.size===1?`<p class="v2sub">Cochez un deuxième bien pour les comparer.</p>`:"";
  const L=[["Prix",r=>+r.b.prix,v=>eur(v),-1],["Surface",r=>+r.b.surface,v=>fr(v,0)+" m²",1],["Prix au m²",r=>+r.b.prix/(+r.b.surface||1),v=>eur(v),-1],["Ville · quartier",null,r=>esc(cityName(r.b.ville))+(r.b.quartier?" · "+esc(r.b.quartier):"")],
   [`Rendement 15 ans · ${scn()}`,r=>r.x.irr,v=>pctS(v),1],["Prudent · favorable",null,r=>`${pctS(r.z.prudent)} · ${pctS(r.z.favorable)}`],["Cash-flow",r=>r.x.cf,v=>sgn(v)+"/mois",1],["Mensualité",r=>r.x.mens,v=>eur(v),-1],["Budget tout compris",r=>r.x.cost,v=>keur(v),-1],
   ["Loyer hors charges",r=>r.x.rentHC,v=>eur(v),1],["Charges de copro (votre part)",r=>r.V?r.V.copro.v:null,v=>eur(v)+"/mois",-1],["Taxe foncière",r=>r.V?(r.V.tf.v||Math.round(r.x.tf*12)):null,v=>eur(v)+"/an",-1],["Travaux",r=>r.V?r.V.travaux.v:null,v=>eur(v),-1],
   ["DPE",null,r=>esc(r.b.dpe||"?")],["Statut",null,r=>stPill(r.b)],["Avis",null,r=>Object.entries(r.b.votes||{}).map(([k,c])=>`${esc(k)} : ${((VOT.find(x=>x[0]===c)||[])[1]||"").toLowerCase()}`).join("<br>")||"—"]];
  const rows=L.map(([l,g,f,dir])=>{const vals=R.map(r=>g?g(r):null), ok=vals.filter(v=>v!=null&&isFinite(v)), best=g&&dir&&ok.length>1?(dir>0?Math.max(...ok):Math.min(...ok)):null;
   return `<tr><th scope="row">${l}</th>${R.map((r,i)=>{const v=vals[i]; return `<td class="${g?"r mono":""}">${g?(v==null||!isFinite(v)?"n.d.":(best!=null&&v===best?`<b>${f(v)}</b>`:f(v))):f(r)}</td>`;}).join("")}</tr>`;}).join("");
  return `<div class="v2card"><div class="v2bar"><h2>Comparaison</h2><span class="v2sp"></span><button type="button" class="v2btn sm" data-v2cmpx>Effacer la sélection</button></div><div class="v2tw"><table class="v2t v2cmpt"><thead><tr><th></th>${R.map(r=>`<th><button type="button" data-v2open="b|${esc(r.b.id)}">${esc(r.b.titre||"Bien")}</button></th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div><p class="v2sub">En gras : la meilleure valeur de la ligne.</p></div>`;}

 /* ---------- un groupe par foyer : code au hasard, lien d'invitation (…#g=<code>), page d'arrivée ----------
    Le code reste dans l'adresse après « # » : il n'est jamais envoyé au serveur de la page ; la base n'en garde que l'empreinte. */
 function genCode(){const A="abcdefghjkmnpqrstuvwxyz23456789", r=new Uint32Array(15); crypto.getRandomValues(r); let s=""; r.forEach((v,i)=>{s+=(i&&i%5===0?"-":"")+A[v%A.length];}); return s;}
 function setGroup(code,nom){try{if(nom) localStorage.setItem("biens-nom",nom); localStorage.setItem("biens-code",code);}catch(_){} location.reload();}
 function inviteLink(){const c=sbCode(); if(!c) return; const url=location.origin+location.pathname+"#g="+encodeURIComponent(c), txt=`${myName()?myName()+" vous invite":"Invitation"} à partager notre liste sur Insula : les biens suivis, les avis, les offres et le projet en commun.`;
  if(navigator.share){navigator.share({title:"Insula",text:txt,url}).catch(()=>{}); return;}
  const ok=()=>toast("Lien d'invitation copié : envoyez-le par message."); if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt+"\n"+url).then(ok,()=>toast(url)); else toast(url);}
 function joinDlg(code){if(document.querySelector(".v2dlg")) document.querySelectorAll(".v2dlg").forEach(x=>x.remove()); const cur=sbCode(), d=document.createElement("div"); d.className="v2dlg";
  if(cur===code){toast("Vous êtes déjà dans ce groupe."); return;}
  d.innerHTML=`<form class="v2dlgb" role="dialog" aria-modal="true" aria-labelledby="v2jT"><h2 id="v2jT" class="v2h1">Rejoindre un groupe</h2><p class="v2sub">On vous invite à partager une liste : les biens suivis, vos avis, les offres et le projet (critères, apport, crédit, impôts) seront communs au groupe. Les annonces et les calculs restent les mêmes pour tout le monde.</p>
   <div class="v2f"><label for="v2jN">Votre prénom</label><input type="text" id="v2jN" maxlength="30" value="${esc(myName()||"")}" placeholder="Prénom" required></div>
   ${cur?`<p class="v2sub" style="color:var(--fg)">Ce navigateur suit déjà une autre liste. Pour y revenir plus tard, il faudra son code : <b class="mono">${esc(cur)}</b> (Réglages).</p>`:""}
   <div class="v2bar"><span class="v2sp"></span><button type="button" class="v2btn" data-v2cx>Pas maintenant</button><button type="submit" class="v2btn pri">Rejoindre</button></div></form>`;
  document.body.appendChild(d); d.addEventListener("click",e=>{if(e.target.closest("[data-v2cx]")) d.remove();});
  d.querySelector("form").addEventListener("submit",e=>{e.preventDefault(); const n=($("v2jN").value||"").trim(); if(!n){$("v2jN").focus(); return;} setGroup(code,n);});
  if(!PH()) setTimeout(()=>$("v2jN").focus(),50);}
 /* ---------- comment lire l'app ---------- */
 /* plafond de prix du relevé : celui des annonces reçues, sinon le dernier vu (les annonces arrivent après la première fenêtre) */
 const PLAFR=()=>{const v=typeof ADS==="object"&&ADS?Math.max(0,...Object.values(ADS).map(a=>a&&typeof a==="object"&&a.plafond||0)):0; try{if(v) localStorage.setItem("plafond-releve",String(v)); else return +localStorage.getItem("plafond-releve")||0;}catch(_){} return v;};
 const couv=()=>`<span class="v2couvt">${C.length} villes de l'Ouest, studios, T2 et T3${PLAFR()?`, jusqu'à ${keur(PLAFR())}`:""}</span>`;
 function guideDlg(){if(document.querySelector(".v2dlg")) return; const d=document.createElement("div"); d.className="v2dlg";
  const S=[["Explorer","La carte, la liste ou le graphique des villes et des annonces, avec les mêmes filtres. Sur la carte, chaque rond est une ville, sa couleur son rendement sur 15 ans : vert à 5 % et plus, orange de 2,5 à 5 %, rouge en dessous. En zoomant, les quartiers se colorent et les annonces apparaissent : point plein, adresse connue à 100 m près ; point creux, position approchée."],
   ["Le rendement sur 15 ans","Ce que rapporte chaque année l'argent que vous mettez (l'apport), tout compris : loyers, mois vides, crédit, charges, impôts et revente au bout de 15 ans. « Prudent », « central » et « favorable » sont trois jeux d'hypothèses : le scénario se choisit dans Réglages, ou dans la fiche."],
   ["La fiche d'une annonce","Elle s'ouvre sur l'essentiel : les points à vérifier, les trois chiffres et une ligne par rubrique. Puis le prix (comparé aux ventes réelles du quartier), le calcul (« Ce qui pèse » : corrigez travaux, meubles, loyer ou charges, le rendement se recalcule), le quartier, et l'achat (offre, documents à demander, visite). ‹ et › passent à l'annonce suivante ; sur téléphone, glissez à gauche ou à droite."],
   ["À plusieurs","« Suivre » met une annonce dans Nos biens, où chacun donne son avis, étape par étape jusqu'à l'achat. Avec un code de groupe (Réglages), les biens suivis, les avis, les offres et le Projet sont communs au groupe ; chacun garde son prénom, son thème et son scénario. « Inviter » envoie le lien."],
   ["Ce que l'app couvre",`Les annonces Bien'ici de ${couv()}, relevées chaque soir. Les prix des ventes réelles, les loyers et les quartiers viennent de sources publiques (Réglages, Méthode et sources). Ce sont des estimations, pas un conseil : vérifiez chaque chiffre avec la banque, le notaire et un comptable avant de signer.`]];
  d.innerHTML=`<div class="v2dlgb v2guide" role="dialog" aria-modal="true" aria-labelledby="v2gT"><div class="v2bar"><h2 id="v2gT" class="v2h1">Comment lire l'app</h2><span class="v2sp"></span><button type="button" class="v2btn sm" data-v2cx>Fermer</button></div>
   ${S.map(([t,x],i)=>`<div class="v2gs"><b class="v2gn">${i+1}</b><div><h3>${t}</h3><p>${x}</p></div></div>`).join("")}
   <div class="v2bar"><button type="button" class="v2btn" data-v2ret>Une remarque ?</button><span class="v2sp"></span><button type="button" class="v2btn pri" data-v2cx>Compris</button></div></div>`;
  document.body.appendChild(d); try{localStorage.setItem("guide-vu","1");}catch(_){} V.guide=1; save(); d.addEventListener("click",e=>{if(e.target.closest("[data-v2cx]")){d.remove(); if(onMap()) mapList(); else refresh();}});}
 /* ---------- remarques : envoyées dans la table « retours » (supabase.sql, partie 5) ; lues par le groupe qui relève les annonces ---------- */
 function retourDlg(){document.querySelectorAll(".v2dlg").forEach(x=>x.remove()); const d=document.createElement("div"), ctx=`onglet ${V.tab}${V.sel?" · fiche "+V.sel:""}`; d.className="v2dlg";
  d.innerHTML=`<form class="v2dlgb" role="dialog" aria-modal="true" aria-labelledby="v2rT"><h2 id="v2rT" class="v2h1">Une remarque ?</h2><p class="v2sub">Un chiffre qui semble faux, une idée, quelque chose de difficile à comprendre : dites-le ici.</p>
   <div class="v2f"><label for="v2rX">Votre remarque</label><textarea id="v2rX" rows="5" maxlength="2000" required style="font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface);color:var(--fg)"></textarea></div>
   <p class="v2sub" style="margin:0">Envoyée avec votre prénom (${esc(myName()||"aucun")}) et l'endroit de l'app où vous êtes (${esc(ctx)}).</p>
   <div class="v2bar"><span class="v2sp"></span><button type="button" class="v2btn" data-v2cx>Annuler</button><button type="submit" class="v2btn pri">Envoyer</button></div></form>`;
  document.body.appendChild(d); d.addEventListener("click",e=>{if(e.target.closest("[data-v2cx]")) d.remove();}); if(!PH()) setTimeout(()=>$("v2rX").focus(),50);
  d.querySelector("form").addEventListener("submit",async e=>{e.preventDefault(); const t=($("v2rX").value||"").trim(); if(t.length<3){$("v2rX").focus(); return;} const bt=d.querySelector("[type=submit]"); bt.disabled=true;
   try{const r=await fetch(SB.url.replace(/\/$/,"")+"/rest/v1/retours",{method:"POST",headers:{apikey:SB.key,"x-groupe":sbCode()||"","Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({texte:t,prenom:myName()||null,contexte:ctx.slice(0,300)})});
    if(r.ok){d.remove(); toast("Merci, remarque envoyée.");} else {bt.disabled=false; toast(r.status===404?"L'envoi des remarques n'est pas encore activé.":"Envoi refusé ("+r.status+"), réessayez plus tard.");}}
   catch(_){bt.disabled=false; toast("Pas de réseau : la remarque n'est pas partie.");}});}
 let RETS=null;
 async function retoursLus(){if(RETS!==null||!sbCode()||!SB.url) return; RETS=[]; try{const r=await fetch(SB.url.replace(/\/$/,"")+"/rest/v1/retours_lecture?select=*&order=cree.desc&limit=50",{headers:{apikey:SB.key,"x-groupe":sbCode()}}); if(r.ok){RETS=await r.json(); if(RETS.length&&V.tab==="reglages") paint("reglages");}}catch(_){}}

 /* ---------- onglet Budget : critères, scénario, hypothèses ---------- */
 function sensi(){const c=C.find(v=>v.k===(V.city||"lemans"))||C[0], base=calcVille(c).irr, T=[["Hausse des prix",{px:0},{px:2},"réglage 0 % / 2 % par an"],["Prix selon la ville",{pxV:0},{pxV:1},"non / oui"],["Gestion par agence",{gestion:9.5},{gestion:0},"9,5 % du loyer / aucune"],["Loyer",{loyerAdj:H.loyerAdj-7},{loyerAdj:H.loyerAdj+7},"−7 % / +7 %"],["Vacance",{vacance:H.vacance+1},{vacance:Math.max(0,H.vacance-0.5)},"+1 mois / −½ mois"],["Hausse des loyers",{ly:H.ly-1},{ly:H.ly+0.5},`${fr(H.ly-1)} % / ${fr(H.ly+0.5)} % par an`],["Taux du crédit",{taux:H.taux+0.45},{taux:H.taux-0.45},`${fr(H.taux+0.45,2)} % / ${fr(H.taux-0.45,2)} %`],["Frais à la revente",{fraisVente:H.fraisVente+2},{fraisVente:Math.max(0,H.fraisVente-1)},`${fr(H.fraisVente+2)} % / ${fr(Math.max(0,H.fraisVente-1))} %`]];
  const run=m=>{const s={}; Object.keys(m).forEach(k=>{s[k]=H[k]; H[k]=m[k];}); const v=calcVille(c).irr; Object.assign(H,s); return v;};
  return `<p class="v2sub">${tyl()} à ${esc(c.name)}, ${pctS(base)} en ${scn()} :</p><div class="v2tw"><table class="v2t"><thead><tr><th>Hypothèse</th><th>Variation</th><th class="r">Rendement</th></tr></thead><tbody>${T.map(([l,a,b,t])=>`<tr><td>${l}</td><td>${t}</td><td class="r mono">${pctS(run(a))} / ${pctS(run(b))}</td></tr>`).join("")}</tbody></table></div>`;}
 /* ---------- associés (1 à 6) : réglage dans Budget, détail dans « Le calcul » ---------- */
 const nous=()=>H.assoc.length>2?`vous ${H.assoc.length}`:"vous deux";
 const anom=(a,i)=>esc(a.nom||`Associé ${i+1}`);
 /* cash-flow d'un associé : sa part du cash-flow avant impôt, moins son impôt (à sa tranche) et sa part des frais */
 const cfOf=(x,i)=>{const w=H.assoc[i].part/100; return x.net?x.cfBrut*w-(((x.imps||[])[i]||0)+x.fees1*w)/12:x.cfBrut*w;};
 function assocCard(){const A=H.assoc, n=A.length, c=C.find(v=>v.k===(V.city||"lemans"))||C[0], x=calcVille(c);
  const fld=(i,k,l,u,st,v)=>`<div><label for="v2a-${i}-${k}">${l}${u?` <span class="v2sub">(${u})</span>`:""}</label><input type="${k==="nom"?"text":"number"}" id="v2a-${i}-${k}" data-v2as="${i}|${k}"${k==="nom"?' maxlength="30" placeholder="Prénom"':` step="${st}" min="0"`} value="${esc(String(v))}"></div>`;
  return `<div class="v3inner"><div class="v2bar"><h3 class="v3h3">Associés</h3><span class="v2sp"></span><span class="v2sub">Nombre</span><span class="v2seg" role="group" aria-label="Nombre d'associés">${[1,2,3,4,5,6].map(k=>`<button type="button" data-v2nas="${k}" aria-pressed="${n===k}">${k}</button>`).join("")}</span></div>
   <p class="v2sub">Chacun reçoit sa part des loyers, paie sa part de la mensualité et des charges, et l'impôt sur sa part à sa propre tranche. Les parts sont ramenées à 100 %.</p>
   <div class="v2assoc">${A.map((a,i)=>`<div class="v2as"><b>${anom(a,i)} · ${fr(a.part,0)} %</b><div class="v2grid v2f">${fld(i,"nom","Prénom","","",a.nom)}${fld(i,"part","Part du bien","%",5,Math.round(a.part*10)/10)}${fld(i,"revenus","Revenus nets","€/mois",50,Math.round(a.revenus))}${fld(i,"credits","Autres crédits","€/mois",10,Math.round(a.credits))}<div><label for="v2a-${i}-tmi">Tranche d'impôt</label><select id="v2a-${i}-tmi" data-v2as="${i}|tmi">${TMIS.map(t=>`<option value="${t}"${a.tmi===t?" selected":""}>${t} %</option>`).join("")}</select></div>${fld(i,"assur","Assurance de prêt","%/an",0.01,a.assur)}${fld(i,"quot","Quotité assurée","%",10,a.quot)}</div><p class="v2sub">Endettement sur sa part : <b>${x.ratios&&x.ratios[i]!=null?pct(x.ratios[i]*100,0):"n.d."}</b> · cash-flow ${sgn(cfOf(x,i))}/mois (${tyl().toLowerCase()} type à ${esc(c.name)})</p></div>`).join("")}</div>
   <p class="v2sub">Pour la banque, endettement de l'ensemble : <b>${pct(x.ratio*100,0)}</b> (revenus ${eur(H.salaires)}/mois, autres crédits ${eur(H.pretEtud)}/mois).</p></div>`;}
 function assocDetail(x){const A=H.assoc; if(A.length<2) return "";
  return `<div class="v2sec"><h3>Par associé</h3><div class="v2tw"><table class="v2t v2tight"><thead><tr><th>Associé</th><th class="r">Crédit</th><th class="r">Impôt an 1</th><th class="r">Cash-flow</th><th class="r">Endettement</th></tr></thead><tbody>${A.map((a,i)=>`<tr><td>${anom(a,i)}<small class="v2sub" style="display:block;font-size:11.5px">part ${fr(a.part,0)} %</small></td><td class="r mono">${eur(x.mens*a.part/100)}</td><td class="r mono">${eur((x.imps||[])[i]||0)}</td><td class="r mono" style="color:${cfC(cfOf(x,i))}">${sgn(cfOf(x,i))}</td><td class="r mono">${x.ratios&&x.ratios[i]!=null?pct(x.ratios[i]*100,0):"n.d."}</td></tr>`).join("")}</tbody></table></div><p class="v2sub">Par mois (crédit : la part de la mensualité), sauf l'impôt (par an). La banque regarde l'endettement de l'ensemble : ${pct(x.ratio*100,0)}.</p></div>`;}
 function defOf(k){return TYK.includes(k)?typeDefaults(H.type)[k]:HDEF[k];}
 const HOLD=document.createElement("div"); HOLD.hidden=true; HOLD.id="v2hold"; app.appendChild(HOLD);   /* range les blocs de l'app montrés dans une page avant qu'elle ne soit redessinée */
 /* une carte du Projet : son titre et son résumé d'une ligne ; dépliée, ses réglages (ouverte ou fermée : retenu dans ce navigateur) */
 const CHEV='<svg class="v3chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
 const pcard=(k,t,sum,body,open)=>`<details class="v2card v3pc" data-v3pc="${k}"${(V.popen[k]!=null?V.popen[k]:open)?" open":""}><summary><span class="v3pct"><b>${t}</b><small>${sum}</small></span>${CHEV}</summary><div class="v3pcb">${body}</div></details>`;
 const nChg=()=>[...HYPK.filter(k=>k!=="salaires"&&k!=="pretEtud"),...TYK,"regime"].filter(k=>defOf(k)!=null&&H[k]!==defOf(k)).length;
 function pProjet(){const el=$("v2p-projet"), cr=critV(), ri=regInfo(), nch=nChg(), A=H.assoc,
  f=(k,l,u,st)=>{const d=defOf(k), ch=d!=null&&H[k]!==d; return `<div class="${ch?"v2chg":""}"><label for="v2h-${k}">${l} <span class="v2sub">(${u})</span></label><input type="number" id="v2h-${k}" data-v2h="${k}" step="${st}" value="${H[k]}">${ch?`<small class="v2def">défaut : ${d>=1000?nf(d):String(d).replace(".",",")}</small>`:""}</div>`;};
  const tmis=[...new Set(A.map(a=>a.tmi))], regL={auto:"le régime le plus avantageux",micro:"micro-BIC",reel:"régime réel"}[H.regime]||esc(H.regime);
  const sumC=`${tyl()} · jusqu'à ${keur(cr.budget)} tout compris · rendement d'au moins ${fr(cr.rmin)} % · ${cr.bank?"la banque doit suivre":"avec ou sans la banque"}`;
  const sumB=`Apport ${eur(H.apport)} · crédit à ${fr(H.taux,2)} % sur ${H.duree} ans · notaire ${fr(H.notaire)} %`;
  const sumA=`${A.length} associé${A.length>1?"s":""}${A.length>1?` (${A.map(a=>fr(a.part,0)+" %").join(" · ")})`:""} · tranche${tmis.length>1?"s":""} d'impôt ${tmis.map(t=>t+" %").join(", ")} · ${regL}`;
  const sumH=`${fr(H.vacance)} mois vide${H.vacance>1?"s":""} par an · prix ${H.px>=0?"+":""}${fr(H.px)} %/an${H.pxV?" selon la ville":""} · loyers ${H.ly>=0?"+":""}${fr(H.ly)} %/an · ${+H.gestion?`gestion ${fr(H.gestion)} % du loyer`:"gestion par nous-mêmes"} · ${fr(H.fraisVente)} % à la revente`;
  el.innerHTML=`<div class="v2in v3projet"><div class="v2bar"><h1 class="v2h1">Projet</h1><span class="v2sp"></span>${nch?`<button type="button" class="v2btn sm" data-v2reset>Revenir aux valeurs par défaut (${nch} changée${nch>1?"s":""})</button>`:""}<button type="button" class="v3av v3avp" data-v2tab="reglages" aria-label="Réglages et aide" title="Réglages et aide">${initial()}</button></div>
   <p class="v2sub v2regnote">${ri?`Commun à ${nous()} : un changement ici change les chiffres de tous.${ri.par?` Dernière modification par ${esc(ri.par)}${ri.le?" le "+esc(dateTxt(ri.le.slice(0,10)).replace(/\.$/,"")):""}.`:""}`:"Pas encore partagé : sans code de groupe (Réglages), ce projet reste dans ce navigateur."} Les valeurs différentes du défaut sont signalées.</p>
   <div class="v3pgrid"><div class="v3pcol">
   <div class="v2card"><div class="v2bar"><h2>Nos critères</h2><span class="v2sp"></span><button type="button" class="v2btn sm" data-v2crit>Modifier</button></div><p class="v3sum">${sumC}</p><p class="v2sub">${feed().filter(pass).length} annonces correspondent aujourd'hui, sur ${feed().length} relevées.</p></div>
   ${pcard("credit","Budget et crédit",sumB,`<div class="v2grid v2f">${f("apport","Apport (ensemble)","€",500)}${f("taux","Taux du crédit","%",0.05)}${f("duree","Durée","ans",1)}${f("notaire","Frais de notaire","%",0.5)}</div>`,true)}
   ${pcard("assoc","Associés et impôts",sumA,`${assocCard()}<div class="v3inner"><h3 class="v3h3">Impôts</h3><div class="v2grid v2f"><div><label for="v2-reg">Régime</label><select id="v2-reg" data-v2fin="regime">${[["auto","Le plus avantageux"],["micro","Micro-BIC"],["reel","Réel"]].map(([k,l])=>`<option value="${k}"${H.regime===k?" selected":""}>${l}</option>`).join("")}</select></div></div><p class="v2sub">La tranche d'impôt de chacun se règle ci-dessus, avec ses revenus.</p></div>`)}
   </div><div class="v3pcol">
   ${pcard("hyp","Hypothèses",sumH,`<div class="v3inner"><div class="v2bar"><h3 class="v3h3">Le bien et sa location</h3><span class="v2sp"></span>${typeSeg(false)}</div><p class="v2sub">Valeurs par défaut pour tous les ${typl()} (chaque type garde les siennes).${(()=>{const n=BIENS.filter(b=>!isOut(b)&&(+b.travaux>0||+b.meubles>0)).length; return n?` Meubles ou travaux remplacés par une valeur saisie dans ${n} bien${n>1?"s":""} suivi${n>1?"s":""}.`:"";})()}</p><div class="v2grid v2f">${f("surface","Surface type","m²",1)}${f("surcote","Prix payé vs prix moyen","%",5)}${f("loyerAdj","Loyer obtenu vs loyer médian","%",5)}${f("vacance","Vacance, ville moyenne","mois/an",0.5)}${f("chLoc","Charges payées par le locataire","€/mois",5)}${f("copro","Charges de copro (votre part)","€/mois",1)}${f("grosTrav","Gros travaux copro (provision)","€/m²/an",1)}${f("autres","Assurance PNO, entretien","€/mois",5)}${f("gestion","Gestion par agence","% du loyer",0.5)}${f("meubles","Meubles","€",250)}${f("travaux","Petits travaux","€",250)}</div>
   <p class="v2sub">Vacance : celle d'une ville où les studios se louent dans le délai médian des villes ; ${(()=>{try{return vacMes().ref?"chaque ville s'en écarte selon le délai mesuré sur ses annonces (fiche de la ville)":"chaque ville s'en écartera selon le délai mesuré sur ses annonces dès que le relevé aura assez de locations parties (pas encore : le réglage vaut pour toutes les villes)";}catch(_){return "";}})()}, puis chaque quartier selon son emplacement. Gestion par agence : 0 si vous gérez vous-mêmes ; avec une agence, comptez 6 à 10 % TTC du loyer, plus 2 à 3,5 % pour une garantie des loyers impayés (barèmes relevés en novembre 2026), soit 8 à 13,5 % en tout.</p></div>
   <div class="v3inner"><h3 class="v3h3">Le long terme</h3><div class="v2grid v2f">${f("px","Hausse des prix, ville moyenne","%/an",0.5)}${f("ly","Hausse des loyers","%/an",0.5)}${f("fraisVente","Frais à la revente","%",0.5)}</div>
   <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-v2hb="pxV"${H.pxV?" checked":""} style="width:20px;height:20px;accent-color:var(--accent)">Hausse des prix selon la ville</label>
   <p class="v2sub">${(()=>{const P=typeof pxPente==="function"?pxPente():null; return P&&P.b?`Sur 2014-2025, les prix des appartements ont monté ${fr(Math.abs(P.b),2)} point par an de moins pour chaque point de logements vides en plus (${P.n} villes, Terralyse d'après DVF) : une ville à ${fr(P.vmed,1)} % de logements vides (la médiane) prend le réglage, les autres s'en écartent d'au plus 2 points. Les écarts d'une ville d'une période à l'autre, eux, ne se prolongent pas : c'est la part de logements vides qui compte. Valeur de chaque ville dans sa fiche.`:"Même hausse des prix pour toutes les villes.";})()}</p></div>`)}
   ${pcard("poids","Ce qui pèse le plus",`ce que chaque hypothèse change au rendement d'${tyLow()==="studio"?"un studio":"un "+tyl()} type`,sensi())}
   </div></div></div>`;}
 function pReglages(){retoursLus(); document.querySelectorAll("#v2p-reglages .v2src").forEach(n=>HOLD.appendChild(n)); const el=$("v2p-reglages"), me=myName()||"", code=sbCode();
  el.innerHTML=`<div class="v2in v3regl"><div class="v2bar"><button type="button" class="v2btn sm v3ret v3retp" data-v2tab="${V.prev||"explorer"}" aria-label="Retour">${CHEVL}<span>Retour</span></button><h1 class="v2h1">Réglages</h1></div>
   <div class="v2card"><h2>Vous et votre groupe</h2>
    <p class="v2sub">${code?`Vous partagez les biens suivis, les avis et le projet avec le code du groupe, sous le prénom « ${esc(me||"?")} ».`:"Votre prénom distingue vos avis de ceux des autres. Avec un code de groupe, vous partagez les biens suivis, les avis et le projet ; sans code, tout reste dans ce navigateur."}</p>
    <div class="v2grid v2f"><div><label for="v2nom2">Prénom</label><input type="text" id="v2nom2" maxlength="30" value="${esc(me)}" placeholder="Prénom"></div><div><label for="v2code">Code du groupe</label><span class="v3code"><input type="password" id="v2code" maxlength="60" value="${esc(code)}" autocomplete="off" spellcheck="false"><button type="button" class="v2btn sm" data-v3showcode aria-pressed="false">Afficher</button></span></div></div>
    <div class="v2bar"><button type="button" class="v2btn${!me||!code?" pri":""}" data-v2share>Enregistrer</button>${code?`<button type="button" class="v2btn" data-v2inv>Inviter quelqu'un dans ce groupe</button>`:`<button type="button" class="v2btn" data-v2grp>Créer notre groupe</button>`}</div>
    <p class="v2sub" style="margin:0">${code?"Le lien d'invitation ouvre l'app sur ce groupe : la personne n'a qu'à indiquer son prénom.":"« Créer notre groupe » choisit un code au hasard ; vous l'envoyez ensuite aux autres par un lien d'invitation."}</p></div>
   <div class="v2card"><h2>Affichage (le vôtre)</h2>
    <div class="v2f"><label>Thème</label>${themeSeg()}</div>
    <div class="v2f"><label>Scénario des chiffres</label>${scnSeg()}</div>
    <p class="v2sub">Ces choix ne changent que votre écran, carte comprise. Prudent : loyer −5 %, un demi-mois vide de plus par an, prix 0,5 point par an plus bas. Favorable : l'inverse. Le central sert à comparer, le prudent à vérifier qu'on tient si ça tourne mal. Le scénario se change aussi depuis chaque fiche.</p></div>
   <div class="v2card"><h2>Aide</h2><p class="v2sub">Annonces de ${couv()}, relevées chaque soir.</p><div class="v2bar"><button type="button" class="v2btn" data-v2guide>Comment lire l'app</button><button type="button" class="v2btn" data-v2ret>Une remarque ?</button></div></div>
   ${RETS&&RETS.length?`<div class="v2card"><h2>Remarques reçues <span class="v2sub">${RETS.length}</span></h2>${RETS.slice(0,20).map(r=>`<p class="vcom" style="margin:6px 0"><b>${esc(r.prenom||"Sans prénom")}${r.nous?" (notre groupe)":""}</b> · ${esc(String(r.cree||"").slice(0,10))} · <span class="v2sub">${esc(r.contexte||"")}</span><br>${esc(r.texte)}</p>`).join("")}</div>`:""}
   ${pcard("meth","Méthode et sources","d'où viennent les chiffres, et leurs limites",`<p class="v2sub">Ce sont des estimations, pas un conseil financier, fiscal ni bancaire : vérifiez chaque chiffre (notaire, banque, comptable) avant de signer. Ventes réelles DVF, carte des loyers de l'État et annonces de location meublée, Insee, Géorisques, OpenStreetMap, ADEME (DPE), annonces Bien'ici relevées chaque soir.</p><div id="v2srcslot"></div><p class="v2sub">Code : <a href="https://github.com/LM28000/insula" target="_blank" rel="noopener">github.com/LM28000/insula</a></p>`)}</div>`;
  /* méthode, sources et fraîcheur des données (blocs de body.html), rangés dans « Méthode et sources » */
  const slot=$("v2srcslot"); document.querySelectorAll("#appHold .v2src, #v2hold .v2src").forEach(n=>slot.appendChild(n)); HOLD.querySelectorAll(".v2src").forEach(n=>slot.appendChild(n));}

 /* ---------- fiche unique en onglets ---------- */
 /* les rubriques de la fiche de l'app, et le résumé d'une ligne de chacune (pour « L'essentiel ») */
 function secs(html){const d=document.createElement("div"); d.innerHTML=html; const S={}, sum={}; d.querySelectorAll("details.fsec").forEach(s=>{s.open=true; const su=s.querySelector("summary"); if(su) su.setAttribute("tabindex","-1"); S[s.dataset.sec]=s.outerHTML; const x=s.querySelector("summary .fss"); if(x&&x.textContent.trim()) sum[s.dataset.sec]=x.innerHTML;}); const at=d.querySelector(".fattn"); return {S,sum,attn:at?at.outerHTML:""};}
 /* ---------- la fiche, en pleine page et en questions (src/js/48b-questions.js, refonte du 14 novembre 2026) ----------
    En tête : la photo, le titre, trois chiffres (rendement, cash-flow, budget) et ce qu'il faut regarder ; puis les questions
    repliées, chacune avec sa ligne de faits et, ouverte, ses rubriques ; en bas, Suivre et Voir l'annonce. Pas de conclusion :
    des faits et leur point de comparaison. Les anciens onglets (data-v2ft, liens des rubriques) mènent à la question qui les contient. */
 const FTQ={bien:"achete",prix:"cher",calc:"argent",quartier:"ou",achat:"achat"};
 const FQO={sel:null,o:new Set()};   /* questions ouvertes de la fiche affichée (gardées quand elle se redessine) */
 const attnL=h=>{const d=document.createElement("div"); d.innerHTML=h||""; return [...d.querySelectorAll("li.bad,li.warn")].map(li=>[li.className,li.innerHTML]).sort((a,b)=>(a[0]==="bad"?0:1)-(b[0]==="bad"?0:1));};
 const chiffres=(x,hc)=>`<div class="v3chf">${[["Rendement",hc?"var(--muted)":cv(colIrr(x.irr)),pctS(x.irr),hc?"indicatif":"par an, sur 15 ans"],["Cash-flow",Math.round(x.cf)===0?"var(--fg)":cfC(x.cf),Math.round(x.cf)===0?"0 €":sgn(x.cf),`par mois${H.assoc.length>1?", à "+H.assoc.length:""}`],["Budget","var(--fg)",keur(x.cost),"tout compris"]].map(([l,c,v,s])=>`<div><span>${l}</span><b class="mono" style="color:${c}">${v}</b><small>${s}</small></div>`).join("")}</div>`;
 /* « Combien ça coûte et rapporte ? » : le scénario affiché, les trois rendements, et à partir de quand on est gagnant si l'on revend */
 const argentX=(x,z)=>{const g=typeof gainTxt==="function"?gainTxt(x):""; return `${scnRow()}${z&&z.prudent!=null?`<p class="v2sub" style="margin:0">Rendement selon les hypothèses : prudentes ${pctS(z.prudent)}, centrales ${pctS(z.central??x.irr)}, favorables ${pctS(z.favorable)}.</p>`:""}${g?`<div class="v3gain"><b>Si on revend : ${g}</b>${gainHz(x)}<small>Gagnant : le prix de vente rembourse le crédit restant, l'impôt sur la plus-value et tout ce qu'on a sorti de notre poche (apport et mois négatifs).</small></div>`:""}`;};
 /* à la revente (x.hz ans) : le gain en euros et ce qu'on a sorti de notre poche pour l'avoir (apport, plus les mois négatifs, moins les mois positifs) */
 const gainHz=x=>{const k=x.hz, G=x.gains&&x.gains[k], P=x.poche&&x.poche[k]; if(G==null||P==null) return ""; const d=P-H.apport;
  return `<span class="v3gainhz">Au bout de ${k} ans : <b class="mono" style="color:${G>=0?"var(--ok)":"var(--bad)"}">${G>=0?"+ ":"− "}${eur(Math.abs(G))}</b> pour <b class="mono">${eur(Math.max(P,0))}</b> sortis de notre poche</span><small>${Math.round(d)===0?`l'apport (${eur(H.apport)}), les loyers couvrant tout le reste`:d>0?`apport ${eur(H.apport)} et ${eur(d)} ajoutés au fil des mois`:`apport ${eur(H.apport)}, dont ${eur(-d)} déjà revenus par les loyers`}</small>`;};
 function bienOfSel(s){const [k,...r]=s.split("|"); if(k==="b"){const b=BIENS.find(x=>x.id===r[0]); return b?{b,kind:"b"}:null;}
  if(k==="v"){const ck=r[0], suf=r.slice(1).join("|"), a=(ADS[ck]&&ADS[ck].ventes||[]).find(v=>v[3]===suf); if(!a) return null; const ex=bienOf(venteUrl(suf)); return {b:Object.assign(venteBien(ck,a),{kind:"v",suf}),a,ck,suf,ex:ex&&!isOut(ex)?ex:null,kind:"v"};}
  return null;}
 function prixNuage(b,t){const ty=H.type, D=typeof dvfC==="function"?dvfC(b.ville,ty):null, q=D&&t?D.q[t.code]:null, s=+b.surface||22, pm=+b.prix/s, ref=(t?studioPm2(b.ville,t,ty):studioPm2(b.ville,null,ty))*pm2Adj(ty,s);
  const pts=[]; (q&&q.last||[]).forEach(v=>pts.push({x:v[2],y:v[1]/v[2],c:cv("var(--muted)"),shape:"sq",t:`Vente ${v[0]} · ${eur(v[1])} · ${v[2]} m²`}));
  feed().filter(o=>o.ck===b.ville&&o.t&&t&&o.t.code===t.code&&o.a[3]!==b.suf).forEach(o=>pts.push({x:o.a[0],y:o.a[2]/o.a[0],c:cv(colIrr(o.x.irr)),r:4,op:.75,open:key(o),t:`Annonce ${keur(o.a[2])} · ${o.a[0]} m²`}));
  pts.push({x:s,y:pm,c:cv("var(--accent)"),r:8,on:true,t:"Ce bien"}); const xs=pts.map(p=>p.x), ys=pts.map(p=>p.y).concat([ref]), dif=(pm/ref-1)*100;
  return `<p class="v2sub" style="color:var(--fg)">Prix au m² <b>${dif>=0?"+":"−"}${fr(Math.abs(dif),0)} %</b> par rapport aux ventes réelles ${t?"du quartier":"de la ville"} (ramenées à ${String(s).replace(".",",")} m²). Carrés : dernières ventes du quartier. Ronds : autres annonces du quartier.</p>`
   +nuage({label:"Prix au mètre carré selon la surface",w:460,h:280,x:[Math.max(0,Math.floor(Math.min(...xs)/5)*5-5),Math.ceil(Math.max(...xs)/5)*5+5],y:[Math.floor(Math.min(...ys)/500)*500-250,Math.ceil(Math.max(...ys)/500)*500+250],xf:v=>v+" m²",yf:v=>fr(v/1000,1)+" k",xl:"surface",yl:"€/m²",pts,lines:[{y:ref,t:`${t?"quartier":"ville"} à ${String(s).replace(".",",")} m²`}]});}
 /* l'offre est celle de nos biens (visite.offre, la même que dans la grille de visite) : commune à deux ; sur une annonce pas encore suivie, ce n'est qu'un essai */
 function offre(b,id,bb){const P=+b.prix, sv=bb?+((bb.visite||{}).offre)||0:0, pc=OFFT[id]!=null?OFFT[id]:sv?Math.round(sv/P*1000)/10:100, prix=OFFT[id]!=null||!sv?(pc>=100?P:Math.round(P*pc/100/500)*500):sv, y=calcBien(Object.assign({},b,{prix})).x;
  const keep=OFFT[id]!=null&&prix!==sv, cpd=bb&&bb.suivi&&bb.suivi.compromis||"";
  const vus=new Set(), rows=[100,97.5,95,92.5,90,87.5,85].map(p=>{const pr=p===100?P:Math.round(P*p/100/500)*500; if(vus.has(pr)) return ""; vus.add(pr); const z=calcBien(Object.assign({},b,{prix:pr})).x; return `<tr${pr===prix?' class="on"':""}><td class="r mono">${eur(pr)}<small class="v2sub" style="display:block;font-size:11.5px">${p===100?"affiché":"−"+fr(100-p,1)+" %"}</small></td><td class="r mono" style="color:${cv(colIrr(z.irr))};font-weight:700">${pctS(z.irr)}</td><td class="r mono" style="color:${cfC(z.cf)}">${sgn(z.cf)}</td><td class="r mono">${eur(z.mens)}</td></tr>`;}).join("");
  return `<div class="v2sec"><h3>Faire une offre</h3><div class="v2f"><label for="v2off" class="v2offx">Prix proposé : <b class="mono" style="color:var(--fg)">${eur(prix)}</b> (${pc>=100?"prix affiché":"−"+fr(100-pc,1)+" %"})</label><input type="range" id="v2off" min="70" max="100" step="0.5" value="${Math.max(70,Math.min(100,pc))}" data-v2off="${esc(id)}"${bb?` data-v2offb="${esc(bb.id)}"`:""}></div>
   <p class="v2sub v2offx" style="margin:0">${bb?(sv&&!keep?`Offre enregistrée pour ${nous()} : <b class="mono">${eur(sv)}</b>.`:keep?`Lâchez le curseur : l'offre est enregistrée pour ${nous()}.`:`Choisissez un prix : il sera enregistré pour ${nous()}.`):`Essai seulement. <button type="button" class="v2btn sm" data-v2offkeep="${esc(id)}">Garder cette offre (suit le bien)</button>`}</p>
   <div class="v2kp v2offx"><div class="v2k"><span>Rendement 15 ans à ce prix</span><b style="color:${cv(colIrr(y.irr))}">${pctS(y.irr)}</b><small>${scn()}</small></div><div class="v2k"><span>Cash-flow · mensualité</span><b style="color:${cfC(y.cf)}">${sgn(y.cf)}</b><small>mensualité ${eur(y.mens)}</small></div></div>
   <div class="v2tw v2offx"><table class="v2t v2tight"><thead><tr><th class="r">Offre</th><th class="r">Rendement 15 ans</th><th class="r">Cash-flow</th><th class="r">Mensualité</th></tr></thead><tbody>${rows}</tbody></table></div>
   ${bb?`<div class="v2f"><label for="v2cpd">Date du compromis</label><input type="date" id="v2cpd" value="${esc(cpd)}" data-suivi="${esc(bb.id)}|compromis"></div>${cpd?`<ol style="margin:0;padding-left:20px;line-height:1.8">${suiviSteps(bb).filter(x=>x.d&&x.k!=="offre"&&x.k!=="reponse").map(x=>`<li>${esc(x.l)} : ${esc(dateTxt(x.d))}</li>`).join("")}</ol>`:`<p class="v2sub">Indiquez la date du compromis pour voir les échéances jusqu'à l'acte (communes à ${nous()}, comme dans le suivi de l'achat).</p>`}`:""}</div>`;}
 /* la visite : les points de la grille de visite de nos biens (visite.check), communs à deux */
 /* ---------- écarter une annonce (24f-ecarts.js) : la raison, et le vrai loyer s'il est connu ---------- */
 function ecDlg(ck,suf){document.querySelectorAll(".v2dlg").forEach(x=>x.remove()); const e=ecOf(suf)||{}, d=document.createElement("div"); d.className="v2dlg";
  const opt=(k,l,sub)=>`<label class="v3eco"><input type="radio" name="v3ecr" value="${k}"${(e.r||"serv")===k?" checked":""}><span><b>${l}</b><small>${sub}</small></span></label>`;
  d.innerHTML=`<form class="v2dlgb" role="dialog" aria-modal="true" aria-labelledby="v3eT"><h2 id="v3eT" class="v2h1">Écarter cette annonce</h2><p class="v2sub">Pour ${esc(nous())}, sur tous vos appareils. Vous pourrez la remettre depuis Nos biens.</p>
   <fieldset class="v3ecf"><legend class="v2sub">Pourquoi ?</legend>
   ${opt("serv","Résidence gérée","étudiante, seniors, de tourisme, avec bail commercial : le calcul de l'outil ne s'y applique pas")}
   ${opt("loyer","Le vrai loyer est connu","l'annonce reste dans les listes, calculée avec ce loyer")}
   <div class="v3ecl"><label for="v3eL">Loyer charges comprises</label><input id="v3eL" type="number" inputmode="decimal" min="1" step="1" value="${e.r==="loyer"&&e.l?e.l:""}" placeholder="montant"><select id="v3eP" aria-label="Période"><option value="1">par mois</option><option value="3">par trimestre</option><option value="12">par an</option></select></div>
   ${opt("autre","Pas pour nous","elle n'apparaît plus dans les listes ni les classements")}</fieldset>
   <div class="v2bar"><span class="v2sp"></span><button type="button" class="v2btn" data-v2cx>Annuler</button><button type="submit" class="v2btn pri">Écarter</button></div></form>`;
  document.body.appendChild(d); const f=d.querySelector("form"), L=$("v3eL"), maj=()=>{const r=(f.querySelector("[name=v3ecr]:checked")||{}).value; d.querySelector(".v3ecl").hidden=r!=="loyer"; f.querySelector("[type=submit]").textContent=r==="loyer"?"Enregistrer le loyer":"Écarter";};
  maj(); f.addEventListener("change",maj); d.addEventListener("click",ev=>{if(ev.target.closest("[data-v2cx]")||ev.target===d) d.remove();});
  f.addEventListener("submit",async ev=>{ev.preventDefault(); const r=(f.querySelector("[name=v3ecr]:checked")||{}).value; if(!ECR[r]) return; const v={r,v:ck};
   if(r==="loyer"){const m=Math.round((+String(L.value).replace(",","."))/(+$("v3eP").value||1)); if(!(m>0&&m<20000)){L.focus(); toast("Indiquez le loyer charges comprises."); return;} v.l=m;}
   d.remove(); if(await ecSet(suf,v)) toast(r==="loyer"?`Loyer enregistré : ${eur(v.l)} par mois charges comprises.`:"Annonce écartée. Elle est dans Nos biens, en bas, si vous voulez la remettre.");});}
 /* Nos biens : les annonces écartées, repliées en bas, pour les rouvrir ou les remettre */
 function ecListe(){const E=Object.entries(ECARTS); if(!E.length) return ""; E.sort((a,b)=>String(b[1].le).localeCompare(String(a[1].le)));
  const row=([suf,e])=>{const ck=e.v, a=ck&&ADS[ck]&&(ADS[ck].ventes||[]).find(x=>x[3]===suf);
   const t=a?`${keur(a[2])} · ${String(a[0]).replace(".",",")} m² · ${esc(cityName(ck))}`:`${ck?esc(cityName(ck))+" · ":""}plus en vente`;
   return `<li><span>${a?`<button type="button" class="v2lnk" data-v2open="v|${esc(ck)}|${esc(suf)}">${t}</button>`:t}<small>${esc(ECR[e.r])}${e.r==="loyer"?` (${eur(e.l)}/mois)`:""}${e.par?" · "+esc(e.par):""}${e.le?" · "+esc(dateTxt(e.le)):""}</small></span><button type="button" class="v2btn sm" data-v3remet="${esc(suf)}">Remettre</button></li>`;};
  return `<details class="v2card v3ecs"><summary><b>Annonces écartées</b> <small>${E.length}</small></summary><ul>${E.map(row).join("")}</ul></details>`;}
 function visite(b,id,bb){const r=calcBien(b), y=r.x, tv=r.V?r.V.travaux:null, ck=bb&&(bb.visite||{}).check||{};
  const nT=CHECK.reduce((s,g)=>s+g[1].length,0), nOk=Object.values(ck).filter(v=>v==="oui").length, nKo=Object.values(ck).filter(v=>v==="non").length, nV=Object.values(ck).filter(v=>v==="oui"||v==="non").length;
  if(!bb) return `<div class="v2sec"><h3>Visite</h3><p class="v2sub" style="margin:0">La grille de visite (${nT} points, documents à demander) se remplit à deux sur un bien suivi.</p><div><button type="button" class="v2btn" data-v2star="${esc(b.ville)}|${esc(b.suf||"")}">☆ Suivre ce bien</button></div></div>`;
  return `<div class="v2sec"><h3>Visite</h3><p style="margin:0">Travaux : <b class="mono">${tv?eur(tv.v):"n.d."}</b> <span class="v2sub">(${tv&&tv.src==="saisi"?"saisis, au lieu de "+eur(tv.est)+" estimés":"estimés avant visite"})</span> · rendement 15 ans <b class="mono" style="color:${cv(colIrr(y.irr))}">${pctS(y.irr)}</b></p>
   <p class="v2sub" style="margin:0">Après la visite, remplacez l'estimation par le devis ou votre constat : la valeur vaut pour ${nous()}. <button type="button" class="v2btn sm" data-v2ft="calc" data-v2focus="pw-travaux">Modifier les travaux</button></p>
   ${bb?`<p style="margin:0">Grille de visite : <b class="mono">${nV}/${nT}</b> points vérifiés${nKo?` · <span style="color:var(--bad);font-weight:700">${nKo} problème${nKo>1?"s":""}</span>`:nOk?" · rien d'inquiétant":""}.</p><div><button type="button" class="v2btn" data-visit="${esc(bb.id)}">Ouvrir la grille de visite (${nT} points, à deux)</button></div>`
    :`<p class="v2sub" style="margin:0">La grille de visite (${nT} points, documents à demander) se remplit à deux sur un bien suivi.</p><div><button type="button" class="v2btn" data-v2star="${esc(b.ville)}|${esc(b.suf||"")}">☆ Suivre ce bien</button></div>`}</div>`;}
 function ficheBien(sel){const R=bienOfSel(sel); if(!R) return null; const b=R.b, id=R.kind==="b"?"b"+b.id:sel, r=calcBien(b), x=r.x, z=irr3(x)||{}, t=r.t, fx=ficx(R.kind==="v"?R.suf:(bienSuf(b)||""))||{};
  const {S,sum,attn}=secs(bienFicheBody(b,{noHead:true}));
  const [bc,bt]=bank(x.ratio), ph=R.kind==="v"?(R.a[4]?photoUrl(R.a[3],R.a[4],960,540):""):bienPhoto(b,960,540), bb=R.kind==="b"?b:R.ex, on=!!bb;
  const [me,oth]=people(), dpe=b.dpe||fx.dpe;
  const tit=String(R.kind==="b"?(b.titre||"Bien"):b.titre).split(" · ")[0], ann=R.kind==="v"?R.a[1]:b.quartier, qn=t?t.name:b.quartier||"";
  const psuf=R.kind==="v"?R.suf:(typeof bienSuf==="function"?bienSuf(b)||"":""), pf=psuf?ficheOf(b.ville,psuf):null, pn=pf&&pf.ph?pf.ph.length:0, hc=!!psuf&&horsCalcul(psuf);
  const hero=ph?`<button type="button" class="v3fph" data-v2photos="${esc(b.ville)}|${esc(psuf)}" aria-label="Voir les photos en grand"><img src="${esc(ph)}" alt="" referrerpolicy="no-referrer" onerror="this.closest('.v3fph').remove()"><span class="v2fthn">${pn>1?`${pn} photos`:"agrandir"}</span></button>`:"";
  const badges=(R.kind==="v"&&srcCle(R.suf)!=="bienici"?`<span class="v2pill" title="annonce relevée sur le site des notaires">annonce des notaires</span>`:"")+(R.kind==="v"?ficheBadges(R.suf,true)||"":"");
  const head=`<h2 class="v2ft">${keur(+b.prix)} · ${esc(tit)}</h2><p class="v2sub">${esc(cityName(b.ville))}${qn?" · quartier "+esc(qn):""}${ann&&qn&&ann!==qn?` <span title="nom du secteur dans l'annonce">(« ${esc(ann)} » dans l'annonce)</span>`:""} · ${eur(+b.prix/(+b.surface||1))}/m²${dpe?" · DPE "+esc(dpe):""} ${R.kind==="v"?_vuBadgesF("v",R.ck,R.suf):""}</p>${badges?`<div class="v2chips">${badges}</div>`:""}`;
  const ec=R.kind==="v"?ecOf(R.suf):null, ecb=ec?`<div class="v3ecart" role="note"><p>${ecTxt(ec)}</p><div class="v2bar"><button type="button" class="v2btn sm" data-v3ecart="${esc(R.ck)}|${esc(R.suf)}">Modifier</button><button type="button" class="v2btn sm" data-v3remet="${esc(R.suf)}">Remettre</button></div></div>`:R.kind==="v"?`<p class="v3ecq"><button type="button" class="v2lnk" data-v3ecart="${esc(R.ck)}|${esc(R.suf)}">Résidence gérée, loyer faux ? Écarter cette annonce</button></p>`:"";
  const nd=typeof docsN==="function"?docsN(b):0;
  const deux=bb?`<div class="v2sec v2adeux"><h3>À deux</h3><div class="v2vrow"><b>${esc(me||"Vous")}</b>${me?voteBtns(bb,me):`<button type="button" class="v2btn sm" data-v2tab="reglages">Votre prénom, dans Réglages</button>`}</div>${oth.map(o=>`<div class="v2vrow"><b>${esc(o)}</b>${voteTxt(bb,o)}</div>`).join("")}</div>`:"";
  const suivi=bb?`<div class="v2bar">${R.kind==="b"?stPill(b):""}<button type="button" class="v2btn sm" data-fiche="${esc(bb.id)}">Fiche à emporter</button>${R.kind==="b"?`<button type="button" class="v2btn sm" data-unshort="${esc(b.id)}">Ne plus suivre</button>`:""}</div>`:"";
  const pos=`<p class="v2sub v2pos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>${hasLL(bb)||posQ(fx)===0?'<circle cx="12" cy="10" r="2.6"/>':""}</svg>Sur la carte : ${esc(posTxt(R.kind==="v"||(b.url&&feed().some(o=>o.url===b.url))?fx:null,hasLL(bb),R.kind==="b"))}${!onMap()&&!PH()&&selPos(sel).f?` <button type="button" class="v2lnk v3onmap" data-v3onmap>Voir sur la carte</button>`:""}</p>`;
  const extra={cher:prixNuage(b,t),
   argent:(hc?`<p class="v2sub" style="margin:0">Le calcul de l'outil ne s'applique pas à ce bien : les chiffres sont indicatifs (voir « Qu'est-ce qui peut mal tourner ? »).</p>`:argentX(x,z))+`<p style="margin:0">Mensualité <b class="mono">${eur(x.mens)}</b> · loyer <b class="mono">${eur(x.rentHC)}</b> hors charges · banque : <span class="v2pill ${bc==="p-ok"?"ok":bc==="p-warn"?"warn":"bad"}">${bt.toLowerCase()}</span> <span class="v2sub">(crédits : ${Math.round(x.ratio*100)} % des revenus)</span></p>`+assocDetail(x),
   risques:attn,
   ou:pos+(t?`<div><button type="button" class="v2btn sm" data-v2open="q|${esc(b.ville)}|${esc(t.code)}">Fiche du quartier ${esc(t.name)} ›</button></div>`:""),
   achat:deux+suivi+offre(b,id,bb)+(nd?docsBlock(b,bb):"")+visite(b,id,bb)};
  const actions=`${R.kind==="v"&&!on?`<button type="button" class="v2btn pri" data-v2star="${R.ck}|${esc(R.suf)}" aria-pressed="false">☆ Suivre ce bien</button>`:`<button type="button" class="v2btn v3suivi" data-v3go="achat" aria-label="Suivi : ouvrir « Si on y va ? »">★ Suivi · ${esc(bb&&bb.statut||"à voir")}</button>`}${b.url?`<a class="v2btn" href="${esc(b.url)}" target="_blank" rel="noopener">Voir l'annonce ↗</a>`:""}`;
  return {kind:"v",obj:b,title:`${keur(+b.prix)} · ${cityName(b.ville)}`,city:b.ville,hero,head:head+ecb,x,hc,attn,S,sum,extra,actions,share:`${keur(+b.prix)} · ${tit} · ${cityName(b.ville)}${qn?" ("+qn+")":""} : ${pctS(x.irr)} sur 15 ans, ${sgn(x.cf)} par mois`};}
 /* documents à demander (24e-documents.js) : cochés à deux sur un bien suivi, mêmes cases que la grille de visite */
 function docsBlock(b,bb){const G=docsList(b), ck=bb?((bb.visite||{}).check||{}):{}, all=G.flatMap(g=>g[1]), n=all.length, got=all.filter(([k])=>ck[k]==="oui").length, ko=all.filter(([k])=>ck[k]==="non").length;
  return `<div class="v2sec v2docs" id="v2docs" tabindex="-1"><h3>Documents à demander</h3><p class="v2sub" style="margin:0">${bb?`${got} reçu${got>1?"s":""} sur ${n}${ko?` · <b style="color:var(--bad)">${ko} problème${ko>1?"s":""}</b> (grille de visite)`:""} · cochez un document reçu, pour ${nous()}`:`D'après l'annonce et le registre des copropriétés. Sur un bien suivi, vous les cochez à deux.`}</p>
   ${G.map(([tt,L])=>`<h4 class="fh4">${tt}</h4><ul class="v2docl">${L.map(([k,l,w])=>`<li${ck[k]==="non"?' class="ko"':""}>${bb?`<button type="button" class="v2dck" data-v2doc="${esc(bb.id)}|${k}" aria-pressed="${ck[k]==="oui"}" aria-label="Reçu : ${esc(l)}"></button>`:'<span class="v2dbul" aria-hidden="true"></span>'}<span><b>${l}</b>${w?`<small>${w}</small>`:""}</span></li>`).join("")}</ul>`).join("")}</div>`;}
 const dl=L=>`<dl class="v2dl">${L.filter(Boolean).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`;
 function ficheQV(sel){const [k,ck,code]=sel.split("|"), un=tyLow()==="studio"?"un studio":"un "+tyl();
  if(k==="q"){const t=IR[ck]&&IR[ck].list.find(v=>v.code===code); if(!t) return null; const {S,sum,attn}=secs(quartierFiche(t)); let x=null; try{x=t.type==="H"?(QX[t.ck+t.i]||calcIris(t)):null;}catch(_){}
   const A=feed().filter(o=>o.ck===ck&&o.t&&o.t.code===code), m=A.filter(pass).length, ok=x&&x.irr!=null;
   const top=`<p class="v2sub" style="margin:0">Annonces pour nos critères : ${A.length?`<b>${m}</b> sur ${A.length} dans le quartier`:"aucune annonce relevée dans le quartier"}.</p>`;
   return {kind:"q",obj:t,title:`${t.name} · ${cityName(ck)}`,head:`<h2 class="v2ft">${esc(t.name)}</h2><p class="v2sub">Quartier de ${esc(cityName(ck))}${ok?` · chiffres d'${un} type de ${H.surface} m²`:""}</p>`,x:ok?x:null,top,attn,S,sum,
    extra:{argent:ok?argentX(x,cz(x)):"",risques:attn},city:ck,share:`Quartier ${t.name} (${cityName(ck)})${ok?` : ${pctS(x.irr)} sur 15 ans pour ${un} type`:""}`};}
  if(k==="c"){const c=C.find(v=>v.k===ck); if(!c) return null; const {S,sum,attn}=secs(villeFiche(c)); const x=V.tous?Object.assign({},calcVille(c),stats(ck)):calcVille(c), [m,n]=cityCnt(ck);
   const note=V.tous?`Médiane des ${x.n} annonces de la ville, tous types ; les rubriques sont pour ${un} type.`:x.qt?`Chiffres du quartier du milieu, ${esc(x.qt.name)} : la moitié des ${typl()} vendus le sont dans des quartiers au rendement plus haut, l'autre moitié plus bas.`:`Moyenne d'${un} type dans la ville.`;
   const QL=IR[ck]?IR[ck].list.filter(q=>q.type==="H").map(q=>{let y=null; try{y=QX[q.ck+q.i]||calcIris(q);}catch(_){} return {q,irr:y?y.irr:null};}).sort((a,b)=>(b.irr??-99)-(a.irr??-99)):[];
   const quart=QL.length?`<div><button type="button" class="v2btn sm" data-v3carte="${ck}">Voir les quartiers sur la carte</button></div><div class="v3ql">${QL.map(({q,irr})=>`<button type="button" data-v2open="q|${ck}|${esc(q.code)}"><span>${esc(q.name)}</span><b class="mono" style="color:${cv(colIrr(irr))}">${pctS(irr)}</b>${CHEVR}</button>`).join("")}</div>`:"";
   const top=n?`<button type="button" class="v2btn pri v3cta" data-v2city="${ck}">${m?`Voir les ${m} annonce${m>1?"s":""} pour nos critères`:`Voir les ${n} ${n>1?typl().toLowerCase():tyl().toLowerCase()} à vendre (aucun pour nos critères)`}</button>`:`<p class="v2sub" style="margin:0">Aucun ${tyl().toLowerCase()} relevé à vendre ce soir : les chiffres viennent des ventes réelles et des loyers de la ville.</p>`;
   return {kind:"c",obj:c,title:c.name,share:`${c.name} : ${pctS(x.irr)} sur 15 ans pour ${un} type`,head:`<h2 class="v2ft">${esc(c.name)}</h2><p class="v2sub">${V.tous?"Tous types, médiane des annonces":`Chiffres d'${un} type de ${H.surface} m²${x.qt?`, quartier du milieu : ${esc(x.qt.name)}`:""}`}${c.note?" · "+esc(c.note):""}</p>`,x,top,attn,S,sum,city:ck,
    extra:{argent:`<p class="v2sub" style="margin:0">${note}</p>`+argentX(x,cz(x)),risques:attn,quartiers:quart}};}
  return null;}
 function qGo(k,focus){const fe=$("v2fiche"), q=fe&&fe.querySelector(`details.v3q[data-v3q="${k}"]`); if(!q) return; FQO.o.add(k); q.open=true;
  if(!window.__qtous) fe.querySelectorAll("details.v3q[open]").forEach(o=>{if(o!==q){o.open=false; FQO.o.delete(o.dataset.v3q);}});   /* une seule ouverte (sauf dans les tests, __qtous), fermées avant de calculer le défilement */
  const hh=(fe.querySelector(".v2fh")||{}).offsetHeight||0, fo=focus&&$(focus);
  if(fo){fo.scrollIntoView({block:"center"}); fo.focus({preventScroll:true}); return;}
  fe.scrollTop=Math.max(0,q.offsetTop-hh-8); const su=q.querySelector("summary"); if(su) su.focus({preventScroll:true});}
 function fiche(){const el=$("v2fiche"); if(!V.sel){el.hidden=true; el.innerHTML=""; return;}
  const F=V.sel[0]==="v"||V.sel[0]==="b"?ficheBien(V.sel):ficheQV(V.sel); if(!F){V.sel=null; el.hidden=true; return;} LASTF=F;
  if(FQO.sel!==V.sel){FQO.sel=V.sel; FQO.o=new Set();}
  const AL=attnL(F.attn); let QS={}; try{QS=typeof fqSum==="function"?fqSum(F.kind,F.obj):{};}catch(_){}
  const Q=(typeof fqList==="function"?fqList(F.kind):[]).map(([k,l,ss])=>[k,l,F.kind==="c"&&k==="marche"?ss.filter(s=>s!=="ann"):ss]);
  const sumDe=(k,ss)=>{if(k==="risques"){const r=AL.length?`${AL.length} point${AL.length>1?"s":""} à regarder`:"rien de bloquant repéré"; return QS[k]?`${r} · ${QS[k]}`:r;} return QS[k]||ss.map(s=>F.sum[s]).filter(Boolean).slice(0,2).join(" · ");};
  /* une question ouverte à la fois ; en bas de chacune, la suivante (21 décembre 2026 : on se perdait entre les questions ouvertes) */
  const QB=Q.map(([k,l,ss])=>[k,l,ss,(F.extra[k]||"")+ss.map(s=>F.S[s]||"").join("")]).filter(q=>q[3].trim());
  const qs=QB.map(([k,l,ss,body],i)=>{const sm=sumDe(k,ss), nx=QB[i+1];
   return `<details class="v3q" data-v3q="${k}"${FQO.o.has(k)?" open":""}><summary><span><b>${l}</b>${sm?`<small>${sm}</small>`:""}</span><svg class="v3chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="v3qb">${body}<div class="v3qn">${nx?`<button type="button" class="v2btn sm" data-v3qnext="${nx[0]}">Question suivante : ${nx[1]} ›</button>`:`<button type="button" class="v2btn sm" data-v3qclose="${k}">Refermer</button>`}</div></div></details>`;}).join("");
  const att=AL.length?`<div class="v3att"><h3>À regarder</h3><ul>${AL.slice(0,3).map(([c,tx])=>`<li class="${c}">${tx}</li>`).join("")}</ul>${AL.length>3?`<button type="button" class="v2lnk" data-v3go="risques">et ${AL.length-3} autre${AL.length>4?"s":""} : « Qu'est-ce qui peut mal tourner ? »</button>`:""}</div>`:"";
  const L=grp(V.sel)?navList():[], i=L.indexOf(V.sel), nav=i>=0&&L.length>1?`<span class="v2nav"><button type="button" class="v2btn sm" data-v2nav="-1" aria-label="Annonce précédente"${i?"":" disabled"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button><span class="v2sub mono">${i+1} sur ${L.length}</span><button type="button" class="v2btn sm" data-v2nav="1" aria-label="Annonce suivante"${i<L.length-1?"":" disabled"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></span>`:"";
  el.dataset.half="0"; el.dataset.kind=F.kind; el.hidden=false;
  el.innerHTML=`<div class="v2fh"><button type="button" class="v2btn sm v3ret" data-v2close aria-label="${!PH()&&onMap()?"Fermer la fiche et revenir à la liste":"Retour"}">${CHEVL}<span>${PH()?"Retour":onMap()?"Liste":"Fermer"}</span></button><b>${esc(F.title)}</b>${nav}<button type="button" class="v2btn sm v2lien" data-v2lien aria-label="Partager cette fiche" title="Partager"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button></div>
   <div class="v2fb">${F.hero||""}<div class="v3fhead">${F.head}${F.x&&F.x.irr!=null?chiffres(F.x,F.hc):""}${F.top||""}${att}</div>
   <div class="v3qs">${qs}</div>${F.S.src?`<div class="v3src">${F.S.src}</div>`:""}<p class="v2sub v3disc">Estimations faites à partir de sources publiques : ce n'est ni un conseil financier, ni un conseil fiscal.</p></div>${F.actions?`<div class="v3fact">${F.actions}</div>`:""}`;
  el.style.setProperty("--fhh",((el.querySelector(".v2fh")||{}).offsetHeight||52)+"px");
  if(M) requestAnimationFrame(()=>M.resize());}
 /* l'écran d'avant la fiche : ville et vue de la liste, défilement, cadrage de la carte ; rendu à la fermeture */
 let RET=null;
 /* voir l'annonce sur la carte depuis sa fiche (vue Liste, Nos biens) : la carte s'ouvre sur elle, fiche à côté ; fermer ramène à l'écran d'avant */
 function showOnMap(){if(!V.sel) return; V.tab="explorer"; V.view="carte"; FLYP=/^[vb]\|/.test(V.sel)?V.sel:null; save(); show();}
 function retSnap(){const ml=$("v2mlist"), mr=ml&&ml.querySelector(".v2mrows"); RET={tab:V.tab,view:V.view,city:V.city,obj:V.obj,vue:V.vue,ls:mr?mr.scrollTop:0,ps:$("v3liste").scrollTop,pb:($("v2p-biens")||{}).scrollTop||0,
   cam:onMap()&&M&&MREADY?{center:M.getCenter(),zoom:M.getZoom(),pitch:M.getPitch(),bearing:M.getBearing()}:null};}
 function closeSel(){const r=RET; RET=null; V.sel=null;
  if(r&&(r.tab!==V.tab||r.view!==V.view)){V.tab=r.tab; V.view=r.view; V.city=r.city; LCITY=r.city; V.obj=r.obj; V.vue=r.vue; save(); show();   /* ouverte depuis la liste ou Nos biens, vue sur la carte : retour là-bas */
   requestAnimationFrame(()=>{$("v3liste").scrollTop=r.ps; const pb=$("v2p-biens"); if(pb) pb.scrollTop=r.pb;}); return;}
  fiche();
  if(r&&V.tab==="explorer"){if(r.city!==V.city){V.city=r.city; LCITY=r.city; save(); reperes(r.city);} V.obj=r.obj; V.vue=r.vue;}
  if(onMap()){mapList(); scope(); drawMap(); if(r&&r.cam&&M&&MREADY) camAuto(Object.assign({duration:700},r.cam),"easeTo");} else paint(V.tab);
  if(r) requestAnimationFrame(()=>{const mr=$("v2mlist").querySelector(".v2mrows"); if(mr) mr.scrollTop=r.ls; $("v3liste").scrollTop=r.ps; const pb=$("v2p-biens"); if(pb) pb.scrollTop=r.pb;});}
 function openSel(s,keepTab){if(!V.sel) retSnap();if(GPOP){GPOP.remove(); GPOP=null;}if(V.tous&&s[0]==="v"){const o=feed().find(x=>key(x)===s); if(o&&o.ty!==H.type) setType(o.ty,true);} V.sel=s; NAVK=false; FLYP=!onMap()&&(s[0]==="v"||s[0]==="b")?s:null; fiche(); if(onMap()){mapList(); drawMap();} else {paint(V.tab); const on=$("v3liste").querySelector("[data-v2open].on"); if(on&&V.tab==="explorer") on.scrollIntoView({block:"nearest"});} $("v2fiche").scrollTop=0; if(!PH()) flyAd(s);}   /* téléphone : la fiche couvre la carte, qui ne bouge pas derrière (elle garde son cadrage pour le retour) */
 /* ---------- d'une annonce à l'autre, et lien vers une fiche ----------
    Précédente / suivante : dans l'ordre de la liste affichée (carte, Annonces ou Nos biens), sans fermer la fiche ; boutons de l'en-tête,
    glisser à gauche ou à droite sur le téléphone, flèches du clavier. Partager : feuille de partage du téléphone (sinon lien copié) ;
    le lien (…#f=<fiche>) ouvre la fiche dès que ses données sont là. */
 const grp=k=>/^[vb]\|/.test(k)?"vb":/^c\|/.test(k)?"c":"";   /* même famille : annonces et biens, ou villes */
 function navList(){const box=onMap()?$("v2mlist"):V.tab==="explorer"?$("v3liste"):$("v2p-"+V.tab), seen=new Set(), L=[]; if(!box) return L;
  box.querySelectorAll("[data-v2open]").forEach(e=>{const k=e.dataset.v2open; if(grp(k)&&grp(k)===grp(V.sel||"")&&!seen.has(k)){seen.add(k); L.push(k);}}); return L;}
 function navGo(dir){if(!V.sel) return; const L=navList(), i=L.indexOf(V.sel), k=i>=0?L[i+dir]:null; if(!k) return; NAVK=true; openSel(k,true);
  const fb=document.querySelector("#v2fiche .v2fb"); if(fb){fb.classList.add(dir>0?"v2swl":"v2swr"); setTimeout(()=>fb.classList.remove("v2swl","v2swr"),260);}}
 function shareSel(){if(!V.sel) return; const url=location.origin+location.pathname+"#f="+encodeURIComponent(V.sel), txt=(LASTF&&(LASTF.share||LASTF.title))||"Insula";
  if(navigator.share){navigator.share({title:"Insula",text:txt,url}).catch(()=>{}); return;}
  const ok=()=>toast("Lien copié : collez-le dans un message."); if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt+"\n"+url).then(ok,()=>toast(url)); else toast(url);}
 {let sx=null, sy=0, st=0;
  document.addEventListener("touchstart",e=>{const f=e.target.closest&&e.target.closest("#v2fiche"); sx=null; if(!f||!V.sel||!grp(V.sel)||e.touches.length!==1||e.target.closest("input,select,textarea,.v2tw,table,svg,.v2chips,.v2tabs2,.v2fh,[data-noswipe]")) return; sx=e.touches[0].clientX; sy=e.touches[0].clientY; st=Date.now();},{passive:true});
  document.addEventListener("touchend",e=>{if(sx==null) return; const t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; sx=null; if(Date.now()-st>700||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*0.5) return; navGo(dx<0?1:-1);},{passive:true});}
 document.addEventListener("keydown",e=>{if((e.key!=="ArrowLeft"&&e.key!=="ArrowRight")||!V.sel||LB||document.querySelector(".v2dlg")||e.altKey||e.metaKey||e.ctrlKey) return; const t=e.target;
  if(t&&t.closest&&(t.closest("input,select,textarea,[contenteditable],.maplibregl-canvas-container,.maplibregl-canvas")||!$("visitPanel").hidden||!$("fichePanel").hidden)) return; e.preventDefault(); navGo(e.key==="ArrowRight"?1:-1);});
 function openLink(){const g=/^#g=(.+)$/.exec(location.hash||""); if(g){let c=null; try{c=decodeURIComponent(g[1]);}catch(_){} try{history.replaceState(history.state,"",location.pathname+location.search);}catch(_){} if(c&&c.length>=12) setTimeout(()=>joinDlg(c),400); return;}
  const m=/^#f=(.+)$/.exec(location.hash||""); if(!m) return; let s=null; try{s=decodeURIComponent(m[1]);}catch(_){} if(!s||!/^[vbcq]\|/.test(s)) return;
  try{history.replaceState(history.state,"",location.pathname+location.search);}catch(_){}
  const t0=Date.now(), ok=()=>{if(s[0]==="v"||s[0]==="b") return !!bienOfSel(s); const [k,ck,code]=s.split("|"); return k==="c"?C.some(v=>v.k===ck):!!(IR[ck]&&IR[ck].list.some(v=>v.code===code));};
  const go=()=>{let r=false; try{r=ok();}catch(_){} if(r){openSel(s); return;}
   if(Date.now()-t0>60000){toast(s[0]==="v"?"Cette annonce n'est plus dans nos relevés : vendue ou retirée.":s[0]==="b"?"Ce bien est dans notre liste commune : entrez le code du groupe dans Réglages pour l'ouvrir.":"Fiche introuvable."); return;} setTimeout(go,500);};
  setTimeout(go,300);}
 addEventListener("hashchange",openLink);

 /* ---------- ajouter un bien à la main ----------
    Le formulaire de l'app (recherche d'adresse, quartier, contrôles, envoi dans la liste commune) est déplacé dans une fenêtre,
    puis remis à sa place à la fermeture. */
 let ADDHOME=null;
 function addDlg(){const f=$("biensForm"); if(!f||document.querySelector(".v2dlg")) return; if(!ADDHOME) ADDHOME=[f.parentNode,f.nextSibling];
  const d=document.createElement("div"); d.className="v2dlg"; d.innerHTML=`<div class="v2dlgb" role="dialog" aria-modal="true" aria-labelledby="v2aT"><div class="v2bar"><h2 id="v2aT" class="v2h1">Ajouter un bien</h2><span class="v2sp"></span><button type="button" class="v2btn sm" data-v2addx>Fermer</button></div><p class="v2sub">Une annonce repérée ailleurs : le calcul reprend nos réglages, le loyer et la vacance du quartier. Indiquez au moins le prix et la surface ; l'adresse permet de trouver le quartier.</p><div id="v2addslot"></div></div>`;
  document.body.appendChild(d); $("v2addslot").appendChild(f);
  const st=$("biensState"); if(st){st.textContent=""; const mo=new MutationObserver(()=>{if(/Bien ajouté/.test(st.textContent)){mo.disconnect(); setTimeout(()=>{addClose(); toast("Bien ajouté à nos biens."); V.tab="biens"; save(); show();},400);}}); mo.observe(st,{childList:true,characterData:true,subtree:true}); d._mo=mo;}
  const i=f.querySelector("input"); if(i&&!PH()) i.focus();}
 function addClose(){const d=document.querySelector(".v2dlg"), f=$("biensForm"); if(f&&ADDHOME&&f.closest(".v2dlg")) ADDHOME[0].insertBefore(f,ADDHOME[1]); if(d){if(d._mo) d._mo.disconnect(); d.remove();}}

 /* ---------- dialogue des critères (premier lancement) ---------- */
 function critDlg(first){if(document.querySelector(".v2dlg")) return; const d=document.createElement("div"); d.className="v2dlg"; const c=critV();
  const n=()=>!feed().length?"…":feed().filter(o=>o.x.cost<=+$("v2cB").value&&o.x.irr>=+$("v2cR").value&&(!$("v2cK").checked||bankOk(o.x.ratio))).length;
  d.innerHTML=`<form aria-labelledby="v2cT"><h2 id="v2cT" class="v2h1">${first?"Que cherchez-vous ?":"Nos critères"}</h2><p class="v2sub">Ces critères filtrent la carte, la liste et le graphique${regShared()?", pour "+nous():""}. Vous pourrez les changer à tout moment.</p><p class="v2sub v2couv" style="margin:0;color:var(--fg)">Annonces relevées chaque soir sur Bien'ici : ${couv()}. ${first?`<button type="button" class="v2lnk" data-v2guide>Comment lire l'app</button>`:""}</p>
   <div class="v2f"><label>Type de bien</label><span class="v2seg" role="group" aria-label="Type de bien">${Object.entries(TYPES).map(([k,T])=>`<button type="button" data-type="${k}" aria-pressed="${!V.tous&&H.type===k}">${T.lab}</button>`).join("")}<button type="button" data-v2tous aria-pressed="${!!V.tous}">Tous</button></span></div>
   <div class="v2f"><label for="v2cB">Budget tout compris : <b class="mono" id="v2cBv" style="color:var(--fg)"></b></label><input type="range" id="v2cB" min="40000" max="250000" step="5000" value="${c.budget}"><small class="v2sub" id="v2cW" hidden></small></div>
   <div class="v2f"><label for="v2cR">Rendement 15 ans minimum : <b class="mono" id="v2cRv" style="color:var(--fg)"></b></label><input type="range" id="v2cR" min="-3" max="8" step="0.5" value="${c.rmin}"></div>
   <label style="display:flex;gap:10px;align-items:center;min-height:40px"><input type="checkbox" id="v2cK"${c.bank?" checked":""} style="width:20px;height:20px;accent-color:var(--accent)">La banque doit suivre</label>
   <p style="margin:0;font-size:16px"><b class="mono" id="v2cN"></b> annonces correspondent aujourd'hui.</p>
   <div class="v2bar"><span class="v2sp"></span>${first?"":'<button type="button" class="v2btn" data-v2cx>Annuler</button>'}<button type="submit" class="v2btn pri">Voir le marché</button></div></form>`;
  document.body.appendChild(d); const up=()=>{$("v2cBv").textContent=keur(+$("v2cB").value); $("v2cRv").textContent=fr(+$("v2cR").value)+" %"; $("v2cN").textContent=n(); const P=PLAFR(), w=$("v2cW"); if(w){w.hidden=!(P&&+$("v2cB").value>P*1.15); w.textContent=`Les annonces ne sont relevées que jusqu'à ${keur(P)} de prix affiché : au-delà, seules les moyennes des villes et des quartiers comptent.`;}};
  ["v2cB","v2cR","v2cK"].forEach(i=>$(i).addEventListener("input",up)); up(); d._up=up;   /* les annonces arrivent souvent après l'ouverture : le nombre suit (refresh) */
  d.addEventListener("click",e=>{if(e.target.closest("[data-type],[data-v2tous]")) setTimeout(()=>{FEED=null; d.querySelectorAll("[data-type]").forEach(b=>b.setAttribute("aria-pressed",String(!V.tous&&b.dataset.type===H.type))); d.querySelectorAll("[data-v2tous]").forEach(b=>b.setAttribute("aria-pressed",String(!!V.tous))); up();},0); if(e.target.closest("[data-v2cx]")) d.remove();});
  d.querySelector("form").addEventListener("submit",e=>{e.preventDefault(); NOSCRIT={budget:+$("v2cB").value,rmin:+$("v2cR").value,bank:$("v2cK").checked}; saveCrit(); V.vue="crit"; save(); d.remove(); refresh();});
  $("v2cB").focus();}

 /* ---------- affichage ---------- */
 function paint(k){if(k==="biens") pBiens(); else if(k==="projet") pProjet(); else if(k==="reglages") pReglages();
  else {const mw=$("v2map").parentNode, li=$("v3liste"); mw.hidden=!onMap(); li.hidden=onMap(); if(onMap()){mapList(); mapLegend(); drawMap();} else pListe();}}
 function show(){TABS.forEach(([k])=>{$("v2p-"+k).hidden=k!==V.tab;}); const fp=onMap()&&flyPending(); top(); paint(V.tab); fiche(); vuSnap();
  if(onMap()) mapLib(()=>{mapInit(); requestAnimationFrame(()=>{if(!M) return; M.resize(); if(fp&&MREADY&&FLYP===V.sel){padSync(); flyAd(FLYP,true); FLYP=null;}});});}
 /* une relecture de la liste commune (toutes les 20 s) ne repeint pas la page pendant qu'on tape dans un champ : elle attend qu'on en sorte */
 let RQ=0, RWAIT=false; const typing=()=>{const a=document.activeElement; return !!(a&&app.contains(a)&&a.matches("input:not([type=range]):not([type=checkbox]),select,textarea"));};
 function refresh(){cancelAnimationFrame(RQ); RQ=requestAnimationFrame(()=>{if(typing()){RWAIT=true; top(); return;} RWAIT=false; top(); paint(V.tab); fiche(); vuSnap(); const cd=document.querySelector(".v2dlg"); if(cd&&cd._up) try{cd._up();}catch(_){}});}
 app.addEventListener("focusout",()=>{if(RWAIT) setTimeout(()=>{if(!typing()) refresh();},0);});

 /* ---------- bouton ou geste « retour » (téléphone, appli installée, navigateur) ----------
    Chaque couche ouverte — un onglet autre que la carte, une fiche, une fenêtre, la visionneuse — ajoute une entrée à l'historique
    du navigateur ; « retour » referme la plus récente au lieu de quitter l'app. Fermée par l'app (×, Retour, Échap, un autre choix),
    la couche retire son entrée (BKSKIP : le retour qu'on provoque alors ne referme rien). Entrée devenue inutile au milieu : « x »,
    sautée au retour suivant. */
 const BK=[]; let BKSKIP=0, BKQ=0;
 const BKON={tab:()=>V.tab!=="explorer"||V.view!==home(),sel:()=>!!V.sel,dlg:()=>!!document.querySelector(".v2dlg"),lb:()=>!!document.querySelector(".v2lb")};
 function bkSync(){for(const k of ["tab","sel","dlg","lb"]){const on=BKON[k](), i=BK.lastIndexOf(k);
   if(on&&i<0){BK.push(k); try{history.pushState({v2bk:BK.length},"");}catch(_){}}
   else if(!on&&i>=0){if(i===BK.length-1){BK.pop(); BKSKIP++; try{history.back();}catch(_){BKSKIP--;}} else BK[i]="x";}}}
 const bkLater=()=>{cancelAnimationFrame(BKQ); BKQ=requestAnimationFrame(bkSync);};
 function bkClose(k){
  if(k==="lb") lbClose();
  else if(k==="dlg"){const d=document.querySelector(".v2dlg"); if(d){if(d.querySelector("#biensForm")) addClose(); else d.remove();}}
  else if(k==="sel") closeSel();
  else if(k==="tab"){V.tab="explorer"; V.view=home(); save(); show();}}
 addEventListener("popstate",()=>{if(BKSKIP){BKSKIP--; return;} const k=BK.pop(); if(!k) return; if(k==="x"){try{history.back();}catch(_){} return;} bkClose(k);});
 new MutationObserver(bkLater).observe(document.body,{childList:true});
 {const f0=fiche, s0=show; fiche=function(){const r=f0.apply(this,arguments); bkLater(); const pc=$("v2p-explorer"); if(pc) pc.classList.toggle("v2fsh",PH()&&!!V.sel&&onMap()); app.classList.toggle("v3fmap",!!V.sel&&onMap()); requestAnimationFrame(()=>padSync()); return r;}; show=function(){const r=s0.apply(this,arguments); bkLater(); return r;};}

 /* ---------- au doigt (téléphone) : la liste de la carte se tire de n'importe où ----------
    Le premier mouvement décide : de côté, on laisse faire (filtres, tableaux, annonce suivante) ; vers le haut ou le bas, on tire le
    panneau de la carte si c'est utile — à mi-hauteur : toujours ; agrandi : vers le bas, une fois remonté tout en haut de son
    contenu — sinon le contenu défile. La fiche, en pleine page, défile simplement. Le navigateur ne recharge plus la page en tirant vers le bas. */
 {let T=null;
  const scrollOf=(t,box)=>{for(let e=t; e&&e!==box.parentNode; e=e.parentNode){if(e.scrollHeight>e.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)) return e;} return null;};
  document.addEventListener("touchstart",e=>{T=null; if(!PH()||e.touches.length!==1||LB||document.querySelector(".v2dlg")) return; const t=e.target, x=e.touches[0];
   if(t.closest("input,select,textarea,.maplibregl-canvas-container")) return;
   const L=t.closest("#v2mlist"); if(L) T={k:"l",el:L,x0:x.clientX,y0:x.clientY,h0:L.offsetHeight,sc:scrollOf(t,L)};},{passive:true});
  document.addEventListener("touchmove",e=>{if(!T) return; const x=e.touches[0], dx=x.clientX-T.x0, dy=x.clientY-T.y0;
   if(T.on==null){if(Math.abs(dx)<8&&Math.abs(dy)<8) return; if(Math.abs(dx)>Math.abs(dy)){T=null; return;}
    const top=!T.sc||T.sc.scrollTop<=0;
    T.on=dy<0?!V.big:top; if(!T.on){T=null; return;}}
   e.preventDefault(); T.dy=dy;
   const H=$("v2map").offsetHeight; T.el.style.transition="none"; T.el.style.minHeight="0"; T.el.style.height=Math.max(56,Math.min(H*.9,T.h0-dy))+"px";},{passive:false});
  const end=()=>{const S=T; T=null; if(!S||!S.on) return; const H=$("v2map").offsetHeight, h=S.el.offsetHeight; S.el.style.transition=""; S.el.style.minHeight=""; S.el.style.height=""; sheetSet(h>H*.65,h<H*.2);};
  /* toucher la poignée de la liste (sans tirer) : agrandie ou à mi-hauteur */
  let tch=0; document.addEventListener("touchstart",()=>{tch=Date.now();},{passive:true,capture:true});
  document.addEventListener("click",e=>{if(Date.now()-tch>800||!PH()||!e.target.closest||!e.target.closest("#v2mlist [data-v2grip]")) return; if(V.min) sheetSet(false,false); else sheetSet(!V.big,false);});
  document.addEventListener("touchend",end,{passive:true}); document.addEventListener("touchcancel",()=>{if(T&&T.el){T.el.style.transform=""; T.el.style.minHeight=""; T.el.style.height="";} T=null;},{passive:true});}
 window.V2CITY=()=>V.city||null;
 document.addEventListener("v2fiche-maj",()=>{if(!V.sel) return; const el=$("v2fiche"), y=el.scrollTop; fiche(); el.scrollTop=y;});
/* ville affichée : ses fiches complètes sont lues en avance (25-annonces-cloud.js) */

 /* ---------- événements ---------- */
 document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-v2tab],[data-v3nav],[data-v2scn],[data-v2vue],[data-v2sort],[data-v2more],[data-v2star],[data-v2vote],[data-v2ft],[data-v3go],[data-v3carte],[data-v2close],[data-v2crit],[data-v2min],[data-v2nom],[data-v2share],[data-v2city],[data-v2open],[data-v2cfiche],[data-v2photos],[data-v2gonew],[data-v2reset],[data-v2offkeep],[data-v2csort],[data-v2add],[data-v2addx],[data-v2cmpx],[data-v2nas],[data-v2tous],[data-v2theme],[data-v2nav],[data-v2lien],[data-v2grp],[data-v2inv],[data-v2guide],[data-v2ret],[data-v2tipx],[data-v3view],[data-v3obj],[data-v3bst],[data-v3showcode],[data-v3onmap],[data-type]"); if(!t||!app.contains(t)&&!t.closest(".v2dlg")) return; const d=t.dataset;
  if(d.v3nav){V.tab="explorer"; V.sel=null; RET=null; if(d.v3nav==="villes"){V.city=null; LCITY=null; V.obj="villes";} else V.obj="annonces"; V.n=60; save(); show(); return;}
  if(d.v2tab!=null){e.preventDefault(); if(d.v2tab==="reglages"&&V.tab!=="reglages") V.prev=V.tab; V.tab=TABS.some(x=>x[0]===d.v2tab)?d.v2tab:"explorer"; save(); show(); return;}
  if(d.v3view){V.view=d.v3view; V.n=60; RET=null;   /* vue choisie à la main : fermer la fiche la garde */
   /* vers la carte avec la fiche d'une ville ou d'un quartier ouverte (liste des villes de l'Ouest) : la carte s'ouvre sur cette ville */
   if(d.v3view==="carte"&&V.sel&&/^[cq]\|/.test(V.sel)){const ck=V.sel.split("|")[1]; if(ck&&V.city!==ck){V.city=ck; LCITY=undefined;}}
   save(); show(); return;}
  if(d.v3obj){V.obj=d.v3obj; V.n=60; save(); show(); return;}
  if(d.v3bst){V.bst=d.v3bst; save(); refresh(); return;}
  if(d.v3showcode!=null){const i=$("v2code"); if(!i) return; const sh=i.type==="password"; i.type=sh?"text":"password"; t.setAttribute("aria-pressed",String(sh)); t.textContent=sh?"Masquer":"Afficher"; return;}
  if(d.type){if(V.tous){V.tous=false; save(); FEED=null;} return;}   /* Studio, T2, T3 : le type est changé par 49-type-ui.js */
  if(d.v2gonew){V.tab="explorer"; V.obj="annonces"; V.vue=d.v2gonew; V.n=60; save(); show(); return;}
  if(d.v2scn){setScn(d.v2scn); return;}
  if(d.v2vue){V.vue=d.v2vue; V.n=60; save(); refresh(); if(onMap()) drawMap(); return;}
  if(d.v2sort){V.sort=[d.v2sort,V.sort[0]===d.v2sort?-V.sort[1]:-1]; save(); refresh(); return;}
  if(d.v2csort){const cs=V.csort||["irr",-1]; V.csort=[d.v2csort,cs[0]===d.v2csort?-cs[1]:-1]; save(); refresh(); return;}
  if(d.v2more!=null){V.n+=60; refresh(); return;}
  if(d.v2star){e.stopPropagation(); const [ck,...r]=d.v2star.split("|"); Promise.resolve(mStar(ck,r.join("|"))).then(()=>setTimeout(refresh,300)); return;}
  if(d.v2vote){e.stopPropagation(); const [id,c]=d.v2vote.split("|"), b=BIENS.find(x=>x.id===id), me=myName(); if(!b||!me) return; const v=Object.assign({},b.votes||{}); if(v[me]===c) delete v[me]; else v[me]=c; updBien(id,{votes:v}); return;}
  if(d.v2ft||d.v3go){qGo(d.v3go||FTQ[d.v2ft]||d.v2ft,d.v2focus); return;}
  if(d.v3carte){V.view="carte"; goCity(d.v3carte); return;}
  if(d.v3onmap!=null){showOnMap(); return;}
  if(d.v2nav){navGo(+d.v2nav); return;}
  if(d.v2grp!=null){const n=($("v2nom2")&&$("v2nom2").value||myName()||"").trim(); if(!n){toast("Indiquez d'abord votre prénom."); if($("v2nom2")) $("v2nom2").focus(); return;} if(confirm("Créer un groupe pour vous : un code est choisi au hasard, puis vous invitez les autres par un lien. Continuer ?")) setGroup(genCode(),n); return;}
  if(d.v2inv!=null){inviteLink(); return;}
  if(d.v2guide!=null){const dl=t.closest(".v2dlg"); if(dl) dl.remove(); guideDlg(); return;}
  if(d.v2ret!=null){retourDlg(); return;}
  if(d.v2tipx!=null){V.guide=1; save(); try{localStorage.setItem("guide-vu","1");}catch(_){} if(onMap()) mapList(); else refresh(); return;}
  if(d.v2lien!=null){shareSel(); return;}
  if(d.v2close!=null){closeSel(); return;}
  if(d.v2crit!=null){critDlg(false); return;}
  if(d.v2theme!=null){setTheme(d.v2theme||(DARK()?"light":"dark")); return;}   /* clair, sombre, ou comme l'appareil (Réglages) */
  if(d.v2add!=null){addDlg(); return;}
  if(d.v2addx!=null){addClose(); return;}
  if(d.v2cmpx!=null){CMPS.clear(); refresh(); return;}
  if(d.v2tous!=null){if(!V.tous){V.tous=true; save(); FEED=null; toast("Calcul des annonces des trois types…"); const dl=t.closest(".v2dlg"); if(dl) dl.querySelectorAll("[data-type],[data-v2tous]").forEach(b=>b.setAttribute("aria-pressed",String(b.hasAttribute("data-v2tous")))); refresh(); if(onMap()) drawMap();} return;}
  if(d.v2nas){const k=+d.v2nas, A=H.assoc.slice(0,k); while(A.length<k) A.push(assoc0(k)); A.forEach(a=>{a.part=100/k;}); H.assoc=A; assocNorm(); saveFin(); CALCC.clear(); VC.clear(); render(); return;}
  if(d.v2reset!=null){if(confirm(regShared()?`Revenir aux valeurs par défaut pour ${nous()} ? Vos critères et vos biens ne changent pas.`:"Revenir aux valeurs par défaut ? Vos critères et vos biens ne changent pas.")) regReset(); return;}
  if(d.v2offkeep){const [k,ck,...r]=d.v2offkeep.split("|"), suf=r.join("|"), P=(ADS[ck]&&ADS[ck].ventes||[]).find(v=>v[3]===suf); if(!P) return; const pr=Math.round(P[2]*(OFFT[d.v2offkeep]??100)/100/500)*500;
   Promise.resolve(mStar(ck,suf)).then(()=>setTimeout(()=>{const b=bienOf(venteUrl(suf)); if(b){delete OFFT[d.v2offkeep]; updBien(b.id,{visite:Object.assign(visCopy(b),{offre:pr})});}},600)); return;}
  if(d.v2min!=null){V.min=!V.min; save(); mapList(); return;}
  if(d.v2cfiche){openSel(`c|${d.v2cfiche}`); return;}
  if(d.v2photos!=null){const [c,...r]=d.v2photos.split("|"), im=t.querySelector("img"); lbOpen(c,r.join("|"),im&&im.src); return;}   /* photos en grand */   /* fiche de la ville, depuis l'en-tête de la liste */
  if(d.v2nom!=null){const n=($("v2nom").value||"").trim(); if(n){try{localStorage.setItem("biens-nom",n);}catch(_){} refresh();} return;}
  if(d.v2share!=null){const n=($("v2nom2").value||"").trim(), c=($("v2code").value||"").trim(), chg=c!==sbCode(); try{localStorage.setItem("biens-nom",n); localStorage.setItem("biens-code",c);}catch(_){} if(chg) location.reload(); else {toast("Enregistré."); refresh();} return;}
  if(d.v2city!=null&&!e.target.closest("[data-v2open]")){goCity(d.v2city); return;}
  if(d.v2open){if(e.target.closest("button,a,input,select,label,[data-stmenu]")&&!t.matches("button")) return; openSel(d.v2open); return;}});
 document.addEventListener("keydown",e=>{const t=e.target; if((e.key==="Enter"||e.key===" ")&&t.matches&&t.matches("[data-v2open],[data-v2city],[data-v2gonew],.v2nrow")&&!t.matches("button")){e.preventDefault(); t.click();}
  if(e.key==="Escape"){const dl=document.querySelector(".v2dlg"); if(dl&&dl.querySelector("[data-v2addx]")){addClose(); return;} if(dl&&dl.querySelector("[data-v2cx]")){dl.remove(); return;}}
  if(e.key==="Escape"&&V.sel&&!document.querySelector(".v2dlg")&&$("visitPanel").hidden&&$("fichePanel").hidden) closeSel();});
 document.addEventListener("input",e=>{const t=e.target, d=t.dataset; if(!d) return;
  /* curseur d'offre : seuls les chiffres autour changent (le curseur reste sous le doigt) */
  if(d.v2off){OFFT[d.v2off]=+t.value; const R=V.sel&&bienOfSel(V.sel); if(!R) return; const b=R.b, tmp=document.createElement("div");
   tmp.innerHTML=offre(b,R.kind==="b"?"b"+b.id:V.sel,R.kind==="b"?b:R.ex); const nw=tmp.querySelectorAll(".v2offx"), old=$("v2fiche").querySelectorAll(".v2offx");
   if(nw.length===old.length) old.forEach((o,i)=>{o.innerHTML=nw[i].innerHTML;});}});
 document.addEventListener("change",e=>{const t=e.target, d=t.dataset; if(!d) return;
  if(t.matches("[data-v3type]")){const k=t.value; if(k==="tous"){if(!V.tous){V.tous=true; save(); FEED=null; toast("Calcul des annonces des trois types…"); refresh(); if(onMap()) drawMap();}} else {if(V.tous){V.tous=false; save(); FEED=null;} setType(k);} return;}
  if(t.matches("[data-v3city]")){goCity(t.value||null); return;}
  if(t.matches("[data-v3csortm]")){const [k,dd]=t.value.split("|"); if(dd){V.csort=[k,+dd]; save(); refresh();} return;}
  if(t.matches("[data-v2sortm]")){const [k,dd]=t.value.split("|"); if(dd){V.sort=[k,+dd]; save(); refresh();} return;}
  if(t.matches("[data-v2qm]")){V.qm=QM[t.value]?t.value:"irr"; save(); t.blur(); drawMap(); return;}   /* couleur des quartiers sur la carte */
  if(d.v2h){const v=+t.value; if(isFinite(v)){H[d.v2h]=v; if(TYK.includes(d.v2h)) saveTyv(d.v2h); else saveHyp(); if(typeof CALCC!=="undefined") CALCC.clear(); if(typeof VC!=="undefined") VC.clear(); render();}}
  else if(d.v2hb){H[d.v2hb]=t.checked?1:0; saveHyp(); if(typeof CALCC!=="undefined") CALCC.clear(); if(typeof VC!=="undefined") VC.clear(); render();}
  else if(d.v2as){const [i,k]=d.v2as.split("|"), a=H.assoc[+i]; if(!a) return; a[k]=k==="nom"?t.value.trim():+t.value; assocNorm(); saveFin(); CALCC.clear(); VC.clear(); render();}
  else if(d.v2fin){H[d.v2fin]=d.v2fin==="regime"?t.value:+t.value; if(typeof saveFin==="function") saveFin(); if(typeof CALCC!=="undefined") CALCC.clear(); if(typeof VC!=="undefined") VC.clear(); render();}
  else if(d.v2cmp){if(t.checked){if(CMPS.size>=4){t.checked=false; toast("Quatre biens au plus."); return;} CMPS.add(d.v2cmp);} else CMPS.delete(d.v2cmp); refresh();}
  else if(d.v2offb){const b=BIENS.find(x=>x.id===d.v2offb); if(!b) return; const pr=Math.round(+b.prix*(+t.value)/100/500)*500; delete OFFT[d.v2off]; updBien(b.id,{visite:Object.assign(visCopy(b),{offre:pr})});}});
 /* l'app recalcule (type, scénario, hypothèses, liste partagée, annonces reçues) : la v2 suit */
 const _render=render; render=function(){_render.apply(this,arguments); FEED=null; refresh(); if(onMap()) drawMap(); document.querySelectorAll(".v2dlg .v2couvt").forEach(e=>{e.outerHTML=couv();});};
 document.addEventListener("biens",()=>{FEED=null; refresh();});   /* la liste commune a changé (11-nos-biens.js) */
 document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-v3ecart],[data-v3remet]"); if(!t) return; e.preventDefault();
  if(t.dataset.v3ecart){const [ck,...r]=t.dataset.v3ecart.split("|"); ecDlg(ck,r.join("|")); return;}
  ecSet(t.dataset.v3remet,null).then(ok=>{if(ok) toast("Annonce remise dans les listes.");});});
 /* liens des fiches : une annonce s'ouvre dans la fiche, une location sur Bien'ici, « toutes les sources » dans Réglages */
 document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("#v2fiche [data-ad], #v2fiche [data-opensrc]"); if(!a) return; const inner=e.target.closest("button,a,input,select"); if(inner&&inner!==a) return; e.preventDefault();
  if(a.dataset.opensrc!=null){V.tab="reglages"; V.popen.meth=true; V.sel=null; save(); show(); const s=$("sources"); if(s){s.open=true; s.scrollIntoView({block:"start"});} return;}
  const [k,ck,...r]=a.dataset.ad.split("|"), id=r.join("|"); if(k==="v") openSel(`v|${ck}|${id}`); else if(k==="l") window.open(ADURL+id,"_blank","noopener");});
 addEventListener("resize",()=>{if(M) M.resize();});
 document.addEventListener("toggle",e=>{const d=e.target; if(d.matches&&d.matches("details[data-v3pc]")){V.popen[d.dataset.v3pc]=d.open; save();}
  if(d.matches&&d.matches("#v2fiche details.v3q")){const fe=$("v2fiche");
   if(d.open){FQO.o.add(d.dataset.v3q); if(!window.__qtous) fe.querySelectorAll("details.v3q[open]").forEach(o=>{if(o!==d){o.open=false; FQO.o.delete(o.dataset.v3q);}});
    if(QUSER===d){QUSER=null; qTop(d);}}
   else {FQO.o.delete(d.dataset.v3q); if(QUSER===d){QUSER=null; qTop(d,true);}}}},true);
 /* la question touchée (titre, « Question suivante », « Refermer ») : seule elle fait défiler la fiche, pas celles qu'on ferme autour */
 let QUSER=null;
 function qTop(d,seul){const fe=$("v2fiche"), hh=(fe.querySelector(".v2fh")||{}).offsetHeight||0, y=Math.max(0,d.offsetTop-hh-8);
  if(!seul||fe.scrollTop>y) fe.scrollTo({top:y,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
 document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#v2fiche details.v3q>summary,[data-v3qnext],[data-v3qclose]"); if(!t) return;
  const fe=$("v2fiche"); if(t.matches("summary")){QUSER=t.parentNode; return;}
  e.preventDefault(); const k=t.dataset.v3qnext||t.dataset.v3qclose, q=fe&&fe.querySelector(`details.v3q[data-v3q="${k}"]`); if(!q) return;
  QUSER=q; q.open=!!t.dataset.v3qnext; if(t.dataset.v3qnext){const su=q.querySelector("summary"); if(su) su.focus({preventScroll:true});}});
 /* passage ordinateur ↔ téléphone (fenêtre redimensionnée, téléphone tourné) : la barre du périmètre change de forme */
 {let ph0=PH(); addEventListener("resize",()=>{if(PH()!==ph0){ph0=PH(); refresh();}});}

 /* ---------- départ ---------- */
 show(); openLink();
 {const bt=document.getElementById("v3boot"); if(bt){bt.classList.add("v3bootx"); setTimeout(()=>bt.remove(),300);}}
 const loadAds=()=>{const w=typeof ADSRAW==="object"&&ADSRAW.prive&&typeof ADSCLOUD!=="undefined"&&!ADSCLOUD; let el=$("v3load");
  if(w&&!el){el=document.createElement("div"); el.id="v3load"; el.setAttribute("role","status"); el.innerHTML='<span class="v3spin" aria-hidden="true"></span>Chargement des annonces…'; app.appendChild(el);}
  else if(!w&&el) el.remove();};
 loadAds(); setTimeout(()=>{const el=$("v3load"); if(el) el.remove();},30000);
 {const r0=render; render=function(){r0.apply(this,arguments); loadAds();};}
 let CRITASK=false; const askCrit=()=>{if(CRITASK) return; CRITASK=true; if(!NOSCRIT) critDlg(true);};
 if(REGREADY) setTimeout(askCrit,300); else {document.addEventListener("reglages",()=>setTimeout(askCrit,300),{once:true}); setTimeout(askCrit,6000);}
})();
