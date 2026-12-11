# matteorobertsportfolio.github.io

My personal portfolio. Plain HTML, CSS and a little vanilla JavaScript, with no frameworks or build step.

## How to run it

#Online: 
https://matteo-roberts.github.io/index.html

#Locally:
```
python -m http.server 8000
```

Then open <http://localhost:8000>. (Opening the HTML files directly also mostly works, but the 3D avatar and the 3D projects spiral need the local server: opened from disk, the Projects page shows its list view.)

## Update the site

All the text lives in **`js/content.js`**: the hero, stats, sticky notes, "Lately", "What I'm exploring", the about page, the blog header and the list of posts. Edit it and refresh the page. Anything written `[LIKE THIS]` is a placeholder.

You shouldn't need to touch the HTML layout, `css/styles.css` or `js/main.js`.

## Add a blog post (2 steps)

1. **Write the post.** Copy `posts/_template.html` to `posts/my-new-post.html` (lowercase, words joined with hyphens). In the copy:
   - change the 4 things marked `CHANGE ME` in `<head>`
   - delete the `<meta name="robots" content="noindex">` line
   - set `data-slug="my-new-post"` on `<body>`
   - write the post inside `<div class="prose">`. The template shows every style you can use: headings, lists, quotes, code blocks, images with captions, callouts, tables and a links box.

2. **List it.** Add one entry to the `posts` list in `js/content.js`:

   ```js
   {
     slug: "my-new-post",               // same as the file name
     title: "My new post",
     date: "2027-01-15",                // YYYY-MM-DD: decides the order
     tags: ["Python", "Finance"],       // become the filter chips on the blog
     summary: "One short line for the landing page",
     excerpt: "One or two lines for the blog list.",
     status: "In progress",             // Just started / In progress / Finished
     readTime: 5,                       // minutes
     icon: "📈",                        // emoji in the coloured square
     iconBg: "#7b6fd0",                 // colour of that square
     cover: "images/posts/my-cover.webp", // optional, 16:9; "" for none
     coverAlt: "What the cover shows",
     coverCaption: "",                  // optional
     spiral: [                          // optional: pictures for the 3D spiral cards
       "images/spiral/my-post-1.webp",  // (WebP, max 1024px wide; the first is
       "images/spiral/my-post-2.webp",  //  also the hover thumbnail)
     ],
     video: "videos/my-clip.mp4",       // optional: one card plays this, muted
   },
   ```

The post's title, tags, date, read time, status and cover, the blog list, the landing page's Projects section and the previous / next links all update automatically.

## The Projects page (blog.html)

`blog.html` shows the projects as a 3D spiral of cards (scroll, drag, swipe or use the arrow keys) with a "spiral • list" switch at the top. The spiral is `js/spiral.js`, using three.js from `js/vendor/`. Its main settings (cards per turn, spin speed, bend strength and more) are the commented constants at the top of `js/spiral.js`.

The list view is shown instead when the visitor prefers reduced motion, when WebGL isn't available, or when the page is opened straight from disk.

## Files

```
index.html            landing page
about.html            about page
blog.html             blog / projects list
posts/                one HTML file per post (+ _template.html)
css/styles.css        the one stylesheet, organised by section
js/content.js         ALL editable content
js/main.js            rendering + interactions
js/spiral.js          the 3D projects spiral on blog.html
js/vendor/            three.js (MIT licence: three.LICENSE.txt)
images/               avatar (avatar.glb + avatar.png still), logo, post images in images/posts/,
                      spiral card images in images/spiral/
videos/               post videos
files/                (create when needed) PDFs linked from posts
```

## Images

- Use WebP where you can (PNG or JPG are fine too), and keep post images around 1200px wide.
- Always fill in `alt` text (or `coverAlt`) describing the image.

## Copyright

© 2026 Matteo Roberts. All rights reserved.
