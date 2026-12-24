// ══════════════════════════════════════════════════════════════════════════════
// CUADRO DE PERKS EN LA ESQUINA (solo en DBD-Ruleta.exe, ver tools/overlay.cs)
// Con la ruleta oculta deja a la vista las perks de la última tirada para equiparlas.
// ══════════════════════════════════════════════════════════════════════════════
let _hud = null;   // { killer: índice o null, perks y loadout: [{ es, en, img }] }

function setHud(hud){ _hud = hud; renderHud(); }

function renderHud(){
  if(!document.documentElement.classList.contains('ingame')) return;
  const btn = document.getElementById('btn-hud');
  btn.classList.toggle('on', hudOn);
  btn.setAttribute('aria-pressed', hudOn);
  document.getElementById('hud-lbl').textContent = t(hudOn ? 'hud_on' : 'hud_off');

  const show = hudOn && !!_hud;
  const row = cls => x => `<div class="${cls}"><img src="${x.img}" alt=""><span>${escAttr(x[lang])}</span></div>`;
  if(show) document.getElementById('hud').innerHTML =
    (_hud.killer === null ? '' : `<img class="hud-killer" src="${KILLERS[_hud.killer].img}" alt="">`) +
    `<div class="hud-title">${_hud.killer === null ? t('perks_ready') : kName(KILLERS[_hud.killer])}</div>` +
    (_hud.perks.map(row('hud-perk')).join('') || (useKillerPerks ? `<div class="hud-perk">${t('no_perks')}</div>` : '')) +
    _hud.loadout.map(row('hud-perk small')).join('');
  document.documentElement.classList.toggle('hud', show);
  if(window.chrome && chrome.webview) chrome.webview.postMessage(show ? 'hud' : 'nohud');
}

function toggleHud(){ hudOn = !hudOn; save(); renderHud(); }
