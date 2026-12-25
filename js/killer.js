// ══════════════════════════════════════════════════════════════════════════════
// KILLER SPIN 
// ══════════════════════════════════════════════════════════════════════════════
function killerImgBox(k){
  return k.img ? `<div class="killer-spin-img-box reveal"><img src="${k.img}" alt="${kName(k)}"></div>` : `<div class="killer-spin-img-placeholder">☠</div>`;
}

// Cuadro del asesino que salió; la modalidad y las perks se rellenan después
function renderKillerResult(){
  const k=KILLERS[_killFinalIdx];
  document.getElementById('kcard-'+_killFinalIdx).classList.add('winner');
  document.getElementById('killer-result').innerHTML=`
    <div class="killer-spin-wrap">
      ${killerImgBox(k)}
      <div class="killer-spin-text">
        <div class="killer-spin-name" style="color:var(--cream)">${kName(k)}</div>
        <div class="killer-spin-alias">${kAlias(k)}</div>
        ${_curKillEntry.mod === null ? '' : '<span class="badge orange" id="killer-mod-badge">...</span>'}
      </div>
    </div>
    ${useKillerPerks ? `<div class="killer-perks" id="killer-perks"></div>` : ''}
    <div id="killer-loadout"></div>
    ${_killFinalPerks.length ? `<div class="result-actions"><button class="small-btn copy-btn" onclick="copyKillerBuild(this)"><span data-i="copy_build">${t('copy_build')}</span></button></div>` : ''}`;
}

function finishKillerSpin(available, box){
  available.forEach(i=>document.getElementById('kcard-'+i).classList.remove('highlight'));
  renderKillerResult();
  soundKillerReveal();
  burst(box.querySelector('.killer-spin-img-box'), 30);
  document.getElementById('skip-killer-btn').style.display='none';
  // con modalidad, la tirada termina en finishOverlaySpin()
  if(_curKillEntry.mod === null) endKillerSpin();
  else setTimeout(()=>showOverlay(_killFinalIdx), 400);
}

function endKillerSpin(){
  document.getElementById('killer-actions').style.display='flex';
  setSpinning(false);
  startKillerPerkReel();
}

// Tras load(): vuelve a mostrar la tirada pendiente de "Gané" o "Perdí", o la quita si ya se marcó en otra pestaña
function restorePendingKill(){
  const idx = _curKillEntry ? KILLERS.findIndex(k=>killerKey(k)===_curKillEntry.killer) : -1;
  if(idx === (lastKillerResult ?? -1)) return;
  resetKillerPerks();
  const actions=document.getElementById('killer-actions');
  if(idx < 0){
    lastKillerResult=null; _curKillEntry=null;
    actions.style.display='none';
    document.getElementById('killer-result').innerHTML=`<p class="empty-msg" data-i="kill_empty">${t('kill_empty')}</p>`;
    return;
  }
  lastKillerResult=_killFinalIdx=idx;
  _killFinalModIdx=_curKillEntry.mod ?? 0;
  _killFinalMod=MODS_KEYS[_killFinalModIdx];
  _killFinalPerks=_curKillEntry.perks.map(killerPerkById).filter(Boolean);
  renderKillerResult();
  const badge=document.getElementById('killer-mod-badge');
  if(badge) badge.textContent=t(_killFinalMod);
  showKillerLoadout();
  renderKillerSlots();
  _killPerksShown=_killFinalPerks.length;
  refreshKillerPerks();
  showKillerHud();
  actions.style.display='flex';
}

function skipKiller(){
  if(!spinning||!_killInterval) return;
  clearInterval(_killInterval); _killInterval=null;
  const box=document.getElementById('killer-result');
  const tw=document.getElementById('killer-timer'); if(tw) tw.closest('.timer-bar-wrap').remove();
  const available=[...selectedKillers].filter(i=>!blockedKillers.has(i));
  finishKillerSpin(available, box);
}

