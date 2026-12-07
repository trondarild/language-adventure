#!/usr/bin/env node
/* Static checks on the game content. Reports ids only, never dialogue, so the
   output is safe to read before playing (see the spoiler rule in CLAUDE.md).

   1. every referenced id and asset exists
   2. every sentence exchange can be passed, and no rule is dead
   3. every character, object and exit can be reached on foot
   4. the game can be completed from every state it can get into */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const DEMO = path.join(ROOT, process.argv[2] || 'demo');
const Content = require(path.join(DEMO, 'js/engine/content.js'));
const Rules = require(path.join(DEMO, 'js/engine/rules.js'));
const Geo = require(path.join(DEMO, 'js/engine/geometry.js'));

const errors = [], warnings = [];
const fail = m => errors.push(m);

function checkReferences({ game, pack, scenes, quests }) {
  const need = (table, id, what, where) => { if (!table || !(id in table)) fail(`${where}: unknown ${what} "${id}"`); };
  const asset = (name, ext, where) => { if (!fs.existsSync(path.join(DEMO, 'assets', `${name}.${ext}`))) fail(`${where}: missing asset ${name}.${ext}`); };
  const cond = (c, where) => {
    if (!c) return;
    const k = Object.keys(c);
    if (k.length !== 1 || !Rules.CONDITIONS.includes(k[0])) return fail(`${where}: bad condition ${JSON.stringify(c)}`);
    if (c.not) cond(c.not, where);
    (c.all || c.any || []).forEach(x => cond(x, where));
    if (c.has) need(pack.items, c.has, 'item', where);
  };
  const actions = (list, where) => (list || []).forEach(a => {
    const kind = [...Rules.STATE_ACTIONS, ...Rules.OTHER_ACTIONS].find(k => k in a);
    if (!kind) return fail(`${where}: unknown action ${JSON.stringify(a)}`);
    if (kind === 'say') need(pack.lines, a.say, 'line', where);
    if (kind === 'run') { need(pack.exchanges, a.run, 'exchange', where); actions(a.then, where); actions(a.else, where); }
    if (kind === 'go') need(scenes, a.go, 'scene', where);
    if (kind === 'give' || kind === 'take') need(pack.items, a[kind], 'item', where);
    if (kind === 'journalMiss') need(pack.phrases, a.journalMiss, 'phrase', where);
    if (kind === 'journalResolve') a.journalResolve.forEach(p => need(pack.phrases, p, 'phrase', where));
  });

  Object.values(game.hero).forEach(s => asset(s, 'png', 'game.hero'));
  need(scenes, game.start.scene, 'scene', 'game.start');
  cond(game.complete, 'game.complete');

  const targets = new Set();
  for (const [id, sc] of Object.entries(scenes)) {
    const w = `scene ${id}`;
    for (const k of ['bg', 'size', 'walk', 'start']) if (!sc[k]) fail(`${w}: missing "${k}"`);
    [sc.bg, ...sc.variants.map(v => v.bg)].forEach(b => asset(b, 'jpg', w));
    sc.variants.forEach(v => cond(v.if, w));
    sc.npcs.forEach(n => { asset(n.sprite, 'png', w); cond(n.if, w); targets.add(n.id); });
    sc.spots.forEach(s => { need(pack.ui, s.verb, 'interface text', w); cond(s.if, w); targets.add(s.id); });
    sc.exits.forEach(e => { need(scenes, e.to, 'scene', w); cond(e.if, w); actions(e.blocked, w); });
  }
  targets.forEach(t => { if (!quests.interactions[t]) fail(`"${t}" has no interaction rules`); });
  for (const [t, rules] of Object.entries(quests.interactions)) {
    if (!targets.has(t)) fail(`interaction "${t}" has no character or object in any scene`);
    rules.forEach(r => { cond(r.if, `interaction ${t}`); actions(r.do, `interaction ${t}`); });
  }
  quests.goals.forEach(g => { cond(g.if, 'goals'); need(pack.ui, g.text, 'interface text', 'goals'); });
  quests.replay.forEach(r => { cond(r.if, 'replay'); need(pack.lines, r.line, 'line', 'replay'); });
  Object.keys(pack.items).forEach(i => { if (!pack.items[i]) fail(`item ${i} has no name`); });

  for (const [id, p] of Object.entries(pack.phrases)) need(pack.situations, p.sit, 'situation', `phrase ${id}`);
  for (const [id, l] of Object.entries(pack.lines)) {
    if (!l.t || !l.en) fail(`line ${id}: needs text and translation`);
    (l.words || []).forEach(x => need(pack.phrases, x, 'phrase', `line ${id}`));
  }
  const code = ['lang', 'world', ''].flatMap(d => fs.readdirSync(path.join(DEMO, 'js', d))
    .filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(DEMO, 'js', d, f), 'utf8'))).join('\n');
  for (const [, id] of code.matchAll(/'((?:ui|verb)\.\w+)'/g)) need(pack.ui, id, 'interface text', 'engine code');
}

