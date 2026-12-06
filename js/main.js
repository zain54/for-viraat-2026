/**
 * main.js
 * ---------------------------------------------------------------------------
 * Starts the site: reads the configuration, sets up the shared letter, and
 * shows the first screen.
 *
 * Where things live
 *   js/messages.js                   names, letters and other text (edit this one)
 *   js/settings.js                   music, celebration and atmosphere settings
 *   js/characters.js                 artwork + clickable character regions
 *   js/screens/*.js                  one module per screen (intro, gathering)
 *   js/components/letter.js          the letter pop-up (also the final letter)
 *   js/components/character-overlay.js  clickable SVG layer + highlight
 *   js/components/envelopes.js       the named envelopes beneath the picture
 *   js/components/music-player.js    the music player in the corner
 *   js/audio.js                      playlist, volume, effects, ducking
 *   js/celebration.js                the birthday toast (and its replays)
 *   js/ambient.js                    drifting motes, atmosphere strengths
 *   js/progress.js                   letters read, final letter, visits
 *   js/storage.js                    remembering between visits
 *   js/events.js                     shared events between modules
 *   js/debug.js                      ?debug=true hitbox inspector
 */

import {
  BIRTHDAY, MESSAGES, INTRO_TEXT, LETTER_ADDRESS, FINAL_LETTER,
} from './messages.js';
import { INTRO, SOUNDTRACK, SOUND_EFFECTS, CELEBRATION, AMBIENT, PROGRESS_VERSION } from './settings.js';
import { ARTWORK, CHARACTERS } from './characters.js';
import { createLetter } from './components/letter.js';
import { createMusicPlayer } from './components/music-player.js';
import { createAudio } from './audio.js';
import { createDust, applyAtmosphere } from './ambient.js';
import { createProgress } from './progress.js';
import { handleResetParameter, applyProgressVersion, migrateLegacyKeys } from './storage.js';
import { emit, on } from './events.js';
import { isDebugRequested, enableDebug } from './debug.js';
import * as intro from './screens/intro.js';
import * as gathering from './screens/gathering.js';

/**
 * Screens, keyed by the `data-screen` attribute of their <section> in
 * index.html. To add one: create js/screens/<name>.js with a `mount`
 * function (and optionally `enter` / `leave`), add a
 * <section data-screen="<name>" hidden> to index.html, and list it here.
 */
const SCREENS = {
  intro,
  gathering,
};

/** The introduction is skipped with ?skipintro, in debug mode, or if disabled. */
function firstScreen() {
  const params = new URLSearchParams(window.location.search);
  const skip = !INTRO.enabled || params.has('skipintro') || isDebugRequested();
  return skip ? 'gathering' : 'intro';
}

/* -------------------------------------------------------------------------- */

/** Check messages.js against characters.js and explain any mismatch. */
function indexMessages(messages, characters) {
  const byId = new Map();
  const known = new Set(characters.map((c) => c.id));

  for (const entry of messages) {
    if (!known.has(entry.characterId)) {
      console.warn(
        `[birthday] messages.js: "${entry.characterId}" is not a character id. ` +
          `Use one of: ${[...known].join(', ')}.`,
      );
      continue;
    }
    if (byId.has(entry.characterId)) {
      console.warn(`[birthday] messages.js: "${entry.characterId}" has more than one message; using the first.`);
      continue;
    }
    byId.set(entry.characterId, entry);
  }
  for (const id of known) {
    if (!byId.has(id)) console.warn(`[birthday] messages.js: no message for "${id}" yet.`);
  }
  return byId;
}

/**
 * Shows one screen at a time.
 *   show(name)     mount (first time), show, and call the screen's `enter`.
 *                  The previous screen's `leave` may return a promise (an
 *                  exit animation); it is hidden once that settles, so the
 *                  two can overlap.
 *   prepare(name)  mount a screen ahead of time without showing it.
 * Each section can set data-theme-color for the browser's toolbar colour.
 */
