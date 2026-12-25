// ══════════════════════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════════════════════
// Dentro del programa DBD-Ruleta.exe (tools/overlay.cs) la página es una capa translúcida sobre el juego
if(window.chrome && chrome.webview){
  document.documentElement.classList.add('ingame');
  FIT.bottomPad = 44;   // deja ver el borde inferior del panel
}
load();
if(_statsMigrated) save();   // guarda las estadísticas migradas a ids (la clave antigua queda de respaldo)
setLang(lang);   // también dibuja las tarjetas
restorePendingKill();

// Otra pestaña guardó cambios: se cargan para no pisarlos con el próximo guardado de esta
let _syncTimer=null;
function syncTabs(){
  clearTimeout(_syncTimer);
  _syncTimer=setTimeout(()=>{
    if(spinning) return syncTabs();
    load(); setLang(lang); restorePendingKill();
  }, 200);
}
window.addEventListener('storage', syncTabs);

// La cuadrícula se reajusta al cambiar el tamaño de la ventana y cuando terminan de cargar las fuentes
window.addEventListener('resize', scheduleFit);
window.addEventListener('load', scheduleFit);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);
scheduleFit();

// Teclado: Enter / Espacio activan la tarjeta enfocada, Esc cierra las ventanas
document.addEventListener('keydown', e => {
  if((e.key==='Enter' || e.key===' ') && e.target.classList && e.target.classList.contains('kcard')){
    e.preventDefault();
    e.target.click();
  }
  if(e.key==='Escape'){
    if(document.getElementById('stats-overlay').classList.contains('show')) closeStats();
    else if(document.getElementById('killer-overlay').classList.contains('show')) closeOverlay();
  }
});
