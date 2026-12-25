let lang = 'es';
function t(key){ return (I18N[lang]||I18N.es)[key] || key; }

function setLang(l){
  if(!I18N[l]) return; 
  lang = l;
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.textContent.trim()===l.toUpperCase()));
  
  const titleEl = document.getElementById('header-title');
  if(titleEl) titleEl.textContent = t('title');
  document.getElementById('header-sub').textContent = t('header_sub');
  
  document.querySelectorAll('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
  document.querySelectorAll('[data-i-title]').forEach(el => { el.title = t(el.dataset.iTitle); });
  document.querySelectorAll('[data-i-ph]').forEach(el => { el.placeholder = t(el.dataset.iPh); });
  document.querySelectorAll('[data-i-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.iLabel)); });
  document.querySelectorAll('[data-es]').forEach(el => { el.textContent = el.dataset[l]; el.parentElement.title = el.dataset[l]; });
  document.documentElement.lang = l;

  renderSurvivors();
  renderKillers();
  renderHistory();
  refreshKillerPerks();

  _survFinalPerks.forEach((p, i) => {
    const nameEl = document.querySelector(`.pname[data-perk-idx="${i}"]`);
    if(nameEl) nameEl.textContent = p.perk[lang];
    const charEl = document.querySelector(`.pchar[data-char-idx="${i}"]`);
    if(charEl) charEl.textContent = p.char[lang];
  });

  // mientras gira no se toca: el nombre delataría al asesino que va a salir
  if(_killFinalIdx !== null && !_killInterval){
    const k = KILLERS[_killFinalIdx];
    const kn = document.querySelector('.killer-spin-name');
    if(kn) kn.textContent = kName(k);
    const ka = document.querySelector('.killer-spin-alias');
    if(ka) ka.textContent = kAlias(k);
    document.getElementById('overlay-name').textContent = kName(k);
    document.getElementById('overlay-alias').textContent = kAlias(k);
  }

  const wlName = document.getElementById('win-loss-kname');
  if(wlName && _lastWinLossKiller !== null) wlName.textContent = kName(KILLERS[_lastWinLossKiller]);

  const modBadge = document.getElementById('killer-mod-badge');
  if(modBadge && _killFinalMod && !spinning) modBadge.textContent = t(_killFinalMod);

  // Traduce los botones ON/OFF y los de sonido/velocidad
  updateToggleButtons();
  updateSettingButtons();
  renderHud();

  try{ localStorage.setItem('dbd_lang', l); }catch(e){}
}
