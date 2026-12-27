"""What has really been seen in Bhabhar and Sanva: on a photo, in Street View, or told by somebody who lives there.

The open map knows where a house stands, how big it is and roughly how high. All the rest of a house is guessed until it has a
line here. A line changes only its own house: everything around stays as it was. Landmarks are not in this list, they have
their own lines in layout.py and their own look in site/bhabhar/build.js.

    dict(x=-64, y=190, f=2, trade='kapad', wall=(238, 190, 196)),  # corner of Lati bazaar

  x, y     metres, as everywhere; the house nearest to this spot is meant
  f        floors
  t        kind of building: ghar juno flats tall (houses), pucca tiled kuti (small ones), dukan (shop), godown market shed patra,
           arcade (block of shops with galleries), clinic (white frame, blue glass)
  trade    what the shop sells: a name from TRADE in layout.py; 'bandh' = shutter down
  front    where the front looks: 0 north, 90 east, 180 south, 270 west
  w, d     metres along the front, metres from front to back
  wall, trim, band, col   colours: wall, edges, painted foot of the wall, doors
  board    its own signboard, painted by signs.py. Made-up names only: no real company, no phone number
  row      several shops under one roof, from left to right as seen from the street: [dict(w=4, trade='kirana'), dict(w=3.5, trade='cha')]
  gone     True: nothing stands there (any more)
  new      True: the open map lacks this house; give w, d and front as well
"""

