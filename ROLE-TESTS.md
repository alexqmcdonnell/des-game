# Role diagnostics

Balanced bots play clockwise, alternating the starting seat, with unlimited hands. Every bot sees its own hand and public information. Winners split credit equally. Final boards include the final swap. Run `node simulations/roles.mjs 1200 2,4,6 8442000` on the matching build.

- Picks count regular turn choices with that role in hand, once per decision even with duplicates. Plays include extra plays and exclude reactions and scoring-only closing plays.
- Final presence counts teams once per role. Win is the split-tie win rate conditional on final presence. Dealt win uses the three-card deal before the first draw. Final presence reflects tactical selection and survival, so these rates cannot isolate causal effects.
- Local is mean final points per occupied spot of that role, including bonuses. Boost given credits added points to multipliers, splitting overlaps equally. These points already appear in recipients’ local scores. Scoring active counts spots earning a positive intrinsic bonus or granting a positive multiplier.
- Removed counts rival team cards discarded, replaced or stolen. Stolen includes hand thefts. Recovered counts Doctor selections and gifted counts delivered Bartender replacements. Stacks count as one target.
- Attempts count selected rivals or occupied Audit targets. Landed counts actual successful transfers or removals by the attacker. Pickle losses appear separately. A successful Spreadsheet play can hit several rivals.

## 2 seats · 1200 games · 2400 teams · seed offset 8642000

|Role|Copies|Printed|Picks/offers|Pick %|Plays|Final teams|Present|Win|Dealt win|Local|Boost given|Scoring active|Removed|Stolen|Recovered|Gifted|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Doctor|4|1|1101/4363|25.2%|1118|902|37.6%|37.4%|45.4%|1.02|–|–|52|24|7|106|
|DJ|4|2|728/2762|26.4%|759|637|26.5%|39.4%|–|2.28|–|–|30|21|2|11|
|Costco|4|1|678/5488|12.4%|703|655|27.3%|38.0%|49.8%|1.03|–|–|32|24|4|134|
|Disney|4|1|933/1548|60.3%|933|709|29.5%|33.1%|–|1.02|–|–|13|22|8|3|
|Ref|4|1|806/5282|15.3%|853|777|32.4%|57.5%|50.5%|1.02|3.56|80.4%|98|71|5|70|
|Defender|5|0|6/5028|0.1%|6|860|35.8%|46.2%|53.8%|0.00|–|–|2|10|39|248|
|Jockey|5|1|1795/4619|38.9%|1906|1200|50.0%|61.8%|54.7%|5.88|–|100.0%|459|434|30|0|
|Contractor|4|1|536/2608|20.6%|545|508|21.2%|41.2%|–|1.02|–|–|13|8|4|64|
|Pickle|5|3|1401/2851|49.1%|1464|746|31.1%|57.2%|–|4.52|–|–|595|443|26|0|
|Dinner|4|3|871/2110|41.3%|903|655|27.3%|49.5%|–|3.98|–|–|171|103|13|3|
|Skipper|4|2|1041/1795|58.0%|1053|779|32.5%|50.1%|–|2.71|–|–|87|64|7|0|
|Bartender|5|2|1062/2919|36.4%|1087|867|36.1%|47.9%|–|2.22|–|–|62|31|1|20|
|Spreadsheet|3|1|704/1339|52.6%|717|547|22.8%|42.5%|–|1.03|–|–|23|13|2|4|
|Chef|9|1|667/11361|5.9%|730|514|21.4%|42.6%|47.3%|1.84|–|23.0%|50|118|2|97|
|Captain|4|2|1949/3987|48.9%|2112|1355|56.5%|54.7%|49.2%|2.19|3.05|99.5%|441|259|35|0|
|Hiker|4|1|1919/4789|40.1%|2205|1106|46.1%|64.7%|50.8%|6.40|–|99.6%|849|451|71|0|

|Attacker|Plays|Attempts|Blocked|Landed|Landed per play|
|---|---:|---:|---:|---:|---:|
|Contractor|545|542|161|381|0.70|
|Pickle|1464|1464|205|549|0.38|
|Dinner|903|903|81|177|0.20|
|Skipper|1053|1001|322|679|0.64|
|Bartender|1087|1039|279|760|0.70|
|Spreadsheet|717|537|191|346|0.48|