function spinKiller(){
  if(spinning) return;
  const available=[...selectedKillers].filter(i=>!blockedKillers.has(i));
  if(!available.length){
    document.getElementById('killer-result').innerHTML=`<p class="empty-msg">${t('kill_empty')}</p>`;
    document.getElementById('killer-actions').style.display='none';
    return;
  }
  const finalIdx=available[Math.floor(Math.random()*available.length)];
  lastKillerResult=finalIdx; _killFinalIdx=finalIdx;

  if (useKillerMods) {
    const modalidades = [
      { idx: 0, weight: 45 }, { idx: 1, weight: 25 },
      { idx: 2, weight: 15 }, { idx: 3, weight: 10 }, { idx: 4, weight: 5 }
    ];
    let rnd = Math.random() * 100;
    let chosenIdx = 0;
    for(let m of modalidades) { if(rnd < m.weight) { chosenIdx = m.idx; break; } rnd -= m.weight; }
    _killFinalModIdx = chosenIdx; 
    _killFinalMod = MODS_KEYS[chosenIdx];
    
    statsKillMods[chosenIdx] = (statsKillMods[chosenIdx] || 0) + 1;
  } else {
    _killFinalModIdx = 0;
    _killFinalMod = "mod_4p";
  }
  const perkIds = rollKillerPerks(useKillerMods ? 4 - _killFinalModIdx : 4);
  _killLoadout = rollLoadout(KILLERS[finalIdx], _killFinalModIdx < 4);   // la modalidad 0P tampoco permite add-ons
  _curKillEntry = recordKillSpin(finalIdx, _killFinalModIdx, perkIds);
  save();

  setSpinning(true);
  document.getElementById('killer-actions').style.display='none';
  const sb=document.getElementById('skip-killer-btn'); if(sb) sb.style.display='block';

  const box=document.getElementById('killer-result');
  box.innerHTML=`
    <div class="killer-spin-wrap">
      <div class="killer-spin-img-placeholder" id="kspin-img">☠</div>
      <div class="killer-spin-text">
        <div class="killer-spin-name" id="kspin-name">...</div>
        <div class="killer-spin-alias" id="kspin-alias">${t('spinning')}</div>
      </div>
    </div>
    <div class="timer-bar-wrap"><div class="timer-bar" id="killer-timer" style="width:100%"></div></div>`;

  const TOTAL=10000*speedScale(), TICK=80, start=Date.now();
  let lastSwap=0;
  revealResult('killer-result');

  function updateSpinImg(idx){
    const k=KILLERS[idx];
    const el2=document.getElementById('kspin-img');
    if(!el2||!k.img) return;
    el2.outerHTML=`<div class="killer-spin-img-box" id="kspin-img"><img src="${thumbOf(k.img)}" alt="${kName(k)}" onerror="this.parentElement.innerHTML='☠';this.parentElement.className='killer-spin-img-placeholder';"></div>`;
  }

  available.forEach(i=>{ const c=document.getElementById('kcard-'+i); if(c) c.classList.add('highlight'); });

  _killInterval=setInterval(()=>{
    const el=Date.now()-start;
    const prog=Math.min(el/TOTAL,1);
    const bar=document.getElementById('killer-timer');
    if(bar) bar.style.width=(100-prog*100)+'%';

    const swapEvery=80+Math.pow(prog,2.2)*520;
    if(el-lastSwap>swapEvery){
      lastSwap=el;
      const rand=available[Math.floor(Math.random()*available.length)];
      const k=KILLERS[rand];
      const ne=document.getElementById('kspin-name'); if(ne) ne.textContent=kName(k);
      const ae=document.getElementById('kspin-alias'); if(ae) ae.textContent=kAlias(k);
      available.forEach(i=>{ const c=document.getElementById('kcard-'+i); if(c) c.classList.toggle('highlight',i===rand); });
      updateSpinImg(rand);
      reelIn(document.querySelector('#kspin-img img'), swapEvery);
      reelIn(ne, swapEvery);
      soundRollTick();
    }

    if(el>=TOTAL){
      clearInterval(_killInterval); _killInterval=null;
      const tw=document.getElementById('killer-timer'); if(tw) tw.closest('.timer-bar-wrap').remove();
      finishKillerSpin(available, box);
    }
  },TICK);
}

// ══════════════════════════════════════════════════════════════════════════════
// FULLSCREEN OVERLAY Y RULETA DE MODALIDAD
// ══════════════════════════════════════════════════════════════════════════════
function showOverlay(idx){
  const k=KILLERS[idx];
  const imgWrap=document.getElementById('overlay-img-wrap');
  if(k.img){
    imgWrap.innerHTML=`<img class="killer-overlay-img" src="${k.img}" alt="${kName(k)}" onerror="this.style.display='none'">`;
  } else {
    imgWrap.innerHTML=`<div class="killer-overlay-placeholder">☠</div>`;
  }
  document.getElementById('overlay-name').textContent=kName(k);
  document.getElementById('overlay-alias').textContent=kAlias(k);

  for(let i=0; i<5; i++){
    const b = document.getElementById('mod-box-'+i);
    if(b){
       b.className = 'mod-box'; 
       b.textContent = t(MODS_KEYS[i]);
    }
  }

  document.getElementById('overlay-hint').style.display = 'none'; 
  
  const skipBtn = document.getElementById('skip-overlay-btn');
  if(skipBtn) skipBtn.style.display = 'block'; 

  setModal('killer-overlay', true);
  burst(imgWrap, 40);
  
  _overlaySpinning = true;
  // Ruleta de modalidad: recorre las casillas en orden, frena y cae justo en la elegida
  const TOTAL_MOD = 9000 * speedScale();
  const delays = [];
  for(let sum = 0; sum < TOTAL_MOD; ){
    const d = 90 + 520 * Math.pow(sum / TOTAL_MOD, 3);
    delays.push(d); sum += d;
  }
  let step = 0;
  const tick = ()=>{
    // casilla de este paso, contada hacia atrás desde la final
    const box = ((_killFinalModIdx - (delays.length - 1 - step)) % 5 + 5) % 5;
    for(let i=0; i<5; i++) document.getElementById('mod-box-'+i).classList.toggle('rolling', i===box);
    soundRollTick();
    _overlayInt = setTimeout(step < delays.length - 1 ? tick : finishOverlaySpin, delays[step++]);
  };
  tick();
}

