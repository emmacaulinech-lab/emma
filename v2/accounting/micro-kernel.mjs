// Exact legacy banking transformations; inputs cloned, never persisted.
function normalizeNom(nom){
  return nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
}
const rentActivity='Sous-location';

function canReturnAdminInvoice(data,invoice){
    return invoice?.kind==='admin'&&!(Number(invoice.paid)||0)&&
      !data.receipts.some(receipt=>receipt.invoice===invoice.number)&&
      !(data.bank||[]).some(row=>row.microInvoice?.number===invoice.number);
  }

function returnAdminInvoiceToDraft(data,number,draftId){
    const invoice=data.invoices.find(item=>item.number===number);
    if(!canReturnAdminInvoice(data,invoice)) throw Error('Cette facture a un règlement ou n’est plus disponible.');
    if(data.draft) throw Error('Un brouillon administratif existe déjà.');
    const {number:archivedNumber,total,period,paid,...draft}=invoice;
    data.draft={...draft,id:draftId};
    data.entries=data.entries.map(entry=>{
      if(entry.invoice!==number) return entry;
      const {invoice:removed,...pending}=entry;
      return pending;
    });
    data.invoices=data.invoices.filter(item=>item.number!==number);
    (data.withdrawnInvoices||=[]).push({...invoice,withdrawnAt:new Date().toISOString()});
  }

function applyBankInvoice(data,invoiceMonth,movement,number){
    const invoice=invoiceMonth.invoices.find(item=>item.number===number);
    if(!invoice) throw new Error('Cette facture est introuvable.');
    if(data.receipts.some(receipt=>receipt.bankId===movement.id)) throw new Error('Ce virement est déjà lié.');
    const activity=invoice.kind==='rent'?rentActivity:'Administratif';
    const amount=Math.round(Number(movement.montant)*100);
    if(amount<=0) throw new Error('Le virement doit être un crédit.');
    const manual=data.receipts.filter(receipt=>!receipt.bankId&&receipt.invoice===number
      &&receipt.date===movement.date&&receipt.amount===amount&&receipt.activity===activity);
    if(manual.length>1) throw new Error('Plusieurs règlements manuels identiques existent. Vérifie la Caisse.');
    if(manual.length){ manual[0].bankId=movement.id; manual[0].bankLinkManual=true; }
    else{
      const paid=(invoice.paid||0)+amount;
      if(paid>invoice.total) throw new Error('Le virement dépasse le solde de cette facture.');
      invoice.paid=paid;
      data.receipts.push({bankId:movement.id,bankLinkManual:false,date:movement.date,activity,amount,invoice:number});
    }
    return {number,activity,amount};
  }

const bankFields=['banque','caisse','fixes','variables','chargesLissees'];

const bankIds=rows=>new Set(rows.map(row=>String(row.id)));

const linkedCashIds=rows=>new Set(rows.flatMap(row=>(row.caisseIds||[]).map(String)));

function resetCashLink(row){
    if(row.reglement==='ESP') row.depose=false;
    else if(row.reglement==='CHQ') row.chqDepose=false;
    else if(['VIR','PLANITY'].includes(row.reglement)){
      row.rapprocheBanque=false;
      // Planity et les chèques sont considérés payés indépendamment du dépôt.
      if(row.reglement==='VIR') row.paye=false;
    }
  }

function recalcCharge(charge,rows,table){
    const linked=rows.filter(row=>(charge.banqueIds||[]).map(String).includes(String(row.id)));
    if(table==='chargesLissees'){
      const latest=linked.map(row=>row.date).sort().at(-1)||'';
      const total=linked.filter(row=>row.date.slice(0,7)===latest.slice(0,7)).reduce((n,row)=>n+Math.round(Number(row.montant)*100),0)/100;
      charge.dernierPrelevement=latest;
      charge.dernierMontantReel=total;
      charge.ecartDernier=latest?Math.abs(total)-Math.abs(Number(charge.montantCycle||0)):0;
    }else{
      charge.montant=linked.reduce((n,row)=>n+Math.round(Number(row.montant)*100),0)/100;
      charge.paye=linked.length>0;
    }
  }

