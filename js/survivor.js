// ══════════════════════════════════════════════════════════════════════════════
// SURVIVOR SPIN 
// ══════════════════════════════════════════════════════════════════════════════

const ESCAPE_PERKS = new Set([
  "Sprint Burst", "Lithe", "Balanced Landing", "Dead Hard", "Overcome", 
  "Smash Hit", "Background Player", "Dramaturgy", "Adrenaline", "Hope", 
  "Finesse", "Lucky Break", "Quick & Quiet", "Dance With Me", "Lightweight",
  "Lightfooted", "Cut Loose", "Deception"
]);

function buildPerkPool(pool){
  const all=[], seen=new Set();

  function addPerk(perkEs, perkEn, charEs, charEn){
    if(seen.has(perkEn)) return;
    seen.add(perkEn);
    const id = perkId(perkEn);
    if(vetoedPerks.has(id)) return;
    const baseWeight = ESCAPE_PERKS.has(perkEn) ? 2 : 1;
    const timesSeen = statsSurvPerks[id] || 0;
    const allCounts = Object.values(statsSurvPerks);
    const maxSeen = allCounts.length > 0 ? Math.max(...allCounts) : 0;
    const rarityFactor = maxSeen > 0 ? (1 + 2 * (1 - timesSeen / maxSeen)) : 3.0;
    const finalWeight = baseWeight * rarityFactor;
    all.push({
      id,
      perk: { es: perkEs, en: perkEn },
      char: { es: charEs, en: charEn },
      img: `img/perks/${id}.webp`,
      weight: finalWeight
    });
  }

  pool.forEach(idx=>{
    const s = SURVIVORS[idx];
    s.perks.en.forEach((pEn, pi) => {
      addPerk(s.perks.es[pi], pEn, s.name.es || s.name.en, s.name.en);
    });
  });

  if(useGeneralPerks){
    GENERAL_PERKS.forEach(gp => {
      addPerk(gp.es, gp.en, I18N.es.general_perks, I18N.en.general_perks);
    });
  }

  return all;
}

// Sortea las 4 ranuras de una build (de 2 a 4 perks; el resto quedan vacías)
function drawSurvivorBuild(allPerks){
  let numPerks = 4;
  const rnd = Math.random() * 100;
  if(rnd <= 5) {
    numPerks = 2; 
  } else if(rnd <= 20) {
    numPerks = 3; 
  }

  let availablePool = allPerks;
  if(lastSpinPerks.size > 0){
    const filtered = allPerks.filter(p => !lastSpinPerks.has(p.perk.en));
    if(filtered.length >= numPerks) {
      availablePool = filtered; 
    }
  }

  function weightedPick(pool){
    let totalWeight = pool.reduce((sum, p) => sum + p.weight, 0);
    let r = Math.random() * totalWeight;
    let running = 0;
    for(let j = 0; j < pool.length; j++){
      running += pool[j].weight;
      if(r <= running) return j;
    }
    return pool.length - 1; 
  }

  const finalPerks = [];
  let tempPool = [...availablePool];

  for(let i = 0; i < numPerks; i++){
    if(tempPool.length === 0) break;
    const idx = weightedPick(tempPool);
    finalPerks.push(tempPool[idx]);
    tempPool.splice(idx, 1); 
  }

  while(finalPerks.length < 4){
    finalPerks.push({
      perk: {es: I18N.es.empty_slot, en: I18N.en.empty_slot},
      char: {es: "—", en: "—"},
      img: "",
      weight: 0
    });
  }

  return finalPerks.sort(() => Math.random() - 0.5);
}

function finishSurvivorSpin(finalPerks, box){
  [0,1,2,3].forEach(i=>{
    const slot=document.getElementById('slot-'+i);
    if(!slot) return;
    slot.classList.remove('rolling','land'); slot.classList.add('done','finale');
    slot.style.animationDelay=i*90+'ms';
    slot.innerHTML=`
      <div class="perk-icon-box">
        <img src="${finalPerks[i].img}" onerror="this.style.display='none';this.parentElement.innerHTML='✨'">
      </div>
      <div class="perk-info">
        <div class="pname" data-perk-idx="${i}">${finalPerks[i].perk[lang]}</div>
        <div class="pchar" data-char-idx="${i}">${finalPerks[i].char[lang]}</div>
      </div>`;
  });
  const tw=document.getElementById('perk-timer');
  if(tw) tw.closest('.timer-bar-wrap').remove();
  box.insertAdjacentHTML('beforeend',`${cellRow(_survLoadout)}<div class="result-actions">
      <span class="badge orange" data-i="perks_ready">${t('perks_ready')}</span>
      <button class="small-btn copy-btn" onclick="copyBuild(this)"><span data-i="copy_build">${t('copy_build')}</span></button>
    </div>`);
  soundFinalFanfare();
  burst(box, 40);
  setHud({ killer:null, perks:finalPerks.filter(p=>p.id).map(perkCell), loadout:_survLoadout });
  const sb=document.getElementById('skip-surv-btn'); if(sb) sb.style.display='none';
  setSpinning(false);
}