SEEN = [
    # behind the cow circle, Street View of December 2025: a white hospital with blue glass, then a cream market round three sides of
    # a yard, its top floor still open; kiosks before the hospital. On the spot of the two shops stands a waiting shelter
    dict(x=-763.2, y=262.9, t='clinic', f=3, front=258, wall=(244, 245, 245), band=(84, 90, 97)),
    dict(x=-760.2, y=235.2, t='arcade', f=3, front=270, wall=(242, 233, 208), trim=(218, 205, 122)),
    dict(x=-761.0, y=209.2, t='arcade', f=3, front=251, wall=(242, 233, 208), trim=(218, 205, 122)),
    dict(x=-741.8, y=242.0, t='arcade', f=3, front=258, wall=(242, 233, 208), trim=(218, 205, 122)),
    dict(x=-778.1, y=264.6, front=258, w=5.2, d=2.8, row=[dict(w=2.6, trade='cha'), dict(w=2.6, trade='farsan')]),
    dict(x=-792.9, y=237.4, gone=True),
    dict(x=-793.1, y=240.9, gone=True),
    dict(x=-788.1, y=278.4, gone=True),  # a tea stall under a tarpaulin, see THINGS
    dict(x=-874.8, y=301.2, t='ghar', f=2, w=11, d=7.5, wall=(238, 230, 204)),  # behind the snack stall, half hidden by trees
    # Lati bazaar, Street View of November 2023: behind the stone gate low shops with tin roofs along the lane, most of them shut early
    dict(x=-71.2, y=180.3, gone=True),
    dict(x=-67.7, y=180.5, gone=True),
    dict(x=-56.9, y=172.8, t='shed', f=1),
    dict(
        x=-73.2,
        y=160.6,
        new=True,
        t='dukan',
        f=1,
        front=266,
        w=14,
        d=5.5,
        row=[dict(w=3.5, trade='bandh'), dict(w=3.5, trade='bandh'), dict(w=3.5, trade='lokhand'), dict(w=3.5, trade='bandh')],
    ),
    # east side of the bazaar road at Tirupati Market
    dict(x=-115.7, y=50.1, t='dukan', f=2, row=[dict(w=3.3, trade='garage'), dict(w=3.6, trade='mobile')], wall=(196, 184, 168)),
    dict(x=-114.5, y=57.4, new=True, t='dukan', f=2, w=6.6, d=8, front=270, row=[dict(w=3.3, trade='bandh'), dict(w=3.3, trade='darji')], wall=(186, 178, 168)),
    dict(x=-113.8, y=78.9, t='ghar', f=3, wall=(170, 104, 80)),
    dict(x=-116.2, y=86.3, t='dukan', f=2, wall=(240, 206, 196)),
    # Sanva's main road, Street View of November 2023 to February 2024, from the turn-off to the pond
    dict(x=-6331.4, y=-1513.9, t='patra', w=8.5, d=4.2, front=0),  # tin shed of the pan parlour under the trees
    dict(x=-6399.5, y=-1235.5, new=True, t='dukan', f=1, w=3.2, d=3, front=255, trade='kirana', wall=(236, 170, 176)),
    dict(x=-6420.5, y=-1216.2, t='tiled', f=1, front=75, wall=(244, 240, 230)),
    dict(x=-6423.1, y=-1143.2, t='pucca', f=1, front=245, wall=(246, 240, 214), col=(30, 140, 92)),
    dict(x=-6447.4, y=-1118.0, t='shed', f=1),
    dict(x=-6483.0, y=-1115.4, gone=True),
    dict(x=-6489.0, y=-1101.5, new=True, t='juno', f=1, w=15, d=5, front=62, wall=(150, 112, 92)),
    dict(x=-6496.5, y=-1088.5, new=True, t='pucca', f=1, w=7.5, d=6, front=65, wall=(236, 234, 230)),
    dict(
        x=-6499.5,
        y=-1079.5,
        new=True,
        t='dukan',
        f=1,
        w=6.4,
        d=4.2,
        front=70,
        row=[dict(w=3.2, trade='bandh'), dict(w=3.2, trade='kirana')],
        wall=(232, 176, 70),
    ),
    dict(x=-6486.6, y=-1056.0, t='tiled', f=1, front=255, wall=(248, 242, 216)),
    dict(x=-6512.0, y=-1032.9, t='tiled', f=1, wall=(150, 110, 88)),
    dict(x=-6526.8, y=-987.4, t='pucca', f=1, wall=(248, 236, 216)),
    dict(x=-6483.8, y=-984.8, t='pucca', f=1, front=260, wall=(238, 190, 196)),
    dict(x=-6478.4, y=-956.7, t='tall', f=2, wall=(238, 200, 190)),
    dict(x=-6505.4, y=-943.4, gone=True),
    dict(x=-6506.5, y=-929.5, new=True, t='tall', f=2, w=10, d=8, front=75, wall=(182, 116, 90), trim=(244, 240, 230)),
    dict(x=-6495.1, y=-873.0, t='juno', f=1, front=100, wall=(226, 226, 220)),
    # at the bend: a cream house of two floors with shutters, a row of low shops, across the road the panchayat (layout.py)
    dict(x=-6487, y=-863, new=True, t='tall', f=2, w=14, d=8, front=84, wall=(248, 226, 188), trim=(150, 92, 72)),
    dict(
        x=-6482,
        y=-844.5,
        new=True,
        t='dukan',
        f=1,
        w=10.8,
        d=4.6,
        front=62,
        row=[dict(w=3.6, trade='bandh'), dict(w=3.6, trade='kirana'), dict(w=3.6, trade='cha')],
        wall=(206, 220, 206),
    ),
    dict(x=-6445.8, y=-859.6, gone=True),
    dict(x=-6443.5, y=-849.5, new=True, t='ghar', f=2, w=9, d=9, front=265, wall=(228, 232, 178)),
    # the long grey concrete building before the temple, brown steel shutters
    dict(x=-6463, y=-822.5, new=True, t='dukan', f=1, w=14.4, d=6, front=135, row=[dict(w=3.6, trade='bandh')] * 4, wall=(172, 168, 160)),
    dict(x=-6472.5, y=-808.5, gone=True),  # here stands the Mahadev temple, see layout.py
    dict(x=-6513.6, y=-810.3, t='juno', f=1, wall=(170, 108, 92)),
]

