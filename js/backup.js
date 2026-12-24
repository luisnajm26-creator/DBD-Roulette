// ══════════════════════════════════════════════════════════════════════════════
// RESPALDO: exportar e importar el progreso
// El archivo guarda ids estables (no posiciones), así sigue sirviendo aunque se
// agreguen personajes. Al importar, todo se valida contra los datos conocidos:
// nada del archivo llega a la página sin estar en esas listas.
// ══════════════════════════════════════════════════════════════════════════════
const BACKUP_APP = 'dbd-roulette';
const BACKUP_FORMAT = 1;
const BACKUP_MAX_BYTES = 1000000;
const BLOCKED_MOD_LABELS = ['4 PERKS','3 PERKS','2 PERKS','1 PERK','0 PERKS'];

function survivorKey(s){ return perkId(s.name.en); }

function buildBackup(){
  return {
    app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: new Date().toISOString(),
    survivors: [...selectedSurvivors].filter(i => SURVIVORS[i]).map(i => survivorKey(SURVIVORS[i])),
    killers:   [...selectedKillers].filter(i => KILLERS[i]).map(i => killerKey(KILLERS[i])),
    blocked:   [...blockedKillers].filter(i => KILLERS[i]).map(i => ({ killer: killerKey(KILLERS[i]), mod: blockedMods[i] || null })),
    statsPerks: statsSurvPerks,
    statsMods: statsKillMods,
    statsKillerPerks,
    history: spinHistory,
    vetoed: [...vetoedPerks],
    streak: killStreak,
    settings: { generalPerks: useGeneralPerks, killerMods: useKillerMods, killerPerks: useKillerPerks, loadout: useLoadout, group: groupMode, lang, sound: soundOn, fast: speedFast }
  };
}

// Devuelve {data, skipped}; lanza un error si el archivo no es un respaldo de esta ruleta
function parseBackup(text){
  const b = JSON.parse(text);
  if(!b || b.app !== BACKUP_APP || b.format !== BACKUP_FORMAT) throw new Error('formato desconocido');
  let skipped = 0;
  const list = v => Array.isArray(v) ? v : [];
  const isCount = n => Number.isInteger(n) && n >= 0;
  const survIdx = new Map(SURVIVORS.map((s,i) => [survivorKey(s), i]));
  const killIdx = new Map(KILLERS.map((k,i) => [killerKey(k), i]));
  const perkIds = new Set(buildFullPerkCatalog().map(p => p.id));
  const toIndexes = (keys, map) => list(keys).reduce((out, key) => {
    if(map.has(key)) out.push(map.get(key)); else skipped++;
    return out;
  }, []);

  const blocked = [], mods = {};
  list(b.blocked).forEach(x => {
    const i = killIdx.get(x && x.killer);
    if(i === undefined){ skipped++; return; }
    blocked.push(i);
    if(BLOCKED_MOD_LABELS.includes(x.mod)) mods[i] = x.mod;
  });

  const statsPerks = {};
  Object.entries(b.statsPerks || {}).forEach(([id, n]) => {
    if(perkIds.has(id) && isCount(n)) statsPerks[id] = n; else skipped++;
  });
  const killPerkIds = new Set(KILLER_PERKS.map(p => perkId(p.en)));
  const statsKiller = {};
  Object.entries(b.statsKillerPerks || {}).forEach(([id, n]) => {
    if(killPerkIds.has(id) && isCount(n)) statsKiller[id] = n; else skipped++;
  });
  const statsMods = {};
  [0,1,2,3,4].forEach(i => { const n = (b.statsMods || {})[i]; statsMods[i] = isCount(n) ? n : 0; });

  const history = list(b.history).reduce((out, e) => {
    if(e && Number.isFinite(e.ts) && e.type === 'surv' && Array.isArray(e.perks) && e.perks.every(id => perkIds.has(id))){
      out.push({ ts: e.ts, type: 'surv', perks: e.perks.slice(0, 4) });
    } else if(e && Number.isFinite(e.ts) && e.type === 'kill' && killIdx.has(e.killer)){
      out.push({ ts: e.ts, type: 'kill', killer: e.killer,
        mod: [0,1,2,3,4].includes(e.mod) ? e.mod : null,
        outcome: ['win','loss'].includes(e.outcome) ? e.outcome : null,
        perks: list(e.perks).filter(id => killPerkIds.has(id)).slice(0, 4) });
    } else skipped++;
    return out;
  }, []).slice(0, HISTORY_MAX);

  const vetoed = list(b.vetoed).filter(id => perkIds.has(id) || killPerkIds.has(id) || (skipped++, false));
  const now = isCount((b.streak || {}).now) ? b.streak.now : 0;
  const streak = { now, best: Math.max(now, isCount((b.streak || {}).best) ? b.streak.best : 0) };
  const survivors = toIndexes(b.survivors, survIdx);
  const killers = toIndexes(b.killers, killIdx);

  const s = b.settings || {};
  const bool = (v, current) => typeof v === 'boolean' ? v : current;
  // "skipped" se lee aquí, cuando ya se revisaron todas las listas
  return { skipped, data: {
    survivors, killers,
    blocked, mods, statsPerks, statsMods, statsKiller, history, vetoed, streak,
    generalPerks: bool(s.generalPerks, useGeneralPerks), killerMods: bool(s.killerMods, useKillerMods),
    killerPerks: bool(s.killerPerks, useKillerPerks),
    loadout: bool(s.loadout, useLoadout), group: bool(s.group, groupMode),
    sound: bool(s.sound, soundOn), fast: bool(s.fast, speedFast),
    lang: Object.prototype.hasOwnProperty.call(I18N, s.lang) ? s.lang : lang
  }};
}

