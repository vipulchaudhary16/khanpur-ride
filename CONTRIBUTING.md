# Working on the ride

One engine draws all villages. Everything that belongs to one place lies in its own folder, and the engine knows no village by name.

Plain ES modules and three.js r170 (`site/lib`). No packages, no build step. Most visitors open the ride on a phone from a WhatsApp link, so it has to stay small and light. Texts on the page are short and plain.

## How it fits together

- `site/js/` is the engine: sky, roads, houses, people, traffic, riding, sound, buttons.
- `site/khanpur/` and `site/bhabhar/` are the two worlds. Bhabhar and Sanva share one map, so they share one folder.
- `site/js/villages.js` lists the villages and which world each one is in. One world may hold several villages.
- `site/khanpur/index.html`, `site/bhabhar/index.html` and `site/sanva/index.html` are only the links to share: they carry the picture for WhatsApp and lead into the ride.
- `site/tex`, `site/data`, `site/snd`, `site/fonts`: what all villages use (ground and leaf pictures, people, animals, vehicles, trees, sounds, letters).
- `map/<world>/` makes the map of a world. `map/common.py` is shared.

### What a world folder holds

| File | Holds |
| --- | --- |
| `place.js` | where you start (`STARTS`), the tour (`tourFrom`), where it stops and looks (`STOP`: `at`, `look`, `tilt`), the edge of the map (`LIMITS`), names on the map (`RANK`, `ALWAYS_NAMED`, `WINDOWS`), people who ask for a lift and where they go (`WAIT`, `goals`), what a spot without a name is called (`zoneName`), how people live there (`zone`: `town`, `farm` or `gaushala`), the view from the tank (`TANK`), the icon of each place in the list (`KIND`), what the guide says only here (`TELL`), temples with a bell (`BELLS`) |
| `build.js` | landmarks that only this place has: one builder per type in `T`, what blocks the way there in `SOLID`, boards and other things beside the roads (`roadside`), what is seen from far away (`ALWAYS`, `FAR`), what is no building (`OPEN`), long things along the roads that are built once (`sides`) |
| `live.js` | only Khanpur: the village game "Live here" and the work in the fields, loaded through `LIVE` in `place.js`. Where it is missing, the button does not show |
| `people.js` | who stands around the landmarks, and what is parked there |
| `about.html` | what is real and what is guessed, shown in the settings |
| `village.json` | the layout: roads, houses, landmarks, trees, fields, ponds. Written by a script in `map/`; long lists are packed as base64 numbers |
| `ground.webp`, `mask.png`, `relief.png` | the painted ground, what grows where, and the depth of the ponds (red: depth, 85 per metre; green: how flat the land is). `ground_s.webp` is a smaller ground for weak phones |
| `signs.webp`, `signs.json` | all signboards in one picture, and where each one is. `signs_hd.webp` is a sharper copy for computers (`SHARP_SIGNS`) |
| `share.jpg` | the picture on the first screen and on WhatsApp, 1200 × 630 |

### Add a village

1. Make its layout. `map/khanpur/pack.py` is the short example (from a list of houses), `map/bhabhar/` the long one (from open maps). Both write through `map/common.py`. Then paint the ground and the signboards.
2. Copy `place.js`, `build.js`, `people.js` and `about.html` from the village that is most like it, and change them. A temple, school, dairy, panchayat or water tank is already in `site/js/buildings.js`; only what is special needs a builder.
3. Add a line in `site/js/villages.js`, a card in `site/index.html`, and a folder with `index.html` and `share.jpg` for the link.
4. Ride the tour (see "Checking a change").

A village on a map that is already there needs only step 3 and a start in `STARTS`, as Sanva does.

## The engine

