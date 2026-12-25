// Pruebas de la lógica que no se ve a simple vista: sorteos, vetos, historial y respaldo.
// Las ejecuta tools/check.js; también solas:  node tools/test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.resolve(__dirname, '..');
const files = ['data/i18n', 'data/perks', 'data/survivors', 'data/killers', 'data/killerperks', 'data/loadout', 'js/state', 'js/audio',
  'js/storage', 'js/i18n', 'js/ui', 'js/loadout', 'js/group', 'js/survivor', 'js/killer', 'js/killerperks', 'js/stats', 'js/history', 'js/backup'];
const page = vm.createContext({ window: {}, assert, console });
vm.runInContext(files.map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8')).join('\n'), page, { filename: 'ruleta' });
const plain = v => JSON.parse(JSON.stringify(v));
const run = code => plain(vm.runInContext(code, page));

run('selectedSurvivors = new Set(SURVIVORS.keys()); selectedKillers = new Set(KILLERS.keys()); 0');

// vetos: nunca salen, ni en supervivientes ni en asesinos
run('buildPerkPool([...selectedSurvivors]).slice(0, 100).forEach(p => vetoedPerks.add(p.id)); KILLER_PERKS.slice(0, 60).forEach(p => vetoedPerks.add(perkId(p.en))); 0');
for (let i = 0; i < 300; i++) {
  const ids = run('drawSurvivorBuild(buildPerkPool([...selectedSurvivors])).filter(p => p.id).map(p => p.id)');
  assert(ids.length >= 2 && ids.length <= 4 && new Set(ids).size === ids.length, 'build de superviviente: ' + ids);
  const kill = run('pickKillerPerks(4).map(p => perkId(p.en))');
  assert(kill.length === 4 && new Set(kill).size === 4, 'build de asesino: ' + kill);
  assert(![...ids, ...kill].some(id => run(`vetoedPerks.has("${id}")`)), 'salió una perk vetada');
}

// equipo: dos add-ons distintos del asesino; sin add-ons en la modalidad 0P
for (let i = 0; i < run('KILLERS.length'); i++) {
  const l = run(`rollLoadout(KILLERS[${i}], true).map(x => x.en)`), own = run(`KILLER_ADDONS[killerKey(KILLERS[${i}])].map(x => x[1])`);
  assert(l.length === 3 && l[0] !== l[1] && own.includes(l[0]) && own.includes(l[1]), 'equipo: ' + l);
}
assert.strictEqual(run('rollLoadout(KILLERS[0], false).length'), 1);

// historial: muchas tiradas de superviviente no borran las de asesino
run(`spinHistory = []; for (let i = 0; i < 12; i++) pushHistory({ ts: i, type: 'kill', killer: 'trapper', mod: 1, outcome: 'win', perks: [] });
  for (let i = 0; i < 100; i++) pushHistory({ ts: 100 + i, type: 'surv', perks: ['lithe'] }); 0`);
assert.deepStrictEqual(run('["kill", "surv"].map(x => spinHistory.filter(e => e.type === x).length)'), [12, 40]);

// respaldo: ida y vuelta sin pérdidas, y lo desconocido no entra
run('blockedKillers = new Set([3]); blockedMods = { 3: "1 PERK" }; statsSurvPerks = { lithe: 2 }; killStreak = { now: 2, best: 5 }; 0');
const back = run('parseBackup(JSON.stringify(buildBackup()))');
assert.strictEqual(back.skipped, 0);
assert.deepStrictEqual([back.data.blocked, back.data.mods, back.data.statsPerks, back.data.streak, back.data.history, back.data.vetoed.length],
  [[3], { 3: '1 PERK' }, { lithe: 2 }, { now: 2, best: 5 }, run('spinHistory'), 160]);
const bad = run(`parseBackup(JSON.stringify({ app: BACKUP_APP, format: BACKUP_FORMAT, killers: ['<img>'], vetoed: ['<img>'], statsPerks: { '<img>': 1, lithe: -1 },
  history: [{ ts: 1, type: 'surv', perks: ['<img>'] }], blocked: [{ killer: 'trapper', mod: '<img>' }], streak: { now: 'x' } }))`);
assert.strictEqual(bad.skipped, 5);
assert(!JSON.stringify(bad.data).includes('<img>'), 'un respaldo alterado llegó a la página');
assert.throws(() => run('parseBackup("{}")'));

console.log('pruebas de lógica bien');
