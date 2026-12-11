/* ==========================================================================
   content.js: ALL editable site content lives in this file.

   To update the site, edit the values below and refresh the page.
   You never need to touch the HTML layout, styles.css or main.js.

   Anything written like [THIS] is a placeholder for you to replace.
   Keep the quotes and commas: each value is "text in quotes", followed by a comma.
   Dates are always written "YYYY-MM-DD", e.g. "2026-12-06".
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


  /* ------------------------------------------------------------------------
     Landing page: hero text (right-hand column)
     ------------------------------------------------------------------------ */
  hero: {
    status: "Currently: studying Natural Sciences at Cambridge",
    headline: "Hey, I'm Matteo",
    bio: "I'm an aspiring quantitative trader studying Natural Sciences (Physical) at Cambridge.",
    bioLight: "Alongside my degree I'm building projects, so have a look at my blog and GitHub.",
  },


  /* ------------------------------------------------------------------------
     Landing page: the fun stats beside the avatar (3 to 5 work best).
     The last one gets a thin line above it.
     statsDate: leave as "" to show today's date automatically,
                or write your own, e.g. "Updated Sun 6 Dec".
     ------------------------------------------------------------------------ */
  stats: [
    { value: "[#5]", label: "Modules this term" },
    { value: "[#26]", label: "Coffees this week" },
    { value: "[#2863]", label: "Lines of Python" },
    { value: "[#15 days]", label: "Current coding streak" },
  ],
  statsDate: "",


  /* ------------------------------------------------------------------------
     Landing page: the yellow sticky note. Clicking it flips it over.
     ------------------------------------------------------------------------ */
  stickyNote: {
    front: "Probably listening to David Bowie right now",
    back: "Completed my Maths A-level a year early",
  },


  /* ------------------------------------------------------------------------
     Landing page: "Lately", things you've read, watched or listened to.
     Newest first is not required: the page sorts by date.
     The first 6 show; an "Older" button reveals the rest.

     type:   Article / Video / Paper / Podcast / Book ...
     emoji:  shown in the little rounded thumbnail
     image:  optional, e.g. "images/lately/my-thumb.webp" (replaces the emoji)
     ------------------------------------------------------------------------ */
  lately: [
    { date: "2026-12-04", type: "Article", title: "Brazil’s election shock put circuit breakers to the test", author: "Optiver", topic: "Market Structure", url: "https://www.optiver.com/insights/markets/brazils-election-shock-put-circuit-breakers-to-the-test/", emoji: "📈" },
    { date: "2026-11-20", type: "Uni Work", title: "Special Relativity melting my mind", author: "", topic: "Physics", url: "", emoji: "🌌" },
    { date: "2026-11-02", type: "Lecture", title: "Are we creating alien beings?", author: "Geoffrey Hinton", topic: "AI", url: "#", emoji: "🗣" },
    { date: "2026-08-22", type: "Book", title: "Finished East of Eden", author: "John Steinbeck", topic: "Reading", url: "#", emoji: "📖" },
  ],


  /* ------------------------------------------------------------------------
     Landing page: "What I'm exploring" chips.
     level: 1 = Just planted, 2 = Getting serious, 3 = Expert
     ------------------------------------------------------------------------ */
  exploring: [
    { topic: "Derivatives pricing", level: 1 },   // [CHECK level]
    { topic: "Financial markets", level: 2 },     // [CHECK level]
    { topic: "Python", level: 2 },                // [CHECK level]
    { topic: "Physics", level: 2 },               // [CHECK level]
    { topic: "Boxing", level: 1 },                // [CHECK level]
    { topic: "Running", level: 2 },               // [CHECK level]
  ],


  /* ------------------------------------------------------------------------
     About page
     ------------------------------------------------------------------------ */
  about: {

    // Red pill at the top, e.g. "Open to summer 2027 internships"
    badge: "[Open to summer 2027 spring weeks]",

    // Big headline: exactly 3 lines. The third shows in grey italics.
    headline: ["Natural scientist.", "Future quant.", "Al Green on repeat."],

    // 2 to 3 short lines under the headline
    intro: [
      "18, from North West London.",
      "Reading the Natural Sciences at the University of Cambridge.",
      "Most interested in applying mathematics to financial markets, especially derivatives.",
    ],

    // Outlined tags under the intro
    skills: ["Python", "Mathematics", "Physics", "Chemistry", "Blender", "Teamwork"],

    // Small blue sticky note on the avatar's corner (click to flip)
    stickyNote: {
      front: "Rugby, boxing and running keep me active and focused",
      back: "Spurs fan",
    },

    // The dark band: one larger paragraph about you
    bio: "I'm Matteo, an 18-year-old from North West London with a strong interest in science, technology and design. I'm reading Natural Sciences at the University of Cambridge.",


    /* Timeline (education + experience), shown top to bottom in this order.
       period:  e.g. "2025 – 2028" or "Summer 2026"
       place:   school, university or company (shown larger)
       role:    what it was (shown small and uppercase)
       detail:  a sentence in grey
       results: one or more small tags on the right
       colour:  the tiny marker: "yellow", "green", "pink" or "blue" */
    timelineLabel: "Education & experience",
    timelineNote: "These results showcase both my academic strengths across sciences, mathematics, languages, and humanities, as well as my dedication and consistent work ethic.",
    timeline: [
      {
        period: "2025 – 2028",
        place: "University of Cambridge",
        role: "Natural Sciences",
        detail: "Reading Natural Sciences, with a focus on the physical sciences. My first year modules are Physics, Maths B, Chemistry and Earth Sciences",
        results: ["Current"],
        colour: "green",
      },
      {
        period: "August 2025",
        place: "Cloud Lobsters",
        role: "Software Development intern",
        detail: "I conducted user acceptance testing across the company's client-facing websites, identifying and reporting bugs to the development team. I benchmarked 3 competitor websites on design, features and messaging to inform improvements to the company's site",
        results: ["[Result]"],
        colour: "pink",
      },
      {
        period: "2024 – 2026",
        place: "St Marylebone Sixth Form",
        role: "A-levels",
        detail: "Mathematics, Further Mathematics, Chemistry and Physics.",
        results: ["A*A*A*A*", "Maths a year early (Y12)"],
        colour: "yellow",
      },
      {
        period: "2024 – 2025",
        place: "St Marylebone Sixth Form",
        role: "Extended Project (EPQ)",
        detail: "Examined the realism of science in science fiction.",
        results: ["A*"],
        colour: "blue",
      },
      {
        period: "2019 – 2024",
        place: "UCS",
        role: "GCSEs",
        detail: "11 subjects: Mathematics, English Language, English Literature, History, Spanish, Computer Science, Biology, Chemistry, Physics, Design & Technology and Additional Mathematics.",
        results: ["11 × Grade 9 (equiv.)"],
        colour: "yellow",
      },
    ],


    /* Things I believe (dark section): a statement on the left and a
       2×2 grid on the right.
       icon: "compass", "chart", "book" or "spark" */
    beliefsLabel: "Things I believe",
    beliefsStatement: "Living conditions are improved by an ambitious few",
    beliefs: [
       { icon: "chart", title: "Science is for everyone", text: "Scientific literacy matters as much as reading and writing: it's how people weigh evidence, spot nonsense and make good decisions." },
      
      { icon: "book", title: "Meritocracy", text: "Everyone should have a fair shot to succeed, and success should be linked to hard work and talent." },
      { icon: "spark", title: "Learning never stops", text: "Smart people are open to changing their point of view - those who constantly adjust and improve their viewpoints are smart." },
      { icon: "compass", title: "Free Markets", text: "Economies and scientific research work best when free individuals are left to innovate, colloborate and trade. Living conditions are improved by an ambitious few, not governments." },
    ],


    // Outside of work: a short line, then small cards
    interestsIntro: "Outside of my studies, I love music and sport.",
    interests: [
      { emoji: "🎸", title: "Music", text: "Bowie, Al Green and Gaye are all on my spotify wrapped" },
      { emoji: "⚽", title: "Tottenham Hotspur", text: "An avid supporter." },
      { emoji: "🥊", title: "Sport", text: "Rugby, boxing and running help me stay active and focused alongside my studies." },
    ],
  },


  /* ------------------------------------------------------------------------
     Blog page header. Not shown at the moment: blog.html is now the dark
     Projects page (3D spiral + list), which has no header text.
     ------------------------------------------------------------------------ */
  blog: {
    label: "Project notes",
    headline: "Things I've built",
    subtitle: "...and what I learned building them",
  },


  /* ------------------------------------------------------------------------
     Blog posts / projects. The landing page shows the 3 newest as
     "Projects"; the blog page lists them all, newest first.
     Each post also needs its own file: posts/<slug>.html (see README.md).

     slug:     the post's file name without ".html" (posts/<slug>.html)
     title:    shown on the blog list, the landing page and the post itself
     date:     "YYYY-MM-DD" (decides the order)
     tags:     used for the filter chips on the blog page
     summary:  one short line for the Projects rows on the landing page
     excerpt:  1 to 2 lines for the blog list
     status:   "Just started" / "In progress" / "Finished"
     readTime: minutes
     icon:     an emoji for the coloured square; iconBg: its colour
     cover:    optional image, e.g. "images/posts/my-cover.webp" (16:9 works
               best). Shown at the top of the post and as a small thumbnail
               on the blog list. Leave as "" for none.
     coverAlt: describes the cover for screen readers
     coverCaption: optional small caption under the cover on the post page
     spiral:   optional images for the 3D spiral on the Projects page, first
               one first (it's also the hover thumbnail). Use WebP, at most
               1024px wide, in images/spiral/. With none, the spiral uses the
               cover, or a plain coloured card.
     video:    optional video for one spiral card, played muted on a loop
               (keep it short and small; MP4).
     ------------------------------------------------------------------------ */
  posts: [
    {
      slug: "this-website",
      title: "This website",
      date: "2026-12-06",
      tags: ["Web"],
      summary: "Hand-built with HTML, CSS and a little JavaScript",
      excerpt: "How I rebuilt my portfolio from scratch, with no frameworks and a 3D avatar.",
      status: "In progress",
      readTime: 4,
      icon: "🌱",
      iconBg: "#5b8c4a",
      cover: "",
      coverAlt: "",
      coverCaption: "",
      spiral: [
        "images/spiral/website-home.webp",
        "images/spiral/website-sky.webp",
        "images/spiral/website-about.webp",
      ],
    },
    {
      slug: "monte-carlo-dice-simulator",
      title: "Monte Carlo dice simulator",
      date: "2026-12-01",
      tags: ["Python", "Simulation", "Maths"],
      summary: "Rolling a million pairs of dice to watch Monte Carlo converge",
      excerpt: "Simulating dice rolls in NumPy, checking them against the exact odds, and finding that 100× more rolls buys only 10× more accuracy.",
      status: "Finished",
      readTime: 5,
      icon: "🎲",
      iconBg: "#7b6fd0",
      cover: "",
      coverAlt: "",
      coverCaption: "",
      spiral: [
        "images/spiral/dice-cover.webp",
        "images/spiral/dice-distribution.webp",
        "images/posts/dice-convergence.webp",
        "images/posts/dice-errorscale.webp",
      ],
    },
    {
      slug: "epq-science-of-sci-fi",
      title: "EPQ: the science of sci-fi",
      date: "2025-06-01",                     // [PLACEHOLDER: real EPQ date]
      tags: ["Physics", "Simulation", "EPQ"],
      summary: "How realistic is the science in science fiction? (A*)",
      excerpt: "My EPQ (A*) on the realism of science in sci-fi, including my own ray-traced simulation of Gargantua, the black hole from Interstellar.",
      status: "Finished",
      readTime: 5,
      icon: "🪐",
      iconBg: "#e6b84a",
      cover: "images/blackhole.webp",
      coverAlt: "A black hole's dark shadow ringed by a thin bright photon ring, with a glowing orange accretion disk that appears to arch over the top and underneath it",
      coverCaption: "",
      spiral: [
        "images/spiral/blackhole-cover.webp",
        "images/spiral/blackhole-frame-2.webp",
        "images/spiral/blackhole-frame-1.webp",
        "images/spiral/blackhole-frame-3.webp",
      ],
      video: "videos/blackhole.mp4",
    },
  ],
};
