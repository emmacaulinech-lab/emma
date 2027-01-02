// Read-only utility: intended for integration into the authenticated legacy workspace
// after security review. Do not initialize a production Firebase session in the preview.
const COLLECTIONS=['modules','data','settings','factures'];
const accountingModule=id=>/^(?:comptabilite|boutique|agenda|micro-|microAccounting(?:Settings|-\d{4}-\d{2})|microInvoiceCounter-\d{4}|microPlanitySasDeposits|microPreparation)/.test(id)&&!id.startsWith('essai-');
const ownsDocument=(collection,id)=>collection==='modules'?accountingModule(id):collection==='data'?['main','caisse_virtuelle','micro-caisse_virtuelle'].includes(id):collection==='settings'?['params','micro-params'].includes(id):collection==='factures';
function canonical(value){if(value===null||typeof value!=='object')return value;if(Array.isArray(value))return value.map(canonical);return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));}
export const stableJson=value=>JSON.stringify(canonical(value));
export async function checksum(value){const bytes=new TextEncoder().encode(stableJson(value)),hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function serialize(value){
 if(value===null||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(serialize);
 if(typeof value.toMillis==='function'&&typeof value.seconds==='number')return {__firestoreType:'timestamp',seconds:value.seconds,nanoseconds:value.nanoseconds};
 if(typeof value.latitude==='number'&&typeof value.longitude==='number')return {__firestoreType:'geopoint',latitude:value.latitude,longitude:value.longitude};
 if(typeof value.path==='string'&&value.firestore)return {__firestoreType:'reference',path:value.path};
 if(typeof value.toBase64==='function')return {__firestoreType:'bytes',base64:value.toBase64()};
 return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,serialize(v)]));
}
/** The reader must list actual documents from the server with the current user's own
 * reference. Every failed collection aborts the export; no fallback to cached/empty
 * data and no write operations. External projects and storage attachments require
 * separately verified exports. */
export async function collectAccountingBackup(readCollection,context={}){
 if(typeof readCollection!=='function')throw Error('Lecteur authentifié obligatoire.');
 const documents=[];
 for(const col of COLLECTIONS){
  const listed=await readCollection(col);
  if(!Array.isArray(listed))throw Error('Lecture non confirmée : '+col);
  for(const entry of listed){
   if(typeof entry.id!=='string'||!entry.data||typeof entry.data!=='object')throw Error('Document invalide : '+col);
   if(ownsDocument(col,entry.id))documents.push({path:col+'/'+entry.id,data:serialize(entry.data)});
  }
 }
 // Explicit optional reader for separately authenticated account data.
 // Never infer credentials, silently substitute cached data or label these sources complete.
 let externalCoverage='not-verified';
 if(typeof context.readOtherSources==='function'){
  const extra=await context.readOtherSources();
  if(!extra||!Array.isArray(extra.documents))throw Error('Sources complémentaires non confirmées.');
  for(const entry of extra.documents){
   if(typeof entry.path!=='string'||!/^external\/[a-zA-Z0-9_-]+\/.+/.test(entry.path)||!entry.data||typeof entry.data!=='object')throw Error('Source complémentaire invalide.');
   documents.push({path:entry.path,data:serialize(entry.data)});
  }
  externalCoverage='provided-not-verified-for-completeness';
 }
 documents.sort((a,b)=>a.path.localeCompare(b.path));
 if(!documents.some(x=>x.path==='modules/comptabilite')&&!documents.some(x=>x.path==='data/main'))throw Error('Comptabilité source introuvable : sauvegarde refusée.');
 const paths=documents.map(d=>d.path);
 if(new Set(paths).size!==paths.length)throw Error('Document dupliqué.');
 const payload={format:'emma-accounting-backup-v1',exportedAt:new Date().toISOString(),source:context.source||'authenticated-own-workspace',documents,coverage:{collections:COLLECTIONS,externalProjects:externalCoverage,storageAttachments:'not-verified'}};
 return {...payload,sha256:await checksum(payload)};
}
export async function verifyAccountingBackup(file){if(!file||file.format!=='emma-accounting-backup-v1'||!Array.isArray(file.documents))return false;const {sha256,...payload}=file;return typeof sha256==='string'&&sha256===await checksum(payload);}
export function createFirestoreReader(owner,stillAuthenticated){
 if(!owner||typeof stillAuthenticated!=='function')throw Error('Session authentifiée requise.');
 return async collection=>{
  if(!COLLECTIONS.includes(collection)||!stillAuthenticated())throw Error('Session non valide.');
  const result=await owner.collection(collection).get({source:'server'});
  if(!stillAuthenticated()||result.metadata?.fromCache===true)throw Error('Lecture non confirmée.');
  return result.docs.map(d=>({id:d.id,data:d.data()}));
 };
}