function createScreenManager(context) {
  const sections = new Map(
    [...document.querySelectorAll('[data-screen]')].map((el) => [el.dataset.screen, el]),
  );
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const mounted = new Set();
  let currentName = null;

  function prepare(name) {
    const section = sections.get(name);
    const screen = SCREENS[name];
    if (!section || !screen || mounted.has(name)) return;
    mounted.add(name);
    screen.mount(section, context);
  }

  function show(name) {
    const section = sections.get(name);
    const screen = SCREENS[name];
    if (!section || !screen) {
      console.error(`[birthday] Unknown screen "${name}".`);
      return;
    }
    if (name === currentName) return;

    const previous = currentName;
    if (previous === null) {
      // First screen: make sure no other section shows.
      sections.forEach((el, key) => { el.hidden = key !== name; });
    }
    const leaving = previous ? SCREENS[previous].leave?.(sections.get(previous), { to: name }) : null;

    section.hidden = false;
    prepare(name);
    currentName = name;
    if (themeMeta && section.dataset.themeColor) themeMeta.content = section.dataset.themeColor;
    screen.enter?.(section, { from: previous });
    emit('screen:enter', { name, from: previous });

    if (previous) {
      Promise.resolve(leaving).finally(() => {
        if (currentName !== previous) sections.get(previous).hidden = true;
      });
    }
  }

  return { show, prepare, get current() { return currentName; } };
}

/**
 * Remember whether the visitor last used a pointer (mouse, touch, pen) or the
 * keyboard, as <html data-input="pointer|keyboard">. Some browsers (Safari)
 * show focus outlines when focus is restored after a tap; CSS uses this to
 * show the character focus outline only to keyboard users.
 */
function trackInputModality() {
  const root = document.documentElement;
  const set = (mode) => {
    if (root.dataset.input !== mode) root.dataset.input = mode;
  };
  window.addEventListener('pointerdown', () => set('pointer'), true);
  window.addEventListener('keydown', (event) => {
    if (!event.metaKey && !event.ctrlKey && !event.altKey) set('keyboard');
  }, true);
}

/* -------------------------------------------------------------------------- */

function start() {
  migrateLegacyKeys(); // saved before storage names were per-site
  applyProgressVersion(PROGRESS_VERSION); // a new edition starts afresh
  handleResetParameter(); // ?resetprogress (before anything reads progress)
  applyAtmosphere(AMBIENT);
  trackInputModality();

  const letter = createLetter(document.querySelector('[data-letter]'), {
    onOpen: (view) => emit('letter:open', { characterId: view.id }),
    onClose: (view) => emit('letter:close', { characterId: view.id }),
  });

  // Music (with its player) and drifting motes. Both begin once the main
  // screen is showing; the music itself only after a click, which the
  // introduction provides.
  const audio = createAudio({ soundtrack: SOUNDTRACK, effects: SOUND_EFFECTS });
  const player = createMusicPlayer(audio);
  const dust = createDust(AMBIENT.particles);

  const progress = createProgress(CHARACTERS);

  on('screen:enter', ({ name, from }) => {
    if (name !== 'gathering') return;
    const afterIntro = from === 'intro';
    player.reveal(afterIntro ? 2000 : 0);
    dust.start(afterIntro ? 1100 : 0);
    // Have the toast's sounds ready in good time (the toast also plays
    // again whenever the final letter is reopened).
    audio.prepareEffects();
  });
  // Rest the motes while a letter is open (the blurred backdrop would
  // otherwise be redrawn every frame), and fold the player away.
  on('letter:open', () => {
    dust.hold('letter');
    player.collapse();
  });
  on('letter:close', () => dust.release('letter'));

  const context = {
    birthday: BIRTHDAY,
    artwork: ARTWORK,
    characters: CHARACTERS,
    messages: indexMessages(MESSAGES, CHARACTERS),
    introText: INTRO_TEXT,
    introParticles: AMBIENT.introParticles,
    letterAddress: LETTER_ADDRESS,
    finalLetter: FINAL_LETTER,
    celebration: CELEBRATION,
    progress,
    letter,
    audio,
  };

  const screens = createScreenManager(context);
  context.screens = screens; // lets a screen move on to the next one
  screens.show(firstScreen());

  if (isDebugRequested()) {
    enableDebug({ svg: document.querySelector('[data-overlay]'), characters: CHARACTERS });
  }

  document.documentElement.classList.add('is-ready');
}

start();
