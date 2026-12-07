/* Browser speech synthesis, restricted to voices of the pack's language.
   Nothing is ever spoken with another language's voice: if the voice list is
   still loading we wait for it, and if it has no match we stay silent. */
const TTS = (() => {
  const synth = window.speechSynthesis;
  const norm = s => s.toLowerCase().replace('_', '-');
  let chosen = null;       // voice name picked by the player
  let latest = 0;          // only the most recent request is spoken

  /* matching voices, best first: pack's preferred names, then exact locale */
  function voices() {
    if (!synth) return [];
    const want = norm(PACK.lang), pref = PACK.voices || [], avoid = PACK.avoidVoices || [];
    const rank = v => {
      const p = pref.findIndex(n => v.name.startsWith(n));
      if (avoid.some(n => v.name.startsWith(n))) return 1000;
      return (norm(v.lang) === want ? 0 : 100) + (p < 0 ? pref.length : p);
    };
    return synth.getVoices()
      .filter(v => norm(v.lang).split('-')[0] === want.split('-')[0])
      .sort((a, b) => rank(a) - rank(b));
  }

  /* the voice list loads asynchronously in most browsers */
  function loaded() {
    return new Promise(done => {
      const start = Date.now();
      (function poll() {
        if (voices().length || Date.now() - start > 2500) done(voices());
        else setTimeout(poll, 100);
      })();
    });
  }

  async function speak(text) {
    if (!synth) return;
    const mine = ++latest;
    if (synth.speaking || synth.pending) synth.cancel();
    const list = await loaded();
    // a short pause after cancel() stops browsers dropping the chosen voice
    await new Promise(r => setTimeout(r, 60));
    if (mine !== latest || !list.length) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = list.find(v => v.name === chosen) || list[0];
    u.lang = u.voice.lang;
    u.rate = 0.85;
    synth.speak(u);
  }

  if (synth) synth.getVoices();   // start loading early

  return {
    speak,
    voices,
    loaded,
    choose(name) { chosen = name; },
    hasVoice: () => voices().length > 0,
  };
})();
