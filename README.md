<p align="center">
  <img src="assets/favicon.svg" width="64" height="64" alt="A sprig of blue-moon weed">
</p>

<h1 align="center">For Viraat — 2026</h1>

<p align="center"><em>A little something from all of us.</em></p>

<p align="center">
  <a href="https://zain54.github.io/for-viraat-2026/">zain54.github.io/for-viraat-2026</a>
</p>

A small, interactive birthday gift for a dear friend.

It borrows its look and feeling from *Frieren: Beyond Journey's End*, a story
about the time we spend with people and the memories that stay with us
afterwards. Fern, Himmel, Frieren and Stark raise their mugs together, and
each of them carries a letter from one of us.

## What's inside

- A quiet opening card, then the four companions mid-toast.
- Four letters, one per character. Choose a character, or the envelope
  beneath them, to read one. Who wrote it is revealed only once it's open.
- Letters stay opened between visits, on the same device, and a few pieces
  from the anime's soundtrack play through a small music player.
- A gentle atmosphere: drifting motes, paper grain and soft, shifting light.
- Keyboard, touch and screen-reader friendly, and calmer with reduced motion.
- Perhaps something more, once every letter has been read.

## Built with

Plain HTML, CSS and JavaScript modules: no framework, build step, backend
or dependencies. Hosted for free on GitHub Pages.

## Running it locally

The scripts are JavaScript modules, which browsers load only from a web
server. In this folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

`npx serve .` and VS Code's *Live Server* work too. With Python's server,
dragging the music's progress bar may jump back to the start (not online).

## Editing the letters

Everything personal is in **`js/messages.js`**. Each letter looks like this
(the name and text here are only an example):

```js
{
  characterId: 'fern',        // which character carries it: fern, himmel, frieren, stark
  characterName: 'Fern',      // shown on the envelope
  friendName: 'Example Name', // the sender, revealed when the letter opens
  message: `
    First paragraph, on one line however long it is.

    A blank line starts a new paragraph.
    A single line break is kept, for sign-offs.
  `,
},
```

- Text is shown exactly as written, never as HTML.
- Inside a message, write `` \` `` for a backtick, `\${` for a dollar sign
  followed by `{`, and `\\` for a backslash.
- A name with an apostrophe goes in double quotes: `friendName: "Ana D'Souza"`.

The full reference is in [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

## Project structure

```
index.html          the page, plus its title, icon and link-preview tags
css/styles.css      all styling
js/messages.js      ← the letters and other text
js/settings.js      ← music, atmosphere, storage and release version
js/characters.js    the artwork and each character's clickable shape
js/                 the rest of the site's code
assets/             artwork, icon, link-preview card
assets/audio/       soundtrack and sound effects
docs/               detailed documentation
```

## Updating the site

The address remains the same when publishing updates; pushing new files is
all it takes. From this folder:

```bash
git status                  # see what changed
git diff                    # read the changes through
git add js/messages.js      # stage only the files you mean to publish
git commit -m "Add Stark's letter"
git pull --rebase           # bring in anything changed on GitHub first
git push
```

GitHub Pages republishes within a minute or two (the repository's
**Actions** tab shows progress), and its servers can take a few more minutes
to pass it on. Nothing else is needed, no version numbers or clearing caches:
visitors get the new version the next time they open or reload the site
([how this works](docs/DEVELOPMENT.md#updates-and-caching)).

**For the birthday itself:** once every letter is in, change one line in
`js/settings.js`:

```js
export const PROGRESS_VERSION = 'preview-1';   // → 'final'
```

Then publish it like any other update:

```bash
git add js/settings.js
git commit -m "Final release"
git pull --rebase
git push
```

Everyone who explored the preview then starts afresh on their next visit:
letters unread, the first-visit introduction, nothing unlocked. Their volume,
mute and shuffle settings are kept. Open the site once with `?resetprogress` to
see it as Viraat will.

## Documentation

> [!NOTE]
> The technical documents below contain spoilers: they describe the whole
> experience, including its surprises.

- [Configuration](docs/CONFIGURATION.md): letters and text, introduction, music,
  sound effects, atmosphere, title and link preview.
- [Development](docs/DEVELOPMENT.md): structure, clickable shapes, events,
  accessibility, saved progress, updates and caching, and making a future
  year's site.
- [Testing](docs/TESTING.md): checklist, debug parameters, deployment checks,
  known limitations.

## Credits and licences

- **Artwork** (`assets/1343297.webp`): a fan illustration of *Frieren:
  Beyond Journey's End*. The artist has not yet been identified.
- **Music**: "Time Flows Ever Onward", "The Precious Moments We Share" and
  "Growing Up" by Evan Call, from the *Frieren* original soundtrack
  (© their respective rights holders). The source of "From the Heart" has
  not been confirmed.
- **Sound effects** (`toast.mp3`, `magic.mp3`, `fireworks.wav`): source and
  licence not yet recorded.
- **Typefaces**: Cormorant Garamond and EB Garamond, via Google Fonts, under
  the SIL Open Font License.
- **Tab icon and link-preview card**: made for this project.

This repository is public, so anyone can download its artwork and music.
Redistributing them publicly needs their rights holders' permission, which
credit alone doesn't grant; none is recorded here. No open-source licence
has been granted for the project's code.

---

<p align="center"><em>Made with love by Viraat's friends, 2026.</em></p>
