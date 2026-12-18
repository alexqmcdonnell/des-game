# Expansion artwork

[Des portrait references for new artwork](artwork/canon/README.md)

Santa, Concert, Yoga and Lawn Care have finished portraits in `dream/16.webp` through `dream/19.webp`. Concert wears an Olivia Rodrigo concert shirt. The card frame and ability panel are separate from each portrait.

After editing a master, run `npm run media` for both web sizes and previews, then `python3 packaging/rebuild.py --cards` for the 90-card deck, individual faces, review sheet, guide and home prints. Check `npm run build && npm run check:worker` before release.

Concert uses a crowd cheer, Santa uses sleigh bells and Lawn Care shares Costco’s sound. Yoga uses a sustained “ommmm” and Captain uses a foghorn. See [sound credits](sounds/CREDITS.md).