# The same for roads: the road nearest to x, y, over its whole length. Correct the roads of an area before its houses: a wider road
# moves the houses beside it, and the guessed lanes nearby are worked out again.
#
#     dict(x=-91, y=120, w=7, k='cc'),  # bazaar road, paving blocks
#
#   w     metres wide, without the sand beside it
#   k     what it is made of: hwy (tar with lines), rural and village (tar), cc (paving blocks or concrete), lane (sand), dirt (earth)
#   kerb  a kerb with lamps down the middle: from where to where, once for each stretch between two openings
#   gone  True: a guessed lane that is not there
#   to    all this only up to here; beyond it the road is as it was
ROADS = [
    # the highway through the town: open at the Vav road and at the road to the station, plain again after the bus stand
    dict(x=100, y=240, w=14, kerb=[((-722, 298), (-78, 192)), ((12, 216), (262, 281)), ((302, 293), (880, 444))], to=(892, 447)),
    # the bazaar road from Lati to Tirupati Market and on: trodden earth, no paving to be seen
    dict(x=-125, y=53, k='lane'),
    dict(x=-82, y=150, k='lane'),
    # Sanva's main road: one lane of worn, dusty tar
    dict(x=-6442, y=-1155, w=3.8, k='village'),
    dict(x=-6459, y=-865, gone=True),  # a guessed lane; there stands the panchayat
]

# Ground that has been seen: inside this ring of corners nothing is guessed any more, no field, yard, seller or bush. Rings may lie over
# each other. What stands there comes from the lists here; the trees which the map of heights knows stay.
#
#     dict(ring=[(-821, 339), (-800, 334), (-797, 372)], trees=1.2, bushes=5),
#
#   clear=True      take away the trees which the map of heights knows there, they are written down below with their right place
#   trees, bushes   how many small trees (3 to 6 m) and how many bushes on 100 square metres; without them it is bare
#   tall            how high the bushes are, in metres; without it 1.5 to 3
#   edge            how near to a road the bushes may grow, in metres from its edge; without it 2.4
#   earth           colour of the ground, red green blue as in EARTH
EARTH = (164, 136, 110)
# Sanva's main road, from the turn-off to the pond, a point about every 20 m (the line of the open map)
SANVA = [
    (-6333, -1497), (-6338, -1478), (-6344, -1458), (-6349, -1439), (-6355, -1420), (-6360, -1401), (-6366, -1381), (-6371, -1362), (-6376, -1343),
    (-6382, -1324), (-6387, -1304), (-6393, -1285), (-6399, -1266), (-6404, -1247), (-6408, -1227), (-6415, -1208), (-6423, -1190), (-6432, -1172),
    (-6442, -1155), (-6452, -1137), (-6461, -1120), (-6471, -1103), (-6482, -1086), (-6490, -1068), (-6497, -1049), (-6501, -1029), (-6504, -1010),
    (-6503, -990), (-6502, -970), (-6498, -950), (-6494, -931), (-6487, -912), (-6480, -893), (-6474, -874), (-6466, -856),
]  # fmt: skip


def verge(a, b, side, near, far, **k):
    """strips beside that road from point a to point b: side 1 = west, -1 = east; from near to far metres off its middle"""

    def at(t):
        i = min(int(t), len(SANVA) - 2)
        (x, y), (u, v) = SANVA[i], SANVA[i + 1]
        n = ((u - x) ** 2 + (v - y) ** 2) ** 0.5
        return x + (u - x) * (t - i), y + (v - y) * (t - i), -(v - y) / n * side, (u - x) / n * side

    t = [a + (b - a) * i / 4 for i in range(5)]
    for p, q in zip(t, t[1:]):
        x, y, m, n = at(p)
        u, v, g, h = at(q)
        yield dict(edge=0.9, ring=[(x + m * near, y + n * near), (u + g * near, v + h * near), (u + g * far, v + h * far), (x + m * far, y + n * far)], **k)