| File in `site/js/` | Holds |
| --- | --- |
| `main.js` | the first screen, loading a village, the frame loop |
| `app.js` | what all parts share: the running ride `W`, what the device remembers, messages |
| `quality.js` | which picture level is on (`LV`, `q`), the speed check (`gauge`), and what is taken away when a device is slow: `tune()` and `lighten()` take pixels, then shapes, `less()` starts one level lower next time |
| `look.js` | the levels themselves (`LEVELS`: low, medium, high, ultra), choosing one for the device (`probe`, `choose`), and what makes the picture look real: skin, cloth, gold and fur (`BODY`), shade under feet and wheels (`Contact`), stones, far shadows and shade beside walls (`Wide`), reflections in the ponds (`Mirror`, sees layer 2), glow, soft corners and sun rays (`Post`) |
| `icons.js` | the icons (`svg[data-i]` gets its own from `ART`) and the small pictures of riders and vehicles in `site/ui/`, taken from the models of the game. Make them again if a model changes |
| `ui.js`, `maps.js`, `go.js` | buttons, keys, handlebar, pedals and dial, the time in Gujarat (`hourThere`, always UTC + 5:30); the small and the big map; tour, "ride for me" and where a village starts |
| `core.js` | loading, sky and light by hour (`Sky.set`, 0 to 24; `uNight` is how much it is night), haze, shadows, ground height `H(x, y)`, water depth `depth(x, y)`, size of the map `EXT` |
| `world.js` | land, roads (`Roads`: `near`, `at`, `pos`, `ground`), water, fields, trees, poles |
| `town.js` | loads the houses square by square (80 m) around the rider; far houses as plain blocks (`Shapes`), which have to look like the real ones from the tank and in "Top view" |
| `worker.js`, `chunk.js` | build one square in the background: houses, yards, railway, boards. Without a worker the page does it itself |
| `mesher.js`, `parts.js` | the drawing tools (`Mesher`), and the parts that buildings are made of: windows, doors, stairs, domes, railings |
| `buildings.js` | buildings that any village can have, one builder per type (`T.mandir`, `T.school`, `T.dairy` …). `FEET` collects floors, walls, bells and the tank for people on foot. Solids marked `ride` stop only vehicles, `foot` only walkers, `thin` don't block the camera on foot |
| `street.js`, `yard.js` | shops and houses in rows, by trade; yard walls, hedges, gates, charpoys, hay, handcarts |
| `roadside.js` | things beside the roads: boards on posts, milestones, kerbs, bridges |
| `train.js` | track, platform, gates, trains (only where the layout has a `rail`) |
| `chart.js` | draws the map |
| `life.js` | people, animals, traffic, birds. Crowd and traffic move along with the rider. `settle` (only where `place.js` says `SETTLE`) moves every parked vehicle, person and animal at the landmarks to the nearest free place, so that nothing stands inside something else; give `in: 1` to somebody who belongs inside (the shopkeeper). `free` is for a vehicle on no road |
| `ride.js` | speeds and handling (`SPEC`), collisions (`Solids`), finding the way (`Ways`), self-riding (`steerAuto`), way out of a yard on foot (`toWay`), cameras |
| `hero.js` | the boy and the girl who ride and walk: shape, clothes, walk (`cyc` = metres per stride, `pace` = walking speed) and how they sit on each vehicle. `setWho` in `ride.js` puts them on. They wear no helmet, so that you can see them. The girl's cloth is made in `girlBody` (`skirt`, `odhni`, `over`, then her ornaments); `drape` swings the ghaghro on its own ten bones and keeps the legs inside. `seat` is the shape on a vehicle, with the hands closed round the grips (`fist`), `away` marks the sleeves left out in "Rider's eyes", and `holding` bends the arms so that the hands stay on the bars at any turn |
| `foot.js` | getting down and on, bells, the tank climb (`toStair` walks there by itself, then `climb`, `aloft`, `descend`), the view from above (`topView`, `zoomTop`), lifts. `acts()` lists the buttons that fit right now |
| `dash.js` | speedometers, the tractor's gauges and the mirrors in the driver's view. Mirrors show the road only on High and Ultra |
| `keys.js` | every action: its name, how it is done by touch, its key. The page "What you can do" (`#keysS`) and the keyboard both read this list; what a key does is in `RUN` in `ui.js`, under the same id. A new action needs a line here, an entry in `RUN`, and one in `KEYED` if it is a button above the pedals |
| `sand.js` | deep sand: how shaky the bike gets (`shake`), falling (`tip`, `thrown`), lifting it (`raise`, `lifting`), dust (`Dust`). `deep` in `SPEC` (`ride.js`) is the fastest speed in it, `deepAt` in `world.js` says how deep it is, `rise` in `hero.js` makes the clip `up` (getting up from the ground). About 14 km/h is safe, 18 is not. The tractor, walkers and "Ride for me" never fall |
| `uncle.js` | the uncle: made from the villager `man` (shape in `body`, hair and moustache in `headHair`), with the tools of `hero.js`. The shirt below the waist is made anew (`spot`, `hem`) and moves with the legs under it. Add another person the same way: a file that returns `pack(...)`, one name in `hero` in `hero.js` and in `WHO` in `ui.js`, buttons `data-w` (two places), `ui/<who>.webp` and `ui/walk-<who>.webp`, footsteps in `tread`, and the voices `ask_<who>` and `thanks_<who>` (`calls` in `foot.js`) |
| `bullet.js`, `auto.js`, `pose.js` | shapes of the Bullet, auto-rickshaw and chhakdo; extra poses for people: raised hand, ringing, sitting behind, weeding, digging, picking. A new pose must also go into the list of left-out poses in `jointsOf` in `hero.js`, or the riders' joints go wrong |
| `talk.js` | who talks and when: the guide (`start`, `near`) and people who want a lift (`person`). Recordings lie in `site/<world>/voice/<man, dada, woman or guide>/<line>.m4a`; `list.json` there says which exist. A missing one stays silent. The rest of the sound goes quieter meanwhile (`duck`) |
| `sound.js` | every other sound. No steady hiss on a vehicle (air, tyres, wind) and little noise in the engines: Vipul heard it as radio noise. No chirping small birds either, he found them too noisy: only a soft dove now and then (`dove`) |

