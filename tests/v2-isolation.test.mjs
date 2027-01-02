import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../v2/model.mjs';
import {collectAccountingBackup,verifyAccountingBackup,createFirestoreReader} from '../v2/accounting-backup.mjs';
import {validateConfig,occurrences,confirmPlan,completeTask,forecasts,buildPrintPages} from '../modules/household-plan.mjs';
test('All workout versions fit the available time, recovery and pain choices respected',()=>{
 for(const type of ['walk','A','B','glutes','core','mobility'])for(const n of [10,15,20,25,30]){
  const steps=M.makeWorkout(type,n);assert(steps.length);assert(steps.every(s=>s.seconds>0));assert(steps.reduce((n,s)=>n+s.seconds,0)<=n*60,type+' '+n)
 }
 assert.deepEqual(M.makeWorkout('A',30,'pain'),[]);assert(M.makeWorkout('A',30,'fatigue').every(s=>s.kind==='timer'));
});
test('Initial cycle: before, 4th week, 5th week, completion and pause',()=>{
 const state=M.emptyState();state.cycle={start:'2027-01-04',type:'initial',pausedDays:0};
 assert.equal(M.plannedSession(state,'2027-01-03').status,'upcoming');assert.equal(M.plannedSession(state,'2027-01-04').type,'core');assert.equal(M.plannedSession(state,'2027-01-06').type,'rest');assert.equal(M.plannedSession(state,'2027-02-01').type,'A');assert.equal(M.cycleDay(state.cycle,'2027-03-29').status,'complete');state.cycle.pausedOn='2027-01-04';assert.equal(M.cycleDay(state.cycle,'2027-01-05').status,'paused');
});
test('No overlap of sport and appointments, no sport when morning unavailable',()=>{
 const s=M.morningSlot('08:00',[{start:'08:15',end:'09:45'}],30);assert.equal(s.start,'09:55');assert.equal(s.end,'10:25');
 assert.equal(M.morningSlot('08:00',[{start:'08:00',end:'12:00'}],30),null);
});
test('Menus remain separate from consumption; existing selections and checked groceries not overwritten',()=>{
 const state=M.emptyState();M.createMenus(state,'2027-01-04');assert.equal(Object.keys(state.menus).length,7);assert.equal(Object.keys(state.logs).length,0);
 state.menus['2027-01-04'].dinner={recipe:'burger',people:3,locked:true,place:'home'};const before=structuredClone(state.menus['2027-01-04'].dinner);state.checks['2027-01-04|Poulet|g']=true;M.createMenus(state,'2027-01-04');assert.deepEqual(state.menus['2027-01-04'].dinner,before);assert(state.checks['2027-01-04|Poulet|g']);assert(M.groceries(state,'2027-01-04').find(x=>x.name==='Pains burger').n>=3);
});
test('Private catalogue imported and household completion remains distinct',()=>{
 const config=validateConfig({format:'emma-household-v1',start:'2027-01-01',people:{E:'A',B:'B'},tasks:[{id:'couple-v1-test',title:'Nettoyage',room:'Cuisine',owner:'R',frequency:1,duration:5}]});
 const state={config,done:{},plans:{},postponed:{},vacations:{}};const day='2027-01-05',rows=occurrences(day,state,'all',day);assert.equal(rows.length,1);assert.equal(rows[0].person,'B');assert(confirmPlan(state,day,rows));assert(completeTask(state,rows[0],true));assert(state.done[rows[0].key]);
});
test('Read-only backup captures independently stored Micro invoices, counters, SAS history; tampering detected',async()=>{
 const data={modules:[{id:'comptabilite',data:{caisse:'[]'}},{id:'micro-comptabilite',data:{banque:'[]'}},{id:'microAccounting-2026-12',data:{invoices:[{number:'A'}]}},{id:'microInvoiceCounter-2026',data:{next:1}},{id:'glow',data:{x:1}}],data:[{id:'main',data:{a:1}},{id:'caisse_virtuelle',data:{solde:1}}],settings:[{id:'params',data:{a:1}},{id:'micro-params',data:{b:1}}],factures:[{id:'a',data:{a:1}}]};let reads=0;
 const backup=await collectAccountingBackup(async col=>{reads++;return data[col]});
 assert.equal(reads,4);assert(!backup.documents.some(d=>d.path==='modules/glow'));assert(backup.documents.some(d=>d.path==='modules/microAccounting-2026-12'));assert(await verifyAccountingBackup(backup));backup.documents[0].data.x=1;assert(!(await verifyAccountingBackup(backup)));await assert.rejects(collectAccountingBackup(async()=>[]));
});
test('Firestore adapter requires live authenticated server read',async()=>{
 let option;const owner={collection(){return {get(o){option=o;return {docs:[],metadata:{fromCache:false}}}}}};
 const reader=createFirestoreReader(owner,()=>true);await reader('factures');assert.deepEqual(option,{source:'server'});await assert.rejects(reader('unknown'));await assert.rejects(createFirestoreReader(owner,()=>false)('factures'));
});
