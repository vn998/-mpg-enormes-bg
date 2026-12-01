(() => {
  const unknownCompetition = 'Compétition non renseignée';
  const unknownWeek = 'Sans journée';
  const byName = (a, b) => a.localeCompare(b, 'fr', {numeric: true});
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]
  );
  let preferredWeek = '';
  let preferredCompetition = '';

  function score(value) {
    const text = String(value ?? '').trim();
    return /^\d+$/.test(text) ? Number(text) : null;
  }

  function fixtureFrom(row) {
    const home = String(row.Domicile ?? '').trim();
    const away = String(row.Extérieur ?? '').trim();
    if (!home || !away) return null;
    const week = String(row['Week-end'] ?? '').trim();
    const weekNumber = String(row['N° week-end'] ?? '').trim();
    const homeScore = score(row['Total Dom']);
    const awayScore = score(row['Total Ext.']);
    return {
      row, home, away, homeScore, awayScore,
      week: week || (weekNumber ? `J${weekNumber}` : unknownWeek),
      competition: String(row.Championnat ?? '').trim() || unknownCompetition,
      finished: homeScore !== null && awayScore !== null
    };
  }

  function playerLine(player, value, winner) {
    const initials = [...player].slice(0, 2).join('').toLocaleUpperCase('fr');
    return `<div class="score-team${winner ? ' is-winner' : ''}">
      <span class="score-avatar" aria-hidden="true">${escape(initials)}</span>
      <span class="score-name">${escape(player)}</span>
      <strong class="score-value">${value ?? '—'}</strong>
    </div>`;
  }

  function goalBreakdown(row, home, away) {
    const counts = [
      ['Buts réels', score(row['Buts normaux dom.']), score(row['Buts normaux Ext'])],
      ['Buts MPG', score(row['Buts MPG Dom.']), score(row['Buts MPG Ext.'])]
    ];
    if (counts.some(([, a, b]) => a === null || b === null)) return '';
    return `<details class="score-match-detail">
      <summary>Détail des buts</summary>
      <table class="score-breakdown">
        <thead><tr><th scope="col">Buts</th><th scope="col">${escape(home)}</th><th scope="col">${escape(away)}</th></tr></thead>
        <tbody>${counts.map(([label, a, b]) => `<tr><th scope="row">${label}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody>
      </table>
    </details>`;
  }

  function matchCard({row, home, away, homeScore, awayScore, finished}) {
    const type = row['Type match'];
    const phase = type && type !== 'Saison régulière' ? type : row['Journée compétition'];
    const context = [row['Édition'], phase].filter(Boolean).map(escape).join(' · ');
    return `<article class="score-match" aria-label="${escape(home)} contre ${escape(away)}">
      <div class="score-match-meta">
        <span class="score-edition">${context}</span>
        <span class="score-state">${finished ? 'Terminé' : 'Score en attente'}</span>
      </div>
      <div class="score-match-teams">
        ${playerLine(home, finished ? homeScore : null, finished && homeScore > awayScore)}
        ${playerLine(away, finished ? awayScore : null, finished && awayScore > homeScore)}
      </div>
      ${finished ? goalBreakdown(row, home, away) : ''}
    </article>`;
  }

  function option(value, label = value) {
    return `<option value="${escape(value)}">${escape(label)}</option>`;
  }

  function render(data) {
    const weekSelect = document.getElementById('scoreWeek');
    const competitionSelect = document.getElementById('scoreCompetition');
    const previous = document.getElementById('scoreEarlier');
    const next = document.getElementById('scoreLater');
    const results = document.getElementById('scoreResults');
    const count = document.getElementById('scoreCount');
    const fixtures = (data.matches || []).map(fixtureFrom).filter(Boolean);
    const weeks = [...new Set(fixtures.map(match => match.week))].sort(byName);
    const playedWeeks = new Set(fixtures.filter(match => match.finished).map(match => match.week));
    const defaultWeek = weeks.findLast(week => week !== unknownWeek && playedWeeks.has(week)) ||
      weeks.find(week => week !== unknownWeek) || weeks[0] || '';
    const competitionNames = new Set(fixtures.map(match => match.competition));
    const competitions = [...new Set([...(data.competitions || []).filter(name => competitionNames.has(name)), ...competitionNames])];

    weekSelect.innerHTML = weeks.map(week => option(week)).join('');
    weekSelect.value = weeks.includes(preferredWeek) ? preferredWeek : defaultWeek;
    weekSelect.disabled = weeks.length === 0;
    competitionSelect.innerHTML = option('', 'Toutes les compétitions') +
      competitions.map(name => option(name)).join('');
    competitionSelect.value = competitions.includes(preferredCompetition) ? preferredCompetition : '';

    function update() {
      const current = weeks.indexOf(weekSelect.value);
      previous.disabled = current <= 0;
      next.disabled = current === -1 || current === weeks.length - 1;
      const matching = fixtures.filter(match => match.week === weekSelect.value &&
        (!competitionSelect.value || match.competition === competitionSelect.value));
      count.textContent = `${matching.length} match${matching.length > 1 ? 's' : ''}`;
      const sections = competitions.map(competition => {
        const games = matching.filter(match => match.competition === competition);
        if (!games.length) return '';
        return `<section class="score-group" data-competition="${escape(competition)}">
          <h3 class="score-group-title">${escape(competition)}</h3>
          <div class="score-match-grid">${games.map(matchCard).join('')}</div>
        </section>`;
      });
      results.innerHTML = matching.length ? sections.join('') :
        '<p class="score-empty">Aucun match pour cette sélection.</p>';
    }

    function selectWeek(week) {
      weekSelect.value = week;
      preferredWeek = week === defaultWeek ? '' : week;
      update();
    }

    weekSelect.onchange = () => selectWeek(weekSelect.value);
    competitionSelect.onchange = () => {
      preferredCompetition = competitionSelect.value;
      update();
    };
    previous.onclick = () => selectWeek(weeks[weeks.indexOf(weekSelect.value) - 1]);
    next.onclick = () => selectWeek(weeks[weeks.indexOf(weekSelect.value) + 1]);
    update();
  }

  window.MPGScores = {render};
})();