- Doctor recovered 256 discards and drew 862 fallback cards. Costco drew 1406 extra cards.
- DJ rearranged 518 times for 1.61 immediate points per DJ play. Disney gave 897 extra plays.
- Defender blocked 1239 of 1797 offers (68.9%). Pickle lost a teammate to the rival 643 times.
- Spreadsheet guessed 537 of 717 counts correctly (74.9%). 123 final Chef spots held multiple Chefs.

## 4 seats · 1200 games · 4800 teams · seed offset 8842000

|Role|Copies|Printed|Picks/offers|Pick %|Plays|Final teams|Present|Win|Dealt win|Local|Boost given|Scoring active|Removed|Stolen|Recovered|Gifted|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Doctor|4|1|2133/10133|21.1%|2168|1573|32.8%|17.4%|24.3%|1.02|–|–|199|179|10|339|
|DJ|4|2|1828/7418|24.6%|1910|1493|31.1%|16.6%|–|2.22|–|–|99|70|6|58|
|Costco|4|1|1305/12164|10.7%|1361|1174|24.5%|17.0%|26.5%|1.02|–|–|101|86|8|494|
|Disney|4|1|2325/4640|50.1%|2326|1449|30.2%|16.2%|–|1.02|–|–|74|118|15|18|
|Ref|4|1|1764/11711|15.1%|1909|1572|32.8%|32.8%|25.1%|1.02|3.50|80.5%|408|236|6|221|
|Defender|5|0|11/9039|0.1%|12|1265|26.4%|22.9%|24.4%|0.00|–|–|21|30|82|523|
|Jockey|5|1|4285/11381|37.7%|4598|2133|44.4%|37.5%|28.2%|5.84|–|100.0%|2021|1903|233|1|
|Contractor|4|1|1380/7096|19.4%|1406|1126|23.5%|17.3%|–|1.02|–|–|38|36|2|270|
|Pickle|5|3|3716/8141|45.6%|3871|1700|35.4%|28.7%|–|4.31|–|–|1842|1485|65|5|
|Dinner|4|3|2264/6312|35.9%|2384|1461|30.4%|25.4%|–|3.76|–|–|695|442|57|9|
|Skipper|4|2|2799/4255|65.8%|2815|1927|40.1%|23.0%|–|2.73|–|–|286|270|8|0|
|Bartender|5|2|3000/7237|41.5%|3058|2145|44.7%|19.5%|–|2.21|–|–|163|112|6|40|
|Spreadsheet|3|1|2007/2429|82.6%|2019|1294|27.0%|20.9%|–|1.02|–|–|60|49|5|0|
|Chef|9|1|1448/26074|5.6%|1636|1116|23.3%|18.3%|23.2%|2.12|–|31.8%|103|224|1|435|
|Captain|4|2|3914/8859|44.2%|4288|2428|50.6%|29.2%|26.2%|2.15|2.94|99.7%|1421|967|125|2|
|Hiker|4|1|4051/10617|38.2%|4761|1658|34.5%|37.3%|23.8%|6.14|–|99.6%|2846|1577|320|5|

|Attacker|Plays|Attempts|Blocked|Landed|Landed per play|
|---|---:|---:|---:|---:|---:|
|Contractor|1406|1406|329|1077|0.77|
|Pickle|3871|3871|535|1635|0.42|
|Dinner|2384|2384|266|982|0.41|
|Skipper|2815|2779|547|2232|0.79|
|Bartender|3058|2987|567|2420|0.79|
|Spreadsheet|2019|3274|841|2433|1.21|

- Doctor recovered 949 discards and drew 1219 fallback cards. Costco drew 2722 extra cards.
- DJ rearranged 1290 times for 1.61 immediate points per DJ play. Disney gave 2292 extra plays.
- Defender blocked 3085 of 3744 offers (82.4%). Pickle lost a teammate to the rival 1657 times.
- Spreadsheet guessed 3496 of 6057 counts correctly (57.7%). 367 final Chef spots held multiple Chefs.

## 6 seats · 1200 games · 7200 teams · seed offset 9042000

