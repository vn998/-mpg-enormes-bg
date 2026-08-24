/**
 * Google Apps Script — API JSON pour le mini-site MPG.
 * 1) Ouvrir le Google Sheet > Extensions > Apps Script.
 * 2) Coller ce fichier dans Code.gs.
 * 3) Déployer > Nouveau déploiement > Application Web.
 * 4) Exécuter en tant que : vous. Accès : toute personne disposant du lien.
 * 5) Copier l'URL /exec dans config.js -> DATA_URL.
 */
function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const payload = {
    generatedAt: new Date().toISOString(),
    players: readColumn_(ss, 'PARAMETRES', 'A2:A7'),
    competitions: readColumn_(ss, 'PARAMETRES', 'C2:C7'),
    groups: readGroups_(ss),
    competitionConfig: readConfig_(ss),
    matches: sheetObjects_(ss, 'MATCHS'),
    primes: sheetObjects_(ss, 'PRIMES'),
    historicalSeason: historicalSeason_()
  };
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheetObjects_(ss, name) {
  const sh = ss.getSheetByName(name);
  const values = sh.getDataRange().getDisplayValues();
  if (!values.length) return [];
  const headers = values[0];
  return values.slice(1).filter(r => r.some(v => v !== '')).map(r => {
    const o = {};
    headers.forEach((h,i) => { if (h) o[h] = r[i]; });
    return o;
  });
}
function readColumn_(ss, sheet, a1) { return ss.getSheetByName(sheet).getRange(a1).getDisplayValues().flat().filter(Boolean); }
function readGroups_(ss) {
  const rows = ss.getSheetByName('PARAMETRES').getRange('C2:D7').getDisplayValues();
  const o = {}; rows.forEach(r => o[r[0]] = r[1]); return o;
}
function readConfig_(ss) {
  const rows = ss.getSheetByName('PARAMETRES').getRange('O2:Q20').getDisplayValues();
  return rows.filter(r=>r[0]).map(r=>({championnat:r[0], edition:r[1], playoff:r[2]}));
}

function historicalSeason_() {
  return {
    label: 'Saison n°1 - 25/26',
    finalStandings: [
      {rank:1, player:'Valentin', total:212, wins:56, draws:8, losses:36, primes:36, bp:327, bc:250, diff:77},
      {rank:2, player:'Julien', total:189, wins:52, draws:8, losses:40, primes:25, bp:302, bc:259, diff:43},
      {rank:3, player:'Mathieu', total:173, wins:49, draws:13, losses:38, primes:13, bp:292, bc:283, diff:9},
      {rank:4, player:'Sohel', total:159, wins:46, draws:5, losses:49, primes:16, bp:292, bc:278, diff:14},
      {rank:5, player:'Edmoscar', total:130, wins:40, draws:10, losses:50, primes:0, bp:236, bc:280, diff:-44},
      {rank:6, player:'Ulysse', total:98, wins:28, draws:14, losses:58, primes:0, bp:225, bc:305, diff:-80}
    ]
  };
}
