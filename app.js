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
function latestWeek(){const ws=weekly();return ws.length?ws[ws.length-1]:null}
function formFor(p,limit=5){return playerMatches(p).sort((a,b)=>n(b['Ordre match'])-n(a['Ordre match'])).slice(0,limit).map(m=>matchOutcome(m,p))}
function goalsNormal(p){return playerMatches(p).reduce((s,m)=>s+n(m.Domicile===p?m['Buts normaux dom.']:m['Buts normaux Ext']),0)}
function goalsMPG(p){return playerMatches(p).reduce((s,m)=>s+n(m.Domicile===p?m['Buts MPG Dom.']:m['Buts MPG Ext.']),0)}
function maxWinMargin(p){return Math.max(0,...playerMatches(p).map(m=>{const home=m.Domicile===p,gf=n(home?m['Total Dom']:m['Total Ext.']),ga=n(home?m['Total Ext.']:m['Total Dom']);return gf>ga?gf-ga:0}))}
function maxGoals(p){return Math.max(0,...playerMatches(p).map(m=>n(m.Domicile===p?m['Total Dom']:m['Total Ext.'])))}
function streak(p,mode='wins'){const seq=playerMatches(p).sort((a,b)=>n(a['Ordre match'])-n(b['Ordre match'])).map(m=>matchOutcome(m,p));let best=0,cur=0;seq.forEach(r=>{const ok=mode==='wins'?r==='V':r!=='D';cur=ok?cur+1:0;best=Math.max(best,cur)});return best}
function crowns(){const rows=weekly();let c=Object.fromEntries(DATA.players.map(p=>[p,{all:0,solo:0,tie:0}]));rows.forEach(r=>{const mx=Math.max(...DATA.players.map(p=>r[p]));if(mx<=0)return;const kings=DATA.players.filter(p=>r[p]===mx);kings.forEach(p=>{c[p].all++; if(kings.length===1)c[p].solo++;else c[p].tie++})});return c}
function bestWeekend(p){const rows=weekly(),mx=Math.max(0,...rows.map(r=>r[p]));const weeks=rows.filter(r=>r[p]===mx&&mx>0).map(r=>r.week);return{score:mx,weeks}}
function h2h(a,b,filter=()=>true){const ms=validMatches().filter(m=>filter(m)&&((m.Domicile===a&&m.Extérieur===b)||(m.Domicile===b&&m.Extérieur===a)));let V=0,N=0,D=0,BP=0,BC=0,normal=0,mpg=0,pts=0;ms.forEach(m=>{const home=m.Domicile===a,gf=n(home?m['Total Dom']:m['Total Ext.']),ga=n(home?m['Total Ext.']:m['Total Dom']);BP+=gf;BC+=ga;normal+=n(home?m['Buts normaux dom.']:m['Buts normaux Ext']);mpg+=n(home?m['Buts MPG Dom.']:m['Buts MPG Ext.']);if(gf>ga)V++;else if(gf===ga)N++;else D++;pts+=matchPoints(m,a)});return{V,N,D,BP,BC,normal,mpg,pts,matches:ms.length,ppm:ms.filter(isRegular).length?pts/ms.filter(isRegular).length:0}}
function table(headers,rows,cls=''){return `<div class="table-wrap"><table class="${cls}"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
function renderPodium(rows){
  const top=rows.slice(0,3);
  if(!top.length){$('#podium').innerHTML='';return}
  const order=[top[1],top[0],top[2]].filter(Boolean);
  $('#podium').innerHTML=`<div class="podium-head"><h2>Podium général</h2><span class="podium-note">Primes incluses</span></div><div class="podium-stage">${order.map((x,idx)=>{const place=top.indexOf(x)+1;return `<article class="podium-step podium-${place}"><div class="podium-medal">${place===1?'🥇':place===2?'🥈':'🥉'}</div><div class="podium-player">${esc(x.p)}</div><div class="podium-points">${x.total} pts</div><div class="podium-meta">${x.pts} pts + ${x.pr} primes</div></article>`}).join('')}</div>`
}
function renderOverview(){const o=overall(),w=latestWeek(),crow=crowns();renderPodium(o);const top=o[0];const king=w?(()=>{const mx=Math.max(...DATA.players.map(p=>w[p]));return DATA.players.filter(p=>w[p]===mx).join(' / ')})(): '—';const kingScore=w?Math.max(...DATA.players.map(p=>w[p])):0;const bestAttack=[...o].sort((a,b)=>b.BP-a.BP)[0];const bestDef=[...o].filter(x=>x.matches).sort((a,b)=>a.BC/a.matches-b.BC/b.matches)[0];$('#heroCards').innerHTML=[card('🏆 Leader général',top?.p||'—',top?`${top.total} pts`:'Aucun match','mpg'),card('👑 Roi du dernier WE',king,w?`${w.week} · ${kingScore} pts`:'—'),card('⚽ Meilleure attaque',bestAttack?.p||'—',bestAttack?`${bestAttack.BP} buts`:'—'),card('🧱 Muraille',bestDef?.p||'—',bestDef?`${(bestDef.BC/bestDef.matches).toFixed(2)} BC/match`:'—')].join('');
$('#generalTable').innerHTML=table(['#','Joueur','Pts','Primes','Total','G','N','P','BP','BC','Diff'],o.map((x,i)=>`<tr class="podium-row podium-row-${i+1}"><td class="rank">${i<3?`<span class="rank-medal">${rankMedal(i)}</span>`:i+1}</td><td class="player">${esc(x.p)}</td><td class="num">${x.pts}</td><td class="num">${x.pr}</td><td class="num"><b>${x.total}</b></td><td class="num">${x.G}</td><td class="num">${x.N}</td><td class="num">${x.P}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num ${x.Diff>0?'positive':x.Diff<0?'negative':''}">${x.Diff>0?'+':''}${x.Diff}</td></tr>`));
const formRows=DATA.players.map(p=>{const ms=playerMatches(p).sort((a,b)=>n(b['Ordre match'])-n(a['Ordre match'])).slice(0,5);const form=ms.map(m=>matchOutcome(m,p));let V=form.filter(x=>x==='V').length,N=form.filter(x=>x==='N').length,D=form.filter(x=>x==='D').length,BP=0,BC=0;ms.forEach(m=>{const home=m.Domicile===p;BP+=n(home?m['Total Dom']:m['Total Ext.']);BC+=n(home?m['Total Ext.']:m['Total Dom'])});const last=form[0],st=last?form.findIndex(x=>x!==last):-1;const streakNow=last?(st===-1?form.length:st):0;return{p,ms,form,V,N,D,BP,BC,pts:V*3+N,diff:BP-BC,last,streakNow}}).sort((a,b)=>b.pts-a.pts||b.diff-a.diff||b.BP-a.BP||b.V-a.V||DATA.players.indexOf(a.p)-DATA.players.indexOf(b.p));
$('#formTable').innerHTML=table(['#','Joueur','Forme','V','N','D','Pts','BP','BC','Diff','Série'],formRows.map((x,i)=>`<tr class="form-rank-row form-rank-row-${i+1}"><td class="rank">${i+1}</td><td class="player">${x.p}</td><td><div class="form">${x.form.map(r=>`<span class="badge ${r}">${r}</span>`).join('')||'—'}</div></td><td class="num">${x.V}</td><td class="num">${x.N}</td><td class="num">${x.D}</td><td class="num form-score ${x.pts>=10?'hot':x.pts<=3?'cold':''}">${x.pts}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num ${x.diff>0?'positive':x.diff<0?'negative':''}">${x.diff>0?'+':''}${x.diff}</td><td>${x.last?`${x.streakNow} ${x.last}`:'—'}</td></tr>`),'form-table');renderChart()}
function card(label,value,sub='',cls=''){return `<div class="card ${cls}"><div class="label">${label}</div><div class="value">${esc(value)}</div><div class="sub">${esc(sub)}</div></div>`}
function populate(){const compOpts=['Toutes compétitions',...(DATA.competitions||[])];['competitionSelect','h2hCompetition'].forEach(id=>{const el=$('#'+id);const prev=el.value;el.innerHTML=compOpts.map(x=>`<option>${esc(x)}</option>`).join('');if(prev&&compOpts.includes(prev))el.value=prev});const ed=$('#editionSelect'),prevEd=ed.value;ed.innerHTML=['Toutes éditions','Saison 1','Saison 2','Saison 3'].map(x=>`<option>${x}</option>`).join('');if(prevEd)ed.value=prevEd;['duelA','duelB'].forEach(id=>{const el=$('#'+id),prev=el.value;el.innerHTML=DATA.players.map(p=>`<option>${p}</option>`).join('');if(prev&&DATA.players.includes(prev))el.value=prev});if(!$('#duelB').value||$('#duelB').value===$('#duelA').value)$('#duelB').selectedIndex=1;const sw=$('#summaryWeek');if(sw){const prev=sw.value,ws=matchWeeks();sw.innerHTML=ws.map(w=>`<option>${esc(w)}</option>`).join('');if(prev&&ws.includes(prev))sw.value=prev;else if(ws.length)sw.value=ws[ws.length-1]}}
function compFilter(){const c=$('#competitionSelect').value,e=$('#editionSelect').value;return m=>(c==='Toutes compétitions'||m.Championnat===c)&&(e==='Toutes éditions'||m['Édition']===e)}
function renderChampionships(){const f=compFilter(),inc=$('#includePrimes').checked;const c=$('#competitionSelect').value,e=$('#editionSelect').value;const rows=DATA.players.map(p=>{const s=statsFor(p,f,true);const pr=inc?primesFor(p,x=>(c==='Toutes compétitions'||x.Championnat===c)&&(e==='Toutes éditions'||x['Édition']===e)):0;return{p,...s,pr,total:s.pts+pr}}).sort(sortStandings);$('#championshipTable').innerHTML=table(['#','Joueur','Pts matchs','Primes','Total','G','N','P','BP','BC','Diff'],rows.map((x,i)=>`<tr class="podium-row podium-row-${i+1}"><td class="rank">${i<3?`<span class="rank-medal">${rankMedal(i)}</span>`:i+1}</td><td class="player">${x.p}</td><td class="num">${x.pts}</td><td class="num">${x.pr}</td><td class="num"><b>${x.total}</b></td><td class="num">${x.G}</td><td class="num">${x.N}</td><td class="num">${x.P}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num">${x.Diff}</td></tr>`));const groups=['Ligue 1','Premier League','Serie A','Super League','Ligue des Champions'];$('#countryKings').innerHTML=groups.map(g=>{const rs=DATA.players.map(p=>{const sf=statsFor(p,m=>groupOf(m.Championnat)===g,true),pr=primesFor(p,x=>groupOf(x.Championnat)===g);return{p,...sf,pr,total:sf.pts+pr}}).sort(sortStandings);return card(`👑 Roi · ${g}`,rs[0]?.p||'—',`${rs[0]?.total||0} pts`,`comp-card comp-${compClass(g)}`)}).join('');const panel=$('#championshipPanel');if(panel){panel.className=`panel championship-panel theme-${compClass(c)}`}}
function hFilter(){const c=$('#h2hCompetition').value,t=$('#h2hType').value;return m=>(c==='Toutes compétitions'||m.Championnat===c)&&(t==='all'||(t==='regular'&&isRegular(m))||(t==='playoff'&&!isRegular(m)))}
function renderH2H(){const f=hFilter();$('#matrix').innerHTML=table(['Joueur',...DATA.players],DATA.players.map(a=>`<tr><td class="player">${a}</td>${DATA.players.map(b=>{if(a===b)return'<td class="self">—</td>';const x=h2h(a,b,f);return `<td><div class="cell-main">${x.V}V ${x.N}N ${x.D}D</div><div class="cell-sub">${x.BP}-${x.BC}</div></td>`}).join('')}</tr>`),'matrix');renderDuel()}
function renderDuel(){const a=$('#duelA').value,b=$('#duelB').value;if(!a||!b||a===b){$('#duelDetail').innerHTML='<div class="muted">Sélectionnez deux joueurs différents.</div>';return}const x=h2h(a,b,hFilter()),y=h2h(b,a,hFilter());$('#duelDetail').innerHTML=`<div class="duel-grid">${[['Bilan',`${x.V}V · ${x.N}N · ${x.D}D`],['Buts',`${x.BP} – ${x.BC}`],['Buts normaux',`${x.normal} – ${y.normal}`],['Buts MPG',`${x.mpg} – ${y.mpg}`],['Points rég.',`${x.pts} – ${y.pts}`],['Pts / match rég.',`${x.ppm.toFixed(2)} – ${y.ppm.toFixed(2)}`]].map(([l,v])=>`<div class="metric"><div class="m-label">${l}</div><div class="m-value">${v}</div></div>`).join('')}</div>`}
function renderStats(){const crown=crowns(), os=overall();const byAvg=DATA.players.map(p=>{const s=statsFor(p);return{p,avg:s.matches?s.BP/s.matches:0,bc:s.matches?s.BC/s.matches:Infinity,mpg:goalsMPG(p),normal:goalsNormal(p),ratio:s.BP?goalsMPG(p)/s.BP:0,max:maxGoals(p),margin:maxWinMargin(p),wins:streak(p,'wins'),inv:streak(p,'inv')}});const awards=[['⚽ Machine à buts',maxNames(byAvg,'avg'),Math.max(...byAvg.map(x=>x.avg)).toFixed(2),'buts / match'],['🎮 MPG Addict',maxNames(byAvg,'ratio'),pct(Math.max(...byAvg.map(x=>x.ratio))),'des buts en MPG'],['👑 Roi des week-ends',maxNames(DATA.players.map(p=>({p,v:crown[p].all})),'v'),Math.max(...DATA.players.map(p=>crown[p].all)),'couronnes'],['🚀 Week-end de folie',(()=>{let mx=0,names=[];DATA.players.forEach(p=>{const b=bestWeekend(p);if(b.score>mx){mx=b.score;names=[p]}else if(b.score===mx&&mx>0)names.push(p)});return names.join(' / ')||'—'})(),Math.max(...DATA.players.map(p=>bestWeekend(p).score)), 'points'],['🔥 Série de victoires',maxNames(byAvg,'wins'),Math.max(...byAvg.map(x=>x.wins)),'victoires'],['🛡️ Invincible',maxNames(byAvg,'inv'),Math.max(...byAvg.map(x=>x.inv)),'matchs'],['💥 Carton de la saison',maxNames(byAvg,'margin'),Math.max(...byAvg.map(x=>x.margin)),'buts d’écart'],['🚀 Festival offensif',maxNames(byAvg,'max'),Math.max(...byAvg.map(x=>x.max)),'buts dans un match']];const minBc=Math.min(...byAvg.filter(x=>isFinite(x.bc)).map(x=>x.bc));awards.push(['🧱 Muraille',byAvg.filter(x=>x.bc===minBc).map(x=>x.p).join(' / ')||'—',isFinite(minBc)?minBc.toFixed(2):'—','BC / match']);$('#awardCards').innerHTML=awards.map(([l,v,s,sub])=>card(l,v,`${s} ${sub}`)).join('');$('#offensiveTable').innerHTML=table(['Joueur','Buts réels','Buts MPG','% MPG','Buts / match'],byAvg.map(x=>`<tr><td class="player">${x.p}</td><td class="num">${x.normal}</td><td class="num">${x.mpg}</td><td class="num">${pct(x.ratio)}</td><td class="num">${x.avg.toFixed(2)}</td></tr>`));const kingRows=DATA.players.map(p=>({p,...crown[p]})).sort((a,b)=>b.all-a.all||b.solo-a.solo);$('#kingsTable').innerHTML=table(['#','Joueur','Couronnes','Solo','Ex æquo'],kingRows.map((x,i)=>`<tr><td class="rank">${i+1}</td><td class="player">${x.p}</td><td class="num">${x.all}</td><td class="num">${x.solo}</td><td class="num">${x.tie}</td></tr>`));$('#rivalriesTable').innerHTML=table(['Joueur','🎯 Victime préférée','Pts/match','🐈 Bête noire','Pts/match'],DATA.players.map(p=>{const arr=DATA.players.filter(o=>o!==p).map(o=>({o,...h2h(p,o,m=>isRegular(m))})).filter(x=>x.matches);if(!arr.length)return `<tr><td class="player">${p}</td><td colspan="4" class="muted">Pas encore assez de confrontations</td></tr>`;const mx=Math.max(...arr.map(x=>x.ppm)),mn=Math.min(...arr.map(x=>x.ppm));return `<tr><td class="player">${p}</td><td>${arr.filter(x=>x.ppm===mx).map(x=>x.o).join(' / ')}</td><td class="num">${mx.toFixed(2)}</td><td>${arr.filter(x=>x.ppm===mn).map(x=>x.o).join(' / ')}</td><td class="num">${mn.toFixed(2)}</td></tr>`}))}
function maxNames(arr,key){const mx=Math.max(...arr.map(x=>n(x[key])));return arr.filter(x=>n(x[key])===mx).map(x=>x.p).join(' / ')||'—'}function pct(x){return `${(x*100).toFixed(1).replace('.',',')} %`}
function renderChart(){const rows=weekly();if(!window.Chart){$('#chartFallback').classList.remove('hidden');return}if(chart)chart.destroy();chart=new Chart($('#pointsChart'),{type:'line',data:{labels:rows.map(r=>r.week),datasets:DATA.players.map(p=>({label:p,data:rows.map(r=>r[p+'Cum']),tension:.32,borderWidth:2.5,pointRadius:rows.length>18?1.5:3,pointHoverRadius:5}))},options:{responsive:true,maintainAspectRatio:false,animation:{duration:450},interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{usePointStyle:true,boxWidth:8,padding:14}},tooltip:{padding:10}},scales:{y:{beginAtZero:true,grid:{color:'#eef1f6'},ticks:{precision:0},title:{display:true,text:'Points cumulés'}},x:{grid:{display:false},ticks:{maxTicksLimit:12,maxRotation:0,autoSkip:true}}}}})}

