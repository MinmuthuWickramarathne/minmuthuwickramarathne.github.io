# Minmuthu Wickramarathne – Personal Website

My personal portfolio website. I'm a final-year BSc Computer Science (Artificial Intelligence) student at Nottingham Trent University. The site covers my research in machine learning for medical imaging, my projects, and my background.

🔗 **Live site:** https://minmuthuwickramarathne.github.io/

---

## About the site

I built this site from scratch with plain **HTML, CSS and JavaScript**. It uses no frameworks, libraries or build tools. I wanted something lightweight and fast, and I wanted to understand every line of it instead of relying on a template. It's hosted for free on **GitHub Pages**.

### Pages

| Page | What's on it |
|------|--------------|
| `index.html` | Home page: intro, animated bone-scan illustration, key numbers, research preview and selected projects |
| `research.html` | My final-year project: *Feasibility of machine learning for nuclear bone scan analysis*, with an interactive walk-through of the pipeline |
| `projects.html` | All my projects, with filters for AI and vision, cloud and data, and robotics |
| `about.html` | Bio, education, academic results, skills and interests |
| `404.html` | Custom "page not found" page, used automatically by GitHub Pages |
| `cv.html` | My CV as a web page, with a two-page A4 PDF made from it |

### Features

- **Responsive design.** Layouts use CSS Grid and Flexbox, and font sizes use `clamp()`, so the site works on phones, tablets and desktops.
- **Light and dark mode.** The site follows the visitor's system theme using CSS `light-dark()` and custom properties. A toggle in the header lets visitors override it, and the choice is saved in `localStorage`. A small inline script applies the saved theme before the page is drawn, so it never flashes the wrong colours.
- **Smooth transitions.** The site uses the View Transitions API to crossfade between pages while the header stays in place. Switching theme reveals the new colours in a circle that grows from the toggle button. Browsers without support just skip the effect.
- **Card spotlight.** A soft glow follows the cursor across project cards. It's driven by CSS variables updated on `pointermove`, and only on devices with a mouse or trackpad.
- **Academic results.** The About page lists Year 1 and Year 2 module results as cards, with ticks that animate in and the standout results highlighted. It's plain HTML and CSS.
- **Link previews.** Open Graph tags and a 1200×630 preview image (`assets/og-image.png`, made from `tools/og-image.html`) give a proper card when the site is shared on LinkedIn, WhatsApp and similar apps.
- **Message composer.** "Write me a message" and "Ask about this project" open a short form that prepares an email, with the project already filled in. The visitor sends it from their own mail app, Gmail or Outlook, or copies it. There's no form service behind it, so nothing a visitor types is stored or sent by this site. Without JavaScript the links are normal email links.
- **Copy email button** with a small accessible toast message.
- **Command palette.** Press <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> (or <kbd>/</kbd>) on any page to search pages, projects and actions, then use the arrow keys and Enter. It's built on the native `<dialog>` element and follows the ARIA combobox pattern.
- **WebGL backgrounds.** Each page header has a flowing, topographic-style background drawn by a fragment shader (`js/hero-gl.js`), using domain-warped fractal noise in the site colours. A soft glow follows the cursor. It renders at reduced resolution, pauses when off-screen or in a background tab, checks its own frame rate and lowers its quality (or settles on a still frame) on slow devices, shows a single still frame with reduced motion on, and is skipped entirely without WebGL.
- **Data-leakage demo.** An interactive simulation on the Research page shows why the data is split by patient and not by image: 50 simulated patients with two views each, split either way, with the share of "leaked" test patients averaged over 1,000 random splits. It uses random placeholder data only.
- **Live footer.** The footer shows when the site was last updated and the latest commit, read from the public GitHub API and cached per tab.
- **Modern CSS.** A scroll-driven animation (`animation-timeline: scroll()`) runs the reading bar off the main thread, `@property` animates a light that orbits the featured cards, and `:has()` styles the demo based on its state. Older browsers fall back gracefully.
- **Interactive pipeline.** The Research page has a five-stage diagram of the project pipeline. Each stage is a tab (WAI-ARIA tabs pattern, with arrow-key support) that shows what that stage involves.
- **CV page and PDF.** `cv.html` has its own print stylesheet (`@media print`, `@page`), so printing it gives a clean black-on-white CV without the header, footer or buttons. `tools/build.sh` prints that same page to `assets/Minmuthu-Wickramarathne-CV.pdf`, so there's only one version of the text to edit.
- **Works offline.** A service worker (`sw.js`) saves the site the first time it's visited. It uses "network first", so visitors always get the latest version when online and the saved copy only when the connection drops. A web app manifest and icons let phones add the site to the home screen.
- **Instant page loads.** Speculation Rules tell Chrome to prefetch a page when the visitor hovers over its link, so clicks feel instant.
- **Structured data.** A JSON-LD `Person` block on the home page tells search engines who the site is about, with links to my GitHub and LinkedIn.
- **Small extras.** A `humans.txt` file credits the site, and there's a short message in the browser console for anyone who looks under the hood.
- **Interactive bone scan.** The home page has a simulated whole-body bone scan, generated in the browser by `js/bone-scan.js`. An anatomical model (about 150 shapes, each with its own tracer uptake for the anterior and posterior views) is drawn into a 160 × 440 matrix and blurred like a gamma camera image. Counts then build up as Poisson noise, so the image sharpens as it "acquires". Visitors can adjust the window (contrast), switch between grey and hot-iron colour maps, hover to read the anatomical region and pixel counts with a crosshair linked across both views, and toggle the "model output" boxes around three simulated lesions. It's not patient data, and a pre-rendered image (`assets/bone-scan.webp`) is shown if JavaScript is off.
- **Scroll animations.** Sections fade in as they come into view, using the `IntersectionObserver` API, and the stats count up.
- **Project filters.** A small piece of JavaScript shows or hides project cards by category.
- **Accessibility.** The pages use semantic HTML, ARIA labels on the menu and filters, visible keyboard focus styles and a "skip to content" link. All animations turn off when the visitor has *reduced motion* enabled.
- **Works without JavaScript.** All content is still visible if JavaScript is turned off.

