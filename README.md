# Mandir Darshan 360

A website for online darshan and puja of famous Indian temples, made for older visitors: large Hindi and English labels and big buttons.

- Pick a temple or deity, see a real photo of the god and of the temple, and look around by dragging.
- Do puja with one tap: bell, diya, incense, water, flowers, aarti (7 rounds), prasad and shankh, all with sound.
- One 360° photo sphere (Gangeswari Temple); the other temple views are wide real photos.

## Run it

It is a plain static site with no build step. Serve the folder with any web server, for example:

```
npx http-server -p 8080 .
```

Then open http://localhost:8080. To host it, copy the folder to any static host (Nginx on a VPS, GitHub Pages, Netlify).

## Add a temple

1. Put the temple photo in `panos/`, the deity photo in `gods/` and a 720×450 card image in `thumbs/<id>.jpg`.
2. Add one entry to `js/temples.js` (the comments at the top explain the fields).

## Layout

- `index.html`, `css/site.css`: page and styles
- `js/temples.js`: the list of temples and photo credits
- `js/app.js`: screens, buttons, viewer
- `js/puja.js`: puja offerings drawn from the photo cutouts in `items/`
- `js/sound.js`: bell, shankh and aarti sounds made with Web Audio
- `vendor/`: Pannellum 2.5.6 panorama viewer (MIT licence)

## Photo credits

Temple and deity photos are from Wikimedia Commons (CC BY-SA / CC BY, credited per photo on the site and in `js/temples.js`) and Unsplash (Unsplash licence). Puja item photos are from Unsplash; the photographers are listed at the bottom of the home page. Keep these credits when you publish the site.
