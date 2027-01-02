export const TODAY=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
export const DAYS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const date=d=>new Date(d+'T12:00:00Z');
export const validDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(date(d).valueOf())&&date(d).toISOString().slice(0,10)===d;
export const offset=(d,n)=>{const x=date(d);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
export const weekday=d=>(date(d).getUTCDay()+6)%7;
export const monday=d=>offset(d,-weekday(d));
export const daydiff=(a,b)=>Math.round((date(b)-date(a))/86400000);
export const emptyState=()=>({version:2,house:{done:{},plans:{},postponed:{},vacations:{}},cycle:null,sessions:{},menus:{},logs:{},checks:{},appointments:{},reviews:{},daily:{},settings:{wake:'08:00',speed:4, incline:0},archive:[]});
export function cycleDay(cycle,day){
 if(!cycle||!validDay(day))return {status:'not-started'};
 if(day<cycle.start)return {status:'upcoming'};
 const elapsed=daydiff(cycle.start,day)-Number(cycle.pausedDays||0);
 if(cycle.pausedOn)return {status:'paused'};
 const week=Math.floor(elapsed/7)+1;
 const max=cycle.type==='initial'?12:4;
 if(week>max)return {status:'complete',week:max};
 return {status:'active',week:Math.max(1,week),phase:cycle.type==='initial'&&week<=4?1:2};
}
const phase1=['core','walk','rest','glutes','mobility','rest','walk'];
const phase2=['A','walk','rest','B','walk','rest','mobility'];
export const LABELS={core:'Tapis & abdominaux',walk:'Marche active',rest:'Récupération',glutes:'Tapis & fessiers',mobility:'Mobilité douce · facultative',A:'Fessiers & abdominaux A',B:'Fessiers & abdominaux B'};
export function plannedSession(state,day){
 const c=cycleDay(state.cycle,day);
 if(c.status!=='active')return {...c,type:'rest',label:c.status==='complete'?'Bilan du cycle':c.status==='paused'?'Programme en pause':'Programme à démarrer'};
 let schedule=c.phase===1?phase1:phase2;
 if(state.cycle.type==='endurance')schedule=phase1;
 if(state.cycle.type==='maintenance')schedule=['A','rest','walk','rest','B','rest','mobility'];
 if(state.cycle.type==='balance')schedule=['A','walk','rest','B','rest','walk','mobility'];
 const type=schedule[weekday(day)];return {...c,type,label:LABELS[type],minutes:type==='rest'?0:type==='mobility'?10:c.week<=2&&type==='walk'?20:30,optional:type==='mobility'};
}
export const EXERCISES={
 bridge:{name:'Pont fessier',image:'pont_fessier_01.png',image2:'pont_fessier_02.png',reps:'12 répétitions',tip:'Pieds au sol, bassin stable. Expire en montant sans creuser le dos.',easier:'Fais une amplitude plus petite.'},
 donkey:{name:'Donkey kicks',image:'donkey_kick_01.png',image2:'donkey_kick_02.png',reps:'10 par côté',tip:'Garde le bassin fixe, le dos neutre. Monte lentement.',easier:'Reste dans une amplitude confortable.'},
 dead:{name:'Dead bug',image:'dead_bug_01.webp',image2:'dead_bug_02.webp',reps:'8 par côté',tip:'Allonge bras et jambe opposés. Garde le dos stable et respire.',easier:'Bouge un seul membre à la fois.'},
 plank:{name:'Gainage sur les genoux',image:'planche_genoux.webp',reps:'20 secondes',tip:'Aligne épaules, bassin et genoux. Respire normalement.',easier:'Réduis la durée ou prends appui sur un mur.'},
 hip:{name:'Pont fessier avec pause',image:'pont_fessier_01.png',image2:'pont_fessier_02.png',reps:'12 répétitions',tip:'Marque une courte pause en haut, sans cambrer le dos.',easier:'Pont fessier classique.'},
 fire:{name:'Fire hydrant',image:'fire_hydrant_01.png',image2:'fire_hydrant_02.png',reps:'10 par côté',tip:'Garde les hanches stables en ouvrant le genou sur le côté.',easier:'Réduis l’amplitude.'},
 reverse:{name:'Reverse crunch',image:'reverse_crunch_01.png',image2:'reverse_crunch_02.png',reps:'10 répétitions',tip:'Mouvement lent du bassin, sans élan ni traction sur le cou.',easier:'Dead bug adapté.'},
 bird:{name:'Bird dog',image:'bird_dog_posture_01.png',image2:'bird_dog_posture_02.png',reps:'8 par côté',tip:'Allonge bras et jambe opposés sans basculer le bassin.',easier:'Bouge uniquement la jambe ou le bras.'}
};
const warm=(n=3)=>({kind:'timer',name:'Échauffement',seconds:n*60,tip:'Marche douce ou mobilisation confortable.'});
const cool=(n=3)=>({kind:'timer',name:'Retour au calme',seconds:n*60,tip:'Ralentis progressivement et respire.'});
const walking=(mins)=>{const edge=mins>=20?5:mins>=10?3:1;return [warm(edge),{kind:'treadmill',name:'Marche active',seconds:(mins-2*edge)*60,tip:'Garde une allure qui permet une conversation. Ralentis si nécessaire.'},cool(edge)];};
export function makeWorkout(type,minutes=30,energy='normal'){
 minutes=Math.min(30,Math.max(5,Math.round(Number(minutes)||30)));
 if(energy==='pain'||type==='rest')return [];
 if(['fatigue','sore'].includes(energy))type='mobility';
 if(type==='mobility'){
  minutes=Math.min(10,minutes);return [warm(2),{kind:'timer',name:'Mobilité & posture',seconds:(minutes-4)*60,tip:'Bouge doucement dans une amplitude sans douleur, ou repose-toi.'},cool(2)];
 }
 if(type==='walk'||minutes<=10)return walking(minutes);
 const ids=type==='A'?['bridge','donkey','dead','plank']:type==='B'?['hip','fire','reverse','bird']:type==='core'?['dead','plank']:['bridge','donkey'];
 const steps=type==='core'||type==='glutes'?walking(Math.min(15,minutes-6)): [warm(4)];
 const remain=minutes*60-steps.reduce((n,x)=>n+x.seconds,0)-180;
 const nsets=remain>=ids.length*2*80?2:1, chosen=ids.slice(0,Math.max(1,Math.floor(remain/(nsets*75))));
 for(let set=1;set<=nsets;set++)for(const id of chosen){
  steps.push({kind:'reps',id,name:EXERCISES[id].name,seconds:60,set,sets:nsets,...EXERCISES[id]});
  steps.push({kind:'timer',name:'Récupération',seconds:20,tip:'Repose-toi, bois si tu en as envie.'});
 }
 steps.push(cool(3));return steps;
}
export const FOOD=[
 {id:'wrap',name:'Wrap poulet, œufs et mayonnaise',minutes:15,ingredients:[['Tortillas',2,'pièce'],['Poulet',200,'g'],['Œufs',2,'pièce'],['Mayonnaise',2,'c. à s.'],['Salade',1,'pièce']],steps:['Cuire le poulet à cœur et les œufs.','Garnir les tortillas avec la salade, le poulet, les œufs et la mayonnaise.']},
 {id:'rice',name:'Poulet au fond de veau et riz',minutes:25,ingredients:[['Poulet',300,'g'],['Riz',160,'g'],['Fond de veau',1,'c. à s.'],['Carottes',2,'pièce']],steps:['Cuire le riz selon le paquet.','Faire dorer le poulet au Cookeo, ajouter les carottes et le fond de veau dilué selon les indications du produit, cuire jusqu’à cuisson complète.']},
 {id:'pasta',name:'Pâtes crémeuses au poulet et courgettes',minutes:25,ingredients:[['Pâtes',200,'g'],['Poulet',250,'g'],['Courgettes',2,'pièce'],['Crème',150,'ml']],steps:['Cuire les pâtes.','Faire revenir le poulet jusqu’à cuisson complète, ajouter les courgettes puis la crème et mélanger aux pâtes.']},
 {id:'omelette',name:'Omelette, pommes de terre & salade',minutes:20,ingredients:[['Œufs',4,'pièce'],['Pommes de terre',400,'g'],['Salade',1,'pièce']],steps:['Cuire les pommes de terre en morceaux.','Battre les œufs, cuire l’omelette et servir avec la salade.']},
 {id:'grat',name:'Gratin de pommes de terre et poulet',minutes:30,ingredients:[['Poulet',250,'g'],['Pommes de terre',500,'g'],['Crème',150,'ml'],['Fromage râpé',80,'g']],steps:['Précuire les pommes de terre en rondelles et le poulet.','Mettre dans un plat, ajouter crème et fromage, gratiner au four jusqu’à cuisson complète.']},
 {id:'fish',name:'Poisson blanc, riz et haricots verts',minutes:25,ingredients:[['Poisson blanc',2,'pièce'],['Riz',160,'g'],['Haricots verts',300,'g']],steps:['Cuire le riz et les haricots verts.','Cuire le poisson à cœur selon son épaisseur, assaisonner à ton goût.']},
 {id:'burger',name:'Burger maison et frites',minutes:30,ingredients:[['Pains burger',2,'pièce'],['Steaks de bœuf',2,'pièce'],['Pommes de terre',500,'g'],['Fromage',2,'tranche'],['Salade',1,'pièce']],steps:['Préparer les frites à l’Airfryer en suivant les consignes de l’appareil.','Cuire les steaks à cœur et garnir les pains.']},
 {id:'quiche',name:'Quiche aux courgettes et salade',minutes:30,ingredients:[['Pâte brisée',1,'pièce'],['Courgettes',2,'pièce'],['Œufs',3,'pièce'],['Crème',150,'ml'],['Salade',1,'pièce']],steps:['Garnir la pâte de courgettes précuites.','Ajouter les œufs battus et la crème, cuire au four jusqu’à ce que la garniture soit prise.']},
 {id:'gnocchi',name:'Gnocchis crémeux aux courgettes',minutes:20,ingredients:[['Gnocchis',400,'g'],['Courgettes',2,'pièce'],['Crème',150,'ml'],['Parmesan',40,'g']],steps:['Cuire les gnocchis.','Faire revenir les courgettes, ajouter crème, parmesan et gnocchis.']}
];
export const foods=id=>FOOD.find(f=>f.id===id);
export function createMenus(state,start){
 const lunch=['wrap','rice','quiche','pasta','omelette','fish','gnocchi'],dinner=['grat','pasta','burger','fish','rice','gnocchi','omelette'];
 for(let i=0;i<7;i++){
  const day=offset(start,i),old=state.menus[day]||{};
  state.menus[day]={...old,lunch:old.lunch||{recipe:lunch[i],people:1,place:'home',locked:false},dinner:old.dinner||{recipe:dinner[i],people:2,place:'home',locked:false}};
 } return state;
}
export function groceries(state,start){
 const map=new Map();
 for(let i=0;i<7;i++)for(const slot of ['lunch','dinner']){
  const meal=state.menus[offset(start,i)]?.[slot];if(!meal||meal.place==='out'||meal.leftover||!foods(meal.recipe))continue;
  for(const [name,n,unit] of foods(meal.recipe).ingredients){const key=name+'|'+unit,old=map.get(key)||{key,name,unit,n:0};old.n+=n*(Number(meal.people)||1)/2;map.set(key,old)}
 }
 return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}
export function toMinutes(s){if(!/^\d{2}:\d{2}$/.test(s||''))return null;const [h,m]=s.split(':').map(Number);return h<=23&&m<=59?h*60+m:null;}
export const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export function morningSlot(wake,appointments,minutes){
 const start=toMinutes(wake);if(start===null||minutes<=0)return null;
 const blocked=(appointments||[]).map(x=>[toMinutes(x.start),toMinutes(x.end)]).filter(x=>x[0]!==null&&x[1]!==null&&x[1]>x[0]).sort((a,b)=>a[0]-b[0]);
 for(const duration of [...new Set([minutes,20,15,10].filter(x=>x<=minutes))]){
  let cursor=start+10;for(const [a,b] of blocked){if(cursor+duration+10<=a)break;if(cursor<b+10)cursor=b+10}
  if(cursor+duration<=12*60)return {start:clock(cursor),end:clock(cursor+duration),minutes:duration};
 }return null;
}
