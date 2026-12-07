# Game mechanics plan (draft)

Status: draft for discussion. Scope is the first playable demo; later extensions are listed at the end.

## Principles

1. Language is the verb. The player's main action in the world is saying or understanding something. Movement, inventory and map exploration exist to put the player in front of the next situation that needs language.
2. Game systems stay thin. A mechanic is kept only if it creates a reason to use language or reduces friction in doing so. Combat, crafting trees, stats and loot have no place in the first version.
3. Failure is a story outcome. A wrong sentence produces a different result in the world (the wrong item, a confused character, a detour), and the player can try again without a game-over state.
4. Support fades. Hints, translations and word banks are generous at the start and withdrawn as the player's competence grows.
5. Content is data. Vocabulary, dialogues, quests and character lines live in language-neutral data files. The engine knows nothing about French.

## The core loop

1. Explore a screen of the map and find a character, a sign or an object that poses a need ("I want bread", "where is the station", "what is he doing?").
2. Enter an exchange with a non-player character (NPC).
3. Play the exchange through one of three interaction types (below).
4. The outcome changes world state: an item, an opened path, a quest step, a new character line.
5. Newly met words are added to the player's journal and scheduled for review through use in later exchanges.

## Interaction types

### 1. Sentence building (core)

The player assembles a sentence from tiles to reach a goal, for example ordering at a café or asking the way.

- Tiles are words or short chunks (`je voudrais`, `un café`, `s'il vous plaît`). Early on, chunks are whole phrases; later, chunks shrink to single words and the player must inflect or choose forms (articles, verb endings).
- A tile bank shows the needed tiles plus distractors. The number of distractors and the size of chunks are the difficulty controls.
- The NPC responds to what was built, so a grammatical but different sentence leads to a different outcome (ordering tea instead of coffee). An ungrammatical sentence gets a clarification request from the NPC ("Pardon ?"), which costs nothing but a retry.
- Later versions replace the bank with free typing and then speech.

### 2. Dialogue choices

The player replies to an NPC by choosing among a few full sentences.

- Used for social situations: greetings, introductions, accepting or declining an invitation, talking about the past and the future.
- Choices differ in meaning or register, so understanding the NPC's line is required to pick well.
- The NPC's line is shown in French; a translation is available on request. Using the translation is logged, and it affects the support level (see Support and difficulty).

### 3. Listening and instruction puzzles

An NPC gives instructions or information by audio (with text hidden or shown according to support level), and the player acts on them in the map.

- Directions: "tournez à gauche, puis allez tout droit jusqu'à la boulangerie." The player walks the route; a wrong turn is visible in the world.
- Present tense narration: a character describes what a third person is doing, and the player points to or selects the matching figure in the scene.
- Instructions can be repeated at no cost.

## Situations mapped to the README's time frames

| Frame | Typical situation | Main interaction |
|---|---|---|
| Procuring | Buying food, asking for an item, quantities and prices | Sentence building |
| Present | Describing what people are doing, who is where | Listening puzzle |
| Past | Where an NPC came from, what they did yesterday | Dialogue choices, then a short "retell" in sentence building |
| Future | Plans, invitations, destinations | Dialogue choices, sentence building |

Past and future tenses appear at the language level where they are introduced, not before. The first demo covers procuring and the present.

## World and structure

- Top-down tile map, 90s style: one small town as the demo area, with a few interior spaces (café, bakery, market stall, station).
- Movement is free and carries no language load. Interaction is by walking up to an NPC or object and pressing one key.
- The world is divided into zones, each tied to a language level. Zones open as the player completes quests, so progress in the story tracks progress in language.
- Quests are small chains of exchanges (fetch an item, deliver a message, find a place), each with a clear spoken or written request.

## Language model

- Content units: a *phrase* (a sentence with grammar tags and an audio file), a *word*, and a *situation* (a set of phrases an exchange may use).
- Each unit carries a level tag and the grammar features it exercises. The quest and exchange scripts reference units by id, never by literal text, which is what makes the target language swappable.
- The journal lists words and phrases the player has met, with translation and audio. Items the player gets wrong are re-queued into later exchanges as needs ("you forgot to buy the cheese") rather than as flashcards.

## Support and difficulty

- Support levels: full (translations, tile hints, text with audio), reduced (translation on request, no tile hints), minimal (audio only, no translations).
- Starting level is chosen by the player. The game proposes a change after a run of successful or struggling exchanges and the player decides.
- Difficulty comes from content: chunk size, distractors, speech rate, whether text accompanies audio.

## Exchanges need a reason

An exchange should move information or goods between people. Echoing back what a character has just said feels like a drill. The preferred pattern is a relay: hear a request or fact from one person, use it with another, and report back from memory.

## Keeping mechanics from overshadowing language

Checks to apply when adding any feature:

- Does it make the player produce or interpret more French, or does it ask for attention elsewhere?
- Can the player ignore it without losing progress? If not, it needs to be a language activity.
- Would the player spend more time on it than on the exchange it serves? If so, remove or simplify it.

## Audio

- First demo: pre-generated audio per phrase (browser speech synthesis as fallback), as in the French course's tiered TTS design.
- Speech input is out of scope for the first demo.

## Later extension: live LLM characters

A later stage could replace scripted NPC lines with live conversation using a speech-capable model such as Gemini Live, so the player talks to characters and hears spoken answers. Design points to keep open now:

- The exchange interface should separate what an NPC says (a line from the script or a model) from what the world does in response (an outcome). Scripted exchanges and model-driven exchanges then share the same quest hooks.
- A model-driven NPC needs a bounded brief: the situation, the allowed vocabulary and level, and a list of outcomes it may trigger. The outcomes stay in the game's control, and the model decides which applies.
- Scripted exchanges remain the fallback when offline or when cost matters, and they keep the game testable.
- Open questions for that stage: latency, cost per session, how to grade spoken output, and keeping a model within a learner's level.

## Open questions

Decided:

1. Sentence building uses a single tile-bank screen (an overlay on the world) for the first version. Inline building can be tried later.
3. One fixed protagonist to start. Customisation is deferred.

Open:

2. How much of the journal is player-facing versus internal scheduling? Needs mockups to decide.
4. Engine: Phaser is the first choice for the world layer (decided to try it). Language engine stays plain JS/HTML with no Phaser imports.

## Proposed demo scope

One town screen cluster, three NPCs, one quest chain with one example of each interaction type:

- A café order (sentence building, partitive and quantity).
- A greeting and introduction (dialogue choices).
- Directions to the station (listening puzzle).
