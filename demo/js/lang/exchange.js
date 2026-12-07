/* Exchanges: the only interface the world uses to involve language.
   Lang.say(lineId), Lang.run(exchangeId) -> Promise<boolean>.
   No game-engine code here. */
const Lang = {
  busy: false,
  support: 'full',
  panel: () => document.getElementById('panel'),

  open() { this.busy = true; const p = this.panel(); p.hidden = false; p.innerHTML = ''; return p; },
  close() { this.busy = false; this.panel().hidden = true; },

  /* an NPC line: speaker, text and gloss according to the support level */
  lineBlock(lineId) {
    const l = PACK.lines[lineId], box = div('');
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

  run(exId) {
    const ex = PACK.exchanges[exId];
    return ex.type === 'build' ? this.build(ex) : this.choice(ex);
  },

  async choice(ex) {
    for (const turn of ex.turns) {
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
        else { Journal.miss(pick.miss); lineId = pick.reply; }
      }
    }
    await this.say(ex.end);
    return true;
  },

  build(ex) {
    return new Promise(done => {
      let built = [], lineId = ex.line;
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
          ex.tiles.forEach(id => {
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
          Journal.miss(rule.miss);
          lineId = rule.reply;
          built = [];
          draw();
        }
      };
      draw();
    });
  },
};
