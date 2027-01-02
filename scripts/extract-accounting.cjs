/*
 * Offline extraction from the public legacy code committed in the same project.
 * Does not load Firebase, execute the application or read personal data.
 * This is a candidate, not an automatic production migration.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
let acorn;try{acorn=require('acorn')}catch{acorn=require('internal/deps/acorn/acorn/dist/acorn')}
const source=process.argv[2]||'app-core.js',output=process.argv[3]||'v2/accounting';
const src=fs.readFileSync(source,'utf8'),ast=acorn.parse(src,{ecmaVersion:'latest',locations:true});
const entries=[],map=new Map;
for(const n of ast.body){
 let names=[];if(n.type==='FunctionDeclaration') names=[n.id.name];else if(n.type==='VariableDeclaration')names=n.declarations.flatMap(d=>d.id.type==='Identifier'?[d.id.name]:[]);
 if(!names.length)continue;
 const entry={names,n,line:n.loc.start.line,size:n.end-n.start};
 entries.push(entry);for(const name of names)map.set(name,entry);
}
// Explicit boundary between accounting and unrelated workflows or real side effects.
const boundaries=new Set(['DB','PARAMS','emmaMicroFrame','auth','db','storage','firebaseConfig','facturationApp','facturationAuth','facturationDb','banquePersoApp','banquePersoAuth','banquePersoDb','currentUser','userRef','chargementReussi','chargementInitialEnCours','emmaValidatedUid','emmaOpenedUid','emmaLoginInProgress','saveAll','sauvegarderChampSeul','sauvegarderChampsComptabiliteEmma','saveParams','loadAll','doLogin','doLogout','goHub','goModule','renderHubOverview','renderGlowAccueil','renderJournalModule','renderMaisonModule','syncAgendaVersJournal','getToutesNotifications','setEmmaNav','appliquerSessionEmma','migrerEmmaVersDocumentsSepares','actualiserPlanningAutomatiqueEmma','saveJournal','renderComptaCard','renderHubPlanningMini','ensureJournalData','appliquerRoutinesFixesEmma','synchroniserNotificationsPlanningEmma','ouvrirAssistantEmma','ajouterMessageAssistantEmma','fetchIAAvecLoaderEmma','afficherEmmaReflechit','cacherEmmaReflechit','sauvegarderAgendaImporte']);
function refs(n,par,key,found=new Set()){
 if(!n||typeof n!=='object')return found;
 if(n.type==='Identifier'){
  if(par?.type==='MemberExpression' && key==='property'&&!par.computed)return found;
  if((par?.type==='Property'||par?.type==='MethodDefinition')&&key==='key'&&!par.computed&&!par.shorthand)return found;
  if(par?.type==='VariableDeclarator'&&key==='id'||par?.type==='FunctionDeclaration'&&key==='id')return found;
  found.add(n.name);return found;
 }
 for(const [k,v] of Object.entries(n)){if(['loc','start','end'].includes(k))continue;if(Array.isArray(v))for(const x of v)refs(x,n,k,found);else if(v&&typeof v==='object')refs(v,n,k,found)}
 return found;
}
const roots=entries.filter(x=>x.line>=3497&&x.line<11077&&!x.names.some(name=>boundaries.has(name)));
for(const name of ['applyParamsToUI','enregistrerSoldeInitial','updateParam'])if(map.has(name))roots.push(map.get(name));
let chosen=new Set(roots),blocked=new Set,queue=[...chosen];
while(queue.length){const e=queue.shift();for(const name of refs(e.n)){if(boundaries.has(name)){blocked.add(name);continue}const other=map.get(name);if(other&&!chosen.has(other)){chosen.add(other);queue.push(other)}}}
const arr=[...chosen].sort((a,b)=>a.n.start-b.n.start);
if(arr.some(e=>e.names.some(n=>/^(?:seedJournalZones|DB|PARAMS|firebaseConfig|.*Glow.*|.*Maison.*)$/.test(n))))throw Error('Unexpected non-accounting declaration selected.');
const safeFunctions=['caNet','redevanceAcomptesSas','redevDeposee','redevDue','tvaCollectee','tvaDed','tvaNette','semainesDuMois','inSem','calculerTvaBanque','fa','fm','inM','dm','prevMois','nextMoisStr','totalSalaireDu','montantVerseSalaireFixesEmma'];
for(const name of safeFunctions)if(!map.has(name)||!chosen.has(map.get(name)))throw Error('Missing accounting formula '+name);
const header='// GENERATED CANDIDATE. Exact declarations from the legacy accounting code.\n// Not connected to production. Only the read-only comparison API is exported.\nexport function createAccountingCandidate(input={}){\n'+
'  const copy=x=>structuredClone(x);\n  const DB=copy({caisse:[],banque:[],fixes:[],chargesLissees:[],variables:[],salaires:[],semainesPerso:{},prestations:[],salairePlan:{},conseilsFinanciersIgnores:[],apprentissageRapprochements:[],boutique:{produits:[],lots:[],ventes:[],cadeaux:[]},...input.state});\n'+
'  const PARAMS=copy(input.params||{});\n  const emmaMicroFrame=input.mode==="micro";\n  const window=Object.freeze({emmaMicroSasDeposits:copy(input.sasDeposits||[])});\n  const userRef=null,currentUser=null,auth=null,db=null,storage=null,chargementReussi=false;\n'+
'  function blockedOperation(){throw Error("Opération interdite dans la préversion comptable isolée.");}\n  const localStorage=Object.freeze({getItem:()=>null,setItem:blockedOperation,removeItem:blockedOperation,clear:blockedOperation});\n'+
[...boundaries].filter(n=>!['DB','PARAMS','emmaMicroFrame','userRef','currentUser','auth','db','storage','chargementReussi'].includes(n)).map(n=>'  const '+n+'=blockedOperation;').join('\n')+'\n';
const body=arr.map(e=>src.slice(e.n.start,e.n.end)).join('\n\n');
const footer='\nDB_FACTURES=copy(input.invoices||[]);\nreturn Object.freeze(Object.fromEntries(['+safeFunctions.map(n=>'["'+n+'",'+n+']').join(',')+']));\n}\n';
const generated=header+body+footer;
acorn.parse(generated,{ecmaVersion:'latest',sourceType:'module'});
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'controller.candidate.mjs'),generated);
const summary={sourceSHA256:crypto.createHash('sha256').update(src).digest('hex'),legacyBytes:Buffer.byteLength(src),candidateBytes:Buffer.byteLength(generated),declarations:arr.length,dependencyBoundaries:[...blocked].sort(),sourceRanges:arr.map(e=>({names:e.names,start:e.line,end:e.n.loc.end.line})),testedFunctions:safeFunctions,notIncluded:['Firebase initialization/authentication and production writes','old Glow and House seeds','Journal synchronization','original top-level event wiring','separate micro UI and external bank personal integration']};
fs.writeFileSync(path.join(output,'extraction-report.json'),JSON.stringify(summary,null,2));
console.log(JSON.stringify({legacyBytes:summary.legacyBytes,candidateBytes:summary.candidateBytes,declarations:arr.length,boundaries:summary.dependencyBoundaries,percentReduction:Math.round((1-summary.candidateBytes/summary.legacyBytes)*100)},null,2));

// A smaller executable kernel, composed of the original calculation declarations
// and their static dependencies only. No UI, no Firebase initialization.
const pureBoundary=new Set(['DB','PARAMS','emmaMicroFrame','DB_FACTURES','window']);
const pure=new Set(safeFunctions.map(n=>map.get(n)));const pending=[...pure];
while(pending.length){
 const e=pending.shift();
 for(const n of refs(e.n)){
  if(pureBoundary.has(n))continue;
  const dep=map.get(n);if(dep&&!pure.has(dep)){
   if(boundaries.has(n)||dep.line<3497||dep.line>=11077)throw Error('Unexpected non-calculation dependency: '+n);
   pure.add(dep);pending.push(dep);
  }
 }
}
const kernel= '// Generated from exact original formulas; requires explicit user-provided parameters.\nexport function accountingKernel(input={}){\n'+
' const DB=structuredClone({caisse:[],banque:[],fixes:[],salaires:[],semainesPerso:{},...input.state});\n const PARAMS=structuredClone(input.params||{});\n const DB_FACTURES=structuredClone(input.invoices||[]);\n const emmaMicroFrame=input.mode==="micro";\n const window=Object.freeze({emmaMicroSasDeposits:structuredClone(input.sasDeposits||[])});\n'+
[...pure].sort((a,b)=>a.n.start-b.n.start).map(e=>src.slice(e.n.start,e.n.end)).join('\n\n')+'\n return Object.freeze({'+safeFunctions.join(',')+'});\n}\n';
acorn.parse(kernel,{ecmaVersion:'latest',sourceType:'module'});
fs.writeFileSync(path.join(output,'kernel.mjs'),kernel);
console.log('Calculation-only kernel: '+Buffer.byteLength(kernel)+' bytes');
// Preserve the original micro transaction transformation functions separately.
// They are exposed on clones in a sandbox without any transaction or Firebase client.
const microPath=process.argv[4]||path.join(path.dirname(source),'micro-accounting.js');
const micro=fs.readFileSync(microPath,'utf8'),ma=acorn.parse(micro,{ecmaVersion:'latest',locations:true});
const scope=ma.body.find(n=>n.type==='ExpressionStatement'&&n.expression.type==='CallExpression')?.expression.callee.body.body;
if(!scope)throw Error('Micro accounting scope not found');
const want=['rentActivity','bankFields','bankIds','linkedCashIds','resetCashLink','recalcCharge','removeMissingChargeLinks','removeBankMovement','applyBankInvoice','canReturnAdminInvoice','returnAdminInvoiceToDraft'];
const microDecl=new Map();
for(const n of scope){if(n.type==='FunctionDeclaration')microDecl.set(n.id.name,n);else if(n.type==='VariableDeclaration')for(const d of n.declarations)if(d.id.type==='Identifier')microDecl.set(d.id.name,n)}
for(const n of want)if(!microDecl.has(n))throw Error('Missing Micro transformation '+n);
const normalize=map.get('normalizeNom');if(!normalize)throw Error('Missing normalizeNom');
const microKernel='// Exact legacy banking transformations; inputs cloned, never persisted.\n'+src.slice(normalize.n.start,normalize.n.end)+'\n'+[...new Set(want.map(n=>microDecl.get(n)))].sort((a,b)=>a.start-b.start).map(n=>micro.slice(n.start,n.end)).join('\n\n')+
'\nexport function previewBankRemoval(input,id){const ledger=structuredClone(input);const removed=removeBankMovement(ledger,id);return {ledger,removed};}\n'+
'export function previewMissingLinks(input){const ledger=structuredClone(input);const count=removeMissingChargeLinks(ledger);return {ledger,count};}\n'+
'export function previewInvoiceLink(input,invoiceMonth,row,number){const ledger=structuredClone(input),invoiceSource=input===invoiceMonth?ledger:structuredClone(invoiceMonth);const link=applyBankInvoice(ledger,invoiceSource,structuredClone(row),number);return {ledger,invoiceSource,link};}\n'+
'export function previewReturnInvoice(input,number,draftId){const data=structuredClone(input);returnAdminInvoiceToDraft(data,number,draftId);return data;}\n';
acorn.parse(microKernel,{ecmaVersion:'latest',sourceType:'module'});fs.writeFileSync(path.join(output,'micro-kernel.mjs'),microKernel);
console.log('Micro transformations: '+Buffer.byteLength(microKernel)+' bytes');
