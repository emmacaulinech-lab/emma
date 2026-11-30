function element(root, tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  root.append(node)
  return node
}

function button(root, label, action) {
  const node = element(root, 'button', label)
  node.type = 'button'
  node.className = 'btn bg bsm'
  node.onclick = action
  return node
}

export function selectSport(day, history, sore, treadmill) {
  if (sore) return 'posture'
  const past = history.filter(item => item.date <= day).sort((a, b) => b.date.localeCompare(a.date))
  const latest = past[0]
  if (latest?.date === day) return latest.objectif || 'posture'
  const dayNumber = Date.parse(day + 'T12:00:00Z') / 86400000
  const recentGlutes = past.some(item => (item.objectif === 'fessiers' || item.objectifs?.includes('fessiers')) &&
    dayNumber - Date.parse(item.date + 'T12:00:00Z') / 86400000 < 2)
  if (!recentGlutes) return 'fessiers'
  if (latest?.objectif !== 'taille') return 'taille'
  return treadmill ? 'tapis' : 'posture'
}

export async function completeNutritionQuantities(items, estimate, normalize) {
  const missing = items.flatMap((item, index) =>
    item.quantite && item.unite ? [] : [{ ...item, index }])
  if (!missing.length) return items

  const estimates = await estimate(missing)
  const byIndex = new Map(estimates.map(item => [item?.index, item]))
  return items.map((item, index) => {
    if (item.quantite && item.unite) return item
    const suggested = normalize(byIndex.get(index) || {})
    if (!item.quantite && item.unite && suggested.unite &&
        item.unite.toLowerCase() !== suggested.unite.toLowerCase()) return item
    return { ...item, quantite: item.quantite || suggested.quantite, unite: item.unite || suggested.unite }
  })
}

const mealTypes = [
  ['petit-dejeuner', '☕', 'Petit-déjeuner'],
  ['dejeuner', '🥗', 'Déjeuner'],
  ['collation', '🍓', 'Collation'],
  ['diner', '🍽️', 'Dîner'],
]

const foodDrawings = [
  [/pancake|crepe|gaufre/, '🥞'],
  [/wrap|tortilla|taco/, '🌯'],
  [/sandwich|tartine|toast/, '🥪'],
  [/pizza/, '🍕'],
  [/pate[s]? |spaghetti|penne|tagliatelle|lasagne/, '🍝'],
  [/soupe|veloute|bouillon/, '🥣'],
  [/salade|crudite/, '🥗'],
  [/riz|risotto/, '🍚'],
  [/oeuf|omelette/, '🍳'],
  [/poulet|dinde/, '🍗'],
  [/poisson|saumon|cabillaud/, '🐟'],
  [/cookie|biscuit|chocolat/, '🍪'],
  [/gateau|brownie|muffin/, '🧁'],
  [/croissant|viennoiserie|brioche/, '🥐'],
  [/yaourt|skyr|fromage blanc/, '🥣'],
  [/pomme|poire|banane|fraise|fruit/, '🍎'],
  [/jus|soda|sirop/, '🧃'],
]
const plainFood = value => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe')
const foodNames = meal => (Array.isArray(meal.aliments) ? meal.aliments : []).map(item => typeof item === 'string' ? item : item?.nom).filter(Boolean)
const validDrawing = value => /^\p{Extended_Pictographic}\uFE0F?$/u.test(value || '')

export function mealDrawing(meal, fallback = '🍽️') {
  if (validDrawing(meal.emoji)) return meal.emoji
  const title = plainFood(meal.nom || meal.name)
  const ingredients = plainFood(foodNames(meal).join(' '))
  return foodDrawings.find(([pattern]) => pattern.test(title))?.[1] ||
    foodDrawings.find(([pattern]) => pattern.test(ingredients))?.[1] || fallback
}

