/* Journal: a notebook grouped by situation, plus "needs" for what went wrong. */
const Journal = {
  seen: new Set(),
  missed: {},
  tab: 'notebook',
  el: () => document.getElementById('journal'),

  /* what passing an exchange teaches: its model sentence or right answers, and
     the words of the lines on the successful path */
  teaches(ex) {
    const lines = [ex.line, ex.end, ex.done, ...(ex.turns || []).map(t => t.line),
      ...(ex.rules || []).filter(r => r.ok).map(r => r.reply)];
    return [
      ...lines.flatMap(id => PACK.lines[id]?.words || []),
      ...(ex.turns || []).flatMap(t => t.choices.filter(c => c.ok).flatMap(c => c.words || [])),
      ...((ex.rules || []).find(r => r.ok)?.ex || []),
    ];
  },

  /* Phrases the story is sure to teach. Only these count towards the totals;
     optional practice (pool members), wrong-answer tiles and random numbers do not. */
  core() {
    if (!this.coreSet) {
      const optional = new Set(Object.values(PACK.exchanges).filter(e => e.type === 'pool').flatMap(e => e.of));
      this.coreSet = new Set(Object.entries(PACK.exchanges)
        .filter(([id, e]) => e.type !== 'pool' && !optional.has(id))
        .flatMap(([, e]) => this.teaches(e)));
    }
    return this.coreSet;
  },

  meet(ids = []) { ids.forEach(id => this.seen.add(id)); },
  miss(id) { if (id) { this.missed[id] = (this.missed[id] || 0) + 1; this.seen.add(id); } },
  resolve(ids) { ids.forEach(id => delete this.missed[id]); },

  save() { return { seen: [...this.seen], missed: { ...this.missed } }; },
  load(d = {}) {
    this.seen = new Set((d.seen || []).filter(id => PACK.phrases[id]));
    this.missed = Object.fromEntries(Object.entries(d.missed || {}).filter(([id]) => PACK.phrases[id]));
  },

  toggle() {
    const el = this.el();
    el.hidden = !el.hidden;
    if (!el.hidden) this.render();
  },

  render() {
    const el = this.el();
    el.innerHTML = '';
    const tabs = div('tabs');
    [['notebook', T('ui.notebook')], ['needs', `${T('ui.needs')} (${Object.keys(this.missed).length})`]].forEach(([k, label]) => {
      const b = button(label, () => { this.tab = k; this.render(); });
      if (this.tab === k) b.className = 'on';
      tabs.appendChild(b);
    });
    tabs.appendChild(button('✕', () => this.toggle()));
    el.appendChild(tabs);
    this.tab === 'notebook' ? this.notebook(el) : this.needs(el);
  },

  entry(id) {
    const p = PACK.phrases[id], row = div('entry');
    row.appendChild(button('▶', () => TTS.speak(p.t)));
    row.appendChild(span('', p.t));
    row.appendChild(span('gloss', p.en));
    return row;
  },

  notebook(el) {
    Object.entries(PACK.situations).forEach(([sit, title]) => {
      const ids = Object.keys(PACK.phrases).filter(id => PACK.phrases[id].sit === sit);
      const got = ids.filter(id => this.seen.has(id));
      const core = ids.filter(id => this.core().has(id));
      const left = core.filter(id => !this.seen.has(id)).length;
      const g = div('group');
      const h = document.createElement('h3');
      h.textContent = core.length ? `${title} (${core.length - left}/${core.length})` : title;
      g.appendChild(h);
      got.forEach(id => g.appendChild(this.entry(id)));
      if (left) g.appendChild(div('locked', T('ui.toFind', left)));
      el.appendChild(g);
    });
  },

  needs(el) {
    const ids = Object.keys(this.missed);
    if (!ids.length) el.appendChild(div('locked', T('ui.noNeeds')));
    ids.forEach(id => {
      const d = div('need');
      d.appendChild(this.entry(id));
      d.appendChild(div('', PACK.phrases[id].need || T('ui.tripped')));
      el.appendChild(d);
    });
  },
};
