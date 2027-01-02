# EMMA OS 2.0 — prototype isolé

## Statut et protections
- Base de référence : `main` au commit `7b4b79161309a13dfa58ca46925a48811feeeb08`.
- Les fichiers de la version actuelle et ses règles Firebase sont inchangés. Cette préversion se trouve dans `v2/` et n'est pas déployée.
- La comptabilité SAS, micro et personnelle n'est ni chargée ni migrée. Le lien vers l'application actuelle ouvre une nouvelle fenêtre, séparément.
- La page de test n'importe aucun SDK Firebase, ne lance aucune requête réseau de données et interdit les connexions réseau par CSP. Elle a une clé de stockage locale dédiée. Ne jamais copier le catalogue privé ou un export comptable dans ce dépôt public.
- Le catalogue Maison validé est importé depuis le JSON privé existant. Réutilisation du moteur de fréquences, rotation, report, validation et impression existant ; pas de reprise automatique des anciennes tâches.
- Les menus sont des propositions locales déterministes, éditables ; pas encore une IA personnalisée. Les quantités sont celles des recettes (pas des cibles alimentaires). Les repas consommés constituent un registre distinct.
- GLOW : cycle initial 4 + 8 semaines, modèles tapis/renforcement, calendrier adapté, lecteur, bilan, cycles de suite, pause. La progression individualisée, l'automatisation complète du Journal, les alternatives IA, l'animation et les signaux sonores, le stock/restes avancés et la synchronisation multiappareils restent à développer/tester. Aucun objectif de perte de poids ou de restriction alimentaire.

## Prévisualisation
Depuis la racine du dépôt, servir les fichiers en HTTP local : `python3 -m http.server 8765`, puis ouvrir `http://localhost:8765/v2/`. Ne pas déployer sur la branche principale. Les images utilisent les ressources existantes du dépôt.

`node --test tests/v2-isolation.test.mjs` vérifie les règles principales et l'export de sauvegarde sur données fictives. Les tests de navigateurs et appareils réels sont un prérequis supplémentaire.

## Barrière avant migration ou production
Le bouton Exporter JSON de l'application actuelle ne couvre pas forcément les documents micro séparés. En particulier, le registre micro, les compteurs et les factures mensuelles existent dans des documents supplémentaires, ainsi que des références aux projets externes et au stockage. `accounting-backup.mjs` est une bibliothèque asynchrone de lecture seule à intégrer **dans un contexte authentifié explicitement validé**, pas à exécuter dans le prototype. Elle lit les collections autorisées depuis le serveur et produit une somme de contrôle SHA-256 ; elle ne contient aucune écriture ni commande de restauration. Couverture des autres projets, pièces jointes de stockage, sous-collections et permissions à inventorier et vérifier séparément. Ne jamais transférer de données comptables dans GitHub.

Conditions impératives avant toute modification des données ou mise en ligne :
1. Export réel, complet et privé de chaque source comptable, avec inventaire des documents (SAS, Micro, personnel, factures, compteurs, rapprochements, paramètres, pièces jointes et projets utilisés).
2. Vérifier la lisibilité et les empreintes des sauvegardes. Une somme de contrôle seule ne garantit pas la complétude. Tester la restauration dans un environnement séparé avec les droits adéquats, sans écrire sur la production.
3. Vérifier les chiffres et les rapprochements sur une copie de données ou par comparaison en lecture seule. Garder les anciennes versions.
4. Mettre les nouveaux modules dans un espace de données distinct et ne jamais appeler l'ancienne sauvegarde globale pour stocker une tâche, un repas ou une séance.
5. Tests de non-régression comptable, mobile, impression, sauvegarde et synchronisation. Accord d'Emma avant changement de version en ligne.

En l'absence de sauvegarde de données réelle et vérifiée : **publication bloquée**.

