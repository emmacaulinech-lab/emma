(function configureMicroWorkspace(){
  'use strict';
  if(document.body.dataset.emmaSpace==='limagecils') return;
  const app=document.getElementById('app');

  if(!emmaMicroFrame){
    let frame;
    const open=document.createElement('button');
    open.className='logout-btn';
    open.textContent='Micro →';
    app.querySelector('.hdr-title').after(open);
    window.emmaMicroSession=()=>({
      user:chargementReussi&&currentUser?.uid===emmaValidatedUid?currentUser:null,
      owner:userRef,auth,db
    });
    window.fermerComptaMicro=()=>{
      if(frame) frame.hidden=true;
      app.classList.add('visible');
    };
    open.onclick=()=>{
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
    };
    const lock=verrouillerSessionEmma;
    verrouillerSessionEmma=function(){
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

  const prestationEncaissee=row=>(!row.typeCaisse||row.typeCaisse==='prestation')
    && row.horsRedevance!==true && row.montant>0
    && (row.paye===true||row.rapprocheBanque===true
      || (row.reglement==='ESP'&&row.depose===true)
      || (row.reglement==='CHQ'&&row.chqDepose===true));
  const baseRedevanceMicro=rows=>rows.reduce((sum,row)=>{
    const part=['MARIE','GIULIA'].includes(row.praticien)?Number(PARAMS.tauxSoc):1;
    return sum+Number(row.montant)*part;
  },0);
  redevDeposee=rows=>baseRedevanceMicro(rows.filter(row=>prestationEncaissee(row)
    && (['CHQ','VIR','PLANITY'].includes(row.reglement)
      || (row.reglement==='ESP'&&row.depose===true))))*PARAMS.redev;
  redevDue=rows=>baseRedevanceMicro(rows.filter(prestationEncaissee))*PARAMS.redev;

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
    const agendaReference=owner.collection('modules').doc('micro-agenda');
    try{
      const snapshot=await agendaReference.get();
      const saved=snapshot.data()?.data;
      if(saved){
        const {date,data}=JSON.parse(saved);
        agendaData=data;
        if(date) document.getElementById('agenda-date').value=date;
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
  })().catch(error=>{
    console.error(error);
    const message=document.createElement('p');
    message.textContent='Impossible de charger le compte Micro.';
    app.querySelector('.tabs').after(message);
    app.classList.add('visible');
  });
})();