Directions:

- Layout units are metres from the middle of the place: x = east, y = north. In three.js, X = x and Z = -y.
- A building's `r` is its rotation in radians. Its front looks towards (sin r, -cos r) in east, north. `w` is the width along the front, `d` the depth.
- For people and vehicles, local +z is forward and local +x is the left side. Traffic keeps left.

The code is formatted with Prettier (`--print-width 160 --single-quote --arrow-parens avoid --trailing-comma all`), the Python scripts with `ruff format` (line length 160, quotes kept).

## Common changes

- **Real photos have arrived:** change the builder of that landmark in the `build.js` of its world, or its colours at the top of the file, and its board in `signs.py`. Then correct `about.html` and the README in `map/`.
- **A house or shop in Bhabhar or Sanva has been seen:** give it a line in `map/bhabhar/seen.py` (floors, size, colours, what the shop sells, its board), run `layout.py`, then `ground.py`. Every guess is tied to its spot, so only that house changes and the rest stays as it was.
- **Move or add a landmark in Khanpur:** see `map/khanpur/README.md`.
- **Move or add a landmark in Bhabhar or Sanva:** change its `mark(...)` line in `map/bhabhar/layout.py`, run it, then `ground.py`. It prints a warning if something stands on a road.
- In both cases, check `STOP` in `place.js` if the tour stops there.
- **Signboards:** edit the text in the `signs.py` of that world and run it. Keep the board ids.
- **Sounds:** see `sound/README.md`.

## Small pictures for weak phones

`site/tex/s/` holds half-size copies of `surf`, `surf_n`, `crop`, `crop_a`, `leaf` and `leaf_a`, used only on Low. If one of the big ones changes, make its small copy again (`leaf_a` also got more contrast, or trees look thin). `ground.py` makes the small ground of each world.

