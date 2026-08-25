# MPG des énormes bg — V5.4

Correctif global d'affichage :
- top 3 en bandes de ligne complètes (or / argent / bronze) sur desktop et mobile ;
- top 3 : médaille uniquement, sans chiffre 1 / 2 / 3 redondant ;
- tableau Forme : mise en avant par ligne complète ;
- cache-busting des fichiers CSS/JS pour forcer GitHub Pages/Safari à charger la nouvelle version.

Pour mettre à jour GitHub Pages : téléversez le contenu de ce dossier à la racine du dépôt et committez sur `main`.


## V5.5 — Guide rédactionnel intégré
- Générateur de résumés toujours 100 % local, sans API externe.
- `app.js` contient désormais `EDITORIAL_GUIDE` et une logique narrative conforme au guide MPG.
- Les données calculées du site restent la source de vérité : général cumulé, primes, éditions, playoffs et confrontations sont distingués avant rédaction.
- Contexte 25/26 utilisé surtout à J1 et seulement lorsqu'il apporte une lecture utile.
- Ton presse sportive satirique, paragraphes courts et sélection déterministe des formulations.
