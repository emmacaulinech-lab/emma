// Generic household planner. The private catalogue is imported into the authenticated workspace.
export const START='2027-01-01';
export const parisToday=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
const utc=day=>new Date(day+'T12:00:00Z'),iso=d=>d.toISOString().slice(0,10);
export const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(utc(day).getTime())&&iso(utc(day))===day;
export const dayOffset=(day,n)=>{const d=utc(day);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((utc(b)-utc(a))/86400000);
const addMonths=(day,n)=>{const d=utc(day),date=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(date,last));return iso(d)};
const clean=(value,max=160)=>typeof value==='string'?value.trim().slice(0,max):'';
const validId=id=>typeof id==='string'&&/^couple-v1-[a-zA-Z0-9-]{1,60}$/.test(id);
export function validateConfig(raw){
 if(!raw||raw.format!=='emma-household-v1'||!validDay(raw.start)||!Array.isArray(raw.tasks)||!raw.tasks.length||raw.tasks.length>250)throw Error('Fichier Maison non valide.');
 const people={E:clean(raw.people?.E,40),B:clean(raw.people?.B,40)};
 if(!people.E||!people.B)throw Error('Les deux responsables sont nécessaires.');
 const seen=new Set(),tasks=raw.tasks.map(t=>{
  const id=t.id,title=clean(t.title),room=clean(t.room,80),method=clean(t.method,80)||room,owner=t.owner,frequency=t.frequency;
  if(!validId(id)||seen.has(id)||!title||!room||!['E','B','R','C'].includes(owner)||!(Number.isInteger(frequency)&&frequency>=1&&frequency<=365)&&!['LT','M','M2','M3','M6','V'].includes(frequency))throw Error('Tâche invalide ou dupliquée : '+title);
  seen.add(id);return {id,title,room,method,owner,frequency,firstOffset:Math.max(0,Math.min(31,Math.round(Number(t.firstOffset)||0))),duration:Math.max(1,Math.min(120,Math.round(Number(t.duration)||5)))};
 });
 const legacyCatalog=Array.isArray(raw.legacyCatalog)?raw.legacyCatalog.slice(0,500).map(t=>({id:clean(t.id,400),room:clean(t.room,80),title:clean(t.title),area:clean(t.area,80)})).filter(t=>t.id&&t.title):[];
 return {format:raw.format,start:raw.start,people,tasks,legacyCatalog};
}
export const isCoupleTask=id=>validId(id);
export const rooms=state=>[...new Set((state.config?.tasks||[]).map(t=>t.room))];
export const nameFor=(state,person)=>state.config?.people?.[person]||({E:'Personne 1',B:'Personne 2'}[person]);
const ownerFor=(task,day)=>task.owner==='C'?['E','B']:task.owner==='R'?(utc(day).getUTCDay()>=2&&utc(day).getUTCDay()<=5?['B']:['E']):[task.owner];
export function occurrenceKey(id,day,person='E'){return `${day}|${person}|${id}`;}
const taskKey=(t,p)=>p+'|'+t.id;
const cycleKey=(t,p)=>t.owner==='C'?taskKey(t,p):t.id;
export function isArchivedHomeBooking(row){return !!row&&!isCoupleTask(row.catalogId)&&row.room!=='Perso'&&(row.homeRotation||row.extraHome||String(row.id||'').startsWith('maison-')||['Cuisine','Salon','Chambre','Salle de bain','Toilettes','Entrée','Dressing','Chiens','Buanderie','Linge'].includes(row.room))&&!row.appointmentIds?.length&&!row.rendezVous;}
export const frequencyLabel=t=>typeof t.frequency==='number'?(t.frequency===1?'Tous les jours':t.frequency===7?'Chaque semaine':`Tous les ${t.frequency} jours`):({LT:'Lundi et jeudi',M:'Chaque mois',M2:'Tous les 2 mois',M3:'Tous les 3 mois',M6:'Tous les 6 mois',V:'3 fois par an · vacances'}[t.frequency]);
export const ownerLabel=(t,state)=>({E:nameFor(state,'E'),B:nameFor(state,'B'),C:'Chacun ses vêtements',R:nameFor(state,'B')+' mar.–ven. · '+nameFor(state,'E')+' sam.–lun.'}[t.owner]);
function completions(state,day){
 const map={},byId=new Map((state.config?.tasks||[]).map(t=>[t.id,t]));
 for(const [key,done] of Object.entries(state.done||{})){if(!done)continue;const [d,p,id]=key.split('|'),t=byId.get(id);if(!t||d>=day||!validDay(d))continue;const k=cycleKey(t,p);if(!map[k]||d>map[k])map[k]=d;}
 return map;
}
function nextDue(t,p,day,state,last){
 const start=state.config.start,previous=last[cycleKey(t,p)],f=t.frequency;
 if(f==='LT'){
  for(let n=0;n<8;n++){const d=dayOffset(day,-n);if(d<start)break;if([1,4].includes(utc(d).getUTCDay()))return !previous||previous<d?d:null;}
  return null;
 }
 if(f==='V'){
  const dates=Object.values(state.vacations||{}).flatMap(v=>Object.values(v||{})).filter(d=>validDay(d)&&d>=start&&d<=day).sort();
  return dates.find(d=>!previous||d>previous)||null;
 }
 if(!previous)return dayOffset(start,t.firstOffset||0);
 if(typeof f==='number')return dayOffset(previous,f);
 return addMonths(previous,f==='M'?1:Number(f.slice(1)));
}
function rowsFromPlan(day,state,includeDeferred=false){
 const plan=state.plans?.[day];if(!plan)return null;
 const byId=new Map((state.config?.tasks||[]).map(t=>[t.id,t]));
 return Object.values(plan.rows||{}).flatMap(row=>{
  const task=byId.get(row.id);if(!task||(!includeDeferred&&row.status==='deferred'))return [];
  return [{...task,person:row.person,date:day,key:occurrenceKey(task.id,day,row.person),status:row.status,due:row.due||day}];
 });
}
// Repeat intervals restart at actual completion. Only a single outstanding occurrence is carried forward.
function compute(day,state,last){
 if(!state.config||!validDay(day)||day<state.config.start)return [];
 const stored=rowsFromPlan(day,state);if(stored)return stored;
 const candidates=[];
 for(const t of state.config.tasks)for(const person of ownerFor(t,day)){
  const due=nextDue(t,person,day,state,last);if(!due||due>day||state.postponed?.[cycleKey(t,person)]>day)continue;
  const key=occurrenceKey(t.id,day,person);
  candidates.push({...t,person,date:day,key,due,status:'proposed'});
 }
 const out=[];
 for(const p of ['E','B']){
  const rows=candidates.filter(t=>t.person===p);
  const daily=rows.filter(t=>t.frequency===1);out.push(...daily);
  const rest=rows.filter(t=>t.frequency!==1);
  const restDay=[0,1].includes(utc(day).getUTCDay());
  // Urgent repeats first, and a modest extra workload. Large tasks preferentially on rest days for person E.
  const budget=p==='B'?55:restDay?65:20;
  const urgent=t=>diff(t.due,day)+(typeof t.frequency==='number'&&t.frequency<=4?10:0);
  rest.sort((a,b)=>urgent(b)-urgent(a)||a.firstOffset-b.firstOffset||a.id.localeCompare(b.id));
  const selected=[];let used=0;
  while(rest.length){
   // After selecting one task, favor work with the same tool or in the same room.
   rest.sort((a,b)=>{
    const score=t=>urgent(t)+(selected.some(s=>s.method===t.method)?4:selected.some(s=>s.room===t.room)?2:0);
    return score(b)-score(a)||a.id.localeCompare(b.id)
   });
   const t=rest.shift();
   if(p==='E'&&!restDay&&t.duration>=15)continue;
   if(used+t.duration>budget&&selected.length)continue;
   selected.push(t);used+=t.duration;
  }
  out.push(...selected);
 }
 return out;
}
export function forecasts(from,to,state,today=parisToday()){
 if(!state.config)return {};
 const start=state.config.start;
 let base=from>today?today:from;if(base<start)base=start;if(base>to)return {};
 // Month navigation far into the future is a projection, never recorded as actual completion.
 if(diff(base,to)>90)base=dayOffset(to,-90);
 const last=completions(state,base),out={};
 for(let day=base;day<=to;day=dayOffset(day,1)){
  const rows=compute(day,state,last);
  if(day>=from)out[day]=rows;
  for(const t of rows){const k=cycleKey(t,t.person);if(state.done?.[t.key]||(day>=today&&t.status!=='deferred'))last[k]=day;}
 }
 return out;
}
export function occurrences(day,state={},person='all',today=parisToday()){
 if(!state.config||day<state.config.start)return [];
 const rows=day>today?(forecasts(day,day,state,today)[day]||[]):compute(day,state,completions(state,day));
 return rows.filter(t=>person==='all'||t.person===person);
}
export function confirmedOccurrences(day,state,person='all'){
 return (rowsFromPlan(day,state)||[]).filter(t=>person==='all'||t.person===person);
}
export function confirmPlan(state,day,rows,excluded={}){
 if(!state.config||state.plans?.[day])return false;
 state.plans||={};state.postponed||={};
 const entries={};
 for(const t of rows){const chosen=excluded[t.key],deferred=typeof chosen==='string'&&validDay(chosen)&&chosen>day;
  entries[taskKey(t,t.person)]={id:t.id,person:t.person,due:t.due||day,status:deferred?'deferred':'accepted'};
  if(deferred)state.postponed[cycleKey(t,t.person)]=chosen;
 }
 state.plans[day]={rows:entries,closed:false};return true;
}
export function completeTask(state,task,checked){
 const entry=state.plans?.[task.date]?.rows?.[taskKey(task,task.person)];if(!entry||entry.status==='deferred')return false;
 state.done||={};state.done[task.key]=!!checked;entry.status=checked?'done':'accepted';return true;
}
export function closePlan(state,day){
 const plan=state.plans?.[day];if(!plan)return false;plan.closed=true;return true;
}
// Migration non destructive du Journal : le stockage versionné existant conserve les anciennes éditions.
// Ne jamais déplacer une zone professionnelle ni un rendez-vous. Les réalisations restent dans le journal.
export function archiveLegacyJournal(journal,cutoff=START){
 if(!journal||journal.maisonCoupleVersion===1)return null;
 const zones=Array.isArray(journal.zones)?journal.zones:[];
 const legacy=zones.filter(z=>z.typeDefaut!=='pro'&&!['Pro / Admin','Marketing','Voiture'].includes(z.nom));
 const ids=new Set(),archiveEntries=[];
 for(const z of legacy)for(const a of z.actions||[])for(const st of a.sousTaches||[]){ids.add(st.id);archiveEntries.push({zoneId:z.id,zoneNom:z.nom,actionId:a.id,actionNom:a.nom,tache:st});}
 // Voiture n'était pas classée dans Maison ; archiver seulement l'ancien nettoyage repris dans le nouveau catalogue.
 const remaining=zones.filter(z=>!legacy.includes(z)).map(z=>z.nom!=='Voiture'?z:{...z,actions:(z.actions||[]).map(a=>({...a,sousTaches:(a.sousTaches||[]).filter(st=>{if(!/nettoyer.*voiture/i.test(st.nom||''))return true;ids.add(st.id);archiveEntries.push({zoneId:z.id,zoneNom:z.nom,actionId:a.id,actionNom:a.nom,tache:st});return false})}))});
 const oldArchive=journal.archivesMaison||{},existing=new Set((oldArchive.taches||[]).map(x=>x.tache?.id));
 const archivedPlanning=[],planning={...journal.planning};
 for(const [date,blocks] of Object.entries(planning)){if(date<cutoff||!Array.isArray(blocks))continue;const done=journal.faitAujourdhui?.[date]||{};
 planning[date]=blocks.filter(b=>{const id=b.data?.sousTacheId||((b.source==='journal'||b.categorie==='maison')?b.data?.id:null)||b.sousTacheId||b.stId||b.sourceId||b.id;const rdv=b.rendezVous||(b.iconOverride==='📌'&&b.aClasser)||b.source==='planity'||b.typeElement==='planity'||['rdv','rendezVous','evenement'].includes(b.categorie);if(rdv||done[b.id]||done[id]||b.realiseA||b.realiseTimestamp)return true;if(ids.has(id)||b.categorie==='maison'){archivedPlanning.push({date,bloc:b});return false}return true});}
 const forced={...journal.tachesForcees},archivedForced=[];for(const [date,list] of Object.entries(forced))if(date>=cutoff&&Array.isArray(list))forced[date]=list.filter(x=>{if(!ids.has(x.sousTacheId))return true;archivedForced.push({date,tache:x});return false});
 return {...journal,zones:remaining,planning,tachesForcees:forced,archivesMaison:{...oldArchive,zonesCoupleV1:legacy,tachesForceesCoupleV1:archivedForced,taches:[...(oldArchive.taches||[]),...archiveEntries.filter(x=>!existing.has(x.tache.id))],planning:[...(oldArchive.planning||[]),...archivedPlanning]},maisonCoupleVersion:1,versionMaison:Math.max(4,Number(journal.versionMaison)||0)};
}

