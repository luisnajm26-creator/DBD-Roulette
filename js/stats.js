// ══════════════════════════════════════════════════════════════════════════════
// PANEL DE ESTADÍSTICAS — tabla completa de todas las perks
// ══════════════════════════════════════════════════════════════════════════════
let _statsSortMode = 'count'; 
let _statsRole = 'surv';

function buildKillerPerkCatalog(){
  const owner = (p, l) => { if(!p.owner) return I18N[l].general_perks;
    const k = KILLERS.find(x => killerKey(x) === p.owner); return k ? k.name[l] : p.owner; };
  return KILLER_PERKS.map(p => ({ id: perkId(p.en), nameEs: p.es, nameEn: p.en, charEs: owner(p,'es'), charEn: owner(p,'en') }));
}

function setStatsRole(role){
  _statsRole = role;
  ['surv','kill'].forEach(r => document.getElementById('role-'+r).classList.toggle('active', r === role));
  renderStatsTable();
}

function buildFullPerkCatalog(){
  const catalog = []; 
  const seen = new Set();
  SURVIVORS.forEach(s => {
    s.perks.en.forEach((pEn, pi) => {
      if(!seen.has(pEn)){
        seen.add(pEn);
        catalog.push({ id: perkId(pEn), nameEs: s.perks.es[pi], nameEn: pEn, charEs: s.name.es||s.name.en, charEn: s.name.en });
      }
    });
  });
  GENERAL_PERKS.forEach(gp => {
    if(!seen.has(gp.en)){
      seen.add(gp.en);
      catalog.push({ id: perkId(gp.en), nameEs: gp.es, nameEn: gp.en, charEs: I18N.es.general_perks, charEn: I18N.en.general_perks });
    }
  });
  return catalog;
}

function setSortStats(mode){
  _statsSortMode = mode;
  document.querySelectorAll('.stats-sort-btn').forEach(b => b.classList.remove('active'));
  const btnMap = { count:'sort-count', zero:'sort-zero', alpha:'sort-alpha', veto:'sort-veto' };
  const btn = document.getElementById(btnMap[mode]);
  if(btn) btn.classList.add('active');
  renderStatsTable();
}

