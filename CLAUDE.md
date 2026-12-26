# Khanpur village ride

@README.md

A 3D ride through Khanpur (Tharad taluka, Vav-Tharad district, Gujarat). Khanpur is Vipul's village and he owns this project. He likes short, plain answers. Most visitors will open it on a phone from a WhatsApp link.

Plain ES modules and three.js r170 (`site/lib`). No packages, no build step.

## Still open

Ask Vipul for these. Never make them up.

- His house: rebuilt on 26 December 2026 from four photos he gave. A look over what is still guessed there (inside of the rooms, the back and east side of the houses, the two-storey house and the cattle sheds, the front of the red-tiled house, who lives there), and whether he wants its real place on a public page. And whether the Goga Maharaj temple on the village road is the one he means (its wall carries the name; Google also marks a "Goga Temple" further east).
- Photos of the Shiv temple itself (only its pink gate is known), the Shenal Mataji and Naklang temples with their verandahs, the samadhi and the anganwadi. Their looks are guesses. So is the inside of every temple, and the water tank's stair. The Chamunda temple was only seen from the lane, over its wall: a close photo would help, above all of the writing over its door.
- The village game (parts 1 and 2 of 4 are built: a working month, home and buffalo). Which work is missing or wrong for Khanpur, the real prices of a used scooter, a Bullet, a buffalo, a calf, a cattle shed, a small house, a year's field rent and a month's fodder and seed cake, how much milk a buffalo gives, and whether the owner of Vijay store is fine with the shop giving work in the game. Next parts: field and tractor; village life (respect, festivals).
- How it runs on a real phone. It has only been tested at phone size in a computer browser.

## Real and guessed

