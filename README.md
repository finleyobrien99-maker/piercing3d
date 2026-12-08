# Metal Anatomy

A 3D field guide to piercing jewellery. Every type in the piercing range is rebuilt in code as scratched, glinting chrome, with gems you can inspect, swap finishes on and take apart.

**Live:** https://finleyobrien99-maker.github.io/piercing3d/

## What's in it

- **Three fastening types**, animated: internally threaded, externally threaded and threadless push-fit
- **23 jewellery types**: straight, curved and circular barbells, labrets, tragus bars, nose studs, industrials, navel and nipple bars, BCRs, segment rings, clickers, septum clickers, seamless and daith rings, threadless tops, microdermals, staple bars, plugs, tunnels, flesh tubes, stretchers and ear cuffs
- **Inspector**: drag to spin, scroll to zoom, switch between 6 metal finishes, dial the scratches up or down, and explode the piece into its parts
- **What fits where**: pick a piercing and see which jewellery goes in it

## How it's built

- Plain HTML, CSS and ES modules, with no build step. three.js 0.170 is loaded from jsDelivr.
- Every model is procedural (`js/models.js`), built from lathes, tubes, helix threads and brilliant-cut gem geometry, in millimetres.
- Metal is `MeshPhysicalMaterial`. The roughness and bump maps are painted on a canvas at runtime (scratches, polishing swirls and dings), so the wear slider literally repaints them.
- Lighting is a real photographed studio HDRI (Poly Haven "Studio Small 03", CC0) in `assets/`, with neutral tone mapping. There's no bloom or fake flares.
- Metal colours use measured reflectance values (titanium, steel, gold), and the scratches are fine, low-contrast hairlines.
- Gems are faceted cubic zirconia (IOR 2.17). The studio image is refracted through each flat facet, with a separate reflective surface layer on top.

## Run locally

Any static server works, for example:

```
npx serve .
```

Jewellery types follow the piercing range at bluebanana.com. Sizes are typical ranges, not product specs.
