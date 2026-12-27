# The map of Bhabhar and Sanva

The ride covers 10.2 × 3.5 km: from Sanva and its fields in the west to the railway east of Bhabhar. All numbers are metres from the Bhabhar map point (71.59761 E, 24.07015 N): x = east, y = north.

## Build it again

```
pip install numpy shapely opencv-python-headless scikit-image pillow playwright
python3 map/bhabhar/layout.py      # about a minute  -> site/bhabhar/village.json
python3 map/bhabhar/ground.py      # 20 seconds      -> ground.webp, mask.png and relief.png in site/bhabhar/
python3 map/bhabhar/signs.py       # only after changing a signboard; needs Google Chrome
```

| File | Does |
| --- | --- |
| `cut.py`, `land.py` | cut the big downloads down to `data/`. Needed only to refresh the data |
| `roads.py` | clean road net; finds the lanes between houses |
| `houses.py` | real outlines to houses with a front, floors and a use |
| `yards.py` | yard walls, hedges, gates and everything that stands about |
| `seen.py` | houses that somebody has really seen: floors, colours, what a shop sells |
| `layout.py` | puts it together: landmarks, crossings, fields, trees, poles, tours |
| `ground.py` | paints the ground |
| `signs.py` | paints 125 signboards, once for phones and once sharper for computers |

## Real

| What | From | Licence |
| --- | --- | --- |
| Main roads, town streets, railway, big power towers | OpenStreetMap, and TomTom through [Overture Maps](https://overturemaps.org) (release 2026-12-16) | ODbL |
| Village roads | PMGSY GeoSadak, Ministry of Rural Development, 2022 | Government Open Data License – India |
| About 11,200 houses: place, size, direction | OpenStreetMap, Microsoft and Google outlines through Overture Maps | ODbL |
| Rough height of every house | Google Open Buildings 2.5D Temporal | CC BY 4.0 |
| 31,682 trees and their height | Meta and World Resources Institute, 2024, High Resolution Canopy Height Maps. Source imagery © 2016 Maxar | CC BY 4.0 |
| Field edges, ponds, colour of the ground | Copernicus Sentinel-2, pictures of 19 January and 15 December 2026 | free, "contains modified Copernicus Sentinel data 2026" |
| Spots of nagarpalika, hospitals, schools, post office, library, station, derasar, Jalaram and Ramji temples, petrol pump, substation, water tank, names of the bazaars; Sanva's gram panchayat and high school | Overture places (CDLA Permissive 2.0), OpenStreetMap, PMGSY list of public buildings | as named |

The Jalaram temple's mark lies on the edge of the road, so the temple stands 8 m west of it, on open ground.

## Worked out

- **Lanes of Sanva, Vaghpura, Abala and the old town:** no open map has them. They follow the middle of the gaps between the houses.
- **Crops:** which field is green, yellow or bare comes from how green it was on both dates. Mustard, cumin, wheat and castor are then guessed.

## Guessed

- How every building, temple, shop, board, wall and vehicle looks, also which houses are painted, bare brick or cement. All shop names are made up.
- Cow circle: seen in Street View (December 2025): the roofed platform with the white cow, the tall light, the wide tar without lines, the hospital and the market blocks behind it. Sizes are judged by eye.
- Tirupati Market: seen in Street View (November 2023): the cream market in three blocks, two rows of shutters under a wall that stands out, the earth square, two phone masts behind (one is built). How deep the blocks go is a guess.
- Lati bazaar: seen in Street View (November 2023): the carved stone gate, the stalls and trees west of it, the low shops east of it. The board on the real gate names a family; ours says only the name of the bazaar.
- Sanva: the main road from the turn-off to the pond, seen in Street View (November 2023 to February 2024): tin shed of the pan parlour, thorn scrub, the houses and shops along the road, gram panchayat with its outside stair and board, Mahadev temple with its tin roof, painted wall, round water tank, phone mast. The slogans on the wall are ours; the real wall carries adverts.
- Spots of the bus stand, the market gate, the Gayatri temple and the two gaushala gates.
- Sanva: the milk co-operative, the shrine by the pond, the inside of the Mahadev temple, and every house away from the main road.
- Railway: one track without wires, the platform, the gates and the trains, and the last 30 m of road up to the station.
- Yard walls, hedges, gates, charpoys, haystacks, handcarts, parked vehicles, speed breakers, painted slogans, street lamps and small poles.
- Thorn bushes, weeds and litter on open ground, and the buffaloes in the ponds.
- The insides of the temples and the people.

In `layout.py` every guessed landmark is marked `GUESS`. A guess is always made from the spot itself (`dice` and `chance` in `map/common.py`), so correcting one place leaves all others as they were.

## Still open

Ask the people from Bhabhar and Sanva. Never make these up.

- Photos: Bhabhar's bazaar, Tirupati Market crossing, bus stand, station, Jalaram temple; Sanva's other temples, pond and school. Until then their look is a guess.
- Where Sanva's milk co-operative really is; the look of its other temples (the map marks Momai Mata, Malan Ma, Sikotar and Goga Maharaj, away from the pictured road); whether its lanes are sand or paved (now: sandy).
- The right spots of the bus stand, market gate and Gayatri temple.
- How "Sanva" is written in Gujarati. સનવા is a guess.
- Whether the railway is electrified and double.

## Rules

- Google's maps and Street View may be looked at, but never traced, measured or saved into the project. Their terms don't allow it.
- No company's name, mark or phone number on a board.

## Refresh the data

Put the downloads in one folder and run `cut.py FOLDER`, then `land.py FOLDER`. Both also need `pyarrow`, `rasterio`, `pyproj` and `scipy`. They look for these files:

| File | What to put there |
| --- | --- |
| `geo/seg.parquet`, `bld.parquet`, `infra.parquet` | Overture themes transportation/segment, buildings/building and base/infrastructure, cut to 71.50–71.64 E, 24.04–24.10 N |
| `geo/pmroads.json`, `fac.json` | PMGSY GeoSadak roads and public buildings of the taluka, from [datameet/pmgsy-geosadak](https://github.com/datameet/pmgsy-geosadak) |
| `geo/ras/obt.json`, `obt2.npy` | Open Buildings 2.5D Temporal, height band, latest year, and the corner and grid of the cut |
| `geo/ras/trees.tif` | canopy height tile `123122301` cut to the same frame |
| `geo/ras/s2__2026011.tif`, `s2__2026121.tif` | Sentinel-2 L2A tile 42QYM, red, green, blue and near infrared, January and December |
