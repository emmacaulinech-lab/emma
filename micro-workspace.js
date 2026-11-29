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

  const {user,owner}=window.parent.emmaMicroSession();
  if(!user||!owner){
    window.parent.fermerComptaMicro?.();
    return;
  }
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
  const back=app.querySelector('.hdr .logout-btn');
  back.textContent='← SAS';
  back.onclick=()=>window.parent.fermerComptaMicro();
  app.querySelector('.hdr-title span').textContent='Comptabilité Micro';
  app.querySelector('.hdr-right .logout-btn')?.remove();
  app.querySelector('.emma-bottom-nav')?.remove();
  app.querySelector('.tab[onclick*="factures"]')?.remove();
  document.getElementById('loginPage').style.display='none';

  const prestationEncaissee=row=>(!row.typeCaisse||row.typeCaisse==='prestation')
    && row.horsRedevance!==true && row.montant>0
    && (row.paye===true||row.rapprocheBanque===true
      || (row.reglement==='ESP'&&row.depose===true)
      || (row.reglement==='CHQ'&&row.chqDepose===true));
  const ancienneRedevanceDeposee=redevDeposee;
  redevDeposee=rows=>ancienneRedevanceDeposee(rows.filter(prestationEncaissee));
  redevDue=rows=>rows.filter(prestationEncaissee)
    .reduce((sum,row)=>sum+Number(row.montant),0)*PARAMS.redev;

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
