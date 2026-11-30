# ASHFALL — Seven Nights on Cinder Isle

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/edanteuu/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/edanteuu/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete, original survival game that runs offline in a desktop browser
from static files. No network, no downloads, no build step.

**7 nights · day/night cycle · gather + build · ash-wolves · hunger + health**

You wash up on Cinder Isle, a volcanic island with a smoking peak on the
horizon. By day you chop wood, mine stone and pick berries. By night the
ash-wolves come out of the dark — and they are hungry too. Build a campfire,
a shelter and spike walls, keep your belly full, and survive all seven
nights until the rescue boat sees your smoke.

## How to play

| Action | Controls |
| --- | --- |
| Move | WASD or arrow keys |
| Gather (hold) | E beside a tree, rock or berry bush |
| Attack | Space or mouse click |
| Eat a berry | Q (+26 hunger, +4 health) |
| Build menu | B, then 1 / 2 / 3 (or click a card) |
| Pause | P or Esc |
| Mute | M |
| Start / restart | Enter or click |

## Survival systems

- **Day and night** — 75 seconds of daylight, 55 of night. The clock in the
  top bar counts down to nightfall and to dawn. Wolves only hunt at night.
- **Health and hunger** — hunger drains all the time (faster at night). At
  zero hunger you starve. Wolf bites cost 9 health. Rest near your shelter
  to slowly heal.
- **Gathering** — trees give wood, rocks give stone, bushes give berries.
  Hold E and watch the ring fill.
- **Building** — campfire (2 wood + 1 stone) lights the dark and keeps wolves
  at bay; shelter (5 wood + 2 stone) heals you nearby; spike wall (3 wood)
  blocks wolves until they chew through it.
- **Wolves** — 2 on night one, up to 6 by night seven. They circle your
  campfire, chew your walls, and bite. Your axe does 34 damage; a wolf has
  60 health.
- **Win / lose** — survive night 7 and dawn breaks on day 8: you win. Fall
  to zero health and the isle claims you.

## Screenshots

The cover shows dusk on night 3 — the player by a burning campfire with a
shelter and spike walls built, wood/stone/berries in the inventory, and two
ash-wolves closing in. The other three show a bright midday gather, a night
wolf attack at the fire's edge, and the build menu over a daytime camp.

## Play it

Serve `game/` with any static server and open `index.html`, or run
`node serve.ts` and open http://localhost:8080. No build step, no network
requests — every sound is synthesized with WebAudio and every sprite is
drawn in code.

Entry for the [make.fun bounty](https://make.fun/bounty/best-survival-game-20261130-2200) — best survival game.