## Checking a change

Serve `site/` (see `README.md`) and add these to the address:

| Address | Does |
| --- | --- |
| `?at=sanva` | opens a village without the first screen |
| `&still` | no title screen, one picture, no motion. `step(0.05)` and `draw()` from `js/main.js` move on by hand |
| `&h=17.5` | hour, 0 to 24 |
| `&q=low`, `medium`, `high`, `ultra` | picture level |
| `&x=&y=&r=` | where you stand and which way you look |
| `&m=bullet`, `tractor`, `walk` | how you go |
| `&v=1` | view 0 to 2 |

- `KH` in the console holds everything: `KH.ride`, `KH.places`, `KH.R.info.render`.
- Test all four picture levels. `KH.LV` tells which one is on and how long one picture took (`ms`). Medium and Low have no `Post` and no `Mirror`. To see a very weak device, start Chrome with `--use-angle=swiftshader`.
- `NEED` in `look.js` was measured by drawing the same views at each level at two window sizes, many times before each `readPixels` (one at a time gives times that are too long). Measure again after making the picture heavier.
- After changing the ride controls, check that nothing overlaps from 320 x 454 up to 1440 x 900, sideways phones too, on every vehicle and on foot.
- After changing voices or lines, ride once from the start on a fresh browser profile (the long welcome comes only on the first ride), give one lift, and try mute.
- A change in the engine touches all villages: look at all three.
- After moving roads or buildings, let the full tour run once by scooter, Bullet, tractor and on foot, in Bhabhar's world from both starts, and check that nobody gets stuck.
- After changing a temple, the station or a tank, walk in and out, ring the bell, climb up and down once, and open "Top view".
- After changing the deep sand: ride through it at 14 km/h (must be safe) and at full speed (must fall), with each person, on scooter and Bullet, with a passenger and with milk, then lift the bike and ride on.
- After changing an action or a key: press each one, also where it is not possible (then it must tell how), and open the page at 320 x 454 and 1440 x 900.
- After changing the game: one job of each kind by hand (the buffalo job with each person, and look at the hands and the bucket while milking), end the day, close the page in the middle of a job and continue, open a sent link on a device that has a game and on one that has none, and check that the free ride looks as before. Old saves must still open: when the save changes, raise `v` and let `clean` read the old one.
- After changing the boy, the girl, the uncle, a handlebar or the tractor's steering wheel, look at all of them on every vehicle, from behind and in "Rider's eyes", with the bars straight and turned fully both ways: the hands must stay on the grips.
- Keep a phone view under about 180 draw calls and 800,000 triangles (`KH.R.info.render`; on High and Ultra `KH.post.info`). Bhabhar's bazaar comes closest to that. The number leaves out the shadows, which cost up to 250,000 more.

## Real and guessed

What is real, seen in photos or guessed is listed in `map/khanpur/README.md` and `map/bhabhar/README.md`, with sources and licences; the sounds are in `sound/README.md`.

- Never make up facts about a village. Ask the people who live there. What is not known stays marked as a guess, also in `about.html`.
- Look only at Google Maps and Street View: never save their pictures into the project, trace the map or measure positions from them.
- No company adverts, marks or phone numbers on boards. Shop names are made up.
- All credits in the settings must stay. The licences ask for them.

## Still open

The open questions about the villages are in the two READMEs in `map/`. Besides those:

- How it runs on a real phone. It has only been tested at phone size in a computer browser.
- The project has no licence file. Without one, others may look at the code but not reuse it.

## Not in this folder

- The scripts that made the people, animals, vehicles, trees and wall textures, because they need about 1 GB of source scans. Their results are in `site/data/models.json`, `site/data/plants.json` and `site/tex/`.
- The map and sound downloads. The guides in `map/bhabhar` and `sound` say where to get them.
