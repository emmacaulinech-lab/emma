import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../v2/budget-flex.mjs';

const env=(id,amount,protectedFlag=false)=>({id,name:id,protected:protectedFlag,amount});
const base=()=>B.createBudget({scope:'Compte de test',date:'2027-01-03',balance:40000,
 envelopes:[env('courses',15000),env('plaisir',15000),env('essence',10000)]});
const byId=(summary,id)=>summary.envelopes.find(e=>e.id===id).remaining;
const review={date:'2027-01-10',balance:20000,inflows:0,externalOut:0,known:[{envelope:'courses',amount:5000},{envelope:'essence',amount:3000}]};

test('Exact cents, French decimal separator and invalid amounts',()=>{
 assert.equal(B.fromEuro('12,34'),1234);assert.equal(B.fromEuro('-2.50',{negative:true}),-250);assert.equal(B.fromEuro('',{optional:true}),0);
 for(const invalid of ['','0.001','NaN','1e3','1,2.3','-1'])assert.throws(()=>B.fromEuro(invalid));
});
test('400 to 200: 80 known and 120 estimated, without mutation or phantom transactions',()=>{
 const initial=base(),before=structuredClone(initial),b=B.addReview(initial,review),s=B.budgetSummary(b),r=s.reports[0];
 assert.deepEqual(initial,before);assert.equal(s.balance,20000);assert.equal(r.outflow,20000);assert.equal(r.knownTotal,8000);assert.equal(r.unknown,12000);
 assert.deepEqual(r.shares,[{id:'courses',amount:3750},{id:'plaisir',amount:5625},{id:'essence',amount:2625}]);
 assert.equal(s.envelopes.reduce((a,e)=>a+e.remaining,0),20000);assert.equal(s.available,20000);assert.equal(s.unassigned,0);
});
test('Protected reserves excluded; shortage explicit and capped',()=>{
 const b=B.createBudget({scope:'Test',date:'2027-01-03',balance:40000,envelopes:[env('courant',10000),env('reserve',30000,true)]});
 const n=B.addReview(b,{date:'2027-01-10',balance:15000});
 const s=B.budgetSummary(n);assert.equal(byId(s,'courant'),0);assert.equal(byId(s,'reserve'),30000);assert.equal(s.reports[0].unallocated,15000);assert.equal(s.coverageGap,15000);assert.equal(s.available,0);
});
test('Exact-cent sum and deterministic largest-remainder tie break',()=>{
 const r=B.distribute(2,[{id:'a',capacity:1},{id:'b',capacity:1},{id:'c',capacity:10}]);
 assert.deepEqual(r,{shares:[{id:'c',amount:2}],unallocated:0});
 assert.deepEqual(B.distribute(1,[{id:'a',capacity:2},{id:'b',capacity:2}]).shares,[{id:'a',amount:1}]);
});
test('Remembered expense reclassifies estimate and recomputes following periods without double charge',()=>{
 const one=B.addReview(base(),review),two=B.addReview(one,{date:'2027-01-17',balance:12000});
 const corrected=B.correctForgotten(two,0,{envelope:'plaisir',amount:6000,label:'Achat retrouvé'});
 const s=B.budgetSummary(corrected),original=B.budgetSummary(two);
 assert.equal(s.balance,original.balance);assert.equal(s.reports[0].outflow,20000);assert.equal(s.reports[0].knownTotal,14000);
 assert.equal(s.reports[0].unknown,6000);assert.equal(s.reports[1].outflow,8000);assert.equal(s.envelopes.reduce((a,e)=>a+e.remaining,0),12000);
 assert.equal(original.reports[0].knownTotal,8000);
 assert.throws(()=>B.correctForgotten(corrected,0,{envelope:'plaisir',amount:6001}));
});
test('Income and external transfers do not inflate expense total',()=>{
 const b=B.addReview(base(),{date:'2027-01-10',balance:35000,inflows:10000,externalOut:5000,known:[{envelope:'courses',amount:3000}]});
 const s=B.budgetSummary(b);assert.equal(s.reports[0].outflow,10000);assert.equal(s.reports[0].unknown,7000);assert.equal(s.unassigned,5000);
});
test('No guessed income, duplicate day or known expenses beyond balance difference',()=>{
 assert.throws(()=>B.addReview(base(),{date:'2027-01-10',balance:50000}));
 assert.throws(()=>B.addReview(base(),{date:'2027-01-03',balance:30000}));
 assert.throws(()=>B.addReview(base(),{date:'2027-01-10',balance:39000,known:[{envelope:'plaisir',amount:2000}]}));
});
test('Protected envelope can be charged only by explicit expense or allocation',()=>{
 const b=B.createBudget({scope:'Test',date:'2027-01-03',balance:40000,envelopes:[env('courant',10000),env('reserve',30000,true)]});
 const s=B.budgetSummary(B.addReview(b,{date:'2027-01-10',balance:34000,known:[{envelope:'reserve',amount:5000}]}));
 assert.equal(byId(s,'reserve'),25000);assert.equal(byId(s,'courant'),9000);
});
test('Virtual allocation cannot create spendable cash or change bank balance',()=>{
 const b=B.createBudget({scope:'Test',date:'2027-01-03',balance:40000,envelopes:[env('a',10000),env('b',10000,true)]});
 const moved=B.moveAllocation(b,{from:'unassigned',to:'a',amount:12000}),s=B.budgetSummary(moved);
 assert.equal(s.balance,40000);assert.equal(s.unassigned,8000);assert.equal(byId(s,'a'),22000);assert.equal(byId(s,'b'),10000);
 assert.throws(()=>B.moveAllocation(moved,{from:'unassigned',to:'b',amount:8001}));
});
test('Overspent envelope cannot inflate unassigned spendable money',()=>{
 const b=B.createBudget({scope:'Test',date:'2027-01-03',balance:40000,envelopes:[env('a',10000),env('b',10000,true)]});
 const s=B.budgetSummary(B.addReview(b,{date:'2027-01-10',balance:25000,known:[{envelope:'a',amount:15000}]}));
 assert.equal(byId(s,'a'),-5000);assert.equal(s.unassigned,15000);assert.equal(s.available,0);
});
test('A correction that would invalidate later allocations is rejected immutably',()=>{
 const b=B.addReview(base(),review),s=B.budgetSummary(b),n=B.moveAllocation(b,{from:'plaisir',to:'essence',amount:byId(s,'plaisir')});
 const before=structuredClone(n);
 assert.throws(()=>B.correctForgotten(n,0,{envelope:'plaisir',amount:12000}));
 assert.deepEqual(n,before);
});
test('Budget UI exposes setup, review, protected envelopes and history without bank SDK or writes on render',async()=>{
 const {makeBudgetFlexUI}=await import('../v2/budget-flex-ui.mjs');
 let budget=null,writes=0;
 const view={addEventListener(){},querySelector(){return null}};
 const ui=makeBudgetFlexUI(view,{getBudget:()=>budget,commit:()=>writes++,today:()=> '2027-01-17',refresh:()=>{}});
 assert.match(ui.render(),/Solde bancaire total/);
 assert.match(ui.render(),/Protégée/);
 budget=B.addReview(base(),review);
 const html=ui.render();
 assert.match(html,/Calculer la répartition/);
 assert.match(html,/Reclasser sans double déduction/);
 assert.match(html,/Aucun accès bancaire en direct/);
 assert.doesNotMatch(html,/firebase|https?:\/\//i);
 assert.equal(writes,0);
});
