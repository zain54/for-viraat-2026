/**
 * debug.js
 * ---------------------------------------------------------------------------
 * Hitbox debug mode, for checking and refining the clickable regions.
 * Off by default. Turn it on by adding ?debug=true to the address, e.g.
 *   http://localhost:8000/?debug=true
 *
 * While on:
 *   • every character's region is filled with its own translucent colour
 *     (CHARACTERS[].debugColor) and labelled with the character's name
 *   • the exact outline their hover highlight is painted from
 *     (CHARACTERS[].highlight) is drawn as a dashed line in the same colour
 *   • a small panel shows the cursor position in IMAGE coordinates, the same
 *     numbers used in js/characters.js
 *   • Alt + click (Option + click on a Mac) copies that "x,y" point to the
 *     clipboard and logs it to the console, without opening a letter
 */

import { regionsToPath } from './components/character-overlay.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** True when the URL asks for debug mode (?debug, ?debug=true, ?debug=1). */
export function isDebugRequested(search = window.location.search) {
  const params = new URLSearchParams(search);
  if (!params.has('debug')) return false;
  const value = (params.get('debug') || '').toLowerCase();
  return value === '' || value === 'true' || value === '1' || value === 'on';
}

/** Convert a pointer event to image (viewBox) coordinates. */
function toImagePoint(svg, event) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return { x: Math.round(point.x), y: Math.round(point.y) };
}

/**
 * A point inside a character's region to place its label: scans down the
 * middle of the region's bounding box and takes the first point that is
 * actually inside the shape (bounding-box centres can fall on a neighbour).
 */
function labelPointFor(hitbox) {
  const box = hitbox.getBBox();
  const probe = new DOMPoint();
  for (let t = 0.22; t < 0.9; t += 0.04) {
    probe.x = box.x + box.width / 2;
    probe.y = box.y + box.height * t;
    if (hitbox.isPointInFill(probe)) return { x: probe.x, y: probe.y };
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export function enableDebug({ svg, characters }) {
  document.documentElement.classList.add('is-debug');

  // Each character's highlight outline, dashed, over the regions.
  const outlines = document.createElementNS(SVG_NS, 'g');
  outlines.setAttribute('class', 'debug-outlines');
  outlines.setAttribute('aria-hidden', 'true');
  for (const character of characters) {
    if (!character.highlight) continue;
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', regionsToPath(character.highlight));
    path.style.setProperty('--debug-color', character.debugColor || '#ff00aa');
    outlines.append(path);
  }
  svg.append(outlines);

  // A name label inside each character's region.
  const labels = document.createElementNS(SVG_NS, 'g');
  labels.setAttribute('class', 'debug-labels');
  labels.setAttribute('aria-hidden', 'true');
  for (const character of characters) {
    const hitbox = svg.querySelector(`.character[data-character="${character.id}"] .hitbox`);
    if (!hitbox) continue;
    const { x, y } = labelPointFor(hitbox);
    const text = document.createElementNS(SVG_NS, 'text');
    text.setAttribute('x', x);
    text.setAttribute('y', y);
    text.setAttribute('text-anchor', 'middle');
    text.textContent = character.id;
    labels.append(text);
  }
  svg.append(labels);

  // Coordinate read-out.
  const panel = document.createElement('div');
  panel.className = 'debug-panel';
  panel.setAttribute('aria-live', 'off');
  panel.innerHTML = `
    <strong>Hitbox debug</strong>
    <span data-debug-point>Move over the image</span>
    <small>Alt + click copies a point</small>
  `;
  document.body.append(panel);
  const readout = panel.querySelector('[data-debug-point]');

  svg.addEventListener('pointermove', (event) => {
    const point = toImagePoint(svg, event);
    if (!point) return;
    const over = event.target.closest?.('.character')?.dataset.character ?? 'background';
    readout.textContent = `${point.x},${point.y} · ${over}`;
  });

  // Capture phase, so this runs before (and can stop) the character's click.
  svg.addEventListener(
    'click',
    (event) => {
      if (!event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      const point = toImagePoint(svg, event);
      if (!point) return;
      const text = `${point.x},${point.y}`;
      navigator.clipboard?.writeText(text).catch(() => {});
      console.log(`[debug] point ${text}`);
      readout.textContent = `${text} · copied`;
    },
    true,
  );

  console.info(
    '[debug] Hitbox debug mode is on. Regions are drawn from js/characters.js. ' +
      'Alt + click copies image coordinates.',
  );
}
