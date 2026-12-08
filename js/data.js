// Every section is one of the 28 jewellery types in Blue Banana's own filter, modelled on a real product.
// Product names, prices and links were taken from bluebanana.com on 8 December 2026.
const BB = 'https://www.bluebanana.com/en_GB/products/';
const P = (n, p, slug) => ({ n, p, u: BB + slug });

export const THREADING = [
  {
    id: 'thread-internal', name: 'Internally Threaded', kicker: 'Fastening 01', model: 'labret-aqua', metal: 'steel',
    desc: "The thread is on the top's pin and cut inside the bar, so nothing rough ever passes through the piercing. Watch it unscrew: the pin backs out of the post as it turns.",
    pros: ['Smooth Through The Hole', 'Best For New Piercings', 'Top Unscrews, Bar Stays In'],
    stat: '45', statLabel: 'Internally Threaded Pieces',
  },
  {
    id: 'thread-external', name: 'Externally Threaded', kicker: 'Fastening 02', model: 'straight-purple', metal: 'steel',
    desc: 'The thread is cut into the end of the bar and the ball screws on over it. When it\'s done up the thread hides inside the ball, but it does scrape through the hole when you change it.',
    pros: ['The Classic Ball And Bar', 'Huge Choice Of Add Ons', 'For Healed Piercings'],
    stat: '342', statLabel: 'Externally Threaded Pieces',
  },
  {
    id: 'thread-threadless', name: 'Threadless / Push-Fit', kicker: 'Fastening 03', model: 'threadless-claw', metal: 'ptitanium',
    desc: 'No threads at all. The top has a thin pin with a 10 to 20 degree bend, and pushing it into the hollow post makes that bend grip. To take it off, give it a little twist and pull it straight out.',
    pros: ['Nothing To Unscrew', 'Swap Tops In Seconds', 'Tension Set By The Bend'],
    stat: '419', statLabel: 'Threadless Pieces',
  },
];

