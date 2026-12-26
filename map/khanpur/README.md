# The map of Khanpur

Khanpur (Tharad taluka, Vav-Tharad district) is Vipul's village. All numbers are metres from the village point (71.609422 E, 24.370367 N): x = east, y = north.

| File | Holds |
| --- | --- |
| `village.json` | the layout to edit: roads `roads` (`med` = stretches with a middle strip, `sand` = metres after which tar turns to sand, `br` = bridges), buildings `b`, named places `places`, fields, trees, ponds `waters`, `canals` (`hw` = half width), `walls` (`k` = `posts`, `block`, `old`, `brick` or `gate`, `sg` = painted board), `herd` |
| `pack.py` | turns it into `site/khanpur/village.json`, the small form that the page loads |
| `ground.py` | paints the ground from it: `ground.webp`, `ground_s.webp`, `mask.png`, `relief.png` |
| `signs.py` | paints the signboards: `signs.webp`, `signs.json`. The arrows come from a font of the computer it runs on |
| `layout.py` | wrote `village.json` in the first place, from `roads.json` (PMGSY) and `osm.json` (OpenStreetMap). Running it again places the guessed houses, fields and trees anew |

The scripts need `pip install numpy shapely opencv-python-headless pillow`, and `playwright` with Google Chrome for the signboards.

## Common changes

- **Move one building:** edit its `x`, `y` (and `r`) in `b` of `village.json`, and the matching entry in `places`. Then run `python3 map/khanpur/pack.py` and `ground.py`. If the tour stops there, check its entry in `STOP` in `site/khanpur/place.js`.
- **Take out "My house":** delete the `home` entries from `b` and `places`, then run `pack.py` and `ground.py`. The tour skips missing places by itself.
- **Signboards:** edit the text in `signs.py` and run it. Keep the board ids.

## Real

- The highway, the village road and the village point: PMGSY GeoSadak map (`roads.json`), Government Open Data License – India.
- The Tharad–Nagla road, the Narmada main canal, the branch canal, the expressway and the inner talav: OpenStreetMap (`osm.json`), ODbL.

## By eye

- Lanes, the wider water, the second pond, the baval thickets and where the landmarks stand: from photos and screenshots Vipul gave on 25 December 2026. Google's terms don't allow tracing its map, so these are simplified and rounded. Don't copy Google imagery in or trace it more exactly.
- Looks from his photos: pan parlour and shelter, baval road, pink compound wall, square (Hanuman temple, big tree, water tank, tiled block, pink gate of the Shiv temple), school gate, dairy, Vijay store. He confirmed the Hanuman temple, the school behind it, the Shiv temple and the Sachiyar Mataji shrine on the main street, and that the village streets are still sandy: never pave them.
- Looks by eye from Google Street View (November 2023 to December 2025):
  - Village: Goga Maharaj temple, Sikotar shrine, Sachiyar Mataji shrine, stall by the school gate, cream hall and small shrine by the Shiv temple, mobile tower.
  - Corner by the dairy: gram panchayat, dairy, tin shelter with the generator, garage, old yellow building and pink hut in front of the school, the school's walls and two-storey block.
  - Main street down to y = -80: every wall and gate, white hut, pillared hall, round canopy, house with the tea wall, cream house. There is no row of shops: `PLOTS` in `layout.py` keeps guessed houses off the open ground, and `SEEN` keeps guessed trees out from in front of the real places.
  - First part of East street and the lane south of it: block walls, open plots, yellow house at the corner.
  - Roads: divided NH 68 with lights in the middle, tea stall at the turn-off, baval along the Tharad–Nagla and Bhajanpuri roads, sandy end of the village road, open fields by outer East street and Patelvas road, roadside water, and the three white shrines and pink tower near Bhajanpuri.
  - No pictures exist for the expressway, field track, pond track, pond bank, farm track, Naklang road, north lane, the south-west lane, the lane into Bhajanpuri, most of South street, or the Naklang and Shenal Mataji temples. Vipul said to leave roads without pictures as they are.

## Guessed

All other houses, fields, trees, the anganwadi's spot, the back of the school, "My house", everything inside the temples, where their bells hang, the tank's stair and roof, the people who ask for a lift, and the light before 8.45 in the morning and after 6.24 in the evening (the evening skies used again, darkened, with a moon that is always full and in the same place). The girl's dress and ornaments follow pictures of north Gujarat's ghaghro, odhni and blouse; nothing was found that shows Khanpur's own style, so ask Vipul for a photo.

## Still open

Ask Vipul for these. Never make them up.

- Where his house really stands ("My house" is at a made-up spot on the farm track), and whether the Goga Maharaj temple on the village road is the one he means (its wall carries the name; Google also marks a "Goga Temple" further east).
- Photos of the Shiv temple itself (only its pink gate is known), the Shenal Mataji and Naklang temples, the samadhi and the anganwadi. Their looks are guesses. So is the inside of every temple, and the water tank's stair.
