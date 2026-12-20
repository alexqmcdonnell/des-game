# Des of All Trades · Illustration bible

**One man, twenty roles.** Cover the lettering. Players should recognize Des by his face and his role by the action.

**Coach Des** is a landscape results portrait only. Anchor the crop at the top to show the full navy cap and headset. He looks down at the call sheet in his hand, with no raised fist. Keep him out of the deck, gallery and print masters.

[![Twenty finished card faces](design/lineup/card-lineup.png)](design/lineup/card-lineup.png)

The 36 monochrome [player icons](faces.mjs) combine 12 silhouettes, 12 eye styles and 12 mouths. No two seats at a table share any of these features. Keep a fixed silhouette for each expression. Animate the active face with small tilts and glances in the ticker. Use the same drawing in the lobby, at each seat, in the ticker and in results. Check each at 16 px on the board and 40 px in the lobby. Keep the ink dark against a light surface through taps, hover and shimmer. Reserve the colourful illustrated portraits for Des cards and packaging.

## Interface colour

Keep the artwork dominant. Frame it in deep navy and warm ivory. Take one highlight from DJ’s shirt, turquoise **#20e1d2**, and use it sparingly for the action that matters now. Use navy type and icons on this highlight. The [game design bible](GAME-DESIGN.md) defines the control states and contrast checks. Keep this treatment separate from printed card and packaging colours.

## Draw Des

The [likeness guide](artwork/canon/des-illustrated.png) illustrates three family photos. Left shows the bare head, middle the quiet smile under a cap, right the bigger grin. Include the closest original photo when available.

Keep the broad bald forehead, slim rectangular glasses, smile lines and close silver beard and moustache. Follow [Dining](artwork/tall/9.png) for a relaxed smile, [Contractor](artwork/tall/7.png) for concentration and [DJ](artwork/tall/1.png) for joy.

Use bold ink contours, finely hatched shadows, saturated colour and sharp rim light. Keep skin warm. Focus contrast on the face and working hand. Soften distant detail. Trace fingers to grips and wrists to sleeves. Aim the gaze at the action.

## Compose for the frame

- Paint edge to edge at **1060 × 1484 pixels**. [dream-face.mjs](dream-face.mjs) and [lineup.css](lineup.css) add the frame, name, stars, icons and rules. Bungee sets the name with a smaller Des suffix. Bitter sets the power and rules.
- Measure from the top of the **rendered card**. Reserve the first 16% for lettering. Keep the highest point of the head or hat at or below 18%. Leave at least 1% of card height between essential details and the rules panel, which grows with the copy.
- Use the sword for a blockable Attack and the turquoise lightning bolt for a Special Attack. Keep the spreadsheet beside Due Diligence and the Security exception on its own line below the rule.
- On Security, give only “attacked” the sword and accent color. Keep the final “attacks” in plain body text.
- On the way from hand to team, keep the compact title, stars, gradient and crop of the team slot. Reserve the printed rules panel for inspection and the narrated reveal. Check both the playing seat and an observer while a close-up is slow to load.
- Extend scenery under both text areas. Check the team’s large bottom score, the hand’s exposed left edge and the unlettered menu crop. Check the miniature rival card separately in [rival.css](rival.css). Remove the printed title mask there and preserve the top of the head, especially on Yoga. Anchor Dining, Lawn Care and Chef titles to the top of the visible front card at every stack depth.

## Distinguish the roles

| Pair | Visual anchors to preserve |
| --- | --- |
| Doctor · Contractor | Stethoscope toward camera against a cool clinic. Contractor looks at a leaking copper elbow, flashlight in one hand and wrench in the other. Keep the yellow hard hat, workshop tools and exposed joists. Omit the plant and ceiling light. |
| DJ · Concert | DJ works the decks in teal and a backward red cap. Concert stands in the audience in a black shirt with **OLIVIA RODRIGO** readable across his chest. |
| Yoga · Lawn Care | Yellow shirt, tree pose, clear blue lake and daylight mountains. Lawn Care strides right in profile, navy ball cap and green polo, pushing a complete red mower across parallel horizontal stripes. |
| Dining · Chef | Understated dark suit, soft smile and **GF** on the menu back. Use a fork, plate and knife for the Gluten-Free Menu emblem. Chef balances syrupy pancakes against a golden sunburst. |
| Santa · Security | Warm cabin, red hat and gift passed to children. Security stands with arms crossed in a black polo outside his house at night. Frame his face with a bright red laser X. Keep one camera beside his head, clear of the title. No padlock. |
| Pickle · Skipper | Blue paddle and lime ball on a bright outdoor court. Skipper crouches over the curling stone in red on blue ice. |
| Jockey · Ref | Orange racing checks, goggles and a chestnut horse. Ref wears stripes with a whistle and yellow flag under stadium lights. |
| Hiker · Captain | Knit cap, pack and poles on a mountain ridge. White peaked cap and uniform against a bright ocean liner. |
| Costco · Disney | A loaded cart in deep warehouse perspective. A running figure leads children toward the viewer under fireworks. |
| Investor · Bartender | Bald head, focused gaze, bright green grid reflected in both lenses, chin resting on his hand and a rising graph. Tropical sunset, flowered shirt and five colourful sodas. |

