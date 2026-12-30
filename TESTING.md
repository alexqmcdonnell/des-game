# Expansion testing

Rules 56 let Gamemaster reveal any remaining card and choose whether to play it with its power or keep it. Use the Doctor placement flow and normal entry checks. There is one Gamemaster and at most one active Captain per team. With 150 matched deals across 2–6 seats, rules 55 to 56 moved mean scores from 18.17 to 18.25, winners from 21.65 to 21.93 and rounds from 8.66 to 8.64. Bots played all 69 picks immediately. Watch how often humans decide to hold a pick.

Rules 55 replace the shared Riff Off draw with a free move for each participant in order, challenger first. Resolve powers before handing off. No added draw, turn advance or early Final Optimization. A full team may swap even with no hand. Bot chatter is public before secret choices and independent of them. Run `node --test qa/harmony.test.mjs qa/instant-pick.test.mjs` and `node qa/captain49.mjs`.

Rules 54 keep the three solo personalities. Normal play has seeded variation below a point when choosing a card. Placements, legal options and Final Optimization keep their precision. Bots weigh saving attacks, holding combo pieces through mowing and gifts, and the risk of Solo against having few cards.

Only a voluntary hit with another eligible rival creates a grudge. Require a loss of 6 team points or a loss of at least 3 when removing a 6-point scorer, triple stack or Lawn with +4. Only the latest hit matters for the next two turns. Revenge affects close targets, never attack selection. Bots can speak once each in reaction, at most twice per game total. Up to two warnings identify exposed threats without disclosing scores. The reaction text is reconstructed during replay and never consumes a draw.

Run `node --test qa/bot-plan.test.mjs qa/grudge.test.mjs qa/bot-talk.test.mjs` and `node qa/testing-expansion.mjs`. Check forced targets, reactions between AI seats, saved decisions and human-only games.

Rules 53 make Santa recipients consider that Investor can wait until round 3, steal through protection and threaten multiple opponents. Bots value both losing the attack and handing it to a rival. If all teams are full and only Final Optimization remains, compare scoring fits instead. Older saves retain their original choices. Run `node --test qa/bot-plan.test.mjs` and `node qa/testing-expansion.mjs`.

Rules 52 let bots plan around open slots and their own hand. A partial Floor Plan has value before either missing side scores. Bots also save Parking lanes, look for neighbors for Concert, Hiker, Ref, Captain and Security, and ignore illegal gifts when assessing attacks. Keep exact final moves and the previous policy for older saves. Check these with `node --test qa/bot-plan.test.mjs` and `node qa/bot-plan.mjs 500`.

Across 500 matched pairs with 2–6 seats and rotating styles, 36/123 Engineers entering a completely empty row took its middle under rules 51, compared with 250/250 under rules 52. Among final Engineers, completed Floor Plans rose from 141/417 to 198/430. Mean scores moved from 17.96 to 18.10, winning scores from 21.29 to 21.59, rounds from 8.74 to 8.88. The placement counts differ because the policy also changes which card the bot plays.

Rules 57 restore Perfect Spot. Parking has 1★, can enter any slot and gains +3★ in the top right. Existing games under rules 51–56 retain Pull Through.

Rules 51 give Parking 3★ and Pull Through. Entry requires a top slot with an empty space below. Repositioning is unrestricted. Games started under rules 50 retain Perfect Spot.

Rules 50 have one Gamemaster in a 100-card deck. Rules 49 saves still use both copies. Perfect Spot applies through rules 50.

Run `node qa/parking-balance.mjs 0 1000 1` for the offline Pull Through trial, or use 2 as the last argument for the previous deck. Each seed pairs the same deal and bot styles. Entry requires an open slot below, including forced transfers. Once on the team, Parking can move freely. The one-Gamemaster trial found 504 of 602 players first holding Parking on a normal turn in round 5 or later had no legal placement then.

Rules 49 give each ship one Captain. Only active slots count. You can hold spares, reposition your Captain or replace him one-for-one. DJ and Bartender cannot give a rival a second Captain. The same limit applies to Doctor, FastPass, optimization, Coach and Explore. Existing games retain their original rules.

Run `node qa/captain49.mjs` for targeted checks and `node qa/captain-balance.mjs 1000` for paired deals across 2–6 seats. In 1,000 pairs, games with duplicate Captains fell from 312 to 0. Mean player scores went from 17.94 to 17.82, winning scores from 21.57 to 21.37 and rounds from 8.53 to 8.59.

