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
| `research.html` | My final-year project: *Feasibility of machine learning for nuclear bone scan analysis* |
| `projects.html` | All my projects, with filters for AI and vision, cloud and data, and robotics |
| `about.html` | Bio, education, academic results, skills and interests |
| `404.html` | Custom "page not found" page, used automatically by GitHub Pages |
| `cv.pdf` | My CV |

### Features

- **Responsive design.** Layouts use CSS Grid and Flexbox, and font sizes use `clamp()`, so the site works on phones, tablets and desktops.
- **Light and dark mode.** The site follows the visitor's system theme using CSS `light-dark()` and custom properties. A toggle in the header lets visitors override it, and the choice is saved in `localStorage`. A small inline script applies the saved theme before the page is drawn, so it never flashes the wrong colours.
- **Smooth transitions.** The site uses the View Transitions API to crossfade between pages while the header stays in place. Switching theme reveals the new colours in a circle that grows from the toggle button. Browsers without support just skip the effect.
- **Card spotlight.** A soft glow follows the cursor across project cards. It's driven by CSS variables updated on `pointermove`, and only on devices with a mouse or trackpad.
- **Academic results.** The About page lists Year 1 and Year 2 module results as cards, with ticks that animate in and the standout results highlighted. It's plain HTML and CSS.
- **Link previews.** Open Graph tags and a 1200×630 preview image (`assets/og-image.png`, made from `assets/og-image.svg`) give a proper card when the site is shared on LinkedIn, WhatsApp and similar apps.
- **Copy email button** with a small accessible toast message.
- **Animated SVG illustration.** The home page shows a hand-drawn "bone scan" with a scanning line, pulsing hot spots and detection boxes, animated with CSS only. It's an illustration, not real patient data.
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
├── cv.pdf            # Downloadable CV
├── sitemap.xml       # Page list for search engines (submitted to Google Search Console)
├── robots.txt        # Lets crawlers index the site and points them to the sitemap
├── assets/
│   ├── photo.webp    # About page portrait (720×720, metadata removed)
│   ├── og-image.png  # Link-preview image (1200×630)
│   └── og-image.svg  # Editable source for the preview image
├── css/
│   └── style.css     # All styles (one shared stylesheet)
├── js/
│   └── main.js       # Menu, scroll effects, counters, filters, theme, spotlight, copy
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
- **Update the preview image:** edit `assets/og-image.svg`, then export it as a PNG with `rsvg-convert -w 1200 -h 630 assets/og-image.svg -o assets/og-image.png`.

---

## Contact

- **Email:** minmuthuhasith@gmail.com
- **LinkedIn:** [Minmuthu Wickramarathne](https://www.linkedin.com/in/minmuthu-wickramarathne-88a8512bb/)
- **GitHub:** [@MinmuthuWickramarathne](https://github.com/MinmuthuWickramarathne)

I'm currently looking for a **funded PhD in medical imaging or healthcare AI**, starting autumn 2027.

---

© 2026 Minmuthu Wickramarathne
