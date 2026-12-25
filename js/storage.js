// ══════════════════════════════════════════════════════════════════════════════
// STORAGE
// ══════════════════════════════════════════════════════════════════════════════
function save(){
  try{
    localStorage.setItem('dbd_surv',    JSON.stringify([...selectedSurvivors]));
    localStorage.setItem('dbd_killers', JSON.stringify([...selectedKillers]));
    localStorage.setItem('dbd_blocked', JSON.stringify([...blockedKillers]));
    localStorage.setItem('dbd_blocked_mods', JSON.stringify(blockedMods)); 
    localStorage.setItem('dbd_stats_surv_v2', JSON.stringify(statsSurvPerks));
    localStorage.setItem('dbd_history', JSON.stringify(spinHistory));
    localStorage.setItem('dbd_stats_killperk', JSON.stringify(statsKillerPerks));
    localStorage.setItem('dbd_use_kperk', useKillerPerks);
    localStorage.setItem('dbd_stats_kill', JSON.stringify(statsKillMods)); 
    localStorage.setItem('dbd_use_gen', useGeneralPerks); 
    localStorage.setItem('dbd_use_mod', useKillerMods);   
    localStorage.setItem('dbd_loadout', useLoadout);
    localStorage.setItem('dbd_group', groupMode);
    localStorage.setItem('dbd_veto', JSON.stringify([...vetoedPerks]));
    localStorage.setItem('dbd_streak', JSON.stringify(killStreak));
    // tirada de asesino que espera "Gané" o "Perdí": sobrevive a cerrar la página durante la partida
    localStorage.setItem('dbd_pending', JSON.stringify(_curKillEntry && { entry:_curKillEntry, loadout:_killLoadout }));
    localStorage.setItem('dbd_lang', lang);
    localStorage.setItem('dbd_sound', soundOn);
    localStorage.setItem('dbd_hud', hudOn);
    localStorage.setItem('dbd_speed', speedFast ? 'fast' : 'normal');
  }catch(e){}
}
// Las estadísticas antiguas (clave 'dbd_stats_surv') se guardaban por nombre en español.
// Se pasan a ids estables y se guardan en 'dbd_stats_surv_v2'; la clave antigua no se toca (queda de respaldo).
function migrateStatsToIds(old){
  const byName={};
  buildFullPerkCatalog().forEach(p=>{ byName[p.nameEs]=p.id; byName[p.nameEn]=p.id; });
  const out={}; let lost=0;
  Object.entries(old||{}).forEach(([name,count])=>{
    const id=byName[name];
    if(id) out[id]=(out[id]||0)+count; else lost++;
  });
  if(lost) console.warn(`Migración de estadísticas: ${lost} perk(s) antiguas no se reconocieron y se omitieron.`);
  _statsMigrated=true;
  return out;
}

function load(){
  try{
    const s=localStorage.getItem('dbd_surv');
    const k=localStorage.getItem('dbd_killers');
    const b=localStorage.getItem('dbd_blocked');
    const bm=localStorage.getItem('dbd_blocked_mods'); 
    const stS=localStorage.getItem('dbd_stats_surv'); 
    const stK=localStorage.getItem('dbd_stats_kill'); 
    const l=localStorage.getItem('dbd_lang');
    if(s) selectedSurvivors=new Set(JSON.parse(s));
    if(k) selectedKillers=new Set(JSON.parse(k));
    if(b) blockedKillers=new Set(JSON.parse(b));
    if(bm) blockedMods=JSON.parse(bm); 
    const stS2=localStorage.getItem('dbd_stats_surv_v2');
    if(stS2) statsSurvPerks=JSON.parse(stS2);
    else if(stS) statsSurvPerks=migrateStatsToIds(JSON.parse(stS));
    const hs=localStorage.getItem('dbd_history');
    if(hs){ const h=JSON.parse(hs); if(Array.isArray(h)) spinHistory=h; }
    if(stK) statsKillMods=JSON.parse(stK);  
    if(I18N[l]) lang=l;
    const ug=localStorage.getItem('dbd_use_gen'); if(ug!==null) useGeneralPerks=(ug==='true');
    const um=localStorage.getItem('dbd_use_mod'); if(um!==null) useKillerMods=(um==='true');
    const kp=localStorage.getItem('dbd_stats_killperk'); if(kp) statsKillerPerks=JSON.parse(kp);
    const uk=localStorage.getItem('dbd_use_kperk'); if(uk!==null) useKillerPerks=(uk==='true');
    const lo=localStorage.getItem('dbd_loadout'); if(lo!==null) useLoadout=(lo==='true');
    const gr=localStorage.getItem('dbd_group'); if(gr!==null) groupMode=(gr==='true');
    const ve=localStorage.getItem('dbd_veto'); if(ve) vetoedPerks=new Set(JSON.parse(ve));
    const sk=localStorage.getItem('dbd_streak'); if(sk) killStreak=JSON.parse(sk);
    const so=localStorage.getItem('dbd_sound'); if(so!==null) soundOn=(so==='true');
    const hu=localStorage.getItem('dbd_hud'); if(hu!==null) hudOn=(hu==='true');
    const sp=localStorage.getItem('dbd_speed'); if(sp!==null) speedFast=(sp==='fast');
    const pe=JSON.parse(localStorage.getItem('dbd_pending'));
    _curKillEntry = pe ? spinHistory.find(e=>e.ts===pe.entry.ts && e.type==='kill') || pe.entry : null;
    if(pe) _killLoadout=pe.loadout;
  }catch(e){}
}
