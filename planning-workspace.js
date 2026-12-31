(function () {
  'use strict';
  const homeModule = import('./modules/day-planning-home.js?v=53');
  const glowModule = import('./modules/day-planning-glow.js?v=36');
  syncAgendaVersJournal = async function (rows = agendaData, day = document.getElementById('agenda-date')?.value || new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Paris'})) {
    const account = userRef;
    if (!account || !chargementReussi || !Array.isArray(rows) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error('Planning indisponible pour cet import.');
    const {reconcilePlanity} = await import('./modules/planity-planning.mjs');
    if (account !== userRef) throw Error('Session modifiée.');
    ensureJournalData();
    const previous = DB.journal.planning[day] || [];
    const next = reconcilePlanity(previous, rows, genId);
    if (JSON.stringify(next) !== JSON.stringify(previous)) {
      DB.journal.planning[day] = next;
      if (!await sauvegarderChampSeul('journal', JSON.stringify(DB.journal))) {
        if (account === userRef && DB.journal.planning[day] === next) DB.journal.planning[day] = previous;
        throw Error('Le planning n’a pas pu être enregistré. Réessaie l’import.');
      }
    }
    if (account !== userRef) return;
    window.dispatchEvent(new Event('emma:planity-updated'));
    await synchroniserNotificationsPlanningEmma(day);
  };
  Promise.all([homeModule, glowModule]).then(([home, glow]) => {
    const oldPlanning = renderHubPlanningMini;
    const oldJournalDay = renderJAujourdhui;
    const oldNutrition = renderGlowNutrition;
    const oldHistory = renderHistoriqueNutritionGlow;

    const mounted = new WeakMap();
    let archivingOwner=null;
    function archiveMaisonOnce(cutoff){
      if(!currentUser||!userRef||!chargementReussi||!DB.journal||DB.journal.maisonCoupleVersion===1||archivingOwner===userRef)return;
      const owner=userRef,previous=DB.journal,next=home.archiveLegacyJournal(previous,cutoff);
      if(!next)return;
      archivingOwner=owner;
      // The versioned journal writer creates a new immutable snapshot; old source remains accessible.
      void saveJournalAfter(()=>{
        DB.journal=next;
        return ()=>{if(userRef===owner&&DB.journal===next)DB.journal=previous};
      }).then(()=>{
        if(userRef!==owner)return;
        if(document.getElementById('module-maison')?.style.display==='flex')renderMaisonModule();
      }).catch(error=>{
        if(userRef===owner){console.warn('Archives Maison : sauvegarde à réessayer',error);toast('Archives Maison : sauvegarde à réessayer. Les anciennes données sont conservées.');}
      }).finally(()=>{if(archivingOwner===owner)archivingOwner=null});
    }
    const refresh = () => {
      if (document.getElementById('hubPage')?.style.display === 'flex' ||
          document.getElementById('module-journal')?.style.display === 'flex') renderHubPlanningMini();
    };
    const calendarHost = location.hostname.endsWith('--emmacaulinech.netlify.app')
      ? location.origin : 'https://emmacaulinech.netlify.app';
    const calendarEndpoint = calendarHost + '/.netlify/functions/calendrier-emma';
    const plannedSportMinutes = 20;
    const labels = { fessiers: 'Fessiers', taille: 'Gainage et abdos', posture: 'Posture', tapis: 'Marche sur tapis' };

    const legacyNotificationSync = typeof synchroniserNotificationsPlanningEmma === 'function'
      ? synchroniserNotificationsPlanningEmma : null;
    let adminNotificationOwner;
    let adminNotifications = [];
    let adminNotificationSignature = '';
    let adminNotificationQueue = Promise.resolve();

    function syncAdminNotifications(items, force = false) {
      const user = currentUser;
      const owner = userRef;
      if (!user || !owner) return;
      if (adminNotificationOwner !== owner) {
        adminNotificationOwner = owner;
        adminNotificationSignature = '';
      }
      adminNotifications = items;
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const payload = JSON.stringify(items);
      if (!force && payload === adminNotificationSignature) return;
      adminNotificationSignature = payload;
      adminNotificationQueue = adminNotificationQueue.catch(() => {}).then(async () => {
        if (currentUser !== user || userRef !== owner) return;
        const now = new Date();
        const today = dateLocaleISO(now);
        const minute = now.getHours() * 60 + now.getMinutes();
        const store = owner.firestore;
        const collection = store.collection('emma_taches_notifications');
        const previous = await collection.where('userId', '==', user.uid)
          .where('source', '==', 'planning_admin').get();
        if (currentUser !== user || userRef !== owner) return;
        const known = new Map(previous.docs.map(doc => [doc.id, doc]));
        const batch = store.batch();
        for (const task of items) {
          const start = task.urgent ? (task.date === today ? Math.min(Math.max(minute + 2, 540), 1439) : 540) : task.start;
          if (task.date < today || (task.date === today && start <= minute) || !Number.isFinite(start)) continue;
          const id = user.uid + '_admin_' + encodeURIComponent(task.id);
          const old = known.get(id);
          known.delete(id);
          if (old?.data().envoyeeAt || old?.data().envoiEnCoursAt) continue;
          const heure = String(Math.floor(start / 60)).padStart(2, '0') + ':' + String(start % 60).padStart(2, '0');
          batch.set(collection.doc(id), {userId:user.uid, planningId:id, date:task.date, heure,
            rappelMinutes:0, titre:'EMMA · Admin', message:task.title, categorie:'journal',
            typeNotification:'admin', source:'planning_admin', url:'/emma/?module=journal'});
        }
        for (const doc of known.values()) {
          if (!doc.data().envoyeeAt && !doc.data().envoiEnCoursAt) batch.delete(doc.ref);
        }
        await batch.commit();
      }).catch(error => {
        adminNotificationSignature = '';
        console.warn('Notifications Admin indisponibles', error);
      });
    }

    if (legacyNotificationSync) synchroniserNotificationsPlanningEmma = async (...args) => {
      await legacyNotificationSync(...args);
      if (adminNotificationOwner === userRef) syncAdminNotifications(adminNotifications, true);
    };

    async function saveJournalAfter(change) {
      const ref = userRef;
      const undo = change();
      try {
        const saved = await EmmaJournalStorage.save(ref, DB.journal);
        if (!saved) throw Error('Sauvegarde indisponible.');
      } catch (error) {
        undo();
        throw error;
      }
    }

    function trainingFor(date, startOnly = false) {
      const groups = new Map();
      for (const student of DB.formations?.etudiantes || []) {
        const start = dateSessionFormation(student.dateFormation);
        const end = dateSessionFormation(student.dateFinFormation) || start;
        if (!start || (startOnly && date !== start) || date < start || date > end || student.archive === true ||
            /annul|aband/i.test(String(student.statut || ''))) continue;
        const title = getLabelFormation(student.formation) || 'Formation';
        groups.set(title, (groups.get(title) || 0) + 1);
      }
      return [...groups].map(([title, count]) => ({ title, count }));
    }

    async function readWeek(file, weekStart) {
      if (!file.type.startsWith('image/')) throw Error('Choisis une capture d’écran de ton planning.');
      const apiKey = localStorage.getItem('anthropic_key');
      if (!apiKey) throw Error('Renseigne ta clé IA pour analyser la capture Planity.');
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const response = await fetchIAAvecLoaderEmma('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'x-api-key':apiKey, 'anthropic-version':'2023-06-01',
          'anthropic-dangerous-direct-browser-access':'true' },
        body: JSON.stringify({ model:'claude-sonnet-4-6', max_tokens:8000, messages:[{
          role:'user', content:[
            { type:'image', source:{ type:'base64', media_type:file.type, data:base64 } },
            { type:'text', text:`Transcris la vue semaine Planity d’une seule collaboratrice. La capture provient de l’agenda d’Emma déjà filtré. Tous les blocs de rendez-vous visibles appartiennent donc à Emma, même si son nom, « Emma choisi(e) », le cadenas ou le symbole @ ne figurent pas sur le bloc. Ces mentions ne sont jamais des critères de sélection.
Premier jour de la semaine sélectionnée : ${weekStart}. Identifie chaque colonne par son en-tête de date, puis parcours chaque colonne de gauche à droite et de haut en bas. Compte d’abord séparément tous les blocs de rendez-vous de chaque colonne et vérifie que ta liste finale contient le même nombre par colonne.
Inclus chaque bloc client avec nom et horaires, quelle que soit sa couleur (rose, violet, vert foncé, etc.). Ignore les blocs gris de repos/indisponibilité, les cellules vides et les lignes de la grille. Garde les rendez-vous contigus comme entrées séparées. Si une prestation est tronquée, relève uniquement ce qui est lisible, ou laisse prestation vide. Ne supprime pas un rendez-vous lisible parce qu’une autre information est tronquée. N’invente aucun nom ni horaire. Lis les heures écrites sur le bloc et prends la date de l’en-tête de sa propre colonne.
Réponds uniquement par le tableau JSON exhaustif, trié par date et heure de début : [{"date":"AAAA-MM-JJ","debut":"HH:MM","fin":"HH:MM","nom":"Nom de la cliente","prestation":"Prestation lisible"}].` },
          ],
        }] }),
      });
      if (!response.ok) throw Error('Analyse Planity indisponible. Réessaie.');
      const result = await response.json();
      if (result.stop_reason === 'max_tokens') throw Error('L’analyse a été interrompue avant la fin. Réessaie avec une capture plus courte.');
      const raw = result.content?.map(item => item.text || '').join('').match(/\[[\s\S]*\]/)?.[0];
      if (!raw) throw Error('La capture n’a pas pu être lue.');
      const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
      const dates = new Set(Array.from({length:7}, (_, index) => {
        const day = new Date(weekStart + 'T12:00:00');
        day.setDate(day.getDate() + index);
        return dateLocaleISO(day);
      }));
      return JSON.parse(raw).filter(row => row && dates.has(row.date) && time.test(row.debut) && time.test(row.fin) &&
        row.debut < row.fin && typeof row.nom === 'string' && row.nom.trim())
        .sort((a, b) => a.date.localeCompare(b.date) || a.debut.localeCompare(b.debut));
    }

    function offerWeek(selected) {
      const dialog = document.createElement('dialog');
      dialog.className = 'day-workspace';
      const add = (tag, title, parent = dialog) => {
        const node = document.createElement(tag);
        node.textContent = title;
        parent.append(node);
        return node;
      };
      add('h3', 'Importer ma semaine Planity');
      const week = add('input', '', add('label', 'Premier jour de la semaine '));
      week.type = 'date';
      const monday = new Date(selected + 'T12:00:00');
      monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
      week.value = dateLocaleISO(monday);
      add('p', 'Dans Planity, sélectionne uniquement ton agenda et garde les dates visibles en haut de la capture.');
      const image = add('input', '', add('label', 'Capture de la semaine '));
      image.type = 'file';
      image.accept = 'image/*';
      const status = add('p', '');
      const list = add('ul', '');
      const analyze = add('button', 'Analyser la capture');
      const confirm = add('button', 'Confirmer les rendez-vous cochés');
      const close = add('button', 'Fermer');
      confirm.hidden = true;
      let reviewed = [];
      analyze.onclick = async () => {
        if (!image.files[0] || !week.value) return;
        analyze.disabled = true;
        confirm.hidden = true;
        list.replaceChildren();
        status.textContent = 'Analyse en cours…';
        try {
          const rows = await readWeek(image.files[0], week.value);
          reviewed = rows.map(row => {
            const label = add('label', '', add('li', '', list));
            const check = add('input', '', label);
            check.type = 'checkbox';
            check.checked = true;
            label.append(row.date + ' · ' + row.debut + '–' + row.fin + ' · ' + row.nom);
            return { row, check };
          });
          const counts = new Map();
          for (const row of rows) counts.set(row.date, (counts.get(row.date) || 0) + 1);
          const summary = [...counts].map(([day, count]) =>
            new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', {weekday:'short', day:'numeric'}) + ' : ' + count
          ).join(' · ');
          status.textContent = rows.length
            ? rows.length + ' rendez-vous détectés (' + summary + '). Compare avec Planity avant de confirmer.'
            : 'Aucun rendez-vous trouvé pour cette semaine.';
          confirm.hidden = !rows.length;
        } catch (error) {
          status.textContent = error.message;
        } finally {
          analyze.disabled = false;
        }
      };
      confirm.onclick = async () => {
        confirm.disabled = true;
        close.disabled = true;
        try {
          const {reconcilePlanity} = await import('./modules/planity-planning.mjs');
          const days = new Map();
          for (const {row, check} of reviewed) {
            if (!check.checked) continue;
            if (!days.has(row.date)) days.set(row.date, []);
            days.get(row.date).push({...row, praticien:'Emma', heure_debut:row.debut, heure_fin:row.fin});
          }
          await saveJournalAfter(() => {
            const previous = new Map();
            const journal = DB.journal;
            for (const [day, rows] of days) {
              previous.set(day, journal.planning[day]);
              journal.planning[day] = reconcilePlanity(journal.planning[day] || [], rows, genId);
            }
            return () => previous.forEach((blocks, date) => {
              if (blocks) journal.planning[date] = blocks;
              else delete journal.planning[date];
            });
          });
          dialog.close();
          refresh();
        } catch {
          status.textContent = 'L’import n’a pas pu être enregistré. Réessaie.';
          confirm.disabled = false;
          close.disabled = false;
        }
      };
      close.onclick = () => dialog.close();
      dialog.addEventListener('cancel', event => { if (confirm.disabled) event.preventDefault(); });
      dialog.addEventListener('close', () => dialog.remove());
      document.body.append(dialog);
      dialog.showModal();
    }

    function arrangeDashboard() {
      const grid = document.getElementById('hub-modules-grid');
      if (!grid || grid.classList.contains('refonte-dashboard')) return;
      const aside = document.createElement('aside');
      aside.className = 'refonte-sidebar';
      const shortcuts = document.createElement('div');
      shortcuts.className = 'refonte-shortcuts';
      aside.append(shortcuts);
      const add = (tag, text, parent, className) => {
        const node = document.createElement(tag);
        node.textContent = text;
        node.className = className || '';
        parent.append(node);
        return node;
      };
      const maison = add('button', 'Maison à deux', shortcuts, 'refonte-shortcut');
      maison.type = 'button';
      maison.onclick = () => goModule('maison');
      const compta = add('button', 'Ma compta', shortcuts, 'refonte-shortcut');
      compta.type = 'button';
      compta.onclick = () => goModule('compta');
      const portal = add('a', 'LIMAGECILS PRO ↗', shortcuts, 'refonte-shortcut');
      portal.href = document.getElementById('limagecils-portal')?.href ||
        'https://emmacaulinech-lab.github.io/limagecils-facturation/';

      const preview = (title, id, actionLabel, action) => {
        const card = add('section', '', aside, 'refonte-preview');
        add('h3', title, card);
        add('div', '', card, 'refonte-preview-content').id = id;
        const actionButton = add('button', actionLabel, card, 'btn bg bsm');
        actionButton.type = 'button';
        actionButton.onclick = action;
      };
      preview('Sport', 'refonte-sport-apercu', 'Ouvrir Sport', () => {
        initialiserGlowDuJour();
        if (!DB.glow.entrainement?.actif) {
          DB.glow.activite.tempsSportAuto = false;
          DB.glow.activite.tempsDisponible = plannedSportMinutes;
        }
        goModule('glow');
        renderGlowSport();
      });
      preview('Nutrition', 'refonte-nutrition-apercu', 'Qu’est-ce que je mange ?', () => {
        goModule('glow');
        renderGlowNutrition();
      });
      window.EmmaPersonalCare?.attachDashboard(aside);
      const spaces = document.createElement('details');
      spaces.className = 'refonte-spaces-menu';
      add('summary', 'Mes espaces', spaces);
      spaces.append(aside);
      grid.prepend(spaces);
      grid.classList.add('refonte-dashboard');
    }

    function refreshDashboardPreviews() {
      const day = dateLocaleISO();
      const workout = bilanSportJourGlow(day);
      const goal = glow.selectSport(day, historiqueSportV2Glow(), DB.glow?.activite?.etatSport === 'courbaturee',
        materielAutoriseGlow({materiel:['tapis_course']}));
      const meals = joursHistoriqueNutritionGlow().find(entry => entry.date === day)?.repas || [];
      const last = meals.at(-1);
      const dish = last?.nom || last?.aliments?.map(item => typeof item === 'string' ? item : item.nom).filter(Boolean).join(', ');
      const sportTitle = workout.minutes > 0 ? 'Sport aujourd’hui' : 'Séance du jour';
      const setPreview = (id, title, subtitle) => {
        const target = document.getElementById(id);
        if (!target) return;
        const heading = document.createElement('strong');
        heading.textContent = title;
        const detail = document.createElement('small');
        detail.textContent = subtitle;
        target.replaceChildren(heading, detail);
      };
      setPreview('refonte-sport-apercu', sportTitle,
        workout.minutes > 0 ? workout.minutes + ' min réalisées' : (labels[goal] || 'Sport') + ' · ' + plannedSportMinutes + ' min');
      setPreview('refonte-nutrition-apercu', meals.length ? meals.length + ' repas renseigné' + (meals.length > 1 ? 's' : '') : 'Aucun repas renseigné aujourd’hui',
        dish ? 'Dernier repas : ' + dish : 'Des idées adaptées à tes goûts et à ton historique');
    }

    renderHubPlanningMini = () => {
      if (!currentUser || !DB.journal) return oldPlanning();
      const wrap = document.getElementById('hub-planning-wrap');
      const mini = document.getElementById('hub-planning-mini');
      if (!wrap || !mini) return;
      arrangeDashboard();
      refreshDashboardPreviews();
      wrap.onclick = event => event.stopPropagation();
      wrap.onkeydown = event => event.stopPropagation();
      wrap.style.display = '';
      const inJournal = document.getElementById('module-journal')?.style.display === 'flex';
      const target = inJournal ? document.getElementById('jview-aujourdhui') : wrap;
      if (target && mini.parentElement !== target) target.replaceChildren(mini);
      const uid = currentUser.uid;
      if (mounted.get(mini)?.owner === userRef) return mounted.get(mini).refresh();
      const previous = mounted.get(mini)
      previous?.dispose()
      const owner = userRef
      const planningRef = owner.collection('modules').doc('planning_workspace')
      const isCurrent = () => currentUser?.uid === uid && userRef === owner
      const workspace = home.mountPlanningWorkspace(mini, {
        isCurrent,
        exchangePlanning: merge => owner.firestore.runTransaction(async transaction => {
          if (!isCurrent()) throw Error('Session modifiée.')
          const current = await transaction.get(planningRef)
          if (!isCurrent()) throw Error('Session modifiée.')
          const stored = current.exists ? current.data().data : '{}'
          const remote = JSON.parse(stored)
          const next = merge(remote)
          const data = JSON.stringify(next)
          if (data !== stored) transaction.set(planningRef, { data })
          return next
        }),
        uid,
        care:window.EmmaPersonalCare,
        journal: () => DB.journal,
        openHousehold: () => goModule('maison'),
        onHouseholdReady: archiveMaisonOnce,
        planning: day => DB.journal.planning?.[day] || [],
        formations: trainingFor,
        trainingStarts: day => trainingFor(day, true),
        syncAdminNotifications,
        calendarLink: (key, group) => calendarEndpoint.replace('https:', 'webcal:') + '?' +
          new URLSearchParams(group ? { key, group } : { key }),
        async publishCalendar(data) {
          if (currentUser?.uid !== uid) throw Error('Reconnecte-toi.');
          const token = await currentUser.getIdToken();
          const response = await fetch(calendarEndpoint, {
            method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + token},
            body:JSON.stringify(data),
          });
          if (!response.ok) throw Error('Calendrier indisponible.');
        },
        importPlanity: offerWeek,
        openClientPayment(day, name, service) {
          if (!window.emmaOpenMicroPayment?.({ day, name, service })) toast('La caisse Micro est indisponible. Vérifie ta connexion.');
        },
        hasMeal(day, type) {
          return datesSaisieNutritionGlow().includes(day) &&
            (nutritionJourSaisieGlow(day).repas || []).some(meal => meal.type === type);
        },
        mealSummary(day, type) {
          if (!datesSaisieNutritionGlow().includes(day)) return [];
          return (nutritionJourSaisieGlow(day).repas || []).filter(meal => meal.type === type)
            .map(meal => meal.nom || (meal.aliments || []).map(item => typeof item === 'string' ? item : item.nom).filter(Boolean).join(' · '))
            .filter(Boolean);
        },
        openMeal(day, type) {
          goModule('glow');
          renderGlowNutrition();
          ouvrirConsommationV2Glow(type, null, day);
        },
        photoMeal: prendreRepasPhotoDepuisHub,
        async prioritize(tasks) {
          if (!localStorage.getItem('anthropic_key')) return [];
          const result = await demanderJSONNutritionGlow(
            'Classe ces tâches Maison déjà sélectionnées par priorité, selon la dernière date de réalisation. ' +
            'Garde uniquement les identifiants fournis et réponds avec {"order":["id"]}. ' + JSON.stringify(tasks),
            'EMMA classe tes tâches Maison…');
          const known = new Set(tasks.map(item => item.id));
          return Array.isArray(result.order) ? [...new Set(result.order.filter(id => known.has(id)))] : [];
        },
        async removeAppointment(date, ids) {
          await saveJournalAfter(() => {
            const planning = DB.journal.planning;
            const before = planning[date] || [];
            const selected = new Set(ids);
            const after = before.filter(block => !selected.has(block.id) || !estRendezVousPlanningEmma(block));
            if (after.length === before.length) return () => {};
            planning[date] = after;
            return () => {
              const current = planning[date] || [];
              if (current === after) planning[date] = before;
              else {
                const currentIds = new Set(current.map(block => block.id));
                const removed = before.filter(block => !after.includes(block) && !currentIds.has(block.id));
                planning[date] = [...current, ...removed];
              }
            };
          });
        },
        async addAppointment(date, details) {
          await saveJournalAfter(() => {
            const planning = DB.journal.planning;
            const previous = planning[date];
            const before = previous || [];
            if (home.readDayAppointments(before).clients.concat(home.readDayAppointments(before).personal)
              .some(item => item.start < strToMin(details.heureFin) && item.end > strToMin(details.heureDebut))) {
              throw Error('Ce créneau chevauche déjà un rendez-vous.');
            }
            const appointment = {
              ...details, id:genId(), nom:details.customNom, rendezVous:true, flexible:false,
              verrouille:true, iconOverride:'📌', categorie:'rdv',
            };
            planning[date] = [...before, appointment];
            return () => { planning[date] = (planning[date] || []).filter(item => item !== appointment); };

          });
        },
        sport(day) {
          const goal = glow.selectSport(day, historiqueSportV2Glow(), DB.glow?.activite?.etatSport === 'courbaturee',
            materielAutoriseGlow({materiel:['tapis_course']}));
          return {goal, label:labels[goal] || 'Sport'};
        },
        openSport(sport) {
          if (DB.glow.entrainement?.actif) { goModule('glow'); renderGlowSport(); return; }
          if (sport.goal !== 'tapis') {
            commencerSportPlanningAutoEmma({duree:plannedSportMinutes,data:{zones:[sport.goal]}}).catch(() => toast('Séance indisponible.'));
            return;
          }
          const custom = {
            id:'tapis_' + dateLocaleISO(), nom:'Marche sur tapis', objectif:'tapis', duree:plannedSportMinutes,
            exercices:[{exerciceId:'tapis_course_marche',tour:1}], tours:1,
            planTempsPersonnalise:[{exerciceIndex:0,dureeSecondes:plannedSportMinutes * 60,reposSecondes:0}],
          };
          glowSeancePreview=custom;
          goModule('glow');
          commencerSeance(custom.id).catch(() => toast('Séance indisponible.'));
        },
      });
      window.addEventListener('focus', workspace.sync)
      window.addEventListener('focus', workspace.maybePrompt)
      window.addEventListener('online', workspace.sync)
      document.addEventListener('visibilitychange', workspace.maybePrompt)
      mounted.set(mini, { owner, workspace, refresh() {
        workspace.refresh()
        queueMicrotask(workspace.maybePrompt)
      }, dispose() {
        window.removeEventListener('focus', workspace.sync)
        window.removeEventListener('focus', workspace.maybePrompt)
        window.removeEventListener('online', workspace.sync)
        document.removeEventListener('visibilitychange', workspace.maybePrompt)
        workspace.closePlanningPrompt()
      } })
      queueMicrotask(workspace.maybePrompt)
    };

    renderMaisonModule = function () {
      const page=document.querySelector('#module-maison .maison-page');
      if(!page)return;
      let root=page.querySelector('#maison-couple');
      if(!root){root=document.createElement('section');root.id='maison-couple';page.append(root);}
      for(const child of page.children)if(child!==root)child.style.display='none';
      const sticky=document.getElementById('maison-sticky-add');if(sticky)sticky.style.display='none';
      root.textContent='Chargement du planning Maison…';
      if(!currentUser||!DB.journal)return;
      renderHubPlanningMini();
      const instance=mounted.get(document.getElementById('hub-planning-mini'));
      if(instance?.owner===userRef)instance.workspace.showHousehold(root);
    };
    const oldJournalTasks=renderJTaches;
    renderJTaches=function(){
      oldJournalTasks.apply(this,arguments);
      const target=document.getElementById('jview-taches');
      if(target&&!target.querySelector('[data-maison-couple]')){
        const button=document.createElement('button');button.type='button';button.className='btn bd';button.dataset.maisonCouple='true';button.textContent='Maison à deux';button.onclick=()=>goModule('maison');target.prepend(button);
      }
    };
    if(document.getElementById('module-maison')?.style.display==='flex')renderMaisonModule();
    window.emmaPlanningRefonteActive = true;
    renderJAujourdhui = function () {
      if (!currentUser || !DB.journal) return oldJournalDay.apply(this, arguments);
      renderHubPlanningMini();
    };

    const oldHistoryJournal = renderJHistorique;
    renderJHistorique = function () {
      oldHistoryJournal.apply(this, arguments);
      if (!currentUser) return;
      const start = new Date((historiqueJourAffiche || dateLocaleISO()) + 'T12:00:00');
      start.setDate(start.getDate() - (start.getDay() + 6) % 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      const from = dateLocaleISO(start);
      const to = dateLocaleISO(end);
      const entries = home.readPlanningHistory(currentUser.uid).filter(item => item.date >= from && item.date < to);
      if (!entries.length) return;
      const history = document.getElementById('jview-historique');
      const section = document.createElement('section');
      section.className = 'refonte-preview';
      const title = document.createElement('h3');
      title.textContent = 'Fait dans le planning';
      section.append(title);
      const list = document.createElement('ul');
      for (const entry of entries) {
        const item = document.createElement('li');
        const date = new Date(entry.date + 'T12:00:00').toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short'});
        item.textContent = [date, entry.time, entry.title].filter(Boolean).join(' · ');
        list.append(item);
      }
      section.append(list);
      history.prepend(section);
      const empty = history.querySelector('.empty');
      if (empty?.textContent.trim() === 'Rien fait cette semaine') empty.remove();
    };

    window.addEventListener('emma:planity-updated', refresh);
    ouvrirMaisonDepuisHub = () => goModule('maison');

    renderHistoriqueNutritionGlow = function (date) {
      oldHistory(date);
      const root = document.getElementById('glow-content');
      root.querySelector('[onclick="renderPlanificationRepasGlow()"]')?.remove();
      const form = document.createElement('form');
      form.className = 'day-workspace-actions';
      form.setAttribute('aria-label', 'Ajouter un repas à l’historique');
      const addSelect = (label, entries) => {
        const field = document.createElement('label');
        field.textContent = label + ' ';
        const select = document.createElement('select');
        for (const [value, text] of entries) select.add(new Option(text, value));
        field.append(select);
        form.append(field);
        return select;
      };
      const dates = datesSaisieNutritionGlow();
      const day = addSelect('Jour du repas', dates.map(value => [
        value, new Date(value + 'T12:00:00').toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'}),
      ]));
      day.value = dates.includes(date) ? date : dates[0];
      const meal = addSelect('Repas', ['petit-dejeuner','dejeuner','collation','diner'].map(type => [
        type, getNomTypeRepasGlow(type),
      ]));
      const add = document.createElement('button');
      add.className = 'btn bd bsm';
      add.type = 'submit';
      add.textContent = 'Ajouter un repas';
      form.append(add);
      form.onsubmit = event => {
        event.preventDefault();
        ouvrirConsommationV2Glow(meal.value, null, day.value);
      };
      root.querySelector('h2')?.after(form);
    };
    function nutritionIdea(item) {
      const items = Array.isArray(item.ingredients) ? item.ingredients
        .map(i => normaliserIngredientConsommationGlow(i))
        .filter(i => typeof i.nom === 'string' && i.nom.trim())
        .map(i => ({ nom:i.nom.trim(), quantite:i.quantite, unite:i.unite })) : [];
      return {
        name:item.name, reason:item.reason, recipeId:item.recipeId,
        emoji:/^\p{Extended_Pictographic}\uFE0F?$/u.test(item.emoji || '') ? item.emoji : '',
        items, ingredients:items.map(i => [i.quantite, i.unite, i.nom].filter(Boolean).join(' ')),
        steps:Array.isArray(item.steps) ? item.steps.filter(step => typeof step === 'string') : [],
      };
    }

    const quantityInstructions =
      'Pour chaque ingrédient, donne une quantité numérique strictement positive et une unité concrète (g, ml, pièce, cuillère à café…). ' +
      'Garde les quantités explicites. Pour les autres, estime une quantité culinaire plausible pour la recette décrite, pour une portion si rien ne précise le nombre. ' +
      'Jamais de quantité vide, null ou « au goût » dans les ingrédients. Les assaisonnements optionnels peuvent rester dans les étapes. ';
    async function prefillNutrition(item, type, description = '') {
      const idea = nutritionIdea(item);
      const items = await glow.completeNutritionQuantities(idea.items, async missing => {
        const result = await demanderJSONNutritionGlow(
          'Complète uniquement les quantités ou unités manquantes de cette recette. ' + quantityInstructions +
          'Pour toute unité déjà connue, donne la quantité dans cette même unité. Ne change ni l’ordre ni les index. ' +
          'Réponds en JSON {"ingredients":[{"index":0,"quantite":100,"unite":"g"}]}. ' +
          JSON.stringify({ repas:getNomTypeRepasGlow(type), plat:idea.name, description, ingredients:idea.items, manquants:missing }),
          'EMMA complète les quantités…');
        return Array.isArray(result?.ingredients) ? result.ingredients : [];
      }, normaliserIngredientConsommationGlow);
      if (!items.length || items.some(i => !i.quantite || !i.unite)) {
        throw Error('EMMA n’a pas pu proposer toutes les quantités. Réessaie ou saisis les ingrédients à la main.');
      }
      return nutritionIdea({ ...item, ingredients:items });
    }

    renderGlowNutrition = function (date) {
      if (date && date !== dateLocaleISO()) return oldNutrition(date);
      initialiserGlowDuJour();
      glow.mountNutritionAdvice(document.getElementById('glow-content'), {
        recipes: () => recettesDisponiblesPlanGlow().map(recipe => nutritionIdea({
          name:recipe.nom, reason:recipe.portions ? recipe.portions + ' portion(s)' : '', emoji:recipe.emoji,
          ingredients:recipe.ingredients, steps:recipe.etapes || recipe.steps,
        })),
        todayMeals: () => nutritionJourSaisieGlow(dateLocaleISO()).repas || [],
        edit: meal => ouvrirConsommationV2Glow(meal.type, null, dateLocaleISO(), meal.id),
        history: () => renderHistoriqueNutritionGlow(),
        async analyze(type, text) {
          const result = await demanderJSONNutritionGlow(
            'Transforme cette description d’un repas déjà consommé en fiche à vérifier. Type de repas : ' + getNomTypeRepasGlow(type) +
            '. Reprends les ingrédients et quantités explicitement indiqués. ' + quantityInstructions +
            'Si le plat est décrit par son nom seul, propose une composition plausible à corriger. Ne présente aucune hypothèse comme confirmée. ' +
            'Réponds en JSON {"name":"plat","ingredients":[{"nom":"aliment","quantite":100,"unite":"g"}],"steps":["préparation possible"]}. Description : ' + JSON.stringify(text),
            'EMMA prépare ta fiche…');
          if (!result || !Array.isArray(result.ingredients)) throw Error('Analyse illisible. Tu peux saisir les ingrédients à la main.');
          return prefillNutrition({...result,name:typeof result.name === 'string' && result.name.trim() ? result.name : text}, type, text);
        },
        sport: renderGlowSport,
        async suggest(type, personal = false) {
          const recipes = recettesDisponiblesPlanGlow().map(({id,nom,ingredients}) => ({id,nom,ingredients})).slice(0, 25);
          const recent = joursHistoriqueNutritionGlow().slice(0, 7).flatMap(day => day.repas)
            .map(meal => meal.nom || meal.aliments?.map(item => item.nom || item).join(' · ')).filter(Boolean);
          const sport = bilanSportJourGlow(dateLocaleISO());
          const result = await demanderJSONNutritionGlow(
            (personal ? 'Propose une seule idée concrète pour ' : 'Propose 2 ou 3 idées variées pour ') + getNomTypeRepasGlow(type) +
            '. Objectifs d’Emma : des repas suffisamment nourrissants et simples, soutenir les séances et la progression des fessiers, garder une taille fine. Ne promets aucun effet localisé et ne propose pas de restriction calorique. ' +
            (personal ? 'Dans reason, explique en une phrase pourquoi cette idée convient à son prochain repas, en te fondant sur les repas saisis et l’activité si disponibles. Si peu de données sont saisies, propose un repas adapté à ses goûts et objectifs sans supposer de carence, d’excès ni de besoin de compenser. Choisis un emoji représentant le plat. ' : '') +
            'Évite les repas récents et réutilise une recette enregistrée pertinente si possible. Goûts : fond de veau, ail, échalotes, herbes de Provence. ' +
            'Évite citron, asperges grillées, paprika, crevettes, brocoli, tofu, soja, gingembre, panais, champignons, curry, pois chiches, lentilles, tomates crues, saucisses, porc cuit, lait, avoine, noix, feta, thon, olives et miel ; pas de viande rouge le midi. ' +
            'Tiens compte des repas notés aujourd’hui pour varier les idées, sans demander de compensation et sans conclure à un excès à partir d’un journal incomplet. ' +
            JSON.stringify({recipes,recent,todayMeals:nutritionJourSaisieGlow(dateLocaleISO()).repas||[],sport:{minutes:sport.minutes,seances:sport.seances}}) +
            ' ' + quantityInstructions + 'Réponds {"ideas":[{"name":"plat","reason":"raison courte","emoji":"🍓","recipeId":null,"ingredients":[{"nom":"aliment","quantite":100,"unite":"g"}],"steps":["étape"]}]}. Quantités pour une portion.',
            'EMMA cherche ton repas…');
          const ideas = (Array.isArray(result?.ideas) ? result.ideas : []).slice(0, personal ? 1 : 3)
            .filter(item => typeof item?.name === 'string' && item.name.trim());
          const filled = await Promise.allSettled(ideas.map(item => prefillNutrition(item, type)));
          const ready = filled.flatMap(entry => entry.status === 'fulfilled' ? [entry.value] : []);
          if (!ready.length && filled.length) throw filled[0].reason;
          return ready;
        },
        log(type, idea) {
          window.glowConsommationDraft={date:dateLocaleISO(), type, nom:idea.name, recetteId:idea.recipeId,
            portions:1, portion:1, ingredients:idea.items.map(item => ({...item})),
            enregistrerRecette:true, etapes:idea.steps || [], emoji:idea.emoji || ''};
          afficherConsommationV2Glow();
          if (idea.items.length) {
            const hint = document.createElement('p');
            hint.textContent = 'Tu peux garder les quantités proposées si tu ne connais pas les quantités exactes.';
            document.querySelector('#consommation-v2-glow h2')?.after(hint);
          }
        },
      });
    };
    renderGlowModule = function () {
      if (DB.glow?.entrainement?.actif) return renderLecteurSeance();
      return renderGlowNutrition();
    };
    renderPlanificationRepasGlow = () => renderGlowNutrition();
    assurerRappelsRepasJournal = () => {};
    appliquerRoutinesFixesEmma = () => {};
    actualiserPlanningAutomatiqueEmma = async () => false;
    refresh();
  }).catch(error => console.warn('Nouvelle vue Planning indisponible', error));
})();
