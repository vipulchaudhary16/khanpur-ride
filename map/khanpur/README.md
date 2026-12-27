# The map of Khanpur

Khanpur (Tharad taluka, Vav-Tharad district) is Vipul's village. All numbers are metres from the village point (71.609422 E, 24.370367 N): x = east, y = north.

| File | Holds |
| --- | --- |
| `village.json` | the layout to edit: roads `roads` (`med` = stretches with a middle strip, `sand` = metres after which tar turns to sand, `br` = bridges), buildings `b`, named places `places`, fields, trees, ponds `waters`, `canals` (`hw` = half width), `walls` (`k` = `posts`, `block`, `rough`, `iron` (rough with iron posts), `old`, `mud`, `brick`, `bars` or `gate`, `sg` = painted board), `herd`, `trod` (open ground with footprints and litter, value 11 in `mask.png`), `deep` on a road ([from, to, how deep 0 to 1] in metres along it), `banks`, `mesh` (wire nets), `level` (ground made flat), `work` (`plough` = the field and the direction of its furrows, `drain` = water channels, `folk` = who works where: person, pose, x, y, direction) |
| `pack.py` | turns it into `site/khanpur/village.json`, the small form that the page loads |
| `ground.py` | paints the ground from it: `ground.webp`, `ground_s.webp`, `mask.png`, `relief.png` |
| `signs.py` | paints the signboards: `signs.webp`, `signs.json`. The arrows come from a font of the computer it runs on |
| `layout.py` | wrote `village.json` in the first place, from `roads.json` (PMGSY) and `osm.json` (OpenStreetMap). Running it again places the guessed houses, fields and trees anew |

The scripts need `pip install numpy shapely opencv-python-headless pillow`, and `playwright` with Google Chrome for the signboards.

## Common changes

- **Move one building:** edit its `x`, `y` (and `r`) in `b` of `village.json`, and the matching entry in `places`. Then run `python3 map/khanpur/pack.py` and `ground.py`. If the tour stops there, check its entry in `STOP` in `site/khanpur/place.js`.
- **Take out "My house":** delete the entries `home`, `vado`, `jhampo`, `padoshi`, `vahan` and `khetar` from `b`, `home` from `places` and the pond with `"l": 1` from `waters`, and all of `nets`, in `village.json`, then run `pack.py` and `ground.py`. The tour skips missing places by itself. To keep the house but not say whose it is, change only its name in `places`.
- **Walls and gates:** write them in `WALLS` in `layout.py`. Its last step joins every end that nearly touches another wall, gate or house, but never across a lane, and prints what it joined.
- **Voices:** the lines and the tools are in `~/Personal/khanpur-voice`, outside this project (7 GB). Change `lines.json`, delete the old file in `out/`, run `omni/.venv/bin/python omni/voices.py all <who>`, check the words with `omni/check.py`, then run `.venv/bin/python pack.py out` with the path of `site`. The chosen voices are `omni/cast/<who>.wav`; the old man was made older with `omni/older.py` and scored with `omni/age.py`. The model (OmniVoice) is not for business use. A person's own recording works too: save it as `<who>/<line>.wav` and run `pack.py`. Ask people before using their voice.
- **Signboards:** edit the text in `signs.py` and run it. Keep the board ids.

## Files for this village alone

In `site/khanpur/`, besides those that every world has (see `CONTRIBUTING.md`):

