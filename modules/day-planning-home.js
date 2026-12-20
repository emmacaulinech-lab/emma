import { connectPlanningSync } from './day-planning-sync.js?v=3'
import { buildMorning, buildEvening } from './day-planning.js?v=26'

const labels = {
  admin: 'Mails et formations',
  sport: 'Sport',
  preparation: 'Douche, soins et maquillage',
  outbound: 'Trajet vers le salon',
  return: 'Retour à la maison',
  dinner: 'Dîner',
  kitchen: 'Rangement de la cuisine',
  'evening-routine': 'Douche, soins et hydratation',
}

const homeRotation = [
  [
    "Cuisine",
    [
      "Plan de travail|Ranger ce qui traîne|Laver la planche à découper|Essuyer le plan",
      "Cuisson et évier|Essuyer la plaque|Vider la bonde|Nettoyer le bac et le robinet",
      "Vaisselle|Vider le lave-vaisselle|Ranger l’égouttoir"
    ],
    [
      "Meubles et murs|Essuyer les poignées et façades|Enlever les traces sur la crédence|Nettoyer les plinthes sous l’évier",
      "Appareils|Essuyer la machine à café, le Cookeo et l’Airfryer|Nettoyer la vitre du four",
      "Frigo et poubelle|Trier les restes|Essuyer une étagère du frigo|Vider et nettoyer le couvercle de la poubelle",
      "Hotte|Essuyer le dessus et la façade de la hotte|Dégraisser le dessous autour des filtres|Retirer et laver les filtres lavables de la hotte",
      "Murs et interrupteurs|Essuyer les éclaboussures autour de la plaque|Enlever les traces sur le mur près de la poubelle|Essuyer les interrupteurs"
    ]
  ],
  [
    "Salle de bain",
    [
      "Vasque|Ranger les produits|Essuyer la vasque et le robinet|Effacer les traces sur le miroir"
    ],
    [
      "Douche et baignoire|Nettoyer la paroi et le bac|Retirer les cheveux de la bonde|Brosser les joints du bas|Nettoyer la baignoire",
      "Meuble et sol|Essuyer poignées et façades|Nettoyer les traces de savon sur le mur|Laver le sol et les plinthes",
      "Murs et porte|Essuyer les traces de savon près de la vasque|Nettoyer les éclaboussures autour de la douche|Essuyer les traces de doigts sur la porte"
    ]
  ],
  [
    "Chambre",
    [
      "Lit et vêtements|Mettre le linge sale au panier|Ranger les vêtements propres|Refaire le lit",
      "Surfaces|Dégager les tables de nuit|Ranger le dessus de la coiffeuse"
    ],
    [
      "Lit et sol|Changer les draps et les taies|Aspirer sous le lit|Essuyer les plinthes",
      "Surfaces|Dépoussiérer les tables de nuit et la commode|Essuyer les traces près de l’interrupteur",
      "Murs et portes|Essuyer les traces autour de l’interrupteur|Nettoyer les marques près de la poignée|Essuyer les traces visibles derrière la tête de lit"
    ]
  ],
  [
    "Salon",
    [
      "Canapé et table|Remettre les coussins|Retirer les poils visibles sur le canapé|Débarrasser la table basse"
    ],
    [
      "Canapé et sol|Dépoiler les assises et les coussins|Aspirer sous le canapé et le long des plinthes",
      "Meubles, vitres et murs|Dépoussiérer les étagères|Essuyer les façades du meuble TV|Nettoyer les traces sur la baie vitrée et près des interrupteurs",
      "Murs|Enlever les traces derrière le canapé|Essuyer les marques près de la baie vitrée|Nettoyer les traces autour des interrupteurs"
    ]
  ],
  [
    "Toilettes",
    [
      "WC|Essuyer la lunette et la chasse|Vider la petite poubelle"
    ],
    [
      "WC et sol|Brosser la cuvette|Nettoyer le rebord et le pied du WC|Laver le sol et les plinthes|Essuyer le mur autour de la cuvette",
      "Murs et porte|Essuyer les éclaboussures derrière les WC|Essuyer les traces près de la poignée|Nettoyer l’interrupteur"
    ]
  ],
  [
    "Entrée",
    [
      "Entrée et îlot|Ranger les chaussures et les vestes|Dégager l’îlot de l’entrée"
    ],
    [
      "Porte, meuble et sol|Essuyer la poignée et l’interrupteur|Nettoyer les façades du meuble à chaussures|Secouer le tapis et aspirer dessous|Essuyer les traces sur le mur et les plinthes",
      "Murs et portes|Enlever les traces à hauteur des chaussures|Essuyer le mur près des patères|Nettoyer les traces de doigts autour de la poignée"
    ]
  ],
  [
    "Dressing",
    [
      "Rangement|Ranger les vêtements à leur place|Dégager le sol"
    ],
    [
      "Meubles et sol|Dépoussiérer une étagère|Essuyer les poignées|Aspirer et nettoyer les plinthes",
      "Murs et placards|Essuyer les marques près des portes de placard|Nettoyer l’interrupteur|Enlever les traces sur le mur près du sol"
    ]
  ],
  [
    "Chiens",
    [
      "Coin de Skyla et Madara|Rincer les gamelles|Secouer leur plaid"
    ],
    [
      "Gamelles et couchage|Laver les gamelles et leur support|Aspirer autour des couchages|Mettre le plaid à laver"
    ]
  ],
  [
    "Buanderie",
    [
      "Produits et linge|Trier les flacons vides selon le bon bac|Ranger la lessive et les pinces|Ranger le linge propre et remettre le linge sale au panier"
    ],
    [
      "Machine à laver|Retirer les résidus du joint du hublot|Rincer et essuyer le bac à lessive|Essuyer la vitre et la poignée du hublot",
      "Entretien de la machine|Essuyer le dessus et le bandeau de commande|Vérifier et nettoyer le filtre de vidange selon la notice|Lancer le programme d’entretien du tambour",
      "Rangement et étagères|Trier les flacons et cartons vides|Essuyer les coulures de lessive sur l’étagère|Regrouper les produits entamés",
      "Sol et murs|Aspirer les peluches autour de la machine|Laver le sol et essuyer les plinthes|Nettoyer les traces sur le mur près du panier"
    ]
  ]
]

// Each group lists its minimum interval, followed by the active minutes for each task.
const homeTaskTimings = [[[[1,3,3,2],[2,3,1,4],[1,5,2]],[[30,10,5,6],[14,9,10],[7,4,7,5],[30,4,8,15],[14,5,5,2]]],[[[2,3,4,3]],[[14,12,2,12,12],[14,8,5,12],[21,5,6,4]]],[[[1,2,5,3],[3,3,4]],[[7,12,10,6],[14,8,3],[30,3,4,5]]],[[[2,2,5,3]],[[14,12,10],[14,8,8,12],[30,7,5,4]]],[[[2,3,3]],[[7,5,5,10,5],[21,5,3,2]]],[[[3,4,3]],[[14,3,8,6,8],[30,5,5,4]]],[[[3,5,3]],[[21,6,3,10],[30,5,2,6]]],[[[1,2,3]],[[7,6,10,4]]],[[[4,3,4,5]],[[14,5,6,3],[30,4,10,4],[14,4,5,5],[14,7,10,5]]]]


const hangLaundryId = 'linge-etendre'
const laundryCycle = ['Lancer une machine', 'Étendre le linge', 'Plier le linge', 'Ranger le linge']
const washCycleMinutes = 90

const appleReminderShortcut = 'EMMA – Ajouter un rappel'

function appleReminderURL(title, day, start) {
  const scheduled = new Date(day + 'T00:00:00')
  scheduled.setMinutes(start)
  const payload = title.replace(/[\r\n]+/g, ' ') + '\n' + scheduled.toISOString()
  return 'shortcuts://run-shortcut?name=' + encodeURIComponent(appleReminderShortcut) +
    '&input=text&text=' + encodeURIComponent(payload)
}

function addAppleReminder(root, title, day, start) {
  const link = add(root, 'a', 'Mettre en rappel Apple')
  link.className = 'btn bg bsm'
  link.href = appleReminderURL(title, day, start)
  return link
}

function bookingTaskId(task) {
  const id=task.catalogId||task.id
  return id === 'linge' && task.title === laundryCycle[1] ? hangLaundryId : id
}

function minutes(value) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return null
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function clock(value) {
  const time = ((value % 1440) + 1440) % 1440
  const hours = String(Math.floor(time / 60)).padStart(2, '0')
  const minutes = String(time % 60).padStart(2, '0')
  return hours + ':' + minutes + (value >= 1440 ? ' (+1 j)' : value < 0 ? ' (veille)' : '')
}

const roomColors = {
  Cuisine: '#D98B6C',
  Chambre: '#A78BC3',
  Salon: '#C97C91',
  Entrée: '#C5A46D',
  Linge: '#7FA58C',
  'Salle de bain': '#A78BC3',
  Perso: '#668FB5',
}

const cardRoomColors = {
  Cuisine: '#cf815d', 'Salle de bain': '#68a592', Chambre: '#a581bf',
  Salon: '#7998cc', Toilettes: '#cc84a4', Entrée: '#c5a251',
  Dressing: '#a586c6', Chiens: '#789a66', Buanderie: '#6897ac', Linge: '#6897ac', Perso: '#668fb5',
}

const blockColors = {
  morning: '#8D78B8',
  admin: '#668FB5',
  sport: '#65A37A',
  preparation: '#C69A72',
  outbound: '#7895A5',
  return: '#7895A5',
  dinner: '#C4A24E',
  kitchen: roomColors.Cuisine,
  'evening-routine': '#C69A72',
}

function tint(node, block) {
  const color = block.color || roomColors[block.room] || blockColors[block.type] || '#993556'
  node.classList.add('day-workspace-block')
  node.style.setProperty('--day-block-color', color)
}

export function readDayAppointments(planning) {
  const clients = []
  const clientSlots = new Map()
  const personal = []
  for (const block of planning) {
    const start = minutes(block.heureDebut)
    const end = minutes(block.heureFin)
    if (start == null || end == null || end <= start) continue
    const appointment = { appointmentIds: block.id == null ? [] : [block.id], start, end, arrivalHome: minutes(block.arriveeMaison), title: block.customNom || block.nom || 'Rendez-vous' }
    const customColor = block.couleur || block.couleurOverride
    const color = /^#[0-9a-f]{6}$/i.test(customColor || '') ? customColor : null
    if (block.source === 'planity' || block.typeElement === 'planity') {
      const clientName = appointment.title.split(' — ')[0].trim()
      const normalized = clientName.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ')
      const slot = JSON.stringify([normalized, start, end])
      const existing = clientSlots.get(slot)
      if (existing) {
        existing.push(...appointment.appointmentIds)
        continue
      }
      clientSlots.set(slot, appointment.appointmentIds)
      clients.push({ ...appointment, clientName, color: color || '#E87A9A' })
    }
    else if (block.rendezVous || ['rdv', 'rendezVous', 'evenement'].includes(block.categorie) ||
      (block.iconOverride === '📌' && block.aClasser)) personal.push({ ...appointment, color: color || '#993556' })
  }
  clients.sort((a, b) => a.start - b.start)
  return { clients, personal }
}

function add(parent, tag, value) {
  const node = document.createElement(tag)
  node.textContent = value
  parent.append(node)
  return node
}

import { due, firstSlot, homeTasks } from './day-planning-quiz.js?v=30'
import { buildCalendar } from './day-planning-calendar.js?v=29'
import { calendarGroups, calendarRoomGroup } from './calendar-groups.mjs'

function dateOffset(date, days) {
  const value = new Date(date + 'T12:00:00')
  value.setDate(value.getDate() + days)
  return value.toLocaleDateString('sv-SE')
}

function button(root, label, action) {
  const node = add(root, 'button', label)
  node.type = 'button'
  node.className = 'btn bg bsm'
  node.onclick = action
  return node
}

function input(root, label, type, value = '') {
  const field = add(root, 'label', label + ' ')
  const node = document.createElement('input')
  node.type = type
  node.value = value
  field.append(node)
  return node
}

function interval(block) {
  return clock(block.start) + '–' + clock(block.end)
}

function alreadyDone(journal, pattern) {
  return (journal?.zones || []).flatMap(zone => zone.actions || [])
    .flatMap(action => action.sousTaches || [])
    .filter(task => pattern.test(task.nom || ''))
    .map(task => task.dernierFait || task.derniereFois || task.derniereRealisation || task.derniereExecution || task.lastDone)
    .filter(value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value))
    .sort().at(-1)?.slice(0, 10)
}

export function readPlanningHistory(uid) {
  let state
  try {
    state = JSON.parse(localStorage.getItem('emma:planning-v1:' + uid)) || {}
  } catch {
    return []
  }
  const bookings = (state.bookings || []).filter(item => item.done).map(item => ({
    date: item.completedAt?.slice(0, 10) || item.date,
    time: item.completedAt?.slice(11, 16) || '',
    title: item.title,
    color: roomColors[item.room],
  }))
  const routines = Object.entries(state.days || {}).flatMap(([date, settings]) =>
    Object.entries(settings.checks || {}).filter(([, checked]) => checked).map(([title]) => ({
      date, title, time: settings.checkTimes?.[title] || '',
    })))
  return [...bookings, ...routines].sort((a, b) =>
    b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
}

export function choosePlanningPrompt(minute, blocks, hasMeal) {
  const dinnerEnd = blocks.find(block => block.type === 'dinner')?.end ?? 20 * 60 + 30
  if (minute >= Math.max(21 * 60, dinnerEnd + 30) && !hasMeal('diner')) {
    return { type: 'diner', title: 'Tu veux noter ton dîner ?' }
  }
  if (minute >= 12 * 60 && minute < 19 * 60 && !hasMeal('dejeuner')) {
    return { type: 'dejeuner', title: 'Tu veux noter ton déjeuner ?' }
  }
  const block = blocks.find(item => item.room && item.room !== 'Perso' && !item.done &&
    item.start <= minute && minute < item.end &&
    (!item.roomTasks || item.roomTasks.some(task => !task.done && task.start <= minute && minute < task.end)))
  return block ? { block } : null
}


const homeTaskName = value => String(value||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr')
const sameDailyTask=(row,task)=>row.catalogId===task.id||row.id===task.id||
  (row.room===task.room&&homeTaskName(row.title)===homeTaskName(task.title)&&(!row.area||row.area===task.area))
const dateOnly=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}/.test(value)?value.slice(0,10):''
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000)

export function dailyHomeSuggestions(catalog,bookings,completed,journal,day,off){
  const legacy=(journal?.zones||[]).flatMap(zone=>(zone.actions||[]).flatMap(action=>action.sousTaches||[]))
  const result=[]
  for(const task of catalog){
    if(!off&&task.mode==='deep') continue
    if(!Number.isFinite(Number(task.duration))||Number(task.duration)<=0) continue
    const history=bookings.filter(row=>sameDailyTask(row,task))
    if(history.some(row=>row.date===day||row.done&&dateOnly(row.completedAt)===day)) continue
    const last=[dateOnly(completed?.[task.id]),...history.filter(row=>row.done).map(row=>dateOnly(row.completedAt)||row.date),
      ...legacy.filter(row=>homeTaskName(row.nom)===homeTaskName(task.title)).map(row=>dateOnly(row.dernierFait||row.derniereFois||row.derniereRealisation||row.derniereExecution||row.lastDone))]
      .filter(value=>value&&value<=day).sort().at(-1)
    if(last===day) continue
    const missed=history.some(row=>!row.done&&row.date<day&&row.date>(last||''))
    const frequency=Math.max(1,Number(task.interval)|| (task.mode==='deep'?7:1))
    const elapsed=last?daysBetween(last,day):frequency
    if(!missed&&elapsed<frequency) continue
    const overdue=elapsed-frequency
    const score=(missed?1000:0)+Math.min(100,elapsed/frequency)*10+1/frequency+(task.mode==='light'?0.1:0)
    result.push({...task,duration:Number(task.duration),score,priority:missed||overdue>0||frequency===1?'Prioritaire':'À faire'})
  }
  return result.sort((a,b)=>b.score-a.score||a.room.localeCompare(b.room,'fr')||a.title.localeCompare(b.title,'fr'))
}

// Conserver une suggestion de chaque tâche retirée, y compris les ajouts manuels.
export function resetDailyPlanning(bookings,previous,day){
  const removed=bookings.filter(item=>item.date===day&&!item.done&&!item.extraHome&&!item.appointmentIds?.length&&!item.rendezVous)
  const removedSet=new Set(removed)
  const drafts=[...(previous||[])]
  for(const item of removed){
    const duration=Number(item.duration)||Number(item.end)-Number(item.start)
    if(!item.title||!Number.isFinite(duration)||duration<=0)continue
    const task={id:item.catalogId||item.id,room:item.room||'Perso',area:item.area||'À replanifier',title:item.title,duration,
      priority:'Prioritaire',...(item.careKey?{careKey:item.careKey}:{}),...(item.sport?{sport:item.sport}:{})}
    if(!drafts.some(row=>sameDailyTask(row,task)))drafts.push(task)
  }
  return {bookings:bookings.filter(item=>!removedSet.has(item)),drafts,count:removed.length}
}

