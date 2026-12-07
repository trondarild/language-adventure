/* Runs quest data. It knows ids and outcomes, never words. */
const Quest = {
  data: null,       // merged quests
  state: null,      // flags, items, coins
  running: false,

  goal() { return Rules.first(this.data.goals, this.state)?.text; },
  replayLine() { return Rules.first(this.data.replay, this.state)?.line; },

  /* run the first rule for this character or object, then let the world catch up and save */
  async interact(target, world) {
    await this.sequence(Rules.first(this.data.interactions[target], this.state)?.do, world);
  },

  async sequence(actions, world) {
    if (this.running || !actions) return;
    this.running = true;
    Lang.busy = true;
    try { await this.perform(actions, world); }
    finally {
      this.running = false;
      Lang.busy = !Lang.panel().hidden;
      world.refresh();
      world.persist();
    }
    if (!Lang.busy) { await Lang.suggestSupport(); world.persist(); }
  },

  async perform(actions, world) {
    for (const a of actions) {
      if (Rules.apply(a, this.state)) continue;
      if ('say' in a) await Lang.say(a.say);
      else if ('run' in a) {
        const passed = await Lang.run(a.run, this.state.memory);
        if (passed && Lang.paid) Rules.apply(Lang.paid > 0 ? { pay: Lang.paid } : { earn: -Lang.paid }, this.state);
        if (passed && Lang.stored) this.state.memory[Lang.stored.key] = Lang.stored.value;
        await this.perform((passed ? a.then : a.else) || [], world);
      }
      else if ('go' in a) world.go(a.go, a.at);
      else if ('journalMiss' in a) Journal.miss(a.journalMiss);
      else if ('journalResolve' in a) Journal.resolve(a.journalResolve);
      Lang.busy = true;     // stay locked until the whole sequence is done
    }
  },
};
