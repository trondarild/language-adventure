# Game plan (draft)

Covers story, setting, level structure and presentation. Mechanics are in `mechanics.md`. The story is original to this game and does not draw on the French course's story.

## Premise

The player arrives in a small coastal town to take over an inn left by a grandparent they barely knew. The inn is run down, the town expects it to host the end-of-season festival in a few weeks, and the player does not speak the local language.

This premise gives a reason for every kind of everyday exchange in the README:

- Procuring: the inn needs food, supplies and repairs, and everything has to be bought or asked for.
- Past: the town remembers the grandparent, and each villager has a different story about them. Learning who the grandparent was means understanding what people did and where they came from.
- Present: the player watches the town at work and describes or follows what is happening.
- Future: the festival forces plans, invitations, schedules and trips.

The player's goal is concrete and visible: restore the inn, room by room, and run the festival dinner. Language progress and story progress are the same thing, since every restored room is a completed quest chain.

## Setting

A fictional town on a bay, with a harbour, a market square, a hillside of houses and farms, and a railway halt that connects to a larger town up the line. It is small enough to cross on foot in a few minutes, and each district hosts a different set of everyday situations.

The town is language-neutral in layout and story. The target language enters through a content pack: signage, names, dialogue, audio, and the regional food and customs. For French the pack gives a boulangerie, a café-tabac and a marché; another pack would give different shops and dishes on the same map. Only the inn, the districts and the quest structure are fixed.

Tone: warm, a little comic, low stakes. The mystery is who the grandparent was, and nobody is in danger.

## Characters

Roles are fixed, names and speech come from the language pack.

| Role | Function |
|---|---|
| Protagonist | Fixed, speaks through tiles. A young adult who has not met the language before. |
| Grandparent | Absent. Known through letters, objects and what villagers say. |
| Innkeeper's helper (the neighbour's teenager) | Guide and first friend. Speaks slowly and rephrases on request. Works as the in-world hint system. |
| Café owner | First transaction partner. Teaches ordering. |
| Baker and market sellers | Quantities, prices, preferences. |
| Harbourmaster or ferryman | Directions, weather, daily routine. |
| Elderly neighbours | Source of the past: memories of the grandparent. |
| Station master | Timetables, plans, invitations. |
| Festival organiser | Sets the deadline and the capstone tasks. |

## Story arc

1. **Arrival.** The player steps off the train with a key and a letter. Meeting the helper and the café owner. The inn is found and is in poor shape. The festival organiser announces that the inn is on the festival list, with a date.
2. **Repair and supply.** Stocking the kitchen and getting the first room usable. Learning the town's shops. The first objects of the grandparent's turn up.
3. **Who was the grandparent.** Neighbours tell what they did and where they came from. The player pieces the story together in a journal and reaches a second set of rooms.
4. **Looking ahead.** Invitations go out and plans are made with people in the town and the larger town up the line. Trips by train bring in schedules and meetings.
5. **Festival day.** The capstone: the player greets guests, serves a meal, takes orders, answers questions about the inn's history and announces what comes next. Success depends on everything practised earlier.

Each stage ends on a visible change to the inn and a new region of the map opening.

## Level structure

Levels follow the language progression, not the map. Each level has a main zone, a set of everyday situations and a target set of language features. The feature column is a language-neutral description; the pack decides the exact words.

| Level | Zone | Situations | Language targets | Gate and reward |
|---|---|---|---|---|
| 0 | Station and arrival | Greeting, introducing oneself, asking someone's name | Greetings, being and having, first-person statements, numbers to ten | Finding the inn. Opens the town square. |
| 1 | Town square | Ordering at the café, buying bread, asking prices | Request phrases, articles and quantities, numbers to 100, politeness | The kitchen works. Opens the harbour. |
| 2 | Harbour and market | Asking the way, hearing directions, naming places, weather and time | Imperatives, prepositions of place, time of day, present tense routines | Supplies delivered. First guest room usable. Opens the hillside. |
| 3 | Hillside homes | Listening to memories of the grandparent, telling where you come from | Past tense for completed events, origins and professions, descriptions | A letter's story completed. Second set of rooms. Opens the railway. |
| 4 | Railway halt and larger town | Timetables, invitations, accepting and declining, plans | Near future, wanting and being able to, dates and times | Guests invited. Festival date confirmed. |
| 5 | The inn on festival day | A full service: greet, seat, take orders, answer questions, give a short toast | All of the above, combined | Capstone. Story ends, post-game free mode. |

Levels can be extended by adding a zone and its quest chains, and by adding a second visit to existing zones with harder content (a revisit gives new characters, more complex requests and less support).

## Quest structure

Each level has about three to five quest chains. A chain has this shape:

1. **Need.** An NPC or the inn needs something (a request, an errand, a puzzle).
2. **Prepare.** The player gathers what the exchange requires (an item, a place to visit, a word heard elsewhere).
3. **Exchange.** One of the three interaction types from `mechanics.md`.
4. **Outcome.** A change in the world: an item, an opened door, a restored room, a new journal page.

At least one chain per level is optional, and at least one revisits language from an earlier level in a new setting. Revisiting is how earlier words return without flashcards.

## Presentation

Resolution is higher than the mockup's.

As built in the demo: art is generated with Nano Banana (`gemini-3.1-flash-lite-image`). Each scene is a single backdrop with hand-written collision, and characters are separate sprites. The screen is 960 × 544, scaled smoothly. This replaces the tile-based points in the original proposal below (32 px tiles, walk-cycle frames, pixel-art scaling).

Original proposal:

- Internal render size 960 × 544 (30 × 17 tiles at 32 px), scaled by whole-number factors to the browser window, with Phaser's pixel-art mode to keep edges crisp. This gives more detail per screen than a 16 px engine at 480 × 272, while keeping a 90s look.
- 32 px tiles, characters about 32 × 48 px, four-direction walk cycles of four frames, idle animations for NPCs.
- Interior scenes (café, inn, shops) get their own rooms with richer detail than the outdoors: furniture, objects, signs that carry language.
- Signs, labels and objects in the world carry text from the language pack, so the town itself is reading practice.
- The tile-bank overlay and journal stay in HTML above the canvas, drawn in matching pixel styling.
- Palette: a restrained fixed palette for coherence across sources.


## Demo slice

Taken from Levels 0 and 1, one day of play:

1. Arrive at the station, greet the helper (dialogue choices).
2. Walk to the café and order a coffee (sentence building, from the mockup).
3. Ask the way to the inn (listening puzzle).
4. Open the inn door: the first room is shown. The journal shows what was met.

It covers all three interaction types, one town square and one interior, and the first restored room.

## Open questions

1. Art sourcing: decided, generated with Nano Banana (see Presentation).
2. Player name and avatar look: fixed, or one of a few presets (a later question).
3. Length: decided, 3 to 4 hours across Levels 0 to 5 for the first full version.
4. Whether the story should be authored once and translated in each pack, or written fresh for each language to carry local colour.
5. Day and time structure: free exploration, or a clock that moves the festival closer. A clock adds tension that competes with language work, so it is not proposed for the first version.
