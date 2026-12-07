#!/usr/bin/env node
/* Plays the game in headless Chrome from tests/<level>.json, in level order,
   in a throwaway browser profile. Output names steps and ids, never dialogue.
   Usage: node tools/playthrough.mjs [--shots DIR] */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const PORT = 8700 + Math.floor(Math.random() * 90), DEBUG = PORT + 600;
const profile = mkdtempSync(join(tmpdir(), 'playthrough-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', join(ROOT, 'demo')], { stdio: 'ignore' });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--mute-audio', '--window-size=960,640', 'about:blank'], { stdio: 'ignore' });

let failed = false;
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(250);
    try { page = (await (await fetch(`http://127.0.0.1:${DEBUG}/json`)).json()).find(t => t.type === 'page'); } catch {}
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0;
  const pending = {}, errors = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) pending[d.id](d);
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description);
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(`${d.params.entry.text} ${d.params.entry.url}`);
  };
  const send = (method, params = {}) => new Promise(r => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const run = async (fn, ...args) => {
    const r = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description.split('\n')[0]);
    return r.result.result.value;
  };
  const ready = async () => {
    for (let i = 0; i < 80; i++) {
      await sleep(150);
      try { if (await run(() => typeof App !== 'undefined' && !!App.world()?.ready)) return; } catch {}
    }
    throw new Error('game did not start');
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await ready();

  let marked = null;
  const steps = {
    mark: async () => { marked = await run(() => Quest.state.coins); },
    talk: target => run(async target => {
      const w = App.world();
      const t = [...w.npcs, ...w.map.spots].find(t => t.id === target);
      if (!t) throw new Error(`no "${target}" in scene ${w.mapName}`);
      const reach = (w.npcs.includes(t) ? Geo.REACH.npc : Geo.REACH.spot) - 5;
      for (let r = 20; r < reach; r += 5) for (let a = 0; a < 32; a++) {
        const x = t.x + r * Math.cos(a / 16 * Math.PI), y = t.y + r * Math.sin(a / 16 * Math.PI);
        if (!w.walkable(x, y)) continue;
        w.pos = { x, y };
        if (w.nearest()?.id === target) { w.interact(); return; }
      }
      throw new Error(`cannot stand next to "${target}"`);
    }, target),
    choose: index => run(i => {
      const b = document.querySelector(`#panel [data-choice="${i}"]`);
      if (!b) throw new Error('no choice ' + i + ' on screen');
      b.click();
    }, index),
    build: tiles => run(tiles => {
      for (const t of tiles) {
        const b = document.querySelector(`#panel .bank [data-tile="${t}"]`);
        if (!b) throw new Error('no tile ' + t + ' on screen');
        b.click();
      }
      document.querySelector('#panel .submit').click();
    }, tiles),
    continue: () => run(() => {
      const b = document.querySelector('#panel .next');
      if (!b) throw new Error('nothing to continue');
      b.click();
    }),
    /* answer whatever exchange is on screen, correctly, up to its closing line */
    solve: async () => {
      for (let i = 0; i < 12; i++) {
        const more = await run(() => {
          const panel = document.getElementById('panel'), ex = Lang.current;
          if (panel.hidden || panel.querySelector('.next, [data-suggest]')) return false;
          const click = sel => { const b = panel.querySelector(sel); if (!b) throw new Error('nothing matches ' + sel); b.click(); };
          if (ex.type === 'choice') click(`[data-choice="${ex.turns[Lang.turn].choices.findIndex(c => c.ok)}"]`);
          else if (ex.type === 'build') {
            ex.rules.find(r => r.ok).ex.forEach(t => click(`.bank [data-tile="${t}"]`));
            click('.submit');
          } else if (ex.max <= 10) click(`[data-num="${Lang.answer}"]`);
          else { String(Lang.answer).split('').forEach(d => click(`[data-digit="${d}"]`)); click('.ok'); }
          return true;
        });
        await sleep(150);
        if (!more) return;
      }
      throw new Error('exchange did not finish');
    },
    /* give one wrong answer */
    slip: () => run(() => {
      const panel = document.getElementById('panel'), ex = Lang.current;
      if (ex.type === 'choice') panel.querySelector(`[data-choice="${ex.turns[Lang.turn].choices.findIndex(c => !c.ok)}"]`).click();
      else if (ex.type === 'build') { panel.querySelector('.bank [data-tile]').click(); panel.querySelector('.submit').click(); }
      else if (ex.max <= 10) panel.querySelector(`[data-num="${Lang.answer % 10 + 1}"]`).click();
      else { panel.querySelector('[data-digit="1"]').click(); panel.querySelector('.ok').click(); }
    }),
    suggestion: async answer => run(answer => {
      const b = document.querySelector(`#panel [data-suggest="${answer}"]`);
      if (!b) throw new Error('no support suggestion on screen');
      b.click();
    }, answer),
    exit: edge => run(edge => { const w = App.world(); w.pos.x = edge === 'right' ? App.content.game.art.width - 5 : 5; }, edge),
    reload: async () => { await send('Page.reload'); await sleep(300); await ready(); },
    expect: want => run((want, marked) => {
      const got = { scene: App.world().mapName, ...Quest.state, journal: [...Journal.seen], needs: Object.keys(Journal.missed) };
      const bad = [];
      if (want.scene && want.scene !== got.scene) bad.push(`scene is ${got.scene}`);
      for (const f of want.flags || []) if (!got.flags[f]) bad.push(`flag ${f} not set`);
      const sorted = o => JSON.stringify(Object.entries(o).sort());
      if (want.items && sorted(want.items) !== sorted(got.items)) bad.push(`items are ${JSON.stringify(got.items)}`);
      if (want.support && want.support !== Lang.support) bad.push(`support is ${Lang.support}`);
      if (want.journalComplete) {
        const left = [...Journal.core()].filter(p => !Journal.seen.has(p));
        if (left.length) bad.push(`journal still lacks ${left.join()}`);
      }
      for (const c of want.absent || []) if (App.world().npcs.some(n => n.id === c)) bad.push(`${c} should not be here`);
      if (want.coinsAsMarked && got.coins !== marked) bad.push(`coins are ${got.coins}, were ${marked}`);
      if ('coins' in want && want.coins !== got.coins) bad.push(`coins are ${got.coins}`);
      for (const p of want.journal || []) if (!got.journal.includes(p)) bad.push(`journal lacks ${p}`);
      for (const p of want.needs || []) if (!got.needs.includes(p)) bad.push(`needs lack ${p}`);
      if (Lang.busy) bad.push('still busy');
      if (bad.length) throw new Error(bad.join('; '));
    }, want, marked),
    shot: async name => {
      if (shots) writeFileSync(join(shots, `${name}.png`), Buffer.from((await send('Page.captureScreenshot')).result.data, 'base64'));
    },
  };

  const game = JSON.parse(readFileSync(join(ROOT, 'demo/content/game.json'), 'utf8'));
  for (const level of game.levels) {
    const script = JSON.parse(readFileSync(join(ROOT, 'tests', `${level}.json`), 'utf8'));
    for (const [n, step] of script.entries()) {
      const [kind, arg] = Object.entries(step)[0];
      try {
        /* decline support suggestions unless the script is about to answer one */
        if (kind !== 'suggestion') await run(() => document.querySelector('#panel [data-suggest="no"]')?.click());
        await steps[kind](arg); await sleep(kind === 'talk' || kind === 'exit' ? 250 : 120); }
      catch (e) { throw new Error(`${level} step ${n} (${kind}): ${e.message}`); }
    }
    console.log(`${level}: ${script.length} steps passed`);
  }
  if (errors.length) throw new Error('browser errors:\n' + errors.join('\n'));
  console.log('ok: no browser errors');
} catch (e) {
  failed = true;
  console.log('FAILED:', e.message);
} finally {
  chrome.kill();
  server.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
}
