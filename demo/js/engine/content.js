/* Loads game.json and the level files and merges them into one registry.
   Used by the browser game and by tools/check_content.js. No DOM code. */
(function (root) {
  const clone = o => JSON.parse(JSON.stringify(o));

  function addUnique(target, source, where) {
    for (const [k, v] of Object.entries(source || {})) {
      if (k in target) throw new Error(`duplicate id "${k}" in ${where}`);
      target[k] = v;
    }
  }

  /* read(path) returns parsed JSON, or a promise of it; paths are relative to content/ */
  async function load(read) {
    const game = await read('game.json');
    const shared = await read(`${game.lang}.json`);
    const pack = { ...clone(shared), ui: {}, items: {}, situations: {}, phrases: {}, lines: {}, exchanges: {} };
    addUnique(pack.ui, shared.ui, 'shared pack');
    const scenes = {}, quests = { goals: [], replay: [], interactions: {} };

    for (const level of game.levels) {
      const [s, q, p] = await Promise.all(['scenes', 'quests', game.lang].map(n => read(`${level}/${n}.json`)));
      for (const k of ['ui', 'items', 'situations', 'phrases', 'lines', 'exchanges']) addUnique(pack[k], p[k], `${level} pack`);
      /* a later level may add characters, spots, exits and variants to an existing scene */
      for (const [id, sc] of Object.entries(s)) {
        if (!scenes[id]) { scenes[id] = { block: [], npcs: [], spots: [], exits: [], variants: [], ...clone(sc) }; continue; }
        for (const k of ['block', 'npcs', 'spots', 'exits', 'variants']) scenes[id][k].push(...(sc[k] || []));
      }
      quests.goals.push(...(q.goals || []));
      quests.replay.push(...(q.replay || []));
      /* rules from a later level take priority over earlier ones */
      for (const [target, rules] of Object.entries(q.interactions || {})) {
        quests.interactions[target] = [...rules, ...(quests.interactions[target] || [])];
      }
    }
    return { game, pack, scenes, quests };
  }

  const api = { load };
  if (typeof module !== 'undefined') module.exports = api; else root.Content = api;
})(this);
