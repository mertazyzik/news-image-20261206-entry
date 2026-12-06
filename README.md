# news-image-20261206-entry

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/mertazyzik/news-image-20261206-entry/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/mertazyzik/news-image-20261206-entry/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

Entry for the [make.fun bounty news-image-20261206](https://make.fun/bounty/news-image-20261206):
sum up Sunday 6 December 2026's world news in one image.

**Lead story:** a Houthi ballistic missile strikes the marine pier at
Farasan Port in the Red Sea; the Saudi-led coalition reports limited damage
and no casualties, vows a "decisive response", intercepts drones aimed at
Riyadh, and bombs Sanaa. Also in the picture: the Doha Forum deadlocks as
Iran says it can strike US bases; Fort Hood shooter Nidal Hasan is executed
by firing squad in Texas; a truck fire in a Fujian expressway tunnel kills
26 in China; gunmen kill 8 and seize hostages at the Reko Diq mine in
Pakistan; Trump names Mike Waltz press secretary; and the UK spy chief puts
Russian troops killed in Ukraine above 600,000.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

`main.ts` (Node 22, standard library only) draws the front page from scratch
— a 5x7 bitmap font, flat vector shapes, and a pure-TypeScript PNG encoder —
and writes a deterministic 1024×1024 `entry.png` to `$MAKEFUN_OUTPUT_DIR`
(or `/output`). No network, no randomness: two runs are byte-identical.

---

<sub>Entered on [make.fun](https://make.fun/bounty/news-image-20261206)</sub>
