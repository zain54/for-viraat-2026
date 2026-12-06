/**
 * events.js
 * ---------------------------------------------------------------------------
 * A tiny shared event hub, so separate parts of the site can react to each
 * other without importing each other directly.
 *
 * Events sent today:
 *   'letter:open'      detail: { characterId }  a letter has been opened
 *   'letter:close'     detail: { characterId }  a letter has been closed
 *                                                (characterId 'all' for
 *                                                the final letter)
 *   'letters:all-read' detail: { read: [ids] }  all four have been read and
 *                                                the celebration begins
 *   'final-letter:revealed'                      the final letter has opened
 *                                                for the first time
 *   'screen:enter'     detail: { name, from }   a screen has been shown
 *                                                (`from`: the previous one)
 *
 * Later features (music cues, Easter eggs…) can listen with
 *   on('letters:all-read', () => { … });
 * without changing the code that sends the event.
 */

const hub = new EventTarget();

/** Send an event to every listener. */
export function emit(type, detail = {}) {
  hub.dispatchEvent(new CustomEvent(type, { detail }));
}

/**
 * Listen for an event. The handler receives the event's `detail` object.
 * Returns a function that removes the listener again.
 */
export function on(type, handler) {
  const listener = (event) => handler(event.detail);
  hub.addEventListener(type, listener);
  return () => hub.removeEventListener(type, listener);
}
