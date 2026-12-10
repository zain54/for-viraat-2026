/**
 * highlight-layers.js
 * ---------------------------------------------------------------------------
 * Paints each character's hover highlight ONCE, into its own <canvas>, right
 * after the page loads. Hovering then only fades a finished picture in and
 * out, which stays smooth on every device (no live filters while animating).
 *
 * Each layer combines two things, both computed from the artwork's pixels:
 *
 *  1. GLOW. The character's silhouette (every pixel inside their outline that
 *     differs from the flat background colour) is blurred into a soft warm
 *     halo. The halo is kept only where the artwork is plain background, so
 *     it lights the empty space around the character and never spills onto a
 *     neighbour's mug, sleeve or cape.
 *
 *  2. LIFT. The character's own pixels, slightly brighter and richer.
 *     Brightness is multiplied, not added, so the black line art stays crisp.
 *     The outline's edge is feathered, so there's no hard line where it
 *     crosses clothing.
 *
 * The outline is the character's `highlight` (their exact shape in the
 * artwork, js/highlight-masks.js), or their clickable `regions` without one.
 *
 * The artwork file itself is never modified. Tune the look with HIGHLIGHT.
 */

/** Highlight tuning. Lengths are in image pixels (the artwork is 2493 wide). */
export const HIGHLIGHT = {
  glowColor: [255, 247, 234], // warm white (RGB)
  glowNear: 5,                // tight glow hugging the outline (blur radius)
  glowNearOpacity: 0.95,
  glowFar: 24,                // wide, soft bloom
  glowFarOpacity: 0.6,
  lift: 1.14,                 // brightness multiplier for the character (1 = off)
  saturate: 1.1,              // colour boost for the character (1 = off)
  feather: 10,                // softness of the lift's edge at region boundaries
};

/** Fallback if ARTWORK.background is missing: the artwork's flat grey-beige. */
const DEFAULT_BACKGROUND = [222, 218, 213];

/** How sharply "different from the background" switches on (higher = sharper). */
const SENSITIVITY = 8 / 255;

/* -------------------------------------------------------------------------- */

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function context(canvas) {
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Let the browser breathe between characters, so loading stays smooth. */
function nextIdle() {
  return new Promise((resolve) =>
    'requestIdleCallback' in window
      ? window.requestIdleCallback(() => resolve(), { timeout: 250 })
      : setTimeout(resolve, 16),
  );
}

async function whenLoaded(image) {
  if (!image.complete || !image.naturalWidth) {
    await new Promise((resolve, reject) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', reject, { once: true });
    });
  }
  try {
    await image.decode();
  } catch {
    /* already decoded, or decode() unsupported: drawing still works */
  }
}

/** Bounding box of a polygon set, padded, clamped to the image, in whole pixels. */
function boundsOf(points, width, height, padding) {
  const xs = points.filter((_, i) => i % 2 === 0);
  const ys = points.filter((_, i) => i % 2 === 1);
  const x = Math.max(0, Math.floor(Math.min(...xs) - padding));
  const y = Math.max(0, Math.floor(Math.min(...ys) - padding));
  return {
    x,
    y,
    width: Math.min(width, Math.ceil(Math.max(...xs) + padding)) - x,
    height: Math.min(height, Math.ceil(Math.max(...ys) + padding)) - y,
  };
}

/**
 * Blur `source` (an alpha shape) into `target` with a soft shadow, the most
 * widely supported way to blur on a canvas. The shape itself is drawn far
 * off-canvas; only its shadow lands. Canvas shadows use σ = shadowBlur / 2.
 */
function addBlurred(target, source, radius, rgba) {
  const ctx = target.getContext('2d');
  const offset = target.width + radius * 6 + 10;
  ctx.save();
  ctx.shadowColor = rgba;
  ctx.shadowBlur = radius * 2;
  ctx.shadowOffsetX = offset;
  ctx.drawImage(source, -offset, 0);
  ctx.restore();
}

/* -------------------------------------------------------------------------- */

/**
 * Per-pixel maps for the whole artwork (0–255):
 *   drawn: how clearly the pixel is part of a drawing (not background)
 *   open:  how clearly the pixel is plain background
 */
function analyseArtwork(pixels, background) {
  const count = pixels.length / 4;
  const drawn = new Uint8ClampedArray(count);
  const open = new Uint8ClampedArray(count);
  const [br, bg, bb] = background;

  for (let i = 0, p = 0; i < count; i += 1, p += 4) {
    const distance =
      Math.min(1, Math.abs(pixels[p] - br) * SENSITIVITY) +
      Math.min(1, Math.abs(pixels[p + 1] - bg) * SENSITIVITY) +
      Math.min(1, Math.abs(pixels[p + 2] - bb) * SENSITIVITY);
    drawn[i] = (2 * distance - 0.2) * 255;
    open[i] = (1.2 - 2 * distance) * 255;
  }
  return { drawn, open };
}

