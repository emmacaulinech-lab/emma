const normalized = value => String(value || '').normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

function hour(value) {
  const match = /^(\d{1,2})\s*[:h]\s*(\d{2})$/i.exec(String(value || '').trim())
  if (!match || +match[1] > 23 || +match[2] > 59) return ''
  return match[1].padStart(2, '0') + ':' + match[2]
}
const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

// A screenshot can cover only part of the day. Keep appointments outside the
// import and match exact slots first when a client has multiple appointments.
export function reconcilePlanity(blocks, rows, createId) {
  const byClient = new Map()
  const planity = block => block.source === 'planity' || block.typeElement === 'planity'
  for (const row of rows) {
    if (normalized(row?.praticien) !== 'emma') continue
    const name = String(row.nom || '').trim(), service = String(row.prestation || '').trim()
    const start = hour(row.heure_debut), end = hour(row.heure_fin)
    if (!normalized(name) || !start || !end || end <= start) continue
    const key = normalized(name)
    if (!byClient.has(key)) byClient.set(key, new Map())
    byClient.get(key).set(start, {name, service, start, end})
  }
  const replacements = new Map(), removed = new Set(), added = []
  for (const [client, slots] of byClient) {
    const existing = blocks.filter(block => planity(block) &&
      normalized((block.customNom || block.nom || '').split(' — ')[0]) === client)
    const remaining = new Set(existing)
    const matches = new Map()
    const take = (slot, block) => { matches.set(slot, block); remaining.delete(block) }
    for (const slot of slots.values()) {
      const match = existing.find(b => remaining.has(b) && hour(b.heureDebut) === slot.start)
      if (match) take(slot, match)
    }
    for (const slot of slots.values()) {
      if (matches.has(slot)) continue
      const sameService = [...remaining].filter(b =>
        normalized((b.customNom || b.nom || '').split(' — ').slice(1).join(' — ')) === normalized(slot.service))
      const match = sameService.sort((a,b) => Math.abs(minutes(hour(a.heureDebut))-minutes(slot.start)) -
        Math.abs(minutes(hour(b.heureDebut))-minutes(slot.start)))[0] ||
        (existing.length === 1 && slots.size === 1 ? existing[0] : null)
      if (match) take(slot, match)
    }
    for (const slot of slots.values()) {
      const prior = matches.get(slot)
      const title = slot.name + (slot.service ? ' — ' + slot.service : '')
      const next = {...(prior || {id:createId(), couleurOverride:'#e87a9a', iconOverride:'💅'}),
        nom:title, customNom:title, heureDebut:slot.start, heureFin:slot.end,
        duree:minutes(slot.end)-minutes(slot.start), source:'planity', verrouille:true}
      if (prior) replacements.set(prior, next)
      else added.push(next)
    }
    for (const prior of remaining) {
      // Only remove proven duplicates: same client and start time.
      if (existing.some(other => other !== prior && !remaining.has(other) &&
        hour(other.heureDebut) === hour(prior.heureDebut))) removed.add(prior)
    }
  }
  return blocks.filter(block => !removed.has(block)).map(block => replacements.get(block) || block).concat(added)
}