function skipSurvivor(){
  if(!spinning || !_survInterval) return;
  if(_groupBuilds){ finishGroupSpin(); return; }
  clearInterval(_survInterval); _survInterval=null;
  finishSurvivorSpin(_survFinalPerks, document.getElementById('surv-result'));
}

function spinSurvivor(){
  if(spinning) return;
  const pool=[...selectedSurvivors];
  const allPerks=buildPerkPool(pool);
  if(!allPerks.length){
    document.getElementById('surv-result').innerHTML=`<p class="empty-msg">${t('surv_empty')}</p>`;
    return;
  }

  if(groupMode){ spinGroup(allPerks); return; }
  _groupBuilds = null;
  const finalPerks = drawSurvivorBuild(allPerks);
  _survFinalPerks = finalPerks;
  _survLoadout = rollLoadout(null, true);
  lastSpinPerks = new Set(finalPerks.map(p => p.perk.en).filter(en => en !== I18N.en.empty_slot));

  finalPerks.forEach(p => {
    if(p.id) statsSurvPerks[p.id] = (statsSurvPerks[p.id] || 0) + 1;
  });
  recordSurvSpin(finalPerks);
  setHud(null);
  save();

  setSpinning(true);
  const sb=document.getElementById('skip-surv-btn'); if(sb) sb.style.display='block';

  const box=document.getElementById('surv-result');
  box.innerHTML=`
    <div class="perks-rolling" id="perks-rolling">
      ${[0,1,2,3].map(i=>`
        <div class="perk-slot rolling" id="slot-${i}">
          <div class="perk-icon-box" id="slot-icon-${i}">❓</div>
          <div class="perk-info"><div class="ptxt" id="slot-txt-${i}">...</div></div>
        </div>`).join('')}
    </div>
    <div class="timer-bar-wrap"><div class="timer-bar" id="perk-timer" style="width:100%"></div></div>`;

  const k=speedScale();
  const TOTAL=16000*k, PER=4000*k, TICK=40, start=Date.now();
  revealResult('surv-result');
  const locked=new Set();
  const nextSwap=[0,0,0,0];

  _survInterval=setInterval(()=>{
    const el=Date.now()-start;
    const prog=Math.min(el/TOTAL,1);
    const bar=document.getElementById('perk-timer');
    if(bar) bar.style.width=(100-prog*100)+'%';

    // Carrete: cada ranura cambia a su ritmo y va frenando cuando le toca fijarse
    const leader=[0,1,2,3].find(i=>!locked.has(i));
    [0,1,2,3].forEach(i=>{
      if(locked.has(i) || el<nextSwap[i]) return;
      const wait=reelDelay(PER*(i+1)-el, PER);
      nextSwap[i]=el+wait;
      const rand=allPerks[Math.floor(Math.random()*allPerks.length)];
      const txtEl=document.getElementById('slot-txt-'+i);
      const iconEl=document.getElementById('slot-icon-'+i);
      if(txtEl){ txtEl.textContent=rand?rand.perk[lang]:'...'; reelIn(txtEl, wait); }
      if(iconEl&&rand){
        iconEl.innerHTML=`<img src="${rand.img}" onerror="this.style.display='none';this.parentElement.innerHTML='❓'">`;
        reelIn(iconEl.firstElementChild, wait);
      }
      if(i===leader) soundRollTick();   // el sonido sigue a la ranura que está por fijarse
    });

    [0,1,2,3].forEach(i=>{
      if(locked.has(i)) return;
      if(el>=PER*(i+1)){
        locked.add(i);
        const slot=document.getElementById('slot-'+i);
        if(slot){
          slot.classList.remove('rolling'); slot.classList.add('done','land');
          slot.innerHTML=`
            <div class="perk-icon-box">
              <img src="${finalPerks[i].img}" onerror="this.style.display='none';this.parentElement.innerHTML='✨'">
            </div>
            <div class="perk-info">
              <div class="pname" data-perk-idx="${i}">${finalPerks[i].perk[lang]}</div>
              <div class="pchar" data-char-idx="${i}">${finalPerks[i].char[lang]}</div>
            </div>`;
        }
        soundPerkLock();
        burst(slot, 14);
      }
    });

    if(el>=TOTAL){
      clearInterval(_survInterval); _survInterval=null;
      finishSurvivorSpin(finalPerks, box);
    }
  },TICK);
}
