import test from 'node:test';
import assert from 'node:assert/strict';
import {validateConfig,occurrences,forecasts,confirmPlan,confirmedOccurrences,completeTask,closePlan,archiveLegacyJournal} from '../modules/household-plan.mjs';
const task=(id,owner,frequency,firstOffset=0,method='Group',duration=5)=>({id:'couple-v1-'+id,title:'Task '+id,room:'Room',method,owner,frequency,firstOffset,duration});
const state=()=>({config:validateConfig({format:'emma-household-v1',start:'2027-01-01',people:{E:'A',B:'B'},tasks:[task('daily','R',1),task('week','B',7),task('individual','C',2),task('rare','E','M6',14,'Room',20),task('vacation','E','V')]}),plans:{},done:{}});
test('private import validation and individual rotation',()=>{
 const s=state();assert.equal(s.config.tasks.length,5);
 assert.equal(occurrences('2027-01-01',s,'all','2027-01-01').find(x=>x.id.endsWith('daily')).person,'B');
 assert.equal(occurrences('2027-01-02',s,'all','2027-01-02').find(x=>x.id.endsWith('daily')).person,'E');
 assert.equal(occurrences('2027-01-01',s,'all','2027-01-01').filter(x=>x.id.endsWith('individual')).length,2);
 assert.throws(()=>validateConfig({...s.config,tasks:[s.config.tasks[0],s.config.tasks[0]]}));
});
test('morning deferral, evening completion and actual next recurrence',()=>{
 const s=state(),d='2027-01-01',rows=occurrences(d,s,'all',d);
 const wk=rows.find(x=>x.id.endsWith('week'));
 confirmPlan(s,d,rows,{[wk.key]:'2027-01-03'});
 assert(!confirmedOccurrences(d,s).some(x=>x.id===wk.id));
 assert(!occurrences('2027-01-02',s,'all','2027-01-02').some(x=>x.id===wk.id));
 const later=occurrences('2027-01-03',s,'all','2027-01-03'),retry=later.find(x=>x.id===wk.id);assert(retry);
 confirmPlan(s,'2027-01-03',later);assert(completeTask(s,retry,true));closePlan(s,'2027-01-03');
 assert(!occurrences('2027-01-09',s,'all','2027-01-09').some(x=>x.id===wk.id));
 assert(occurrences('2027-01-10',s,'all','2027-01-10').some(x=>x.id===wk.id));
});
test('not done returns next day; long-cycle first occurrence and vacation',()=>{
 const s=state(),d='2027-01-01';confirmPlan(s,d,occurrences(d,s,'all',d));closePlan(s,d);
 assert(occurrences('2027-01-02',s,'all','2027-01-02').some(x=>x.id.endsWith('week')));
 const p=forecasts(d,'2027-01-31',s,d);assert(Object.values(p).flat().some(x=>x.id.endsWith('rare')));
 s.vacations={2027:{1:'2027-01-16'}};assert(occurrences('2027-01-16',s,'all','2027-01-16').some(x=>x.id.endsWith('vacation')));
});
test('legacy history archived without deleting appointments',()=>{
 const j={zones:[{id:'p',nom:'Pro / Admin',typeDefaut:'pro',actions:[]},{id:'z',nom:'Cuisine',actions:[{id:'a',sousTaches:[{id:'k',nom:'Test'}]}]}],planning:{'2027-01-02':[{id:'1',data:{sousTacheId:'k'},categorie:'maison'},{id:'2',source:'planity',categorie:'maison'}],'2026-12-30':[{id:'old',sousTacheId:'k'}]},archivesMaison:{taches:[{tache:{id:'old'}}],planning:[]}};
 const next=archiveLegacyJournal(j);assert.equal(next.zones.length,1);assert.equal(next.archivesMaison.taches.length,2);assert.equal(next.planning['2027-01-02'].length,1);assert.equal(next.planning['2026-12-30'].length,1);assert.equal(j.zones.length,2);assert.equal(archiveLegacyJournal(next),null);
});
