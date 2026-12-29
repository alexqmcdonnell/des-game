# Gamemaster balance trial

These experiments load the rules 46 engine in isolation. They do not change the game bundle. Every variant uses the same 3★ base, two copies, open deck pick and free movement. Here, protection means that only Investor can target Gamemaster. An ordinary adjacent Security can still protect a vulnerable Gamemaster.

Run from the expansion checkout in Bash.

```bash
out=$(mktemp -d)
for v in liveTest one open vulnerable sides after noMultipliers none
do
  node qa/gm-balance.mjs "$v" 750 > "$out/$v.jsonl" || break
done
node qa/gm-summary.mjs "$out"/*.jsonl
```

| Variant | Bonus | Self-protected | Can enter from hand during Final Optimization |
|---|---|---|---|
| liveTest | +2 adjacent | Yes | Yes |
| one | +1 adjacent | Yes | Yes |
| open | +1 adjacent | Yes | No |
| vulnerable | +1 adjacent | No | No |
| sides | +1 left and right | Yes | No |
| after | +1 adjacent after doubling | Yes | No |
| noMultipliers | +1 adjacent, cannot pick Captain or Ref | Yes | No |
| none | No adjacency bonus | Yes | No |

The 750 deals include 150 each at 2–6 seats. The same seeds assign starting hands and bot play styles. The bots occasionally make random legal choices during play, placement and Final Optimization. A ban removes only final placements from hand, preserving position swaps. The bots do not specifically plan for that ban.

- **holderWin** measures the win share of the team holding the only Gamemaster on any final team. Splitting ties gives each game one win in total. This measure is affected by which teams choose to keep him. **equalShare** averages 1 divided by table size over these games.
- **dealWin** follows the player dealt Gamemaster in games with only one starting holder, even if they lose him.
- **response** counts deck picks followed by another player's normal play decision in round 3 or later with Gamemaster still present on the searcher's team. **allRivals** requires that opportunity for every other seat. An opportunity does not guarantee an attack card, legal target or successful counter. Repeated searches count separately.
- **changed** counts games where none of the pre-final leaders won. **finalHand** counts seats holding Gamemaster at their final decision. **entered** counts placements from hand at that point.
