/* Game state, conditions and state-changing actions. Pure functions, shared by
   the game and the content checker, so both agree on what a quest does. */
(function (root) {
  const CONDITIONS = ['flag', 'not', 'all', 'any', 'has', 'coins'];
  const STATE_ACTIONS = ['set', 'give', 'take', 'pay', 'earn'];
  const OTHER_ACTIONS = ['say', 'run', 'go', 'journalMiss', 'journalResolve'];

  function newState(game) {
    return { flags: {}, items: { ...game.start.items }, coins: game.start.coins, memory: {} };
  }

  /* an absent condition is true */
  function test(c, s) {
    if (!c) return true;
    if ('flag' in c) return !!s.flags[c.flag];
    if ('not' in c) return !test(c.not, s);
    if ('all' in c) return c.all.every(x => test(x, s));
    if ('any' in c) return c.any.some(x => test(x, s));
    if ('has' in c) return (s.items[c.has] || 0) > 0;
    if ('coins' in c) return s.coins >= c.coins;
    throw new Error('unknown condition ' + JSON.stringify(c));
  }

  /* applies a state action; returns false if the action is of another kind */
  function apply(a, s) {
    if ('set' in a) s.flags[a.set] = true;
    else if ('give' in a) s.items[a.give] = (s.items[a.give] || 0) + 1;
    else if ('take' in a) {
      if (!s.items[a.take]) throw new Error('taking an item not held: ' + a.take);
      if (--s.items[a.take] === 0) delete s.items[a.take];
    } else if ('pay' in a) {
      if (s.coins < a.pay) throw new Error('paying more coins than held');
      s.coins -= a.pay;
    } else if ('earn' in a) s.coins += a.earn;
    else return false;
    return true;
  }

  const first = (list, s) => (list || []).find(r => test(r.if, s));
  const backdrop = (scene, s) => first(scene.variants, s)?.bg || scene.bg;

  const api = { CONDITIONS, STATE_ACTIONS, OTHER_ACTIONS, newState, test, apply, first, backdrop };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