LAND = [
    # cow circle, south-east: the wide dusty ground before the hospital and the market, and the yard of the market
    dict(
        ring=[
            (-801, 305),
            (-745, 290),
            (-748, 279),
            (-770, 277),
            (-772, 246),
            (-773, 226),
            (-747, 226),
            (-747, 214),
            (-775, 214),
            (-777, 196),
            (-808, 190),
            (-807, 293),
        ],
        earth=EARTH,
        clear=True,
    ),
    # north side: bare earth along the road, behind it the thicket of a garden, a gate in the middle, further east fewer trees
    dict(ring=[(-905, 336), (-740, 304), (-690, 294), (-690, 318), (-740, 332), (-800, 345), (-905, 352)], earth=EARTH),
    dict(ring=[(-905, 347), (-838, 334.5), (-833, 346), (-836, 352), (-905, 366)], trees=1.2, bushes=16, tall=3.4),
    dict(ring=[(-905, 366), (-836, 352), (-836, 385), (-905, 398)], trees=2.4, bushes=5, tall=3),
    dict(ring=[(-823.5, 337.5), (-812, 333.5), (-799, 331), (-797, 346), (-823, 352)], trees=1.6, bushes=20, tall=3.6),
    dict(ring=[(-823, 352), (-797, 346), (-797, 378), (-822, 384)], trees=2.6, bushes=6, tall=3),
    dict(ring=[(-797, 340), (-740, 330), (-740, 362), (-797, 372)], trees=0.6, bushes=2.4),
    # south-west: open ground with rubble, then thorn scrub
    dict(ring=[(-821, 298), (-821, 190), (-848, 190), (-852, 245), (-862, 275), (-857, 321), (-822, 314)], earth=EARTH),
    dict(ring=[(-846, 190), (-850, 245), (-856, 270), (-900, 262), (-900, 190)], trees=2.2, bushes=16, tall=3.9),
    dict(ring=[(-856, 270), (-855, 300), (-862, 311), (-900, 311), (-900, 262)], trees=2.6, bushes=16, tall=3.9),
    # Lati bazaar: trodden earth on both sides of the gate
    dict(ring=[(-108, 172), (-60, 177), (-62, 184), (-108, 181)], earth=EARTH, clear=True),
    dict(ring=[(-108, 158), (-87, 158), (-87, 173), (-108, 173)], earth=EARTH, clear=True),
    # Tirupati Market: the trodden square between the blocks
    dict(ring=[(-160, 37), (-124, 37), (-124, 71), (-160, 71)], earth=EARTH, clear=True),
    # Sanva, the turn-off: thorn scrub on both corners of the village road, trodden earth before the pan parlour
    dict(ring=[(-6343, -1492), (-6420, -1497), (-6414, -1462), (-6350, -1455)], clear=True, trees=0.7, bushes=18, tall=2.8),
    dict(ring=[(-6322, -1490), (-6290, -1491), (-6290, -1470), (-6326, -1465)], clear=True, trees=0.6, bushes=18, tall=2.8),
    dict(ring=[(-6356, -1505), (-6306, -1504), (-6306, -1511), (-6356, -1512)], earth=EARTH),
    dict(ring=[(-6326, -1512), (-6300, -1511), (-6300, -1532), (-6326, -1530)], trees=1.6, bushes=9, tall=3),
    dict(ring=[(-6386, -1510), (-6342, -1512), (-6342, -1520), (-6386, -1524)], trees=0.8, bushes=8, tall=2.6),
    # open ground with rubbish and low scrub, east of the first houses
    dict(ring=[(-6402, -1231), (-6368, -1236), (-6362, -1186), (-6412, -1183)], earth=EARTH, trees=0.15, bushes=4, tall=1.4),
    *verge(0, 10, 1, 2.6, 13, trees=0.35, bushes=13, tall=2.2),
    *verge(0, 9, -1, 2.6, 13, trees=0.35, bushes=13, tall=2.2),
    *verge(10, 13, 1, 2.6, 9, trees=0.9, bushes=30, tall=3),
    *verge(9.5, 12.4, -1, 2.6, 8, bushes=38, tall=2.8),
    *verge(15.6, 18, 1, 2.6, 9, trees=0.8, bushes=28, tall=2.8),
    *verge(17.2, 20.4, 1, 2.6, 6, bushes=32, tall=2.2),
    *verge(18, 20.6, -1, 2.6, 6, trees=0.5, bushes=32, tall=2.2),
    *verge(20.4, 22.6, -1, 2.6, 8.5, trees=1.2, bushes=42, tall=3.4),
    *verge(23.6, 25.6, -1, 2.6, 15, trees=0.6, bushes=30, tall=2.8),
    *verge(23.8, 25, 1, 2.6, 8, trees=1.2, bushes=28, tall=2.8),
    *verge(26.6, 28.6, -1, 2.6, 14, trees=0.3, bushes=34, tall=2.2),
    # behind the painted wall by the pond
    dict(ring=[(-6482, -796), (-6500, -771), (-6508, -757), (-6494, -752), (-6478, -778)], trees=2, bushes=15, tall=3.4),
]

