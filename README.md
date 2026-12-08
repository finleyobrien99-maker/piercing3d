# Piercing Jewellery In 3D (Blue Banana concept)

A 3D guide to piercing jewellery, styled to the Blue Banana design bible: Montserrat and Karla, ink, yellow and blue tokens, square corners and no gradients, on an #ededed stage. Every type in the piercing range is rebuilt in code as scratched, glinting chrome, with gems you can inspect, swap finishes on and take apart.

**Live:** https://finleyobrien99-maker.github.io/piercing3d/

## What's in it

- **All 28 jewellery types** from Blue Banana's own Jewellery Type filter, each modelled on a real product with its live name, price and link (taken 8 December 2026). There are 42 product models in total, with variants such as seven plug materials, three hinged rings and three nose wires.
- **Real mechanisms, animated the way hands do it:**
  - Threaded tops spin anticlockwise and back out at the thread pitch. External threads stay hidden inside the ball until it's unscrewed.
  - Threadless tops get a twist-and-wiggle and then pull straight out, so you can see the bent pin.
  - Clickers swing open on a riveted hinge, and a latch tongue clicks into a socket.
  - BCRs and segment rings flex open (the ring itself bends), the bead or segment pops out and the ring springs back.
  - Seamless and daith rings twist open sideways.
  - O-rings roll off plugs, tubes and tapers, and screw-fit tunnels unscrew their back.
  - On navel bars, only the top ball unscrews: the bottom is fixed, as on the real ones.
  - The add-on demo screws five real Blue Banana add-ons on and off the same bar.
- **Only Blue Banana's materials:** Surgical Steel, Polished Titanium, Titanium, Black Titanium, Black PVD, Coloured Titanium (Purple, Blue, Turquoise, Fuchsia and heat-tinted Rainbow), Plasma Gold, Rose Gold, 14K Gold, 14K White Gold, 18K Gold and Sterling Silver, plus Acrylic, Silicone, Wood, BioFlex, Rose Quartz, Tiger's Eye, Moonstone and synthetic opal. Pieces default to the material they're sold in.
- **Blue Banana's crystal colour names:** Crystal, Aurora Borealis, Siam, Rose, Light Rose, Fuchsia, Amethyst, Tanzanite, Sapphire, Capri, Aqua, Zircon, Peridot, Emerald and Jet.

## How it's built

- Plain HTML, CSS and ES modules with no build step. three.js 0.170 comes from jsDelivr.
- Every model is procedural (`js/models.js`), in millimetres.
- **Lighting:** a jewellery lightbox (white sweep, softboxes and black flags) built as a 3D scene and prefiltered for reflections. That's what gives polished metal its crisp black-and-white contrast lines, the way product photography does. The pieces sit on a soft contact shadow.
- **Metals** use measured reflectance colours, and the wear slider repaints the hairline scratches live.
- **Stones** use a traced brilliant-cut shader. Light refracts in, reflects twice off the pavilion cone and leaves through the table or crown, with dispersion and colour absorption.
- **Tension rings** use morph targets, so the ring wire itself bends open.

## Run locally

Any static server works, for example:

```
npx serve .
```

Jewellery types follow the piercing range at bluebanana.com. Sizes are typical ranges, not product specs.