function matchWeeks(){return [...new Set(validMatches().map(m=>m['Week-end']).filter(Boolean))].sort((a,b)=>weekNum(a)-weekNum(b))}
function standingAtWeek(w){const k=weekNum(w);return DATA.players.map(p=>{const s=statsFor(p,m=>weekNum(m['Week-end'])<=k,true);const pr=primesFor(p,x=>weekNum(x['Week-end global'])<=k);return{p,...s,pr,total:s.pts+pr}}).sort(sortStandings)}
function rankMap(rows){return Object.fromEntries(rows.map((x,i)=>[x.p,i+1]))}
const EDITORIAL_GUIDE={
  minWords:250,maxWords:450,
  historicalRanks:{Valentin:1,Julien:2,Mathieu:3,Sohel:4,Edmoscar:5,Ulysse:6},
  championSortant:'Valentin',
  previousSeasonLabel:'25/26'
};
function deterministicPick(arr,seed=''){if(!arr.length)return'';let h=0;for(const c of String(seed))h=(h*31+c.charCodeAt(0))>>>0;return arr[h%arr.length]}
function formatNames(xs){const a=[...xs].filter(Boolean);if(!a.length)return'personne';if(a.length===1)return a[0];if(a.length===2)return `${a[0]} et ${a[1]}`;return `${a.slice(0,-1).join(', ')} et ${a[a.length-1]}`}
function ordinal(n){return n===1?'1er':`${n}e`}
function matchInfo(m){const hd=n(m['Total Dom']),he=n(m['Total Ext.']);const winner=hd===he?null:(hd>he?m.Domicile:m.Extérieur);const loser=hd===he?null:(hd>he?m.Extérieur:m.Domicile);const wg=winner?(winner===m.Domicile?hd:he):hd;const lg=loser?(loser===m.Domicile?hd:he):he;const wmpg=winner?n(winner===m.Domicile?m['Buts MPG Dom.']:m['Buts MPG Ext.']):0;return{m,hd,he,winner,loser,margin:Math.abs(hd-he),total:hd+he,wg,lg,wmpg,playoff:!isRegular(m)}}
function competitionLabel(m){return `${m.Championnat}${m['Édition']?` · ${m['Édition']}`:''}`}
function weekPlayerStats(p,week){const s=statsFor(p,m=>m['Week-end']===week,true);const pr=primesFor(p,x=>x['Week-end global']===week);return{p,...s,pr,total:s.pts+pr}}
function weekPairStory(week){
  const pairs=[];
  DATA.players.forEach((a,i)=>DATA.players.slice(i+1).forEach(b=>{
    const ms=validMatches().filter(m=>m['Week-end']===week&&((m.Domicile===a&&m.Extérieur===b)||(m.Domicile===b&&m.Extérieur===a)));
    if(ms.length<2)return;
    const x=h2h(a,b,m=>m['Week-end']===week),y=h2h(b,a,m=>m['Week-end']===week);
    let winner=null,loser=null,w=null,l=null;
    if(x.V>x.D){winner=a;loser=b;w=x;l=y}else if(x.D>x.V){winner=b;loser=a;w=y;l=x}
    if(!winner)return;
    const score=Math.abs(w.V-w.D)*10+Math.abs(w.BP-w.BC);
    if(w.V<2&&Math.abs(w.BP-w.BC)<4)return;
    pairs.push({winner,loser,w,l,matches:ms.length,score});
  }));
  return pairs.sort((a,b)=>b.score-a.score)[0]||null
}
function primeBreakdown(primes){
  if(!primes.length)return'';
  const byPlayer={};
  primes.forEach(x=>{const p=x.Joueur;if(!byPlayer[p])byPlayer[p]=[];byPlayer[p].push(x)});
  return Object.entries(byPlayer).map(([p,xs])=>{const pts=xs.reduce((s,x)=>s+n(x.Points),0);const types=[...new Set(xs.map(x=>x['Type prime']).filter(Boolean))];return `${p} +${pts}${types.length?` (${types.join(', ')})`:''}`}).join(' ; ')
}
function renderSummary(){
  const sel=$('#summaryWeek'); if(!sel)return;
  const week=sel.value; const ms=validMatches().filter(m=>m['Week-end']===week); const primes=(DATA.primes||[]).filter(x=>x['Week-end global']===week);
  $('#summaryTitle').textContent=week?`Résumé de ${week}`:'Résumé de la journée';
  $('#summaryStandingTitle').textContent=week?`Classement général après ${week}`:'Classement général';
  if(!week||!ms.length){$('#summaryStatCards').innerHTML='';$('#summaryArticle').innerHTML='<div class="empty-summary">Aucun résultat saisi pour cette journée. Le débrief arrivera dès le premier coup de sifflet final.</div>';$('#summaryScores').innerHTML='';$('#summaryStanding').innerHTML='';return}

  /* Hiérarchie éditoriale : les calculs issus du site font foi. Le texte ne déduit jamais un titre de championnat d'une simple branche, édition ou phase de playoffs. */
  const info=ms.map(matchInfo).sort((a,b)=>b.margin-a.margin||b.total-a.total);
  const wrow=weekly().find(r=>r.week===week)||{week};
  const weekStats=DATA.players.map(p=>weekPlayerStats(p,week));
  const maxPts=Math.max(...DATA.players.map(p=>n(wrow[p]))); const kings=maxPts>0?DATA.players.filter(p=>n(wrow[p])===maxPts):[];
  const biggest=info.find(x=>x.margin>0)||info[0];
  const festival=[...info].sort((a,b)=>Math.max(b.hd,b.he)-Math.max(a.hd,a.he)||b.total-a.total)[0];
  const totalGoals=info.reduce((a,x)=>a+x.total,0); const totalMpg=ms.reduce((a,m)=>a+n(m['Buts MPG Dom.'])+n(m['Buts MPG Ext.']),0);
  const current=standingAtWeek(week),curRank=rankMap(current),weeks=matchWeeks(),idx=weeks.indexOf(week),prevWeek=idx>0?weeks[idx-1]:null,previous=prevWeek?standingAtWeek(prevWeek):null,prevRank=previous?rankMap(previous):null;
  const leader=current[0];
  $('#summaryStatCards').innerHTML=[card('👑 Roi du week-end',kings.length?formatNames(kings):'—',maxPts?`${maxPts} pts`:'0 pt','mpg'),card('💥 Carton',biggest?.winner||'—',biggest?.margin?`${biggest.wg}-${biggest.lg} · +${biggest.margin}`:'Match nul'),card('⚽ Buts inscrits',String(totalGoals),totalMpg?`${totalMpg} buts MPG`:'Aucun but MPG'),card('🏆 Leader après '+week,leader?.p||'—',leader?`${leader.total} pts · ${leader.pr} primes`:'—')].join('');

  const opener=deterministicPick([
    `${week}, ${ms.length} matchs, ${totalGoals} buts : la rédaction avait demandé une reprise tranquille, manifestement personne n’a lu le communiqué.`,
    `${week} est officiellement homologuée : ${ms.length} matchs, ${totalGoals} buts et déjà assez de matière pour convoquer une cellule de crise totalement disproportionnée.`,
    `${week}, ${ms.length} matchs, ${totalGoals} buts. La calculatrice a rendu son premier verdict et, comme souvent, certains ego ont demandé un recomptage.`
  ],week+'open');
  const kingSentence=kings.length?`${kings.length>1?'Au rayon des co-rois':'Le roi'} du week-end, ${formatNames(kings)} signe${kings.length>1?'nt':''} ${maxPts} point${maxPts>1?'s':''}. ${kings.length>1?'La couronne est donc partagée, décision froide, administrative, presque notariale.':'La couronne est méritée ; l’excès de confiance qui va avec reste à la charge du joueur.'}`:'';
  let p1=`${opener} ${kingSentence}`;

  const direct=weekPairStory(week); let p2='';
  if(direct){
    const mpgBit=direct.w.mpg>=3?` Dans le détail, ${direct.w.mpg} de ses ${direct.w.BP} buts sont des buts MPG : même la magie noire a choisi son camp.`:'';
    p2=`Le dossier le plus épais concerne ${direct.winner} et ${direct.loser} : ${direct.matches} confrontations sur la journée, ${direct.w.V} victoire${direct.w.V>1?'s':''} à ${direct.w.D} et ${direct.w.BP}-${direct.w.BC} au score cumulé pour ${direct.winner}.${mpgBit} À ce niveau-là, on ne parle plus vraiment d’un duel : c’est une campagne de destruction en règle, tamponnée par les chiffres.`;
  }else if(biggest&&biggest.margin>0){
    const mpgBit=biggest.wmpg>=2?` ${biggest.wmpg} de ses ${biggest.wg} buts viennent en plus de MPG : quand le jeu participe lui-même au chambrage, la défense peut difficilement déposer une réclamation.`:'';
    p2=deterministicPick([
      `Le carton de la journée appartient à ${biggest.winner}, vainqueur ${biggest.wg}-${biggest.lg} de ${biggest.loser} en ${competitionLabel(biggest.m)}. +${biggest.margin} à la différence : une manière assez peu diplomatique d’ouvrir les discussions.${mpgBit}`,
      `${biggest.winner} a sorti le lance-flammes contre ${biggest.loser} : ${biggest.wg}-${biggest.lg} en ${competitionLabel(biggest.m)}, soit +${biggest.margin} au bilan. L’information est statistique ; l’humiliation, elle, est laissée à l’appréciation du vestiaire.${mpgBit}`,
      `Pour la délicatesse, on repassera : ${biggest.winner} colle un ${biggest.wg}-${biggest.lg} à ${biggest.loser} en ${competitionLabel(biggest.m)}. Le +${biggest.margin} restera dans les tableaux bien après que les excuses auront été oubliées.${mpgBit}`
    ],week+'carton');
  }else{
    p2=`Pas de massacre réglementaire cette fois : le match le plus spectaculaire se termine sur ${biggest.hd}-${biggest.he} entre ${biggest.m.Domicile} et ${biggest.m.Extérieur}. La rédaction prend acte de cette retenue inhabituelle et transmet le dossier au service compétent : la calculatrice.`;
  }

  let p3='';
  if(previous){
    const movers=DATA.players.map(p=>({p,d:prevRank[p]-curRank[p]}));const up=[...movers].sort((a,b)=>b.d-a.d)[0],down=[...movers].sort((a,b)=>a.d-b.d)[0];const oldLeader=previous[0]?.p;
    const leadTxt=oldLeader!==leader.p?`${leader.p} récupère le fauteuil de leader avec ${leader.total} points, primes incluses, et déloge ${oldLeader}. Le changement de propriétaire est enregistré ; les clés du vestiaire peuvent être rendues à l’accueil.`:`${leader.p} conserve le fauteuil avec ${leader.total} points. Pas forcément une dynastie après ${week}, mais suffisamment pour que les poursuivants commencent à regarder la colonne Total un peu trop souvent.`;
    const moveBits=[];if(up&&up.d>0)moveBits.push(`${up.p} gagne ${up.d} place${up.d>1?'s':''}`);if(down&&down.d<0)moveBits.push(`${down.p} recule de ${Math.abs(down.d)} place${Math.abs(down.d)>1?'s':''}`);
    p3=`Au général officiel, ${leadTxt}${moveBits.length?' Dans le mouvement, '+moveBits.join(' tandis que ')+'.':''} Ici, pas de poésie comptable : les points de saison régulière et les primes effectivement saisies font foi.`;
  }else{
    const hist=DATA.historicalSeason?.finalStandings||[];const oldRank=Object.fromEntries(hist.map(x=>[x.player,x.rank]));const titleHolder=hist.find(x=>x.rank===1)?.player||EDITORIAL_GUIDE.championSortant;const top3=current.slice(0,3);
    const leaderHistory=oldRank[leader.p]?`${leader.p}, ${ordinal(oldRank[leader.p])} du général ${EDITORIAL_GUIDE.previousSeasonLabel}, démarre cette fois directement devant.`:`${leader.p} s’installe en tête.`;
    let holderBit='';if(titleHolder&&titleHolder!==leader.p&&curRank[titleHolder])holderBit=` Le champion sortant ${titleHolder} pointe seulement ${ordinal(curRank[titleHolder])}. Ce n’est évidemment pas une crise après une journée, mais c’est précisément le moment où les autres ont le droit de profiter de la photo.`;else if(titleHolder===leader.p)holderBit=` Le champion sortant reprend déjà sa place habituelle ; le concept de suspense est prié de se présenter à l’accueil.`;
    p3=`Premier classement de référence : ${leader.p} mène avec ${leader.total} points, devant ${top3.slice(1).map(x=>x.p).join(' et ')||'le reste de la troupe'}. ${leaderHistory}${holderBit} À J1, personne n’est champion, mais ça n’empêche évidemment personne de fanfaronner.`;
  }

  const playoffs=info.filter(x=>x.playoff); let p4='';
  if(playoffs.length){
    const bits=playoffs.map(x=>{
      const phase=x.m['Type match']||'playoff',label=competitionLabel(x.m);
      if(!x.winner)return `${x.m.Domicile} et ${x.m.Extérieur} se neutralisent ${x.hd}-${x.he} en ${phase.toLowerCase()} de ${label}`;
      if(phase==='Finale'){
        const bonus=primes.filter(pr=>pr.Joueur===x.winner&&pr.Championnat===x.m.Championnat&&pr['Édition']===x.m['Édition']).reduce((s,pr)=>s+n(pr.Points),0);
        return `${x.winner} remporte cette finale ${x.wg}-${x.lg} contre ${x.loser} en ${label}${bonus?` et ajoute ${bonus} point${bonus>1?'s':''} de prime au général`:''}`;
      }
      return `${x.winner} élimine ${x.loser} ${x.wg}-${x.lg} en ${phase.toLowerCase()} de ${label} et se qualifie pour la suite`;
    });
    const pb=primeBreakdown(primes);p4=`Point règlementaire, froid, administratif, presque notarial : ${bits.join(' ; ')}. Une victoire de playoff n’ajoute pas artificiellement trois points au championnat régulier ; seules les qualifications et les primes réellement enregistrées comptent au général.${pb?` Buffet des primes du jour : ${pb}.`:''} ${deterministicPick(['Le podium peut donc bouger sans qu’un seul tableau de saison régulière ne soit réécrit : c’est moche, mais c’est le règlement.','Le tableur ne négocie pas. Les joueurs, eux, auront tout le loisir de le faire dans le groupe.'],week+'playoff')}`;
  }else{
    const byGoals=[...weekStats].sort((a,b)=>b.BP-a.BP||b.Diff-a.Diff),attack=byGoals[0];const byDefense=[...weekStats].filter(x=>x.matches).sort((a,b)=>a.BC-b.BC||b.Diff-a.Diff),defense=byDefense[0];const contrast=[...weekStats].filter(x=>x.matches).sort((a,b)=>(b.BP-b.total*2)-(a.BP-a.total*2))[0];const zeros=weekStats.filter(x=>x.matches&&x.total===0).map(x=>x.p);
    let secondary='';
    if(contrast&&contrast.BP>=5&&contrast.total<=1)secondary=`Mention spéciale à ${contrast.p}, auteur de ${contrast.BP} buts mais seulement ${contrast.total} point${contrast.total>1?'s':''}. Les chiffres sont beaux, les points beaucoup moins : premier dossier sérieux pour le trophée du « mais j’ai pas eu de chatte ». `;
    else if(attack)secondary=`Devant, ${attack.p} compile ${attack.BP} buts sur la journée. ${defense&&defense.p!==attack.p?`À l’autre bout du terrain, ${defense.p} n’en concède que ${defense.BC} : deux façons très différentes de faire passer un message.`:''} `;
    const mpgLine=totalMpg>=3?`${totalMpg} buts MPG ont été inscrits au total ; assez pour rappeler que la logique footballistique reste ici une notion facultative. `:'';
    const zeroLine=zeros.length?`${formatNames(zeros)} termine${zeros.length>1?'nt':''} la journée sans le moindre point. Nouveau départ, certes ; pour la géographie du classement, on repassera.`:'';
    const ending=deterministicPick(['Rien n’est joué, évidemment. Mais suffisamment de choses se sont passées pour que tout le monde actualise le site un peu plus souvent que nécessaire.','Le championnat est encore long. Les captures d’écran, elles, sont déjà parties dans le groupe.','La saison ne fait que commencer. Les dossiers, eux, commencent déjà à s’empiler sur le bureau de la rédaction.'],week+'end');
    p4=`${secondary}${mpgLine}${zeroLine} ${ending}`.trim();
  }

  $('#summaryArticle').innerHTML=[p1,p2,p3,p4].filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join('');

  const scoreRows=info.slice(0,Math.min(6,info.length)).map(x=>`<div class="score-row theme-${compClass(x.m.Championnat)}"><div class="score-meta"><span class="champ-badge">${esc(x.m.Championnat)}</span><span>${esc(x.m['Édition']||'')}</span>${x.playoff?`<span class="playoff-tag">${esc(x.m['Type match'])}</span>`:''}</div><div class="score-main"><span>${esc(x.m.Domicile)}</span><strong>${x.hd} – ${x.he}</strong><span>${esc(x.m.Extérieur)}</span></div><div class="score-sub">${n(x.m['Buts MPG Dom.'])+n(x.m['Buts MPG Ext.'])?`${n(x.m['Buts MPG Dom.'])+n(x.m['Buts MPG Ext.'])} but(s) MPG`:'Buts réels uniquement'}</div></div>`).join('');
  $('#summaryScores').innerHTML=scoreRows||'<div class="muted">Aucun score disponible.</div>';
  $('#summaryStanding').innerHTML=table(['#','Joueur','Total','Δ rang','BP','BC','Diff'],current.map((x,i)=>{const delta=previous?prevRank[x.p]-(i+1):0;const d=previous?(delta>0?`▲ ${delta}`:delta<0?`▼ ${Math.abs(delta)}`:'—'):'—';return `<tr class="podium-row podium-row-${i+1}"><td class="rank">${i<3?`<span class="rank-medal">${rankMedal(i)}</span>`:i+1}</td><td class="player">${esc(x.p)}</td><td class="num"><b>${x.total}</b></td><td class="num ${delta>0?'positive':delta<0?'negative':''}">${d}</td><td class="num">${x.BP}</td><td class="num">${x.BC}</td><td class="num ${x.Diff>0?'positive':x.Diff<0?'negative':''}">${x.Diff>0?'+':''}${x.Diff}</td></tr>`}));
}

