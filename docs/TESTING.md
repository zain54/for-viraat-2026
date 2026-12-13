# Testing

How to check the site before and after publishing, and what is known to
need a real device.

*This document describes the whole experience, surprises included.*

Contents: [Debug parameters](#debug-parameters) ·
[Checklist](#checklist) · [After deploying](#after-deploying) ·
[What has been tested](#what-has-been-tested) ·
[Known limitations](#known-limitations)

---

## Debug parameters

Add these to the address, locally or on the live site:

| Parameter | Effect |
|---|---|
| `?resetprogress` | Forgets this browser's progress (letters, unlocks, "welcome back"), keeps the sound settings, then removes itself from the address so a reload doesn't reset again. |
| `?skipintro` | Starts on the main page; the music waits for the play button. |
| `?debug=true` | Starts on the main page and shows each character's clickable region in its own colour with its id, and the outline their highlight is painted from as a dashed line. A corner panel shows the cursor's position in artwork pixels; Alt + click (Option + click on a Mac) copies it. |

None of them change anything for other visitors. To also clear this site's
sound settings, see
[DEVELOPMENT.md](DEVELOPMENT.md#saved-progress-and-storage).

## Checklist

Run it locally (`python -m http.server 8000`, then
http://localhost:8000) or on the live site, and try:

1. **New visitor:** open `?resetprogress`. The intro reads "A little
   something from all of us. / For Viraat / click to open...", the four
   envelopes are closed, and the hint shows beneath them.
2. **Partial progress:** read two letters and reload. "Welcome back,
   Viraat." appears, and those two envelopes are still open.
3. **Names:** before opening a letter, hover and tab through the envelopes
   and characters: only Fern, Himmel, Frieren and Stark appear. Opening one
   shows the character's name in small capitals and "from" the sender.
4. **The celebration:** read the other two. After the fourth closes: a
   pause, the clink and chime with the glimmer and motes at the mugs,
   confetti and fireworks, then the collective letter with the celebration
   around it. The music softens and returns without restarting.
5. **Afterwards:** close it. The gold envelope and Cheers! are side by
   side beneath the picture. The envelope opens the letter, every time,
   with no celebration. Cheers! plays the celebration again, sooner
   (fireworks at about 0.8 s), and no letter opens. Press it repeatedly:
   still one. Reload: nothing plays by itself; both are still there.
6. **Interrupted:** with `?resetprogress`, read all four and reload during
   the celebration. On return it plays again and the letter opens.
7. **Sound:** mute before the fourth letter (the celebration stays silent),
   or move the volume during it. Pause the music, switch tabs and return:
   it stays paused.
8. **Player:** next, previous, shuffle, a track from the list, the progress
   bar. Every track plays once per round; the current track's equalizer
   moves while playing and rests when paused.
9. **Phones:** portrait and landscape. The glimmer lands on the mugs, and
   long letters scroll with a finger while the close button stays reachable.
10. **Reduced motion:** turn it on in the system settings. No drifting
    motes, and only the glimmer before the letter.
11. **Missing files:** rename an MP3 temporarily. It's skipped without
    errors, and the letters still open.
12. **Release version:** after changing `PROGRESS_VERSION`, a browser with
    progress starts afresh on its next visit, keeping its volume.

## After deploying

Use a private window so earlier visits don't interfere.

1. **Link preview:** send the link to yourself. The card shows "For Viraat ·
   2026" and the dark preview image. Apps cache previews, so changes can
   take a while to appear.
2. **Music:** open the site and click; the music fades in within a few
   seconds and the player's time moves. Try each track from the list.
3. **Seeking:** drag the progress bar to the middle; the time jumps there and
   playback continues from that point. If it snaps back to the start, the
   server isn't supporting partial downloads (range requests).
   - To confirm range support: in the developer tools' Network tab (filter
     `mp3`), a range request answers with status **206**. Alternatively:
     `curl -s -o /dev/null -w "%{http_code}\n" -r 0-99 "<mp3 address>"`
     prints `206`.
   - Seeking within a part that has already downloaded is played from
     memory, so a successful seek doesn't always produce a new request.
     Seek well beyond what has loaded to see one.
4. **Celebration:** read all four letters; the three sounds play and the
   music softens and returns.
5. **Remembering:** turn the volume down and reload; it's remembered.
6. **Errors:** the console (F12) shows no errors, and the Network tab no
   failed requests. A cancelled ("aborted") MP3 request when switching tracks
   quickly is normal.
7. **Updates:** after publishing a change, wait a few minutes, then open the
   site in the browser you used before, without clearing anything. The
   change appears (see
   [DEVELOPMENT.md](DEVELOPMENT.md#updates-and-caching)).

## What has been tested

| Test | Result |
|---|---|
| Automated regression checks: Chromium, Firefox, WebKit | Passed |
| Returning visitor gets updated letters and styles without clearing the cache: Chromium, Firefox, WebKit | Passed (December 2026, simulated GitHub Pages caching) |
| Physical iPhone: layout and responsive behaviour | Passed (December 2026) |
| Physical iPhone: audio playback | Passed (December 2026) |
| Automated audio checks in WebKit | Not available (no audio in WebKit on Windows) |
| iPad, or Safari on a Mac | Not tested |

**Automated browser checks** were run during development (they are not part
of this repository) in Chromium (Chrome, Edge), Firefox and WebKit (Safari's
engine on Windows), at screen sizes from 320 × 568 to 1920 × 1080, locally
and against the live site. They covered:

- first and returning visits, the celebration and repeated celebrations,
  closing early and rapid clicks
- the letters' text exactly as written, long letters, scrolling, keyboard
  use and focus, reduced motion
- saved progress, the release version, the storage namespace and its
  one-time migration, damaged or blocked storage
- all four tracks playing and seeking (Chromium and Firefox), the sound
  effects' timing and levels, and the music softening around them
- audio files that fail or never arrive (the letters still open)
- a simulated slow connection (Chromium), serving from a subfolder, HTTPS,
  file types and range support on GitHub Pages
- updates: a returning visitor, within the ten minutes a browser may reuse
  its copies, sees a revised letter and stylesheet with progress and
  settings kept, while unchanged files and the artwork and music aren't
  downloaded again (Chromium, Firefox); a revised page and revised code
  never mix (all three)

WebKit on Windows has no audio, so the automated checks couldn't cover sound
in Safari's engine; manual testing on a physical iPhone has confirmed that
audio plays.

**On a physical iPhone** (December 2026), the site was tested by hand,
including audio playback, with no issues found. These specific behaviours
weren't individually checked, so they remain unconfirmed (not failed):

- the celebration's three sound effects and the music softening around them
- the volume slider and mute changing loudness
- dragging the progress bar
- lock-screen controls and the silent switch
- the tab icon and the link preview in Messages

## Known limitations

- **Saved progress is per browser and device.** Another device, another
  browser or a private window starts fresh, and private windows forget on
  closing.
- **Python's local server** can't send parts of files, so seeking may jump
  to the start locally. The live site is unaffected.
- **Nothing is private.** Anyone with the link can open the site and read
  the letters in its source; the public repository's files can be
  downloaded. The robots tag only discourages search engines.
- **The preview image's address** is tied to the repository name; renaming
  the repository breaks it until `index.html` is updated.
- **Slow connections:** on a simulated slow 3G connection the intro took
  about 5 s to appear. Reading all four letters within seconds of arriving
  can outrun the sound effects' download, leaving a moment silent; the
  letters are never blocked.
- **Typefaces** come from Google Fonts; if they're blocked, the page falls
  back to the browser's serif fonts.
