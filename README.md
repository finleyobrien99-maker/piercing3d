# Piercing Jewellery In 3D (Blue Banana concept)

A 3D guide to piercing jewellery, styled to the Blue Banana design bible: Montserrat and Karla, ink, yellow and blue tokens, square corners and no gradients, on an #ededed stage. Every type in the piercing range is rebuilt in code as scratched, glinting chrome, with gems you can inspect, swap finishes on and take apart.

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
- Stones use a custom traced shader. Light refracts in through the real facet, bounces twice off the cone of pavilion facets (8 mains and 16 lower-girdle facets, by total internal reflection) and leaves through the table or crown. Three IORs give dispersion ("fire"), colour is absorbed along the path, and Fresnel reflection sits on top.
- Cuts include round brilliant, princess, oval, marquise, pear, trillion and emerald, plus opal cabochons. Settings are bezel, 4- and 6-prong, marquise-petal flowers, and stones set into beads.
- There are 10 stone colours (diamond white, ruby, sapphire, emerald, amethyst, aquamarine, peridot, citrine, pink and jet) that can be swapped live, or you can keep each piece's original mix.

## Run locally

Any static server works, for example:

```
npx serve .
```

Jewellery types follow the piercing range at bluebanana.com. Sizes are typical ranges, not product specs.
