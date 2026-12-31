(function mountMicroAccounting(){
  'use strict';
  if(document.body.dataset.emmaSpace==='limagecils') return;

  const rentActivity='Sous-location';
  const defaultRentReserve=12000;
  const prices=[
    {label:'Facturation administrative', unit:'h', price:45},
    {label:'Dossier CPF', unit:'dossier', price:70},
    {label:'Dossier PERSO', unit:'dossier', price:30},
    {label:'Dossier CPF fait mais abandonné', unit:'dossier', price:45}
  ];
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  const money=cents=>(cents/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
  const total=lines=>lines.reduce((sum,line)=>sum+Math.round(line.quantity*line.price*100),0);
  const empty=()=>({entries:[],draft:null,rentDraft:null,invoices:[],receipts:[],bank:[]});
  if(!emmaMicroFrame) return;
  const getMonth=month=>emmaMicroOwner.collection('modules').doc('microAccounting-'+month);
  const settings=()=>emmaMicroOwner.collection('modules').doc('microAccountingSettings');
  let issuerProfile={};
  let rates={esthetiqueSocial:'',esthetiqueTax:'',adminSocial:'',adminTax:''};
  const app=document.getElementById('app');
  const panel=document.createElement('section');
  panel.className='micro-billing';
  panel.innerHTML=`<details><summary>Administratif et sous-location</summary>
    <div class="micro-billing-toolbar">
      <label>Mois <input type="month" class="fi"></label>
      <div class="micro-billing-actions"><button class="btn bd" data-entry>+ Saisie administrative</button>
      <button class="btn bg" data-receipt>Enregistrer un règlement</button></div>
    </div>
    <p class="micro-billing-status" role="status"></p><div data-content></div></details>`;
  document.getElementById('view-caisse').querySelector('.sh').after(panel);

  const content=panel.querySelector('[data-content]');
  const status=panel.querySelector('[role=status]');
  const dialog=document.createElement('dialog');
  dialog.className='micro-dialog';
  dialog.setAttribute('aria-labelledby','micro-dialog-title');
  dialog.innerHTML='<header><h2 id="micro-dialog-title"></h2><button type="button" aria-label="Fermer">×</button></header><div data-editor></div><p class="micro-status" role="status"></p>';
  document.body.append(dialog);
  const editor=dialog.querySelector('[data-editor]');
  const modalStatus=dialog.querySelector('[role=status]');
  const style=document.createElement('style');
  style.textContent=`
    .micro-billing { margin:0 0 18px; border:1px solid #dfe2ee; border-radius:20px; background:#fffcffbd; box-shadow:0 8px 24px #3a4a6a0c; color:#27354a; }
    .micro-billing summary { cursor:pointer; padding:14px 18px; font-weight:750; list-style:none; display:flex; justify-content:space-between; align-items:center; gap:12px; }
    .micro-billing summary::-webkit-details-marker { display:none; }
    .micro-billing summary::after { content:'⌄'; color:#52688d; }
    .micro-billing details[open] > summary { border-bottom:1px solid #e5e6f0; }
    .micro-billing details[open] > summary::after { transform:rotate(180deg); }
    .micro-billing-toolbar,.micro-billing [data-content] { padding:14px 18px; }
    .micro-billing-toolbar,.micro-billing-actions,.micro-billing-heading { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
    .micro-billing-toolbar,.micro-billing-heading { justify-content:space-between; }
    .micro-billing-toolbar label { display:flex; align-items:center; gap:8px; font-size:.85rem; color:#52627a; }
    .micro-billing-toolbar input { width:auto; min-width:0; }
    .micro-billing [data-content] { display:grid; gap:14px; padding-top:0; }
    .micro-billing h3 { font-size:1rem; margin:0; }
    .micro-billing-status { padding:0 18px 8px; color:#8a3255; font-size:.86rem; }
    .micro-billing-status:empty { display:none; }
    .micro-billing-summary { padding:8px 12px; border-radius:10px; background:#edf1fb; color:#355078; font-size:.83rem; }
    .micro-billing-table { overflow:auto; border:1px solid #e5e6f0; border-radius:12px; background:#ffffffa8; }
    .micro-billing-table table { width:100%; border-collapse:collapse; font-size:.86rem; }
    .micro-billing-table th,.micro-billing-table td { text-align:left; padding:8px 10px; border-bottom:1px solid #eeeef5; }
    .micro-billing-table th { background:#f2f4fa; color:#52627a; font-weight:650; }
    .micro-billing-table tr:last-child td { border-bottom:0; }
    .micro-billing-table [data-amount] { text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; }
    .micro-billing-tag { display:inline-block; border-radius:20px; background:#faeedb; color:#744d17; padding:3px 8px; white-space:nowrap; font-size:.75rem; }
    .micro-billing-tag.is-issued { background:#e9eef9; color:#3b5276; }
    .micro-billing-foot { border-top:1px solid #e5e6f0; padding-top:12px; display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); }
    .micro-billing-foot section { display:grid; align-content:start; gap:6px; }
    .micro-billing-foot .btn { justify-self:start; }
    .micro-billing-item { display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:.84rem; }
    .micro-billing-empty { color:#5c6780; font-size:.84rem; }
    .micro-dialog { width:min(32rem,calc(100% - 28px)); max-height:calc(100dvh - 32px); margin:auto; padding:0; border:1px solid #eadce5; border-radius:22px; background:#fffcfe; color:#2e2530; box-shadow:0 24px 80px #35243d40; }
    .micro-dialog.micro-wide { width:min(53rem,calc(100% - 28px)); }
    .micro-dialog::backdrop { background:#33253955; backdrop-filter:blur(3px); }
    .micro-dialog > header { position:sticky; top:0; z-index:1; display:flex; justify-content:space-between; align-items:center; gap:12px; padding:14px 20px; background:#fff8fc; border-bottom:1px solid #eadce5; }
    .micro-dialog h2 { margin:0; font-size:1.15rem; }
    .micro-dialog > header button { border:0; border-radius:50%; width:36px; height:36px; background:#f6eaf2; color:#543e53; cursor:pointer; font-size:1.4rem; }
    .micro-dialog [data-editor] { padding:16px 20px 20px; }
    .micro-dialog form { display:grid; gap:12px; }
    .micro-dialog form p { margin:0; }
    .micro-dialog form label { display:grid; gap:5px; min-width:0; font-size:.88rem; font-weight:600; }
    .micro-dialog .micro-quantities { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; }
    .micro-dialog .micro-quantities label { padding:10px; border-radius:12px; background:#faf1f7; }
    .micro-dialog form input,.micro-dialog form select { box-sizing:border-box; width:100%; min-width:0; min-height:36px; padding:6px 8px; border:1px solid #e6d4e3; border-radius:8px; color:inherit; background:white; }
    .micro-dialog form small { color:#6e5368; font-weight:400; }
    .micro-dialog [data-lines] p { display:grid; grid-template-columns:2fr .75fr .85fr 1fr auto; gap:5px; margin-bottom:8px; }
    .micro-dialog .micro-status { margin:0 20px 14px; color:#8a3255; }
    .micro-dialog .micro-status:empty { display:none; }
    @media(max-width:530px){ .micro-dialog [data-lines] p { grid-template-columns:repeat(3,minmax(0,1fr)); } .micro-dialog [data-lines] p input:first-child { grid-column:1/-1; } }
  `;
  document.head.append(style);
  function setStatus(message){
    status.textContent=message;
    if(dialog.open) modalStatus.textContent=message;
  }
  function setEditor(title,html,wide=false){
    dialog.classList.toggle('micro-wide',wide);
    dialog.querySelector('h2').textContent=title;
    editor.innerHTML=html;
    modalStatus.textContent='';
    if(!dialog.open) dialog.showModal();
  }
  function closeEditor(){
    if(dialog.open) dialog.close();
  }
  dialog.querySelector('header button').onclick=closeEditor;
  dialog.addEventListener('close',()=>{if(!dialog.open){editor.replaceChildren();modalStatus.textContent='';}});

  const monthInput=panel.querySelector('input');
  monthInput.value=today().slice(0,7);
  const dateDefault=()=>today().startsWith(monthInput.value)?today():monthInput.value+'-01';
  let current=null, busy=false, revision=0, showEntry=false;
  panel.querySelector('details').ontoggle=()=>{
    if(panel.querySelector('details').open&&!current) refresh();
  };

  async function refresh(){
    const request=++revision;
    current=null;
    content.replaceChildren();
    if(!userRef||!currentUser||!monthInput.value){
      setStatus('Sélectionne un mois après connexion.');
      return;
    }
    setStatus('Chargement…');
    try{
      const [snapshot,configuration]=await Promise.all([getMonth(monthInput.value).get(),settings().get()]);
      if(request!==revision) return;
      current={...empty(),...snapshot.data()};
      issuerProfile=configuration.data()?.issuerProfile||{};
      rates={esthetiqueSocial:'',esthetiqueTax:'',adminSocial:'',adminTax:'',...configuration.data()};
      setStatus('');
      render();
      charges.innerHTML=renderCharges();
      if(showEntry){showEntry=false;openEntry();}
    }catch(error){
      if(request===revision) setStatus('Chargement impossible. Sélectionne à nouveau le mois.');
      console.error(error);
    }
  }

  async function save(change, relatedReference){
    if(busy||!current||!userRef) return;
    const reference=getMonth(monthInput.value);
    const request=revision;
    busy=true;
    setStatus('Enregistrement…');
    try{
      await db.runTransaction(async transaction=>{
        const snapshot=await transaction.get(reference);
        const data={...empty(),...snapshot.data()};
        const sameMonth=relatedReference?.id===reference.id;
        const related=relatedReference&&!sameMonth?{...empty(),...(await transaction.get(relatedReference)).data()}:data;
        change(data,related);
        transaction.set(reference,emmaMicroFirestoreData(data));
        if(relatedReference&&!sameMonth) transaction.set(relatedReference,emmaMicroFirestoreData(related));
      });
      if(request===revision){closeEditor();await refresh();}
    }catch(error){
      console.error(error);
      if(request===revision) setStatus(error.code||error.message?.startsWith('Function Transaction.')
        ?'Enregistrement impossible. Tes champs sont conservés, tu peux réessayer.'
        :error.message);
    }finally{
      busy=false;
    }
  }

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

  function confirmReturnAdminInvoice(number){
    const invoice=current.invoices.find(item=>item.number===number);
    if(!canReturnAdminInvoice(current,invoice)) return;
    setEditor('Remettre la facture en brouillon',`<p><strong>${escape(number)}</strong> · ${money(invoice.total)}</p>
      <p>Confirme que la facture n’a ni été envoyée ni encaissée. Ses saisies seront disponibles dans le brouillon et le numéro sera conservé dans l’historique.</p>
      <button class="btn bd" type="button" data-confirm-return>Confirmer la remise en brouillon</button>`);
    editor.querySelector('[data-confirm-return]').onclick=()=>{
      const draftId=crypto.randomUUID();
      return save(data=>returnAdminInvoiceToDraft(data,number,draftId));
    };
  }

  function render(){
    const pending=current.entries.filter(entry=>!entry.invoice);
    const dateLabel=value=>new Date(value+'T12:00:00').toLocaleDateString('fr-FR');
    const invoices=current.invoices.map(invoice=>`<div class="micro-billing-item">
      <strong>${escape(invoice.number)}</strong> · ${escape(invoice.customer||'')} · ${money(invoice.total)}
      <span class="micro-billing-tag is-issued">${invoice.paid===invoice.total?'Payée':'Reste '+money(invoice.total-(invoice.paid||0))}</span>
      <button class="btn bg bsm" data-print="${escape(invoice.number)}">Voir</button>
      ${canReturnAdminInvoice(current,invoice)&&!current.draft?`<button class="btn bg bsm" data-return-invoice="${escape(invoice.number)}">Remettre en brouillon</button>`:''}</div>`).join('');
    const receipts=current.receipts.map(receipt=>`<div class="micro-billing-item">${escape(dateLabel(receipt.date))} · ${escape(receipt.activity)} · <strong>${money(receipt.amount)}</strong></div>`).join('');
    const rows=current.entries.map(entry=>{
      const service=prices[entry.type];
      return `<tr><td>${escape(dateLabel(entry.date))}</td><td><strong>${escape(service?.label||'Administratif')}</strong></td>
        <td>${entry.quantity} ${escape(service?.unit||'')} × ${money(entry.price*100)}</td>
        <td data-amount>${money(total([entry]))}</td>
        <td><span class="micro-billing-tag ${entry.invoice?'is-issued':''}">${entry.invoice?'Facturé':'À facturer'}</span></td>
        <td>${entry.invoice?'':`<button class="btn bg bsm" data-edit="${escape(entry.id)}">Modifier</button> <button class="btn br bsm" data-delete-entry="${escape(entry.id)}">Supprimer</button>`}</td></tr>`;
    }).join('');
    content.innerHTML=`<div class="micro-billing-heading">
      <h3>Suivi administratif</h3>
      <div class="micro-billing-actions"><span class="micro-billing-summary">À facturer <strong>${money(total(pending))}</strong></span>
      <button class="btn bg" data-draft ${pending.length||current.draft?'':'disabled'}>${current.draft?'Reprendre le brouillon':'Créer la facture du mois'}</button></div>
      </div>
      ${rows?`<div class="micro-billing-table"><table><thead><tr><th>Date</th><th>Prestation</th><th>Quantité et tarif</th><th data-amount>Montant</th><th>Statut</th><th aria-label="Actions"></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="micro-billing-empty">Aucune saisie administrative ce mois-ci.</p>'}
      <div class="micro-billing-foot">
        <section><h3>Sous-location</h3><button class="btn bg bsm" data-rent ${current.invoices.some(invoice=>invoice.kind==='rent')?'disabled':''}>${current.rentDraft?'Reprendre la facture':'Créer la facture de sous-location'}</button></section>
        <section><h3>Factures du mois</h3>${invoices||'<p class="micro-billing-empty">Aucune facture validée.</p>'}</section>
        <section><h3>Règlements du mois</h3>${receipts||'<p class="micro-billing-empty">Aucun règlement enregistré.</p>'}</section>
      </div>`;
  }

  function openRentReserve(){
    setEditor('Provision de sous-location',`<form>
      <label>Montant à mettre de côté pour ${escape(monthInput.value)} (€)
      <input name="reserve" type="number" inputmode="decimal" min="0" step=".01" required value="${(current.rentReserveCents??defaultRentReserve)/100}"></label>
      <p>Cette estimation réduit uniquement le disponible de la sous-location après encaissement.</p>
      <button class="btn bd">Enregistrer</button></form>`);
    editor.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const cents=Math.round(event.target.elements.reserve.valueAsNumber*100);
      if(!Number.isSafeInteger(cents)||cents<0) return;
      save(data=>{data.rentReserveCents=cents;});
    };
  }

  function removeEntry(data,id){
    const target=data.entries.find(entry=>entry.id===id);
    if(!target||target.invoice) throw new Error('Cette saisie n’est plus disponible à la suppression.');
    data.entries=data.entries.filter(entry=>entry.id!==id);
    if(!data.draft) return;
    data.draft.lines=data.draft.lines.flatMap(line=>{
      if(!line.ids?.includes(id)) return [line];
      const ids=line.ids.filter(source=>source!==id);
      if(!ids.length) return [];
      const quantity=Math.round((line.quantity-target.quantity)*100)/100;
      const remaining=data.entries.filter(entry=>ids.includes(entry.id));
      return [{...line,ids,quantity:quantity>0?quantity:remaining.reduce((sum,entry)=>sum+entry.quantity,0)}];
    });
  }

  function confirmRemoveEntry(id){
    const entry=current.entries.find(row=>row.id===id&&!row.invoice);
    if(!entry) return;
    const label=prices[entry.type]?.label||'cette prestation';
    const linked=current.draft?.lines.some(line=>line.ids?.includes(id));
    setEditor('Supprimer la saisie',`<p>Supprimer ${escape(label)} · ${money(total([entry]))} ?</p>
      ${linked?'<p>Le brouillon de facture sera ajusté.</p>':''}
      <div class="micro-billing-actions" style="margin-top:12px"><button type="button" class="btn bg" data-cancel-delete>Annuler</button>
      <button type="button" class="btn br" data-confirm-delete>Supprimer la ligne</button></div>`);
    editor.querySelector('[data-cancel-delete]').onclick=closeEditor;
    editor.querySelector('[data-confirm-delete]').onclick=()=>save(data=>removeEntry(data,id));
  }

  function openEntry(entry){
    if(!current) return;
    setEditor(entry?'Modifier la saisie':'Administratif',`<form>
      <label>Date <input class="fi" name="date" type="date" value="${entry?.date||dateDefault()}" required></label>
      <div class="micro-quantities">${prices.map((line,index)=>`<label>${line.label} <small>${money(line.price*100)} / ${line.unit}</small><input class="fi" name="quantity${index}" type="number" inputmode="${index?'numeric':'decimal'}" min="0" step="${index?'1':'0.01'}" value="${entry?.type===index?entry.quantity:''}" ${entry&&entry.type!==index?'disabled':''}></label>`).join('')}</div>
      <button class="btn bd">Enregistrer</button></form>`);
    editor.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const values=new FormData(event.target);
      const date=values.get('date');
      if(!date.startsWith(monthInput.value+'-')){
        setStatus('Choisis une date dans le mois affiché.');
        return;
      }
      const rows=prices.flatMap((line,type)=>{
        const quantity=Number(values.get('quantity'+type));
        return quantity>0?[{id:entry?.id||crypto.randomUUID(),date,type,quantity,price:line.price}]:[];
      });
      if(!rows.length){setStatus('Saisis au moins une quantité.');return;}
      save(data=>{
        if(entry&&!data.entries.some(row=>row.id===entry.id&&!row.invoice)){
          throw new Error('Cette saisie a déjà été facturée.');
        }
        data.entries=data.entries.filter(row=>row.id!==entry?.id).concat(rows);
      });
    };
  }

  function openReceipt(movement){
    if(!current) return;
    setEditor('Enregistrer un règlement',`<form>
      <label>Date <input name="date" type="date" value="${movement?.date||dateDefault()}" required ${movement?"readonly":""}></label>
      <label>Activité <select name="activity"><option>Esthétique</option><option>Administratif</option><option>${rentActivity}</option></select></label>
      <label>Montant (€) <input name="amount" type="number" min=".01" step=".01" value="${movement?movement.amount/100:""}" required ${movement?"readonly":""}></label>
      <label>Référence de facture (facultative) <input name="invoice" placeholder="MIC-AAAA-NNNN"></label>
      <label>Mois des prestations de cette facture <input type="month" name="invoiceMonth" value="${monthInput.value}"></label>
      <button class="btn bd">Enregistrer</button></form>`);
    editor.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const fields=Object.fromEntries(new FormData(event.target));
      if(!fields.date.startsWith(monthInput.value+'-')){
        setStatus('Choisis une date dans le mois affiché.');
        return;
      }
      const receipt={date:fields.date,activity:fields.activity,invoice:fields.invoice.trim().toUpperCase(),amount:Math.round(Number(fields.amount)*100)};
      if(!Number.isSafeInteger(receipt.amount)||receipt.amount<=0) return;
      if(receipt.invoice&&!fields.invoiceMonth){
        setStatus('Choisis le mois de la facture.');
        return;
      }
      save((data,invoiceMonth)=>{
        if(receipt.invoice){
          const invoice=invoiceMonth.invoices.find(item=>item.number===receipt.invoice);
          if(!invoice) throw new Error('Facture introuvable pour ce mois.');
          if(receipt.activity!==(invoice.kind==='rent'?rentActivity:'Administratif')) throw new Error('Choisis la catégorie correspondant à la facture.');
          const paid=(invoice.paid||0)+receipt.amount;
          if(paid>invoice.total) throw new Error('Le paiement dépasse le solde de la facture.');
          invoice.paid=paid;
        }
        if(movement){
          const row=data.bank.find(item=>item.id===movement.id);
          if(!row||row.match) throw new Error('Cette opération est déjà rapprochée.');
          row.match='encaissement';
        }
        data.receipts.push({...receipt,bankId:movement?.id||'',...(movement?{bankLinkManual:false}:{}),...(receipt.invoice?{invoicePeriod:fields.invoiceMonth}:{})});
      },receipt.invoice?getMonth(fields.invoiceMonth):undefined);
    };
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

  function openBankInvoice(movement){
    const paymentMonth=movement.date.slice(0,7);
    setEditor('Lier le virement à une facture',`<form>
      <p><strong>${escape(movement.nom)}</strong> · ${escape(movement.date)} · ${money(Math.round(movement.montant*100))}</p>
      <label>Mois de la facture <input type="month" name="month" value="${escape(paymentMonth)}" required></label>
      <label>Facture <select name="invoice" required></select></label>
      <button class="btn bd" disabled>Confirmer le rapprochement</button></form>`);
    const form=editor.querySelector('form');
    const select=form.elements.invoice;
    const submit=form.querySelector('button');
    let lookup=0;
    async function loadInvoices(){
      const request=++lookup;
      const month=form.elements.month.value;
      submit.disabled=true;
      select.replaceChildren(new Option('Chargement…',''));
      if(!month) return;
      try{
        const [invoiceDoc,paymentDoc]=await Promise.all([getMonth(month).get(),getMonth(paymentMonth).get()]);
        if(request!==lookup||!form.isConnected) return;
        const receipts=paymentDoc.data()?.receipts||[];
        const amount=Math.round(movement.montant*100);
        const invoices=(invoiceDoc.data()?.invoices||[]).filter(invoice=>invoice.total-(invoice.paid||0)>=amount
          ||receipts.some(receipt=>!receipt.bankId&&receipt.invoice===invoice.number&&receipt.date===movement.date&&receipt.amount===amount));
        select.replaceChildren(new Option(invoices.length?'Choisir la facture':'Aucune facture compatible',''));
        for(const invoice of invoices) select.add(new Option(
          invoice.number+' · '+invoice.customer+' · Reste '+money(invoice.total-(invoice.paid||0)),invoice.number));
        submit.disabled=!invoices.length;
      }catch(error){
        console.error(error);
        if(request===lookup&&form.isConnected) setStatus('Impossible de charger les factures.');
      }
    }
    form.elements.month.onchange=loadInvoices;
    loadInvoices();
    form.onsubmit=async event=>{
      event.preventDefault();
      if(busy||!select.value) return;
      const number=select.value;
      const invoicePeriod=form.elements.month.value;
      const paymentRef=getMonth(paymentMonth);
      const invoiceRef=getMonth(invoicePeriod);
      const ledger=emmaMicroOwner.collection('modules').doc('micro-comptabilite');
      const sameMonth=invoicePeriod===paymentMonth;
      busy=submit.disabled=true;
      setStatus('Rapprochement en cours…');
      try{
        const bank=await db.runTransaction(async transaction=>{
          const [ledgerDoc,paymentDoc,invoiceDoc]=await Promise.all([
            transaction.get(ledger),transaction.get(paymentRef),
            sameMonth?Promise.resolve(null):transaction.get(invoiceRef)
          ]);
          const rows=JSON.parse(ledgerDoc.data()?.banque||'[]');
          const row=rows.find(item=>item.id===movement.id);
          if(!row||row.microInvoice||row.caisseIds?.length||row.date!==movement.date||row.montant!==movement.montant){
            throw new Error('Le virement a changé ou est déjà rapproché.');
          }
          const paymentData={...empty(),...paymentDoc.data()};
          const invoiceData=sameMonth?paymentData:{...empty(),...invoiceDoc.data()};
          row.microInvoice={...applyBankInvoice(paymentData,invoiceData,row,number),invoicePeriod};
          row.ignorerRapprochement=true;
          transaction.set(ledger,emmaMicroFirestoreData({banque:JSON.stringify(rows)}),emmaMicroFirestoreData({merge:true}));
          transaction.set(paymentRef,emmaMicroFirestoreData(paymentData));
          if(!sameMonth) transaction.set(invoiceRef,emmaMicroFirestoreData(invoiceData));
          return rows;
        });
        DB.banque=bank;
        closeEditor();
        await refresh();
        renderBanque();
        toast('Virement rapproché');
      }catch(error){
        console.error(error);
        if(form.isConnected) setStatus(error.code?'Rapprochement impossible. Réessaie.':error.message);
      }finally{busy=submit.disabled=false;}
    };
  }


  // Micro uniquement : la suppression et ses conséquences sont enregistrées
  // ensemble, depuis le document bancaire courant (pas depuis un onglet périmé).
  const bankFields=['banque','caisse','fixes','variables','chargesLissees'];
  function readBankLedger(snapshot){
    const value=snapshot.data()||{};
    return Object.fromEntries(bankFields.map(key=>[key,JSON.parse(value[key]||'[]')]));
  }
  const bankLedgerRef=()=>emmaMicroOwner.collection('modules').doc('micro-comptabilite');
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
  function ledgerPatch(ledger,fields=bankFields){
    return emmaMicroFirestoreData(Object.fromEntries(fields.map(key=>[key,JSON.stringify(ledger[key])])));
  }
  function acceptLedger(ledger,fields=bankFields){
    for(const key of fields) DB[key]=ledger[key];
  }
  async function findInvoicePeriod(number,paymentPeriod){
    // Les nouveaux liens mémorisent le mois exact. Pour les anciens liens,
    // rechercher la facture émise (numéro unique), sans modifier les documents.
    const collection=emmaMicroOwner.collection('modules');
    if(typeof collection.get==='function'){
      const snapshot=await collection.get();
      const periods=snapshot.docs.filter(doc=>/^microAccounting-\d{4}-\d{2}$/.test(doc.id)
        &&(doc.data()?.invoices||[]).some(invoice=>invoice.number===number)).map(doc=>doc.id.slice(-7));
      if(periods.length===1) return periods[0];
      throw Error('Impossible de retrouver de façon certaine la facture '+number+'.');
    }
    const year=number.match(/^MIC-(\d{4})-/)?.[1];
    const periods=[...new Set([paymentPeriod,...(year?Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0')):[])])];
    const snapshots=await Promise.all(periods.map(period=>getMonth(period).get()));
    const found=periods.filter((_,i)=>(snapshots[i].data()?.invoices||[]).some(invoice=>invoice.number===number));
    if(found.length!==1) throw Error('Impossible de retrouver la facture '+number+'.');
    return found[0];
  }
  const originalDeleteBank=delEntry;
  let bankDeleting=false;
  delEntry=async function(table,id){
    if(table!=='banque') return originalDeleteBank.apply(this,arguments);
    if(bankDeleting||!chargementReussi) return;
    const displayed=DB.banque.find(row=>String(row.id)===String(id));
    if(!displayed) return;
    if(!confirm('Supprimer '+displayed.nom+' ('+money(Math.round(Number(displayed.montant)*100))+') et annuler ses rapprochements ? Les prestations et factures elles-mêmes seront conservées.')) return;
    bankDeleting=true;
    try{
      while(autoRapprochGlobalEnCours) await autoRapprochGlobalEnCours;
      const reference=bankLedgerRef();
      const period=displayed.date.slice(0,7);
      const paymentRef=getMonth(period);
      const paymentSnapshot=await paymentRef.get();
      const receiptList=(paymentSnapshot.data()?.receipts||[]).filter(row=>String(row.bankId)===String(id));
      if(receiptList.some(row=>row.bankLinkManual===undefined)&&!confirm('Un ancien règlement lié ne précise pas s’il avait été saisi manuellement. Confirmer aussi l’annulation de ce règlement et la mise à jour du solde de la facture ?')) return;
      const invoiceNumbers=[...new Set([displayed.microInvoice?.number,...receiptList.map(row=>row.invoice)].filter(Boolean))];
      const invoicePeriods=new Map();
      for(const number of invoiceNumbers){
        const known=displayed.microInvoice?.number===number?displayed.microInvoice.invoicePeriod:undefined;
        invoicePeriods.set(number,known||receiptList.find(row=>row.invoice===number)?.invoicePeriod||await findInvoicePeriod(number,period));
      }
      const updated=await db.runTransaction(async transaction=>{
        const periods=[...new Set([period,...invoicePeriods.values()])];
        const [snapshot,...documents]=await Promise.all([transaction.get(reference),...periods.map(p=>transaction.get(getMonth(p)))]);
        const ledger=readBankLedger(snapshot);
        const old=ledger.banque.find(row=>String(row.id)===String(id));
        if(!old||old.date!==displayed.date||old.montant!==displayed.montant||JSON.stringify(old.microInvoice||null)!==JSON.stringify(displayed.microInvoice||null)) throw Error('La ligne a changé. Recharge la page avant de réessayer.');
        const monthly=new Map(periods.map((p,i)=>[p,{...empty(),...documents[i].data()}]));
        const payment=monthly.get(period);
        const linked=payment.receipts.filter(row=>String(row.bankId)===String(id));
        if(old.microInvoice&&!linked.some(row=>row.invoice===old.microInvoice.number)) throw Error('Le règlement associé est introuvable. Aucune suppression effectuée.');
        const changed=new Set();
        for(const receipt of linked){
          if(receipt.invoice&&!invoicePeriods.has(receipt.invoice)) throw Error('Un rapprochement a changé. Recharge la page.');
          if(receipt.bankLinkManual===true){
            delete receipt.bankLinkManual;
            receipt.bankId='';
          }else{
            if(receipt.invoice){
              const p=invoicePeriods.get(receipt.invoice);
              const invoice=monthly.get(p).invoices.find(row=>row.number===receipt.invoice);
              if(!invoice||Number(invoice.paid||0)<Number(receipt.amount)) throw Error('Le montant réglé de la facture ne correspond pas. Aucune suppression effectuée.');
              invoice.paid=Number(invoice.paid||0)-Number(receipt.amount);
              changed.add(p);
            }
            payment.receipts=payment.receipts.filter(row=>row!==receipt);
          }
          changed.add(period);
        }
        if(Array.isArray(payment.bank)&&payment.bank.some(row=>String(row.id)===String(id))){
          payment.bank=payment.bank.filter(row=>String(row.id)!==String(id));
          changed.add(period);
        }
        removeBankMovement(ledger,id);
        transaction.set(reference,ledgerPatch(ledger),emmaMicroFirestoreData({merge:true}));
        for(const p of changed) transaction.set(getMonth(p),emmaMicroFirestoreData(monthly.get(p)));
        return ledger;
      });
      acceptLedger(updated);
      renderAll();
      if(current) await refresh();
      toast('✓ Ligne supprimée et rapprochements annulés');
    }catch(error){
      console.error('Suppression bancaire Micro',error);
      toast('⚠ '+(error.code?'Suppression impossible. Réessaie.':error.message));
    }finally{bankDeleting=false;}
  };


  // Le dépôt manuel historique ne mémorisait pas la ligne bancaire.
  // En Micro, enregistrer les deux côtés dans la même transaction.
  valDepot=async function(){
    if(bankDeleting||!chargementReussi) return;
    const checks=[...document.querySelectorAll('#depList input:checked')];
    if(!checks.length){closeMo('depotModal');return;}
    const ids=new Set(checks.map(check=>String(check.value)));
    const movementId=currentDepotBanqueId;
    const mode=currentDepotType;
    bankDeleting=true;
    try{
      while(autoRapprochGlobalEnCours) await autoRapprochGlobalEnCours;
      const reference=bankLedgerRef();
      const ledger=await db.runTransaction(async transaction=>{
        const fresh=readBankLedger(await transaction.get(reference));
        const movement=fresh.banque.find(row=>String(row.id)===String(movementId));
        if(!movement) throw Error('Le dépôt bancaire est introuvable.');
        const others=linkedCashIds(fresh.banque.filter(row=>row!==movement));
        const selected=fresh.caisse.filter(row=>ids.has(String(row.id)));
        if(selected.length!==ids.size||selected.some(row=>row.reglement!==mode||others.has(String(row.id)))) throw Error('Une prestation a changé ou est déjà rapprochée.');
        for(const row of selected) {
          if(mode==='ESP') row.depose=true;
          else row.chqDepose=true;
        }
        movement.caisseIds=[...new Set([...(movement.caisseIds||[]),...selected.map(row=>row.id)])];
        transaction.set(reference,ledgerPatch(fresh,['banque','caisse']),emmaMicroFirestoreData({merge:true}));
        return fresh;
      });
      acceptLedger(ledger);
      closeMo('depotModal');
      renderAll();
      toast('✓ Dépôt enregistré et lié à la banque');
    }catch(error){console.error(error);toast('⚠ '+(error.code?'Dépôt impossible. Réessaie.':error.message));}
    finally{bankDeleting=false;}
  };

  // Pour les anciennes suppressions, les identifiants de charges sans opération
  // bancaire sont une preuve certaine. Les anciennes marques de dépôt sans ID
  // doivent en revanche être contrôlées par Emma avant d'être retirées.
  async function repairOrphanCharges(){
    const valid=bankIds(DB.banque);
    if(!['fixes','variables','chargesLissees'].some(table=>DB[table].some(charge=>(charge.banqueIds||[]).some(id=>!valid.has(String(id)))))) return;
    const fields=['fixes','variables','chargesLissees'];
    const reference=bankLedgerRef();
    const result=await db.runTransaction(async transaction=>{
      const ledger=readBankLedger(await transaction.get(reference));
      const count=removeMissingChargeLinks(ledger);
      if(count) transaction.set(reference,ledgerPatch(ledger,fields),emmaMicroFirestoreData({merge:true}));
      return {ledger,count};
    });
    acceptLedger(result.ledger,fields);
    if(result.count) toast('✓ '+result.count+' ancien(s) lien(s) de charge supprimé(s)');
  }

  function reviewOrphanCash(){
    const linked=linkedCashIds(DB.banque);
    const candidates=DB.caisse.filter(row=>estLigneCaisseRapprochee(row)&&!linked.has(String(row.id)));
    if(!candidates.length){toast('Aucune ligne de caisse à vérifier');return;}
    setEditor('Vérifier les anciens rapprochements', '<p>Ces lignes de caisse sont marquées rapprochées mais n’ont plus de lien bancaire identifiable. Certaines peuvent être d’anciens dépôts valides. Coche uniquement celles dont le rapprochement doit être annulé.</p><form>'+
      candidates.map(row=>'<label style="display:flex;align-items:center;gap:8px"><input style="width:auto" type="checkbox" name="cash" value="'+escape(row.id)+'">'+escape(row.date)+' · '+escape(row.nom)+' · '+escape(row.reglement)+' · '+money(Math.round(Number(row.montant)*100))+'</label>').join('')+
      '<button class="btn bd">Annuler les rapprochements sélectionnés</button></form>',true);
    editor.querySelector('form').onsubmit=async event=>{
      event.preventDefault();
      if(bankDeleting) return;
      const ids=new Set(new FormData(event.target).getAll('cash'));
      if(!ids.size) return;
      bankDeleting=true;
      try{
        while(autoRapprochGlobalEnCours) await autoRapprochGlobalEnCours;
        const reference=bankLedgerRef();
        const ledger=await db.runTransaction(async transaction=>{
          const fresh=readBankLedger(await transaction.get(reference));
          const active=linkedCashIds(fresh.banque);
          for(const row of fresh.caisse) if(ids.has(String(row.id))&&!active.has(String(row.id))) resetCashLink(row);
          transaction.set(reference,ledgerPatch(fresh,['caisse']),emmaMicroFirestoreData({merge:true}));
          return fresh;
        });
        acceptLedger(ledger);
        closeEditor();
        renderAll();
        toast('✓ Rapprochements sélectionnés annulés');
      }catch(error){console.error(error);setStatus('Impossible d’enregistrer. Réessaie.');}
      finally{bankDeleting=false;}
    };
  }
  const reviewButton=document.createElement('button');
  reviewButton.type='button';
  reviewButton.className='btn bg bsm';
  reviewButton.textContent='Vérifier les anciens rapprochements';
  reviewButton.onclick=reviewOrphanCash;
  document.getElementById('view-banque').querySelector('.sh').append(reviewButton);

  const originalBank=renderBanque;
  renderBanque=function(){
    const result=originalBank.apply(this,arguments);
    const byId=new Map(DB.banque.map(row=>[String(row.id),row]));
    for(const edit of document.querySelectorAll('#view-banque button[onclick^="editEntry"]')){
      const id=edit.getAttribute('onclick').match(/^editEntry\('banque','([^']+)'\)/)?.[1];
      const row=byId.get(id);
      if(!row||row.montant<=0) continue;
      const cell=edit.parentElement;
      if(row.microInvoice){
        const label=document.createElement('span');
        label.className='micro-billing-tag is-issued';
        label.textContent='Lié à '+row.microInvoice.number;
        const remove=cell.querySelector('button[onclick^="delEntry"]');
        cell.replaceChildren(label,...(remove?[document.createTextNode(' '),remove]:[]));
      }else if(!row.caisseIds?.length){
        const button=document.createElement('button');
        button.type='button';
        button.className='btn bd bsm';
        button.textContent='Lier une facture';
        button.onclick=()=>openBankInvoice(row);
        edit.before(button,' ');
      }
    }
    return result;
  };

  let treasuryPlans=null;
  let treasuryLoading=false;
  const addMonth=month=>{
    const [year,index]=month.split('-').map(Number);
    return new Date(Date.UTC(year,index,1)).toISOString().slice(0,7);
  };
  const treasuryKey=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const bankAmount=row=>Math.round(Number(row.montant)*100);
  const balanceParts=(plan,month,bank)=>{
    const actual=bank.filter(row=>row.date>plan.asOf&&row.date.startsWith(month+'-')&&Number.isFinite(bankAmount(row)));
    const matched=new Map();
    const used=new Set();
    plan.items.forEach((item,index)=>{
      const candidates=actual.filter(row=>!used.has(row)&&bankAmount(row)===item.amount&&row.date>=item.date&&row.date<=(item.until||item.date)&&
        treasuryKey([row.nom,row.lib,row.label,row.libelle,row.description,row.desc,row.intitule,row.texte].filter(Boolean).join(' ')).includes(treasuryKey(item.label)));
      if(candidates.length===1){matched.set(index,candidates[0]);used.add(candidates[0]);}
    });
    const projected=plan.items.filter((item,index)=>!matched.has(index));
    const simulate=(includeExpected=false)=>{
      let balance=plan.opening, shortfall=0, first='';
      const entries=[...actual.map(row=>({date:row.date,amount:bankAmount(row)})),
        ...projected.filter(item=>item.amount<0||includeExpected&&item.amount>0)];
      entries.sort((a,b)=>a.date.localeCompare(b.date)||a.amount-b.amount);
      const weeks=entries.map(item=>{
        balance+=item.amount;
        if(balance<0&&!first) first=item.date;
        shortfall=Math.max(shortfall,-balance);
        return {date:item.date,balance};
      });
      return {balance,shortfall,first,weeks};
    };
    return {matched,simulate};
  };

  function treasuryEditor(month,plan){
    setEditor('Échéances et solde de départ',`<form data-treasury>
      <label>Solde disponible (€) <input name="opening" type="number" step=".01" required value="${plan?plan.opening/100:''}"></label>
      <label>Solde constaté au soir du <input name="asOf" type="date" required value="${escape(plan?.asOf||today())}"></label>
      <label>Échéances prévues <textarea name="items" rows="8" placeholder="JJ ; Libellé ; -Montant ; dernier jour (facultatif) ; mensuel (facultatif)">${escape((plan?.items||[]).map(item=>[item.date.slice(-2),item.label,item.amount===null?'':item.amount/100,item.until?.slice(-2)||'',item.repeat?'mensuel':''].join(' ; ')).join('\n'))}</textarea></label>
      <p>Une ligne par échéance. Indique un montant négatif pour un débit, positif pour un dépôt ou un versement attendu. Laisse le montant vide s’il reste à confirmer.</p>
      <button class="btn bd">Enregistrer</button></form>`);
    const form=editor.querySelector('[data-treasury]');
    form.onsubmit=async event=>{
      event.preventDefault();
      const values=new FormData(form);
      const opening=Math.round(Number(values.get('opening'))*100),asOf=values.get('asOf');
      const [year,number]=month.split('-').map(Number);
      const last=new Date(Date.UTC(year,number,0)).getUTCDate();
      const date=day=>month+'-'+String(day).padStart(2,'0');
      const submit=form.querySelector('button');
      submit.disabled=true;
      try{
        if(!Number.isSafeInteger(opening)||!asOf||asOf>today()||asOf>=addMonth(month)+'-01') throw Error('Vérifie le solde et sa date.');
        const items=values.get('items').split(/\r?\n/).filter(line=>line.trim()).map((line,i)=>{
          const [start,label,value='',end='',repeat='']=line.split(';').map(part=>part.trim());
          const amount=value===''?null:Math.round(Number(value.replace(',','.'))*100);
          if(!/^\d{1,2}$/.test(start)||+start<1||+start>last||!label||amount!==null&&!Number.isSafeInteger(amount)||
            end&&(!/^\d{1,2}$/.test(end)||+end<+start||+end>last)||repeat&&repeat!=='mensuel') throw Error('Vérifie la ligne '+(i+1)+'.');
          return {date:date(+start),label,amount,until:end?date(+end):'',repeat:repeat==='mensuel'};
        });
        const plan={opening,asOf,items};
        await settings().set(emmaMicroFirestoreData({treasuryPlans:{[month]:plan}}),emmaMicroFirestoreData({merge:true}));
        treasuryPlans={...treasuryPlans,[month]:plan};
        closeEditor();
        renderRecap();
      }catch(error){modalStatus.textContent=error.message;}
      finally{submit.disabled=false;}
    };
  }

  function renderTreasury(card,month,weeks){
    const block=document.createElement('section');
    block.className='micro-billing';
    block.style.padding='1rem';
    const plan=treasuryPlans?.[month];
    const next=addMonth(month);
    const nextPlan=treasuryPlans?.[next];
    const reserveItems=nextPlan?.items||plan?.items.filter(item=>item.repeat)||[];
    const reserve=reserveItems.filter(item=>Number(item.date.slice(-2))<=7&&item.amount<0).reduce((sum,item)=>sum-item.amount,0);
    const summary=plan?balanceParts(plan,month,DB.banque):null;
    const safe=summary?.simulate();
    const expected=summary?.simulate(true);
    block.innerHTML=`<h3>Trésorerie prévisionnelle</h3>
      ${plan?`<p><strong>Manque maximum avant les débits · ${money(safe.shortfall)}</strong>${safe.first?' · dès le '+escape(safe.first):''}</p>
      ${expected.shortfall!==safe.shortfall?`<p>Si les entrées prévues sont créditées à temps · ${money(expected.shortfall)}</p>`:''}
      <ul>${plan.items.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(item=>{
        const settled=summary.matched.get(plan.items.indexOf(item));
        return `<li>${escape(item.date)}${item.until?' au '+escape(item.until.slice(-2)):''} · ${escape(item.label)} · ${item.amount===null?'Montant à confirmer':money(Math.abs(item.amount))} · ${settled?(item.amount<0?'Payée':'Créditée')+' le '+escape(settled.date):item.amount>0?'Entrée attendue':'Prévue'}</li>`;
      }).join('')}</ul>
      <details><summary>Solde estimé par semaine</summary><ul>${weeks.map(week=>{
        const [year,index]=month.split('-').map(Number);
        const rows=safe.weeks.filter(row=>inSem(row.date,year,index,week.s,week.e));
        return rows.length?`<li>Jours ${week.s} à ${week.e} · ${money(rows.at(-1).balance)}</li>`:'';
      }).join('')}</ul></details>
      <p><strong>À garder pour début ${escape(next)} · ${money(reserve)}</strong>${reserve?' · Reste à constituer : '+money(Math.max(0,reserve-safe.balance)):''}</p>`
      :'<p>Renseigne le solde et les échéances pour calculer le montant à couvrir.</p>'}
      <button type="button" class="btn bg bsm">Gérer les échéances</button>`;
    block.querySelector('button').onclick=()=>treasuryEditor(month,plan);
    card.before(block);
  }

  const refreshTreasuryPlans=async()=>{
    treasuryPlans=(await settings().get()).data()?.treasuryPlans||{};
  };
  window.emmaMicroLoadTreasuryPlans=async()=>{
    await repairOrphanCharges().catch(error=>console.error('Vérification des liens de charges',error));
    await refreshTreasuryPlans();
  };

  const defaultWithdrawalDates=new Map([
    ['loyer','Le 5'], ['loyerscialm','Le 5'], ['scialm','Le 5'],
    ['free','Du 4 au 6'], ['freebox','Du 4 au 6'], ['freepro','Du 4 au 6'],
    ['freemobile','Du 26 au 30'], ['mobilefree','Du 26 au 30'],
    ['planitypro','Du 17 au 19'], ['planity','Du 17 au 19'],
    ['mma','Le 15'], ['edf','Du 31 au 3 du mois suivant']
  ]);
  const withdrawalDate=charge=>charge?.datePrelevement
    ?? defaultWithdrawalDates.get(treasuryKey(charge?.nom)) ?? '';

  const originalChargeForm=buildForm;
  buildForm=function(ctx,id){
    const html=originalChargeForm.apply(this,arguments);
    if(ctx!=='fixes'&&ctx!=='variables') return html;
    const charge=DB[ctx].find(row=>row.id===id);
    return html+`<div class="fr">
      <label for="fDatePrelevement">Date de prélèvement</label>
      <input id="fDatePrelevement" type="text" maxlength="80"
        value="${escape(withdrawalDate(charge))}" placeholder="Ex. le 5 ou du 4 au 6">
    </div>`;
  };

  const originalSaveCharge=saveEntry_fb;
  const originalSaveForm=saveEntry;
  saveEntry=async function(){
    const field=document.getElementById('fDatePrelevement');
    if(!field||(mCtx!=='fixes'&&mCtx!=='variables')) return originalSaveForm.apply(this,arguments);
    const table=mCtx;
    const previous=DB[table].find(row=>row.id===mEditId);
    const date=field.value.trim();
    const saveWithDate=async function(col,entry){
      if(col===table&&(!previous||entry.id===previous.id)){
        saveEntry_fb=originalSaveCharge;
        Object.assign(entry,{...previous,...entry,datePrelevement:date||(
          previous||!defaultWithdrawalDates.has(treasuryKey(entry.nom))?'':defaultWithdrawalDates.get(treasuryKey(entry.nom))
        )});
      }
      return originalSaveCharge.apply(this,arguments);
    };
    saveEntry_fb=saveWithDate;
    try{return await originalSaveForm.apply(this,arguments);}
    finally{if(saveEntry_fb===saveWithDate) saveEntry_fb=originalSaveCharge;}
  };

  function showChargeDates(containerId,charges){
    for(const table of document.querySelectorAll('#'+containerId+' table')){
      const header=table.tHead.rows[0];
      const heading=document.createElement('th');
      heading.textContent='Date de prélèvement';
      header.cells[0].after(heading);
      for(const row of table.tBodies[0].rows){
        const date=document.createElement('td');
        row.cells[0].after(date);
        const id=row.querySelector('button[onclick^="editEntry"]')?.getAttribute('onclick').split("'")[3];
        const charge=charges.find(item=>item.id===id);
        if(!charge) continue;
        const scheduled=withdrawalDate(charge);
        if(scheduled||charge.datePrelevement!==undefined){
          date.textContent=scheduled||'—';
          continue;
        }
        const actual=DB.banque.filter(item=>(charge.banqueIds||[]).includes(item.id)&&bankAmount(item)<0).map(item=>item.date);
        const planned=treasuryPlans?.[charge.mois]?.items.filter(item=>!(item.amount>0)&&treasuryKey(item.label)===treasuryKey(charge.nom))||[];
        date.textContent=actual.length?[...new Set(actual)].sort().map(dlbl).join(', ')
          :planned.map(item=>dlbl(item.date)+(item.until?' au '+dlbl(item.until):'')).join(', ')||'—';
      }
    }
  }

  const originalFixes=renderFixes;
  renderFixes=function(){
    originalFixes.apply(this,arguments);
    showChargeDates('fixesC',DB.fixes);
  };

  const depositsPanel=document.createElement('section');
  depositsPanel.className='micro-billing micro-billing-toolbar';
  const depositsButton=document.createElement('button');
  depositsButton.type='button';
  depositsButton.className='btn bg';
  depositsButton.textContent='Anciens acomptes SAS';
  depositsPanel.hidden=true;
  depositsPanel.append(depositsButton);
  panel.before(depositsPanel);
  window.emmaMicroSasDeposits=[];
  const depositReference=()=>emmaMicroOwner.collection('modules').doc('microPlanitySasDeposits');
  window.emmaMicroLoadSasDeposits=async()=>{
    window.emmaMicroSasDeposits=(await depositReference().get()).data()?.entries||[];
    depositsPanel.hidden=!window.emmaMicroSasDeposits.length;
  };

  function openSasDeposits(){
    const deposits=window.emmaMicroSasDeposits;
    setEditor('Anciens acomptes SAS',`<p>Pour les nouvelles lignes, choisis « Encaissé par la SAS » comme mode de règlement dans la Caisse.</p>
    ${deposits.length?`<ul>${deposits.map(row=>`<li>${escape(dlbl(row.date))} · ${escape(row.label)} · ${money(row.amount)}
      <button type="button" class="btn bg bsm" data-delete-deposit="${escape(row.id)}">Supprimer</button></li>`).join('')}</ul>`:'<p>Aucun ancien acompte.</p>'}`);
    const update=async change=>{
      if(editor.querySelector('button:disabled')) return;
      editor.querySelectorAll('button').forEach(button=>button.disabled=true);
      try{
        const reference=depositReference();
        window.emmaMicroSasDeposits=await db.runTransaction(async transaction=>{
          const stored=(await transaction.get(reference)).data()?.entries||[];
          const entries=change(stored);
          transaction.set(reference,emmaMicroFirestoreData({entries}));
          return entries;
        });
        depositsPanel.hidden=!window.emmaMicroSasDeposits.length;
        openSasDeposits();
        modalStatus.textContent='Acomptes mis à jour.';
        renderOngletCompta();
      }catch(error){
        console.error(error);
        modalStatus.textContent=error.message||'La mise à jour a échoué.';
        editor.querySelectorAll('button').forEach(button=>button.disabled=false);
      }
    };
    for(const button of editor.querySelectorAll('[data-delete-deposit]')){
      button.onclick=()=>{
        if(confirm('Supprimer cet acompte de la base de redevance ?')){
          update(entries=>entries.filter(row=>row.id!==button.dataset.deleteDeposit));
        }
      };
    }
  }
  depositsButton.onclick=async()=>{
    depositsButton.disabled=true;
    try{
      await window.emmaMicroLoadSasDeposits();
      openSasDeposits();
    }catch(error){
      console.error(error);
      toast('Impossible de charger les acomptes SAS.');
    }finally{depositsButton.disabled=false;}
  };

  function withdrawalWindow(charge){
    const schedule=withdrawalDate(charge);
    if(schedule){
      const parts=schedule.match(/^(?:le\s+)?(\d{1,2})\s*(?:$)|^(?:(?:du|entre)\s+)?(?:le\s+)?(\d{1,2})\s*(?:au|et|[-–])\s*(?:le\s+)?(\d{1,2})(?:\s+du mois suivant)?\s*$/i);
      if(!parts) return null;
      const start=Number(parts[1]||parts[2]), end=Number(parts[3]||start);
      if(start<1||start>31||end<1||end>31) return null;
      const limitDay=(month,day)=>{
        const [year,index]=month.split('-').map(Number);
        return month+'-'+String(Math.min(day,new Date(Date.UTC(year,index,0)).getUTCDate())).padStart(2,'0');
      };
      return {from:limitDay(charge.mois,start),until:limitDay(end<start?addMonth(charge.mois):charge.mois,end)};
    }
    if(charge.datePrelevement!==undefined) return null;
    const plan=treasuryPlans?.[charge.mois]?.items.find(item=>!(item.amount>0)&&treasuryKey(item.label)===treasuryKey(charge.nom));
    return plan?{from:plan.date,until:plan.until||plan.date}:null;
  }

  function pendingWithdrawals(charges,now){
    return charges.flatMap(charge=>{
      const amount=-Math.round(Number(charge.prev)*100);
      if(!Number.isSafeInteger(amount)||amount<=0||charge.paye===true||
        (charge.banqueIds||[]).length||Number(charge.montant)<0) return [];
      const period=withdrawalWindow(charge);
      if(!period) return [];
      const date=now<period.from?period.from:now>period.until?period.until:now;
      return [{date,amount,name:charge.nom,...period}];
    });
  }

  function fillPendingWithdrawals(line,pending,month,weeks){
    const [year,index]=month.split('-').map(Number);
    const entries=pending.filter(row=>row.date.startsWith(month+'-'));
    const buckets=weeks.map(week=>entries.filter(row=>inSem(row.date,year,index,week.s,week.e)));
    line.cells[0].textContent='À prélever cette semaine';
    [...buckets,buckets.flat()].forEach((bucket,index)=>{
      const cell=line.cells[index+1];
      cell.textContent=money(bucket.reduce((sum,row)=>sum+row.amount,0));
      cell.removeAttribute('onclick');
      cell.title=bucket.map(row=>row.name+' · '+money(row.amount)+' · '+dlbl(row.from)
        +(row.until!==row.from?' au '+dlbl(row.until):'')).join('\n');
    });
  }

  const originalRecap=renderRecap;
  renderRecap=function(){
    const result=originalRecap.apply(this,arguments);
    const linked=DB.banque.filter(row=>row.microInvoice);
    const recap=document.getElementById('recapC');
    if(treasuryPlans===null&&!treasuryLoading){
      treasuryLoading=true;
      refreshTreasuryPlans().then(()=>{
        if(document.getElementById('recapC')?.isConnected) renderRecap();
      }).catch(()=>{}).finally(()=>{treasuryLoading=false;});
    }
    const pending=pendingWithdrawals([...DB.fixes,...DB.variables],today());
    const shownMonths=new Set();
    for(const card of recap.querySelectorAll('.card')){
      const header=card.querySelector('[onclick^="openSemaine"]');
      const month=header?.getAttribute('onclick').match(/openSemaine\('([0-9-]+)'/)?.[1];
      if(!month) continue;
      const [year,index]=month.split('-').map(Number);
      const weeks=semainesDuMois(year,index);
      if(treasuryPlans!==null) renderTreasury(card,month,weeks);
      const tbody=card.querySelector('tbody');
      const line=[...tbody.rows].find(row=>row.cells[0]?.textContent.includes('Redevance + TVA réelles'));
      if(line){
        fillPendingWithdrawals(line,pending,month,weeks);
        shownMonths.add(month);
      }
      const anchor=[...tbody.rows].find(row=>row.cells[0]?.textContent.includes('CA NET TOTAL'));
      if(!anchor) continue;
      const resultRow=[...tbody.rows].find(row=>row.cells[0]?.textContent.includes('RÉSULTAT NET'));
      const addToTotals=(row,items)=>{
        if(!row||row.cells.length!==weeks.length+2) return;
        const buckets=weeks.map(week=>items.filter(item=>inSem(item.date,year,index,week.s,week.e)));
        [...buckets,items].forEach((bucket,offset)=>{
          const cell=row.cells[offset+1];
          const previous=Number(cell.textContent.replace(/[^0-9,.-]/g,'').replace(',','.'));
          const amount=bucket.reduce((sum,item)=>sum+item.microInvoice.amount,0)/100;
          cell.textContent=fm(previous+amount,row===resultRow);
        });
      };
      for(const activity of ['Administratif',rentActivity]){
        const items=linked.filter(row=>row.microInvoice.activity===activity&&row.date.startsWith(month+'-'));
        if(!items.length) continue;
        if(activity==='Administratif') addToTotals(anchor,items);
        addToTotals(resultRow,items);
        const line=tbody.insertRow(anchor.sectionRowIndex);
        line.insertCell().textContent=activity==='Administratif'?'Administratif encaissé':'Sous-location encaissée · hors CA';
        const renderCell=(rows,withDetail)=>{
          const cell=line.insertCell();
          cell.style.textAlign='right';
          cell.textContent=money(rows.reduce((sum,row)=>sum+row.microInvoice.amount,0));
          if(withDetail&&rows.length){
            const button=document.createElement('button');
            button.type='button';
            button.className='btn bg bsm';
            button.textContent=cell.textContent;
            button.onclick=()=>setEditor(activity+' · Règlements',rows.map(row=>`<p>${escape(row.date)} · ${escape(row.microInvoice.number)} · <strong>${money(row.microInvoice.amount)}</strong></p>`).join(''));
            cell.replaceChildren(button);
          }
        };
        for(const week of weeks) renderCell(items.filter(row=>inSem(row.date,year,index,week.s,week.e)),true);
        renderCell(items,false);
      }
    }
    const remainingMonths=[...new Set(pending.map(row=>row.date.slice(0,7)))].filter(month=>!shownMonths.has(month)).sort().reverse();
    if(remainingMonths.length) recap.querySelector(':scope > .empty')?.remove();
    for(const month of remainingMonths){
      const [year,index]=month.split('-').map(Number);
      const weeks=semainesDuMois(year,index);
      const card=document.createElement('section');
      card.className='card';
      card.innerHTML=`<div class="card-hdr">${escape(mf(month))}</div><div style="overflow-x:auto"><table>
        <thead><tr><th></th>${weeks.map(week=>`<th>${week.s} au ${week.e}/${index}</th>`).join('')}<th>TOTAL</th></tr></thead>
        <tbody><tr>${'<td></td>'.repeat(weeks.length+2)}</tr></tbody></table></div>`;
      fillPendingWithdrawals(card.querySelector('tbody tr'),pending,month,weeks);
      recap.append(card);
    }
    return result;
  };

  function renderCharges(){
    const receipts=current.receipts;
    const nativeEsthetics=DB.caisse
      .filter(row=>row.date?.startsWith(monthInput.value+'-')
        &&(!row.typeCaisse||row.typeCaisse==='prestation')&&estLigneCaisseRapprochee(row))
      .reduce((sum,row)=>sum+Math.round((Number(row.montant)||0)*100),0);
    const totalActivity=activity=>receipts.filter(row=>row.activity===activity).reduce((sum,row)=>sum+row.amount,activity==='Esthétique'?nativeEsthetics:0);
    const bases=[
      {key:'esthetique',amount:totalActivity('Esthétique')},
      {key:'admin',amount:totalActivity('Administratif')}
    ];
    const estimate=key=>{
      const active=bases.filter(base=>base.amount!==0);
      if(active.some(base=>rates[base.key+key]==='')) return null;
      return Math.round(active.reduce((sum,base)=>sum+base.amount*Number(rates[base.key+key]),0)/100);
    };
    const settled=Math.max(current.settlements||0,Math.round(-100*DB.variables.filter(row=>row.mois===monthInput.value&&/urssaf/i.test(row.nom)).reduce((sum,row)=>sum+Math.min(0,Number(row.montant)||0),0)));
    const social=estimate('Social');
    const tax=estimate('Tax');
    const display=value=>value===null?'Taux à renseigner':money(value);
    const rentReserve=receipts.some(row=>row.activity===rentActivity&&row.amount>0)
      ?current.rentReserveCents??defaultRentReserve:0;
    const remaining=social===null||tax===null?null:Math.max(0,social+tax-settled)+rentReserve;
    return `<h3>Provisions sur les recettes encaissées</h3>
      <label>Mois <input type="month" data-charges-month value="${escape(monthInput.value)}"></label>
      <p>Base du mois · Esthétique <strong>${money(bases[0].amount)}</strong> · Administratif <strong>${money(bases[1].amount)}</strong></p>
      <p>Cotisations Urssaf · <strong>${display(social)}</strong></p>
      <p>Impôt – versement libératoire · <strong>${display(tax)}</strong></p>
      <p>Prélèvements affectés à ce mois déclaré · ${money(settled)}</p>
      <p>Provision impôts et prélèvements sociaux · Sous-location <strong>${money(rentReserve)}</strong>
        <button type="button" class="btn bg" data-rent-reserve>Modifier</button></p>
      ${remaining===null?'':`<p><strong>Total des provisions restantes · ${money(remaining)}</strong></p>`}
      <details ${Object.values(rates).some(rate=>rate==='')?'open':''}><summary>Taux de la Micro</summary><form data-rates>
      ${[['esthetiqueSocial','Esthétique · Urssaf'],['esthetiqueTax','Esthétique · Impôt'],['adminSocial','Administratif · Urssaf'],['adminTax','Administratif · Impôt']].map(([key,label])=>`<p><label>${label} (%) <input name="${key}" type="number" min="0" max="100" step=".01" value="${escape(rates[key])}" required></label></p>`).join('')}
      <button class="btn bd">Enregistrer les taux</button></form></details>`;
  }

  async function openDraft(kind='admin'){
    const rent=kind==='rent';
    const draftField=rent?'rentDraft':'draft';
    if(!current) return;
    const request=revision;
    let seller={};
    try{
      if(!rent){
        const settings=await db.collection('emmaFacturation').doc(currentUser.uid).collection('private').doc('settings').get();
        seller=settings.data()?.seller||{};
      }
    }catch(error){console.error(error);}
    if(request!==revision||!editor.isConnected) return;
    const rows=current.entries.filter(entry=>!entry.invoice);
    const draft=current[draftField]||{
      id:crypto.randomUUID(),
      lines:rent?[{label:'Sous-location d’une partie du local · '+monthInput.value,quantity:1,unit:'mois',price:500,ids:[]}]:prices.flatMap((line,type)=>{
        const sources=rows.filter(entry=>entry.type===type);
        return sources.length?[{...line,quantity:sources.reduce((sum,entry)=>sum+entry.quantity,0),ids:sources.map(entry=>entry.id)}]:[];
      }),
      issuer:issuerProfile.issuer||'',issuerAddress:issuerProfile.issuerAddress||'',issuerSiret:issuerProfile.issuerSiret||'',
      customer:rent?'LE STUDIO DU SOURCILS':seller.sellerName||'LIMAGE CILS',
      customerAddress:rent?'1055 chemin de la vallée, 13400 Aubagne':[seller.sellerAddress,seller.sellerCity].filter(Boolean).join(', '),
      customerSiret:rent?'':seller.sellerSiret||'', date:today()
    };
    setEditor(rent?'Facture de sous-location':'Facture de sous-traitance',`<form>
      ${[['issuer','Émettrice'],['issuerAddress','Adresse Micro'],['issuerSiret','SIRET Micro'],['customer','Cliente'],['customerAddress','Adresse cliente'],['customerSiret','SIRET cliente']].map(([key,label])=>`<p><label>${label} <input class="fi" name="${key}" value="${escape(draft[key]||issuerProfile[key])}" required></label></p>`).join('')}
      <button type="button" class="btn bg" data-save-issuer>Mémoriser mes coordonnées Micro</button>
      <label>Date de facture <input name="date" type="date" value="${escape(draft.date)}" required></label>
      <label>Échéance <input name="due" type="date" value="${escape(draft.due||draft.date)}" required></label>
      ${rent?' <p><label>Mention TVA applicable <input class="fi" name="vatNote" required></label></p>':''}
      <div data-lines></div><p>Total <strong data-total></strong></p>
      <button type="button" class="btn bg" data-add>Ajouter une ligne</button>
      <button type="button" class="btn bg" data-preview-draft>Voir l’aperçu</button>
      <button class="btn bg" name="action" value="draft" formnovalidate>Enregistrer le brouillon</button>
      <button class="btn bd" name="action" value="issue">Valider la facture</button></form><div data-draft-preview hidden></div>`,true);
    const form=editor.querySelector('form');
    if(rent) form.elements.vatNote.value=draft.vatNote||'';
    const container=form.querySelector('[data-lines]');
    const getLines=()=>[...container.children].map(row=>{
      const fields=row.querySelectorAll('input');
      return {label:fields[0].value.trim(),quantity:fields[1].valueAsNumber||0,
        unit:fields[2].value.trim(),price:fields[3].valueAsNumber||0,ids:JSON.parse(row.dataset.ids)};
    });
    const updateTotal=()=>{form.querySelector('[data-total]').textContent=money(total(getLines()));};
    function addLine(line){
      const row=document.createElement('p');
      row.dataset.ids=JSON.stringify(line.ids||[]);
      row.innerHTML=`<input class="fi" aria-label="Libellé" value="${escape(line.label)}" required>
        <input class="fi" aria-label="Quantité" type="number" min=".01" step=".01" value="${escape(line.quantity)}" required>
        <input class="fi" aria-label="Unité" value="${escape(line.unit)}" required>
        <input class="fi" aria-label="Tarif en euros" type="number" min="0" step=".01" value="${escape(line.price)}" required>
        <button type="button" class="btn bg">Retirer</button>`;
      row.querySelector('button').onclick=()=>{ row.remove(); updateTotal(); };
      container.append(row);
      updateTotal();
    }
    draft.lines.forEach(addLine);
    const saveIssuer=form.querySelector('[data-save-issuer]');
    saveIssuer.onclick=async()=>{
      const fields=new FormData(form);
      const profile=Object.fromEntries(['issuer','issuerAddress','issuerSiret'].map(key=>[key,fields.get(key).trim()]));
      profile.issuerSiret=profile.issuerSiret.replace(/\s/g,'');
      if(!profile.issuer||(profile.issuerSiret&&!/^\d{14}$/.test(profile.issuerSiret))){
        setStatus('Renseigne ton nom. Si tu ajoutes ton SIRET, il doit contenir 14 chiffres.');
        return;
      }
      saveIssuer.disabled=true;
      try{
        await settings().set(emmaMicroFirestoreData({issuerProfile:profile}),emmaMicroFirestoreData({merge:true}));
        issuerProfile=profile;
        setStatus('Coordonnées mémorisées pour tes prochaines factures Micro.');
      }catch(error){
        console.error(error);
        setStatus('Impossible de mémoriser tes coordonnées. Réessaie.');
      }finally{saveIssuer.disabled=false;}
    };
    const draftPreview=editor.querySelector('[data-draft-preview]');
    form.querySelector('[data-preview-draft]').onclick=()=>{
      const lines=getLines();
      const preview={...Object.fromEntries(new FormData(form)),kind,lines,period:monthInput.value,number:'BROUILLON',total:total(lines)};
      draftPreview.innerHTML='<button type="button" class="btn bg" data-back-draft>Retour au brouillon</button>'+invoiceMarkup(preview);
      form.hidden=true;
      form.style.display='none';
      draftPreview.hidden=false;
      draftPreview.querySelector('[data-back-draft]').onclick=()=>{
        draftPreview.hidden=true;
        form.hidden=false;
        form.style.display='';
      };
    };
    form.oninput=updateTotal;
    form.querySelector('[data-add]').onclick=()=>addLine({label:'',quantity:1,unit:'dossier',price:0});
    form.onsubmit=event=>{
      event.preventDefault();
      const next={...Object.fromEntries(new FormData(form)),id:draft.id,kind,lines:getLines()};
      const issue=event.submitter.value==='issue';
      if(issue&&(!next.lines.length||total(next.lines)<=0||next.due<next.date||
        ![next.issuerSiret,next.customerSiret].every(siret=>/^\d{14}$/.test(siret.replace(/\s/g,''))))) {
        setStatus('Vérifie les lignes, les dates et les SIRET avant de valider.');
        return;
      }
      if(issue) issueInvoice(next);
      else save(data=>{data[draftField]=next;});
    };
  }

  async function issueInvoice(draft){
    if(busy||!current||!userRef) return;
    const reference=getMonth(monthInput.value);
    const year=draft.date.slice(0,4);
    const counter=emmaMicroOwner.collection('modules').doc('microInvoiceCounter-'+year);
    const ids=new Set(draft.lines.flatMap(line=>line.ids));
    const original=new Map(current.entries.map(entry=>[entry.id,entry]));
    const request=revision;
    busy=true;
    setStatus('Validation…');
    try{
      await db.runTransaction(async transaction=>{
        const [snapshot,sequence]=await Promise.all([transaction.get(reference),transaction.get(counter)]);
        const data={...empty(),...snapshot.data()};
        if(data.invoices.some(invoice=>invoice.id===draft.id||(draft.kind==='rent'&&invoice.kind==='rent'))) throw new Error('Cette facture a déjà été validée.');
        for(const id of ids){
          const entry=data.entries.find(row=>row.id===id);
          const previous=original.get(id);
          if(!entry||entry.invoice||!previous||entry.quantity!==previous.quantity||entry.price!==previous.price||entry.date!==previous.date){
            throw new Error('Une saisie a changé. Recharge le mois et vérifie le brouillon.');
          }
        }
        const last=(sequence.data()?.last||0)+1;
        const number='MIC-'+year+'-'+String(last).padStart(4,'0');
        data.entries=data.entries.map(entry=>ids.has(entry.id)?{...entry,invoice:number}:entry);
        data.invoices.push({...draft,number,total:total(draft.lines),period:reference.id.slice(-7)});
        data[draft.kind==='rent'?'rentDraft':'draft']=null;
        transaction.set(counter,emmaMicroFirestoreData({last}));
        transaction.set(reference,emmaMicroFirestoreData(data));
      });
      if(request===revision){closeEditor();await refresh();}
    }catch(error){
      console.error(error);
      if(request===revision) setStatus(error.code||error.message?.startsWith('Function Transaction.')
        ?'Enregistrement impossible. Tes champs sont conservés, tu peux réessayer.'
        :error.message);
    }finally{
      busy=false;
    }
  }

  const invoiceStyle=`
    .micro-invoice { box-sizing:border-box; max-width:800px; margin:auto; padding:clamp(14px,4vw,40px); background:#fff; color:#302738; font:14px/1.5 system-ui,sans-serif; border:1px solid #e9dce5; border-radius:16px; }
    .micro-invoice .invoice-header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:end; gap:10px; border-bottom:3px solid #a66786; padding-bottom:12px; margin-bottom:18px; }
    .micro-invoice h1 { margin:0; color:#58344e; font:32px/1.15 Georgia,serif; }
    .micro-invoice p { margin:4px 0; }
    .micro-invoice .invoice-parties { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr)); gap:10px; margin:18px 0; }
    .micro-invoice .invoice-parties section,.micro-invoice .invoice-total { padding:12px; border:1px solid #e9dce5; border-radius:10px; background:#faf4f8; overflow-wrap:anywhere; }
    .micro-invoice .invoice-party-label { font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:#754761; }
    .micro-invoice .invoice-table { overflow-x:auto; }
    .micro-invoice table { width:100%; border-collapse:collapse; }
    .micro-invoice th,.micro-invoice td { padding:8px 5px; border-bottom:1px solid #e9dce5; text-align:right; }
    .micro-invoice th:first-child,.micro-invoice td:first-child { text-align:left; overflow-wrap:anywhere; }
    .micro-invoice .invoice-total { width:fit-content; margin:16px 0 18px auto; display:flex; gap:20px; align-items:baseline; }
    .micro-invoice .invoice-total strong { font-size:21px; }
    .micro-invoice footer { font-size:11px; color:#5e5263; }
    @media print { @page { size:A4; margin:15mm; } .micro-invoice { border:0; padding:0; max-width:none; } .micro-invoice tr,.micro-invoice .invoice-parties,.invoice-total { break-inside:avoid; } }
  `;
  style.textContent+=invoiceStyle;
  function invoiceMarkup(invoice){
    const rent=invoice.kind==='rent';
    const date=value=>value?new Date(value+'T12:00:00').toLocaleDateString('fr-FR'):'—';
    return `<article class="micro-invoice">
      <div class="invoice-header"><div><h1>Facture</h1><p>${rent?'Sous-location':'Sous-traitance administrative'}</p></div>
      <div><strong>${escape(invoice.number)}</strong><p>Émise le ${escape(date(invoice.date))}</p></div></div>
      <p><strong>Période</strong> ${escape(invoice.period)}</p>
      <div class="invoice-parties">
      <section><div class="invoice-party-label">Émettrice</div><strong>${escape(invoice.issuer)} EI</strong><p>${escape(invoice.issuerAddress)}<br>SIRET ${escape(invoice.issuerSiret)}</p></section>
      <section><div class="invoice-party-label">Facturée à</div><strong>${escape(invoice.customer)}</strong><p>${escape(invoice.customerAddress)}<br>SIRET ${escape(invoice.customerSiret)}</p></section></div>
      <div class="invoice-table"><table><thead><tr><th>Désignation</th><th>Quantité</th><th>Tarif</th><th>Total</th></tr></thead><tbody>
      ${invoice.lines.map(line=>`<tr><td>${escape(line.label)}</td><td>${line.quantity} ${escape(line.unit)}</td><td>${money(line.price*100)}</td><td>${money(total([line]))}</td></tr>`).join('')}</tbody></table></div>
      <div class="invoice-total">Total à payer <strong>${money(invoice.total)}</strong></div>
      <footer><p>${escape(rent?invoice.vatNote:'TVA non applicable, art. 293 B du CGI.')}</p>
      <p>Échéance le ${escape(date(invoice.due))} · Paiement par virement · Escompte pour paiement anticipé : néant.</p>
      <p>Pénalités de retard : taux de refinancement de la BCE majoré de 10 points. Indemnité forfaitaire pour frais de recouvrement : 40 €.</p></footer></article>`;
  }

  function previewInvoice(invoice){
    const markup=invoiceMarkup(invoice);
    setEditor('Aperçu de la facture',`<p><button type="button" class="btn bd" data-print-page>Imprimer / Enregistrer en PDF</button></p>${markup}`,true);
    editor.querySelector('[data-print-page]').onclick=()=>{
      const page=window.open('','_blank');
      if(!page){setStatus('Autorise les fenêtres surgissantes pour imprimer.');return;}
      page.opener=null;
      page.document.title=invoice.number;
      const sheet=page.document.createElement('style');
      sheet.textContent=invoiceStyle;
      page.document.head.append(sheet);
      page.document.body.innerHTML=markup;
      page.focus();
      page.print();
    };
  }

  monthInput.onchange=refresh;
  panel.querySelector('[data-entry]').onclick=()=>openEntry();
  panel.querySelector('[data-receipt]').onclick=()=>openReceipt();
  const charges=document.createElement('section');
  charges.style.cssText='display:grid;gap:8px;padding:16px;margin-bottom:16px;border:1px solid #dfe2ee;border-radius:16px;background:#fffcffbd';
  const variablesView=document.getElementById('view-variables');
  variablesView.querySelector('.ss').textContent='Redevance rapprochée en banque · Provisions calculées sur les encaissements';
  variablesView.querySelector('.sh').after(charges);
  const originalVariables=renderVariables;
  renderVariables=function(){
    const result=originalVariables.apply(this,arguments);
    showChargeDates('variablesC',DB.variables);
    for(const row of variablesView.querySelectorAll('#variablesC tbody tr')){
      if(/^TVA(?:\s|$)/i.test(row.cells[0]?.textContent.trim()||'')) row.remove();
    }
    return result;
  };
  const originalRender=renderOngletCompta;
  renderOngletCompta=function(name=nomOngletComptaActif()){
    const result=originalRender(name);
    if(name==='variables'){
      if(current) charges.innerHTML=renderCharges();
      else refresh();
    }
    return result;
  };
  charges.onchange=event=>{
    if(!event.target.matches('[data-charges-month]')||!event.target.value) return;
    monthInput.value=event.target.value;
    refresh();
  };
  charges.onclick=event=>{
    if(event.target.closest('[data-rent-reserve]')&&current) openRentReserve();
  };
  charges.onsubmit=async event=>{
    if(!event.target.matches('[data-rates]')) return;
    event.preventDefault();
    try{
      await settings().set(emmaMicroFirestoreData(Object.fromEntries(new FormData(event.target))),emmaMicroFirestoreData({merge:true}));
      await refresh();
    }catch(error){setStatus(error.message);}
  };
  content.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||!current) return;
    if(button.dataset.deleteEntry) confirmRemoveEntry(button.dataset.deleteEntry);
    if(button.dataset.edit) openEntry(current.entries.find(entry=>entry.id===button.dataset.edit));
    if(button.hasAttribute('data-draft')) openDraft();
    if(button.hasAttribute('data-rent')) openDraft('rent');
    if(button.dataset.returnInvoice) confirmReturnAdminInvoice(button.dataset.returnInvoice);
    if(button.dataset.print) previewInvoice(current.invoices.find(invoice=>invoice.number===button.dataset.print));
  };

  for(const label of document.querySelectorAll('label.mini-action, #view-dashboard label')){
    if(!label.textContent.includes('Importer Planity')) continue;
    const button=document.createElement('button');
    button.className='mini-action';
    button.textContent='Administratif';
    button.onclick=event=>{
      event.stopPropagation();
      goTab('caisse',app.querySelector(".tab[onclick*=caisse]"));
      panel.querySelector('details').open=true;
      if(current) openEntry();
      else showEntry=true;
    };
    label.after(button);
  }
})();
