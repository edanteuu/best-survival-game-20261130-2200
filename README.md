# ASHFALL v2 — Seven Nights on Cinder Isle

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/edanteuu/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/edanteuu/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete, original survival game that runs offline in a desktop browser
from static files. No network, no downloads, no build step.

**7 nights · 7 resources · 10 crafts · 6 builds · 3 beasts · ash storms**

You wash up on Cinder Isle, a volcanic island with a smoking peak on the
horizon. By day you chop wood, mine stone and flint, pick berries, pull
fiber, hunt rabbits and drink at the pond. By night the beasts come out of
the dark — ash-wolves that circle your fire, ember boars that paw the
ground and charge, night bats that swoop from above. Craft a torch, a
spear, a bandage. Build a camp, raise the Signal Beacon, and light it on
night 7 — the rescue boat is watching for your fire. End night 7 without
the beacon lit and the ship sails past.

## How to play

| Action | Controls |
| --- | --- |
| Move | WASD or arrow keys |
| Gather / drink / light beacon (hold) | E beside a tree, rock, bush, tuft, the pond, or the beacon |
| Attack | Space or mouse click |
| Eat (meal > jam > berry > raw meat) | Q |
| Drink carried water | F |
| Heal (poultice > bandage) | R |
| Build menu | B, then 1–6 (or click a card) |
| Craft menu | C, then 1–0 (or click a card) |
| Pause | P or Esc |
| Mute | M |
| Start / restart | Enter or click |

## Survival systems

- **Four stats** — health, hunger, thirst and warmth. Hunger drains all the
  time (faster at night), thirst faster in ash storms, warmth drains in the
  cold and returns near firelight. Any empty stat starts eating health.
- **Day, night and weather** — 75 seconds of daylight, 55 of night. Each
  dawn brings clear skies, rain (the fire's safe ground shrinks, warmth
  drains) or an ash storm (darker, colder, beasts press closer to the fire).
- **Seven resources** — wood (trees), stone + flint (rocks), berries
  (bushes), fiber (grass tufts), meat (rabbits and boars), water (the pond,
  carried in a waterskin). Storage crates raise your carry caps.
- **Ten crafts** — torch, bandage, cooked meal, berry jam, stone axe, spear,
  waterskin, rope, herbal poultice, ember charm. Gathering leads to
  crafting, and crafting answers a danger.
- **Six builds** — campfire, torch post, shelter, spike wall, storage crate,
  and the Signal Beacon (8 wood + 4 stone + 1 rope). Light it before night 7
  ends or the rescue ship sails past.
- **Three beasts** — ash-wolves hunt in growing packs and circle your fire;
  ember boars telegraph then charge (sidestep!); night bats swoop from
  above and ignore spike walls. Red chevrons at the screen edge warn you
  before they arrive.
- **Win / lose** — survive night 7 with the beacon lit: rescued. Die, or
  end night 7 beaconless: the isle keeps you.

## Screenshots

The cover shows dusk on night 3 as an ash storm rises — the player with
spear and torch by a full camp (campfire, shelter, spike walls, torch post,
storage crate), four stat bars and a full seven-resource pack, a wolf and
an ember boar closing in, a night bat overhead. The others show a midday
fiber gather by the pond, deep-night combat against all three beasts, and
the ten-recipe craft menu.

## Play it

Serve `game/` with any static server and open `index.html`, or run
`node serve.ts` and open http://localhost:8080. No build step, no network
requests — every sound is synthesized with WebAudio and every sprite is
drawn in code.

Entry for the [make.fun bounty](https://make.fun/bounty/best-survival-game-20261130-2200) — best survival game.
