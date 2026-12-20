(function configureMicroWorkspace(){
  'use strict';
  if(document.body.dataset.emmaSpace==='limagecils') return;
  const app=document.getElementById('app');

  if(!emmaMicroFrame){
    let frame;
    let pendingPayment;
    const open=document.createElement('button');
    open.className='logout-btn';
    open.textContent='Micro →';
    app.querySelector('.hdr-title').after(open);
    window.emmaMicroSession=()=>({
      user:chargementReussi&&currentUser?.uid===emmaValidatedUid?currentUser:null,
      owner:userRef,auth,db
    });
    window.emmaMicroUpdateSasCaisse=(uid,rows)=>{
      if(window.emmaMicroSession().user?.uid===uid) DB.caisse=JSON.parse(JSON.stringify(rows));
    };
    window.fermerComptaMicro=()=>{
      pendingPayment=undefined;
      if(frame) frame.hidden=true;
      app.classList.add('visible');
    };
    function openMicro(){
      if(!window.emmaMicroSession().user) return;
      if(!frame){
        frame=document.createElement('iframe');
        frame.title='Ma compta · Micro';
        frame.style.cssText='border:0;position:fixed;inset:0;width:100%;height:100%;z-index:999;background:white';
        const url=new URL(location.href);
        url.searchParams.set('compta','micro');
        url.searchParams.delete('microTest');
        frame.src=url.href;
        document.body.append(frame);
      }
      frame.hidden=false;
      app.classList.remove('visible');
      return true;
    }
    open.onclick=openMicro;
    function deliverPayment(){
      if(!pendingPayment||!frame||frame.hidden) return;
      if(frame.contentWindow.emmaReceiveMicroPayment?.(pendingPayment)) pendingPayment=undefined;
    }
    window.emmaDeliverMicroPayment=deliverPayment;
    window.emmaOpenMicroPayment=details=>{
      if(!window.emmaMicroSession().user) return false;
      pendingPayment=details;
      if(!openMicro()){pendingPayment=undefined;return false;}
      deliverPayment();
      return true;
    };
    const lock=verrouillerSessionEmma;
    verrouillerSessionEmma=function(){
      pendingPayment=undefined;
      frame?.remove();
      frame=undefined;
      return lock.apply(this,arguments);
    };
    return;
  }

  const {user,owner:account}=window.parent.emmaMicroSession();
  if(!user||!account){
    window.parent.fermerComptaMicro?.();
    return;
  }
  const testMode=new URLSearchParams(location.search).get('microTest')==='1';
  const owner=testMode?{
    collection(name){
      return {doc:id=>account.collection(name).doc('essai-micro-'+id)};
    }
  }:account;
  // Firestore is running in the parent window and checks object prototypes.
  // The accounting documents contain only JSON data.
  window.emmaMicroFirestoreData=value=>window.parent.JSON.parse(JSON.stringify(value));
  const allowed={
    modules:new Set(['comptabilite','agenda','boutique']),
    settings:new Set(['params']),
    data:new Set(['caisse_virtuelle'])
  };
  // Every legacy accounting write in the frame must resolve to a Micro document.
  userRef={
    collection(name){
      return {doc(id){
        if(!allowed[name]?.has(id)) throw new Error('Document inaccessible depuis Ma compta Micro.');
        const reference=owner.collection(name).doc('micro-'+id);
        return {
          get:()=>reference.get(),
          set:(data,options)=>options===undefined
            ?reference.set(emmaMicroFirestoreData(data))
            :reference.set(emmaMicroFirestoreData(data),emmaMicroFirestoreData(options))
        };
      }};
    }
  };
  window.emmaMicroOwner=owner;
  currentUser=user;
  syncAgendaVersJournal=async function(){
    if(testMode) return;
    if(window.parent.emmaMicroSession().user?.uid!==user.uid) throw Error('Session modifiée.');
    const day=document.getElementById('agenda-date')?.value||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
    await window.parent.syncAgendaVersJournal(agendaData,day);
  };
  const back=app.querySelector('.hdr .logout-btn');
  back.textContent='← SAS';
  back.onclick=()=>window.parent.fermerComptaMicro();
  app.querySelector('.hdr-title span').textContent=testMode?'Micro · Essai':'Comptabilité Micro';
  app.querySelector('.hdr-right .logout-btn')?.remove();
  app.querySelector('.emma-bottom-nav')?.remove();
  app.querySelector('.tab[onclick*="factures"]')?.remove();
  document.getElementById('loginPage').style.display='none';

  if(testMode){
    const banner=document.createElement('div');
    banner.style.cssText='display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:10px;padding:10px;background:#fff2d9;color:#644519';
    banner.innerHTML='<strong>Mode essai · Comptabilité fictive</strong><button class="btn bg bsm" type="button">Charger un exemple de rapprochement</button><span role="status"></span>';
    app.querySelector('.tabs').after(banner);
    const demo=banner.querySelector('button');
    const status=banner.querySelector('[role=status]');
    for(const input of app.querySelectorAll('input[onchange*="importerPlanity"]')){
      input.disabled=true;
      const label=input.closest('label');
      if(label) label.hidden=true;
    }
    demo.onclick=async()=>{
      if(!chargementReussi||demo.disabled) return;
      demo.disabled=true;
      status.textContent='Création de l’exemple…';
      const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
      const month=date.slice(0,7);
      const number='ESSAI-'+genId();
      const invoice={id:number,kind:'admin',number,period:month,date,due:date,
        issuer:'Entreprise fictive',issuerAddress:'Adresse de démonstration',issuerSiret:'',
        customer:'Client de démonstration',customerAddress:'Adresse de démonstration',customerSiret:'',
        lines:[{label:'Prestation administrative',quantity:10,unit:'h',price:45,ids:[]}],total:45000};
      const movements=[200,250].map(montant=>({id:genId(),date,nom:'Virement de démonstration · '+montant+' €',montant,categorie:'VIR',tva:0}));
      try{
        const bank=owner.collection('modules').doc('micro-comptabilite');
        const invoices=owner.collection('modules').doc('microAccounting-'+month);
        DB.banque=await db.runTransaction(async transaction=>{
          const [bankDoc,invoiceDoc]=await Promise.all([transaction.get(bank),transaction.get(invoices)]);
          const rows=JSON.parse(bankDoc.data()?.banque||'[]').concat(movements);
          const stored=invoiceDoc.data()||{};
          transaction.set(bank,emmaMicroFirestoreData({banque:JSON.stringify(rows)}),emmaMicroFirestoreData({merge:true}));
          transaction.set(invoices,emmaMicroFirestoreData({invoices:[...(stored.invoices||[]),invoice]}),emmaMicroFirestoreData({merge:true}));
          return rows;
        });
        status.textContent='Facture fictive de 450 € et deux virements de 200 € et 250 € prêts.';
        goTab('banque',app.querySelector('.tab[onclick*="banque"]'));
      }catch(error){
        console.error(error);
        status.textContent='Impossible de charger l’exemple. Réessaie.';
      }finally{demo.disabled=false;}
    };
  }

  const sasMode='SAS';
  const originalSasForm=buildForm;
  buildForm=function(ctx,id){
    const html=originalSasForm.apply(this,arguments);
    if(ctx!=='caisse') return html;
    const entry=DB.caisse.find(row=>row.id===id);
    return html.replace(/(<select id="fMode">[\s\S]*?)(<\/select>)/,
      '$1<option value="SAS"'+(entry?.reglement===sasMode?' selected':'')+'>Encaissé par la SAS</option>$2')
      +'<div class="fr" id="sasPaymentDateField"'+(entry?.reglement===sasMode?'':' hidden')+'>'
      +'<label for="sasPaymentDate">Date d’encaissement SAS</label><input id="sasPaymentDate" type="date" value="'
      +(entry?.sasPaymentDate||'')+'"></div>';
  };
  document.addEventListener('change',event=>{
    const field=document.getElementById('sasPaymentDateField');
    if(event.target.id==='fMode'&&field) field.hidden=event.target.value!==sasMode;
  });
  const modeFilter=document.getElementById('cm');
  if(modeFilter) modeFilter.add(new Option('Encaissé par la SAS',sasMode));

  const originalAuto=renderAuto;
  renderAuto=function(){
    const rows=DB.caisse;
    DB.caisse=rows.map(row=>row.reglement===sasMode?{...row,reglement:'PLANITY'}:row);
    try{return originalAuto.apply(this,arguments);}
    finally{DB.caisse=rows;}
  };

  let savingSas=false;
  const normalizeSasName=name=>String(name||'').trim().toLowerCase();
  const sameSasPayment=(row,entry)=>row.date===entry.sasPaymentDate&&
    normalizeSasName(row.nom)===normalizeSasName(entry.nom)&&
    Math.round(Number(row.montant)*100)===Math.round(entry.montant*100)&&
    (row.praticien||'')===(entry.praticien||'');
  const sasRowLinked=(row,bank)=>row.rapprocheBanque||row.chqDepose||
    bank.some(movement=>(movement.caisseIds||[]).includes(row.id));

  async function saveSasPair(previous,entry,rowId){
    if(savingSas) return false;
    savingSas=true;
    const micro=owner.collection('modules').doc('micro-comptabilite');
    const sas=owner.collection('modules').doc('comptabilite');
    const fallback=owner.collection('data').doc('main');
    const deposits=owner.collection('modules').doc('microPlanitySasDeposits');
    const write=(transaction,ref,data)=>transaction.set(ref,emmaMicroFirestoreData(data),emmaMicroFirestoreData({merge:true}));
    try{
      const result=await db.runTransaction(async transaction=>{
        const [microDoc,sasDoc,depositDoc]=await Promise.all([transaction.get(micro),transaction.get(sas),transaction.get(deposits)]);
        if(window.parent.emmaMicroSession().user?.uid!==user.uid) throw Error('Session modifiée.');
        const microData=microDoc.data()||{}, sasData=sasDoc.data()||{};
        const old=sasData.caisse==null||sasData.banque==null?(await transaction.get(fallback)).data()||{}:{};
        const microRows=JSON.parse(microData.caisse||'[]');
        let sasRows=JSON.parse(sasData.caisse??old.caisse??'[]');
        const sasBank=JSON.parse(sasData.banque??old.banque??'[]');
        const microBank=JSON.parse(microData.banque||'[]');
        const current=microRows.find(row=>row.id===rowId);
        if(Boolean(previous)!==Boolean(current)||previous&&
          (previous.montant!==current.montant||previous.reglement!==current.reglement||previous.date!==current.date||previous.nom!==current.nom)){
          throw Error('Cette ligne a changé sur un autre appareil. Rouvre la Caisse Micro.');
        }
        if(current&&current.reglement!==sasMode&&(current.depose&&current.reglement==='ESP'||sasRowLinked(current,microBank))){
          throw Error('Annule d’abord le rapprochement bancaire de cette ligne Micro.');
        }
        const mirrorId='micro-sas-'+rowId;
        const mirror=sasRows.find(row=>row.id===mirrorId&&row.sourceMicroSas===rowId);
        const isSas=entry?.reglement===sasMode;
        const keepMirror=mirror&&isSas&&sameSasPayment(mirror,entry)&&mirror.prestation===entry.prestation;
        if(mirror&&!keepMirror){
          if(sasRowLinked(mirror,sasBank)) throw Error('La copie SAS est rapprochée. Annule son rapprochement avant de modifier ou supprimer cette ligne.');
          sasRows=sasRows.filter(row=>row.id!==mirrorId);
        }
        if(isSas&&!keepMirror){
          const matches=sasRows.filter(row=>sameSasPayment(row,entry));
          if(matches.length>1||matches.some(row=>row.sourceMicroSas)||
            microRows.some(row=>row.id!==rowId&&row.reglement===sasMode&&sameSasPayment({...row,date:row.sasPaymentDate},entry))){
            throw Error('Cette opération SAS correspond déjà à une autre ligne. Vérifie les deux caisses.');
          }
          if(!matches.length){
            const {sasPaymentDate,...copy}=entry;
            sasRows=[...sasRows,{...copy,id:mirrorId,date:sasPaymentDate,reglement:'PLANITY',
              ignorerRapprochement:false,depose:true,sourceMicroSas:rowId}];
          }
        }
        const next=[...microRows.filter(row=>row.id!==rowId),...(entry?[entry]:[])];
        const legacy=depositDoc.data()?.entries||[];
        const matches=isSas?legacy.filter(row=>row.date===entry.date&&
          normalizeSasName(row.label)===normalizeSasName(entry.nom)&&row.amount===Math.round(entry.montant*100)):[];
        if(matches.length>1) throw Error('Plusieurs anciens acomptes correspondent. Vérifie les anciens acomptes SAS.');
        const remaining=matches.length?legacy.filter(row=>row.id!==matches[0].id):legacy;
        write(transaction,micro,{caisse:JSON.stringify(next)});
        if(mirror&&!keepMirror||isSas&&!keepMirror) write(transaction,sas,{caisse:JSON.stringify(sasRows)});
        if(matches.length) write(transaction,deposits,{entries:remaining});
        return {next,sasRows,remaining};
      });
      DB.caisse=result.next;
      window.emmaMicroSasDeposits=result.remaining;
      if(!testMode) window.parent.emmaMicroUpdateSasCaisse(user.uid,result.sasRows);
      return true;
    }catch(error){toast(error.message||'Enregistrement des deux caisses impossible.');return false;}
    finally{savingSas=false;}
  }

  const originalSaveSasEntry=saveEntry;
  saveEntry=async function(addAnother=false){
    if(savingSas) return;
    const previous=mCtx==='caisse'?DB.caisse.find(row=>row.id===mEditId):null;
    const mode=mCtx==='caisse'?g('fMode'):'';
    if(mode!==sasMode&&previous?.reglement!==sasMode) return originalSaveSasEntry.apply(this,arguments);
    const isSas=mode===sasMode;
    const id=previous?.id||genId(),date=g('fDate'),nom=g('fNom').trim(),montant=Number(g('fMnt'));
    const sasPaymentDate=g('sasPaymentDate')||date;
    const typeCaisse=g('fTypeCaisse')||'prestation', produit=g('fProduit').trim();
    if(!date||!nom||!Number.isFinite(montant)||montant<=0||(typeCaisse==='produit'&&!produit)){
      toast('Vérifie la date, le nom et le montant.');return;
    }
    const entry={...previous,id,date,nom,montant,tel:g('fTel'),typeCaisse,
      praticien:typeCaisse==='produit'?'':g('fPrat'),produit:typeCaisse==='produit'?produit:'',
      prestation:typeCaisse==='produit'?'🛍️ '+produit:g('fPrest'),horsRedevance:typeCaisse==='produit',
      reglement:mode,paye:isSas||['PLANITY','CHQ'].includes(mode)||(mode!=='VIR'&&g('fPaye')==='1'),
      depose:['PLANITY','CHQ','VIR'].includes(mode),rapprocheBanque:false,chqDepose:false,ignorerRapprochement:isSas};
    if(isSas) entry.sasPaymentDate=sasPaymentDate;
    else delete entry.sasPaymentDate;
    if(await saveSasPair(previous,entry,id)){
      if(addAnother) openModal('caisse');
      else closeMo('mainModal');
      renderAll();
      toast('✓ Enregistré');
    }
  };

  const originalDeleteSasEntry=delEntry;
  delEntry=async function(table,id){
    const entry=table==='caisse'?DB.caisse.find(row=>row.id===id):null;
    if(entry?.reglement!==sasMode) return originalDeleteSasEntry.apply(this,arguments);
    if(confirm('Supprimer cette ligne Micro et sa copie automatique dans la SAS ?')&&await saveSasPair(entry,null,id)){
      renderAll();
      toast('Supprimé');
    }
  };

  const prestationSoumise=row=>(!row.typeCaisse||row.typeCaisse==='prestation')
    && row.horsRedevance!==true && row.montant>0;
  const prestationEncaissee=row=>prestationSoumise(row)
    && (row.paye===true||row.rapprocheBanque===true
      || (row.reglement==='ESP'&&row.depose===true)
      || (row.reglement==='CHQ'&&row.chqDepose===true));
  const baseRedevanceMicro=rows=>rows.reduce((sum,row)=>{
    const part=['MARIE','GIULIA'].includes(row.praticien)?Number(PARAMS.tauxSoc):1;
    return sum+Number(row.montant)*part;
  },0);
  redevDeposee=rows=>baseRedevanceMicro(rows.filter(row=>prestationEncaissee(row)
    && (['CHQ','VIR','PLANITY',sasMode].includes(row.reglement)
      || (row.reglement==='ESP'&&row.depose===true))))*PARAMS.redev;
  const modesMicro=['ESP','VIR','CHQ','PLANITY'];
  const arrondiRedev=value=>Math.round((value+Number.EPSILON)*100)/100;
  const redevanceMicroDue=rows=>{
    // Reprendre le calcul CA NET SOCIÉTÉ du récap, sur les prestations soumises uniquement.
    const eligible=rows.filter(prestationSoumise);
    const total=items=>items.reduce((sum,row)=>sum+Number(row.montant),0);
    const nonCash=['VIR','CHQ','PLANITY'];
    let net=total(eligible.filter(row=>nonCash.includes(row.reglement)))+
      total(eligible.filter(row=>row.reglement==='ESP'&&row.praticien===''));
    for(const practitioner of ['MARIE','GIULIA']){
      const own=eligible.filter(row=>row.praticien===practitioner);
      const sas=total(own.filter(row=>row.reglement===sasMode));
      const cash=total(own)*Number(PARAMS.tauxSoc)-total(own.filter(row=>nonCash.includes(row.reglement)))-sas;
      net+=sas?Math.max(0,cash):cash;
    }
    return arrondiRedev(net*PARAMS.redev);
  };
  const redevanceSasDue=rows=>arrondiRedev(baseRedevanceMicro(rows.filter(row=>prestationSoumise(row)&&row.reglement===sasMode))*PARAMS.redev);
  redevDue=rows=>redevanceMicroDue(rows)+redevanceSasDue(rows);

  // Le CA des prestations Micro et les acomptes encaissés par la SAS restent distincts.
  // Les ventes de produits et les revenus administratifs ne sont pas soumis.
  const recapRedevanceOriginal=renderRecap;
  renderRecap=function(){
    const result=recapRedevanceOriginal.apply(this,arguments);
    for(const card of document.querySelectorAll('#recapC .card')){
      const month=card.querySelector('[onclick^="openSemaine"]')?.getAttribute('onclick')?.match(/openSemaine\('([0-9-]+)'/)?.[1];
      if(!month)continue;
      const [year,index]=month.split('-').map(Number),weeks=semainesDuMois(year,index);
      const table=card.querySelector('tbody');
      if(!table)continue;
      const find=label=>[...table.rows].find(row=>row.cells[0]?.textContent.includes(label));
      const due=find('Total redevance due'),dep=find('Redevance déposée'),gap=find('Écart redevance');
      if(!due||!dep||!gap)continue;
      const buckets=weeks.map(w=>DB.caisse.filter(row=>inSem(row.date,year,index,w.s,w.e)));
      const microDue=buckets.map(redevanceMicroDue);
      const microDep=buckets.map(rows=>arrondiRedev(redevDeposee(rows.filter(row=>modesMicro.includes(row.reglement)))));
      const sasDue=buckets.map((rows,i)=>arrondiRedev(redevanceSasDue(rows)+redevanceAcomptesSas(date=>inSem(date,year,index,weeks[i].s,weeks[i].e))));
      const microGap=microDue.map((value,i)=>arrondiRedev(value-microDep[i]));
      const sum=values=>arrondiRedev(values.reduce((total,value)=>total+value,0));
      const fill=(row,label,values,description)=>{
        row.cells[0].textContent=label;
        [...values,sum(values)].forEach((value,i)=>{
          const cell=row.cells[i+1];if(!cell)return;
          cell.textContent=fa(value);cell.title=description;
          cell.removeAttribute('onclick');
          cell.style.color=Math.abs(value)<.005?'var(--mut)':value<0?'var(--dep)':'var(--rec)';
        });
      };
      fill(dep,'→ Redevance Micro déposée',microDep,'Prestations Micro déposées, hors acomptes SAS');
      fill(gap,'→ Écart redevance Micro',microGap,'Redevance Micro due moins redevance Micro déposée');
      fill(due,'💰 Total redevance Micro due',microDue,'10 % (ou taux paramétré) du CA net des prestations Micro, hors produits et administratif');
      const sas=due.cloneNode(true);due.after(sas);
      fill(sas,'→ Redevance acomptes SAS',sasDue,'Acomptes encaissés par la SAS, hors CA Micro');
      const combined=due.cloneNode(true);sas.after(combined);
      fill(combined,'💰 Total redevance Micro + SAS',microDue.map((value,i)=>arrondiRedev(value+sasDue[i])),'Redevance totale due, Micro et acomptes SAS réunis');
    }
    return result;
  };

  function modelesDeCharges(rows,table,month){
    const sourceMonth=rows.map(row=>row.mois).filter(value=>/^\d{4}-\d{2}$/.test(value)).sort().at(-1);
    return rows.filter(row=>row.mois===sourceMonth&&row.nom?.trim()
      && !(table==='variables'&&['TVA','REDEVANCE','ACHAT','ACHATS'].includes(row.nom.trim().toUpperCase())))
      .map(row=>({
        id:genId(),mois:month,nom:row.nom.trim(),montant:0,
        prev:-Math.abs(Number(row.prev)||Number(row.montant)||0),
        ...(table==='fixes'?{paye:false}:{})
      }));
  }

  function ouvrirRepriseCharges(){
    if(!chargementReussi) return;
    const dialog=document.createElement('dialog');
    dialog.style.cssText='margin:auto;width:min(420px,calc(100% - 28px));border:1px solid #eadce5;border-radius:20px;padding:20px;background:#fffcfe;color:#2e2530';
    dialog.innerHTML='<form style="display:grid;gap:12px"><h2>Reprendre les charges SAS</h2><p>Copie les lignes du dernier mois disponible de chaque rubrique en charges prévues.</p><label>Mois Micro <input class="fi" type="month" name="month" required></label><p role="status"></p><div style="display:flex;gap:8px"><button class="btn bg" type="button">Annuler</button><button class="btn bd">Reprendre</button></div></form>';
    const form=dialog.querySelector('form');
    form.elements.month.value=[new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'}).slice(0,7),'2026-12'].sort().at(-1);
    const [cancel,submit]=form.querySelectorAll('button');
    const status=form.querySelector('[role=status]');
    cancel.onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.addEventListener('cancel',event=>{if(submit.disabled) event.preventDefault();});
    form.onsubmit=async event=>{
      event.preventDefault();
      if(submit.disabled) return;
      const month=form.elements.month.value;
      if(!/^\d{4}-\d{2}$/.test(month)) return;
      submit.disabled=cancel.disabled=true;
      status.textContent='Reprise en cours…';
      try{
        const sas=owner.collection('modules').doc('comptabilite');
        const micro=owner.collection('modules').doc('micro-comptabilite');
        const tables=['fixes','variables'];
        const source=(await sas.get()).data()||{};
        const legacy=tables.some(table=>source[table]==null)
          ?(await owner.collection('data').doc('main').get()).data()||{}:{};
        const templates=Object.fromEntries(tables.map(table=>[
          table,modelesDeCharges(JSON.parse(source[table]??legacy[table]??'[]'),table,month)
        ]));
        const result=await db.runTransaction(async transaction=>{
          const stored=(await transaction.get(micro)).data()||{};
          let imported=0;
          const merged={};
          for(const table of tables){
            const rows=JSON.parse(stored[table]||'[]');
            const present=new Set(rows.filter(row=>row.mois===month).map(row=>row.nom.trim().toLowerCase()));
            for(const template of templates[table]){
              const key=template.nom.toLowerCase();
              if(present.has(key)) continue;
              present.add(key);
              rows.push(template);
              imported++;
            }
            merged[table]=rows;
          }
          if(imported) transaction.set(micro,emmaMicroFirestoreData({
            fixes:JSON.stringify(merged.fixes),variables:JSON.stringify(merged.variables)
          }),emmaMicroFirestoreData({merge:true}));
          return {imported,merged};
        });
        DB.fixes=result.merged.fixes;
        DB.variables=result.merged.variables;
        renderOngletCompta();
        dialog.close();
        toast(result.imported?result.imported+' charge(s) prévue(s) reprise(s)':'Aucune charge supplémentaire à reprendre');
      }catch(error){
        console.error(error);
        status.textContent='La reprise a échoué. Tu peux réessayer.';
      }finally{
        submit.disabled=cancel.disabled=false;
      }
    };
    document.body.append(dialog);
    dialog.showModal();
  }

  for(const view of testMode?[]:['fixes','variables']){
    const button=document.createElement('button');
    button.type='button';
    button.className='btn bg';
    button.textContent='Reprendre de la SAS';
    button.onclick=ouvrirRepriseCharges;
    app.querySelector('#view-'+view+' .sh button:last-child')?.before(button);
  }

  const fields=['caisse','banque','fixes','chargesLissees','semainesPerso','variables','prestations','salaires','salairePlan','conseilsFinanciersIgnores','apprentissageRapprochements'];
  (async()=>{
    const [ledger,parameters]=await Promise.all([
      userRef.collection('modules').doc('comptabilite').get(),
      userRef.collection('settings').doc('params').get()
    ]);
    for(const field of fields){
      const value=ledger.data()?.[field];
      if(value!=null) DB[field]=JSON.parse(value);
      else if(field!=='prestations'&&Array.isArray(DB[field])) DB[field]=[];
    }
    PARAMS={...PARAMS,tauxSoc:0,soldeInit:0,...parameters.data(),redev:0.10,tva:0};
    const vatField=document.getElementById('pTva');
    if(vatField) vatField.disabled=true;
    const royaltyField=document.getElementById('pRedev');
    if(royaltyField) royaltyField.disabled=true;
    // Le tableau de bord n'a plus de champ agenda-date dans son HTML.
    // Conserver la vraie date dans la Micro pour les encaissements et le journal.
    const todayAgenda=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
    let agendaDate=document.getElementById('agenda-date');
    if(!agendaDate){
      agendaDate=document.createElement('input');
      agendaDate.id='agenda-date';
      agendaDate.type='date';
      agendaDate.readOnly=true;
      agendaDate.setAttribute('aria-label','Date de l’agenda Planity');
      agendaDate.style.cssText='font-size:11px;max-width:130px;color:var(--mut);border:1px solid var(--brd);border-radius:8px;padding:4px';
      const header=document.getElementById('agenda-widget')?.previousElementSibling;
      if(header) header.children[0]?.after(agendaDate);
      if(!agendaDate.isConnected){agendaDate.hidden=true;app.append(agendaDate);}
    }
    agendaDate.value=todayAgenda();
    const originalImporterPlanity=importerPlanity;
    importerPlanity=async function(event){
      if(!event.target.files?.length) return;
      const previousDate=agendaDate.value,previousData=agendaData;
      agendaDate.value=todayAgenda();
      try{return await originalImporterPlanity.apply(this,arguments);}
      finally{if(agendaData===previousData) agendaDate.value=previousDate;}
    };
    const agendaReference=owner.collection('modules').doc('micro-agenda');
    try{
      const snapshot=await agendaReference.get();
      const saved=snapshot.data()?.data;
      if(saved){
        const {date,data}=JSON.parse(saved);
        agendaData=data;
        if(/^\d{4}-\d{2}-\d{2}$/.test(date||'')) agendaDate.value=date;
      }else if(agendaData?.length){
        const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
        await db.runTransaction(async transaction=>{
          const latest=await transaction.get(agendaReference);
          if(latest.exists) return;
          transaction.set(agendaReference,emmaMicroFirestoreData({
            data:JSON.stringify({date,data:agendaData}),updatedAt:new Date().toISOString()
          }));
        });
      }
    }catch(error){
      console.error('Agenda Planity Micro',error);
      toast('Impossible de synchroniser l’agenda Planity Micro.');
    }
    await Promise.all([
      loadCV(),
      window.emmaMicroLoadTreasuryPlans().catch(error=>console.error('Échéances Micro',error)),
      window.emmaMicroLoadSasDeposits().catch(error=>{
        console.error('Acomptes SAS',error);
        toast('Acomptes SAS indisponibles. La redevance affichée peut être incomplète.');
      })
    ]);
    renderAgenda();
    renderCaisseVirtuelle();
    chargementReussi=true;
    applyParamsToUI();
    app.classList.add('visible');
    goTab('dashboard',app.querySelector('.tab'));
    window.emmaReceiveMicroPayment=({day,name,service})=>{
      if(!chargementReussi||window.parent.emmaMicroSession().user?.uid!==user.uid) return false;
      goTab('caisse',app.querySelector(".tab[onclick*=caisse]"));
      openModal('caisse');
      document.getElementById('fDate').value=day;
      document.getElementById('fNom').value=name;
      const select=document.getElementById('fPrest');
      if(service){
        const label=nomPrestationAgendaEmma(service)||service;
        if(![...select.options].some(option=>option.value===label)) select.add(new Option(label,label));
        select.value=label;
      }
      const amount=document.getElementById('fMnt');
      amount.placeholder='Reste à encaisser';
      const hint=document.createElement('small');
      hint.textContent='Saisis le montant reçu. Déduis tout acompte déjà enregistré.';
      amount.after(hint);
      amount.focus();
      return true;
    };
    window.parent.emmaDeliverMicroPayment?.();
  })().catch(error=>{
    console.error(error);
    const message=document.createElement('p');
    message.textContent='Impossible de charger le compte Micro.';
    app.querySelector('.tabs').after(message);
    app.classList.add('visible');
  });
})();
