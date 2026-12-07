/* Start-up: load content, restore the save, start the world. */
let PACK;

const App = {
  content: null,
  game: null,
  resume: null,
  place: null,

  async start() {
    this.content = await Content.load(async path => {
      const r = await fetch('content/' + path, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`${r.status} loading content/${path}`);
      return r.json();
    });
    const { game, pack, quests } = this.content;
    PACK = pack;
    Quest.data = quests;
    Quest.state = Rules.newState(game);

    const { data, dropped } = Save.read(game.saveVersion);
    if (data && this.content.scenes[data.place?.scene]) {
      Object.assign(Quest.state, data.state);
      Journal.load(data.journal);
      if (Rules.test(game.complete, Quest.state)) Journal.meet([...Journal.core()]);
      Lang.support = data.support || 'full';
      Hud.pickedVoice = data.voice || null;
      TTS.choose(Hud.pickedVoice);
      this.resume = this.place = data.place;
    }
    Hud.init();
    if (dropped) alert(T('ui.saveDropped'));

    this.game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: SCREEN.w, height: SCREEN.h,
      backgroundColor: '#14110e', antialias: true, scene: World,
    });
  },

  world() { return this.game?.scene.getScene('world'); },

  persist(place) {
    if (place) this.place = place;
    if (!this.place || this.resetting || Quest.running) return;
    Save.write({
      version: this.content.game.saveVersion, state: Quest.state, journal: Journal.save(),
      support: Lang.support, voice: Hud.pickedVoice, place: this.place,
    });
  },

  reset() { this.resetting = true; Save.clear(); location.reload(); },
};

App.start().catch(e => {
  console.error(e);
  document.body.textContent = 'Could not start: ' + e.message;
  document.body.style.color = '#fff';
});