export function nextMealIdea(meals, hour) {
  if (!meals.length || meals.some(meal => meal.type === 'diner')) return null
  let type = 'diner'
  if (hour < 11 && !meals.some(meal => meal.type === 'petit-dejeuner')) type = 'petit-dejeuner'
  else if (hour < 15 && !meals.some(meal => meal.type === 'dejeuner')) type = 'dejeuner'
  else if (hour >= 15 && hour < 18 && !meals.some(meal => meal.type === 'collation')) type = 'collation'

  const sweet = meals.some(meal => /\b(soda|bonbon|cookie|gateau|brownie|nutella|sirop|viennoiserie|brioche|croissant|compote sucree|yaourt sucre|jus de fruit)/.test(
    plainFood([meal.nom, ...foodNames(meal)].join(' '))))
  const alternatives = {
    'petit-dejeuner': [['Tartines et œufs brouillés', '🍳'], ['Tartine au fromage frais et œuf au plat', '🥪']],
    dejeuner: [['Wrap au poulet et carottes râpées', '🌯'], ['Riz au poulet et haricots verts', '🍚']],
    collation: [['Tartine au fromage frais', '🥪'], ['Œuf dur et tartine', '🥚']],
    diner: [['Poulet rôti, pommes de terre et haricots verts', '🍗'], ['Omelette aux herbes et pommes de terre', '🍳']],
  }
  const eaten = plainFood(meals.map(meal => [meal.nom, ...foodNames(meal)].join(' ')).join(' '))
  const [name, emoji] = alternatives[type][/poulet|wrap|fromage frais|oeufs brouilles/.test(eaten) ? 1 : 0]
  const reason = sweet
    ? 'Tu as noté quelque chose de sucré aujourd’hui. Si tu as envie de varier, voici une idée salée pour la suite.'
    : 'Si tu as faim plus tard, voici une idée pour ton prochain repas.'
  return { type, name, emoji, reason }
}

function foodIllustration(root, emoji) {
  const icon = element(root, 'span', emoji)
  icon.className = 'nutrition-food-art'
  icon.setAttribute('aria-hidden', 'true')
}

function recipeDetails(root, recipe, emoji) {
  const card = element(root, 'details', '')
  card.className = 'nutrition-recipe'
  element(card, 'summary', emoji + ' ' + recipe.name)
  if (recipe.reason) element(card, 'p', recipe.reason)
  if (recipe.ingredients?.length) {
    const list = element(card, 'ul', '')
    for (const ingredient of recipe.ingredients) element(list, 'li', ingredient)
  }
  if (recipe.steps?.length) {
    const list = element(card, 'ol', '')
    for (const step of recipe.steps) element(list, 'li', step)
  }
  return card
}