function finishOverlaySpin() {
  if(_overlayInt) {
     clearTimeout(_overlayInt);
     _overlayInt = null;
  }
  _overlaySpinning = false;
  
  for(let i=0; i<5; i++) document.getElementById('mod-box-'+i).classList.remove('rolling');
  
  document.getElementById('mod-box-'+_killFinalModIdx).classList.add('winner');
  document.getElementById('overlay-hint').textContent=t('overlay_hint');
  document.getElementById('overlay-hint').style.display = 'block';
  
  const skipBtn = document.getElementById('skip-overlay-btn');
  if(skipBtn) skipBtn.style.display = 'none';
  
  const badge = document.getElementById('killer-mod-badge');
  if(badge) badge.textContent = t(MODS_KEYS[_killFinalModIdx]);
  
  soundFinalFanfare();
  burst(document.getElementById('mod-box-'+_killFinalModIdx), 30);
  endKillerSpin();   // con la modalidad definida se sortean las perks
}

function skipOverlay(event){
  if(event) event.stopPropagation(); 
  if(!_overlaySpinning) return;
  finishOverlaySpin();
}

function closeOverlay(){
  if(_overlaySpinning) return; 
  setModal('killer-overlay', false);
}

// ══════════════════════════════════════════════════════════════════════════════
// WIN / LOSS
// ══════════════════════════════════════════════════════════════════════════════
function markWin(){
  if(lastKillerResult===null) return;
  resetKillerPerks();
  blockedKillers.add(lastKillerResult); 
  killStreak.now++;
  killStreak.best = Math.max(killStreak.best, killStreak.now);
  
  if(_curKillEntry.mod !== null) blockedMods[lastKillerResult] = BLOCKED_MOD_LABELS[_curKillEntry.mod];

  setKillOutcome('win');
  save(); renderKillers();

  const k=KILLERS[lastKillerResult];
  _lastWinLossKiller = lastKillerResult;
  document.getElementById('killer-result').innerHTML=`
    <div class="killer-spin-wrap">
      ${killerImgBox(k)}
      <div class="killer-spin-text">
        <div id="win-loss-kname" class="result-title" style="color:var(--green2)">${kName(k)}</div>
        <div class="result-sub" data-i="blocked_until">${t('blocked_until')}</div>
        <span class="badge green">&#10003; <span data-i="victory">${t('victory')}</span></span>
      </div>
    </div>`;
  document.getElementById('killer-actions').style.display='none';
  lastKillerResult=null;
}
function markLoss(){
  if(lastKillerResult===null) return;
  resetKillerPerks();
  killStreak.now = 0;
  setKillOutcome('loss');
  save(); updateKillerCount();
  const k=KILLERS[lastKillerResult];
  _lastWinLossKiller = lastKillerResult;
  const wc=document.getElementById('kcard-'+lastKillerResult);
  if(wc) wc.classList.remove('winner');
  document.getElementById('killer-result').innerHTML=`
    <div class="killer-spin-wrap">
      ${killerImgBox(k)}
      <div class="killer-spin-text">
        <div id="win-loss-kname" class="result-title" style="color:var(--muted)">${kName(k)}</div>
        <div class="result-sub" data-i="still_free">${t('still_free')}</div>
        <span class="badge red">&#10005; <span data-i="defeat">${t('defeat')}</span></span>
      </div>
    </div>`;
  document.getElementById('killer-actions').style.display='none';
  lastKillerResult=null;
  _killFinalModIdx=null; _killFinalMod=null;
}

// ══════════════════════════════════════════════════════════════════════════════
// RESET ACECHES
// ══════════════════════════════════════════════════════════════════════════════
function resetAceches(){
  if(spinning) return;
  if(!confirm(t('confirm_reset'))) return;
  
  resetKillerPerks();
  blockedKillers.clear(); 
  blockedMods = {}; 
  lastKillerResult=null; _curKillEntry=null; _lastWinLossKiller=null; 
  _killFinalModIdx=null; _killFinalMod=null; 
  save(); renderKillers();
  
  document.getElementById('killer-result').innerHTML=`<p class="empty-msg" data-i="week_reset">${t('week_reset')}</p>`;
  document.getElementById('killer-actions').style.display='none';
  KILLERS.forEach((_,i)=>{ const c=document.getElementById('kcard-'+i); if(c) c.classList.remove('winner','highlight'); });
}