Rules 48 allow the second Gamemaster to be chosen if still in the deck. Reveal it and add it to hand as usual. It only searches when played later during normal play.

Rules 47 keep Gamemaster at 3★ with self-protection except against Investor. He helps complete a combo by publicly revealing the chosen card before adding it to hand. Rivals can anticipate the plan. No adjacent bonus, no choosing another Gamemaster, and no search during Final Optimization. Rules 46 retain the original +2★ for saved games.

This branch serves the unlisted https://desgame.ca/testing game. Anyone with the address or an invite link can play. Keep this branch separate from the production release.

Run `node qa/testing-expansion.mjs` to simulate and replay matches. With esbuild installed, run `node test-build.cjs` to create the testing Worker in dist/testing. Deploy only with the dedicated wrangler.testing.jsonc configuration. Keep the testing D1 database separate. The client reads shared original artwork, fonts and sounds from the main site and uses separate browser storage, game APIs and invite URLs.

## Rules 43 · Riff Off and Dining trial

This changes new testing deals only. Keep the rules 42 scoring and move path for older matches. Engineer now owns the exact 1–2–3 scoring row. Pitch Perfect is a blockable attack with private simultaneous choices. Both Solo locks both targets before applying removals. Each Dining ID encodes the meal size and face-value bonus separately, including zero-value meals. A Chef stack uses one slot while each Chef contributes 2. Lawn Care and Gamemaster are excluded.

Run `node qa/dining43.mjs`, `node qa/testing-expansion.mjs` and `node --test --test-name-pattern='Riff Off|Pickle accepts' online/server.test.mjs`. For matched simulations use `node qa/compare43.mjs 1500`. The intermediate control used the same 43 engine with the two Lawn Care exclusions and new meal encoding branch in Ct disabled.

In 1,500 games each at equal frequencies of two through six players, average scores / winning scores / rounds were 17.50 / 20.87 / 8.02 before, 17.70 / 21.17 / 8.33 with Riff Off and Floor Plan, and 17.82 / 21.31 / 8.47 with Dining as well. Bot choices use varied play styles with some random play, placement and closing decisions. Solo odds depend on style, team fullness and relative points. Check real players for repeated Solo choices and six-player game length.

## Rules 44 · Dining and Lawn Care

Eating Lawn Care disturbs its slot. Tuck only Lawn Care under Dining for 1★ and discard all cards previously under Lawn Care. Keep the two-slot cap, full-team restriction, Gamemaster lock and whole Chef stack. Rules 43 retains the old targeting list for deterministic replay. Run `node qa/dining44.mjs` and `node qa/dining43.mjs` for both versions.

## Rules 45 · Gamemaster and the shared Riff Off

New games exclude both copies of Gamemaster from Bend the Rules. The pick is private and goes to hand. With no legal pick, skip the search. The normal team lock includes all attacks, movement, meals and replacements. During Final Optimization the owner may swap or replace Gamemaster, with no powers. Coach Des uses those same legal moves. Rules 44 and earlier retain their move indices for replay.

Riff Off publishes the two seats before resolution. Only a resolved event can reveal their choices. Seated players share the existing chat and ticker transcript. Spectators see the stage without private controls or chat. Test with `node qa/gamemaster45.mjs`, `node qa/testing-expansion.mjs` and the multiplayer tests above.

## Rules 46 · Bend the Rules

Each Gamemaster adds 2★ to every occupied orthogonal neighbor, once per slot, before any doubling. Multiple Gamemasters stack. This never changes stars on card for Engineer, Concert, Dining or Hiker. An owner can move, replace or eat Gamemaster. Ordinary sword attacks cannot target him. Investor can. On play, publicly reveal any non-Gamemaster card from the deck, then add it to hand. In Final Optimization, scoring still applies but the search never fires.

Run `node qa/gamemaster46.mjs` and `node qa/testing-expansion.mjs` for regression coverage. Compare versions with `node qa/compare46.mjs 1500`. Add `--no-final-entry` to simulate denying new Gamemaster placements from hand in Final Optimization while retaining swaps. The bots use seeded variation. Win shares split ties, and conditioning on the final board measures association rather than the effect of drawing the card.
