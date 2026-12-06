# For Viraat — Birthday 2026

Live at **https://zain54.github.io/for-viraat-2026/**

A small birthday site. It opens on a dark card ("A little something from all
of us. For Viraat. click to open..."). One click starts the music and the
page warms into the main picture: Fern, Himmel, Frieren and Stark raising
their mugs. Clicking (or tapping) a character, or the named envelope beneath
them, opens the letter that character carries. Once all four have been read,
the four raise a toast (a golden glimmer at the mugs, confetti and a few
quiet fireworks) and a fifth letter, from all of them, opens by itself. It
stays in a gold envelope beneath the picture from then on.

Plain HTML, CSS and JavaScript. No build step, no backend, no dependencies.

```
index.html                         page markup (screens + letter dialog)
css/styles.css                     all styling, in numbered sections
js/messages.js                     ← names, letters and other text: edit this
js/settings.js                     ← music, celebration and atmosphere settings
js/characters.js                   ← artwork + clickable character shapes
js/main.js                         start-up, screen registry
js/screens/intro.js                the dark "click to open…" screen
js/screens/gathering.js            the main screen (characters, envelopes, final letter)
js/components/character-overlay.js clickable SVG layer + hover highlight
js/components/highlight-layers.js  paints the hover highlights
js/components/letter.js            the letter pop-up (also the final letter)
js/components/envelopes.js         the named envelopes beneath the picture
js/components/music-player.js      the music player in the corner
js/audio.js                        playlist, volume, sound effects, ducking
js/celebration.js                  the birthday toast
js/ambient.js                      drifting motes, atmosphere strengths
js/progress.js                     letters read, final letter, visits
js/storage.js                      remembering things between visits
js/events.js                       small shared event hub
js/debug.js                        ?debug=true hitbox inspector
assets/1343297.webp                the artwork
assets/audio/                      the soundtrack + the toast's sound effects
assets/favicon.svg                 tab icon (a sprig of blue-moon weed)
assets/apple-touch-icon.png        the same, for iPhones and iPads
assets/social-preview.jpg          the picture shown when the link is shared
.nojekyll                          tells GitHub Pages to serve the files as they are
```

---

## Before you share it

1. **The four letters**: open `js/messages.js` and find `MESSAGES`. For each
   character, replace:
   - `friendName: 'Friend One'` with the sender's name, exactly as it should
     appear under "from" at the top of the letter (any length is fine).
     If the name has an apostrophe, use double quotes around it:
     `friendName: "Ana D'Souza"`
   - everything between the backticks after `message:` with their letter.
     Paste it as it is: blank lines between paragraphs, single line breaks
     for sign-offs or poems. Letters of any length scroll inside the page.

   The characters (`characterId`, `characterName`) can stay as they are.
2. **The final letter**: `FINAL_LETTER.message` in the same file. It's set
   centred, like a dedication. If it grows beyond a few short paragraphs,
   change `align: 'center'` to `align: 'left'` there; it reads better.
3. **The things to avoid** in a message: a backtick ( ` ) and the pair `${`.
   Everything else, quotes, apostrophes, emoji, accents, `&`, `<`, is shown
   exactly as typed.
4. **Credits**: fill in what's missing under "Credits and licences" below.
5. **Deploy** (see "Deploying for free with GitHub Pages"), then do the
   checks under "After deploying".

---

## Running it locally

The scripts are JavaScript modules, and browsers only load those from a web
server, not by double-clicking `index.html`. Any simple local server works:

**VS Code:** install the *Live Server* extension, right-click `index.html`, then
**Open with Live Server**.

**Or from a terminal** in this folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

(`npx serve .` works too, if you have Node.)

One difference from the real site: Python's little server can't send part of
a file, so in some browsers (Chrome) **dragging the music player's progress
bar jumps back to the start** locally. Live Server, `npx serve` and GitHub
Pages don't have this problem.

---

## Editing the text and the letters

Everything personal is in **`js/messages.js`**. You don't need to touch any
other file.

```js
export const BIRTHDAY = { name: 'Viraat' };   // the page heading

export const INTRO_TEXT = {                   // the dark opening screen
  firstVisit: {
    line: 'A little something from all of us.',
    dedication: 'For Viraat',
    prompt: 'click to open...',
    promptTouch: 'tap to open...',            // the same, on phones and tablets
  },
  returning: {                                // every visit after the first
    line: '',                                 // empty: not shown
    dedication: 'Welcome back, Viraat.',
    prompt: 'click to return...',
    promptTouch: 'tap to return...',
  },
};

export const LETTER_ADDRESS = 'For Viraat';  // small heading above the final letter

export const FINAL_LETTER = {                 // the fifth letter, from everyone
  title: 'From all of us',
  envelopeLabel: 'One last letter, from all of us',
  align: 'center',      // set like a dedication; 'left' for a longer letter
  italicOpening: true,  // the first paragraph in italics
  message: `
    Here's to all the memories we've yet to make.

    Happy birthday, Viraat.
    With love, from all of us.
  `,
};

export const MESSAGES = [
  {
    characterId: 'fern',      // which character opens this letter
    characterName: 'Fern',    // shown on the envelope, and at the top of the letter
    friendName: 'Friend One', // the sender: revealed only inside the letter
    message: `
      Dear Viraat,

      First paragraph, written on one line however long it is.

      With love,
      Friend One
    `,
  },
  …
];
```

**Guess first, then find out.** On the main page, the envelopes, the
highlights and the screen-reader labels only ever name the character, so
Viraat can guess who is behind each one. Opening a letter reveals the
sender at its top:

```
FERN                 ← the character, small capitals in their colour
from Friend One      ← friendName
```

The final letter keeps its own heading ("For Viraat / From all of us"). It
is set centred, like a dedication, with its first line in italics. For a
longer letter, set `align: 'left'` (and `italicOpening: false` if you like)
in `FINAL_LETTER`. The four individual letters are always set flush left.

Rules for message text (the four letters and `FINAL_LETTER`):

- Write each paragraph on **one line**; it wraps on screen by itself. In VS
  Code, **Alt + Z** turns on word wrap so long lines are easy to read.
- A **blank line** starts a new paragraph.
- A **single line break** is kept, for sign-offs ("With love," / "Name") or a
  short poem.
- Indentation at the start of lines is ignored.
- Quotes and apostrophes are fine. Avoid a backtick `` ` `` and `${`, or
  escape them as `` \` `` and `\${`.
- The text is always shown as plain text. HTML tags are not interpreted, so
  nothing in a message can break the page.

`characterId` must be one of `fern`, `himmel`, `frieren`, `stark`. If a message
is missing or an id is misspelled, the browser console (F12) says which.

(Text in single quotes, like `'For Viraat'`, can't contain an apostrophe
unless it's written as `\'`; use double quotes instead.)

---

## Music

### The soundtrack

The four tracks in `assets/audio/` are listed in **`js/settings.js`**:

```js
export const SOUNDTRACK = {
  playlist: [
    { src: 'assets/audio/Time Flows Ever Onward.mp3', title: 'Time Flows Ever Onward',
      artist: 'Evan Call', album: 'Frieren Original Soundtrack' },
    …
    { src: 'assets/audio/From the Heart.mp3', title: 'From the Heart', artist: '', album: '' },
  ],
  shuffle: true,       // the starting setting (the visitor can change it)
  volume: 0.3,         // the starting volume, 0–1
  fadeInMs: 4000,      // fade from silence when the music first starts
  crossfadeMs: 2000,   // overlap between one track and the next
};
```

- **Artist and album** appear under the title in the player ("Evan Call ·
  Frieren Original Soundtrack") and on a phone's lock screen, where
  supported. They're set for the three tracks confirmed as part of Evan
  Call's *Frieren* soundtrack. "From the Heart" couldn't be confirmed, so
  its line is blank and hidden; fill it in if you know. Leave a field `''`
  to hide it.
- **To add a track**, put the MP3 in `assets/audio/` and add a line. File
  names with spaces are fine. Keep files a few MB each: the first track
  starts loading during the introduction.
- **Order:** with shuffle on (the default), the order is random, including
  the first track. Every track plays once before any repeats, and a new round
  never starts with the track that just ended. With shuffle off, the list
  plays in order. Either way it carries on forever, crossfading from one
  track to the next.
- The music starts when the introduction is clicked (browsers only allow
  sound after a click or tap). Letters opening and closing don't interrupt
  it. It pauses while the tab is in the background and carries on when the
  visitor returns, unless they had paused it themselves.
- **Missing or broken files are skipped.** With none at all, the site works
  silently and the player stays hidden. The console says what's missing (the
  browser may also log a red 404 line; that's harmless).

### The music player

Bottom-right, folded into a small pill: a note icon (three softly moving
bars while music plays), the title of what's playing (long titles end in
"…"; on phones just the icon), and a small chevron that turns when it opens.
Clicking it opens a panel with:
- the title, with the artist and album beneath it
- a progress bar you can drag, with times
- shuffle, previous, play/pause, next and mute
- a volume slider with its percentage
- the track list (click a track to play it)

The current track has a faint warm highlight and a small equalizer in place
of its number. The equalizer moves while music plays and rests when it's
paused (it's always still with reduced motion). "Previous" goes back through
what actually played, or restarts the current track if it's more than a few
seconds in. The controls are comfortable finger-sized targets.

It closes again with Escape, a click elsewhere, or when a letter opens, and
it never sits on top of a letter. Everything in it works with Tab, Enter and
Space, and with touch.

**Volume, mute and shuffle are remembered** between visits (on that device
and browser).

### Sound effects for the toast

Three short files in `assets/audio/`, set in **`js/settings.js`**:

```js
export const SOUND_EFFECTS = {
  toast: { src: 'assets/audio/toast.mp3', volume: 0.45 },     // the mugs meeting (0.36 s)
  magic: { src: 'assets/audio/magic.mp3', volume: 0.75 },     // the magical chime (3.1 s)
  fireworks: { src: 'assets/audio/fireworks.wav', volume: 0.25 }, // (2.3 s)
};
```

- **Volumes** are 0–1 at the visitor's default music volume. `magic.mp3` is
  a quiet recording, so its higher number is intentional. The effects follow
  the visitor's volume slider (at half the music volume they play at half
  volume), and mute silences them.
- **Any format browsers play** works (MP3, WAV, M4A). To swap a sound,
  change its `src`. A missing file only makes that moment silent, and the
  console says so.
- **On time:** all three are downloaded and decoded as soon as the main page
  shows (for returning visitors too, since the toast replays), so each
  starts the moment it's called, in step with the picture. They overlap
  freely; one never cuts another off.
- **The music** is softened to a third (`CELEBRATION.music.duckTo`) when the
  toast begins. It comes back smoothly from 4 s (3.5 s on a replay), or
  later if a sound is still playing then. It isn't restarted, it's never
  louder than the visitor had it, and the softened level is never saved as
  their volume. Changing the volume or muting during the toast works as
  expected.

---

## The introduction

The first screen is near-black, with warm embers drifting in the dark and the
lines of `INTRO_TEXT` fading in one after another. A click or tap anywhere
opens it. With the keyboard, Tab reaches the "click to open..." button, and
Enter or Space works from anywhere. Opening it:

1. starts the music,
2. fades the text out and lifts the dark to the warm page colour,
3. fades in the heading, the picture, the envelopes and the hint, one after
   another (about two seconds in all).

On later visits it says "Welcome back, Viraat." and "click to return..."
instead (`INTRO_TEXT.returning`). The prompt breathes slowly (dimming a
little and glowing softly in turn), and holds still with reduced motion.

- **Switch it off:** `INTRO.enabled = false` in `js/settings.js`.
- **Skip it while working on the site:** open `…/?skipintro` (the music then
  waits for the play button). Debug mode (`?debug=true`) skips it too.
- **Timing:** `--intro-exit-delay` and `--intro-exit-fade` in the design
  tokens at the top of `css/styles.css`, plus the arrival delays under
  "7. Introduction".
- **A different background later** (a Frieren illustration or animation):
  everything behind the text is inside `<div class="intro__backdrop">` in
  `index.html`, styled under "7. Introduction". Replace its contents or its
  styles; `js/screens/intro.js` doesn't need to change.

---

## Letters, progress and the final letter

Each envelope beneath the picture carries a character's name and stands for
their letter. Unopened letters are closed envelopes in a muted grey. Once a
letter has been read, its envelope opens, tinted with that character's
colour (`accent` in `js/characters.js`). Envelopes are buttons too, and
hovering one lights its character in the picture.

When the fourth letter is closed, the birthday toast plays (next section) and
the final letter, `FINAL_LETTER`, opens by itself. It is dressed a little
differently: gold rules, a flourish, and a wax seal with the year, 2026,
beneath it (written into `index.html`, so it stays 2026 whenever the site
is revisited). Afterwards the hint
beneath the envelopes is replaced by a larger gold envelope, "One last
letter, from all of us". Opening it plays the toast again, with a shorter
lead-in, and then the letter. Every letter can be reread as often as the
visitor likes.

### What's remembered between visits

Progress is kept in the browser's local storage, so it survives closing the
tab, reloading and coming back days later. It belongs to that browser on
that device only: one visitor's progress never affects anyone else's.

| Key | Meaning |
|---|---|
| `for-viraat-2026:visited` | has been here before ("Welcome back") |
| `for-viraat-2026:letters-read` | which of the four letters have been opened |
| `for-viraat-2026:final-unlocked` | all four were read |
| `for-viraat-2026:final-revealed` | the toast has played and the final letter was shown |
| `for-viraat-2026:sound` | music volume, mute and shuffle |
| `for-viraat-2026:progress-version` | the edition last seen (see below) |

The **automatic** celebration plays once. If the page is closed or reloaded
in the middle of it, it plays again on the next visit, once the main page
is showing, so the final letter is never missed. After that, reloading or
returning never starts it by itself; only opening the gold envelope does.
If local storage is blocked
(some private-browsing modes) or its contents are damaged, the site still
works and simply doesn't remember.

### Starting again (for testing)

Open the site with **`?resetprogress`**, e.g. `http://localhost:8000/?resetprogress`.
Letters read, the final letter and the "welcome back" state are cleared (the
sound settings are kept), and the parameter disappears from the address bar,
so a reload doesn't reset again. To clear the sound settings too, run
`localStorage.clear()` in the console (F12) and reload.

**One storage per address.** Every GitHub Pages site under
`zain54.github.io` shares the same browser storage, so each site needs its
own name for what it saves: `STORAGE_NAMESPACE` in `js/settings.js`, here
`'for-viraat-2026'`. A future site made from this one should change it
(e.g. `'for-viraat-2027'`), or the two would read and overwrite each
other's progress and music settings. Anything saved under the earliest
preview's names (`birthday:…`) is moved across automatically.

### From the preview to the birthday release

Friends who try the preview leave progress in their browsers. To give
everyone (Viraat included, if they've seen it) a clean first visit on the day,
change one line at the top of **`js/settings.js`**:

```js
export const PROGRESS_VERSION = 'preview-1';   // → 'final'
```

Any new value works. On each visitor's next visit, the letters are unread
again, the first-visit introduction shows, and the final letter is locked
until all four are read; their volume, mute and shuffle settings are kept.
Reloads never reset anything; only a new value does. (A browser that has
never seen a value just records the current one.)

---

## The birthday toast (celebration)

**The first time**, from the moment the fourth letter is dismissed:

| Time | What happens |
|---|---|
| 0 s | The music begins to soften, and the picture can't be clicked for the moment. |
| 0.8 s | `toast.mp3` and `magic.mp3` together: a warm golden glimmer between the mugs, a faint ring, and glowing motes radiating outward with the chime. |
| 1.5 s | `fireworks.wav`, confetti in muted gold, cream and the characters' colours, and soft firework bursts beside the picture (above and below it on phones). |
| 2.5 s | The final letter fades in. The confetti and fireworks carry on around it. |
| 4.0 s | The music starts coming back (once the sounds have finished). |
| 5.0 s | The effects have faded away, back to the everyday atmosphere. |

**Every time after that**, when the gold envelope is opened, the same toast
plays with a shorter lead-in: toast and chime at 0.2 s, fireworks and
confetti at 0.8 s, the letter at 1.2 s, the music coming back from 3.5 s
and the effects gone by 4.5 s. Only the waiting is shorter; the sounds
always play in full.

- **One at a time:** while a toast is playing, more clicks on the envelope
  are ignored.
- **Closing the letter early** (before the effects have finished) ends
  that toast gently: the effects and sounds fade out within 0.4 s and the
  music comes back. Reopening it then starts a fresh one.

While the letter is open, the effects show in front of its dimmed
background but behind the paper. They stay clear all around the letter and
never cover a word. There's no flashing or shaking. With reduced motion (a
system setting), it's only the glimmer and the sounds, then the letter
(after 1.3 s the first time, 0.5 s after that).

Settings, in **`js/settings.js`**:

```js
export const CELEBRATION = {
  enabled: true,                   // false: the final letter just opens
  toastPoint: { x: 1095, y: 600 }, // where the mugs meet, in artwork pixels
  timing: {                        // the first time
    toastAt: 800, magicAt: 800, fireworksAt: 1500, letterAt: 2500,
    restoreAt: 4000, fadeOutAt: 4000, endAt: 5000, reducedMotionLetterAt: 1300,
  },
  replay: true,                    // false: the gold envelope just opens the letter
  replayTiming: {                  // every time after that
    toastAt: 200, magicAt: 200, fireworksAt: 800, letterAt: 1200,
    restoreAt: 3500, fadeOutAt: 3500, endAt: 4500, reducedMotionLetterAt: 500,
  },
  interrupted: { fadeMs: 400, musicRestoreMs: 1200 }, // the letter closed early
  glimmer: { size: 0.17, strength: 0.8, ring: true },
  magicParticles: { count: 40, spreadMs: 1400, speed: 1, size: 1 },
  confetti: { count: 110 },        // or add colors: ['#c9a24f', …]
  fireworks: { bursts: 5, sparks: 34, spacingMs: 450 },
  music: { duckTo: 0.33, duckMs: 800, restoreMs: 2000, maxDuckMs: 8000 },
};
```

Each sound plays at its moment, with its effect: the toast with the
glimmer, the chime with the motes, and the fireworks with the confetti.
`toastPoint` is in pixels of the original artwork, so the glimmer stays on
the mugs at every screen size. To move it, open `?debug=true`, hover the
spot and Alt + click to copy its coordinates.

---

## Tab title, icon and link preview

All in the `<head>` of **`index.html`** (link previews only read that file,
never the JavaScript):

- **Tab title**: `<title>For Viraat — 2026</title>`.
- **Tab icon**: `assets/favicon.svg`, a sprig of blue-moon weed in muted blue
  and green, and `assets/apple-touch-icon.png` (180 × 180) for iPhones and
  iPads.
- **Link preview** (WhatsApp, iMessage, Discord, Slack, …): the `og:`
  lines. The title is "For Viraat · 2026" and the description "A little
  something from all of us." The picture, `assets/social-preview.jpg`, is a
  dark card with "For Viraat", three small blue flowers and a quiet "2026",
  so the illustration stays
  a surprise. To use a different one: put a 1200 × 630 JPEG or PNG (under
  300 KB, or WhatsApp may not show it) in `assets/`, and change `og:image`,
  `twitter:image` and `og:image:alt`. After deploying, write `og:image` and
  `twitter:image` out in full (see "After deploying").
- **Toolbar colour** (`theme-color`): dark on the introduction, the page
  colour afterwards. Each screen sets its own with `data-theme-color`.
- **Search engines**: `<meta name="robots" content="noindex, nofollow, …">`
  asks them not to list the site. It doesn't make it private: anyone with
  the link can still open it.

---

## Adjusting the character hitboxes

The clickable shapes live in **`js/characters.js`**. Each character has
`regions`: one or more polygons, written as `"x,y x,y x,y …"`.

- Coordinates are **pixels in the original image** (2493 × 1564), with `0,0`
  at the top-left. They are not screen pixels or percentages. The overlay
  uses the same coordinate system (an SVG `viewBox`), so the shapes scale with
  the image at every screen size automatically.
- Neighbouring characters **share boundary points** where they touch (for
  example, around the mugs and Stark's arm reaching across Frieren), so
  regions never overlap. When you move a shared point, move it in both
  characters.
- A character can have several polygons. Frieren has three: her head, her mug
  (half hidden behind Stark's) and her body below Stark's arm.

To refine a shape:

1. Open the site with **`?debug=true`** (see below).
2. Hover over the spot you want. The panel in the corner shows its image
   coordinates and whose region you're over.
3. **Alt + click** (Option + click on a Mac) copies that `x,y` to the
   clipboard. Paste it into the polygon in `js/characters.js`.
4. Save and reload.

Clicks in the overlay go to whichever region contains the point, and the hover
highlight is confined to that same shape, so the debug view shows exactly what
a visitor will get.

**How the hover highlight works:** right after the page loads,
`js/components/highlight-layers.js` paints one highlight image per character
from the artwork's pixels, inside that character's region:

- a soft warm **glow** around their silhouette, kept only on plain background
  (`ARTWORK.background` in `js/characters.js`), so it never spills onto a
  neighbour;
- their own pixels slightly **brighter and richer** (line art stays black),
  with a feathered edge where a region boundary crosses clothing.

Hovering only fades that finished image in and out, so it stays smooth on
phones, and the artwork file is never changed. Because the highlight follows
the regions, re-check it in the browser after moving any points. Tune its
strength with `HIGHLIGHT` at the top of `highlight-layers.js` (glow size and
opacity, `lift`, `saturate`, `feather`).

---

## Atmosphere

All of it is quiet, none of it can be clicked, and it stays out of the way
of the characters, the letters and the keyboard. The celebration's effects
are separate (above).

Strengths, in **`js/settings.js`**:

```js
export const AMBIENT = {
  particles: { enabled: true, count: 42, speed: 1, opacity: 1, size: 1 },      // main page
  introParticles: { enabled: true, count: 34, speed: 0.8, opacity: 0.85, size: 1 }, // the intro's embers
  grain: 1,        // paper texture
  lighting: 1,     // warm light around the picture, slowly shifting
  vignette: 1,     // soft shading towards the edges
  ornaments: true, // the divider under the heading and the corner flourishes
};
```

For the numbers, 0 switches that part off, 1 is the default, and higher is
stronger.

- **Motes**: softly glowing specks in muted gold, cream and warm white,
  drifting up across the whole screen, some of them twinkling. On the
  introduction they are warmer embers. `count` is for a 1440 × 900 screen;
  phones get fewer. They rest while a letter is open or the tab is hidden.
- **Paper grain**: a fine, even texture over the whole page (`body::after`
  under "8. Atmosphere" in `css/styles.css`).
- **Warm light**: two soft pools of light beside the picture that drift very
  slowly (`body::before`), plus a gentle vignette (`html::after`). Both sit
  over the page background, and the artwork's colours are untouched.
- **Ornaments**: a small divider under the heading, and on wide screens two
  faint corner flourishes: top left, top right and bottom left (the music
  player has the bottom right). They're the same drawing, mirrored.
- **Envelope colours**: `--envelope-ink`, `--envelope-paper` and `--gold` in
  the design tokens at the top of `css/styles.css`.

With reduced motion (a system setting), the motes and the drifting light are
off, the introduction's text simply fades, and the celebration is only a
glimmer.

---

## Debug mode

Add `?debug=true` to the address, e.g. `http://localhost:8000/?debug=true`
(or `https://<you>.github.io/<repo>/?debug=true` once deployed). It goes
straight to the main page, without the introduction.

- Each character's region is filled with its own translucent colour
  (`debugColor` in `js/characters.js`) and labelled with its id.
- A corner panel shows the cursor position in image coordinates.
- Alt + click copies a coordinate without opening a letter.

Without the parameter, none of this appears. Nothing needs changing before
publishing.

---

## Deploying for free with GitHub Pages

1. Create a new repository on GitHub (it can be private on paid plans; on a
   free account Pages needs a **public** repository).
2. Upload this folder's contents to it, so that `index.html` sits at the top
   level of the repository. Either drag the files into the GitHub web page
   (**Add file → Upload files**) or use git:

   ```bash
   git init
   git add .
   git commit -m "Birthday site"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

3. On GitHub, open the repository's **Settings → Pages**.
4. Under **Build and deployment**, set *Source* to **Deploy from a branch**,
   choose the **main** branch and the **/ (root)** folder, then **Save**.
5. After a minute or two the site is live at
   `https://<your-username>.github.io/<repo-name>/`.

Every path in the project is relative, and every file name matches its
references letter for letter (GitHub Pages, unlike Windows, cares about
capitals), so it works in a sub-folder like that without any changes. To
update the site later, change the files and push (or upload) again; Pages
redeploys automatically.

Note: anyone with the link can open a GitHub Pages site, and the letters are
readable in the page source. The page asks search engines not to index it,
but that is not a password. On a free account the repository is public too,
so the letters, the artwork and the music files can be browsed and
downloaded there by anyone who finds it.

### After deploying

1. **The link preview's picture**: `og:image` and `twitter:image` in
   `index.html` must be the full address (most apps ignore anything else).
   They're set to `https://zain54.github.io/for-viraat-2026/assets/social-preview.jpg`;
   if the repository is ever renamed, update them. Check the preview by
   sending the link to yourself (apps remember a preview for a while).
2. **Music and seeking**, on the live site, in a private/incognito window:
   - Open the link, click, and listen: the music fades in within a few
     seconds. The player (bottom right) shows the title, and the time moves.
   - Open the player and drag the progress bar to the middle: the time
     jumps there and the music carries on from that point. (If it jumps
     back to the start, the server isn't sending parts of files; GitHub
     Pages does.) To confirm: in the browser's developer tools, open the
     Network tab, filter for `mp3`, drag again, and look for status **206**.
   - Press next, then previous; turn the volume down and reload: the volume
     is remembered.
   - Read all four letters: the clink, chime and fireworks play, and the
     music softens and returns.
3. **On a phone**: the same, plus: tap to start (the music begins after the
   tap; phones don't allow sound before one), lock the screen and unlock it,
   and scroll a long letter with your finger.
4. **Start again** for a clean first visit with `…/?resetprogress`.

### Updating the live site

The address stays the same; pushing new files is all it takes.

1. Edit the files (the letters are all in `js/messages.js`; see "Before you
   share it").
2. Check them locally (see "Running it locally").
3. Commit and push, from this folder:

   ```bash
   git add -A
   git commit -m "Add Fern's letter"
   git push
   ```

   (Or, on github.com, open the file and edit it with the pencil icon.)
4. GitHub Pages republishes within a minute or two; the repository's
   **Actions** tab shows its progress. Reload the site (Ctrl+F5, or
   Cmd+Shift+R on a Mac) to skip the browser's copy.

For the birthday itself: replace the last placeholder letters, set
`PROGRESS_VERSION` to `'final'`, push, then open the site once with
`?resetprogress` yourself to see it as Viraat will.

---

## Credits and licences

Still to be filled in (nothing here is needed for the site to work):

- **Artwork** (`assets/1343297.webp`): a fan illustration of *Frieren:
  Beyond Journey's End*. The artist isn't recorded. If you can find them,
  add their name and a link here (and ideally ask, if the site will be
  shared beyond the group).
- **Music** (`assets/audio/*.mp3`): from Evan Call's *Frieren* soundtrack
  (© its rights holders), used for a private gift. "From the Heart" hasn't
  been confirmed as part of it; note its source here. These files are
  publicly downloadable from a public repository (see the note above).
- **Sound effects** (`toast.mp3`, `magic.mp3`, `fireworks.wav`): record where
  each came from and its licence (for example "Pixabay, Pixabay Content
  License" or "freesound.org, CC0"). Some licences require a credit line,
  which you can add here.
- **Typefaces**: Cormorant Garamond and EB Garamond, from Google Fonts, under
  the SIL Open Font License. Nothing to add.
- **Tab icon and link-preview card**: drawn for this site. Nothing to add.

---

## Room to grow

The project is set up so later additions don't need a rewrite:

- **More screens**: add a `<section data-screen="name" hidden>` to
  `index.html`, a `js/screens/name.js` exporting `mount(section, context)`
  (optionally `enter(section, { from })` and `leave(section, { to })`; a
  `leave` that returns a promise keeps the old screen visible until it
  settles, so exits can overlap entrances), and register it in `SCREENS` in
  `js/main.js`. A screen moves on with `context.screens.show('name')`.
- **Events** any new module can listen to:
  ```js
  import { on } from './events.js';
  on('final-letter:revealed', () => { /* … */ });
  ```
  Sent: `letter:open` and `letter:close` (with `characterId`, which is `'all'`
  for the final letter), `letters:all-read` (once, when the celebration
  begins), `final-letter:revealed`, and `screen:enter` (with `name` and
  `from`).
- **Easter eggs, richer hover animations**: each character's hover layer is
  a `.character` group in the SVG overlay, styled under "5. Characters" in
  `css/styles.css`.

Accessibility and motion: the introduction opens with the keyboard, and focus
moves to the page heading afterwards. Characters and envelopes are reachable
with Tab, open with Enter or Space, and have spoken labels that use the
character names (envelopes also say whether they've been opened). Letters
trap focus, close with Escape, and return focus to whatever opened them;
after the toast, focus returns to the gold envelope. The music player's
controls are labelled buttons and sliders. Motion is reduced as described
under "Atmosphere".

---

## Testing checklist

Run it locally (see above) and try:

1. **New visitor**: open `?resetprogress`. The intro says "A little something
   from all of us. / For Viraat / click to open...", all four envelopes are
   closed, and the hint shows beneath them.
2. **Partial progress**: read two letters, reload. "Welcome back, Viraat."
   appears, and those two envelopes are still open.
3. **The toast**: read the other two. After the fourth closes, you get a
   pause, then the clink and chime with the glimmer and glowing motes at the
   mugs, confetti and fireworks, and the final letter fades in with the
   celebration still around it. The music softens and comes back, without
   restarting.
4. **Afterwards**: close it, then open the gold envelope. The toast plays
   again, sooner (letter at about 1.2 s). Click it repeatedly: still only
   one toast. Close the letter mid-toast and reopen it: a clean, fresh one.
   Reload: the envelope is still there, and nothing plays by itself.
5. **Interrupted**: start over with `?resetprogress`, read all four, and
   reload during the toast. On return the toast plays again and the final
   letter opens.
6. **Sound**: mute before the fourth letter (the toast stays silent), or move
   the volume during it. Pause the music, switch tabs and come back: it
   stays paused.
7. **Player**: open it; try next, previous, shuffle, a track from the list
   and the progress bar. Every track plays once per round. The current
   track's little equalizer moves while playing and rests when paused.
8. **Phones**: try a phone (or the browser's device mode) in portrait and
   landscape. Check that the glimmer lands on the mugs and that the letters
   fit.
9. **Reduced motion**: turn it on in the system settings. There are no
   drifting motes, and only the glimmer before the letter.
10. **Names**: hover or tab through envelopes and characters. Only
    Fern, Himmel, Frieren and Stark appear. Open Fern's letter: its top
    reads "FERN / from" and the sender's name.
11. **Missing files**: rename an MP3 temporarily. It's skipped, with no errors.
12. **Long letters**: paste a long letter (with a very long sender name)
    into `js/messages.js`. It scrolls inside the paper on a laptop and a
    phone, nothing runs off the side, and the close button stays put.

### Tested so far, and what still needs a real device

Tested automatically in Chromium (Chrome, Edge), Firefox and WebKit (the
engine behind Safari) at sizes from 320 × 568 to 1920 × 1080:
- first visits, returning visits, the toast, and repeated toasts
- long letters, keyboard use, reduced motion and storage problems
- a slow connection (Chromium only)
- music and sound files that fail or never arrive: the letters still open
- serving from a sub-folder, as GitHub Pages does

Sound itself couldn't be tested in WebKit on Windows. Still to try by hand on
a **real iPhone or iPad and Safari on a Mac**:
- the music starting after the first tap, and the volume slider and mute
  changing the loudness (iPhones handle a page's volume differently)
- the toast's three sounds and the music softening around them
- dragging the progress bar; lock-screen controls; the silent switch
- scrolling a long letter with a finger; the address bar hiding and showing
- the tab icon and the link preview in Messages

---

Artwork: fan illustration of *Frieren: Beyond Journey's End*, used here for a
private gift. If you publish the site, credit the original artist if you know
who they are.
