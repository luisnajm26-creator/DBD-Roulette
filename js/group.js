// ══════════════════════════════════════════════════════════════════════════════
// MODO GRUPO: una build para cada uno de los 4 supervivientes, sin repetir perks
// ══════════════════════════════════════════════════════════════════════════════
const GROUP_SIZE = 4;
let _groupBuilds = null;   // builds de la tirada actual; null = tirada normal

const perkCell = p => ({ es: p.perk.es, en: p.perk.en, img: p.img });
function playerLabel(i){ return t('player') + ' ' + (i + 1); }

function paintGroupRow(i, perks, rolling){
  const row = document.getElementById('group-' + i);
  if(!row) return;
  row.className = 'group-row ' + (rolling ? 'rolling' : 'done land');
  row.lastElementChild.innerHTML = cellRow(perks.map(perkCell));
}

function spinGroup(allPerks){
  const used = new Set();
  _groupBuilds = Array.from({ length: GROUP_SIZE }, () => {
    const build = drawSurvivorBuild(allPerks.filter(p => !used.has(p.id)));
    build.forEach(p => { if(p.id) used.add(p.id); });
    return build;
  });
  lastSpinPerks = new Set(_groupBuilds.flat().filter(p => p.id).map(p => p.perk.en));
  used.forEach(id => { statsSurvPerks[id] = (statsSurvPerks[id] || 0) + 1; });
  // en el historial cada build es una tirada; se guardan al revés para que el jugador 1 quede arriba
  for(let i = GROUP_SIZE - 1; i >= 0; i--) recordSurvSpin(_groupBuilds[i]);
  _survFinalPerks = []; _survLoadout = [];
  setHud(null);
  save();

  setSpinning(true);
  document.getElementById('skip-surv-btn').style.display = 'block';
  document.getElementById('surv-result').innerHTML = _groupBuilds.map((_, i) =>
    `<div class="group-row rolling" id="group-${i}"><div class="group-name"><span data-i="player">${t('player')}</span> ${i + 1}</div><div></div></div>`).join('');
  revealResult('surv-result');

  const per = 3000 * speedScale(), start = Date.now(), next = [];
  let locked = 0;
  _survInterval = setInterval(() => {
    const el = Date.now() - start;
    for(let i = locked; i < GROUP_SIZE; i++){
      if(el >= per * (i + 1)){
        paintGroupRow(i, _groupBuilds[i], false);
        locked = i + 1;
        soundPerkLock();
        burst(document.getElementById('group-' + i), 16);
      } else if(el >= (next[i] || 0)){
        next[i] = el + reelDelay(per * (i + 1) - el, per);
        paintGroupRow(i, Array.from({ length: 4 }, () => pickOne(allPerks)), true);
        if(i === locked) soundRollTick();
      }
    }
    if(locked >= GROUP_SIZE) finishGroupSpin();
  }, 40);
}

function finishGroupSpin(){
  clearInterval(_survInterval); _survInterval = null;
  const box = document.getElementById('surv-result');
  _groupBuilds.forEach((b, i) => paintGroupRow(i, b, false));
  box.insertAdjacentHTML('beforeend', `<div class="result-actions">
      <button class="small-btn copy-btn" onclick="copyGroup(this)"><span data-i="copy_group">${t('copy_group')}</span></button>
    </div>`);
  soundFinalFanfare();
  burst(box, 40);
  document.getElementById('skip-surv-btn').style.display = 'none';
  setHud({ killer: null, perks: _groupBuilds[0].filter(p => p.id).map(perkCell), loadout: [] });
  setSpinning(false);
}

async function copyGroup(btn){
  const lines = _groupBuilds.map((b, i) => `${playerLabel(i)}: ${buildText(b.filter(p => p.id).map(p => p.perk[lang]), [])}`);
  flashButton(btn, await copyText(lines.join('\n')));
}