- Real, from the government's PMGSY GeoSadak map (`map/roads.json`): the highway, the village road and the village point.
- Real, from OpenStreetMap (`map/osm.json`): the Tharad–Nagla road, the Narmada main canal, the branch canal, the expressway and the inner talav.
- By eye, from photos and screenshots Vipul gave on 25 December 2026: lanes, the wider water, the second pond, the baval thickets, and where the landmarks stand. Google's terms don't allow tracing its map, so these are simplified and rounded. Don't copy Google imagery in or trace it more exactly.
- Looks taken from his photos: his house (old house with the marble court and patterned tiles, arched wall and gate, striped paving, neems with the tractor, wire plot, tin house with painted pillars, porch with nests; never copy the photos in, and leave the children in them and number plates out), pan parlour and shelter, baval road, pink compound wall, square (Hanuman temple, big tree, water tank, tiled block, pink gate of the Shiv temple), school gate, dairy. Vipul confirmed the Hanuman temple, the school behind it, the Shiv temple and the Sachiyar Mataji shrine on the main street, and that the village streets are still sandy (25 December 2026): never pave them.
- Looks taken by eye from Google Street View (November 2023 to December 2025, opened in a normal browser):
  - Village: Goga Maharaj temple, Sikotar shrine, Sachiyar Mataji shrine, stall by the school gate, cream hall and small shrine by the Shiv temple, mobile tower.
  - Corner by the dairy: gram panchayat, dairy, tin shelter with the generator, garage, old yellow building and pink hut in front of the school, the school's walls and two-storey block.
  - Main street down to y = -80: Vijay store (from a picture Vipul gave), every wall and gate, white hut, pillared hall, round canopy, house with the tea wall, cream house. There is no row of shops: `PLOTS` in `map/layout.py` keeps guessed houses off the open ground, and `SEEN` keeps guessed trees out from in front of the real places.
  - Lane opposite Vijay store (start of East street, `east`), added on 26 December 2026 with five pictures from Vipul: open ground full of footprints, tiled post and mud wall, baval, heaps of earth and dung, tin-roofed shed, and the temple of kuldevi Chamunda (Vipul's words) in its walled yard with gate, big tree and benches. In Street View the gate is shut; here it stands open so that people can go in. All of it is the last block of `map/layout.py`, with its own random numbers.
  - Rest of the first part of East street and the lane south of it: block walls, open plots, yellow house at the corner.
  - Fork where the village road leaves the Tharad–Nagla road, put right on 26 December 2026 with a picture from Vipul: pan parlour (main road side) and yellow shelter (village road side) stand in the fork and look at the junction, with a tree and bench before them. It is the block `fork7` in `map/layout.py`.
  - Roads: divided NH 68 with lights in the middle, tea stall at the turn-off, baval along the Tharad–Nagla and Bhajanpuri roads, sandy end of the village road, open fields by outer East street and Patelvas road, roadside water, and the three white shrines and pink tower near Bhajanpuri.
  - Sandy road from Bhajanpuri to his house (`farm`), the farms along it and the house, added on 26 December 2026 from two places Vipul gave: narrow, winding, trees and thorn hedges on both sides, earth banks, wire nets, thor and aakdo, a hamlet, and the family's compound at the end (tin house with painted pillars, cream house with a balcony, old tiled house, cattle sheds, lined farm pond, red gate). All of it is the last block of `map/layout.py`, with its own random numbers.
  - Yards of the Shiv and Naklang temples, north lane, the second inner lane (`in2`), the start of the sandy road, the lane behind Chamunda (`dev`) and five tracks at the edge of the village (`khora`, `van`, `vagado`, `vadi`, `kedi`), put right on 26 December 2026 because Vipul said the verandahs were missing and some streets were wrong. Only seen from above on Google's satellite view: where the walls, verandahs, eight-sided classrooms and lanes are is by eye and rounded, how they look is a guess. All of it is the last block of `map/layout.py` (`r5`), with its own random numbers.
  - Sandy road beside the talav: no pictures exist, but Vipul said that no trees stand there and that they come only further on; the satellite view shows bare grazing land up to about x = -690. Block `OPEN7`, with its own random numbers (`r7`). Don't plant there.
  - No pictures exist for the expressway, field track, pond track, pond bank, Naklang road, north lane, the south-west lane, the lane into Bhajanpuri, most of South street, or the Naklang and Shenal Mataji temples. Vipul said to leave roads without pictures as they are.
  - Look only: never save its pictures into the project or measure positions from it.
  - Company adverts and phone numbers seen there are replaced with made-up plain boards. Keep it so.
- Made up: the home of whoever plays "Live here" (`ghar`, north lane, added on 26 December 2026 in place of three guessed buildings). It is nobody's house, and not "My house" of Vipul. In the free ride it stands there as an old house with two buffaloes.
- Guesses: all other houses, fields, trees, the anganwadi's spot, the back of the school, where the sand is deep, the people and animals in the yard of "My house" and what its photos don't show, the pillars, colours, gate, well and tank of the two temple yards, the tube well, the ploughing tractor and the people at work in the fields, everything inside the temples, where their bells hang, the tank's stair and roof, the people who ask for a lift, the light before 8.45 in the morning and after 6.24 in the evening (the evening skies used again, darkened, with a moon that is always full and in the same place), and the girl's dress and ornaments (drawn after pictures of north Gujarat's ghaghro, odhni and blouse; nothing was found that shows Khanpur's own style, so ask Vipul for a photo).

Keep the wording under settings, "What is real here, and credits", true when something changes. Both credits must stay: the Government Open Data License – India and "© OpenStreetMap contributors" (Open Database License).

## Where things are

| File | Holds |
| --- | --- |
| `site/index.html` | all screens and styles. The ride controls are pictures drawn as SVG: `#pad` (handlebar, tractor wheel, or a knob on foot), `#ped` (pedals), `#speed` (dial). `svg[data-i]` gets its icon from `ART` in `main.js` |
| `site/ui/` | small pictures of the vehicles and riders for the buttons, taken from the game's own models. Make them again if a model changes |
| `site/js/main.js` | start-up, frame loop, buttons, map, tour stops (`TOUR`, `STOP`, `lookAt`), icons (`ART`, `KIND`), the numbers on the dial (`dial`), the time in Khanpur (`now`, `hourThere`, always UTC + 5:30), the speed check (`gauge`, `tune`, `less`) |
| `site/js/keys.js` | every action: its name, how it is done by touch, its key. The page "What you can do" (`#keysS`) and the keyboard both read this list; what a key does is in `RUN` in `main.js`, under the same id. A new action needs a line here, an entry in `RUN`, and one in `KEYED` if it is a button above the pedals |
| `site/js/look.js` | picture quality: the levels (`LEVELS`: low, medium, high, ultra), choosing one for the device (`probe`, `choose`), and what makes the picture look real: skin, cloth, gold and fur (`BODY`), shade under feet and wheels (`Contact`), stones, far shadows and shade beside walls (`Wide`), reflections in the ponds (`Mirror`), glow, soft corners and sun rays (`Post`) |
| `site/js/core.js` | loading, sky and light by hour (`Sky.set`, 0 to 24; `uNight` is how much it is night), haze, shadows, ground height `H(x, y)`, water depth `depth(x, y)`, both from `site/tex/relief.png` |
| `site/js/build.js` | houses and landmarks, one builder per type: `T.temple`, `T.mandir` (small temples, colours in `STONE`), `T.chamunda` and its gate `T.dwar`, `T.vijay`, `T.panchayat`, `T.dairy`, `T.school`, `T.home` and so on. A new type also needs a roof colour in `RC` in `map/ground.py`. The last four names in `NAMES` (`bhat`, `phul`, `aras`, `hira`: patterned tiles, flowered tiles, stone slabs, painted diamonds) are drawn in the shader, without a picture. `FEET` collects what matters on foot: `floors` (steps and platforms), `walls`, `bells`, `tank`. Solids marked `ride` stop only vehicles, `foot` only walkers, `thin` don't block the camera on foot |
| `site/js/farm.js` | Vipul's house (`T.home`, the whole compound; `HR` and `hl` in `map/layout.py` give its place), its gate, neighbour, vehicle shed and lined pond, the plants of the sandy road (`thor`, `aakdo`, `thunth`, `falka`), and earth banks and wire nets (`buildSides`). Types with `T[x].own` make their own solids |
| `site/js/vado.js` | the part of Vipul's house by the road, from his photos (`T.vado`; axes along the road, `yd` in `map/layout.py`): old house (`juno`), tall wall, marble court, arched wall (`gokh`) and gate, red-tiled house, striped paving, what lies in the yard. Also parts used by `farm.js`: painted pillar `thambhlo`, corrugated roof `pataro`, gable coping `kinar`, tiles on a wall `dado`, sack `bori`, cloth roof of a tractor `chhatri`. The parked tractor, cow and van are placed in `life.js` and the layout; plain wire nets are `nets` in `village.json` |
| `site/js/yards.js` | the yards of the Naklang and Shiv temples: gate `T.kaman`, verandah `T.varando` (`c`: 0 tin roof, 1 flat roof), paved court `T.angan`, small shrine `T.deri`, well `T.kuvo`, tank `T.kundi`; the school's eight-sided rooms `T.athkon`; the tube well `T.bor` (`BOR` = where its pipe and tank are). `T.temple` with `open` stands without its own court |
| `site/js/khet.js` | work in the fields: the tractor that ploughs up and down (`plough`, `drive`), the turned earth growing behind it, white egrets (`flock`), running water and its channels (`water`, `buildDrains`), the man's spade. Nobody works at night (`day` on a person, `free` in `life.js` for a vehicle on no road) |
| `site/js/sand.js` | deep sand: how shaky the bike gets (`shake`), falling (`tip`, `thrown`), lifting it (`raise`, `lifting`), dust (`Dust`). `deep` in `SPEC` (`ride.js`) is the fastest speed in it, `deepAt` in `world.js` says how deep it is, `rise` in `hero.js` makes the clip `up` (getting up from the ground). About 14 km/h is safe, 18 is not. The tractor, walkers and "Ride for me" never fall |
| `site/js/world.js` | land, roads, canal, water, crops, trees, poles, street lamps |
| `site/js/life.js` | people, animals, traffic, birds. `settle` moves every parked vehicle, person and animal to the nearest free place, so that nothing stands inside something else; give `in: 1` to somebody who belongs inside (the shopkeeper) |
| `site/js/bullet.js` | the shape of the Bullet |
| `site/js/hero.js` | the boy and the girl who ride and walk: shape, clothes, walk (`cyc` = metres per stride, `pace` = walking speed), and how they sit on each vehicle. `setWho` in `ride.js` puts them on. They wear no helmet, so that you can see them. The girl's cloth is made in `girlBody` (`skirt`, `odhni`, `over`, then her ornaments); `drape` swings the ghaghro on its own ten bones and keeps the legs inside. `m.seat` is the shape on a vehicle, with the hands closed round the grips (`fist`). `holding` bends the arms so that the hands stay on the bars at any turn |
| `site/js/uncle.js` | the uncle: made from the villager `man` (shape in `body`, hair and moustache in `headHair`), with the tools of `hero.js`. The shirt below the waist is made anew (`spot`, `hem`) and moves with the legs under it. Add another person the same way: a file that returns `pack(...)`, one name in `hero` in `hero.js` and in `WHO` in `main.js`, buttons `data-w` (two places), `ui/<who>.webp` and `ui/walk-<who>.webp`, footsteps in `tread`, and the voices `ask_<who>` and `thanks_<who>` (`calls` in `foot.js`) |
| `site/js/foot.js` | getting down and on (`getDown`, `getOn`), bells, the tank climb (`toStair` walks there by itself, then `climb`, `aloft`, `descend`), the view from above (`topView`, `zoomTop`), lifts: where people wait (`WAIT`), where they go (`GOALS`), how they sit (`SEAT`). `acts()` lists the buttons that fit right now |
| `site/js/pose.js` | extra poses for people: raised hand, ringing, sitting behind, weeding, digging, picking. A new pose must also go into the list of left-out poses in `jointsOf` in `hero.js`, or the riders' joints go wrong |
| `site/js/ride.js` | speeds and handling of each vehicle (`SPEC`), riding, walking, where the hands hold on (`GRIP`, `follow`), collisions (`Solids`), finding the way out of a yard on foot (`toWay`), self-riding, the three cameras, looking around (`look`; the drag and touchpad input is `peek` in `main.js`) |
| `site/js/ghar.js` | the home in the game: `T.ghar` (what never changes, and the solids), `Ghar.show(s)` (builds the house and the shed for that save and puts the buffaloes and calves; `null` = free ride), `spot` (where you stand for each step), `carry` (hay, bucket or milk in the hands), and milking (`Doh`: `NEED` pulls in `TIME` seconds). Bought houses get fresh paint (`fresh`) |
| `site/js/game.js` | "Live here", the village game: prices and pay (`JOBS`, `BUY`, `BHENS`, `KHOL`, `FAT`, `FOOD`, `PETROL`), milk month by month (`YIELD`, `ROUND`), what a month does to the buffaloes (`grow`), the morning at home (`wake`), length of the jobs (`REACH`, `RIDES`), saving (`save`, `kept`), the check every save and link goes through (`clean`), the link (`pack`, `unpack`), the jobs (`start`, `target`, `acts`, `next`, `finish`), spilling (`calm`, `update`), what stands in the village for a job (`stage`, `tidy`). `KH.game.s` is the whole save |
| `site/js/book.js` | the red account book: one method per page (`work`, `herd`, `buy`, `now`, `slip`, `done`, `eve`, `new`, `sent`). `door`, `live`, `got` and `purse` in `main.js` connect it to the first screen and the ride |
| `site/js/talk.js` | who talks and when: the guide (`TELL`, `start`, `near`, off with `on`) and people who want a lift (`person`, off with `folk`). The voices are recordings, `site/voice/<man, dada, woman or guide>/<line>.m4a`; `list.json` says which exist. A missing one stays silent. The rest of the sound goes quieter meanwhile (`duck`) |
| `site/js/sound.js` | every other sound, made in the browser (the Bullet's beat is `thumper` and `bullet`). No steady hiss on a vehicle (air, tyres, wind) and little noise in the engines (last number of `engine`): Vipul heard it as radio noise. No chirping small birds either, he found them too noisy: only a soft dove now and then (`bird`). `mute(false)` stops the audio engine |
| `site/data/village.json` | the layout: roads `roads` (`med` = stretches with a middle strip, `sand` = metres after which tar turns to sand), buildings `b`, named places `places`, fields, trees, ponds `waters`, `canals` (`hw` = half width), bridges (`br` on a road, metres along it), `walls` (`k` = `posts`, `block`, `rough`, `iron` (rough with iron posts), `old`, `mud`, `brick`, `bars` or `gate`, `sg` = painted board), `herd`, `trod` (open ground with footprints and litter, value 11 in `mask.png`), `deep` on a road ([from, to, how deep 0 to 1] in metres along it), `banks`, `mesh` (wire nets), `level` (ground made flat), `work` (`plough` = the field and the direction of its furrows, `drain` = water channels, `folk` = who works where: person, pose, x, y, direction). The land is not square: see `EXT` in `core.js` and `map/layout.py` |

## Directions

- Layout units are metres from the village point: x = east, y = north. In three.js, X = x and Z = -y.
- A building's `r` is its rotation in radians. Its front looks towards (sin r, -cos r) in east, north. `w` is the width along the front, `d` the depth.
- For people and vehicles, local +z is forward and local +x is the left side. Traffic keeps left.

## Common changes

- **Move one building:** edit its `x`, `y` (and `r`) in `b`, and the matching entry in `places`. Then run `python3 map/ground.py` to repaint the ground, map and relief. If the tour stops there, check its entry in `STOP`.
- **Move lanes, or redo the whole layout:** edit `map/layout.py`, run it, then run `ground.py`. This reshuffles the guessed houses and fields.
- **Signboards:** edit the text in `map/signs.py` and run it. Keep the board ids.
- **Voices:** the lines and the tools are in `~/Personal/khanpur-voice`, outside this project (7 GB). Change `lines.json`, delete the old file in `out/`, run `omni/.venv/bin/python omni/voices.py all <who>`, check the words with `omni/check.py`, then run `.venv/bin/python pack.py out` with the path of `site`. The chosen voices are `omni/cast/<who>.wav`; the old man was made older with `omni/older.py` and scored with `omni/age.py`. The model (OmniVoice) is not for business use. A person's own recording works too: save it as `<who>/<line>.wav` and run `pack.py`. Ask people before using their voice.
- **Remove "My house":** delete the entries `home`, `vado`, `jhampo`, `padoshi`, `vahan` and `khetar` from `b`, `home` from `places` and the pond with `"l": 1` from `waters`, and all of `nets`, in `village.json`, then run `ground.py`. The tour skips missing places by itself. To keep the house but not say whose it is, change only its name in `places`.
- **Walls and gates:** write them in `WALLS` in `map/layout.py`. Its last step joins every end that nearly touches another wall, gate or house, but never across a lane, and prints what it joined.

The scripts need `pip install numpy shapely opencv-python-headless pillow`, and `playwright` with Google Chrome for the signboards.

## Checking a change

- Serve `site/` and add these to the address: `?still` (no title screen, no motion), `&h=17.5` (hour, 0 to 24), `&x=&y=&r=` (where and which way), `&m=bullet`, `tractor` or `walk`, `&v=1` (view 0 to 2).
- `KH` in the console holds everything: `KH.ride`, `KH.places`, `KH.R.info.render`.
- Test all four quality levels: add `&q=low`, `medium`, `high` or `ultra`. `KH.LV` tells which one is on and how long one picture took (`ms`). Medium and Low have no `Post` and no `Mirror`.
- To see a very weak device, start Chrome with `--use-angle=swiftshader`.
- `NEED` in `look.js` was measured by drawing the same views at each level at two window sizes, many times before each `readPixels` (one at a time gives times that are too long). Measure again after making the picture heavier.
- After moving roads or buildings, let the full tour run once by scooter, Bullet, tractor and on foot, and check nobody gets stuck.
- After placing houses, people or vehicles: nothing may stand inside something else. Compare `KH.life.A` (`fix`), `KH.life.parked` and `KH.V.solids` in the console (`into` in `core.js` tells how far two rectangles reach into each other).
- After changing the deep sand: ride through it at 14 km/h (must be safe) and at full speed (must fall), with each person, on scooter and Bullet, with a passenger and with milk, then lift the bike and ride on.
- After changing a temple or the tank, walk in and out, ring the bell, climb up and down once, and open "Top view".
- After changing an action or a key: press each one, also where it is not possible (then it must tell how), and open the page at 320 x 454 and 1440 x 900.
- After changing the ride controls, check that nothing overlaps from 320 x 454 up to 1440 x 900, sideways phones too, on every vehicle and on foot.
- After changing voices or lines, ride once from the start on a fresh browser profile (the long welcome comes only on the first ride), give one lift, and try mute.
- After changing the game: one job of each kind by hand (the buffalo job with each person, and look at the hands and the bucket while milking), end the day, close the page in the middle of a job and continue, open a sent link on a device that has a game and on one that has none, and check that the free ride looks as before. Old saves must still open: when the save changes, raise `v` and let `clean` read the old one.
- After changing the boy, the girl, the uncle, a handlebar or the tractor's steering wheel, look at all of them on every vehicle, from behind and in "Rider's eyes", with the bars straight and turned fully both ways: the hands must stay on the grips.

## Small pictures for weak phones

`site/tex/s/` holds half-size copies of `surf`, `surf_n`, `crop`, `crop_a`, `leaf`, `leaf_a` and `ground`, used only on Low. If one of the big ones changes, make its small copy again (`leaf_a` also got more contrast, or trees look thin). `ground.py` does this for the ground.

## Not in this folder

The scripts that made the people, animals, vehicles, trees and wall textures, because they need about 1 GB of source scans. Their results are in `site/data/models.json`, `site/data/plants.json` and `site/tex/`.
