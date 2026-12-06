/**
 * messages.js
 * ---------------------------------------------------------------------------
 * EVERYTHING PERSONAL LIVES HERE. Edit this file to change the names and the
 * letters. You never need to touch any other file to do that.
 *
 * How to write a message
 * • Put the letter between the backticks ( ` ) exactly as you'd type it.
 * • Write each paragraph on ONE line, however long; it wraps on screen by
 *   itself. (Turn on word wrap in your editor to read it comfortably:
 *   in VS Code, Alt + Z.)
 * • A blank line starts a new paragraph.
 * • A single line break is kept as a line break, handy for sign-offs
 *   ("With love," / "Name") or a short poem.
 * • Spaces at the start of a line are ignored, so indent freely.
 * • Quotes and apostrophes are fine. The only things to avoid are a
 *   backtick ( ` ) and the pair "${". If you really need one, put a
 *   backslash before it: \`  or  \${
 * • The text is shown exactly as written: HTML tags will not be interpreted.
 *
 * Names go between quotes. If one has an apostrophe, use double quotes:
 *   friendName: "Ana D'Souza",
 *
 * characterId must match one of the ids in js/characters.js:
 *   'fern', 'himmel', 'frieren', 'stark'
 *
 * characterName is what the main page shows (on the envelopes, and to
 * screen readers): Viraat sees only the characters, and can guess who is
 * behind each one. friendName, the sender, is revealed only once a letter is
 * opened, at its top:   FERN
 *                       from Friend One
 */

/**
 * The birthday person, used in the page heading. (The tab title and the
 * link preview are written in the <head> of index.html.)
 */
export const BIRTHDAY = {
  name: 'Viraat',
};

/**
 * The dark opening screen. `firstVisit` is shown the first time; after that,
 * `returning` (leave `line` empty to show just the big line and the prompt).
 * The touch wording is used on phones and tablets.
 */
export const INTRO_TEXT = {
  firstVisit: {
    line: 'A little something from all of us.',
    dedication: 'For Viraat',
    prompt: 'click to open...',
    promptTouch: 'tap to open...',
  },
  returning: {
    line: '',
    dedication: 'Welcome back, Viraat.',
    prompt: 'click to return...',
    promptTouch: 'tap to return...',
  },
};

/** Small heading above the final letter, like the address on an envelope. */
export const LETTER_ADDRESS = 'For Viraat';

/**
 * The fifth letter, from everyone. It opens by itself during the birthday
 * toast once all four letters have been read, and afterwards from the gold
 * envelope beneath the picture. Written the same way as the letters below:
 * as long as you like, blank lines between paragraphs.
 *
 * align: 'center' sets it like a dedication; for a longer letter, 'left'
 * reads better. italicOpening sets the first paragraph in italics.
 */
export const FINAL_LETTER = {
  title: 'From all of us',
  envelopeLabel: 'One last letter, from all of us',
  align: 'center',
  italicOpening: true,
  message: `
    Of all the things that time may take from us, may the memories we've made together be among those that remain.

    Here's to another year of laughter, good company, and memories we've yet to make.

    Happy birthday, Viraat.
    With love, from all of us.
  `,
};

export const MESSAGES = [
  {
    characterId: 'fern',
    characterName: 'Fern',
    friendName: 'Claire',
    message: `
      Happy Birthday my dear Viru,

      Firstly, while I know I haven't done the best for our store this year, you have always been there for me just as I will always be here for you! I will soon catch up to you.

      Secondly, I know how much you dislike the idea of getting older but the more things change the more they stay the same... soon you'll be back on your endless grind to mastering design, so just enjoy today as best you can. You only turn 21 once..

      Take care Viraat, and see you soon.
    `,
  },
  {
    characterId: 'himmel',
    characterName: 'Himmel',
    friendName: 'Friend Two',
    message: `
      Viraat!

      This placeholder is deliberately long, so you can see how a letter behaves when it doesn't fit on the screen. The letter scrolls inside its own page, while the picture behind it stays exactly where it was.

      Think of this paragraph as the part where we remember the first time we all ended up somewhere we had no business being, laughing about something nobody else would understand, and staying far later than we had planned to.

      And this one is the part where we say the things we don't usually say out loud: that the ordinary days were the best ones, that you make every room a little warmer, and that it means a great deal to have you on the same journey as the rest of us.

      Here's a bit more filler, so the scrolling is easy to test on a laptop. Long letters are welcome; the page will hold as many paragraphs as you want to write.

      And one last paragraph, because every good toast deserves a proper ending. Raise your mug. Here's to another year of adventures, big and small.

      Cheers,
      Friend Two
    `,
  },
  {
    characterId: 'frieren',
    characterName: 'Frieren',
    friendName: 'Effy',
    message: `
      Happy Birthday, Viraat!

      I wish you lots of good health, love, luck, fun, good people around you, good food, plenty of games, anime, forum games, and friends both online and offline.

      Your creativity, wisdom, patience, and understanding never fail to amaze me. I feel very blessed to have you in my life, and your weekly messages are definitely a highlight of my weekends!

      I hope that as your sisters grow older, they'll turn their attention to you (muhehe) and spoil you, and that you manage to turn them into anime and metal fans, too.

      People meet for a reason, and whatever the reason was for us meeting, I'm thankful for it.

      All the best, and blow out those candles!

      With love,
      Effy
    `,
  },
  {
    characterId: 'stark',
    characterName: 'Stark',
    friendName: 'Friend Four',
    message: `
      Hey Viraat,

      This is the fourth placeholder letter. It's short, and that's fine too.

      Happy birthday, man.

      Friend Four
    `,
  },
];
