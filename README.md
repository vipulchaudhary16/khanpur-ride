# Khanpur village ride

A 3D ride through Khanpur, near Tharad, Gujarat. Go by scooter, Bullet, tractor or on foot, or let it ride for you.

It is plain HTML and JavaScript, so there is nothing to install or build.

- `site/` is the website, and the only folder that gets uploaded (15 MB).
- `map/` has the scripts that lay out the village. You need it only to move houses, lanes or signboards.

## What you can do

- **Boy, girl or uncle:** choose who rides and walks, on the first screen or in settings. The girl wears a ghaghro, odhni, blouse and ornaments, the uncle a loose white full-sleeve shirt and dark trousers. People call him kaka.
- **Ride:** scooter, Bullet or tractor, or let it ride for you.
- **Live here:** a village game beside the free ride. You have a house on the north lane and an old buffalo: feed her, give her water, milk her with two buttons and take the milk to the dairy. Or do a milk round, deliver for the store or take passengers. Pay for food, fodder and petrol, and save for your own scooter, more buffaloes, a shed, a Bullet and a new house with a second floor. You see all of it in the village. One game day is one month. It goes on where you stopped, and "Send my game to myself" makes a link that carries the whole game to another phone.
- **Get down:** press "Get down" when slow, walk anywhere, then come back and press "Get on". The small map shows where the vehicle stands.
- **The sandy road:** from Bhajanpuri a winding road of deep sand leads to "My house", 1.9 km through the farms. Ride slowly and stay in the wheel tracks, or the bike falls and you have to pick it up. The tractor does not mind.
- **Temples:** walk up the steps and in, and ring the bell. The Chamunda temple stands in its walled yard on the lane opposite Vijay store.
- **Fields:** behind the Shenal Mataji temple a tractor ploughs with white egrets behind it, a tube well runs, and people weed, dig and pick. They go home at night.
- **Water tank:** stop near it and press "Climb the tank". On the roof, "Top view" shows the whole village from above: drag to turn, pinch or scroll to come closer.
- **Voices:** a guide welcomes you in Gujarati, tells you what you can do and names each place. People call out for a lift, say where they want to go and thank you. The guide and the people can each be switched off in settings, under Sound.
- **Time of day:** in settings, under Picture, press "Now" to ride at the time it is in Khanpur this minute, or choose morning, noon, evening or night. At night there are stars, a moon, street lamps and your headlight.
- **Give a lift:** stop beside a person with a raised hand (white dots on the small map), then take them where they ask. "Ride for me" goes there by itself.

- **All actions and keys:** the question mark on the right (on a small phone: settings, "See all you can do") opens a page that lists every action, how to do it by touch, and its key. Touch a line to see the button.

On a computer every action has a key, and K shows them all. The ones used most: G takes someone along, X lets them get off, F gets down or on, E does the yellow button, M opens the map, P rides for you.

## See it on your computer

```
cd site
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not work, because browsers block 3D files that way.

## Staging and live

Both sites update by themselves from GitHub, in about a minute. No deploy command is needed.

| | Branch | Address | Vercel project |
| --- | --- | --- | --- |
| Staging, for testing | `staging` | https://khanpur-staging.vercel.app and https://khanpur-staging.vipulchaudhary.in | `khanpur-staging` |
| Live | `main` | https://khanpur.vipulchaudhary.in and https://khanpur-ride.vercel.app | `khanpur-ride` |

1. Commit to `staging` and push. The staging site updates.
2. Test it on a phone.
3. On GitHub, open a pull request from `staging` into `main` and merge it. The live site updates. Merging is the OK, so never push to `main` directly.

If a change turns out bad, open the project on vercel.com, choose the earlier deployment and press "Instant Rollback". Then undo the change in the code too.

- Both projects are in the personal account `vipulchaudhary16`. Their root folder is `site`, and each ignores every other branch.
- The DNS of `vipulchaudhary.in` is at GoDaddy, with one `CNAME` record for each: name `khanpur`, value `5ce989c853b36f71.vercel-dns-017.com`, and name `khanpur-staging`, value `27e818ef462ef962.vercel-dns-017.com`.
- `index.html` names the live address, so a staging link shared on WhatsApp shows the live picture.

## Put it somewhere else

1. In `site/index.html`, replace `khanpur.vipulchaudhary.in` with the new address. It appears twice. WhatsApp needs it to show the picture with your link.
2. Upload `site/` in one of these ways.

**Cloudflare** (best if your domain's DNS is already there, because visits are free and unlimited)

Save this as `wrangler.jsonc` in this folder, with your address in it, then run `npx wrangler deploy`:

```jsonc
{
  "name": "khanpur-ride",
  "compatibility_date": "2026-12-25",
  "assets": { "directory": "./site" },
  "routes": [{ "pattern": "khanpur.example.com", "custom_domain": true }]
}
```

**Vercel** (free for personal use, up to 100 GB a month, which is about 14,000 visits)

```
cd site
npx vercel deploy --prod
npx vercel domains add khanpur.example.com PROJECT-NAME
npx vercel domains verify khanpur.example.com --project PROJECT-NAME
```

The last command says which DNS record is missing. Add it, then run that command again.

**Netlify**

```
npx netlify deploy --dir=site --no-build --prod
```

Then add the domain in the Netlify dashboard, under domain management.

**Your own server**

Copy everything inside `site/` to the web folder. Turn on HTTPS, and gzip for `.js` and `.json`.

3. Send yourself the link on WhatsApp and check the picture before sharing it. WhatsApp can keep showing an old preview for a while, so do this after step 1.

## Good to know

- **Picture quality:** Auto looks at the device and picks Low, Medium, High or Ultra, then checks the real speed and changes if needed. You can choose one yourself in settings. Low also downloads less.
- **Sound:** the speaker button mutes everything, and the page remembers it. On a computer, press N.
- **Full screen on a phone:** open the site, then choose "Add to Home Screen" in the browser menu.
- **The game is kept on the phone only.** Safari on iPhone deletes it when the site is not opened for 7 days (not from the Home Screen), so use "Send my game to myself" in the account book as a backup.
- **What is real:** the highway, the village road, the Tharad–Nagla road, both canals, the expressway and the talav's shape. Lanes, landmarks and the main street are placed by eye from photos and street views. So are the sandy road, its farms, "My house" and the yards of the Shiv and Naklang temples. Most other houses, the fields and trees, the insides of the temples and the tank's stair are guesses. "Your home" in the game is made up. The page says so under settings.
- **"My house":** the map shows a house marked મારું ઘર at its real place, drawn by eye from the owner's photos and street views. To take it out, or to rename it, see `CLAUDE.md`.
- **Picture label:** most pictures (not the WhatsApp picture, ground, map or signboards) carry Content Credentials, a hidden label (about 6 KB each) saying Claude provided the file. Visitors don't see it, but some apps can read it.
- **Credits:** keep the credits text in the settings screen. The licences of the road data and of OpenStreetMap ask for it.
