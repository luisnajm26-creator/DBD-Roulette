// ══════════════════════════════════════════════════════════════════════════════
// OBJETO, ADD-ONS Y OFRENDA (datos en data/loadout.js)
// ══════════════════════════════════════════════════════════════════════════════
let _survLoadout = [];   // equipo de la última tirada de cada panel
let _killLoadout = [];

function pickOne(list){ return list[Math.floor(Math.random() * list.length)]; }

// Superviviente (sin asesino): objeto, 2 add-ons de ese objeto y ofrenda.
// Asesino: 2 add-ons suyos (si la modalidad los permite) y ofrenda.
function rollLoadout(killer, withAddons){
  if(!useLoadout) return [];
  const out = [];
  let addons, offerings = OFFERINGS.surv;
  if(killer){
    addons = KILLER_ADDONS[killerKey(killer)] || [];
    offerings = OFFERINGS.kill;
  } else {
    const type = pickOne(Object.keys(ITEMS));   // primero el tipo: así salen todos por igual
    out.push(pickOne(ITEMS[type]));
    addons = ITEM_ADDONS[type];
  }
  if(withAddons && addons.length > 1){
    const first = pickOne(addons);
    out.push(first, pickOne(addons.filter(a => a !== first)));
  }
  out.push(pickOne([...OFFERINGS.both, ...offerings]));
  return out.map(([es, en]) => ({ es, en, img: `img/loadout/${perkId(en)}.webp` }));
}

// Fila de casillas pequeñas con icono y nombre; setLang() traduce los [data-es]
function cellRow(items){
  if(!items.length) return '';
  return `<div class="cell-row">${items.map(x => `<div class="cell" title="${escAttr(x[lang])}">
      ${x.img ? `<img src="${x.img}" alt="" onerror="this.style.visibility='hidden'">` : '<b>✨</b>'}
      <span data-es="${escAttr(x.es)}" data-en="${escAttr(x.en)}">${escAttr(x[lang])}</span>
    </div>`).join('')}</div>`;
}

function showKillerLoadout(){
  const box = document.getElementById('killer-loadout');
  if(box) box.innerHTML = cellRow(_killLoadout);
}

// Texto de una build para copiar: "perk · perk | objeto · add-on · ofrenda"
function buildText(perks, loadout){
  return [perks, loadout.map(x => x[lang])].filter(l => l.length).map(l => l.join(' · ')).join(' | ');
}
