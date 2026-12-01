# ASHFALL v3 — Seven Nights on Cinder Isle

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/edanteuu/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/edanteuu/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete, original survival game that runs offline in a desktop browser
from static files. No network, no downloads, no build step.

**7 nights · 14 resources · 20 crafts · 12 builds · 6 beasts + boss · 5 weathers · 4 zones**

You wash up on Cinder Isle, a volcanic island with a smoking peak over
Ashen Ridge. By day you work four zones — Emberwood Glade for wood, berries,
herbs and nests; Mirror Pond for drinking water and fish; Ashen Ridge for
stone, flint and rare crystals; Cinder Shore for clay and shore fish. Each
day brings a quest card with three objectives and a reward. At dusk you
choose how to spend the last light: bank the fire, set snares, or rest
early and risk a bigger pack. By night six beasts hunt — ash-wolves,
ember boars, night bats, warmth-drinking mire wisps, food-stealing thorn
lynxes and fire-shy cinder hounds — and on nights 5–7 the Cinder Stalker
stalks your firelight. Watch its telegraph, hit it mid-lunge-windup to land
a counter crit, and light the Signal Beacon on night 7: the rescue boat is
watching for your fire.

## How to play

| Action | Controls |
| --- | --- |
| Move | WASD or arrow keys |
| Sprint (spends stamina) | Shift + move |
| Gather / drink / fish / harvest / burn charcoal / light beacon (hold) | E beside a node, the pond, the shore, a farm, the kiln, or the beacon |
| Melee attack | Space (or click without a bow) |
| Shoot bow | G, or click to aim (needs bow + arrows) |
| Place snare trap | T |
| Eat (meal > stew > jerky > jam > tea > berry > egg > fish > meat) | Q |
| Drink carried water | F |
| Heal (poultice > bandage) | R |
| Dusk choice | 1–3 or click a card |
| Build menu | B, then 1–0 / Shift+1–2 (or click a card) |
| Craft menu | C, then 1–0 / Shift+1–0 (or click a card) |
| Pause | P or Esc |
| Mute | M |
| Start / restart | Enter or click |

## Survival systems

- **Five stats** — health, hunger, thirst, warmth and stamina. The air
  temperature in °C (driven by the clock and weather) sets how hard the
  cold bites; stamina is spent sprinting and fighting. Any empty need
  starts eating health.
- **Clock, zones and minimap** — a 06:00–19:00 day clock with nightfall and
  dawn countdowns, four named zones with entry banners, and a minimap with
  zone tints, fire, pond, beast and boss markers. Build a watchtower and
  the map sees every beast; threat arrows gain distance labels.
- **Fourteen resources** — wood, stone, berry, fiber, flint, meat, water,
  clay, charcoal (kiln-burned), hide (boars, wolves, rabbits), egg (nests),
  herb (patches), crystal (ridge), fish (rod at pond or shore).
- **Twenty crafts in two tiers** — torch, bandage, cooked meal, berry jam,
  stone axe, spear, waterskin, rope, herbal poultice, ember charm, fishing
  rod, snare trap, bow, arrows, clay pot, hide armor, fish stew, herb tea,
  lantern and jerky. Tier-2 crafts need a workbench, kiln or drying rack;
  the menu shows the lock reason. Every craft answers a danger.
- **Twelve builds** — campfire, torch post, shelter, spike wall, palisade,
  storage crate, workbench, drying rack, kiln, farm plot, watchtower and
  the Signal Beacon (8 wood + 4 stone + 1 rope). Light it before night 7
  ends or the rescue ship sails past.
- **Daily quests + dusk choice** — three checkbox objectives a day with a
  heal, food or score reward, chaining from First Fire to Light the Way
  Home. At dusk: bank the fire (−2 wood, +50% fire radius), set snares
  (−2 fiber, two traps), or rest early (+20 health, +1 wolf pack).
- **Six beasts + boss** — ash-wolves circle the fire; ember boars telegraph
  then charge (hide armor halves it); night bats swoop over walls; mire
  wisps drink your warmth and flee lantern light; thorn lynxes steal food
  and fear firelight; cinder hounds never enter firelight. The Cinder
  Stalker (nights 5–7) stalks, telegraphs a lunge you can counter for
  triple damage, raids walls, and retreats at dawn. Its next move is always
  named on the boss panel.
- **Five weathers** — clear, rain, ash storm, mist (short sight, bold
  lynxes) and ember rain (warm air, bold beasts). Weather changes the
  fire's safe ground, thirst, temperature and beast nerve.
- **Score** — beasts driven off, crafts made, builds raised, quests done
  and nights survived all feed one score counter.
- **Win / lose** — survive night 7 with the beacon lit: rescued. Die, or
  end night 7 beaconless: the isle keeps you.

## Screenshots

The cover shows dusk on day 5 in ember rain — the full camp (fire, shelter,
palisade, workbench, kiln, drying rack, farm plots, watchtower, beacon
frame), the Cinder Stalker telegraphing its lunge mid-frame, wolves, hounds,
a wisp and a bat closing in, five stat bars, the Day 5 quest card, the
minimap and the boss next-move panel. The others show the dusk choice cards
over a fishing camp, a deep-night counter crit on the Stalker as wisps flee
the lantern, and the twenty-recipe craft menu with its workbench locks.

## Play it

Serve `game/` with any static server and open `index.html`, or run
`node serve.ts` and open http://localhost:8080. No build step, no network
requests — every sound is synthesized with WebAudio and every sprite is
drawn in code.

Entry for the [make.fun bounty](https://make.fun/bounty/best-survival-game-20261130-2200) — best survival game.
