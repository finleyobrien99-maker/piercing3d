// Line drawings for the piercing finder: an ear from the side, a face and a torso from the front.
// Drawn in Blue Banana's flat style: near-white forms, ink outlines, one darker tone for depth.
// Every drawing uses a 400 x 560 box so hotspot positions can be stored as plain numbers.

const INK = '#1d1c1b', SKIN = '#fbfaf8', DEEP = '#d4cfc9', SHADE = '#e9e5e0';
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill = SKIN, w = 3) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
// a raised ridge: a wide ink stroke with a narrower light stroke on top, so it reads as a rounded fold
const ridge = (d, w = 22) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${SKIN}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const EAR = [
  // whole ear, front edge towards the face on the left
  shape('M170 225 C150 175 160 95 215 60 C262 30 336 50 350 122 C362 186 352 262 330 318 C316 352 302 384 300 424 C298 476 276 516 238 518 C200 520 182 494 184 462 C186 438 192 420 190 404 C172 398 156 382 150 358 C144 334 146 304 156 288 C162 278 168 268 166 256 C165 244 172 236 170 225 Z'),
  // scapha: the groove inside the helix rim, round the top and down the back
  shape('M200 128 C226 92 300 80 322 132 C336 184 324 248 306 300 C294 334 282 358 272 380 C262 360 272 326 282 294 C298 244 304 188 294 150 C286 118 236 106 214 136 Z', SHADE, 2.5),
  // triangular fossa between the two crura of the antihelix
  shape('M206 184 C214 160 226 138 240 128 C254 146 264 168 268 192 C248 188 226 186 206 184 Z', DEEP, 2.5),
  // concha: the bowl around the ear canal
  shape('M204 212 C236 204 268 208 276 236 C284 272 280 330 262 360 C248 380 216 384 200 370 C184 356 178 330 178 300 C178 264 184 226 204 212 Z', DEEP, 2.5),
  // crus of the helix running into the bowl
  shape('M170 228 C196 232 222 246 238 264 C222 264 196 256 174 250 Z', SKIN, 2.5),
  // ear canal, partly hidden by the tragus
  `<ellipse cx="194" cy="316" rx="13" ry="18" fill="${INK}"/>`,
  // tragus and antitragus
  shape('M152 292 C170 286 190 302 190 326 C190 348 176 362 156 360 C150 340 148 312 152 292 Z'),
  shape('M214 386 C226 366 256 360 270 374 C276 390 258 402 236 402 C226 402 216 396 214 386 Z'),
  // a soft crease in the lobe
  line('M214 478 C226 492 246 494 262 484', 2.5),
].join('');

const FACE = [
  // ears behind the head
  shape('M70 220 C50 214 40 236 46 262 C52 290 64 304 80 300 Z'),
  shape('M330 220 C350 214 360 236 354 262 C348 290 336 304 320 300 Z'),
  // head and jaw
  shape('M200 38 C292 38 336 110 336 208 C336 300 320 382 284 442 C258 486 230 506 200 506 C170 506 142 486 116 442 C80 382 64 300 64 208 C64 110 108 38 200 38 Z'),
  // hairline
  line('M84 160 C110 96 160 74 200 74 C240 74 290 96 316 160', 2.5),
  // brows
  line('M108 202 C130 186 160 184 182 194', 9),
  line('M218 194 C240 184 270 186 292 202', 9),
  // eyes
  shape('M116 236 C132 220 160 218 178 234 C160 248 132 250 116 236 Z', SKIN, 2.5),
  shape('M222 234 C240 218 268 220 284 236 C268 250 240 248 222 234 Z', SKIN, 2.5),
  `<circle cx="148" cy="234" r="8" fill="${INK}"/><circle cx="252" cy="234" r="8" fill="${INK}"/>`,
  // nose
  line('M188 236 C186 270 176 300 170 320', 2.5),
  shape('M170 320 C164 336 178 350 194 344 C198 350 202 350 206 344 C222 350 236 336 230 320 C226 306 212 302 200 306 C188 302 174 306 170 320 Z'),
  `<ellipse cx="185" cy="335" rx="7" ry="4.5" fill="${INK}"/><ellipse cx="215" cy="335" rx="7" ry="4.5" fill="${INK}"/>`,
  // philtrum
  line('M194 352 C194 364 192 372 190 380', 2), line('M206 352 C206 364 208 372 210 380', 2),
  // lips
  shape('M146 398 C166 384 186 378 200 386 C214 378 234 384 254 398 C230 404 214 402 200 404 C186 402 170 404 146 398 Z', DEEP, 2.5),
  shape('M146 398 C170 404 186 402 200 404 C214 402 230 404 254 398 C238 426 220 436 200 436 C180 436 162 426 146 398 Z', SHADE, 2.5),
  // chin crease
  line('M178 470 C192 478 208 478 222 470', 2.5),
].join('');

const BODY = [
  // neck and torso, cropped at the hips; the arms fall away at the edges
  shape('M166 30 C168 60 164 82 150 92 C120 106 76 110 56 132 C40 150 38 190 46 234 C54 278 72 322 80 372 C86 410 78 470 70 548 L330 548 C322 470 314 410 320 372 C328 322 346 278 354 234 C362 190 360 150 344 132 C324 110 280 106 250 92 C236 82 232 60 234 30 Z'),
  // collarbones
  line('M180 104 C160 114 126 114 92 124', 3),
  line('M220 104 C240 114 274 114 308 124', 3),
  // chest
  line('M98 222 C130 248 168 250 190 236', 3),
  line('M210 236 C232 250 270 248 302 222', 3),
  `<circle cx="146" cy="222" r="6" fill="${DEEP}" stroke="${INK}" stroke-width="2.5"/><circle cx="254" cy="222" r="6" fill="${DEEP}" stroke="${INK}" stroke-width="2.5"/>`,
  // centre line and stomach
  line('M200 150 C200 190 200 230 200 300', 2),
  line('M150 300 C170 312 230 312 250 300', 2),
  // navel
  `<ellipse cx="200" cy="356" rx="7" ry="11" fill="${DEEP}" stroke="${INK}" stroke-width="2.5"/>`,
  // hip lines
  line('M110 420 C140 440 162 470 176 520', 2.5),
  line('M290 420 C260 440 238 470 224 520', 2.5),
].join('');

export const DRAWINGS = {
  ear: `<svg viewBox="0 0 400 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An ear, seen from the side">${EAR}</svg>`,
  face: `<svg viewBox="0 0 400 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A face, seen from the front">${FACE}</svg>`,
  body: `<svg viewBox="0 0 400 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A torso, seen from the front">${BODY}</svg>`,
};
