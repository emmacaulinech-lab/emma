import {accountingKernel} from './kernel.mjs';
import {verifyAccountingBackup} from '../accounting-backup.mjs';
const FIELDS=['caisse','banque','fixes','variables','chargesLissees','salaires','prestations','semainesPerso','salairePlan','conseilsFinanciersIgnores','apprentissageRapprochements'];
const arrayFields=FIELDS.filter(f=>!['semainesPerso','salairePlan'].includes(f));
function decode(value){return typeof value==='string'?JSON.parse(value):value}
function extractState(...sources){
 const out={};for(const source of sources)for(const field of FIELDS)if(source&&Object.hasOwn(source,field))out[field]=decode(source[field]);return out;
}
function summarize(label,state,params,invoices=[],micro=false){
 const missing=FIELDS.filter(key=>!Object.hasOwn(state,key));
 const invalid=arrayFields.filter(key=>Object.hasOwn(state,key)&&!Array.isArray(state[key]));
 const counts=Object.fromEntries(arrayFields.filter(key=>Array.isArray(state[key])).map(key=>[key,state[key].length]));
 const accounts=state.banque, cash=state.caisse;
 let totals=null,months=[];
 const required=['soldeInit','tauxSoc','redev','tva'];
 const badParams=required.filter(key=>typeof params?.[key]!=='number'||!Number.isFinite(params[key]));
 if(Array.isArray(accounts)&&Array.isArray(cash)&&!badParams.length&&accounts.every(x=>Number.isFinite(Number(x.montant))&&typeof x.date==='string')&&cash.every(x=>Number.isFinite(Number(x.montant))&&typeof x.date==='string')){
  const k=accountingKernel({state,params,invoices,mode:micro?'micro':'sas'});
  totals={bank:Number(params.soldeInit)+accounts.reduce((s,b)=>s+Number(b.montant),0),caisse:cash.reduce((s,c)=>s+Number(c.montant),0)};
  const dates=[...new Set([...accounts,...cash].map(x=>x.date.slice(0,7)))].sort();
  months=dates.map(month=>{const rows=cash.filter(x=>x.date.slice(0,7)===month);return {month,cashNet:k.caNet(rows),royalty:k.redevDue(rows),bankMovement:accounts.filter(x=>x.date.slice(0,7)===month).reduce((s,b)=>s+Number(b.montant),0)}});
 }
 return {label,missing,invalid,counts,badParams,totals,months};
}
/** A local file is reviewed in memory only. Never restore/import any data or save to localStorage. */
export async function inspectAccountingFile(raw){
 if(!raw||typeof raw!=='object')throw Error('Fichier JSON invalide.');
 if(raw.format==='emma-accounting-backup-v1'){
  if(!await verifyAccountingBackup(raw))throw Error('Empreinte de sauvegarde invalide : vérification arrêtée.');
  const docs=new Map(raw.documents.map(d=>[d.path,d.data]));if(docs.size!==raw.documents.length)throw Error('Documents dupliqués.');
  const fallback=docs.get('data/main'),sas=docs.get('modules/comptabilite'),micro=docs.get('modules/micro-comptabilite');
  const results=[];if(fallback||sas)results.push(summarize('SAS',extractState(fallback,sas),docs.get('settings/params'),[...docs].filter(([p])=>p.startsWith('factures/')).map(([,d])=>d)));
  if(micro)results.push(summarize('Micro',extractState(micro),{tauxSoc:0,soldeInit:0,...docs.get('settings/micro-params'),redev:.1,tva:0},[],true));
  return {format:'Export de contrôle avec empreinte vérifiée',results,documents:docs.size,microInvoices:[...docs].filter(([p])=>/^modules\/microAccounting-\d{4}-\d{2}$/.test(p)).reduce((n,[,d])=>n+(Array.isArray(d.invoices)?d.invoices.length:0),0),warnings:['La présence et l’empreinte des documents ne prouvent pas que la sauvegarde est complète.','Les acomptes SAS, factures/règlements micro, affectations spécifiques et projets externes nécessitent un contrôle supplémentaire.','Les résultats de ce contrôle ne constituent pas une autorisation de restaurer ou publier.']};
 }
 if(raw.DB&&raw.PARAMS){
  const state=extractState(raw.DB);
  return {format:'Ancien export JSON — couverture partielle',results:[summarize('Données de la session exportée (régime non vérifié)',state,raw.PARAMS)],documents:null,microInvoices:null,warnings:['Cet export ne suffit pas pour garantir la préservation des factures micro, des autres documents Firebase ni de la banque personnelle.','Aucune réimportation effectuée. Le contrôle ne conserve pas le fichier.']};
 }
 throw Error('Format non reconnu : choisis un export JSON EMMA ou une sauvegarde de contrôle.');
}