export function mountNutritionAdvice(root, bridge) {
  root.replaceChildren()
  element(root, 'h2', 'Qu’est-ce que je mange ?')
  const actions = element(root, 'div', '')
  actions.className = 'day-workspace-actions'
  const grid = element(root, 'div', '')
  grid.className = 'nutrition-meal-grid'
  const next = element(root, 'section', '')
  next.className = 'nutrition-next-card'
  const meals = bridge.todayMeals?.() || []
  const idea = nextMealIdea(meals, new Date().getHours())
  const hour = new Date().getHours()
  const suggestedType = idea?.type || (hour < 11 ? 'petit-dejeuner' : hour < 15 ? 'dejeuner' : hour < 18 ? 'collation' : 'diner')
  next.hidden = !idea && meals.some(meal => meal.type === 'diner')
  const result = element(root, 'section', '')
  result.className = 'nutrition-results'
  let request = 0

  async function suggest(type, emoji, label, personal = false) {
    const id = ++request
    result.replaceChildren()
    element(result, 'p', 'EMMA cherche des idées…')
    result.scrollIntoView?.({ block: 'nearest' })
    try {
      const ideas = await bridge.suggest(type, personal)
      if (id !== request) return
      result.replaceChildren()
      element(result, 'h3', personal ? 'Ton conseil IA · ' + label : 'Idées pour ' + label.toLowerCase())
      for (const idea of ideas) {
        const card = recipeDetails(result, idea, idea.emoji || emoji)
        button(card, 'J’ai mangé ça', () => bridge.log(type, idea))
      }
      if (!ideas.length) element(result, 'p', 'Aucune idée disponible. Réessaie ou ouvre tes recettes.')
    } catch (error) {
      if (id !== request) return
      result.replaceChildren()
      element(result, 'p', error.message || 'Suggestions indisponibles. Réessaie.')
    }
  }

  function manual(type, label) {
    request++
    result.replaceChildren()
    element(result, 'h3', 'Noter mon repas · ' + label)
    const form = element(result, 'form', '')
    const field = element(form, 'label', 'Ce que tu as mangé')
    const description = element(field, 'textarea', '')
    description.required = true
    description.maxLength = 2000
    description.rows = 3
    description.placeholder = 'Ex. un wrap au poulet, un œuf et un peu de mayo'
    const status = element(form, 'p', '')
    status.setAttribute('role', 'status')
    const analyze = element(form, 'button', 'Analyser mon plat')
    analyze.type = 'submit'
    analyze.className = 'btn bd'
    button(form, 'Saisir les ingrédients à la main', () => {
      request++
      analyze.disabled = false
      status.textContent = ''
      bridge.log(type, { name: description.value.trim(), items: [] })
    })
    form.onsubmit = async event => {
      event.preventDefault()
      const text = description.value.trim()
      if (!text || analyze.disabled) return
      const id = ++request
      analyze.disabled = true
      status.textContent = 'EMMA prépare une fiche à vérifier…'
      try {
        const idea = await bridge.analyze(type, text)
        if (id !== request) return
        status.textContent = ''
        bridge.log(type, idea)
      } catch (error) {
        if (id === request) status.textContent = error.message || 'Analyse indisponible. Réessaie ou saisis les ingrédients à la main.'
      } finally {
        analyze.disabled = false
      }
    }
    description.focus()
  }

  for (const [type, emoji, label] of mealTypes) {
    const card = element(grid, 'section', '')
    card.className = 'nutrition-meal-card'
    card.dataset.meal = type
    const logged = meals.filter(meal => meal.type === type)
    if (!logged.length) foodIllustration(card, emoji)
    element(card, 'h3', label)
    for (const meal of logged) {
      const row = element(card, 'div', '')
      row.className = 'nutrition-food-row'
      foodIllustration(row, mealDrawing(meal, emoji))
      const details = element(row, 'div', '')
      element(details, 'strong', meal.nom || foodNames(meal).join(' · ') || 'Repas enregistré')
      if (meal.id && bridge.edit) button(details, 'Modifier', () => bridge.edit(meal))
    }
    const choices = element(card, 'div', '')
    choices.className = 'day-workspace-actions'
    button(choices, 'Me donner des idées', () => suggest(type, emoji, label))
    button(choices, 'Noter mon repas', () => manual(type, label))
  }

  if (!next.hidden) {
    const [, emoji, label] = mealTypes.find(([type]) => type === suggestedType)
    foodIllustration(next, idea?.emoji || emoji)
    const details = element(next, 'div', '')
    element(details, 'h3', 'Pour la suite · ' + label)
    if (idea) {
      element(details, 'strong', idea.name)
      element(details, 'p', idea.reason)
    }
    button(details, 'Me conseiller avec l’IA', () => suggest(suggestedType, emoji, label, true))
  }

  button(actions, 'Mes recettes', () => {
    request++
    result.replaceChildren()
    element(result, 'h3', 'Mes recettes')
    const recipes = bridge.recipes()
    if (!recipes.length) element(result, 'p', 'Tes recettes enregistrées apparaîtront ici.')
    for (const recipe of recipes) recipeDetails(result, recipe, recipe.emoji || '🍴')
    result.scrollIntoView?.({ block: 'nearest' })
  })
  button(actions, 'Mon historique', () => { request++; bridge.history() })
  button(actions, '🏃 Sport', () => { request++; bridge.sport() })
}