## Extraction comptable — étape 2
L'archive du code d'origine reste intacte ; la préversion ne charge pas `app-core.js`. L'extracteur `scripts/extract-accounting.cjs` parcourt son AST et isole les déclarations nécessaires aux contrôleurs comptables ; les sources originales ne sont pas modifiées. Sur la base de référence, le candidat généré mesure 383 122 octets contre 1 755 459 pour `app-core.js` (−78,2 %). Ce chiffre concerne uniquement ces deux fichiers, pas la taille totale du produit fini. Le candidat (non chargé et non inclus dans le dépôt) n'est pas un remplacement fonctionnel complet : les dépendances externes, accès et écritures restent bloqués. Les fonctions de calcul et transformations de rapprochement extraites dans `accounting/kernel.mjs` et `accounting/micro-kernel.mjs` sont testées sur des données fictives, sans accès à Firebase. Le rapport d'extraction identifie les déclarations et limites.

Depuis la racine contenant les sources d'origine, générer le candidat localement avec `node --expose-internals scripts/extract-accounting.cjs app-core.js v2/accounting`. Ne pas y intégrer de données utilisateurs. L'écran Comptabilité de la préversion permet maintenant d'examiner un fichier de sauvegarde sur l'appareil, en mémoire, sans le restaurer, le transmettre ou l'enregistrer. Il signale les exports historiques incomplets, les erreurs de somme de contrôle et les sources restant à vérifier ; ce n'est pas une validation de restauration.

Tests : `node --test tests/v2-isolation.test.mjs tests/v2-accounting.test.mjs`. Un export de production réellement complet et une restauration de test restent obligatoires ; les tests fictifs ne les remplacent pas. 

## Budget Flex — prototype du budget personnel
Nouvel espace « Mon argent » et accès depuis Sunday Reset. Il ne remplace pas et ne lit pas le site Banque perso actuel : aucun SDK bancaire/Firebase, aucune synchronisation, aucune écriture ou migration de données comptables. Le mode de test conserve uniquement le budget saisi dans le stockage local isolé de la préversion ; ne pas saisir de données réelles si la sauvegarde/migration n'a pas été vérifiée. Le fichier d'export local peut contenir ces saisies, ne jamais l'envoyer sur GitHub.

Initialiser un solde daté et un périmètre stable de comptes, puis répartir les montants réellement restants. Le bilan suivant utilise : ancien solde + entrées − sorties hors budget − nouveau solde = dépenses constatées par différence. Les dépenses retrouvées sont imputées explicitement ; le reste est réparti en centimes, proportionnellement aux montants encore positifs des enveloppes non protégées, sans les rendre négatives. Si la somme des enveloppes éligibles est insuffisante, le reliquat est signalé, sans toucher aux réserves. Les montants estimés ne sont pas des transactions bancaires identifiées. Les virements internes au périmètre ne sont pas comptés, et les sorties externes ne doivent pas être déclarées deux fois. Une incohérence (rentrées manquantes, date répétée, etc.) bloque le bilan. L'aperçu doit être validé explicitement.

Une dépense retrouvée après coup est reclassée dans son bilan d'origine ; les répartitions ultérieures sont rejouées, sans doubler le mouvement bancaire. Une correction qui rendrait impossible une allocation ultérieure est bloquée : ne pas écraser l'historique. Les transferts d'enveloppe sont uniquement virtuels. Une couverture insuffisante est signalée ; le montant courant disponible est plafonné par le solde déclaré moins les réserves positives.

Cette étape ne reprend pas encore les opérations, enveloppes, reports mensuels, limites, arrondis ou projets du logiciel Banque perso existant. Les ajustements d'enveloppe sont manuels ; la configuration mensuelle récurrente, le Vision Board et l'interface photographique solaire validée restent à intégrer. Le rendu utilise provisoirement la palette solaire pour Budget Flex, avec la navigation existante. Les tests de navigateur / iPhone et la sauvegarde réelle de toutes les sources comptables restent indispensables avant mise en ligne.

Tests : `node --test tests/v2-isolation.test.mjs tests/v2-accounting.test.mjs tests/v2-budget-flex.test.mjs`.
