/* Progress and preferences in localStorage. */
const Save = {
  KEY: 'language-adventure.save',
  /* version -> function turning that version's data into the next one */
  migrations: {},

  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) { console.warn('could not save', e); }
  },

  /* returns { data } or { data: null, dropped: true } if a save could not be used */
  read(version) {
    let raw = null;
    try { raw = localStorage.getItem(this.KEY); } catch (e) { return { data: null }; }
    if (!raw) return { data: null };
    try {
      let d = JSON.parse(raw);
      while (d.version < version && this.migrations[d.version]) d = this.migrations[d.version](d);
      if (d.version === version) return { data: d };
    } catch (e) { console.warn('unreadable save', e); }
    return { data: null, dropped: true };
  },

  clear() { try { localStorage.removeItem(this.KEY); } catch (e) { /* nothing to clear */ } },
};