function renderStatsTable(){
  const kill = _statsRole === 'kill';
  const catalog = kill ? buildKillerPerkCatalog() : buildFullPerkCatalog();
  const counts = kill ? statsKillerPerks : statsSurvPerks;
  const query = norm(document.getElementById('stats-search')?.value || '');
  const maxCount = Math.max(1, ...Object.values(counts));
  const totalSpins = Object.values(counts).reduce((a,b)=>a+b, 0);
  const totalPerks = catalog.length;
  const seenPerks = catalog.filter(p => (counts[p.id] || 0) > 0).length;
  const zeroPerks = totalPerks - seenPerks;

  const summaryEl = document.getElementById('stats-summary-row');
  if(summaryEl) summaryEl.innerHTML = `
    <div>${t('stats_total')}: <span>${totalSpins}</span></div>
    <div>${t('stats_seen')}: <span>${seenPerks} / ${totalPerks}</span></div>
    <div>${t('stats_unseen')}: <span style="color:var(--muted)">${zeroPerks}</span></div>`;

  let filtered = catalog.filter(p => {
    const name = lang === 'es' ? p.nameEs : p.nameEn;
    const char = lang === 'es' ? p.charEs : p.charEn;
    return !query || norm(name).includes(query) || norm(char).includes(query);
  });

  filtered.sort((a, b) => {
    const cA = counts[a.id] || 0;
    const cB = counts[b.id] || 0;
    if(_statsSortMode === 'count')  return cB - cA || a.nameEs.localeCompare(b.nameEs);
    if(_statsSortMode === 'veto')   return vetoedPerks.has(b.id) - vetoedPerks.has(a.id) || a.nameEs.localeCompare(b.nameEs);
    if(_statsSortMode === 'zero')   return cA - cB || a.nameEs.localeCompare(b.nameEs);
    if(_statsSortMode === 'alpha')  return (lang==='es'?a.nameEs:a.nameEn).localeCompare(lang==='es'?b.nameEs:b.nameEn);
    return 0;
  });

  function countColor(c){
    if(c === 0)              return 'count-0';
    if(c <= maxCount * 0.25) return 'count-low';
    if(c <= maxCount * 0.5)  return 'count-mid';
    if(c <= maxCount * 0.75) return 'count-high';
    return 'count-top';
  }

  const tbody = document.getElementById('stats-tbody');
  if(!tbody) return;

  if(filtered.length === 0){
    tbody.innerHTML = `<tr><td colspan="3" style="color:var(--muted);text-align:center;padding:20px;">${t('stats_empty')}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(p => {
    const count = counts[p.id] || 0;
    const pct = maxCount > 0 ? (count / maxCount * 100).toFixed(0) : 0;
    const name = lang === 'es' ? p.nameEs : p.nameEn;
    const char = lang === 'es' ? p.charEs : p.charEn;
    const barColor = count === 0 ? 'var(--border)' :
                     count <= maxCount*0.25 ? 'var(--muted)' :
                     count <= maxCount*0.5  ? 'var(--cream)' :
                     count <= maxCount*0.75 ? 'var(--orange)' : 'var(--red2)';
    const veto = vetoedPerks.has(p.id);
    return `<tr${veto ? ' class="vetoed"' : ''}>
      <td class="count-cell ${countColor(count)}">${count}</td>
      <td>
        <div>${name}</div>
        <div class="stats-perk-char">${char}</div>
        <div class="stats-bar"><div class="stats-bar-fill" style="width:${pct}%;background:${barColor};"></div></div>
      </td>
      <td><button class="veto-btn" aria-pressed="${veto}" title="${escAttr(t('veto_title'))}" aria-label="${escAttr(t('veto_title') + ': ' + name)}" onclick="toggleVeto('${p.id}',this)">&#128683;</button></td>
    </tr>`;
  }).join('');
}

function showStats(){
  if(!statsKillMods) statsKillMods = {0:0,1:0,2:0,3:0,4:0};
  if(!statsSurvPerks) statsSurvPerks = {};

  const killSummary = document.getElementById('stats-kill-summary');
  if(killSummary){
    const totalK = Object.values(statsKillMods).reduce((a,b)=>a+b,0);
    killSummary.innerHTML = `
      <div class="stats-sort-label" style="margin-bottom:6px;">${t('stats_kill')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${[0,1,2,3,4].map(i=>{
          const colors=['var(--green2)','var(--cream)','var(--cream)','var(--orange)','var(--red2)'];
          const labels=['4P','3P','2P','1P','0P'];
          const v=statsKillMods[i]||0;
          return `<div class="stat-chip">
            <b style="color:${colors[i]}">${v}</b>
            <small>${labels[i]}</small>
          </div>`;
        }).join('')}
        <div class="stat-chip">
          <b style="color:var(--muted)">${totalK}</b>
          <small>TOTAL</small>
        </div>
      </div>`;
  }

  const searchEl = document.getElementById('stats-search');
  if(searchEl) searchEl.value = '';
  _statsSortMode = 'count';
  document.querySelectorAll('.stats-sort-btn').forEach(b=>b.classList.remove('active'));
  const sc = document.getElementById('sort-count'); if(sc) sc.classList.add('active');
  // se abre con las perks de la pestaña que se está viendo
  setStatsRole(document.getElementById('panel-killer').classList.contains('active') ? 'kill' : 'surv');
  document.getElementById('backup-msg').textContent = '';
  document.getElementById('stats-overlay').classList.add('show');
}

function closeStats(){
  document.getElementById('stats-overlay').classList.remove('show');
}

function resetStats(){
  if(!confirm(t('confirm_clear'))) return;
  statsSurvPerks = {};
  statsKillerPerks = {};
  statsKillMods = {0:0,1:0,2:0,3:0,4:0};
  killStreak = { now:0, best:0 };
  save(); updateKillerCount();
  showStats();
}