export function planDailyHomeBlocks(tasks,bounds,day){
  const rooms=new Map()
  const occupied=bounds.occupied.filter(row=>Number.isFinite(row.start)&&Number.isFinite(row.end)).slice()
  const records=[],unplaced=[]
  const record=(task,start)=>({
    id:'quotidien-'+day+'-'+task.id,catalogId:task.id,date:day,room:task.room,area:task.area,title:task.title,
    duration:task.duration,start,end:start+task.duration,homeRotation:task.room!=='Perso',extraBlock:true,done:false,
    ...(task.careKey?{careKey:task.careKey}:{}),...(task.sport?{sport:task.sport}:{}),
  })
  // Réserver d'abord les horaires des routines choisies, puis les autres tâches.
  for(const task of tasks.filter(task=>Number.isFinite(task.preferredStart))){
    const start=task.preferredStart,end=start+task.duration
    const exact=start>=bounds.start&&end<=(task.lateRoutine?bounds.lateEnd??bounds.end:bounds.end)&&!occupied.some(block=>start<block.end&&end>block.start)
    const slot=exact?{start,end}:firstSlot(occupied,bounds.start,bounds.end,task.duration)
    if(!slot){unplaced.push(task.title);continue}
    occupied.push(slot)
    records.push(record(task,slot.start))
  }
  for(const task of tasks.filter(task=>!Number.isFinite(task.preferredStart))){
    if(!rooms.has(task.room)) rooms.set(task.room,[])
    rooms.get(task.room).push(task)
  }
  for(const [room,group] of rooms){
    const duration=group.reduce((sum,task)=>sum+task.duration,0)
    const slot=firstSlot(occupied,bounds.start,bounds.end,duration)
    if(!slot){unplaced.push(room);continue}
    occupied.push(slot)
    let cursor=slot.start
    for(const task of group){
      records.push(record(task,cursor))
      cursor+=task.duration
    }
  }
  return {records,unplaced,rooms}
}

// Les identifiants d'origine restent stables, même après un changement de pièce ou de catégorie.
export function allHomeCatalogTasks(rotation,timings,data={}){
  data ||= {}
  const entries=rotation.flatMap(([room,...groups],roomIndex)=>groups.flatMap((areas,type)=>areas.flatMap((group,index)=>{
    const [area,...titles]=group.split('|')
    const [interval,...durations]=timings[roomIndex][type][index]
    return titles.map((title,i)=>{
      const mode=type?'deep':'light'
      const id=JSON.stringify([room,mode,area,title])
      return {id,room,mode,area,title,duration:durations[i],interval,...data.edited?.[id],id}
    })
  })))
  entries.push(...Object.values(data.added||{}))
  return entries.filter(task=>!data.removed?.[task.id])
}
export function writeHomeCatalogTask(data,task,isNew=false){
  if(isNew||data.added?.[task.id])(data.added||={})[task.id]=task
  else (data.edited||={})[task.id]=task
}
function catalogAreaNames(data,room,tasks){
  return [...new Set([...tasks.filter(task=>task.room===room).map(task=>task.area),...(data.categories?.[room]||[])])]
}
function catalogFrequency(interval){
  const n=Number(interval)
  if(!n)return 'En rotation'
  if(n===1)return 'Tous les jours'
  if(n===7)return 'Chaque semaine'
  if(n===14)return 'Toutes les 2 semaines'
  if(n===30)return 'Tous les 30 jours'
  return 'Tous les '+n+' jours'
}

