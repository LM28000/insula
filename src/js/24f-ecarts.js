/* ---------- annonces écartées à la main (21 décembre 2026) ----------
   Une annonce mal estimée par l'outil (résidence gérée pas encore repérée, loyer réel bien plus bas, souvent payé au trimestre)
   s'écarte depuis sa fiche, avec une raison :
     « serv »  résidence gérée : hors calcul, comme si l'outil l'avait repérée (horsCalcul, 24-fiches-annonces.js) ;
     « loyer » le vrai loyer est connu : l'annonce reste, calculée avec ce loyer (l, charges comprises et par mois, comme les loyers saisis ; venteBien, 20-ventes.js) ;
     « autre » pas pour nous : hors des listes et des classements.
   Toutes les annonces écartées tiennent dans une seule ligne spéciale de la liste commune (data.kind = "ecarts", comme les réglages
   communs) : la liste est limitée à 500 lignes, et deux personnes qui écartent en même temps sont fusionnées par merge3, une clé par
   annonce. Sans groupe, c'est la liste locale du navigateur. La ligne porte short:false : les versions d'avant (app 1.2.1) la prennent
   pour un bien qu'on ne suit plus et ne l'affichent pas. */
let ECARTS={}, ECROW=null, ECNEW=false;
const ECR={serv:"résidence gérée",loyer:"vrai loyer connu",autre:"pas pour nous"};
const ecOf=suf=>suf&&ECARTS[suf]||null;
/* le loyer mensuel charges comprises saisi, pour le calcul (0 sinon) */
const ecLoyer=suf=>{const e=ecOf(suf); return e&&e.r==="loyer"&&e.l>0?e.l:0;};
function ecClean(it){const o={}; if(!it||typeof it!=="object"||Array.isArray(it)) return o;
 Object.entries(it).slice(0,3000).forEach(([k,v])=>{if(!v||typeof v!=="object"||!ECR[v.r]||typeof k!=="string"||!k||k.length>200) return;
  const e={r:v.r,v:String(v.v||"").slice(0,40),par:String(v.par||"").slice(0,40),le:String(v.le||"").slice(0,10)};
  if(v.r==="loyer"){const l=Math.round(+v.l); if(!(l>0&&l<20000)) return; e.l=l;}
  o[k]=e;});
 return o;}
/* appelé par la liste commune (11-nos-biens.js) à chaque lecture, après regTake : retire la ligne des annonces écartées et l'applique */
function ecTake(docs){const out=[], R=[];
 docs.forEach(d=>{let x=null; try{x=d.data();}catch(_){} if(x&&x.kind==="ecarts") R.push({id:d.id,data:x}); else out.push(d);});
 R.sort((a,b)=>String(a.data.cree||"").localeCompare(String(b.data.cree||"")));
 /* deux lignes créées en même temps : tout est regroupé dans la plus ancienne, les autres sont retirées */
 if(R.length>1&&DB){const all=Object.assign({},...R.slice(1).map(r=>r.data.items||{}),R[0].data.items||{});
  R[0].data=Object.assign({},R[0].data,{items:all}); (async()=>{try{await DB.collection("biens").doc(R[0].id).update({items:all}); for(const r of R.slice(1)) await DB.collection("biens").doc(r.id).delete();}catch(_){}})();}
 ECROW=R[0]||null; if(ECROW) ECNEW=false;
 const it=ecClean(ECROW?ECROW.data.items:{}); if(canon(it)!==canon(ECARTS)){ECARTS=it; ecReset();}
 return out;}
function ecReset(){[typeof CALCC!=="undefined"&&CALCC,typeof VC!=="undefined"&&VC,typeof RBL!=="undefined"&&RBL].forEach(m=>m&&m.clear&&m.clear());
 if(typeof QBOXK!=="undefined") QBOXK=null; if(typeof ANOM!=="undefined") ANOM=null;}
/* écarter (val = {r, l, v}) ou remettre (val = null) une annonce */
async function ecSet(suf,val){if(!suf) return false; if(!DB){toast("La liste commune n'est pas encore prête : réessayez dans un instant."); return false;}
 const it=Object.assign({},ECARTS);
 if(val) it[suf]=Object.assign({},val,{par:myName()||"",le:jourIso()}); else delete it[suf];
 const clean=ecClean(it); ECARTS=clean; ecReset(); document.dispatchEvent(new Event("biens"));
 try{if(ECROW){ECROW.data=Object.assign({},ECROW.data,{items:clean}); await DB.collection("biens").doc(ECROW.id).update({items:clean});}
  else if(!ECNEW){ECNEW=true; await DB.collection("biens").add({kind:"ecarts",items:clean,cree:new Date().toISOString(),short:false,statut:"écarté",titre:"annonces écartées",ts:0});}
  else setTimeout(()=>ecSet(suf,val),1500);   /* la ligne est en train d'être créée : on repasse quand elle est lue */
  return true;}
 catch(err){toast("Enregistrement refusé ("+(err&&err.code||"erreur")+")."); return false;}}
/* une ligne pour la fiche : qui a écarté, quand, pourquoi */
function ecTxt(e){if(!e) return ""; const qui=e.par?` par ${esc(e.par)}`:"", quand=e.le?` le ${esc(dateTxt(e.le))}`:"";
 return e.r==="loyer"?`Vrai loyer saisi${qui}${quand} : <b class="mono">${eur(e.l)}</b> par mois charges comprises, à la place de l'estimation.`
  :e.r==="serv"?`Écartée${qui}${quand} : résidence gérée. Le calcul de l'outil ne s'y applique pas.`
  :`Écartée${qui}${quand} : pas pour nous. Elle n'apparaît plus dans les listes.`;}
