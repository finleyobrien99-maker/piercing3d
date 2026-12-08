# Piercing Jewellery In 3D

A Blue Banana preview site: all 28 piercing jewellery types Blue Banana sells, each modelled in 3D on a real product, with its real price and a link to buy it.

Live (once GitHub Pages is on): https://finleyobrien99-maker.github.io/piercing3d/

## What's on the page

- **A split stage.** The 3D piece stays fixed on the left while the reading column scrolls on the right. On phones the stage pins to the top.
- **Where's It Going?** Tap a spot on the ear, face or body drawing and see the jewellery that fits there and the size most people wear.
- **How It Stays In.** Internally threaded, externally threaded and threadless, each one taking itself apart on the stage, next to Blue Banana's own photo of the real thing.
- **The Range.** An index of all 28 types. Point at a name to see it on the stage, click to open its details: styles, how it works, the product it's modelled on with price and a Buy It button, gauge, size, fits, and a real product photo where we have one.
- **Sizes.** Typical healed sizes for every piercing in the finder.
- **Get Pierced.** Booking and aftercare.

## The 3D stage

- Drag to turn, pinch or ctrl-scroll to zoom, double-click a detail to zoom into it. The magnifier zooms into the nearest stone or part.
- Take Apart runs the real mechanism (tops unscrew along the thread, threadless pins wiggle out, clickers swing open, tension rings flex). The slider lets you scrub it.
- Metal and Stones menus offer only Blue Banana's own metals and crystal colours, plus a wear slider.
- Your choices go in the address bar (`?piece=labret&style=0&metal=gold14&stone=siam`), so Copy A Link To This Build shares exactly what you see.

## How it's made

Plain HTML, CSS and JavaScript modules. No build step.

- `js/models.js`: every piece built in code (lathe profiles, tubes along curves, faceted stones), with the parts and motions for taking it apart.
- `js/materials.js`: measured metal colours, canvas-painted wear, a traced gem shader with fire, and a product-photography lightbox with feathered softboxes and black flags.
- `js/viewer.js`: the stage. A screen-space drop shadow, drag, pinch and zoom, the take-apart timeline.
- `js/anatomy.js`: the ear, face and body drawings for the finder.
- `js/data.js`: the 28 types, products and prices, placements and sizes, photo credits.
- `vendor/`: three.js r186, minified into one file, so the page needs no CDN.

### Performance

- The canvas only covers the stage, not the whole window.
- Pixel ratio is capped (2 on desktop, 1.5 on touch screens) and steps down if frames run long.
- Rendering stops when the stage is off screen, the tab is hidden, or nothing is moving (always, with reduced motion on).
- Shaders compile before the first frame (`compileAsync`). The rest of the range is built in idle time, so picking a piece is instant.
- About 30 to 90 draw calls per frame depending on the piece.

## Before this goes live

- Remove `<meta name="robots" content="noindex, nofollow">`.
- Prices and product links were copied from bluebanana.com on 8 December 2026. Check them.
- The sizes are typical healed sizes. Have a piercer confirm them.
- Product photos come from the Blue Banana site build (bluebananatest). Each shows the same kind of piece as the model, not always the exact product. Only six types and two fastenings have one so far.
- The booking photo and aftercare tile are Blue Banana menu tiles at their original small size. Swap in larger versions.
