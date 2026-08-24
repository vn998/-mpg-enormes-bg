# MPG des énormes bg — mini-site V5

## Nouveautés V5
- Le graphique de progression revient au comportement stable de la V3 : hauteur fixe, aucun étirement vertical infini.
- Nouvelle page **Résumé de la journée** avec sélecteur J1 / J2 / J3…
- Le résumé apparaît dès qu'au moins un résultat existe pour la journée.
- Génération 100 % locale et déterministe, sans API ni IA externe : elle ne peut pas être bloquée par un quota ou un service tiers.
- 3 à 4 paragraphes au ton chambreur/sarcastique, centrés sur les faits marquants toutes compétitions confondues.
- Détection automatique des co-rois du week-end, cartons, buts MPG marquants, évolutions du classement, joueurs à 0 point et playoffs.
- Les finales/demi-finales sont traitées spécifiquement ; les primes de finale sont mentionnées lorsqu'elles sont présentes dans les données.
- Encarts : roi du week-end, carton, buts inscrits, leader après la journée, scores marquants et classement général avec variation de rang.

## Connexion Google Sheets
La configuration live reste identique aux versions précédentes : renseignez l'URL de votre Apps Script dans `config.js`. Sans URL, le site utilise le snapshot `data.js`.


## Historique ajouté
La base embarque désormais le classement final de la saison n°1 (25/26). Le résumé de J1 peut ainsi comparer le leader actuel à son rang final de la saison précédente et rappeler le champion sortant.


## Connexion live
Cette copie est déjà configurée avec l’URL Apps Script fournie le 24/08/2026. Aucune modification de `config.js` n’est nécessaire.

## V5.2 — responsive polish
- Podium backgrounds now cover the entire ranking row on desktop and mobile.
- The 5-match form ranking uses full-row highlighting too, removing mobile cell seams.
- Portrait mobile podium keeps the `points + primes` breakdown visible using compact typography.
- Google Sheets live configuration is unchanged.

## V5.3
- Podium rows use one seamless full-row fill on desktop and mobile.
- Form top rows use the same full-band approach to avoid cell-by-cell visual breaks.
- Top 3 ranking cells display medals only; numeric 1/2/3 are removed as redundant.
