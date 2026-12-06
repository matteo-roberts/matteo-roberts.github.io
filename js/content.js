/* ==========================================================================
   content.js: ALL editable site content lives in this file.

   To update the site, edit the values below and refresh the page.
   You never need to touch the HTML layout, styles.css or main.js.

   Anything written like [THIS] is a placeholder for you to replace.
   Keep the quotes and commas: each value is "text in quotes", followed by a comma.
   ========================================================================== */

const SITE = {

  /* ------------------------------------------------------------------------
     Basics
     ------------------------------------------------------------------------ */
  name: "Matteo Roberts",
  firstName: "Matteo",


  /* ------------------------------------------------------------------------
     "Currently" pill in the centre of the nav (desktop only).
     emoji:  any single emoji, e.g. "📖" for a book or "🎧" for a song
     label:  what you're doing, e.g. "Reading" or "Listening"
     title:  the thing itself (book / song / podcast)
     detail: a small grey line underneath (author, artist, "last played"...)
     ------------------------------------------------------------------------ */
  currently: {
    emoji: "🎧",
    label: "Listening to",
    title: "What's Going On",
    detail: "Marvin Gaye",
  },


  /* ------------------------------------------------------------------------
     Social links (shown in the footer)
     ------------------------------------------------------------------------ */
  social: {
    linkedin: "https://linkedin.com/in/matteoroberts",
    github: "https://github.com/matteo-roberts",
  },

  /* More sections (hero, stats, lately, timeline, beliefs, interests and
     posts) will be added here as the site is built. */
};
