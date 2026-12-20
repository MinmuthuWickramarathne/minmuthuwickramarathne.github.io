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
| `about.html` | Bio, education, skills and interests |
| `cv.pdf` | My CV |

### Features

- **Responsive design.** Layouts use CSS Grid and Flexbox, and font sizes use `clamp()`, so the site works on phones, tablets and desktops.
- **Light and dark mode.** The site follows the visitor's system theme using CSS `light-dark()` and custom properties.
- **Animated SVG illustration.** The home page shows a hand-drawn "bone scan" with a scanning line, pulsing hot spots and detection boxes, animated with CSS only. It's an illustration, not real patient data.
- **Scroll animations.** Sections fade in as they come into view, using the `IntersectionObserver` API, and the stats count up.
- **Project filters.** A small piece of JavaScript shows or hides project cards by category.
- **Accessibility.** The pages use semantic HTML, ARIA labels on the menu and filters, and visible keyboard focus styles. All animations turn off when the visitor has *reduced motion* enabled.
- **Works without JavaScript.** All content is still visible if JavaScript is turned off.

---

## Project structure

```
.
├── index.html        # Home page
├── research.html     # Research / final-year project
├── projects.html     # Projects with filters
├── about.html        # About me, education and skills
├── cv.pdf            # Downloadable CV
├── css/
│   └── style.css     # All styles (one shared stylesheet)
├── js/
│   └── main.js       # Menu, scroll effects, counters and filters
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

---

## Contact

- **Email:** minmuthuhasith@gmail.com
- **LinkedIn:** [Minmuthu Wickramarathne](https://www.linkedin.com/in/minmuthu-wickramarathne-88a8512bb/)
- **GitHub:** [@MinmuthuWickramarathne](https://github.com/MinmuthuWickramarathne)

I'm currently looking for a **funded PhD in medical imaging or healthcare AI**, starting autumn 2027.

---

© 2026 Minmuthu Wickramarathne
