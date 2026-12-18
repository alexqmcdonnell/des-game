# Working on Des of All Trades

Read the [game design bible](GAME-DESIGN.md) and [art bible](ART-BIBLE.md) before changing the experience. Keep these guides current when a decision changes.

- Start with a six-player game on a phone. Spend about 90% of design and review on mobile. Check narrow, short and tall screens before expanding to desktop.
- Preserve the physical card layout, selection, privacy and rules across solo and online play. Keep the engine authoritative. Use shared button roles, Bitter action headings and the existing illustrations.
- When touching interaction or layout, verify the affected decisions in a browser, including touch, cancellation and reduced motion. The game bible lists commands and expected results.
- Production is the Cloudflare build of main at https://desgame.ca/. Edit source files, leave generated dist files out of Git and verify the live build after an authorized release.