function applyBackup(d){
  selectedSurvivors = new Set(d.survivors);
  selectedKillers = new Set(d.killers);
  blockedKillers = new Set(d.blocked);
  blockedMods = d.mods;
  statsSurvPerks = d.statsPerks;
  statsKillMods = d.statsMods;
  statsKillerPerks = d.statsKiller;
  spinHistory = d.history;
  vetoedPerks = new Set(d.vetoed);
  killStreak = d.streak;
  useLoadout = d.loadout; groupMode = d.group;
  useGeneralPerks = d.generalPerks; useKillerMods = d.killerMods; useKillerPerks = d.killerPerks;
  soundOn = d.sound; speedFast = d.fast; lang = d.lang;

  // lo que estaba en pantalla ya no corresponde a estos datos
  lastKillerResult = null; _curKillEntry = null; _lastWinLossKiller = null;
  _killFinalIdx = null; _killFinalModIdx = null; _killFinalMod = null;
  _survFinalPerks = []; _survLoadout = []; _killLoadout = []; _groupBuilds = null; lastSpinPerks = new Set();
  resetKillerPerks(); _lastKillPerks = new Set();
  document.getElementById('killer-actions').style.display = 'none';
  document.getElementById('surv-result').innerHTML = '<p class="empty-msg" data-i="surv_empty"></p>';
  document.getElementById('killer-result').innerHTML = '<p class="empty-msg" data-i="kill_empty"></p>';
  save();
  setLang(lang);
}

function backupMessage(key, isError, count){
  const el = document.getElementById('backup-msg');
  el.textContent = t(key).replace('{n}', count);
  el.classList.toggle('error', !!isError);
}

function exportBackup(){
  const url = URL.createObjectURL(new Blob([JSON.stringify(buildBackup(), null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `dbd-ruleta-progreso-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  backupMessage('backup_exported');
}

function pickBackupFile(){
  if(!spinning) document.getElementById('backup-file').click();
}

async function importBackup(input){
  const file = input.files[0];
  input.value = '';                       // permite volver a elegir el mismo archivo
  if(!file || spinning) return;
  let parsed;
  try{
    if(file.size > BACKUP_MAX_BYTES) throw new Error('archivo demasiado grande');
    parsed = parseBackup(await file.text());
  }catch(e){ backupMessage('backup_invalid', true); return; }
  if(!confirm(t('backup_confirm'))) return;
  applyBackup(parsed.data);
  showStats();
  backupMessage(parsed.skipped ? 'backup_partial' : 'backup_imported', false, parsed.skipped);
}
