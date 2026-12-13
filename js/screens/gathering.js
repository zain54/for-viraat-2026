/**
 * gathering.js
 * ---------------------------------------------------------------------------
 * The main screen: Fern, Himmel, Frieren and Stark raising their mugs.
 * Choosing a character (or their envelope beneath the picture) opens the
 * letter that character carries. Who wrote it is revealed only in the
 * letter itself ("FERN / from …"): envelopes, labels and highlights only
 * ever name the character, so Viraat can guess first.
 *
 * Once all four have been read, the birthday toast plays (js/celebration.js)
 * and the final letter, from everyone, opens by itself. After that, two
 * things take the hint's place: the gold envelope, which simply opens the
 * final letter, and "Cheers!", which plays the toast again (with a shorter
 * lead-in, and no letter at the end).
 */

import { createCharacterOverlay } from '../components/character-overlay.js';
import { createEnvelopes } from '../components/envelopes.js';
import { runCelebration } from '../celebration.js';
import { emit, on } from '../events.js';

// How long the arrival from the introduction takes (matches css/styles.css,
// "Arrival from the introduction"); after it, data-arrival becomes "done",
// which ends the parts' animations without restarting the screen's fade-in.
const ARRIVAL_MS = 2200;
const FINAL_ID = 'all';
const FINAL_ACCENT = '#a8823e'; // subdued gold

let startPendingCelebration = null;

