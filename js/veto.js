// ══════════════════════════════════════════════════════════════════════════════
// PERKS VETADAS: las que no deben salir en la ruleta. Se marcan en Estadísticas.
// ══════════════════════════════════════════════════════════════════════════════
function toggleVeto(id, btn){
  const on = !vetoedPerks.has(id);
  on ? vetoedPerks.add(id) : vetoedPerks.delete(id);
  save();
  btn.setAttribute('aria-pressed', on);
  btn.closest('tr').classList.toggle('vetoed', on);
  updateVetoButtons();
}

function updateVetoButtons(){
  const kill = KILLER_PERKS.filter(p => vetoedPerks.has(perkId(p.en))).length;
  document.getElementById('btn-veto-kill').textContent = `${t('veto_perks')} (${kill})`;
  document.getElementById('btn-veto-surv').textContent = `${t('veto_perks')} (${vetoedPerks.size - kill})`;
}
