import test from 'node:test';
import assert from 'node:assert/strict';
import {accountingKernel} from '../v2/accounting/kernel.mjs';
import {previewBankRemoval,previewMissingLinks,previewInvoiceLink,previewReturnInvoice} from '../v2/accounting/micro-kernel.mjs';

const params={tauxSoc:.4,redev:.10,tva:.2,soldeInit:1000}; // synthetic only
const cash=[{montant:100,reglement:'CB'},{montant:50,reglement:'ESP',depose:true},{montant:120,reglement:'PLANITY'},{montant:30,reglement:'CB',typeCaisse:'produit'},{montant:25,reglement:'SAS'},{montant:40,reglement:'VIR',horsRedevance:true},{montant:-10,reglement:'CB'}];
const bank=[{id:'a',date:'2026-12-01',categorie:'CA',montant:120},{id:'b',date:'2026-12-02',categorie:'CH. Fixe',montant:-60,tva:-10},{id:'c',date:'2026-12-03',categorie:'ACHATS',montant:-60,tva:-10}];
test('Legacy SAS calculations and distinct micro treatment; inputs unchanged',()=>{
 const state={caisse:cash,banque:bank};const before=structuredClone(state);
 const sas=accountingKernel({state,params,invoices:[{operationBanqueId:'c',tva:10}]});
 const micro=accountingKernel({mode:'micro',state,params,sasDeposits:[{date:'2026-12-03',amount:250}]});
 assert.equal(sas.caNet(cash),365);assert.equal(micro.caNet(cash),340);
 assert.equal(sas.redevDue(cash),29.5);assert.equal(sas.redevDeposee(cash),17);
 assert.equal(sas.tvaCollectee('2026-12'),20);assert.equal(sas.tvaDed('2026-12'),20);
 assert.equal(sas.tvaNette('2026-12'),0);assert.equal(micro.tvaDed('2026-12'),0);
 assert.equal(micro.redevanceAcomptesSas(d=>d.startsWith('2026-12')),0.25);
 assert.deepEqual(state,before);
});
test('Custom weekly breakdown and salary debt are preserved',()=>{
 const state={semainesPerso:{'2026-12':[{s:1,e:8},{s:9,e:31}]},salaires:[{periode:'2026-11',netPaye:1500,verse:0}],fixes:[{mois:'2026-12',nom:'SALAIRE EMMA',montant:-700}]};
 const a=accountingKernel({state,params});
 assert.deepEqual(a.semainesDuMois(2026,12),state.semainesPerso['2026-12']);assert.equal(a.totalSalaireDu(),800);
 assert(a.inSem('2026-12-08',2026,12,1,8));assert(!a.inSem('2026-12-09',2026,12,1,8));assert.equal(a.nextMoisStr('2026-12'),'2027-01');
});
test('Micro deleting a movement unlinks cash and recalc fixed/variable/smoothed charges',()=>{
 const ledger={banque:[{id:'b',nom:'Loyer',date:'2026-12-03',montant:-100,caisseIds:['c']},{id:'other',nom:'Loyer',date:'2026-12-04',montant:-50}],caisse:[{id:'c',reglement:'VIR',paye:true,rapprocheBanque:true}],fixes:[{id:'f',nom:'Loyer',mois:'2026-12',banqueIds:['b','other'],montant:-150,paye:true}],variables:[{id:'v',nom:'Charge distincte',mois:'2026-12',banqueIds:['b'],montant:-100,paye:true}],chargesLissees:[{id:'l',banqueIds:['b'],montantCycle:100,dernierPrelevement:'2026-12-03',dernierMontantReel:-100,ecartDernier:0}]};
 const snapshot=structuredClone(ledger);const result=previewBankRemoval(ledger,'b').ledger;
 assert.equal(result.banque.length,1);assert.deepEqual(result.fixes[0].banqueIds,['other']);assert.equal(result.fixes[0].montant,-50);assert(!result.caisse[0].paye);assert(!result.caisse[0].rapprocheBanque);assert.equal(result.variables[0].montant,0);assert(!result.variables[0].paye);assert.equal(result.chargesLissees[0].dernierPrelevement,'');assert.deepEqual(ledger,snapshot);
});
test('Do not unlink a cash receipt still referenced by another bank movement',()=>{
 const ledger={banque:[{id:'b',date:'2026-12-01',montant:20,caisseIds:['c']},{id:'b2',date:'2026-12-02',montant:20,caisseIds:['c']}],caisse:[{id:'c',reglement:'VIR',paye:true,rapprocheBanque:true}],fixes:[],variables:[],chargesLissees:[]};
 const result=previewBankRemoval(ledger,'b').ledger;assert(result.caisse[0].paye);assert(result.caisse[0].rapprocheBanque);
});
test('Micro stale charge links can be audited without modifying the source',()=>{
 const ledger={banque:[],caisse:[],fixes:[{banqueIds:['old'],montant:-10,paye:true}],variables:[],chargesLissees:[]};
 const result=previewMissingLinks(ledger);assert.equal(result.count,1);assert.equal(result.ledger.fixes[0].montant,0);assert.equal(ledger.fixes[0].montant,-10);
});
test('Invoice link across months preserves original documents and rejects duplicate or overpayments',()=>{
 const source={receipts:[]},month={invoices:[{number:'TEST-01',kind:'admin',total:10000,paid:0}]};const row={id:'b',date:'2027-01-02',montant:40};
 const result=previewInvoiceLink(source,month,row,'TEST-01');assert.equal(result.invoiceSource.invoices[0].paid,4000);assert.equal(result.ledger.receipts.length,1);assert.equal(source.receipts.length,0);assert.equal(month.invoices[0].paid,0);
 assert.throws(()=>previewInvoiceLink(result.ledger,result.invoiceSource,row,'TEST-01'),/déjà lié/);
 assert.throws(()=>previewInvoiceLink(source,month,{...row,montant:101},'TEST-01'),/dépasse/);
});
test('Returning an unpaid admin invoice keeps an archive and restores draft; paid invoice cannot be withdrawn',()=>{
 const original={invoices:[{number:'T1',kind:'admin',paid:0,total:5000,period:'2026-12',customer:'Test',lines:[]}],entries:[{id:'1',invoice:'T1'}],bank:[],receipts:[],draft:null};
 const copy=previewReturnInvoice(original,'T1','D1');assert.equal(copy.invoices.length,0);assert.equal(copy.withdrawnInvoices.length,1);assert.equal(copy.draft.id,'D1');assert(!copy.entries[0].invoice);assert.equal(original.invoices.length,1);
 assert.throws(()=>previewReturnInvoice({...original,invoices:[{...original.invoices[0],paid:100}]},'T1','D1'));
});

