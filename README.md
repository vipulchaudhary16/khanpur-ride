# ગામની સવારી – Village ride

A 3D ride through three places in Vav-Tharad district, Gujarat: Khanpur near Tharad, the town of Bhabhar, and Sanva, 6 km west of Bhabhar. Go by scooter, Bullet, tractor or on foot, or let it ride for you.

It is plain HTML and JavaScript, so there is nothing to install or build.

- `site/` is the website, and the only folder that gets uploaded (19 MB).
- `map/` has the map data and the scripts that lay out the villages. You need it only to move or change things.
- `sound/` has the script that cut the recordings, and the list of who made them.

To change something, or to add your own village, read `CONTRIBUTING.md`.

## See it on your computer

```
cd site
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not work, because browsers block 3D files that way.

On a phone in the same Wi-Fi, open `http://` + your computer's address + `:8000`, for example http://192.168.1.5:8000.

## What you can do

- **Pick a village** on the first screen. "બીજું ગામ" brings you back there, and the settings can take you to another village at any time.
- **Boy or girl:** choose who rides and walks, on the first screen or in the settings. She wears a ghaghro, odhni, blouse and ornaments.
- **Ride:** scooter, Bullet or tractor. The camera button changes the view: behind, rider's eyes or roadside. In the rider's view the speedometer works, and on a computer the mirrors show the road behind you.
- **Let it ride for you:** the tour passes 12 places in Khanpur, or 18 in Bhabhar and Sanva together.
- **Get down:** press "Get down" when slow, walk anywhere, then come back and press "Get on". The small map shows where the vehicle stands.
- **Temples:** walk up the steps and in, and ring the bell.
- **Water tank** (Khanpur and Bhabhar): stop near it and press "Climb the tank". On the roof, "Top view" shows the whole place from above: drag to turn, pinch or scroll to come closer.
- **Time of day:** in settings, under Picture, press "Now" to ride at the time it is in Gujarat this minute, or choose morning, noon, evening or night. At night there are stars, a moon, street lamps and your headlight.
- **Railway station** (Bhabhar): walk through the building onto the platform. A train comes every few minutes, and the gates close for it.
- **Give a lift:** stop beside a person with a raised hand (white dots on the small map), then take them where they ask. "Ride for me" goes there by itself.

On a computer, E does the yellow button, F gets down or on, and N turns the sound off.

## The live site

It is a Vercel project called `khanpur-ride`, in the personal account `vipulchaudhary16`. To put a change live:

```
cd site
npx vercel deploy --prod
```

- Address: https://khanpur.vipulchaudhary.in (also https://khanpur-ride.vercel.app).
- The DNS of `vipulchaudhary.in` is at GoDaddy. The subdomain needs one record there: type `CNAME`, name `khanpur`, value `5ce989c853b36f71.vercel-dns-017.com`.
- On a new computer, run `npx vercel link --project khanpur-ride` in `site/` first. It also writes `.env.local` with a login token there: delete that file, nothing here needs it.

These are the links to share:

| Link | Opens |
| --- | --- |
| https://khanpur.vipulchaudhary.in/ | the first screen with all villages |
| https://khanpur.vipulchaudhary.in/khanpur/ (or `/bhabhar/`, `/sanva/`) | that village, with its own picture on WhatsApp |

## Put it somewhere else

1. Replace `khanpur.vipulchaudhary.in` with the new address in `site/index.html` and in the `index.html` of `site/khanpur`, `site/bhabhar` and `site/sanva`. It appears twice in each. WhatsApp needs it to show the picture with your link.
2. Upload `site/` in one of these ways.

**Cloudflare** (best if your domain's DNS is already there, because visits are free and unlimited)

Save this as `wrangler.jsonc` in this folder, with your address in it, then run `npx wrangler deploy`:

```jsonc
{
  "name": "village-ride",
  "compatibility_date": "2026-12-25",
  "assets": { "directory": "./site" },
  "routes": [{ "pattern": "ride.example.com", "custom_domain": true }]
}
```

**Vercel** (free for personal use, up to 100 GB a month, which is about 10,000 visits)

```
cd site
npx vercel deploy --prod
npx vercel domains add ride.example.com PROJECT-NAME
npx vercel domains verify ride.example.com --project PROJECT-NAME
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

- **What is real:** the roads are, everywhere. In Bhabhar and Sanva also the railway, where the houses stand and how big they are, the trees, field edges and ponds. How things look is drawn from photos and street views in Khanpur, and guessed in Bhabhar and Sanva. The page says what is what under settings; the full lists are in `map/khanpur/README.md` and `map/bhabhar/README.md`.
- **"My house":** Khanpur's map shows a house marked મારું ઘર, drawn from a house plan. `map/khanpur/README.md` says how to take it out.
- **Picture quality:** Auto looks at the device and picks Low, Medium, High or Ultra, then checks the real speed and changes if needed. You can choose one yourself in settings. Low also downloads less.
- **Sound:** the speaker button mutes everything, and the page remembers it. On a computer, press N.
- **Full screen on a phone:** open the site, then choose "Add to Home Screen" in the browser menu.
- **Slow phones:** the ride lowers its sharpness first, then its detail, by itself.
- **Picture labels:** some pictures in `site/tex` carry Content Credentials, a hidden label that says where the file came from. Visitors don't see it.
- **Credits:** keep the credits text in the settings. The licences of the maps, the heights and the voices ask for it.
