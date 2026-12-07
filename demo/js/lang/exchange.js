/* Exchanges: the only interface the world uses to involve language.
   Lang.say(lineId), Lang.run(exchangeId) -> Promise<boolean>.
   No game-engine code here. */
const Lang = {
  busy: false,
  support: 'full',
  current: null,      // the exchange in progress (also read by the playthrough tool)
  turn: 0,
  answer: null,       // number the player is listening for
  paid: 0,            // coins the last exchange cost (negative: paid back)
  stored: null,       // { key, value } for the quest layer to remember
  memory: {},         // numbers remembered from earlier exchanges
  slips: 0,           // wrong answers in the current exchange
  history: [],        // recent exchanges: was each right first time?
  lastFromPool: null,
  panel: () => document.getElementById('panel'),

  open() { this.busy = true; const p = this.panel(); p.hidden = false; p.innerHTML = ''; return p; },
  close() { this.busy = false; this.panel().hidden = true; },

  /* an NPC line: speaker, text and gloss according to the support level */
  lineBlock(lineId, n) {
    const raw = PACK.lines[lineId], box = div('');
    /* a number is spoken in words; the translation must not give it away */
    const l = n === undefined ? raw : { ...raw, t: raw.t.replace('{n}', PACK.numbers[n]), en: raw.en.replace('{n}', '…') };
    const name = PACK.names[l.who] || '';
    box.appendChild(span('who', name + ' : '));
    box.appendChild(button('▶', () => TTS.speak(l.t)));
    const text = div('line', l.t), gloss = div('gloss', l.en);
    if (this.support === 'minimal' && TTS.hasVoice()) {
      text.hidden = true;
      box.appendChild(button(T('ui.showText'), () => { text.hidden = false; }));
    }
    gloss.hidden = this.support !== 'full';
    box.appendChild(text);
    box.appendChild(gloss);
    if (this.support === 'reduced') box.appendChild(button(T('ui.translate'), () => { gloss.hidden = false; }));
    TTS.speak(l.t);
    Journal.meet(l.words);
    return box;
  },

  say(lineId) {
    return new Promise(done => {
      const p = this.open();
      p.appendChild(this.lineBlock(lineId));
      const actions = div('actions');
      actions.appendChild(button(T('ui.continue'), () => { this.close(); done(); }, 'main next'));
      p.appendChild(actions);
    });
  },

  async run(exId, memory = {}) {
    this.memory = memory;
    this.stored = null;
    let ex = PACK.exchanges[exId];
    if (ex.type === 'pool') ex = PACK.exchanges[this.fromPool(ex)];
    this.current = ex;
    this.slips = 0;
    this.paid = 0;
    const passed = await ({ build: this.build, choice: this.choice, number: this.number })[ex.type].call(this, ex);
    if (passed) {
      this.history = [...this.history, this.slips === 0].slice(-4);
      if (!this.slips) Journal.resolve(ex.practises || []);
      Journal.meet(Journal.teaches(ex));
    }
    return passed;
  },

  /* prefer an exchange that practises something the player has missed */
  fromPool(pool) {
    const wanted = pool.of.filter(id => (PACK.exchanges[id].practises || []).some(p => Journal.missed[p]));
    let from = wanted.length ? wanted : pool.of;
    if (from.length > 1) from = from.filter(id => id !== this.lastFromPool);
    return (this.lastFromPool = from[Math.floor(Math.random() * from.length)]);
  },

  slip(phraseId) { this.slips++; Journal.miss(phraseId); },

  /* a number in range, often one the player has missed before */
  pickNumber(min, max, avoid) {
    const range = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter(n => n !== avoid || min === max);
    const missed = range.filter(n => Journal.missed['n' + n] || (n > 10 && Journal.missed['n' + (n - n % 10)]));
    const from = missed.length && Math.random() < 0.6 ? missed : range;
    return from[Math.floor(Math.random() * from.length)];
  },

  /* hear a number or price, then key it in */
  async number(ex) {
    let n;
    for (let round = 0; round < (ex.rounds || 1); round++) {
      /* "recall": the player reports a number heard earlier, and is not told it again */
      n = ex.recall ? this.memory[ex.recall] ?? ex.min : this.pickNumber(ex.min, ex.max, n);
      const own = PACK.phrases['n' + n] ? 'n' + n : null;
      const base = own || (PACK.phrases['n' + (n - n % 10)] ? 'n' + (n - n % 10) : null);
      if (!ex.recall) Journal.meet(own ? [own] : []);
      let line = ex.line, wrong = false;
      for (;;) {
        this.answer = n;
        const given = await this.keypad(ex, line, ex.recall && !wrong ? undefined : n);
        if (given === null) { this.close(); return false; }
        if (given === n) break;
        wrong = true;
        this.slip(base);
        line = ex.retry;
      }
      if (!wrong && own) Journal.resolve([own]);
    }
    if (ex.charge) this.paid = n;
    if (ex.refund) this.paid = -n;
    if (ex.store) this.stored = { key: ex.store, value: n };
    await this.say(ex.done);
    return true;
  },

  keypad(ex, lineId, n) {
    return new Promise(done => {
      const p = this.open();
      p.appendChild(this.lineBlock(lineId, n));
      p.appendChild(div('note', T('ui.goal') + ex.goal));
      const pad = div('bank');
      p.appendChild(pad);
      if (ex.max <= 10) {
        for (let i = 1; i <= 10; i++) {
          const b = button(String(i), () => done(i), 'tile key');
          b.dataset.num = i;
          pad.appendChild(b);
        }
      } else {
        let typed = '';
        const shown = div('slot', '');
        p.insertBefore(shown, pad);
        const type = t => { typed = t.slice(0, 3); shown.textContent = typed; };
        for (const d of '1234567890') {
          const b = button(d, () => type(typed + d), 'tile key');
          b.dataset.digit = d;
          pad.appendChild(b);
        }
        pad.appendChild(button('⌫', () => type(typed.slice(0, -1)), 'tile key'));
        pad.appendChild(button('OK', () => { if (typed) done(Number(typed)); }, 'main ok'));
      }
      p.appendChild(button(T('ui.leave'), () => done(null)));
    });
  },

  /* offer more or less support after a run of easy or hard exchanges; the player decides */
  suggestSupport() {
    const levels = ['full', 'reduced', 'minimal'], i = levels.indexOf(this.support), h = this.history;
    if (h.length < 4) return Promise.resolve();
    const easy = h.every(Boolean), hard = h.filter(ok => !ok).length >= 3;
    const next = easy ? levels[i + 1] : hard ? levels[i - 1] : null;
    if (!next) return Promise.resolve();
    this.history = [];
    return new Promise(done => {
      const p = this.open();
      p.appendChild(div('note', T(easy ? 'ui.suggestLess' : 'ui.suggestMore')));
      const actions = div('actions');
      const answer = yes => {
        if (yes) { this.support = next; document.getElementById('support').value = next; }
        this.close();
        done();
      };
      const y = button(T('ui.yes'), () => answer(true), 'main'), no = button(T('ui.no'), () => answer(false));
      y.dataset.suggest = 'yes';
      no.dataset.suggest = 'no';
      actions.append(y, no);
      p.appendChild(actions);
    });
  },

  async choice(ex) {
    for (const [index, turn] of ex.turns.entries()) {
      this.turn = index;
      let passed = false, lineId = turn.line;
      while (!passed) {
        const pick = await new Promise(done => {
          const p = this.open();
          p.appendChild(this.lineBlock(lineId));
          const list = div('choices');
          turn.choices.map((c, i) => [Math.random(), c, i]).sort((a, b) => a[0] - b[0])
            .forEach(([, c, i]) => {
              const b = button(c.t, () => done(c), 'tile');
              b.dataset.choice = i;
              list.appendChild(b);
            });
          p.appendChild(list);
          p.appendChild(button(T('ui.leave'), () => done(null)));
        });
        if (!pick) { this.close(); return false; }
        TTS.speak(pick.t);
        if (pick.ok) { passed = true; Journal.meet(pick.words); Journal.resolve(pick.words || []); }
        else { this.slip(pick.miss); lineId = pick.reply; }
      }
    }
    await this.say(ex.end);
    return true;
  },

  build(ex) {
    return new Promise(done => {
      let built = [], lineId = ex.line;
      const order = ex.tiles.map(id => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const draw = () => {
        const p = this.open();
        const line = this.lineBlock(lineId);
        p.appendChild(line);
        p.appendChild(div('note', T('ui.goal') + ex.goal));
        const slot = div('slot'), bank = div('bank');
        p.appendChild(slot);
        p.appendChild(bank);
        const refresh = () => {
          slot.innerHTML = '';
          bank.innerHTML = '';
          built.forEach((id, i) => slot.appendChild(button(PACK.phrases[id].t, () => { built.splice(i, 1); refresh(); }, 'tile')));
          order.forEach(id => {
            const ph = PACK.phrases[id];
            const b = button(ph.t, () => { built.push(id); refresh(); }, 'tile');
            b.disabled = built.includes(id);
            b.dataset.tile = id;
            if (this.support === 'full') { const s = document.createElement('small'); s.textContent = ph.en; b.appendChild(s); }
            if (this.support === 'reduced') b.title = ph.en;
            bank.appendChild(b);
          });
        };
        refresh();
        const actions = div('actions');
        actions.appendChild(button(T('ui.sayIt'), submit, 'main submit'));
        actions.appendChild(button(T('ui.clear'), () => { built = []; refresh(); }));
        actions.appendChild(button(T('ui.leave'), () => { this.close(); done(false); }));
        p.appendChild(actions);
      };
      const submit = async () => {
        if (!built.length) return;
        const sentence = built.join(' ');
        const rule = ex.rules.find(r => new RegExp(r.re).test(sentence)) || ex.fallback;
        Journal.meet(built);
        if (rule.ok) {
          Journal.resolve(built);
          await this.say(rule.reply);
          done(true);
        } else {
          this.slip(rule.miss);
          lineId = rule.reply;
          built = [];
          draw();
        }
      };
      draw();
    });
  },
};
