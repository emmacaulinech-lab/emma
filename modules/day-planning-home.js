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
    const roomIndex=homeRotation.findIndex(item=>item[0]===room)
    const entries=homeRotation[roomIndex].slice(1).flatMap((groups,type)=>groups.flatMap((group,index)=>{
      const [area,...titles]=group.split('|')
      const [interval,...durations]=homeTaskTimings[roomIndex][type][index]
      return titles.map((title,i)=>{
        const originalMode=type?'deep':'light'
        const id=JSON.stringify([room,originalMode,area,title])
        return {id,room,mode:originalMode,area,title,duration:durations[i],interval,...state.homeCatalog?.edited?.[id]}
      })
    }))
    entries.push(...Object.values(state.homeCatalog?.added||{}).filter(task=>task.room===room))
    const groups=new Map()
    for(const task of entries){
      if(task.mode!==mode||state.homeCatalog?.removed?.[task.id]) continue
      if(!groups.has(task.area)) groups.set(task.area,[])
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

  function showHomeCatalog(parent) {
    const catalog=add(parent,'details','')
    catalog.open=catalogOpen
    catalog.ontoggle=()=>{if(catalog.isConnected) catalogOpen=catalog.open}
    add(catalog,'summary','Toutes les tâches Maison')
    const update=change=>{
      state.homeCatalog ||= {added:{},removed:{}}
      change(state.homeCatalog)
      state.homeCatalog.revision=crypto.randomUUID()
      save()
      render()
    }
    for(const [room] of homeRotation){
      const section=add(catalog,'details','')
      section.open=catalogRooms.has(room)
      section.ontoggle=()=>{
        if(!section.isConnected) return
        if(section.open) catalogRooms.add(room)
        else catalogRooms.delete(room)
      }
      add(section,'summary',room)
      const taskForm=(parent,existing,initialMode='light')=>{
        const form=add(parent,'details','')
        add(form,'summary',existing?'Modifier':'Ajouter une tâche')
        const area=input(form,'Zone','text',existing?.area||'')
        const title=input(form,'Tâche','text',existing?.title||'')
        const modeLabel=add(form,'label','Jour de planification ')
        const mode=add(modeLabel,'select','')
        add(mode,'option','Jour travaillé · léger').value='light'
        add(mode,'option','Jour off · nettoyage de fond').value='deep'
        mode.value=existing?.mode||initialMode
        const duration=input(form,'Durée active en minutes','number',String(existing?.duration||5))
        const interval=input(form,'Intervalle minimum en jours (0 = rotation)','number',String(existing?.interval??0))
        const feedback=add(form,'p','')
        feedback.setAttribute('role','status')
        button(form,'Enregistrer la tâche',()=>{
          const minutes=Number(duration.value),days=Number(interval.value)
          if(!area.value.trim()||!title.value.trim()||!Number.isInteger(minutes)||minutes<1||minutes>120||
            !Number.isInteger(days)||days<0||days>365){
            feedback.textContent='Renseigne la zone, la tâche, une durée de 1 à 120 minutes et un intervalle de 0 à 365 jours.'
            return
          }
          const id=existing?.id||crypto.randomUUID()
          const task={id,room,area:area.value.trim(),title:title.value.trim(),mode:mode.value,duration:minutes,interval:days}
          update(data=>{
            if(!existing||data.added?.[id]) (data.added||={})[id]=task
            else (data.edited||={})[id]=task
          })
        })
      }
      taskForm(section)
      for(const [mode,label] of [['light','Rangement léger'],['deep','Nettoyage de fond']]){
        add(section,'h4',label)
        for(const group of roomCatalog(room,mode)){
          add(section,'strong',group.area)
          const list=add(section,'ul','')
          for(const task of group.tasks){
            const row=add(list,'li',task.title+' · '+task.duration+' min · '+
              (mode==='deep'?'Jours off':'Jours travaillés')+(task.interval?' · au moins '+task.interval+' jours entre deux passages':' · en rotation'))
            taskForm(row,task,mode)
            button(row,'Supprimer',()=>{
              if(!confirm('Retirer « '+task.title+' » du catalogue et du planning à venir ?')) return
              update(data=>{
                (data.removed||={})[task.id]=true
                state.bookings=state.bookings.filter(item=>item.date<today||item.done||
                  item.catalogId!==task.id&&!(item.homeRotation&&item.room===room&&item.area===group.area&&item.title===task.title))
              })
            })
          }
        }
      }
    }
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
      const finish = !block.done && button(compact ? row : detail, 'Fait', () => {
        if (block.done) return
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
        save()
        render()
      })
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

  function renderDayCards(parent, schedule, day, settings) {
    const cards = add(parent, 'div', '')
    cards.className = 'day-workspace-cards'
    const blocks = schedule.some(block => block.type === 'lunch') ? schedule : [
      ...schedule, { start: 12 * 60 + 30, title: 'Déjeuner', type: 'lunch' },
    ].sort((a,b) => a.start-b.start)
    for (const block of blocks) {
      const card = add(cards, 'article', '')
      if (block.room) card.dataset.roomPrompt = block.start + ':' + block.room
      const color = block.color || cardRoomColors[block.room] ||
        ({ lunch:'#db9a62', dinner:'#b883aa', morning:'#8a85c2', 'evening-routine':'#7c9bbb' })[block.type]
      tint(card, { ...block, color })
      const duration = block.end == null ? null : Math.max(0, block.end - block.start)
      const meta = add(card, 'div', '')
      meta.className = 'day-workspace-card-meta'
      add(meta, 'small', duration == null ? clock(block.start) : interval(block))
      if (duration != null) {
        card.style.setProperty('--day-card-min-height', (64 + duration) + 'px')
        const hours = Math.floor(duration / 60)
        const minutes = duration % 60
        const label = hours ? hours + ' h' + (minutes ? ' ' + String(minutes).padStart(2, '0') : '') : minutes + ' min'
        add(meta, 'span', label)
      }
      if (block.type === 'lunch' || block.type === 'dinner') {
        const type = block.type === 'lunch' ? 'dejeuner' : 'diner'
        if (block.type === 'lunch') add(card, 'h3', block.title)
        else renderScheduleBlock(card, block, day, settings)
        const meals = bridge.mealSummary?.(day, type) || []
        for (const meal of meals) add(card, 'p', meal)
        if (bridge.openMeal && day <= today && day >= dateOffset(today, -6)) {
          const actions = add(card, 'div', '')
          actions.className = 'day-workspace-actions'
          button(actions, meals.length ? 'Ajouter au repas' : 'Noter mon repas', () => bridge.openMeal(day, type))
          if (day === today && bridge.photoMeal) button(actions, 'Prendre une photo', bridge.photoMeal)
        }
      } else {
        renderScheduleBlock(card, block, day, settings)
        if (block.clientName && bridge.openClientPayment && day <= today) {
          const service = block.title.slice(block.clientName.length).replace(/^\s*—\s*/, '')
          button(card, 'Encaisser', () => bridge.openClientPayment(day, block.clientName, service))
        }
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
        if(checks[task.title]||dateOnly(state.completed[task.id])===day||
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