export const ITEMS = [
  // ---------------- Barbells ----------------
  { id: 'straight-barbell', type: 'Straight Barbell', group: 'Barbells', gauge: '1.2–1.6mm', size: '6–38mm long', fits: ['Tongue', 'Nipple', 'Helix', 'Industrial'],
    desc: 'A straight bar with a top on each end, for any piercing where the hole runs dead straight. This one is anodised titanium: the colour comes from a thin oxide layer, not paint.',
    how: 'Both balls unscrew from external threads on the bar.',
    variants: [{ label: 'Purple Titanium', model: 'straight-purple', metal: 'ctpurple', product: P('Blue Banana Coloured Titanium Externally Threaded Barbell (Purple)', '£3.99', 'blue-banana-coloured-titanium-1-6mm-purple-barbell') }] },
  { id: 'curved-barbell', type: 'Curved Barbell', group: 'Barbells', gauge: '1.2mm', size: '6–14mm long', fits: ['Eyebrow', 'Rook', 'Snug', 'Daith', 'Navel'],
    desc: 'The same idea, bent into a gentle arc to follow a curved channel. These ends are jewelled balls, with the stone set flush into the steel.',
    how: 'Both jewelled balls unscrew from external threads.',
    variants: [{ label: 'Aqua Jewelled', model: 'curved-aqua', metal: 'steel', product: P('Blue Banana Steel Externally Threaded Ball Curved Barbell (Aqua)', '£2.99', 'steel-1-2mm-aqua-ball-curved-barbell') }] },
  { id: 'circular-barbell', type: 'Circular Barbell', group: 'Barbells', gauge: '1.6mm', size: '8–12mm diameter', fits: ['Septum', 'Daith', 'Helix', 'Lip', 'Nipple'],
    desc: 'A horseshoe with a ball on each end. Flip it up and it disappears into a septum, which is why it\'s a classic there.',
    how: 'Both balls unscrew from external threads.',
    variants: [{ label: 'Purple Titanium', model: 'circular-purple', metal: 'ctpurple', product: P('Blue Banana Coloured Titanium Externally Threaded Circular Barbell (Purple)', '£6.99', 'blue-banana-coloured-titanium-1-6mm-circular-barbell-purple') }] },
  { id: 'industrial-bar', type: 'Industrial Bar', group: 'Barbells', gauge: '1.2mm', size: '38mm span', fits: ['Industrial', 'Scaffold'],
    desc: 'Two short bars joined by a chain, so each one sits in its own hole and the chain drapes between them.',
    how: 'Each outer ball unscrews so its bar can be fed through.',
    variants: [{ label: 'Chain Link', model: 'industrial-chain', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Chain Link Industrial (Silver)', '£4.99', 'blue-banana-surgical-steel-1-2-38-chainlink-industrial-silver') }] },
  { id: 'navel-bar', type: 'Navel Bar', group: 'Barbells', gauge: '1.6mm', size: '10mm standard', fits: ['Navel'],
    desc: 'A curved barbell where the bottom end is fixed and decorated. The top ball is the only part that comes off.',
    how: 'The top ball unscrews and the bottom stays welded on.',
    variants: [
      { label: 'Double Jewelled', model: 'navel-double', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Externally Threaded Double Jewelled Navel Bar (Pink)', '£3.99', 'blue-banana-polished-titanium-1-6mm-rose-double-jewelled-navel-bar') },
      { label: 'Stars Drop', model: 'navel-stars', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Stars Drop Navel Bar (Crystal)', '£2.99', 'crystal-stars-drop-navel-bar') },
      { label: 'Crystal Cross', model: 'navel-cross', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Cross Navel Bar (Crystal)', '£3.99', 'crystal-cross-navel-bar') }] },
  { id: 'nipple-bar', type: 'Nipple Bar', group: 'Barbells', gauge: '1.6mm', size: '12–16mm long', fits: ['Nipple'],
    desc: 'A straight barbell with claw-set cubic zirconia on both ends. Threadless, so there are no threads to snag on the way through.',
    how: 'Each end pulls straight out of the hollow bar.',
    variants: [{ label: 'Cubic Zirconia', model: 'nipple-cz', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Threadless Cubic Zirconia Nipple Bar Balls (Clear)', '£9.99', 'blue-banana-polished-titanium-threadless-nipple-bar-clear') }] },
  { id: 'tragus-bar', type: 'Tragus Bar', group: 'Barbells', gauge: '1.2mm', size: '6mm long', fits: ['Tragus', 'Anti Tragus', 'Helix', 'Conch'],
    desc: 'A short bar for small cartilage: a claw-set stone on the front and a little ball on the back.',
    how: 'The ball and the stone both unscrew.',
    variants: [{ label: 'Gem Jewel', model: 'tragus-gem', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Gem Jewel Tragus Bar (Crystal)', '£2.99', 'crystal-gem-jewel-1-2-x-6mm-tragus-bar') }] },
  { id: 'staple-bar', type: 'Staple Bar', group: 'Surface', gauge: '1.6mm', size: '10–16mm span', fits: ['Neck Surface', 'Chest Surface', 'Hip Surface', 'Wrist Surface'],
    desc: 'Two 90° bends make a staple. The flat bridge runs under the skin and only the balls sit on top, which puts less pressure on a surface piercing.',
    how: 'Both balls unscrew from external threads.',
    variants: [{ label: 'Polished Titanium', model: 'staple', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Externally Threaded Staple Surface Bar (Silver)', 'FROM £5.99', 'blue-banana-silver-polished-titanium-1-6mm-staple-surface-barbell') }] },

  // ---------------- Studs & Tops ----------------
  { id: 'labret', type: 'Labret', group: 'Studs & Tops', gauge: '1.2mm', size: '6–12mm long', fits: ['Labret', 'Monroe', 'Medusa', 'Helix', 'Tragus', 'Conch', 'Lobe'],
    desc: 'A post with a flat disc fixed to the back, so it sits flush inside the lip or behind cartilage.',
    how: 'The jewelled top unscrews from the inside of the post.',
    variants: [{ label: 'Jewelled', model: 'labret-aqua', metal: 'steel', product: P('Blue Banana Surgical Steel Internally Threaded Jewelled Labret (Aqua)', '£4.00 was £4.99', 'blue-banana-polished-surgical-steel-1-2mm-internally-aqua-jewelled-threaded-labret') }] },
  { id: 'threadless-top', type: 'Threadless Top', group: 'Studs & Tops', gauge: 'Fits 1.2mm threadless posts', size: '4mm stone', fits: ['Labret', 'Helix', 'Conch', 'Tragus', 'Nostril', 'Lobe'],
    desc: 'The decorative end for push-fit jewellery: a claw-set crystal on a thin pin, shown here in a threadless labret base.',
    how: 'The bent pin pulls straight out of the hollow post.',
    variants: [{ label: 'Claw Gem On Base', model: 'threadless-claw', metal: 'ptitanium', product: P('Blue Banana Polished Titanium 4mm Claw Gem Threadless Top (Crystal)', '£5.00', 'blue-banana-threadless-top-crystal-4mm'), also: P('Blue Banana Polished Titanium Threadless Labret Base (Silver)', '£2.99', 'pol-ti-lab-thr-less-base') }] },
  { id: 'piercing-add-on', type: 'Piercing Add On', group: 'Studs & Tops', gauge: 'Fits 1.6mm external threads', size: '5mm', fits: ['Tongue', 'Navel', 'Nipple', 'Eyebrow', 'Industrial'],
    desc: 'Every add-on screws onto the same thread, so one bar can wear the lot. Watch them swap: glitter ball, gold jewelled ball, UV dice, star and heart.',
    how: 'Each add-on unscrews and the next one screws on.', loop: true,
    variants: [{ label: 'Five Add Ons', model: 'addons', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Jewelled Glitter Ball (Capri)', '£3.00', 'blue-banana-surgical-steel-5mm-capri-jewelled-glitter-balll'), also: P('Blue Banana Acrylic Externally Threaded UV Dice Add On (Blue)', '£0.10 was £1.00', 'blue-banana-acrylic-uv-4mm-blue-dice-add-on') }] },
  { id: 'nose-stud', type: 'Nose Stud', group: 'Studs & Tops', gauge: '0.8mm', size: '7mm post', fits: ['Nostril'],
    desc: 'Three wire shapes hold a nose stud in. The screw curls behind the nostril, the L-bend hooks and the bone has a small ball that pops through.',
    how: 'Shaped wires have no closure: the bend or the ball holds them in.',
    variants: [
      { label: 'Nose Screw', model: 'nose-screw', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Threadless Nose Stud (Large Amethyst)', '£3.00', 'blue-banana-polished-titanium-2mm-amethyst-nose-stud') },
      { label: '3-Shape Set', model: 'nose-3shape', metal: 'steel', product: P('Blue Banana Surgical Steel 3-Shape Nose Wire Set (Silver)', '£9.99', '3-nose-wire-steel-3-shapes') },
      { label: 'Retainer', model: 'nose-retainer', metal: 'steel', product: P('Blue Banana Acrylic Nose Wire Retainer (Transparent)', '£1.00', 'blue-banana-acrylic-transparent-1-2mm-nose-wire-retainer') }] },

  // ---------------- Rings ----------------
  { id: 'bcr', type: 'BCR', group: 'Rings', gauge: '1.2mm', size: '10mm diameter', fits: ['Lobe', 'Helix', 'Septum', 'Nostril', 'Eyebrow', 'Lip'],
    desc: 'A ball closure ring. The ring is made slightly too small, so its own spring holds the bead, and a dimple on each side of the bead keeps it seated.',
    how: 'The ring flexes open, the bead pops out and the ring springs back.',
    variants: [{ label: 'Surgical Steel', model: 'bcr', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless BCR (Silver)', '£3.00', 'blue-banana-silver-surgical-steel-2-4mm-bcr') }] },
  { id: 'segment-ring', type: 'Segment Ring', group: 'Rings', gauge: '1.2mm', size: '10mm diameter', fits: ['Septum', 'Daith', 'Helix', 'Rook', 'Nostril'],
    desc: 'Instead of a bead, a short piece of the ring itself comes out. Closed up, it looks like one unbroken hoop.',
    how: 'The ring is flexed open and the segment pops free.',
    variants: [{ label: 'Surgical Steel', model: 'segment', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless Segment Ring (Silver)', 'FROM £2.99', 'steel-segment-ring') }] },
  { id: 'hinged-segment-ring', type: 'Hinged Segment Ring', group: 'Rings', gauge: '1.2mm', size: '8–10mm diameter', fits: ['Septum', 'Daith', 'Helix', 'Conch', 'Tragus', 'Lip'],
    desc: 'The clicker. A short segment swings out on a tiny riveted hinge, then a tongue on its tip clicks into a socket in the ring. No tools needed.',
    how: 'The segment swings open on its hinge and clicks shut.',
    variants: [
      { label: 'Eternity', model: 'clicker-eternity', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Threadless Eternity Hinged Segment Ring (Silver)', '£9.99', 'pol-ti-hin-ring-eternity') },
      { label: 'Opal', model: 'clicker-opal', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless Opal Hinged Segment Ring (Silver)', '£9.99', 'steel-silver-opal-hinged-segment-ring') },
      { label: 'Black', model: 'clicker-black', metal: 'pvdblack', product: P('Blue Banana Surgical Steel Threadless Hinged Segment Ring (Black)', '£8.99', 'black-hinged-segment-ring') }] },
  { id: 'seamless-ring', type: 'Seamless Ring', group: 'Rings', gauge: '1.2mm', size: '10mm diameter', fits: ['Lobe', 'Helix', 'Nostril', 'Septum', 'Tragus'],
    desc: 'A plain hoop with no closure at all. You twist the ends past each other sideways, and never pull them apart, so it keeps its shape.',
    how: 'The ends twist apart sideways and twist back.',
    variants: [{ label: 'Surgical Steel', model: 'seamless', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless Seamless Ring (Silver)', '£3.00', 'blue-banana-silver-coloured-surgical-steel-1-2mm-seamless-ring') }] },
  { id: 'ring', type: 'Ring', group: 'Rings', gauge: '0.8–1.2mm', size: '8mm diameter', fits: ['Nostril', 'Septum'],
    desc: 'Nose and septum rings: a fine twist-open hoop in sterling silver, or a hinged septum ring with a row of crystals that hang below the nose.',
    how: 'The nose ring twists open, and the septum ring clicks open on a hinge.',
    variants: [
      { label: 'Nose Ring', model: 'nose-ring', metal: 'silver', product: P('Blue Banana Sterling Silver Threadless Nose Ring (Silver)', '£3.99', 'blue-banana-nose-ring-clip-1-2-x-10mm-silver') },
      { label: 'Crystal Septum', model: 'septum-crystal', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless Crystal Hinged Septum Ring (Silver)', '£5.99', 'blue-banana-8mm-hinged-crystal-septum-ring') }] },
  { id: 'daith-ring', type: 'Daith Ring', group: 'Rings', gauge: '1.2mm', size: '10mm', fits: ['Daith', 'Rook', 'Helix'],
    desc: 'A heart-shaped ring for the fold above the ear canal. The point of the heart sits in the daith, and the ends meet in the dip at the top.',
    how: 'The ends twist apart sideways at the dip.',
    variants: [{ label: 'Heart', model: 'daith-heart', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless Heart Daith Ring (Silver)', '£3.00', 'blue-banana-silver-surgical-steel-1-2mm-daith-heart-ring') }] },

  // ---------------- Ear ----------------
  { id: 'earring-hoop', type: 'Earring Hoop', group: 'Ear', gauge: '0.8mm post', size: '9mm hoop', fits: ['Lobe', 'Helix'],
    desc: 'Huggies: chunky little hoops where only a thin hinged post goes through the ear, so they hug the lobe.',
    how: 'The post swings up on its hinge and clicks into the far side.',
    variants: [{ label: 'Huggie Pair', model: 'huggies', metal: 'silver', product: P('Blue Banana Sterling Silver Threadless Huggie Clicker Hoops Pair (Silver)', '£14.99', 'hoops-huggie-silv') }] },
  { id: 'earring-stud', type: 'Earring Stud', group: 'Ear', gauge: '0.8mm post', size: '5mm stone', fits: ['Lobe'],
    desc: 'Claw-set round crystals on titanium posts, with screw-on backs so they can\'t slip off the way butterfly backs do.',
    how: 'The back unscrews from the threaded post.',
    variants: [{ label: 'Round Crystal Pair', model: 'studs', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Externally Threaded Round Crystal Stud Earrings (Silver)', 'FROM £10.99', 'blue-banana-polished-titanium-round-crystal-stud-earrings-clear-crystal') }] },
  { id: 'ear-cuff', type: 'Ear Cuff', group: 'Ear', gauge: 'No piercing', size: 'One size', fits: ['Helix', 'Conch'],
    desc: 'No piercing needed. An open band squeezes onto the rim of the ear, with a heart of pavé crystals on the front.',
    how: 'Just squeeze it onto the ear: there are no moving parts.',
    variants: [{ label: 'Hearts', model: 'ear-cuff-hearts', metal: 'plasmagold', product: P('Blue Banana Plasma Gold Hearts Ear Cuff (Gold)', '£1.99', 'blue-banana-gold-hearts-ear-cuff') }] },
  { id: 'ear-hanger', type: 'Ear Hanger', group: 'Ear', gauge: 'Stretched lobes', size: '10mm and up', fits: ['Stretched Ear'],
    desc: 'A saddle hanger for stretched lobes. The thin hook hangs through the hole and the weight of the crescent keeps it in place.',
    how: 'Gravity does the work: it simply hangs.',
    variants: [{ label: 'Loop Saddle', model: 'saddle-hanger', metal: 'steel', product: P('Blue Banana Surgical Steel Threadless Loop Saddle Hanger (Silver)', '£9.99', 'blue-banana-surgical-steel-loop-saddle-hanger-silver') }] },

  // ---------------- Surface ----------------
  { id: 'microdermal-anchor', type: 'Microdermal Anchor', group: 'Surface', gauge: '1.6mm', size: '2.5mm post', fits: ['Cheek', 'Collarbone Surface', 'Chest Surface', 'Hand Surface', 'Hip Surface'],
    desc: 'A single-point piercing. The foot sits under the skin, and the holes in it let tissue grow through to lock it in. Only the top shows.',
    how: 'The top unscrews and the anchor stays put.',
    variants: [
      { label: 'Green Opal', model: 'dermal-opal', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Opal Microdermal (Green)', '£4.99', 'blue-banana-opal-microdermal-green') },
      { label: 'Skin Diver', model: 'skin-diver', metal: 'ptitanium', product: P('Blue Banana Polished Titanium Externally Threaded Skin Diver (Rose)', '£15.00', 'blue-banana-rose-polished-titanium-3mm-skin-diver') }] },
  { id: 'microdermal-top', type: 'Microdermal Top', group: 'Surface', gauge: 'Fits 1.6mm anchors', size: '5mm', fits: ['Cheek', 'Collarbone Surface', 'Chest Surface', 'Hip Surface'],
    desc: 'Swap the look without touching the anchor. This glitter top is packed with aurora borealis crystals.',
    how: 'It screws into the anchor\'s internal thread.',
    variants: [{ label: 'Glitter AB', model: 'dermal-glitter', metal: 'steel', product: P('Blue Banana Surgical Steel Externally Threaded Glitter Dermal Top (Aurora Borealis)', '£4.00', 'blue-banana-aurora-borealis-surgical-steel-5mm-glitter-dermal-top') }] },

  // ---------------- Stretched ----------------
  { id: 'plug', type: 'Plug', group: 'Stretched', gauge: '6–16mm', size: 'Single and double flare', fits: ['Stretched Ear'],
    desc: 'Solid plugs in every material Blue Banana sells, from screw-fit steel to natural stone with an O-ring behind the lobe.',
    how: 'Stone and acrylic plugs have an O-ring that rolls off, steel plugs have a back that screws off, and wood and silicone plugs simply flex in.',
    variants: [
      { label: 'Steel Gem', model: 'plug-steelgem', metal: 'steel', product: P('Blue Banana Steel Gem Plug (Crystal)', '£3.99', 'blue-banana-steel-crystal-gem-plug') },
      { label: 'Rose Quartz', model: 'plug-rosequartz', metal: null, product: P('Blue Banana Rose Quartz Crystal Ear Plug (Pink)', '£4.99', 'blue-banana-pink-rose-quartz-crystal-ear-plug') },
      { label: "Tiger's Eye", model: 'plug-tigerseye', metal: null, product: P("Blue Banana Tiger's Eye Gemstone Ear Plug (Brown)", '£4.99', 'blue-banana-brown-tigers-eye-gemstone-ear-plug-4-16mm') },
      { label: 'Moonstone', model: 'plug-moonstone', metal: null, product: P('Blue Banana Moonstone Gemstone Ear Plug (Opal White)', '£4.99', 'blue-banana-moonstone-gemstone-ear-plug-4-16mm') },
      { label: 'Wood', model: 'plug-wood', metal: null, product: P('Blue Banana Wood Pale Ear Plug (Brown)', '£5.75', 'blue-banana-pale-wood-plug-16-25-mm-brown') },
      { label: 'Silicone', model: 'plug-silicone', metal: null, product: P('Blue Banana Silicone Star Plug (Black/Pink)', '£0.10 was £2.99', 'blue-banana-silicone-black-and-pink-star-plug-6-20mm') },
      { label: 'Acrylic', model: 'plug-acrylic', metal: null, product: P('Blue Banana Acrylic Plain Ear Plug (Black)', '£3.00', 'blue-banana-acrylic-black-plain-ear-plug') }] },
  { id: 'tunnel', type: 'Tunnel', group: 'Stretched', gauge: '3–24mm', size: 'Screw-fit', fits: ['Stretched Ear'],
    desc: 'A hollow plug, so you can see straight through the lobe, and much lighter than a solid one. This one is black steel with a screw-fit back.',
    how: 'The back flare unscrews.',
    variants: [{ label: 'Black Steel', model: 'tunnel-black', metal: 'pvdblack', product: P('Blue Banana Surgical Steel Flesh Tunnel (Black)', '£2.49 was £2.99', 'blue-banana-surgical-steel-black-flesh-tunnel-3-24mm') }] },
  { id: 'flesh-tube', type: 'Flesh Tube', group: 'Stretched', gauge: '3–24mm', size: 'No flare', fits: ['Stretched Ear'],
    desc: 'A plain steel tube with no flares at all. A rubber O-ring each side keeps it in place.',
    how: 'Each O-ring rolls off its own end.',
    variants: [{ label: 'O-Ring Tube', model: 'flesh-tube', metal: 'steel', product: P('Blue Banana Surgical Steel Flesh Tube 3-24mm (Black/White)', '£3.00', 'blue-banana-silver-surgical-steel-flesh-tube-3-24mm') }] },
  { id: 'stretcher', type: 'Stretcher', group: 'Stretched', gauge: '1.6–18mm', size: 'Taper', fits: ['Stretched Ear', 'Lobe'],
    desc: 'A taper pushes a lobe up one size, then the matching plug follows it through. O-rings hold it while the lobe settles.',
    how: 'The O-rings roll off and the taper slides out.',
    variants: [
      { label: 'Glitter Acrylic', model: 'taper-glitter', metal: null, product: P('Blue Banana Acrylic Glitter Ear Stretcher (Blue)', '£3.50', 'blue-banana-acrylic-blue-glitter-ear-stretcher-12-18mm') },
      { label: 'Steel', model: 'taper-steel', metal: 'steel', product: P('Blue Banana Steel O-Rings Taper (Silver)', '£7.99', 'steel-taper-w-o-rings-silv') }] },
];

// ---------------- Where it's going ----------------
// Hotspots sit on the line drawings in anatomy.js (400 x 560 box). Sizes are the typical healed sizes
// most people wear; a new piercing is fitted by the piercer, who says when it can be changed.
const PL = (area, id, name, x, y, items, gauge, length) => ({ area, id, name, x, y, items, gauge, length });
export const AREAS = [
  { id: 'ear', name: 'Ear' },
  { id: 'face', name: 'Face' },
  { id: 'body', name: 'Body' },
];
export const PLACEMENTS = [
  PL('ear', 'helix', 'Helix', 324, 120, ['labret', 'threadless-top', 'hinged-segment-ring', 'seamless-ring', 'bcr'], '1.2mm', '6–8mm bar or 8mm ring'),
  PL('ear', 'forward-helix', 'Forward Helix', 176, 150, ['labret', 'threadless-top'], '1.2mm', '6mm bar'),
  PL('ear', 'industrial', 'Industrial', 262, 58, ['industrial-bar', 'straight-barbell'], '1.6mm', '32–38mm bar'),
  PL('ear', 'rook', 'Rook', 214, 196, ['curved-barbell', 'daith-ring'], '1.2mm', '6–8mm bar'),
  PL('ear', 'flat', 'Flat', 304, 196, ['labret', 'threadless-top'], '1.2mm', '6–8mm bar'),
  PL('ear', 'daith', 'Daith', 196, 248, ['daith-ring', 'hinged-segment-ring', 'circular-barbell'], '1.2mm', '8–10mm ring'),
  PL('ear', 'tragus', 'Tragus', 168, 326, ['tragus-bar', 'labret', 'threadless-top'], '1.2mm', '6mm bar'),
  PL('ear', 'conch', 'Conch', 238, 316, ['labret', 'threadless-top', 'bcr', 'ear-cuff'], '1.2mm', '6–8mm bar or 10–12mm ring'),
  PL('ear', 'snug', 'Snug', 288, 300, ['curved-barbell'], '1.2mm', '6–8mm bar'),
  PL('ear', 'anti-tragus', 'Anti Tragus', 244, 384, ['tragus-bar', 'curved-barbell'], '1.2mm', '6–8mm bar'),
  PL('ear', 'lobe', 'Lobe', 222, 458, ['earring-stud', 'labret', 'seamless-ring', 'bcr', 'earring-hoop'], '1.2mm', '6–8mm bar or 8–10mm ring'),
  PL('ear', 'stretched', 'Stretched Lobe', 252, 494, ['plug', 'tunnel', 'flesh-tube', 'stretcher', 'ear-hanger'], '2mm and up', 'Sized to your stretch'),
  PL('face', 'eyebrow', 'Eyebrow', 286, 198, ['curved-barbell', 'bcr'], '1.2mm', '8–10mm bar'),
  PL('face', 'nostril', 'Nostril', 224, 328, ['nose-stud', 'ring', 'threadless-top'], '0.8–1mm', '6–8mm stud or 8mm ring'),
  PL('face', 'septum', 'Septum', 200, 349, ['circular-barbell', 'hinged-segment-ring', 'ring'], '1.2–1.6mm', '8–10mm'),
  PL('face', 'cheek', 'Cheek', 286, 342, ['microdermal-anchor', 'microdermal-top'], 'Microdermal', 'Fitted by your piercer'),
  PL('face', 'medusa', 'Medusa', 200, 370, ['labret', 'threadless-top'], '1.2mm', '6–8mm bar'),
  PL('face', 'monroe', 'Monroe', 238, 374, ['labret', 'threadless-top'], '1.2mm', '6–8mm bar'),
  PL('face', 'tongue', 'Tongue', 200, 404, ['straight-barbell', 'piercing-add-on'], '1.6mm', '16mm bar'),
  PL('face', 'lip', 'Lip Ring', 246, 410, ['bcr', 'seamless-ring', 'circular-barbell'], '1.2mm', '8–10mm ring'),
  PL('face', 'labret', 'Labret', 200, 452, ['labret', 'threadless-top'], '1.2mm', '6–10mm bar'),
  PL('body', 'neck', 'Neck Surface', 222, 60, ['staple-bar', 'microdermal-anchor'], 'Surface or microdermal', 'Fitted by your piercer'),
  PL('body', 'collarbone', 'Collarbone', 276, 120, ['microdermal-anchor', 'staple-bar'], 'Surface or microdermal', 'Fitted by your piercer'),
  PL('body', 'chest', 'Chest Surface', 200, 170, ['staple-bar', 'microdermal-anchor'], 'Surface or microdermal', 'Fitted by your piercer'),
  PL('body', 'nipple', 'Nipple', 254, 222, ['nipple-bar', 'straight-barbell', 'circular-barbell'], '1.6mm', '12–16mm bar'),
  PL('body', 'navel', 'Navel', 200, 356, ['navel-bar', 'curved-barbell'], '1.6mm', '10mm bar'),
  PL('body', 'hip', 'Hip Surface', 302, 430, ['microdermal-anchor', 'staple-bar'], 'Surface or microdermal', 'Fitted by your piercer'),
];

// ---------------- Real Blue Banana product photos ----------------
// From the Blue Banana site build (bluebananatest). Each is the same kind of piece as the 3D model,
// so it shows the real thing next to the render; it is not always the exact product modelled.
const PH = (file, n, slug, zoom = 1) => ({ zoom, src: `assets/bb/blue-banana-${file}-480.jpg`, src2: `assets/bb/blue-banana-${file}-840.jpg`, n, u: BB + slug });
export const PHOTOS = {
  labret: PH('polished-titanium-internally-threaded-labret-silver', 'Polished Titanium Internally Threaded Labret (Silver)', 'lab-pol-ti-int-thr-silv'),
  bcr: PH('surgical-steel-threadless-chunky-bcr-silver', 'Surgical Steel Chunky BCR (Silver)', 'surg-steel-bcr-silv-ext'),
  'hinged-segment-ring': PH('coloured-titanium-threadless-hinged-segment-ring-rainbow', 'Coloured Titanium Hinged Segment Ring (Rainbow)', 'rainbow-1mm-hinged-segment-ringg'),
  'seamless-ring': PH('14k-gold-threadless-seamless-ring-gold', '14K Gold Seamless Ring (Gold)', 'thrless-seamless-ring-14k-gold-gold'),
  stretcher: PH('steel-o-rings-taper-silver', 'Steel O-Rings Taper (Silver)', 'steel-taper-w-o-rings-silv'),
  'flesh-tube': PH('steel-xl-tunnels-o-ring-silver', 'Steel XL Tunnels O Ring (Silver)', 'tunnels-o-ring-xl-steel-silv'),
  'thread-internal': PH('plasma-gold-internally-threaded-jewelled-ball-aqua', 'Plasma Gold Internally Threaded Jewelled Ball (Aqua)', 'plas-gold-jew-ball-int-thr-aqua', 2.6),
  'thread-external': PH('plasma-gold-externally-threaded-jewelled-ball-capri', 'Plasma Gold Externally Threaded Jewelled Ball (Capri)', 'blue-banana-plasma-gold-5mm-capri-jewelled-balll', 1.7),
};
