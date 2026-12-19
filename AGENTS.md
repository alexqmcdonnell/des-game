# Working on Des of All Trades

The 90-card edition is final. Preserve the artwork, mechanics, card copy and print masters. Focus on bug fixes, UI polish and maintenance. Reopen design decisions only on an explicit request.

Before UI work, use the [design system](DESIGN-SYSTEM.md) for reusable patterns, implementation owners and regression checks.

Start with the [session handoff](HANDOFF.md) to see where work stopped and why recent choices were made. When a design decision changes, update its rationale and the next useful check there. Keep historical playtests separate from current guidance.

Read the [game design bible](GAME-DESIGN.md) and [art bible](ART-BIBLE.md) before changing the experience. Keep these guides current when a decision changes.

- Start with a six-player game on a phone. Spend about 90% of design and review on mobile. Check narrow, short and tall screens before expanding to desktop.
- Preserve the physical card layout, selection, privacy and rules across solo and online play. Keep the engine authoritative. Use shared button roles, Bitter action headings and the existing illustrations.
- When touching interaction or layout, verify the affected decisions in a browser, including touch, cancellation and reduced motion. The game bible lists commands and expected results.
- When card text, counts or art change, refresh the [Minuteman deck and review files](print/README.md) with the same gallery faces. Keep the approved box unless its art or fit changes.
- Production is the Cloudflare build of main at https://desgame.ca/. Edit source files, leave generated dist files out of Git and verify the live build after an authorized release.