| File | Holds |
| --- | --- |
| `farm.js` | Vipul's house (`T.home`, the whole compound; `HR` and `hl` in `layout.py` give its place), its gate, neighbour, vehicle shed and lined pond, the plants of the sandy road (`thor`, `aakdo`, `thunth`, `falka`), and earth banks and wire nets (`buildSides`). Types with `T[x].own` make their own solids |
| `vado.js` | the part of Vipul's house by the road, from his photos (`T.vado`; axes along the road, `yd` in `layout.py`): old house (`juno`), tall wall, marble court, arched wall (`gokh`) and gate, red-tiled house, striped paving, what lies in the yard. Also parts used by `farm.js`: painted pillar `thambhlo`, corrugated roof `pataro`, gable coping `kinar`, tiles on a wall `dado`, sack `bori`, cloth roof of a tractor `chhatri`. The parked tractor, cow and van are placed in `life.js` and the layout; plain wire nets are `nets` in `village.json` |
| `yards.js` | the yards of the Naklang and Shiv temples: gate `T.kaman`, verandah `T.varando` (`c`: 0 tin roof, 1 flat roof), paved court `T.angan`, small shrine `T.deri`, well `T.kuvo`, tank `T.kundi`; the school's eight-sided rooms `T.athkon`; the tube well `T.bor` (`BOR` = where its pipe and tank are). `T.temple` with `open` stands without its own court |
| `khet.js` | work in the fields: the tractor that ploughs up and down (`plough`, `drive`), the turned earth growing behind it, white egrets (`flock`), running water and its channels (`water`, `buildDrains` in `drain.js`), the man's spade. Nobody works at night (`day` on a person, `free` in `life.js` for a vehicle on no road) |
| `ghar.js` | the home in the game: `T.maru` (what never changes, and the solids), `Ghar.show(s)` (builds the house and the shed for that save and puts the buffaloes and calves; `null` = free ride), `spot` (where you stand for each step), `carry` (hay, bucket or milk in the hands), and milking (`Doh`: `NEED` pulls in `TIME` seconds). Bought houses get fresh paint (`fresh`) |
| `game.js` | "Live here", the village game: prices and pay (`JOBS`, `BUY`, `BHENS`, `KHOL`, `FAT`, `FOOD`, `PETROL`), milk month by month (`YIELD`, `ROUND`), what a month does to the buffaloes (`grow`), the morning at home (`wake`), length of the jobs (`REACH`, `RIDES`), saving (`save`, `kept`), the check every save and link goes through (`clean`), the link (`pack`, `unpack`), the jobs (`start`, `target`, `acts`, `next`, `finish`), spilling (`calm`, `update`), what stands in the village for a job (`stage`, `tidy`). `KH.game.s` is the whole save |
| `book.js` | the red account book: one method per page (`work`, `herd`, `buy`, `now`, `slip`, `done`, `eve`, `new`, `sent`). `door`, `live`, `got` and `purse` in `ui.js` connect it to the first screen and the ride |

`T.temple` with `open` stands without its own court. The last four names in `NAMES` in `mesher.js` (`bhat`, `phul`, `aras`, `hira`: patterned tiles, flowered tiles, stone slabs, painted diamonds) are drawn in the shader, without a picture. Types with `T[x].own` make their own solids.

## Real

- The highway, the village road and the village point: PMGSY GeoSadak map (`roads.json`), Government Open Data License – India.
- The Tharad–Nagla road, the Narmada main canal, the branch canal, the expressway and the inner talav: OpenStreetMap (`osm.json`), ODbL.

## By eye

