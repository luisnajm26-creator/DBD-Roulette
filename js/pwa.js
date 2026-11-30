// ══════════════════════════════════════════════════════════════════════════════
// APP INSTALABLE Y SIN INTERNET
// Solo aplica cuando la página se sirve por http(s). Abriendo index.html desde el
// disco ya funciona sin red y los navegadores no permiten service workers ahí.
// ══════════════════════════════════════════════════════════════════════════════
(function(){
  if(!/^https?:$/.test(location.protocol)) return;

  const manifest = document.createElement('link');
  manifest.rel = 'manifest';
  manifest.href = 'manifest.webmanifest';
  document.head.appendChild(manifest);

  if('serviceWorker' in navigator){
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn('No se pudo preparar el modo sin internet:', e));
    });
  }

  // El botón "Instalar" solo aparece si el navegador ofrece instalarla
  let installEvent = null;
  const button = () => document.getElementById('btn-install');
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installEvent = e;
    button().hidden = false;
    scheduleFit();
  });
  window.addEventListener('appinstalled', () => { button().hidden = true; scheduleFit(); });
  window.installApp = async () => {
    if(!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    installEvent = null;
    button().hidden = true;
  };
})();
