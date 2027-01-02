import {validDay} from './model.mjs';

// The prototype tracks a declared bank scope and virtual allocations only.
// All monetary arithmetic uses integer cents; no operations are written to a bank.
export const DEFAULT_ENVELOPES=[
 ['courses','Courses',false],['plaisir','Plaisir',false],['essence','Essence',false],
 ['sante','Santé',true],['animaux','Animaux',true],['soins','Ongles & psy',true],
 ['charges','Charges fixes',true],['epargne','Épargne',true]
].map(([id,name,protectedFlag])=>({id,name,protected:protectedFlag,amount:0}));
const MAX=10000000000;
function cents(n,{negative=false}={}){
 if(!Number.isSafeInteger(n)||Math.abs(n)>MAX||(!negative&&n<0))throw Error('Montant invalide.');
 return n;
}
export function fromEuro(value,{negative=false,optional=false}={}){
 const s=String(value??'').trim().replace(',','.');
 if(!s&&optional)return 0;
 if(!/^-?\d+(?:\.\d{1,2})?$/.test(s))throw Error('Saisis un montant en euros avec deux décimales au maximum.');
 const sign=s.startsWith('-')?-1:1;
 const [whole,frac='']=s.replace(/^-/, '').split('.');
 return cents(sign*(Number(whole)*100+Number(frac.padEnd(2,'0'))),{negative});
}
export const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n/100);
const sum=x=>x.reduce((s,n)=>s+n,0);
const identifier=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
function day(v){if(!validDay(v))throw Error('Date invalide.');return v}
function name(v){const s=String(v??'').trim();if(!s||s.length>100)throw Error('Indique un nom court.');return s}
export function createBudget({scope,date,balance,envelopes}){
 day(date);cents(balance,{negative:true});scope=name(scope);
 if(!Array.isArray(envelopes)||!envelopes.length||envelopes.length>50)throw Error('Il faut au moins une enveloppe.');
 const ids=new Set();
 const clean=envelopes.map(e=>{
  if(!identifier(e.id)||ids.has(e.id)||e.id==='unassigned')throw Error('Identifiant d’enveloppe invalide.');
  ids.add(e.id);return {id:e.id,name:name(e.name),protected:!!e.protected,amount:cents(e.amount)};
 });
 if(sum(clean.map(e=>e.amount))>Math.max(0,balance))throw Error('Les enveloppes dépassent le solde de départ. Réduis les montants à répartir.');
 return {version:1,scope,baseline:{date,balance},envelopes:clean,events:[]};
}
// Largest remainder with integer arithmetic. Allocation is capped by available
// eligible money; protected and exhausted envelopes are never charged by estimates.
export function distribute(amount,eligible){
 cents(amount);
 const rows=eligible.map(e=>({id:e.id,capacity:cents(e.capacity)})).filter(e=>e.capacity>0);
 const total=sum(rows.map(e=>e.capacity)), target=Math.min(total,amount);
 if(!total||!target)return {shares:[],unallocated:amount};
 const T=BigInt(total),A=BigInt(target);
 const shares=rows.map((e,i)=>{
  const raw=A*BigInt(e.capacity);
  return {...e,index:i,amount:Number(raw/T),remainder:raw%T};
 });
 let remaining=target-sum(shares.map(e=>e.amount));
 const order=[...shares].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1);
 for(let i=0;remaining>0;i++,remaining--)order[i].amount++;
 return {shares:shares.filter(e=>e.amount>0).map(({id,amount})=>({id,amount})),unallocated:amount-target};
}
function cleanKnown(known,ids){
 if(!Array.isArray(known)||known.length>200)throw Error('Trop de dépenses dans un bilan.');
 return known.map(k=>{
  const id=k.envelope||'unassigned';
  if(id!=='unassigned'&&!ids.has(id))throw Error('Enveloppe inconnue.');
  const amount=cents(k.amount);if(!amount)throw Error('Une dépense doit être strictement positive.');
  return {envelope:id,amount,label:String(k.label||'').trim().slice(0,150)};
 });
}
function applyReview(state,event,ids){
 const date=day(event.date);
 if(date<=state.date)throw Error('Le bilan doit être postérieur au dernier solde enregistré.');
 const closing=cents(event.balance,{negative:true}),inflows=cents(event.inflows),externalOut=cents(event.externalOut||0);
 const known=cleanKnown(event.known,ids),knownTotal=sum(known.map(k=>k.amount));
 const outflow=state.balance+inflows-externalOut-closing;
 if(outflow<knownTotal)throw Error('Les sorties ne correspondent pas au solde. Vérifie les rentrées, les virements hors périmètre et tes dépenses.');
 cents(outflow);
 const remaining=Object.fromEntries(state.envelopes.map(e=>[e.id,e.remaining]));
 for(const k of known)if(k.envelope!=='unassigned')remaining[k.envelope]-=k.amount;
 const unknown=outflow-knownTotal;
 const {shares,unallocated}=distribute(unknown,state.envelopes.filter(e=>!e.protected).map(e=>({id:e.id,capacity:Math.max(0,remaining[e.id])})));
 for(const s of shares)remaining[s.id]-=s.amount;
 return {
  date,balance:closing,envelopes:state.envelopes.map(e=>({...e,remaining:remaining[e.id]})),
  report:{date,opening:state.balance,closing,inflows,externalOut,outflow,known,knownTotal,unknown,shares,unallocated}
 };
}
function totals(state){
 const assigned=sum(state.envelopes.map(e=>Math.max(0,e.remaining)));
 const reserved=sum(state.envelopes.filter(e=>e.protected).map(e=>Math.max(0,e.remaining)));
 const ordinary=sum(state.envelopes.filter(e=>!e.protected).map(e=>Math.max(0,e.remaining)));
 return {...state,unassigned:state.balance-assigned,reserved,ordinary,
  available:Math.max(0,Math.min(ordinary,state.balance-reserved)),
  coverageGap:Math.max(0,assigned-state.balance)};
}
export function budgetSummary(budget){
 if(budget?.version!==1||!Array.isArray(budget.events))throw Error('Budget invalide.');
 const base=createBudget({...budget.baseline,scope:budget.scope,envelopes:budget.envelopes});
 const ids=new Set(base.envelopes.map(e=>e.id));
 let state={date:base.baseline.date,balance:base.baseline.balance,envelopes:base.envelopes.map(e=>({...e,remaining:e.amount})),reports:[]};
 for(const [index,event] of budget.events.entries()){
  if(event.kind==='review'){
   const next=applyReview(state,event,ids);
   state={...state,...next,reports:[...state.reports,{...next.report,index}]};delete state.report;
  }else if(event.kind==='allocation'){
   const {from,to}=event,amount=cents(event.amount);
   if(!amount||from===to||(!ids.has(from)&&from!=='unassigned')||(!ids.has(to)&&to!=='unassigned'))throw Error('Répartition invalide.');
   const src=from==='unassigned'?totals(state).unassigned:state.envelopes.find(e=>e.id===from).remaining;
   if(amount>src)throw Error('Répartition impossible : le montant disponible dans l’enveloppe source a changé.');
   state.envelopes=state.envelopes.map(e=>({...e,remaining:e.remaining+(e.id===to?amount:0)-(e.id===from?amount:0)}));
  }else throw Error('Événement de budget inconnu.');
 }
 return totals(state);
}
function append(budget,event){const candidate={...budget,events:[...budget.events,event]};budgetSummary(candidate);return candidate}
export function addReview(budget,input){
 const event={kind:'review',date:input.date,balance:input.balance,inflows:input.inflows??0,externalOut:input.externalOut??0,known:structuredClone(input.known||[])};
 return append(budget,event);
}
export function correctForgotten(budget,index,expense){
 const original=budgetSummary(budget).reports.find(r=>r.index===index);
 if(!original)throw Error('Bilan introuvable.');
 if(cents(expense.amount)>original.unknown)throw Error('Le montant dépasse les dépenses encore non identifiées de ce bilan.');
 const old=budget.events[index];
 const next={...budget,events:budget.events.map((event,i)=>i===index?{...old,known:[...old.known,structuredClone(expense)]}:event)};
 // Recalculate all following estimated shares; never append a second bank movement.
 budgetSummary(next);return next;
}
export function moveAllocation(budget,{from,to,amount}){return append(budget,{kind:'allocation',from,to,amount})}