const el=(parent,tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;parent.append(n);return n};
const btn=(parent,txt,fn,active)=>{const b=el(parent,'button',txt);b.type='button';b.onclick=fn;if(active!==undefined)b.setAttribute('aria-pressed',String(active));return b};
export function householdStyle(){
 if(document.getElementById('household-couple-style'))return;
 const s=el(document.head,'style');s.id='household-couple-style';s.textContent=`
 .household-couple{font:500 14px/1.5 Nunito,sans-serif;color:#553b49;max-width:1100px;margin:auto;width:100%;box-sizing:border-box}
 .household-couple h1,.household-couple h2{color:#94566e;font-family:'Cormorant Garamond',Georgia,serif;margin:0}
 .household-couple h1{font-size:36px}.household-couple h2{font-size:25px}.household-couple p{margin:5px 0 12px;color:#806c77}
 .household-couple button{font:700 13px Nunito,sans-serif;border:1px solid #e1c4cf;padding:8px 12px;background:#fffafb;color:#80546a;border-radius:11px;cursor:pointer}
 .household-couple button[aria-pressed=true]{background:#ab6882;color:white;border-color:#ab6882}
 .household-couple .couple-toolbar{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin:14px 0}
 .household-couple input[type=date]{border:1px solid #e1c4cf;padding:7px;border-radius:9px;color:#553b49;background:white;max-width:100%}
 .household-couple .couple-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
 .household-couple .couple-panel{background:white;border:1px solid #eddbe3;border-radius:19px;padding:17px;min-width:0;box-shadow:0 6px 20px #8153670c;margin-bottom:12px}
 .household-couple .couple-panel.benjamin{border-color:#d4dfe8}.household-couple .benjamin h2{color:#5d7189}
 .household-couple .couple-group{font-weight:800;font-size:12px;color:#9a7487;margin:15px 0 4px}
 .household-couple label.couple-task{display:flex;align-items:flex-start;gap:9px;padding:9px 0;border-bottom:1px solid #f3e8ed;cursor:pointer;line-height:1.35}
 .household-couple input[type=checkbox]{accent-color:#b16f89;flex:0 0 18px;width:18px;height:18px;margin:0}
 .household-couple .couple-task:not(.couple-proposal):has(input:checked) span{text-decoration:line-through;color:#9b8991}
 .household-couple .couple-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:10px 0}
 .household-couple .couple-cal button{padding:7px 1px;min-width:0}.household-couple .couple-cal small{display:block;font-size:10px;font-weight:500;line-height:1.25}
 .household-couple .couple-cal .couple-weekday{text-align:center;color:#8a7280;font-size:11px;font-weight:700}
 .household-couple .couple-catalog-row{padding:8px 0;border-bottom:1px solid #f3e8ed;display:grid;gap:2px}.household-couple .couple-catalog-row small{color:#8a7280}
 .household-couple details{margin:8px 0}.household-couple summary{cursor:pointer;font-weight:700;}
 @media(max-width:600px){.household-couple .couple-grid{grid-template-columns:minmax(0,1fr)}.household-couple .couple-panel{padding:13px}.household-couple .couple-toolbar{gap:4px}.household-couple button{padding:7px 9px}}
 `;
}
// Keep print pages readable even when a week is dense: cards use measured text estimates,
// long days are split into consecutive cards rather than shrinking or omitting tasks.
export function buildPrintPages(result,from,to,person){
 const weekly=from!==to, width=weekly?43:90, limit=weekly?26:23;
 const chunks=[];
 const weight=t=>Math.max(1,Math.ceil((String(t.room).length+String(t.title).length+3)/width));
 for(let day=from;day<=to;day=dayOffset(day,1)){
  const rows=(result[day]||[]).filter(t=>t.person===person);
  if(!rows.length){chunks.push({day,part:0,rows:[],units:4});continue;}
  let part=0,units=3,items=[];
  for(const task of rows){
   const cost=weight(task);
   if(items.length&&units+cost>limit){chunks.push({day,part:part++,rows:items,units});items=[];units=3;}
   items.push(task);units+=cost;
  }
  chunks.push({day,part,rows:items,units});
 }
 const lines=[];
 for(let i=0;i<chunks.length;i+=weekly?2:1){
  const cards=chunks.slice(i,i+(weekly?2:1));
  lines.push({cards,units:Math.max(...cards.map(x=>x.units))+1});
 }
 const pages=[];let current=[],height=0;
 for(const line of lines){
  if(current.length&&height+line.units>(weekly?28:24)){pages.push(current);current=[];height=0;}
  current.push(line.cards);height+=line.units;
 }
 if(current.length)pages.push(current);
 return pages;
}
function printPlan(state,from,to,person){
 const result=forecasts(from,to,state),weekly=from!==to, pages=buildPrintPages(result,from,to,person);
 const node=el(document.body,'section',null,'household-print');
 const dateLabel=day=>utc(day).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
 const headingDate=day=>utc(day).toLocaleDateString('fr-FR',{weekday:'long',timeZone:'UTC'});
 const shortDate=day=>utc(day).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',timeZone:'UTC'}).replace('.','');
 for(let i=0;i<pages.length;i++){
  const sheet=el(node,'article',null,'hp-sheet '+(weekly?'hp-week':'hp-day'));
  const mast=el(sheet,'header',null,'hp-mast');
  el(mast,'span','EMMA OS / MAISON','hp-brand');
  el(mast,'span',weekly?dateLabel(from)+' – '+dateLabel(to):dateLabel(from),'hp-range');
  el(sheet,'h1',weekly?'La semaine de '+nameFor(state,person):'Planning de '+nameFor(state,person));
  const subtitle=el(sheet,'div',null,'hp-subtitle');
  el(subtitle,'span',weekly?'Planning hebdomadaire':'Planning du jour');
  if(pages.length>1)el(subtitle,'span','Page '+(i+1)+' / '+pages.length);
  for(const cards of pages[i]){
   const line=el(sheet,'div',null,'hp-row');
   for(const chunk of cards){
    const card=el(line,'section',null,'hp-card');
    const header=el(card,'header',null,'hp-card-head');
    el(header,'h2',headingDate(chunk.day)+(chunk.part?' · suite':''));
    el(header,'span',shortDate(chunk.day),'hp-date');
    if(!state.plans?.[chunk.day])el(card,'p','Prévision','hp-preview');
    if(!chunk.rows.length)el(card,'p','Aucune tâche prévue','hp-empty');
    for(const task of chunk.rows){
     const row=el(card,'div',null,'hp-task');
     const check=el(row,'span',state.done?.[task.key]?'✓':'','hp-check');
     check.setAttribute('aria-label',state.done?.[task.key]?'Faite':'À cocher');
     const label=el(row,'span',null,'hp-label');
     el(label,'span',task.room+' · ','hp-room');el(label,'span',task.title);
    }
   }
  }
  const notes=el(sheet,'section',null,'hp-notes');
  el(notes,'h2','Notes / À reporter');
  el(notes,'div',null,'hp-writing-line');el(notes,'div',null,'hp-writing-line');
 }
 const style=el(document.head,'style');style.textContent=`
 .household-print{display:none}
 @media print{
  @page{size:A4 portrait;margin:12mm}
  html,body{background:white!important;overflow:visible!important;height:auto!important;margin:0!important;padding:0!important}
  body>*:not(.household-print){display:none!important}
  .household-print{display:block!important;background:white;color:#263342;font:10.5pt/1.35 Arial,sans-serif;width:100%;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .household-print *{box-sizing:border-box}
  .household-print .hp-sheet{break-after:page;page-break-after:always}
  .household-print .hp-sheet:last-child{break-after:auto;page-break-after:auto}
  .household-print .hp-mast{display:flex;align-items:center;justify-content:space-between;gap:6mm;padding-bottom:3mm;border-bottom:.25mm solid #d6dfde}
  .household-print .hp-brand{font-size:9pt;letter-spacing:1.6pt;color:#31536a;white-space:nowrap}
  .household-print .hp-range{font-size:9pt;color:#63717b;text-align:right}
  .household-print h1{font:400 23pt/1.18 Georgia,serif;color:#273d4c;margin:4mm 0 1.4mm}
  .household-print .hp-subtitle{display:flex;justify-content:space-between;font-size:9pt;color:#63717b;margin-bottom:5mm}
  .household-print .hp-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm;margin-bottom:4mm;break-inside:avoid;page-break-inside:avoid}
  .household-print .hp-day .hp-row{grid-template-columns:1fr}
  .household-print .hp-card{border:.25mm solid #d6dfde;border-top:.9mm solid #7e9a98;padding:3mm 3.5mm 2mm;min-width:0;break-inside:avoid;page-break-inside:avoid}
  .household-print .hp-card-head{display:flex;gap:2mm;align-items:baseline;justify-content:space-between;margin-bottom:2mm;color:#304d4b}
  .household-print .hp-card h2{font:600 11pt/1.3 Arial,sans-serif;text-transform:capitalize;margin:0}
  .household-print .hp-date{font-size:9pt;color:#637674;white-space:nowrap;text-transform:uppercase}
  .household-print .hp-preview,.household-print .hp-empty{font-size:9pt;color:#637674;margin:0 0 2mm}
  .household-print .hp-task{display:flex;align-items:flex-start;gap:3mm;padding:2mm 0;border-bottom:.2mm solid #e6ebeb;break-inside:avoid;page-break-inside:avoid;min-height:8mm}
  .household-print .hp-task:last-child{border-bottom:0}
  .household-print .hp-check{flex:0 0 4.8mm;width:4.8mm;height:4.8mm;border:.35mm solid #587673;border-radius:.5mm;color:#304d4b;font:600 11pt/4mm Arial,sans-serif;text-align:center;margin-top:.2mm}
  .household-print .hp-label{flex:1;overflow-wrap:anywhere;min-width:0}
  .household-print .hp-room{color:#586c6c;font-size:9.5pt}
  .household-print .hp-day .hp-task{padding:3mm 0;gap:4mm;font-size:12pt;min-height:10mm}
  .household-print .hp-day .hp-check{flex-basis:5.5mm;width:5.5mm;height:5.5mm;font-size:12pt;line-height:4.8mm}
  .household-print .hp-notes{margin-top:4mm;border:.25mm dashed #9eafab;padding:3mm 4mm;break-inside:avoid;page-break-inside:avoid}
  .household-print .hp-notes h2{font:600 9pt/1.3 Arial,sans-serif;color:#47615f;letter-spacing:.7pt;text-transform:uppercase;margin:0 0 2mm}
  .household-print .hp-writing-line{height:6mm;border-bottom:.25mm solid #d6dfde}
 }`;
 const cleanup=()=>{node.remove();style.remove()};
 window.addEventListener('afterprint',cleanup,{once:true});
 try{window.print()}catch(e){cleanup();throw e;}
}
export function renderPersonChecklist(parent,{day,state,person,onCheck,ui,rows,preview=false,redraw}){
 rows=(rows||occurrences(day,state,person)).filter(t=>t.person===person);
 const checked=rows.filter(t=>state.done?.[t.key]).length;
 const panel=el(parent,'section',null,'couple-panel '+(person==='B'?'benjamin':''));
 el(panel,'h2',nameFor(state,person));el(panel,'p',preview?rows.length+' tâches proposées · durées indicatives':checked+' / '+rows.filter(t=>t.status!=='deferred').length+' tâches faites');
 if(!rows.length)el(panel,'p','Aucune tâche prévue.');
 const grouped=new Map();
 for(const task of rows){const group=task.method!==task.room?task.method:task.room;if(!grouped.has(group))grouped.set(group,[]);grouped.get(group).push(task);}
 for(const [group,tasks] of grouped){
  el(panel,'div',group,'couple-group');
  for(const task of tasks){
   const line=el(panel,'label',null,'couple-task'+(preview?' couple-proposal':'')),check=el(line,'input');check.type='checkbox';
   check.checked=preview?!ui.excluded?.[task.key]:!!state.done?.[task.key];
   check.disabled=!preview&&(task.status==='deferred'||!state.plans?.[day]||day>parisToday());
   check.onchange=()=>{if(preview){ui.excluded||={};if(check.checked)delete ui.excluded[task.key];else ui.excluded[task.key]=dayOffset(day,1);redraw();}else onCheck(task,check.checked);};
   const label=el(line,'span',(group===task.room?'':task.room+' · ')+task.title+(preview?' · '+task.duration+' min env.'+(task.due<day?' · À rattraper':''):task.status==='deferred'?' · Reportée':task.due<day?' · À rattraper':''));
   if(preview&&ui.excluded?.[task.key]){
    const dates=el(panel,'label','Reproposer à partir du ');
    const date=el(dates,'input');date.type='date';date.min=dayOffset(day,1);date.value=ui.excluded[task.key];date.onchange=()=>{if(validDay(date.value)&&date.value>day)ui.excluded[task.key]=date.value;else date.value=ui.excluded[task.key]};
   }
  }
 }
 return panel;
}
export function renderHouseholdView(root,options){
 const {state,ui,onCheck,onVacation,onImport,onConfirm,onClose,onEdit,archive,syncStatus}=options;
 householdStyle();root.classList.add('household-couple');root.replaceChildren();
 const redraw=()=>renderHouseholdView(root,options);
 el(root,'h1','Maison à deux');
 if(!state.config){
  const panel=el(root,'section',null,'couple-panel');el(panel,'h2','Importer le nouveau planning');el(panel,'p','Choisis le fichier de catalogue. Les tâches seront enregistrées dans ton compte privé, jamais dans le code public.');
  const file=el(panel,'input');file.type='file';file.accept='.json,application/json';
  const status=el(panel,'p',ui.importStatus||'');
  file.onchange=async()=>{try{const selected=file.files[0];if(!selected)return;if(selected.size>300000)throw Error('Fichier trop volumineux.');const config=validateConfig(JSON.parse(await selected.text()));if(!confirm('Importer '+config.tasks.length+' tâches et archiver l’ancien catalogue Maison ?'))return;await onImport(config)}catch(e){status.textContent=e.message||'Import impossible.'}};
  if(syncStatus)el(panel,'p',syncStatus);return;
 }
 const day=ui.day||state.config.start,month=day.slice(0,7);
 el(root,'p',state.config.people.E+' et '+state.config.people.B+' · '+state.config.tasks.length+' tâches actives');
 const nav=el(root,'nav',null,'couple-toolbar');
 for(const [key,label] of [['plan','Planning'],['catalog','Catalogue'],['vacations','Vacances'],['archive','Archives']])btn(nav,label,()=>{ui.tab=key;redraw()},(ui.tab||'plan')===key);
 if(syncStatus)el(root,'p',syncStatus);
 if(ui.tab==='catalog'){
  const panel=el(root,'section',null,'couple-panel');el(panel,'h2','Catalogue modifiable');
  const current=state.config.tasks.find(t=>t.id===ui.editId),form=el(panel,'div',null,'couple-catalog-row');
  const field=(title,value,type='text')=>{const label=el(form,'label',title+' '),input=el(label,'input');input.type=type;input.value=value??'';return input};
  const title=field('Tâche',current?.title),room=field('Pièce',current?.room),method=field('Regroupement',current?.method),duration=field('Minutes estimées',current?.duration||5,'number');
  const select=(title,choices,value)=>{const label=el(form,'label',title+' '),s=el(label,'select');for(const [v,l] of choices){const option=el(s,'option',l);option.value=v;}s.value=String(value);return s};
  const owner=select('Responsable',[['E',nameFor(state,'E')],['B',nameFor(state,'B')],['R','Rotation mar.–ven. / sam.–lun.'],['C','Chacun']],current?.owner||'E');
  const frequency=select('Fréquence',[...[1,2,3,4,7,10,14,15,21,30].map(n=>[n,frequencyLabel({frequency:n})]),...['LT','M','M2','M3','M6','V'].map(f=>[f,frequencyLabel({frequency:f})])],current?.frequency||1);
  const status=el(form,'p','');
  btn(form,current?'Enregistrer la modification':'Ajouter une tâche',()=>{try{const entry={id:current?.id||'couple-v1-'+crypto.randomUUID(),title:title.value,room:room.value,method:method.value,owner:owner.value,frequency:/^\d+$/.test(frequency.value)?Number(frequency.value):frequency.value,duration:Number(duration.value),firstOffset:current?.firstOffset??Math.max(0,Math.min(31,diff(state.config.start,parisToday())))};const config=validateConfig({...state.config,tasks:[...state.config.tasks.filter(t=>t.id!==entry.id),entry]});ui.editId=null;onEdit(config)}catch(e){status.textContent=e.message}});
  if(current)btn(form,'Annuler',()=>{ui.editId=null;redraw()});
  for(const r of rooms(state)){
   const section=el(root,'section',null,'couple-panel');el(section,'h2',r);
   for(const t of state.config.tasks.filter(t=>t.room===r)){const row=el(section,'div',null,'couple-catalog-row');el(row,'strong',t.title);el(row,'small',frequencyLabel(t)+' · '+ownerLabel(t,state)+' · '+t.duration+' min env.');const actions=el(row,'div',null,'couple-toolbar');btn(actions,'Modifier',()=>{ui.editId=t.id;redraw();root.scrollIntoView({block:'start'})});btn(actions,'Archiver',()=>{if(confirm('Archiver cette tâche ? Son historique sera conservé.'))onEdit({...state.config,tasks:state.config.tasks.filter(x=>x.id!==t.id)},t)});}
  }return;
 }
 if(ui.tab==='archive'){const panel=el(root,'section',null,'couple-panel');el(panel,'h2','Anciennes tâches');el(panel,'p','Hors du nouveau planning. Les réalisations passées restent conservées.');
  for(const [title,entries] of archive()){const d=el(panel,'details');el(d,'summary',title+' · '+entries.length);for(const entry of entries)el(d,'div',entry,'couple-catalog-row');}return;}
 if(ui.tab==='vacations'){
  const panel=el(root,'section',null,'couple-panel');el(panel,'h2','Entretien pendant les vacances');el(panel,'p','Choisis trois dates de vacances. Les tâches concernées seront proposées à ces dates.');
  const controls=el(panel,'div',null,'couple-toolbar'),year=ui.year||Number(day.slice(0,4));btn(controls,'‹',()=>{ui.year=year-1;redraw()});el(controls,'strong',String(year));btn(controls,'›',()=>{ui.year=year+1;redraw()});
  for(let i=1;i<=3;i++){const label=el(panel,'label','Période '+i+' '),input=el(label,'input');input.type='date';input.min=year+'-01-01';input.max=year+'-12-31';input.value=state.vacations?.[year]?.[i]||'';input.onchange=()=>{if(input.value&&Object.entries(state.vacations?.[year]||{}).some(([k,v])=>k!==String(i)&&v===input.value)){input.setCustomValidity('Choisis trois dates différentes.');input.reportValidity();input.value=state.vacations?.[year]?.[i]||'';input.setCustomValidity('');return;}onVacation(year,i,input.value)};el(panel,'div');}return;
 }
 const dateBar=el(root,'div',null,'couple-toolbar');
 const move=m=>{const d=utc(month+'-01');d.setUTCMonth(d.getUTCMonth()+m);ui.day=iso(d);redraw()};
 btn(dateBar,'‹',()=>move(-1));el(dateBar,'h2',utc(month+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}));btn(dateBar,'›',()=>move(1));btn(dateBar,'Aujourd’hui',()=>{ui.day=parisToday()<state.config.start?state.config.start:parisToday();redraw()});
 const cal=el(root,'div',null,'couple-cal');for(const w of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])el(cal,'span',w,'couple-weekday');
 const first=utc(month+'-01'),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate(),projected=forecasts(month+'-01',month+'-'+String(last).padStart(2,'0'),state);
 for(let i=0;i<(first.getUTCDay()+6)%7;i++)el(cal,'span');
 for(let n=1;n<=last;n++){const d=month+'-'+String(n).padStart(2,'0'),all=projected[d]||[],count=p=>all.filter(t=>t.person===p&&!state.done?.[t.key]).length,b=btn(cal,String(n),()=>{ui.day=d;redraw()},d===day);el(b,'small','E '+count('E')+' · B '+count('B'));b.title=d;}
 el(root,'h2',utc(day).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}));
 const plan=state.plans?.[day],preview=!plan&&day>=state.config.start,rows=plan?rowsFromPlan(day,state,true):occurrences(day,state);
 el(root,'p',plan?(plan.closed?'Bilan enregistré · les tâches non faites seront reproposées.':'Planning validé · coche les tâches réellement faites.'):(day<state.config.start?'Le planning n’a pas encore commencé.':'Proposition du jour · décoche ce qui n’est pas faisable, puis valide.'));
 const persons=el(root,'div',null,'couple-toolbar');for(const [p,label] of [['all','Tous les deux'],['E',nameFor(state,'E')],['B',nameFor(state,'B')]])btn(persons,label,()=>{ui.person=p;redraw()},(ui.person||'all')===p);
 const grid=el(root,'div',null,'couple-grid');for(const p of ['E','B'])if(!ui.person||ui.person==='all'||ui.person===p)renderPersonChecklist(grid,{day,state,person:p,onCheck,ui,rows,preview,redraw});
 const actions=el(root,'div',null,'couple-toolbar');
 if(preview&&day<=parisToday())btn(actions,'Valider le planning du jour',()=>onConfirm(day,rows,ui.excluded||{}));
 if(plan&&!plan.closed&&day<=parisToday())btn(actions,'Terminer le bilan du jour',()=>{if(confirm('Les tâches non cochées seront reproposées selon leur priorité. Enregistrer le bilan ?'))onClose(day)});
 btn(actions,'Imprimer '+nameFor(state,'B')+' · jour',()=>printPlan(state,day,day,'B'));
 btn(actions,'Imprimer '+nameFor(state,'B')+' · semaine',()=>{const monday=dayOffset(day,-((utc(day).getUTCDay()+6)%7));printPlan(state,monday,dayOffset(monday,6),'B')});
}