## Generate and publish a portrait

1. Look up the role ID in [lineup-cards.mjs](lineup-cards.mjs). Check `artwork/tall/<id>.png` against the shipped `dream/<id>.webp`, which takes precedence over older concepts. Santa and Concert currently have full-size WebPs only.
2. Give ChatGPT Images the current composition, likeness guide and one style reference. Name each input’s job. Request illustration only. Specify what stays fixed, including camera, pose, crop and lighting. Compare the result with its closest role at thumbnail size.
3. Save the accepted PNG in `artwork/tall/`. Recheck role-specific CSS crops after repainting. Contractor’s 112% zoom around 50% horizontal and 70% vertical preserves his hard hat.
4. Record hat and key detail positions as fractions of **uncropped image height** in [export-cards.cjs](export-cards.cjs). Keep clearance thresholds intact. Bump the role revision in [dream-face.mjs](dream-face.mjs) and affected module and stylesheet URLs.
5. Install [build dependencies](packaging/README.md). From the repository root, encode the portrait and regenerate the derived files. This example uses Contractor.

```sh
id=7
convert "artwork/tall/$id.png" -strip -quality 95 -define webp:method=6 "dream/$id.webp"
npm run media
python3 packaging/rebuild.py --cards
npm run build && npm run check:worker
```

Inspect the 750 × 1050 export in `design/lineup/faces/`, [20-card proof](design/lineup/review-20.pdf) and [Minuteman deck](print/Des-Minuteman-90-Cards.pdf). Serve the repo with `python3 -m http.server 4180` and run `node qa/card-gallery.cjs` in another terminal. Compare the same card in a phone hand, on the team, in the reader and on paper at 2½ × 3½ inches. Check the deployed art after a fresh load and a cached return. For direct plays, use the same warmed portrait from flip to landing. Reserve the larger asset for close-ups and full card reveals.

## Home Screen icon

Use the square DJ portrait adapted from Headliner. Keep the entire cap, headphones and beard inside the phone’s corner mask. Export an opaque 180 px Apple touch icon and 192 and 512 px WebP icons for the manifest. Leave rounding to the device.

## Headliner and the box set

[Headliner](artwork/posters/headliner.png) puts Pickle, Chef and Jockey above Contractor, DJ and Doctor. Draw the cast as overlapping, solid figures. On the vertical cover Pickle shoots left, with just a sliver of his arm behind Chef. Keep the ball inside the frame. Layer his shorts behind Contractor, Chef’s apron behind the headphones and the horse’s chest behind Doctor. Keep the original inward shot on the 16∶9 link preview. Keep the costume edges crisp to the point of overlap. Never dissolve the figures into haze. Keep Contractor upright, framing his tools above the waist. Chef stands confidently with one hand on his hip. Leave open sky around DJ’s raised fist. Use the current card faces for any future redraw. Preserve six distinct poses, the same face throughout and the dark area below the turntable for the title. Update `packaging/posters/headliner.webp` alongside the PNG. `npm run media` makes the menu cover and previews. Carry the approved composition through the menu, lobby, guide, box proofs and 3D models. Adapt it to `des-hero.jpg` for the 16∶9 link preview with three characters on each side and the title in the middle. The older three-person `dream/cover.webp` belongs to the 72-card concept.

Other box fronts and supporting portraits pull from the numbered WebPs. Recheck the eye and hat anchors in [packaging/edition.cjs](packaging/edition.cjs) on its 265 × 371 proof. After changing shared art, run `python3 packaging/rebuild.py --boxes` and `python3 qa/print-preflight.py`. Inspect all seven 90-card mockups. The [current Minuteman files](print/README.md) are the print reference. Keep them separate from generated proofs. The Headliner wrap uses the original 90-card die for a 32.5 mm stack. Its row of emblems sits above the front guide. Leave the Headliner bottom flap solid navy, without text, emblems or a frame. Use one uninterrupted rule above the player and card counts on the back, with no starbursts. The original 72-card wraps use a different die. Keep the thin inner frame rounded, just as it appears in the gallery. Extend the opaque navy background to all four square corners of the print master. The printer rounds the stock after trimming.
