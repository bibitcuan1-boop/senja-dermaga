[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bibitcuan1-boop/senja-dermaga/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bibitcuan1-boop/senja-dermaga/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 🌅 Senja di Dermaga 🎣

A cozy-but-tense fishing game on a wooden pier at dusk. The sky melts from
gold to night, the lanterns flicker on, a lighthouse sweeps the bay — and
under the surface you can *see* the fish cruising the cross-section water,
each species with its own shape and colours. Cast into the shallows for
Kembung Senja, or gamble on the deep water where Tenggiri, Pari Kecil and
the mini reef shark patrol after dark. Every fight is a rhythm: hold to
reel, release before the tension needle hits red, or the line snaps and
the fish is gone.

Built for the make.fun **best-fishing-game** bounty. Plain static files,
no build step, no network, no image assets — every pixel is drawn in code
on a 1280×800 canvas.

## How to play

One verb runs the whole game: **hold**.

1. **Aim** — `←`/`→` (or `A`/`D`, or click the water) picks a zone:
   **DANGKAL** (shallow), **TENGAH** (middle), **DALAM** (deep). Each zone
   holds different species, and the hint line tells you what is biting as
   the evening deepens.
2. **Cast** — hold `SPACE` (or mouse) to charge the power bar, release to
   throw. Power fine-tunes where in the zone the bobber lands.
3. **Hook** — a curious fish swims up to your bobber. When the red **!**
   pops and the bobber dips, press `SPACE`/click fast. Too early scares
   it; too late and it leaves.
4. **Fight** — hold to reel the fish toward the pier. Reeling raises line
   tension; fish burst-run in telegraphed surges that spike it. Keep the
   needle in the green/yellow to drain the fish's stamina — let it sit in
   the red and the line **snaps**.
5. **Land it** — catch card with species, weight, rarity stars and coin
   value. The counter, log and daily-target bar update instantly.

A day runs 17:00–21:00; each cast advances the clock and the sky. Hit the
daily target (10 fish on day 1, +1 every day after) before nightfall, then
start the next evening with your coins and gear intact.

## Species

| Species | Zone | Rarity | Notes |
| --- | --- | --- | --- |
| Kembung Senja | Dangkal | ★ | Small schooling fish under the pier |
| Baronang | Dangkal | ★★ | Disc-shaped, speckled, loves seaweed |
| Layur Perak | Tengah | ★★ | A silver ribbon of a fish |
| Kakap Merah | Tengah | ★★★ | Reef snapper, heavy pull |
| Kerapu Karang | Tengah | ★★★★ | Big-mouthed grouper in the coral |
| Tenggiri | Dalam | ★★★ | Fast deep-water hunter |
| Pari Kecil | Dalam | ★★★★ | Glides over the sand, wings flapping |
| Hiu Karang Mini | Dalam | ★★★★★ | Rare night visitor, teeth and all |
| Ikan Emas Dermaga | Tengah | ★★★★★ | The golden legend of the pier |

## Gear (shop)

Press `Tab` for the shop, `1`–`6` to buy (or click the rows):

- **Bait** — Cacing Laut → Udang Segar (🪙60) → Cumi Berkilau (🪙180):
  rarer species bite more often, and bites come faster.
- **Rods** — Joran Bambu → Joran Karbon (🪙120) → Joran Senja (🪙320):
  more tension tolerance and faster reeling. The rod on screen changes
  colour with your tier.

Other keys: `H` help · `P` pause · `M` mute · `R` restart the day.
Add `?seed=n` to the URL for a reproducible evening.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or just open `game/index.html` in a browser — it works fully offline.

For the make.fun grader entry point:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` via the vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page shell and canvas
- `game/src/species.js` — species, gear, zones, seeded RNG
- `game/src/ocean.js` — dusk sky, pier, cross-section water, fish painter
- `game/src/panel.js` — counter, target, catch log / shop panel
- `game/src/main.js` — casting, the fight, day cycle, sound, shot staging
- `screenshots/` — fight (cover), catch card, shop, cast
- `main.ts` / `serve.ts` / `shots.json` — grader entry, local server, shot list

---

Made with [make.fun](https://make.fun/?ref=1kbmej5w) — bounties for builders.