- Lanes, the wider water, the second pond, the baval thickets and where the landmarks stand: from photos and screenshots Vipul gave on 25 December 2026. Google's terms don't allow tracing its map, so these are simplified and rounded. Don't copy Google imagery in or trace it more exactly.
- Looks from his photos: his house (old house with the marble court and patterned tiles, arched wall and gate, striped paving, neems with the tractor, wire plot, tin house with painted pillars, porch with nests; never copy the photos in, and leave the children in them and number plates out), pan parlour and shelter, baval road, pink compound wall, square (Hanuman temple, big tree, water tank, tiled block, pink gate of the Shiv temple), school gate, dairy, Vijay store. He confirmed the Hanuman temple, the school behind it, the Shiv temple and the Sachiyar Mataji shrine on the main street, and that the village streets are still sandy: never pave them.
- Looks by eye from Google Street View (November 2023 to December 2025):
  - Village: Goga Maharaj temple, Sikotar shrine, Sachiyar Mataji shrine, stall by the school gate, cream hall and small shrine by the Shiv temple, mobile tower.
  - Corner by the dairy: gram panchayat, dairy, tin shelter with the generator, garage, old yellow building and pink hut in front of the school, the school's walls and two-storey block.
  - Main street down to y = -80: every wall and gate, white hut, pillared hall, round canopy, house with the tea wall, cream house. There is no row of shops: `PLOTS` in `layout.py` keeps guessed houses off the open ground, and `SEEN` keeps guessed trees out from in front of the real places.
  - Lane opposite Vijay store (start of East street, `east`), added on 26 December 2026 with five pictures from Vipul: open ground full of footprints, tiled post and mud wall, baval, heaps of earth and dung, tin-roofed shed, and the temple of kuldevi Chamunda (Vipul's words) in its walled yard with gate, big tree and benches. In Street View the gate is shut; here it stands open so that people can go in. All of it is the last block of `layout.py`, with its own random numbers.
  - Rest of the first part of East street and the lane south of it: block walls, open plots, yellow house at the corner.
  - Fork where the village road leaves the Tharad–Nagla road, put right on 26 December 2026 with a picture from Vipul: pan parlour (main road side) and yellow shelter (village road side) stand in the fork and look at the junction, with a tree and bench before them. It is the block `fork7` in `layout.py`.
  - Roads: divided NH 68 with lights in the middle, tea stall at the turn-off, baval along the Tharad–Nagla and Bhajanpuri roads, sandy end of the village road, open fields by outer East street and Patelvas road, roadside water, and the three white shrines and pink tower near Bhajanpuri.
  - Sandy road from Bhajanpuri to his house (`farm`), the farms along it and the house, added on 26 December 2026 from two places Vipul gave: narrow, winding, trees and thorn hedges on both sides, earth banks, wire nets, thor and aakdo, a hamlet, and the family's compound at the end (tin house with painted pillars, cream house with a balcony, old tiled house, cattle sheds, lined farm pond, red gate). All of it is the last block of `layout.py`, with its own random numbers.
  - Yards of the Shiv and Naklang temples, north lane, the second inner lane (`in2`), the start of the sandy road, the lane behind Chamunda (`dev`) and five tracks at the edge of the village (`khora`, `van`, `vagado`, `vadi`, `kedi`), put right on 26 December 2026 because Vipul said the verandahs were missing and some streets were wrong. Only seen from above on Google's satellite view: where the walls, verandahs, eight-sided classrooms and lanes are is by eye and rounded, how they look is a guess. All of it is the last block of `layout.py` (`r5`), with its own random numbers.
  - Sandy road beside the talav: no pictures exist, but Vipul said that no trees stand there and that they come only further on; the satellite view shows bare grazing land up to about x = -690. Block `OPEN7`, with its own random numbers (`r7`). Don't plant there.
  - No pictures exist for the expressway, field track, pond track, pond bank, Naklang road, north lane, the south-west lane, the lane into Bhajanpuri, most of South street, or the Naklang and Shenal Mataji temples. Vipul said to leave roads without pictures as they are.

## Guessed

- Made up: the home of whoever plays "Live here" (`maru` in `village.json`, north lane, added on 26 December 2026 in place of three guessed buildings). It is nobody's house, and not "My house" of Vipul. In the free ride it stands there as an old house with two buffaloes.
- Guesses: all other houses, fields, trees, the anganwadi's spot, the back of the school, where the sand is deep, the people and animals in the yard of "My house" and what its photos don't show, the pillars, colours, gate, well and tank of the two temple yards, the tube well, the ploughing tractor and the people at work in the fields, everything inside the temples, where their bells hang, the tank's stair and roof, the people who ask for a lift, the light before 8.45 in the morning and after 6.24 in the evening (the evening skies used again, darkened, with a moon that is always full and in the same place), and the girl's dress and ornaments (drawn after pictures of north Gujarat's ghaghro, odhni and blouse; nothing was found that shows Khanpur's own style, so ask Vipul for a photo).

## Still open

Ask Vipul for these. Never make them up.

- His house: rebuilt on 26 December 2026 from four photos he gave. A look over what is still guessed there (inside of the rooms, the back and east side of the houses, the two-storey house and the cattle sheds, the front of the red-tiled house, who lives there), and whether he wants its real place on a public page. And whether the Goga Maharaj temple on the village road is the one he means (its wall carries the name; Google also marks a "Goga Temple" further east).
- Photos of the Shiv temple itself (only its pink gate is known), the Shenal Mataji and Naklang temples with their verandahs, the samadhi and the anganwadi. Their looks are guesses. So is the inside of every temple, and the water tank's stair. The Chamunda temple was only seen from the lane, over its wall: a close photo would help, above all of the writing over its door.
- The village game (parts 1 and 2 of 4 are built: a working month, home and buffalo). Which work is missing or wrong for Khanpur, the real prices of a used scooter, a Bullet, a buffalo, a calf, a cattle shed, a small house, a year's field rent and a month's fodder and seed cake, how much milk a buffalo gives, and whether the owner of Vijay store is fine with the shop giving work in the game. Next parts: field and tractor; village life (respect, festivals).
