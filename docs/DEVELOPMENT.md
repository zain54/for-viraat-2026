# Development

How the site is put together, and how to adapt it for a future birthday.

*This document describes the whole experience, surprises included.*

Contents: [Architecture](#architecture) · [Files](#files) ·
[Screens and events](#screens-and-events) ·
[Clickable shapes](#clickable-shapes-and-highlights) ·
[Accessibility](#accessibility) ·
[Saved progress and storage](#saved-progress-and-storage) ·
[Deploying](#deploying-to-github-pages) ·
[Updates and caching](#updates-and-caching) ·
[A future year's site](#making-a-future-years-site)

---

## Architecture

Static files only: plain HTML, CSS and JavaScript modules, with no build
step, framework, backend or dependencies. Typefaces come from Google Fonts.

- **Start-up:** a short script in `index.html` first makes sure the latest
  code is used (see [Updates and caching](#updates-and-caching)), then
  starts `js/main.js`, which reads the configuration, applies the release
  version and `?resetprogress`, creates the shared letter dialog, music and
  atmosphere, and shows the first screen.
- **Screens** are `<section data-screen="…">` elements, one visible at a
  time: `intro` (the dark opening card) and `gathering` (the picture,
  envelopes and letters). A small screen manager in `main.js` switches
  between them and lets exits and entrances overlap.
- **Letters** use one native `<dialog>` (`js/components/letter.js`), filled
  in for each letter. The dialog provides focus trapping and Escape.
- **Audio** (`js/audio.js`) plays the playlist through `<audio>` elements
  routed through the Web Audio API where possible (the only way to set
  volume on iPhones and iPads). A track's loudness is its fade level × the
  visitor's volume × the softening (duck) level × the play/pause fade, all
  gliding smoothly. Sound effects are fetched and decoded into memory in
  advance so they start exactly on cue.
- **The celebration** (`js/celebration.js`) draws on canvases of its own
  that ignore the mouse: one over the page, and a copy inside the open
  dialog between its dimmed background and the paper. It returns a handle
  whose `cancel()` fades everything out cleanly if the letter is closed
  early.
- **Progress** (`js/progress.js`) and **storage** (`js/storage.js`) remember
  what's been read and the sound settings in the visitor's browser.

## Files

```
index.html                          page markup, <head> metadata, letter
                                    dialog, start-up check for updates
css/styles.css                      all styling, in numbered sections
js/messages.js                      names, letters and other text
js/settings.js                      music, effects, celebration, atmosphere,
                                    storage name and release version
js/characters.js                    artwork details + clickable regions
js/highlight-masks.js               each character's exact outline, for
                                    the hover highlight
js/main.js                          start-up, screen manager
js/screens/intro.js                 the dark opening screen
js/screens/gathering.js             the main screen: characters, envelopes,
                                    letters, the celebration's trigger
js/components/letter.js             the letter dialog (also the collective letter)
js/components/character-overlay.js  clickable SVG layer
js/components/highlight-layers.js   paints the hover highlights
js/components/envelopes.js          the named envelopes beneath the picture
js/components/music-player.js       the music player
js/audio.js                         playlist, volume, effects, ducking
js/celebration.js                   the celebration
js/ambient.js                       drifting motes, atmosphere strengths
js/progress.js                      letters read, unlocks, visits
js/storage.js                       saving between visits
js/events.js                        shared event hub
js/debug.js                         ?debug=true region inspector
assets/1343297.webp                 the artwork (2493 × 1564)
assets/audio/                       soundtrack and sound effects
assets/favicon.svg                  tab icon
assets/apple-touch-icon.png         icon for iPhones and iPads
assets/social-preview.jpg           link-preview card
docs/                               this documentation
.nojekyll                           GitHub Pages: serve files as they are
.gitignore                          keeps editor, system and log files out
```

`css/styles.css` sections: 1 design tokens, 2 base, 3 screens, 4 gathering
screen, 5 characters, 6 letter, 7 introduction, 8 atmosphere and
celebration layer, 9 music player, 10 debug mode, 11 reduced motion.

## Screens and events

**Adding a screen:** add a `<section data-screen="name" hidden>` to
`index.html`, create `js/screens/name.js` exporting `mount(section,
context)` (optionally `enter(section, { from })` and `leave(section, { to })`;
a `leave` returning a promise keeps the old screen visible until it settles),
and register it in `SCREENS` in `js/main.js`. A screen moves on with
`context.screens.show('name')`.

**Events** any module can listen to:

```js
import { on } from './events.js';
on('final-letter:revealed', () => { /* … */ });
```

| Event | Sent | Data |
|---|---|---|
| `screen:enter` | a screen is shown | `{ name, from }` |
| `letter:open`, `letter:close` | a letter opens or closes | `{ characterId }` (`'all'` for the collective letter) |
| `letters:all-read` | once, as the first celebration begins | `{ read }` |
| `final-letter:revealed` | once, when the collective letter is first shown (with the gold envelope and Cheers!) | |

Each character's hover layer is a `.character` group in the SVG overlay,
styled in section "5. Characters", if richer hover effects are wanted.

## Clickable shapes and highlights

The clickable shapes live in **`js/characters.js`**. Each character has
`regions`: one or more polygons, each a string of `x,y` points.

- Coordinates are **pixels of the original artwork** (2493 × 1564, origin at
  the top left), not screen pixels. The overlay uses the same coordinates
  (an SVG `viewBox`), so the shapes scale with the picture automatically.
- Neighbouring characters **share boundary points** where they touch, so
  regions never overlap. Move a shared point in both characters.
- A character can have several polygons; Frieren has three (head, mug, and
  body below Stark's arm).
- The regions are a little generous, so characters are easy to click or
  tap, but they follow who is in front of whom: Himmel's cape shows between
  Fern's coat and arm, above the mugs, and behind Frieren's dress, and
  those parts are his.

To refine a shape, open the site with `?debug=true`, hover the spot (the
corner panel shows image coordinates and whose region it is), **Alt + click**
(Option + click on a Mac) to copy that `x,y`, paste it into the polygon,
and reload.

**Hover highlights:** after the page loads,
`js/components/highlight-layers.js` paints one highlight image per
character from the artwork's pixels inside their outline (below): a soft
warm glow around the silhouette, kept to the plain background
(`ARTWORK.background` in `js/characters.js`), and the character's own
pixels slightly brightened, with a feathered edge. Hovering only fades
that image in and out, and the artwork file is never changed. Tune it with
`HIGHLIGHT` at the top of that file (`glowNear`, `glowFar` and their
opacities, `lift`, `saturate`, `feather`). Re-check the highlight after
moving any points.

**Highlight outlines:** each character's `highlight` in
`js/characters.js` points to their outline in `js/highlight-masks.js`:
polygons in the same format and coordinates as `regions`, but traced along
the artwork's line art, so a highlight lights only that character's visible
pixels (their mug and hand, not the neighbour's sleeve or cape behind them).
They're more precise than the clickable regions on purpose. With
`?debug=true` they're drawn as dashed lines over the regions. If the
artwork is replaced, remove the `highlight` lines: the highlights then
follow `regions`.

## Accessibility

- The introduction opens with a click, a tap, or Enter/Space; focus then
  moves to the page heading.
- Characters and envelopes are reachable with Tab and open with Enter or
  Space. Their spoken labels use only the character names; envelopes also
  say whether they've been read.
- Letters keep focus inside (the native dialog), close with Escape, and
  return focus to what opened them; after the first celebration, to the
  gold envelope. Cheers! is a button too (Enter or Space); while its toast
  plays it is marked unavailable but keeps focus. Long letters scroll
  inside the paper.
- The music player's controls are labelled buttons and sliders, usable with
  the keyboard and touch, with finger-sized targets.
- With reduced motion, the motes, drifting light, breathing prompt and
  equalizer animations are off, and the celebration is only a glimmer.

## Saved progress and storage

Everything is saved in the visitor's own browser (`localStorage`), so it
belongs to that browser on that device: one visitor's progress never
affects anyone else's. If storage is blocked (some private modes) or
damaged, the site still works and simply doesn't remember.

| Key | Meaning |
|---|---|
| `for-viraat-2026:visited` | has been here before ("Welcome back") |
| `for-viraat-2026:letters-read` | which of the four letters have been opened |
| `for-viraat-2026:final-unlocked` | all four have been read |
| `for-viraat-2026:final-revealed` | the first celebration has played |
| `for-viraat-2026:sound` | volume, mute and shuffle |
| `for-viraat-2026:progress-version` | the release version last seen |

**Storage namespace.** Browsers keep one storage per origin, and every
GitHub Pages site under `zain54.github.io` is the same origin. Each site
therefore needs its own prefix: `STORAGE_NAMESPACE` in `js/settings.js`
(`'for-viraat-2026'`). Two sites with the same namespace would read and
overwrite each other's progress and sound settings.

**Legacy migration (2026 only).** The first preview saved under plain
`birthday:` names. `migrateLegacyKeys()` in `js/storage.js`, called from
`js/main.js`, moves those once to the namespaced names. It exists only for
this site's first visitors.

**Release version.** `applyProgressVersion()` compares `PROGRESS_VERSION`
with the version stored in the browser. If they differ, the four progress
keys are cleared (not `sound`) and the new version is stored. A browser
that has never stored a version just records the current one. Reloads never
reset anything.

**Resetting one browser:** `?resetprogress` clears the four progress keys
(not the sound settings) and removes itself from the address. To clear this
site's sound settings too, without touching other sites on the same origin,
run this in the browser console (F12) and reload:

```js
Object.keys(localStorage)
  .filter((key) => key.startsWith('for-viraat-2026:'))
  .forEach((key) => localStorage.removeItem(key));
```

Avoid `localStorage.clear()`: it would also erase every other site's data
on `zain54.github.io`.

## Deploying to GitHub Pages

This site is the public repository `zain54/for-viraat-2026`, published from
the `main` branch's root at https://zain54.github.io/for-viraat-2026/ (free
for public repositories). For a new site:

1. Create a repository and push the project so `index.html` is at its top
   level. Keep `.nojekyll`.
2. In **Settings → Pages**, choose **Deploy from a branch**, branch
   **main**, folder **/ (root)**.
3. Within a minute or two it's live at
   `https://<username>.github.io/<repository>/`.

Every path is relative and every file name matches its references exactly
(GitHub Pages is case-sensitive; Windows is not), so the site works from a
subfolder unchanged. Renaming the repository changes the address, and the
old one stops working; update `og:image` and `twitter:image` in
`index.html` to match.

Anyone with the link can open the site, and the letters are readable in the
page source. On a free account the repository is public too, so its files
can be browsed and downloaded. The robots tag only discourages search
engines.

## Updates and caching

**Publishing an update needs no extra steps:** edit, commit and push as
usual. There are no version numbers to change and no build.

**How GitHub Pages caches.** Every file is sent with
`Cache-Control: max-age=600`, so a browser may reuse its copy for up to ten
minutes without asking. After that it checks with the server, which replies
"not modified" (304, a few hundred bytes) or sends the new file. Without
help, someone returning within those ten minutes could get the old letters.

**What the site does about it.** Before starting `js/main.js`, a short script
at the end of `<head>` in `index.html`:

1. If the page itself came from the browser's copy, compares its markup with
   the server's. If the page has changed since, this visit keeps its own,
   matching older code, so old and new are never mixed. The next visit gets
   both new.
2. Otherwise, asks the server about `js/main.js`, every module it imports
   (found automatically, so new modules need no listing) and
   `css/styles.css`, all at once. Changed files download; unchanged ones
   cost a 304.
3. Starts `js/main.js`, now with the current code. A changed stylesheet is
   swapped in once it has loaded.

The artwork, music, sound effects and icons aren't checked: they keep
GitHub's normal ten-minute caching. If the server is slow or unreachable,
the site starts after at most four seconds with what it has. There are no
reloads or notices. Saved progress and sound settings are untouched, and the
check is independent of `PROGRESS_VERSION` and `STORAGE_NAMESPACE`.

**When visitors see a change:**

- GitHub's build takes about a minute (the repository's **Actions** tab),
  and its servers (a content delivery network) may take a few more minutes
  to pass the new files on everywhere. GitHub doesn't guarantee how long.
- After that, a visitor sees the change the next time they open or reload
  the site, without clearing anything. If `index.html` itself changed and
  they visited within the previous ten minutes, it takes one more visit.
- A page that's already open, including one a phone restores from its tab
  list or the browser's Back button, keeps the version it opened with until
  it's reloaded.

GitHub Pages marks every file as changed with each publish, so returning
visitors download the artwork and music once more after an update. That's
the platform's behaviour and beyond the site's control; between updates,
they come from the browser's cache.

## Making a future year's site

Start from a copy of this project in a **new repository** (e.g.
`for-viraat-2027`), so this year's site stays as it is. Then:

1. **Give it its own storage namespace:** `STORAGE_NAMESPACE =
   'for-viraat-2027'` in `js/settings.js`. Never reuse another year's.
2. **Remove the 2026 legacy migration:** delete the `migrateLegacyKeys()`
   call in `js/main.js` (and the function and `LEGACY_PREFIX` in
   `js/storage.js`). Otherwise the new site could take over any leftover
   `birthday:` data meant for the 2026 site.
3. **Reset the release version** to a preview value, e.g. `'preview-1'`.
4. **Change the year** everywhere it's written: `<title>`, `og:title`,
   `twitter:title` and `og:image:alt` in `index.html`; the
   `<p class="letter__year">` beneath the seal; the link-preview card
   (`assets/social-preview.jpg`); and the README title.
5. **Update the addresses:** `og:image` and `twitter:image` must use the new
   repository's full address.
6. **Replace the letters** in `js/messages.js`, and the artwork, regions and
   music if they change (see [CONFIGURATION.md](CONFIGURATION.md)).
7. Work through [TESTING.md](TESTING.md) before sharing the link.
