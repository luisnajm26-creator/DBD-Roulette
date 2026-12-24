// ══════════════════════════════════════════════════════════════════════════════
// CUADRO DE PERKS EN LA ESQUINA (solo en DBD-Ruleta.exe, ver tools/overlay.cs)
// Con la ruleta oculta deja a la vista las perks de la última tirada para equiparlas.
// ══════════════════════════════════════════════════════════════════════════════
let _hud = null;   // { killer: índice o null, perks: [{ name:{es,en}, img }] }

function setHud(hud){ _hud = hud; renderHud(); }

function renderHud(){
  if(!document.documentElement.classList.contains('ingame')) return;
  const btn = document.getElementById('btn-hud');
  btn.classList.toggle('on', hudOn);
  btn.setAttribute('aria-pressed', hudOn);
  document.getElementById('hud-lbl').textContent = t(hudOn ? 'hud_on' : 'hud_off');

  const show = hudOn && !!_hud;
  if(show) document.getElementById('hud').innerHTML =
    (_hud.killer === null ? '' : `<img class="hud-killer" src="${KILLERS[_hud.killer].img}" alt="">`) +
    `<div class="hud-title">${_hud.killer === null ? t('perks_ready') : kName(KILLERS[_hud.killer])}</div>` +
    (_hud.perks.map(p => `<div class="hud-perk"><img src="${p.img}" alt=""><span>${p.name[lang]}</span></div>`).join('')
      || `<div class="hud-perk">${t('no_perks')}</div>`);
  document.documentElement.classList.toggle('hud', show);
  if(window.chrome && chrome.webview) chrome.webview.postMessage(show ? 'hud' : 'nohud');
}

function toggleHud(){ hudOn = !hudOn; save(); renderHud(); }
