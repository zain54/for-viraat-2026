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

    It's quite a lovely thing to think that, at one point, we were all strangers to one another, and that through a series of little coincidences and shared interests, we've come to be a part of each other's lives.

    Amidst all the conversations, laughter and seemingly inconsequential moments we've shared, we've found a friendship that we hope to cherish for many years to come.

    We hope this little gift serves as a reminder of how glad we are to have you in our lives, and that wherever life may take us, we'll always find the time to enjoy each other's company.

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
    friendName: 'Zain',
    message: `
      Happy birthday, Viraat!

      I'm incredibly thankful for the friendship we've developed over the years. From our conversations about music, games and manga to our weekly One Piece discussions, I've come to really cherish these little things that have become a regular part of my life. Having someone with whom I can share my enthusiasm for the things I love, and who always brings an interesting perspective of his own, is something I don't take for granted.

      You're genuinely one of the brightest and most hard-working people I know. I've always admired your creative sensibilities, your eye for detail, and the dedication with which you continue to refine your craft as a designer. It's a pleasure seeing what you come up with, and I have a great deal of respect for the time and effort you put into your work. I have little doubt that you'll accomplish great things, and I hope you give yourself enough credit for how far you've already come.

      As you enter another year of your life, I hope it brings you as much happiness and fulfillment as it does personal growth. I hope your efforts bear fruit, that you find yourself surrounded by good company, and that amidst all your ambitions, you always find the time to enjoy the little things in life.

      Here's to many more years of friendship.

      Happy 21st, my friend!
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
    `,
  },
  {
    characterId: 'stark',
    characterName: 'Stark',
    friendName: 'Danz',
    message: `
      Happy birthday, Viraat.

      I wish you all the very best. Happy 21st.

      I hope life is treating you well, that you're in good spirits, and that your personal relationships (both offline and online) are going well. You're a very creative, funny, wise and understanding person. I hope you continue to nurture those qualities and that more people come to appreciate them.

      I'm grateful to have stumbled onto forum games in 2024 and to have met many wonderful people such as yourself.

      Once again, I wish you all the very best, and I hope you have a great day.

      Danz
    `,
  },
];
