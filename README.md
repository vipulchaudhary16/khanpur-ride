# Khanpur village ride

A 3D ride through Khanpur, near Tharad, Gujarat. Go by scooter, Bullet, tractor or on foot, or let it ride for you.

It is plain HTML and JavaScript, so there is nothing to install or build.

- `site/` is the website, and the only folder that gets uploaded (11 MB).
- `map/` has the scripts that lay out the village. You need it only to move houses, lanes or signboards.

## What you can do

- **Boy or girl:** choose who rides and walks, on the first screen or in settings. She wears a ghaghro, odhni, blouse and ornaments.
- **Ride:** scooter, Bullet or tractor, or let it ride for you.
- **Get down:** press "Get down" when slow, walk anywhere, then come back and press "Get on". The small map shows where the vehicle stands.
- **Temples:** walk up the steps and in, and ring the bell.
- **Water tank:** stop near it and press "Climb the tank". On the roof, "Top view" shows the whole village from above: drag to turn, pinch or scroll to come closer.
- **Time of day:** in settings, under Picture, press "Now" to ride at the time it is in Khanpur this minute, or choose morning, noon, evening or night. At night there are stars, a moon, street lamps and your headlight.
- **Give a lift:** stop beside a person with a raised hand (white dots on the small map), then take them where they ask. "Ride for me" goes there by itself.

On a computer, E does the yellow button and F gets down or on.

## See it on your computer

```
cd site
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not work, because browsers block 3D files that way.

## The live site

It is a Vercel project called `khanpur-ride`, in the personal account `vipulchaudhary16`. To put a change live:

```
cd site
npx vercel deploy --prod
```

- Address: https://khanpur.vipulchaudhary.in (also https://khanpur-ride.vercel.app).
- The DNS of `vipulchaudhary.in` is at GoDaddy. The subdomain needs one record there: type `CNAME`, name `khanpur`, value `5ce989c853b36f71.vercel-dns-017.com`.
- On a new computer, run `npx vercel link --project khanpur-ride` in `site/` first. It also writes `.env.local` with a login token there: delete that file, nothing here needs it.

## Staging

A second copy of the site, for testing on a phone before a change goes live. All work goes to the `staging` branch first.

- Address: https://khanpur-staging.vipulchaudhary.in (also https://khanpur-staging.vercel.app). Anyone with the link can open it.
- It is its own Vercel project, `khanpur-staging`, in the same account, so it cannot change the live site.
- DNS at GoDaddy: type `CNAME`, name `khanpur-staging`, value `27e818ef462ef962.vercel-dns-017.com`.

To put the `staging` branch on staging, start in this folder:

```
git switch staging
cd site
VERCEL_ORG_ID=team_ZUHlrid4a4VTRVBvHY8kY5ry VERCEL_PROJECT_ID=prj_B9Wvhf8MNdgKfo8dTzsMhFoCEKdd npx --yes vercel@latest deploy --prod --yes
```

Keep both ids in the command. They choose the staging project for that one command. Without them, `site/` is linked to the live project and the change goes live. The ids are not secret.

To go live, only after Vipul has tested staging and said OK, start in this folder:

```
git switch main
git merge staging
git push
cd site
npx vercel deploy --prod
```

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
- **What is real:** the highway, the village road, the Tharad–Nagla road, both canals, the expressway and the talav's shape. Lanes, landmarks and the main street are placed by eye from photos and street views. Most other houses, the fields and trees, the insides of the temples and the tank's stair are guesses. The page says so under settings.
- **"My house":** the map shows a house marked મારું ઘર, drawn from a house plan. To take it out, see `CLAUDE.md`.
- **Picture label:** most pictures (not the WhatsApp picture, ground, map or signboards) carry Content Credentials, a hidden label (about 6 KB each) saying Claude provided the file. Visitors don't see it, but some apps can read it.
- **Credits:** keep the credits text in the settings screen. The licences of the road data and of OpenStreetMap ask for it.
