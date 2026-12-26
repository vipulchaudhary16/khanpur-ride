# Sounds of the ride

`site/js/sound.js` plays two kinds of sound:

- **Recordings** in `site/snd/` (about 700 KB). None of them was made in these villages.
- **Made by the browser:** the Bullet, temple bells and aarti, wind, train horn and rails, pumps in the fields, power lines, cricket bat and tyres.

`make.py` cuts the recordings out of the downloads. You need it only to change a clip.

```
python3 sound/make.py FOLDER_WITH_THE_DOWNLOADS
```

It needs `numpy`, `scipy` and `ffmpeg`. The folder holds `esc/`, `steps/`, `birds/` and `speech/`.

## Where each clip comes from

`esc/`: [freesound.org](https://freesound.org) recordings, all put in the public domain (CC0) by the people who made them. The copies were taken from the [ESC-50](https://github.com/karolpiczak/ESC-50) collection, whose `LICENSE` lists the licence of every clip. The collection as a whole is for non-commercial use, so take only clips marked CC0 there.

| Clip | Recorded by | Freesound number |
| --- | --- | --- |
| `dog1` | felix.blume | 199261 |
| `dog2` | rickyjezz | 122104 |
| `cow1`, `cow3` | felix.blume | 163727, 202111 |
| `cow2` | lolamadeus | 194899 |
| `goat` (really sheep in a field) | zwier | 200329 |
| `crow` | pepv | 188287 |
| `crickets` | Sclolex | 210540 |
| `fire` | sagetyrtle | 145774 |
| `pour` | DSPena | 168868 |
| `hard` (steps) | Ryding | 94343 |
| `bike` | lmbubec | 119455 |
| `truck` | ibirdfilm | 128160 |
| `dug` (single-cylinder diesel) | ReadeOnly | 186936 |
| `horn1` | genel | 178402 |
| `horn2` | guitarguy1985 | 54086 |
| `train` | felix.blume | 136451 |

`steps/`: from [Minetest Game](https://github.com/minetest/minetest_game) (`mods/default/sounds`, `mods/env_sounds/sounds`), also CC0.

| Clip | Recorded by | Freesound number |
| --- | --- | --- |
| `sand` | worthahep88, lolamadeus | 319224, 179341 |
| `metal` | mypantsfelldown | 398937 |
| `lap` | Yuval | 197023 |

`birds/`: from [Wikimedia Commons](https://commons.wikimedia.org), recorded in India by Gypsypkd, public domain.

| Clip | File |
| --- | --- |
| `sparrow` | House Sparrow.ogg |
| `lapwing` | Redwattled Lapwing.ogg |
| `peacock` | Indian Peafowl.ogg |

`speech/`: `murmur` is 26 people reading Gujarati, mixed and filtered until no word can be made out. They come from the `gu_in` development set of Google's [FLEURS](https://huggingface.co/datasets/google/fleurs), which is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The credit has to stay in the settings screen.

## Better than all of these

Sounds recorded in the villages with a phone: the bazaar, the evening aarti, a chhakdo passing, the pond in the morning. Ten seconds without talking close to the phone is enough. Put a clip in `site/snd/`, name it in `CUT` in `site/js/sound.js`, and add it to the table here.
