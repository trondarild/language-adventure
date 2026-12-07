/* Journal: a notebook grouped by situation, plus "needs" for what went wrong. */
const Journal = {
  seen: new Set(),
  missed: {},
  tab: 'notebook',
  el: () => document.getElementById('journal'),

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
      const g = div('group');
      const h = document.createElement('h3');
      h.textContent = `${title} (${got.length}/${ids.length})`;
      g.appendChild(h);
      got.forEach(id => g.appendChild(this.entry(id)));
      if (got.length < ids.length) g.appendChild(div('locked', T('ui.toFind', ids.length - got.length)));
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
