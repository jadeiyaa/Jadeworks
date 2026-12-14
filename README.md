# jadeworks

A single-page Roblox VFX and modeling portfolio. The browser runs plain HTML, CSS and JavaScript. GitHub Pages runs `python3 build_site.py` and publishes only the resulting `_site` directory.

## Preview and edit

1. Edit the introduction, contact details or game credits in `index.html`.
2. Run `python3 build_site.py`, then `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site`.
3. Visit http://127.0.0.1:8000/ and check desktop and mobile layouts.

## Adding projects

- Add images to `VFX-Photos` or `Modelling-Photos`. The file name supplies the title. Control ordering in `VFX-Order.txt` and `Models-Order.txt`.
- To enable a video button, add a matching file with the same base name to `VFX-Videos` or `Modelling-Videos`.
- The JSON array entries in `artwork.js` provide optimized web images, featured stars, and optional rotation frames. Update the matching image under `assets/gallery` when replacing an existing project. The car has 36 frames.
- To refresh the square game covers from Roblox, use `node refresh-icons.mjs` with Node 20 or newer and check the result for seasonal changes.

## Files

The introduction uses `landing.js` and `mallard.js`. Gallery navigation and expansion live in `gallery.js`, and `turntable.js` handles car rotation. The Discord copy button uses `contact.js`. Each section has its own stylesheet or a section of `site.css`.

The two typeface licenses are in `assets/fonts`. The Discord and Roblox brand marks come from [Simple Icons](https://github.com/simple-icons/simple-icons).
