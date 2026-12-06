/**
 * intro.js
 * ---------------------------------------------------------------------------
 * The opening screen: nearly black, a few quiet lines of text, and "click to
 * open…" (or, for someone who has been here before, "Welcome back" and
 * "click to return…"). A click or tap anywhere (or Enter / Space, or the
 * button itself with the keyboard) starts the music and moves on to the
 * main page. Warm embers drift in the dark (js/ambient.js).
 *
 * The look is all CSS (css/styles.css, "Introduction"). The dark background
 * and its soft light are separate layers (.intro__backdrop), so they can
 * later be replaced by an illustration or animation without touching this
 * file. Texts are INTRO_TEXT in js/messages.js.
 *
 * Exit: the text fades out, the dark fades to the warm page colour, and the
 * main screen's heading, picture and hint fade in one after another
 * (js/screens/gathering.js). The intro section is hidden once its fade has
 * finished.
 */

import { createDust } from '../ambient.js';

const NEXT_SCREEN = 'gathering';
const FONT_WAIT_MS = 1200;  // longest wait for the typefaces before fading in
const EXIT_FALLBACK_MS = 3000;

/** Resolve after the element's own opacity transition ends (or a timeout). */
function afterFade(element, timeoutMs) {
  return new Promise((resolve) => {
    const finish = () => {
      element.removeEventListener('transitionend', onEnd);
      window.clearTimeout(timer);
      resolve();
    };
    const onEnd = (event) => {
      if (event.target === element && event.propertyName === 'opacity') finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    element.addEventListener('transitionend', onEnd);
  });
}

let embers = null;

export function mount(section, { introText, introParticles, progress, screens, audio }) {
  const button = section.querySelector('[data-intro-open]');
  const returning = progress.isReturning;
  const text = (returning ? introText?.returning : introText?.firstVisit) || {};
  section.classList.toggle('intro--returning', returning);

  const fill = (selector, value) => {
    const el = section.querySelector(selector);
    if (!el) return;
    if (value) el.textContent = value;
    el.hidden = !value && !el.closest('[data-intro-prompt]');
  };
  fill('[data-intro-line]', text.line);
  fill('[data-intro-dedication]', text.dedication);
  fill('[data-intro-prompt] .only-pointer', text.prompt);
  fill('[data-intro-prompt] .only-touch', text.promptTouch || text.prompt);

  embers = createDust(introParticles, {
    container: section.querySelector('.intro__backdrop'),
    palette: 'night',
    className: 'dust dust--intro',
  });
  embers.start(400);

  let opened = false;

  function open() {
    if (opened || screens.current !== 'intro') return;
    opened = true;
    progress.markVisited();
    // Both inside the click/keypress, which is what lets the music start.
    audio?.start();
    screens.show(NEXT_SCREEN);
  }

  // Anywhere on the screen. (The button's own click bubbles up to here.)
  section.addEventListener('click', open);

  // Enter or Space works even before the button has been focused.
  document.addEventListener('keydown', (event) => {
    if (opened || screens.current !== 'intro') return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target === button) return; // the button's own click handles it
    event.preventDefault();
    open();
  });

  // Fade the text in once the typefaces are ready, so it doesn't change
  // shape while appearing.
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => window.setTimeout(r, FONT_WAIT_MS))]).then(() => {
    section.classList.add('is-shown');
  });

  // Get the main page ready behind the scenes (artwork decoded, highlights
  // painted) while the introduction is showing, so it arrives complete.
  const prepare = () => screens.prepare(NEXT_SCREEN);
  if ('requestIdleCallback' in window) window.requestIdleCallback(prepare, { timeout: 1500 });
  else window.setTimeout(prepare, 300);
}

/** Leaving: start the exit fade; the screen manager hides us afterwards. */
export function leave(section) {
  section.classList.add('is-leaving');
  section.setAttribute('aria-hidden', 'true');
  return afterFade(section, EXIT_FALLBACK_MS).then(() => embers?.stop());
}
