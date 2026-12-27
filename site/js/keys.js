// Everything you can do: what it is called, how it is done by touch, and its key. The page "All actions" and the keyboard both read this list,
// so a key can not work without being on the page. What a key does is in RUN in main.js, under the same id.
// [id, icon, name, how, what to show as the key, the keys themselves (KeyboardEvent.code)]
export const DO = [
  [
    'Ride',
    [
      ['go', 'gas', 'Go', 'Hold the right pedal', 'W or ↑'],
      ['stop', 'brake', 'Brake', 'Hold the left pedal. When you stand still, keep holding to roll back', 'S, ↓ or Space'],
      ['turn', 'turn', 'Turn', 'Slide the handlebar left or right', 'A D or ← →'],
      ['horn', 'horn', 'Horn', 'Touch the horn. People step aside', 'H', ['KeyH']],
      ['auto', 'auto', 'Ride for me', 'Touch the wheel at the top. Touch a pedal to ride yourself again', 'P', ['KeyP']],
      ['v1', 'scooter', 'Scooter', 'Settings, Ride', '1', ['Digit1', 'Numpad1']],
      ['v2', 'bullet', 'Bullet', 'Settings, Ride', '2', ['Digit2', 'Numpad2']],
      ['v3', 'tractor', 'Tractor', 'Settings, Ride', '3', ['Digit3', 'Numpad3']],
      ['v4', 'walk', 'On foot, without a vehicle', 'Settings, Ride', '4', ['Digit4', 'Numpad4']],
    ],
  ],
  [
    'Give a lift',
    [
      ['lift', 'lift', 'Take someone along', 'People with a raised hand are white dots on the small map. Stop beside one, then touch the hand', 'G', ['KeyG']],
      [
        'drop',
        'drop',
        'Let them get off',
        'Stop where they asked and they get off by themselves. To let them off earlier, stop and touch the button',
        'X',
        ['KeyX'],
      ],
    ],
  ],
  [
    'Get down and walk',
    [
      [
        'off',
        'off',
        'Get down, or get on again',
        'Slow down, then touch the white button. To get on, walk back to your vehicle: the small map shows it',
        'F',
        ['KeyF'],
      ],
      [
        'raise',
        'raise',
        'Pick up the fallen bike',
        'In deep sand a bike falls when you go fast, turn hard or brake. Walk up to it and touch the yellow button',
        'Q',
        ['KeyQ'],
      ],
      ['run', 'behind', 'Walk faster', 'Push the round knob all the way up', 'Shift + W'],
    ],
  ],
  [
    'Temples and water tank',
    [
      ['bell', 'bell', 'Ring the bell', 'Get down, walk into a temple and stand under the bell', 'R', ['KeyR']],
      ['tank', 'climb', 'Climb the water tank, or climb down', 'Stop beside the tank in the village square', 'T', ['KeyT']],
      ['top', 'top', 'See the village from above', 'Only on the roof of the tank. Drag to turn, pinch or scroll to come closer', 'V, then arrows', ['KeyV']],
    ],
  ],
  [
    'Live here',
    [
      ['book', 'book', 'Account book: work, money, list of goods', 'Touch the purse at the top', 'B', ['KeyB']],
      ['yes', 'tick', 'The yellow button, whatever it is', 'Take milk, take goods, feed the buffalo, give a lift, ring the bell', 'E', ['KeyE']],
      ['pick', 'bag', 'Choose which goods to give, or which fodder', 'Touch the right one', '1 to 4'],
      ['doh', 'doh', 'Milk your buffalo', 'Left hand, right hand, left hand, in an even beat. The two big buttons', 'A D or ← →'],
    ],
  ],
  [
    'Map and view',
    [
      ['map', 'map', 'Map: go to any place', 'Touch the small map, choose a place, then ride there or jump there', 'M', ['KeyM']],
      ['there', 'to', 'On the map: ride there', 'The big yellow button', 'Enter'],
      ['jump', 'jump', 'On the map: jump there at once', 'The button with the flash', 'J', ['KeyJ']],
      ['cam', 'cam', 'Change the view', 'Touch the camera: from behind, from the eyes, from the roadside', 'C', ['KeyC']],
      ['look', 'eye', 'Look around', 'Drag anywhere on the picture', 'Drag, or two fingers on the touchpad'],
    ],
  ],
  [
    'Sound, light and the rest',
    [
      ['mute', 'sound', 'All sound off or on', 'Touch the speaker', 'N', ['KeyN']],
      ['folk', 'child', 'Voices of people off or on', 'Settings, Sound', 'L', ['KeyL']],
      ['guide', 'talk', 'Guide off or on', 'Settings, Sound', 'I', ['KeyI']],
      ['loud', 'sound', 'Quieter or louder', 'Settings, Sound', '− +', ['Minus', 'Equal', 'NumpadSubtract', 'NumpadAdd']],
      ['light', 'sun', 'Morning, noon, evening, night, now', 'Settings, Picture', 'Y', ['KeyY']],
      ['who', 'behind', 'Boy, girl or uncle', 'Settings, Ride', 'U', ['KeyU']],
      ['full', 'full', 'Full screen', 'Settings, Picture', 'Z', ['KeyZ']],
      ['set', 'gear', 'Settings', 'Touch the wheel with teeth', 'O', ['KeyO']],
      ['keys', 'note', 'This page', 'Settings, or the question mark', 'K or ?', ['KeyK', 'Slash']],
      ['shut', 'out', 'Close what is open', 'Touch the cross', 'Esc', ['Escape']],
    ],
  ],
];
export const ROW = Object.fromEntries(DO.flatMap(([, L]) => L.map(([id, icon, name, how, key]) => [id, { id, icon, name, how, key }])));
export const BY = Object.fromEntries(DO.flatMap(([, L]) => L.flatMap(([id, , , , , codes]) => (codes || []).map(c => [c, id]))));