---

## Project structure

```
.
├── index.html        # Home page
├── research.html     # Research / final-year project
├── projects.html     # Projects with filters
├── about.html        # About me, education and skills
├── 404.html          # "Page not found" page
├── cv.html           # Printable CV
├── sw.js             # Service worker (offline support)
├── manifest.webmanifest  # Name, colours and icons for "Add to home screen"
├── humans.txt        # Credits for the site
├── sitemap.xml       # Page list for search engines (submitted to Google Search Console)
├── robots.txt        # Lets crawlers index the site and points them to the sitemap
├── assets/
│   ├── photo.webp    # About page portrait (720×720, metadata removed)
│   ├── bone-scan.webp  # Still image of the scan, shown when JavaScript is off
│   ├── og-image.png  # Link-preview image (1200×630)
│   ├── Minmuthu-Wickramarathne-CV.pdf  # CV, made from cv.html
│   ├── icon.svg      # Editable source for the app icons
│   └── icon-192.png, icon-512.png, apple-touch-icon.png
├── css/
│   └── style.css     # All styles (one shared stylesheet)
├── js/
│   ├── bone-scan.js  # Interactive simulated bone scan (home page)
│   ├── hero-gl.js    # WebGL shader background for the page headers
│   └── main.js       # Menu, scroll effects, counters, filters, theme, spotlight, copy,
│                     # pipeline tabs, command palette, service worker,
│                     # leakage demo, live footer, message composer
├── tools/
│   ├── build.sh      # Makes the CV PDF and the link-preview image
│   └── og-image.html # Editable source for the preview image
└── README.md
```

The code is commented throughout, so each section of the HTML, CSS and JavaScript explains what it does.

---

## Running it locally

There's nothing to install or build. Either:

1. Open `index.html` directly in a browser, **or**
2. Run a simple local server from the project folder (handy for testing links):

   ```bash
   python3 -m http.server 8000
   ```

   Then go to http://localhost:8000.

## Deployment

The site is deployed with **GitHub Pages** from the `main` branch (root folder). Every push to `main` updates the live site automatically after a minute or two.

```bash
git add .
git commit -m "Describe the change"
git push
```

## Updating content

- **Add a project:** in `projects.html`, copy an existing `<article class="card">` block, edit the text and set `data-cat` to `ai`, `cloud` or `robotics`. Use a space to give it more than one category, for example `"cloud ai"`.
- **Update research progress:** in `research.html`, change the badge on a step from `<span class="st prog">In progress</span>` to `<span class="st done">Done</span>`.
- **Change colours:** edit the variables at the top of `css/style.css`.
- **Update the CV:** edit the text in `cv.html`, then run `bash tools/build.sh` to remake the PDF. Check it still fits on two A4 pages.
- **Link a project to its code:** once the repository is public, replace the card's "Ask about this project" link in `projects.html` with a "Code on GitHub" link (there's an example in the comment above the grid).
- **Add a project to the search palette:** add a line to the `ITEMS` list in `js/main.js` (section 10), and give the project card a matching `id`.
- **Move a pipeline stage forward:** in `research.html`, change the stage button's class from `prog` to `done`, update its label, and raise `--upto` on the `.pipe` element.
- **After a big change:** bump `VERSION` in `sw.js` so returning visitors drop their old saved copy.
- **Update the preview image:** edit `tools/og-image.html`, run `bash tools/build.sh`, and raise the `?v=` number after `og-image.png` in each page's `<head>`. LinkedIn keeps old previews for about a week; [Post Inspector](https://www.linkedin.com/post-inspector/) refreshes them straight away.

---

## Contact

- **Email:** minmuthuhasith@gmail.com
- **LinkedIn:** [Minmuthu Wickramarathne](https://www.linkedin.com/in/minmuthu-wickramarathne-88a8512bb/)
- **GitHub:** [@MinmuthuWickramarathne](https://github.com/MinmuthuWickramarathne)

I'm currently looking for a **funded PhD in medical imaging or healthcare AI**, starting autumn 2027.

---

© 2026 Minmuthu Wickramarathne
