/**
 * envelopes.js
 * ---------------------------------------------------------------------------
 * The row of four small envelopes beneath the picture, one per letter, in
 * the same order as the characters, each with the character's name beneath
 * it (never the friend's: that's for Viraat to guess). Unopened letters are
 * closed envelopes in a muted neutral colour; once a letter has been read,
 * its envelope shows open, tinted with that character's accent colour. Each
 * envelope is also a button that opens its letter.
 *
 * Hovering or keyboard-focusing an envelope lights its character in the
 * picture, so it's clear whose letter it is.
 */

const CLOSED_ICON = `
  <svg class="envelope__icon envelope__icon--closed" viewBox="0 0 30 26" aria-hidden="true" focusable="false">
    <rect class="envelope__body" x="1.5" y="8.5" width="27" height="16" rx="1.4"/>
    <path class="envelope__line" d="M2.3 9.4 15 18.2 27.7 9.4"/>
  </svg>`;

const OPEN_ICON = `
  <svg class="envelope__icon envelope__icon--open" viewBox="0 0 30 26" aria-hidden="true" focusable="false">
    <path class="envelope__inside" d="M1.5 9.2 15 1.2l13.5 8z"/>
    <rect class="envelope__sheet" x="5" y="4.6" width="20" height="12.5" rx="0.6"/>
    <path class="envelope__body" d="M1.5 9.2v13.9q0 1.4 1.4 1.4h24.2q1.4 0 1.4-1.4V9.2L15 17.6z"/>
  </svg>`;

/**
 * @param {HTMLElement} list  the <ul data-envelopes> element
 * @param {object} options
 * @param {object[]} options.characters
 * @param {(character) => string} options.nameFor   the name shown beneath
 * @param {(character, read: boolean) => string} options.labelFor
 * @param {(id: string) => boolean} options.isRead
 * @param {(character, trigger: Element) => void} options.onSelect
 * @param {(id: string|null) => void} [options.onPreview]  light a character
 * @returns {{ refresh(id: string): void }}
 */
export function createEnvelopes(list, { characters, nameFor, labelFor, isRead, onSelect, onPreview }) {
  const buttons = new Map();
  list.replaceChildren();

  for (const character of characters) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'envelope';
    button.dataset.character = character.id;
    button.setAttribute('aria-haspopup', 'dialog');
    button.style.setProperty('--envelope-accent', character.accent || 'var(--accent)');
    button.innerHTML = `<span class="envelope__art">${CLOSED_ICON}${OPEN_ICON}</span>`;
    const name = document.createElement('span');
    name.className = 'envelope__name';
    name.textContent = nameFor(character);
    button.append(name);

    button.addEventListener('click', () => onSelect(character, button));

    // Light the character in the picture while pointing at their envelope.
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') onPreview?.(character.id);
    });
    button.addEventListener('pointerleave', () => onPreview?.(null));
    button.addEventListener('focus', () => {
      const keyboard =
        document.documentElement.dataset.input !== 'pointer' && button.matches(':focus-visible');
      if (keyboard) onPreview?.(character.id);
    });
    button.addEventListener('blur', () => onPreview?.(null));

    item.append(button);
    list.append(item);
    buttons.set(character.id, { button, character });
  }

  function refresh(id) {
    const entry = buttons.get(id);
    if (!entry) return;
    const read = isRead(id);
    entry.button.classList.toggle('is-open', read);
    entry.button.setAttribute('aria-label', labelFor(entry.character, read));
  }

  buttons.forEach((_, id) => refresh(id));

  return { refresh };
}