/** Paints one character's highlight into a new canvas. */
function paintCharacter(character, art, path, box) {
  const h = HIGHLIGHT;
  const { pixels, drawn, open, width: W } = art;
  const { x: bx, y: by, width: w, height: hgt } = box;
  const size = w * hgt;

  // The region, hard-edged (for the glow's silhouette)…
  const hardCanvas = makeCanvas(w, hgt);
  const hardCtx = context(hardCanvas);
  hardCtx.translate(-bx, -by);
  hardCtx.fill(path);
  const hard = hardCtx.getImageData(0, 0, w, hgt).data;

  // …and feathered (for the lift).
  const featherCanvas = makeCanvas(w, hgt);
  const featherCtx = context(featherCanvas);
  const offset = w + h.feather * 6 + 10;
  featherCtx.shadowColor = '#000';
  featherCtx.shadowBlur = h.feather * 2;
  featherCtx.shadowOffsetX = offset;
  featherCtx.translate(-bx - offset, -by);
  featherCtx.fill(path);
  const feather = featherCtx.getImageData(0, 0, w, hgt).data;

  // Silhouette of the character's drawn pixels inside the region.
  const shapeCanvas = makeCanvas(w, hgt);
  const shapeCtx = context(shapeCanvas);
  const shape = shapeCtx.createImageData(w, hgt);
  for (let i = 0; i < size; i += 1) {
    const gi = (by + Math.floor(i / w)) * W + bx + (i % w);
    shape.data[i * 4 + 3] = (drawn[gi] * hard[i * 4 + 3]) / 255;
  }
  shapeCtx.putImageData(shape, 0, 0);

  // Glow: a wide bloom plus a tight halo.
  const [gr, gg, gb] = h.glowColor;
  const glowCanvas = makeCanvas(w, hgt);
  addBlurred(glowCanvas, shapeCanvas, h.glowFar, `rgba(${gr},${gg},${gb},${h.glowFarOpacity})`);
  addBlurred(glowCanvas, shapeCanvas, h.glowNear, `rgba(${gr},${gg},${gb},${h.glowNearOpacity})`);
  const glow = context(glowCanvas).getImageData(0, 0, w, hgt).data;

  // Saturation matrix (same as SVG/CSS saturate()).
  const s = h.saturate;
  const m = [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];

  // Final layer: lifted character over glow (glow only on open background).
  const layer = makeCanvas(w, hgt);
  const layerCtx = layer.getContext('2d');
  const out = layerCtx.createImageData(w, hgt);
  const o = out.data;

  for (let i = 0; i < size; i += 1) {
    const q = i * 4;
    const gi = (by + Math.floor(i / w)) * W + bx + (i % w);
    const gp = gi * 4;

    const liftAlpha = (drawn[gi] / 255) * (feather[q + 3] / 255);
    const glowAlpha = (glow[q + 3] / 255) * (open[gi] / 255);
    const alpha = liftAlpha + glowAlpha * (1 - liftAlpha);
    if (alpha <= 0) continue;

    const r = Math.min(255, pixels[gp] * h.lift);
    const g = Math.min(255, pixels[gp + 1] * h.lift);
    const b = Math.min(255, pixels[gp + 2] * h.lift);
    const lr = m[0] * r + m[1] * g + m[2] * b;
    const lg = m[3] * r + m[4] * g + m[5] * b;
    const lb = m[6] * r + m[7] * g + m[8] * b;

    const glowShare = glowAlpha * (1 - liftAlpha);
    o[q] = (lr * liftAlpha + glow[q] * glowShare) / alpha;
    o[q + 1] = (lg * liftAlpha + glow[q + 1] * glowShare) / alpha;
    o[q + 2] = (lb * liftAlpha + glow[q + 2] * glowShare) / alpha;
    o[q + 3] = alpha * 255;
  }
  layerCtx.putImageData(out, 0, 0);
  return layer;
}

/**
 * Paint every character's highlight. Calls onLayer(characterId, canvas, box)
 * as each one is ready; `box` is its position in image pixels.
 *
 * @param {object} options
 * @param {HTMLImageElement} options.image   the artwork <img> (same origin)
 * @param {object}   options.artwork          ARTWORK from characters.js
 * @param {{ id: string, regions: string[], highlight?: string[] }[]} options.characters
 * @param {(id: string) => string} options.pathFor  SVG path data per character
 * @param {(id: string, canvas: HTMLCanvasElement, box: object) => void} options.onLayer
 */
export async function paintHighlightLayers({ image, artwork, characters, pathFor, onLayer }) {
  const { width, height } = artwork;
  await whenLoaded(image);
  await nextIdle();

  const source = makeCanvas(width, height);
  const sourceCtx = context(source);
  sourceCtx.drawImage(image, 0, 0, width, height);
  const pixels = sourceCtx.getImageData(0, 0, width, height).data;
  const { drawn, open } = analyseArtwork(pixels, artwork.background || DEFAULT_BACKGROUND);
  const art = { pixels, drawn, open, width, height };

  for (const character of characters) {
    await nextIdle();
    const outline = character.highlight || character.regions;
    const numbers = outline.join(' ').trim().split(/[\s,]+/).map(Number);
    const box = boundsOf(numbers, width, height, HIGHLIGHT.glowFar * 3);
    const canvas = paintCharacter(character, art, new Path2D(pathFor(character.id)), box);
    onLayer(character.id, canvas, box);
  }
}
