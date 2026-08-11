# The Block — guillotine auction value board

A live auction board for an **18-team guillotine league**: 1QB/2RB/2WR/2FLEX + 1 bench, $200 budget,
half PPR, leftover budget rolling into in-season FAAB. Log each sale as it happens and every remaining
player reprices instantly.

Open it, paste nothing, start drafting — current Sleeper projections are baked in.

## What problem it solves

Projected points don't tell you what to pay. Three things do, and the board computes all of them live.

**1. Replacement level.** The question isn't how many points a player scores, it's how many *more* than
whoever you'd otherwise start. The board fills all 126 league starting slots from the projections
(18 QB, 36 RB, 36 WR, then the best 36 left over into flex) and finds the best player at each position
who missed the cut. He's worth $0; everyone else is priced on the gap above him.

This matters more than usual here. With no dedicated TE slot, tight ends only compete as flex plays,
so they're priced against RBs and WRs on one shared line rather than a TE-only curve — which is why
the flex-eligible replacement levels converge to within a few points of each other.

**2. Points into dollars.** Sum everyone's points-above-replacement and hand out the league's
discretionary money in proportion. The base values sum exactly to the money available.

**3. Inflation.** After each sale, divide the money still in the room by the value still on the board.
Rivals underpaying strands money and pushes every remaining price up; overpaying pushes them down.
Positional drift rides on top: if RBs are clearing 20% over and WRs are going at par, prices shift
between positions and renormalize so the total still equals the money available.

The headline consequence: **Josh Allen projects for the most points of any player and isn't in the
top 20 by value.** Replacement QB is ~271 points, so his edge is ~90 where Jahmyr Gibbs' is ~180.

## Finding good values

The **value finder** ranks available players by *gap* — what a player is worth in this format minus
what the room pays at his Sleeper ADP. An ADP rank converts straight into a price, since the Nth pick
off the board costs the Nth-highest price.

Gap goes positive exactly where this league's structure disagrees with the 12-team leagues ADP is
drawn from. Measured on 2026 data:

| Position | Median gap |
| --- | --- |
| QB | +1.9 |
| WR | +1.5 |
| RB | −0.6 |
| **TE** | **−7.0** |

Tight end is the loudest signal and it's a *warning*: consensus prices tight ends into a starting TE
slot this league doesn't have, so a TE who looks like a steal elsewhere is usually a trap here.

Below roughly ADP 140 the price ladder has bottomed out at $1, so nearly any projectable player shows
a large gap. That's real cheap value in an 18-team league, but it means the finder mixes underpriced
starters with deep fliers — the Live price next to each entry tells you which you're looking at.

## Guillotine adjustments

- **You only have to beat one team.** With 18 alive a random week kills you 5.6% of the time; at four
  left it's 25%. Build for November, not September.
- **Never pay for the bench.** One bench slot, worth exactly the minimum. Once your seven starting
  slots are full the board caps every max bid at $1 and flags anything more as a pass — the pool
  refills with a full roster every time a team dies.
- **Rollover makes hoarding real,** but the pool is barren until the first elimination, so the reserve
  has to be small enough that you survive to use it. $25–40 is the honest band; it's a slider.
- **Expanding rosters get filled from free agency,** not from draft night — another argument for the
  reserve and against depth.

## Using it during the draft

Type the price, hit **Me** or **Rival**. `Enter` = rival, `Shift+Enter` = me. Undo is in the header.
State autosaves to the browser, so a refresh won't lose your draft.

**Targets** — star anyone on the board or pull them from the value finder. Each target can carry your
own ceiling, which overrides the computed max; a bid above it reads `OVER CEILING` regardless of what
the model thinks. Affordability still binds on top, so a ceiling can never talk you into money you
don't have. **Edit list** takes bulk paste, one per line as `Name` or `Name | 55`. Name matching is
fuzzy — `aj brown` finds A.J. Brown — and anything unmatched is reported rather than silently dropped.

Everything is settings-driven. Change teams, budget, lineup, spend rate or reserve and the whole board
reprices.

## Refreshing the data

```bash
node refresh-sleeper.js
```

Pulls current projections and ADP from Sleeper's public API and rewrites the data blob inside
`index.html`. **Run it the morning of your draft** — ADP moves hard in the final week. Then:

```bash
git commit -am "Refresh Sleeper data" && git push
```

Flags: `--season 2026` to pin a season, `--json-only` to write `sleeper-data.json` without touching
the HTML.

The page also has a **Refresh live** button, which works when the page can reach Sleeper directly.
Requires Node 18+ for the built-in `fetch`.

## Files

| File | |
| --- | --- |
| `index.html` | The whole tool — no build step, no dependencies, works offline |
| `refresh-sleeper.js` | Pulls Sleeper projections + ADP and bakes them in |
| `sleeper-data.json` | Latest snapshot, written alongside the HTML bake |

## A caveat

The board prices for **expected weekly points**, not variance. Guillotine has a wrinkle it doesn't
model: if you're the weakest team you actually *want* volatility, since you only need to avoid last
place. If you're buying as the short stack late, lean toward boom/bust over safe floors.