/* Each sentence rule carries an example ("ex": tile ids) that must reach it,
   and may list other accepted word orders in "also". */
function checkExchanges({ pack }) {
  for (const [id, ex] of Object.entries(pack.exchanges)) {
    const w = `exchange ${id}`;
    const line = x => { if (!pack.lines[x]) fail(`${w}: unknown line "${x}"`); };
    const phrase = x => { if (x && !pack.phrases[x]) fail(`${w}: unknown phrase "${x}"`); };
    (ex.practises || []).forEach(phrase);
    if (ex.type === 'choice') {
      line(ex.end);
      ex.turns.forEach((turn, i) => {
        line(turn.line);
        if (!turn.choices.some(c => c.ok)) fail(`${w}: turn ${i} has no correct choice`);
        turn.choices.forEach(c => { if (!c.ok) line(c.reply); phrase(c.miss); (c.words || []).forEach(phrase); });
      });
    } else if (ex.type === 'build') {
      line(ex.line);
      ex.tiles.forEach(phrase);
      [...ex.rules, ex.fallback].forEach(r => { line(r.reply); phrase(r.miss); });
      const res = ex.rules.map(r => new RegExp(r.re));
      ex.rules.forEach((r, i) => {
        const s = r.ex;
        if (!s || !s.every(t => ex.tiles.includes(t)) || new Set(s).size !== s.length) return fail(`${w}: rule ${i} needs an example built from distinct tiles of this exchange`);
        if (res.findIndex(x => x.test(s.join(' '))) !== i) fail(`${w}: the example for rule ${i} does not reach it`);
        /* other word orders that must be understood the same way */
        for (const alt of r.also || []) {
          if (!alt.every(t => ex.tiles.includes(t))) fail(`${w}: rule ${i} lists an alternative using a missing tile`);
          else if (res.findIndex(x => x.test(alt.join(' '))) !== i) fail(`${w}: rule ${i} does not accept "${alt.join(' ')}"`);
        }
      });
      if (!ex.rules.some(r => r.ok)) fail(`${w}: cannot be passed`);
    } else if (ex.type === 'number') {
      for (const k of ['line', 'retry']) {
        line(ex[k]);
        const needsNumber = k === 'retry' || !ex.recall;
        if (pack.lines[ex[k]] && pack.lines[ex[k]].t.includes('{n}') !== needsNumber) fail(`${w}: "${k}" line ${needsNumber ? 'lacks' : 'must not contain'} {n}`);
      }
      if (ex.recall) {
        const source = Object.values(pack.exchanges).find(x => x.store === ex.recall);
        if (!source) fail(`${w}: nothing stores "${ex.recall}"`);
        else if (source.min !== ex.min || source.max !== ex.max) fail(`${w}: range differs from the exchange that stores "${ex.recall}"`);
      }
      line(ex.done);
      if (!(ex.min >= 0 && ex.max >= ex.min)) fail(`${w}: bad number range`);
      for (let n = ex.min; n <= ex.max; n++) if (!pack.numbers?.[n]) fail(`${w}: no words for number ${n}`);
      if (ex.charge && (ex.rounds || 1) !== 1) fail(`${w}: a charged exchange has one round`);
    } else if (ex.type === 'pool') {
      ex.of.forEach(x => { if (!pack.exchanges[x] || pack.exchanges[x].type === 'pool') fail(`${w}: bad member "${x}"`); });
    } else fail(`${w}: unknown type`);
  }
}

/* flood fill from an entry point; returns the points the feet can reach */
function flood(scene, start) {
  const seen = new Set(), todo = [start], points = [];
  while (todo.length) {
    const [x, y] = todo.pop(), k = x + ',' + y;
    if (seen.has(k)) continue;
    seen.add(k);
    points.push([x, y]);
    for (const [a, b] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) if (Geo.free(scene, x + a, y + b)) todo.push([x + a, y + b]);
  }
  return points;
}

/* NPCs are all treated as present, the strictest case for blocked paths */
function checkWalking({ game, scenes, quests }) {
  const entries = Object.fromEntries(Object.entries(scenes).map(([id, s]) => [id, [s.start]]));
  const arrivals = list => (list || []).forEach(a => {
    if (a.go && a.at) entries[a.go]?.push(a.at);
    if (a.run) { arrivals(a.then); arrivals(a.else); }
  });
  Object.values(quests.interactions).flat().forEach(r => arrivals(r.do));
  Object.values(scenes).forEach(s => s.exits.forEach(e => e.at && entries[e.to]?.push(e.at)));

  for (const [id, sc] of Object.entries(scenes)) {
    for (const at of entries[id]) {
      const where = `scene ${id} from ${at}`;
      if (!Geo.free(sc, ...at)) { fail(`${where}: entry point is blocked`); continue; }
      const pts = flood(sc, at);
      for (const [list, reach] of [[sc.npcs, Geo.REACH.npc], [sc.spots, Geo.REACH.spot]]) {
        for (const t of list) if (!pts.some(([x, y]) => Math.hypot(x - t.x, y - t.y) < reach - 10)) fail(`${where}: cannot reach "${t.id}"`);
      }
      for (const e of sc.exits) if (!pts.some(([x]) => Geo.atEdge(e.edge, x, game.art.width))) fail(`${where}: cannot reach the ${e.edge} exit`);
    }
  }
}

