/* small DOM helpers shared by the language layer */
function div(cls, text) { const e = document.createElement('div'); e.className = cls; if (text) e.textContent = text; return e; }
function span(cls, text) { const e = document.createElement('span'); e.className = cls; e.textContent = text; return e; }
function button(text, fn, cls = '') { const e = document.createElement('button'); e.textContent = text; e.className = cls; e.onclick = () => { e.blur(); fn(); }; return e; }

/* interface text from the pack, with {n} placeholders */
function T(id, n) { return (PACK.ui[id] ?? id).replace('{n}', n); }
