(function mountPersonalCare(){
  'use strict';
  const monthsTarget=200000;
  const fixedDefaults=[
    ['Apple Music',1099],['ChatGPT',2300],['Carte bancaire',1220],['Netflix',2198],
    ['iCloud',999],['Assurance moyens de paiement (à confirmer)',300],
    ['Crédit voiture',28203,'2027-02'],['MacBook',3883,'2027-11'],['iPhone',5538,'2028-03'],
    ['Assurance voiture',15095],['SFR téléphone',1895],['SFR box',2399],['HBO',1099],
    ['Mutuelle',0],['Prévoyance',0]
  ].map(([name,amount,end],i)=>({id:String(i),name,amount,end:end||''}));
  const legacyEnvelopes=[['courses','Courses',26],['essence','Essence',15],['chiens','Skyla & Madara',15],
    ['generale','Épargne générale',20],['imprevus','Imprévus perso',12],['plaisir','Plaisir du mois',12]];
  const envelopes=[...legacyEnvelopes,['sante','Santé',0]];
  const monthlyCaps={essence:20000,chiens:20000,sante:8000};
  const fundingEnvelopes=[['fixed','Charges fixes'],...envelopes,['veto','Épargne Skyla & Madara'],['reserve','Épargne plaisir']];
  const names=Object.fromEntries([...envelopes.map(([id,name])=>[id,name]),['reserve','Épargne plaisir'],['veto','Épargne Skyla & Madara']]);
  const defaults=()=>({fixed:fixedDefaults,weights:Object.fromEntries(legacyEnvelopes.map(([id,,weight])=>[id,weight])),
    entries:[],products:[],wishes:[],visionMoments:[],visionOrder:{},routines:[],careLog:[],closed:{},paidFixed:{}});
  const iso=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
  const money=value=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(value/100);
  const cents=value=>Math.round(Number(value)*100);
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const url=value=>{try{const parsed=new URL(value);return ['http:','https:'].includes(parsed.protocol)?parsed.href:'';}catch{return '';}};
  const id=()=>crypto.randomUUID();
  const sum=items=>items.reduce((total,item)=>total+item.amount,0);
  const sections=['Vision board','Aujourd’hui','Mes routines','Mes produits','Mon budget'];
  const host=document.createElement('section');
  host.className='care-workspace';
  host.hidden=true;
  host.setAttribute('aria-labelledby','perso-title');
  host.innerHTML='<header><button type="button" data-close>← Retour</button><h2 id="perso-title" tabindex="-1">PERSO - Budget & Soins ♡</h2></header><nav aria-label="Budget et soins personnels"></nav><p data-status role="status"></p><main></main>';
  document.body.append(host);
  const main=host.querySelector('main'), nav=host.querySelector('nav'), status=host.querySelector('[data-status]');
  let state=null, owner=null, busy=false, active='Vision board', month=iso().slice(0,7), board='wishes';
  let loading;
  function refreshDashboard(){
    const preview=document.querySelector('.care-dashboard-card p');
    if(preview&&state) preview.textContent='Plaisir disponible · '+money(budget(state,iso().slice(0,7)).available);
  }
  const doc=()=>owner.collection('modules').doc('personalCare');
  const relation=(entry,key)=>entry.parts?.filter(part=>part.key===key).reduce((n,p)=>n+p.amount,0)||0;

  function fixedForMonth(data,period){
    return data.fixed.filter(item=>(!item.end||item.end>=period)&&(!item.yearMonth||item.yearMonth===Number(period.slice(5))));
  }

  function paidFixedCharges(data,period){
    return fixedForMonth(data,period).filter(item=>data.paidFixed?.[period]?.[item.id]&&item.amount>0);
  }

  function automaticFunding(data, period){
    const receipts=data.entries.filter(item=>item.kind==='income'&&item.date.startsWith(period+'-'));
    const automatic=receipts.filter(item=>!Array.isArray(item.allocations));
    const total=sum(automatic);
    const fixed=Math.max(0,sum(fixedForMonth(data,period))-
      sum(receipts.flatMap(item=>item.allocations||[]).filter(part=>part.key==='fixed')));
    const extra=Math.max(0,total-monthsTarget);
    const base=Math.max(0,Math.min(total,monthsTarget)-fixed);
    let remaining=base;
    const targets=[{key:'fixed',amount:Math.min(fixed,monthsTarget,total)},...legacyEnvelopes.map(([key],index)=>{
      const amount=index===legacyEnvelopes.length-1?remaining:Math.floor(base*data.weights[key]/100);
      remaining-=amount;
      return {key,amount:amount+(key==='generale'?Math.ceil(extra/2):0)};
    }),{key:'reserve',amount:Math.floor(extra/2)}];
    let index=0;
    return new Map(automatic.map(receipt=>{
      let available=receipt.amount;
      const allocations=[];
      while(available>0&&index<targets.length){
        const target=targets[index], amount=Math.min(available,target.amount);
        if(amount>0) allocations.push({key:target.key,amount});
        available-=amount;
        target.amount-=amount;
        if(!target.amount) index++;
      }
      return [receipt.id,allocations];
    }));
  }

  function budget(data, period){
    const items=data.entries.filter(item=>item.date.startsWith(period+'-'));
    const receipts=items.filter(item=>item.kind==='income');
    const income=sum(receipts);
    const automatic=sum(receipts.filter(item=>!Array.isArray(item.allocations)));
    const manual=receipts.flatMap(item=>item.allocations||[]);
    const allocation=key=>sum(manual.filter(part=>part.key===key));
    const fixed=sum(fixedForMonth(data,period));
    const fixedFunded=Math.min(fixed,Math.min(automatic,monthsTarget)+allocation('fixed'));
    const base=Math.max(0,Math.min(automatic,monthsTarget)-Math.max(0,fixed-allocation('fixed')));
    const extra=Math.max(0,automatic-monthsTarget);
    const unallocated=income-automatic-sum(manual);
    let unassigned=base;
    const amounts=Object.fromEntries(legacyEnvelopes.map(([key],index)=>{
      const amount=index===envelopes.length-1?unassigned:Math.floor(base*data.weights[key]/100);
      unassigned-=amount;
      return [key,amount+allocation(key)-items.reduce((n,item)=>n+relation(item,key),0)];
    }));
    amounts.sante=allocation('sante')-items.reduce((n,item)=>n+relation(item,'sante'),0);
    const earlier=data.entries.filter(item=>item.date.slice(0,7)<=period);
    const rollovers=Object.entries(data.closed).filter(([key])=>key<period).map(([,value])=>value);
    const pastMonths=[...new Set(earlier.filter(item=>item.kind==='income').map(item=>item.date.slice(0,7)))];
    const savedSurplus=pastMonths.reduce((n,key)=>n+Math.floor(Math.max(0,sum(earlier.filter(item=>item.kind==='income'&&!Array.isArray(item.allocations)&&item.date.startsWith(key+'-')))-monthsTarget)/2),0);
    const savedAllocations=key=>sum(earlier.filter(item=>item.kind==='income')
      .flatMap(item=>item.allocations||[]).filter(part=>part.key===key));
    const reserve=savedAllocations('reserve')+savedSurplus+rollovers.reduce((n,item)=>n+item.pleasure,0)-earlier.reduce((n,item)=>n+relation(item,'reserve'),0);
    const general=rollovers.reduce((n,item)=>n+item.general,0)+amounts.generale+Math.ceil(extra/2);
    const dogs=savedAllocations('veto')+rollovers.reduce((n,item)=>n+item.dogs,0)-earlier.reduce((n,item)=>n+relation(item,'veto'),0);
    const everyday = envelopes.filter(([key])=>key!=='generale')
      .reduce((total,[key])=>total+amounts[key],0);
    const totalAvailable=everyday+unallocated;
    return {income,fixed,fixedFunded,unallocated,extra,amounts,reserve,general,dogs,totalAvailable,available:Math.max(0,amounts.plaisir)+Math.max(0,reserve)};
  }

  async function load(refresh=false){
    const account=userRef;
    if(!account||!currentUser||!chargementReussi) return false;
    if(owner===account&&state&&(!refresh||busy)) return true;
    if(loading?.account===account) return loading.promise;
    if(owner!==account){
      owner=account;
      state=null;
      boardStickers.clear();
    }
    const previousState=state;
    const pending={account,promise:null};
    pending.promise=(async()=>{
      try{
        const snapshot=await account.collection('modules').doc('personalCare').get();
        if(account!==userRef||account!==owner) return false;
        if(state===previousState&&!busy) state={...defaults(),...snapshot.data()};
        return true;
      }catch(error){console.error(error);return false;}
      finally{if(loading===pending) loading=null;}
    })();
    loading=pending;
    return pending.promise;
  }

  async function open(section='Vision board',navigate=true){
    if(!userRef||!currentUser||!chargementReussi){toast('Connecte-toi pour ouvrir PERSO');return;}
    active=section;
    const opening=host.hidden;
    if(opening&&navigate&&location.hash!=='#perso') history.pushState({...history.state,emmaPerso:true},'','#perso');
    host.hidden=false;
    document.body.classList.add('care-page-open');
    if(opening){
      window.scrollTo(0,0);
      host.querySelector('h2').focus({preventScroll:true});
    }
    status.textContent='Chargement…';
    if(!await load(section==='Mon budget')){status.textContent='Impossible de charger PERSO.';return;}
    status.textContent='';
    render();
  }

  async function save(update,photo){
    if(!state||busy||owner!==userRef) return false;
    busy=true;
    status.textContent='Enregistrement…';
    const account=owner, ref=doc();
    try{
      const next=await db.runTransaction(async transaction=>{
        const previous=await transaction.get(ref);
        if(account!==userRef) throw Error('Session modifiée.');
        const draft={...defaults(),...previous.data()};
        update(draft);
        if(photo?.id){
          const photoRef=account.collection('modules').doc('personalCarePhoto-'+photo.id);
          if(photo.data) transaction.set(photoRef,{data:photo.data});
          else if(photo.remove) transaction.delete(photoRef);
        }
        transaction.set(ref,draft);
        return draft;
      });
      if(account!==userRef) return false;
      state=next;
      refreshDashboard();
      status.textContent='';
      if(!host.hidden) render();
      return true;
    }catch(error){status.textContent=error.message||'Enregistrement impossible.';return false;}
    finally{busy=false;}
  }

  function miniPhoto(file, preserveTransparency=false){
    if(!file||!file.size) return Promise.resolve('');
    return new Promise((resolve,reject)=>{
      const image=new Image(), source=URL.createObjectURL(file);
      image.onload=()=>{
        URL.revokeObjectURL(source);
        const scale=Math.min(1,(preserveTransparency?420:900)/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        resolve(preserveTransparency?canvas.toDataURL('image/png'):canvas.toDataURL('image/jpeg',.78));
      };
      image.onerror=()=>{URL.revokeObjectURL(source);reject(Error('Image illisible. Essaie un fichier JPEG ou PNG.'));};
      image.src=source;
    });
  }

  function parseVision(text){
    const source=text.trim().replace(/^\uFEFF/,'');
    const candidates=[source,...Array.from(source.matchAll(/\x60{3}(?:json)?\s*([\s\S]*?)\x60{3}/gi),match=>match[1])];
    for(const opening of ['[','{']){
      const start=source.indexOf(opening);
      const end=source.lastIndexOf(opening==='['?']':'}');
      if(start>=0&&end>start) candidates.push(source.slice(start,end+1));
    }
    for(const candidate of candidates){
      try{
        const value=JSON.parse(candidate);
        if(value&&typeof value==='object') return value;
      }catch{}
    }
    throw Error('L’IA a répondu dans un format illisible. Réessaie avec une photo où les références sont bien visibles.');
  }

  async function vision(data,prompt){
    const key=localStorage.getItem('anthropic_key');
    if(!key) throw Error('La clé IA est nécessaire pour analyser une image.');
    const response=await fetchIAAvecLoaderEmma('https://api.anthropic.com/v1/messages',{
      method:'POST',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:'claude-sonnet-4-6',max_tokens:2200,messages:[{role:'user',content:[
        {type:'image',source:{type:'base64',media_type:'image/jpeg',data:data.split(',')[1]}},
        {type:'text',text:prompt+' Réponds exclusivement en JSON.'}
      ]}]})
    });
    const result=await response.json();
    if(!response.ok) throw Error(result.error?.message||'Analyse indisponible.');
    if(result.stop_reason==='max_tokens') throw Error('La réponse est trop longue. Essaie avec moins de produits sur la photo.');
    return parseVision((result.content||[]).filter(part=>part.type==='text').map(part=>part.text||'').join('\n'));
  }

  const button=(action,label,primary=false)=>`<button type="button" class="${primary?'care-primary':''}" data-action="${action}">${label}</button>`;
  const field=(label,name,type='text',value='',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" ${extra}></label>`;
  const options=values=>values.map(([key,label])=>`<option value="${escape(key)}">${escape(label)}</option>`).join('');
  const photoField='<label>Photo<input name="photo" type="file" accept="image/*"></label>';
  function form(title,markup,handler){
    observeCollage();
    main.innerHTML=`<section class="care-card care-form"><h3>${title}</h3><form>${markup}
      <footer>${button('back','Retour')}<button class="care-primary">Enregistrer</button></footer></form></section>`;
    const node=main.querySelector('form');
    node.onsubmit=async event=>{
      event.preventDefault();
      if(busy) return;
      const submit=node.querySelector('footer button:last-child');
      submit.disabled=true;
      try{await handler(new FormData(node));}catch(error){status.textContent=error.message;}
      finally{submit.disabled=false;}
    };
    return node;
  }

  function render(){
    observeCollage();
    nav.innerHTML=sections.map(section=>`<button type="button" data-section="${section}" aria-pressed="${section===active}">${section}</button>`).join('');
    if(active==='Mon budget') return renderBudget();
    if(active==='Vision board') return renderBoard();
    if(active==='Mes produits') return renderProducts();
    if(active==='Mes routines') return renderRoutines();
    renderToday();
  }

  let selectedEnvelope='';

  function renderBudget(){
    if(selectedEnvelope) return renderEnvelope(selectedEnvelope);
    const funds=budget(state,month);
    const closed=Boolean(state.closed[month]);
    const charges=fixedForMonth(state,month);
    main.innerHTML=`<div class="care-toolbar">${field('Mois','month','month',month)}
      ${button('income','+ Versement',true)}${button('expense','+ Dépense')}${button('scan','Scanner un ticket')}${button('pleasure','Je me suis fait plaisir')}</div>
      <div class="care-metrics"><article><span>Versé ce mois</span><strong>${money(funds.income)}</strong></article>
      <article><span>Charges fixes</span><strong>${money(funds.fixed)}</strong><small>${money(funds.fixedFunded)} mis de côté</small></article>
      <article><span>Plaisir disponible</span><strong>${money(funds.available)}</strong><small>${money(Math.max(0,funds.amounts.plaisir))} ce mois + ${money(Math.max(0,funds.reserve))} d’épargne plaisir</small></article>
      <article><span>Total disponible</span><strong>${money(funds.totalAvailable)}</strong><small>Hors charges fixes et épargnes</small></article></div>

      <section class="care-card"><div class="care-heading"><h3>Mes enveloppes</h3>${button('weights','Modifier les %')}</div>
      <div class="care-envelopes">${[...envelopes.filter(([key])=>key!=='generale'),['unallocated','À répartir'],['fixed','Charges fixes']].map(([key,label])=>envelopeButton(key,label,key==='unallocated'?funds.unallocated:key==='fixed'?funds.fixedFunded-sum(paidFixedCharges(state,month)):funds.amounts[key])).join('')}</div></section>
      <section class="care-card"><h3>Mes épargnes</h3><div class="care-envelopes">
      ${[['generale',funds.general],['veto',funds.dogs],['reserve',funds.reserve]].map(([key,amount])=>envelopeButton(key,names[key],amount)).join('')}</div></section>
      <section class="care-card"><div class="care-heading"><h3>Charges fixes</h3>${button('fixed','Gérer les charges')}</div>
      ${charges.map(item=>`<div class="care-line"><div><strong>${escape(item.name)}</strong><div>${item.amount?money(item.amount):'Montant à renseigner'} · ${escape(item.due||'Date à renseigner')}</div></div>
      <label class="care-check"><input type="checkbox" data-fixed-paid="${escape(item.id)}" ${state.paidFixed?.[month]?.[item.id]?'checked':''}> Payée</label></div>`).join('')||'<p>Aucune charge prévue ce mois-ci.</p>'}
      <p>Reste à payer · ${money(sum(charges.filter(item=>!state.paidFixed?.[month]?.[item.id])))}</p></section>
      <section class="care-card"><h3>Mouvements du mois</h3>
      ${state.entries.filter(item=>item.date.startsWith(month+'-')).slice().reverse().map(item=>`<div class="care-line"><span>${escape(item.date)} · ${escape(item.name)}</span><strong>${item.kind==='income'?'+':'−'}${money(item.amount)}</strong>${closed?'':button('edit-movement:'+escape(item.id),'Modifier')+button('delete-movement:'+escape(item.id),'Supprimer')}</div>`).join('')||'<p>Aucun mouvement ce mois-ci.</p>'}
      ${closed?'<p>Mois clôturé.</p>':month<iso().slice(0,7)?button('settle','Clôturer le mois'):''}</section>`;
    const shownMonth=month;
    for(const input of main.querySelectorAll('[data-fixed-paid]')){
      input.onchange=async()=>{
        const paid=input.checked, charge=input.dataset.fixedPaid;
        input.disabled=true;
        if(!await save(data=>{
          const payments=data.paidFixed||={};
          if(paid) (payments[shownMonth]||={})[charge]=true;
          else if(payments[shownMonth]) delete payments[shownMonth][charge];
        })) input.checked=!paid;
        input.disabled=false;
      };
    }
    main.querySelector('[name=month]').onchange=event=>{if(event.target.value){month=event.target.value;render();}};
  }

  const envelopeButton=(key,label,amount)=>`<button type="button" data-action="envelope:${key}" style="text-align:left"><span>${escape(label)}</span><strong style="display:block">${money(amount)}</strong></button>`;

  function renderEnvelope(key){
    const funds=budget(state,month);
    const closed=Boolean(state.closed[month]);
    const automatic=automaticFunding(state,month);
    const label=key==='unallocated'?'À répartir':key==='fixed'?'Charges fixes':names[key];
    const paid=key==='fixed'?paidFixedCharges(state,month):[];
    const balance={unallocated:funds.unallocated,fixed:funds.fixedFunded-sum(paid),generale:funds.general,veto:funds.dogs,reserve:funds.reserve}[key]??funds.amounts[key];
    const lines=state.entries.filter(item=>item.date.startsWith(month+'-')).slice().reverse().flatMap(item=>{
      const income=item.kind==='income';
      const parts=income?(item.allocations??automatic.get(item.id)??[]):item.parts||[];
      const amount=key==='unallocated'&&income?item.amount-sum(parts):sum(parts.filter(part=>part.key===key));
      return amount>0?[{item,income,amount}]:[];
    });
    main.innerHTML=`<section class="care-card">
      <div class="care-heading"><h3>${escape(label)} · ${money(balance)}</h3>${button('envelope-back','Retour au budget')}</div>
      <p>${escape(month)}</p>
      ${key==='fixed'?button('fixed','Gérer les charges prévues'):''}
      ${paid.map(item=>`<div class="care-line">
        <div><strong>${escape(item.name)}</strong><div>Charge fixe payée</div></div>
        <strong>−${money(item.amount)}</strong>
      </div>`).join('')}
      ${lines.map(({item,income,amount})=>`<div class="care-line">
        <div><strong>${escape(item.name)}</strong><div>${escape(item.date)} · ${income?'Recette':'Dépense'}</div></div>
        <strong>${income?'+':'−'}${money(amount)}</strong>
        ${closed?'':button('edit-movement:'+escape(item.id),key==='unallocated'?'Répartir':'Modifier')+
          (income?(key==='unallocated'?'':button('release-income:'+escape(item.id),'Remettre à répartir')):button('delete-movement:'+escape(item.id),'Supprimer'))}
      </div>`).join('')||(paid.length?'':'<p>Aucun mouvement dans cette enveloppe pour ce mois.</p>')}
      </section>`;
  }

  function freezeAutomaticFunding(data,period,automatic){
    for(const entry of data.entries){
      if(entry.date.startsWith(period+'-')&&automatic.has(entry.id)) entry.allocations=automatic.get(entry.id);
    }
  }

  function budgetWeights(data){
    if(data.budgetWeights) return data.budgetWeights;
    const scaled=legacyEnvelopes.map(([key,,weight])=>({key,exact:.93*(data.weights[key]??weight)}));
    const weights=Object.fromEntries(scaled.map(({key,exact})=>[key,Math.floor(exact)]));
    let remaining=93-Object.values(weights).reduce((sum,value)=>sum+value,0);
    for(const {key} of scaled.sort((a,b)=>(b.exact%1)-(a.exact%1))){
      if(remaining--<=0) break;
      weights[key]++;
    }
    return {...weights,sante:7};
  }

  function splitReceipt(data,period,amount,fixed,editingId){
    let remaining=amount-fixed;
    const weights=budgetWeights(data);
    const automatic=automaticFunding(data,period);
    const funded=data.entries.filter(row=>row.kind==='income'&&row.id!==editingId&&row.date.startsWith(period+'-'))
      .flatMap(row=>row.allocations??automatic.get(row.id)??[]);
    const parts=fixed?[{key:'fixed',amount:fixed}]:[];
    let eligible=envelopes.map(([key])=>({
      key,weight:weights[key]||0, room:monthlyCaps[key]==null?Infinity:
        Math.max(0,monthlyCaps[key]-sum(funded.filter(part=>part.key===key)))
    })).filter(row=>row.weight>0&&row.room>0);
    while(remaining>0&&eligible.length){
      const totalWeight=eligible.reduce((total,row)=>total+row.weight,0);
      const full=eligible.filter(row=>remaining*row.weight>=row.room*totalWeight);
      if(full.length){
        for(const row of full){
          parts.push({key:row.key,amount:row.room});
          remaining-=row.room;
        }
        eligible=eligible.filter(row=>!full.includes(row));
        continue;
      }
      const shares=eligible.map(row=>{
        const weighted=remaining*row.weight;
        return {key:row.key,amount:Math.floor(weighted/totalWeight),remainder:weighted%totalWeight};
      }).sort((a,b)=>b.remainder-a.remainder);
      const spare=remaining-sum(shares);
      shares.forEach((row,index)=>{
        const amount=row.amount+(index<spare?1:0);
        if(amount) parts.push({key:row.key,amount});
      });
      break;
    }
    return parts;
  }

  function incomeAllocations(values,amount){
    if(values.get('allocationMode')!=='manual') return null;
    const allocations=fundingEnvelopes.map(([key])=>({key,amount:cents(values.get('fund-'+key))}));
    if(allocations.some(part=>!Number.isSafeInteger(part.amount)||part.amount<0)||sum(allocations)>amount){
      throw Error('La répartition doit être comprise entre 0 € et le montant de la recette.');
    }
    return allocations.filter(part=>part.amount>0);
  }

  function incomeFundingFields(){
    return `<label>Répartition<select name="allocationMode">
      <option value="automatic">Répartir automatiquement selon mon budget</option>
      <option value="manual">Choisir mes enveloppes</option>
    </select></label>
    ${field('Charges fixes (€)','fund-fixed','number','0','min="0" step=".01"')}
    <div data-income-funding>${fundingEnvelopes.filter(([key])=>key!=='fixed').map(([key,label])=>
      field(label+' (€)','fund-'+key,'number','','min="0" step=".01"')).join('')}
      <p data-income-remaining aria-live="polite"></p>
    </div>`;
  }

  function bindIncomeFunding(node){
    const funding=node.querySelector('[data-income-funding]');
    const remaining=funding.querySelector('[data-income-remaining]');
    function update(){
      funding.hidden=node.elements.allocationMode.value!=='manual';
      const left=cents(node.elements.amount.value)-fundingEnvelopes.reduce((total,[key])=>
        total+cents(node.elements['fund-'+key].value),0);
      remaining.textContent=left<0?'Dépassement · '+money(-left):'Non réparti · '+money(left);
    }
    node.addEventListener('input',update);
    update();
  }

  function movementVersion(entry){
    const pairs=parts=>parts?.map(({key,amount})=>[key,amount]);
    return JSON.stringify([entry.date,entry.name,entry.amount,entry.kind,pairs(entry.parts),pairs(entry.allocations)]);
  }

  const expenseEnvelopeChoices=['courses','essence','chiens','veto','imprevus','plaisir','sante'].map(key=>[key,names[key]]);
  function showExpenseBalances(node,editing){
    const select=node.elements.key;
    const second=node.elements.second;
    const date=node.elements.date;
    const labelOptions=[...select.options,...(second?.options||[])].filter(option=>option.value)
      .map(option=>({option,label:option.textContent}));
    function update(){
      const period=date.value.slice(0,7);
      if(!/^\d{4}-\d{2}$/.test(period)) return;
      const funds=budget(state,period);
      const editedParts=editing?.date.startsWith(period+'-')?(editing.parts||[]):[];
      const restored=key=>sum(editedParts.filter(part=>part.key===key));
      const balances={...funds.amounts,veto:funds.dogs,reserve:funds.reserve};
      balances.mix=Math.max(0,balances.plaisir+restored('plaisir'))+Math.max(0,balances.reserve+restored('reserve'));
      for(const {option,label} of labelOptions){
        const key=option.value;
        option.textContent=label+' · '+money((balances[key]||0)+restored(key));
      }
    }
    date.addEventListener('change',update);
    update();
  }

  function expenseForm(kind,prefill={},wish,editing=null){
    const pleasure=kind==='pleasure', income=kind==='income';
    const allocated=editing&&income&&!Array.isArray(editing.allocations)
      ?automaticFunding(state,editing.date.slice(0,7)).get(editing.id):null;
    const node=form(editing?'Modifier le mouvement':income?'Ajouter un versement':pleasure?'Je me suis fait plaisir':'Ajouter une dépense',
      field('Date','date','date',prefill.date||(iso().startsWith(month)?iso():month+'-01'),'required')+
      field(income?'Libellé':'Achat','name','text',wish?.name||prefill.name||'', 'required maxlength="160"')+
      field('Montant (€)','amount','number',wish?(wish.amount?wish.amount/100:''):(prefill.amount||''),'min=".01" step=".01" required')+
      (income?incomeFundingFields():`<label>Enveloppe<select name="key">${options(pleasure?[['plaisir',names.plaisir],['reserve',names.reserve],['mix','Combiner les deux']]:expenseEnvelopeChoices)}</select></label>`)+
      (!income&&!pleasure?`<details><summary>Répartir sur deux enveloppes</summary><label>Deuxième enveloppe<select name="second"><option value="">Aucune</option>${options(expenseEnvelopeChoices)}</select></label>${field('Montant sur la deuxième enveloppe (€)','secondAmount','number','','min=".01" step=".01"')}</details>`:'')+
      (pleasure&&!editing?photoField+productLinkField('Lien d’achat',wish?.link||'')+'<label class="care-check"><input name="product" type="checkbox"> Ajouter aussi à Mes produits</label>':''),
      async values=>{
        const date=values.get('date'), period=date.slice(0,7), amount=cents(values.get('amount')), name=values.get('name').trim();
        if(!name||!Number.isSafeInteger(amount)||amount<=0) throw Error('Vérifie le libellé et le montant.');
        let allocations=income?incomeAllocations(values,amount):null;
        const fixed=income?cents(values.get('fund-fixed')):0;
        if(!Number.isSafeInteger(fixed)||fixed<0||fixed>amount) throw Error('Vérifie le montant réservé aux charges fixes.');
        const identifier=editing?.id||id();
        const image=pleasure&&!editing?await miniPhoto(values.get('photo'),true):'';
        const photo=image?identifier:wish?.photo||'';
        const imageUrl=image?'':url(values.get('imageUrl'));
        await save(data=>{
          if(data.closed[period]) throw Error('Ce mois est déjà clôturé.');
          const latestWish=wish&&data.wishes.find(item=>item.id===wish.id);
          if(wish&&!latestWish) throw Error('Cette envie a déjà été traitée.');
          const index=editing?data.entries.findIndex(item=>item.id===editing.id):-1;
          const previous=data.entries[index];
          if(editing){
            if(!previous||movementVersion(previous)!==movementVersion(editing)) throw Error('Ce mouvement a changé. Rouvre le budget avant de le modifier.');
            const previousPeriod=previous.date.slice(0,7);
            if(data.closed[previousPeriod]) throw Error('Ce mois est déjà clôturé.');
            if(allocated){
              const latest=automaticFunding(data,previousPeriod);
              if(JSON.stringify(latest.get(previous.id))!==JSON.stringify(allocated)) throw Error('La répartition a changé. Rouvre le mouvement.');
              freezeAutomaticFunding(data,previousPeriod,latest);
            }
          }
          if(income&&!allocations) allocations=splitReceipt(data,period,amount,fixed,editing?.id);
          const key=values.get('key');
          const funds=pleasure?budget(editing?{...data,entries:data.entries.filter(item=>item.id!==identifier)}:data,period):null;
          let parts=income?[]:[{key,amount}];
          if(!income&&!pleasure&&values.get('second')){
            const second=values.get('second'), part=cents(values.get('secondAmount'));
            if(second===key||!Number.isSafeInteger(part)||part<=0||part>=amount) throw Error('Vérifie la répartition entre les deux enveloppes.');
            parts=[{key,amount:amount-part},{key:second,amount:part}];
          }
          if(pleasure){
            const available={plaisir:funds.amounts.plaisir,reserve:funds.reserve,mix:funds.available};
            if(amount>available[key]) throw Error('Solde insuffisant dans cette enveloppe. Choisis une autre option.');
            if(key==='mix'){
              const base=Math.min(Math.max(0,funds.amounts.plaisir),amount);
              parts=[{key:'plaisir',amount:base},{key:'reserve',amount:amount-base}];
            }
          }
          if(editing){
            const entry={...previous,date,name,amount,parts};
            if(allocations) entry.allocations=allocations;
            else delete entry.allocations;
            data.entries[index]=entry;
            return;
          }
          data.entries.push({id:identifier,date,name,amount,kind,parts,...(allocations?{allocations}:{}),photo,imageUrl,link:url(values.get('link')),show:pleasure,scenePhoto:latestWish?.scenePhoto||''});
          if(wish) data.wishes=data.wishes.filter(item=>item.id!==wish.id);
          const restocked=wish?.productId&&data.products.find(item=>item.id===wish.productId);
          if(restocked) restocked.empty=false;
          if(pleasure&&!restocked&&values.has('product')) data.products.push({id:id(),name,photo,imageUrl,link:url(values.get('link')),category:'À préciser',ingredients:'',use:''});
        },{id:identifier,data:image});
      });
    if(editing&&income){
      node.elements.allocationMode.value=(allocated||Array.isArray(editing.allocations))?'manual':'automatic';
      for(const part of allocated||editing.allocations||[]){
        const field=node.elements.namedItem('fund-'+part.key);
        if(field) field.value=part.amount/100;
      }
    }
    if(editing&&!income&&!pleasure&&editing.parts?.[1]){
      const second=editing.parts[1];
      node.elements.second.value=second.key;
      node.elements.secondAmount.value=second.amount/100;
      node.querySelector('details').open=true;
    }
    if(income) bindIncomeFunding(node);
    else showExpenseBalances(node,editing);
    if(pleasure&&!editing) bindProductLink(node,wish?.imageUrl);
    const select=main.querySelector('[name=key]');
    if(select&&(wish||prefill.key)) select.value=wish?'mix':prefill.key;
  }

  function monthSettlement(){
    form('Clôturer '+month,'<p>Le reste de l’enveloppe des chiens va à leur réserve. Le surplus des autres enveloppes du quotidien est partagé entre l’épargne générale et l’épargne plaisir.</p>',()=>save(data=>{
      if(month>=iso().slice(0,7)||data.closed[month]) throw Error('Ce mois ne peut pas être clôturé.');
      const funds=budget(data,month);
      if(funds.fixedFunded<funds.fixed) throw Error('Les charges fixes de ce mois restent à couvrir.');
      const unused=Math.max(0,['courses','essence','imprevus','plaisir','sante'].reduce((n,key)=>n+funds.amounts[key],0));
      const pleasure=Math.floor(unused/2);
      data.closed[month]={dogs:Math.max(0,funds.amounts.chiens),pleasure,general:unused-pleasure+funds.amounts.generale+Math.ceil(funds.extra/2)};
    }));
  }

  const productLinkField=(label,value='')=>field(label,'link','url',value)+
    '<button type="button" data-read-link>Récupérer la fiche</button><p data-link-status role="status"></p><fieldset data-link-gallery hidden style="border:0"><legend>Choisir la photo</legend><div data-link-choices style="display:flex;gap:8px;flex-wrap:wrap"></div></fieldset>';
  function bindProductLink(node,initialImage=''){
    const input=node.elements.link;
    const trigger=node.querySelector('[data-read-link]');
    const message=node.querySelector('[data-link-status]');
    const gallery=node.querySelector('[data-link-gallery]');
    const choices=node.querySelector('[data-link-choices]');
    const hidden=document.createElement('input');
    hidden.type='hidden';
    hidden.name='imageUrl';
    node.append(hidden);
    const showImages=(values,preferred='')=>{
      const images=[...new Set(values.map(url).filter(link=>link.startsWith('https://')))];
      hidden.value=images.includes(preferred)?preferred:images[0]||'';
      choices.replaceChildren();
      gallery.hidden=!images.length;
      images.forEach((image,index)=>{
        const choice=document.createElement('button');
        choice.type='button';
        choice.setAttribute('aria-label','Choisir la photo '+(index+1)+' sur '+images.length);
        choice.setAttribute('aria-pressed',String(image===hidden.value));
        choice.style.cssText='width:100px;padding:5px;display:grid;gap:4px;justify-items:center';
        const thumbnail=document.createElement('img');
        thumbnail.src=image;
        thumbnail.alt='Photo '+(index+1);
        thumbnail.referrerPolicy='no-referrer';
        thumbnail.loading='lazy';
        thumbnail.style.cssText='width:86px;height:86px;border-radius:6px;object-fit:contain;background:white';
        choice.append(thumbnail);
        choice.onclick=()=>{
          hidden.value=image;
          for(const button of choices.children) button.setAttribute('aria-pressed',String(button===choice));
        };
        choices.append(choice);
      });
    };
    showImages([initialImage],initialImage);
    let previous=input.value, sequence=0;
    const importLink=async()=>{
      const link=url(input.value.trim());
      if(!link){showImages([]);message.textContent=input.value?'Colle un lien HTTPS valide.':'';return;}
      const request=++sequence;
      previous=input.value;
      trigger.disabled=true;
      message.textContent='Recherche de la fiche…';
      try{
        const server=location.hostname.endsWith('emmacaulinech.netlify.app')?location.origin:'https://emmacaulinech.netlify.app';
        const response=await fetch(server+'/.netlify/functions/product-link?'+new URLSearchParams({url:link}));
        const result=await response.json();
        if(!response.ok) throw Error(result.error||'Impossible de lire ce lien.');
        if(request!==sequence||!node.isConnected||input.value!==previous) return;
        if(!node.elements.name.value&&result.name) node.elements.name.value=result.name.slice(0,node.elements.name.maxLength>0?node.elements.name.maxLength:160);
        if(node.elements.amount&&!node.elements.amount.value&&result.price) node.elements.amount.value=result.price;
        if(node.elements.use&&(!node.elements.use.value||/^(Achetez|Acheter|Shop|Buy)\b/i.test(node.elements.use.value))&&result.description) node.elements.use.value=result.description.slice(0,300);
        if(node.elements.ingredients&&!node.elements.ingredients.value&&result.ingredients) node.elements.ingredients.value=result.ingredients;
        showImages(Array.isArray(result.images)&&result.images.length?result.images:[result.image],hidden.value);
        const missing=[!result.image?'la photo':'',node.elements.ingredients&&!node.elements.ingredients.value?'la liste INCI':''].filter(Boolean);
        message.textContent=missing.length?'Import partiel. À compléter : '+missing.join(' et ')+'.':'Vérifie la référence et les informations récupérées avant d’enregistrer.';
        if(result.brandSource){
          const source=document.createElement('a');
          source.href=result.brandSource;
          source.target='_blank';
          source.rel='noopener';
          source.textContent='Fiche officielle de la marque ↗';
          message.append(' ',source);
        }
      }catch(error){
        if(request===sequence&&node.isConnected) message.textContent=error.message+' Tu peux compléter la fiche à la main.';
      }finally{if(request===sequence) trigger.disabled=false;}
    };
    input.oninput=()=>{if(input.value!==previous){sequence++;trigger.disabled=false;showImages([]);message.textContent='';}};
    input.onchange=()=>{if(input.value!==previous) importLink();};
    trigger.onclick=importLink;
  }

  function cardPhoto(item){
    if(item.photo) return '<img data-photo="'+escape(item.photo)+'" alt="'+escape(item.name)+'" loading="lazy">';
    if(url(item.imageUrl)) return '<img src="'+escape(url(item.imageUrl))+'" alt="'+escape(item.name)+'" loading="lazy" referrerpolicy="no-referrer">';
    return '';
  }

  function hydratePhotos(){
    const account=owner;
    const observer=new IntersectionObserver(items=>{
      for(const {target,isIntersecting} of items){
        if(!isIntersecting) continue;
        observer.unobserve(target);
        account.collection('modules').doc('personalCarePhoto-'+target.dataset.photo).get().then(snapshot=>{
          if(account===userRef&&target.isConnected&&snapshot.data()?.data) target.src=snapshot.data().data;
        }).catch(()=>{});
      }
    });
    for(const image of main.querySelectorAll('[data-photo]')) observer.observe(image);
  }

  const boardStickers=new Map();
  let boardRotation=0;
  const boardModule=()=>import('./modules/vision-board.mjs?v=7');
  const storedBoardPhoto=async (account,photoId)=>(await account.collection('modules').doc('personalCarePhoto-'+photoId).get()).data()?.data;
  const findBoardCard=(data,key)=>data.wishes.find(item=>item.id===key)||data.entries.find(item=>item.id===key&&item.kind==='pleasure');
  const hasBoardPhoto=card=>card.photo||url(card.imageUrl);
  const boardWishes=()=>state.wishes.slice().sort((a,b)=>Number(b.priority)-Number(a.priority)||a.amount-b.amount);
  const boardCards=()=>board==='wishes'
    ?boardWishes():state.entries.filter(item=>item.kind==='pleasure'&&item.show).slice().reverse();

  function boardSticker(card, engine, account){
    const cacheKey=JSON.stringify([currentUser.uid, card.id, card.photo, card.imageUrl]);
    if(!boardStickers.has(cacheKey)){
      if(boardStickers.size>=64) boardStickers.delete(boardStickers.keys().next().value);
      const request=(async()=>{
        const image=card.photo
          ?await storedBoardPhoto(account,card.photo)
          :url(card.imageUrl);
        if(!image) throw Error('Ajoute une photo à cette envie.');
        const photoServers=location.hostname.endsWith('emmacaulinech.netlify.app')?[location.origin]:[
          'https://emmacaulinech.netlify.app',
          // GitHub Pages serves the app. Netlify provides the retailer image function.
          'https://deploy-preview-71--emmacaulinech.netlify.app'
        ];
        return engine.cutout(image,photoServers,true);
      })().catch(error=>{boardStickers.delete(cacheKey);throw error;});
      boardStickers.set(cacheKey,request);
    }
    return boardStickers.get(cacheKey);
  }

  const collageSize=new ResizeObserver(([entry])=>entry.target.paintCollage?.());
  function observeCollage(art){
    collageSize.disconnect();
    if(art) collageSize.observe(art);
  }

  async function prepareBoard(node, cards){
    const account=owner, rotation=boardRotation;
    const engine=await boardModule();
    if(!node.isConnected||account!==userRef) return null;
    const art=node.querySelector('.care-collage');
    const caption=node.querySelector('[data-collage-status]');
    const montage={staged:[],stickers:[],moment:null,rotation,order:state.visionOrder?.[board]||0};
    const paint=()=>{
      const width=art.clientWidth, height=art.clientHeight;
      if(!width||!height) return;
      const {scenes,stickers}=engine.composition(montage,width,height);
      const focused=document.activeElement?.dataset.action;
      const artStyle=({x,y,w,h,clip})=>`left:${x}%;top:${y}%;width:${w}%;height:${h}%;clip-path:polygon(${clip.map(([a,b])=>`${a}% ${b}%`).join(',')})`;
      art.innerHTML=scenes.map(scene=>{
        const {card,moment}=scene;
        if(!card&&!moment) return `<img class="care-collage-scene" data-scene alt="" style="${artStyle(scene)}">`;
        const action=card?'board-card:'+card.id:'vision-moment:'+moment.id;
        return `<button type="button" class="care-collage-frame" data-action="${escape(action)}" aria-label="${escape((card||moment).name)}" style="${artStyle(scene)}"><img data-scene alt=""></button>`;
      }).join('')+stickers.map(({entry,x,y,size,angle})=>
        `<button type="button" class="care-sticker" data-action="board-card:${escape(entry.card.id)}" aria-label="${escape(entry.card.name)}" style="left:${x}%;top:${y}%;--size:${size}px;--angle:${angle}deg">${entry.source?'<img alt="">':`<span>${escape(entry.card.name)}</span>`}</button>`).join('');
      art.querySelectorAll('[data-scene]').forEach((image,index)=>{image.src=scenes[index].source;});
      art.querySelectorAll('.care-sticker').forEach((sticker,index)=>{if(stickers[index].entry.source) sticker.firstElementChild.src=stickers[index].entry.source;});
      if(focused) [...art.querySelectorAll('[data-action]')].find(item=>item.dataset.action===focused)?.focus({preventScroll:true});
    };
    art.paintCollage=paint;
    if(!art.hasChildNodes()) paint();
    observeCollage(art);
    const used=new Set();
    const staged=[], packshots=[];
    for(const card of cards){
      const builtIn=engine.stagedSource(card);
      if(card.scenePhoto||builtIn&&!used.has(builtIn)){
        staged.push({card,builtIn});
        if(builtIn&&!card.scenePhoto) used.add(builtIn);
      }else packshots.push(card);
    }
    const moment=engine.rotatingSelection(state.visionMoments.slice().reverse(),1,rotation)[0];
    const visible=async (items,resolve)=>(await Promise.all(items.map(item=>resolve(item).catch(()=>null)))).filter(Boolean);
    const [scenes,moments]=await Promise.all([
      visible(staged,async ({card,builtIn})=>{
        const source=card.scenePhoto?await storedBoardPhoto(account,card.scenePhoto):builtIn;
        return source?{card,source}:null;
      }),
      visible(moment?[moment]:[],async item=>{
        const original=await storedBoardPhoto(account,item.photo);
        return original?{moment:item,source:await engine.harmonizePhoto(original,item.intensity)}:null;
      })
    ]);
    const stagedIds=new Set(scenes.map(({card})=>card.id));
    const accents=await Promise.all([...packshots,...staged.filter(({card})=>!stagedIds.has(card.id)).map(({card})=>card)]
      .map(async card=>({card,source:hasBoardPhoto(card)?await boardSticker(card,engine,account).catch(()=>null):null})));
    if(!node.isConnected||account!==userRef) return null;
    Object.assign(montage,{staged:scenes,stickers:accents,moment:moments[0]});
    paint();
    const missing=accents.filter(({source})=>!source).length+Number(!!moment&&!montage.moment);
    caption.textContent=missing?`${missing} ${missing===1?'photo à compléter':'photos à compléter'} dans Options`:'';
    return montage;
  }

  function visionPhotoForm({card,moment}={}){
    const photoId=card?.scenePhoto||moment?.photo||id();
    const momentId=card?'':moment?.id||id();
    const original=card?.scenePhoto||moment?.photo;
    const node=form(card?'Photo mise en scène':'Photo de mon moment',
      (card?`<p>${escape(card.name)}</p>`:field('Nom du moment','name','text',moment?.name||'','maxlength="100" placeholder="Mon moment"'))+
      photoField+(card?'':'<label>Chaleur des couleurs<input name="intensity" type="range" min="0" max="100" value="'+(moment?Math.round(moment.intensity*100):65)+'"></label>')+
      '<img class="care-vision-preview" alt="Aperçu de la photo" hidden>',async values=>{
        const file=values.get('photo');
        const image=file?.size?await miniPhoto(file):'';
        if(!image&&!original) throw Error('Choisis une photo.');
        const intensity=Number(values.get('intensity'))/100;
        boardRotation=0;
        await save(data=>{
          if(card){
            const item=findBoardCard(data,card.id);
            if(!item) throw Error('Ce produit n’est plus disponible.');
            item.scenePhoto=photoId;
          }else{
            const item={id:momentId,photo:photoId,name:String(values.get('name')).trim().slice(0,100)||'Mon moment',intensity};
            data.visionMoments=moment?data.visionMoments.map(entry=>entry.id===moment.id?item:entry):[...data.visionMoments,item];
          }
        },{id:photoId,data:image});
      });
    const preview=node.querySelector('.care-vision-preview');
    const photo=node.elements.photo, slider=node.elements.intensity;
    photo.required=!original;
    const account=owner;
    const originalSource=original?storedBoardPhoto(account,original).catch(()=>null):Promise.resolve(null);
    let source=originalSource, version=0, previewTimer;
    async function refreshPreview(){
      const request=++version;
      try{
        const image=await source;
        const output=image&&slider?await (await boardModule()).harmonizePhoto(image,Number(slider.value)/100):image;
        if(request!==version||!node.isConnected||owner!==account) return;
        preview.hidden=!output;
        if(output) preview.src=output;
      }catch(error){if(request===version&&node.isConnected) status.textContent=error.message;}
    }
    photo.onchange=()=>{
      source=photo.files.length?miniPhoto(photo.files[0]):originalSource;
      refreshPreview();
    };
    slider?.addEventListener('input',()=>{
      clearTimeout(previewTimer);
      previewTimer=setTimeout(refreshPreview,90);
    });
    refreshPreview();
    if(original){
      const key=escape(card?.id||moment.id);
      node.querySelector('footer').insertAdjacentHTML('afterbegin',button((card?'remove-vision-scene:':'remove-vision-moment:')+key,'Retirer du collage'));
    }
  }

  function renderBoard(){
    const funds=budget(state,iso().slice(0,7));
    const suggestion=boardWishes().find(item=>item.amount>0&&item.amount<=funds.available);
    const cards=boardCards();
    main.innerHTML=`<div class="care-vision">
      <div class="care-vision-bar">
        <div class="care-toolbar">${button('show-wishes','Mes envies',board==='wishes')}${button('show-purchases','Mes plaisirs',board!=='wishes')}</div>
        <div class="care-toolbar">
          ${state.visionMoments.length>1?button('vision-rotate','Autre moment'):''}
        <details class="care-vision-options"><summary>Options</summary>
          <div class="care-vision-menu">
            <div><strong class="care-budget-number">${money(funds.available)}</strong>
              <p>${money(Math.max(0,funds.amounts.plaisir))} du mois + ${money(Math.max(0,funds.reserve))} d’épargne</p></div>
            ${suggestion?`<p class="care-suggestion">${escape(suggestion.name)} rentre dans ton budget. Il te resterait ${money(funds.available-suggestion.amount)}.</p>`:''}
            <div class="care-toolbar">${button('wish','+ Ajouter une envie',true)}${button('pleasure','Je me suis fait plaisir')}${button('vision-moment','+ Ajouter un moment')}</div>
            <div class="care-toolbar care-collage-actions">
              ${cards.length?button('vision-reorder','Réorganiser le collage'):''}
              <button type="button" data-cutout>Détourer les photos</button>
              <label>Fond d’écran <select aria-label="Format du fond d’écran"><option>iPhone</option><option>iPad</option><option>MacBook</option></select></label>
              <button type="button" data-wallpaper>Télécharger</button>
            </div>
            ${cards.length?`<details class="care-board-list"><summary>${board==='wishes'?'Liste de mes envies':'Liste de mes plaisirs'} · ${cards.length}</summary><ul>${cards.map(card=>
              `<li>${button('board-card:'+escape(card.id),escape(card.name))}${card.amount? `<span>${money(card.amount)}</span>`:''}</li>`).join('')}</ul></details>`:''}
            ${state.visionMoments.length?`<details class="care-board-list"><summary>Mes moments · ${state.visionMoments.length}</summary><ul>${state.visionMoments.map(moment=>`<li>${button('vision-moment:'+escape(moment.id),escape(moment.name))}</li>`).join('')}</ul></details>`:''}
          </div>
        </details>
        </div>
      </div>
      <p data-collage-status role="status"></p><div class="care-collage" aria-label="Vision board"></div>
    </div>`;
    const node=main.firstElementChild;
    const options=node.querySelector('.care-vision-options');
    options.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&options.open){
        options.open=false;
        options.querySelector('summary').focus();
      }
    });
    const caption=node.querySelector('[data-collage-status]');
    const cut=node.querySelector('[data-cutout]'), download=node.querySelector('[data-wallpaper]');
    let prepared;
    const prepare=()=>{
      cut.disabled=true;
      caption.textContent=cards.some(hasBoardPhoto)?'Préparation du collage…':'';
      const ordered=board==='wishes'?state.wishes.slice().reverse():cards;
      prepared=prepareBoard(node,ordered).catch(error=>{
        caption.textContent=error.message;
        return null;
      }).finally(()=>{cut.disabled=false;});
    };
    cut.onclick=prepare;
    download.onclick=async()=>{
      download.disabled=true;
      download.textContent='Création…';
      try{
        const device=node.querySelector('select').value;
        const montage=await prepared;
        if(!montage||!node.isConnected||owner!==userRef) return;
        const blob=await (await boardModule()).wallpaper(device,montage);
        if(!node.isConnected||owner!==userRef) return;
        const href=URL.createObjectURL(blob);
        const link=document.createElement('a');
        link.href=href;
        link.download='Vision-board-'+device+'.jpg';
        node.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(href),30000);
      }catch(error){caption.textContent=error.message;}
      finally{download.disabled=false;download.textContent='Télécharger';}
    };
    prepare();
  }

  function renderBoardCard(card){
    observeCollage();
    const wish=board==='wishes';
    const funds=budget(state,iso().slice(0,7));
    main.innerHTML=`<div class="care-board-detail care-card">
      ${button('board-back:'+escape(card.id),'← Vision board')}
      ${cardPhoto(card)||'<div class="care-photo-placeholder" aria-hidden="true">♡</div>'}
      <div><h3 tabindex="-1">${escape(card.name)}</h3><strong>${card.amount>0?money(card.amount):'Prix à renseigner'}</strong>
      ${wish&&card.amount>funds.available?`<p>Il te manque ${money(card.amount-funds.available)}</p>`:''}
      <div class="care-toolbar">${card.link?`<a href="${escape(url(card.link))}" target="_blank" rel="noopener">Voir le produit ↗</a>`:''}
      ${wish?button('buy:'+card.id,'J’ai acheté',true)+button('priority:'+card.id,card.priority?'♥ Prioritaire':'♡ Priorité')+button('wish-reminder:'+card.id,'Rappel Apple'):''}</div>
      <details><summary>Options</summary>${wish?button('wish-price:'+card.id,'Modifier le prix'):''}${button('wish-photo:'+card.id,hasBoardPhoto(card)?'Modifier la photo':'Ajouter une photo')}${button('vision-scene:'+card.id,card.scenePhoto?'Modifier la mise en scène':'Ajouter une photo mise en scène')}
      ${card.photo||card.imageUrl?button('remove-photo:'+card.id,'Retirer la photo'):''}${button('remove-card:'+card.id,'Retirer du mur')}</details></div></div>`;
    hydratePhotos();
    main.querySelector('h3')?.focus();
  }

  function purchaseReminderURL(name, day, time, now=Date.now()){
    const when=new Date(day+'T'+time);
    if(!Number.isFinite(when.getTime())||when.getTime()<=now) throw Error('Choisis une date et une heure à venir.');
    const title='Racheter '+name.replace(/[\r\n]+/g,' ');
    const params=new URLSearchParams({name:'EMMA – Ajouter un rappel',input:'text',text:title+'\n'+when.toISOString()});
    return 'shortcuts://run-shortcut?'+params.toString().replace(/\+/g,'%20');
  }

  function purchaseReminderForm(product){
    if(!product) return;
    const nextHour=new Date();
    nextHour.setMinutes(0,0,0);
    nextHour.setHours(nextHour.getHours()+1);
    const localDate=new Date(nextHour.getTime()-nextHour.getTimezoneOffset()*60000).toISOString();
    status.textContent='';
    const node=form('Rappel Apple',
      '<p>Racheter '+escape(product.name)+'</p>'+
      field('Date','date','date',localDate.slice(0,10),'required')+
      field('Heure','time','time',localDate.slice(11,16),'required'),values=>{
        const destination=purchaseReminderURL(product.name,values.get('date'),values.get('time'));
        status.textContent='Vérifie le rappel dans Rappels ou Calendrier Apple.';
        window.location.href=destination;
      });
    node.querySelector('footer button:last-child').textContent='Ouvrir dans Raccourcis';
  }

  function wishPhotoForm(wish){
    const node=form('Modifier la photo', '<p>'+escape(wish.name)+'</p>'+photoField+
      field('Adresse de l’image','externalPhoto','url',wish.imageUrl),async values=>{
      const file=values.get('photo'), image=await miniPhoto(file,true);
      const source=url(values.get('externalPhoto'));
      if(!image&&!source.startsWith('https://')) throw Error('Ajoute une photo ou une adresse HTTPS.');
      const photoId=image?id():'';
      await save(data=>{
        const item=data.wishes.find(card=>card.id===wish.id)||data.entries.find(card=>card.id===wish.id&&card.kind==='pleasure');
        if(!item) throw Error('Cette envie a été retirée.');
        item.photo=photoId;
        item.imageUrl=image?'':source;
      },{id:photoId,data:image});
    });
    node.elements.externalPhoto.oninput=()=>{
      const source=url(node.elements.externalPhoto.value);
      preview.hidden=!source.startsWith('https://');
      if(!preview.hidden) preview.src=source;
    };
    const preview=document.createElement('img');
    preview.alt='Aperçu de la photo';
    preview.referrerPolicy='no-referrer';
    preview.style.maxWidth='160px';
    preview.hidden=true;
    node.querySelector('footer').before(preview);
    node.elements.externalPhoto.oninput();
  }

  function wishPriceForm(wish){
    form('Modifier le prix',field('Prix (€) · facultatif','amount','number',wish.amount?wish.amount/100:'','min=".01" step=".01"'),values=>{
      const amount=cents(values.get('amount'));
      if(amount<0||!Number.isSafeInteger(amount)) throw Error('Vérifie le prix.');
      return save(data=>{
        const item=data.wishes.find(card=>card.id===wish.id);
        if(!item) throw Error('Cette envie a été retirée.');
        item.amount=amount;
      });
    });
  }

  function wishForm(product){
    const node=form('Ajouter une envie',field('Nom','name','text',product?.name||'','required maxlength="160"')+field('Prix (€) · facultatif','amount','number','','min=".01" step=".01"')+photoField+productLinkField('Lien d’achat',product?.link)+'<label class="care-check"><input type="checkbox" name="priority"> Envie prioritaire</label>',async values=>{
      const identifier=id(), image=await miniPhoto(values.get('photo'),true);
      const name=values.get('name').trim(), amount=cents(values.get('amount'));
      boardRotation=0;
      if(!name||amount<0||!Number.isSafeInteger(amount)) throw Error('Vérifie le nom et le prix.');
      await save(data=>{
        const link=url(values.get('link'));
        if(product&&data.wishes.some(item=>item.productId===product.id||normalize(item.name)===normalize(name)||(link&&item.link===link))) throw Error('Ce produit est déjà dans tes envies.');
        data.wishes.push({id:identifier,productId:product?.id||'',name,amount,link,priority:values.has('priority'),photo:image?identifier:product?.photo||'',imageUrl:image?'':url(values.get('imageUrl'))});
      },{id:identifier,data:image});
    });
    bindProductLink(node,product?.imageUrl);
  }

  const productCategories=['Visage','Corps','Cheveux','Maquillage','Autobronzant','À préciser'];
  function renderProducts(){
    main.innerHTML=`<div class="care-heading"><h3>Mes produits</h3><div class="care-toolbar">${button('product','+ Produit',true)}${button('group','Analyser des photos')}${button('import','Importer un inventaire')}</div></div>
      <div class="care-gallery">${state.products.map(product=>`<article class="care-tile">
      ${cardPhoto(product)}
      <div><small>${escape(product.category)}${product.empty?' · Vide':''}</small><h3>${escape(product.name)}</h3><p>${escape(product.use)}</p>
      ${product.ingredients?'<details><summary>Ingrédients</summary><p>'+escape(product.ingredients)+'</p></details>':''}
      <div class="care-toolbar">${button('edit-product:'+product.id,'Modifier')}
      ${button((product.empty?'restock:':'empty:')+product.id,product.empty?'De nouveau en stock':'Vide')}${button('repurchase:'+product.id,'À racheter')}${button('product-reminder:'+product.id,'Rappel Apple')}</div></div></article>`).join('')||'<p>Ajoute les produits que tu possèdes pour composer tes routines.</p>'}</div>`;
    hydratePhotos();
  }

  function productForm(product={}){
    const node=form('Fiche produit',field('Nom et référence','name','text',product.name,'required maxlength="160"')+
      `<label>Catégorie<select name="category">${options(productCategories.map(value=>[value,value]))}</select></label>`+
      `<label>Rôle dans la routine<select name="role">${options([['','Détecter automatiquement'],['other','Autre soin ou maquillage'],...roles.map(([key,label])=>[key,label])])}</select></label>`+
      field('Utilité, texture et fini','use','text',product.use,'maxlength="300"')+
      `<label>Liste INCI<textarea name="ingredients" maxlength="3500">${escape(product.ingredients)}</textarea></label>`+
      productLinkField('Lien produit ou source des ingrédients',product.link)+photoField,async values=>{
        const identifier=product.id||id(), image=await miniPhoto(values.get('photo')), photoId=id();
        const record={id:identifier,name:values.get('name').trim(),category:values.get('category'),role:values.get('role'),use:values.get('use').trim(),
          ingredients:values.get('ingredients').trim(),link:url(values.get('link')),photo:image?photoId:product.photo||'',imageUrl:image?'':url(values.get('imageUrl'))};
        if(!record.name) throw Error('Ajoute le nom du produit.');
        await save(data=>{const index=data.products.findIndex(item=>item.id===identifier);
          if(index<0) data.products.push(record);
          else data.products[index]={...data.products[index],...record};},{id:photoId,data:image});
      });
    node.elements.category.value=product.category||'À préciser';
    node.elements.role.value=product.role||'';
    bindProductLink(node,product.imageUrl);
  }

  function normalizeProducts(records,withPhotos=false){
    if(!Array.isArray(records)) throw Error('Le fichier doit contenir une liste de produits.');
    return records.slice(0,100).filter(item=>typeof item?.name==='string'&&item.name.trim()).map(item=>({
      id:id(),name:item.name.trim().slice(0,160),category:productCategories.includes(item.category)?item.category:'À préciser',
      use:String(item.use||'').slice(0,300),ingredients:String(item.ingredients||'').slice(0,3500),link:url(item.link),photo:'',imageUrl:withPhotos&&url(item.imageUrl).startsWith('https://')?url(item.imageUrl).slice(0,2000):''
    }));
  }

  function reviewProducts(records,image=''){
    const photo=image?id():'';
    if(!records.length) throw Error('Aucun produit lisible.');
    const node=form('Confirmer les produits',(image?'<p>La photo d’origine sera liée aux produits que tu confirmes.</p><img alt="Photo analysée" style="max-width:220px;border-radius:10px" src="'+image+'">':'')+records.map((item,index)=>`<div class="care-card">${item.imageUrl?'<img src="'+escape(item.imageUrl)+'" alt="Photo du produit" loading="lazy" referrerpolicy="no-referrer" style="width:100px;height:100px;object-fit:contain;border-radius:8px">':''}<label class="care-check">
      <input type="checkbox" name="chosen" value="${index}" checked> Ajouter ce produit</label>
      ${field('Référence','name-'+index,'text',item.name,'maxlength="160"')}
      <label>Ingrédients visibles<textarea name="ingredients-${index}" maxlength="3500">${escape(item.ingredients)}</textarea></label></div>`).join(''),values=>save(data=>{
        for(const index of values.getAll('chosen')){
          const name=values.get('name-'+index).trim();
          if(name&&!data.products.some(product=>product.name.toLowerCase()===name.toLowerCase())){
            data.products.push({...records[index],name,photo,ingredients:values.get('ingredients-'+index).trim()});
          }
        }
      },{id:photo,data:image}));
    return node;
  }

  function scanProducts(importing=false){
    form(importing?'Importer mon inventaire':'Analyser une photo groupée',
      importing?'<label>Inventaire JSON<input type="file" name="photo" accept="application/json,.json" required></label>':photoField,async values=>{
        const file=values.get('photo');
        if(!file.size) throw Error('Sélectionne un fichier.');
        status.textContent='Analyse en cours…';
        try{
          const image=importing?'':await miniPhoto(file);
          const records=importing?JSON.parse(await file.text()):await vision(image,
            'Identifie uniquement les références cosmétiques lisibles. Renvoie un tableau de {name,category,use,ingredients,link}. Pour ingredients, transcris seulement une liste INCI visible. N’invente ni ingrédients ni URL. Indique dans name lorsqu’une référence est incertaine.');
          reviewProducts(normalizeProducts(Array.isArray(records)?records:records.products,importing),image);
        }finally{status.textContent='';}
      });
  }

  function scanReceipt(){
    form('Scanner un ticket',photoField,async values=>{
      if(!values.get('photo').size) throw Error('Ajoute une photo du ticket.');
      status.textContent='Lecture du ticket…';
      try{
        const result=await vision(await miniPhoto(values.get('photo')),
          'Lis ce ticket et renvoie {name,date,amount,key}, nom du magasin, date YYYY-MM-DD, total en euros, enveloppe parmi courses, essence, chiens, imprevus, plaisir, sante. Laisse vides les champs illisibles. Ne devine pas.');
        expenseForm('expense',{name:String(result.name||''),date:/^\d{4}-\d{2}-\d{2}$/.test(result.date)?result.date:iso(),amount:Number(result.amount)||'',key:result.key});
      }finally{status.textContent='';}
    });
  }

  function renderToday(){
    const routines=state.routines.filter(item=>item.date===iso()).slice().reverse();
    main.innerHTML=`<div class="care-today"><div class="care-heading"><h3>Ma routine du jour</h3>${button('routine','Adapter ma routine',true)}${button('log-care','Noter un soin fait')}</div>
      <div class="care-columns">${['Matin','Soir'].map(moment=>{
        const item=routines.find(routine=>routine.moment===moment);
        return `<section class="care-card"><h3>${moment}</h3>${item?routineMarkup(item):'<p>Choisis tes produits pour cette routine.</p>'}
          ${button('routine:'+moment,item?'Ajuster':'Créer ma routine',true)}${item?button('express:'+moment,'Version express')+button('done:'+item.id,item.used?'Modifier les produits utilisés':'Routine faite'):''}</section>`;
      }).join('')}</div></div>`;
  }

  function routineMarkup(item){
    return `<p>${item.minutes} min d’application environ</p><ol>${item.steps.map(step=>`<li><strong>${escape(step.product)}</strong> · ${escape(step.action)}</li>`).join('')}</ol>
      ${item.reason?`<p>${escape(item.reason)}</p>`:''}`;
  }

  const normalize=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const roles=[
    ['toner','Toner',1,/toner|tonique|brume|resurfacing/],
    ['serum','Sérum',1,/serum/],
    ['eye','Contour des yeux',1,/contour des yeux|eye treatment|eye gel|eye cream/],
    ['cream','Crème visage',1,/hydratant|hydratante|facial cream|capsule cream/],
    ['nightFinish','Soin de finition du soir',1,/skin therapy/],
    ['mask','Masque de nuit',2,/sleeping mask|overnight wrapping|masque de nuit|bio.collagen radiance/],
    ['base','Base',1,/face base|base de maquillage|primer/],
    ['foundation','Fond de teint',3,/fond de teint|foundation|double wear/],
    ['concealer','Anticernes',1,/anti.?cernes|correcteur|skin correct|concealer/],
    ['bronzer','Bronzer',1,/bronzing drops|bronzer|liquid contour|contouring/],
    ['blush','Blush',1,/blush/],
    ['powder','Poudre',1,/poudre|powder|airbrush flawless finish/]
  ];
  function productRole(product){
    if(/\bskin therapy\b/.test(normalize(product.name))) return 'nightFinish';
    if(product.role) return product.role;
    if(['Autobronzant','Corps','Cheveux'].includes(product.category)) return '';
    const name=normalize(product.name);
    const description=normalize(product.use);
    const order=['mask','eye','concealer','base','powder','blush','bronzer','foundation','serum','toner','cream'];
    for(const text of [name,description]){
      const match=order.find(key=>roles.find(role=>role[0]===key)[3].test(text));
      if(match) return match;
    }
    return '';
  }

  const careGoals=[['hydrate','Hydrater'],['glow','Teint glowy'],['matte','Limiter la brillance'],['eyes','Cernes visibles'],['dry','Peau qui tiraille']];
  function chooseRoutine(data,{moment,limit,goals,makeup,foundation}){
    const byRole=key=>data.products.filter(product=>!product.empty&&productRole(product)===key);
    const history=data.routines.slice().reverse();
    const recent=new Date(iso());
    recent.setUTCDate(recent.getUTCDate()-30);
    const counts=new Map();
    for(const item of history.filter(row=>row.date>=recent.toISOString().slice(0,10))){
      for(const productId of new Set(item.used?.map(step=>step.productId)||[])) counts.set(productId,(counts.get(productId)||0)+1);
    }
    const traits=product=>normalize([product?.name,product?.use,product?.ingredients].join(' '));
    const score=product=>{
      const text=traits(product);
      return Number(goals.some(goal=>goal==='hydrate'||goal==='dry')&&/hydrat|glycerin|squalane|ceramide/.test(text))
        +Number(goals.includes('glow')&&/eclat|glow|vitamin c|lumineu/.test(text))
        +Number(goals.includes('matte')&&/matifiant|fini mat/.test(text))
        +Number(goals.includes('eyes')&&/fatigue|cernes|correcteur/.test(text));
    };
    const rank=(a,b)=>score(b)-score(a)||(counts.get(a.id)||0)-(counts.get(b.id)||0);
    const pick=(role,allowed=()=>true)=>byRole(role).filter(allowed).sort(rank)[0];
    const morning=moment==='Matin';
    const face=morning&&makeup!=='none'?(byRole('foundation').find(item=>item.id===foundation)||pick('foundation')):null;
    const fail=base=>face&&history.find(row=>{
      const names=(row.used||row.steps).map(step=>step.product);
      return row.feedback&&names.includes(face.name)&&names.includes(base.name);
    });
    const base=pick('base',item=>{
      const feedback=fail(item)?.feedback;
      return face&&feedback!=='Ça peluche'&&feedback!=='Ça s’efface'&&
        (!/bobbi brown/.test(traits(item))||feedback==='Bonne tenue'||!/lancome|estee lauder/.test(traits(face)));
    });
    const nightMask=!morning&&limit>=8&&!goals.includes('dry')?pick('mask'):null;
    const moisturizer=[pick('cream'),morning?null:pick('nightFinish'),nightMask].filter(Boolean).sort(rank)[0];
    const intensive=moisturizer&&/retinol|kojic|peel.off/.test(traits(moisturizer));
    const active=item=>/kojic|resurfacing|vitamin c|retinol|acide exfoliant/.test(traits(item));
    const mild=item=>!(intensive||goals.includes('dry')||selected.some(step=>active(data.products.find(product=>product.id===step.productId))))||!active(item);
    const selected=[];
    function add(product,role){
      const minutes=roles.find(item=>item[0]===role)[2];
      if(!product||selected.some(item=>item.productId===product.id)||selected.reduce((total,item)=>total+item.minutes,0)+minutes>limit) return;
      selected.push({role,productId:product.id,product:product.name,action:roles.find(item=>item[0]===role)[1]+(role==='mask'?' · respecter le temps de pose indiqué sur le produit':''),minutes});
    }
    if(moisturizer) add(moisturizer,productRole(moisturizer));
    if(face) add(face,'foundation');
    if(morning&&makeup!=='none'&&(makeup==='full'||goals.includes('eyes'))) add(pick('concealer'),'concealer');
    if(limit>5||goals.includes('eyes')) add(pick('eye',mild),'eye');
    if(limit>5){
      add(pick('toner',mild),'toner');
      add(pick('serum',mild),'serum');
      if(face&&base&&makeup==='full') add(base,'base');
    }
    if(morning&&makeup!=='none'){
      if(makeup==='full') add(pick('bronzer'),'bronzer');
      add(pick('blush'),'blush');
      if(makeup==='full'||goals.includes('matte')) add(pick('powder'),'powder');
    }
    selected.sort((a,b)=>roles.findIndex(role=>role[0]===a.role)-roles.findIndex(role=>role[0]===b.role));
    const matchingFeedback=history.find(row=>row.feedback&&row.moment===moment&&
      JSON.stringify((row.used||row.steps).map(step=>step.product).sort())===JSON.stringify(selected.map(step=>step.product).sort()));
    const reason=matchingFeedback?.feedback==='Bonne tenue'?'Tu as déjà noté une bonne tenue avec cette association.':
      'Association à tester. À besoin égal, EMMA privilégie les produits les moins utilisés sur les 30 derniers jours.';
    return {steps:selected,minutes:selected.reduce((total,item)=>total+item.minutes,0),reason};
  }

  function routineForm(moment='Matin',express=false){
    const foundations=state.products.filter(item=>!item.empty&&productRole(item)==='foundation');
    if(!state.products.some(item=>!item.empty)){status.textContent='Ajoute un produit disponible dans Mes produits.';return;}
    const node=form('Adapter ma routine',`<label>Moment<select name="moment">${options([['Matin','Matin'],['Soir','Soir']])}</select></label>`+
      field('Temps disponible (min)','minutes','number',express?5:15,'min="1" max="60" required')+
      '<fieldset><legend>Mon envie du jour</legend>'+careGoals.map(([key,label])=>`<label class="care-check"><input type="checkbox" name="goal" value="${key}"> ${label}</label>`).join('')+'</fieldset>'+
      `<label>Maquillage<select name="makeup">${options([['none','Non'],['light','Léger'],['full','Complet']])}</select></label>
      <label>Fond de teint<select name="foundation">${options([['','EMMA me propose'],...foundations.map(item=>[item.id,item.name])])}</select></label>
      <label>Autre indication<textarea name="note" maxlength="200" placeholder="Ex. teint lumineux, cernes ou peau qui tiraille"></textarea></label>`,async values=>{
        const time=values.get('moment'), limit=Number(values.get('minutes'));
        const note=normalize(values.get('note'));
        const noteGoals=[['hydrate',/hydrat/],['glow',/glow|lumineux|eclat/],['matte',/brill|matifi/],['eyes',/cerne/],['dry',/tiraille|peau seche/]];
        const goals=[...new Set([...values.getAll('goal'),...noteGoals.filter(([,pattern])=>pattern.test(note)).map(([key])=>key)])];
        const request={moment:time,limit,goals,makeup:values.get('makeup'),foundation:values.get('foundation')};
        const identifier=id(), date=iso();
        await save(next=>{
          const result=chooseRoutine(next,request);
          if(!result.steps.length) throw Error('Aucun produit disponible ne correspond. Vérifie les types de soin dans Mes produits.');
          next.routines=next.routines.filter(item=>item.date!==date||item.moment!==time||item.feedback||item.used);
          next.routines.push({id:identifier,date,moment:time,...result,feedback:''});
          next.routines=next.routines.slice(-90);
        });
      });
    node.elements.moment.value=moment;
    function updateMakeup(){
      node.elements.makeup.disabled=node.elements.moment.value==='Soir';
      node.elements.foundation.disabled=node.elements.makeup.disabled||node.elements.makeup.value==='none';
    }
    node.elements.moment.onchange=updateMakeup;
    node.elements.makeup.onchange=updateMakeup;
    updateMakeup();
    node.querySelector('footer button:last-child').textContent='Composer ma routine';
  }

  function confirmRoutine(item){
    const eligible=state.products.filter(product=>!product.empty||item.used?.some(step=>step.productId===product.id));
    const steps=item.steps;
    const choices=options([['','Étape sautée'],...eligible.map(product=>[product.id,product.name])]);
    const originalIds=steps.map((step,index)=>item.used?item.used.find(row=>row.index===index)?.productId||'':
      step.productId||eligible.find(product=>product.name===step.product)?.id||'');
    const node=form('Routine faite',steps.map((step,index)=>`<label>${escape(step.action||step.product)}
      <select name="step-${index}">${choices}</select></label>`).join(''),values=>save(data=>{
        const entry=data.routines.find(row=>row.id===item.id);
        if(!entry) throw Error('Cette routine a été modifiée. Rouvre-la.');
        entry.used=steps.flatMap((step,index)=>{
          const chosen=values.get('step-'+index);
          const product=data.products.find(row=>row.id===chosen);
          return product?[{index,productId:product.id,product:product.name,action:step.action}]:[];
        });
      }));
    originalIds.forEach((value,index)=>{node.elements['step-'+index].value=value;});
  }

  function renderRoutines(){
    main.innerHTML=`<div class="care-heading"><h3>Mes routines</h3>${button('routine','+ Routine',true)}</div>
      <div class="care-columns">${state.routines.slice().reverse().map(item=>`<section class="care-card"><h3>${item.moment} · ${item.date}</h3>
      ${routineMarkup(item)}<label>Mon retour <select data-feedback="${escape(item.id)}">${options([['','Choisir'],['Bonne tenue','Bonne tenue'],['Ça peluche','Ça peluche'],['Ça s’efface','Ça s’efface']])}</select></label></section>`).join('')||'<p>Tes routines apparaîtront ici.</p>'}</div>`;
    for(const input of main.querySelectorAll('[data-feedback]')){
      input.value=state.routines.find(item=>item.id===input.dataset.feedback).feedback||'';
      input.onchange=()=>save(data=>{const item=data.routines.find(routine=>routine.id===input.dataset.feedback);if(item)item.feedback=input.value;});
    }
  }

  function fixedForm(){
    const rows=state.fixed;
    const timing=(suffix,row={})=>field('Date ou fourchette estimée','due'+suffix,'text',row.due,'maxlength="80" placeholder="Ex. du 7 au 9"')+
      `<label>Fréquence<select name="annual${suffix}">${options([['0','Tous les mois'],...Array.from({length:12},(_,i)=>[String(i+1),'Chaque année en '+new Date(2026,i,1).toLocaleDateString('fr-FR',{month:'long'})])])}</select></label>`;
    const node=form('Charges fixes',rows.map((row,index)=>`<div class="care-line"><div>${field('Charge','name'+index,'text',row.name)}
      ${field('Montant (€)','amount'+index,'number',row.amount/100,'min="0" step=".01"')}${field('Dernier mois','end'+index,'month',row.end)}</div><div>${timing(index,row)}</div></div>`).join('')+
      '<p>Laisse le libellé vide pour retirer une charge.</p>'+field('Nouvelle charge','newName')+field('Montant (€)','newAmount','number','','min="0" step=".01"')+timing('new'),
      values=>save(data=>{
        const updated=new Map(rows.map((row,index)=>{
          const name=values.get('name'+index).trim();
          return [row.id,name?{name,amount:cents(values.get('amount'+index)),end:values.get('end'+index),
            due:values.get('due'+index).trim(),yearMonth:Number(values.get('annual'+index))}:null];
        }));
        data.fixed=data.fixed.flatMap(row=>updated.has(row.id)?(updated.get(row.id)?[{...row,...updated.get(row.id)}]:[]):[row]);
        if(values.get('newName').trim()) data.fixed.push({id:id(),name:values.get('newName').trim(),amount:cents(values.get('newAmount')),end:'',
          due:values.get('duenew').trim(),yearMonth:Number(values.get('annualnew'))});
      }));
    rows.forEach((row,index)=>{node.elements['annual'+index].value=String(row.yearMonth||0);});
  }

  function weightsForm(){
    form('Répartition du budget',envelopes.map(([key,label])=>field(label+' (%)',key,'number',budgetWeights(state)[key],'min="0" max="100" step="1" required')).join(''),
      values=>save(data=>{
        const weights=Object.fromEntries(envelopes.map(([key])=>[key,Number(values.get(key))]));
        if(Object.values(weights).reduce((a,b)=>a+b,0)!==100) throw Error('Le total doit faire 100 %.');
        data.budgetWeights=weights;
      }));
  }

  const careTypes={
    cheveux:{label:'Lavage de cheveux',initial:3,variants:[['Lavage + brushing bouclé',50],['Lavage + brushing raide',35],['Lavage de cheveux',20]]},
    masque:{label:'Masque cheveux',initial:7,variants:[['Masque cheveux',25]]},
    autobronzant:{label:'Autobronzant',initial:7,variants:[['Autobronzant',20]]}
  };

  function recordCare(key,date){
    return save(data=>{
      if(careTypes[key]&&!data.careLog.some(item=>item.key===key&&item.date===date)) data.careLog.push({key,date});
    });
  }

  function logCareForm(){
    form('Noter un soin fait',`<label>Soin<select name="kind">${options(Object.entries(careTypes).map(([key,item])=>[key,item.label]))}</select></label>`+
      field('Date','date','date',iso(),'required max="'+iso()+'"'),values=>recordCare(values.get('kind'),values.get('date')));
  }

  async function planningCare(day){
    if(!await load()) return {routines:[],suggestions:[]};
    const routines=state.routines.filter(item=>item.date===day).slice().reverse();
    const suggestions=Object.entries(careTypes).flatMap(([key,item])=>{
      const dates=state.careLog.filter(log=>log.key===key&&log.date<=day).map(log=>log.date).sort().slice(-7);
      if(!dates.length) return [{key,variants:item.variants}];
      const toDay=value=>Date.parse(value)/86400000;
      const gaps=dates.slice(1).map((date,index)=>toDay(date)-toDay(dates[index])).filter(gap=>gap>0);
      const rhythm=gaps.length?Math.max(1,Math.round(gaps.reduce((a,b)=>a+b,0)/gaps.length)):item.initial;
      return toDay(day)-toDay(dates.at(-1))>=rhythm?[{key,variants:item.variants}]:[];
    });
    return {routines,suggestions};
  }

  nav.onclick=event=>{
    const section=event.target.dataset.section;
    if(section==='Mon budget'){selectedEnvelope='';return open(section,false);}
    if(section){active=section;status.textContent='';render();}
  };
  main.onclick=event=>{
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(!action||!state||busy) return;
    const [name,key]=action.split(':');
    if(name==='envelope'||name==='envelope-back'){
      selectedEnvelope=name==='envelope'?key:'';
      renderBudget();
      main.querySelector('h3')?.scrollIntoView({block:'nearest'});
      return;
    }
    if(name==='release-income'){
      const envelope=selectedEnvelope;
      const entry=state.entries.find(item=>item.id===key&&item.kind==='income');
      if(!entry||!envelope||envelope==='unallocated') return;
      if(confirm('Remettre cette part dans « À répartir » ?')) return save(data=>{
        const current=data.entries.find(item=>item.id===key&&item.kind==='income');
        if(!current||movementVersion(current)!==movementVersion(entry)) throw Error('Ce mouvement a changé. Rouvre le budget.');
        const period=current.date.slice(0,7);
        if(data.closed[period]) throw Error('Ce mois est déjà clôturé.');
        if(!Array.isArray(current.allocations)){
          const automatic=automaticFunding(data,period);
          if(!automatic.get(key)?.some(part=>part.key===envelope)) throw Error('Cette part a déjà changé.');
          freezeAutomaticFunding(data,period,automatic);
        }
        current.allocations=current.allocations.filter(part=>part.key!==envelope);
      });
      return;
    }
    if(name==='edit-movement'||name==='delete-movement'){
      const entry=state.entries.find(item=>item.id===key);
      if(!entry) return;
      if(name==='edit-movement'){
        const parts=(entry.parts||[]).filter(part=>part.amount>0);
        const envelope=entry.kind==='pleasure'&&parts.length>1?'mix':parts[0]?.key;
        return expenseForm(entry.kind,{date:entry.date,name:entry.name,amount:entry.amount/100,key:envelope},null,entry);
      }
      if(confirm('Supprimer ce mouvement ? Les enveloppes seront recalculées.')) return save(data=>{
        const current=data.entries.find(item=>item.id===key);
        if(!current||movementVersion(current)!==movementVersion(entry)) throw Error('Ce mouvement a changé. Rouvre le budget avant de le supprimer.');
        if(data.closed[current.date.slice(0,7)]) throw Error('Ce mois est déjà clôturé.');
        data.entries=data.entries.filter(item=>item.id!==key);
      });
      return;
    }
    if(name==='vision-reorder'){
      const currentBoard=board;
      save(data=>{
        data.visionOrder={...data.visionOrder,[currentBoard]:(data.visionOrder?.[currentBoard]||0)+1};
      }).then(saved=>{
        if(saved&&board===currentBoard) main.querySelector('.care-vision-options > summary')?.focus();
      });
      return;
    }
    if(name==='vision-rotate'){
      boardRotation++;
      renderBoard();
      main.querySelector('[data-action="vision-rotate"]')?.focus();
      return;
    }
    if(name==='vision-moment'){
      const moment=state.visionMoments.find(item=>item.id===key);
      if(moment||!key) visionPhotoForm({moment});
      return;
    }
    if(name==='vision-scene'){
      const card=findBoardCard(state,key);
      if(card) visionPhotoForm({card});
      return;
    }
    if(name==='remove-vision-moment'){
      const moment=state.visionMoments.find(item=>item.id===key);
      if(moment) save(data=>{data.visionMoments=data.visionMoments.filter(item=>item.id!==key);},{id:moment.photo,remove:true});
      return;
    }
    if(name==='remove-vision-scene'){
      const card=findBoardCard(state,key);
      if(card?.scenePhoto) save(data=>{
        const item=findBoardCard(data,key);
        if(item?.scenePhoto===card.scenePhoto) delete item.scenePhoto;
      },{id:card.scenePhoto,remove:true});
      return;
    }
    if(name==='board-card'){
      const cards=board==='wishes'?state.wishes:state.entries;
      const card=cards.find(item=>item.id===key);
      if(card) renderBoardCard(card);
      return;
    }
    if(name==='board-back'){
      renderBoard();
      main.querySelector('.care-vision-options > summary')?.focus();
      return;
    }
    if(name==='done') return confirmRoutine(state.routines.find(item=>item.id===key));
    if(name==='product-reminder'||name==='wish-reminder'){
      const collection=name==='product-reminder'?state.products:state.wishes;
      return purchaseReminderForm(collection.find(item=>item.id===key));
    }
    if(name==='repurchase') return wishForm(state.products.find(item=>item.id===key));
    if(name==='empty'||name==='restock') return save(data=>{
      const product=data.products.find(item=>item.id===key);
      if(product) product.empty=name==='empty';
    });
    const actions={back:render,income:()=>expenseForm('income'),expense:()=>expenseForm('expense'),pleasure:()=>expenseForm('pleasure'),
      scan:scanReceipt,settle:monthSettlement,fixed:fixedForm,weights:weightsForm,wish:wishForm,product:()=>productForm(),
      'log-care':logCareForm,group:()=>scanProducts(),import:()=>scanProducts(true),routine:()=>routineForm(key),express:()=>routineForm(key,true),
      'show-wishes':()=>{board='wishes';boardRotation=0;render();},'show-purchases':()=>{board='purchases';boardRotation=0;render();}};
    if(actions[name]){actions[name]();return;}
    if(name==='edit-product') return productForm(state.products.find(item=>item.id===key));
    const wish=state.wishes.find(item=>item.id===key);
    if(name==='wish-photo'){
      const card=wish||state.entries.find(item=>item.id===key&&item.kind==='pleasure');
      if(card) return wishPhotoForm(card);
    }
    if(name==='wish-price'&&wish) return wishPriceForm(wish);
    if(name==='buy'&&wish) return expenseForm('pleasure',{},wish);
    if(name==='priority') return save(data=>{const item=data.wishes.find(row=>row.id===key);if(item)item.priority=!item.priority;});
    if(name==='remove-photo'||name==='remove-card') return save(data=>{
      const card=data.wishes.find(item=>item.id===key)||data.entries.find(item=>item.id===key);
      if(!card) return;
      if(name==='remove-photo'){card.photo='';card.imageUrl='';}
      else if(card.kind==='pleasure') card.show=false;
      else data.wishes=data.wishes.filter(item=>item.id!==key);
    });
  };
  function hidePage(){
    observeCollage();
    host.hidden=true;
    document.body.classList.remove('care-page-open');
  }
  host.querySelector('[data-close]').onclick=()=>{
    if(history.state?.emmaPerso) history.back();
    else{
      if(location.hash==='#perso') history.replaceState(history.state,'',location.pathname+location.search);
      hidePage();
    }
  };
  window.addEventListener('popstate',()=>{
    if(location.hash==='#perso') open('Vision board',false);
    else hidePage();
  });
  window.EmmaPersonalCare={open,planningCare,recordCare,attachDashboard(aside){
    if(aside.querySelector('.care-dashboard-card')) return;
    const card=document.createElement('section');
    card.className='refonte-preview care-dashboard-card';
    card.innerHTML='<h3>PERSO - Budget & Soins ♡</h3><p>Ma routine du jour</p><div class="care-dashboard-actions"><button class="btn bg bsm" type="button" data-care="Vision board">Vision board</button><button class="btn bg bsm" type="button" data-care="Mon budget">Mon budget</button><button class="btn bg bsm" type="button" data-care="Aujourd’hui">Aujourd’hui</button></div>';
    for(const shortcut of card.querySelectorAll('[data-care]')) shortcut.onclick=()=>open(shortcut.dataset.care);
    aside.append(card);
    if(location.hash==='#perso'&&host.hidden) open('Vision board',false);
    load().then(ok=>{if(ok&&card.isConnected) refreshDashboard();});
  }};
  auth.onAuthStateChanged(user=>{if(!user||owner&&owner!==userRef){state=null;owner=null;hidePage();main.replaceChildren();}});
})();
