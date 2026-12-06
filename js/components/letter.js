/**
 * letter.js
 * ---------------------------------------------------------------------------
 * The letter that opens over the page when a character (or an envelope) is
 * chosen. The same dialog shows the final letter from everyone, in a
 * slightly more special dress (variant 'collective').
 *
 * Built on the native <dialog> element (markup in index.html), which gives us
 * for free: the rest of the page becoming inert, Tab staying inside the
 * letter, and the Escape key. On top of that this module adds:
 *   • filling in the heading and message, rendered safely as text
 *   • a fade in / fade out (CSS transitions, see css/styles.css "Letter")
 *   • closing by the × button, Escape, or a click outside the paper
 *   • moving focus into the letter, and back to the character afterwards
 */

/**
 * Turn a message string into paragraphs.
 * Blank lines separate paragraphs; single line breaks stay inside a
 * paragraph (CSS `white-space: pre-line` displays them). Indentation is
 * removed so messages can be indented freely in messages.js.
 */
export function toParagraphs(message) {
  const lines = String(message ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim());

  return lines
    .join('\n')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/** Read the dialog's fade duration from CSS, so JS and CSS stay in sync. */
function transitionMs(element) {
  const value = getComputedStyle(element).transitionDuration.split(',')[0].trim();
  const amount = parseFloat(value) || 0;
  return value.endsWith('ms') ? amount : amount * 1000;
}

/**
 * What a letter shows.
 * @typedef {object} LetterView
 * @property {string} id          character id, or 'all' for the final letter
 * @property {string} address     small line above the heading ("Fern", "For Viraat")
 * @property {string} [lead]      small word before the name ("from")
 * @property {string} name        the heading (the sender, "From all of us")
 * @property {string} message     the letter text (see toParagraphs)
 * @property {string} [accent]    colour for the small touches
 * @property {string} [variant]   'collective' for the final letter
 * @property {'left'|'center'} [align]  how the message is set (default left)
 * @property {boolean} [italicOpening]  first paragraph in italics
 */

/**
 * @param {HTMLDialogElement} dialog  the <dialog data-letter> element
 * @param {object} [hooks]
 * @param {(view: LetterView) => void} [hooks.onOpen]
 * @param {(view: LetterView) => void} [hooks.onClose]
 */
export function createLetter(dialog, { onOpen, onClose } = {}) {
  const paper = dialog.querySelector('.letter__paper');
  const scroller = dialog.querySelector('[data-letter-scroll]');
  const addressEl = dialog.querySelector('[data-letter-address]');
  const leadEl = dialog.querySelector('[data-letter-lead]');
  const nameEl = dialog.querySelector('[data-letter-name]');
  const bodyEl = dialog.querySelector('[data-letter-body]');
  const closeButton = dialog.querySelector('[data-letter-close]');

  let current = null; // { view, returnFocusTo }
  let closeTimer = 0;
  let pointerStartedOutside = false;

  function render(view) {
    addressEl.textContent = view.address || '';
    leadEl.textContent = view.lead || '';
    leadEl.hidden = !view.lead;
    nameEl.textContent = view.name || '';
    bodyEl.replaceChildren(
      ...toParagraphs(view.message).map((text, index) => {
        const p = document.createElement('p');
        p.textContent = text; // textContent: never interpreted as HTML
        if (index === 0 && view.italicOpening) p.className = 'letter__opening';
        return p;
      }),
    );
    dialog.style.setProperty('--accent', view.accent || '');
    dialog.classList.toggle('letter--collective', view.variant === 'collective');
    dialog.classList.toggle('letter--centered', view.align === 'center');
  }

  /**
   * Open a letter.
   * @param {LetterView} view
   * @param {Element} [returnFocusTo]  element to focus once the letter closes
   */
  function open(view, returnFocusTo) {
    window.clearTimeout(closeTimer);

    // Already open: swap the content in place and keep the original focus
    // target.
    if (dialog.open && current) {
      onClose?.(current.view);
      current = { view, returnFocusTo: current.returnFocusTo };
      render(view);
      dialog.classList.remove('is-closing');
      dialog.classList.add('is-visible');
      scroller.scrollTop = 0;
      scroller.focus({ preventScroll: true });
      onOpen?.(view);
      return;
    }

    current = { view, returnFocusTo };
    render(view);

    document.documentElement.classList.add('has-letter-open');
    dialog.showModal();
    scroller.scrollTop = 0;
    scroller.focus({ preventScroll: true });

    // Next frame, so the browser registers the starting (hidden) state first
    // and the fade-in actually animates.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => dialog.classList.add('is-visible'));
    });

    onOpen?.(view);
  }

  /** Fade out, then really close the dialog. */
  function close() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    dialog.classList.add('is-closing');
    dialog.classList.remove('is-visible');
    closeTimer = window.setTimeout(() => dialog.close(), transitionMs(dialog));
  }

  // The real cleanup runs on the dialog's own `close` event, so it also
  // happens if the browser closes the dialog by itself.
  dialog.addEventListener('close', () => {
    window.clearTimeout(closeTimer);
    dialog.classList.remove('is-visible', 'is-closing');
    document.documentElement.classList.remove('has-letter-open');

    const closed = current;
    current = null;
    if (!closed) return;

    if (closed.returnFocusTo?.isConnected) {
      closed.returnFocusTo.focus({ preventScroll: true });
    }
    onClose?.(closed.view);
  });

  // Escape: let our fade run instead of closing instantly.
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  closeButton.addEventListener('click', close);

  // Click outside the paper closes the letter. Both the press and the release
  // must be outside, so selecting text and dragging past the edge is safe.
  dialog.addEventListener('pointerdown', (event) => {
    pointerStartedOutside = !paper.contains(event.target);
  });
  dialog.addEventListener('click', (event) => {
    if (pointerStartedOutside && !paper.contains(event.target)) close();
    pointerStartedOutside = false;
  });

  return {
    open,
    close,
    get isOpen() {
      return dialog.open;
    },
    /** The id of the open letter, or null. */
    get currentId() {
      return current?.view.id ?? null;
    },
  };
}
