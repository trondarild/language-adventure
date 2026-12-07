# Build plan: from demo to full game (draft)

Story, setting and levels are in `game-plan.md`; mechanics are in `mechanics.md`. This document says what to build, in what order, and when each step is done.

## Where the demo stood before Phase 1

It covers parts of Levels 0 and 1: five scenes, two characters besides the protagonist, three interaction types, a journal and three support levels.

It will not scale as written:

- Quest logic is hand-coded in `quest.js`, with one branch per character and object.
- All French is in one file.
- Some English text sits in engine code.
- Progress is lost on reload.
- Collision shapes are typed in by hand.
- Dialogue and sentence rules are checked only by playing.

## Order of work

Foundations come first, because each level written before them would have to be rewritten. After that, one level at a time, each play-tested before the next.

### Phase 1: foundations

1. **Data-driven quests.** Quests become data: conditions, exchange to run, effects (set flag, give item, change backdrop, open exit). `quest.js` becomes a small interpreter.
2. **Content layout.** One folder per level, split in two: neutral files (scenes, quests, ids) and the language pack (text, glosses, rules). All English moves into the pack.
3. **Save and load.** Flags, inventory, journal and position in `localStorage`, with a reset button and a version number so saves survive later changes.
4. **Inventory and money.** The minimum needed for buying: a short list of items and a coin count.
5. **Content checker.** A script that fails on missing ids, unreachable characters or objects, quests that cannot be completed, and sentence rules that no combination of tiles can satisfy.
6. **Automated playthrough.** A scripted headless run per level, so a later change cannot silently break an earlier level.
7. **Scene editor.** A small page for drawing walk areas and placing characters on a backdrop.
8. **Housekeeping.** A git repository with `gemini.txt` excluded, and a local copy of Phaser so the game runs offline.

Done when the present demo runs entirely from data, passes the checker and survives a reload.

Status: built. All three conditions are met in automated tests; the user's play test is outstanding. A second language pack has not been tried, so language neutrality is untested.

### Phase 2: complete Levels 0 and 1

- Level 0: asking names, numbers to ten.
- Level 1: bakery and café, quantities, prices, numbers to 100, paying.
- Add chunk shrinking: later tile banks ask for articles and verb forms.
- Add recurrence: items in the journal's "needs" are fed back into later requests.
- Add the support-level suggestion after a run of successes or failures.

Status: the mechanics listed above are built and pass automated tests. Content is thin: an estimated 20 to 30 minutes including repeatable practice, short of the target. Play test: the language feels integrated, difficulty and French are fine, and the game is quick to play through. The mechanics stand; length is the shortfall.

Second pass: both levels lengthened with relay errands (remember what one person wants or says, act on it elsewhere, report back). The echo-style bakery practice was removed after the user found it tacked on. The new material is untested by play.

Done when a play session of about an hour holds together. This is the point to judge the central question, whether the language carries the game, and to change the mechanics if it does not. Writing the later levels waits for that judgement.

### Phases 3 to 6: one level each

| Phase | Level | New scenes (approx.) | New mechanics |
|---|---|---|---|
| 3 | 2 Harbour and market | harbour, market, one interior | Following directions across several scenes; clock times; watching characters and saying what they are doing |
| 4 | 3 Hillside homes | hillside, two homes, one more inn room | Memories told over several visits; putting events in order; past tense tile banks with auxiliaries |
| 5 | 4 Railway and larger town | station revisit, train, town street, one interior | Timetables; invitations; a planner the player fills in |
| 6 | 5 Festival day | inn in festival dress, square at festival | A long service sequence that draws on all earlier language; ending and free play |

Each level phase follows the same steps:

1. List the language targets, with the French course as reference.
2. Write the quest chains as data, with placeholder art.
3. Write the French and have it checked.
4. Play it, then generate art once the layout is settled.
5. Run the checker and playthrough.

### Later

- Pre-generated audio with distinct voices per character.
- Typed answers, then speech input.
- Live LLM characters (see `mechanics.md`).
- A second language pack, which is the real test of the modular design. A small trial pack for Level 0 during Phase 2 would expose problems early and cheaply.

## Art

The demo used seven image generations. The remaining game needs roughly 15 to 20 backdrops and variants and 8 to 10 characters, so about 40 to 60 generations allowing for retries. Spending after those seven was $0.24 (reported by the user), about $0.034 each. The rest should cost $1.40 to $2.00, for a total under $2.50 of the $5 budget.

Open points on art:

- Walk cycles: characters now bob. Generating consistent animation frames is untested and may fail.
- Consistency: later images should use earlier ones as references. Characters seen from new angles are the main risk.
- The café has night windows and a French flag. Regenerate it for a neutral daytime version.

## Language quality

The French is written by Claude and unchecked. The user double-checks it when necessary; no level waits on a formal review. Claude flags constructions it is unsure of, without giving away the story. A plain-table export of a level's French is for use after that level has been played.

## Decisions

1. The user plays the game as a learner, so the spoiler rule in `CLAUDE.md` applies.
2. The game is for personal use. The user double-checks the French when necessary.
3. The first full version aims at 3 to 4 hours.
4. The browser voice is good enough for now. Pre-generated audio stays under "Later".
5. The game stays local.