export function mount(section, context) {
  const {
    artwork, characters, messages, letter, birthday, progress, audio,
    letterAddress, finalLetter, celebration: celebrationSettings,
  } = context;

  for (const el of section.querySelectorAll('[data-birthday-name]')) {
    el.textContent = birthday.name;
  }

  const hint = section.querySelector('[data-hint]');
  const finalButton = section.querySelector('[data-final-envelope]');
  const cheersButton = section.querySelector('[data-cheers]');
  const nameFor = (character) => messages.get(character.id)?.characterName || character.name;
  let celebrating = false;

  /* ---- letters ---------------------------------------------------------- */

  function openLetter(character, trigger) {
    const entry = messages.get(character.id);
    if (!entry) {
      console.warn(`[birthday] No message for "${character.id}" in js/messages.js.`);
      return;
    }
    if (celebrating) return;
    overlay.setActive(character.id);
    const sender = String(entry.friendName || '').trim();
    letter.open(
      {
        id: character.id,
        address: nameFor(character),          // FERN (small capitals, accent)
        lead: sender ? 'from' : '',
        name: sender || nameFor(character),   // from Friend One
        message: entry.message,
        accent: character.accent,
      },
      trigger,
    );
  }

  function openFinalLetter(trigger) {
    letter.open(
      {
        id: FINAL_ID,
        address: letterAddress,
        lead: '',
        name: finalLetter?.title || 'From all of us',
        message: finalLetter?.message || '',
        accent: FINAL_ACCENT,
        variant: 'collective',
        align: finalLetter?.align,
        italicOpening: finalLetter?.italicOpening,
      },
      trigger,
    );
  }

  const overlay = createCharacterOverlay({
    svg: section.querySelector('[data-overlay]'),
    image: section.querySelector('.stage__art'),
    artwork,
    characters,
    labelFor: (character) => `${nameFor(character)}: open their letter`,
    onSelect: openLetter,
  });

  const envelopes = createEnvelopes(section.querySelector('[data-envelopes]'), {
    characters,
    isRead: progress.has,
    nameFor,
    labelFor: (character, read) => `${nameFor(character)}'s letter (${read ? 'opened' : 'not opened yet'})`,
    onSelect: openLetter,
    onPreview: (id) => overlay.setPreview(id),
  });

  /* ---- the final letter's envelope -------------------------------------- */

  section.querySelector('[data-final-label]').textContent =
    finalLetter?.envelopeLabel || 'One last letter';
  finalButton.setAttribute('aria-label', finalLetter?.envelopeLabel || 'One last letter');
  finalButton.addEventListener('click', () => {
    if (celebrating) return; // the first toast is about to open it anyway
    openFinalLetter(finalButton);
  });

  /* ---- "Cheers!": the toast again, whenever Viraat likes ----------------- */

  cheersButton.hidden =
    celebrationSettings?.enabled === false || celebrationSettings?.replay === false;
  cheersButton.addEventListener('click', () => {
    if (celebrating || active) return; // one celebration at a time
    celebrate({ replay: true });
  });

  function showFinalEnvelope({ animate = true } = {}) {
    if (!animate) {
      hint.classList.add('is-instant');
      requestAnimationFrame(() => requestAnimationFrame(() => hint.classList.remove('is-instant')));
    }
    hint.classList.add('is-complete');
  }

  if (progress.finalUnlocked && progress.finalRevealed) showFinalEnvelope({ animate: false });

  /* ---- the celebration -------------------------------------------------- */

  let active = null; // the running celebration ({ done, cancel }), if any

  /**
   * The first time (replay false): after the fourth letter, once; it opens
   * the final letter and reveals the gold envelope and "Cheers!". After
   * that (replay true): each time "Cheers!" is pressed, with a shorter
   * lead-in and no letter.
   */
  function celebrate({ replay = false } = {}) {
    if (celebrating || active) return;
    if (!replay && progress.finalRevealed) return;

    if (replay) {
      // The page stays usable (a letter can even be opened while it plays,
      // with the celebration around it); only "Cheers!" waits for the end.
      cheersButton.setAttribute('aria-disabled', 'true');
      section.classList.add('is-celebrating');
      const run = runCelebration({
        settings: celebrationSettings || {},
        audio,
        stage: section.querySelector('.stage'),
        artwork,
        accents: characters.map((c) => c.accent).filter(Boolean),
        letterLayer: document.querySelector('[data-letter]'),
        replay: true,
      });
      active = run;
      run.done.finally(() => {
        if (active === run) active = null;
        section.classList.remove('is-celebrating');
        cheersButton.removeAttribute('aria-disabled');
      });
      return;
    }

    celebrating = true;
    progress.markFinalUnlocked();
    emit('letters:all-read', { read: progress.list() });

    // Nothing else can be opened during the lead-in (the picture and the
    // envelopes can't be clicked or tabbed to).
    section.inert = true;
    section.classList.add('is-celebrating');

    const reveal = () => {
      progress.markFinalRevealed();
      showFinalEnvelope();
      section.inert = false;
      celebrating = false;
      openFinalLetter(finalButton);
      emit('final-letter:revealed');
    };

    if (celebrationSettings?.enabled === false) {
      section.classList.remove('is-celebrating');
      window.setTimeout(reveal, 600);
      return;
    }

    const run = runCelebration({
      settings: celebrationSettings || {},
      audio,
      stage: section.querySelector('.stage'),
      artwork,
      accents: characters.map((c) => c.accent).filter(Boolean),
      onLetter: reveal,
      letterLayer: document.querySelector('[data-letter]'),
    });
    run.opensLetter = true;
    active = run;
    run.done.finally(() => {
      if (active === run) active = null;
      section.classList.remove('is-celebrating');
      if (celebrating) {
        // Ended before the letter opened (shouldn't happen): don't stay locked.
        celebrating = false;
        section.inert = false;
      }
    });
  }

  // Interrupted last time (e.g. a refresh mid-celebration): run it once the
  // page is showing (see enter()). If a letter is open by then, its closing
  // starts the celebration instead, so the final letter never stacks on top.
  startPendingCelebration = () => {
    if (progress.celebrationPending && !letter.isOpen) celebrate();
  };

  /* ---- events ----------------------------------------------------------- */

  on('letter:open', ({ characterId }) => progress.markRead(characterId));

  on('letter:close', ({ characterId }) => {
    overlay.setActive(null);
    if (characterId === FINAL_ID) {
      // Closed while the first celebration (which opened it) is still
      // going: end it gently. A "Cheers!" toast carries on regardless.
      if (active?.opensLetter) active.cancel();
      return;
    }
    // The envelope opens as the letter closes, so the change is seen.
    envelopes.refresh(characterId);
    if (progress.allRead && !progress.finalRevealed) {
      // After every other listener has handled this close.
      queueMicrotask(celebrate);
    }
  });
}

/**
 * Called each time the screen is shown. Coming from the introduction, the
 * heading, picture and text fade in one after another (CSS does the
 * animation); keyboard focus moves to the heading, since the button that
 * had it is gone.
 */
export function enter(section, { from } = {}) {
  const afterArrival = from === 'intro' ? ARRIVAL_MS + 300 : 900;
  window.setTimeout(() => startPendingCelebration?.(), afterArrival);
  if (from !== 'intro') return;
  section.dataset.arrival = 'intro';
  window.setTimeout(() => { section.dataset.arrival = 'done'; }, ARRIVAL_MS);
  section.querySelector('.gathering__title')?.focus({ preventScroll: true });
}
