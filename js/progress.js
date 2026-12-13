/**
 * progress.js
 * ---------------------------------------------------------------------------
 * The visitor's journey, remembered between visits (js/storage.js):
 *
 *   visited         they have opened the introduction before
 *   letters-read    which of the four letters have been opened
 *   final-unlocked  all four have been read, so the final letter exists
 *   final-revealed  the one-time toast and celebration has shown the final
 *                   letter (it never plays by itself again; "Cheers!"
 *                   replays it on request, which isn't saved)
 *
 * Each is stored on its own. If a refresh interrupts the celebration before
 * the final letter appeared, `celebrationPending` is true on the next visit
 * and the celebration simply runs again, so nothing gets stuck.
 */

import { readStored, writeStored } from './storage.js';

const isBoolean = (value) => typeof value === 'boolean';
const isList = (value) => Array.isArray(value) && value.every((id) => typeof id === 'string');

/** @param {{ id: string }[]} characters */
export function createProgress(characters) {
  const ids = characters.map((character) => character.id);
  const read = new Set(readStored('letters-read', [], isList).filter((id) => ids.includes(id)));
  let visited = readStored('visited', false, isBoolean);
  let unlocked = readStored('final-unlocked', false, isBoolean);
  let revealed = readStored('final-revealed', false, isBoolean);

  const allRead = () => ids.every((id) => read.has(id));

  return {
    /** Has this character's letter been opened? */
    has: (id) => read.has(id),

    /** Record a letter as opened. Returns true the first time only. */
    markRead(id) {
      if (!ids.includes(id) || read.has(id)) return false;
      read.add(id);
      writeStored('letters-read', [...read]);
      return true;
    },

    /** All four letters have been opened. */
    get allRead() {
      return allRead();
    },

    list: () => [...read],

    get isReturning() {
      return visited;
    },
    markVisited() {
      if (visited) return;
      visited = true;
      writeStored('visited', true);
    },

    /** The final letter can be opened (all four read at some point). */
    get finalUnlocked() {
      return unlocked || allRead();
    },
    markFinalUnlocked() {
      if (unlocked) return;
      unlocked = true;
      writeStored('final-unlocked', true);
    },

    /** The celebration has already revealed the final letter once. */
    get finalRevealed() {
      return revealed;
    },
    markFinalRevealed() {
      if (revealed) return;
      revealed = true;
      writeStored('final-revealed', true);
    },

    /** Unlocked but never revealed (e.g. a refresh mid-celebration). */
    get celebrationPending() {
      return (unlocked || allRead()) && !revealed;
    },
  };
}
