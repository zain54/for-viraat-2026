# Configuration

Everything that can be changed without touching the site's code. Personal
text lives in `js/messages.js`; technical settings in `js/settings.js`; the
title, icon and link preview in the `<head>` of `index.html`.

*This document describes the whole experience, surprises included.*

Contents: [Letters and text](#letters-and-text) ·
[Introduction](#introduction) · [Music](#music) ·
[Sound effects](#sound-effects) · [Celebration](#celebration) ·
[Atmosphere](#atmosphere) · [Title, icon and link preview](#title-icon-and-link-preview) ·
[Release version](#release-version)

---

## Letters and text

All in **`js/messages.js`**. The values below are illustrative; the file
holds the real ones.

```js
export const BIRTHDAY = { name: 'Viraat' };      // the page heading

export const INTRO_TEXT = {                      // the dark opening screen
  firstVisit: {
    line: 'A little something from all of us.',
    dedication: 'For Viraat',
    prompt: 'click to open...',
    promptTouch: 'tap to open...',               // the same, on touch screens
  },
  returning: {                                   // every visit after the first
    line: '',                                    // empty: not shown
    dedication: 'Welcome back, Viraat.',
    prompt: 'click to return...',
    promptTouch: 'tap to return...',
  },
};

export const LETTER_ADDRESS = 'For Viraat';     // small heading above the final letter

export const FINAL_LETTER = {                    // the collective letter
  title: 'From all of us',
  envelopeLabel: 'One last letter',
  align: 'center',      // set like a dedication; 'left' reads better when long
  italicOpening: true,  // the first paragraph in italics
  message: `…`,
};

export const MESSAGES = [
  {
    characterId: 'fern',         // fern, himmel, frieren or stark
    characterName: 'Fern',       // on the envelope, and at the top of the letter
    friendName: 'Example Name',  // the sender: revealed only inside the letter
    message: `…`,
  },
  // … one entry per character
];
```

**Guess first, then find out.** On the main page, envelopes, highlights and
screen-reader labels only ever name the character. Opening a letter reveals
the sender at its top: the character in small capitals in their colour,
then "*from* Example Name". The collective letter has its own heading:
`LETTER_ADDRESS` above `FINAL_LETTER.title`. The four individual letters
are always set flush left.

### Writing a message

- Write each paragraph on **one line**; it wraps on screen by itself. VS
  Code's **Alt + Z** turns on word wrap for reading long lines.
- A **blank line** starts a new paragraph. A **single line break** is kept
  (for sign-offs or a short poem).
- Spaces at the start and end of each line are ignored, so indent freely.
- Text is shown exactly as written, as plain text: HTML tags appear as typed
  and can't affect the page. Quotes, apostrophes, emoji and accents are fine.

### Characters that need escaping

Messages sit between backticks (a JavaScript template literal), so three
things must be written specially inside them:

| To show | Write | Why |
|---|---|---|
| `` ` `` (backtick) | `` \` `` | a bare backtick ends the message |
| `${` | `\${` | a bare `${` starts a code expression (`$` or `{` alone are fine) |
| `\` (backslash) | `\\` | a lone backslash is either dropped (`\d` shows as `d`) or stops the whole file loading (`\u`, `\x`, `\1`) |

Names and titles sit between single quotes. An apostrophe there would end
the text: use double quotes instead (`friendName: "Ana D'Souza"`), or write
`\'`. A backslash there is also written `\\`.

If `js/messages.js` can't load, the page stays blank and the browser console
(F12) names the line. If a `characterId` is misspelled or a character has
no message, the console says which (`[birthday] messages.js: …`).

---

## Introduction

A near-black card with warm embers and the lines of `INTRO_TEXT` fading in
one by one. A click or tap anywhere opens it; with the keyboard, Tab reaches
the prompt, and Enter or Space works from anywhere. Opening it starts the
music, fades the text, lifts the dark to the page colour, and brings in the
heading, the picture, the envelopes and the hint (about two seconds). The
prompt breathes slowly, and holds still with reduced motion.

- **Switch it off:** `INTRO.enabled = false` in `js/settings.js`.
- **Timing:** `--intro-exit-delay` and `--intro-exit-fade` in the design
  tokens at the top of `css/styles.css`, plus the arrival delays in section
  "7. Introduction".
- **A different background:** everything behind the text is inside
  `<div class="intro__backdrop">` in `index.html`. Replace its contents or
  styles; `js/screens/intro.js` doesn't need to change.

---

## Music

### Soundtrack

In **`js/settings.js`**:

```js
export const SOUNDTRACK = {
  playlist: [
    {
      src: 'assets/audio/Time Flows Ever Onward.mp3',
      title: 'Time Flows Ever Onward',
      artist: 'Evan Call',
      album: 'Frieren Original Soundtrack',
    },
    // … The Precious Moments We Share, Growing Up
    { src: 'assets/audio/From the Heart.mp3', title: 'From the Heart', artist: '', album: '' },
  ],
  shuffle: true,       // the starting setting (the visitor can change it)
  volume: 0.5,         // the starting volume, 0–1
  fadeInMs: 4000,      // fade from silence when the music first starts
  crossfadeMs: 2000,   // overlap between one track and the next
};
```

- **Artist and album** show under the title in the player and, where
  supported, on a phone's lock screen. Leave a field `''` to hide it.
  "From the Heart" has none because its source hasn't been confirmed.
- **To add a track:** put the file in `assets/audio/` and add an entry. Spaces
  in file names are fine. Keep files to a few MB; the first track starts
  loading during the introduction.
- **Order:** with shuffle on, every track plays once per round in random
  order, and a new round never starts with the track that just ended. With
  shuffle off, the list plays in order. Either way it loops, crossfading.
- The music starts with the click on the introduction (browsers allow sound
  only after one). It pauses while the tab is hidden and resumes on return,
  unless the visitor paused it.
- **Missing or broken files are skipped**; with none at all the site is
  silent and the player stays hidden. The console says what's missing.

### Music player

A small pill in the bottom-right corner: a note icon (moving bars while
music plays), the current title (icon only on phones) and a chevron. It
opens a panel with the title, artist and album, a draggable progress bar
with times, shuffle, previous, play/pause, next, mute, a volume slider with
its percentage, and the track list. The current track is highlighted, with a
small equalizer in place of its number (still when paused, or with reduced
motion). "Previous" steps back through what actually played, or restarts the
track if it's a few seconds in.

The panel closes with Escape, a click elsewhere, or when a letter opens. It
works with Tab, Enter, Space and touch. Volume, mute and shuffle are
remembered between visits.

---

## Sound effects

Three short files for the celebration, in **`js/settings.js`**:

```js
export const SOUND_EFFECTS = {
  toast: { src: 'assets/audio/toast.mp3', volume: 0.45 },        // the mugs meeting (0.36 s)
  magic: { src: 'assets/audio/magic.mp3', volume: 0.75 },        // the chime (3.1 s)
  fireworks: { src: 'assets/audio/fireworks.wav', volume: 0.25 }, // (2.3 s)
};
```

- **Volumes** are 0–1, as heard at a music volume of 0.3 or more; below
  that they soften with the visitor's slider, and they follow mute. They
  don't depend on the default music volume. `magic.mp3` is a quiet
  recording, hence its higher number.
- **Formats:** anything browsers play (MP3, WAV, M4A, OGG). A missing file
  only makes its moment silent.
- **Timing:** all three are downloaded and decoded as soon as the main page
  shows, so they start exactly on cue. They overlap freely.

---

## Celebration

When the fourth letter is closed, the four characters raise a toast and the
collective letter opens. From then on, two things sit beneath the picture:
the gold envelope, which simply opens the collective letter, and
**Cheers!**, which raises the toast again.

**The first time** (from the moment the fourth letter is dismissed):

| Time | What happens |
|---|---|
| 0 s | The music begins to soften; the picture can't be clicked for the moment. |
| 0.8 s | `toast.mp3` and `magic.mp3`: a golden glimmer between the mugs, a faint ring, and glowing motes radiating outward. |
| 1.5 s | `fireworks.wav`: confetti in gold, cream and the characters' colours, and soft firework bursts beside the picture (above and below it on phones). |
| 2.5 s | The collective letter fades in; confetti and fireworks carry on around it. |
| 4.0 s | The music starts coming back, once the sounds have finished. |
| 5.0 s | The effects have faded; back to the everyday atmosphere. |

**Every time after that**, pressing **Cheers!** beside the gold envelope
plays it again with a shorter lead-in, and without the letter:

| Time | What happens |
|---|---|
| 0 s | The music begins to soften. |
| 0.2 s | Toast and chime, glimmer and motes. |
| 0.8 s | Fireworks and confetti. |
| ~3.5 s | The music starts coming back (after the sounds). |
| ~4.5 s | The effects are gone. |

Only the waiting is shorter; the sounds always play in full.

- **One at a time:** presses of Cheers! during a celebration are ignored
  (it shows dimmed until the effects are gone).
- **The gold envelope** never plays the celebration; it opens the letter,
  every time. Opened while a Cheers! toast is still going, the effects carry
  on around the letter.
- **Closing the letter early** during the first celebration fades the
  effects and sounds out within 0.4 s and brings the music back.
- **No automatic repeats:** it plays by itself only once. If the page is
  closed during it, it plays again on the next visit so the letter is never
  missed; after that, only Cheers! starts it.
- **Music:** softened to a fifth (at the default volume, a level that keeps
  the effects clearly above it), never restarted, never louder than the
  visitor had it, and the softened level is never saved as their volume.
- **Layering:** while the letter is open, the effects show in front of its
  dimmed background but behind the paper, so they never cover a word.
- **Reduced motion:** only the glimmer and the sounds, then the letter (at
  1.3 s the first time, 0.5 s after that). No flashing or shaking ever.

```js
export const CELEBRATION = {
  enabled: true,                   // false: the collective letter just opens, no Cheers!
  toastPoint: { x: 1095, y: 600 }, // where the mugs meet, in artwork pixels
  timing: {                        // the first time
    toastAt: 800, magicAt: 800, fireworksAt: 1500, letterAt: 2500,
    restoreAt: 4000, fadeOutAt: 4000, endAt: 5000, reducedMotionLetterAt: 1300,
  },
  replay: true,                    // false: no Cheers! button
  replayTiming: {                  // every time after that (Cheers!)
    toastAt: 200, magicAt: 200, fireworksAt: 800, letterAt: 1200,
    restoreAt: 3500, fadeOutAt: 3500, endAt: 4500, reducedMotionLetterAt: 500,
  },
  interrupted: { fadeMs: 400, musicRestoreMs: 1200 }, // the letter closed early
  glimmer: { size: 0.17, strength: 0.8, ring: true },  // size: share of picture width
  magicParticles: { count: 40, spreadMs: 1400, speed: 1, size: 1 },
  confetti: { count: 110 },        // optionally colors: ['#c9a24f', …]
  fireworks: { bursts: 5, sparks: 34, spacingMs: 450 },
  music: { duckTo: 0.2, duckMs: 800, restoreMs: 2000, maxDuckMs: 8000 },
};
```

Times are in milliseconds. `toastPoint` is in pixels of the original
artwork (2493 × 1564), so the glimmer stays on the mugs at every screen
size; find a point with `?debug=true` and Alt + click. `confetti.count` is
for a 1440 × 900 screen and scales with it. `maxDuckMs` guarantees the music
is back by then whatever happens.

The collective letter is dressed a little differently: a gold double rule,
a flourish under the heading, and a wax seal with a small "2026" beneath it.
The year is written into `index.html` (`<p class="letter__year">`), so it
stays 2026 whenever the site is revisited.

---

## Atmosphere

Quiet, unclickable, and clear of the characters, letters and keyboard. In
**`js/settings.js`** (0 switches a part off, 1 is the default, higher is
stronger):

```js
export const AMBIENT = {
  particles: { enabled: true, count: 42, speed: 1, opacity: 1, size: 1 },             // main page
  introParticles: { enabled: true, count: 34, speed: 0.8, opacity: 0.85, size: 1 },   // the intro's embers
  grain: 1,        // paper texture
  lighting: 1,     // warm light around the picture, slowly shifting
  vignette: 1,     // soft shading towards the edges
  ornaments: true, // the divider under the heading and the corner flourishes
};
```

- **Motes:** glowing specks in muted gold, cream and warm white drifting
  upward. `count` is for a 1440 × 900 screen; phones get fewer. They rest
  while a letter is open or the tab is hidden.
- **Grain, light and vignette:** `body::after`, `body::before` and
  `html::after` in section "8. Atmosphere" of `css/styles.css`. They sit over
  the page background; the artwork's colours are untouched.
- **Ornaments:** a small divider under the heading, and **three** faint
  corner flourishes (top left, top right, bottom left; the music player has
  the bottom right). The flourishes appear only when the window is at least
  1100 × 640 pixels.
- **Colours:** `--envelope-ink`, `--envelope-paper`, `--gold` and the other
  design tokens at the top of `css/styles.css`. Each character's colour is
  its `accent` in `js/characters.js`.

With reduced motion (a system setting), the motes and drifting light are
off, the introduction simply fades, and the celebration is only a glimmer.

---

## Title, icon and link preview

All in the `<head>` of **`index.html`**. Link previews read only that file,
never the JavaScript.

- **Tab title:** `For Viraat — 2026`.
- **Tab icon:** `assets/favicon.svg` (a sprig of blue-moon weed) and
  `assets/apple-touch-icon.png` (180 × 180) for iPhones and iPads.
- **Link preview:** title `For Viraat · 2026`, description `A little
  something from all of us.`, and `assets/social-preview.jpg`: a dark card
  with "For Viraat", three small blue flowers and a quiet "2026", so the
  illustration stays a surprise.
- **A different preview picture:** a 1200 × 630 JPEG or PNG under 300 KB
  (WhatsApp may ignore larger ones) in `assets/`. Update `og:image`,
  `twitter:image` (both as the full `https://` address; most apps ignore a
  relative one), `og:image:width`, `og:image:height` and `og:image:alt`.
  Apps cache previews, so a change can take a while to appear.
- **Toolbar colour:** each screen sets its own `data-theme-color`.
- **Search engines:** `<meta name="robots" content="noindex, nofollow, …">`
  asks them not to list the site. It doesn't make it private.

---

## Release version

`PROGRESS_VERSION` at the top of `js/settings.js` (currently `'preview-1'`).
Changing it to any new value, such as `'final'`, makes every visitor start
afresh on their next visit; their sound settings are kept. See
[DEVELOPMENT.md](DEVELOPMENT.md#saved-progress-and-storage) for how it
works.