import {inspectAccountingFile} from '../v2/accounting/audit.mjs';
import {collectAccountingBackup} from '../v2/accounting-backup.mjs';
test('Local audit correctly labels a partial export without restoring it',async()=>{
 const raw={DB:{caisse:cash.map(x=>({...x,date:'2026-12-01'})),banque:bank},PARAMS:params};
 const original=structuredClone(raw);const result=await inspectAccountingFile(raw);
 assert(result.format.includes('partielle'));assert.equal(result.results[0].counts.banque,3);assert.equal(result.results[0].totals.bank,1000);assert(result.results[0].missing.includes('fixes'));assert.deepEqual(raw,original);
});
test('Digest mismatch prevents reading an allegedly complete backup',async()=>{
 const raw=await collectAccountingBackup(async col=>col==='modules'?[{id:'comptabilite',data:{caisse:'[]',banque:'[]'}}]:col==='settings'?[{id:'params',data:params}]:[]);
 const result=await inspectAccountingFile(raw);assert.equal(result.results[0].totals.bank,1000);raw.documents[0].data.caisse='[1]';await assert.rejects(inspectAccountingFile(raw),/Empreinte/);
});
test('External backup source is marked supplied, not certified complete',async()=>{
 const backup=await collectAccountingBackup(async col=>col==='modules'?[{id:'comptabilite',data:{caisse:'[]'}},{id:'boutique',data:{data:'{}'}}]:[],{readOtherSources:async()=>({documents:[{path:'external/personal/test',data:{transactions:[]}}]})});
 assert(backup.documents.some(d=>d.path==='modules/boutique'));assert(backup.documents.some(d=>d.path==='external/personal/test'));assert.equal(backup.coverage.externalProjects,'provided-not-verified-for-completeness');
});