# What stands on such ground: one line each, with front as for houses.
#
#     dict(t='laari', x=-789, y=291, front=300, q=4),  # hot snacks
#
#   t   laari (seller's cart; q: 4 5 hot snacks, 6 tea, 7 cane juice; 128 more puts a big umbrella over it), umbrella, stall (shed of
#       poles and tarpaulin; q % 3: 0 snacks and fruit, 1 clothes, 2 tea), bench (q from 200: with an advert), hoarding (q: board hoard0
#       to hoard2 of signs.py, 3 = torn off), rubble, bricks, gravel, sand, heap, litter, tyres, logs, dp (transformer), trough, net
#       (6 m of green netting), irongate, bougain (bougainvillea), cattle, goats, or a parked vehicle: van pickup car jeep bike scooter
#       rick chhakdo tractor truck
#   q   which kind of it or which colour, 0 to 255; without it the dice decide
#
#     dict(t='tree', x=-814, y=341, h=10, q=0),  # a tree: how high; q: 0 thorny and flat, 1 broad, 2 slender, 3 banyan
#     dict(t='bush', x=-787, y=246, h=2, q=5),  # q: 0 wide, 1 high, 2 3 slim and grey; 4 5 as 0 1, but dusty and dark
THINGS = [
    # cow circle, the corner between the two roads
    dict(t='laari', x=-797.5, y=287.5, front=250, q=132),
    dict(t='laari', x=-790.5, y=283.5, front=235, q=15),
    dict(t='stall', x=-782.5, y=279.5, front=250, q=5),
    dict(t='bougain', x=-771.5, y=282.5, q=1),
    dict(t='tree', x=-781.5, y=266, h=11.5, q=1),
    dict(t='tree', x=-775.5, y=274, h=5.4, q=2),
    dict(t='tree', x=-767.5, y=284.5, h=4.8, q=1),
    dict(t='tree', x=-783, y=238.5, h=5, q=0),
    dict(t='bush', x=-787.5, y=247.5, h=2.1, q=2),
    dict(t='bush', x=-794, y=257, h=1.2, q=3),
    dict(t='bush', x=-800.5, y=224.5, h=0.9, q=3),
    dict(t='bush', x=-794.5, y=227.5, h=1.0, q=2),
    dict(t='pickup', x=-794, y=294.5, front=290, q=0),
    dict(t='rick', x=-786.5, y=296, front=300, q=1),
    dict(t='scooter', x=-794.5, y=278, front=200, q=0),
    dict(t='bike', x=-790.5, y=278.5, front=230, q=1),
    # before the hospital and the market: cars, and the white vans that wait for passengers
    dict(t='car', x=-789, y=272, front=82, q=4),
    dict(t='car', x=-785.5, y=257, front=305, q=4),
    dict(t='car', x=-795.5, y=251, front=330, q=0),
    dict(t='van', x=-801.5, y=268.5, front=110, q=0),
    dict(t='van', x=-800.5, y=264.6, front=113, q=1),
    dict(t='van', x=-802, y=255.5, front=95, q=4),
    dict(t='van', x=-803.5, y=245.5, front=176, q=2),
    dict(t='van', x=-801.5, y=214, front=4, q=0),
    dict(t='stall', x=-785, y=243.5, front=262, q=13),
    dict(t='trough', x=-784.5, y=226.5, front=270),
    dict(t='litter', x=-801, y=221, q=30),
    dict(t='litter', x=-799.5, y=223.5, q=77),
    dict(t='gravel', x=-798.5, y=220, q=1),
    dict(t='litter', x=-791, y=230, q=140),
    dict(t='cattle', x=-799.5, y=206.5, front=250, q=0),
    dict(t='litter', x=-790, y=262, q=9),
    dict(t='litter', x=-796, y=281, q=17),
    dict(t='litter', x=-787, y=290, q=51),
    dict(t='dp', x=-779, y=190.5, front=275),
    # north side: netting, gate, benches before the thicket, hoardings
    *[dict(t='net', x=-839.5 - 5.9 * i, y=332.2 + 1.15 * i, front=191, q=i) for i in range(7)],
    dict(t='irongate', x=-828.5, y=343, front=191),
    dict(t='bench', x=-822.3, y=334.6, front=196, q=210),
    dict(t='bench', x=-816.4, y=332.6, front=190, q=221),
    dict(t='bench', x=-812.4, y=331.6, front=194, q=233),
    dict(t='heap', x=-819.3, y=335.2, q=4),
    dict(t='litter', x=-809, y=331, q=22),
    dict(t='litter', x=-803, y=329.4, q=75),
    dict(t='tree', x=-822.5, y=349, h=11, q=1),
    dict(t='tree', x=-805.5, y=337.5, h=8.5, q=0),
    dict(t='tree', x=-798, y=343, h=8, q=1),
    dict(t='hoarding', x=-791.4, y=330.2, front=192, q=3),
    dict(t='hoarding', x=-785.2, y=329, front=192, q=0),
    dict(t='hoarding', x=-779, y=327.8, front=192, q=1),
    # south-west: a big snack stall, a kiosk, rubble, stray cattle, a lorry
    dict(t='stall', x=-851, y=314, front=11, q=48),
    dict(t='laari', x=-844.3, y=315, front=11, q=3),
    dict(t='laari', x=-859.5, y=318, front=11, q=5),
    dict(t='bike', x=-856, y=316.6, front=60, q=0),
    dict(t='rubble', x=-838, y=294, front=20, q=3),
    dict(t='rubble', x=-844.5, y=282, front=80, q=6),
    dict(t='rubble', x=-851, y=279, front=140, q=1),
    dict(t='rubble', x=-857, y=276, front=200, q=7),
    dict(t='rubble', x=-841, y=268, front=200, q=7),
    dict(t='gravel', x=-836, y=250, q=2),
    dict(t='cattle', x=-832.5, y=284, front=80, q=1),
    dict(t='cattle', x=-826, y=262, front=30, q=5),
    dict(t='litter', x=-829, y=300, q=12),
    dict(t='litter', x=-833, y=268, q=40),
    dict(t='truck', x=-829, y=226, front=2, q=0),
    # Lati bazaar, west of the gate: a food counter, behind it an eating place under a tarpaulin and big trees
    dict(t='stall', x=-90, y=178.5, front=8, q=3),
    dict(t='stall', x=-97.5, y=173.5, front=5, q=2),
    dict(t='bench', x=-94, y=176.8, front=5, q=0),
    dict(t='tree', x=-92.5, y=174.5, h=6, q=2),
    dict(t='tree', x=-97, y=167.5, h=10.5, q=1),
    dict(t='tree', x=-104.5, y=169, h=11.5, q=1),
    dict(t='tree', x=-91.5, y=163, h=9, q=0),
    dict(t='van', x=-96.5, y=181, front=95, q=2),
    dict(t='bike', x=-88.5, y=174.6, front=20, q=1),
    dict(t='litter', x=-86.2, y=180.6, q=30),
    dict(t='heap', x=-88, y=176, q=4),
    # east of it: fruit and vegetable carts, a stall under a blue tarpaulin
    dict(t='laari', x=-74.5, y=179.5, front=350, q=1),
    dict(t='laari', x=-71, y=178.6, front=10, q=2),
    dict(t='stall', x=-66, y=180.5, front=355, q=1),
    dict(t='litter', x=-76.5, y=176, q=77),
    dict(t='litter', x=-79, y=182, q=12),
    # Lati bazaar, north side of the highway: a line of stalls under cloth, a flat thorn tree, handcarts
    dict(t='stall', x=-116, y=211, front=180, q=3),
    dict(t='stall', x=-108, y=211.5, front=180, q=48),
    dict(t='stall', x=-99, y=211, front=180, q=5),
    dict(t='stall', x=-90, y=211, front=180, q=4),
    dict(t='stall', x=-78, y=211.5, front=180, q=7),
    dict(t='stall', x=-69, y=211.5, front=180, q=6),
    dict(t='tree', x=-104, y=217, h=7.5, q=0),
    dict(t='laari', x=-62, y=208, front=180, q=1),
    dict(t='litter', x=-94, y=206, q=12),
    # Tirupati Market: stalls under cloth before the middle block, motorcycles, rubbish
    dict(t='stall', x=-131.5, y=62.5, front=90, q=3),
    dict(t='stall', x=-131.5, y=67, front=90, q=48),
    dict(t='bike', x=-137, y=66, front=120, q=0),
    dict(t='bike', x=-139, y=43.5, front=20, q=1),
    dict(t='litter', x=-131, y=45, q=12),
    dict(t='litter', x=-134, y=40, q=30),
    # Sanva, the turn-off: thorn trees over the pan parlour, a water tanker, motorcycles
    dict(t='tree', x=-6324.5, y=-1513.5, h=8, q=0),
    dict(t='tree', x=-6340, y=-1512.5, h=8.5, q=1),
    dict(t='tree', x=-6345.5, y=-1486, h=6.5, q=0),
    dict(t='tractor', x=-6334.5, y=-1507.6, front=85, q=0),
    dict(t='tanker', x=-6340.2, y=-1507.9, front=265, q=1),
    dict(t='bench', x=-6326.8, y=-1511.4, front=0, q=0),
    dict(t='bike', x=-6323.5, y=-1508, front=60, q=0),
    dict(t='bike', x=-6320, y=-1492.8, front=200, q=1),
    dict(t='heap', x=-6342.5, y=-1493.2, q=4),
    dict(t='litter', x=-6348, y=-1493.5, q=30),
    dict(t='gravel', x=-6354, y=-1494.4, q=2),
    # the village: rubbish on the open ground, an earth mover's yard, a stall before the shops
    dict(t='litter', x=-6402, y=-1196, q=12),
    dict(t='litter', x=-6394, y=-1206, q=75),
    dict(t='cattle', x=-6399, y=-1213, front=30, q=0),
    dict(t='tree', x=-6410, y=-1168, h=7.5, q=1),
    dict(t='tree', x=-6476, y=-1099, h=8, q=2),
    dict(t='tree', x=-6498.5, y=-1024, h=6.5, q=1),
    dict(t='stall', x=-6512, y=-961, front=70, q=48),
    dict(t='litter', x=-6508.5, y=-955, q=22),
    dict(t='jeep', x=-6507, y=-817, front=70, q=0),
    dict(t='tree', x=-6509.5, y=-829, h=10.5, q=1),
    dict(t='tree', x=-6469.5, y=-835.8, h=8.5, q=1),
    dict(t='litter', x=-6484, y=-811, q=17),
]

# Power lines that have been seen, pole by pole
LINES = [
    [(-842, 215), (-843, 248), (-846, 285), (-808, 330), (-781, 324.6), (-736, 317)],
    [(-847, 215), (-848, 250), (-850.5, 287.5), (-820, 338.5), (-818, 380)],
    [(-787.5, 295.5), (-776, 295.6), (-737, 288)],
    [(-776.6, 294.6), (-780, 270), (-782.2, 246), (-777.5, 221)],
]
