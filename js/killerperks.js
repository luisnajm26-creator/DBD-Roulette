// ══════════════════════════════════════════════════════════════════════════════
// PERKS DE ASESINO
// Tras salir el asesino y la modalidad se sortean tantas perks como permita
// (4 a 0), entre las generales y las de los asesinos que tienes marcados.
// ══════════════════════════════════════════════════════════════════════════════
let _killFinalPerks = [];      // perks sorteadas en la tirada actual
let _killPerksShown = 0;       // cuántas ranuras ya están fijas
let _killPerkTimer  = null;
let _lastKillPerks  = new Set();

function killerPerkIcon(p){ return `img/killerperks/${perkId(p.en)}.webp`; }
function killerPerkOwner(p){ return p.owner ? killerNameByKey(p.owner) : t('general_perks'); }

let _killerPerkMap = null;
function killerPerkById(id){
  if(!_killerPerkMap) _killerPerkMap = new Map(KILLER_PERKS.map(p => [perkId(p.en), p]));
  return _killerPerkMap.get(id);
}
function killerPerkName(id){ const p = killerPerkById(id); return p ? p[lang] : id; }

function killerPerkPool(){
  const owned = new Set([...selectedKillers].filter(i => KILLERS[i]).map(i => killerKey(KILLERS[i])));
  const usable = KILLER_PERKS.filter(p => (p.owner === null || owned.has(p.owner)) && !vetoedPerks.has(perkId(p.en)));
  const ids = new Set(usable.map(p => perkId(p.en)));
  // La versión general de una perk con licencia no se puede equipar junto con la original
  return usable.filter(p => !(p.replaces && ids.has(p.replaces)));
}

// Favorece las que menos han salido y evita repetir las de la tirada anterior
function pickKillerPerks(count){
  const pool = killerPerkPool();
  const max = Math.max(0, ...Object.values(statsKillerPerks));
  let candidates = pool.filter(p => !_lastKillPerks.has(perkId(p.en)));
  if(candidates.length < count) candidates = pool.slice();
  const picked = [];
  while(picked.length < count && candidates.length){
    const weights = candidates.map(p => max ? 1 + 2 * (1 - (statsKillerPerks[perkId(p.en)] || 0) / max) : 1);
    let r = Math.random() * weights.reduce((a,b) => a + b, 0), j = 0;
    while(j < weights.length - 1 && r >= weights[j]){ r -= weights[j]; j++; }
    picked.push(candidates.splice(j, 1)[0]);
  }
  return picked;
}

// Al empezar la tirada: elige, cuenta en las estadísticas y devuelve los ids
function rollKillerPerks(count){
  resetKillerPerks();
  if(!useKillerPerks) return [];
  _killFinalPerks = pickKillerPerks(count);
  _lastKillPerks = new Set(_killFinalPerks.map(p => perkId(p.en)));
  _lastKillPerks.forEach(id => { statsKillerPerks[id] = (statsKillerPerks[id] || 0) + 1; });
  return [..._lastKillPerks];
}

function stopKillerPerkReel(){
  clearInterval(_killPerkTimer);
  _killPerkTimer = null;
}
function resetKillerPerks(){
  stopKillerPerkReel();
  _killFinalPerks = [];
  _killPerksShown = 0;
  setHud(null);
  const overlayBox = document.getElementById('overlay-perks');
  if(overlayBox) overlayBox.innerHTML = '';
}

// Pinta una ranura en todos los sitios donde se muestra (resultado y pantalla completa)
function paintKillerPerk(i, p, rolling, wait){
  document.querySelectorAll(`.killer-perks [data-slot="${i}"]`).forEach(slot => {
    slot.className = 'kperk ' + (rolling ? 'rolling' : 'done land');
    slot.innerHTML = `<div class="kperk-body">
        <img src="${killerPerkIcon(p)}" alt="" onerror="this.style.visibility='hidden'">
        <div class="kperk-text"><div class="kperk-name">${p[lang]}</div><div class="kperk-owner">${killerPerkOwner(p)}</div></div>
      </div>`;
    if(rolling) reelIn(slot.firstElementChild, wait);
  });
}

function showKillerHud(){
  setHud({ killer:_killFinalIdx, perks:_killFinalPerks.map(p => ({ es:p.es, en:p.en, img:killerPerkIcon(p) })), loadout:_killLoadout });
}

// Prepara las ranuras (o el aviso de que no hay perks) en el resultado y en la pantalla completa
function renderKillerSlots(){
  const html = _killFinalPerks.map((_,i) => `<div class="kperk rolling" data-slot="${i}"></div>`).join('')
    || `<p class="kperk-none" data-i="no_perks">${t('no_perks')}</p>`;
  document.querySelectorAll('.killer-perks').forEach(b => { b.innerHTML = html; });
}

function startKillerPerkReel(){
  stopKillerPerkReel();
  _killPerksShown = 0;
  showKillerLoadout();
  if(!useKillerPerks){ if(_killLoadout.length) showKillerHud(); return; }
  const total = _killFinalPerks.length;
  renderKillerSlots();
  if(!total){ showKillerHud(); return; }

  const pool = killerPerkPool(), per = 800 * speedScale(), start = Date.now(), next = [];
  const tick = () => {
    const el = Date.now() - start;
    for(let i = _killPerksShown; i < total; i++){
      if(el >= per * (i + 1)){
        paintKillerPerk(i, _killFinalPerks[i], false);
        _killPerksShown = i + 1;
        soundPerkLock();
        const shown = document.getElementById('killer-overlay').classList.contains('show') ? '#overlay-perks' : '#killer-perks';
        burst(document.querySelector(`${shown} [data-slot="${i}"]`), 12);
      } else if(el >= (next[i] || 0)){
        const wait = reelDelay(per * (i + 1) - el, per);
        next[i] = el + wait;
        paintKillerPerk(i, pool[Math.floor(Math.random() * pool.length)], true, wait);
        if(i === _killPerksShown) soundRollTick();
      }
    }
    if(_killPerksShown >= total){ stopKillerPerkReel(); showKillerHud(); }
  };
  _killPerkTimer = setInterval(tick, 40);
  tick();
}

// Al cambiar de idioma se repintan las ranuras ya fijas
function refreshKillerPerks(){
  for(let i = 0; i < _killPerksShown; i++) paintKillerPerk(i, _killFinalPerks[i], false);
}

async function copyKillerBuild(btn){
  if(!_killFinalPerks.length || _killFinalIdx === null) return;
  const names = buildText(_killFinalPerks.map(p => p[lang]), _killLoadout);
  flashButton(btn, await copyText(`${kName(KILLERS[_killFinalIdx])}: ${names}`));
}
