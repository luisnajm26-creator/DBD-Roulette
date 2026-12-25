// ══════════════════════════════════════════════════════════════════════════════
// STATE
// ══════════════════════════════════════════════════════════════════════════════
let selectedSurvivors = new Set();
let selectedKillers   = new Set();
let blockedKillers    = new Set();
let lastKillerResult  = null;
let spinning          = false;
let _survInterval     = null; 
let _killInterval     = null;
let _survFinalPerks   = [];
let _killFinalIdx     = null;
let _lastWinLossKiller = null; 
let _killFinalMod     = null; 

let blockedMods       = {}; 
let statsSurvPerks    = {}; 
let statsKillMods     = {0:0, 1:0, 2:0, 3:0, 4:0}; 

let useGeneralPerks   = true;
let useKillerMods     = true;
let useKillerPerks    = true;
let useLoadout        = true;   // objeto, add-ons y ofrenda (js/loadout.js)
let groupMode         = false;  // 4 builds a la vez (js/group.js)
let vetoedPerks       = new Set();              // ids de perks que no deben salir
let killStreak        = { now:0, best:0 };      // victorias seguidas con asesinos
let statsKillerPerks  = {};

// Historial de tiradas (más reciente primero, máx. 40). Guarda ids, no textos, para que se traduzca al cambiar de idioma.
let spinHistory   = [];
let _curKillEntry = null;
let _statsMigrated = false;

// Id estable de una perk: nombre en inglés sin símbolos (es también el nombre de su imagen en img/perks)
function perkId(en){ return en.toLowerCase().replace(/[^a-z0-9]/g,''); }
// Id estable de un asesino: nombre de su imagen sin extensión
function killerKey(k){ return k.img.split('/').pop().replace(/\.\w+$/,''); }

// Preferencias de la interfaz. Si el sistema pide menos movimiento, las animaciones arrancan en modo rápido.
let soundOn   = true;
let hudOn     = true;   // cuadro de perks en la esquina (js/hud.js)
let speedFast = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const FAST_FACTOR = 0.3;
function speedScale(){ return speedFast ? FAST_FACTOR : 1; }

let _killFinalModIdx  = null; 
let _overlaySpinning  = false;
let _overlayInt       = null;
let lastSpinPerks     = new Set(); 
// Modalidades (0 = 4 perks … 4 = 0 perks): texto traducible, etiqueta de la tarjeta y forma corta
const MODS_KEYS       = ['mod_4p', 'mod_3p', 'mod_2p', 'mod_1p', 'mod_0p'];
const BLOCKED_MOD_LABELS = ['4 PERKS','3 PERKS','2 PERKS','1 PERK','0 PERKS'];
const KILL_MOD_SHORT  = ['4P','3P','2P','1P','0P'];