export function mountPlanningWorkspace(container, bridge) {
  const key = 'emma:planning-v1:' + bridge.uid
  let state
  try {
    state = JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    state = {}
  }
  let today = new Date().toLocaleDateString('sv-SE')
  let date = today
  let controlsOpen = false
  let rotationReady = !bridge.exchangePlanning
  let viewMode = 'day'
  let hourlyView = false
  let freeTimeOpen = false
  const openRoomGroups = new Set()
  const promptKey = key + ':prompt-until'
  let promptUntil = 0
  let activePrompt
  let dailyPromptLoading=false
  const acceptedBlocks = new Set()
  let catalogOpen = false
  let extraHomeOpen = false
  const catalogRooms = new Set()
  const openRoutines = new Set()
  let saving = false
  let error = ''
  let laundryNotice = ''
  let calendarStatus = ''
  let publishedCalendar = ''
  let calendarPublication = null
  let publishing = false
  state.days ||= {}
  state.bookings ||= []
  state.pending ||= {}
  state.completed ||= {}
  state.laundry ||= 0

  function cache() {
    try {
      localStorage.setItem(key, JSON.stringify(state))
      error = ''
    } catch {
      error = 'Le stockage de l’appareil est indisponible. Les changements restent visibles dans cet écran.'
    }
  }

  const sync = bridge.exchangePlanning ? connectPlanningSync(state, {
    exchange: bridge.exchangePlanning,
    isCurrent: bridge.isCurrent,
    cache,
    receive() { render() },
    status(message) {
      if (!bridge.isCurrent()) return
      const node = container.querySelector('.planning-sync-status')
      if (node) node.textContent = message
      syncMessage = message
      if (!rotationReady) { rotationReady = true; queueMicrotask(()=>{ render(); maybePrompt() }) }
    },
  }) : null
  let syncMessage = ''

  function save() {
    if (sync) sync.save()
    else cache()
  }

  function dayState(day) {
    return state.days[day] ||= {}
  }

  function getDay(day) {
    const { clients, personal } = readDayAppointments(bridge.planning(day))
    const settings = dayState(day)
    const first = clients[0]?.start ?? settings.workStart
    const last = clients.length ? Math.max(...clients.map(client => client.end)) : settings.workEnd
    const morning = buildMorning({ firstAppointmentStart: first, actualWake: settings.actualWake })
    return { clients, personal, first, last, morning, settings }
  }

  function getSchedule(day) {
    const data = getDay(day)
    const evening = buildEvening({
      lastAppointmentEnd: data.last,
      nextWake: getDay(dateOffset(day, 1)).morning.wake,
      personalAppointments: data.personal,
      dinnerChoice: data.settings.dinnerChoice,
    })
    const robots = [
      { start: 1305, end: 1307, title: 'Roborock · Cuisine', type: 'robot', color: roomColors.Cuisine },
      { start: 1307, end: 1309, title: 'Roborock · Salon', type: 'robot', color: roomColors.Salon },
    ]
    const manualDay=day>=today
    const morningBlocks=manualDay?data.morning.blocks.filter(block=>block.type==='outbound'):data.morning.blocks
    const eveningBlocks=manualDay?evening.blocks.filter(block=>['return','dinner'].includes(block.type)):evening.blocks
    const blockers = [...morningBlocks, ...data.clients, ...data.personal, ...eveningBlocks]
    const overlaps = item => blockers.some(block => item.start < block.end && item.end > block.start)
    const allBookings = state.bookings.filter(item => item.date === day && !item.extraHome && !(manualDay&&legacyAutoBooking(item)))
    const displaced = allBookings.filter(item => !item.done && overlaps(item))
    const bookings = allBookings.filter(item => !displaced.includes(item))
    return { ...data, evening, robots:manualDay?[]:robots, bookings, displaced, manualDay, morningBlocks, eveningBlocks }
  }

  function legacyAutoBooking(item){
    return item.homeRotation&&!item.done&&!item.extraBlock&&!item.reportedFrom&&String(item.id).startsWith('maison-')
  }
  function removeLegacyAutoBookings(){
    if(!rotationReady)return
    const kept=state.bookings.filter(item=>item.date<today||!legacyAutoBooking(item))
    if(kept.length!==state.bookings.length){state.bookings=kept;save()}
  }

  function notYetDone(item) {
    const now = new Date()
    return item.date > today || (item.date === today && item.end > now.getHours() * 60 + now.getMinutes())
  }

  function available(day, schedule) {
    const { morning, evening, personal, bookings, robots, first, manualDay, morningBlocks, eveningBlocks } = schedule
    const end = Math.min(evening.bedtime - 30, 1440)
    const occupied = [...morningBlocks, ...eveningBlocks, ...personal, ...bookings, ...robots]
    if(manualDay)occupied.push({start:750,end:770})
    if (first != null) {
      const back = evening.blocks.find(block => block.type === 'return')
      occupied.push({ start: morning.departure, end: back?.end ?? Math.max(first, 19 * 60 + 30) })
    }
    const now = new Date()
    const earliest=manualDay?Math.max(0,morning.blocks[0].start):morning.blocks[2].end
    const start = day === today ? Math.max(earliest, now.getHours() * 60 + now.getMinutes()) : earliest
    return { date: day, start, end, lateEnd:evening.bedtime, occupied, works: first != null }
  }

  function adminSchedule() {
    const items = []
    const addTask = (id, title, earliest, deadline, duration, firstStart = 0) => {
      if (state.completed[id]) return
      for (let day = earliest < today ? today : earliest; day <= deadline; day = dateOffset(day, 1)) {
        const bounds = available(day, getSchedule(day))
        const occupied = [...bounds.occupied, ...items.filter(item => item.date === day && Number.isFinite(item.end))]
        const slot = firstSlot(occupied, Math.max(getDay(day).morning.blocks[2].end, day === earliest ? firstStart : 0), bounds.end, duration)
        if (!slot) continue
        items.push({id, title, date:day, ...slot, room:'Admin'})
        return
      }
      // Keep the deadline visible even if there is no slot before it.
      if (deadline >= today) items.push({id, title, date:deadline, room:'Admin', urgent:true})
    }
    for (let offset = 0; offset < 32; offset++) {
      const day = dateOffset(today, offset)
      if (day.endsWith('-15')) addTask('redevances-' + day, 'Factures de redevance', day, day, 30)
      const deadline = dateOffset(day, -2)
      if (deadline >= today) {
        for (const formation of bridge.trainingStarts?.(day) || []) {
          addTask('kit-' + day + '-' + formation.title, 'Préparer ' + (formation.count === 1 ? 'le kit' : 'les kits') +
            ' · ' + formation.title, dateOffset(deadline, -7), deadline, 20)
        }
      }
    }
    for (const [day, settings] of Object.entries(state.days)) {
      if (!settings.videos) continue
      for (const client of getDay(day).clients) {
        const id = videoId(day, client)
        if (!settings.videos[id]) continue
        if (day >= today && !state.completed[id]) {
          items.push({id, title:'Filmer la pose · ' + client.clientName, date:day, start:client.start, filming:true})
        }
        addTask(id + '-montage', 'Monter et publier · ' + client.clientName, day,
          dateOffset(day < today ? today : day, 7), 30, client.end)
      }
    }
    return items
  }

  function videoId(day, client) {
    return 'video-' + day + '-' + client.start + '-' + client.clientName
  }

  function renderAdmin(root, day, items) {
    const tasks = items.filter(item => item.date === day && !item.filming)
    if (!tasks.length) return
    const panel = add(root, 'details', '')
    tint(panel, { color:'#668FB5' })
    add(panel, 'summary', 'Admin · ' + tasks.length + ' tâche' + (tasks.length === 1 ? '' : 's'))
    for (const task of tasks) {
      const row = add(panel, 'div', '')
      add(row, 'p', (task.urgent ? 'À placer aujourd’hui · ' : interval(task) + ' · ') + task.title)
      button(row, 'Fait', () => { state.completed[task.id] = today; save(); render() })
    }
  }

  function taskFor(id) {
    if (id === hangLaundryId || (id === 'linge' && state.laundry % 4 === 1)) {
      return {
        id: hangLaundryId, room: 'Linge', title: laundryCycle[1], duration: 10,
        notBefore: typeof state.pending[hangLaundryId] === 'string' ? state.pending[hangLaundryId] : '',
      }
    }
    const task = homeTasks.find(task => task.id === id)
    if (id === 'linge') return { ...task, title: laundryCycle[state.laundry % 4] }
    if (id === 'vasque' && state.pending.vasque === 'traces') {
      return { ...task, title: 'Ranger et nettoyer le dessus de la vasque', duration: 10 }
    }
    return task
  }

  function lastRecurringCompletion(id) {
    const legacy = {
      draps: /chang\w*.*draps/i,
      vasque: /ranger.*vasque/i,
      douche: /nettoyer.*douche complète/i,
    }[id]
    const dates = [state.completed[id], legacy && alreadyDone(bridge.journal(), legacy)]
    for (const booking of state.bookings) {
      if (booking.done && bookingTaskId(booking) === id) dates.push(booking.completedAt || booking.date)
    }
    return dates.filter(value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value))
      .sort().at(-1)?.slice(0, 10)
  }

  function recurringSuggestions(day) {
    return homeTasks.filter(task => task.repeat && canBookOnDay(task, day))
  }

  function isBooked(id, day) {
    return state.completed[id] === day || state.bookings.some(item => bookingTaskId(item) === id && item.date === day)
  }

  function hasUpcomingBooking(id) {
    return state.bookings.some(item => bookingTaskId(item) === id && !item.done && notYetDone(item) &&
      !getSchedule(item.date).displaced.includes(item))
  }

  function missedTaskIds() {
    const known = new Set([...homeTasks.map(task => task.id), hangLaundryId])
    return new Set(state.bookings.filter(item => !item.done && known.has(bookingTaskId(item)) &&
      item.date > (state.completed[bookingTaskId(item)] || '') &&
      (!notYetDone(item) || getSchedule(item.date).displaced.includes(item))).map(bookingTaskId))
  }

  function planningCandidates(ids) {
    return [...new Map(ids.map(taskFor).filter(Boolean).map(task => [task.id, task])).values()]
  }

  function canBookOnDay(task, day) {
    return (!task.notBefore || day >= task.notBefore) && !isBooked(task.id, day) &&
      !dayState(day).skip?.includes(task.id) && (!task.repeat || due(task, lastRecurringCompletion(task.id), day))
  }

  function book(task) {
    if (!canBookOnDay(task, task.date) || hasUpcomingBooking(task.id)) { render(); return }
    state.bookings.push({ ...task, done: false })
    save()
    render()
  }

  function homeSlotBounds(day, admin = adminSchedule()) {
    const schedule = getSchedule(day)
    const bounds = available(day, schedule)
    const occupied = [...bounds.occupied, ...admin.filter(item => item.date === day && Number.isFinite(item.end))]
    const weekday = new Date(day + 'T12:00:00').getDay()
    const earliest = schedule.first == null && !schedule.settings.off && weekday !== 0 ? 1170 : bounds.start
    return { occupied, start: Math.max(bounds.start, earliest), end: bounds.end, lateEnd:bounds.lateEnd }
  }

  function homeSlot(day, duration, admin, chosenStart) {
    const bounds = homeSlotBounds(day, admin)
    if (chosenStart != null && chosenStart < bounds.start) return null
    const slot = firstSlot(bounds.occupied, chosenStart ?? bounds.start, bounds.end, duration)
    return chosenStart == null || slot?.start === chosenStart ? slot : null
  }

  function roomCatalog(room, mode) {
    const groups=new Map()
    for(const task of allHomeCatalogTasks(homeRotation,homeTaskTimings,state.homeCatalog).filter(task=>task.room===room&&task.mode===mode)){
      if(!groups.has(task.area))groups.set(task.area,[])
      groups.get(task.area).push(task)
    }
    return [...groups].map(([area,tasks])=>({area,tasks}))
  }

  function prepareHomeRotation() {
    if (!rotationReady) return
    const admin = adminSchedule()
    let changed = false
    const start = date > dateOffset(today, 13) ? date : today
    for (let i = 0; i < 14; i++) {
      const day = dateOffset(start, i)
      const settings = dayState(day)
      const schedule = getSchedule(day)
      const ordinal = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000)
      const weekday = (ordinal + 4) % 7
      const off = schedule.first == null && (settings.off || weekday === 0)
      const plan=(off?'repos-v5':'travail-v5')+'-'+(state.homeCatalog?.revision||'initial')
      if (settings.homeRotation === plan) continue
      const retained = state.bookings.filter(task=>task.date!==day||!task.homeRotation||task.done||task.reportedFrom||task.extraBlock)
      if(retained.length!==state.bookings.length){
        state.bookings=retained
        changed=true
      }
      const rotationIndex = off ? Math.floor(ordinal / 7)*3 + weekday : ordinal
      const roomCount = off ? 3 : 1
      let planned = false
      for(let index=0;index<roomCount;index++){
        const [room] = homeRotation[(rotationIndex+index)%homeRotation.length]
        const choices=roomCatalog(room,off?'deep':'light')
        if(!choices.length) continue
        const {area,tasks}=choices[Math.floor(ordinal/(off?21:7))%choices.length]
        const due=tasks.filter(task=>!state.bookings.some(row=>
          (row.catalogId===task.id||row.room===room&&row.area===area&&row.title===task.title)&&
          (row.date===day||task.interval&&row.date<day&&row.date>dateOffset(day,-task.interval))))
        let count=due.length
        let slot
        while(count&&!(slot=homeSlot(day,due.slice(0,count).reduce((sum,task)=>sum+task.duration,0),admin))) count--
        if(!slot) continue
        let cursor=slot.start
        due.slice(0,count).forEach(({id,title,duration})=>{
          state.bookings.push({id:'maison-'+day+'-'+id,catalogId:id,date:day,room,area,title,
            duration,start:cursor,end:cursor+duration,homeRotation:true,done:false})
          cursor+=duration
        })
        planned=true
      }
      if(planned){
        settings.homeRotation=plan
        changed=true
      }
    }
    if(changed) save()
  }

  function extraHomeTaskAlreadyPlanned(bookings,day,room,task) {
    const title=value=>String(value||'').trim().toLocaleLowerCase('fr')
    return bookings.some(row=>row.date===day&&(row.catalogId===task.id||
      (row.room===room&&title(row.title)===title(task.title)&&
        (!row.area||row.area===task.area))))
  }

  function renderExtraHomeBlock(parent,day) {
    const panel=add(parent,'details','')
    panel.open=true
    add(panel,'summary','Choisir les tâches du bloc Maison')
    const label=add(panel,'label','Pièce ')
    const room=add(label,'select','')
    for(const [name] of homeRotation) add(room,'option',name).value=name
    const list=add(panel,'div','')
    const status=add(panel,'p','')
    status.setAttribute('role','status')
    const slotLabel=add(panel,'label','Créneau libre ')
    const slotInput=add(slotLabel,'select','')
    let choices=[]
    const alreadyPlanned=task=>extraHomeTaskAlreadyPlanned(state.bookings,day,room.value,task)
    const selected=()=>choices.filter(row=>row.check.checked).map(row=>row.task)
    const updateDuration=()=>{
      const duration=selected().reduce((sum,task)=>sum+task.duration,0)
      const previous=slotInput.value
      slotInput.replaceChildren()
      add(slotInput,'option',duration?'Choisir un créneau':'Choisis des tâches').value=''
      if(duration){
        const {occupied,start:first,end}=homeSlotBounds(day)
        let slot=firstSlot(occupied,first,end,duration)
        // Search quarter-hour starts, including the first exact free start.
        if(slot){
          add(slotInput,'option',interval(slot)).value=String(slot.start)
          for(let start=Math.floor(slot.start/15)*15+15;start+duration<=end;start+=15){
            slot=firstSlot(occupied,start,end,duration)
            if(slot?.start===start) add(slotInput,'option',interval(slot)).value=String(slot.start)
          }
        }
      }
      if([...slotInput.options].some(option=>option.value===previous)) slotInput.value=previous
      slotInput.disabled=slotInput.options.length<2
      status.textContent=duration&&slotInput.disabled?'Aucun créneau libre pour '+duration+' min.':!choices.length?'Toutes les tâches de cette pièce sont déjà prévues ou faites ce jour-là.':duration?'Durée du bloc · '+duration+' min':'Choisis les tâches à prévoir.'
    }
    const showRoom=()=>{
      list.replaceChildren()
      const groups=new Map()
      for(const group of [...roomCatalog(room.value,'light'),...roomCatalog(room.value,'deep')]){
        const tasks=group.tasks.filter(task=>!alreadyPlanned(task))
        if(!tasks.length) continue
        if(!groups.has(group.area)) groups.set(group.area,[])
        groups.get(group.area).push(...tasks)
      }
      choices=[]
      for(const [area,tasks] of groups){
        const section=add(list,'details','')
        add(section,'summary',area)
        for(const task of tasks){
          const check=input(section,task.title+' · '+task.duration+' min','checkbox')
          check.onchange=updateDuration
          choices.push({check,task})
        }
      }
      updateDuration()
    }
    room.onchange=showRoom
    showRoom()
    button(panel,'Placer le bloc dans un créneau libre',()=>{
      const tasks=selected()
      if(!tasks.length) return
      if(tasks.some(alreadyPlanned)){
        showRoom()
        status.textContent='Le planning a changé. Les tâches déjà prévues ont été retirées de la liste.'
        return
      }
      const duration=tasks.reduce((sum,task)=>sum+task.duration,0)
      if(!slotInput.value){ status.textContent='Choisis un créneau libre.'; slotInput.focus(); return }
      const slot=homeSlot(day,duration,adminSchedule(),Number(slotInput.value))
      if(!slot){
        status.textContent='Aucun créneau libre de '+duration+' min ce jour-là. Retire quelques tâches ou choisis un autre jour.'
        return
      }
      const blockId=crypto.randomUUID()
      let cursor=slot.start
      for(const task of tasks){
        state.bookings.push({id:'extra-'+blockId+'-'+task.id,catalogId:task.id,date:day,room:room.value,
          area:task.area,title:task.title,duration:task.duration,start:cursor,end:cursor+task.duration,
          homeRotation:true,extraBlock:true,done:false})
        cursor+=task.duration
      }
      for(const [plannedDay,settings] of Object.entries(state.days)){
        if(plannedDay>day) delete settings.homeRotation
      }
      openRoomGroups.add(day+':'+slot.start+':'+room.value)
      extraHomeOpen=false
      save()
      render()
    })
  }

  function showHomeCatalog(parent){
    const open=button(parent,'Toutes les tâches Maison',openHomeCatalog)
    open.disabled=!rotationReady
  }

  function openHomeCatalog(){
    if(!rotationReady||activePrompt||dailyPromptLoading||!bridge.isCurrent?.()||document.querySelector('dialog[open], #mainModal.open'))return
    ensureChicStyle()
    if(!document.getElementById('emma-home-catalog-style')){
      const style=document.createElement('style');style.id='emma-home-catalog-style';style.textContent=".emma-catalog-dialog{box-sizing:border-box;width:min(1280px,96vw);max-width:96vw;max-height:92dvh;margin:auto;border:1px solid #d6a5b0;border-radius:22px;padding:0;background:linear-gradient(145deg,#fffafa,#faf1f3);color:#54283b;box-shadow:0 20px 70px #48283730;overflow:hidden;font:500 13px/1.35 'Nunito',sans-serif}\n.emma-catalog-dialog::backdrop{background:#49343b66;backdrop-filter:blur(3px)}\n.emma-catalog-layout{display:flex;flex-direction:column;max-height:91dvh;padding:20px;gap:12px}\n.emma-catalog-heading{position:relative;padding-right:40px}\n.emma-catalog-heading h2{margin:0;color:#b96f84;font:700 clamp(25px,3.8vw,40px)/1.1 'Cormorant Garamond',Georgia,serif}\n.emma-catalog-heading p{margin:3px 0 0;color:#6b5361;font-size:13px}\n.emma-catalog-close{position:absolute;right:0;top:0;background:transparent;border:none;color:#653c50;font:400 27px/1 sans-serif;cursor:pointer;padding:7px}\n.emma-catalog-content{display:grid;grid-template-columns:205px minmax(0,1fr) 270px;gap:12px;min-height:0;overflow:hidden}\n.emma-catalog-column{background:#ffffff80;border:1px solid #e8d5dc;border-radius:14px;min-width:0;overflow:auto;padding:12px}\n.emma-catalog-column h3{margin:0 0 10px;font:700 26px/1.1 'Cormorant Garamond',Georgia,serif;color:#682b43}\n.emma-catalog-room{display:flex;align-items:center;text-align:left;gap:9px;width:100%;border:1px solid transparent;border-radius:10px;padding:7px;margin:0 0 3px;background:transparent;color:#54283b;cursor:pointer;font:600 14px/1.25 'Nunito',sans-serif}\n.emma-catalog-room[aria-pressed=true]{border-color:color-mix(in srgb,var(--room) 65%,#fff);background:color-mix(in srgb,var(--room) 20%,#fff9f9)}\n.emma-catalog-room:hover{background:#f9edf1}\n.emma-catalog-room .chic-icon{width:39px;height:39px}\n.emma-catalog-room-label{display:grid;gap:1px;flex:1}\n.emma-catalog-room-label strong{font:700 19px/1.1 'Cormorant Garamond',Georgia,serif}\n.emma-catalog-room-label small{color:#79646c;font-size:11px}\n.emma-catalog-main-head{display:flex;align-items:center;gap:10px;margin-bottom:9px}\n.emma-catalog-main-head h3{margin:0}\n.emma-catalog-toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px}\n.emma-catalog-button{border:1px solid #dcb6c2;border-radius:9px;padding:7px 10px;background:#fff9fa;color:#8c435e;font:700 12px/1.25 'Nunito',sans-serif;cursor:pointer}\n.emma-catalog-button.primary,.emma-catalog-button[aria-pressed=true]{background:linear-gradient(135deg,#d791a0,#b9647d);color:white;border-color:#c77a8f}\n.emma-catalog-button:focus-visible,.emma-catalog-room:focus-visible,.emma-catalog-icon-btn:focus-visible{outline:2px solid #aa637e;outline-offset:2px}\n.emma-catalog-search{flex:1;min-width:130px;max-width:100%;padding:8px 10px;border:1px solid #e2cbd4;background:#fffafb;border-radius:9px;color:#54283b;font:inherit}\n.emma-catalog-group{border:1px solid #e8d8dd;border-radius:11px;margin:0 0 10px;overflow:visible}\n.emma-catalog-group-head{display:flex;align-items:center;justify-content:space-between;gap:8px;background:color-mix(in srgb,var(--room) 18%,#fff8f8);padding:7px 9px}\n.emma-catalog-group-head h4{margin:0;font:700 21px/1.2 'Cormorant Garamond',Georgia,serif;color:#682b43}\n.emma-catalog-group-head details{position:relative;margin:0}\n.emma-catalog-group-head summary{list-style:none;cursor:pointer;font-weight:800;padding:0 5px}\n.emma-catalog-group-head summary::-webkit-details-marker{display:none}\n.emma-catalog-group-menu{position:absolute;right:0;z-index:3;display:grid;gap:5px;width:176px;padding:6px;background:#fff9fa;border:1px solid #e3c9d1;border-radius:9px;box-shadow:0 7px 16px #53273a18}\n.emma-catalog-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px}\n.emma-catalog-table th,.emma-catalog-table td{text-align:left;padding:7px 6px;border-bottom:1px solid #eedfe4;vertical-align:middle;overflow-wrap:anywhere}\n.emma-catalog-table th{color:#7b626e;font-size:11px;font-weight:700}\n.emma-catalog-table th:nth-child(2){width:60px}\n.emma-catalog-table th:nth-child(3){width:117px}\n.emma-catalog-table th:last-child{width:68px}\n.emma-catalog-table tbody tr:last-child td{border-bottom:0}\n.emma-catalog-table tbody tr[data-selected]{background:#f7dce4a0}\n.emma-catalog-table td:last-child{white-space:nowrap;overflow-wrap:normal}\n.emma-catalog-frequency{display:inline-block;background:#f3e3e8;border-radius:12px;color:#744357;font-size:11px;padding:3px 6px}\n.emma-catalog-icon-btn{border:0;background:transparent;color:#86465e;cursor:pointer;font-size:17px;padding:2px 6px;border-radius:5px}\n.emma-catalog-icon-btn:hover{background:#f6dce5}\n.emma-catalog-field{display:grid;gap:5px;margin:11px 0;color:#694354;font-weight:700;font-size:12px}\n.emma-catalog-field[hidden]{display:none!important}\n.emma-catalog-field :is(input,select){box-sizing:border-box;min-width:0;width:100%;padding:9px 10px;border-radius:9px;border:1px solid #e2cbd4;background:#fffafb;color:#54283b;font:500 13px 'Nunito',sans-serif}\n.emma-catalog-editor-actions{display:flex;gap:7px;margin-top:18px;flex-wrap:wrap}\n.emma-catalog-editor-actions .primary{flex:1}\n.emma-catalog-feedback{margin:8px 0;color:#ad526c;font-size:12px}\n.emma-catalog-note{margin:0;padding-top:8px;border-top:1px solid #e9d8df;color:#806774;font-size:12px}\n@media(max-width:900px){.emma-catalog-content{grid-template-columns:155px minmax(0,1fr);overflow:auto}.emma-catalog-editor{grid-column:2}.emma-catalog-list,.emma-catalog-room-pane{max-height:48dvh}.emma-catalog-editor{max-height:none}.emma-catalog-layout{overflow:auto}}\n@media(max-width:600px){.emma-catalog-layout{padding:10px;gap:8px}.emma-catalog-content{display:flex;flex-direction:column;gap:8px;overflow:auto}.emma-catalog-room-pane{display:flex;overflow-x:auto;gap:5px;max-height:none;flex:none;padding:6px}.emma-catalog-room-pane h3{display:none}.emma-catalog-room{flex:none;width:auto;padding:4px 6px;font-size:11px}.emma-catalog-room .chic-icon{width:29px;height:29px}.emma-catalog-room-label strong{font-size:15px}.emma-catalog-room-label small{font-size:10px}.emma-catalog-list{max-height:none;overflow:visible}.emma-catalog-table th:nth-child(2){width:45px}.emma-catalog-table th:nth-child(3){width:82px}.emma-catalog-table th:last-child{width:53px}.emma-catalog-table th,.emma-catalog-table td{padding:6px 3px;font-size:11px}.emma-catalog-icon-btn{padding:2px 4px;font-size:15px}.emma-catalog-frequency{font-size:10px}.emma-catalog-editor{overflow:visible}.emma-catalog-heading p{font-size:11px}.emma-catalog-main-head .chic-icon{width:32px;height:32px}}";document.head.append(style)
    }
    const rooms=homeRotation.map(([room])=>room)
    let room=rooms[0],mode='all',search='',editing=null
    const dialog=add(document.body,'dialog','');dialog.className='emma-catalog-dialog'
    dialog.setAttribute('aria-labelledby','emma-catalog-title')
    const layout=add(dialog,'div','');layout.className='emma-catalog-layout'
    const head=add(layout,'header','');head.className='emma-catalog-heading'
    const title=add(head,'h2','Toutes les tâches Maison');title.id='emma-catalog-title'
    add(head,'p','Organise tes tâches par pièce, catégorie et fréquence.')
    const close=button(head,'×',()=>closePlanningPrompt());close.className='emma-catalog-close';close.setAttribute('aria-label','Fermer')
    const content=add(layout,'div','');content.className='emma-catalog-content'
    const nav=add(content,'nav','');nav.className='emma-catalog-column emma-catalog-room-pane';nav.setAttribute('aria-label','Pièces')
    const main=add(content,'section','');main.className='emma-catalog-column emma-catalog-list'
    const editor=add(content,'section','');editor.className='emma-catalog-column emma-catalog-editor'
    const note=add(layout,'p','Les modifications s’appliquent aux prochaines suggestions. Les tâches déjà planifiées et réalisées sont conservées.');note.className='emma-catalog-note'
    const snapshot=()=>allHomeCatalogTasks(homeRotation,homeTaskTimings,state.homeCatalog)
    const areasFor=where=>catalogAreaNames(state.homeCatalog||{},where,snapshot())
    const update=change=>{
      if(!bridge.isCurrent?.())return false
      state.homeCatalog||={}
      change(state.homeCatalog)
      state.homeCatalog.revision=crypto.randomUUID()
      save();render();return true
    }
    const action=(parent,text,fn,primary=false)=>{
      const node=button(parent,text,fn);node.className='emma-catalog-button'+(primary?' primary':'');return node
    }
    const pickRoom=where=>{room=where;mode='all';search='';editing=null;draw()}
    const selectEdit=item=>{editing=item;drawList();drawEditor();if(innerWidth<=900)editor.scrollIntoView({block:'nearest',behavior:'smooth'})}
    const newTask=area=>selectEdit({kind:'task',task:{room,area:area||areasFor(room)[0]||'',title:'',duration:5,interval:1,mode:mode==='deep'?'deep':'light'}})
    const newCategory=()=>selectEdit({kind:'category',room,area:''})
    const clearEdit=()=>{editing=null;drawList();drawEditor()}
    function drawNav(){
      nav.replaceChildren();add(nav,'h3','Pièces')
      const tasks=snapshot()
      for(const where of rooms){
        const row=button(nav,'',()=>pickRoom(where));row.className='emma-catalog-room';row.setAttribute('aria-pressed',String(where===room));row.style.setProperty('--room',cardRoomColors[where]||'#b58c9f')
        chicIcon(row,{room:where,title:where})
        const label=add(row,'span','');label.className='emma-catalog-room-label';add(label,'strong',where)
        const n=tasks.filter(task=>task.room===where).length;add(label,'small',n+' tâche'+(n===1?'':'s'))
      }
    }
    let list
    function drawMain(){
      main.replaceChildren();main.style.setProperty('--room',cardRoomColors[room]||'#b58c9f')
      const heading=add(main,'div','');heading.className='emma-catalog-main-head';chicIcon(heading,{room,title:room});add(heading,'h3',room)
      const filters=add(main,'div','');filters.className='emma-catalog-toolbar'
      for(const [key,label] of [['all','Toutes'],['light','Rangement léger'],['deep','Nettoyage de fond']]){
        const chip=action(filters,label,()=>{mode=key;drawMain()});chip.setAttribute('aria-pressed',String(key===mode))
      }
      const tools=add(main,'div','');tools.className='emma-catalog-toolbar'
      const input=add(tools,'input','');input.type='search';input.className='emma-catalog-search';input.placeholder='Rechercher une tâche';input.setAttribute('aria-label','Rechercher une tâche');input.value=search
      input.oninput=()=>{search=input.value;drawList()}
      action(tools,'+ Ajouter une tâche',()=>newTask(),true)
      action(tools,'+ Ajouter une catégorie',newCategory)
      list=add(main,'div','');drawList()
    }
    function deleteTasks(tasks,label,category){
      if(!confirm('Supprimer '+label+' de la bibliothèque ? Les tâches déjà planifiées et réalisées seront conservées.'))return
      if(!update(data=>{
        for(const task of tasks)(data.removed||={})[task.id]=true
        if(category){
          data.categories||={}
          data.categories[category.room]=(data.categories[category.room]||[]).filter(area=>area!==category.area)
        }
      }))return
      editing=null;draw()
    }
    function drawList(){
      if(!list)return
      list.replaceChildren()
      const tasks=snapshot().filter(task=>task.room===room)
      const term=homeTaskName(search)
      const groups=areasFor(room)
      let visible=0
      for(const area of groups){
        const all=tasks.filter(task=>task.area===area)
        const matches=all.filter(task=>(mode==='all'||task.mode===mode)&&(!term||homeTaskName(task.title+' '+task.area).includes(term)))
        if(!matches.length&&(term||mode!=='all'))continue
        const group=add(list,'section','');group.className='emma-catalog-group';visible++
        const top=add(group,'header','');top.className='emma-catalog-group-head'
        add(top,'h4',area)
        const menu=add(top,'details','');const summary=add(menu,'summary','⋯');summary.setAttribute('aria-label','Options de '+area)
        const options=add(menu,'div','');options.className='emma-catalog-group-menu'
        action(options,'Ajouter une tâche',()=>newTask(area))
        action(options,'Modifier la catégorie',()=>selectEdit({kind:'category',room,area}))
        action(options,'Supprimer la catégorie',()=>deleteTasks(all,'« '+area+' » et ses '+all.length+' tâche(s)',{room,area}))
        if(!matches.length){const empty=add(group,'p','Aucune tâche dans cette catégorie.');empty.style.padding='0 9px';continue}
        const table=add(group,'table','');table.className='emma-catalog-table'
        const header=add(add(table,'thead',''),'tr','')
        for(const heading of ['Tâche','Durée','Fréquence','Actions'])add(header,'th',heading)
        const body=add(table,'tbody','')
        for(const task of matches){
          const row=add(body,'tr','')
          if(editing?.kind==='task'&&editing.task.id===task.id)row.dataset.selected=''
          const name=add(row,'td',task.title)
          name.title=task.mode==='deep'?'Nettoyage de fond':'Rangement léger'
          add(row,'td',task.duration+' min')
          const freq=add(row,'td','');add(freq,'span',catalogFrequency(task.interval)).className='emma-catalog-frequency'
          const actions=add(row,'td','')
          const edit=button(actions,'✎',()=>selectEdit({kind:'task',task}));edit.className='emma-catalog-icon-btn';edit.setAttribute('aria-label','Modifier '+task.title);edit.title='Modifier'
          const del=button(actions,'🗑︎',()=>deleteTasks([task],'« '+task.title+' »'));del.className='emma-catalog-icon-btn';del.setAttribute('aria-label','Supprimer '+task.title);del.title='Supprimer'
        }
      }
      if(!visible)add(list,'p',term?'Aucune tâche trouvée.':'Aucune tâche dans cette vue.')
    }
    function field(parent,label,type,value,choices){
      const wrap=add(parent,'label','');wrap.className='emma-catalog-field';add(wrap,'span',label)
      const node=add(wrap,choices?'select':'input','')
      if(choices)for(const [id,text] of choices)add(node,'option',text).value=id
      else node.type=type
      node.value=String(value??'')
      return node
    }
    function drawEditor(){
      editor.replaceChildren()
      if(!editing){add(editor,'h3','Gérer la bibliothèque');add(editor,'p','Sélectionne une tâche pour la modifier, ou ajoute une tâche ou une catégorie.');return}
      const item=editing
      const isCategory=item.kind==='category'
      const existing=isCategory?Boolean(item.area):Boolean(item.task.id)
      add(editor,'h3',existing?(isCategory?'Modifier la catégorie':'Modifier la tâche'):(isCategory?'Ajouter une catégorie':'Ajouter une tâche'))
      const form=add(editor,'form','')
      const name=field(form,isCategory?'Nom de la catégorie':'Nom de la tâche','text',isCategory?item.area:item.task.title)
      name.required=true;name.maxLength=140
      const where=field(form,'Pièce','',isCategory?item.room:item.task.room,rooms.map(name=>[name,name]))
      let category,duration,frequency,customFrequency,type
      const fillCategories=(preferred)=>{
        category.replaceChildren()
        const areas=areasFor(where.value)
        if(preferred&&!areas.includes(preferred))areas.push(preferred)
        for(const area of areas)add(category,'option',area).value=area
        add(category,'option','＋ Nouvelle catégorie…').value='__new__'
        category.value=preferred&&areas.includes(preferred)?preferred:areas[0]||'__new__'
      }
      let custom
      if(!isCategory){
        category=field(form,'Catégorie','','',[])
        fillCategories(item.task.area)
        custom=field(form,'Nom de la nouvelle catégorie','text','')
        const toggle=()=>{custom.parentElement.hidden=category.value!=='__new__';custom.required=category.value==='__new__'}
        category.onchange=toggle;where.onchange=()=>{fillCategories('');toggle()};toggle()
        duration=field(form,'Durée (min)','number',item.task.duration);duration.min=1;duration.max=120;duration.step=1;duration.required=true
        const presets=[0,1,2,3,7,14,21,30,60,90,365]
        const currentInterval=Number(item.task.interval)||0
        frequency=field(form,'Fréquence','',presets.includes(currentInterval)?String(currentInterval):'custom',[...presets.map(days=>[String(days),catalogFrequency(days)]),['custom','Autre fréquence…']])
        customFrequency=field(form,'Intervalle personnalisé (jours)','number',currentInterval||1);customFrequency.min=1;customFrequency.max=365;customFrequency.step=1
        const toggleFrequency=()=>{customFrequency.parentElement.hidden=frequency.value!=='custom';customFrequency.required=frequency.value==='custom'}
        frequency.onchange=toggleFrequency;toggleFrequency()
        type=field(form,'Type','',item.task.mode,[['light','Rangement léger'],['deep','Nettoyage de fond']])
      }
      const feedback=add(form,'p','');feedback.className='emma-catalog-feedback';feedback.setAttribute('role','status')
      const actions=add(form,'div','');actions.className='emma-catalog-editor-actions'
      const submit=action(actions,'Enregistrer',()=>{},true);submit.type='submit';submit.onclick=null
      action(actions,'Annuler',clearEdit)
      form.onsubmit=event=>{
        event.preventDefault()
        const value=name.value.trim(),destination=where.value
        if(!rooms.includes(destination)||!value){feedback.textContent='Renseigne un nom et une pièce.';return}
        if(isCategory){
          const same=item.room===destination&&item.area===value
          if(!same&&areasFor(destination).includes(value)){feedback.textContent='Cette catégorie existe déjà dans cette pièce.';return}
          const affected=existing?snapshot().filter(task=>task.room===item.room&&task.area===item.area):[]
          if(!update(data=>{
            data.categories||={}
            if(existing)data.categories[item.room]=(data.categories[item.room]||[]).filter(area=>area!==item.area)
            data.categories[destination]=[...new Set([...(data.categories[destination]||[]),value])]
            for(const task of affected)writeHomeCatalogTask(data,{...task,room:destination,area:value})
          }))return
        }else{
          const area=category.value==='__new__'?custom.value.trim():category.value
          const minutes=Number(duration.value),days=Number(frequency.value==='custom'?customFrequency.value:frequency.value)
          if(!area||!Number.isInteger(minutes)||minutes<1||minutes>120||!Number.isInteger(days)||days<0||days>365){feedback.textContent='Indique une catégorie, une durée de 1 à 120 min et une fréquence de 0 à 365 jours.';return}
          const duplicate=snapshot().some(task=>task.id!==item.task.id&&task.room===destination&&task.area===area&&homeTaskName(task.title)===homeTaskName(value))
          if(duplicate){feedback.textContent='Cette tâche existe déjà dans cette catégorie.';return}
          const task={id:item.task.id||crypto.randomUUID(),room:destination,area,title:value,duration:minutes,interval:days,mode:type.value}
          if(!update(data=>{writeHomeCatalogTask(data,task,!existing);data.categories||={};data.categories[destination]=[...new Set([...(data.categories[destination]||[]),area])] }))return
        }
        room=destination;mode='all';search='';editing=null;draw()
      }
    }
    function draw(){drawNav();drawMain();drawEditor()}
    draw()
    dialog.oncancel=event=>{event.preventDefault();closePlanningPrompt()}
    activePrompt=dialog
    try{dialog.showModal()}catch{closePlanningPrompt()}
  }

  function renderHomeReport(parent, task) {
    if (!task.date || task.done || !task.room || task.room === 'Perso') return
    const menu = add(parent, 'details', '')
    add(menu, 'summary', 'Reporter')
    const destination = input(menu, 'Jour du report', 'date', dateOffset(task.date >= today ? task.date : today, 1))
    destination.min = today
    const status = add(menu, 'p', '')
    status.setAttribute('role','status')
    button(menu, 'Reporter cette tâche', () => {
      const day = destination.value
      if (!day || day < today || day === task.date) {
        status.textContent = 'Choisis un autre jour à partir d’aujourd’hui.'
        return
      }
      const slot = homeSlot(day, task.end-task.start)
      if (!slot) { status.textContent = 'Pas de créneau libre ce jour-là.'; return }
      Object.assign(task, slot, { date:day, reportedFrom:task.date })
      save()
      render()
    })
  }

  function renderHomeExtras(parent, room, day, start) {
    for (const item of state.bookings.filter(row=>row.extraHome&&row.date===day&&row.room===room)) {
      add(parent, 'p', item.title + ' ✓').className = 'day-workspace-done'
    }
    if (day > today) return
    const form = add(parent, 'details', '')
    add(form, 'summary', 'Ajouter une tâche faite en plus')
    const title = input(form, 'Tâche réalisée', 'text')
    title.maxLength = 140
    button(form, 'Enregistrer comme faite', () => {
      if (!title.value.trim()) { title.focus(); return }
      const now = new Date()
      state.bookings.push({id:crypto.randomUUID(),date:day,room,title:title.value.trim(),
        start,end:start,done:true,extraHome:true,completedAt:day+'T'+clock(now.getHours()*60+now.getMinutes())})
      save()
      render()
    })
  }

  function renderAppointmentForm(root) {
    const form = add(root, 'details', '')
    add(form, 'summary', 'Ajouter un rendez-vous perso')
    const title = input(form, 'Intitulé', 'text')
    const start = input(form, 'Début', 'time')
    const end = input(form, 'Fin', 'time')
    const arrival = input(form, 'Heure de retour à la maison si tu rentres après ce rendez-vous', 'time')
    const status = add(form, 'p', '')
    const submit = button(form, 'Enregistrer', async () => {
      if (saving) return
      if (!title.value.trim() || minutes(start.value) == null || minutes(end.value) == null ||
          end.value <= start.value || (arrival.value && arrival.value < end.value)) {
        status.textContent = 'Vérifie l’intitulé et les horaires.'
        return
      }
      const selected = date
      saving = true
      submit.disabled = true
      try {
        await bridge.addAppointment(selected, {
          customNom: title.value.trim(), heureDebut: start.value, heureFin: end.value,
          arriveeMaison: arrival.value || null,
          duree: minutes(end.value) - minutes(start.value),
        })
        render()
      } catch (failure) {
        status.textContent = failure.message || 'Le rendez-vous n’a pas pu être enregistré. Réessaie.'
      } finally {
        saving = false
        submit.disabled = false
      }
    })
  }

  function calendarText(start, count, stamp = new Date()) {
    const events = []
    for (let i = 0; i < count; i++) {
      const day = dateOffset(start, i)
      const { morning, evening, first, last, personal, bookings, manualDay } = getSchedule(day)
      const fixedBlocks = [
        ...(!manualDay?[{ start: morning.blocks[0].start, end: morning.blocks[2].end, title: 'Routine du matin', calendarGroup: 'routines' }]:[]),
        ...morning.blocks.filter(item => item.type === 'outbound').map(item => ({ ...item, title: 'Trajet vers le salon', calendarGroup: 'trajets' })),
        ...(first != null && last > first ? [{ start: first, end: last, title: 'Travail', calendarGroup: 'travail' }] : []),
        ...evening.blocks.filter(item => (manualDay?['return','dinner']:['return', 'evening-routine', 'dinner']).includes(item.type)).map(item => ({
          ...item, title: labels[item.type],
          calendarGroup: { return: 'trajets', 'evening-routine': 'routines', dinner: 'repas' }[item.type],
        })),
        ...personal,
      ]
      const house = bookings.filter(item => item.room && item.room !== 'Perso' &&
        !fixedBlocks.some(block => item.start < block.end && item.end > block.start))
      const personalTasks = bookings.filter(item => !item.room || item.room === 'Perso')
      const houseBlocks = []
      for (const task of [...house].sort((a,b)=>a.start-b.start)) {
        let block=houseBlocks.at(-1)
        if (!block || block.title!==task.room || task.start!==block.end) {
          block={start:task.start,end:task.end,title:task.room,calendarGroup:calendarRoomGroup(task.room),checklist:[],reminders:[]}
          houseBlocks.push(block)
        }
        block.end=task.end
        const title=(task.area?task.area+' · ':'')+task.title
        block.checklist.push((task.done?'✓ ':'• ')+title)
        if(!task.done) block.reminders.push({offset:task.start-block.start,title:task.room+' · '+title})
      }
      const blocks = [...fixedBlocks, ...personalTasks, ...houseBlocks]
      blocks.forEach((block, index) => events.push({
        ...block, calendarGroup: block.calendarGroup || 'perso', date: day,
        id: [bridge.uid, day, block.start, block.type || block.title, index].join('-'),
      }))
      bridge.formations(day).forEach(formation => events.push({
        date: day, id: [bridge.uid, day, formation.title].join('-'),
        title: formation.title + ' · ' + formation.count + ' inscrite' + (formation.count === 1 ? '' : 's'),
        allDay: true, calendarGroup: 'travail',
      }))
    }
    return buildCalendar(events, stamp)
  }

  function exportCalendar() {
    const url = URL.createObjectURL(new Blob([calendarText(date, 7)], { type: 'text/calendar;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'EMMA-' + date + '.ics'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function setCalendarStatus(message) {
    calendarStatus = message
    const status = container.querySelector('[data-emma-calendar-status]')
    if (status) status.textContent = message
  }

  async function publishCalendar(key = state.calendarKey, force = false) {
    if (!key || !bridge.publishCalendar || (bridge.isCurrent && !bridge.isCurrent())) return false
    if (calendarPublication?.key === key) return calendarPublication.promise
    if (publishing) return false
    const snapshot = () => {
      const day = new Date().toLocaleDateString('sv-SE')
      return calendarText(day, 14, new Date(day + 'T00:00:00Z'))
    }
    let content = snapshot()
    if (!force && publishedCalendar === content && state.calendarKey === key) return true
    publishing = true
    const promise = (async () => {
      try {
        do {
          await bridge.publishCalendar({ key, calendar: content })
          publishedCalendar = content
          content = snapshot()
        } while (content !== publishedCalendar)
        const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        setCalendarStatus('Planning publié par EMMA à ' + time + '. Actualise ensuite la liste des calendriers dans Apple.')
        return true
      } catch {
        setCalendarStatus('EMMA n’a pas pu publier le planning. Réessaie avec « Actualiser le calendrier Apple ».')
        return false
      } finally {
        publishing = false
        calendarPublication = null
      }
    })()
    calendarPublication = { key, promise }
    return promise
  }

  function renderCalendar(root) {
    const group = add(root, 'details', '')
    add(group, 'summary', 'Calendrier Apple')
    const reminders = add(group, 'details', '')
    add(reminders, 'summary', 'Configurer les rappels Apple')
    add(reminders, 'p', 'À faire une fois sur l’iPhone ou l’iPad. Le rappel aura l’heure de la sous-tâche. Pour le voir dans Calendrier, active « Rappels programmés ».')
    const steps = add(reminders, 'ol', '')
    for (const instruction of [
      'Dans Raccourcis, crée un raccourci nommé « ' + appleReminderShortcut + ' ».',
      'Ajoute « Diviser le texte » et choisis « Entrée du raccourci » comme texte, avec « Nouvelles lignes » comme séparateur.',
      'Ajoute « Obtenir l’élément de la liste » deux fois, en choisissant le résultat de « Diviser le texte » comme liste dans les deux actions. Récupère le premier élément pour le titre et le dernier pour la date.',
      'Ajoute « Ajouter un nouveau rappel ». Utilise le premier élément comme titre. Active l’alerte à une heure et utilise le dernier élément comme date.',
      'Dans EMMA, ouvre une sous-tâche et touche « Mettre en rappel Apple ». Au premier lancement, accepte l’accès à Rappels.',
    ]) add(steps, 'li', instruction)
    add(reminders, 'p', 'Les coches et les changements d’heure effectués ensuite se gèrent dans chaque app.')
    add(group, 'p', 'L’export contient les 7 jours à partir de la date sélectionnée. Le fichier .ics est une copie du planning à importer dans Calendrier.')
    button(group, 'Télécharger le planning (.ics)', exportCalendar)
    if (!state.calendarKey) {
      add(group, 'p', 'Si tu as déjà un abonnement EMMA, actualise-le sur l’appareil qui a créé le lien.')
      button(group, 'Créer un lien d’abonnement', async () => {
        const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('')
        if (await publishCalendar(key)) {
          state.calendarKey = key
          save()
        }
        render()
        container.querySelector('[data-calendar-link]')?.closest('details')?.setAttribute('open', '')
      })
    } else {
      add(group, 'p', 'Ce lien donne accès à ton planning. Garde-le pour toi.')
      const refresh = button(group, 'Actualiser le calendrier Apple', async () => {
        refresh.disabled = true
        setCalendarStatus('EMMA publie ton planning…')
        await publishCalendar(state.calendarKey, true)
        refresh.disabled = false
      })
      const link = add(group, 'a', 'S’abonner dans Calendrier Apple')
      link.dataset.calendarLink = ''
      link.href = bridge.calendarLink(state.calendarKey)
      const colors = add(group, 'details', '')
      add(colors, 'summary', 'Abonnements par couleur')
      add(colors, 'p', 'Ajoute les catégories que tu veux voir dans Calendrier Apple. Chaque pièce a son propre calendrier. Masque le calendrier EMMA complet dans Apple si tu affiches les catégories séparément.')
      const list = add(colors, 'ul', '')
      for (const [id, { title, color }] of Object.entries(calendarGroups)) {
        const item = add(list, 'li', '')
        item.style.color = color
        const categoryLink = add(item, 'a', title)
        categoryLink.href = bridge.calendarLink(state.calendarKey, id)
      }
      button(group, 'Désactiver les liens', async () => {
        if (publishing) return
        try {
          publishing = true
          await bridge.publishCalendar({ key: state.calendarKey, revoke: true })
          delete state.calendarKey
          publishedCalendar = ''
          save()
          calendarStatus = ''
        } catch {
          calendarStatus = 'Le lien n’a pas pu être désactivé. Réessaie.'
        } finally {
          publishing = false
          render()
        }
      })
    }
    const status = add(group, 'p', calendarStatus)
    status.dataset.emmaCalendarStatus = ''
    status.setAttribute('role', 'status')
    if (calendarStatus && !state.calendarKey) group.open = true
  }

  function scheduleBlocks({ morning, evening, clients, personal, robots, bookings, manualDay, morningBlocks, eveningBlocks }) {
    return groupRoomBlocks([
      ...(!manualDay?[{ start: morning.blocks[0].start, end: morning.blocks[2].end, title: 'Routine du matin', type: 'morning', children: morning.blocks.slice(0, 3) },...morning.blocks.slice(3)]:morningBlocks),
      ...clients, ...personal, ...(manualDay?eveningBlocks:evening.blocks), ...robots, ...bookings,
    ])
  }

  function groupRoomBlocks(blocks) {
    blocks.sort((a, b) => a.start - b.start)
    const roomOf = item => {
      if (item.room && item.room !== 'Perso') return item.room
      if (item.type === 'kitchen') return 'Cuisine'
      if (item.type === 'robot') return item.title.split(' · ')[1]
      return null
    }
    const rotationGroups=new Map()
    const rotationMembers=new Set()
    let active
    for(const task of blocks){
      if(!task.homeRotation){active=null;continue}
      if(!active||active.room!==task.room||active.end!==task.start){
        active={type:'room-group',room:task.room,title:task.room,start:task.start,end:task.end,
          roomTasks:[],done:true}
        rotationGroups.set(task,active)
      }else rotationMembers.add(task)
      active.roomTasks.push(task)
      active.end=task.end
      active.done=active.done&&task.done
    }
    const tasksByRoom = new Map()
    for (const block of blocks) {
      if(block.homeRotation) continue
      const room = roomOf(block)
      if (!room) continue
      if (!tasksByRoom.has(room)) tasksByRoom.set(room, [])
      tasksByRoom.get(room).push(block)
    }
    return blocks.flatMap((block, index) => {
      if(rotationGroups.has(block)) return [rotationGroups.get(block)]
      if(rotationMembers.has(block)) return []
      const room = roomOf(block)
      const tasks = tasksByRoom.get(room)
      if (!tasks || (tasks.length < 2 && !block.homeRotation)) return [block]
      if (tasks[0] !== block) return []

      // The card stays at the first visit. Only extend it across consecutive
      // room tasks, so a later visit never covers an intervening appointment.
      let end = block.end
      for (const next of blocks.slice(index + 1)) {
        if (roomOf(next) !== room || next.start > end) break
        end = Math.max(end, next.end)
      }
      return [{
        type: 'room-group', room, title: room, start: block.start, end,
        roomTasks: tasks, done: tasks.every(task => task.done),
      }]
    })
  }

  function renderRoutineTask(root, { day, settings, id, title, start, duration, sport, addCheck }) {
    const row = add(root, 'div', '')
    row.className = 'day-workspace-routine-task'
    const override = settings.routineOverrides?.[id]
    if (override) {
      if (override.kind === 'replace') addCheck(row, override.title, start)
      else if (override.kind === 'report') {
        add(row, 'p', title + ' · Reporté au ' +
          new Date(override.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) +
          ' à ' + clock(override.start))
      } else add(row, 'p', title + ' · Passé')
      const moved = state.bookings.find(item => item.id === override.bookingId)
      if (!moved?.done && !settings.checks?.[override.title]) {
        button(row, 'Rétablir', () => {
          if (moved) state.bookings = state.bookings.filter(item => item !== moved)
          delete settings.routineOverrides[id]
          save()
          render()
        })
      }
      return
    }

    const reminder = addCheck(row, title, start)
    const options = add(row, 'details', '')
    options.className = 'day-workspace-routine-options'
    const menu = add(options, 'summary', '⋯')
    menu.className = 'day-workspace-routine-menu'
    menu.setAttribute('aria-label', 'Options pour ' + title + ' : passer, reporter ou remplacer')
    menu.title = 'Passer, reporter ou remplacer'
    if (reminder && root.closest('.day-workspace-cards')) options.append(reminder)

    const status = add(options, 'p', '')
    status.setAttribute('role', 'status')
    const record = value => {
      if (settings.checks?.[title]) {
        status.textContent = 'Décoche cette étape avant de la modifier.'
        return false
      }
      settings.routineOverrides ||= {}
      settings.routineOverrides[id] = value
      return true
    }
    const update = () => { save(); render() }
    button(options, '× Passer cette étape', () => {
      if (record({ kind: 'skip' })) update()
    })

    const report = add(options, 'details', '')
    add(report, 'summary', 'Reporter')
    const dateField = input(report, 'Jour du report', 'date', day < today ? today : day)
    dateField.min = today
    button(report, 'Trouver un créneau et reporter', () => {
      const destination = dateField.value
      if (!destination || destination < today) {
        status.textContent = 'Choisis aujourd’hui ou une date à venir.'
        return
      }
      const schedule = getSchedule(destination)
      if (schedule.first == null && !schedule.settings.off) {
        status.textContent = 'Renseigne les horaires de ce jour ou confirme un jour de repos dans le planning.'
        return
      }
      const bounds = available(destination, schedule)
      const slot = firstSlot(bounds.occupied, bounds.start, bounds.end, duration)
      if (!slot) {
        status.textContent = 'Aucun créneau libre assez long ce jour-là.'
        return
      }
      const bookingId = 'routine-' + day + '-' + id
      if (!record({kind:'report', date:destination, start:slot.start, bookingId})) return
      state.bookings.push({
        ...slot, id:bookingId, title, date:destination, room:'Perso', done:false,
        routineReport:true, sport: sport || null,
      })
      update()
    })

    const replace = add(options, 'details', '')
    add(replace, 'summary', 'Remplacer')
    const replacement = input(replace, 'Nouvelle tâche', 'text')
    replacement.maxLength = 120
    button(replace, 'Remplacer dans ce créneau', () => {
      const nextTitle = replacement.value.trim()
      if (!nextTitle || nextTitle === title) {
        status.textContent = 'Saisis une autre tâche.'
        return
      }
      if (record({ kind:'replace', title:nextTitle })) update()
    })
  }

  function scheduleHangLaundry(now) {
    const task = taskFor(hangLaundryId)
    if (isBooked(task.id, today) || hasUpcomingBooking(task.id)) return
    const bounds = available(today, getSchedule(today))
    const ready = now.getHours() * 60 + now.getMinutes() + washCycleMinutes
    const slot = firstSlot(bounds.occupied, Math.max(bounds.start, ready), bounds.end, task.duration)
    if (slot) {
      state.bookings.push({ ...task, ...slot, date: today, done: false })
      laundryNotice = 'Étendre le linge ajouté à ' + clock(slot.start) + '.'
    } else {
      state.pending[task.id] = dateOffset(today, 1)
      laundryNotice = 'Pas de créneau après la machine aujourd’hui. Étendre le linge te sera reproposé en priorité.'
    }
  }

  function renderCareRoutine(parent, day, moment) {
    if (!bridge.care || day !== today) return
    const area = add(parent, 'div', '')
    area.className = 'care-planning'
    const title = moment === 'Matin' ? 'Soins du matin' : 'Soins du soir'
    add(area, 'strong', title)
    button(area, 'Voir ou adapter la routine', () => bridge.care.open('Aujourd’hui'))
    bridge.care.planningCare(day).then(({ routines }) => {
      if (!area.isConnected) return
      const routine = routines.find(item => item.moment === moment)
      if (!routine) return
      add(area, 'p', routine.minutes + ' min')
      const steps = add(area, 'ol', '')
      for (const step of routine.steps) add(steps, 'li', step.product + ' · ' + step.action)
    })
  }

  function renderCareSuggestions(container, day) {
    if (!bridge.care || day !== today) return
    const area = document.createElement('div')
    area.hidden = true
    container.append(area)
    bridge.care.planningCare(day).then(({ suggestions }) => {
      if (!area.isConnected) return
      for (const { key, variants } of suggestions) {
        const taskId = 'soin-' + key
        if (!canBookOnDay({ id:taskId },day) || hasUpcomingBooking(taskId)) continue
        const bounds = available(day, getSchedule(day))
        const choices = variants.flatMap(([title,duration]) => {
          const slot = firstSlot(bounds.occupied,bounds.start,bounds.end,duration)
          return slot ? [{id:taskId,room:'Perso',careKey:key,title,duration,date:day,...slot}] : []
        })
        if (!choices.length) continue
        area.hidden = false
        const card = add(area, 'details', '')
        card.className = 'care-planning'
        add(card, 'summary', interval(choices[0]) + ' · ' + choices[0].title)
        for (const task of choices) button(card, interval(task) + ' · Ajouter ' + task.title, () => {
          const latest = available(day, getSchedule(day))
          const slot = firstSlot(latest.occupied,latest.start,latest.end,task.duration)
          if (!slot) { render(); return }
          book({...task,...slot})
        })
        button(card, 'Me le reproposer', () => {
          settingsForCareDay(day,taskId)
          save()
          render()
        })
      }
    })
  }

  function settingsForCareDay(day, taskId) {
    const settings=dayState(day)
    settings.skip=[...new Set([...(settings.skip||[]),taskId])]
  }

  function finishPlanningTasks(tasks){
    for(const block of tasks){
        if (block.done) continue
        block.done = true
        const now = new Date()
        block.completedAt = now.toLocaleDateString('sv-SE') + 'T' + clock(now.getHours() * 60 + now.getMinutes())
        const id = bookingTaskId(block)
        state.completed[id] = today
        if(block.catalogId)state.completed[block.catalogId]=today
        if (block.careKey) bridge.care?.recordCare(block.careKey,today)
        delete state.pending[id]
        if (id === hangLaundryId) {
          state.laundry = 2
          delete state.pending.linge
        } else if (id === 'linge') {
          const startsWash = block.title === laundryCycle[0]
          state.laundry = startsWash ? 1 : (state.laundry + 1) % 4
          if (startsWash) scheduleHangLaundry(now)
        }

    }
    save()
    render()
  }

  function renderScheduleBlock(parent, block, day, settings, weekly = false, proposed = false, nested = false) {
    const sport = block.children ? bridge.sport(day) : null
    function addRoutineCheck(parent, title, start) {
      const check = input(parent, title, 'checkbox')
      check.checked = Boolean(settings.checks?.[title])
      const label = check.parentElement
      const reminder = addAppleReminder(parent, title, day, start)
      reminder.style.display = check.checked ? 'none' : ''
      label.classList.toggle('day-workspace-done', check.checked)
      check.onchange = () => {
        settings.checks ||= {}
        settings.checks[title] = check.checked
        reminder.style.display = check.checked ? 'none' : ''
        label.classList.toggle('day-workspace-done', check.checked)
        settings.checkTimes ||= {}
        const now = new Date()
        settings.checkTimes[title] = check.checked && day === today ? clock(now.getHours() * 60 + now.getMinutes()) : ''
        save()
      }
      return reminder
    }
    const inCards = Boolean(parent.closest('.day-workspace-cards'))
    const checklist = ['kitchen', 'evening-routine', 'robot'].includes(block.type)
    const inlineChecklist = inCards && nested && checklist && !block.roomTasks && !block.room
    const compact = inCards && nested && !block.roomTasks && Boolean(block.room)
    const row = compact ? add(parent, 'div', '') : parent
    if (compact) {
      row.className = 'day-workspace-task-row'
      row.classList.toggle('day-workspace-done', Boolean(block.done))
      const label = add(row, 'div', '')
      add(label, 'strong', block.title)
      add(label, 'small', interval(block))
    }
    const detail = add(row, inlineChecklist ? 'section' : 'details', '')
    if (nested && !compact && !inlineChecklist) detail.open = true
    if (compact) detail.className = 'day-workspace-task-options'
    else if (!inlineChecklist) tint(detail, block)
    detail.classList.toggle('day-workspace-done', Boolean(block.done))
    const name = (weekly || nested || block.routineReport || block.room==='Perso' ? block.title : block.room || block.title) || labels[block.type]
    const title = block.roomTasks ? name + ' · ' + block.roomTasks.length +
      (block.roomTasks.length === 1 ? ' tâche' : ' tâches') + (inCards ? '' : ' · ' + (block.end-block.start) + ' min') : name
    const heading = add(detail, inlineChecklist ? 'h4' : 'summary', '')
    if (inlineChecklist) {
      heading.textContent = title + ' · ' + interval(block)
    } else if (compact) {
      heading.textContent = '⋯'
      heading.setAttribute('aria-label', 'Options pour ' + block.title)
    } else if (weekly || nested) {
      const time = block.roomTasks ? 'Dès ' + clock(block.start) : interval(block)
      add(heading, 'small', time + (proposed ? ' · Proposé' : ''))
      add(heading, 'strong', title + (block.done ? ' ✓' : ''))
    } else {
      heading.textContent = title + (block.done ? ' ✓' : '')
    }
    if (block.roomTasks) {
      const key = day + ':' + block.start + ':' + block.room
      detail.open = openRoomGroups.has(key)
      heading.onclick = () => {
        if (!detail.open) openRoomGroups.add(key)
        else openRoomGroups.delete(key)
      }
      const list = add(detail, 'div', '')
      list.className = 'day-workspace-room-tasks'
      let area
      for (const task of block.roomTasks) {
        if (task.area && task.area !== area) add(list, 'h4', task.area)
        area = task.area
        renderScheduleBlock(list, task, day, settings, weekly, false, true)
      }
      renderHomeExtras(list,block.room,day,block.start)
      return
    }
    if (proposed) {
      if (block.detail) add(detail, 'p', block.detail)
      button(detail, 'Ajouter au planning', () => book(block))
      return
    }
    if (block.clientName) addAppleReminder(detail, block.clientName, day, block.start)
    if (block.clientName) {
      const id = videoId(day, block)
      const selected = input(detail, 'Vidéo à prévoir', 'checkbox')
      selected.checked = Boolean(settings.videos?.[id])
      selected.onchange = () => {
        settings.videos ||= {}
        settings.videos[id] = selected.checked
        save()
        render()
      }
      if (selected.checked && !state.completed[id]) {
        button(detail, 'Pose filmée', () => { state.completed[id] = today; save(); render() })
      } else if (selected.checked) add(detail, 'small', 'Pose filmée ✓')
    }
    if (!weekly && block.appointmentIds?.length && bridge.removeAppointment) {
      const remove = button(detail, 'Supprimer le rendez-vous', async () => {
        remove.disabled = true
        error.hidden = true
        try {
          await bridge.removeAppointment(day, block.appointmentIds)
          render()
        } catch (failure) {
          error.textContent = failure.message || 'Impossible de supprimer le rendez-vous.'
          error.hidden = false
          remove.disabled = false
        }
      })
      remove.className = 'btn br bsm'
      const error = add(detail, 'p', '')
      error.setAttribute('role', 'alert')
      error.hidden = true
    }
    if (block.children) {
      detail.open = openRoutines.has(day)
      heading.onclick = () => {
        if (detail.open) openRoutines.delete(day)
        else openRoutines.add(day)
      }
      for (const child of block.children) {
        const row = add(detail, 'div', '')
        add(row, 'small', interval(child))
        const tasks = child.type === 'admin' ? ['Mails', 'Formations'] :
          child.type === 'sport' ? ['Séance de sport · ' + sport.label] :
          ['Douche du matin', 'Soins du matin', 'Maquillage']
        for (const [index, task] of tasks.entries()) {
          const elapsed = Math.floor((child.end - child.start) * index / tasks.length)
          const duration = Math.floor((child.end - child.start) * (index + 1) / tasks.length) - elapsed
          renderRoutineTask(row, {day, settings, id:child.type + ':' + index, title:task,
            start:child.start + elapsed, duration, sport:child.type === 'sport' ? sport : null, addCheck:addRoutineCheck})
        }
      }
      renderCareRoutine(detail, day, 'Matin')
      if (day === today && !settings.routineOverrides?.['sport:0']) {
        button(detail, 'Ouvrir la séance de sport', () => bridge.openSport(sport))
      }
    } else if (block.room) {
      if (block.sport && day === today && !block.done) button(detail, 'Ouvrir la séance de sport', () => bridge.openSport(block.sport))
      if(block.catalogId==='routine-soin-matin')renderCareRoutine(detail,day,'Matin')
      if(block.catalogId==='routine-soin-soir')renderCareRoutine(detail,day,'Soir')
      if ((!weekly && !nested) || block.detail) add(detail, 'p', weekly || nested ? block.detail : block.title + (block.detail ? ' · ' + block.detail : ''))
      if (!block.done) addAppleReminder(detail, (block.area?block.room+' · '+block.area+' · ':'')+block.title, day, block.start)
      renderHomeReport(detail, block)
      if(!nested&&block.date&&block.room!=='Perso') renderHomeExtras(detail,block.room,day,block.start)
      const finish = !block.done && button(compact ? row : detail, 'Fait', () => finishPlanningTasks([block]))
      if (compact && finish) {
        finish.classList.add('day-workspace-task-finish')
        finish.setAttribute('aria-label', 'Marquer comme fait : ' + block.title)
        row.insertBefore(finish, detail)
      }
    } else if (checklist) {
      if (block.type === 'evening-routine') renderCareRoutine(detail, day, 'Soir')
      const options = block.type === 'kitchen' ? ['Faire la vaisselle ou lancer le lave-vaisselle', 'Nettoyer la planche si utilisée', 'Essuyer le plan de travail'] :
        block.type === 'evening-routine' ? ['Douche', 'Soins', 'Hydratation'] : [block.title]
      for (const [index, text] of options.entries()) {
        const start = block.start + Math.floor((block.end - block.start) * index / options.length)
        if (!inCards) {
          addRoutineCheck(detail, text, start)
          continue
        }
        const line = add(detail, 'div', '')
        line.className = 'day-workspace-routine-task'
        const reminder = addRoutineCheck(line, text, start)
        const actions = add(line, 'details', '')
        actions.className = 'day-workspace-routine-options'
        const menu = add(actions, 'summary', '⋯')
        menu.className = 'day-workspace-routine-menu'
        menu.setAttribute('aria-label', 'Rappel Apple pour ' + text)
        actions.append(reminder)
      }
    }
  }

  function ensureChicStyle(){
    if(document.getElementById('emma-chic-planning-style'))return
    const style=document.createElement('style');style.id='emma-chic-planning-style';style.textContent=".chic-frame{container-type:inline-size;min-width:0;color:#482437}\n.chic-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(190px,255px);gap:14px;align-items:start}\n.chic-frame .chic-journal,.chic-frame .chic-panel{background:linear-gradient(135deg,#fffdfaeb,#fff8f8ba);border:1px solid #e8d5dc;border-radius:17px;box-shadow:0 6px 22px #72485d09;min-width:0}\n.chic-journal{padding:10px 15px;display:grid;gap:0}\n.chic-side{display:grid;gap:12px;min-width:0}\n.chic-panel{padding:15px}\n.chic-frame h3.chic-section-title,.chic-frame h3.chic-panel-title{font:600 clamp(1.22rem,2vw,1.55rem)/1.18 'Cormorant Garamond',Georgia,serif;color:#682b43;margin:0;padding:8px 0}\n.chic-section-title{display:flex;align-items:center;gap:8px;border-bottom:1px solid #ead8df}\n.chic-section-title .chic-section-symbol{font:400 1.15rem/1 sans-serif;color:#ac7c67}\n.chic-frame .chic-section+ .chic-section{margin-top:7px}\n.chic-frame .chic-row{display:grid;grid-template-columns:66px 44px minmax(0,1fr) 30px;gap:10px;align-items:start;min-width:0;padding:8px 0;position:relative;border-bottom:1px solid #e7dce0;background:transparent;color:#4b2536}\n.chic-frame .chic-row:last-child{border-bottom:0}\n.chic-time{font:600 .85rem/1.35 'DM Mono',monospace;letter-spacing:.025em;margin-top:12px;padding-right:12px;color:#522c40;position:relative;align-self:stretch}\n.chic-time:after{content:'';position:absolute;right:0;top:3px;bottom:-13px;width:1px;background:#d9a1b4}\n.chic-time:before{content:'';position:absolute;right:-3px;top:6px;width:7px;height:7px;border-radius:50%;border:1px solid var(--chic-color,#b57e90);background:#fffafa;z-index:1}\n.chic-row:last-child .chic-time:after{bottom:0}\n.chic-icon{width:44px;height:44px;display:grid;place-items:center;flex:none;border-radius:11px;background:linear-gradient(145deg,color-mix(in srgb,var(--chic-color,#d7b4c5) 18%,#fff),#fff8f5);border:1px solid #ffffffdd;box-shadow:inset 0 1px 2px #fff,0 2px 6px #7047560d;overflow:hidden}\n.chic-icon-art{width:100%;height:100%;background-image:url(\"data:image/jpeg;base64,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\");background-size:400% 400%;background-repeat:no-repeat;mix-blend-mode:multiply}\n.chic-body{min-width:0}\n.day-workspace .chic-frame .chic-body>details{border:none;background:none;box-shadow:none;padding:0;margin:0;opacity:1}\n.day-workspace .chic-frame .chic-body>details>summary{padding:1px 0 0;margin:0;align-items:center;min-height:42px}\n.chic-frame .chic-label{display:grid;min-width:0;gap:2px;line-height:1.15;text-align:left}\n.chic-frame .chic-label strong{font:600 clamp(1.11rem,1.65vw,1.35rem)/1.08 'Cormorant Garamond',Georgia,serif;color:#4c2336;overflow-wrap:anywhere}\n.chic-frame .chic-label small{font:500 .76rem/1.3 'Nunito',sans-serif;color:color-mix(in srgb,var(--chic-color,#a26c86) 82%,#3a2230)}\n.chic-frame .chic-row[data-done] .chic-label{opacity:.57}\n.chic-frame .chic-row[data-done] .chic-label strong{text-decoration:line-through;text-decoration-thickness:1px}\n.chic-frame .chic-mark{appearance:none;display:grid;place-items:center;border:1px solid #ad8b98;border-radius:5px;width:23px;height:23px;min-height:23px;min-width:23px;margin-top:10px;padding:0;color:#fff;background:transparent;cursor:pointer;font:700 14px/1 'Nunito',sans-serif}\n.chic-frame .chic-mark:hover:not(:disabled){background:#e8c9d4;color:#75364f}\n.chic-frame .chic-mark[data-checked]{background:#b68699;border-color:#b68699;color:white;opacity:1}\n.chic-frame .chic-mark:focus-visible{outline:2px solid #965071;outline-offset:3px}\n.chic-frame .chic-room-progress{font-size:.7rem;color:#93697e}\n.chic-frame .day-workspace-room-tasks{margin:5px 0 3px}\n.chic-frame .day-workspace-task-row{grid-template-columns:auto minmax(0,1fr) auto;gap:8px;padding:5px 0;border-top:1px solid #eadde2}\n.chic-frame .day-workspace-task-row>div{grid-column:2;grid-row:1}\n.chic-frame .day-workspace-task-row>.day-workspace-task-finish{grid-column:1;grid-row:1;min-width:21px;min-height:21px;width:21px;height:21px;border-radius:5px;border:1px solid #b79ea7;background:transparent;color:#805066;font-size:0;padding:0}\n.chic-frame .day-workspace-task-row>.day-workspace-task-finish::after{content:''}\n.chic-frame .day-workspace-task-row>.day-workspace-task-finish:hover::after{content:'✓';font-size:13px}\n.chic-frame .day-workspace-task-row.day-workspace-done>div{grid-column:2;opacity:.5;text-decoration:line-through}\n.chic-frame .day-workspace-task-row.day-workspace-done::before{content:'✓';grid-column:1;grid-row:1;color:#a5738a}\n.chic-frame .chic-panel-title{margin:0 0 10px!important;padding:0!important}\n.chic-progress-content{display:flex;gap:12px;align-items:center;flex-wrap:wrap}\n.chic-ring{display:grid;place-items:center;flex:none;width:84px;aspect-ratio:1;border-radius:50%;background:conic-gradient(#bd8e9f calc(var(--chic-progress)*1%),#ecdce2 0);position:relative}\n.chic-ring:before{content:'';position:absolute;inset:8px;background:#fff9f9;border-radius:50%}\n.chic-ring strong{position:relative;font:600 1.65rem/1 'Cormorant Garamond',Georgia,serif;color:#682b43}\n.chic-counts{display:grid;gap:5px;font:600 .79rem/1.4 'Nunito',sans-serif;color:#694354}\n.chic-next-btn{display:flex!important;align-items:center;gap:9px;border:0!important;background:transparent!important;text-align:left;padding:0!important;min-width:0;width:100%;color:#682b43;cursor:pointer}\n.chic-next-btn .chic-label{flex:1}\n.chic-next-btn>span:last-child{font-size:1.2rem;color:#b18195}\n.chic-frame .chic-meal-actions{margin-top:5px}\n.chic-frame .chic-meal-actions button{font-size:.72rem;min-height:30px}\n@container(max-width:730px){.chic-layout{grid-template-columns:minmax(0,1fr)}.chic-side{grid-template-columns:repeat(2,minmax(0,1fr));order:-1}.chic-panel{padding:11px}.chic-ring{width:62px}.chic-ring strong{font-size:1.3rem}}\n@container(max-width:400px){.chic-journal{padding:7px 9px}.chic-frame .chic-row{grid-template-columns:49px 35px minmax(0,1fr) 24px;gap:7px}.chic-icon{width:35px;height:35px;border-radius:9px}.chic-time{font-size:.73rem;padding-right:8px}.chic-frame .chic-label strong{font-size:1.04rem}.chic-frame .chic-label small{font-size:.68rem}.chic-side{gap:7px}.chic-panel{padding:9px}.chic-ring{width:54px}.chic-counts{font-size:.7rem}}\n";document.head.append(style)
  }
  function chicMeta(block){
    const title=homeTaskName(block.title||labels[block.type]||'')
    const room=block.room
    if(block.type==='lunch'||block.type==='dinner')return [7,'Repas','#c58b65']
    if(block.clientName||block.appointmentIds?.length)return [14,'Rendez-vous',block.color||'#c48599']
    if(/sport/.test(title)||block.sport)return [13,'Sport','#9e83bd']
    if(/mail|formation|administratif|document|message/.test(title)||block.area==='Administratif')return [0,'Administratif','#8194ad']
    if(/brushing|lavage.*cheveux|masque cheveux/.test(title))return [5,'Soins personnels','#bb8fac']
    if(/douche/.test(title)&&room==='Perso')return [3,'Soins personnels','#85a58b']
    if(/soins|hydratation|maquillage|autobronzant/.test(title)&&room==='Perso')return [4,'Soins personnels','#85a58b']
    const idx={'Chiens':1,'Dressing':2,'Salle de bain':3,'Chambre':6,'Cuisine':8,'Salon':9,'Toilettes':10,'Entrée':11,'Buanderie':12,'Linge':12}[room]
    if(idx!=null)return [idx,room,cardRoomColors[room]||'#b58c9f']
    return [15,room==='Perso'?'Personnel':block.type==='outbound'||block.type==='return'?'Trajet':'Planning',block.color||'#b58c9f']
  }
  function chicIcon(parent,block){
    const [index,category,color]=chicMeta(block)
    const tile=add(parent,'span','');tile.className='chic-icon';tile.style.setProperty('--chic-color',color);tile.setAttribute('aria-hidden','true')
    const art=add(tile,'span','');art.className='chic-icon-art'
    art.style.backgroundPosition=((index%4)*100/3)+'% '+(Math.floor(index/4)*100/3)+'%'
    return tile
  }
  function chicLabel(parent,block){
    const [,category,color]=chicMeta(block)
    const label=add(parent,'span','');label.className='chic-label';label.style.setProperty('--chic-color',color)
    add(label,'strong',block.roomTasks?block.room:block.title||labels[block.type]||'Planning')
    const n=block.roomTasks?.length
    const duration=Number.isFinite(block.end)?Math.max(0,block.end-block.start):null
    add(label,'small',[category,n?n+' tâche'+(n===1?'':'s'):'',duration!==null?duration+' min':''].filter(Boolean).join(' · '))
    return label
  }
  function renderDayCards(parent, schedule, day, settings) {
    ensureChicStyle()
    const frame=add(parent,'div','');frame.className='chic-frame'
    const layout=add(frame,'div','');layout.className='chic-layout'
    const cards=add(layout,'div','');cards.className='day-workspace-cards chic-journal'
    const side=add(layout,'aside','');side.className='chic-side'
    const blocks=schedule.some(block=>block.type==='lunch')?schedule.slice():[...schedule,{start:750,title:'Déjeuner',type:'lunch'}]
    blocks.sort((a,b)=>a.start-b.start)
    const actualTasks=blocks.flatMap(block=>block.roomTasks|| (block.room?[block]:[]))
    const finished=actualTasks.filter(task=>task.done).length
    const progress=actualTasks.length?Math.round(finished*100/actualTasks.length):0
    const progressBox=add(side,'section','');progressBox.className='chic-panel'
    add(progressBox,'h3','Progression du jour').className='chic-panel-title'
    const progressContent=add(progressBox,'div','');progressContent.className='chic-progress-content'
    const ring=add(progressContent,'div','');ring.className='chic-ring';ring.style.setProperty('--chic-progress',progress)
    ring.setAttribute('role','progressbar');ring.setAttribute('aria-label','Tâches terminées');ring.setAttribute('aria-valuenow',String(progress));ring.setAttribute('aria-valuemin','0');ring.setAttribute('aria-valuemax','100')
    add(ring,'strong',progress+' %')
    const counts=add(progressContent,'div','');counts.className='chic-counts'
    add(counts,'span','✓ '+finished+' terminée'+(finished===1?'':'s'))
    const left=actualTasks.length-finished;add(counts,'span','□ '+left+' à faire')
    const next=blocks.find(block=>block.roomTasks?block.roomTasks.some(task=>!task.done):block.room&&!block.done)
    const nextBox=add(side,'section','');nextBox.className='chic-panel'
    add(nextBox,'h3','Prochaine tâche').className='chic-panel-title'
    const rowByBlock=new Map()
    if(next){
      const jump=button(nextBox,'',()=>{
        const card=rowByBlock.get(next)
        if(!card)return
        const details=card.querySelector('details');if(details)details.open=true
        card.scrollIntoView({block:'center',behavior:'smooth'})
      });jump.className='chic-next-btn'
      chicIcon(jump,next);chicLabel(jump,next);add(jump,'span','›')
    }else add(nextBox,'p',actualTasks.length?'Tout est fait !':'Aucune tâche planifiée')
    let section,part=''
    const partOf=block=>block.type==='lunch'?['Déjeuner','♨']:block.start<720?['Matin','☀']:block.start<1080?['Après-midi','◒']:['Soir','☾']
    for(const block of blocks){
      const [name,symbol]=partOf(block)
      if(name!==part){part=name;section=add(cards,'section','');section.className='chic-section';const heading=add(section,'h3','');heading.className='chic-section-title';const icon=add(heading,'span',symbol);icon.className='chic-section-symbol';icon.setAttribute('aria-hidden','true');add(heading,'span',part)}
      const card=add(section,'article','');card.className='chic-row';rowByBlock.set(block,card)
      if(block.room)card.dataset.roomPrompt=block.start+':'+block.room
      if(block.done)card.dataset.done=''
      card.style.setProperty('--chic-color',chicMeta(block)[2])
      const time=add(card,'time',clock(block.start));time.className='chic-time';time.title=block.end==null?clock(block.start):interval(block)
      chicIcon(card,block)
      const body=add(card,'div','');body.className='chic-body'
      if(block.type==='lunch'||block.type==='dinner'){
        const type=block.type==='lunch'?'dejeuner':'diner'
        const detail=add(body,'details','');const heading=add(detail,'summary','');chicLabel(heading,block)
        const meals=bridge.mealSummary?.(day,type)||[]
        for(const meal of meals)add(detail,'p',meal)
        if(bridge.openMeal&&day<=today&&day>=dateOffset(today,-6)){
          const actions=add(detail,'div','');actions.className='day-workspace-actions chic-meal-actions'
          button(actions,meals.length?'Ajouter au repas':'Noter mon repas',()=>bridge.openMeal(day,type))
          if(day===today&&bridge.photoMeal)button(actions,'Prendre une photo',bridge.photoMeal)
        }
        add(card,'span','')
      }else{
        renderScheduleBlock(body,block,day,settings)
        const detail=body.querySelector(':scope > details')
        const heading=detail?.querySelector(':scope > summary')
        if(heading){heading.replaceChildren();chicLabel(heading,block)}
        if(block.clientName&&bridge.openClientPayment&&day<=today){
          const service=block.title.slice(block.clientName.length).replace(/^\\s*—\\s*/,'')
          button(body,'Encaisser',()=>bridge.openClientPayment(day,block.clientName,service))
        }
        if(block.room){
          const tasks=block.roomTasks||[block]
          const complete=tasks.every(task=>task.done)
          const mark=button(card,complete?'✓':'',()=>{
            if(complete)return
            if(tasks.length>1&&!confirm('Marquer toutes les tâches de ce bloc comme faites ?'))return
            finishPlanningTasks(tasks)
          });mark.className='chic-mark';mark.disabled=complete
          mark.setAttribute('aria-label',complete?'Bloc terminé':'Marquer comme fait : '+(block.roomTasks?block.room:block.title))
          if(complete)mark.dataset.checked=''
        }else add(card,'span','')
      }
    }
  }

  function renderDayTimeline(parent, schedule, day, settings) {
    const start = 7 * 60
    const end = 24 * 60
    const minuteHeight = 1.1
    const minHeight = 29
    const timeline = add(parent, 'div', '')
    timeline.className = 'day-workspace-timeline'
    const outside = (items, label) => {
      if (!items.length) return
      const section = add(timeline, 'section', '')
      section.className = 'day-workspace-outside-hours'
      add(section, 'small', label)
      for (const item of items) {
        add(section, 'small', interval(item))
        renderScheduleBlock(section, item, day, settings)
      }
    }
    outside(schedule.filter(item => item.end <= start), 'Avant 7 h')
    const grid = add(timeline, 'div', '')
    grid.className = 'day-workspace-day-grid'
    const height = (end - start) * minuteHeight
    grid.style.minHeight = height + 'px'
    for (let hour = 7; hour <= 24; hour++) {
      const mark = add(grid, 'div', '')
      mark.className = 'day-workspace-hour-mark'
      mark.style.top = ((hour * 60 - start) * minuteHeight) + 'px'
      add(mark, 'span', hour === 24 ? '00 h' : String(hour).padStart(2, '0') + ' h')
    }
    for (const group of schedule.filter(item => item.roomTasks)) {
      for (const task of group.roomTasks) {
        if (task.end <= group.end || task.end <= start || task.start >= end) continue
        const marker = add(grid, 'span', '')
        marker.className = 'day-workspace-room-marker'
        marker.title = group.room + ' · ' + task.title + ' · ' + interval(task)
        marker.style.top = ((Math.max(start, task.start) - start) * minuteHeight) + 'px'
        marker.style.height = Math.max(5, (Math.min(end, task.end) - Math.max(start, task.start)) * minuteHeight) + 'px'
        marker.style.backgroundColor = task.color || roomColors[group.room] || '#993556'
      }
    }
    const track = add(grid, 'div', '')
    track.className = 'day-workspace-day-track'
    const gap = 4
    let cursor = 0
    for (const block of schedule.filter(item => item.start < end && item.end > start)) {
      const top = (Math.max(start, block.start) - start) * minuteHeight
      const slotHeight = Math.max(minHeight, (Math.min(end, block.end) - Math.max(start, block.start)) * minuteHeight)
      const spacing = Math.max(cursor ? gap : 0, top - cursor)
      const row = add(track, 'div', '')
      row.className = 'day-workspace-positioned'
      row.style.marginTop = spacing + 'px'
      row.style.setProperty('--day-slot-height', slotHeight + 'px')
      cursor += spacing + slotHeight
      renderScheduleBlock(row, block, day, settings)
      const heading = row.querySelector('summary')
      const time = block.roomTasks ? 'Dès ' + clock(block.start) : interval(block)
      heading.title = time
      heading.setAttribute('aria-label', heading.textContent + ', ' + time)
    }
    outside(schedule.filter(item => item.start >= end), 'Après minuit')
  }

  function nextHomeSlot(duration) {
    const now = new Date()
    const minute = now.getHours() * 60 + now.getMinutes()
    const bounds = available(today, getSchedule(today))
    return firstSlot(bounds.occupied, minute, bounds.end, duration)
  }

  function renderFreeTime(root) {
    const panel = add(root, 'section', '')
    panel.className = 'day-workspace-free-time'
    add(panel, 'h3', 'Idées pour aujourd’hui')
    const quickTasks = ['surfaces-cuisine', 'chambre', 'entree', 'retouches', 'surfaces-salon']
    const dueIds = new Set(recurringSuggestions(today).map(task => task.id))
    const missed = missedTaskIds()
    const choices = planningCandidates([...missed, ...Object.keys(state.pending), ...dueIds, ...quickTasks])
      .filter(task => canBookOnDay(task, today) && !hasUpcomingBooking(task.id))
      .map(task => ({ task, slot: nextHomeSlot(task.duration) }))
      .filter(candidate => candidate.slot)
      .slice(0, 3)

    if (!choices.length) add(panel, 'p', 'Aucune tâche proposée ne tient dans les créneaux libres restants aujourd’hui.')
    for (const { task, slot } of choices) {
      const row = add(panel, 'div', '')
      row.className = 'day-workspace-free-task'
      tint(row, task)
      add(row, 'strong', task.room + ' · ' + task.title)
      add(row, 'small', interval(slot) + ' · ' + task.duration + ' min' +
        (missed.has(task.id) ? ' · À reprendre en priorité' : state.pending[task.id] || dueIds.has(task.id) ? '' : ' · Si besoin'))
      button(row, 'Ajouter au planning', () => {
        const current = nextHomeSlot(task.duration)
        if (!current || current.start !== slot.start) { render(); return }
        book({ ...task, date: today, ...slot })
      })
    }
  }

  function renderWeek(scrollLeft) {
    const selected = new Date(date + 'T12:00:00')
    const monday = dateOffset(date, -((selected.getDay() + 6) % 7))
    const shortDate = day => new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', {
      weekday: 'short', day: 'numeric', month: 'short',
    })
    const header = add(container, 'div', '')
    header.className = 'day-workspace-actions'
    button(header, 'Semaine précédente', () => { date = dateOffset(date, -7); render() })
    add(header, 'strong', shortDate(monday) + ' – ' + shortDate(dateOffset(monday, 6)))
    button(header, 'Semaine suivante', () => { date = dateOffset(date, 7); render() })

    const grid = add(container, 'div', '')
    grid.className = 'day-workspace-week'
    grid.setAttribute('aria-label', 'Planning de la semaine')
    grid.tabIndex = 0
    for (let index = 0; index < 7; index++) {
      const day = dateOffset(monday, index)
      const schedule = getSchedule(day)
      const { clients, displaced, first, settings } = schedule
      const column = add(grid, 'section', '')
      column.className = 'day-workspace-week-day'
      if (day === today) column.dataset.today = ''
      const heading = button(column, shortDate(day), () => { date = day; viewMode = 'day'; render() })
      if (day === today) heading.setAttribute('aria-current', 'date')
      if (clients.length) add(column, 'small', clients.length + ' RDV Planity')
      else if (settings.off) add(column, 'small', 'Repos')
      else if (first == null && day >= today) {
        add(column, 'small', 'Journée à renseigner')
        button(column, 'Confirmer repos', () => { settings.off = true; save(); render() })
      }
      for (const item of scheduleBlocks(schedule)) renderScheduleBlock(column, item, day, settings, true)
      if (displaced.length) add(column, 'small', displaced.length + ' bloc(s) à replacer')
    }
    grid.scrollLeft = scrollLeft
  }

  function render() {
    // Les anciennes rotations automatiques non réalisées sont reproposées, pas imposées.
    removeLegacyAutoBookings()
    const daySchedule=getSchedule(date)
    const { morning, evening, clients, personal, robots, bookings, displaced, settings } = daySchedule
    const scrollLeft = container.querySelector('.day-workspace-week')?.scrollLeft || 0
    container.replaceChildren()
    container.classList.add('day-workspace')
    container.classList.toggle('day-workspace-week-mode', viewMode === 'week')
    const navigation = add(container, 'div', '')
    navigation.className = 'day-workspace-actions'
    const syncStatus = add(container, 'div', syncMessage)
    syncStatus.className = 'planning-sync-status'
    syncStatus.setAttribute('role', 'status')
    const dateMenu = add(navigation, 'details', '')
    add(dateMenu, 'summary', new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', {
      weekday: 'short', day: 'numeric', month: 'short',
    }))
    for (const [mode, label] of [['day', 'Jour'], ['week', 'Semaine']]) {
      const toggle = button(dateMenu, label, () => { viewMode = mode; render() })
      toggle.setAttribute('aria-pressed', String(viewMode === mode))
    }
    const picker = input(dateMenu, 'Choisir une date', 'date', date)
    picker.onchange = () => { if (picker.value) { date = picker.value; render() } }
    button(dateMenu, 'Aujourd’hui', () => { date = today; viewMode = 'day'; render() })
    const menu = add(navigation, 'details', '')
    const menuTitle = add(menu, 'summary', '⋯')
    menuTitle.className = 'day-workspace-routine-menu'
    menuTitle.setAttribute('aria-label', 'Options du planning')
    const display = button(menu, hourlyView ? 'Vue par blocs' : 'Vue horaire', () => {
      viewMode = 'day'
      hourlyView = !hourlyView
      render()
    })
    display.setAttribute('aria-pressed', String(hourlyView && viewMode === 'day'))
    showHomeCatalog(menu)
    if (!rotationReady) add(menu,'small','Chargement des tâches Maison…')
    if(date===today){
      const daily=button(navigation,'Tâches du jour',openDailyHomePrompt)
      daily.disabled=!rotationReady
      const reset=button(menu,'Refaire mon planning du jour',resetTodayPlanning)
      reset.disabled=!rotationReady
    }
    if(date>=today){
      const extra=button(navigation,extraHomeOpen?'Fermer le choix des tâches':'+ Ajouter un bloc',()=>{
        extraHomeOpen=!extraHomeOpen
        render()
      })
      extra.setAttribute('aria-expanded',String(extraHomeOpen))
      extra.disabled=!rotationReady
      if(extraHomeOpen) renderExtraHomeBlock(container,date)
    }
    if (viewMode === 'week') {
      renderWeek(scrollLeft)
      if (state.calendarKey) void publishCalendar()
      return
    }
    const controls = add(menu, 'details', '')
    controls.className = 'day-workspace-controls'
    controls.open = controlsOpen
    controls.ontoggle = () => { if (controls.isConnected) controlsOpen = controls.open }
    add(controls, 'summary', 'Options du planning')
    button(controls, 'Importer Planity', () => bridge.importPlanity(date))
    renderCalendar(controls)
    if (!clients.length) {
      const dayType = add(controls, 'details', '')
      add(dayType, 'summary', settings.off ? 'Jour off confirmé' : settings.workStart != null ? 'Jour travaillé confirmé' : 'Confirmer le type de journée')
      button(dayType, 'Jour off', () => { settings.off = true; delete settings.workStart; delete settings.workEnd; save(); render() })
      const start = input(dayType, 'Début au salon', 'time', settings.workStart == null ? '09:00' : clock(settings.workStart))
      const end = input(dayType, 'Fin au salon', 'time', settings.workEnd == null ? '19:00' : clock(settings.workEnd))
      button(dayType, 'Jour travaillé', () => {
        if (minutes(start.value) == null || minutes(end.value) == null || end.value <= start.value) return
        settings.off = false
        settings.workStart = minutes(start.value)
        settings.workEnd = minutes(end.value)
        save()
        render()
      })
    }
    add(controls, 'p', 'Réveil conseillé ' + clock(morning.wake) + ' · Coucher conseillé ' + clock(evening.bedtime))
    if (date === today && settings.actualWake == null) {
      const now = new Date()
      const wakeParent = now.getHours() < 12 ? navigation : menu
      button(wakeParent, 'Je suis réveillée', () => {
        const now = new Date()
        settings.actualWake = now.getHours() * 60 + now.getMinutes()
        save()
        render()
      })
    } else if (date === today) {
      add(menu, 'small', 'Réveil noté à ' + clock(settings.actualWake))
    }
    const notices = document.createElement('div')
    if (date === today && laundryNotice) add(notices, 'p', laundryNotice).setAttribute('role', 'status')
    if (morning.earlyWindow) {
      const task = taskFor(state.pending['lave-vaisselle'] ? 'lave-vaisselle' : 'linge')
      const slot = firstSlot([...personal, ...bookings], morning.earlyWindow.start, morning.earlyWindow.end, task.duration)
      if (slot && settings.earlyDismissed !== true && canBookOnDay(task, date) && !hasUpcomingBooking(task.id)) {
        add(notices, 'p', interval(slot) + ' · ' + task.title)
        button(notices, 'Ajouter au planning', () => book({ ...task, ...slot, date }))
        button(notices, 'Garder le créneau libre', () => { settings.earlyDismissed = true; save(); render() })
      }
    }
    for (let index = 1; index < clients.length; index++) {
      const previous = clients[index - 1]
      const next = clients[index]
      const now = new Date()
      const earliest = date === today ? now.getHours() * 60 + now.getMinutes() : previous.end
      if (date < today || next.start - previous.end > 30) continue
      const slot = firstSlot([...personal, ...bookings, ...clients], Math.max(previous.end, earliest), next.start - 5, 10)
      if (!slot || settings.dismissedBreaks?.includes(next.start)) continue
      const task = { id: 'admin-break-' + next.start, room: 'Perso', title: 'Traiter un message ou envoyer un document', duration: 10, ...slot, date }
      if (isBooked(task.id, date)) continue
      const suggestion = add(notices, 'details', '')
      add(suggestion, 'summary', interval(slot) + ' · Suggestion entre deux clientes')
      add(suggestion, 'p', task.title)
      button(suggestion, 'Ajouter au planning', () => book(task))
      button(suggestion, 'Garder le créneau libre', () => {
        settings.dismissedBreaks = [...(settings.dismissedBreaks || []), next.start]
        save()
        render()
      })
      break
    }
    if (evening.needsDinnerChoice || settings.dinnerChoice) {
      add(notices, 'p', 'Tu manges où ce soir ?')
      for (const [value, label] of [['outside', 'À l’extérieur'], ['home', 'À la maison']]) {
        const choice = button(notices, label, () => { settings.dinnerChoice = value; save(); render() })
        choice.setAttribute('aria-pressed', String(settings.dinnerChoice === value))
      }
    }
    if (displaced.length) {
      add(notices, 'h4', 'À replacer')
      for (const task of displaced) {
        add(notices,'p',task.title)
        renderHomeReport(notices,task)
      }
    }
    if (evening.conflictsWithBedtime) {
      add(notices, 'p', 'Ta soirée empiète sur le coucher conseillé. Avec les blocs actuels, tu peux te coucher à ' + clock(evening.earliestBedtime) + '.')
    }
    if (error) add(notices, 'p', error)
    renderAppointmentForm(controls)
    if (date === today) {
      const free = button(navigation, freeTimeOpen ? 'Fermer les suggestions' : 'J’ai du temps', () => {
        freeTimeOpen = !freeTimeOpen
        render()
      })
      free.setAttribute('aria-expanded', String(freeTimeOpen))
      if (freeTimeOpen) renderFreeTime(container)
    }
    const admin = adminSchedule()
    if(date<today)renderAdmin(container, date, admin)
    const schedule = scheduleBlocks(daySchedule)
    if (hourlyView) renderDayTimeline(container, schedule, date, settings)
    else renderDayCards(container, schedule, date, settings)
    // Les soins à planifier se choisissent dans « Tâches du jour ».
    if (notices.childElementCount) container.append(notices)
    bridge.syncAdminNotifications?.(admin)
    if (state.calendarKey) void publishCalendar()
  }


  function resetTodayPlanning(){
    if(!rotationReady||activePrompt||dailyPromptLoading||!bridge.isCurrent?.())return
    const day=new Date().toLocaleDateString('sv-SE')
    if(day!==today){today=day;date=day;render();return}
    const settings=dayState(day)
    const result=resetDailyPlanning(state.bookings,settings.replanTasks,day)
    if(result.count&&!confirm('Retirer les '+result.count+' tâche'+(result.count===1?'':'s')+' non réalisée'+(result.count===1?'':'s')+' du planning d’aujourd’hui ? Elles seront reproposées. Les rendez-vous et les tâches terminées restent inchangés.'))return
    state.bookings=result.bookings
    settings.replanTasks=result.drafts
    delete settings.dailySelectionPromptSeen
    freeTimeOpen=false
    extraHomeOpen=false
    date=day
    viewMode='day'
    save()
    render()
    openDailyHomePrompt()
  }

  function openDailyHomePrompt(){
    if(!rotationReady||activePrompt||dailyPromptLoading||!bridge.isCurrent?.()||document.querySelector('dialog[open], #mainModal.open')) return false
    dailyPromptLoading=true
    const day=today
    Promise.resolve().then(()=>bridge.care?.planningCare(day)??{routines:[],suggestions:[]})
      .catch(()=>({routines:[],suggestions:[]}))
      .then(care=>{
        dailyPromptLoading=false
        if(day===today&&bridge.isCurrent?.()&&!activePrompt&&!document.querySelector('dialog[open], #mainModal.open'))showDailyHomePrompt(day,care)
      })
    return true
  }
  function showDailyHomePrompt(day,care){
    const schedule=getSchedule(day)
    const off=schedule.first==null&&(schedule.settings.off||new Date(day+'T12:00:00').getDay()===0)
    const catalog=homeRotation.flatMap(([room])=>['light','deep'].flatMap(mode=>roomCatalog(room,mode).flatMap(group=>group.tasks)))
    const candidates=()=>{
      const current=getSchedule(day),checks=current.settings.checks||{}
      const personal=[]
      const choice=(id,area,title,duration,preferredStart,extra={})=>{
        if(checks[title]||state.bookings.some(row=>row.date===day&&(row.catalogId===id||row.id===id||extra.careKey&&row.careKey===extra.careKey)))return
        personal.push({id,room:'Perso',area,title,duration,preferredStart,priority:'Prioritaire',...extra})
      }
      const [admin,sport,prep]=current.morning.blocks
      choice('routine-admin','Routine du matin','Mails et formations',20,admin.start)
      choice('routine-sport','Routine du matin','Séance de sport',20,sport.start,{sport:bridge.sport(day)})
      choice('routine-douche-matin','Routine du matin','Douche du matin',10,prep.start)
      choice('routine-soin-matin','Routine du matin','Soins du matin',Number(care.routines?.find(r=>r.moment==='Matin')?.minutes)||10,prep.start+10)
      choice('routine-maquillage','Routine du matin','Maquillage',10,prep.start+20)
      const evening=current.evening.blocks.find(block=>block.type==='evening-routine')
      if(evening){
        choice('routine-douche-soir','Routine du soir','Douche',10,evening.start,{lateRoutine:true})
        choice('routine-soin-soir','Routine du soir','Soins',Number(care.routines?.find(r=>r.moment==='Soir')?.minutes)||10,evening.start+10,{lateRoutine:true})
        choice('routine-hydratation','Routine du soir','Hydratation',10,evening.start+20,{lateRoutine:true})
      }
      for(const {key,variants} of care.suggestions||[]){
        for(const [title,duration] of variants)choice('soin-'+key+'-'+title,'Soins personnels',title,duration,undefined,{careKey:key,priority:'À faire'})
      }
      for(const task of adminSchedule().filter(item=>item.date===day&&!item.filming)){
        choice(task.id,'Administratif',task.title,Number.isFinite(task.end)?task.end-task.start:30,task.start)
      }
      const home=dailyHomeSuggestions(catalog,state.bookings,state.completed,bridge.journal(),day,off)
      const robots=[['Cuisine',1305],['Salon',1307]].flatMap(([room,start])=>{
        const title='Roborock · '+room,id='robot-'+room
        return checks[title]||state.bookings.some(row=>row.date===day&&row.catalogId===id)?[]:
          [{id,room,area:'Roborock',title,duration:2,preferredStart:start,priority:'À faire'}]
      })
      const proposals=[...personal,...home,...robots]
      for(const task of current.settings.replanTasks||[]){
        if(state.homeCatalog?.removed?.[task.id]||checks[task.title]||dateOnly(state.completed[task.id])===day||
          state.bookings.some(row=>(row.date===day||row.done&&dateOnly(row.completedAt)===day)&&
            (sameDailyTask(row,task)||row.careKey&&row.careKey===task.careKey)))continue
        if(!proposals.some(row=>sameDailyTask(row,task)||row.careKey&&row.careKey===task.careKey&&homeTaskName(row.title)===homeTaskName(task.title)))proposals.push(task)
      }
      return proposals
    }
    const tasks=candidates()
    const selected=new Set()
    const dialog=add(document.body,'dialog','')
    dialog.className='emma-daily-home-dialog'
    dialog.setAttribute('aria-labelledby','emma-daily-home-title')
    const style=add(dialog,'style',`
      .emma-daily-home-dialog{position:fixed;inset:0;margin:auto;padding:0;width:min(910px,94vw);max-height:90dvh;border:1px solid #d9798c;border-radius:22px;background:#fff9f6;color:#292629;box-shadow:0 24px 60px #50323c35;font-family:Nunito,sans-serif;overflow:hidden}
      .emma-daily-home-dialog::backdrop{background:#49323b55;backdrop-filter:blur(2px)}
      .emma-daily-home-layout{display:flex;flex-direction:column;max-height:89dvh}
      .emma-daily-home-head{position:relative;padding:23px 26px 15px}
      .emma-daily-home-head h2{color:#d9798c;font:700 clamp(25px,4vw,36px) 'Cormorant Garamond',serif;padding-right:25px;margin:0 0 5px}
      .emma-daily-home-head p{color:#766d71;font-size:13px;margin:0}
      .emma-daily-home-close{position:absolute;right:17px;top:17px;border:none;background:none;color:#766d71;font-size:25px;cursor:pointer}
      .emma-daily-home-body{display:grid;grid-template-columns:175px minmax(0,1fr);gap:12px;padding:0 20px 14px;min-height:0;overflow:hidden;flex:1}
      .emma-daily-home-zones,.emma-daily-home-list{border:1px solid #e8d8de;border-radius:14px;background:#ffffffa8;padding:12px;overflow:auto;min-height:0}
      .emma-daily-home-zones h3,.emma-daily-home-room h3{font:700 22px 'Cormorant Garamond',serif;margin:0 0 8px;color:#292629}
      .emma-daily-home-zone{display:flex;align-items:center;gap:8px;width:100%;margin:0 0 7px;padding:9px 10px;text-align:left;border:1px solid transparent;border-radius:10px;font:700 12px Nunito,sans-serif;color:#292629;background:color-mix(in srgb,var(--room) 17%,white);cursor:pointer}
      .emma-daily-home-zone:hover,.emma-daily-home-zone:focus-visible{border-color:var(--room)}
      .emma-daily-home-dot{width:11px;height:11px;flex:none;border-radius:50%;background:var(--room)}
      .emma-daily-home-count{margin-left:auto;font-variant-numeric:tabular-nums}
      .emma-daily-home-room{margin-bottom:20px;scroll-margin-top:8px}
      .emma-daily-home-room h3{display:flex;align-items:center;gap:8px}
      .emma-daily-home-category{margin:8px 0;border:1px solid #eadfe2;border-radius:10px;overflow:hidden}
      .emma-daily-home-category h4{margin:0;padding:7px 10px;background:color-mix(in srgb,var(--room) 12%,white);font-size:13px}
      .emma-daily-home-task{display:grid;grid-template-columns:17px minmax(0,1fr) auto 45px;gap:8px;align-items:center;padding:9px 10px;border-top:1px solid #f0e5e8;cursor:pointer;font-size:12px}
      .emma-daily-home-task input{accent-color:#79a384;width:16px;height:16px;margin:0}
      .emma-daily-home-task small{white-space:nowrap;text-align:right;font-size:11px;color:#766d71}
      .emma-daily-home-priority{padding:3px 7px;border-radius:10px;background:#f8ead8;color:#946328;font-size:10px;white-space:nowrap}
      .emma-daily-home-priority.urgent{background:#f7e1e5;color:#bf5e70}
      .emma-daily-home-foot{border-top:1px solid #eadde1;padding:13px 20px 16px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;background:#fff9f6}
      .emma-daily-home-total{font-weight:800;font-size:15px;color:#bf5e70}
      .emma-daily-home-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}
      .emma-daily-home-chips span{background:color-mix(in srgb,var(--room) 17%,white);border-radius:8px;padding:4px 8px;font-size:11px}
      .emma-daily-home-buttons{display:flex;gap:8px;align-items:center}
      .emma-daily-home-buttons button{padding:9px 13px;border-radius:11px;font-size:12px;white-space:nowrap}
      .emma-daily-home-feedback{grid-column:1/-1;color:#bf5e70;font-size:12px;margin:0}
      @media(max-width:600px){.emma-daily-home-dialog{width:95vw;max-height:94dvh;border-radius:16px}.emma-daily-home-layout{max-height:93dvh}.emma-daily-home-head{padding:15px}.emma-daily-home-body{display:flex;flex-direction:column;padding:0 10px 10px;gap:7px}.emma-daily-home-zones{display:flex;align-items:center;gap:6px;overflow-x:auto;flex:none;padding:7px}.emma-daily-home-zones h3{display:none}.emma-daily-home-zone{flex:none;width:auto;margin:0;padding:6px 8px}.emma-daily-home-list{flex:1;padding:8px}.emma-daily-home-task{grid-template-columns:16px minmax(0,1fr) auto;gap:5px;padding:9px 7px}.emma-daily-home-priority{grid-column:2;grid-row:2;justify-self:start}.emma-daily-home-task small{grid-column:3;grid-row:1/3}.emma-daily-home-foot{grid-template-columns:1fr;padding:10px;gap:6px}.emma-daily-home-buttons{justify-content:flex-end}}
      `)
    const layout=add(dialog,'div','');layout.className='emma-daily-home-layout'
    const head=add(layout,'div','');head.className='emma-daily-home-head'
    const heading=add(head,'h2','Aujourd’hui tu devrais faire :');heading.id='emma-daily-home-title'
    add(head,'p','Choisis les tâches à intégrer à ton planning.')
    const dismiss=()=>closePlanningPrompt()
    const close=button(head,'×',dismiss);close.className='emma-daily-home-close';close.setAttribute('aria-label','Fermer')
    const body=add(layout,'div','');body.className='emma-daily-home-body'
    const zones=add(body,'nav','');zones.className='emma-daily-home-zones';zones.setAttribute('aria-label','Zones')
    add(zones,'h3','Zones')
    const list=add(body,'div','');list.className='emma-daily-home-list'
    const grouped=new Map()
    for(const task of tasks){
      if(!grouped.has(task.room)) grouped.set(task.room,new Map())
      const categories=grouped.get(task.room)
      if(!categories.has(task.area)) categories.set(task.area,[])
      categories.get(task.area).push(task)
    }
    const counts=new Map(),checksByTask=new Map()
    for(const [room,categories] of grouped){
      const color=cardRoomColors[room]||'#d9798c'
      const section=add(list,'section','');section.className='emma-daily-home-room';section.style.setProperty('--room',color)
      const zone=button(zones,'',()=>section.scrollIntoView({block:'start',behavior:'smooth'}));zone.className='emma-daily-home-zone';zone.style.setProperty('--room',color)
      add(zone,'span','').className='emma-daily-home-dot';add(zone,'span',room)
      const count=add(zone,'span','(0)');count.className='emma-daily-home-count';counts.set(room,count)
      const title=add(section,'h3','');add(title,'span','').className='emma-daily-home-dot';add(title,'span',room)
      for(const [area,rows] of categories){
        const cat=add(section,'div','');cat.className='emma-daily-home-category';add(cat,'h4',area)
        for(const task of rows){
          const row=add(cat,'label','');row.className='emma-daily-home-task'
          const check=add(row,'input','');check.type='checkbox'
          add(row,'span',task.title)
          const badge=add(row,'span',task.priority);badge.className='emma-daily-home-priority'+(task.priority==='Prioritaire'?' urgent':'')
          add(row,'small',task.duration+' min')
          checksByTask.set(task.id,check)
          check.onchange=()=>{
            if(check.checked){
              if(task.careKey)for(const other of tasks.filter(item=>item.careKey===task.careKey&&item.id!==task.id)){selected.delete(other.id);if(checksByTask.has(other.id))checksByTask.get(other.id).checked=false}
              selected.add(task.id)
            }else selected.delete(task.id)
            update()
          }
        }
      }
    }
    if(!tasks.length)add(list,'p','Tout est à jour pour aujourd’hui.')
    const foot=add(layout,'div','');foot.className='emma-daily-home-foot'
    const summary=add(foot,'div','')
    const total=add(summary,'div','');total.className='emma-daily-home-total'
    const chips=add(summary,'div','');chips.className='emma-daily-home-chips'
    const actions=add(foot,'div','');actions.className='emma-daily-home-buttons'
    button(actions,'Plus tard',dismiss)
    const create=button(actions,'Créer les blocs',()=>{
      if(!bridge.isCurrent?.()||day!==new Date().toLocaleDateString('sv-SE')){dismiss();return}
      const fresh=candidates()
      const chosen=fresh.filter(task=>selected.has(task.id))
      if(chosen.length!==selected.size){feedback.textContent='Le planning a changé. Ferme et rouvre les suggestions pour actualiser les tâches.';return}
      const bounds=available(day,getSchedule(day))
      const result=planDailyHomeBlocks(chosen,bounds,day)
      if(result.unplaced.length){feedback.textContent='Pas assez de temps libre pour : '+result.unplaced.join(', ')+'. Décoche quelques tâches puis réessaie.';return}
      if(!result.records.length)return
      state.bookings.push(...result.records)
      dayState(day).dailySelectionPromptSeen=true
      save();dismiss();date=day;viewMode='day';render()
    });create.className='btn bd'
    const feedback=add(foot,'p','');feedback.className='emma-daily-home-feedback';feedback.setAttribute('role','status')
    function update(){
      const chosen=tasks.filter(task=>selected.has(task.id))
      const totals=new Map()
      for(const task of chosen){const item=totals.get(task.room)||{count:0,duration:0};item.count++;item.duration+=task.duration;totals.set(task.room,item)}
      for(const [room,count] of counts)count.textContent='('+(totals.get(room)?.count||0)+')'
      total.textContent=chosen.length+' tâche'+(chosen.length===1?'':'s')+' sélectionnée'+(chosen.length===1?'':'s')+' · '+chosen.reduce((sum,task)=>sum+task.duration,0)+' min'
      chips.replaceChildren()
      for(const [room,item] of totals){const chip=add(chips,'span',room+' · '+item.duration+' min');chip.style.setProperty('--room',cardRoomColors[room]||'#d9798c')}
      create.textContent='Créer '+totals.size+' bloc'+(totals.size===1?'':'s')
      create.disabled=!chosen.length
      feedback.textContent=''
    }
    update()
    dialog.oncancel=event=>{event.preventDefault();dismiss()}
    activePrompt=dialog
    try{dialog.showModal()}catch{closePlanningPrompt();return false}
    dayState(day).dailySelectionPromptSeen=true
    save()
    return true
  }

  function closePlanningPrompt() {
    activePrompt?.close()
    activePrompt?.remove()
    activePrompt = undefined
  }

  function maybePrompt() {
    const now = new Date()
    if (document.hidden || !bridge.isCurrent?.() || !rotationReady || activePrompt ||
      document.querySelector('dialog[open], #mainModal.open')) return
    const currentDay=now.toLocaleDateString('sv-SE')
    if(currentDay!==today){if(date===today)date=currentDay;today=currentDay;render()}
    if(dailyPromptLoading||(!dayState(today).dailySelectionPromptSeen&&openDailyHomePrompt())) return
    if(!container.closest('#hubPage')?.getClientRects().length) return
    try { promptUntil = Math.max(promptUntil, Number(localStorage.getItem(promptKey)) || 0) } catch {}
    if (now.getTime() < promptUntil) return
    const minute = now.getHours() * 60 + now.getMinutes()
    const schedule = scheduleBlocks(getSchedule(today))
    const prompt = choosePlanningPrompt(minute, schedule.filter(block =>
      !acceptedBlocks.has(block.start + ':' + block.room)), type => !bridge.hasMeal || bridge.hasMeal(today, type))
    if (!prompt) return

    const dialog = add(document.body, 'dialog', '')
    dialog.className = 'emma-planning-prompt'
    const heading = add(dialog, 'h2', prompt.title || 'Tu en es où ?')
    heading.id = 'emma-planning-prompt-title'
    dialog.setAttribute('aria-labelledby', heading.id)
    const { block, type } = prompt
    if (block) add(dialog, 'p', 'Tu avais prévu ' + block.room + ' jusqu’à ' + clock(block.end) + '.')
    const actions = add(dialog, 'div', '')
    actions.className = 'emma-planning-prompt-actions'
    const finish = action => {
      promptUntil = Date.now() + 30 * 60 * 1000
      try { localStorage.setItem(promptKey, String(promptUntil)) } catch {}
      closePlanningPrompt()
      action?.()
    }
    if (block) {
      button(actions, 'Voir les tâches', () => finish(() => {
        const id = block.start + ':' + block.room
        acceptedBlocks.add(id)
        date = today
        viewMode = 'day'
        hourlyView = false
        openRoomGroups.add(today + ':' + id)
        render()
        const card = [...container.querySelectorAll('[data-room-prompt]')].find(node => node.dataset.roomPrompt === id)
        const details = card?.querySelector('details')
        if (details) details.open = true
        card?.scrollIntoView({ block: 'center' })
      })).className = 'btn bd'
    } else {
      button(actions, 'Écrire', () => finish(() => bridge.openMeal(today, type))).className = 'btn bd'
      if (bridge.photoMeal) button(actions, 'Photo', () => finish(bridge.photoMeal))
    }
    button(actions, 'Plus tard', () => finish())
    dialog.oncancel = event => { event.preventDefault(); finish() }
    activePrompt = dialog
    dialog.showModal()
  }

  render()
  void sync?.flush(true)
  return {
    maybePrompt,
    closePlanningPrompt,
    refresh() { render(); void sync?.flush() },
    sync() { void sync?.flush(true); if (state.calendarKey) void publishCalendar() },
  }
}
