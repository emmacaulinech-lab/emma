(function mountMicroAccounting(){
  'use strict';
  if(document.body.dataset.emmaSpace==='limagecils') return;

  const rentActivity='Sous-location';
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
  let rates={esthetiqueSocial:'',esthetiqueTax:'',adminSocial:'',adminTax:''};
  const app=document.getElementById('app');
  const panel=document.createElement('section');
  panel.style.cssText='padding:16px';
  panel.innerHTML='<details><summary>Administratif et sous-location</summary><label>Mois <input type="month" class="fi"></label> <button class="btn bg" data-entry>Administratif</button> <button class="btn bg" data-receipt>Enregistrer un règlement</button><p role="status"></p><div data-content></div></details>';
  document.getElementById('view-caisse').prepend(panel);

  const content=panel.querySelector('[data-content]');
  const status=panel.querySelector('[role=status]');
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
      status.textContent='Sélectionne un mois après connexion.';
      return;
    }
    status.textContent='Chargement…';
    try{
      const [snapshot,configuration]=await Promise.all([getMonth(monthInput.value).get(),settings().get()]);
      if(request!==revision) return;
      current={...empty(),...snapshot.data()};
      rates={esthetiqueSocial:'',esthetiqueTax:'',adminSocial:'',adminTax:'',...configuration.data()};
      status.textContent='';
      render();
      charges.innerHTML=renderCharges();
      if(showEntry){showEntry=false;openEntry();}
    }catch(error){
      if(request===revision) status.textContent='Chargement impossible. Sélectionne à nouveau le mois.';
      console.error(error);
    }
  }

  async function save(change, relatedReference){
    if(busy||!current||!userRef) return;
    const reference=getMonth(monthInput.value);
    const request=revision;
    busy=true;
    status.textContent='Enregistrement…';
    try{
      await db.runTransaction(async transaction=>{
        const snapshot=await transaction.get(reference);
        const data={...empty(),...snapshot.data()};
        const sameMonth=relatedReference?.id===reference.id;
        const related=relatedReference&&!sameMonth?{...empty(),...(await transaction.get(relatedReference)).data()}:data;
        change(data,related);
        transaction.set(reference,data);
        if(relatedReference&&!sameMonth) transaction.set(relatedReference,related);
      });
      if(request===revision) await refresh();
    }catch(error){
      if(request===revision) status.textContent=error.message;
    }finally{
      busy=false;
    }
  }

  function render(){
    const pending=current.entries.filter(entry=>!entry.invoice);
    content.innerHTML=`<div data-editor></div><h3>Caisse · Sous-traitance administrative</h3>
      ${current.entries.map(entry=>`<p>${escape(entry.date)} · ${escape(prices[entry.type].label)} · ${entry.quantity} × ${money(entry.price*100)} · ${entry.invoice?escape(entry.invoice):'À facturer'} ${entry.invoice?'':`<button class="btn bg" data-edit="${escape(entry.id)}">Modifier</button>`}</p>`).join('')||'<p>Aucune saisie ce mois-ci.</p>'}
      <button class="btn bd" data-draft ${pending.length||current.draft?'':'disabled'}>${current.draft?'Reprendre le brouillon':'Créer la facture du mois'}</button>
      <h3>Sous-location</h3>
      <button class="btn bd" data-rent ${current.invoices.some(invoice=>invoice.kind==='rent')?'disabled':''}>${current.rentDraft?'Reprendre la facture de sous-location':'Créer la facture de sous-location'}</button>
      <h3>Factures du mois</h3>
      ${current.invoices.map(invoice=>`<p>${escape(invoice.number)} · ${escape(invoice.customer)} · ${money(invoice.total)} · ${invoice.paid===invoice.total?'Payée':'Reste '+money(invoice.total-(invoice.paid||0))} · <button class="btn bg" data-print="${escape(invoice.number)}">Imprimer / PDF</button></p>`).join('')||'<p>Aucune facture validée.</p>'}
      <h3>Recettes encaissées</h3>
      ${(current.receipts||[]).map(row=>`<p>${escape(row.date)} · ${escape(row.activity)} · ${money(row.amount)} ${escape(row.invoice||'')}</p>`).join('')||'<p>Aucun encaissement saisi.</p>'}
      `;
  }

  function openEntry(entry){
    if(!current) return;
    const editor=content.querySelector('[data-editor]');
    editor.innerHTML=`<form><h3>${entry?'Modifier la saisie':'Saisir mon administratif'}</h3>
      <label>Date <input class="fi" name="date" type="date" value="${entry?.date||dateDefault()}" required></label>
      ${prices.map((line,index)=>`<p><label>${line.label} · ${money(line.price*100)}/${line.unit} <input class="fi" name="quantity${index}" type="number" min="0" step="${index?'1':'0.01'}" value="${entry?.type===index?entry.quantity:''}" ${entry&&entry.type!==index?'disabled':''}></label></p>`).join('')}
      <button class="btn bd">Enregistrer</button></form>`;
    editor.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const values=new FormData(event.target);
      const date=values.get('date');
      if(!date.startsWith(monthInput.value+'-')){
        status.textContent='Choisis une date dans le mois affiché.';
        return;
      }
      const rows=prices.flatMap((line,type)=>{
        const quantity=Number(values.get('quantity'+type));
        return quantity>0?[{id:entry?.id||crypto.randomUUID(),date,type,quantity,price:line.price}]:[];
      });
      if(!rows.length){status.textContent='Saisis au moins une quantité.';return;}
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
    const editor=content.querySelector('[data-editor]');
    editor.innerHTML=`<form><h3>Saisir un encaissement</h3>
      <label>Date <input name="date" type="date" value="${movement?.date||dateDefault()}" required ${movement?"readonly":""}></label>
      <label>Activité <select name="activity"><option>Esthétique</option><option>Administratif</option><option>${rentActivity}</option></select></label>
      <label>Montant (€) <input name="amount" type="number" min=".01" step=".01" value="${movement?movement.amount/100:""}" required ${movement?"readonly":""}></label>
      <label>Référence de facture (facultative) <input name="invoice" placeholder="MIC-AAAA-NNNN"></label>
      <label>Mois des prestations de cette facture <input type="month" name="invoiceMonth" value="${monthInput.value}"></label>
      <button class="btn bd">Enregistrer</button></form>`;
    editor.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const fields=Object.fromEntries(new FormData(event.target));
      if(!fields.date.startsWith(monthInput.value+'-')){
        status.textContent='Choisis une date dans le mois affiché.';
        return;
      }
      const receipt={date:fields.date,activity:fields.activity,invoice:fields.invoice.trim().toUpperCase(),amount:Math.round(Number(fields.amount)*100)};
      if(!Number.isSafeInteger(receipt.amount)||receipt.amount<=0) return;
      if(receipt.invoice&&!fields.invoiceMonth){
        status.textContent='Choisis le mois de la facture.';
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
        data.receipts.push({...receipt,bankId:movement?.id||''});
      },receipt.invoice?getMonth(fields.invoiceMonth):undefined);
    };
  }

  function renderCharges(){
    const receipts=current.receipts;
    const nativeEsthetics=DB.caisse
      .filter(row=>row.date?.startsWith(monthInput.value+'-')&&estLigneCaisseRapprochee(row))
      .reduce((sum,row)=>sum+Math.round((Number(row.montant)||0)*100),0);
    const totalActivity=activity=>receipts.filter(row=>row.activity===activity).reduce((sum,row)=>sum+row.amount,activity==='Esthétique'?nativeEsthetics:0);
    const estimate=key=>{
      if(rates['esthetique'+key]===''||rates['admin'+key]==='') return null;
      return Math.round((totalActivity('Esthétique')*Number(rates['esthetique'+key])+totalActivity('Administratif')*Number(rates['admin'+key]))/100);
    };
    const settled=Math.max(current.settlements||0,Math.round(-100*DB.variables.filter(row=>row.mois===monthInput.value&&/urssaf/i.test(row.nom)).reduce((sum,row)=>sum+Math.min(0,Number(row.montant)||0),0)));
    const social=estimate('Social');
    const tax=estimate('Tax');
    const display=value=>value===null?'Taux à renseigner':money(value);
    return `<h3>Charges variables · estimations sur les recettes encaissées</h3>
      <p>Cotisations Urssaf · ${display(social)}</p><p>Impôt – versement libératoire · ${display(tax)}</p>
      <p>Prélèvements affectés à ce mois déclaré · ${money(settled)}</p>
      ${social===null||tax===null?'':`<p>Provision restante · ${money(Math.max(0,social+tax-settled))}</p>`}
      <details><summary>Taux de la Micro</summary><form data-rates>
      ${[['esthetiqueSocial','Esthétique · Urssaf'],['esthetiqueTax','Esthétique · Impôt'],['adminSocial','Administratif · Urssaf'],['adminTax','Administratif · Impôt']].map(([key,label])=>`<p><label>${label} (%) <input name="${key}" type="number" min="0" max="100" step=".01" value="${escape(rates[key])}" required></label></p>`).join('')}
      <button class="btn bd">Enregistrer les taux</button></form></details>`;
  }

  async function openDraft(kind='admin'){
    const rent=kind==='rent';
    const draftField=rent?'rentDraft':'draft';
    if(!current) return;
    const editor=content.querySelector('[data-editor]');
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
      issuer:'',issuerAddress:'',issuerSiret:'',
      customer:rent?'LE STUDIO DU SOURCILS':seller.sellerName||'LIMAGE CILS',
      customerAddress:rent?'1055 chemin de la vallée, 13400 Aubagne':[seller.sellerAddress,seller.sellerCity].filter(Boolean).join(', '),
      customerSiret:rent?'':seller.sellerSiret||'', date:today()
    };
    editor.innerHTML=`<form><h3>Brouillon · Facture de ${rent?'sous-location':'sous-traitance'}</h3>
      ${[['issuer','Émettrice'],['issuerAddress','Adresse Micro'],['issuerSiret','SIRET Micro'],['customer','Cliente'],['customerAddress','Adresse cliente'],['customerSiret','SIRET cliente']].map(([key,label])=>`<p><label>${label} <input class="fi" name="${key}" value="${escape(draft[key])}" required></label></p>`).join('')}
      <label>Date de facture <input name="date" type="date" value="${escape(draft.date)}" required></label>
      <label>Échéance <input name="due" type="date" value="${escape(draft.due||draft.date)}" required></label>
      ${rent?' <p><label>Mention TVA applicable <input class="fi" name="vatNote" required></label></p>':''}
      <div data-lines></div><p>Total <strong data-total></strong></p>
      <button type="button" class="btn bg" data-add>Ajouter une ligne</button>
      <button class="btn bg" name="action" value="draft" formnovalidate>Enregistrer le brouillon</button>
      <button class="btn bd" name="action" value="issue">Valider la facture</button></form>`;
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
    form.oninput=updateTotal;
    form.querySelector('[data-add]').onclick=()=>addLine({label:'',quantity:1,unit:'dossier',price:0});
    form.onsubmit=event=>{
      event.preventDefault();
      const next={...Object.fromEntries(new FormData(form)),id:draft.id,kind,lines:getLines()};
      const issue=event.submitter.value==='issue';
      if(issue&&(!next.lines.length||total(next.lines)<=0||next.due<next.date||
        ![next.issuerSiret,next.customerSiret].every(siret=>/^\d{14}$/.test(siret.replace(/\s/g,''))))) {
        status.textContent='Vérifie les lignes, les dates et les SIRET avant de valider.';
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
    status.textContent='Validation…';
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
        transaction.set(counter,{last});
        transaction.set(reference,data);
      });
      if(request===revision) await refresh();
    }catch(error){
      if(request===revision) status.textContent=error.message;
    }finally{
      busy=false;
    }
  }

  function printInvoice(invoice){
    const page=window.open('','_blank');
    if(!page){status.textContent='Autorise les fenêtres surgissantes pour imprimer.';return;}
    page.opener=null;
    page.document.title=invoice.number;
    page.document.body.style.cssText='font:16px system-ui;margin:40px';
    page.document.body.innerHTML=`<h1>Facture ${escape(invoice.number)}</h1>
      <p>Émise le ${escape(invoice.date)} · ${invoice.kind==='rent'?'Sous-location de':'Prestations de'} ${escape(invoice.period)}</p>
      <p><strong>${escape(invoice.issuer)} EI</strong><br>${escape(invoice.issuerAddress)}<br>SIRET ${escape(invoice.issuerSiret)}</p>
      <p>Facturée à <strong>${escape(invoice.customer)}</strong><br>${escape(invoice.customerAddress)}<br>SIRET ${escape(invoice.customerSiret)}</p>
      <table style="width:100%;text-align:left"><thead><tr><th>Prestation</th><th>Quantité</th><th>Tarif</th><th>Total</th></tr></thead><tbody>
      ${invoice.lines.map(line=>`<tr><td>${escape(line.label)}</td><td>${line.quantity} ${escape(line.unit)}</td><td>${money(line.price*100)}</td><td>${money(total([line]))}</td></tr>`).join('')}</tbody></table>
      <h2>Total à payer · ${money(invoice.total)}</h2>
      <p>${escape(invoice.kind==='rent'?invoice.vatNote:'TVA non applicable, art. 293 B du CGI.')}</p>
      <p>Échéance ${escape(invoice.due)} · Paiement par virement. Escompte pour paiement anticipé : néant.</p>
      <p>Pénalités de retard : taux de refinancement de la BCE majoré de 10 points. Indemnité forfaitaire pour frais de recouvrement : 40 €.</p>`;
    page.print();
  }

  monthInput.onchange=refresh;
  panel.querySelector('[data-entry]').onclick=()=>openEntry();
  panel.querySelector('[data-receipt]').onclick=()=>openReceipt();
  const charges=document.createElement('section');
  charges.style.padding='16px';
  document.getElementById('view-variables').prepend(charges);
  const originalRender=renderOngletCompta;
  renderOngletCompta=function(name=nomOngletComptaActif()){
    const result=originalRender(name);
    if(name==='variables'){
      if(current) charges.innerHTML=renderCharges();
      else refresh();
    }
    return result;
  };
  charges.onsubmit=async event=>{
    if(!event.target.matches('[data-rates]')) return;
    event.preventDefault();
    try{
      await settings().set(Object.fromEntries(new FormData(event.target)),{merge:true});
      await refresh();
    }catch(error){status.textContent=error.message;}
  };
  content.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||!current) return;
    if(button.dataset.edit) openEntry(current.entries.find(entry=>entry.id===button.dataset.edit));
    if(button.hasAttribute('data-draft')) openDraft();
    if(button.hasAttribute('data-rent')) openDraft('rent');
    if(button.dataset.print) printInvoice(current.invoices.find(invoice=>invoice.number===button.dataset.print));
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
