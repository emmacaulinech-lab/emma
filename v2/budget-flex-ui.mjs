import * as B from './budget-flex.mjs';
import {offset,daydiff} from './model.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(text,action,style='')=>'<button type="button" class="'+style+'" data-flex="'+action+'">'+esc(text)+'</button>';
const amount=(id,value='',label='Montant utilisable')=>'<label>'+esc(label)+'<input id="'+id+'" inputmode="decimal" type="text" value="'+esc(value)+'" placeholder="0,00 €"></label>';
const fmtDay=d=>new Date(d+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const euro=B.money;
const moneyInput=n=>(n/100).toFixed(2).replace('.',',');
const opts=(env,selected='unassigned',unassignedLabel='Non classée')=>[{id:'unassigned',name:unassignedLabel},...env].map(e=>'<option value="'+esc(e.id)+'"'+(selected===e.id?' selected':'')+'>'+esc(e.name)+'</option>').join('');
const stat=(title,n)=>'<div class="flex-stat"><small>'+esc(title)+'</small><strong>'+esc(euro(n))+'</strong></div>';
const line=(label,n)=>'<div class="item"><span>'+esc(label)+'</span><strong>'+esc(euro(n))+'</strong></div>';
const note=t=>'<p class="note">'+esc(t)+'</p>';
export function makeBudgetFlexUI(view,{getBudget,commit,today,refresh}){
 let initial=null,draft=null,preview=null,feedback='';
 const $=s=>view.querySelector(s),val=id=>$('#'+id)?.value??'';
 const readMoney=(id,optional=false,negative=false)=>B.fromEuro(val(id),{optional,negative});
 const startInitial=()=>({scope:'Mon compte personnel',date:today(),balance:'',envelopes:B.DEFAULT_ENVELOPES.map(x=>({...x,amountText:''}))});
 function readInitial(){
  initial={scope:val('bf-scope'),date:val('bf-base-date'),balance:val('bf-base-balance'),envelopes:initial.envelopes.map((e,i)=>({...e,name:val('bf-name-'+i),amountText:val('bf-amount-'+i),protected:$('#bf-protect-'+i).checked}))};
 }
 const setup=()=>{
  initial||=startInitial();
  return '<div class="flex-shell"><section class="card flex-hero"><span class="tag">Budget Flex · Mode test</span><h2>Mon argent, sans tout noter</h2><p>Un solde de départ, tes enveloppes et un bilan hebdomadaire. Tu n’as pas besoin de saisir chaque achat.</p></section><section class="card"><h2>1. Le solde de départ</h2><p>Pour un compte ou un groupe de comptes toujours identique. Un transfert entre les comptes inclus ne change pas le solde total.</p><div class="form"><label class="grow">Quels comptes sont inclus ?<input id="bf-scope" maxlength="100" value="'+esc(initial.scope)+'"></label><label>Au jour du<input id="bf-base-date" type="date" max="'+today()+'" value="'+esc(initial.date)+'"></label>'+amount('bf-base-balance',initial.balance,'Solde bancaire total')+'</div><h2>2. L’argent restant dans mes enveloppes</h2><p>Indique les montants réellement disponibles aujourd’hui, pas les limites d’un mois entier si des achats ont déjà été faits. Les enveloppes protégées ne seront jamais utilisées pour les dépenses oubliées.</p><div class="flex-setup">'+initial.envelopes.map((e,i)=>'<div class="flex-envelope-form"><label>Nom<input id="bf-name-'+i+'" maxlength="100" value="'+esc(e.name)+'"></label>'+amount('bf-amount-'+i,e.amountText,'Restant')+'<label class="flex-protect"><input id="bf-protect-'+i+'" type="checkbox" '+(e.protected?'checked':'')+'> Protégée</label>'+button('Retirer','setup-remove:'+i,'flex-small')+'</div>').join('')+'</div><div class="actions">'+button('Ajouter une enveloppe','setup-add')+button('Démarrer mon budget','setup-save','primary')+'</div></section>'+renderFeedback()+'</div>';
 };
 const renderFeedback=()=>feedback?'<div role="status" class="notice">'+esc(feedback)+'</div>':'';
 function startDraft(summary){
  return {date:today()>summary.date?today():offset(summary.date,1),balance:'',inflows:'',externalOut:'',known:[]};
 }
 function readDraft(){
  draft={date:val('bf-review-date'),balance:val('bf-review-balance'),inflows:val('bf-inflows'),externalOut:val('bf-outside'),known:draft.known.map((k,i)=>({envelope:val('bf-exp-env-'+i),amount:val('bf-exp-amount-'+i),label:val('bf-exp-label-'+i)}))};
 }
 function inputDraft(){
  if(draft.date>today())throw Error('Indique le solde effectivement constaté, pas une date future.');
  return {date:draft.date,balance:B.fromEuro(draft.balance,{negative:true}),inflows:B.fromEuro(draft.inflows,{optional:true}),externalOut:B.fromEuro(draft.externalOut,{optional:true}),known:draft.known.filter(k=>k.amount.trim()||k.label.trim()).map(k=>({...k,amount:B.fromEuro(k.amount)}))};
 }
 const envelopeName=(s,id)=>s.envelopes.find(e=>e.id===id)?.name||'Non classée';
 function reportBody(r,s){
  return line('Solde précédent',r.opening)+line('Solde constaté',r.closing)+line('Rentrées identifiées',r.inflows)+line('Virements sortants exclus',r.externalOut)+line('Dépenses déduites du solde',r.outflow)+line('Dépenses dont tu te souviens',r.knownTotal)+line('Dépenses estimées',r.unknown)+
  (r.shares.length?'<h3 class="flex-sub">Répartition estimée</h3>'+r.shares.map(x=>line(envelopeName(s,x.id),-x.amount)).join(''):'')+
  (r.unallocated?note('Il reste '+euro(r.unallocated)+' de dépenses non réparties : les enveloppes courantes ne suffisent pas. Aucune réserve protégée n’a été débitée automatiquement.'):'')+
  (r.known.length?'<details><summary>Dépenses identifiées</summary>'+r.known.map(x=>line((x.label?x.label+' · ':'')+envelopeName(s,x.envelope),x.amount)).join('')+'</details>':'');
 }
 function reviewForm(s){
  draft||=startDraft(s);
  return '<section class="card" id="flex-review"><span class="tag">Bilan de la semaine</span><h2>Quel est ton solde aujourd’hui ?</h2><p>Dernier solde renseigné : '+esc(fmtDay(s.date))+' · '+esc(euro(s.balance))+'. Indique seulement les mouvements dont tu te souviens, sans reprendre les dépenses d’un bilan précédent.</p><div class="form"><label>Date du solde<input id="bf-review-date" type="date" min="'+offset(s.date,1)+'" max="'+today()+'" value="'+esc(draft.date)+'"></label>'+amount('bf-review-balance',draft.balance,'Solde constaté')+amount('bf-inflows',draft.inflows,'Rentrées / remboursements')+amount('bf-outside',draft.externalOut,'Sorties hors budget')+'</div><p class="muted flex-help">Les sorties hors budget sont les transferts vers des comptes non inclus. Si tu as utilisé une enveloppe (épargne, charge fixe, etc.), ajoute plutôt une sortie identifiable ci-dessous, sans la compter deux fois. Les virements internes au périmètre ne sont pas à noter.</p><h3 class="flex-sub">De quelles dépenses te souviens-tu ?</h3><div>'+draft.known.map((k,i)=>'<div class="flex-expense"><label>Enveloppe<select id="bf-exp-env-'+i+'">'+opts(s.envelopes,k.envelope)+'</select></label>'+amount('bf-exp-amount-'+i,k.amount,'Montant')+'<label>Note facultative<input id="bf-exp-label-'+i+'" value="'+esc(k.label)+'" maxlength="150"></label>'+button('Retirer','expense-remove:'+i,'flex-small')+'</div>').join('')+'</div><div class="actions">'+button('Ajouter un souvenir','expense-add')+button('Calculer la répartition','review-preview','primary')+'</div><div id="bf-preview">'+(preview?'<div class="flex-preview"><h3>Aperçu, rien n’est encore enregistré</h3>'+reportBody(preview.report,s)+button('Valider ce bilan','review-save','primary')+'</div>':'')+'</div></section>';
 }
 function render(){
  const budget=getBudget();if(!budget)return setup();
  let s;try{s=B.budgetSummary(budget)}catch(error){return '<section class="card">'+note('Impossible de lire Budget Flex : '+error.message+' Les données n’ont pas été effacées.')+'</section>'}
  const age=Math.max(0,daydiff(s.date,today()));
  return '<div class="flex-shell">'+renderFeedback()+'<section class="card flex-hero"><span class="tag">Budget Flex · '+esc(budget.scope)+'</span><h2>Mon argent</h2><p>Dernier solde déclaré le '+esc(fmtDay(s.date))+' · '+age+' j. Aucun accès bancaire en direct.</p><div class="flex-stats">'+stat('Disponible dans les enveloppes courantes',s.available)+stat('Solde bancaire déclaré',s.balance)+stat('Réserves protégées',s.reserved)+stat(s.unassigned<0?'Écart de répartition':'Non affecté',s.unassigned)+'</div>'+(s.coverageGap?note('Les enveloppes positives dépassent l’argent disponible de '+euro(s.coverageGap)+'. Vérifie les soldes et les réserves, avant de réaffecter un montant.'):'')+'<div class="actions">'+button('Faire mon bilan','scroll-review','primary')+'</div></section><section class="card"><h2>Mes enveloppes</h2><div class="flex-envelope-list">'+s.envelopes.map((e,i)=>'<div class="flex-envelope"><div class="row"><strong>'+esc(e.name)+'</strong><b class="'+(e.remaining<0?'flex-negative':'')+'">'+esc(euro(e.remaining))+'</b></div><div class="flex-envelope-bar"><span style="width:'+Math.min(100,Math.max(0,e.amount?e.remaining/e.amount*100:e.remaining>0?100:0))+'%;background:'+['#e78d76','#efb850','#28b0b0','#ee87a0'][i%4]+'"></span></div><small>'+ (e.protected?'Protégée des estimations':'Répartition des oublis autorisée')+'</small></div>').join('')+'</div></section>'+reviewForm(s)+'<section class="card"><h2>Répartir l’argent restant</h2><p>Déplace uniquement des montants virtuels entre enveloppes, ou affecte l’argent non réparti. Cela n’effectue aucun virement bancaire.</p><div class="form"><label>Depuis<select id="bf-move-from">'+opts(s.envelopes,'unassigned','Non affecté')+'</select></label><label>Vers<select id="bf-move-to">'+opts(s.envelopes,s.envelopes[0]?.id,'Non affecté')+'</select></label>'+amount('bf-move-amount')+button('Répartir','allocation','primary')+'</div></section><section class="card"><h2>Mes bilans précédents</h2>'+(!s.reports.length?'<p>Ton premier bilan apparaîtra ici.</p>':'')+s.reports.slice().reverse().map(r=>'<details class="flex-history"><summary>'+esc(fmtDay(r.date))+' · '+esc(euro(r.closing))+' de solde</summary>'+reportBody(r,s)+(r.unknown>0?'<div class="form"><label>Enveloppe retrouvée<select id="bf-correction-env-'+r.index+'">'+opts(s.envelopes,s.envelopes.find(e=>!e.protected)?.id)+'</select></label>'+amount('bf-correction-amount-'+r.index,'','Montant oublié')+'<label>Note facultative<input id="bf-correction-label-'+r.index+'" maxlength="150"></label>'+button('Reclasser sans double déduction','correct:'+r.index)+'</div>':'')+'</details>').join('')+'</section></div>';
 }
 view.addEventListener('input',e=>{if(e.target.id?.startsWith('bf-review-')||e.target.id?.startsWith('bf-exp-')||['bf-inflows','bf-outside'].includes(e.target.id)){preview=null;const p=$('#bf-preview');if(p)p.innerHTML=''}});
 view.addEventListener('change',e=>{if(e.target.id?.startsWith('bf-exp-')||e.target.id?.startsWith('bf-review-')){preview=null;const p=$('#bf-preview');if(p)p.innerHTML=''}});
 view.addEventListener('click',e=>{
  const b=e.target.closest('[data-flex]');if(!b)return;
  const [action,index]=b.dataset.flex.split(':');feedback='';
  try{
   if(action.startsWith('setup-')){
    readInitial();
    if(action==='setup-add'){if(initial.envelopes.length>=50)throw Error('Maximum 50 enveloppes.');initial.envelopes.push({id:'extra-'+Date.now(),name:'',protected:false,amountText:''})}
    if(action==='setup-remove')initial.envelopes.splice(Number(index),1);
    if(action==='setup-save'){
     if(initial.date>today())throw Error('La date du solde doit être aujourd’hui ou antérieure.');
     const newBudget=B.createBudget({scope:initial.scope,date:initial.date,balance:B.fromEuro(initial.balance,{negative:true}),envelopes:initial.envelopes.map(e=>({...e,amount:B.fromEuro(e.amountText,{optional:true})}))});
     commit(newBudget);initial=null;feedback='Budget de départ enregistré localement.';
    }
   }else if(action==='scroll-review'){ $('#flex-review')?.scrollIntoView({behavior:'smooth'});return }
   else if(action.startsWith('expense-')||action.startsWith('review-')){
    readDraft();const budget=getBudget(),s=B.budgetSummary(budget);
    if(action==='expense-add'){if(draft.known.length>=200)throw Error('Maximum 200 lignes.');draft.known.push({envelope:s.envelopes.find(e=>!e.protected)?.id||'unassigned',amount:'',label:''});preview=null}
    if(action==='expense-remove'){draft.known.splice(Number(index),1);preview=null}
    if(action==='review-preview'){const input=inputDraft(),candidate=B.addReview(budget,input);preview={input,report:B.budgetSummary(candidate).reports.at(-1),source:JSON.stringify(budget)}}
    if(action==='review-save'){
     const input=inputDraft();
     if(!preview||preview.source!==JSON.stringify(budget)||JSON.stringify(preview.input)!==JSON.stringify(input))throw Error('Recalcule l’aperçu avant de valider.');
     commit(B.addReview(budget,input));preview=null;draft=null;feedback='Bilan enregistré. Les dépenses oubliées sont estimées, pas des opérations bancaires.';
    }
   }else if(action==='allocation'){
    const budget=getBudget();readDraft();const next=B.moveAllocation(budget,{from:val('bf-move-from'),to:val('bf-move-to'),amount:readMoney('bf-move-amount')});
    commit(next);preview=null;feedback='Répartition modifiée. Aucun mouvement bancaire créé.';
   }else if(action==='correct'){
    const budget=getBudget();readDraft();
    const next=B.correctForgotten(budget,Number(index),{envelope:val('bf-correction-env-'+index),amount:readMoney('bf-correction-amount-'+index),label:val('bf-correction-label-'+index)});
    commit(next);preview=null;feedback='Dépense reclassée dans son bilan d’origine. Les répartitions suivantes ont été recalculées, sans seconde déduction bancaire.';
   }
  }catch(error){feedback=error.message;preview=null}
  refresh();
  if(feedback){view.querySelector('.notice')?.scrollIntoView({block:'start'})}else if(action.startsWith('review-')||action.startsWith('expense-'))$('#flex-review')?.scrollIntoView({block:'start'});
 });
 return {render};
}
