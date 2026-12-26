"""What has really been seen in Bhabhar and Sanva: on a photo, in Street View, or told by somebody who lives there.

The open map knows where a house stands, how big it is and roughly how high. All the rest of a house is guessed until it has a
line here. A line changes only its own house: everything around stays as it was. Landmarks are not in this list, they have
their own lines in layout.py and their own look in site/bhabhar/build.js.

    dict(x=-64, y=190, f=2, trade='kapad', wall=(238, 190, 196)),  # corner of Lati bazaar

  x, y     metres, as everywhere; the house nearest to this spot is meant
  f        floors
  t        kind of building: ghar juno flats tall (houses), pucca tiled kuti (small ones), dukan (shop), godown market shed patra
  trade    what the shop sells: a name from TRADE in layout.py; 'bandh' = shutter down
  front    where the front looks: 0 north, 90 east, 180 south, 270 west
  w, d     metres along the front, metres from front to back
  wall, trim, band, col   colours: wall, edges, painted foot of the wall, doors
  board    its own signboard, painted by signs.py. Made-up names only: no real company, no phone number
  row      several shops under one roof, from left to right as seen from the street: [dict(w=4, trade='kirana'), dict(w=3.5, trade='cha')]
  gone     True: nothing stands there (any more)
  new      True: the open map lacks this house; give w, d and front as well
"""

SEEN = []

# The same for roads: the road nearest to x, y, over its whole length. Correct the roads of an area before its houses: a wider road
# moves the houses beside it, and the guessed lanes nearby are worked out again.
#
#     dict(x=-91, y=120, w=7, k='cc'),  # bazaar road, paving blocks
#
#   w   metres wide, without the sand beside it
#   k   what it is made of: hwy (tar with lines), rural and village (tar), cc (paving blocks or concrete), lane (sand), dirt (earth)
ROADS = []