/* explore every state of (scene, flags, items, coins) the player can produce */
function checkCompletion({ game, pack, scenes, quests }) {
  /* the most an exchange can cost */
  const cost = id => {
    const ex = pack.exchanges[id];
    if (ex.type === 'pool') return Math.max(...ex.of.map(cost));
    return ex.charge ? ex.max : ex.refund ? -ex.max : 0;
  };
  const key = s => JSON.stringify([s.scene, Object.keys(s.flags).sort(), Object.entries(s.items).sort(), s.coins]);
  const copy = s => ({ scene: s.scene, coins: s.coins, flags: { ...s.flags }, items: { ...s.items } });

  /* all states an action list can lead to; each exchange may be passed or abandoned */
  function run(list, s) {
    let states = [s];
    for (const a of list || []) {
      states = states.flatMap(st => {
        if (a.run) {
          const paid = copy(st);
          const c = cost(a.run);
          if (c) Rules.apply(c > 0 ? { pay: c } : { earn: -c }, paid);
          return [...run(a.then, paid), ...run(a.else, copy(st))];
        }
        const n = copy(st);
        if (a.go) n.scene = a.go;
        else Rules.apply(a, n);
        return [n];
      });
    }
    return states;
  }

  const start = { ...Rules.newState(game), scene: game.start.scene };
  const seen = new Map([[key(start), { state: start, next: new Set() }]]);
  const queue = [key(start)], used = new Set();
  while (queue.length) {
    const k = queue.shift(), node = seen.get(k), s = node.state, sc = scenes[s.scene];
    const moves = [];
    const targets = [...sc.npcs, ...sc.spots].filter(t => Rules.test(t.if, s));
    for (const t of targets) {
      const rule = Rules.first(quests.interactions[t.id], s);
      if (rule) { used.add(rule); moves.push([`interaction ${t.id}`, rule.do]); }
    }
    for (const e of sc.exits) moves.push([`exit from ${s.scene}`, Rules.test(e.if, s) ? [{ go: e.to }] : e.blocked]);
    for (const [where, list] of moves) {
      let results;
      try { results = run(list, copy(s)); }
      catch (err) { fail(`${where}: ${err.message}`); continue; }
      for (const n of results) {
        const nk = key(n);
        if (!seen.has(nk)) { seen.set(nk, { state: n, next: new Set() }); queue.push(nk); }
        node.next.add(nk);
      }
    }
    if (seen.size > 200000) { warnings.push('too many states; completion check cut short'); return; }
  }

  /* work backwards from completed states */
  const canFinish = new Set([...seen].filter(([, n]) => Rules.test(game.complete, n.state)).map(([k]) => k));
  if (!canFinish.size) return fail('the game cannot be completed');
  for (let grew = true; grew;) {
    grew = false;
    for (const [k, n] of seen) if (!canFinish.has(k) && [...n.next].some(x => canFinish.has(x))) { canFinish.add(k); grew = true; }
  }
  const stuck = [...seen].filter(([k]) => !canFinish.has(k));
  if (stuck.length) fail(`${stuck.length} dead-end state(s), e.g. ${stuck[0][0]}`);
  for (const [t, rules] of Object.entries(quests.interactions)) {
    rules.forEach((r, i) => { if (!used.has(r)) warnings.push(`interaction ${t}: rule ${i} is never used`); });
  }
  return seen.size;
}

(async () => {
  const read = p => JSON.parse(fs.readFileSync(path.join(DEMO, 'content', p), 'utf8'));
  let content, states;
  try { content = await Content.load(read); }
  catch (e) { console.log('ERROR loading content:', e.message); process.exit(1); }
  checkReferences(content);
  if (!errors.length) {
    checkExchanges(content);
    checkWalking(content);
    states = checkCompletion(content);
  }
  warnings.forEach(w => console.log('warning:', w));
  errors.forEach(e => console.log('ERROR:', e));
  const n = o => Object.keys(o).length;
  console.log(errors.length ? `${errors.length} error(s)` :
    `ok: ${n(content.scenes)} scenes, ${n(content.quests.interactions)} interactive things, ${n(content.pack.exchanges)} exchanges, ${states} reachable states`);
  process.exit(errors.length ? 1 : 0);
})();
