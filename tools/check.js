// Comprobaciones rápidas antes de publicar. Uso (desde la raíz del repo):  node tools/check.js
//  - ningún archivo de texto tiene BOM ni acentos corruptos (mojibake)
//  - todas las imágenes referenciadas existen (originales, miniaturas y perks)
//  - los ids de perk son únicos y las traducciones tienen las mismas claves
//  - los sorteos, el historial y el respaldo funcionan (tools/test.js)
//  - los enlaces ?v= de index.html están al día (si no: python tools/stamp.py)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const exists = p => fs.existsSync(path.join(root, p));
const problems = [];

// Mojibake = UTF-8 leído como Windows-1252: aparece como 0xC3 + (0x80-0xBF), 0xE2 0x20AC o 0xC2 + (0xA0-0xBF).
// Se arma con códigos de carácter para que este mismo archivo no contenga lo que busca.
const ch = String.fromCharCode;
const MOJIBAKE = new RegExp(
  ch(0xC3) + '[' + ch(0x80) + '-' + ch(0xBF) + ']|' + ch(0xE2, 0x20AC) + '|' + ch(0xC2) + '[' + ch(0xA0) + '-' + ch(0xBF) + ']', 'g');

// 1) codificación
const textFiles = [];
(function walk(d) {
  for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
    const rel = d ? d + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!['.git', 'img', 'node_modules'].includes(e.name)) walk(rel); }
    else if (/\.(js|html|css|md|py|json)$/.test(e.name)) textFiles.push(rel);
  }
})('');
for (const f of textFiles) {
  const buf = fs.readFileSync(path.join(root, f));
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) problems.push(`${f}: tiene BOM`);
  const n = (buf.toString('utf8').match(MOJIBAKE) || []).length;
  if (n) problems.push(`${f}: ${n} secuencia(s) de acentos corruptos (mojibake)`);
}

// 2) datos e imágenes
const data = new Function(['data/perks.js', 'data/survivors.js', 'data/killers.js', 'data/killerperks.js', 'data/loadout.js'].map(read).join('\n') + '; return {GENERAL_PERKS,SURVIVORS,KILLERS,KILLER_PERKS,ITEMS,ITEM_ADDONS,KILLER_ADDONS,OFFERINGS};')();
const clean = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const thumbOf = src => src.replace(/^img\/(killers|survivors)\/(.+?)\.\w+$/, 'img/thumbs/$1/$2.webp');
const need = p => { if (!exists(p)) problems.push(`falta ${p}`); };
data.SURVIVORS.forEach(s => { const p = s.img || `img/survivors/${clean(s.name.en)}.webp`; need(p); need(thumbOf(p)); });
data.KILLERS.forEach(k => { need(k.img); need(thumbOf(k.img)); });
const ids = new Map();
const addPerk = en => { const id = clean(en); if (ids.has(id) && ids.get(id) !== en) problems.push(`id de perk repetido: ${en} / ${ids.get(id)}`); ids.set(id, en); need(`img/perks/${id}.webp`); };
data.SURVIVORS.forEach(s => s.perks.en.forEach(addPerk));
data.GENERAL_PERKS.forEach(g => addPerk(g.en));

// perks de asesino: ids únicos, icono, dueño existente y 3 por asesino
const killerKeys = new Set(data.KILLERS.map(k => k.img.split('/').pop().replace(/\.\w+$/, '')));
const kperkIds = data.KILLER_PERKS.map(p => clean(p.en));
data.KILLER_PERKS.forEach((p, i) => {
  if (kperkIds.indexOf(kperkIds[i]) !== i) problems.push(`perk de asesino repetida: ${p.en}`);
  if (!p.es) problems.push(`perk de asesino sin nombre en español: ${p.en}`);
  if (p.owner !== null && !killerKeys.has(p.owner)) problems.push(`perk ${p.en}: dueño desconocido "${p.owner}"`);
  if (p.replaces && !kperkIds.includes(p.replaces)) problems.push(`perk ${p.en}: reemplaza a una que no existe`);
  need(`img/killerperks/${kperkIds[i]}.webp`);
});
killerKeys.forEach(k => { const n = data.KILLER_PERKS.filter(p => p.owner === k).length; if (n !== 3) problems.push(`el asesino "${k}" tiene ${n} perks (deberían ser 3)`); });

