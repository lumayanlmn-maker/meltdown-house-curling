# meltdown-house-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/lumayanlmn-maker/meltdown-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/lumayanlmn-maker/meltdown-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Meltdown House** is a complete 3D curling match in the browser: an
elevated arena view of the full sheet and house, granite stones with
handles and shadows, two sweepers with a glowing brush trail, and a CPU
skip that reads the house and calls draws, guards, freezes and take-outs.
Four ends, six stones each, standard scoring, hammer to the team that did
not score.

Twist: **the house melts every end.** The scoring island shrinks
1.83 → 1.35 → 0.85 → 0.45 m, and the ring it loses becomes open blue
meltwater with ripples, foam and warning buoys. A stone that stops in
that water **drowns** — it sinks where it lies, scores nothing, and can
no longer be played off. Crossing the water drags hard, so draws need
extra weight and sweeping to punch through; a take-out that shoves a
rival off the island lets the water finish it. The HUD tracks
`HOUSE MELTING %` and the island radius, so by the last end both skips
are fighting over a puddle-sized target ringed by wrecks.

Aim with the mouse, hold and release to set weight (the draw-weight
marker already accounts for the meltwater crossing), pick curl with
A/D — the stone bends more as it slows — then sweep with SPACE or by
scrubbing the mouse to stretch the run and straighten the line.
Procedural ice rumble, granite clacks, meltwater splashes and crowd
swells; no network, no build step, no library.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand in / build the dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125) · referral k1cszy72</sub>
