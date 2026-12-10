/**
 * character-overlay.js
 * ---------------------------------------------------------------------------
 * Builds the interactive layer that sits exactly on top of the artwork:
 *
 *   <svg class="stage__overlay">               (over the <img> artwork)
 *     <g class="highlights">
 *       <image class="highlight" data-character="fern" …/>   one per character,
 *       …                                     painted by highlight-layers.js
 *     </g>
 *     <g class="character" data-character="fern">
 *       <path class="hitbox" role="button" tabindex="0" …/>  clickable shape
 *       <path class="focus-ring" …/>                         keyboard outline
 *     </g>
 *     …
 *   </svg>
 *
 * The SVG uses the image's own pixel coordinates (its viewBox), so the shapes
 * from js/characters.js, and the highlights, line up with the artwork at
 * every size. The hitbox and focus ring use a character's `regions`; the
 * highlight is painted from their exact outline, `highlight`, when they
 * have one.
 *
 * This module decides when a character is lit (hovered with a mouse or pen,
 * focused with the keyboard, their letter is open, or their envelope below
 * the picture is pointed at) and toggles the
 * `is-lit` class on their highlight. The fade itself is CSS
 * (css/styles.css, "Characters").
 *
 * (Why the highlights are images inside this SVG rather than separate
 * layers: separate composited layers make browsers redraw the whole artwork
 * slightly softer while a highlight is showing.)
 */

import { paintHighlightLayers } from './highlight-layers.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Small helper: create an SVG element with attributes. */
function svgEl(name, attributes = {}) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

/** Convert "x,y x,y …" polygon strings into one SVG path `d` attribute. */
export function regionsToPath(regions) {
  return regions
    .map((points) => {
      const pairs = points.trim().split(/\s+/);
      return `M${pairs.join(' L')} Z`;
    })
    .join(' ');
}

/**
 * Create the overlay.
 *
 * @param {object}   options
 * @param {SVGSVGElement} options.svg        the empty <svg> on top of the image
 * @param {HTMLImageElement} options.image   the artwork <img>
 * @param {object}   options.artwork          ARTWORK from characters.js
 * @param {object[]} options.characters       CHARACTERS from characters.js
 * @param {(character) => string} options.labelFor  accessible label text
 * @param {(character, trigger: Element) => void} options.onSelect
 * @returns {{ setActive(id: string|null): void, setPreview(id: string|null): void, getHitbox(id): Element|null }}
 */
export function createCharacterOverlay({ svg, image, artwork, characters, labelFor, onSelect }) {
  const { width, height } = artwork;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.replaceChildren();

  const highlights = svgEl('g', { class: 'highlights', 'aria-hidden': 'true' });
  svg.append(highlights);

  const entries = new Map();
  let activeId = null;
  let previewId = null;

  /** Lit while hovered with a mouse/pen, keyboard-focused, its letter is open,
   *  or it is being previewed from elsewhere (its envelope). */
  function refresh(entry) {
    const lit = entry.hovered || entry.focused || entry.id === activeId || entry.id === previewId;
    entry.highlight?.classList.toggle('is-lit', lit);
  }

  for (const character of characters) {
    const d = regionsToPath(character.regions);

    const group = svgEl('g', { class: 'character', 'data-character': character.id });
    group.style.setProperty('--debug-color', character.debugColor || '#ff00aa');

    const hitbox = svgEl('path', {
      class: 'hitbox',
      d,
      role: 'button',
      tabindex: 0,
      'aria-label': labelFor(character),
      'aria-haspopup': 'dialog',
    });

    const focusRing = svgEl('path', { class: 'focus-ring', d, 'aria-hidden': 'true' });

    group.append(hitbox, focusRing);
    svg.append(group);

    const entry = {
      id: character.id,
      d,
      highlightPath: character.highlight ? regionsToPath(character.highlight) : d,
      hitbox,
      highlight: null,
      hovered: false,
      focused: false,
    };
    entries.set(character.id, entry);

    // Hover: real pointers only, so a tap doesn't leave a character lit.
    hitbox.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      entry.hovered = true;
      refresh(entry);
    });
    hitbox.addEventListener('pointerleave', () => {
      entry.hovered = false;
      refresh(entry);
    });

    // Keyboard focus lights the character too, but not focus that follows a
    // click or tap (see trackInputModality in js/main.js).
    hitbox.addEventListener('focus', () => {
      entry.focused =
        document.documentElement.dataset.input !== 'pointer' && hitbox.matches(':focus-visible');
      refresh(entry);
    });
    hitbox.addEventListener('blur', () => {
      entry.focused = false;
      refresh(entry);
    });

    // Mouse, pen and touch all arrive here as a click.
    hitbox.addEventListener('click', () => onSelect(character, hitbox));

    // Keyboard: behave like a real button (Enter or Space).
    hitbox.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(character, hitbox);
      }
    });
  }

  // Paint the highlights in the background once the artwork has loaded.
  // The characters work (click, keyboard) before this finishes; only the
  // glow appears a moment later.
  paintHighlightLayers({
    image,
    artwork,
    characters,
    pathFor: (id) => entries.get(id).highlightPath,
    onLayer(id, canvas, box) {
      canvas.toBlob((blob) => {
        canvas.width = 0; // free the canvas memory
        if (!blob) return;
        const entry = entries.get(id);
        entry.highlight = svgEl('image', {
          class: 'highlight',
          'data-character': id,
          href: URL.createObjectURL(blob),
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          preserveAspectRatio: 'none',
        });
        highlights.append(entry.highlight);
        refresh(entry);
      }, 'image/png');
    },
  }).catch((error) => {
    console.warn('[birthday] Character highlights could not be painted:', error);
  });

  return {
    /** Keep a character lit (e.g. while their letter is open). */
    setActive(id) {
      activeId = id;
      entries.forEach(refresh);
    },
    /** Light a character from outside the picture (e.g. hovering their envelope). */
    setPreview(id) {
      previewId = id;
      entries.forEach(refresh);
    },
    /** The focusable hitbox for a character, useful for returning focus. */
    getHitbox(id) {
      return entries.get(id)?.hitbox ?? null;
    },
  };
}
