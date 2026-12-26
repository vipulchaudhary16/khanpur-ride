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
]

# The same for roads: the road nearest to x, y, over its whole length. Correct the roads of an area before its houses: a wider road
# moves the houses beside it, and the guessed lanes nearby are worked out again.
#
#     dict(x=-91, y=120, w=7, k='cc'),  # bazaar road, paving blocks
#
#   w     metres wide, without the sand beside it
#   k     what it is made of: hwy (tar with lines), rural and village (tar), cc (paving blocks or concrete), lane (sand), dirt (earth)
#   kerb  a kerb with lamps down the middle: from where to where, once for each stretch between two openings
#   to    all this only up to here; beyond it the road is as it was
ROADS = [
    # the highway through the town: open at the Vav road and at the road to the station, plain again after the bus stand
    dict(x=100, y=240, w=14, kerb=[((-722, 298), (-78, 192)), ((12, 216), (262, 281)), ((302, 293), (880, 444))], to=(892, 447)),
]

# Ground that has been seen: inside this ring of corners nothing is guessed any more, no field, yard, seller or bush. Rings may lie over
# each other. What stands there comes from the lists here; the trees which the map of heights knows stay.
#
#     dict(ring=[(-821, 339), (-800, 334), (-797, 372)], trees=1.2, bushes=5),
#
#   clear=True      take away the trees which the map of heights knows there, they are written down below with their right place
#   trees, bushes   how many small trees (3 to 6 m) and how many bushes on 100 square metres; without them it is bare
#   tall            how high the bushes are, in metres; without it 1.5 to 3
#   earth           colour of the ground, red green blue as in EARTH
EARTH = (164, 136, 110)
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
]

# Power lines that have been seen, pole by pole
LINES = [
    [(-842, 215), (-843, 248), (-846, 285), (-808, 330), (-781, 324.6), (-736, 317)],
    [(-847, 215), (-848, 250), (-850.5, 287.5), (-820, 338.5), (-818, 380)],
    [(-787.5, 295.5), (-776, 295.6), (-737, 288)],
    [(-776.6, 294.6), (-780, 270), (-782.2, 246), (-777.5, 221)],
]
