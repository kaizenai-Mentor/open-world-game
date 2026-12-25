# Saltmere Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/kaizenai-Mentor/open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/kaizenai-Mentor/open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world adventure for the make.fun best open world game bounty.
The five beacons of Saltmere Vale have gone dark and the mist is learning
everyone's names. Roam one continuous hand-painted vale — Emberwick
Village, the Whispering Pines, Frostmere Heights, the Amber Dunes, Lake
Lumen, Clovermeadow, Saltmere Shore and the Sunken Court — talk to the
people who live there, fight wolves, slimes, scorpions, frost imps and
court wraiths, gather the twelve fallen star shards, open weathered
chests, rest at shrines, and relight all five beacons before facing the
Hollow Warden beneath its crown of broken antlers.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts   # then http://localhost:8080
```

- **WASD / arrow keys** — roam the vale
- **Mouse** — aim · **click / SPACE** — sword swing
- **SHIFT** — sprint (stamina) · **E** — talk, rest, open; hold to light a beacon
- **Q** — drink a potion · **M** — full map · **P** — pause · **N** — sound
- Touch: left thumb is a joystick, tap right side to swing.

A full day passes in about 22 minutes: dawn, day, dusk and night change
the light, lamps and your lantern glow, and rain sometimes rolls in.
The HUD carries health, stamina and XP, a quest tracker, a compass that
pips the nearest unlit beacon, and a live minimap. Levelling, coins,
potions, region discoveries and shrine respawns round out the loop;
lighting every beacon and defeating the Warden wins the game, with a
results screen tallying the journey.

## Structure

- `game/src/world.js` — the vale itself: regions, village, beacons,
  shrines, people and their dialogue, shards, chests, roads, and the
  deterministic scenery generation
- `game/src/audio.js` — synthesised sound effects (no audio files)
- `game/src/main.js` — terrain painting, game state, combat, quests,
  day/night and weather, rendering, HUD, map and screens

No dependencies, no network requests; every tree, house, creature and
sound is drawn or synthesised in code. MIT licensed.
