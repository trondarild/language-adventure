# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

Phases 1 and 2 of `build-plan.md` are built: Levels 0 and 1 are playable and play-tested: the user finds the language integrated and the difficulty and French fine, so the mechanics stand. Both levels have since been lengthened; the new material awaits a play test.

Design rule from the user: an exchange needs an in-world reason. Repeating back what a character has just said feels tacked on. Prefer relaying information between people (hear a request from one, act on it with another, report back).

## Commands

- Play: `python3 -m http.server 8000 --bind 127.0.0.1 --directory demo`, then open http://127.0.0.1:8000/. Serve `demo/` only: the project root holds `gemini.txt` (an API key, git-ignored), which must not be served, printed or committed.
- Check content: `node tools/check_content.js` (references, passable exchanges, reachability, completability). Run after any content change.
- Playthrough: `node tools/playthrough.mjs [--shots DIR]` plays `tests/<level>.json` for every level in headless Chrome. There is no way to run one level alone, because each level starts from the previous one's state.
- Scene editor: http://127.0.0.1:8000/editor.html
- Generate art (costs money, budget about $5 in total): `GEMINI_API_KEY=... python3 tools/gen_art.py art/raw/OUT.png 16:9 "prompt" [reference.png]`. The key is on the `api key:` line of `gemini.txt`.
- Rebuild game assets from raw art: `python3 tools/build_assets.py` (asset names are listed in the script; add new ones there).

There is no build step or linter. Phaser is vendored in `demo/vendor/`.

## Architecture

Content is data; the engine knows ids, never words.

- `demo/content/game.json`: level list, language, start state, completion condition, save version.
- `demo/content/<lang>.json`: shared pack (voices, character names, interface text).
- `demo/content/<level>/`: `scenes.json` (geometry in 1376 x 768 source-art pixels), `quests.json` (goals, replay line, interaction rules), `<lang>.json` (all text, tiles, sentence rules as regexes over tile ids). Ids are global across levels. A later level may add to an earlier scene, and its interaction rules take priority; goals are tried in level order, first match wins, so every goal needs a condition that stops matching.
- Exchange types (in the language pack): `choice`, `build` (every sentence rule needs an `ex` example of tile ids; accept every natural word order a speaker would use, and list the others in `also` so the checker holds them), `number` (hear a number from `numbers` in the shared pack; `charge` deducts it as a price, `store` remembers it in the save, `recall` asks the player to report it later, `refund` pays it back), `pool` (picks a member that practises a missed phrase). Lines for `number` contain `{n}`.
- Quest rules are `{if, do}`; the first rule whose condition holds runs. Conditions: `flag`, `not`, `all`, `any`, `has`, `coins`. Actions: `say`, `run` (with `then`/`else`), `go`, `set`, `give`, `take`, `pay`, `earn`, `journalMiss`, `journalResolve`. Backdrop changes are scene `variants` with a condition.
- `demo/js/engine/` is shared with the checker (content merge, rule semantics, walkability), so change behaviour there and not in a copy. `save.js` holds the save format: bump `saveVersion` and add a migration when saved state changes shape.
- `demo/js/lang/` is the language layer, plain DOM with no Phaser, entered through `Lang.say` and `Lang.run`. `demo/js/world/` holds the quest interpreter, the Phaser scene and the HUD.
- Scenes are generated backdrops, not tile maps, because the image model does not produce tile-aligned art.

## Project intent (from readme.md)

A 2D adventure game that blends classic adventure play with language learning. The related French course lives at `/Users/trond/Projects/language-learning/French-learning/french-course-beginner-2026` and is the reference for learning content.

Design constraints to respect:

- Game mechanics must not overshadow the language learning. This is the central design challenge.
- Everyday situations that require language drive the adventure: procuring things (including food), the past (where characters came from, what they did), the present (what is happening now), and the future (plans and destinations).
- The system is modular in two ways: the target language can be swapped, and quests and story can be extended to support progressively more advanced learners. Keep language content (vocabulary, dialogue, quests) separate from engine code so both kinds of extension need no engine changes.

## Spoiler rule

The user is both the developer and the learner who will play this game. Do not reveal story content they have not yet played: no plot events, character revelations, puzzle solutions or lines of dialogue from unplayed levels, whether in replies, summaries, commit messages, test output or screenshots shown to them. Safe to report: grammar and vocabulary topics, mechanics, scene and quest counts, test results by id. Keep story detail out of planning documents the user reads (`game-plan.md`, `build-plan.md`); it belongs in level content files. The premise and five-stage outline already in `game-plan.md` are known to the user.

## Decisions

- Personal, local use. The user double-checks French when necessary. First full version: 3 to 4 hours of play. Browser speech is sufficient for now.

- Progression: the game defines its own progression to suit a 2D adventure. It does not follow the unit order of the French course, which serves as a reference for grammar and vocabulary content.
- Platform and look: the game runs in the browser. Graphics are classic 90s top-down 2D in the style of the early Zelda games (tile maps, sprites, screen-by-screen or scrolling overworld).
- Engine: Phaser (script tag from CDN) for the world layer. The language layer (content data, exchanges, journal, tile bank) is plain JS and HTML with no Phaser imports, and the tile bank is an HTML overlay.
- Sentence building: single tile-bank screen first. One fixed protagonist at the start.
- Presentation: render at 960 x 544, scaled smoothly to the window. This is higher resolution than the mockup. `game-plan.md` holds story, setting and level structure; the story is original and separate from the French course's.
- Plan and mockups: `mechanics.md` holds the mechanics plan; `mockups/journal.html` holds journal mockups.

## Reference material

The French A1 course at `/Users/trond/Projects/language-learning/French-learning/french-course-beginner-2026` has the curriculum PDFs, audio and drills. Its `alternative-course/` folder is a finished static HTML+JS course (shared `tts.js`, `exercises.js`, `progress.js`), and its `claude-experience.md` lists TTS and exercise bugs worth reading before reusing that code. The course has a story spoiler rule in its own CLAUDE.md: the user is also the learner, so do not reveal plot details from that course.
