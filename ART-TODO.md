# Art to redo

These cards use placeholder art. ChatGPT will redraw them in the house style (bald Des with a grey beard and glasses, painted card art, no lettering in the image).

| Card | File | Placeholder | Brief |
| --- | --- | --- | --- |
| Santa Des · Christmas Spirit 🎁 | `dream/16.webp` | Cropped from Alex's mock-up card | Des as Santa handing a wrapped gift to kids by a lit tree. |
| Livie Des · Deja Vu 🎵 | `dream/17.webp` | Cropped from the "Olivia's Fan" mock-up (still shows the real artist's name) | Des at a purple-lit concert with a glow stick. Redraw without any real performer's name or likeness. |
| Yoga Des · Hold the Pose 🪷 | `dream/18.webp` | Generated stand-in | Des holding a cool, calm yoga pose (tree or warrior) at sunrise. |
| Lawn Care Des · Curb Appeal 🌱 | `dream/19.webp` | Generated stand-in | Des proudly mowing perfect stripes into a lawn. |

After replacing a file, export the same art to `dream/web/` (300×420) and `dream/web/large/` (520×728), then run `python3 packaging/rebuild.py --cards`. The four roles also borrow sounds from Disney, DJ, Captain and Costco until they get their own clips (`sound.mjs`).