function removeMissingChargeLinks(ledger){
    const valid=bankIds(ledger.banque);
    let count=0;
    for(const table of ['fixes','variables','chargesLissees']){
      for(const charge of ledger[table]){
        if(!Array.isArray(charge.banqueIds)||!charge.banqueIds.length) continue;
        const remaining=charge.banqueIds.filter(id=>valid.has(String(id)));
        if(remaining.length===charge.banqueIds.length) continue;
        count+=charge.banqueIds.length-remaining.length;
        charge.banqueIds=remaining;
        recalcCharge(charge,ledger.banque,table);
      }
    }
    return count;
  }

function removeBankMovement(ledger,id){
    const old=ledger.banque.find(row=>String(row.id)===String(id));
    if(!old) throw Error('Cette opération a déjà été supprimée.');
    const before=ledger.banque;
    ledger.banque=before.filter(row=>String(row.id)!==String(id));
    const remaining=linkedCashIds(ledger.banque);
    const removed=new Set((old.caisseIds||[]).map(String));
    for(const row of ledger.caisse){
      if(removed.has(String(row.id))&&!remaining.has(String(row.id))) resetCashLink(row);
    }
    // Les charges peuvent aussi être rapprochées automatiquement par nom/mois
    // sans banqueIds. Retirer également ce paiement implicite.
    const allCharges=[...ledger.fixes,...ledger.variables,...ledger.chargesLissees];
    for(const table of ['fixes','variables']){
      for(const charge of ledger[table]){
        if((charge.banqueIds||[]).length||charge.mois!==old.date.slice(0,7)) continue;
        const matches=row=>{
          if(Number(row.montant)>=0||row.date.slice(0,7)!==charge.mois) return false;
          if(table==='variables') return !['REDEVANCE','TVA','ACHAT'].includes(charge.nom)&&row.nom===charge.nom;
          const owner=allCharges.find(c=>(c.banqueIds||[]).map(String).includes(String(row.id)));
          return owner?owner===charge:!row.ignorerRapprochement&&normalizeNom(row.nom||'')===normalizeNom(charge.nom||'')&&
            ledger.fixes.find(c=>c.mois===charge.mois&&normalizeNom(c.nom||'')===normalizeNom(charge.nom||''))===charge;
        };
        if(!matches(old)) continue;
        const rows=ledger.banque.filter(matches);
        charge.montant=rows.reduce((n,row)=>n+Math.round(Number(row.montant)*100),0)/100;
        charge.paye=rows.length>0;
      }
    }
    removeMissingChargeLinks(ledger);
    if(old.categorie==='ACHATS'){
      const month=old.date.slice(0,7);
      const charge=ledger.variables.find(row=>row.nom==='ACHAT'&&row.mois===month);
      if(charge){
        charge.banqueIds=ledger.banque.filter(row=>row.date.slice(0,7)===month&&row.categorie==='ACHATS'&&Number(row.montant)!==0).map(row=>row.id);
        recalcCharge(charge,ledger.banque,'variables');
      }
    }
    return old;
  }
export function previewBankRemoval(input,id){const ledger=structuredClone(input);const removed=removeBankMovement(ledger,id);return {ledger,removed};}
export function previewMissingLinks(input){const ledger=structuredClone(input);const count=removeMissingChargeLinks(ledger);return {ledger,count};}
export function previewInvoiceLink(input,invoiceMonth,row,number){const ledger=structuredClone(input),invoiceSource=input===invoiceMonth?ledger:structuredClone(invoiceMonth);const link=applyBankInvoice(ledger,invoiceSource,structuredClone(row),number);return {ledger,invoiceSource,link};}
export function previewReturnInvoice(input,number,draftId){const data=structuredClone(input);returnAdminInvoiceToDraft(data,number,draftId);return data;}
