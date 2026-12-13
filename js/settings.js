/**
 * settings.js
 * ---------------------------------------------------------------------------
 * Technical settings: the introduction, the music, the birthday
 * celebration and the ambient atmosphere. Names and all personal text live
 * in js/messages.js.
 *
 * Every number here can be changed freely; if something is left out, a
 * sensible default is used.
 */

/**
 * Which edition of the site this is. Change it (to anything different, e.g.
 * 'final') and every visitor starts afresh on their next visit: letters
 * unread, the first-visit introduction, the final letter locked again. Their
 * volume, mute and shuffle settings are kept. An ordinary refresh never
 * resets anything; only a new value here does.
 */
export const PROGRESS_VERSION = 'final';

/**
 * The name this site saves its progress and music settings under, in the
 * visitor's browser. Every site on zain54.github.io shares one storage, so
 * a future birthday site needs its own name here (e.g. 'for-viraat-2027'),
 * or it would read and overwrite this one's.
 */
export const STORAGE_NAMESPACE = 'for-viraat-2026';

/** The dark "click to open…" screen shown before the main page. */
export const INTRO = {
  enabled: true,
  // While working on the site: ?skipintro skips it (so does ?debug=true),
  // and ?resetprogress makes the next visit a first visit again.
};

/**
 * The soundtrack: played in a shuffled order (no repeats until all have
 * played), crossfading from one track to the next. Titles, artists and
 * albums are shown in the music player; edit them freely. If a file is
 * missing it is skipped; with none at all, the site is silent and the
 * player stays hidden.
 */
export const SOUNDTRACK = {
  // artist and album appear under the title in the player
  // ("Evan Call · Frieren Original Soundtrack"); leave them '' to hide them.
  // "From the Heart" couldn't be confirmed as part of the soundtrack, so it
  // has none yet: fill them in if you know.
  playlist: [
    {
      src: 'assets/audio/Time Flows Ever Onward.mp3',
      title: 'Time Flows Ever Onward',
      artist: 'Evan Call',
      album: 'Frieren Original Soundtrack',
    },
    {
      src: 'assets/audio/The Precious Moments We Share.mp3',
      title: 'The Precious Moments We Share',
      artist: 'Evan Call',
      album: 'Frieren Original Soundtrack',
    },
    {
      src: 'assets/audio/Growing Up.mp3',
      title: 'Growing Up',
      artist: 'Evan Call',
      album: 'Frieren Original Soundtrack',
    },
    {
      src: 'assets/audio/From the Heart.mp3',
      title: 'From the Heart',
      artist: '',
      album: '',
    },
  ],
  shuffle: true,       // the starting setting (the visitor can change it)
  volume: 0.5,         // the starting volume, 0–1 (the visitor can change it)
  fadeInMs: 4000,      // fade from silence when the music first starts
  crossfadeMs: 2000,   // overlap between one track and the next
};

/**
 * Sound effects for the birthday toast. Volumes are 0–1, as heard at a music
 * volume of 0.3 or more; below that they soften with the visitor's volume
 * slider, and they follow mute.
 * (magic.mp3 is a naturally quiet recording, hence its higher volume.)
 * All three are downloaded and decoded as soon as the main page shows, so
 * they start exactly on time. A missing file just means that moment is
 * silent. Any format the browsers can play works (MP3, WAV, M4A, OGG…).
 */
export const SOUND_EFFECTS = {
  toast: { src: 'assets/audio/toast.mp3', volume: 0.45 },     // the mugs meeting
  magic: { src: 'assets/audio/magic.mp3', volume: 0.75 },     // the magical chime
  fireworks: { src: 'assets/audio/fireworks.wav', volume: 0.25 },
};

/**
 * The birthday toast. The first time, it plays by itself once the fourth
 * letter is dismissed; after that, again every time the final letter is
 * reopened from its gold envelope, with a shorter lead-in. Times are in
 * milliseconds from the dismissal (or the click on the gold envelope).
 */
export const CELEBRATION = {
  enabled: true,

  // Where the four mugs meet, in pixels of the original artwork
  // (2493 × 1564). Find a point with ?debug=true (Alt + click copies it).
  toastPoint: { x: 1095, y: 600 },

  // The first time (the automatic reveal).
  timing: {
    toastAt: 800,          // toast.mp3 + the golden glimmer between the mugs
    magicAt: 800,          // magic.mp3 + glowing motes radiating outward
    fireworksAt: 1500,     // fireworks.wav + confetti and firework bursts
    letterAt: 2500,        // the final letter begins to fade in
    restoreAt: 4000,       // the music starts coming back (once the sounds have finished)
    fadeOutAt: 4000,       // the effects start to fade…
    endAt: 5000,           // …and are gone: back to the everyday atmosphere
    reducedMotionLetterAt: 1300, // with reduced motion: glow only, then the letter
  },

  // "Cheers!" beside the gold envelope, every time after that (the letter
  // doesn't open). Only the waiting is shorter; the sounds play in full.
  replay: true,            // false: no "Cheers!" button
  replayTiming: {
    toastAt: 200,
    magicAt: 200,
    fireworksAt: 800,
    letterAt: 1200,
    restoreAt: 3500,
    fadeOutAt: 3500,
    endAt: 4500,
    reducedMotionLetterAt: 500,
  },

  // Closing the final letter while the celebration is still going: the
  // effects and sounds fade out this quickly and the music comes back.
  interrupted: { fadeMs: 400, musicRestoreMs: 1200 },

  glimmer: { size: 0.17, strength: 0.8, ring: true }, // size: share of picture width
  magicParticles: {
    count: 40,             // glowing motes radiating from the mugs
    spreadMs: 1400,        // released over this long, with the chime
    speed: 1,
    size: 1,
  },
  confetti: { count: 110 },  // for a 1440 × 900 screen (scales with screen size);
                             // colours: gold, cream and the characters' accents,
                             // or give your own: colors: ['#c9a24f', …]
  fireworks: { bursts: 5, sparks: 34, spacingMs: 450 },

  music: {
    duckTo: 0.2,           // music level during the toast (share of normal)
    duckMs: 800,           // how gradually it softens (from the dismissal)
    restoreMs: 2000,       // how gently it comes back (from timing.restoreAt)
    maxDuckMs: 8000,       // it is always back by then, whatever happens
  },
};

/**
 * The everyday atmosphere. 0 switches a part off; 1 is the default; higher
 * is stronger.
 */
export const AMBIENT = {
  // Glowing motes drifting over the main page.
  particles: {
    enabled: true,
    count: 42,     // on a 1440 × 900 screen (fewer on phones, a few more on big screens)
    speed: 1,
    opacity: 1,
    size: 1,
  },
  // The same on the dark introduction (embers).
  introParticles: {
    enabled: true,
    count: 34,
    speed: 0.8,
    opacity: 0.85,
    size: 1,
  },
  grain: 1,        // paper texture
  lighting: 1,     // warm light around the picture, slowly shifting
  vignette: 1,     // soft shading towards the edges of the screen
  ornaments: true, // the small divider under the heading and corner flourishes
};