|Role|Copies|Printed|Picks/offers|Pick %|Plays|Final teams|Present|Win|Dealt win|Local|Boost given|Scoring active|Removed|Stolen|Recovered|Gifted|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Doctor|4|1|2864/14528|19.7%|2905|2305|32.0%|11.9%|17.9%|1.01|–|–|374|371|14|625|
|DJ|4|2|2828/12859|22.0%|2972|2493|34.6%|12.2%|–|2.17|–|–|266|217|10|115|
|Costco|4|1|1801/17433|10.3%|1879|1813|25.2%|11.0%|16.6%|1.02|–|–|223|216|7|848|
|Disney|4|1|3794/7462|50.8%|3799|2418|33.6%|10.3%|–|1.01|–|–|181|260|7|33|
|Ref|4|1|2496/17470|14.3%|2724|2393|33.2%|22.7%|17.8%|1.02|2.81|71.5%|652|350|8|424|
|Defender|5|0|20/10947|0.2%|21|1815|25.2%|12.0%|15.7%|0.00|–|–|119|120|38|786|
|Jockey|5|1|6388/17522|36.5%|6958|2686|37.3%|28.2%|19.0%|5.56|–|100.0%|4148|3972|436|0|
|Contractor|4|1|2160/12146|17.8%|2204|1967|27.3%|12.3%|–|1.01|–|–|96|100|2|567|
|Pickle|5|3|6247/14241|43.9%|6556|2573|35.7%|22.4%|–|4.17|–|–|3813|3168|113|6|
|Dinner|4|3|3816/10704|35.7%|4018|2368|32.9%|16.4%|–|3.61|–|–|1564|1009|90|5|
|Skipper|4|2|4953/7589|65.3%|4981|3205|44.5%|14.9%|–|2.65|–|–|858|823|26|0|
|Bartender|5|2|4999/12036|41.5%|5071|3530|49.0%|12.4%|–|2.15|–|–|505|405|15|61|
|Spreadsheet|3|1|3538/3893|90.9%|3546|2402|33.4%|15.2%|–|1.01|–|–|104|105|9|0|
|Chef|9|1|1821/39637|4.6%|2103|1770|24.6%|10.2%|14.9%|1.81|–|25.7%|172|318|3|763|
|Captain|4|2|5295/13079|40.5%|5868|2874|39.9%|23.6%|18.0%|2.15|2.85|99.9%|2784|2076|151|1|
|Hiker|4|1|5351/15448|34.6%|6494|1604|22.3%|30.6%|15.4%|6.09|–|99.5%|4923|2875|555|7|

|Attacker|Plays|Attempts|Blocked|Landed|Landed per play|
|---|---:|---:|---:|---:|---:|
|Contractor|2204|2204|409|1795|0.81|
|Pickle|6556|6556|657|2913|0.44|
|Dinner|4018|4018|448|2267|0.56|
|Skipper|4981|4948|730|4218|0.85|
|Bartender|5071|4968|727|4241|0.84|
|Spreadsheet|3546|8151|1683|6468|1.82|

- Doctor recovered 1484 discards and drew 1421 fallback cards. Costco drew 3720 extra cards.
- DJ rearranged 1937 times for 1.51 immediate points per DJ play. Disney gave 3728 extra plays.
- Defender blocked 4654 of 5338 offers (87.2%). Pickle lost a teammate to the rival 2942 times.
- Spreadsheet guessed 9090 of 17730 counts correctly (51.3%). 491 final Chef spots held multiple Chefs.

## What to test next

- Jockey and Hiker are the most valuable final scorers at every table size. In four-player games they average 5.84 and 6.14 points per spot and account for 4,867 successful board removals between them. Jockey also benefits in the initial deal, winning 54.7%, 28.2% and 19.0% at two, four and six seats. Test reducing how large their combined bonuses and multipliers can get.
- Chef takes nine deck slots. Bots pick him on only 4.6–5.9% of regular turns when available, and just 23–32% of final Chef spots have a second layer or more. Test raising the reward for a second layer or the printed value, and ensure the bots plan for future layers. A higher printed value changes Hiker’s eligibility.
- Spreadsheet’s successful steals per play rise from 0.48 to 1.21 to 1.82 as player count increases. At six seats the bots play Spreadsheet on 91% of regular turns when available. Test a cap if large-group turns feel disruptive. His final presence alone understates how much he moves cards around.
- Defender has a low ordinary pick rate because players reserve him for reactions. Bots use 69–87% of their block opportunities. Evaluate reaction cards by both measures.
