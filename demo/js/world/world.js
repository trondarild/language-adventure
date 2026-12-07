/* The Phaser world: backdrops, characters, movement and interaction.
   Everything specific comes from the loaded content (see main.js). */
const SCREEN = { w: 960, h: 544 };
const SPEED = 330;            // source-art pixels per second
let S, OX;                    // source-art to screen: scale and horizontal crop
const gx = x => x * S - OX, gy = y => y * S;
const keys = new Set();

class World extends Phaser.Scene {
  constructor() { super('world'); this.ready = false; }

  preload() {
    const { game, scenes } = App.content;
    S = SCREEN.h / game.art.height;
    OX = Math.floor((Math.round(game.art.width * S) - SCREEN.w) / 2);
    const bgs = new Set(), sprites = new Set(Object.values(game.hero));
    Object.values(scenes).forEach(sc => {
      [sc.bg, ...sc.variants.map(v => v.bg)].forEach(b => bgs.add(b));
      sc.npcs.forEach(n => sprites.add(n.sprite));
    });
    bgs.forEach(k => this.load.image(k, `assets/${k}.jpg`));
    sprites.forEach(k => this.load.image(k, `assets/${k}.png`));
  }

  create() {
    const { game } = App.content;
    const at = App.resume;
    this.go(at?.scene || game.start.scene, at?.pos);
    this.ready = true;
  }

  go(name, at) {
    this.children.removeAll();
    this.map = App.content.scenes[name];
    this.mapName = name;
    this.bg = this.add.image(0, 0, Rules.backdrop(this.map, Quest.state)).setOrigin(0).setDepth(0);
    this.npcs = [];
    const [x, y] = at && this.walkable(...at) ? at : this.map.start;
    this.pos = { x, y };
    this.hero = this.add.image(0, 0, App.content.game.hero.front).setOrigin(0.5, 1);
    this.size(this.hero);
    this.walkTime = 0;
    this.refresh(false);
    this.place();
    if (this.ready) this.persist();
  }

  /* bring backdrop and characters in line with the quest state */
  refresh(flash = true) {
    const bg = Rules.backdrop(this.map, Quest.state);
    if (this.bg.texture.key !== bg) {
      if (flash) this.cameras.main.flash(900, 255, 240, 200);
      this.bg.setTexture(bg);
    }
    const wanted = this.map.npcs.filter(n => Rules.test(n.if, Quest.state));
    this.npcs.filter(n => !wanted.some(w => w.id === n.id)).forEach(n => n.image.destroy());
    this.npcs = wanted.map(w => this.npcs.find(n => n.id === w.id) || { ...w, image: this.addSprite(w) });
  }

  addSprite(n) {
    const image = this.add.image(gx(n.x), gy(n.y), n.sprite).setOrigin(0.5, 1).setDepth(gy(n.y));
    this.size(image);
    return image;
  }

  size(sprite) { sprite.setScale((this.map.size * S) / sprite.height); }
  walkable(x, y) { return Geo.free(this.map, x, y, this.map.npcs.filter(n => Rules.test(n.if, Quest.state))); }
  place(bob = 0) { this.hero.setPosition(gx(this.pos.x), gy(this.pos.y) - bob).setDepth(gy(this.pos.y)); }

  persist() {
    if (Quest.running) return;       // never save halfway through a quest step
    App.persist({ scene: this.mapName, pos: [Math.round(this.pos.x), Math.round(this.pos.y)] });
  }

  nearest() {
    return [
      ...this.npcs.map(n => ({ id: n.id, x: n.x, y: n.y, kind: 'npc', verb: 'verb.talk' })),
      ...this.map.spots.filter(s => Rules.test(s.if, Quest.state)).map(s => ({ ...s, kind: 'spot' })),
    ].map(t => ({ ...t, d: Math.hypot(t.x - this.pos.x, t.y - this.pos.y) }))
      .filter(t => t.d < Geo.REACH[t.kind])
      .sort((a, b) => a.d - b.d)[0];
  }

  async interact() {
    const t = this.nearest();
    if (!t || Lang.busy) return;
    keys.clear();
    await Quest.interact(t.id, this);
  }

  async leave(exit) {
    if (!Rules.test(exit.if, Quest.state)) {
      this.pos.x += exit.edge === 'right' ? -40 : 40;
      this.place();
      keys.clear();
      return Quest.sequence(exit.blocked, this);
    }
    this.go(exit.to, exit.at);
  }

  update(_, delta) {
    Hud.update();
    const prompt = document.getElementById('prompt');
    if (Lang.busy) { prompt.hidden = true; return; }

    const dx = (keys.has('ArrowRight') || keys.has('d')) - (keys.has('ArrowLeft') || keys.has('a'));
    const dy = (keys.has('ArrowDown') || keys.has('s')) - (keys.has('ArrowUp') || keys.has('w'));
    if (dx || dy) {
      const step = SPEED * Math.min(delta, 50) / 1000 / Math.hypot(dx, dy);
      if (this.walkable(this.pos.x + dx * step, this.pos.y)) this.pos.x += dx * step;
      if (this.walkable(this.pos.x, this.pos.y + dy * step)) this.pos.y += dy * step;
      const hero = App.content.game.hero;
      if (dx) this.hero.setTexture(hero.side).setFlipX(dx > 0);
      else this.hero.setTexture(dy < 0 ? hero.back : hero.front).setFlipX(false);
      this.size(this.hero);
      this.walkTime += delta;
      this.place(Math.abs(Math.sin(this.walkTime / 90)) * 4);
    } else this.place();

    const exit = this.map.exits.find(e => Geo.atEdge(e.edge, this.pos.x, App.content.game.art.width));
    if (exit) return this.leave(exit);

    const t = this.nearest();
    prompt.hidden = !t;
    if (t) prompt.textContent = `E — ${T(t.verb)}`;
  }
}
