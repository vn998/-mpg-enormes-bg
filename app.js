(() => {
const CFG = window.MPG_CONFIG || {DATA_URL:""};
let DATA = window.MPG_SNAPSHOT;
let chart;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const n=v=>Number(v||0), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isRegular=m=>m['Type match']==='Saison régulière';
const groupOf=c=>(DATA.groups||{})[c]||c;
function compClass(name=''){const x=String(name).toLowerCase();if(x.includes('ligue 1'))return 'ligue1';if(x.includes('premier'))return 'premier';if(x.includes('serie'))return 'seriea';if(x.includes('super'))return 'super';if(x.includes('champions'))return 'ucl';return 'default'}
function rankMedal(i){return i===0?'🥇':i===1?'🥈':i===2?'🥉':''}

function validMatches(){return (DATA.matches||[]).filter(m=>m.Domicile&&m.Extérieur&&m['Total Dom']!==''&&m['Total Ext.']!=='');}
function matchOutcome(m,p){const home=m.Domicile===p, gf=n(home?m['Total Dom']:m['Total Ext.']), ga=n(home?m['Total Ext.']:m['Total Dom']);return gf>ga?'V':gf===ga?'N':'D'}
function matchPoints(m,p){if(!isRegular(m)) return 0; const r=matchOutcome(m,p);return r==='V'?3:r==='N'?1:0}
function playerMatches(p,filter=()=>true){return validMatches().filter(m=>(m.Domicile===p||m.Extérieur===p)&&filter(m))}
function statsFor(p,filter=()=>true, includePlayoffStats=true){let ms=playerMatches(p,filter); if(!includePlayoffStats) ms=ms.filter(isRegular); let G=0,N=0,P=0,BP=0,BC=0,pts=0;ms.forEach(m=>{const home=m.Domicile===p,gf=n(home?m['Total Dom']:m['Total Ext.']),ga=n(home?m['Total Ext.']:m['Total Dom']);BP+=gf;BC+=ga;const r=gf>ga?'V':gf===ga?'N':'D'; if(r==='V')G++;else if(r==='N')N++;else P++;pts+=matchPoints(m,p)});return{G,N,P,BP,BC,Diff:BP-BC,pts,matches:ms.length}}
function primesFor(p,filter=()=>true){return (DATA.primes||[]).filter(x=>x.Joueur===p&&filter(x)).reduce((s,x)=>s+n(x.Points),0)}
function overall(){return DATA.players.map(p=>{const s=statsFor(p);const pr=primesFor(p);return{p,...s,pr,total:s.pts+pr}}).sort(sortStandings)}
function sortStandings(a,b){return b.total-a.total||b.Diff-a.Diff||b.BP-a.BP||DATA.players.indexOf(a.p)-DATA.players.indexOf(b.p)}
function weekNum(w){return n(String(w||'').replace('J',''))}
function weekly(){const weeks=[...new Set(validMatches().map(m=>m['Week-end']).concat((DATA.primes||[]).map(p=>p['Week-end global'])).filter(Boolean))].sort((a,b)=>weekNum(a)-weekNum(b));let cum=Object.fromEntries(DATA.players.map(p=>[p,0]));return weeks.map(w=>{const row={week:w};DATA.players.forEach(p=>{const mp=validMatches().filter(m=>m['Week-end']===w&&(m.Domicile===p||m.Extérieur===p)).reduce((s,m)=>s+matchPoints(m,p),0);const pr=(DATA.primes||[]).filter(x=>x['Week-end global']===w&&x.Joueur===p).reduce((s,x)=>s+n(x.Points),0);row[p]=mp+pr;cum[p]+=row[p];row[p+'Cum']=cum[p]});return row})}
// Apps Script returns display values. The bundled snapshot stores Sheets serial numbers.
function matchOrder(value) {
  const text = String(value ?? '').trim();
  if (/^\d+(?:[.,]\d+)?$/.test(text)) return Number(text.replace(',', '.'));
  const french = text.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!french && !iso) return null;
  const month = Number(french ? french[2] : iso[2]);
  const year = french ? Number(french[3] || (month >= 7 ? 2026 : 2027)) : Number(iso[1]);
  const day = Number(french ? french[1] : iso[3]);
  return (Date.UTC(year, month - 1, day) - Date.UTC(1899, 11, 30)) / 86400000;
}

function chronologicalMatches(p) {
  return playerMatches(p).map((match, index) => ({
    match, index,
    week: weekNum(match['Week-end']),
    order: matchOrder(match['Ordre match']) ?? matchOrder(match.Date)
  })).sort((a, b) => a.week - b.week ||
    (a.order ?? -Infinity) - (b.order ?? -Infinity) || a.index - b.index)
    .map(entry => entry.match);
}
function goalsNormal(p){return playerMatches(p).reduce((s,m)=>s+n(m.Domicile===p?m['Buts normaux dom.']:m['Buts normaux Ext']),0)}
function goalsMPG(p){return playerMatches(p).reduce((s,m)=>s+n(m.Domicile===p?m['Buts MPG Dom.']:m['Buts MPG Ext.']),0)}
function maxWinMargin(p){return Math.max(0,...playerMatches(p).map(m=>{const home=m.Domicile===p,gf=n(home?m['Total Dom']:m['Total Ext.']),ga=n(home?m['Total Ext.']:m['Total Dom']);return gf>ga?gf-ga:0}))}
function maxGoals(p){return Math.max(0,...playerMatches(p).map(m=>n(m.Domicile===p?m['Total Dom']:m['Total Ext.'])))}
function streak(p,mode='wins'){const seq=chronologicalMatches(p).map(m=>matchOutcome(m,p));let best=0,cur=0;seq.forEach(r=>{const ok=mode==='wins'?r==='V':r!=='D';cur=ok?cur+1:0;best=Math.max(best,cur)});return best}
function crowns(){const rows=weekly();let c=Object.fromEntries(DATA.players.map(p=>[p,{all:0,solo:0,tie:0}]));rows.forEach(r=>{const mx=Math.max(...DATA.players.map(p=>r[p]));if(mx<=0)return;const kings=DATA.players.filter(p=>r[p]===mx);kings.forEach(p=>{c[p].all++; if(kings.length===1)c[p].solo++;else c[p].tie++})});return c}
function bestWeekend(p){const rows=weekly(),mx=Math.max(0,...rows.map(r=>r[p]));const weeks=rows.filter(r=>r[p]===mx&&mx>0).map(r=>r.week);return{score:mx,weeks}}
function h2h(a,b,filter=()=>true){const ms=validMatches().filter(m=>filter(m)&&((m.Domicile===a&&m.Extérieur===b)||(m.Domicile===b&&m.Extérieur===a)));let V=0,N=0,D=0,BP=0,BC=0,normal=0,mpg=0,pts=0;ms.forEach(m=>{const home=m.Domicile===a,gf=n(home?m['Total Dom']:m['Total Ext.']),ga=n(home?m['Total Ext.']:m['Total Dom']);BP+=gf;BC+=ga;normal+=n(home?m['Buts normaux dom.']:m['Buts normaux Ext']);mpg+=n(home?m['Buts MPG Dom.']:m['Buts MPG Ext.']);if(gf>ga)V++;else if(gf===ga)N++;else D++;pts+=matchPoints(m,a)});return{V,N,D,BP,BC,normal,mpg,pts,matches:ms.length,ppm:ms.filter(isRegular).length?pts/ms.filter(isRegular).length:0}}
function table(headers,rows,cls=''){return `<div class="table-wrap"><table class="${cls}"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
function renderPodium(standings, week) {
  $('#currentWeek').textContent = week ? `Après ${week.week}` : 'Saison à venir';
  const podium = $('#podium');
  if (!week) {
    podium.innerHTML = '<li class="podium-empty">Le podium se dessine dès les premiers résultats.</li>';
    return;
  }
  podium.innerHTML = standings.slice(0, 3).map((player, index) => {
    const place = index + 1;
    return `<li class="podium-step podium-${place}">
      <span class="podium-medal" aria-label="${place === 1 ? '1re place' : place + 'e place'}" role="img">${rankMedal(index)}</span>
      <strong class="podium-name">${esc(player.p)}</strong>
      <span class="podium-points">${player.total} <small>pts</small></span>
      <span class="podium-primes">dont ${player.pr} en primes</span>
    </li>`;
  }).join('');
}
function renderOverview() {
  const o = overall();
  const w = weekly().at(-1) ?? null;
  renderPodium(o, w);
  const top = o[0];
  const kingScore = w ? Math.max(...DATA.players.map(player => w[player])) : 0;
  const kings = w ? DATA.players.filter(player => w[player] === kingScore).join(' / ') : '—';
  const bestAttack = [...o].sort((a, b) => b.BP - a.BP)[0];
  const bestDefense = o.filter(row => row.matches).sort((a, b) => a.BC / a.matches - b.BC / b.matches)[0];
  $('#heroCards').innerHTML = [
    card('🏆 Leader général', top?.p || '—', top ? `${top.total} pts` : 'Aucun match', 'mpg'),
    card('👑 Roi du dernier week-end', kings, w ? `${w.week} · ${kingScore} pts` : '—'),
    card('⚽ Meilleure attaque', bestAttack?.p || '—', bestAttack ? `${bestAttack.BP} buts` : '—'),
    card('🧱 Muraille', bestDefense?.p || '—', bestDefense ? `${(bestDefense.BC / bestDefense.matches).toFixed(2)} BC/match` : '—')
  ].join('');
  $('#generalTable').innerHTML = standingsTable(o);
  $('#shareWeek').textContent = w?.week || 'Saison à venir';
  $('#shareStanding').innerHTML = standingsTable(o, w);
const formRows=DATA.players.map(p=>{const ms=chronologicalMatches(p).reverse().slice(0,5);const form=ms.map(m=>matchOutcome(m,p));let V=form.filter(x=>x==='V').length,N=form.filter(x=>x==='N').length,D=form.filter(x=>x==='D').length,BP=0,BC=0;ms.forEach(m=>{const home=m.Domicile===p;BP+=n(home?m['Total Dom']:m['Total Ext.']);BC+=n(home?m['Total Ext.']:m['Total Dom'])});const last=form[0],st=last?form.findIndex(x=>x!==last):-1;const streakNow=last?(st===-1?form.length:st):0;return{p,ms,form,V,N,D,BP,BC,pts:V*3+N,diff:BP-BC,last,streakNow}}).sort((a,b)=>b.pts-a.pts||b.diff-a.diff||b.BP-a.BP||b.V-a.V||DATA.players.indexOf(a.p)-DATA.players.indexOf(b.p));
$('#formTable').innerHTML=table(['#','Joueur','Forme','V','N','D','Pts','BP','BC','Diff','Série'],formRows.map((x,i)=>`<tr class="form-rank-row form-rank-row-${i+1}"><td class="rank">${i+1}</td><td class="player">${x.p}</td><td>${formBadges(x.form)}</td><td class="num">${x.V}</td><td class="num">${x.N}</td><td class="num">${x.D}</td><td class="num form-score ${x.pts>=10?'hot':x.pts<=3?'cold':''}">${x.pts}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num ${x.diff>0?'positive':x.diff<0?'negative':''}">${x.diff>0?'+':''}${x.diff}</td><td>${x.last?`${x.streakNow} ${x.last}`:'—'}</td></tr>`),'form-table');
  $('#shareForm').innerHTML = table(['#', 'Joueur', 'Forme'], formRows.map((row, i) =>
    `<tr><td class="rank">${i+1}</td><td class="player">${esc(row.p)}</td><td>${formBadges(row.form)}</td></tr>`
  ), 'share-form-table');
}

function formBadges(results) {
  return `<div class="form">${results.map(result => `<span class="badge ${result}">${result}</span>`).join('') || '—'}</div>`;
}

function standingsTable(rows, weekend) {
  const shared = weekend !== undefined;
  const pointsHeaders = shared
    ? ['Total', `<span class="week-gain" title="Points gagnés lors de la dernière journée">${esc(weekend?.week ?? '—')}</span>`, 'Pts', 'Primes']
    : ['Pts', 'Primes', 'Total'];
  const headers = ['#', 'Joueur', ...pointsHeaders, 'G', 'N', 'P', 'BP', 'BC', shared ? 'DIFF' : 'Diff'];
  return table(headers, rows.map((row, i) => {
    const total = `<td class="num"><b>${row.total}</b></td>`;
    const regular = `<td class="num">${row.pts}</td>`;
    const primes = `<td class="num">${row.pr}</td>`;
    const gain = weekend?.[row.p] ?? 0;
    const gainText = weekend ? `${gain > 0 ? '+' : ''}${gain}` : '—';
    const points = shared
      ? `${total}<td class="num week-gain">${gainText}</td>${regular}${primes}`
      : `${regular}${primes}${total}`;
    return `<tr class="podium-row podium-row-${i+1}">
      <td class="rank">${i < 3 ? `<span class="rank-medal">${rankMedal(i)}</span>` : i+1}</td>
      <td class="player"><span class="standing-player">${esc(row.p)}</span></td>
      ${points}
      <td class="num">${row.G}</td><td class="num">${row.N}</td><td class="num">${row.P}</td>
      <td class="num">${row.BP}</td><td class="num">${row.BC}</td>
      <td class="num ${row.Diff > 0 ? 'positive' : row.Diff < 0 ? 'negative' : ''}">${row.Diff > 0 ? '+' : ''}${row.Diff}</td>
    </tr>`;
  }));
}
function card(label,value,sub='',cls=''){return `<div class="card ${cls}"><div class="label">${label}</div><div class="value">${esc(value)}</div><div class="sub">${esc(sub)}</div></div>`}
function populate(){const compOpts=['Toutes compétitions',...(DATA.competitions||[])];['competitionSelect','h2hCompetition'].forEach(id=>{const el=$('#'+id);const prev=el.value;el.innerHTML=compOpts.map(x=>`<option>${esc(x)}</option>`).join('');if(prev&&compOpts.includes(prev))el.value=prev});const ed=$('#editionSelect'),prevEd=ed.value;ed.innerHTML=['Toutes éditions','Saison 1','Saison 2','Saison 3'].map(x=>`<option>${x}</option>`).join('');if(prevEd)ed.value=prevEd;['duelA','duelB'].forEach(id=>{const el=$('#'+id),prev=el.value;el.innerHTML=DATA.players.map(p=>`<option>${p}</option>`).join('');if(prev&&DATA.players.includes(prev))el.value=prev});if(!$('#duelB').value||$('#duelB').value===$('#duelA').value)$('#duelB').selectedIndex=1;const sw=$('#summaryWeek');if(sw){const prev=sw.value,ws=matchWeeks();sw.innerHTML=`<option value="">${ws.length ? esc(ws.at(-1)) + ' · dernière' : 'Aucune journée'}</option>`+ws.slice(0,-1).reverse().map(w=>`<option>${esc(w)}</option>`).join('');sw.value=ws.slice(0,-1).includes(prev)?prev:'';sw.disabled=!ws.length}}
function compFilter(){const c=$('#competitionSelect').value,e=$('#editionSelect').value;return m=>(c==='Toutes compétitions'||m.Championnat===c)&&(e==='Toutes éditions'||m['Édition']===e)}
function renderChampionships(){const f=compFilter(),inc=$('#includePrimes').checked;const c=$('#competitionSelect').value,e=$('#editionSelect').value;const rows=DATA.players.map(p=>{const s=statsFor(p,f,true);const pr=inc?primesFor(p,x=>(c==='Toutes compétitions'||x.Championnat===c)&&(e==='Toutes éditions'||x['Édition']===e)):0;return{p,...s,pr,total:s.pts+pr}}).sort(sortStandings);$('#championshipTable').innerHTML=table(['#','Joueur','Pts matchs','Primes','Total','G','N','P','BP','BC','Diff'],rows.map((x,i)=>`<tr class="podium-row podium-row-${i+1}"><td class="rank">${i<3?`<span class="rank-medal">${rankMedal(i)}</span>`:i+1}</td><td class="player">${x.p}</td><td class="num">${x.pts}</td><td class="num">${x.pr}</td><td class="num"><b>${x.total}</b></td><td class="num">${x.G}</td><td class="num">${x.N}</td><td class="num">${x.P}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num">${x.Diff}</td></tr>`));const groups=['Ligue 1','Premier League','Serie A','Super League','Ligue des Champions'];$('#countryKings').innerHTML=groups.map(g=>{const rs=DATA.players.map(p=>{const sf=statsFor(p,m=>groupOf(m.Championnat)===g,true),pr=primesFor(p,x=>groupOf(x.Championnat)===g);return{p,...sf,pr,total:sf.pts+pr}}).sort(sortStandings);return card(`👑 Roi · ${g}`,rs[0]?.p||'—',`${rs[0]?.total||0} pts`,`comp-card comp-${compClass(g)}`)}).join('');const panel=$('#championshipPanel');if(panel){panel.className=`panel championship-panel theme-${compClass(c)}`}}
function hFilter(){const c=$('#h2hCompetition').value,t=$('#h2hType').value;return m=>(c==='Toutes compétitions'||m.Championnat===c)&&(t==='all'||(t==='regular'&&isRegular(m))||(t==='playoff'&&!isRegular(m)))}
function renderH2H(){const f=hFilter();$('#matrix').innerHTML=table(['Joueur',...DATA.players],DATA.players.map(a=>`<tr><td class="player">${a}</td>${DATA.players.map(b=>{if(a===b)return'<td class="self">—</td>';const x=h2h(a,b,f);return `<td><div class="cell-main">${x.V}V ${x.N}N ${x.D}D</div><div class="cell-sub">${x.BP}-${x.BC}</div></td>`}).join('')}</tr>`),'matrix');renderDuel()}
function renderDuel(){const a=$('#duelA').value,b=$('#duelB').value;if(!a||!b||a===b){$('#duelDetail').innerHTML='<div class="muted">Sélectionnez deux joueurs différents.</div>';return}const x=h2h(a,b,hFilter()),y=h2h(b,a,hFilter());$('#duelDetail').innerHTML=`<div class="duel-grid">${[['Bilan',`${x.V}V · ${x.N}N · ${x.D}D`],['Buts',`${x.BP} – ${x.BC}`],['Buts normaux',`${x.normal} – ${y.normal}`],['Buts MPG',`${x.mpg} – ${y.mpg}`],['Points rég.',`${x.pts} – ${y.pts}`],['Pts / match rég.',`${x.ppm.toFixed(2)} – ${y.ppm.toFixed(2)}`]].map(([l,v])=>`<div class="metric"><div class="m-label">${l}</div><div class="m-value">${v}</div></div>`).join('')}</div>`}
function renderDefensiveStats() {
  const rows = DATA.players.map(player => {
    const matches = playerMatches(player);
    let real = 0;
    let mpg = 0;
    let total = 0;
    for (const match of matches) {
      const home = match.Domicile === player;
      real += n(home ? match['Buts normaux Ext'] : match['Buts normaux dom.']);
      mpg += n(home ? match['Buts MPG Ext.'] : match['Buts MPG Dom.']);
      total += n(home ? match['Total Ext.'] : match['Total Dom']);
    }
    const ratio = total ? pct(mpg / total) : '—';
    const average = matches.length ? (total / matches.length).toFixed(2) : '—';
    return `<tr><td class="player">${esc(player)}</td><td class="num">${real}</td><td class="num">${mpg}</td><td class="num">${ratio}</td><td class="num">${average}</td></tr>`;
  });
  const qualifier = '<span class="defense-qualifier"> encaissés</span>';
  $('#defensiveTable').innerHTML = table(
    ['Joueur', 'Buts réels' + qualifier, 'Buts MPG' + qualifier, '% MPG' + qualifier, 'Buts' + qualifier + ' / match'],
    rows
  );
}

function renderStats(){const crown=crowns(), os=overall();const byAvg=DATA.players.map(p=>{const s=statsFor(p);return{p,avg:s.matches?s.BP/s.matches:0,bc:s.matches?s.BC/s.matches:Infinity,mpg:goalsMPG(p),normal:goalsNormal(p),ratio:s.BP?goalsMPG(p)/s.BP:0,max:maxGoals(p),margin:maxWinMargin(p),wins:streak(p,'wins'),inv:streak(p,'inv')}});const awards=[['⚽ Machine à buts',maxNames(byAvg,'avg'),Math.max(...byAvg.map(x=>x.avg)).toFixed(2),'buts / match'],['🎮 MPG Addict',maxNames(byAvg,'ratio'),pct(Math.max(...byAvg.map(x=>x.ratio))),'des buts en MPG'],['👑 Roi des week-ends',maxNames(DATA.players.map(p=>({p,v:crown[p].all})),'v'),Math.max(...DATA.players.map(p=>crown[p].all)),'couronnes'],['🚀 Week-end de folie',(()=>{let mx=0,names=[];DATA.players.forEach(p=>{const b=bestWeekend(p);if(b.score>mx){mx=b.score;names=[p]}else if(b.score===mx&&mx>0)names.push(p)});return names.join(' / ')||'—'})(),Math.max(...DATA.players.map(p=>bestWeekend(p).score)), 'points'],['🔥 Série de victoires',maxNames(byAvg,'wins'),Math.max(...byAvg.map(x=>x.wins)),'victoires'],['🛡️ Invincible',maxNames(byAvg,'inv'),Math.max(...byAvg.map(x=>x.inv)),'matchs'],['💥 Carton de la saison',maxNames(byAvg,'margin'),Math.max(...byAvg.map(x=>x.margin)),'buts d’écart'],['🚀 Festival offensif',maxNames(byAvg,'max'),Math.max(...byAvg.map(x=>x.max)),'buts dans un match']];const minBc=Math.min(...byAvg.filter(x=>isFinite(x.bc)).map(x=>x.bc));awards.push(['Meilleure défense',byAvg.filter(x=>x.bc===minBc).map(x=>x.p).join(' / ')||'—',isFinite(minBc)?minBc.toFixed(2):'—','BC / match']);$('#awardCards').innerHTML=awards.map(([l,v,s,sub])=>card(l,v,`${s} ${sub}`)).join('');$('#offensiveTable').innerHTML=table(['Joueur','Buts réels','Buts MPG','% MPG','Buts / match'],byAvg.map(x=>`<tr><td class="player">${x.p}</td><td class="num">${x.normal}</td><td class="num">${x.mpg}</td><td class="num">${pct(x.ratio)}</td><td class="num">${x.avg.toFixed(2)}</td></tr>`));const kingRows=DATA.players.map(p=>({p,...crown[p]})).sort((a,b)=>b.all-a.all||b.solo-a.solo);$('#kingsTable').innerHTML=table(['#','Joueur','Couronnes','Solo','Ex æquo'],kingRows.map((x,i)=>`<tr><td class="rank">${i+1}</td><td class="player">${x.p}</td><td class="num">${x.all}</td><td class="num">${x.solo}</td><td class="num">${x.tie}</td></tr>`));$('#rivalriesTable').innerHTML=table(['Joueur','🎯 Victime préférée','Pts/match','🐈 Bête noire','Pts/match'],DATA.players.map(p=>{const arr=DATA.players.filter(o=>o!==p).map(o=>({o,...h2h(p,o,m=>isRegular(m))})).filter(x=>x.matches);if(!arr.length)return `<tr><td class="player">${p}</td><td colspan="4" class="muted">Pas encore assez de confrontations</td></tr>`;const mx=Math.max(...arr.map(x=>x.ppm)),mn=Math.min(...arr.map(x=>x.ppm));return `<tr><td class="player">${p}</td><td>${arr.filter(x=>x.ppm===mx).map(x=>x.o).join(' / ')}</td><td class="num">${mx.toFixed(2)}</td><td>${arr.filter(x=>x.ppm===mn).map(x=>x.o).join(' / ')}</td><td class="num">${mn.toFixed(2)}</td></tr>`}))}
function maxNames(arr,key){const mx=Math.max(...arr.map(x=>n(x[key])));return arr.filter(x=>n(x[key])===mx).map(x=>x.p).join(' / ')||'—'}function pct(x){return `${(x*100).toFixed(1).replace('.',',')} %`}
const chartColors = ['#36a2eb', '#ff6384', '#ff9f40', '#ffcd56', '#4bc0c0', '#9966ff'];
const chartSelections = {overview: new Set(), share: new Set()};

function renderChart() {
  const rows = weekly();
  chart?.destroy();
  chart = null;
  const view = $('.view.active');
  const panel = view.querySelector('.chart-panel');
  if (!panel) return;
  const hiddenPlayers = chartSelections[view.id];
  const fallback = panel.querySelector('.muted');
  const legend = panel.querySelector('.chart-legend');
  const body = panel.querySelector('.chart-body');
  legend.replaceChildren();
  if (!window.Chart || !rows.length) {
    body.classList.add('hidden');
    fallback.classList.remove('hidden');
    fallback.textContent = rows.length ? 'Graphique temporairement indisponible.' : 'Le graphique apparaîtra après la première journée.';
    return;
  }
  body.classList.remove('hidden');
  fallback.classList.add('hidden');
  chart = new Chart(body.querySelector('canvas'), {
    type: 'line',
    data: {
      labels: rows.map(row => row.week),
      datasets: DATA.players.map((player, index) => ({
        label: player,
        data: rows.map(row => row[player + 'Cum']),
        hidden: hiddenPlayers.has(player),
        borderColor: chartColors[index % chartColors.length],
        backgroundColor: chartColors[index % chartColors.length],
        borderWidth: 2.5,
        tension: .32,
        pointRadius: rows.length > 25 ? 2 : 3,
        pointHoverRadius: 5
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: false,
      interaction: {mode: 'index', intersect: false},
      plugins: {legend: {display: false}, tooltip: {padding: 12}},
      scales: {
        y: {beginAtZero: true, grid: {color: '#e5ece8'}, ticks: {precision: 0}},
        x: {grid: {display: false}, ticks: {maxTicksLimit: 12, maxRotation: 0}}
      }
    }
  });
  chart.data.datasets.forEach((dataset, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'legend-player';
    button.style.setProperty('--player-color', dataset.borderColor);
    button.textContent = dataset.label;
    button.setAttribute('aria-pressed', String(!dataset.hidden));
    button.onclick = () => {
      const visible = !chart.isDatasetVisible(index);
      if (visible) hiddenPlayers.delete(dataset.label);
      else hiddenPlayers.add(dataset.label);
      chart.setDatasetVisibility(index, visible);
      chart.update();
      button.setAttribute('aria-pressed', String(visible));
    };
    legend.append(button);
  });
}

function matchWeeks(){return [...new Set(validMatches().map(m=>m['Week-end']).filter(Boolean))].sort((a,b)=>weekNum(a)-weekNum(b))}
function standingAtWeek(w){const k=weekNum(w);return DATA.players.map(p=>{const s=statsFor(p,m=>weekNum(m['Week-end'])<=k,true);const pr=primesFor(p,x=>weekNum(x['Week-end global'])<=k);return{p,...s,pr,total:s.pts+pr}}).sort(sortStandings)}
function rankMap(rows){return Object.fromEntries(rows.map((x,i)=>[x.p,i+1]))}
function renderDailyStanding() {
  const weeks = matchWeeks();
  const week = $('#summaryWeek').value || weeks.at(-1);
  if (!week) {
    $('#summaryStanding').textContent = 'Aucun résultat saisi.';
    return;
  }
  const current = standingAtWeek(week);
  const previousWeek = weeks[weeks.indexOf(week) - 1];
  const previous = previousWeek ? standingAtWeek(previousWeek) : null;
  const prevRank = previous ? rankMap(previous) : null;
  $('#summaryStanding').innerHTML=table(['#','Joueur','Total','Δ rang','BP','BC','Diff'],current.map((x,i)=>{const delta=previous?prevRank[x.p]-(i+1):0;const d=previous?(delta>0?`▲ ${delta}`:delta<0?`▼ ${Math.abs(delta)}`:'—'):'—';return `<tr class="podium-row podium-row-${i+1}"><td class="rank">${i<3?`<span class="rank-medal">${rankMedal(i)}</span>`:i+1}</td><td class="player">${esc(x.p)}</td><td class="num"><b>${x.total}</b></td><td class="num ${delta>0?'positive':delta<0?'negative':''}">${d}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num ${x.Diff>0?'positive':x.Diff<0?'negative':''}">${x.Diff>0?'+':''}${x.Diff}</td></tr>`}));
}

async function loadData() {
  if (!CFG.DATA_URL) {
    $('#dataStatus').textContent = 'Données de secours';
    renderAll();
    return;
  }
  const refresh = $('#refreshBtn');
  refresh.disabled = true;
  $('#dataStatus').textContent = 'Actualisation…';
  try {
    const response = await fetch(CFG.DATA_URL, {cache: 'no-store', signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error(response.status);
    const payload = await response.json();
    if (!Array.isArray(payload.matches) || !Array.isArray(payload.players) || !payload.players.length) {
      throw new Error('Données Google Sheets invalides');
    }
    DATA = payload;
    $('#dataStatus').textContent = 'Google Sheets à jour';
  } catch (error) {
    console.error(error);
    $('#dataStatus').textContent = DATA === window.MPG_SNAPSHOT
      ? 'Données de secours' : 'Dernière synchronisation';
  } finally {
    refresh.disabled = false;
  }
  renderAll();
}

function renderAll() {
  populate();
  renderOverview();
  renderChampionships();
  renderH2H();
  renderStats();
  renderDefensiveStats();
  renderDailyStanding();
  window.MPGScores.render(DATA);
  renderChart();
}

const tabs = $$('.tab');
function showView(id) {
  for (const tab of tabs) {
    const active = tab.dataset.view === id;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  for (const view of $$('.view')) view.classList.toggle('active', view.id === id);
  renderChart();
}

function navigate(id, moveFocus = false) {
  if ($('.view.active').id !== id) {
    history.pushState(null, '', id === 'overview' ? '#overview' : '#' + id);
    showView(id);
    window.scrollTo(0, 0);
  }
  if (moveFocus) $('#' + id + ' h1')?.focus({preventScroll: true});
}

function viewFromHash() {
  const id = location.hash.slice(1);
  return tabs.some(tab => tab.dataset.view === id) ? id : 'overview';
}

tabs.forEach(tab => tab.addEventListener('click', () => navigate(tab.dataset.view)));
$$('[data-open-view]').forEach(link => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(link.dataset.openView, true);
}));
window.addEventListener('hashchange', () => showView(viewFromHash()));
for (const id of ['competitionSelect', 'editionSelect', 'includePrimes']) {
  $('#' + id).addEventListener('change', renderChampionships);
}
for (const id of ['h2hCompetition', 'h2hType']) {
  $('#' + id).addEventListener('change', renderH2H);
}
for (const id of ['duelA', 'duelB']) $('#' + id).addEventListener('change', renderDuel);
$('#summaryWeek').addEventListener('change', renderDailyStanding);
$('#refreshBtn').addEventListener('click', loadData);
if (viewFromHash() !== 'overview') showView(viewFromHash());
renderAll();
loadData();
})();