// objetos, add-ons y ofrendas: icono, ids únicos y add-ons para cada tipo de objeto y cada asesino
const loadout = [data.ITEMS, data.ITEM_ADDONS, data.KILLER_ADDONS, data.OFFERINGS].flatMap(g => Object.values(g).flat());
const loadoutIds = loadout.map(([es, en]) => { if (!es) problems.push(`equipo sin nombre en español: ${en}`); return clean(en); });
loadoutIds.forEach((id, i) => { if (loadoutIds.indexOf(id) !== i) problems.push(`equipo repetido: ${loadout[i][1]}`); need(`img/loadout/${id}.webp`); });
Object.keys(data.ITEMS).forEach(k => { if (!((data.ITEM_ADDONS[k] || []).length > 1)) problems.push(`faltan add-ons para el objeto "${k}"`); });
killerKeys.forEach(k => { if (!((data.KILLER_ADDONS[k] || []).length > 1)) problems.push(`faltan add-ons del asesino "${k}"`); });

// 3) traducciones: las mismas claves en es y en
const I18N = new Function(read('data/i18n.js') + '; return I18N;')();
const ke = Object.keys(I18N.es), kn = Object.keys(I18N.en);
ke.filter(k => !kn.includes(k)).forEach(k => problems.push(`i18n: "${k}" solo está en es`));
kn.filter(k => !ke.includes(k)).forEach(k => problems.push(`i18n: "${k}" solo está en en`));

// 4) versiones ?v= de index.html
for (const m of read('index.html').matchAll(/(?:href|src)="((?:css|js|data)\/[^"?]+)\?v=([0-9a-f]+)"/g)) {
  const h = crypto.createHash('sha1').update(fs.readFileSync(path.join(root, m[1]))).digest('hex').slice(0, 8);
  if (h !== m[2]) problems.push(`index.html: ${m[1]} tiene ?v=${m[2]} pero debería ser ?v=${h} (ejecuta: python tools/stamp.py)`);
}

// 5) lista del modo sin internet (sw-assets.js)
const sw = {};
new Function('self', read('sw-assets.js'))(sw);
const sha = f => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
if (sw.DBD_INDEX_HASH !== sha('index.html')) problems.push('sw-assets.js no corresponde a index.html (ejecuta: python tools/stamp.py)');
sw.DBD_CORE.map(p => p.split('?')[0]).filter(p => p !== './').forEach(need);
Object.entries(sw.DBD_IMAGES).forEach(([p, h]) => {
  if (!exists(p)) problems.push(`sw-assets.js: falta ${p}`);
  else if (sha(p) !== h) problems.push(`sw-assets.js: ${p} cambió (ejecuta: python tools/stamp.py)`);
});
const offline = p => { if (!sw.DBD_IMAGES[p]) problems.push(`sw-assets.js: no incluye ${p}`); };
data.SURVIVORS.forEach(s => offline(thumbOf(s.img || `img/survivors/${clean(s.name.en)}.webp`)));
data.KILLERS.forEach(k => { offline(k.img); offline(thumbOf(k.img)); });
ids.forEach((_, id) => offline(`img/perks/${id}.webp`));
kperkIds.forEach(id => offline(`img/killerperks/${id}.webp`));
loadoutIds.forEach(id => offline(`img/loadout/${id}.webp`));

console.log(`supervivientes ${data.SURVIVORS.length}, asesinos ${data.KILLERS.length}, perks ${ids.size}, perks de asesino ${kperkIds.length}, equipo ${loadoutIds.length}, archivos de texto ${textFiles.length}`);
if (problems.length) { console.error('PROBLEMAS:\n - ' + problems.join('\n - ')); process.exit(1); }
require('./test.js');
console.log('todo bien');
