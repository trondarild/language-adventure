/* HUD, key bindings and menus. */
const Hud = {
  el: id => document.getElementById(id),
  pickedVoice: null,

  init() {
    const el = this.el;
    document.title = T('title');
    el('journalBtn').textContent = T('ui.journal');
    el('replay').textContent = T('ui.replay');
    el('reset').textContent = T('ui.reset');
    el('support').title = T('ui.supportTitle');
    el('voice').title = T('ui.voiceTitle');
    [['full', 'ui.supportFull'], ['reduced', 'ui.supportReduced'], ['minimal', 'ui.supportMinimal']]
      .forEach(([v, id]) => el('support').add(new Option(T(id), v)));
    el('support').value = Lang.support;

    el('journalBtn').onclick = e => { e.target.blur(); Journal.toggle(); };
    el('replay').onclick = e => { e.target.blur(); this.replay(); };
    el('reset').onclick = e => { e.target.blur(); if (confirm(T('ui.resetAsk'))) App.reset(); };
    el('support').onchange = e => { Lang.support = e.target.value; e.target.blur(); App.persist(); };
    el('voice').onchange = e => {
      this.pickedVoice = e.target.value;
      TTS.choose(this.pickedVoice);
      e.target.blur();
      App.persist();
      TTS.speak(PACK.names.hero);
    };
    TTS.loaded().then(() => this.listVoices());
    window.speechSynthesis?.addEventListener('voiceschanged', () => this.listVoices());

    window.addEventListener('keydown', e => this.keydown(e));
    window.addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    window.addEventListener('blur', () => keys.clear());
    window.addEventListener('resize', this.fit);
    window.addEventListener('pagehide', () => App.world()?.ready && App.world().persist());
    this.fit();
  },

  listVoices() {
    const select = this.el('voice'), list = TTS.voices();
    select.innerHTML = '';
    list.forEach(v => select.add(new Option(v.name, v.name)));
    if (!list.length) select.add(new Option(T('ui.noVoice'), ''));
    if (list.some(v => v.name === this.pickedVoice)) select.value = this.pickedVoice;
  },

  replay() {
    const line = Quest.replayLine();
    if (line && !Lang.busy) Lang.say(line);
  },

  keydown(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k.startsWith('Arrow')) e.preventDefault();
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'j') return Journal.toggle();
    if (k === 'r') return this.replay();
    if (k === 'Enter' && Lang.busy) { e.preventDefault(); document.querySelector('#panel .next')?.click(); return; }
    if (k === 'e' || k === ' ') { e.preventDefault(); App.world().interact(); return; }
    keys.add(k);
  },

  /* called every frame; only touches the page when something changed */
  update() {
    const set = (id, text) => { const e = this.el(id); if (e.textContent !== text) e.textContent = text; };
    set('goal', T(Quest.goal() || ''));
    const items = Object.entries(Quest.state.items).map(([id, n]) => (PACK.items[id] || id) + (n > 1 ? ` ×${n}` : ''));
    set('bag', [T('ui.coins', Quest.state.coins), ...items].join(' · '));
    this.el('replay').hidden = !Quest.replayLine();
  },

  fit() {
    const k = Math.min(innerWidth / SCREEN.w, innerHeight / SCREEN.h);
    document.getElementById('stage').style.transform = `translate(-50%, -50%) scale(${k})`;
  },
};
