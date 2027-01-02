// Generated from exact original formulas; requires explicit user-provided parameters.
export function accountingKernel(input={}){
 const DB=structuredClone({caisse:[],banque:[],fixes:[],salaires:[],semainesPerso:{},...input.state});
 const PARAMS=structuredClone(input.params||{});
 const DB_FACTURES=structuredClone(input.invoices||[]);
 const emmaMicroFrame=input.mode==="micro";
 const window=Object.freeze({emmaMicroSasDeposits:structuredClone(input.sasDeposits||[])});
function fa(n){ if(n==null||isNaN(n))return'—'; return Math.abs(n).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'; }

function fm(n,sign=false){ if(n==null||isNaN(n))return'—'; const a=fa(n); if(sign&&n>0)return'+'+a; return(n<0?'-':'')+a; }

function dm(d){ return d.slice(0,7); }

function inM(d,m){ return d.slice(0,7)===m; }

function prevMois(m){ const[y,mo]=m.split('-').map(Number); let pm=mo-1,py=y; if(pm<1){pm=12;py--;} return`${py}-${String(pm).padStart(2,'0')}`; }

function nextMoisStr(m){ const[y,mo]=m.split('-').map(Number); let nm=mo+1,ny=y; if(nm>12){nm=1;ny++;} return`${ny}-${String(nm).padStart(2,'0')}`; }

function semainesDuMois(y, m) {

    const cle = `${y}-${String(m).padStart(2,'0')}`;

    // Si des semaines personnalisées existent pour ce mois
    if(
    DB.semainesPerso?.[cle] &&
    DB.semainesPerso[cle].length
){
    return DB.semainesPerso[cle];
}

    // Sinon : fonctionnement automatique actuel
    const lastDay = new Date(y, m, 0).getDate();
    const weeks = [];

    for(let day = 1; day <= lastDay;) {

        const date = new Date(y, m-1, day);
        const dow = date.getDay();
        const daysToSun = dow===0 ? 0 : 7-dow;
        const endDay = Math.min(day+daysToSun, lastDay);

        weeks.push({
            s: day,
            e: endDay
        });

        day = endDay + 1;
    }

    return weeks;
}

function inSem(date, y, m, s, e){
  const d=new Date(date+'T12:00:00');
  if(d.getFullYear()!==y||d.getMonth()+1!==m)return false;
  const day=d.getDate(); return day>=s&&day<=e;
}

function caNet(rows){
  let ca=0;
  for(const t of rows){
    if(t.montant<=0||(emmaMicroFrame&&t.reglement==='SAS')) continue;
    if(t.typeCaisse==='produit'||t.horsRedevance===true){ca+=t.montant;continue;}
    if(t.praticien==='MARIE'||t.praticien==='GIULIA'){
      const esp=t.reglement==='ESP'?t.montant:0;
      const planChqVir=['PLANITY','CHQ','VIR'].includes(t.reglement)?t.montant:0;
      const partSoc=t.montant*PARAMS.tauxSoc;
      const espDueSoc=Math.max(0,partSoc-planChqVir);
      ca+=t.montant-Math.max(0,esp-espDueSoc);
    } else { ca+=t.montant; }
  }
  return ca;
}

function redevanceAcomptesSas(inPeriod){
  return emmaMicroFrame ? (window.emmaMicroSasDeposits||[])
    .filter(row=>inPeriod(row.date)).reduce((sum,row)=>sum+row.amount,0)*PARAMS.redev/100 : 0;
}

function redevDeposee(rows){
  const soumises=rows.filter(t=>t.typeCaisse!=='produit'&&t.horsRedevance!==true);
  const chq=soumises.filter(t=>t.reglement==='CHQ'&&t.montant>0).reduce((s,t)=>s+t.montant,0);
  const vir=soumises.filter(t=>t.reglement==='VIR'&&t.montant>0).reduce((s,t)=>s+t.montant,0);
  const planity=soumises.filter(t=>t.reglement==='PLANITY'&&t.montant>0).reduce((s,t)=>s+t.montant,0);
  const espDeposees=soumises.filter(t=>t.reglement==='ESP'&&t.montant>0&&t.depose===true).reduce((s,t)=>s+t.montant,0);
  const net=chq+vir+planity+espDeposees;
  return net*PARAMS.redev;
}

function redevDue(rows){
  let total=0;
  const soumises=rows.filter(t=>t.typeCaisse!=='produit'&&t.horsRedevance!==true);
  const emmaRows=soumises.filter(t=>t.montant>0&&(!t.praticien||t.praticien===''));
  total+=emmaRows.reduce((s,t)=>s+t.montant,0)*PARAMS.redev;

  for(const prat of ['MARIE','GIULIA']){
    const pratRows=soumises.filter(t=>t.montant>0&&t.praticien===prat);
    if(!pratRows.length) continue;
    const ca=pratRows.reduce((s,t)=>s+t.montant,0);
    const chqvirplan=pratRows.filter(t=>['CHQ','VIR','PLANITY'].includes(t.reglement)).reduce((s,t)=>s+t.montant,0);
    const netSociete=Math.max(chqvirplan,ca*PARAMS.tauxSoc);
    total+=netSociete*PARAMS.redev;
  }
  return total;
}

function tvaCollectee(mois){
  return DB.banque
    .filter(b=>inM(b.date,mois)&&['CA','VIR'].includes(b.categorie)&&b.montant!==0)
    .reduce((s,b)=>s+(b.montant/(1+PARAMS.tva)*PARAMS.tva),0);
}

function tvaDed(mois){
  if(emmaMicroFrame) return 0;
  const viaFactures=DB_FACTURES.filter(f=>{
    const b=DB.banque.find(x=>x.id===f.operationBanqueId);
    return b&&inM(b.date,mois);
  }).reduce((s,f)=>s+f.tva,0);

  const viaManuelle=DB.banque
    .filter(b=>inM(b.date,mois)&&['ACHATS','CH. Fixe','CH. Variable'].includes(b.categorie)&&(b.tva||0)<0&&!DB_FACTURES.some(f=>f.operationBanqueId===b.id))
    .reduce((s,b)=>s+Math.abs(b.tva||0),0);

  return viaFactures+viaManuelle;
}

function tvaNette(mois){ return tvaCollectee(mois)-tvaDed(mois); }

function normalizeNom(nom){
  return nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
}

function calculerTvaBanque(montant,categorie){
  const valeur=Number(montant)||0;
  if(!['CA','VIR'].includes(categorie)||valeur===0) return 0;
  return Math.round((valeur/(1+PARAMS.tva)*PARAMS.tva)*100)/100;
}

function lignesSalaireEmmaMoisChargeEmma(moisCharge){
  return (DB.fixes||[]).filter(f=>
    f.mois===moisCharge&&normalizeNom(f.nom)==='salaire emma'
  );
}

function moisPaiementSalaireEmma(periodeFiche){
  return nextMoisStr(periodeFiche);
}

function montantVerseSalaireFixesEmma(periodeFiche){
  return lignesSalaireEmmaMoisChargeEmma(moisPaiementSalaireEmma(periodeFiche))
    .reduce((total,ligne)=>total+Math.abs(Number(ligne.montant||0)),0);
}

function verseSalaireEffectifEmma(salaire){
  return Math.min(
    Number(salaire.netPaye||0),
    Math.max(Number(salaire.verse||0),montantVerseSalaireFixesEmma(salaire.periode))
  );
}

function totalSalaireDu(){
  return DB.salaires.reduce((s,sal)=>s+Math.max(0,sal.netPaye-verseSalaireEffectifEmma(sal)),0);
}
 return Object.freeze({caNet,redevanceAcomptesSas,redevDeposee,redevDue,tvaCollectee,tvaDed,tvaNette,semainesDuMois,inSem,calculerTvaBanque,fa,fm,inM,dm,prevMois,nextMoisStr,totalSalaireDu,montantVerseSalaireFixesEmma});
}