async function loadData(){if(!CFG.DATA_URL){$('#dataStatus').textContent=`Snapshot Excel · ${DATA.matches.length} matchs`;renderAll();return}try{$('#dataStatus').textContent='Actualisation…';const r=await fetch(CFG.DATA_URL,{cache:'no-store'});if(!r.ok)throw new Error(r.status);DATA=await r.json();$('#dataStatus').textContent='Google Sheets · live';renderAll()}catch(e){console.error(e);$('#dataStatus').textContent='Snapshot (live indisponible)';DATA=window.MPG_SNAPSHOT;renderAll()}}
function renderAll(){populate();renderOverview();renderChampionships();renderH2H();renderStats();renderSummary()}
$$('.tab').forEach(b=>b.addEventListener('click',()=>{$$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');$$('.view').forEach(v=>v.classList.remove('active'));$('#'+b.dataset.view).classList.add('active')}));['competitionSelect','editionSelect','includePrimes'].forEach(id=>document.addEventListener('change',e=>{if(e.target.id===id)renderChampionships()}));['h2hCompetition','h2hType'].forEach(id=>document.addEventListener('change',e=>{if(e.target.id===id)renderH2H()}));['duelA','duelB'].forEach(id=>document.addEventListener('change',e=>{if(e.target.id===id)renderDuel()}));document.addEventListener('change',e=>{if(e.target.id==='summaryWeek')renderSummary()});$('#refreshBtn').addEventListener('click',loadData);loadData();
})();
